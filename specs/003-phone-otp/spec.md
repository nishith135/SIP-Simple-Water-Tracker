# Feature Specification: Phone Sign-In With SMS Codes

**Feature**: `003-phone-otp`

**Updated**: 2026-12-11

**Status**: Draft

## User Scenarios & Testing

### User Story 1 - Sign in or register by phone (P1)

A visitor uses the phone they already carry to verify a number and access Sip without a password or a Google account.

**Independent test**: Verify a new number, sign out, and verify it again. Check that both sign-ins open the same account with the same preferences.

1. Given a visitor with an unused international phone number, when they verify a fresh SMS code, then Sip creates one account and signs them in.
2. Given a previously verified number, when its owner verifies a fresh code, then Sip opens the existing account and preserves its preferences.
3. Given two users who verify different numbers from separate browser sessions, when they open their profiles, then each sees only their own account.

### User Story 2 - Link a number to an existing account (P1)

A person signed in with Google links a verified phone number from Settings so they can use either method to access the same Sip account.

**Independent test**: Link an unused number from Settings, sign out, and use phone sign-in. Compare the resulting account and preferences with the original Google account.

1. Given a signed-in Google user, when they verify an unused number in Settings, then later Google and phone sign-ins both open that account.
2. Given a number already assigned to another account, when a signed-in user tries to link it, then Sip declines the request and preserves the original link.
3. Given a signed-out visitor or a signed-in user from another account, when they try to complete a link started for the original account, then no link is created.

### User Story 3 - Recover from verification errors (P1)

A visitor can correct a typo or request a fresh code. Google sign-in remains available if SMS delivery is unavailable.

**Independent test**: Submit a wrong code, let a verification request expire, then request a fresh code. Check that only a valid verification grants access.

1. Given a wrong, expired, previously accepted, or unrelated code, when the visitor submits it, then Sip refuses access or linking and explains how to retry.
2. Given a visitor who reaches a resend or verification limit, when they try again immediately, then Sip asks them to wait and sends no additional SMS for a blocked resend.
3. Given an SMS delivery outage, when the visitor requests a code, then Sip offers a retry and the visitor can still choose Google sign-in.

### Edge Cases

- An invalid or incomplete international number is rejected before a code is sent.
- A second number cannot replace an existing linked number through this feature.
- Phone sign-in and linking are available to mobile browsers over a secure connection. An insecure network preview explains why phone authentication is unavailable.

## Requirements

### Functional Requirements

- **FR-001**: Send a verification code to a valid international phone number. Grant account access only after successful verification.
- **FR-002**: Create one account on first verified phone sign-in. Reuse that account and its preferences on subsequent sign-ins with the same number. Each verified number belongs to one account, and each account can have one linked number.
- **FR-003**: Link a number only when the signed-in account that started the request verifies it. Reject links that would take over a number already assigned to another account or replace a number already linked to the current account.
- **FR-004**: Reject wrong, expired, used, or unrelated verification and limit repeated sends and guesses. Provide a clear way to retry when allowed. Keep SMS codes out of stored account records and logs.
- **FR-005**: Keep Google sign-in available independently of SMS delivery. Give either successful sign-in method access only to its account.
- **FR-006**: Support phone sign-in and linking in mobile browsers with an encrypted connection, and explain the restriction when the connection is insecure.

### Key Entities

- **Sip account**: A user's profile and preferences. A phone-only account can exist without an email address.
- **Verified phone number**: A unique sign-in identity belonging to one Sip account.
- **Verification request**: A time-limited attempt to sign in or link a number, scoped to the requested action.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Three successful sign-ins using the same number open the same account with its preferences intact. Two different numbers in separate sessions open two distinct profiles.
- **SC-002**: After linking an unused number, one successful Google sign-in and one successful phone sign-in open the same account. An attempted link from another account leaves that association intact.
- **SC-003**: In one test each for wrong, expired, previously accepted, and unrelated verification, zero attempts grant access or create a link. A blocked resend results in zero additional SMS messages.
- **SC-004**: A visitor on a supported mobile browser can complete phone sign-in in two steps after choosing the phone option. During a simulated SMS outage, the Google option remains available and a Google user can reach their profile.

## Assumptions

- The user can receive SMS at the submitted number. Phone-only registration requires a verified number and does not require a Google account.
- Linking starts from Settings while the user is already signed in. Recovery, account merging, unlinking, and number replacement are outside this feature.
