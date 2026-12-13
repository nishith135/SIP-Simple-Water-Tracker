# Test the MVP and prepare an HTTPS preview

Run both local development servers and open `http://localhost:5173`. Sign in, log a quick amount, log a custom amount, and check Calendar. Adjust the goal in Settings, reach it, then undo the last sip and confirm Home and Calendar reflect the change. Reload and sign out. Repeat with another account to check isolation.

For an HTTPS host, build the frontend with the public Google web client ID in `VITE_GOOGLE_CLIENT_ID`. Set the backend's `SIP_FRONTEND_DIST` process environment variable to the absolute path of the built frontend directory and run FastAPI. This serves the frontend and `/api` on one origin. Configure HTTPS on the host and add its exact origin to the Google client. Reuse the configured Supabase database at revision `0003_water_logs`. Keep the database URL and signing secret in the host's server-side settings.

Use `VITE_PHONE_AUTH_ENABLED=false` for the MVP until live SMS is verified. Reminders, installation and streaks remain outside this release.

## Render Free preview

1. Push the reviewed MVP branch, including `render.yaml`, `frontend/`, and the Stitch sources in `design/`. In Render, create a Blueprint from that branch and confirm the service uses **Free**.
2. In Render, enter the Supabase `DATABASE_URL` and public `GOOGLE_CLIENT_ID`. Render generates its own signing secret. The Blueprint uses the same Google client ID during the frontend build and at runtime.
3. After the first deploy, add the service's exact HTTPS origin to Google's authorized JavaScript origins. Open that URL in Safari and test Google sign-in, one water entry, and the daily total after refresh.

The Blueprint expects database revision `0003_water_logs`. Run schema changes separately with approval before deploying code that requires them. Render sets the hosted port through `PORT`. Local development still uses port 8000.
