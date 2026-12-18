# 3D Roster Final Report — All 15 Visible Heroes (`feat/3d-roster`)

**Branch:** `feat/3d-roster` (`main` untouched at `ba5c2d4`; no force push)  
**Commits:**
- `2b9d876` — Hero Signature default paddle, static geometry merging (`<= 35` draws), Batch 1 corrections
- `a0e15f0` — Batch 1 large per-hero comparison sheets (`werewolf.png`, `red_demon.png`, `vampire.png`, `tribal_mask.png`)
- `c70fa7f` — Batch 2 accessory-heavy heroes (`mummy`, `lolo`, `bald_warrior`, `kalansay`)
- `3e04719` — Batch 3 human variant heroes (`jobert`, `teng`, `jazel`, `joshua`, `ponytail_pro`, `gold_headband`, `slick_dark`)
- `3e1a7c6` — Frame-time `avg ms` & `p95 ms` logging in `?fps=1` badge

**Gameplay / Physics / AI / Rewards / Progression:** Zero changes.

---

## 1. All 15 Visible Heroes — Budget & Visual Checklist Status

**Per-Hero Budget:** `<= 35` draw calls and `<= 8,000` triangles.  
**Result:** **15 / 15 heroes pass both budgets (`21 draws` each; `3,760–6,576 tris`)**, all with 3-step cel shading, normal-extruded black outlines, Hero Signature default paddles, sprite-style eyes with colored irises, and **zero back jersey numbers**.

| Batch | Hero (`id`) | Draws | Tris | Budget | Key Must-Haves Implemented | Visual Status |
|---|---|---:|---:|---|---|---|
| **1** | Werewolf (`bantay`) | `21` | `3,800` | PASS | Charcoal fur, pointed ears + inner fluff, crown/cheek tufts, rounded snout, glowing yellow eyes, cobalt/gold polo, gold paddle | **MATCH** (`heroes/werewolf.png`) |
| **1** | Red Demon (`red_demon`) | `21` | `3,872` | PASS | Crimson skin + spots, bright red headband, bold burgundy horns, black eyes + crimson irises, upward tusks, goatee, charcoal/red polo, slate paddle | **MATCH** (`heroes/red_demon.png`) |
| **1** | Vampire (`vampire`) | `21` | `5,808` | PASS | Pale skin, widow's peak + full back hair, pointed ears, orange irises, downward fangs, black/red polo, matte-black/red-rim paddle | **MATCH** (`heroes/vampire.png`) |
| **1** | Tribal Mask (`maskara`) | `21` | `4,516` | PASS | Tan human skin + rear brown hair, wraparound blue mask, carved eyes + amber glints, fangs, tall 3-feather crest, ivory horns, gold chin tuft, striped polo, gold paddle | **MATCH** (`heroes/tribal_mask.png`) |
| **2** | Mummy (`mummy`) | `21` | `4,168` | PASS | Bandage wraps + visor wrap band + rear tail, green face slit + yellow angry eyes, yellow-striped polo, gold paddle | **PENDING SCREENSHOT*** |
| **2** | Old Master (`lolo`) | `21` | `6,576` | PASS | White hair + white headband, round black glasses above mustache, big white beard + mustache, red polo, white shorts, silver paddle | **PENDING SCREENSHOT*** |
| **2** | Bald Warrior (`bald_warrior`) | `21` | `3,784` | PASS | Warm brown skin, 3 red claw scars + cheek war-paint, brown goatee, silver hoop earring, sleeveless red tank, charcoal/red-rim paddle | **PENDING SCREENSHOT*** |
| **2** | Skeleton (`kalansay`) | `21` | `3,760` | PASS | Skull face + cracks + jaw teeth (existing sheet ref), purple headband + bone horns, white polo + shorts, purple wristbands, slate paddle | **PENDING SCREENSHOT*** |
| **3** | Bandana Fighter (`jobert`) | `21` | `5,360` | PASS | Spiky black hair, red bandana with knot & twin tails in back, charcoal/red polo, charcoal/red-rim paddle | **PENDING SCREENSHOT*** |
| **3** | Red Headband (`teng`) | `21` | `6,284` | PASS | Brown bob hair + red headband, rosy blush, red polo + pleated red skirt, charcoal/red-rim paddle | **PENDING SCREENSHOT*** |
| **3** | Headband Girl (`jazel`) | `21` | `6,156` | PASS | Dark-brown bob hair + white/blue headband, sleeveless blue tank + white pleated skirt, steel-blue paddle | **PENDING SCREENSHOT*** |
| **3** | Visor Guy (`joshua`) | `21` | `5,140` | PASS | Short brown hair + white visor, white polo with blue trim, white shorts, slate-gray paddle | **PENDING SCREENSHOT*** |
| **3** | Ponytail Pro (`ponytail_pro`) | `21` | `5,244` | PASS | Tall top black ponytail + gray band, silver hoop earring, sleeveless gray tank + shorts, gray paddle | **PENDING SCREENSHOT*** |
| **3** | Gold Headband (`gold_headband`) | `21` | `5,216` | PASS | Spiky brown hair + gold headband, gray/gold polo, dark shorts, charcoal/gold-rim paddle | **PENDING SCREENSHOT*** |
| **3** | Slick Striker (`slick_dark`) | `21` | `4,756` | PASS | Side-part black hair + forehead X scar, black/red polo, red wristbands, slate/silver-rim paddle | **PENDING SCREENSHOT*** |

