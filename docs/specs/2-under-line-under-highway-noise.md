# Spec: "Under the line": a covered street beneath the elevated LRT

Repo: /home/user/jalankita-my, branch `claude/eager-goldberg-x3bp1t`. Build on top of the spec-lanes4 work (promenade + residential street). Don't commit.

Rules:
- no per-frame allocations
- reduced-motion parity
- `npm run check`, `node --check` and `npm run build` must pass
- perf must not regress more than 5% at any stage
- open every screenshot before reporting

## Owner's words
"At LRT Hang Tuah, below the station there's a Hong Kong-esque walk path under it. How about we make it as well. Not only a walk path, but also bike lanes AND easy access to bus stops."

## 1. The idea
The elevated LRT viaduct (`VIADUCT_X` in layout.js) already runs beside the boulevard. Make the land under it a **covered linear street for people**: shaded by the viaduct, lit, and active. Today (2026) it's dead space: fenced-off weeds and parked cars. Focus on the stretch around the LRT station on the viaduct (find the existing station or canopy keyed off `VIADUCT_X`; if there's no real LRT station, add a compact elevated station box with a canopy on the viaduct). Make the stretch ~120–160 m long, centred on it.

## 2. 2036 state (driven by a new `underFactor`, from a new stage)
Under the viaduct, in this order across the width:
- **A walking path:** 4–5 m, warm pavers (reuse the paving texture), continuous under the viaduct and connected to the boulevard promenade at both ends and at each cross street.
- **A two-way bike track:** 3.0 m, the same bike colour and markings as the promenade track from spec-lanes4. It is the same network: the promenade track should flow into this one where they meet.
- **Under the station:**
  - a small concourse with lifts and escalators or stairs, as simple boxes with a glass lift shaft, coming straight down from the station
  - a few kiosk or food-stall boxes
  - benches
  - wayfinding totems (cobalt, with simple icons)
- **The bus stop is right there:** move or align the nearest island bus stop on that side so it sits at the foot of the station, a few steps from the lifts, via a raised zebra (the existing crossing pattern). The Bike & Ride hub stays under the viaduct beside the bike track.
- **Lighting:**
  - warm LED strips along the underside of the viaduct beams
  - piers wrapped with planters or vines (reuse the highway-greenery look)
  - a few hanging planters
- **People:** 6–10 pedestrian clones walking or standing, and 3–4 cyclists on the track (instanced, reusing existing assets).

2026 state:
- chain-link fence segments, a gravel/dirt strip, 2–3 parked cars, and no lights
- the station foot is just a plain staircase
- the bus stop is far away (it stays at its old position until `underFactor` > 0.5, then slides or fades to the new position, or swap it with a fade)

Perf: one merged mesh per material for the path, track, kerbs and paint. Instance the totems, benches, planters and people. Lights are emissive strips, not real lights.

## 3. Stage
- **NEW `#stage-underline` [STAGE]**, inserted right after the `#stage-stops` stage (and its card, if it has one), before Goal 2.
  - Same structure, height and behaviour as the other new stages: `setGoalProgress('under', t)`, `setGoalHold('under')`, `underFactor` = smoothstep(0.12, 0.6, t) with the ratio override first, its own calm camera pose, and a phone pose.
  - eyebrow: `Under the line`
  - title: `Under the LRT: a <mark class="hl hl--green">street</mark>, not a car park.`
  - sub: `Walk, cycle and catch the bus, all in the shade of the line.`
  - Camera: under or beside the viaduct at about 4–6 m height, looking along it, so the beams overhead, the path, the bike track, the lifts and the bus stop all read.
  - Pins (max 3 on phone):
    1. "Shaded walkway under the line"
    2. "Bike track, joined to the network"
    3. "Lift down, bus stop steps away"
    4. "Was: fences and parked cars"
  - HUD_CHAPTERS: `Under the line`, 2029.
  - Route drawer: stop label `Under the line`.
- **Copy:** add one milestone item to the Goal 1 card (`#phase-1`) milestone list:
  - code `Under the line`
  - strong `Use the space under the LRT`
  - span `Like the covered walk under LRT Hang Tuah: a shaded path, a bike track and the bus stop right at the station's foot.`
