# Spec and test phone sign-in

## Spec Kit in Codex

1. Use `$speckit-specify Let Sip users sign up or sign in by entering an SMS code. Keep Google sign-in. Let a signed-in user verify and link their number. Cover invalid and expired codes, retries, and account isolation.` Give it user behavior and acceptance criteria.
2. Review `spec.md`. Use `$speckit-clarify` when product choices are unresolved, such as whether the same number can belong to two accounts.
3. Use `$speckit-plan Use Twilio Verify for SMS, keep Sip's FastAPI sessions, and use Supabase only for PostgreSQL.` Review the schema and security decisions in `plan.md`.
4. Use `$speckit-tasks` to generate `tasks.md`, then `$speckit-implement` after approving the plan.

## Follow one OTP request

`POST /auth/phone/start` validates the number and applies shared limits before asking Twilio to send an SMS. Sip signs the provider's verification ID, phone, purpose, and expiry into a challenge. The browser holds the challenge while the user enters the code. `POST /auth/phone/verify` checks the challenge and asks Twilio to verify the code. Only a provider-approved check can create or find an account and issue a Sip session. The link endpoints additionally bind the challenge to the current signed-in account.

## Test environments

- Backend tests use an isolated database and simulated Twilio responses. They can run without Twilio credentials or SMS charges.
- For a live test, create a Twilio Verify service with six-digit codes. Set `TWILIO_VERIFY_SERVICE_SID`, `TWILIO_API_KEY_SID`, and `TWILIO_API_KEY_SECRET` in `backend/.env`, apply the approved database migration, and restart FastAPI. Use a phone number and test SMS authorized for the selected Twilio account.
- Desktop development works on loopback. To test in Safari, serve the frontend and API through the same HTTPS origin. The TLS-terminating proxy must overwrite forwarded headers, and FastAPI should trust forwarded scheme and addresses only from that proxy. The Vite HTTP Wi-Fi preview blocks phone authentication.
- The live migration and test SMS remain pending approval.
