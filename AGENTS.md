# AGENTS.md

This file provides guidance to coding agents when working with code in this repository.

## What this is

Intention Horizon — a local-first habit-tracking PWA. React + TypeScript, IndexedDB via Dexie, no backend. Define intentions, group them by category, tick them off daily, track against a flexible target (_N completions over M days_).

## Commands

```bash
pnpm dev              # Vite dev server on :5181
pnpm build            # tsc --noEmit, then vite build
pnpm typecheck        # tsc --noEmit only
pnpm test             # eslint --fix + prettier --write (check-only when CI is set), typecheck, vitest --coverage (lcov for sonar-check)
pnpm lint             # eslint + prettier --check, no writes (CI runs this)
pnpm test:unit        # vitest run (jsdom + fake-indexeddb)
pnpm test:watch       # vitest watch mode
pnpm e2e              # Playwright + Serenity/JS, headless Chromium
pnpm e2e:headed       # same, visible browser
pnpm e2e:debug        # Playwright inspector
pnpm e2e:report       # run e2e, then render the Serenity BDD HTML report (needs Java)
pnpm preview          # serve the production build on :4173
```

Single-test targeting:

```bash
pnpm test:unit -- src/data/store.test.ts        # one vitest file
pnpm test:unit -- -t "toggling off reverts"     # one vitest case by name

pnpm e2e -- e2e/specs/targets.spec.ts           # one e2e spec file
pnpm e2e -- -g "toggling off reverts"           # one e2e test by title
pnpm e2e:headed -- --workers=1 e2e/specs/targets.spec.ts   # slowed-down headed run
```

Vitest config lives inside `vite.config.ts` (`test:` block) — jsdom environment, `src/test/setup.ts` registers `fake-indexeddb` so Dexie works headlessly. Only `src/**/*.test.{ts,tsx}` is included; `e2e/` is a separate Playwright project entirely.

Enable the mock data source locally via `.env.local`: `VITE_ENABLE_MOCK_DATA=true` (see `.env.example`). Without it the app always uses the empty `real` source and hides the Mock/Real switcher in Settings.

## Architecture

### Data layer: `src/data/store.ts`

This module is the entire app's model and persistence layer — everything else reads/writes through it, there is no separate state-management library.

- **Hydrate-then-sync-cache pattern.** `initStore()` loads all rows from IndexedDB (Dexie) into a single in-memory `AppState` object once at boot. Every read (`load()`, `windowCount`, `dayMetric`, `streaks`, …) runs synchronously against that in-memory cache — never against IndexedDB directly. Every mutation (`toggleCompletion`, `addIntention`, …) updates the cache synchronously _and_ enqueues a persist to IndexedDB via a serialized write queue (`enqueue`/`writeQ`), so writes are ordered but never block rendering.
- **Two isolated data sources**, `mock` and `real`, each its own Dexie database (`intention-horizon-mock` / `intention-horizon-real`). `real` is default and always available; `mock` only exists when `VITE_ENABLE_MOCK_DATA` is set. `switchDataSource()` drains the write queue, closes the old DB, and rehydrates from the new one.
- **Targets are one flexible concept**: `targetCompletions` over a trailing `targetPeriodDays` window (e.g. 3×/7d), replacing an older fixed 7/30-day-window model. `migrateIntention()` upgrades legacy rows read from storage; it's a read-time shim, not something to extend for new fields.
- **E2E seeding is a deliberate startup branch**: when `import.meta.env.DEV` and `window.__IH_E2E_SEED__` is present (injected by Playwright before the app boots), `maybeSeedForE2E()` wipes the `real` DB and seeds a deterministic dataset expressed as day-offsets-from-today. This branch is compiled out of production builds.
- CSV export/import (`toCSV`/`parseCSV`/`importCSV`) round-trips a lossy long-format (`date,category,intention,completed`) and merges into the active source by case-insensitive name match — it does not carry ids, colors, or targets.

### App shell: `src/App.tsx`

- Hash-based routing is the source of truth for the active tab (`#/journal`, `#/insights`, `#/manage`); a `hashchange` listener keeps React state in sync so Back/Forward work. A legacy `localStorage` key (`ih-tab`) is read once for upgrade continuity.
- Responsive by layout swap, not separate routes: `useMedia('(min-width: 880px)')` picks sidebar+centered-column (desktop) vs. bottom tab bar (mobile) around the same three screens (`EntryScreen`, `AnalyticsScreen`, `SettingsScreen`).
- The viewed Journal date is intentionally **not** persisted — the app always opens on today.

### Screens & components

