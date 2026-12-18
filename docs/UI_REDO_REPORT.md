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

#### Paddle Color Rule — Implemented (`2b9d876`)
- **Approved & Implemented:** `"Hero Signature"` (`id: 'signature'`) is now the **default** paddle skin (`DEFAULT_EQUIPMENT.paddleSkin = 'signature'`).
- Each hero renders with its sprite-sheet signature paddle palette (`resolvePaddleColors()`): Werewolf = gold (`#facc15`), Red Demon = slate gray (`#64748b`), Vampire = matte black (`#27272a`) with crimson rim (`#b91c1c`), Tribal Mask = gold (`#facc15`).
- Equipping any shop paddle skin (`Classic`, `Sunset`, `Ocean`, `Fiesta`, etc.) cleanly overrides the signature paddle.
- **Backward Compatibility:** Existing profiles with an equipped shop skin keep that skin; legacy profiles with `equippedPaddle: 'default'` or fresh profiles receive `'signature'`. Both cases are unit-tested in `test_p46_ui_time.mjs` (`23/23` PASS).

### 2.4 — Correction List Item-by-Item Confirmation (With Large Per-Hero Screenshots)

| Correction Item | Status | Screenshot Evidence |
|---|---|---|
| Paddle uses hero's signature palette (default) & shop skin overrides | **DONE** | `heroes/werewolf.png` (gold), `heroes/red_demon.png` (slate gray), `heroes/vampire.png` (matte black + crimson rim), `heroes/tribal_mask.png` (gold), `qa_2v2_mobile_390.png` |
| Sprite-style eyes with colored irises | **DONE** | `heroes/vampire.png` (fiery orange irises), `heroes/werewolf.png` (golden-amber irises), `heroes/red_demon.png` (black eyes + crimson irises), `heroes/tribal_mask.png` (carved black eyes + amber glints) |
| Vampire fangs (plus widow's peak, full back hair, pointed ears) | **DONE** | `heroes/vampire.png` |
| Werewolf ears, muzzle, fur tufts, angry brows (charcoal fur, no black blob) | **DONE** | `heroes/werewolf.png` |
| Tribal Mask carved eyes, fangs, tall feathers, wraparound mask, striped polo | **DONE** | `heroes/tribal_mask.png` |
| Toon shading (3-step cel gradient) + black outlines active | **DONE** | All 4 `heroes/*.png` + `qa_2v2_mobile_390.png` |
| No back jersey numbers | **DONE** | 3D BACK panel of all 4 `heroes/*.png` + `qa_2v2_mobile_390.png` |

---

## 3. Performance, Draw-Call Budget & Automated Suites

### Per-Hero Cost (Budget: `<= 35` draw calls, `<= 8,000` triangles)
Static parts per rigid bone (`body`, `leftLeg`, `rightLeg`, `leftArm`, `rightArm`, `headExtras`, `paddleShell`) are merged via `buildMergedStaticGroup()` onto a single shared vertex-colored `MeshToonMaterial` + single shared normal-extruded `OUTLINE_MAT`.

| Hero | Before (Draws / Tris) | After Merging (Draws / Tris) | Budget (`<=35` / `<=8k`) | Large Sheet |
|---|---|---|---|---|
| **Werewolf (`bantay`)** | `59 draws · 6,430 tris` | **`21 draws · 3,800 tris`** | **PASS** | `docs/ui_redo_screenshots/heroes/werewolf.png` |
| **Red Demon (`red_demon`)** | `54 draws · 6,562 tris` | **`21 draws · 3,872 tris`** | **PASS** | `docs/ui_redo_screenshots/heroes/red_demon.png` |
| **Vampire (`vampire`)** | `53 draws · 9,062 tris` | **`21 draws · 5,808 tris`** | **PASS** | `docs/ui_redo_screenshots/heroes/vampire.png` |
| **Tribal Mask (`maskara`)** | `60 draws · 7,278 tris` | **`21 draws · 4,516 tris`** | **PASS** | `docs/ui_redo_screenshots/heroes/tribal_mask.png` |

### Live 2v2 Doubles Performance (`?resetProfile=1&time=day&skipTitle=1&fps=1`)
- **Desktop `1366×768` (2v2 total scene):** **`60 FPS`** · `385 draws` · `36,248 tris`
- **Mobile Viewport Emulation `390×844` (2v2 total scene):** **`60 FPS`** · `217 draws` · `24,798 tris` (`docs/ui_redo_screenshots/qa_2v2_mobile_390.png`)
- **Hero Gallery (`1366×620`):** **`60 FPS`**
- **Console errors:** `0` | **Failed HTTP requests (404s):** `0`

### Automated Test Suites (All Unmodified Original Assertions + Expanded `test_p46`)
- `test_p43_progression.mjs`: **28/28 PASS** (`exit 0`)
- `test_p44_onboarding.mjs`: **9/9 PASS** (`exit 0`)
- `test_p45_auras.mjs`: **12/12 PASS** (`exit 0`)
- `test_p46_ui_time.mjs`: **23/23 PASS** (`exit 0` — adds Hero Signature default, Vampire/Werewolf signature palette resolution, shop skin override, and legacy/v4 save compatibility tests)

---

## 4. Unverified Items & Stopping Point
- **Physical mobile device touch testing:** Verified at `390×844` and `844×390` in Chrome mobile viewport emulation (`60 FPS`); real-phone hardware touch ergonomics remain unverified until tested on a physical phone.
- **Remaining 11 heroes:** Stopped here as instructed — awaiting your approval before upgrading the remaining 11 heroes.
