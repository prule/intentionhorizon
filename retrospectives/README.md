# retrospectives

One record per backlog item, written at step 7 of the process in [`CLAUDE.md`](../CLAUDE.md) and
committed with the item's PR.

- **File name:** `b-<n>-<item-slug>.md`.
- **Format:** five sections, with "None" under a section that has nothing to report:
  - **Caught by review**: each finding from `/openspec-verify-change`, `/ponytail:ponytail-review` and
    `/code-review`, and how it was fixed, or why it was not.
  - **Surprises**: each failed check or bug found while building, with its cause, or "cause unknown".
  - **Spec drift**: each place the code had to differ from the proposed specs, design or tasks, and why.
  - **Shortcuts taken**: each `shortcut:` comment the item added (`/ponytail:ponytail-debt` lists
    them), with its file, its limit and when to upgrade.
  - **Lessons**: what to do differently next time.
- **Acting on lessons:** a lesson that comes back is a rule or doc that isn't working. Fix that input
  (`CLAUDE.md`, `openspec/config.yaml`, or the engineering rules upstream) in a PR, not the code.
