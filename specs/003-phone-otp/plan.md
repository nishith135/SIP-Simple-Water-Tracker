# Implementation Plan: Phone Sign-In With SMS Codes

Use Twilio Verify over HTTPS from FastAPI for SMS delivery and OTP validation. A signed, expiring challenge binds the provider verification ID and phone number to either sign-in or the authenticated account performing a link. Issue the existing Sip JWT only after provider approval and a committed identity write.

Keep Google accounts in `users`. Make email nullable and store one verified phone identity per user in `phone_identities`. The unique phone constraint prevents duplicates and account collisions. Use PostgreSQL counters for limits across API workers. The two supporting tables are specific to this authentication feature. Leave SMS endpoints unavailable until their provider settings are configured.

Keep React pages, hooks, and API calls in their existing layers. Test with a simulated provider and SQLite. Generate PostgreSQL migration SQL locally. Apply the migration to Supabase and send real SMS only with separate approval.
