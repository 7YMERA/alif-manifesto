# Handoff: Jalan Kita + KakiLima (written 2026-12-01)

This is for a Claude project that works on two repos in parallel. Read this file first, then each repo's own log:
- **Jalan Kita:** `docs/CLAUDE-LOG.md`, plus the skill at `7YMERA/skills` → `project-skills/jalankita-my/SKILL.md`.
- **KakiLima:** `docs/claudes-corner.md`, plus its `CLAUDE.md`.

---

## 1. The two sites and how they relate

| | **Jalan Kita** (the plan) | **KakiLima** (the voice) |
|---|---|---|
| What it is | Interactive 3D manifesto: what the owner will build, 2026–2036 | The owner's advocate blog: walkability news *with his commentary*, the people making Malaysia walkable, a community report wall |
| Repo | `7YMERA/jalankita-my` (renamed from `alif-manifesto`, then `ruangkita-my`, on 2026-12-01) | `7YMERA/kakilima` |
| Live | `jalankita-my.vercel.app` | `kakilima-iota.vercel.app` |
| Stack | Vite + vanilla JS + Three.js `0.128.0`, Lenis, GSAP, Web Audio. Static `dist/`, no server | Next.js 16 App Router, React 19, TypeScript, Tailwind v4, Neon Postgres, Vercel Blob, server actions |
| Changes | Slowly; must stay authoritative | Weekly; rides the current Malaysian walkability trend |
| Language | English | Today EN/MS/ZH/TA. The owner wants **English only** (drop i18n) |

**The link:** every KakiLima story is tagged with the Jalan Kita goal it supports and ends with "What I'd do → Jalan Kita, Goal N", deep-linking to that goal's full-screen stage. Jalan Kita shows a small "Latest from KakiLima" strip fed by a JSON feed from KakiLima. **Decided:** do NOT merge the codebases (owner, 2026-12-01). Keep them as two repos and two deploys, linked.

**Owner's positioning:** a **long-term advocate**. KakiLima is *his* coverage and commentary, labelled as such (e.g. "Walkability news and commentary by Alif Najmi"), not neutral news. Date every post and keep a public archive, because the archive proves "since". Credit other advocates generously. Link to sources; never copy full articles. If he becomes a formal candidate, election rules (Election Offences Act) may treat campaign-period posts as campaign material, so flag that to him then. Not legal advice.

---

## 2. Owner rules (both repos, non-negotiable)

- **Privacy:**
  - Never mention age; use years only.
  - No employer, client or colleague names.
  - Residence only as "Section 13, Shah Alam".
  - No GitHub source links in the UI.
  - Don't name the hypermarket brand from his Goal 3 story.
