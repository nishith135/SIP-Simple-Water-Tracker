# Test Sip sign-in locally

1. Configure `backend/.env` and a local PostgreSQL database using the backend instructions in `AGENTS.md`. The database must have the current Alembic migration.
2. From `backend/`, run `python -m uvicorn app.main:app --port 8000`.
3. From `frontend/`, copy `.env.example` to `.env.local` and set `VITE_GOOGLE_CLIENT_ID` to the same **web application** client ID as the backend's `GOOGLE_CLIENT_ID`. Register `http://localhost` and `http://localhost:5173` as authorized JavaScript origins on that Google client. The client ID is public. The backend JWT secret stays on the server.
4. From `frontend/`, run `npm ci` and `npm run dev`, then open `http://localhost:5173`.
5. Sign in with Google, confirm that Settings shows the correct account, then refresh the same tab. Sign out and confirm that refreshing again shows the welcome screen.

Frontend verification commands are `npm test`, `npm run lint`, `npm run format:check`, and `npm run build`.
