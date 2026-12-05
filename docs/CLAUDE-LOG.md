# Jalan Kita (jalankita-my, formerly ruangkita-my / alif-manifesto) handoff & agent log

> Read this first alongside `7YMERA/skills/project-skills/alif-manifesto/SKILL.md`. Update it in the same commit as any change. Keep under ~200 lines.

## 2026-12-05 · Showcase tour and end-to-end connectivity (spec 3), plus the stops-stage camera fix

- **Stops fix (first):** the `#stage-stops` late pan to the residential street ended at (54, 5.5, 126), so a house wall filled the middle of the frame and the "Set back, behind a barrier" pin pointed at bike parking. The pan now starts at t 0.8 (smoothstep 0.8..0.97), ends high and well back (74, 26, 138) looking at (40, 0, 50) so the residential street and the island stop read together, and the pin stays on the island railing (still in frame at 0.85, small at 0.95).
- **Showcase tour:** `src/city/tourSites.js` (12 sites, orbit centre / radius / height, phone pair), orbit camera in `scene.js` (`tour` state, `setTour`, `tourGo`, `setTourOverlay`, `getTourPhase`, `isReady`). The camera lerps centre, radius, height and angle together to the next site, then orbits (52 s per turn); leaving glides back to the scroll pose through `tour.blend`. The site's own stage details play because the scene sets that stage's `goalT` to 0.7; the 2026 | 2036 switch is the existing compare ratio override, so every factor swaps together, damped. `src/tour.js` is the UI (bottom bar of cards, Prev / Next, arrow keys, B, hold, Show connections, Auto-compare, Auto, Esc), `src/pins.js` the shared pin data (moved out of `app.js`). Entry points: top-bar "Tour" (also on `play.html`), a big button in `#city-showcase` and at the end of `#phase-4`, `?tour=<id>`. While it runs `app.js` stops Lenis and ignores scroll; `html.is-touring` hides the story. (A first version used `html.tour`, which collided with the overlay's own `.tour` rule and made the page unscrollable: the root class is `is-touring`.) Far stage groups are hidden by distance while orbiting a small site (`tourFar`).
- **Network overlay:** `src/city/connections.js`. One merged ribbon mesh per mode (bus cobalt on both bus lanes, bike green on both promenade tracks, the residential lanes, the under-line, riverside and link tracks; walk sand; rail white on the LRT and the KTM line), a dark underlay, a UV dash crawl in the direction of travel (static under reduced motion), 13 interchange nodes with a dot per mode, grey broken fragments and 3-D red crosses in 2026. Left-hand traffic is respected: the -x bus lane runs -z, the +x lane +z, the feeders only make left turns across nothing.
- **Links added** (so the four networks join; all in one plain-colour mesh, 2036 only): (1) connector bike lane to the residential lane, x 54..59 at z 106..108.5; (2) a raised crossing with zebra bars over the whole boulevard at z 106..112, so the home streets reach the west promenade; (3) bike link from the west promenade track to a new Bike & Ride hub under the elevated highway (x -32.5, z 88, a third instanced hub); (4) a feeder street from the west promenade to the shared-spaces park & ride (x -60..-26, z 58..66).
- **Feeder buses:** three, instanced with the others, closed loops A (+x lane, connector, residential street, z -12), B (cross street z -96 to the station foot) and C (the park & ride street). The journey bus is a fourth proxy.
- **`#stage-connect`** ("Door to door. No car needed.", key `connect`, 360vh, `connectFactor`): one traveller (a walker, the cycle-rider proxy, the journey bus) on five legs, each with a ring and a beacon in the leg's colour, pins "Walk 4 min", "Cycle 6 min, protected", "Bus 12 min, own lane", "Walk 3 min, covered", "Arrived: 25 min, no car" (footnote "Illustrative times"), the camera blended over eight poses. Hold to see 2026: the network turns grey with breaks, the traveller stops where the bike lane ends (red ring), pins "Today: you'd drive", "The bike lane ends at the highway", "A pole by fast traffic". HUD chapter 2034 "End to end", drawer stop "Door to door".
- **Copy:** gate subline, Goal 1 sentence about feeders, the 7:40 morning vignette now a full door-to-door trip, the RAIL charter card became PRINCIPLE "End to end, door to door", meta / OG / twitter / share text.
- **Perf (1440x900, `?perf=1`, headless; calls / triangles):** open 172 / 320k, highways 103 / 198k, under the highway 180 / 289k, what-if 233 / 148k, goal 1 222 / 356k, stops 0.5 220 / 385k, stops pan 0.95 286 / 538k, under the line 185 / 247k, goal 2 177 / 242k, bridges 280 / 583k, goal 3 269 / 532k, jalan 225 / 323k, shared 180 / 140k, **connect 0.4 331 / 530k**, connect 0.85 286 / 480k, finale 123 / 133k. Tour, three angles each: site 1 321 / 707k, 311 / 417k, 258 / 355k; site 4 295 / 524k, 335 / 490k, 290 / 371k; site 9 309 / 424k, 435 / 793k, 261 / 491k; site 11 460 / 910k, 454 / 755k, 396 / 568k. Over the budget: connect at 0.4 (calls), tour sites 1, 4, 9 at their worst angle and site 11 everywhere (everything is 2036 at once and the orbit sees the whole street). Trim candidates are in NEXT-STEPS (known issues).
- Checked: `npm run check`, `node --check` on every file in `src/`, `npm run build`; tour flow (open, wheel blocked, arrows, B, Auto, Esc restores the scroll position, deep link, play page); screenshots in the scratchpad `tour/` folder.

## 2026-12-05 · Safe stops and noise (spec Part C), plus two known-issue fixes

- layout.js `CROSS`: separator `kerb` 0.4 -> 1.2 (it now carries the wall), `busLane` 3.6 -> 3.3, `kerb2` 0.6 -> 0.4, `motoLane` 3.6 -> 3.3 (the total is unchanged), `island` 2.6 -> 3.2 (1.5 m setback). `stopShift` grew by 0.8 m, so the deck, viaduct, homes and shops derived from it moved out by 0.8 m; the hard-coded x ranges in underLine.js (24.3..34.8) and underDeck.js still hold.
- Green noise wall (busMotoLane.js, `wall` group, one vertex-coloured draw, scales with `laneFactor`): a 1.2 m planter on each car-lane kerb with a concrete body, coping, pilasters every 3 m, a lumpy shrub row and creepers over the faces; segments stop at the cross streets. The blue reflector posts on that kerb were removed. Not present in 2026.
- Promenade buffer (street.js, promenade.js): the kerb and buffer are now a 0.46 m low stone wall, with the hedge standing on it (0.65 m). Trees unchanged.
- Island railings (street.js): waist-high rails on both island edges, 9 m open at the bus doors on the bay side, 5.6 m open at the zebra on the motorbike side. The first stop's railings are a separate draw (`street.stopRails0`) that grows in with its shelter. The shelter, the waiting people and the arrival board moved to `SHELTER_X` / `WAIT_X` (scene.js): 1.65 m behind the bay edge.
- Stops stage 2026: the pole and a puddle now sit on the island's bay edge (or on the kaki lima edge in the true 2026 street), two people (`kind: 'edge'`) stand there, and the stage's bus is shown at the kerb for the whole stage, so the traffic is about 0.3 m from them.
- Under the highway: ribbed absorptive panels (one draw) on the deck underside between the LED strips and on both fascias; a planted berm (crest 1.3 m, shrubs) along the boulevard side where nothing else stands, four stretches.
- Pins: Goal 1 "Green noise wall" (4th, desktop only); stops "Set back, behind a barrier" (first) and "Was: one step from the traffic"; `#phase-1` copy sentence and a "Safe stops" milestone; README links docs/OWNER-STORIES.md.
- Known issues fixed: Bike & Ride hub moved from z -64 (it stood across the walkway under the line) to z 64; bicycles keep a gap behind the rider ahead (`keepBikeGap`); the jalan-jalan riders had three different speeds in one lane and now share one per heading.

## 2026-12-05 · "Under the highway": the riverside park beneath the elevated deck (spec Part B)

- New `city/underDeck.js` (`DK`, `createUnderDeck`) and, in layout.js, `RIVER` / `riverFrames()` / `riverOutline()` / `DECK_SITE`. The river comes from the west horizon at z -36, turns south at x -94 (clear of the Goal 3 site) and runs parallel to the deck into the fog; the terrain has a hole along `riverOutline()` (scene.js), filled by a swept channel (one vertex-coloured mesh per state) and one animated water strip (scrolling ripple texture; frozen under reduced motion). The z -96 and z -182 cross streets carry on over it on short bridges. clearance.js excludes the river corridor and `DECK_SITE` (x -80..-24, z -22..-152), so 40 background blocks west of the corridor are gone (160 -> 120).
- 2036 (`g36`): futsal court and a basketball half-court under the deck (lines, low fences, lit poles with LED heads), permeable paver pad (grid texture), rain-garden swales between courts and lawn, wakaf with benches, four hawker kiosks, benches, mural bands and planters on four piers, warm LED strips under the deck, lawn with trees, playground, wetland pond with reeds and a boardwalk, riverside walk (paving texture) and 3.0 m two-way bike track (promenade green) joined to the promenade at the north end (z -26..-30) and across the z -96 street on a raised crossing, steps down the terraces and seating steps on the lowest tier, a flood-level post (three bands = three tiers). Channel 2036: three tiers (planted, planted, paved promenade) with reeds. 2026 (`g26`): gravel, chain-link fence along the bank, 12 parked cars, puddles, litter, weeds, stained piers, steep stained concrete trapezoid, brown-grey water.
- Stage: `#stage-underdeck` after `#stage-highways` (key `deck`, `deckFactor` = smoothstep(0.12, 0.6), ratio override first, hold, own pose at (-125, 26, -60), 5 pins, HUD chapter 2027, route-drawer stop). g26 shrinks and g36 grows with scale.y; the channel swaps at deckFactor 0.5; water colour lerps brown-grey to blue. People (6 walkers, 6 static on the courts and at the wakaf) and 4 riders show only while the stage plays; LED strips likewise. Both groups hide while the what-if skyline stage plays (it has its own promenade where the deck stood). Milestone "Under the deck" added to the `#highways-reimagined` card (it had no list, so it got a one-item `milestone-list`).
- Deviations: the old pocket park (community.js: lawn and 28 m court at x -50, z -79) is no longer added to the world; the park under the deck supersedes it (file kept, unused). Left shophouse rows at z -56 and -140 are no longer created (they stood on the site), in every stage. `three` 0.128 reads vertex colours as linear, so underDeck.js converts all plain/channel colours with `lin()` (the bike green is authored linear).

## 2026-12-05 · "Under the line": the covered street beneath the LRT (spec Part A)

- New `city/underLine.js` (`UL` constants, `createUnderLine`): z -34..-152 centred on the existing station canopy at z -102, x 24.3..34.8 between the promenade and the Goal 2 plaza. 2036 (`g36`): 3.0 m bike track (promenade green, dashed line) joined to the promenade track by green links at both ends and either side of the z -96 cross street, a paved walkway (paving texture) with the pier colonnade wrapped in planters and vines, hanging planters, benches, cobalt wayfinding totems, kiosks, a concourse with a glass lift shaft and an escalator from the platform beam, warm LED strips under the beam, a raised crossing over the cross street, and a feeder bus stop (shelter, sign, a bus, raised zebra) at the station's foot. 2026 (`g26`): gravel, chain-link fence, weeds, parked cars, a plain staircase.
- Deviation: the lane stops can't sit at z -102 (the motorbike tunnel is there), so instead of moving an island stop a feeder stop sits on the cross street at the foot of the station; the island stops stay put.
- Stage: `#stage-underline` after `#stage-stops` (key `under`, `underFactor` = smoothstep(0.12, 0.6), ratio override first, hold, own pose, 4 pins, HUD chapter 2029, route-drawer stop); milestone item added to `#phase-1`. g26 shrinks and g36 grows with scale.y; people (6 walkers, 2 waiting, 4 cyclists) and the bus show only while the stage plays; the viaduct is forced fully up whenever the stage has been reached (`railLift`).
- Removed the Goal 2 plaza's own bike track (it duplicated this one); the jalan stage cyclists now ride the under-line track.
- Perf vs HEAD (1440, calls / tris): open 180->182 / 350k->351k, goal 1 227->229, stops 246->248, goal 2 165->172 (+4.2%), jalan 237->235, shared 190, finale 133->135; the new stage 184 calls / 222k tris. LED and glass meshes are hidden outside the stage to stay inside the 5% budget at goal 2.

## 2026-12-04 · Bicycles leave the motorbike lane: highway promenade, residential bike-lane street

- layout.js: motorbike lane 3.6 m (motorbikes only), 0.3 m kerb + 1.0 m planted buffer, ~7.5 m promenade (3.0 m two-way bike track, 0.3 m strip, 4.2 m walk); frontage, DECK_X/VIADUCT_X and everything derived moved out (FRONT_SHIFT). `RES` holds the residential cross-section; `bikeCentre` follows the stop chicanes.
- New: `city/promenade.js` (hedge, benches, grates, tree positions), `city/residential.js` (road, kerbs, bike lanes, doors; one merged mesh plus `bakePlain` vertex-coloured draw in mergeStatic.js). street.js, tunnel.js, busMotoLane.js (give-way triangles, zebra over the track), homes.js, network.js (road check passes), clearance.js updated.
- Traffic: boulevard cyclists ride the bike track both directions (2036); residential street has 6 cyclists, 2 slow motorbikes, 3 walkers. Goal 1 pins and copy replaced; stops stage pans late to the residential street (pin "Home streets: bike lanes, no motorbike lane"); `#stage-jalan` camera and pins unchanged.
- Perf kept within 5% of 5888913 at all six stages (tris: lane trees LOD, bridge foliage simplified, fewer bend samples, boxes without bottom faces; calls within +-3).
- Sim 40 s: 17 bay cycles, bus-bus 1.1-1.4 m, motorbike-motorbike 0.6 m, bicycle-bicycle ~0-0.6 m (queued at a zebra), bicycle-pedestrian 0.64 m; no motorbike-bicycle interaction (separate lanes).

## 2026-12-02 · Lanes split: bus lane, motorbike lane, island stops, motorbike tunnel (fixes)

- New cross-section in layout.js (bus lane 3.6 m, motorbike lane 4.2 m with a 1.3 m slow side; deck/viaduct now at +-28.6, homes 37.6, shops 41.2). New modules `city/street.js` (road, islands, bay, lane ribbon, 2026 grade cover), `city/tunnel.js` (underpass at z -96), `city/mergeStatic.js` (merges static boxes per material), `city/simplify.js` (vertex-clustering far LOD); `busMotoLane.js` rewritten (kerbs, bollards, decals as instanced meshes, island zebras).
- Fixes pass: motorbike lane is now a deeper amber (`0xb4600a`; three treats hex as linear, the old ochre rendered as pale sand) with white edge lines, dashed slow-side line, bicycle symbols, MOTOSIKAL and "50"; the "50 km/h" pin sits on it (z -27). Tunnel: walls and floor carry a warm emissive lift, ceiling LED strips under the cross street, thicker wall LEDs; the dip was always in the geometry (ramp, walls, roof, riders follow `motoY`) but is only obvious from low in the lane: `p3_tunnel_1440.png` is framed there. All old p3 shots were stale (old title); retaken from a fresh dev server.
- Perf: `InstancedSet` takes `lod: { dist, cell }` (far instances use a clustered copy of each part); used for buses, trees, hubs, bikes and riders. Hi-detail cars only within 26 m (was 38). Empty instanced meshes no longer stay visible. Fewer draws: planters / trees / walkways in one chunk, road strips + cross streets merged, both lane ribbons merged, tunnel baked to 2 meshes, static LRT viaduct merged per material.
- Stops are at z 40, 2, -178, -220 (deviation from the spec's z list, to clear the tunnel ramps). Station plaza shifted to x 31..41, dedicated bike track beside it; jejantas at z -60 / -132; hubs at z -64 / 88; raised crossing at z -96.
- Traffic: buses only in the bus lane, motorbikes in their own lists (two files on the inner 2.9 m), 3 cyclists per side on the slow side (2036 only), 30 km/h in stop zones, zebra yield, follow-gap between bikes.
- Motion test (40 s, sim hook): 17 bay cycles, bus-bus 1.1 m, motorbike-bicycle >=0.51 m worst case (axis-aligned, in a chicane; straight-road gap is 1.3 m, so the 1.2 m target is not met in the chicanes), motorbike-motorbike 0.6 m, no rider clips a tunnel wall.
- Perf (1440, `?perf=1`): goal 1 252 calls / 461k tris (was 260 / 667k), goal 2 164 / 220k (was 206 / 219k).

## 2026-12-01 · Phase 2 leftovers: motion test, deck and viaduct moved, play page, phone Goal 1

- Motion test: `window.__lane.sim(n)` (debug builds) steps the scene n x 50 ms with rendering off. 40 s of Goal 1 at t 0.85, sampled every 0.5 s: 19 full bay cycles, dwell 4 s, no bus stuck, 0 overlaps; min gaps: bus-bus 1.6 m, bus-motorbike 0.11 m. (First run found motorbikes crossing a bus that curved into its bay; bikes now ride the inner side of the lane at all times.)
- `DECK_X` / `VIADUCT_X` (layout.js) = +-23.8: just beyond the widest verge, so no pier stands in the bike track, kaki lima or a bay. Derived from them: highway deck, rails, piers, ramps (their ends now land at x -11.5), vine modules, LRT beam/piers/portals/station, Bike & Ride hubs, the what-if promenade, camera collision boxes, pins. Shops stand at `SHOP_X` 36.4, homes at `HOME_X` 32.8, the pocket park moved to x -50, the station plaza starts at x 28.
- play.html checked on all 5 scenarios, desktop and phone; sim tags and the widen step re-anchored to the new road.
- Phone Goal 1: slimmer head block; a pin is hidden if its label or anchor would touch the hold button.

## 2026-12-01 · Phase 2: the leftmost bus + motorbike lane, bus bays, homes

- **One cross-section** in `src/city/layout.js` (`CROSS`, `X`, `STOPS`, `bayAt`, `bikeTrackX`), per direction from the median: 1.0 m median kerb, 2 x 3.3 m car lanes, 0.4 m separator, **4.5 m bus + motorbike lane (outermost = leftmost for the driver)**, then 2.2 m raised bike track and 4 m kaki lima; at stops a 3.2 m bay is cut into the verge and the bike track and kaki lima step out behind it. Road slab, lane paint, kerbs, posts, road text, verge, bike track ribbon, bays, crossing slab/zebra/signals/stop lines, shelters, poles, boards, hubs and the cars' lane x all derive from it. Left-hand traffic checked: -z traffic on the -x side everywhere.
- 2026 has car lanes in all three lanes per side; in 2036 the outer one becomes the cobalt bus lane (cars in it vanish as before). The hero bus now stands in the outer lane.
- **Bus bays:** `stepLaneBus` (scene.js) gives every lane bus a state machine: slow down inside 24 m of a stop, curve into the bay, dwell 4 s (scaled to scene speed), rejoin only when the lane behind is clear; one bus per bay; buses never overlap (gap rule between buses sharing lateral space). Motorbikes ride either side of the lane centre (+-1.75 m), so they pass a bus in the lane or one in its bay. Bike-track cyclists follow the track's jog behind each bay.
- **Stops:** 4 per direction at z -30, -122, -163, -208 (clear of cross streets, the footbridges at -46/-142 and the raised zebra at -70). Shelter, 2026 pole-and-puddle, arrival board and waiting people derive from `STOPS`.
- **Shophouses cut roughly in half** (16 -> 10 rows; the rest make way for the Bike & Ride hubs and homes). **Homes** (`src/city/homes.js`, two instanced draws) stand behind the stops, except at the station plaza. Bike & Ride hubs moved to x 22, z 16 / -64.
- Copy: Goal 1 stage sub and the `#phase-1` paragraph now describe the Federal Highway style lane; pins re-anchored; Goal 1 camera now looks at the right-hand bay.
- Phase 1 follow-up: the background blocks now vary (calm palette of whites, sandstone, clay, muted greens and blues, rare cobalt; heights 12-45 m with a few towers; a darker warm roof per block; per-block window tone), still ONE instanced draw call.
- Not done: the optional underpass at the z -96 cross street; the old highway deck (x -16.5) and LRT viaduct (x 17.8) stay where they were, so their piers stand in the new verge.
- Perf after Phase 2 (1440x900): opening 240 calls / 440k tris, goal 1 291 / 547k, goal 2 161 / 200k, goal 3 194 / 143k, finale 146 / 174k; phone finale 101 / 117k.

## 2026-12-01 · Phase 1 of the owner's "lighter, straighter city": performance, ground, straight road, fewer buildings

Owner feedback: "the lag is crazy", "the ground is like a stretched ground.png", "remove buildings, leave just the Twin Towers on the right, extend the road straight". Owner decision (overrides the old rule): KLCC is the ONLY landmark; Menara KL, Merdeka 118, Exchange 106 / TRX, Bukit Nanas and the real-KL OSM city are removed.

- **Perf readout:** `?perf=1` shows fps, draw calls (incl. shadow + post passes), triangles, geometries, textures (`window.__perf()` for scripts). Off by default.
- **Why it was slow:** the Blender glTFs are hundreds of tiny meshes each (a footbridge is 386 nodes), so a frame was ~16,000 draw calls and ~2.4M triangles. Fixes:
  - `src/city/mergeModel.js`: every loaded glTF is folded into one mesh per material at load; flat-colour models (pedestrians, trees, planters, vine modules, shelters, walkways) bake colours to vertex colours so a whole model is 1-3 draws (`bakeVertexColors`).
  - `src/city/instancedSet.js`: clones (shop rows, vine modules, planters, trees, walkways, shelters, hubs, trains, buses, motorbikes, cyclists, plaza trees, cars) are drawn as `InstancedMesh`. Scene code keeps moving empty proxy Object3Ds; `sync()` mirrors them once per frame, culls per chunk and per instance against the camera frustum (three cannot cull inside an InstancedMesh).
  - Cars: full 8.6k-tri sedan only within 28 m and in view, a two-box stand-in beyond, nothing when out of view.
  - Shadows: 1024 map on desktop, none on phones; only the hero bus, the station and the highway deck cast. No bloom on phones or when `hardwareConcurrency <= 4`.
  - Lazy loading: the base street loads first; hub, motorbikes, cyclists, pedestrians, then the Goal 2 station models, then the Goal 3 site load after the first frame, in story order, each optional.
  - Highway deck piers, centre dashes and zebra bars are single instanced draws.
- **Ground:** the stretched `terrain_color.jpg` plane is gone. A flat 7 km plane with tiling ambientCG Grass001 (7 m tiles, normal map on desktop), a ~200 m value-noise colour variation in the shader, and the scene fog doing the fade. Credited in `assets/textures/CREDITS.md`.
- **Straight road:** the boulevard runs dead straight to z -760 (horizon node `mainN`, dissolving into the fog). The KLCC ring and arterials are gone from `network.js`; the highway's far ramp now lands on the boulevard at (-5, -336). `BASIN.maxRoadRadius` raised to 640.
- **Background city:** `src/city/backdrop.js` places ~165 low mid-rise blocks (12-45 m, calm palette, generated window texture in world-space UVs) in two bands |x| 66-230 as ONE instanced mesh, no shadows. `tools/check-city.mjs` now proves none overlaps a road, ramp, the station / Goal 3 sites, KLCC or the corridor (the `groundKept >= 600` rule is retired).
- **KLCC** moved to (80, 0, -430), right of the road; camera gaze highlights for the removed landmarks deleted, finale pose re-aimed.
- **Left in the repo, no longer loaded** (owner can delete): `assets/city/{menara_kl,merdeka118,exchange106,kl_city,terrain_color,terrain_ao...}`, `src/city/osmCity.js`, `src/city/skyline.js`, `src/city/landmarkNormals.js` (still imported but unused for KLCC).
- Phase 2 (leftmost bus + motorbike lane, bays, homes) is NOT started.

## 2026-12-01 · Every scenario is a scroll scene; the congestion game moves to /play

- New stages (`.goal-stage--short`, 170vh / 160vh phone): `#stage-widen` (the five sim scenarios by scroll; captions in `src/scenarioCopy.js`), `#stage-highways` (drives `greenFactor`), `#stage-skyline` (`neverBuiltFactor`: spaghetti on, then the highway and flyovers ghost to ~8% and hide, a promenade with trees, stalls, benches, walkers and cyclists grows where the deck stood; hold = "see the flyovers"; returns to normal after the stage), `#stage-stops` (`stopsFactor`: pole + puddle -> `kl_bus_shelter` + amber arrival board, a bus pulls in), `#stage-bridges` (`bridgeFactor`: tall grimy 1.12x -> clean 0.88x, a shopper climbs the stairs, then strollers on the deck), `#stage-jalan` (`jalanFactor` + `eveningFactor`: golden-hour sky/light/shop glow that ramps back to day, 12 more cyclists, students boarding a bus).
- Crossing: the car waiting at each stop line wears an L-plate (front + rear); pin "Taught in driving school" follows it (`ManifestoScene.getAnchor('lplate')`).
- Play page: `play.html` + `src/play.js`; scene `mode: 'play'` (intro skipped, sim camera always on). `#jam-simulator` removed from `index.html`; top-bar "Play" link and a route-drawer footer link.
- Polish: shophouse plaster + roof-tile textures and grand-station wood + stone (ambientCG CC0, 0.7 MB more, colour-only on phones, stained tint in 2026), finale camera tilted up so the sky shows (`camera/path.js`, oracle still 0 backward steps).
- Page height 30.5 screens at 1440x900. Known: stage cameras were tuned from reduced-motion screenshots; skyline start frame is dominated by ribbon piers.

## 2026-12-01 · Real 2036 sky + CC0 surface textures

- Sky: `assets/city/sky_2036.jpg` (Poly Haven kloofendal_48d_partly_cloudy_puresky, CC0, 2048x1024, 145 KB; credits in `assets/city/SKY_CREDITS.md`). The existing sky dome shader mixes it in by `uPhoto` (smoothstep(0.15, 0.60, prettyFactor)); the horizon blends into the fog colour. 2036 fog/hemi/sun colours moved to clear blue-white, fog density 0.0011. The breeze motes were removed. 2026 smog is unchanged. Loads lazily (flat gradient until it arrives).
- Textures: `src/city/surfaces.js` + `assets/textures/{asphalt,paving,concrete}/{color,normal,rough}.jpg` (ambientCG Asphalt031, PavingStones128, Concrete031, CC0, 1.5 MB total; `assets/textures/CREDITS.md`). World-space UVs injected with `onBeforeCompile` (chained after the horizon-fade hook), so stretched slabs and instanced piers tile correctly. Applied to the road slab and cross streets, sidewalks and the Goal 2 plaza, highway deck/rails/piers/ribbons. Phones load colour only. Colour tints keep the 2026 stained to 2036 sandstone (#D6CBB8) story. Lane overlays are untouched (still depthWrite false, renderOrder after the road).
- Total new downloads about 1.7 MB.
- Known: desktop finale camera looks down, so little sky shows there; the phone finale and the goal stages show it best.

## 2026-12-01 · Merged to main

- Owner said "merge". `claude/eager-goldberg-x3bp1t` was fast-forwarded into `main` (was `4b34296`), so Vercel production (`jalankita-my.vercel.app`) now builds the three goal stages, the Jalan Kita brand and all new models. Keep using a feature branch for new work.

## 2026-12-01 · Renamed again: Jalan Kita

- The owner renamed the brand to **Jalan Kita** ("Our Street"; it also echoes *jalan-jalan*) because "Ruang Kita" was hard to remember. The slogan stays **"Selamat, bukan nasib"**. Repo `7YMERA/jalankita-my` (GitHub redirects the old names). Live at `jalankita-my.vercel.app` (`ruangkita-my.vercel.app` now 404s). All site copy, the package name, README and HANDOFF were updated; older log entries below keep the names used at the time.

## 2026-12-01 · Cross-project handoff

- `docs/HANDOFF.md` is the single starting point for a project that works on Ruang Kita and KakiLima in parallel: positioning (plan vs advocate's voice), owner rules, exact branch state (15 commits ahead of `main`, unmerged), prioritised tasks for both repos, the feed contract between them, and the owner's to-dos.

## 2026-12-01 · Rebrand to Ruang Kita

- Owner chose the name **Ruang Kita** ("Our Space"), slogan **"Selamat, bukan nasib"**. GitHub repo renamed by the owner to `7YMERA/ruangkita-my` (agents cannot change repo settings through the session proxy); Vercel project is `ruangkita-my.vercel.app`. Title, top bar, gate eyebrow, OG/Twitter titles, corner badge, share text and package name updated. The owner's name stays on the site (brand sub-line, gate, copyright). `assets/og-card.png` still shows the old title: regenerate it.
- The project skill in `7YMERA/skills` still lives at `project-skills/alif-manifesto/`: update it.

## 2026-12-01 · Signature Goal 3: empty car parks become places for people

- New stage `#goal-shared` + card `#shared-spaces` (Fix 5) between Fix 4 and the 2036 card; route stop `★ Fix 5`, HUD year 2033; badges now read "of 3"; gate subline, meta/OG/Twitter, 2036 vignette (futsal + pasar malam) and charter card 3 (now Signature Goal 3, green) updated. `SHARE_TEXT` already named all three goals.
- `src/city/sharedSpaces.js`: `kl_g3_before/after/park.glb` at one transform, centre (-115, 0, 38) turned 180 degrees so the street edge faces the boulevard. It sits SOUTH of the z -12 cross street, because 80 m does not fit between z -12 and -96 (the spec start of z -20 sat on that road). `sharedFactor` = smoothstep(0.12, 0.60, stage t) (ratio override, intro lock, `setGoalHold('shared')`). before shrinks 0-0.45, after grows 0.35-0.75, park grows outward 0.45-0.9, 12 strollers + 4 cyclists appear above 0.7. `SHARED_DISTRICT` added to `layout.js`/`clearance.js` (no OSM buildings fell inside: still 1100 kept / 214 cleared).
- Stage camera (-14, 66, 46) -> (-114, 0, 36) frames the whole site with the street edge nearest.
- Pins: label rects are measured once per scroll event (title block) and per resize (label sizes); a label that would sit on the title flips to the other side, else hides; labels never stack on each other; phones show at most 3. Crossing camera moved higher/further so the zebra and people are the subject.
- Known: headless ~1.5 fps, strollers/cyclists not watched live.

## 2026-12-01 · Goal stages: full-screen 3D moment per goal

- Owner: "I need it to be very obvious what my goal is." Each goal now has a card-free full-screen STAGE before its detail card: `#goal-1` (lane), `#goal-2` (station), `#goal-3` (crossing), 220vh (200vh phone), `.goal-stage__sticky` 100svh and transparent. Head block (badge, big white title, sub) bottom-left on desktop and top on phone, with a soft scrim and no card. Cards `#phase-1..3` stay after the stages (they are still the route-drawer stops; stages are NOT in the drawer; `HUD_CHAPTERS` has them with `stop:` pointing to the card).
- `app.js`: per-stage progress `t` (cached tops, measured on resize/load/fonts) -> `ManifestoScene.setGoalProgress(key, t)`. `laneFactor` / `stationFactor` / new `crossFactor` targets are smoothstep(0.12, 0.55-0.60, t) (ratio override first, then intro lock, then "hold"). Bike & Ride follows `laneFactor`. The Before/After dock threshold (`endAt`) is now measured from `#phase-4` because the page got longer. The station gaze highlight was removed from `camera/path.js` (the stage camera replaces it).
- Camera: `GOAL_POS/GOAL_LOOK` in `scene.js` blend in while 0.04 < t < 0.96 (`1 - exp(-2.2 dt)`), phones pull back 25% (not the crossing, which sits just past the z -46 footbridge) and lift 4 m.
- Pins: `GOAL_PINS` in `app.js`, built once per stage with the `.sim-tag` CSS; positioned each frame with `ManifestoScene.project`, shown when the factor > 0.6, max 3 on phones, kept off the title.
- "Hold to see 2026": `.goal-hold` (pointer + Space/Enter) -> `setGoalHold(key, on)` forces that factor to 0.
- Crossing: raised zebra at z -70 grows with `crossFactor`; sedans, buses, motorbikes and cyclists brake to stop lines (-62.5 southbound, -77.5 northbound), queue without overlap (respaced once when the stop begins; under reduced motion anything sitting on the zebra is moved behind its line), cars show red and the posts walk-green. `kl_pedestrians.glb` walkers cross at 1.1 m/s; a few stroll on the Goal 2 plaza (stationFactor > 0.7).
- Rail links that would span a stage are hidden (`.rail-link:has(+ .goal-stage)`, and skipped in `drawRailLinks`).
- Known: headless run is ~1.5 fps so live braking was only checked in reduced-motion (instant queue) shots; phone lane/station views depend on the pulled-back pose.

## 2026-12-01 · Goal 2 in 3D: grand station district

- `src/city/stationDistrict.js`, driven by `stationFactor` (smoothstep(0.46, 0.58, scroll), with the ratio override). The station sits at (62, -128), between the z -96 and z -182 cross streets.
  - In 2026: `kl_station_old.glb` (rusty shed, car park, noise wall, bare bus-stop pole) on a dead lot.
  - In 2036: `kl_station_grand.glb` (modern tropical roof + white heritage arches with 8-point-star screens, low steps and a ramp, low footbridge with lifts), a sandstone plaza with trees and benches, `kl_bus_interchange.glb` at (41.5, -62) with a service road to the z -96 cross street, 6 `kl_tod_blocks.glb` blocks (calmed colours, one accent each, no red), and a cobalt and amber Komuter at the platform.
- The +x shop rows at z -112 and -140 shrink away in 2036 and stay in 2026. The old KL Sentral-style hub is removed from `community.js`; the pocket park stays.
- `STATION_DISTRICT` was added to `layout.js` / `clearance.js`. No OSM buildings fell inside it (still 1100 kept, 214 cleared).
- Camera: one gaze highlight toward the station at s ~0.595 in `camera/path.js`. Turn rate peaks at 351 against a limit of 420, with 0 backward steps.
- Cards: Fix 3 (`#phase-2`) is now on the LEFT and Fix 4 (`#phase-3`) on the RIGHT, because the station sits on the +x side and the right card hid it. Rail links still draw.
- Known: on phones the Fix 3 card covers most of the 3D, an existing mobile layout limit (next item: mobile "breathing room" so each goal's 3D gets a moment on screen; re-tune the scroll-fraction thresholds if section heights change). The Komuter train's motion has not been watched live.

## 2026-12-01 · Goal 1 in 3D: walled bus + motorbike lane, Bike & Ride, crossings

- New `laneFactor` in `src/scene.js` (smoothstep(0.36, 0.46, scroll); 1/0 under the Before/After slider and sim rail/non-rail). `src/city/busMotoLane.js` builds the kerbs (x = ±3.95 and median 0, gaps at cross streets and the z -70 crossing), cobalt reflector posts and "BAS & MOTOSIKAL" road text; lane recolours to solid cobalt.
- Lane traffic: hero bus, corridor buses and 28 `kl_motorbike_rider.glb` clones share one speed per side so they never overlap. In-lane sedans (x ±2.4) vanish by laneFactor 0.5; outer-lane cars crawl (0.12x) until s 0.55-0.75.
- Owner ideas built in: Dutch-style Bike & Ride hubs (`kl_bike_ride_hub.glb`, 40 bikes + separate 8-scooter bay) under the LRT viaduct at (17.0, z -56 / -104); 16 `kl_bicycle_rider.glb` cyclists in the green lanes (x ±7.1), separate from buses/motorbikes. Copy: "nobody forced to ride a motorbike".
- Jejantas (owner: bridges are fine, but not tall/tiring/disconnected/unmaintained): z -46 and -142 bridges go grimy+tall (2026) to lower (scale.y 0.88, deck underside >= 4.6 m) + clean (2036). Raised sandstone zebra with green walk signals at z -70.
- Models built headless with `bpy==5.3.0` (pip, Python 3.13; Eevee/Workbench need a GPU, so previews use Cycles CPU).
- Known: headless Chromium runs ~1.5 fps, so live vehicle spacing was not watched in motion; check on a real device. On phones the Fix 2 card covers most of the lane (existing card layout).
- Owner policy added to Fix 4: driving-school module "Pedestrians have the road. Always stop." for new drivers and test retakers (teach the law and penalty, then enforce). Keep it.
- Next: Goal 2 in 3D (grand KTM station + neighbourhood), then "hold to see 2026" per goal.

## 2026-12-01 · Story rewrite + two signature goals

- Page copy rewritten as 5 acts with the voter as hero: Act 1 `#opening`/`#frustration`, Act 2 `#jam-simulator`, Act 3 fixes (`#highways-reimagined` Fix 1, `#phase-1` Fix 2, `#phase-2` Fix 3, `#phase-3` Fix 4), Act 4 `#phase-4` (7:40 a.m. in 2036 + charter), Act 5 `.promise-path` (career path, moved out of the old Line 01/02/03 chapters).
- Signature goals: (1) bus + motorbike shared lane = `#phase-1`; (2) station-area revamp = `#phase-2`. Both use `.blog-section--signature` (gold `#FFB259` top ribbon + glow) and `.signature-badge`; charter cards 0 and 1 use `.charter-card--signature` (gold ring, works in grid and 3D deck). The stylesheet has no dark theme; `.blog-section` had no ribbon before, so the signature class adds the only one.
- Gate: new `.bus-intro-headline` / `.bus-intro-goals`, button `Start the commute`. New live clock `#time-here` (starts once when the gate opens, `startTimeHere()` in `src/app.js`, no aria-live).
- HUD stages and years renamed in `HUD_CHAPTERS` (phase-1 2027, phase-2 2029, phase-3 2031); route drawer labels updated in `index.html`; meta/OG/Twitter descriptions and `SHARE_TEXT` mention both goals.
- Pledge button copy: `I'm in. Add my name` / `✓ You're in · Hold me to this in 2036`.
- Section ids, order, `.rail-link` dividers and charter markup unchanged. `#phase-4` grew (vignette + `.promise-path`), so the page is ~10% taller and scroll fractions shift slightly; the finale and Before/After dock still trigger (checked in headless Chromium, 1440x900 and 390x844).
- Owner follow-up, same day: Fix 3 now names the Federal Highway corridor (homes, offices, malls already there; bus stops are "a pole and a puddle") and adds a bus-stop item. Fix 4 headline is the owner's line **"Cross the road and feel safe, not lucky"**, with protected bike lanes and evening/weekend buses so young people can jalan-jalan without a car. Keep these lines.
- Next (owner asked to *visualise* the goals): show both signature goals in the 3D scene, not just in copy. The sim sub is already hidden on phones and short laptops by existing CSS.

## 2026-11-28 · Blender 5.3 Real-World KL OSM Map & Hero Asset Package (`2d5a756`, `d3573b0`)

- **Standalone Real-World KL OSM Map (`2d5a756`):**
  - `assets/city/kl_real_roads.json` (`151.1 KB`) — OpenStreetMap Overpass geometry (`roads.motorway` 317, `primary` 146, `secondary` 765, `roundabout` 27, `river` 18, `rail` 106, `parks` 13) projected into the exact `+Y`-up scene frame (`scale = 0.065937`, `rot = -3.56°`, aligned to KLCC `(18, 0, -295)`, Menara KL `(-62, 10, -262)`, Merdeka 118 `(-66, 0, -186)`, Exchange 106 `(72, 0, -198)`).
  - `assets/models/kl_city_map.glb` (`997.7 KB`, `440m × 8.23m × 570m`) — 13 batched Golden Hour PBR meshes (`KL_Terrain`, `KL_River_SungaiKlang`, `KL_Parks`, curved `KL_Roads_*`, `KL_Roads_BusLanes`, `KL_Rail_ViaductDeck`, `KL_Rail_Corridors`); source in `blender/kl_city_map.blend`.
  - `assets/models/road_paths.json` — exact 3D centerline splines (`bus_routes` 6 corridors, `car_lanes` 8 arteries) + `plaza_anchors` (`shared_spaces` 6, `bus_shelters` 8, `tree_clusters` 24) + `viaduct_anchors` (10).
- **11 Sculpted Blender 5.3 Hero `.glb` Assets (`d3573b0`, source in `blender/alif_mirage_assets.blend`):**
  - `rapidkl_750_bus.glb`, `lrt_train.glb`, `kl_sedan.glb`, `kl_bus_shelter.glb`, `kl_shoplot_row.glb`, `kl_covered_walkway.glb`, `kl_jejantas_bridge.glb`, `green_viaduct_module.glb`, `roadside_flower_planter.glb`, `shared_space_plaza.glb`, `tropical_tree_cluster.glb`.
  - Full dimensions, pivots (`+Y` up, `y=0`, `+Z` forward), and material slots documented in `assets/models/CATALOG.md`.

## 2026-11-28 · Claude handoff: real landmark colours, drone-HUD simulator, road-widening step (merged into `main` by fast-forward on 2026-11-28 at owner's "merge")

**Done this session (all on the branch, unmerged; owner said "merge" only for earlier work):**
- Pulled Gemini's 7 commits (Lenis, GSAP, route drawer, whimsy, OSM map package). `npm run check`, `node --check`, `npm run build` all pass on top of them.
- Landmark colours set from sources (stainless steel + laminated glass for Petronas; crystalline glass for Merdeka 118; metallic-coated glass, clear low-iron crown, **no gold** for Exchange 106; white concrete shaft for Menara KL). Menara's bronze pod is a guess (no source). Sources: Otis, Pelli write-ups, CIDB, Fender Katsalidis. Owner has not yet seen the new colours.
- Simulator rebuilt as a drone-HUD (as in `7ymera.github.io`): corner brackets, numbered step list left, live readout right with "vs today" chips, caption bottom, tags pinned to the 3D city (`ManifestoScene.project`), "Play the story" autoplay (7.5 s/step). Phone/tablet (<=980 px): one stacked panel, no pins.
- New step 2 **Widen the road**: shophouses demolish, 8 new lanes grow out and fill with cars. Order now: base, widen, bypass2, bypass3, rail.

**Follow-up (same day, second Claude session):**
- Simulator verified in headless Chrome (real GPU) at 1300x800, 1366x768, 390x844 and 375x667, all 5 steps: no panel overlap, no overflow. Fixes: phone panels stretch full width (steps panel was shrink-wrapped), metric labels stay on one line under 480 px, short phones (<=740 px high) drop eyebrow/legend/progress so the caption fits; "8 new lanes" pin re-anchored to `[11, 1, -60]` (was off-screen); unchanged metric now reads "= same as today".
- Merdeka 118 patchy glass and TRX triangle marks fixed: new `src/city/landmarkNormals.js` (`orientAndSmooth`) re-winds every triangle outward and builds crease-angle normals (Merdeka 8 deg keeps the diamond facets, TRX 30 deg smooths facade jitter). TRX no longer uses `flatShading`. Merdeka skin now blue-silver `0xb4c3cf`, roughness 0.16.
- Owner approved the landmark colours, including Menara KL's bronze pod ("Pod is fine"), and said merge.

**Open / next (in priority order):**
1. Real-device spot-check (iPhone, laptop GPU) of the simulator; headless checks pass.
2. (done) Merged. For future work: commit as `git -c user.name=Claude -c user.email=noreply@anthropic.com`. Run `git pull` first (Gemini pushes to `main`).
3. (decided 2026-11-28) Owner said **leave** Gemini's real OSM roads (`kl_city_map.glb`, `kl_real_roads.json`, `road_paths.json`) unwired for now; `src/city/network.js` stays. Don't re-ask unless the owner raises it.
4. (done) Merdeka 118 / TRX shading, see follow-up above.
5. Replace SKILL.md in `7YMERA/skills` (`alif-manifesto/SKILL.md` still describes the old 2D simulator and camera). Not edited yet.
6. KakiLima merge question (owner asked my opinion; see chat): recommendation is **keep separate repos, link them**; KakiLima's own log says 3D effects were rejected for slow phones and it is Next.js 16 with four languages.

**Gotchas added:** never `flatShading` or plain `computeVertexNormals` on Merdeka/TRX: pass a crease angle to `loadPortfolioModel`; headless screenshots need `--use-angle=d3d11` (SwiftShader is too slow and times out); road-widen group scales on x about the road edge (x = +-8.8); sidewalks and shop rows are hidden/scaled by `widenT` in `animate()`; tag anchors live in `SCENARIOS[*].tags` in `src/simulator.js`.

## Current state (2026-11-27)

- **Branch / deploy**: `main` builds with Vite (`npm run build` → `dist/`, split `three` `524.20 kB` + `motion` `93.92 kB` vendor chunks) and deploys automatically to Vercel with immutable `/assets/*` caching and hardened security headers (`vercel.json`).
- **Stack**: Vanilla HTML/CSS/ES modules + Three.js `0.128.0` + `lenis` + `gsap` (`ScrollTrigger`) + Web Audio API. (Per the Vercel experiment rule in `7YMERA/skills`, focused bundled libraries are allowed here even though `7ymera.github.io` stays zero-bundler.)
- **Checks**: `npm run check` passes (`road network connectivity`, `real-KL city: 1100 buildings kept / 214 cleared`, `camera path: max turn rate 238, 0 backwards steps`), `node --check src/*.js` and `vite.config.js` pass, `npm run build` succeeds in `1.34s` with 0 errors, `dist/assets/og-card.png` verified (`1200×630`).
- **Browser audit (2026-11-27)**: Verified in headless Chrome across Desktop `1300×820`, Mobile `390×844`, and `prefers-reduced-motion: reduce` (24/24 assertions, 0 console/page errors, `overflowX: 0`) — interactive Klang Valley Route Map drawer (9 stops, all `>= 44px`), route jumps to `#phase-4`, Charter Grid keyboard `Enter`/`Space` + 3D Deck `ArrowRight` & `44×44px` dots, Witness Pledge stamp + 28-piece RapidKL-palette confetti cleanup (disabled under reduced motion), Share Manifesto toast floating clear of `#compare-dock`, and `H` jam-horn easter egg all verified visually.

## Handoff

Nothing in progress. Both `7YMERA/alif-manifesto` (`main` at `ebe6b4a`, plus this log refresh) and `7YMERA/skills` (`main` at `d486afa`, syncing `project-skills/alif-manifesto/SKILL.md`) are clean and pushed.

## Owner to-dos (not code)

- Visual & UX spot-check on a real GPU and an iPhone: Lenis wheel/touch feel, portrait FOV framing, HDR bloom + MSAA 2× on HiDPI, sunlit 2036 breeze motes, and native `navigator.share` sheet on `#share-btn` (Mobile Safari).
- Real audio spot-check: toggle Sound on and verify comfortable volume balance for LRT pledge chime (`C5→E5→G5`), transit control `'tick'`, and `H` Bus 750 jam horn.
- Post-Vercel deploy check: confirm `/assets/*` returns `Cache-Control: public, max-age=31536000, immutable` and `assets/og-card.png` renders cleanly in social link preview debuggers.
- Optional branch cleanup on GitHub once no longer needed:
  - `7YMERA/alif-manifesto` → `claude/optimistic-allen-qal8zv` (0 commits ahead of `main`, fully included).
  - `7YMERA/skills` → `claude/bold-mayer-ia1sl2` (merged into `main` at `d749267`).

## Map (path → what)

- `index.html` — `Press to Go` intro gate, top bar, OG/Twitter `1200×630` card meta, interactive `#year-hud` + 9-stop `#route-drawer`, 9 sections in 5 acts (see 2026-12-01 entry), keyboard-accessible Charter cards & 3D Deck, `.creed-actions` (`#pledge-btn` + `#share-btn`), `#share-toast`, 3D Induced Demand simulator panel, full-bleed `#city-showcase`, Before/After timelapse dock.
- `styles.css` — RapidKL Cobalt Blue (`#0047AB`), Signal Red (`#D92332`), Tropical Emerald (`#0E7C59`) design system; compact alternating 455 px cards; rail-map connectors; Klang Valley Route Drawer; `>= 44px` tap targets (`.view-pill`, `.btn`, `.deck-dot`, `.route-stop`); high-contrast `:focus-visible`; staggered `.animate-on-scroll`; mobile compositing trim; `.no-webgl` fallback.
- `src/main.js` — Boots `createManifestoScene`, `initApp`, `initWhimsy`, `initSimulator`.
- `src/scene.js` — Three.js KL corridor, intro bus departure, traffic/train/walkers, bypass spaghetti stacks, sunlit 2036 breeze motes, portrait FOV pullback, reactive reduced motion, `webglcontextlost`/`restored`, true RAF cancel/restart.
- `src/camera/path.js` — Pure `cameraPose(s)` curve + turn-rate & collision oracle.
- `src/post.js` — Desktop HDR bloom, NaN sanitizer, ACES filmic grade, vignette, HiDPI MSAA scaling (`dpr > 1.25 ? 2 : 4`), slow-frame auto-fallback.
- `src/app.js` — Lenis smooth scroll, scroll → scene bridge, interactive Route Drawer jump/keyboard/scroll-sync + `dataset.realStage` hook, Charter Grid/Deck keyboard nav, SVG rail-map connectors, `.animate-on-scroll` observer, timelapse/Before-After slider, localStorage pledge stamp, `.no-webgl` un-gate fallback.
- `src/audio.js` — Scroll-driven Web Audio soundscape (`cancelScheduledValues` before `setTargetAtTime`, pauses timers & suspends context when muted or tab hidden), plus `playChime('pledge' | 'tick')` and `playHorn()`.
- `src/whimsy.js` & `src/whimsy.css` — Witness Pledge LRT chime + 28-piece self-cleaning RapidKL confetti burst (respects reduced motion), `#share-btn` mobile Web Share / desktop clipboard + `#share-toast` (clears `#compare-dock`), tactile CTA sheen sweep, transit control `'tick'` wiring, and `H` key Bus 750 jam-horn easter egg.
- `src/simulator.js` — Induced Demand Test UI driving `ManifestoScene.setSimScenario` + `'tick'` micro-SFX on scenario change.
- `src/city/{layout,network,roadMesh,clearance,osmCity,skyline,community}.js` — Checked KL road graph, 1,100 real OSM buildings, Bukit Nanas, pocket park + basketball court, KL Sentral-style glass hub.
- `src/mirage/env.js` — Procedural golden-hour PMREM environment map.
- `assets/og-card.png` — `1200×630` RapidKL-palette Klang Valley social share OG/Twitter card.
- `vercel.json` — Clean URLs, immutable `/assets/*` cache header, and hardened security headers (`X-Frame-Options`, `Permissions-Policy`, `X-Content-Type-Options`, `Referrer-Policy`).
- `vite.config.js` — Vite build config splitting `three` and `motion` (`gsap`, `lenis`) vendor chunks + static `assets/` copy plugin.
- `tools/{check-city,camera-report}.mjs` — `npm run check` oracle.

## Decisions (don't re-litigate)

- **Privacy**: Personal manifesto only — zero employer/company names, zero client/colleague details, residence general as "Section 13, Shah Alam", never mention age (years only), never link GitHub source in UI.
- **Highway policy**: Do **not** destroy existing highways — keep them active with traffic on top, stop building *new* urban mega-highways, decorate existing concrete with tropical greenery & flowers that absorb/reflect/disperse traffic noise.
- **Theme**: RapidKL Cobalt Blue + Signal Red + Tropical Emerald + Warm Sandstone + Golden Sky. Zero purple or magenta. No white footer bar.
- **Camera**: Straight calm forward glide — no mouse-follow camera drift, no zig-zags, no early spoiler toggles in chapters `00`–`01`.
- **Vercel experiment bypass**: Because this repo builds on Vercel (not static GitHub Pages), focused bundled libraries (like `lenis`) are permitted when they serve the story and respect the frame-time budget.

## Gotchas

- Never allocate `new THREE.Color()` or `new THREE.Vector3()` inside `animate()`.
- Landmark glass meshes using `DoubleSide` must keep `polygonOffset` (`-2, -2`) to avoid z-fighting; TRX stays flat-shaded for SketchUp flipped faces.
- Road lane overlays must have `depthWrite: false` and draw after the boulevard road so terrain doesn't bleed through as green patches.
- Always call `param.cancelScheduledValues(now)` before `AudioParam.setTargetAtTime(...)` on scroll.
- Keep `mobile <= 820px` DPR capped at `1.0` on **both** init and `resize`, and keep `.rail-link` mobile `margin-top: -12vh` matched to `.blog-section` mobile `margin-bottom: 12vh`.
- Never call `navigator.share(...)` unconditionally on Desktop Chrome (Windows Chrome exposes it and hangs indefinitely); keep it gated to mobile/coarse-pointer contexts so Desktop copies cleanly and shows `#share-toast`.
- When `body.is-compare` is active (`progress > 0.86`, including `.creed-box` in `#phase-4`), `#compare-dock` sits bottom-center — keep `.share-toast` raised above it (`bottom: 104px` desktop / `152px` mobile).
- Never use `scale(<1)` in `@keyframes drawer-rise` on `#route-drawer` (it shrinks `.route-stop` hit boxes below `44px` during entry); animate `opacity` + `translateY` only.
- `#year-hud-stage` uses `dataset.realStage` and `dataset.honkActive` so scroll updates in `src/app.js` do not clobber the 1.6s `H` jam-horn toast in `src/whimsy.js`.

## Log (newest first)

- **2026-11-27** · `ebe6b4a` (Antigravity swarm · `skills` synced at `d486afa`) — Iteration 17 polish, a11y, perf & civic whimsy pass across 4 tracks:
  - **Perf/SEO/Security**: `vercel.json` immutable `/assets/*` cache (`max-age=31536000, immutable`) + `X-Frame-Options: DENY` + `Permissions-Policy`; `vite.config.js` `motion` (`gsap`, `lenis`) vendor chunk split (`524.20 kB` `three`, `93.92 kB` `motion`); generated `1200×630` RapidKL-palette `assets/og-card.png` wired to `og:image`/`twitter:card="summary_large_image"`; verified Google Fonts `&display=swap`.
  - **HUD & Charter A11y**: removed `aria-live` spam from `#year-hud`, upgraded to clickable `>= 44px` button opening 9-stop Klang Valley Route Map drawer (`#route-drawer`, all stops `>= 44px`, Escape/Arrow/outside-click, focus transfer, live `aria-current="location"`); added Charter Grid `Enter`/`Space` + `aria-pressed`, 3D Deck `ArrowLeft`/`ArrowRight` + `aria-live="polite"` `#deck-count`, `44×44px` `.deck-dot`, `>= 44px` `.view-pill`/`.btn`, and RapidKL Blue/Gold `:focus-visible`.
  - **Whimsy & Web Audio**: added `ManifestoAudio.playChime('pledge'|'tick')` & `playHorn()` (`src/audio.js`), scenario `'tick'` in `src/simulator.js`, and modular `src/whimsy.js` + `src/whimsy.css` (pledge LRT chime + 28-piece self-cleaning RapidKL confetti skipped under reduced motion, `#share-btn` + `#share-toast`, CTA sheen/press microinteractions, and `H` Bus 750 jam-horn easter egg).
  - **QA Finish-Gate (24/24 PASS)**: real headless Chrome (`1300×820`, `390×844`, `prefers-reduced-motion: reduce`), `0` console/page errors, `overflowX: 0`, 5 screenshots + `og-card.png` inspected; caught and fixed Desktop `navigator.share` hang, `.share-toast` vs `#compare-dock` overlap, and `drawer-rise` `scale(0.98)` sub-44px shrink before push.
- **2026-11-27** · `21b6590` (Antigravity) — High-visibility cinematic & 21st.dev upgrade: added GSAP ScrollTrigger masked word-by-word headlines, staggered station cascades, RapidKL 750 rolling stat tickers, scroll-drawn rail-map SVG beams with glowing interchange pulses, floating Kinetic Year & Transit Line HUD (`2026 → 2036`), 21st.dev border-spotlight + 3D tilt + interactive Grid ↔ 3D Deck Charter switcher, and stronger 2026 overcast smog → 2036 golden-hour 3D sky/sun-halo/motes/bloom contrast.
- **2026-11-27** · `94c121c` (Antigravity) — Created `docs/CLAUDE-LOG.md` handoff log; merged `7YMERA/skills` branch `claude/bold-mayer-ia1sl2` (reorganized `agent-skills/`, `project-skills/`, `exported/` obsidian + 21st.dev ports) into `7YMERA/skills` `main` (`d749267`) and synced `alif-manifesto` handoff pointers; verified `claude/optimistic-allen-qal8zv` had 0 unmerged commits.
- **2026-11-27** · `afd774c` (Antigravity) — Applied `7YMERA/skills` upgrades: added Lenis smooth scroll (gated on intro/visibility/reduced-motion), wired `.animate-on-scroll` onto chapters/charter/creed, true RAF cancel/restart + `webglcontextlost`/`restored`, portrait FOV pullback, reactive reduced motion, mobile resize DPR cap, sunlit 2036 breeze motes (`cloud-pass`), Web Audio `cancelScheduledValues` + timer pause, HiDPI MSAA scaling, hidden scroll-cue pause, mobile `backdrop-filter` trim + opaque topbar + flush mobile `.rail-link`, and `.no-webgl` fallback. Updated `7YMERA/skills` with Vercel experiment bypass rule (`d42ca9c`).
- **2026-11-27** · `5fe418b` (Claude) — Fixed green road depth-bleed (road draws first, lane overlays `depthWrite: false`), made landmark materials `DoubleSide`, flat-shaded Exchange 106 TRX.
- **2026-11-27** · `3dd3eca` (Claude · `claude/optimistic-allen-qal8zv`) — Brief audit fixes: alternating 455 px side cards, bigger `<mark class="hl">`, rail-map phase flowcharts + 3-line fan into 2036, updated acoustic copy, delayed highway greening (47–62%) and frozen opening highway jam, amber `750 / KL SENTRAL` rear bus LED, new `src/city/community.js` (pocket park + basketball court + KL Sentral hub), Before/After labels, glass `\7` portfolio logo.
- **2026-11-27** · `099efd8` / `389ae4d` / `c0fca66` / `03f46d2` (Claude) — Fixed doubled render loop after off-screen RAF gate + scroll-reveal merge.
- **2026-11-27** · `5f7fc09` / `24176d3` (Claude) — Real KL towers from portfolio, 1,100 OSM KL buildings (`kl_city.json`), checked road graph, smooth camera rig + oracle (`tools/check-city.mjs`), desktop HDR bloom/ACES post (`src/post.js`), flyovers that dim/empty the street beneath.
- **2026-11-27** · `7ca7a29` / `93d1f89` / `a6b2ff5` (Claude) — Moved Induced Demand Test from 2D canvas into the live 3D city with spaghetti flyovers; fixed simulator crash, reduced-motion, 44 px tap targets, and contrast.
