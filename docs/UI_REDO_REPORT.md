# UI Redo & 3D Look Foundation Report (`feat/3d-roster`)

**Branch:** `feat/3d-roster` (branched from `feat/art-pack-integration` `3c3b106`; `origin/main` verified still at `ba5c2d4` — untouched)  
**Scope:** Part 1 (Selection Screen Redesign, Player Name Prompt, Auto Time of Day) + Part 2 (Hero Gallery, Cel-Shaded Toon Foundation, Parametric Pickleball Paddle, 4-Hero Fidelity Pass)  
**Gameplay/Physics/AI/Rewards/Progression:** Zero changes.

---

## 1. Part 1 — Selection Screen, Player Name & Auto Time of Day

### 1.1 & 1.2 — 4-Tab No-Scroll Selection Screen
- **Tabs:** `CHARACTER` | `COURT` | `AURA` | `PADDLE` (`EQUIPMENT` renamed to `PADDLE`).
- **Removed:** `#player-name-input` and `#stage-select-bar` removed from the selection screen; `#btn-time` removed from Courts overlay and Settings.
- **35/65 Pedestal Framing:**
  - **Desktop (`1366×768`) & Landscape (`844×390`):** Live 3D hero stands uncovered and unblurred on the left ~35% pedestal; right ~65% holds the 4 tabs, slim stat strip (`37px` at `1366×768`, `27px` at `844×390`), `P1 / CPU` segmented toggle, and `5×3` roster grid.
  - **Portrait (`390×844`):** Live 3D hero stands uncovered on the top ~35% pedestal; bottom ~65% sheet holds the 4 tabs, slim stat strip (`44px`), `P1 / CPU` toggle, and `4×4` roster grid.
- **No-Scroll & Bounds Verification (all 15 tiles in viewport, `0` overflow across all 4 tabs):**

| Viewport | Stat Strip H | CHARACTER Grid | COURT Panel | AURA Panel | PADDLE Panel | Out-of-Viewport Tiles |
|---|---:|---|---|---|---|---:|
| `1366×768` | `37px` (<= 90px) | `296px <= 298px` | `384px <= 568px` | `358px <= 568px` | `566px <= 568px` | `0 / 15` |
| `390×844` | `44px` | `228px <= 230px` | `435px <= 437px` | `398px <= 437px` | `435px <= 437px` | `0 / 15` |
| `844×390` | `27px` | `202px <= 204px` | `221px <= 285px` | `166px <= 285px` | `283px <= 285px` | `0 / 15` |

- **Screenshots:**
  - Desktop `1366×768` (unblurred 3D Werewolf pedestal): `docs/ui_redo_screenshots/qa_select_1366_v2.png`
  - Portrait `390×844` (top 35% 3D pedestal + bottom sheet): `docs/ui_redo_screenshots/qa_select_390_v2.png`
  - Landscape `844×390`: `docs/ui_redo_screenshots/qa_select_844.png`
  - Before/after comparison baseline: `docs/ui_redo_screenshots/qa_select_1366.png` (Iteration 1 with modal blur) -> `qa_select_1366_v2.png` (Iteration 2 crisp uncovered pedestal).

### 1.3 — First-Launch Player Name Prompt & Settings Editor
- Added `src/ui/NamePromptModal.js` with 30 friendly barangay-style random names (`Ate Dink`, `Mang Smash`, `Lolo Lob`, `Kardo Net`, etc., all `<= 14` chars).
- Fresh profiles (`?resetProfile=1`): clicking `PLAY` on Title opens `#name-prompt-overlay` **before** `#onboarding-overlay`; clicking `RANDOM` fills a random name, `CONFIRM` saves to `ProfileManager` (max 14 chars) and opens Onboarding.
- Returning profiles with an existing name skip the prompt completely. Name remains editable in **Settings (`PROFILE NAME`)**.
- **Bug caught & fixed in QA:** In `qa_name_prompt.png`, `.btn-gloss` forced `width: 100%` on `#btn-name-random`, squishing `#name-prompt-input`. Fixed with `.name-random-btn { width: auto !important; }` in `styles.css`.

