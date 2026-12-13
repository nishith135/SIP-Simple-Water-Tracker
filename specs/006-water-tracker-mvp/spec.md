# Water tracker MVP

- Signed-in users can log water, undo the latest displayed entry for today, and browse real daily history.
- Settings lets users change the daily goal in 100 ml steps, within the Stitch design's 1,000–5,000 ml range. The saved goal appears on Home and in Calendar.
- The celebration appears when today's total meets the saved goal. Undo and goal changes can return the user to the normal Home screen.
- The MVP exposes Google sign-in. Phone sign-in and linking require an explicit build setting until live SMS is verified. Reminder, streak, and install previews are outside the live MVP flow.

## Acceptance

Verify anonymous requests are rejected and two users cannot cross account boundaries. Verify quick-add, custom amount, undo, goal edits, goal achievement, reload, history, and sign-out at mobile width. Repeat sign-in and core checks on the HTTPS preview before deployment.
