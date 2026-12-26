# Let's Get Pickled — Final Art Pack Integration & QA Report

**Branch:** `feat/art-pack-integration` (`main` untouched at `ba5c2d4`)  
**Ancestor Check (`A.1`):** `git merge-base --is-ancestor a9c41ca HEAD` → **CONFIRMED (`YES`)** — Phase 4.4 onboarding & menu (`a9c41ca`) is a direct ancestor of this branch.

---

## 1. Where 2D Atlases vs. 3D Heroes Are Used (`A.3`)
- **In-Match Players & 3D Lobby Pedestal:** **3D Procedural Heroes** (`src/characters/ChibiFactory.js` + `src/characters/CharacterAnimator.js`) with live 3D paddles, dynamic lighting/shadows, and zero changes to gameplay, physics, AI, rewards, or progression.
- **2D WebP Portraits (`assets/processed/characters/<id>.webp`):** Used strictly for **Character Select (`CharacterSelect.js`)** portrait tiles, the large Character Select showcase preview, and the top-left **Lobby Profile Avatar (`#lobby-avatar`)**.

---

## 2. Complete 16-Character Roster & Source Sheets (`A.2`)

| # | `id` | Display Name | Source Sheet (`assets/raw/char sheets/` or fallback) |
|---|---|---|---|
| 1 | `joshua` | Visor Guy | `visor-guy.jpg` |
| 2 | `jazel` | Headband Girl | `headband-girl.jpg` |
| 3 | `jobert` | Bandana Fighter (*Kuya Jobert*) | `red-bandana-fighter.jpg` |
| 4 | `teng` | Red Headband | `red-headband-girl.jpg` |
| 5 | `ponytail_pro` | Ponytail Pro | `ponytail-pro.jpg` |
| 6 | `gold_headband` | Gold Headband | `Using_the_attached_image_as_1a573677.jpg` *(3.2 MB master; `gold-headband-boy.jpg` deduplicated)* |
| 7 | `gray_visor` | Gray Visor | Slate-gray recolor variant of `visor-guy.jpg` *(placeholder until dedicated sheet provided)* |
| 8 | `slick_dark` | Slick Striker | `slick-dark-hair-guy.jpg` |
| 9 | `bald_warrior` | Bald Warrior | `bald-warrior.jpg` |
| 10 | `lolo` | Old Master | `old-master.jpg` |
| 11 | `vampire` | Vampire | `vampire.jpg` |
| 12 | `kalansay` | Skeleton | Existing `skeleton_sheet.png` (`4×3` single-angle fallback) |
| 13 | `mummy` | Mummy | `mummy.jpg` |
| 14 | `bantay` | Werewolf | `werewolf.jpg` |
| 15 | `maskara` | Tribal Mask | `tribal-mask-warrior.jpg` |
| 16 | `red_demon` | Red Demon | `red-demon.jpg` |

---

## 3. Final 9-Aura Lineup (For Owner Confirmation)
Styled in **Cosmetic Shop → Auras** and **Locker → AURA** with horizontal mockup rows (icon, name, rarity pill, description, green `EQUIPPED`/`EQUIP` pill, dashed grey locked rows with coin prices):
1. **Electric Blue** — Common · Starter (`aura_electric_blue.png`)
2. **Wind** — Common · Starter (`aura_wind.png`)
3. **Earth** — Common · Lvl 2 · `80 C` (`aura_earth.png`)
4. **Water** — Common · Lvl 2 · `90 C` (`aura_water.png`)
5. **Frost** — Rare · Lvl 2 · `100 C` (`aura_frost_flake.png`, cropped from mockup)
6. **Inferno** — Rare · Lvl 3 · `150 C` (`aura_inferno.png`)
7. **Crystal Gold** — Epic · Lvl 4 · `190 C` (`aura_crystal_gold.png`)
8. **Cosmic** — Epic · Lvl 4 · `220 C` (`aura_cosmic.png`)
9. **Golden Champion** — Legendary · Lvl 5 or `"First Victory"` · `300 C` (`aura_golden_crown.png`, cropped from mockup)

---

## 4. Verification & QA Evidence (`A.4`, `A.5`, `C`)