### 1.4 — Automatic Time of Day
- Added `src/world/TimeOfDay.js`: `06:00–17:59` -> Barangay Day (`afternoon`), `18:00–05:59` -> Fiesta Night (`evening`).
- Decided once at boot and once at match start (`startMatchFlow`), never mid-match. Ignores any saved `timeOfDay` localStorage key.
- Hidden QA override `?time=day` and `?time=night` verified in browser (`qa_lobby_night_1366.png`, `qa_match_2v2_day.png`).
- Non-clickable inline SVG sun/moon indicator (`Auto: Day` / `Auto: Night`) shown on the Lobby court setup pill, Selection `COURT` tab, and Courts modal.
- Onboarding Step 1 and How-to-Play copy updated.

---

## 2. Part 2 — 3D Look Foundation, Paddle Redesign & 4-Hero Fidelity Pass

### 2.1 — Hero Gallery (`?debug=heroes`)
- Added `src/debug/HeroGallery.js` (no menu link). Supports `?debug=heroes` (all 15 visible heroes) and `?debug=heroes&focus=bantay,red_demon,vampire,maskara`.
- Displays 2D portrait, 3D Front / Back / Side snapshots, sampled palette swatches, per-hero draw calls & triangles, and live FPS (`60 FPS`).
- **Evidence:** `docs/ui_redo_screenshots/hero_gallery_priority4.png` (Iteration 1) -> `docs/ui_redo_screenshots/hero_gallery_priority4_v2.png` (Iteration 2).

### 2.2 — Art-Style Foundation & Face Technique Choice
- **Cel shading & outlines (`src/characters/ToonStyle.js`):** 3-step `MeshToonMaterial` gradient map + single shared `THREE.BackSide` inverted-hull black ink outline material (`#111827`, ~4.5% scale) on head, hair, headwear, torso, shorts, sleeves, limbs, shoes, and paddle.
- **Chibi proportions (`src/characters/ChibiFactory.js`):** Oversized head (~48% of height), compact stubby torso & limbs, chunky sneakers with crisp white soles (`#f8fafc`).
- **Face Choice Rationale:** Evaluated **(a) raw 2D portrait crop decal** vs **(b) pure geometry eyes/brows**. Chose a **hybrid approach**: high-contrast cartoon cel-shaded face canvas texture (`256px`) mapped to the front of the toon head (zero extra draw calls, crisp bold 5–6px black ink linework for eyes/brows/fangs/mask paint that never stretches awkwardly at 3/4 angles) paired with **low-poly 3D silhouette geometry** (wolf snout & ears, demon horns & goatee, vampire ears, tribal feathers/horns/chin tuft). Pure portrait crops warp around spheres and clash with 3D hair from side/back angles, while pure geometry eyes/brows would add 12–18 draw calls per hero.

### 2.3 — Parametric Pickleball Paddle Redesign (`src/characters/PaddleMesh.js`)
- Shared extruded rounded-rectangle face (taller than wide, `0.255 × 0.325`) with subtle procedural hex/dimple dot texture, thicker colored rim (`0.285 × 0.355`) + black ink outline, short grip-wrapped handle, and chunky black butt cap.
- Held low at the side with face turned outward (`rightArm.rotation.z = -0.34`, `paddleGroup.position = (0.06, -0.22, 0.04)`) — never covers the torso and clears the body across idle, run, dink, drive, lob, dash, ulti, and celebrate poses.

