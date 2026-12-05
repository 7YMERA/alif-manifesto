# Jalan Kita · Alif Najmi’s plan for 2026–2036

> **Jalan Kita** ("Our Street") · slogan **"Selamat, bukan nasib"** (safe, not lucky). Repo `7YMERA/jalankita-my` (renamed from `alif-manifesto`, then `ruangkita-my`, on 2026-12-01), live at `jalankita-my.vercel.app`.

An interactive, scroll-driven 3D Malaysian civic & political manifesto for **Muhammad Alif Najmi (`7YMERA`)** charting a personal 10-year roadmap (2026–2036) toward Malaysian public office, told as a five-act story with the voter as hero. Three signature goals lead: a shared lane for buses and motorbikes, a city beside every train station, and shared community spaces built on underused car parks. It also covers high-frequency railways, greened & flower-decorated existing highways, continuous shaded sidewalks (*kaki lima*), elderly-first crossings, and vibrant shared community spaces.

---

## Agent Handoff & Owner Rules (Read First!)

> **Working on Jalan Kita and KakiLima together?** Start with [`docs/HANDOFF.md`](docs/HANDOFF.md): the exact state, owner rules, three signature goals, and the open task lists for both repos.

> **Why the project looks the way it does:** the owner's own stories (the 750 bus, Old Klang Road, the gravel under the DASH, LRT Hang Tuah) are in [`docs/OWNER-STORIES.md`](docs/OWNER-STORIES.md). Read them before changing any scene.

Read [`docs/CLAUDE-LOG.md`](docs/CLAUDE-LOG.md) and `7YMERA/skills/project-skills/alif-manifesto/SKILL.md` first, and update `docs/CLAUDE-LOG.md` + this `README.md` in the same commit. Follow these non-negotiable rules from the owner:

1. **Privacy (Public Repo)**:
   - Personal manifesto only — never publish any employer or company names, client details, or colleagues' info.
   - Keep Shah Alam residence general as **"Section 13, Shah Alam"** — never publish exact apartment names or street numbers.
   - Do **not** link the public GitHub source code in the UI.
2. **Timeline & Copy**:
   - **Never mention age** — anchor all milestones strictly by **year** (`2026`, `2026–2027`, `2028–2029`, `2030–2031`, `2036`).
   - Emphasize pragmatism on highways: **do NOT destroy existing highways** — keep them utilized with traffic on top, stop building *new* urban mega-highways, and decorate existing concrete pillars/decks with **tropical greenery & flowers**.
   - Highlight the real **RapidKL 750** commute audit (**Section 13, Shah Alam → Mid Valley, KL · 18 km · 40 min · 2.22 min/km**): *"You can add a bus every second, but if it still shares congestion with cars, what's the point?"*
