# Tasks: Frontend Sign-In and Profile

## Setup

- [x] T001 Set up React, Vite, and the local FastAPI proxy in `frontend/`.

## User Story 1: Sign in and view the profile

- [x] T002 Connect the Google button on the Stitch welcome screen to `POST /auth/google`.
- [x] T003 Retrieve the authenticated profile through `GET /me` and display it on the Stitch settings screen.

## User Story 2: Restore or end a session

- [x] T004 Restore sessions on reload, handle expired tokens and temporary errors, and clear the local session on sign-out.

## Verification

- [x] Restore Google sessions with a persistent cookie and clear it on sign-out.
- [ ] Build the Vercel static frontend and Singapore API preview and measure first-load and first-operation latency against Render.

For the hosted check, link the repository root to a Vercel Hobby project. Set
`GOOGLE_CLIENT_ID`, a preview-only `JWT_SECRET` and a test `DATABASE_URL` in
the Preview environment. Register the preview's stable HTTPS origin on the Google
web client. Compare the document load and first water operation after idle on both
hosts, then repeat while warm. Close and reopen the browser to check session
restore, sign out and reopen once more to check that it stays signed out.

- [x] T005 Run frontend auth tests, lint, formatting, and build, and rerun backend checks. Confirm the browser flow with a simulated Google credential and API responses.
- [ ] T006 Verify the signed-in flow in a browser with a real Google account and local PostgreSQL.
