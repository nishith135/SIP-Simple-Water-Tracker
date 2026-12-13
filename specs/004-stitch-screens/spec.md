# Feature Specification: Integrate the Stitch Screens

- After a successful sign-in, open Home. The signed-in user can move between Home, Calendar, and Settings with the supplied tab bar.
- Render all eight supplied exports. Open Custom Amount from Home and the two install guides from Settings. Make the Goal Reached design available as a preview.
- Read the user profile, daily goal, timezone, and reminder preferences from the existing auth flow. Preserve Google sign-in, phone sign-in, phone linking, and sign-out.
- Clearly label example hydration and calendar information. Settings edits, water logging, notifications, and installation depend on future features. Users can explore and back out of the supplied screens without saving mock data.

## Acceptance checks

- All eight exports render at phone width. The navigation and back buttons connect the screens.
- A successful sign-in opens Home and exposes only the signed-in user's profile in Settings.
- Activities without a backend show their preview status and never suggest that sample data was saved.

## Integration and verification

- The frontend renders the supplied exports from `design/stitch_sip_water_tracker_design/`. React handles navigation, auth, and live profile data. The exports' scripts are excluded from rendering.
- Open Welcome, sign in, and confirm Home opens first. Use its custom amount and goal preview controls, then open Calendar and Settings. Use Settings to reach the iPhone and Android install guides.
- To regenerate the compiled design styles after changing the exports or Tailwind tokens, run this from `frontend/`.

  ```powershell
  npm.cmd exec --yes --package tailwindcss@3.4.19 -- tailwindcss -c stitch.tailwind.cjs -i src/stitch.input.css -o src/stitch.generated.css --minify
  ```