#### Open Question for Your Approval (Paddle Color Rule)
- **Current default:** Equipped shop paddle skin overrides the paddle color (falling back to the hero's signature paddle color only if no skin color is set).
- **Proposed rule:** Add a `"Hero Signature"` default skin option (active by default for new players) that uses each hero's sprite-sheet signature paddle color (`Werewolf` = gold, `Vampire` = matte black/red rim, `Red Demon` = slate gray, `Tribal Mask` = gold), while selecting any unlocked shop skin (`Classic`, `Fiesta`, `Bamboo`, `Neon`, etc.) overrides it cleanly. Please confirm if you want that behavior!

### 2.4 — 4-Hero Fidelity Checklist (Harsh & Honest Audit)
Evidence: `docs/ui_redo_screenshots/hero_gallery_priority4_v2.png`

| Hero | Silhouette | Hair / Headwear | Face (Eyes/Brows/Fangs) | Skin Tone | Outfit Colors | Accessories | Paddle | Verdict |
|---|---|---|---|---|---|---|---|---|
| **Werewolf (`bantay`)** | PASS (pointed ears, crown tufts, cheek fur, snout) | PASS (charcoal ears + light-gray inner fluff) | PASS (glowing yellow slanted eyes, angry brows, rounded snout) | PASS (charcoal `#454a52`, no longer a black blob) | PASS (cobalt polo + gold trim + charcoal shorts + white soles) | PASS (gold wristbands) | PASS (side pose, rounded dimpled; uses equipped skin) | **MATCH** |
| **Red Demon (`red_demon`)** | PASS (bold horns, pointed ears, goatee) | PASS (bright red headband + thick dark-burgundy horns) | PASS (solid black fierce eyes, cheek spots, upward white tusks) | PASS (crimson `#dc2626`) | PASS (charcoal polo + red trim + white soles) | PASS (black wristbands) | PASS (side pose, rounded dimpled) | **MATCH** |
| **Vampire (`vampire`)** | PASS (pointed pale ears, slick silhouette) | PASS (Iteration 2 fixed back-of-head hair coverage + widow's peak) | PASS (fiery orange eyes, thick black brows, downward fangs) | PASS (cool pale `#f1f5f9`) | PASS (charcoal-black polo + crimson collar + white soles) | PASS (crimson wristbands) | PASS (side pose, rounded dimpled) | **MATCH** |
| **Tribal Mask (`maskara`)** | PASS (3-feather crest, twin ivory horns, gold chin tuft) | PASS (shaggy brown rear hair + 3 feathers + ivory horns) | PASS (cobalt blue carved mask, dark eye cutouts, orange V paint, fangs) | PASS (tan human arms/legs/ears `#d49a72`) | PASS (teal/violet tribal polo + navy shorts + white soles) | PASS (purple wristbands) | PASS (side pose, rounded dimpled) | **MATCH** |

*Note on Paddle swatch in Hero Gallery:* All 4 heroes render with the equipped `classic` blue paddle skin in the gallery (per the default equipped-skin rule in 2.3); their sprite-sheet signature paddle color is shown in the palette swatch row.

---

## 3. Performance, Draw Calls & Automated Suites

### Per-Hero Cost & Live FPS
| Hero | Draw Calls (incl. outlines) | Triangles |
|---|---:|---:|
| Vampire (`vampire`) | `53` | `9,062` |
| Werewolf (`bantay`) | `59` | `6,430` |
| Tribal Mask (`maskara`) | `60` | `7,278` |
| Red Demon (`red_demon`) | `54` | `6,562` |

- **Hero Gallery FPS (`1366×768`):** `60 FPS`
- **Live 2v2 Doubles Desktop FPS (`1366×768`):** `60 FPS` (`>= 55 FPS` target met)
- **Console errors:** `0` | **Failed HTTP requests (404s):** `0`

### Automated Test Suites (All Unmodified Original Assertions + New `test_p46`)
- `test_p43_progression.mjs`: **28/28 PASS** (`exit 0`)
- `test_p44_onboarding.mjs`: **9/9 PASS** (`exit 0`)
- `test_p45_auras.mjs`: **12/12 PASS** (`exit 0`)
- `test_p46_ui_time.mjs` (new): **17/17 PASS** (`exit 0` — covers hours `5:59, 6:00, 17:59, 18:00, 0:00`, `?time=day|night`, ignoring saved `timeOfDay`, 30 barangay random names, 14-char clamp, fresh vs returning profile name logic)

---

## 4. Unverified Items & Stopping Point
- **Name Prompt `.name-random-btn { width: auto !important; }` CSS fix:** Applied after `qa_name_prompt.png` caught the full-width button; not re-screenshotted yet.
- **Physical mobile device touch testing:** Verified at `390×844` and `844×390` in desktop Chrome emulation; real-phone touch ergonomics remain unverified until tested on hardware.
- **Remaining 11 heroes:** Stopped here as instructed — awaiting your approval on the 4 priority heroes and the paddle color rule before upgrading the remaining 11 heroes.