`src/screens/` holds the three tab bodies (`EntryScreen`, `AnalyticsScreen`, `SettingsScreen`) plus `Guide.tsx` (in-app help overlay). `src/components/` holds shared chrome (`ui.tsx` — TabBar/Sidebar/primitives, `ConsentBanner`, `UpdateBanner`, `Icon`). All of them call into `src/data/store.ts` directly for reads and mutations, then call the `bump`/`version` callback passed down from `App.tsx` to force a re-render (there's no reactive subscription — mutations are synchronous and the caller re-renders explicitly).

### Versioning: `vite.config.ts` + `src/version.ts`

App version is derived from git at build time, not hand-bumped: minor = count of first-parent commits on `main` (so each merge counts once), baked in as `__APP_VERSION__`/`__GIT_SHA__` compile-time constants. Falls back to a `dev` marker if git is unavailable.

### E2E tests: Playwright + Serenity/JS Screenplay pattern

Full pattern reference: `e2e/SCREENPLAY.md`. Running/reporting reference: `e2e/README.md`.

Strict layering — **never break these boundaries**:

| Layer     | File                  | Rule                                                                                     |
| --------- | --------------------- | ---------------------------------------------------------------------------------------- |
| Locators  | `e2e/elements.ts`     | `data-testid`-based only, never text/CSS class                                           |
| Tasks     | `e2e/tasks.ts`        | _Do_, never assert. End on an observable settle (`Wait.until(...)`), never a fixed sleep |
| Questions | `e2e/questions.ts`    | _Read_, never act. Return native values (string/number/boolean/array)                    |
| Specs     | `e2e/specs/*.spec.ts` | Compose Tasks + Questions via `actor.attemptsTo(...)`; never touch a locator directly    |

Adding coverage = adding a locator (if needed) → a Task or Question → a spec line, in that order. Determinism comes from a seed injected onto `window.__IH_E2E_SEED__` before boot (`e2e/fixtures.ts`), read by `maybeSeedForE2E()` in `store.ts`; completions are expressed as day-offsets-from-today so date-window math is correct regardless of run date. This whole mechanism is gated behind `import.meta.env.DEV`, which is why e2e always runs against the Vite dev server, never a production build.

### Spec-driven changes: OpenSpec (`openspec/`)

Behaviour changes are driven through OpenSpec, by the steps under Process below, using the `openspec-*` skills (in `.agents/skills/`, linked from `.claude/skills/`):

1. `/openspec-explore` _(optional)_ — think through the idea first.
2. `/openspec-propose <name>` — creates `openspec/changes/<name>/` with `proposal.md`, `design.md`, `tasks.md`, and spec deltas.
3. `/openspec-apply-change` — implement `tasks.md` against real source + tests.
4. `/openspec-archive-change` — move the change to `openspec/changes/archive/<date>-<name>/` and fold deltas into the living specs under `openspec/specs/`.

`openspec/specs/` is the current living spec set (one directory per capability, e.g. `completion-targets`, `data-source-toggle`, `e2e-screenplay-framework`); `openspec/changes/archive/` is the dated changelog of intent. Check both before assuming a behavior is undocumented.

**Keeping the generated instruction files in sync:** the `openspec-*` skills under `.agents/skills/`, and the links to them in `.claude/skills/`, are generated by the OpenSpec CLI, not hand-written — they drift out of date whenever the installed CLI is upgraded (the pre-commit hook records that version in `versions/openspec`). After upgrading it, run `openspec update` from the repo root and commit the regenerated files; skipping this leaves the committed instructions describing an older CLI's behavior.

## Conventions worth knowing

- Comments in this codebase explain _why_, not _what_ — match that style (see any function in `store.ts`).
- Don't add `data-testid` selection by text/class in e2e code — always thread a testid through `elements.ts`.
- Mock data (`VITE_ENABLE_MOCK_DATA`) is a dev/demo convenience, gated off by default — don't assume it's available or wire new features to depend on it.
- Formatting is enforced by a `pre-commit` hook (Prettier via lint-staged) — don't hand-format as part of a change, the hook re-stages the formatted result automatically. See `.prettierignore` before adding new prose/vendored content: OpenSpec artifacts, the frozen design handoff export, and files with hand-aligned whitespace-as-data are deliberately excluded.
- Commit messages auto-carry `Claude-Code-Version` / `OpenSpec-Version` trailers (via `prepare-commit-msg`), and `versions/claude-code` / `versions/openspec` hold the canonical, diffable per-tool version history — don't hand-edit either.

When raising PRs record the version of claude code and openspec used in the development of the change in the description.

## Verify

All of these must pass:

- `pnpm lint`
- `pnpm test`
- `pnpm build`
- `pnpm e2e`
- `sonar-check`, last, so it reads fresh coverage

## Process

One backlog item at a time, on a branch `feat/<item-slug>` from an up-to-date `main`. The items are in
[`BACKLOG.md`](BACKLOG.md). The OpenSpec change is named `b-<n>-<item-slug>`.

Run all eight steps in one go, from the user's prompt to the merged PR, without pausing between steps.
Stop and ask only when you cannot go on without the user:

- a review finding is a real trade-off with no clear answer in the docs (fix the clear ones, then ask about the rest);
- the item's outcome is ambiguous, or meeting it needs a change of scope the item does not call for;
- CI or a check fails and you cannot find the cause.

A finding you choose not to fix is not a reason to stop: give the reason in the retro.

The `openspec-*` skills say to stop: `openspec-propose` ends after planning and waits for a new
request, and `openspec-update-change` asks before each edit. This process overrides both. A prompt to
do a backlog item is the user's request for all eight steps, so when propose is done, go straight on
to apply without waiting, and make update edits without asking.

1. **Propose**: the user prompts with the item from `BACKLOG.md`. Set it to **In progress**. Run
   `/openspec-propose` with it to write `openspec/changes/<change>/` (proposal, design, spec deltas,
   tasks). You choose the design, within the engineering rules and `openspec/config.yaml`.
   Every "We know it's done when" check must map to a spec scenario.
   `openspec validate <change> --strict` must pass.
2. **Apply**: run `/openspec-apply-change` to work the tasks; done when every task you can do before the
   PR is ticked, every scenario has a passing test and Verify passes.
3. **Review**: run all three on the change since `main`:
   - `/openspec-verify-change`: does the code match the change's specs, design and tasks?
   - `/ponytail:ponytail-review`: is it correct, safe, tested and minimal?
   - `/code-review`: does it follow the engineering rules, and achieve the item's outcome?
4. **Fix**: fix every finding from any review (or record in the retro why not), and rerun Verify. If a
   fix changes the behaviour, update the change's spec deltas and tasks to match
   (`/openspec-update-change`).
5. **Draft PR**: commit (Conventional Commits), push, and open a draft PR so CI runs on it. Tick the change's CI
   task once the PR's checks are green; archive needs every task ticked.
6. **Archive**: run `/openspec-archive-change` so the spec deltas merge into `openspec/specs/` and the
   change moves to `openspec/changes/archive/`.
7. **Retro**: run `/ponytail:ponytail-debt`, then write `retrospectives/b-<n>-<item-slug>.md` with the
   five sections in [`retrospectives/README.md`](retrospectives/README.md).
8. **PR**: set the backlog item to **Done** with its PR, commit the archived change, the updated specs
   and the retro, push, fill in the PR body from `.github/pull_request_template.md` and mark the PR
   ready. Once the checks are green on
   the last commit, squash-merge it (`gh pr merge --squash`). Check before merging; never merge on red.

A change that alters no behaviour (docs, dependencies, tooling) needs no backlog item: use a `chore/` or
`docs/` branch and a PR, and pass Verify.

## Engineering rules

Follow the engineering rules, loaded here from `docs/rules/`. Say so before deviating.

If your tool does not expand the `@` lines below, open and read each of those files before you start.

@docs/rules/rules/core.md
@docs/rules/rules/security.md
@docs/rules/rules/operations.md
@docs/rules/rules/testing.md
@docs/rules/rules/docs.md
@docs/rules/rules/stack.md
@docs/rules/rules/subsystems.md
@docs/rules/rules/web.md
@docs/rules/rules/app.md

`docs/rules/` is vendored from github.com/prule/engineering-rules. **Never edit it here.** Change it upstream, then pull with `git subtree pull --prefix docs/rules https://github.com/prule/engineering-rules.git main --squash`. A PR that pulls it gets a merge commit, not a squash, so the `git-subtree-split` line survives for the next pull.

## Deviations from the rules

- No state library, React Router, Tailwind or shadcn/ui: `src/data/store.ts` is the only model and persistence layer, and routing is hash-based.

## Not yet aligned with the rules

These predate the engineering rules. They are gaps to close, not choices; do not copy them.

- No `./run` script; CI calls the pnpm scripts directly, and no pre-push hook runs them.
- No `.editorconfig`, duplication check or `pnpm audit`.
- ESLint, not oxlint.
- `noUncheckedIndexedAccess` is off, and external data isn't validated with Zod.
- No `axe` check in the e2e journeys.
- No in-app feedback.
