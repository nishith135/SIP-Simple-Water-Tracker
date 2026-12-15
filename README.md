# Sip

**Small sips. Big habit.**

Sip is a mobile-first water tracker built as an installable web app. It helps people record water throughout the day, keep a daily goal, and review their history. The frontend is React and Vite, the API is FastAPI, and PostgreSQL stores accounts, preferences, and water logs.

## Screenshots

| Welcome | Calendar |
| --- | --- |
| ![Sip welcome screen](screenshots/welcome.png) | ![Sip calendar and daily water history](screenshots/calendar.png) |

Screenshots are captured from the checked-in Stitch screen designs. The calendar image shows example design data.

## What works

- Sign in with Google. Google ID tokens are verified by the backend.
- Stay signed in across browser restarts with a 30-day, Secure, HttpOnly, SameSite cookie.
- Record a drink with quick amounts or a custom amount, and undo a recent entry.
- Set a daily water goal and see progress update on Home and Calendar.
- View daily water history in the calendar.
- Shuffle water facts on the welcome screen and move between facts with a swipe.
- Keep each account's profile and water history private from other accounts.

Phone sign-in is behind a build flag and requires Twilio Verify credentials. SMS, push reminders, and the reminder prompts in the design exports are not enabled in the current hosted flow.

## Project layout

```text
backend/
  app/
    core/          Settings, database, auth security, timing
    models/        SQLAlchemy mappings
    repositories/  Database access
    routes/        FastAPI HTTP routes
    schemas/       Request and response validation
    services/      Authentication, water logging, facts, and profile rules
  alembic/         PostgreSQL migrations
  tests/           Backend tests
frontend/
  src/
    api/           Browser API clients
    components/    Shared screen components
    hooks/         Authentication and water state
    pages/         Welcome and signed-in screens
  tests/           Frontend API and behavior tests
design/             Original Stitch HTML screen exports
specs/              Spec Kit feature specifications and plans
screenshots/        README screenshots
```

The API follows routes → services → repositories → models. Frontend screens use hooks and API clients to communicate with the backend. PostgreSQL migrations are managed with Alembic.

## Run locally

### Requirements

- Python 3.12 or newer
- Node.js 20.19+, 22.13+, or 24+
- PostgreSQL
- A Google OAuth web client ID

### Backend

Create a virtual environment, install the backend with development tools, and configure its environment:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e '.[dev]'
Copy-Item .env.example .env
```

Set the following values in `backend/.env`:

```dotenv
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
JWT_SECRET=generate-a-long-random-secret
```

URL-encode reserved characters in the database username or password. Keep the `.env` file private and out of Git.

Apply the migrations and start FastAPI:

```powershell
python -m alembic upgrade head
python -m uvicorn app.main:app --reload
```

The API listens at `http://localhost:8000`.

### Frontend

In a second terminal:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
```

Set `VITE_GOOGLE_CLIENT_ID` in `frontend/.env` to the same Google OAuth web client ID. Then start Vite:

```powershell
npm run dev
```

Open `http://localhost:5173`. Add this exact origin to **Authorized JavaScript origins** in the Google OAuth client. Vite proxies local API requests to FastAPI.

## Configuration

| Variable | Used by | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Backend | PostgreSQL connection string |
| `GOOGLE_CLIENT_ID` | Backend and deployment build | Verify Google ID tokens and render Google sign-in |
| `JWT_SECRET` | Backend | Sign Sip's 30-day session tokens |
| `TWILIO_VERIFY_SERVICE_SID` | Backend, optional | Twilio Verify service for SMS codes |
| `TWILIO_API_KEY_SID` | Backend, optional | Server-side Twilio API key |
| `TWILIO_API_KEY_SECRET` | Backend, optional | Server-side Twilio API secret |
| `VITE_GOOGLE_CLIENT_ID` | Frontend build | Google Identity Services web client |
| `VITE_PHONE_AUTH_ENABLED` | Frontend build | Show phone sign-in controls when set to `true` |

Use `backend/.env.example` and `frontend/.env.example` as templates. Do not commit real credentials.

## HTTP API

Authenticated routes accept the Sip session. Browser requests use the HttpOnly session cookie; API clients may use `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/auth/google` | Verify Google sign-in and create or find a Sip account |
| `GET` | `/me` | Read the signed-in user's profile |
| `PATCH` | `/me/goal` | Update the daily water goal |
| `DELETE` | `/auth/session` | Clear the browser session |
| `GET` | `/water/day` | Read today's water total and entries |
| `POST` | `/water/logs` | Record a water entry |
| `DELETE` | `/water/logs/{id}` | Remove an entry owned by the signed-in user |
| `GET` | `/facts/random` | Get a water fact |

Phone verification routes are included in the backend and documented in the phone-auth spec. They require Twilio configuration and should be enabled only when the live SMS flow is ready to test.

## Checks

Run backend checks from `backend/`:

```powershell
python -m pytest
python -m ruff check .
python -m ruff format --check .
```

Run frontend checks from `frontend/`:

```powershell
npm test
npm run lint
npm run format:check
npm run build
```

## Specifications and design

Feature requirements and implementation plans live in `specs/`. Sip uses the Spec Kit workflow and the project constitution at `.specify/memory/constitution.md`. Original screen exports are in `design/stitch_sip_water_tracker_design/`.

## Deployment

The repository includes a Render Blueprint in `render.yaml`. Configure `DATABASE_URL`, `GOOGLE_CLIENT_ID`, and `JWT_SECRET` as server environment variables. Set the exact hosted HTTPS origin in the Google OAuth web client. Never place database credentials or signing secrets in frontend variables.

## License

No license has been added yet.
