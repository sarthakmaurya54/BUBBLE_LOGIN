# Bubble Login (V4)

An intentionally unusable login screen. Three glossy green bubbles float away from your cursor. Only the true **emerald** one logs you in.

## Run
Open `index.html` in Google Chrome (double-click it). No install or build step.

## Rules
- Three bubbles are always on screen: one real (emerald) and two fakes (lime, aqua or forest green).
- Click a **fake**: it pops and a new fake bubble appears in a free spot.
- Click the **real emerald**: everything stops and the page says **YOU HAVE LOGGED IN**. Reload the page to play again.
- Each bubble moves independently, driven only by the cursor (plus gentle drifting). Bubbles are solid and never overlap.
- Keyboard: Tab focuses a bubble; Enter/Space makes it slip away.

## Files
- `index.html` structure
- `style.css` layout, arena, bubble lighting, palettes
- `script.js` physics, collisions, deformation, game logic

## Publish on GitHub Pages
1. Create a new public repository on github.com.
2. Click **Add file → Upload files**, drag in the four files, and commit.
3. Go to **Settings → Pages**, set Source to **Deploy from a branch**, choose `main` and `/ (root)`, and save.
4. Your site appears at `https://<your-username>.github.io/<repository-name>/` after a minute.