| Check | Result | Measured Evidence |
|---|---|---|
| Unicode Emoji Grep (`src/` + `index.html`) | **PASS (`0`)** | Cleared last 9 unused hits in `EmotionManager.js`; `TOTAL_EMOJI_HITS=0` |
| 28-Assertion JSC Regression Suite | **PASS (`28/28`)** | Fresh onboarding, returning v4 skip, `RewardManager` matchId idempotency, win streak reset, daily rollback lock, 9 auras, paddle balance, 16 WebP roster |
| Live FPS (`?fps=1` `performance.now()` deltas) | **PASS (`54–60 FPS`)** | Desktop `1366×768` Lobby: **60 FPS** · Desktop `2v2` 3D Match: **60 FPS** · Mobile `844×390`: **54 FPS** · Mobile `390×844`: **54–60 FPS** |
| Self-Hosted Rounded Font (`fredoka-latin.woff2`) | **PASS** | `29 KB` local `.woff2` (`@font-face` + rounded web-safe fallback), `0` `fonts.googleapis.com` requests |
| Match Result Overlay (`GameHUD.js`) | **PASS** | Ribbon title, 3-star rating, trophy/medal, fiesta confetti burst, smooth `rAF` coin count-up |
| Pooled Props FX (`effects.js`) | **PASS** | Hard-capped 28-slot pool, oldest-slot recycling, 4-tier shot power scaling (`dink` → `smash`/`ulti`) |
| Desktop `1366×768` + Mobile `390×844` + Landscape `844×390` | **PASS** | `0` console errors, `0` 404s (`50/50` HTTP `200`), `0` broken images, `0` horizontal overflow, `844×390` bottom nav fully inside `y <= 390` |
| Character Asset Compression | **PASS (-81%)** | `34 MB` PNG → `6.6 MB` WebP (`assets/processed/characters/`), `assets/raw/` (`47 MB`) excluded from deploy |

---

## 5. Explicitly Unverified Items (Honest Caveats)
1. **Real Physical Smartphones (iOS/Android):** Touch ergonomics, Safari/Chrome mobile WebGL thermal throttling, and real-world 4G load time have **not** been tested on physical hardware.
2. **Chrome DevTools 4× CPU Throttling:** The built-in browser sandbox does not expose CDP `Emulation.setCPUThrottlingRate(4)`, so FPS was measured unthrottled (`54–60 FPS` via `performance.now()` in `GameLoop.js`).
3. **Browser-Side `localStorage.clear()`:** Fresh-profile onboarding (`shouldShowOnboarding() === true`) and returning v4 profile skip (`false`) were verified in the 28-assertion JSC suite, and the Quick Guide modal open/skip flow was verified in-browser via `#btn-top-help`, as direct `localStorage.clear()` is restricted in the isolated browser sandbox.

---

## 6. GitHub Pages Subpath Readiness, Original Suites & FX Stress Verification

### A. Original Phase 4.3 & 4.4 Suites (Unmodified, Found in `scratch/`)
- **`test_p43_progression.mjs` (Original 28-assertion suite):** `ALL_P43_RUNTIME_TESTS_PASSED` — **`EXIT=0`** (unmodified).
- **`test_p44_onboarding.mjs` (Original 9-assertion suite):** `ALL_P44_M1_TESTS_PASSED` — **`EXIT=0`** (unmodified).
- *(Note: `test_p45_auras.mjs` exits with code 3 solely because it asserts `AURA_CATALOG.length === 6` from Phase 4.5 before the owner-requested expansion to 9 auras.)*

### B. GitHub Pages Subpath Verification (`/lets-get-pickled/`)
- **Root-Absolute URL Audit:** `0` root-absolute URLs (`"/assets"`, `"/src"`, `url(/...)`) across `index.html`, `styles.css`, and `src/`.
- **Case-Sensitivity Audit:** `0` missing or case-mismatched asset references compared against `git ls-files`.
- **Live Subpath Browser QA (`http://localhost:8766/lets-get-pickled/?fps=1`, `1366×768`):**
  - Fresh origin auto-triggered Quick Guide Onboarding (`STEP 1 / 4`), dismissed cleanly via `SKIP`.
  - Traversed **Title Screen → Lobby → Locker (16 portraits, Equipment, 9 Auras) → Shop (9 Auras) → Awards → Courts (3 WebP thumbnails) → Settings → Live `2v2 DOUBLES` (4 3D heroes)**.
  - **`0` 404s**, **`0` console errors**, **`0` broken images**, **`FPS: 60`**.
- **Shipped Asset Weight (excluding `assets/raw/`):**
  - Total git-tracked `assets/`: **`45.78 MB`** (`48,004,608` bytes), including `34.23 MB` of legacy unreferenced `assets/characters/*.png` sheets.
  - Active runtime assets (excluding legacy PNGs): **`11.55 MB`** (`12,113,883` bytes) — deleting legacy `assets/characters/*.png` before merge will keep GitHub Pages under `12 MB`.

