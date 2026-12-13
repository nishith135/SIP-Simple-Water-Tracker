# Tasks: Phone Sign-In With SMS Codes

**Inputs**: [Specification](spec.md), [plan](plan.md), and [quickstart](quickstart.md).

## Phase 1 — Setup

- [x] T001 Document optional server-only Twilio Verify credentials and a six-digit verification service in `backend/.env.example` and `specs/003-phone-otp/quickstart.md`.

## Phase 2 — Foundations

- [x] T002 Add nullable email and unique verified phone identities with shared rate-limit counters in `backend/app/models/user.py`, `backend/app/models/phone_auth.py`, and `backend/alembic/versions/0002_phone_auth.py`; register models in `backend/alembic/env.py`.
- [x] T003 [P] Add configurable Twilio Verify over HTTPS with bounded requests and a disabled-by-default provider path in `backend/app/core/config.py` and `backend/app/services/twilio_verify.py`.
- [x] T004 Implement transactional phone identity writes and send/check counters in `backend/app/repositories/phone_repository.py`; bind signed, expiring challenges to the number and action and enforce HTTPS or local loopback in `backend/app/services/phone_auth.py` and `backend/app/routes/phone_auth.py`.

## Phase 3 — US1: Sign in or register by phone (P1, MVP)

**Independent test**: Verify an unused number, then sign out and sign in twice more. Check that all three sessions open the same account and preserve preferences. Verify a second number and confirm separate profiles.

- [x] T005 [US1] Wire phone start and verification to the existing session and profile contract in `backend/app/schemas/auth.py`, `backend/app/schemas/user.py`, `backend/app/routes/phone_auth.py`, `backend/app/services/phone_auth.py`, and `backend/app/main.py`.
- [x] T006 [US1] Add phone sign-in to Welcome, forward the local API requests, and load the signed-in profile in `frontend/vite.config.js`, `frontend/src/api/auth.js`, `frontend/src/hooks/useAuth.js`, and `frontend/src/pages/Welcome.jsx`.
- [x] T007 [US1] Check first-time registration, returning sign-in, and two-number profile isolation with a simulated provider in `backend/tests/test_phone_auth_routes.py` and `frontend/tests/auth.test.js`.
- [ ] T008 [US1] Extend the returning-user scenario to three successful sign-ins and explicitly assert that preferences survive all three in `backend/tests/test_phone_auth_routes.py`.

## Phase 4 — US2: Link a number to an existing account (P1)

**Independent test**: Link an unused number from a Google account. Sign out and use each method to open the same profile. Try linking that number from a different account and confirm the original link remains.

- [x] T009 [US2] Require the session that started the link, preserve the original owner, and surface linking in Settings through `backend/app/routes/phone_auth.py`, `backend/app/services/phone_auth.py`, `backend/app/repositories/phone_repository.py`, and `frontend/src/pages/Settings.jsx`.
- [x] T010 [US2] Verify rejection of signed-out and mismatched accounts, successful access to a linked profile, and protection against reassignment in `backend/tests/test_phone_auth_routes.py`.

## Phase 5 — US3: Recover from verification errors (P1)

**Independent test**: Try wrong, expired, reused, and unrelated verification. Check that none issue a session or link. Hit the resend limit, then simulate an SMS outage and verify that Google remains usable.

- [x] T011 [US3] Add retry and secure-origin messaging for phone verification in `frontend/src/components/PhoneAuthForm.jsx`, `frontend/src/hooks/usePhoneAuth.js`, and `frontend/src/styles.css`.
- [x] T012 [US3] Verify rejected code, expiration, replay, mismatched action, invalid number, throttling, HTTPS enforcement, and provider outage handling in `backend/tests/test_phone_auth_routes.py`.
- [ ] T013 [US3] Add one regression scenario that simulates an SMS outage and then completes Google sign-in and profile retrieval in `backend/tests/test_phone_auth_routes.py`, reusing the verification mock pattern in `backend/tests/test_auth_routes.py`.

## Phase 6 — Cross-cutting verification and rollout

- [x] T014 [P] Verify lint, formatting, backend and frontend suites, the frontend build, and offline SQL generation for `backend/alembic/versions/0002_phone_auth.py` using `backend/pyproject.toml` and `frontend/package.json`.
- [ ] T015 Reconcile the constitution's unauthenticated-route exceptions and table list with phone auth in `.specify/memory/constitution.md` and `constitution.md`, with approval for the governance change.
- [ ] T016 With approval for the target Supabase database, apply and verify `backend/alembic/versions/0002_phone_auth.py`; follow the rollout steps in `specs/003-phone-otp/quickstart.md`.
- [ ] T017 With configured Twilio credentials and separate approval to send live SMS, verify phone sign-in and linking in Safari over HTTPS by following `specs/003-phone-otp/quickstart.md`.

## Dependencies and execution order

- Setup → foundations → US1 → US2. US3 shares the foundations and uses the US1 sign-in flow for its end-to-end check.
- The remaining US1 and US3 regression tasks share the same test file, so run T008 before T013. T015 can be reviewed alongside those tests.
- Complete the story checks and T015 before applying the migration. Complete T016 before the live SMS check in T017.

## Parallel opportunities

- **US1**: After the contract is established, backend scenarios in `backend/tests/test_phone_auth_routes.py` and request checks in `frontend/tests/auth.test.js` can run independently.
- **US2**: The Settings interaction and backend account-binding checks can proceed in parallel once the link request and response are agreed.
- **US3**: Frontend retry messaging and backend failure scenarios can run in parallel once the error statuses are agreed.

## Implementation strategy

The MVP is US1 on a local test environment with a simulated SMS provider. Add account linking in US2, then complete the failure and Google fallback checks in US3 before live rollout.
