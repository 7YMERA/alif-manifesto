# Spec: "Take control · Free fly", a free drone view of the 2036 city

The owner wants the free drone view from their portfolio, https://7ymera.github.io: repo `7YMERA/7ymera.github.io`, file `assets/scene.js`. Look for `setFree`, `freeState` and `freeBtn`, and the free-fly block in the render loop (search for "Minecraft creative-style controls"). Port the same feel to Jalan Kita. Copy its behaviour, not its code verbatim: that file is ES5 for GitHub Pages, while this repo is ES modules with Vite.

Rules:
- no per-frame allocations
- reduced-motion parity (instant moves)
- no purple or magenta
- calm camera
- `npm run check`, `node --check` and `npm run build` must pass
- perf must not regress at any stage
- open every screenshot before reporting
- Don't commit.

## 1. Entry and exit
- **A big, obvious pill button: "Take control · Free fly"**, with a crosshair icon. The owner dislikes small hidden buttons for major features. Place it:
  - in the finale `#city-showcase` (next to the Before/After dock), and
  - in the top bar, beside "Play" (icon + "Fly").
- On `play.html`, add the same button next to the sim HUD.
- When free fly is on:
  - Stop page scroll (pause Lenis and block wheel/keys from scrolling).
  - Hide the story text, stage heads, pins and the HUD chapter pill.
  - Show a compact key-hint card, a 2026⇄2036 toggle and a "Fly to" list.
  - Set `html.free-fly`.
  - The button label becomes "Back to the story".
- Exit with Esc, the button, or the "Back to the story" link. Glide the camera back to the current scroll pose (no jump), then resume Lenis.
- On entry, seed the free-fly state from the current camera, so there's zero jump (as `setFree` does).

## 2. Controls (match the portfolio)
Orbit-around-a-target model: the camera circles a target point. WASD moves the target relative to the view.

| Input | Action |
|---|---|
| W/A/S/D | move forward / left / back / right |
| Space or E | up |
| Shift or Q | down |
| Ctrl | faster |
| Mouse drag | look around (bearing + height) |
| Arrow keys | turn / zoom |
| Wheel | zoom (radius) |
| Esc | exit |

- Damp everything with `1 - exp(-dt*6.5)`.
- **Bounds:** keep the target inside the built city (roughly the corridor z +200…-760, |x| ≤ 260). Camera y: 4–260. Radius: 15–420.
- **Collisions:** don't let the camera go below the ground (y ≥ 2.5 above terrain) or inside the KLCC towers' bounding boxes. Clamp it, don't bounce.
- **Phones:**
  - one-finger drag looks around
  - two-finger pinch zooms
  - two-finger drag pans the target
  - an on-screen D-pad (4 big arrow buttons + up/down) at the bottom
  - Block page scroll on touchmove only while flying.

## 3. Fly to (waypoints)
A visible list of big buttons. Each one glides the target and radius smoothly to that site, over ~1.5 s, eased, or instantly in reduced motion:
- The 750 corridor (opening view)
- Bus + motorbike lanes (Goal 1)
- Island bus stop
- Motorbike tunnel
- Under the line (LRT)
- Grand station (Goal 2)
- Under the highway (river park)
- Shared spaces (Goal 3)
- Residential bike street
- KLCC

Take each site's world position from `layout.js` constants and the existing stage poses, not new magic numbers.

## 4. 2026 ⇄ 2036 while flying
A big toggle, plus the key **Y**, that drives the existing compare-ratio override (the same path the Before/After slider uses), so every factor flips together: lanes, stations, the shared site, stops, bridges, under line, under deck and noise. Default is 2036. Damp the swap as the slider does.

## 5. Extras (only if cheap)
- A small top-down minimap in a corner (a cached 2D canvas of roads and sites, plus a camera dot and view cone), like the portfolio's `flyMap`. Clicking a site on it flies there.
- A "Postcard" button that saves a PNG of the current view with a footer: "Jalan Kita · 2036 · Selamat, bukan nasib".

## 6. Perf
Free fly can see the whole city at once. If calls go over 300 or triangles over 600k from a high wide view, then while flying:
- reduce the far LOD distance
- hide pins and people beyond ~150 m

Measure with `?perf=1` at a high wide view and at a low street view.

## 7. Docs and verify
- README (controls + file map), CLAUDE-LOG (top entry), docs/NEXT-STEPS.md (mark done), HANDOFF section 3.
- Screenshots in the scratchpad:
  - `ff_enter_1440.png`
  - `ff_high_1440.png`
  - `ff_street_1440.png`
  - `ff_flyto_underdeck_1440.png`
  - `ff_2026_1440.png`
  - `ff_390.png` (with the D-pad)
  - `ff_play_1440.png`
- Report in under 180 words.
