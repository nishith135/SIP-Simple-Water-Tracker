# Tasks: Frontend Sign-In and Profile

## Setup

- [x] T001 Set up React, Vite, and the local FastAPI proxy in `frontend/`.

## User Story 1: Sign in and view the profile

- [x] T002 Connect the Google button on the Stitch welcome screen to `POST /auth/google`.
- [x] T003 Retrieve the authenticated profile through `GET /me` and display it on the Stitch settings screen.

## User Story 2: Restore or end a session

- [x] T004 Restore sessions on reload, handle expired tokens and temporary errors, and clear the local session on sign-out.

## Verification

- [x] T005 Run frontend auth tests, lint, formatting, and build, and rerun backend checks. Confirm the browser flow with a simulated Google credential and API responses.
- [ ] T006 Verify the signed-in flow in a browser with a real Google account and local PostgreSQL.
