# Bubble Login

An intentionally unusable login screen. Green bubbles float away from your cursor. Only the true **emerald** one logs you in.

## Run
Open `index.html` in Google Chrome (double-click it). No install or build step.

## Controls
| Input | Action |
|---|---|
| Mouse move | Chase the bubbles (they run away) |
| Click | Select a bubble or an option |
| M | Sound on / off |
| Esc | End the round and return to mode selection |

## Touch (phones and tablets)
- Touch and drag: the bubbles run from your finger like from a cursor.
- Lift your finger on a bubble to select it. A quick tap is not enough: the bubbles dodge the landing finger.
- The **END ROUND** button (top right) replaces Esc, and the SOUND button replaces M.

## Rules
- Choose **EASY** (3 bubbles) or **HARD** (6 bubbles, smaller, more look-alike fakes). There is always exactly one real emerald.
- Click a **fake**: it pops and a new fake appears.
- Click the **real emerald**: everything stops and the page says **YOU HAVE LOGGED IN**. A side panel asks **WANT TO LOG IN AGAIN ??** – YES returns to mode selection.
- Bubbles move independently, driven only by the cursor (plus gentle drifting), and are solid: they never overlap.
- Keyboard: Tab focuses a bubble; Enter/Space makes it slip away.

## Sound
All sounds are synthesised in the browser (Web Audio): a pop when a fake bursts, a bloop when a new one appears, an underwater whoosh that follows bubble speed, and a soft thud on collisions.

## Files
- `index.html` structure and text
- `style.css` layout, arena, bubble lighting, palettes, panels
- `script.js` physics, collisions, deformation, game logic, sound

## Publish on GitHub Pages
Upload all four files to the top level of your repository (replace the old ones) and commit.

Created by Sarthak Maurya.