- **Docs:** CLAUDE-LOG (new top entry), README story list and file map, docs/HANDOFF.md section 3 story order.

## 4. Verify
- check, build, perf table vs. before this change
- Screenshots:
  - `ul_{0.1,0.85}_1440.png`
  - `ul_0.85_390.png`
  - `ul_hold_1440.png`
  - `ul_eye_1440.png` (eye level on the walkway)
  - `ul_sheet.png` (all stages at t 0.85)
- Report in under 180 words, then stop.

---

# Part B: "Under the highway": a riverside park beneath the elevated highway

## Owner's words
"Not only LRT, but highways as well, like the one at Shah Alam beside the Klang River under the DASH highway. It's empty, full of cars and just ugly gravel.
Before: under built highways, gravel car parks, no areas of recreation, ugly.
After: courts, seats, bike lanes, walk paths, parks, riverside, flood mitigation and more."

Owner rule: never show a highway being destroyed. The deck stays exactly as it is; only the land under and beside it changes.

## B1. Site
- Use the elevated highway deck (`DECK_X`, on the -x side). Pick a straight stretch of ~140–180 m where the land from the deck outward (about x DECK_X-6 to DECK_X-55) is free: not the pocket park, not the Goal 3 site, not ramps. Add it as an exclusion zone in layout.js/clearance.js like the other sites, so background blocks and homes stay clear. The check must pass.
- **Add a river** running parallel to the deck, on its outer side: ~14–18 m wide, a channel with a flat water plane, using a cheap animated normal or scrolling-UV shader. Fog applies. One draw call. Extend it into the fog at both ends so it reads as a real river, not a pond.

## B2. 2026 (new `deckFactor` = 0)
- Under and beside the deck there's grey gravel, 8–12 parked cars (instanced, reusing the cheap two-box stand-ins or `kl_sedan` with far LOD), puddles, a chain-link fence along the river and litter dots.
- The river bank is a steep concrete trapezoid channel, brown-grey water and no access.
- There's no lighting, and the pier faces are bare and stained.

## B3. 2036 (`deckFactor` = 1)
Under the deck, in the shade:
- **2 sports courts:** a futsal court and a basketball half-court, with painted lines, low fences and simple lit poles.
- Benches and a small wakaf/pavilion, and a few hawker or kiosk boxes.
- Pier wraps: vines or murals in calm colours (no purple or magenta), and warm LED strips under the deck.