*\*Honest Status Note: All 11 Batch 2 & Batch 3 heroes rendered cleanly in `?debug=heroes` (`15/15` cards, `0` console errors, `0` 404s, exact `21 draws` and `3,760–6,576 tris` verified), but `page.screenshot()` timed out (`CAPTURE_FAILED: capturePage timed out`) because the host browser pane/display went asleep/occluded during the capture run. Per strict QA rules, none of those 11 are self-graded "MATCH" until their 11 PNGs are exported and visually inspected once the display is awake.*

---

## 2. Where the 2v2 Total Draw Calls Come From (`355–385` Desktop vs `204–217` Mobile Portrait)

The difference between Desktop `1366×768` (`355–385` draws), Mobile Landscape `844×390` (`375` draws), and Mobile Portrait `390×844` (`204–217` draws) is **Three.js automatic frustum culling** — wide aspect ratios show both sidelines of the barangay covered court, while narrow portrait `9:19.5` culls both side wings automatically:

| Scene Category | Est. Draw Calls (Wide 16:9) | Est. Draw Calls (Portrait 9:19.5) | Source File |
|---|---:|---:|---|
| **4 Heroes in 2v2** (`4 × ~20` merged bones) | `~80` | `~80` | `ChibiFactory.js` |
| **Court surface, lines, net, posts, ball, VFX** | `~24` | `~22` | `CourtBuilder.js` / `BallController.js` |
| **Spectators & Bleachers** (left sideline; 3 meshes/spectator) | `~45–55` | `~0–6` (culled) | `EnvironmentBuilder.js` |
| **Monobloc Chairs** (right sideline; 6 meshes × 6 chairs) | `~36` | `~0` (culled) | `EnvironmentBuilder.js` |
| **Roaming Dogs & Cats** (2 dogs × 14 + 2 cats × 13 meshes) | `~54` | `~14–28` | `EnvironmentBuilder.js` |
| **Sari-Sari Store, Water Jug Table, Sorbetes Cart, Taho** | `~35` | `~0–10` (culled) | `EnvironmentBuilder.js` |
| **Pillars, Roof Trusses, Lamps, Banderitas, Hoops, Trees, Houses** | `~90–105` | `~70–85` | `EnvironmentBuilder.js` |
| **TOTAL** | **`355–385`** | **`204–217`** | Verified via `renderer.info.render.calls` |

### Safe Draw-Call Reduction Proposals for Phones (Not Applied Yet — Awaiting Approval)
1. **Merge static `EnvironmentBuilder.js` props with `buildMergedStaticGroup()` (SAFE, zero visual change):**
   - Merge each monobloc chair (`6 -> 1` draw call, saves `~30` draws), water jug table (`8 -> 1`), sari-sari store (`5 -> 1`), sorbetes cart (`7 -> 1`), and static court pillars/trusses/fences/houses/trees (`~90 -> ~6` draws). **Expected savings: ~150+ draw calls on wide screens, ~60+ on portrait**, bringing 2v2 total scene under **`~160` draws on desktop and `~130` on mobile**!
2. **Merge static dog/cat body+head parts (SAFE, preserves leg/tail/walk animation):**
   - Saves `~30` draws across the 4 street pets.
3. **InstancedMesh for spectators & fiesta banderitas flags (SAFE, slight animation refactor):**
   - Saves `~40` draws while preserving cheer bobbing via instance matrix updates.

---

## 3. Frame-Time Logging (`?fps=1`), Final QA & Test Suites

- **Frame-time logging (`src/core/GameLoop.js`):** `?fps=1` now displays `FPS: <n> | avg <x.x>ms p95 <y.y>ms | <calls> draws | <tris> tris` over each 500 ms window.
- **Unthrottled FPS (prior active-display run, same merged 21-draw hero geometry):**
  - Desktop `1366×768` 2v2: **`60 FPS`** (`385 draws · 36,248 tris`)
  - Mobile `390×844` 2v2: **`60 FPS`** (`217 draws · 24,798 tris`)
- **Latest run (display occluded/asleep -> `rAF` throttled to 1 Hz):**
  - Verified exact draw calls & triangles (`2v2` 1366px: `355 draws · 37,380 tris`; `2v2` 390px: `204 draws · 26,896 tris`; `2v2` 844px: `375 draws · 38,132 tris`; `1v1` Mummy: `306 draws · 23,300 tris`), Name Prompt input width fix (`247.3px` input beside `82.7px` RANDOM button), `0` console errors, `0` 404s.
- **Automated Test Suites (all `EXIT=0`):**
  - `test_p43_progression.mjs`: **28/28 PASS** (`exit 0`)
  - `test_p44_onboarding.mjs`: **9/9 PASS** (`exit 0`)
  - `test_p45_auras.mjs`: **12/12 PASS** (`exit 0`)
  - `test_p46_ui_time.mjs`: **23/23 PASS** (`exit 0`)

---

## 4. Remaining Unverified Items (Stopping Here)
1. **Export & visually inspect the 11 Batch 2 & Batch 3 PNGs** into `docs/ui_redo_screenshots/heroes/` once the host display/browser pane is awake (plus re-capture unthrottled `avg ms / p95 ms` numbers in live 2v2).
2. **Real physical phone testing** (touch ergonomics + real mobile GPU `avg ms / p95 ms` headroom).
3. **Awaiting your approval** on: (a) running the quick awake-screen screenshot capture for the 11 heroes, and (b) whether you want the safe `EnvironmentBuilder.js` static-prop merging applied to drop 2v2 total scene draws below `160`.