3. **Three signature goals must stay prominent** (owner's words: "I need it to be very obvious what my goal is"):
   1. **Own lanes for buses and motorbikes**, out of car traffic: a 3.6 m bus lane and a 3.6 m motorbikes-only lane on the far left (builds on the Federal Highway's motorcycle lane), then a planted buffer and a wide, tree-lined shared promenade (3.0 m two-way bike track, tactile strip, 4.2 m walking zone), island bus stops with a raised zebra, and a wide, lit, dry motorbike tunnel. The aim is that nobody is *forced* to ride a motorbike: the bus is quick enough to choose instead. Includes Dutch-style **Bike & Ride** parking at major stops (bicycles first, a separate motorbike bay) and dedicated, kerbed bike tracks only in neighbourhoods and station districts (cyclists on the highway use the promenade's bike track, never the motorbike lane; one residential street has protected bike lanes and no motorbike lane, 30 km/h).
   1a. **Under the highway.** The gravel car park under the elevated highway, beside the river, becomes a riverside park: futsal and basketball courts in the shade of the deck, a walk and bike track along the bank, terraced planted banks, a wetland pond and rain gardens that hold the flood (`#stage-underdeck`).
   1b. **Under the line.** The land beneath the elevated LRT becomes a shaded, lit street for people (like the covered walk under LRT Hang Tuah): a paved walkway, a bike track joined to the promenade network, a lift and escalator from the station and the bus stop at its foot (`#stage-underline`).
   1d. **Dream transit** (`#stage-transit`, key `transit`): an Elizabeth-line style cutaway diorama east of the station district. Elevated only where it must, a portal, a daylit open-roof box station, twin bored tunnels under the dense core, a deep station with full-height platform screen doors, a lift and an escalator shaft, all step-free, with the ticket hall opening onto a square with buses and bikes. Deep teal and brass (not the real line's purple). "Inspired by London's Elizabeth line."
   1c. **End to end, door to door.** The owner's connectivity principle: not everything needs rail. Buses, protected bike lanes and covered footpaths are joined with no gaps, so every trip works without a car. `#stage-connect` follows one traveller (walk, cycle, bus, covered walk); the network overlay draws bus (cobalt), bike (green), walk (sand) and rail (white) as ribbons joined at interchange nodes, and shows the 2026 trip breaking at a highway, a car park and a pole by fast traffic.
   2. **Station-area revamp: a city beside the station, not a highway.** Grand stations (modern tropical roof + heritage arches), proper bus stops (shade, seats, live times, safe crossing), homes and shops within a 10-minute walk.
   3. **Shared spaces from empty car parks** (the owner's strongest goal): eliminate dead, underused space and use it for community life. Landowners get **tax breaks** for turning underused surface parking into community space (parks, shop lots). Parking is **stacked** (underground, or multi-storey parking buildings) instead of a sea of asphalt. The parking building's ground floor holds **mini shop lots, food stalls and a bus stop**, so it doubles as a **park & ride** as well as mall parking. Example from the owner's own area: a hypermarket with a huge, ugly, mostly empty car park that nobody visits unless they must. Do **not** name the brand on the site.
   They own `#phase-1` and `#phase-2` (`.blog-section--signature` + `.signature-badge`), charter cards 0 and 1 (`.charter-card--signature`), the goal stages, and the gate headline; Goal 3 is being added (2026-12-01).
   Other owner positions to keep: **"Cross the road and feel safe, not lucky"**; footbridges are fine only if low, with lifts, connected and maintained; a **driving-school module** teaching that pedestrians have priority (always stop), plus the law and penalty, for new drivers and test retakers; buses young people can use to *jalan-jalan* without a car.
4. **Visual & UX Rules**:
   - **Theme**: Malaysian **RapidKL Cobalt Blue (`#0047AB`) + Signal Red (`#D92332`)** + tropical emerald green (`#0E7C59`). **Zero purple or magenta.**
   - **No mouse-following camera drift** and **no sharp zig-zag camera angles** — keep the camera gliding smoothly along a calm, straight forward axis.
   - **No early 3D spoiler toggle buttons** in Chapters 01–02 — let the ugliness-to-shared-spaces progression happen naturally as you scroll.
   - **No white footer bar at the bottom** — keep the end-of-scroll Kuala Lumpur city showcase full-bleed 3D with the floating **Before / After** slider (`progress > 88%`), floating **↑ Top** button, and subtle bottom-left copyright badge.
   - **Compact left/right cards** (`max-width: 455px`) with bold scannable headlines (`<mark class="hl">`) and an accent ribbon (gold on signature cards) so text is instantly readable without blocking the center 3D city.
   - **Logos in Top Bar**: GitHub avatar (`github-avatar.png`) for the brand mark, custom sidewalk/leaf SVG (`kakilima-logo.svg`) for **KakiLima**, and the portfolio site's own glass `\7` tile (`7ymera-glass-logo-256.png`, copied from `7ymera.github.io/assets/icons/`) for **Portfolio**.

---

## Project Architecture & File Map

Plain HTML5, Vanilla CSS, Vanilla JS (ES modules) + Three.js `0.128.0` from npm, bundled by **Vite**. No framework. `npm run build` outputs `dist/`, which Vercel serves.

| File | Responsibility |
|---|---|
| `index.html` | Semantic HTML5 structure, `Press to Go` opening pill, top nav with real logos, 7 scroll chapters (`00`–`06`) + full-bleed bottom `#city-showcase`, floating `Before / After` dock (`#compare-dock`), and `↑ Top` button. |
| `styles.css` | RapidKL Red & Blue light/dark design system, compact side-mounted cards with 6px accent ribbons & `<mark class="hl">` highlights, bottom chapter dock, top scroll hairline, kinetic year watermark, and responsive breakpoints. |
| `src/main.js` | Entry point of the scroll story: scene, app bridge, civic whimsy layer. `src/play.js` is the entry of `play.html`, the congestion game (scene in `mode: 'play'` + the simulator). |
| `src/scene.js` | Complete Three.js 3D Malaysian metropolis engine (see breakdown below). |
| `src/scenarioCopy.js` | Short captions for the five scenarios played by scroll in `#stage-widen`. |
| `src/simulator.js` | The congestion game on `play.html` (no longer in the scroll page). Induced Demand Test: the control panel and metrics. It drives the live 3D city (`ManifestoScene.setSimScenario`) while its section is on screen. Four steps: status quo, Bypass 2 (more flyovers), Bypass 3 (even more), mass rail instead. The copy's position: cars cause congestion, not people; mass transit fixes it; it is not too late for Malaysia. Metrics are an illustrative model and say so on the page. |
| `src/audio.js` | Scroll-driven Web Audio soundscape plus optional LRT pledge chime, tactile transit tick, and Bus 750 horn SFX. |
| `src/whimsy.js` | Witness Pledge celebration (chime + self-cleaning RapidKL confetti burst), Share Manifesto button & toast (mobile Web Share / desktop clipboard fallback), micro-SFX wiring, and `H` Bus 750 jam-horn easter egg. |
| `src/whimsy.css` | Styles for `.creed-actions`, `.share-btn`, `.share-toast` (clears `#compare-dock`), CTA sheen sweep, RapidKL-palette confetti burst, and reduced-motion parity. |
| `src/city/layout.js` | The street cross-section (`CROSS`, `X`, `STOPS`: single source of truth for every lane x), plus shared constants: boulevard (straight to z -760), KLCC (the only landmark), corridor, station and Goal 3 districts. Pure data. |
| `src/city/network.js` | The road network as a graph (nodes + roads). Every road ends at another road, a tunnel portal, a ramp landing, or a horizon node. Pure data. |
| `src/city/roadMesh.js` | Builds ground roads (lane-marked strips that fade into the haze), curved deck ramps and piers from the network. |
| `src/city/backdrop.js` | The background city: ~165 instanced low mid-rise blocks (one draw call), placed clear of roads, ramps and the story sites. |
| `src/city/underDeck.js` | "Under the highway": the river (a channel swept along `RIVER` in layout.js, cut through the terrain, one water strip) and the park beside the deck: courts, rain gardens, permeable paving, wakaf, kiosks, playground, wetland pond, riverside walk and bike track, terraced bank, flood post, ribbed absorptive panels on the deck underside and fascias, a planted berm facing the courts; 2026 state is gravel, fence, parked cars, concrete channel. Draws: channel 1, water 1, 2036 park 4, 2026 park 2. |
| `src/city/underLine.js` | "Under the line": the covered street beneath the LRT (bike track, paved walkway, planted pier colonnade, concourse with glass lift and escalator, kiosks, LED strips, feeder bus stop) and its 2026 state (gravel, fence, parked cars). Four draws in 2036. |
| `src/city/connections.js` | End-to-end connectivity (pure data + one builder): the bus, bike, walk and rail network lines, the interchange nodes, the feeder bus loops, the traveller's journey legs, the 2026 breaks, and the few physical links that close the gaps (bike links, a feeder street to the park & ride; the old raised crossing over the boulevard is gone, see Fix D), plus the rounded bus paths (`BUS_R` 12 m, left turns only) of the feeder buses. Draws: four ribbon meshes, an underlay, grey 2026 fragments, nodes, breaks, links. |
| `src/city/busTurns.js` | Fix C: the bus gates where a feeder leaves or joins the bus lane: a cobalt bus-only pocket that follows the bus's own curve, a raised table over the motorbike lane and promenade, stop lines and a bus-priority signal (a "B" aspect). Two draws. |
| `src/city/busPassengers.js` | Fix A: ~55% of the seats taken plus three people standing, as ONE vertex-coloured mesh added to the bus model, so every bus (hero, lane, feeder, stop) is full without a second draw per bus. |
| `src/city/resCrossing.js` | Fix D: the safe crossing on the residential street (raised table, zebra, kerb planters, belisha beacons, a "SEKOLAH 30" sign). The boulevard has no at-grade crossing in 2036. |
| `src/city/dreamTransit.js` | "Dream transit": the Elizabeth-line style cutaway diorama (elevated station, portal, daylit box station with a glass-and-lattice canopy, twin bored tunnels, a deep vaulted station with screen doors, escalator shaft, lift, oversite building; one nine-car teal-and-brass train) plus the 2026 "today" plot. About 10 draws. |
| `src/city/tourSites.js` | The thirteen Showcase-tour sites: orbit centre, radius and height (and a tighter phone pair) from `layout.js`. Pure data. |
| `src/tour.js` | The Showcase tour UI: "Tour the plan" buttons, the site cards, Prev / Next, the 2026 | 2036 switch (key B, hold), Show connections, Auto-compare, Auto, pins and keys. The orbit camera itself is in `scene.js` (`setTour`, `tourGo`). |
| `src/pins.js` | The 3D pins of every goal stage (and the tour), shared by `src/app.js` and `src/tour.js`. |
| `src/city/homes.js` | Terrace houses behind the bus stops (two instanced draws), placed from the cross-section in `layout.js`. |
| `src/city/mergeModel.js` | Folds each loaded glTF into one mesh per material (or one vertex-coloured mesh for flat-colour models). |
| `src/city/instancedSet.js` | Draws many clones of one model as a few instanced calls, with per-chunk and per-instance frustum culling. |
| `src/city/clearance.js` | How much free space there is around a point (roads, ramps, landmark plots, corridor). Pure data. |
| `src/city/osmCity.js` | Real KL buildings (OpenStreetMap footprints and heights, from the portfolio's `kl_city.json`): places them around KLCC and removes any building, roof included, that would sit on a road, ramp, landmark or the corridor. Pure, so the checker runs the same code as the browser. |
| `src/city/sharedSpaces.js` | Signature Goal 3 in 3D: hypermarket car park (2026) to parking building + shop lots + bus stop + community park with strollers and cyclists (2036), driven by `sharedFactor` from the `#goal-shared` stage. |
| `src/city/stationDistrict.js` | Signature Goal 2 in 3D: 2026 shed + car park swapping to the grand station, plaza, bus interchange, mixed-use blocks and Komuter train, driven by `stationFactor`. |
| Goal stages (`#goal-1..3`) | Full-screen card-free 3D moments before the Goal 1, Goal 2 and Fix 4 cards: big title, camera shot (`GOAL_POS`/`GOAL_LOOK` in `scene.js`), 3D pins (`GOAL_PINS` in `src/pins.js`), "Hold to see 2026", and the crossing where traffic stops for pedestrians. Progress comes from `setGoalProgress`. |
| `src/city/busMotoLane.js` | Signature Goal 1 in 3D: separate bus and motorbike lanes: kerbs, the 1.2 m planted green noise wall between the car and bus lanes, bollards, island-stop raised zebras, "BAS SAHAJA" / "MOTOSIKAL" road text and the slow-side line. `street.js` (road, islands with their railings, hedge-on-a-wall buffer, motorbike lane ribbon) and `tunnel.js` (the z -96 underpass) sit beside it. Driven by `laneFactor` in `scene.js`, which also runs the motorbikes, cyclists, Bike & Ride hubs, the raised crossing and the jejantas makeover. |
| `src/city/community.js` | The pocket park with a RapidKL-blue basketball court and the KL Sentral-style transit hub (vaulted glass roof, sign, bus-bay canopy) that grow in with the transformation, in the gaps between shophouse rows. |
| `src/city/skyline.js` | The real-KL city as six flat-shaded meshes with window-grid facades, plus the Bukit Nanas hill and canopy. |
| `src/camera/path.js` | The scroll camera: one forward glide that climbs over KL, with the gaze easing onto each landmark. A pure function of scroll. |
| `src/post.js` | Desktop post-processing: HDR bloom, filmic tone map, grade, vignette. Falls back automatically on slow machines. |
| `tools/check-city.mjs` | Oracle: `npm run check`. Fails if a road dead-ends, a ramp misses its landing, a real-KL building overlaps a road or landmark, the camera turns too fast, reverses, or clips a building. |
| `tools/camera-report.mjs` | Prints turn rate and backward steps of the old camera next to the new one. |
| `src/mirage/env.js` | Golden-hour PMREM environment map. |
| `src/app.js` | `Press to Go` opening handoff, rAF-throttled scroll progress → `ManifestoScene.setScrollProgress()`, sound toggle, skip-link focus handling, **End-of-Scroll Before / After** slider + timelapse (`setCompareRatio`), and local **Witness This 10-Year Pledge** stamp. Smooth scrolling and the timelapse respect `prefers-reduced-motion`. |
| `vercel.json` | Clean URLs, immutable `/assets/*` cache header, and hardened security headers (`X-Frame-Options`, `Permissions-Policy`, `X-Content-Type-Options`, `Referrer-Policy`) for static Vercel deployment. |
| `vite.config.js` | Vite build configuration with split `three` and `motion` (`gsap`, `lenis`) vendor chunks plus static `assets/` copy plugin. |
| `assets/og-card.png` | `1200×630` RapidKL-palette Klang Valley social share preview card (`og:image` / `twitter:image`). |
| `assets/city/*` | Real 3D Kuala Lumpur landmark JSON models (`klcc.json`, `menara_kl.json`, `merdeka118.json`, `exchange106.json`), terrain textures (`terrain_color.jpg`, `terrain_ao.jpg`, `terrain_h.json`), and building facade textures (`facade_glass.jpg`, `facade_night.jpg`) imported from `7YMERA/7ymera.github.io`. |
| `assets/icons/*` | `github-avatar.png` (GitHub profile logo), `kakilima-logo.svg` (custom shaded sidewalk + tropical leaf emblem), `7ymera-glass-logo-256.png` (the portfolio's own logo). |

---

## 3D Scene Architecture (`src/scene.js`)

1. **Interactive `Press to Go` Opening**:
   - Camera opens directly behind a detailed **RapidKL 750** bus (`W 750 MY`, glowing amber `750 · KL SENTRAL` canvas LED matrix, dual red brake lights, roof AC pod) parked in lane `-2.4` at `z = 48.5`.
   - Clicking **Press to Go** (or clicking directly on the 3D bus via `THREE.Raycaster`, or pressing `Enter`) performs a subtle **zoom-in → smooth pull-back & rise**, revealing the **frozen, motionless morning jam** (zero clipping) and the original hazy Kuala Lumpur skyline. The bus and jammed cars stay completely stuck until you scroll forward into the dedicated bus-lane vision.
2. **True "Ugliness (2026) → Shared Spaces (2036)" Scroll Progression**:
   - **Act 1 (`0.00 – 0.35`)**: Exhaust-haze grey sky, denser fog (`0.0036`), dark stained sidewalks, drab weathered grey shophouses & towers, bare concrete highway overpass, motionless jammed cars, red intersection lights, and stuck RapidKL 750 bus.
   - **Act 2–3 (`0.35 – 0.76`)**: Haze clears into crisp blue sky (`0.0020`), sidewalks brighten into warm sandstone, shophouses & towers bloom into authentic Malaysian heritage colors + glowing storefronts + rooftop gardens, highway pillars & deck planters bloom with **tropical vines and vibrant Malaysian flowers** (hibiscus red, golden Allamanda, coral Ixora, white frangipani), **34 cars & box trucks** actively cruise on top of the highway deck (`y = 7.6`), RapidKL cobalt-blue bus lanes & illuminated RapidKL bus stops activate, congestion clears, **RapidKL 750** glides freely, **community parks + a full 3D basketball court** and strolling scale walkers appear, and the **elevated LRT/MRT viaduct** (solid columns, KL Sentral-style concourse hub, gliding 4-car electric train) comes alive.
   - **Zero Clipping & Map-Accurate KL**:
     - The elevated LRT ends cleanly at `z = -196` and dives **underground** down a ramp into a tunnel portal (`z = -196 → -236`) well before Petronas Twin Towers.
     - The main boulevard ends at `z = -255` and connects into a **curved KLCC perimeter ring road** around Petronas Twin Towers.
     - All four real 3D KL landmarks sit at GPS-proportioned bearings looking northeast from Shah Alam / Mid Valley and are individually colored to match reality: **KLCC** (brushed silver + emerald-sky glass), **Menara KL** (ivory white + gold pod on green Bukit Nanas hill), **Merdeka 118** (silver diamond frame + crystalline blue glass), and **The Exchange 106 TRX** (royal-cobalt glass + champagne-gold crown).
3. **End-of-Scroll Before / After Showcase (`scroll > 88%`)**:
   - Smooth panoramic orbit over the entire transformed Kuala Lumpur metropolis, paired with the floating **`2026 · Before` ↔ `2036 · After`** slider (`ManifestoScene.setCompareRatio(0..1)`) that morphs the entire 3D city live.

---

## Iteration History (What Was Built & Refined)

1. **Initial Foundation (`77e641b`)**: Built the 6-chapter scroll manifesto, civic-editorial CSS, Three.js morphing street, and Vercel static config.
2. **Real KL Models & Year-Driven Timeline (`dc7f1a7`)**: Removed all age mentions in favor of pure years (`2026`–`2036`), imported the 4 real 3D KL models from `7YMERA/7ymera.github.io`, added kinetic year watermark & Auto-Cruise.
3. **Keep & Green Highways (`51f2c79`)**: Added Chapter `02` (*"Does this mean destroying highways? No."*), kept the 3D concrete overpass standing permanently, and wrapped it in living greenery.
4. **Steady Camera & Railway Advocacy (`abb2dba`)**: Removed mouse-follow camera parallax, added elevated railway viaduct + gliding 4-car electric train, and expanded the 2036 Charter to 6 pillars led by Railways.
5. **Real RapidKL 750 Commute Audit (`20266c4`)**: Added Alif's real **Section 13, Shah Alam → Mid Valley (18 km · 40 min · 2.22 min/km)** commute math while keeping his exact apartment private.
6. **RapidKL Red & Blue Showcase + Portfolio Assets (`65a95b6`, `cca9425`)**: Switched to RapidKL Red & Blue theme, imported portfolio terrain/facade textures, added gradient sky dome + 900 stars, fixed choppy Exchange 106 shading, removed white footer bar & source link, moved KakiLima & Portfolio to top nav, expanded into a sprawling colorful Malaysian metropolis with prominent RapidKL bus stops and map-accurate KL coordinates.
7. **Highway Traffic, Flowers, Parks, Basketball Court & Solid LRT (`d5d2a0b`, `6552cb5`)**: Added 34 visible vehicles on top of the highway deck, decorated highway pillars & planters with vibrant Malaysian flowers, fixed floating LRT station roofs with full columns + KL Sentral concourse, built a community park + 3D basketball court, colored all 4 KL landmarks accurately, and upgraded scroll cards with big highlighted headlines.
8. **Ugliness → Shared Spaces + End-of-Scroll Before/After (`f0aac9c`)**: Made sky haze, sidewalks, shophouses, awnings, and towers progressively transform from drab 2026 grey to vibrant 2036 colors, and added the end-of-scroll Before/After slider.
9. **`Press to Go` Opening, Underground LRT, KLCC Ring Road & Logos (`d7c87f9`, `dcb509d`, `a2c17da`)**: Replaced the opening modal with the interactive `Press to Go` behind-the-bus opening (zoom-in → pull-back with frozen zero-clipping jam), smoothed camera angles to a straight forward glide, routed the LRT underground into a tunnel portal before KLCC, added a curved KLCC perimeter ring road, and added the GitHub avatar, custom KakiLima SVG, and glossy mirror `\7` portfolio logo.

10. **Polish pass (2026-11-27)**: Fixed a `metricCur is not defined` crash in the simulator, removed the duplicate scenario label and emoji icons (now outline SVG), made reduced-motion honoured across scroll, intro, simulator and timelapse, raised tap targets to 44 px, darkened small red text for contrast, fixed the skip link to move focus, removed the unreferenced legacy root `app.js`/`scene.js`/`audio.js`, and added twitter meta and a `<noscript>` summary.
11. **Induced Demand Test in 3D (2026-11-27)**: The simulator is now a full-bleed section whose stage is the 3D city itself. Each bypass grows as a tangle of looping, crossing flyovers (Malaysian interchange spaghetti, built as curved ribbons with instanced piers) and floods with bumper-to-bumper traffic (instanced cars, 3 draw calls per ribbon); "Mass rail" collapses the stack and plays the existing 2036 transformation. Removed the 2D canvas, the invented "2028/2032" years and the unsourced stats, and corrected the old 48-minute journey to the measured 40.
12. **Real-KL network, skyline and camera (2026-11-27)**: Roads are now a checked graph: the boulevard joins the KLCC ring through a curved connector, four arterials (Ampang, Tun Razak, Sultan Ismail, Pantai-bound) leave the ring and run off into the haze, cross-streets run to the horizon, both ends of the elevated highway come down and land on roads, and the rail viaduct dives into a tunnel at each end. Grey boxes became a rule-placed CBD skyline with window facades; Bukit Nanas is a real hill with trees. The camera is one forward glide with landmark highlights (old camera: up to 3,446 deg per unit of scroll and backward motion in 224 of 600 steps; new: 238 and none). Desktop gets HDR bloom, filmic grade and vignette.
13. **Real towers and a dying street (2026-11-27)**: Landmark models are the portfolio's newer exports (Merdeka 118 has twice the triangles of the old copy, which is why it looked patchy). The procedural boxes are gone: the background is real Kuala Lumpur (OpenStreetMap footprints and heights from `7ymera.github.io`, `assets/city/kl_city.json`, credited in the page), about 1,100 buildings kept after clearing roads and the corridor. The bypass flyovers now sweep left and right over the shophouses; with them, the regular roads empty and the shoplots grey out, and the simulator says what that means: noisy, dead, and nobody wants to live, work or do business there.
14. **Brief audit fixes (2026-11-27)**: cards are compact (455 px) and alternate left and right so the street stays visible, with "destroy highways" on the right; key phrases are bigger and bolder; the highway turns green only when its own chapter arrives (47-62% scroll) and starts jammed and still, flowing only once congestion clears; the bus's rear sign shows `750 / KL SENTRAL` in amber LEDs; phases are flowcharts (nodes, arrows, an interchange node) joined by rail-map lines drawn from the cards' real positions, and three lines fan from Phase 3 down both sides of 2036; the park with a basketball court and the KL Sentral hub exist; Before / After labels; portfolio logo from the portfolio; sound copy now says trees absorb, reflect and disperse noise and buses make streets quieter.
15. **Simulator as a HUD, real landmark colours, road widening (2026-11-28)**: the Induced Demand Test now has a drone-HUD frame (step list, live readout with vs-today chips, pins on the city, autoplay) and a new step that demolishes the shophouses and adds lanes that fill up. Landmark finishes follow their real materials.\n15. **7YMERA/skills pass & Lenis smooth scroll (2026-11-27)**: added Lenis smooth wheel scrolling (gated while intro is locked, paused on hidden tabs, disabled under `prefers-reduced-motion`); wired `.animate-on-scroll` onto editorial chapters, charter pillars (staggered), and creed box; upgraded the RAF loop to truly cancel/restart on offscreen, hidden tab, or `webglcontextlost`/`webglcontextrestored`; paused hidden `.scroll-cue-chevron` bounce animation; fixed Web Audio `setTargetAtTime` queue buildup (`cancelScheduledValues`) and paused horn/bird timers when muted or hidden; scaled HiDPI post-processing MSAA (`dpr > 1.25 ? 2 : 4`); enforced mobile DPR cap on resize and trimmed heavy mobile `backdrop-filter`; added portrait FOV pullback, reactive `prefers-reduced-motion`, graceful `.no-webgl` fallback, and sunlit 2036 breeze motes (`cloud-pass` skill).
16. **High-visibility cinematic & 21st.dev upgrade (2026-11-27)**: added GSAP ScrollTrigger masked word-by-word kinetic headline reveals (preserving `<mark class="hl">`), staggered flowchart station cascades, rolling RapidKL 750 stat tickers (`40 min` / `22 min`), scroll-drawn rail-map SVG beams with glowing interchange pulses, floating Kinetic Year & Transit Line HUD (`2026 → 2036`), 21st.dev cursor-tracked border spotlight + subtle 3D tilt + interactive **Grid ↔ 3D Deck** Charter switcher, and dramatic 2026 overcast smog → 2036 golden-hour 3D sky contrast with atmospheric sun scatter, golden sun corona sprite, brighter sunlit motes, and dynamic post-processing saturation/bloom mood grading.
17. **Performance, Route HUD, Accessibility & Civic Whimsy pass (2026-11-27)**: added immutable `/assets/*` caching and hardened security headers (`X-Frame-Options: DENY`, `Permissions-Policy`) in `vercel.json`; split `motion` (`gsap`, `lenis`) into its own Vite vendor chunk alongside `three`; generated a `1200×630` RapidKL-palette Klang Valley social preview card (`assets/og-card.png`) wired to `og:image` and `twitter:image`; converted `#year-hud` into an interactive 9-stop **Klang Valley Route Map** drawer (`#route-drawer`) with live scroll-synced `aria-current="location"`, smooth Lenis jump, and keyboard navigation; upgraded Charter accessibility (`Enter`/`Space` grid activation, `ArrowLeft`/`ArrowRight` 3D Deck nav, `44×44px` `.deck-dot` hit targets, `>= 44px` `.view-pill`/`.btn`/`.route-stop`, high-contrast Cobalt/Gold `:focus-visible`); and added `src/whimsy.js` + `src/whimsy.css` + Web Audio micro-SFX (`playChime`, `playHorn`) for the Witness Pledge chime & self-cleaning confetti burst, Share Manifesto button & toast (above `#compare-dock`), tactile CTA sheen sweeps, and the `H` Bus 750 jam-horn easter egg — all verified across `1300×820`, `390×844`, and `prefers-reduced-motion: reduce`.

---

## Run Locally & Deploy to Vercel

```bash
npm ci
npm run dev        # Vite dev server
npm run build      # outputs dist/
npm run preview    # serves dist/ on :4173
```

**Deploy on Vercel**: Import `7YMERA/jalankita-my` → Framework Preset: **Vite** (settings come from `vercel.json`: `npm run build`, output `dist`).

**Before pushing**: `npm run check` (city and camera oracle), `node --check src/*.js`, `npm run build` with zero errors, and look at a real frame at 1300 px and 390 px (light theme).

**Debug**: add `?debug` to expose `window.__stage` (`scene`, `camera`, `renderer`, `setCam([x,y,z, lx,ly,lz, fov])`) for overhead layout shots. `?post=off` / `?post=on` forces post-processing off or on.

## Story structure (2026-12-01)

Five acts, same section ids and order as before so the 3D scroll timing is unchanged: Act 1 `#opening` + `#frustration` (the reality and the 750), Act 2 `#jam-simulator` (why widening fails), Act 3 the fixes (`#highways-reimagined` = Fix 1, `#stage-widen` (scroll-played congestion test), `#stage-highways`, `#stage-skyline` (what-if), `#goal-1` stage then `#phase-1` = Fix 2 buses and motorbikes, `#goal-2` stage then `#phase-2` = Fix 3 station cities, `#goal-3` stage then `#phase-3` = Fix 4 streets, `#goal-shared` stage then `#shared-spaces` = Fix 5 shared spaces / Signature Goal 3, then `#stage-connect` = end to end, door to door), Act 4 `#phase-4` (2036, one morning, charter), Act 5 the `.promise-path` ("Who's making this promise", the 2026-2036 career path) inside `#phase-4`. `#phase-1` to `#phase-3` are no longer "Line 01/02/03 career" chapters.


**Owner decision (Phase 1 of the lighter city):** KLCC is the only landmark left; Menara KL, Merdeka 118, Exchange 106, Bukit Nanas, the KLCC ring road and the real-KL OSM building city were removed. The background is one instanced mesh of simple blocks.

**Asset credits (CC0):** 2036 sky `assets/city/sky_2036.jpg` is Poly Haven's kloofendal_48d_partly_cloudy_puresky by Greg Zaal. Surface textures in `assets/textures/` are ambientCG Grass001, Asphalt031, PavingStones128 and Concrete031. See `assets/city/SKY_CREDITS.md` and `assets/textures/CREDITS.md`.
