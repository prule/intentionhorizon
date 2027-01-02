# app-version

## Purpose

Setting the app version at release, injecting it and the commit into the bundle, and displaying them in About, with a safe fallback when git metadata is absent.

## Requirements

### Requirement: Version set by the release

The app version SHALL be the `version` in `package.json`, read at build time. Only release-please's release pull request SHALL change it, from the Conventional Commits merged to `main` since the last release.

#### Scenario: Version read from the release

- **WHEN** the app is built with `version` `1.118.0` in `package.json`
- **THEN** the app's version is `1.118.0`

#### Scenario: A merge that is not released

- **WHEN** a pull request is merged to `main` and the release pull request is not
- **THEN** the version is unchanged, and the commit tells the two builds apart

### Requirement: Short commit hash injected

The build SHALL inject the short commit hash of the built `HEAD` alongside the version so a specific build can be identified.

#### Scenario: Commit hash accompanies the version

- **WHEN** the app is built at commit `a1b2c3d`
- **THEN** the short hash `a1b2c3d` is available to the app as a build-time constant
- **AND** it is displayed with the version

### Requirement: Build-time injection via Vite define

Version and commit-hash values SHALL be injected as build-time constants via Vite `define`, with no runtime git or filesystem access from the app bundle.

#### Scenario: Values are compile-time constants

- **WHEN** the bundle is built
- **THEN** the version and hash are baked into the JavaScript as literal constants
- **AND** the running app performs no git or network call to obtain them

### Requirement: Graceful fallback when git metadata is unavailable

When git metadata cannot be read (e.g. a non-git source tarball, or `git` not on PATH), the build SHALL NOT fail; the commit hash MUST be empty.

#### Scenario: Missing git leaves out the commit

- **WHEN** the build runs where the `git` binary or the repository is unavailable
- **THEN** the build completes successfully
- **AND** the app displays the version alone

### Requirement: Version shown in About

About SHALL open from the app's menu on every screen: the sidebar on a wide viewport, and the More menu in the tab bar on a narrow one. It SHALL show the version, the short commit hash and a link to the source on GitHub.

#### Scenario: About from the sidebar

- **WHEN** the user chooses "About" in the sidebar
- **THEN** the "About Intention Horizon" dialog shows the version and short commit hash, with a "Source on GitHub" link

#### Scenario: About on a phone

- **WHEN** the user opens More in the tab bar and chooses "About"
- **THEN** the same dialog opens in place of the menu
