# Feature Specification: Frontend Sign-In and Profile

**Feature Branch**: `002-frontend-auth`

**Created**: 2026-12-10

**Status**: Approved for implementation

## User Scenarios & Testing

### User Story 1 - Sign in from the welcome screen (P1)

A visitor opens the approved Sip welcome screen, continues with Google, and sees their real Sip profile. If sign-in fails, the visitor stays on the welcome screen and can try again.

### User Story 2 - Restore or end a session (P1)

A signed-in visitor can reload the same tab and see their profile again. An expired session returns them to the welcome screen. Signing out clears the session from that tab and returns them to welcome.

### Edge Cases

- If Google sign-in is unavailable, show a clear error. If profile loading fails temporarily, offer a retry.
- Loading must never display another user's profile or sample account values.

## Requirements

- **FR-001**: Use the approved Stitch welcome and settings designs on a mobile-width screen.
- **FR-002**: Accept a Google credential and the browser's timezone for sign-in through Sip's backend.
- **FR-003**: Show the authenticated person's name, email, timezone, daily goal, and reminder preferences from the profile endpoint.
- **FR-004**: Handle loading, sign-in rejection, session expiration, transient profile failures, and local sign-out.

### Key Entities

- **Session**: A Sip bearer credential retained in the current browser tab across reloads.
- **Profile**: The current user's read-only identity and settings from the existing API.

## Success Criteria

- A successful sign-in displays the profile returned for that session. Reloading the tab restores it while the session is valid.
- A rejected sign-in, expired session, or local sign-out never displays the authenticated profile.

## Assumptions

- A Google web client is configured for the local frontend origin. Authentication uses the existing Sip backend contract.
- Water logging, calendars, notifications, and editing settings are outside this feature.
