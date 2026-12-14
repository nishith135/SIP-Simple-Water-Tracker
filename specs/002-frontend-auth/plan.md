# Implementation Plan: Frontend Sign-In and Profile

**Branch**: `002-frontend-auth` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

## Summary

Build a React frontend from the Stitch welcome and settings exports. Submit the Google credential to the existing FastAPI auth route, then load the authenticated profile.

## Technical Context

- Use React and Vite with plain CSS based on the Stitch tokens. Use Google's hosted Identity Services client to render the sign-in button.
- The Vite development server forwards `/api/auth/google` and `/api/me` to FastAPI on `127.0.0.1:8000`. A hosted frontend would need equivalent same-origin routing.
- Store the Google user's Sip token in a Secure, HttpOnly, SameSite=Strict host cookie. Restore the profile through the existing /me endpoint. Keep only a session-change marker in local storage.
- Verify API requests and failures with Node tests, then run lint, format, build, backend tests, and the local browser flow.

## Constitution Check

Keep pages, components, hooks, and API code separate. Reuse the backend's [existing contract](../001-google-auth-profile/contracts/api.md). Preserve Stitch layout and colors while using Google's supported button. The profile and preferences are read-only in this feature. PostgreSQL and the auth routes require no changes.

## Project Structure

- `frontend/src/pages/` contains the welcome and signed-in settings views.
- `frontend/src/components/` contains the Google sign-in button.
- `frontend/src/hooks/` manages auth and session state.
- `frontend/src/api/` handles requests and response checks.

## Design Decisions

Use same-origin requests with an explicit browser-client header for cookie creation, restoration and removal. Keep legacy tab tokens usable through expiry or sign-out. Compare a free Vercel preview in Singapore with Render after idle and when warm before switching traffic.