Beside it, toward the river:
- **A walk path and a two-way bike track:** continuous along the river, the same colour and markings as the promenade track, connected to the boulevard promenade (and to the "Under the line" track if it's reachable) by a path at one end.
- **A park strip:** lawn, instanced trees and a playground cluster (simple boxes and poles are fine).
- **Riverside:** the concrete channel becomes a **terraced, planted bank** with 2–3 stepped tiers, the lowest tier a riverside promenade with seating steps facing the water. The water is clearer and bluer.

**Flood mitigation**, which must read visually and be pinned:
- a **retention pond/wetland** with reeds, that floods first
- **rain gardens** (low planted swales) between the courts and the path
- **permeable paving** (a different paver tint)
- the terraced bank itself, which floods in stages, leaving the courts dry
- Optional, if cheap: a small "flood level" marker post showing the tiers.

People: 8–12 pedestrians, 3–4 cyclists, and a few figures on the courts (static is fine), all instanced.

Perf: merged meshes per material, instanced repeats, emissive strips only. Target ≤ +5% calls and triangles at the other stages. The new stage itself must stay under 300 calls and 600k triangles.

## B4. Stage
- **NEW `#stage-underdeck` [STAGE]**, inserted right after `#stage-highways` and before `#highways-reimagined`. That is the "Keep the highways, make them beautiful" story, so this is its natural sequel. If it reads better after `#highways-reimagined`, put it there and say so.
  - The same stage system: `setGoalProgress('deck', t)`, `setGoalHold('deck')`, smoothstep(0.12, 0.6), ratio override first, its own calm pose, and a phone pose.
  - eyebrow: `Under the highway`
  - title: `The land under the highway, <mark class="hl hl--green">given back</mark>.`
  - sub: `Today it's gravel and parked cars. It could be the best park in the neighbourhood, and it can hold the flood.`
  - Camera: a 3/4 aerial from the river side at about 18–25 m, looking back at the deck, so the river, the terraced bank, the courts under the deck and the deck itself all read in one frame.
  - Pins (max 3 on phone, in this order):
    1. "Courts in the shade of the highway"
    2. "Riverside walk & bike track"
    3. "Terraced banks + wetland hold the flood"
    4. "Was: gravel & parked cars"
    5. "Rain gardens, permeable paving"
- HUD_CHAPTERS: `Under the highway`, 2027. Route drawer stop: `Under the highway`.
- **Copy:** add a milestone item to the `#highways-reimagined` card's list (or its p, if it has no list):
  - code `Under the deck`
  - strong `Give the land back`
  - span `Like the gravel car parks under the DASH by the Klang River in Shah Alam: courts, a riverside park and a bike track, with terraced banks and wetlands that hold the flood.`
- **Docs:** README, HANDOFF section 3, CLAUDE-LOG.

## B5. Verify
- Screenshots:
  - `ud_{0.1,0.85}_1440.png`
  - `ud_0.85_390.png`
  - `ud_hold_1440.png`
  - `ud_eye_1440.png` (eye level on the riverside promenade)
- Include both new stages in `ul_sheet.png`.
- Perf table covering both new stages.
- Report Parts A and B together, under 250 words, then stop.

---

# Part C: noise and safety at the bus and bike lanes (after A and B)

## Owner's story (Old Klang Road)
"I'm waiting for buses beside a roaring highway full of cars and motorcycles, and a single misstep and I can literally fall onto the highway." Also see docs/OWNER-STORIES.md.

## C1. Scene (2036 state, driven by the existing `laneFactor` unless noted)
- **Green noise wall:** widen the car/bus-lane separator in `layout.js` to ~1.2 m and put a **1.2 m planted wall** on it (concrete/gabion planter with shrubs and creepers spilling over). Instance it in segments, with gaps only at junctions. Rebuild everything from `layout.js` as before. In 2026 it doesn't exist.
- **Promenade buffer:** the planted buffer between the motorbike lane and the promenade becomes a hedge on a low wall, with the trees kept.
- **Bus stop protection:** island platforms get a waist-high railing or planter edge on the car/bus side, and the waiting area is set back at least 1.5 m from the bus-lane edge. In the `#stage-stops` 2026 state, the pole-and-puddle stop sits right on the edge of the traffic lane with no barrier: make that danger visible (the pole and a waiting figure within ~0.5 m of passing traffic).
- **Under the highway** (Part B): absorptive panels on the deck underside and edges (a ribbed panel texture), and a planted berm facing the courts.

## C2. Pins and copy
- Goal 1 pins: add "Green noise wall" (desktop only if the phone limit is hit).
- `#stage-stops` pins: add "Set back, behind a barrier" for 2036 and "Was: one step from the traffic" for 2026.
- `#phase-1` card: add one sentence: `A green noise wall, quiet asphalt and noise cameras for illegal exhausts, so waiting for the bus isn't standing beside a roar.`
- A milestone item in the bus-stops story or card (wherever `#stage-stops` has copy; if there's none, add it to `#phase-1`):
  - code `Safe stops`
  - strong `Never one step from the traffic`
  - span `Every stop set back behind a barrier, because waiting for a bus on Old Klang Road shouldn't mean standing one misstep from the cars.`
- README: link docs/OWNER-STORIES.md from the "Agent Handoff & Owner Rules" section.

## C3. Verify
- Screenshots:
  - `nz_goal1_0.85_1440.png`
  - `nz_stops_{0.1,0.85}_1440.png`
  - `nz_wall_eye_1440.png` (eye level at a stop, looking across the wall)
- Perf: stay within +5% of before.
- Report under 120 words.
