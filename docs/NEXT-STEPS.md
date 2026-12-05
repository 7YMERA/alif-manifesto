# Next steps: the work queue for Jalan Kita

Read this first if you're picking up the project. Then read docs/OWNER-STORIES.md (why), docs/HANDOFF.md (owner rules, architecture, Supabase) and the top of docs/CLAUDE-LOG.md (what was done last).

*Last updated: 2026-12-05.*

## Where things stand
- **Live (`main`):** `5888913`, jalankita-my.vercel.app. It has:
  - the scroll story with all scenario stages
  - `/play` (the congestion game)
  - the light city: KLCC only, a straight road, grass ground
  - separate lanes:
    - a blue bus lane
    - an amber far-left motorbike lane with a bicycle slow side
    - island bus stops with bays and raised zebras
    - a motorbike tunnel
  - the Blender build scripts in `blender/scripts/`
- **Branch `claude/eager-goldberg-x3bp1t`:** ahead of main by docs only: OWNER-STORIES, NEXT-STEPS and specs.
- **Step 1 is committed on the branch, not merged.** The note below is historical.
- **Uncommitted work in progress (historical):** at the time of writing, an agent was building step 1 below. Files touched:
  - `src/city/{busMotoLane,clearance,homes,layout,network,stationDistrict,street,tunnel}.js`
  - `src/scene.js`
  - new `src/city/promenade.js` and `src/city/residential.js`
  - The build FAILED mid-edit.
  - If you find these files uncommitted and the session is gone: run `npm run check && npm run build`. If they fail, either finish step 1 from its spec or `git stash` them and start step 1 fresh.

## Owner rules that bite most often (full list in HANDOFF section 2)
- **Merging:** merge to `main` only when the owner says "merge" (or "push to main"). No PRs unless asked.
- **Commits:**
  - Use `git -c user.name=Claude -c user.email=noreply@anthropic.com`.
  - End each message with the `Co-Authored-By` and `Claude-Session` lines.
  - No model names in commits or code.
- **Content:**
  - English only.
  - No purple or magenta.
  - Never show a highway being destroyed.
  - Calm camera: no zig-zag, no mouse-follow.
- **Privacy:**
  - Residence only as "Section 13, Shah Alam".
  - No age, employer or colleague names.
  - Don't name the hypermarket brand.
  - Personal accounts only, never the work account.
- **Model split:** the owner's token benchmark.
  - Plan, spec and review with the strongest model.
  - Build with the mid model.
  - Search and audit with the small model.
  - Specs go in files and are handed to builder agents.
- **Verify every change:**
  - `npm run check` (road graph + camera oracle)
  - `node --check` on the changed JS
  - `npm run build`
  - headless screenshots that you actually open
  - the perf readout `?perf=1`
- **Perf budget:** keep every stage under 300 draw calls and 600k triangles at 1440×900. Phones: no shadows, no bloom.

## The queue, in order
Each step has a full spec in `docs/specs/`. Do them one at a time. They all edit `src/city/layout.js`, so running them in parallel will conflict.

### 1. Highway promenade + residential bike streets: DONE (on the branch, not merged)
Spec: `docs/specs/1-promenade-residential.md`.
- The motorbike lane becomes motorbikes only.
- A planted buffer separates it from a ~7.5 m promenade: a 3 m two-way bike track plus a 4.2 m sidewalk with trees and benches.
- A new residential street has protected bike lanes, 30 km/h, and no motorbike lane.
- **Owner change after the spec was written:** keep the `#stage-jalan` camera as it is (the green bike track by the STESEN arches; the owner likes it). Show the residential street from `#stage-stops` or Goal 1 instead, with the pin "Home streets: bike lanes, no motorbike lane".

### 2. "Under the line": a covered street beneath the LRT: DONE (Part A built on the branch, not merged)
Spec: `docs/specs/2-under-line-under-highway-noise.md`, Part A.
New stage `#stage-underline`, after `#stage-stops`.
- 2026: fences, gravel, parked cars.
- 2036: a shaded walkway, a bike track joined to the network, lifts down from the station, the bus stop at the station's foot, kiosks and LED strips.
- Inspired by LRT Hang Tuah.
- Built: `src/city/underLine.js`, `#stage-underline`. The feeder bus stop sits on the z -96 cross street at the station's foot (the island stops were not moved: the tunnel occupies z -41..-151).

### 3. "Under the highway": a riverside park beneath the elevated highway: DONE (Part B built on the branch, not merged)
Same spec, Part B. New stage `#stage-underdeck`, after `#stage-highways` (before the `#highways-reimagined` card).
- Built: `src/city/underDeck.js`, `RIVER` / `DECK_SITE` in `layout.js`, a river hole cut in the terrain (scene.js), `#stage-underdeck` (key `deck`, `deckFactor`).
- 2026: gravel, 12 parked cars, puddles, litter, a chain-link fence, a stained concrete channel with brown-grey water.
- 2036:
  - futsal court and a basketball half-court under the deck, permeable paving, rain gardens, wakaf, kiosks, playground, wetland pond
  - riverside walk and bike track joined to the promenade at the north end
  - a three-tier terraced bank (the lowest tier a paved promenade with seating steps), a flood-level post, clear blue water
- Inspired by the DASH by the Klang River in Shah Alam.

