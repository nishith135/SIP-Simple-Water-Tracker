# Water logging and history

Signed-in users can record 150, 250, or 500 ml on Home or enter an amount from 50 to 2,000 ml on the Custom Amount screen. Home shows the total and goal for the user's current day. Calendar shows the user's saved entries for a selected date, including empty days. Use the account timezone to determine day boundaries and UTC to store timestamps.

## Acceptance

- Saved amounts appear on Home immediately and remain after refresh.
- The same submission retried after a network failure creates one entry.
- Invalid amounts are rejected. Users can only read and add their own entries.
- Calendar shows actual entries for the selected date instead of sample data.

## Implementation

Use the existing FastAPI bearer session. Add a PostgreSQL `water_logs` table and index through Alembic, ownership-scoped repository queries, and a React hook for reading and saving entries. Verify boundaries, retry behavior, and account isolation locally. Apply remote migrations only after separate approval.