- **English by default.** Malay terms are fine where natural (kaki lima, jalan-jalan, wakaf, pasar malam, Stesen).
- **Palette:** RapidKL Cobalt `#0047AB`, Signal Red `#D92332`, Tropical Emerald `#0E7C59`, Sandstone `#D6CBB8`, Golden Sky `#FFB259`. **No purple or magenta, ever.**
- **Highways:** keep existing ones, stop building new urban mega-highways, green the old ones. Never "destroy highways".
- **Jalan Kita camera:** a calm, straight glide. No mouse-follow, no zig-zags.
- **Commits:** author as `git -c user.name=Claude -c user.email=noreply@anthropic.com`, and work on a feature branch. **Never push to `main` or open a PR unless the owner asks.** No model names in commits or code.
- **Model split** (owner's cost/quality benchmark):
  - **Opus** plans, specs and reviews screenshots/diffs.
  - **Sonnet** builds and edits (code, Blender).
  - **Haiku** searches and audits.
  - Write specs to files and hand them to builder subagents.

### The three signature goals (they must be impossible to miss)
1. **Own lanes for buses and motorbikes.**
   - Cross-section per direction (layout.js `CROSS`/`X`, single source): 1.0 m median, 2 car lanes of 3.3 m, 0.4 m kerb, **bus lane 3.6 m** (cobalt, "BAS SAHAJA"), 0.6 m low kerb with bollards, **motorbike lane 3.6 m** (amber, "MOTOSIKAL 50", motorbikes only), 0.3 m kerb + 1.0 m planted buffer (hedge), then the **shared promenade ~7.5 m** (3.0 m two-way green bike track on the motorbike side, 0.3 m tactile strip, 4.2 m walking zone with benches and trees in grates every ~20 m; `promenade.js`). The frontage moved out by FRONT_SHIFT (see layout.js).
   - **Floating island stops** at `STOPS` = z 40, 2, -178, -220 (moved from the old -30/-122/-163/-208 to clear the tunnel): the bus lane widens 3.2 m into a 30 m bay, a 2.6 m island carries the shelter and board, the motorbike lane swings 5.8 m outward round it (`stopAt`, `motoCentre`) and crosses a raised zebra; riders go 30 km/h and yield while a pedestrian crosses (`yieldZebra`, first two stops have live pedestrians).
   - **Motorbike tunnel** under the z -96 cross street (`tunnel.js`, `tunnelDepth`): 4.5 m wide, 3.5 m deep with 3.2 m headroom, ramps 1:14 (z -41 to -151), LED strips, drain grate, cobalt band, portal planters. The bus and car lanes stay at grade; the zebra sits over the roof. Riders follow `motoY(z)`.
   - Bicycles ride the promenade bike track on the highway (both directions, 2036 only; bikes-give-way triangles and a zebra across it at stops). One residential street behind the homes (`residential.js`, RES in layout.js): 2x3.0 m car lanes ("30"), 2.2 m kerb-protected bike lanes, 2.5 m sidewalks, doors on the street, slow motorbikes in the car lane, a raised crossing to the promenade track; shown by the late pan of `#stage-stops` (pin "Home streets: bike lanes, no motorbike lane"). The old station-district bike track is gone: the "Under the line" track (underLine.js, x 25..28, z -34..-152) replaces it and the jalan stage cyclists ride it. Goal 3 / neighbourhood tracks were not widened (not done).
   - Includes Dutch-style **Bike & Ride** parking (hubs at x +-28.6, z -64 and 88).
2. **A city around every station, not a highway.**
   - Grand stations: a modern tropical roof plus white heritage arches.
   - Bus stops with shade, seats, live times and a safe crossing (today they're "a pole and a puddle").
   - Homes and shops within a 10-minute walk.
3. **Turn empty car parks into places for people.** The owner's *strongest* goal.
   - Tax breaks for landowners who convert underused parking into parks or shop lots.
   - Stack the parking, either underground or in parking buildings.
   - The building's ground floor holds shop lots, food stalls and a bus stop, so it is also a **park & ride**.

### Other owner positions
- **"Cross the road and feel safe, not lucky"** (the site slogan in Malay: *"Selamat, bukan nasib"*).
- Footbridges (jejantas) are fine only if they're low, have lifts, are connected to walkways and are maintained.
- **A driving-school module:** pedestrians have priority, always stop. It teaches the law and the penalty to new drivers and test retakers, with enforcement after.
- Evening and weekend buses so young people can *jalan-jalan* without a car.
- The **RapidKL 750 audit** is the spine: Section 13, Shah Alam → Mid Valley, 18 km in 40 min. *"You can add a bus every second, but if it still shares congestion with cars, what's the point?"*

---

## 3. Jalan Kita: exact state

- **Branch** `claude/eager-goldberg-x3bp1t` at `7b06055`, **merged into `main` by fast-forward on 2026-12-01** (owner said "merge"). Production now shows this work.
  - New work: keep using a feature branch; merge to `main` only when the owner says "merge".
- **Checks:** `npm run check` (road graph, background-block clearance, camera oracle), `node --check src/*.js`, `npm run build`. All passed at `7b06055`.
- **Story (scroll order, every scenario is a full-screen stage + detail card where one exists):**
  - Gate → `#opening` → `#frustration` (750 audit).
  - `#stage-widen` "Why another lane won't fix it": the five simulator scenarios played BY SCROLL (`setSimScenario`), with a "Play the congestion game" button.
  - `#stage-highways` (greens the highway), `#stage-underdeck` (the riverside park under the elevated highway, key `deck`, `deckFactor`), `#highways-reimagined` card, then `#stage-skyline` (what-if: flyovers ghost away, a lively street grows; never a demolition).
  - `#goal-1` + `#phase-1` (lane), `#stage-stops` (pole and a puddle to shelter + live board), `#stage-underline` (the covered street under the LRT, key `under`, `underFactor`), `#goal-2` + `#phase-2` (station), `#stage-transit` (Dream transit: an Elizabeth-line style cutaway diorama east of the station district, key `transit`, `transitFactor`), `#stage-bridges` (footbridge makeover), `#goal-3` + `#phase-3` (crossing on the residential street, L-plate car; the boulevard itself has no at-grade crossing: people cross it on footbridges), `#stage-jalan` (evening, bikes and buses), `#goal-shared` + `#shared-spaces`, `#stage-connect` (door to door, key `connect`, `connectFactor`: one traveller walks, cycles, rides a bus and walks again over the joined network).
  - `#phase-4` (7:40 a.m. 2036 + charter + promise + pledge) → `#city-showcase`.
  - **Showcase tour** (any time after the gate): the "Tour" button in the top bar, "Tour the plan" at the end of `#phase-4` and in `#city-showcase`, or `?tour=<site>`. An orbiting camera round one of 12 sites with a 2026 | 2036 switch. Code: `src/tour.js` (UI), `src/city/tourSites.js` (sites), `scene.js` (`setTour`, `tourGo`). Spec: `docs/specs/3-showcase-tour.md`.
- **The congestion game is its own page:** `play.html` + `src/play.js` (`createManifestoScene({ mode: 'play' })`, the simulator HUD, no scroll story). `index.html` no longer imports `simulator.js`. Linked from the top bar, the widen stage and the route drawer. Vite multi-page input in `vite.config.js`.
- **Goal stages** (`src/app.js` → `ManifestoScene.setGoalProgress(key, t)`):
  - Keys `lane` / `station` / `crossing` / `shared` / `highways` / `stops` / `bridges` / `jalan` / `skyline` / `under` / `deck` / `connect` / `transit` / `widen` drive `laneFactor` / `stationFactor` / `crossFactor` / `sharedFactor` / `greenFactor` / `stopsFactor` / `bridgeFactor` / `connectFactor` / `jalanFactor` (+ `eveningFactor`) / `neverBuiltFactor` / the simulator override.
  - Each stage has its own camera pose, pins (`ManifestoScene.project`), and a "Hold to see 2026" button (`setGoalHold`).
  - Precedence: Before/After ratio override, then the intro lock, then hold.
- **3D modules:**
  - `src/city/dreamTransit.js` (the diorama + the 2026 plot), `src/city/busTurns.js` (bus gates), `src/city/busPassengers.js` (full buses), `src/city/resCrossing.js` (the safe crossing). Feeder buses follow rounded 12 m paths (`roundPath` in connections.js): left turns only, 15 km/h on an arc.
  - `src/city/busMotoLane.js`
  - `src/city/stationDistrict.js` (station at (62, -128))
  - `src/city/sharedSpaces.js` (site at (-115, 0, 38))
  - Exclusion zones `STATION_DISTRICT` / `SHARED_DISTRICT` in `layout.js` + `clearance.js`.
- **Models:** 9.4 MB in `assets/models/`, all listed in `CATALOG.md`, sources in `blender/`.
  - Built headless: `pip install bpy==5.3.0` (Python 3.13).
  - Eevee/Workbench need a GPU, so preview with **Cycles on CPU**.
- **Headless screenshots:** Playwright Chromium with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`. It runs at ~1.5 fps, so use `reducedMotion: 'reduce'` for static shots. **Motion has never been watched at full frame rate.**

### Jalan Kita: open tasks, in priority order
1. **Owner device check (owner, not code).** Scroll the branch preview on an iPhone and a laptop. Look for traffic and walker clipping, the stage camera glides, the hold buttons, and phone readability. Report what feels off.
2. **New social card.** `assets/og-card.png` (1200×630) still says the old manifesto title.
   - Render a 3D frame (e.g. the Goal 2 or Goal 3 stage at t≈0.85) plus the text "Jalan Kita · Selamat, bukan nasib" and the three goals.
   - Keep it under 400 KB. Keep the `og:image` meta.
3. **Print/PDF manifesto.**
   - A separate page (Vite multi-page input, e.g. `print.html`) with an A4 print stylesheet:
     - title
     - the three goals, each with a stage render
     - the four fixes
     - the 750 audit
     - the 10-year path
     - the creed
   - Export `assets/ruang-kita-manifesto.pdf` via Playwright `page.pdf()`.
   - Link it from `.proof-links` as "Download the plan (PDF)".
4. **"Latest from KakiLima" strip.** Near `#phase-4`, read KakiLima's feed (section 4, task 3) at runtime, fail silently, and show 3 items with their goal tag. Needs KakiLima task 3 first.
5. **Shared pledge counter.** Replace the localStorage-only "I'm in" with a live count via Supabase (`add_pledge()` / `pledge_count()`, section 5). Show the count beside the button: "2,481 people are in". Needs the Supabase project first.
6. **Performance.** 10 MB of assets load behind the gate.
   - Draco/Meshopt-compress the GLBs.
   - Lazy-load the Goal 2 and Goal 3 models when their stage approaches.
   - Consider a poster frame for first paint.
7. **Copy polish.** The six charter cards duplicate the fixes. Consider trimming them to a one-line checklist.
8. **Known small issues:**
   - On phones, pins are dropped when they'd overlap (sometimes only 2 show).
   - The Komuter train's motion was never watched.
   - The z -46 footbridge's grime→clean change is subtle.

**Jalan Kita gotchas:**
- Never allocate `THREE.Vector3/Color/Object3D` inside `animate()`.
- KLCC is the only landmark (owner decision, 2026-12-01). The OSM city, Menara KL, Merdeka 118, Exchange 106 and the ring road are gone; the background is `src/city/backdrop.js` (checked by `npm run check`).
- Budget: desktop finale under 250 draw calls / 600k tris, every stage under 300 calls; use `?perf=1`. Repeated models go through `InstancedSet`; new glTFs are merged by `loadGLB`.
- Section ids are hooks for the HUD, route drawer and scene. The goal factors come from stage progress, not scroll fractions.
- The Before/After dock threshold is measured from `#phase-4` (not a fixed 0.86).
- Rail links spanning a stage are hidden on purpose.

---

## 4. KakiLima: current state (read-only so far in this session)

- **Not changed yet.** Last commit seen: `c89fb55` on its default branch.
- **Pages:** `app/[lang]/`: home, `about`, `report` (official reporting channels), `directory` (advocates, `data/advocates.ts`), `wall` (community posts with photo upload, pending → approved), `admin` (password-protected moderation).
- **Data:**
  - Neon Postgres, table `reports` auto-created in `lib/db.ts`.
  - Photos in Vercel Blob, re-encoded (EXIF stripped).
  - Rate limit: 5 posts/hour per salted IP hash.
  - Env: `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `ADMIN_PASSWORD`.
- **i18n:** `i18n/dictionaries/{en,ms,zh,ta}.ts` plus `[lang]` routing and `proxy.ts` language redirect.
- **Its own rules:**
  - Read `docs/claudes-corner.md` first and keep it current.
  - Next.js 16 has breaking changes: read `node_modules/next/dist/docs/` before writing code.
  - Tailwind tokens only (no `dark:` classes).
  - 44 px tap targets; reduced motion respected.

### KakiLima: open tasks, in order
1. **Get push access.** In the new project, attach `7YMERA/kakilima` with push. This session only had anonymous read.
1b. **Move to Supabase** (section 5), once the owner has created or approved the project: migrations, the pooler `DATABASE_URL`, Storage instead of Blob, `reports` → `wall_posts`. Do this before the newsroom so `stories` is born in Supabase.
2. **Go English-only.**
   - Remove `[lang]` routing, `proxy.ts` language redirects, the `LanguageSwitcher`, and the `ms/zh/ta` dictionaries.
   - Move `en.ts` strings inline or keep a single dictionary.
   - **Add redirects** from `/en/*`, `/ms/*`, `/zh/*` and `/ta/*` to `/*` so old links keep working.
   - Run `npm run lint` and `npm run build`.
3. **Newsroom: "News & commentary by Alif Najmi."**
   - **Schema:** a new `stories` table in **Supabase** (section 5). Columns:
     - `id`, `created_at`, `published_at`
     - `status`: `draft` | `published` | `rejected`
     - `title`, `summary` (owner's words, 2–4 sentences), `take` (owner's comment)
     - `source_name`, `source_url` (required), `source_published_at`
     - `goal`: `lane` | `station` | `shared` | `safety` | `general`
     - `topics[]`, `image_url` (optional, own or licensed only)
   - **Pages:** `/news` (list, filter by goal), `/news/[id]`.
   - **Admin:** the existing admin page gains a Stories tab: draft queue → edit → publish.
   - **Feed:** `/api/feed.json` returns the latest 10 published stories, each with `{title, summary, url, goal, published_at}` and a CORS header allowing the Jalan Kita origin. Jalan Kita task 4 reads this.
   - Every story page ends with a "What I'd do → Jalan Kita" card deep-linking to the goal stage:
     - `https://jalankita-my.vercel.app/#goal-1` (lane)
     - `#goal-2` (station)
     - `#goal-shared` (car parks)
     - `#goal-3` (safety)
4. **Ingest pipeline (drafts only, the owner approves everything).**
   - A Vercel Cron route (e.g. daily) fetches RSS from Malaysian outlets that publish feeds. **Verify each feed URL and its terms first; don't scrape sites that forbid it.**
   - Keyword-filter: pejalan kaki, kaki lima, walkability, bus lane, lorong bas, LRT, MRT, KTM, RapidKL, road safety, MIROS, motorcyclist, car park, parking, jejantas, zebra.
   - Store matches as `draft` with title, source and link.
   - Optionally use the Claude API to draft a summary + suggested goal tag for the owner to edit. Before writing that code, read the `claude-api` skill for current model ids; the key goes in Vercel env, never in code.
   - Never auto-publish. Never store full article text.
5. **People section.** Rename "Directory" to "People making Malaysia walkable" and tag each advocate with the goal they push. Only list public accounts of people who campaign publicly (existing rule in `data/advocates.ts`).
6. **Cross-navigation and labelling.**
   - Header link "The plan → Jalan Kita"; Jalan Kita's top bar link "KakiLima" becomes "News".
   - Site tagline: "Walkability news and commentary by Alif Najmi, a long-term advocate."
7. **"KakiLima Weekly" anchor kit** (a later phase).
   - Each week, generate from the week's published stories:
     - a 60–90 s vertical-video script (3 stories, the owner's take, one call to action ending on a Jalan Kita goal)
     - a 1080×1920 cover image
     - an optional newsletter draft
   - The owner records on his phone. The owner's father made a similar show; that is a nice "about" story if he wants it told.

---

## 5. Shared backend: Supabase (owner decision, 2026-12-01)

**Decided:** one Supabase project (Postgres + Storage + row-level security) serves BOTH sites. It replaces KakiLima's Neon Postgres and Vercel Blob. Don't add a Google Drive/Sheets database for public writes: rate limits, no transactions, and strangers' uploads in the owner's personal Drive. A Google Sheet is acceptable later ONLY as an optional phone-friendly editor for `stories` that syncs into Supabase (owner-only writes).

- **Account:** the owner's personal Supabase account, never anything work-related. The claude.ai Supabase connector is available in sessions (`mcp__Supabase__*`). **Creating the project, choosing a region (pick Singapore, `ap-southeast-1`) or upgrading needs the owner's explicit go-ahead.** The free tier is fine to start. Free projects pause after ~1 week with no activity; the Pro tier (~US$25/month) doesn't pause. Tell the owner if a pause becomes a problem.
- **Tables** (all with RLS ON; manage schema as migrations, e.g. `supabase/migrations/` in the KakiLima repo):

  | Table | Columns | Who reads | Who writes |
  |---|---|---|---|
  | `stories` | as in section 4, task 3 | anon: rows where `status = 'published'` | owner only, via the KakiLima admin (server, service role) |
  | `advocates` | `id, name, kind, topics[], links jsonb, goal, sort` | anon: all | owner only |
  | `wall_posts` | the current `reports` columns (`category, state, area, title, description, photo_url, photo_alt, ip_hash, status`, …) | anon: `status = 'approved'` | KakiLima server action only (rate limit stays: 5/hour per salted IP hash) |
  | `pledges` | `id, created_at, ip_hash` (no names, no emails) | nobody directly | only the `add_pledge()` function |

- **Pledge counter, no backend for Jalan Kita:**
  - SQL function `add_pledge(p_fingerprint text)`, `SECURITY DEFINER`. It hashes the fingerprint with a server-side salt, rejects a repeat from the same hash within 24 h, inserts, and returns the new total.
  - SQL function `pledge_count()` returns the total.
  - Grant `EXECUTE` on both to `anon`; no direct table access.
  - Jalan Kita calls both with `@supabase/supabase-js` and the **publishable/anon key** (safe in client code only because RLS + functions guard everything). It falls back silently to today's local-only stamp if Supabase is unreachable or paused.
  - Before shipping, check abuse limits. If spam appears, add a Supabase Edge Function with a real rate limit, or Cloudflare Turnstile.
- **Storage:** bucket `wall-photos`, public read. Uploads only through the KakiLima server action, which keeps today's resize + EXIF strip with `sharp` and then uploads with the service role. Rewrite `lib/photos.ts` from `@vercel/blob` to Supabase Storage.
- **KakiLima code migration:**
  - `lib/db.ts` keeps the `postgres` client. Point it at Supabase's **pooler** connection string (keep `prepare: false`).
  - Move the `CREATE TABLE IF NOT EXISTS` into a migration.
  - Rename `reports` → `wall_posts` in a migration, with a one-off copy of the existing Neon rows (export, then import) if the owner wants old posts kept. Ask.
- **Secrets:**
  - Vercel env on **kakilima**: `DATABASE_URL` (Supabase pooler), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (server only, never in client code or the repo), `ADMIN_PASSWORD`. Remove `BLOB_READ_WRITE_TOKEN` once Blob is gone.
  - On **jalankita-my**: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (public by design).
- **Feed:** KakiLima's `/api/feed.json` stays the contract Jalan Kita reads for stories. Alternatively, Jalan Kita may read `stories` directly with the anon key. Pick one and document it in both repos' logs.
- **Use the Supabase MCP the safe way:** list tables before changing the schema, apply schema changes as migrations, and run `get_advisors` (security + performance) after every schema change. Never read server files or run OS commands via SQL.

## 6. Owner to-dos (not code)
- [x] Merged to main (2026-12-01). Still do the device check on the live site (section 3, task 1) and report anything off.
- [ ] In the new project, attach both repos with **push** access: `7YMERA/jalankita-my` and `7YMERA/kakilima`. `7YMERA/skills` is optional, for the skill files.
- [x] Pledge counter and all data: **Supabase** (decided 2026-12-01).
- [ ] Create the Supabase project on your **personal** account (region Singapore), or tell a session to create it with the connector. Then put the keys in Vercel (section 5, Secrets).
- [ ] Say whether old Neon wall posts should be copied over or dropped.
- [ ] KakiLima Vercel: confirm `ADMIN_PASSWORD` is set. `DATABASE_URL` gets replaced with the Supabase pooler string; `BLOB_READ_WRITE_TOKEN` can go once photos move to Supabase Storage. If the AI-draft step is wanted, add an Anthropic API key in Vercel env.
- [ ] Optional: custom domains (e.g. `jalankita.my`, plus `kakilima.my` or a `news.` subdomain).

## 7. Suggested parallel split for the new project
- **Session A (Jalan Kita):** tasks 3.2 social card → 3.3 print/PDF → 3.6 performance.
- **Session B (KakiLima):** tasks 4.1 → 4.1b Supabase → 4.2 English-only → 4.3 newsroom + feed → 4.6 cross-nav.
- **Join points:** once the Supabase project exists, A does 3.5 (the pledge counter). When B ships `/api/feed.json`, A does 3.4, the "Latest from KakiLima" strip. Agree on the feed shape above and don't change it without updating both.
