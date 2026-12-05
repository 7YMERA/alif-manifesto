# Spec: the Showcase tour (an orbiting camera with before/after), and end-to-end connectivity

This replaces the earlier free-fly idea (`3-free-fly.md`, kept only for its control notes). The owner prefers a guided, orbiting showcase.

Rules:
- no per-frame allocations
- reduced-motion parity (a still pose instead of an orbit; instant swaps)
- no purple or magenta
- calm camera, no zig-zag
- `npm run check`, `node --check` and `npm run build` must pass
- every stage under 300 calls / 600k triangles
- open every screenshot before reporting
- Don't commit.

## Owner's words
- "Rather than a free fly, it's an encircling camera that rotates in a circular motion, showcasing the change. And we can select what's next to see, and it rotates on the other highlighted spot. And also a before and after."
- "Put a very, very high emphasis on end-to-end connectivity using buses and walk paths, bicycle lanes as well. Not everything needs to be by rail; there can always be other options."

---

## Part 1: The Showcase tour

### 1.1 What it is
A mode where the camera slowly **orbits one highlighted site** (a full circle in ~40–60 s, at a fixed height and radius per site, always looking at the site's centre) while the site is shown in 2036. The viewer picks the next site. The camera **glides** (~2 s, eased, no zig-zag: interpolate the orbit centre, radius and height together, then resume orbiting) to the next site's orbit.

### 1.2 Entry and exit
- **A big, obvious pill button: "Tour the plan"** (an orbit-arrow icon). The owner dislikes small hidden buttons. Place it:
  - in the top bar beside "Play" (icon + "Tour")
  - in the finale `#city-showcase`, as a large primary button
  - at the end of `#phase-4` ("See it all, one place at a time")
- When the tour is on:
  - Stop page scroll (pause Lenis and block wheel/keys).
  - Hide the story text, stage heads and the HUD pill. Pins: show only the current site's pins.
  - Set `html.tour`.
- Exit with Esc, the "Back to the story" button, or the close ×. Glide back to the scroll pose and resume Lenis.
- Optional deep link `?tour=<site>` (and `play.html` gets the button too).

### 1.3 The site picker
- A **bottom bar of big cards**, horizontally scrollable on phones. Each card has an icon, a short name and the year, and the active card is highlighted.
- Big **‹ Prev** and **Next ›** buttons, plus keys ← / →.
- An **Auto** toggle: after one full orbit, move to the next site by itself.
- A caption panel for the active site: a title and a one-line "what changed".

Sites, in story order. Reuse each stage's existing goal pose and pin anchors to derive the orbit centre. Take positions from `layout.js`, not new magic numbers.

| # | Site | Factor key(s) |
|---|---|---|
| 1 | The 750 corridor: separate lanes | `lane` |
| 2 | Island bus stop + raised zebra | `stops` |
| 3 | Motorbike tunnel | `lane` |
| 4 | Under the line (LRT) | `under` |
| 5 | Grand station city | `station` |
| 6 | Low footbridge with lifts | `bridge` |
| 7 | Safe crossing | `crossing` |
| 8 | Residential bike street | `lane` (or its own) |
| 9 | Under the highway: river park | `deck` |
| 10 | Shared spaces: car park → park | `shared` |
| 11 | **Door to door** (Part 2's journey) | `connect` |
| 12 | KLCC skyline finale | all |

### 1.4 Before and after
On every site:
- **A big segmented toggle `2026 | 2036`**, plus the key **B**, and a **"Hold to see 2026"** press-and-hold, same as the stages. These drive the existing compare-ratio override, so all factors swap together, damped.
- An **Auto-compare** option: during each orbit, show 2026 for the first quarter turn, then ease into 2036. The caption says "Today" → "2036".
- The orbit keeps rotating during the swap.

### 1.5 Phone
- On 390 px, the picker is a swipeable card row with large Prev/Next.
- The 2026|2036 toggle sits above it.
- A tighter orbit radius per site so the site fills the portrait frame (add a phone radius/height per site).

### 1.6 Perf
The orbit shows each site from every angle. Per site, hide far groups that aren't visible: cheap distance toggles, like the stage system. Measure `?perf=1` at 3 angles for 4 sites.

---

## Part 2: End-to-end connectivity (VERY HIGH emphasis)
The message: **door to door without a car.** Every trip should be possible as walk + bike + bus, with rail where it fits and buses, walk paths and bike lanes everywhere else, joined with no gaps.

### 2.1 Make the network visible: "Show connections"
A global overlay (a toggle in the tour, and auto-on in the new stage below) that draws the 2036 network as thin glowing ribbons, slightly above the ground:
- **Bus:** cobalt. The boulevard bus lane, plus 2–3 **feeder routes** branching into the residential street, the station interchange, the shared-spaces park & ride and the under-line feeder stop. Add the feeder buses: 2–3 extra buses looping on the feeders, at a slow speed and instanced.
- **Bike:** green. The promenade track, residential protected lanes, the under-line track and the riverside track. These must visibly **join with no gaps**. Where they don't connect today, add the missing links (raised crossings, short connector tracks). Report every link added.
- **Walk:** warm sand. Kaki lima, the promenade sidewalk, the under-line walkway, footbridges, zebras and park paths.
- **Rail:** a thin white line on the LRT viaduct and KTM line. Rail is part of the network, not the whole of it.
- **Nodes:** small glowing discs at every interchange point (bus stop ↔ bike parking ↔ walkway ↔ station), with a tiny icon cluster: bus / bike / walk / rail.
- Keep it to a few merged line meshes (one per mode) plus one instanced node mesh. Animate with a slow UV dash crawl in the travel direction (static under reduced motion). Show it only in 2036; in 2026 show broken fragments (gaps, dead ends) in grey.

### 2.2 NEW stage `#stage-connect`: "Door to door, no car needed"
Insert it after Goal 3 (`#goal-shared` + `#shared-spaces`) and before `#phase-4`, as the synthesis before the 2036 morning.
- eyebrow: `End to end`
- title: `Door to door. <mark class="hl hl--green">No car</mark> needed.`
- sub: `Not everything needs a train. Buses, bike lanes and footpaths, joined end to end, so every trip connects.`
- **The journey:** as t goes from 0 to 1, a single highlighted traveller marker (a pedestrian clone with a soft glow ring) makes one trip, with the camera following it in calm, high 3/4 shots (pre-defined poses blended by t, not a chase cam):
  1. Leaves a home on the residential street and walks to the corner (walk, sand).
  2. Cycles the protected lane to the Bike & Ride at the boulevard stop (bike, green).
  3. Parks the bike and boards the bus in its own lane (bus, cobalt).
  4. Gets off at the under-line feeder stop and walks the covered walkway (walk).
  5. Arrives at the grand station plaza or the shared-spaces park (destination).

  Use a separate marker per leg (walker → cyclist → bus highlight → walker) shown along the path at t. The network overlay is on; the current leg's ribbon brightens.
- **2026 hold:** the same trip shows gaps:
  - the bike lane ends at a highway
  - the walk path is cut by a car park
  - the bus stop is a pole by fast traffic
  - a red ✕ at each break
  - and the trip "needs a car": a pin that reads "Today: you'd drive"
- **Leg pins**, which appear as each leg plays:
  - "Walk 4 min"
  - "Cycle 6 min, protected"
  - "Bus 12 min, own lane"
  - "Walk 3 min, covered"
  - "Arrived: 25 min, no car"

  These are illustrative: label the stage footnote "Illustrative times".
- HUD: `End to end`, 2034. Route drawer: `Door to door`.

### 2.3 Copy across the site
- **Gate subline:** keep the three goals, and add a second line under it: `All joined end to end: walk, bike, bus and rail.` Check it fits at 375 px.
- **`#phase-4` charter:** add (or convert one non-signature card into) a principle card:
  - label `PRINCIPLE`
  - h3 `End to end, door to door`
  - p `Not everything needs rail. Buses, bike lanes and footpaths, joined with no gaps.`
- **The 2036 morning vignette:** make sure it describes a full door-to-door trip (walk → bike or bus → arrive).
- **Goal 1 card:** add a sentence: `The bus lane is the spine; feeder buses, bike lanes and covered walkways join every neighbourhood to it.`
- **Meta/OG/SHARE_TEXT:** mention "joined end to end".
- **docs/OWNER-STORIES.md:** add the owner's connectivity principle. It's already recorded at the top of the file; keep it.

---

## Verify
- `npm run check`, `node --check`, `npm run build`.
- Screenshots in the scratchpad:
  - `tour_site{1,4,9,11}_1440.png`
  - `tour_2026_site9_1440.png`
  - `tour_390.png`
  - `connect_{0.1,0.4,0.7,0.95}_1440.png`
  - `connect_hold_1440.png`
  - `connect_0.85_390.png`
  - `network_overlay_high_1440.png` (a high view of all four networks joined)
  - `story_sheet_after.png`
- Perf table: every stage, plus the tour at 4 sites.
- Update the docs: README, CLAUDE-LOG, NEXT-STEPS (mark done), HANDOFF section 3.
- Report in under 220 words.
