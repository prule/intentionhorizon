# app-feedback

## Purpose

Lets the user send a message to the developer from inside the app.

## Requirements

### Requirement: Feedback form in the menu

"Send feedback…" SHALL sit beside About in the app's menu and open a form inside the app, with a message and an optional email. The form SHALL NOT be sendable while the message is blank or already being sent.

#### Scenario: Blank message

- **WHEN** the message is empty or only spaces
- **THEN** Send is disabled

### Requirement: What is sent

Sending SHALL post the message, the email if one is given, and the app's name, version and commit to the shared Google Form. Nothing the user tracks SHALL be sent, and the form SHALL say that it uses Google Forms.

#### Scenario: Feedback sent

- **WHEN** the user sends a message
- **THEN** the form closes and empties, and the app says "Thanks, your feedback was sent."

### Requirement: A failed send keeps the text

When the message cannot be sent, the app SHALL say so and keep the text, reopening the form if the user closed it meanwhile.

#### Scenario: No connection

- **WHEN** the user sends a message while offline
- **THEN** the form stays open with an error and the text still in it
- **AND** Send tries again
