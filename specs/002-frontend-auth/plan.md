# Implementation Plan: Frontend Sign-In and Profile

**Branch**: `002-frontend-auth` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

## Summary

Build a React frontend from the Stitch welcome and settings exports. Submit the Google credential to the existing FastAPI auth route, then load the authenticated profile.

## Technical Context

- Use React and Vite with plain CSS based on the Stitch tokens. Use Google's hosted Identity Services client to render the sign-in button.
- The Vite development server forwards `/api/auth/google` and `/api/me` to FastAPI on `127.0.0.1:8000`. A hosted frontend would need equivalent same-origin routing.
- Retain only the Sip access token in tab session storage. The Google credential is sent to FastAPI once. Profile state lives in memory.
- Verify API requests and failures with Node tests, then run lint, format, build, backend tests, and the local browser flow.

## Constitution Check

Keep pages, components, hooks, and API code separate. Reuse the backend's [existing contract](../001-google-auth-profile/contracts/api.md). Preserve Stitch layout and colors while using Google's supported button. The profile and preferences are read-only in this feature. PostgreSQL and the auth routes require no changes.

## Project Structure

- `frontend/src/pages/` contains the welcome and signed-in settings views.
- `frontend/src/components/` contains the Google sign-in button.
- `frontend/src/hooks/` manages auth and session state.
- `frontend/src/api/` handles requests and response checks.

## Design Decisions

Same-origin proxying avoids introducing CORS changes for local integration. Session storage survives tab refreshes and is cleared on sign-out. A transient profile error retains an existing token for retry. A rejected token is removed. Sign-out clears browser state and leaves server-side expiry to the existing stateless token contract.
