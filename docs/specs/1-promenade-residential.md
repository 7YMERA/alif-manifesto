# Spec: bicycles leave the motorbike lane. A wide shared promenade on the highway, bike-only lanes in residential streets

Repo: /home/user/jalankita-my. `main` = branch `claude/eager-goldberg-x3bp1t` = 5888913 (live). Work on the branch. Don't commit.

Rules:
- no per-frame allocations
- reduced-motion parity
- `npm run check`, `node --check` and `npm run build` must pass
- perf must not regress more than 5% at any stage
- open every screenshot before reporting

Context: read the top two entries of docs/CLAUDE-LOG.md, and `src/city/layout.js` (`CROSS`, `X`, `motoCentre`, `CYCLE_OFF`, `STOPS`, `DECK_X`, `VIADUCT_X`). `src/city/tunnel.js` and `src/city/street.js` are the latest lane code. The dev perf readout is `?perf=1`; the sim hook is `window.__lane.sim(n)`. Earlier Playwright scripts are in the scratchpad (`*.cjs`/`*.mjs`).

## Owner's words
"For the Federal Highway, separate the bike and the motorcycle as well. Maybe the bike lanes can be mixed with a big sidewalk, like how major countries do it. Then in residential areas, motorcycle lanes are gone and only bike lanes are left."

## 1. Highway corridor (the boulevard), per direction, from the median outward
- median kerb, 2 car lanes, kerb, bus lane 3.6 m (cobalt), kerb with bollards: unchanged
- **Motorbike lane 3.6 m, motorbikes only.** Amber, as now. Remove the slow side, its dashed line and the bicycle symbols. Keep MOTOSIKAL, the "50" marking, the island-stop chicanes, the raised zebras and the tunnel.
- **Kerb plus a 1.0 m planted buffer**: low shrubs or trees in planters, using existing instanced tree/planter assets. This is the wall between motorbikes and people.
- **A wide shared promenade, ~7.5 m** (Copenhagen/Seoul style), in one surface:
  - a **3.0 m two-way bike track**: red-brown or green-tinted asphalt, distinct from the amber and the cobalt. No purple or magenta. White centre dashes and bicycle symbols. Set it on the motorbike side.
  - a 0.3 m tactile or contrasting paver strip
  - a **4.2 m walking zone** (the existing paving texture), with benches and trees in grates every ~20 m, using existing assets, instanced
- Then the frontage (homes/shoplots) as now. Move the frontage outward by whatever width this adds. Re-derive `DECK_X` / `VIADUCT_X` and everything else from `layout.js` as before.
- **Bus island stops:** passengers cross the motorbike lane on the raised zebra as now. The bike track passes BEHIND the walking zone? No, keep it simple: at stops, the bike track gets a "bikes give way" marking (white triangles) and a zebra across it to the island crossing.
- **Bicycles:** move the boulevard cyclists from the motorbike lane onto the bike track, both directions, 2036 only. Motorbikes and bicycles never share space on the highway.

## 2. Residential streets: no motorbike lane, bike lanes only
- Add (or convert) **one residential street** behind the homes, running parallel to the boulevard on the side the Goal 1 / stops cameras see (or as a cross street, whichever frames better). Use one or two cross streets to connect it to the boulevard; the road network check must pass.
- Cross-section:
  - 2 × 3.0 m car lanes, 30 km/h (paint "30" on the road)
  - **protected bike lanes 2.2 m each side** (kerb-separated, same bike colour)
  - 2.5 m sidewalks
  - the homes' front doors facing it
- Motorbikes ride in the car lane at 30 km/h: no motorbike lane here. Show 1–2 motorbikes in mixed traffic, slow.
- Show 4–6 cyclists on the protected lanes (students, parents), plus a few pedestrians. Use the existing clones; instance where possible.
- Where the residential street meets the boulevard: the bike lanes connect to the promenade bike track via a raised crossing.
- Keep it cheap: one merged mesh for road/paint/kerbs, and instanced trees and people.

## 3. Stages and copy
- **Goal 1 stage pins** (max 3 on phone, in this order):
  1. "Bus lane: buses only"
  2. "Motorbike lane: motorbikes only, 50 km/h"
  3. "Bike track + wide sidewalk, behind the trees"
  4. "Island stop + raised zebra"
  5. "Motorbike tunnel: wide, lit, dry"
  6. "Homes right behind the stop"
  Reframe the camera if needed so the promenade reads.
- **`#stage-jalan`** (evening): reframe onto the new residential street, with its protected bike lanes and cyclists, plus the bus stop at its end on the boulevard. Pins:
  - "Home streets: bike lanes, no motorbike lane"
  - "30 km/h for everyone else"
  - "Bus stop at the end of the street"
- **Goal 1 copy (index.html):**
  - stage sub: `Buses in one. Motorbikes on the far left, like the Federal Highway. Bicycles and people get a wide, tree-lined promenade.`
  - `#phase-1` card p: replace its middle sentences (keep the opening and the closing "nobody is <em>forced</em>" line) so it says:
    - Bicycles no longer share with motorbikes.
    - On the highway they get their own track inside a wide, tree-lined sidewalk.
    - In residential streets the motorbike lane disappears: just protected bike lanes and a 30 km/h limit.
- **Everywhere else:** update any copy that says bicycles use the motorbike lane or its "slow side": HUD, route drawer, README, docs/HANDOFF.md section 2, CLAUDE-LOG (new top entry).

## 4. Verify
- Re-run the 40 s sim. Report the bay cycles and the gaps: bus-bus, motorbike-motorbike, bicycle-bicycle, and bicycle-pedestrian, if pedestrians walk the promenade. There should be no motorbike-bicycle interaction on the highway at all.
- Perf at 1440×900 for: opening, Goal 1, Goal 2, Goal 3, jalan, finale. Compare against 5888913.
- Screenshots:
  - `p4_goal1_{0.1,0.85}_1440.png`
  - `p4_goal1_0.85_390.png`
  - `p4_promenade_1440.png`: low, at a person's eye level on the promenade
  - `p4_residential_1440.png`
  - `p4_jalan_0.85_1440.png`
  - `p4_stop_1440.png`
  - `p4_play_widen_1440.png`
  - `p4_sheet.png`
- Report in under 200 words, then stop.
