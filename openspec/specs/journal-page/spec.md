# journal-page

## Purpose

The daily entry page — where the user records and reviews intentions for a given day — is presented to users as "Journal". It is named consistently across all navigation and headings, and provides a control to return the viewed day to today after browsing past days.

## Requirements

### Requirement: Daily entry page is named Journal
The system SHALL present the daily entry page under the name "Journal" in all user-visible navigation and headings, including the tab bar, the sidebar, and the page's screen header.

#### Scenario: Page is labelled Journal in navigation
- **WHEN** the user views the tab bar or sidebar
- **THEN** the daily entry page is labelled "Journal"

#### Scenario: Page header reads Journal
- **WHEN** the user is on the daily entry page
- **THEN** the screen header title reads "Journal"

### Requirement: Return-to-today control
The system SHALL provide a control on the Journal page that resets the viewed day to today. The control SHALL be available only when the viewed day is not today, and SHALL be hidden or disabled when the viewed day is already today.

#### Scenario: Control returns the user to today
- **WHEN** the user has navigated to a past day on the Journal page
- **AND** the user activates the return-to-today control
- **THEN** the viewed day resets to today
- **AND** the Journal page shows today's intentions

#### Scenario: Control is unavailable on today
- **WHEN** the viewed day on the Journal page is today
- **THEN** the return-to-today control is hidden or disabled

#### Scenario: Control appears after navigating back
- **WHEN** the user navigates from today to a past day on the Journal page
- **THEN** the return-to-today control becomes available

### Requirement: Scroll position preserved on completion toggle
The system SHALL preserve the Journal page's current scroll position when the user toggles an intention's completion state. Toggling completion SHALL refresh the displayed data (completion state and counts) without resetting the scroll view to the top.

#### Scenario: Completing an intention near the bottom keeps the view in place
- **WHEN** the user has scrolled to the bottom of the Journal page
- **AND** the user toggles an intention's completion
- **THEN** the scroll position remains where it was
- **AND** the toggled intention reflects its new completion state

#### Scenario: Day summary still updates after toggling
- **WHEN** the user toggles an intention's completion on the Journal page
- **THEN** the "X of Y intentions complete" summary and category counts update to reflect the change
- **AND** the scroll position does not change

### Requirement: Journal opens on today
The system SHALL open the Journal page on today's date every time the app is
launched. The viewed day SHALL NOT be persisted across launches; navigating to a
past day during a session SHALL NOT affect which day the Journal opens on next
launch.

#### Scenario: App opens on today
- **WHEN** the user launches the app and views the Journal page
- **THEN** the viewed day is today

#### Scenario: Past day is not restored after relaunch
- **WHEN** the user has navigated to a past day on the Journal page
- **AND** the user closes and relaunches the app
- **THEN** the Journal page opens on today, not the previously viewed past day

### Requirement: Sticky Journal header
The system SHALL keep the Journal page header and date navigator pinned to the
top of the page while the intention list scrolls beneath them, so that the
viewed day and the return-to-today control remain visible at all scroll
positions. This SHALL apply on both the mobile and desktop layouts.

#### Scenario: Header stays visible while scrolling
- **WHEN** the user scrolls the intention list on the Journal page
- **THEN** the header and date navigator remain pinned at the top
- **AND** the viewed day and return-to-today control remain visible

### Requirement: Not-today visual indicator
The system SHALL display a distinct visual indicator on the Journal page when the
viewed day is not today, so the user does not mistakenly record entries against
the wrong day. The indicator SHALL be an amber tint applied to the pinned header
region. When the viewed day is today, the header SHALL use its normal
(non-tinted) background.

#### Scenario: Header is tinted on a past day
- **WHEN** the viewed day on the Journal page is not today
- **THEN** the pinned header region is tinted amber

#### Scenario: Header is not tinted on today
- **WHEN** the viewed day on the Journal page is today
- **THEN** the header region uses its normal background with no amber tint

### Requirement: Jump-to-month picker
The system SHALL provide a control on the Journal page that opens a popup dialog listing every month/year period that contains at least one recorded completion, so the user can navigate directly to a past period without stepping one day at a time. The dialog SHALL only list periods that have at least one recorded completion, and SHALL NOT list periods with no data.

#### Scenario: Opening the picker shows periods with data

- **WHEN** the user activates the "jump to month" control on the Journal page
- **THEN** a popup dialog opens listing each month/year that has at least one recorded completion
- **AND** months with no recorded completions are not listed

#### Scenario: Selecting a month navigates the Journal page

- **WHEN** the user selects a month/year from the picker dialog
- **THEN** the dialog closes
- **AND** the Journal page's viewed day changes to a day within that month that has recorded data
- **AND** the pinned header and date label update to reflect the newly viewed day

#### Scenario: Picker is unavailable with no historical data

- **WHEN** the user has no recorded completions on any day
- **THEN** the "jump to month" control is hidden or disabled

### Requirement: Previous-day navigation bounded by data availability
The system SHALL allow the user to step the Journal page's viewed day backward one day at a time, bounded only by the earliest date that has a recorded completion, rather than by a fixed number of days. When there is no recorded data at all, backward navigation SHALL be disabled.

#### Scenario: Stepping back stops at the earliest day with data

- **WHEN** the user repeatedly activates the previous-day control on the Journal page
- **THEN** the viewed day steps back one day at a time
- **AND** the previous-day control becomes disabled once the viewed day reaches the earliest day that has a recorded completion

#### Scenario: Stepping back beyond old fixed limits is possible when data exists

- **WHEN** the user has recorded completions further back than any previously fixed day-count limit
- **THEN** the previous-day control remains enabled until the viewed day reaches the earliest day with a recorded completion

#### Scenario: Previous-day control disabled with no data

- **WHEN** the user has no recorded completions on any day
- **THEN** the previous-day control is disabled

### Requirement: Forward day-step navigation unchanged
The system SHALL continue to allow the user to step the Journal page's viewed day forward one day at a time, bounded by today; the next-day control SHALL remain disabled when the viewed day is already today.

#### Scenario: Next-day control disabled on today

- **WHEN** the viewed day on the Journal page is today
- **THEN** the next-day control is disabled

#### Scenario: Next-day control steps forward one day

- **WHEN** the viewed day on the Journal page is before today
- **AND** the user activates the next-day control
- **THEN** the viewed day advances by exactly one day