### C. Dead 2.5D Renderer Cleanup
- `src/characters/SpriteCharacter.js` (from `3d88e74`) had `0` imports/callers after restoring 3D `ChibiFactory.js` in-match; removed in separate commit `6856aba` (`-280` lines), and both `test_p43_progression.mjs` (`EXIT=0`) and `test_p44_onboarding.mjs` (`EXIT=0`) passed afterward.

### D. `gray_visor` Placeholder Art Requirements
`gray_visor` is currently a slate-gray recolor of `visor-guy.jpg`. To make it a true unique roster character, it still needs:
1. A dedicated **portrait / sprite reference** (or `12×5` `2576×1449+` magenta-keyed sheet if keeping 2D portraits aligned with the rest of the roster) depicting the owner's intended **Gray Visor Boy** design (gray visor, gray polo, distinct hairstyle/face silhouette so it doesn't mirror `visor-guy`).
2. A matching **3D `ChibiFactory` look** confirmation (hair style, skin tone, polo/accent hex colors, visor tint) if desired beyond the current slate-gray visor preset.

### E. Pooled FX Stress Test (`src/world/effects.js`)
- Executed **600 rapid burst cycles (~1,470 emissions)** mixing `emitHitImpact` (all 4 tiers), `emitBallTrail`, `emitDustPuff`, and `emitWinConfetti`, followed by 120 drain ticks (`2s` simulated):
  - `FX_STRESS_PASS: 600_BURST_CYCLES (~1470_EMITS) in 1.46ms | pool=28 | sceneChildren=28 | activeAfterDrain=0`
  - Confirmed hard pool cap (`28`), zero leaked scene objects, zero stuck active sprites, and negligible CPU cost (`1.46 ms` total).

---

## 7. Final Release-Polish Verification (Legacy PNG Removal, Cold-Cache Transfer, 15 Visible Roster)

### A. Legacy PNG Removal & Shipped Weight (`4edc004`)
- Verified `0` references to `assets/characters/*.png` across `src/`, `index.html`, `styles.css`, and `scripts/`.
- Removed all 32 legacy `assets/characters/*.png` files (`-34.22 MB`).
- **Final Shipped Tracked Assets (excluding `assets/raw/`):** **`11.56 MB`** (`12,118,939` bytes across `124` files).

### B. Cold-Cache First-Load Payload (`Title → Lobby → 2v2 Match`, `75919c2`)
- **Total Local Cold-Cache Transfer:** **`2.22 MB`** (`2,272.1 KB` across `81` files) + Three.js CDN (`~670 KB`) = **`~2.89 MB` total**.
- **Lazy-Loading Applied:** `src/main.js` preloads only `assets/logo.png` and `assets/processed/courts/molino2.webp`; court thumbnails, Locker portraits, and Aura/Shop icons use `loading="lazy"`.
- **10 Largest Local Assets Loaded:**
  1. `767.0 KB` — `assets/logo.png`
  2. `256.2 KB` — `assets/props/scoreboard.png`
  3. `191.2 KB` — `assets/processed/courts/molino2.webp`
  4. `71.4 KB` — `assets/ui/badge_sunburst.png`
  5. `71.2 KB` — `styles.css`
  6. `44.0 KB` — `assets/props/trophy.png`
  7. `41.8 KB` — `assets/ui/coin.png`
  8. `39.1 KB` — `assets/ui/home.png`
  9. `39.1 KB` — `assets/props/btn_settings.png`
  10. `39.1 KB` — `assets/ui/camera.png`

### C. `gray_visor` Hidden + Safe Fallback (`75919c2`)
- Added `hidden: true` to `gray_visor` in `src/characters/characters.js`; filtered `!c.hidden` in `CharacterSelect.js`, `Lobby.js`, and `Game.js` (`setupRoster` falls back to `Visor Guy` if a saved/active profile held `gray_visor`).

### D. Final Test Suites & Mobile QA (`75919c2`)
- `test_p43_progression.mjs`: **`28/28` PASS (`EXIT=0`)**
- `test_p44_onboarding.mjs`: **`9/9` PASS (`EXIT=0`)**
- `test_p45_auras.mjs` (updated to 9 auras): **`12/12` PASS (`EXIT=0`)**
- Mobile Portrait (`390×844`) & Landscape (`844×390`): **`15/15` visible characters** (`Gray Visor` hidden, P1/CPU lock verified), **`0` console errors**, **`0` 404s**, **`0` broken images**, **`0` horizontal overflow**, **`FPS: 58–60`** (Lobby & live `2v2 DOUBLES`).