### 4. Safe stops + noise: DONE (Part C built on the branch, not merged)
Same spec, Part C.
- A 1.2 m green noise wall between the car and bus lanes.
- A hedge on a low wall at the promenade.
- Bus stops set back at least 1.5 m behind a railing or planter edge.
- The 2026 stop shows a person within reach of passing traffic.
- Absorptive panels under the highway deck.
- New pins and copy, including the Old Klang Road line.
- Link docs/OWNER-STORIES.md from the README.
- Built:
  - `CROSS` in layout.js changed to fit the wall and the setback: separator `kerb` 1.2 m, bus lane 3.3 m, `kerb2` 0.4 m, motorbike lane 3.3 m (the total is unchanged), island 3.2 m. The stop shift grew by 0.8 m, so `DECK_X` / `VIADUCT_X` moved out by 0.8 m
  - the green noise wall is in `busMotoLane.js` (one vertex-coloured draw, grows with `laneFactor`)
  - the promenade buffer is a low stone wall with the hedge on top (`street.js`, `promenade.js`)
  - island railings are in `street.js`: the first stop's railings are their own draw, `street.stopRails0`, and grow in with its shelter
  - the shelter, the waiting people and the arrival board sit 1.5 m or more behind the railing
  - in the stops stage the 2026 pole and two people stand on the island's bay edge with the bus beside them
  - ribbed absorptive panels under the deck and on its fascias, and a planted berm along the boulevard side of the park (`underDeck.js`)
  - pins and copy as specified; the README links OWNER-STORIES

### 5. Known issues to fix along the way
- From step 3 (under the highway):
  - the old pocket park (community.js, court at x -50, z -79) is no longer added to the world; the new park replaces it. The file is unused now. Ask the owner whether to delete it or bring a pocket park back elsewhere
  - the two left shophouse rows at z -56 and -140 are no longer created (they stood on the site), in every stage
  - the river and its exclusion zone removed 40 background blocks west of the corridor (160 -> 120); the far left skyline is sparser
  - the pier murals sit under the vine modules, which cover them once the highways stage has greened the piers
  - the channel swaps 2026 to 2036 at deckFactor 0.5 (a pop), not a morph; people, riders and LED strips only show while the stage plays
  - the river's far ends run to x/z -1100 into the fog; the cross streets at z -96 and -182 cross it on plain slab bridges (no piers, no water-level detail)
  - no wet/dry flood animation; the tiers and the post only show where each level would flood. Part C (absorptive panels, berm) is done
  - the bike track and river walk end at z -150 (the stop zone starts at z -151); the south end is not joined to anything
- From step 2 (under the line):
  - the glass lift panes and LED strips are hidden once the stage has passed (draw-call budget at Goal 2), so the lift shaft then reads as an open frame
  - FIXED: the Bike & Ride hub moved from z -64 to z 64 (clear of the walkway). Still open: the viaduct pier at z -92 stands in the raised crossing
  - the 2026 state is light on clutter (three cars, fence, weeds); the pictograms on the bike track were dropped for the draw-call budget (dashes only)
  - the viaduct is now forced fully up from the under-line stage on; before that, `railLift` follows scroll progress (not checked whether earlier stages show it part-buried)
  - Goal 2 calls rose 4.2% (limit 5%), so there is little headroom left there
- From step 1:
  - FIXED: riders in a half of the bike track now keep 0.6 m behind the one ahead (`keepBikeGap`), and the jalan-jalan riders share one speed per heading
  - the station-plaza bike track now duplicates the promenade track in that z range; merge them or drop one, but keep the `#stage-jalan` shot as it is
- The motorbike tunnel reads as an open trench. It needs to look covered: the cross street visibly passes over it.
- The car-park stage (Goal 3) is heavy, at about 585k triangles and ~307 draw calls. Trim it.
- The bike tracks at the Goal 3 site and in neighbourhoods aren't widened yet (2.5 m one-way, or 3.2 m two-way).
- A short stretch of the near highway ramp's piers crosses the verge at z 165–203, outside the story.
- Not done: the optional cleanup of unused files: `assets/city/{menara_kl,merdeka118,exchange106,kl_city}.json`, `terrain_color.jpg`, `terrain_ao.jpg`, `src/city/osmCity.js`, `src/city/skyline.js`. Ask the owner before deleting.

### 6. Later (from earlier sessions, not started)
- A new og-card social image: "Jalan Kita · Selamat, bukan nasib".
- A print/PDF manifesto (`print.html` plus Playwright `page.pdf()`).
- A "Latest from KakiLima" strip and the Supabase pledge counter. See HANDOFF sections 4–5. The owner creates the Supabase project on his personal account (Singapore region) and sets the Vercel env vars.
- The skills repo (`7YMERA/skills`): branch `claude/eager-goldberg-x3bp1t` (`project-skills/jalankita-my/SKILL.md`) is unmerged.

## Owner to-dos
- Check the live site on a phone. Lag has never been measured at real frame rate; headless Chromium runs at ~1.5 fps.
- Create the Supabase project (personal account) and add the env vars to Vercel.
- Decide about the old Neon wall posts.

## From step 4 (safe stops + noise)
- The noise wall's shrubs and creepers are plain boxes, so it reads as a blocky hedge from close up. A modelled planter would be nicer.
- The berm under the highway only runs where no court, kiosk or wakaf stands (four short stretches); it is not a continuous screen.
- The stops stage keeps its bus at the kerb for the whole stage, so in 2026 the people at the pole stand beside it; the street layout in that stage is already the 2036 one, only the shelter, railings and board are missing.
- The railings leave a 9 m gap on the bay side (bus doors) and a 5.6 m gap at the zebra on the motorbike side.
