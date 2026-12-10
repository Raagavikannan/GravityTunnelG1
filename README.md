# GRAVITY TUNNEL

A neon-drenched, keyboard-friendly 2D arcade platformer about running a circular tunnel and flipping gravity to dodge blockers.

## Run locally

No build step, server, dependencies, or paid libraries are required. Open `index.html` in a modern browser, or serve this folder with any static web server.

## How to play

- **Play** starts Training Loop. Use Level Select to jump straight to either sector.
- Your runner moves continuously around the tunnel. Blockers occupy either the inner or outer lane.
- Flip gravity before reaching a blocker to move to the other lane.
- Clear the Training Loop to unlock the Flux Run. Flux Run has moving blockers, two laps, and a 70-second limit.
- Crashing into a blocker or running out of time ends the run. Restart to try again.

## Controls

| Key / control | Action |
| --- | --- |
| `Space` | Rotate gravity between the inner and outer tunnel lanes |
| `Esc` | Pause or resume |
| `R` | Restart the current level |
| `Enter` | Start or continue |
| Pause button | Pause or resume |

## Features

- HTML5 Canvas rendering and a `requestAnimationFrame` game loop
- Circular tunnel movement with two gravity lanes
- Static training obstacles and animated, shifting Flux Run blockers
- Collision detection, score, level timer, pause, restart, win and game-over flows
- Responsive neon interface with main menu, level selection, instructions and HUD

## Technologies

HTML5, CSS3, vanilla JavaScript, and the HTML5 Canvas API. The game has no runtime dependencies. The interface optionally loads fonts from Google Fonts; system fallbacks are provided.
