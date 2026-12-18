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

### Safe Draw-Call Reductions Applied (Separate Commit on `feat/3d-roster`)
Implemented in `src/world/EnvironmentBuilder.js` (+ `receiveShadow` support in `src/characters/ToonStyle.js`):
1. **4 Spatial Frustum-Cullable Static Chunks** (`leftChunk`, `rightChunk`, `farChunk`, `overheadChunk`) via `buildMergedStaticGroup(..., { outline: false })`: merged monobloc chairs, water station table/legs/cups, sari-sari store, pillars, trusses, bleachers, planters, trees, palms, fence rails, and house bodies/roofs (preserving transparent water jug, roof toggle, and Day/Night `houseWindowMat` glow).
2. **Instanced Fiesta Banderitas (`57 -> 1` draw call)** & **Instanced Spectators (`27 -> 3` draw calls)**: full wind sway and cheer bobbing animations preserved.
3. **1-Draw Passing Vendors** (`Sorbetes Cart` & `Taho Vendor`) + **5-Draw Roaming Dogs & Cats** (merged body+collar, merged head+features, 2 diagonal gait-pair leg pivots, animated tail; down from `54` to `20` draws).
4. **Merged House Windows (`6 -> 1`)** & **Merged 3-Puff Clouds (`12 -> 4`)**: Day/Night tinting and cloud drift preserved.

#### Before vs After 2v2 Verification (Awake Browser — Unthrottled `avg` / `p95` Frame Time)

| View (`?time=day|night&fps=1`) | BEFORE (Draws / Tris / Frame Time) | AFTER (Draws / Tris / Frame Time) | Draw-Call Delta | Visual Parity |
|---|---|---|---|---|
| **Day `1366×768`** | `385 draws · 38,216 tris · 60 FPS (avg 16.7ms, p95 17.4ms)` | **`144 draws · 38,138 tris · 60 FPS (avg 16.7ms, p95 17.6ms)`** | **`-241` (`-62.6%`)** | **IDENTICAL** (`before_day_1366.png` vs `after_day_1366.png`) |
| **Day `390×844`** | `217 draws · 26,766 tris · 60 FPS (avg 16.7ms, p95 17.4ms)` | **`126 draws · 33,206 tris · 60 FPS (avg 16.7ms, p95 17.6ms)`** | **`-91` (`-41.9%`)** | **IDENTICAL** (`before_day_390.png` vs `after_day_390.png`) |
| **Night `1366×768`** | `385 draws · 38,216 tris · 60 FPS (avg 16.7ms, p95 17.2ms)` | **`144 draws · 38,138 tris · 60 FPS (avg 16.7ms, p95 17.6ms)`** | **`-241` (`-62.6%`)** | **IDENTICAL** (`before_night_1366.png` vs `after_night_1366.png`) |
| **Night `390×844`** | `218 draws · 27,266 tris · 60 FPS (avg 16.7ms, p95 17.6ms)` | **`126 draws · 33,206 tris · 60 FPS (avg 16.7ms, p95 17.6ms)`** | **`-92` (`-42.2%`)** | **IDENTICAL** (`before_night_390.png` vs `after_night_390.png`) |

- **Before/After Pairs Directory:** `docs/ui_redo_screenshots/env_compare/`
- **Console errors:** `0` | **Failed HTTP requests (404s):** `0`

---

## 3. Automated Test Suites (All `EXIT=0`)
- `test_p43_progression.mjs`: **28/28 PASS** (`exit 0`)
- `test_p44_onboarding.mjs`: **9/9 PASS** (`exit 0`)
- `test_p45_auras.mjs`: **12/12 PASS** (`exit 0`)
- `test_p46_ui_time.mjs`: **23/23 PASS** (`exit 0`)

---

## 4. Remaining Unverified Items (Stopping Here)
1. **11 Batch 2 & Batch 3 Hero Screenshots:** Kept as `PENDING SCREENSHOT` (NOT graded `"match"`) until exported and reviewed by you.
2. **Real physical phone testing:** Touch ergonomics and actual mobile GPU `avg ms / p95 ms` headroom remain unverified on hardware.
