# Spec: dream transit (Elizabeth-line style), plus two quick fixes

Rules:
- no per-frame allocations
- reduced-motion parity
- **no purple or magenta** (the real Elizabeth line is purple, so don't copy it: use a deep teal `#0f6e6a` with a warm brass accent)
- no TfL roundel or logos, and don't copy its signage
- calm camera
- `npm run check`, `node --check` and `npm run build` must pass
- every stage under 300 calls / 600k triangles
- open every screenshot before reporting
- Don't commit.

## Owner's words
> "I also want to add a 'dream transit design' where future LRT will be built like the Elizabeth line in the UK: not fully underground, with open roofs at certain stations (while underground), fully underground, and also elevated (if needed). Study the UK's Elizabeth line and make a demo in there for me."

Record this in `docs/OWNER-STORIES.md` (top entry: "Dream transit: build it like the Elizabeth line").

---

## Fix A: fill the buses (do first)
"Fill the bus with people, not too full, but to show it's not empty."
- Add seated and standing passengers inside **every** bus: the hero bus, the lane buses, the feeder buses and the station/stop buses.
  - About 50–60% of the window seats are taken, plus 2–4 standing near the doors.
  - Use simple low-poly heads and shoulders (torso plus head) in varied skin and clothing tones, readable through the glass.
- Keep it cheap: either one `InstancedMesh` of passengers per bus set, sharing the bus's instance transforms, or merge passengers into each bus model's geometry once. Add no more than 2 draw calls in total.
- Keep the people in the 2026 jam too: they're stuck in it.
- Make sure the windows show them. If the glass is opaque, make it slightly transparent or tinted, or put the passengers just inside the glass.

## Fix B: the Goal 2 camera (`#goal-2`, key `station`)
The owner says the "train station demo is hidden behind another station". At the early and middle `t`, the LRT viaduct station and its canopy sit in the foreground and cover the grand KTM station and the city around it.
- Re-pose `GOAL_POS[1]` / `GOAL_LOOK[1]` (and any per-`t` drift) so the grand station and its plaza are clear in frame at t 0.2, 0.5 and 0.85, at 1440 px and 390 px.
- The LRT may stay in view, at the side or behind, but must not cover the subject. Check that the pins still land on their subjects.

## Fix C: realistic bus turns and exits
The owner says: "Can we make this type of turn more realistic, with proper exits for buses? Right now it's so funny seeing them go 90 degrees." In the `#goal-3` crossing view (and wherever a bus leaves or crosses the boulevard: the feeder routes, loops and U-turns), a bus pivots on the spot and slides sideways across the car lanes.
- Find every place a bus changes direction: bus lane ↔ cross street, feeder loops, the turnaround at the ends of the corridor, and the station and park & ride interchanges.
- Replace each one with a **proper path**:
  - a smooth curve (CatmullRom or arc) with a realistic turning radius (≥ 12 m outer for a 12 m bus)
  - the heading follows the path tangent
  - the bus slows to ~15 km/h through the turn
  - no pivoting on the spot, no sliding sideways, no cutting through medians, kerbs, islands or noise walls
- Give buses **proper infrastructure** where they leave the bus lane:
  - a short **bus-only exit/turn pocket** off the bus lane
  - a **bus gate** with a bus-priority signal (a small "B" aspect) where they cross the car lanes, or a dedicated bus-only junction or slip
  - a median gap only where a turn actually needs one, with matching lane paint (turn arrows, "BAS" box marking)
  - Buses must not turn across the car lanes from the bus lane without a signal.
- If a loop or U-turn has no room for a real radius, end the route at a **turnaround loop or bus interchange** off the boulevard, instead of turning in the street.
- Screenshots: `transit/bus_turn_{a,b}_1440.png` (mid-turn, from the crossing camera and from above).

## Fix D: no at-grade crossroads on the highway
The owner says: "Maybe don't put the crossroads here. Put it somewhere residential; this is a highway, remember." The `#goal-3` crossing stage (key `crossing`) shows a raised zebra and a junction straight across the boulevard's car lanes.
- **The boulevard (highway) gets no at-grade pedestrian crossings and no crossroads in 2036.**
  - People cross it by the low footbridges with lifts (`#stage-bridges`) or the underpass.
  - Cross streets become **left-in / left-out** slips (Malaysia drives on the left), with no straight-across traffic and no right turns across the median.
  - Close the median at those points (planted).
  - Keep the raised zebras that only cross the bus and motorbike lanes to the island stops: they're part of the stops design. Make sure none crosses the car lanes.
- **Move the "Cross the road and feel safe, not lucky" subject to the residential street** (`RES` in layout.js):
  - a 30 km/h raised zebra, kerb build-outs, a school or a playground nearby
  - the driving-school L-plate car stopping for a pedestrian, and the pins ("Cars wait. Every time.", "Raised zebra at street level", the driving-school pin)
  - Re-pose `GOAL_POS[2]` / `GOAL_LOOK[2]` to it. The 2026 hold shows the same residential corner today: no zebra, speeding cars, a parent and child waiting.
- Update the copy if it mentions the boulevard, and do Fix C's bus turns to match (no buses turning across the car lanes).
- Screenshots: `transit/crossing_{0.3,0.7}_1440.png`, `transit/crossing_hold_1440.png`, `transit/boulevard_no_crossing_1440.png`.

## Fix E: bring back the KL skyline (in sight, not the highlight)
The owner says: "Bring back the Merdeka 118, TRX and KL Tower to be in sight, but not the highlight."
- They were removed in commit `3f57a02` ("Lighter city: KLCC only"). The models are still in `assets/city/`:
  - `merdeka118.json`
  - `exchange106.json` (TRX)
  - `menara_kl.json`
- See `git show 3f57a02 -- src/scene.js` for the old `loadPortfolioModel` calls and their `LANDMARK_MATERIALS`.
- Place them as **background skyline**, further out than before, so they read on the horizon (through the haze or fog) around KLCC, but never upstage the street or KLCC:
  - Merdeka 118 on the left side of the road's far end
  - Menara KL on a low hill to the left
  - Exchange 106 on the right, behind KLCC's flank
- Add them to `LANDMARKS` in layout.js (so nothing overlaps them) and keep `npm run check` passing.
- Perf: each tower should cost one merged draw call at most, with a cheap far LOD if needed. Phones may use simpler materials.
- Shots: `transit/skyline_opening_1440.png`, `transit/skyline_finale_1440.png`.

## Fix F: the LRT viaduct ends in mid-air (an old bug)
The owner sent a crop. The elevated LRT viaduct (blue guideway deck on white piers, near the shophouses and the white ramp) **stops abruptly in the air**, and the trains **bunch up and overlap at the cut-off end**.
- Find where the viaduct deck ends (`VIADUCT_X`, the rail group in scene.js, `railStatic`) and where the train loop wraps.
- At each end, the line must **go somewhere believable**. Pick one:
  - continue past the edge of the built city, out to the horizon or into the fog
  - descend through a **portal** into a tunnel. This ties in with Part C; the dream-transit style is welcome here.
- The trains must never overlap or stack: keep their spacing, wrap them out of sight (inside the tunnel or past the fog), and fade them in and out off-camera.
- Check the nearby white ramp (the motorbike or bike ramp?) doesn't clash with the viaduct.
- Shots: `transit/viaduct_end_{a,b}_1440.png` from the angle in the owner's crop (high, looking along the viaduct towards the shophouses).

---

## Part C: the "Dream transit" demo

### C.1 What the Elizabeth line does (the design brief)
Study notes, to turn into the demo and its pins:
- **A mix of alignments, not all tunnel.** The central section is twin bored tunnels (~21 km) under the dense centre. It comes up through **portals** (ramps) to run on the surface and on raised structures further out. Use the right method for each place: bored under the dense core, a cut-and-cover box where there's room to dig, surface or elevated outside.
- **Daylit "box" stations.** Some underground stations are dug as a big open box from the surface, so they can bring daylight down:
  - **Paddington:** a long glass canopy at street level over the station box lets daylight fall to the platforms ~20 m below.
  - **Canary Wharf:** built inside a dock, topped by a timber-lattice roof with a public roof garden.
  - These are the owner's "open roofs while underground".
- **Deep stations that feel big, not cramped:**
  - wide, smooth, light-coloured curved platform tunnels
  - long platforms (~240 m)
  - **full-height platform screen doors**
  - generous escalator banks down long inclined shafts
  - lifts, so every station is step-free
  - bright, even, indirect lighting
  - one consistent "family" of components (benches, signs, lighting) at every station
- **Long, frequent trains:** ~200 m, 9 cars, up to ~24 trains an hour in the core.
- **The station as a place:** ticket halls open onto new public squares, oversite buildings sit on top, and bus stops and cycle parking are right at the entrances. Tie this to the owner's end-to-end principle.

### C.2 The demo: a diorama
Build it as a **cutaway diorama**, like an architect's model sliced open, so the viewer sees above and below ground at once.
- Build it on its own plot, clear of the corridor. Pick free land from `layout.js` (an empty area past the station district or behind the shared spaces), and add a `TRANSIT_DEMO` constant to `layout.js`.
- The ground is a thick block, cut away on the camera side. Show the earth in section with soft strata bands in warm sand tones.

One continuous line runs through the diorama. In order along its length (about 260–320 m):
1. **Elevated** viaduct (only where needed: over a river, road or junction), with a small elevated station. Slim piers, a planted underside, the same family of finishes.
2. **Portal:** a ramp descending into the ground, with green walls and noise-absorbing sides.
3. **Daylit box station (open roof):** the platforms ~15–20 m down in an open-topped box.
   - At street level, a **glass canopy** (light lattice frame) over the box, or a **timber-lattice roof garden**. Pick one style and do it well.
   - Daylight shafts reach the platforms (a light volume or a soft gradient plane).
   - The ticket hall opens onto a public square with a bus stop, bike parking and trees.
4. **Bored tunnel:** twin round tubes in the cutaway, with the ring segments hinted.
5. **Deep station (fully underground):**
   - a wide curved platform cavern
   - full-height platform screen doors
   - an inclined escalator shaft and a lift up to a compact ticket hall and a plaza at the surface
   - an oversite building on top
- **One train** (long, 9-car feel, teal and brass) runs the whole line. It stops at each station and its doors open behind the screen doors. Reuse the LRT train model if one exists, recoloured, or build a simple instanced car.
- A few **people** on the platforms and the plaza. Reuse the people instances.

### C.3 Placement in the story: new stage `#stage-transit`
Put it after Goal 2 (`#goal-2` and its station content), before `#stage-bridges`.
- eyebrow: `Dream transit`
- title: `Build it like the <mark class="hl hl--blue">best</mark> lines.`
- sub: `Underground where the city is dense, open to the sky where it can be, and up on a viaduct only where it must. Every station step-free, bright and joined to buses and bike lanes.`
- A small note in the stage: `Inspired by London's Elizabeth line.`
- As t goes 0 → 1, the camera glides along the diorama in calm, pre-defined poses (blended by t, like `connectPose`): elevated → portal → daylit box (look down through the canopy) → tunnel cutaway → deep station (low, inside the cutaway, along the screen doors) → up the escalator shaft to the plaza.
- Pins, one or two per segment:
  - "Elevated only where it must"
  - "Portal: down into the ground"
  - "Open roof: daylight to the platforms"
  - "Bored tunnels under the dense core"
  - "Platform screen doors"
  - "Step-free: lifts at every station"
  - "Ticket hall opens onto a square, with buses and bikes"
- **2026 hold:** the same plot today, with the diorama hidden: a cramped, dim, stairs-only station and a footbridge over a highway. Keep it simple; a pin reads "Today: stairs, no shade, no daylight".
- HUD: `Dream transit`, 2032. Add it to the route drawer.
- Add a Showcase **tour site** for it, after "Grand station city".
- Add rail ribbons for it to the network overlay, if that's cheap.

### C.4 Perf
- The diorama is static: merge it per material (see `mergeStatic.js`), with one instanced set for people and one for the train cars.
- Hide the whole group when the stage and tour site aren't near (a distance or stage toggle, like the other stages).
- Phones get no shadows.

---

## Verify
- `npm run check`, `node --check`, `npm run build`.
- Screenshots in the scratchpad under `transit/`:
  - `bus_people_{hero,lane}_1440.png`
  - `goal2_{0.2,0.5,0.85}_1440.png`
  - `goal2_0.5_390.png`
  - `transit_{0.1,0.3,0.5,0.7,0.9}_1440.png`
  - `transit_hold_1440.png`
  - `transit_0.5_390.png`
  - `tour_transit_1440.png`
- Perf at `?perf=1`: the new stage, Goal 2, and the stages next to it.
- Update the docs: README, CLAUDE-LOG, NEXT-STEPS (add as step 6, then mark it done), HANDOFF section 3.
- Report in under 200 words.
