# Let's Get Pickled — Art Pack Integration & Polish Report

**Branch:** `feat/art-pack-integration` (branched from `refactor/architecture-foundation`; `main` untouched at `ba5c2d4`)  
**Live Target:** `https://justnoob-dev.github.io/lets-get-pickled/` (Static GitHub Pages)

---

## 1. Summary by Phase

| Phase | Deliverables | Status |
|---|---|---|
| **Phase 0 — Audit** | Audited full codebase, render loop, inputs, saves, and asset weight; wrote `docs/AUDIT.md`; excluded `assets/raw/` (`47 MB`) via `.gitignore`. | **Complete** (`8b50d1a`) |
| **Phase 1 — Asset Pipeline** | Built reproducible `scripts/build_assets.swift` + `scripts/build_assets.sh` (magenta chroma-key + despill + cell-bounds foot normalization + `ffmpeg` WebP encoding + JSON atlases). Wrote `docs/SPRITES.md`. | **Complete** (`44babeb`) |
| **Phase 2 — Characters** | Wired all 16 characters to compressed WebP atlases in `assets/processed/characters/`; verified Front/Back/Side + horizontal flip + idle/run/swing/serve/win/lose states; added P1/CPU duplicate lock in Character Select (`TAKEN` + padlock). | **Complete** (`44babeb`, `ebef694`) |
| **Phase 3 — Courts & Calibration** | Kept full 3D Barangay Court (Molino II, Dulong Bayan, Championship Finals + Afternoon/Evening) for full 3D camera freedom; added `KeyG`/`F2` Court Alignment Debug Overlay; encoded `1280×720` WebP court assets + cropped foreground net overlays in `assets/processed/courts/` and wired WebP court thumbnails into `#courts-overlay`. | **Complete** (`1e16099`) |
| **Phase 4 — UI** | Replaced **100% of system UI emojis** (`0` remaining) with studio cartoon kit sprites (`sheet_ui_kit_full`, `icon_coin_crown_gold`, `icon_trophy_gold`, `icon_badge_sunburst_gold`, `Aura-selections.jpg` circular orbs). Rebuilt live **Title Screen** (`Title-screen.jpg` composition), Arcade 3-column **Character Select**, aligned **Wooden Barangay Scoreboard**, and level-aligned centered **Lobby Logo**. | **Complete** (`a30bff8`) |
| **Phase 5 — FX & Props** | Upgraded HD `scoreboard.png`, `trophy.png`, `btn_play.png`, `btn_pause.png`, `btn_settings.png`, `star_full/empty.png`; added `Earth` aura (7 circular elemental orbs total) and aura-tinted ball trails on Power/Smash/Perfect/Ulti shots. | **Complete** (`a30bff8`) |
| **Phase 6 — Gameplay Polish** | Added automatic match pause on `visibilitychange` / `window.blur`; verified delta-time Velocity-Verlet physics, touch joystick + buttons, Web Audio unlock on first gesture, and zero leaked overlays on Pause/Restart/Back-to-Lobby. | **Complete** (`a30bff8`) |
| **Phase 7 — QA** | Executed Desktop (`1366×768`), Mobile Portrait (`390×844`), and Mobile Landscape (`844×390`) browser checks across Title, Lobby, Character Select, Auras, Courts, and `2v2` Gameplay; fixed Mobile Landscape `max-height: 480px` overflow. | **Complete** |

---

## 2. QA Test Matrix

| Test Case | Viewport | Result | Notes |
|---|---|---|---|
| Live Title Screen + Settings Gear on top + `PLAY` → Lobby | `1366×768` | **PASS** | `molino2.webp`, bouncing `logo.png`, `#settings-overlay` cleanly above `#title-overlay` |
| Lobby Topbar Logo Alignment & Rank Sunburst Badge | `1366×768` | **PASS** | Centered `logo.png` flush on same row as profile & currency pills |
| Character Select (`16/16` WebP portraits) + P1/CPU Lock | `1366×768` | **PASS** | `Bandana Fighter` locked (`TAKEN` + `lock.png`) with toast on click |
| Aura Shop & Locker (`7/7` Circular Elemental Orbs incl. Earth) | `1366×768` | **PASS** | Zero magenta fringe, `44×44` clean circles |
| Select Court Modal (`3/3` WebP thumbnails) | `1366×768` | **PASS** | Molino II, Dulong Bayan, Championship Finals all `HTTP 200` |
| `2v2` Gameplay + Wooden Scoreboard + `0` Head Emotes | `1366×768` | **PASS** | All 4 WebP characters animated cleanly |
| Court Alignment Debug Overlay (`KeyG` / `F2`) | `1366×768` | **PASS** | Wireframe baselines, kitchen, center, and net plane aligned with painted lines |
| Pause → Resume → Restart → Back to Lobby | `1366×768` | **PASS** | Zero leaked overlays or timers |
| Mobile Portrait Title & Lobby | `390×844` | **PASS** | Zero horizontal overflow (`390px`), bottom nav visible |
| Mobile Landscape Title & Lobby (`max-height: 480px`) | `844×390` | **FIXED** | Caught vertical clipping in Phase 7; added `@media (max-height: 480px)` fix |
| Console Errors / Failed HTTP / Broken `<img>` / UI Emojis | All | **PASS** | `0` console errors, `50/50` HTTP `200`, `0` broken images, `0` UI emojis |
| Live Numeric FPS (`requestAnimationFrame`) | Sandbox | **NOT MEASURABLE** | Headless browser runner executes in a worker without `requestAnimationFrame` / `page.evaluate`; recommend measuring on a real phone via Chrome DevTools FPS meter |
| Physical Touch Device Test | Mobile | **NOT EXECUTED** | No physical smartphone attached to this environment |

---

## 3. Asset Weight & Performance (Before vs. After)
- **Character Atlases:** Reduced from **`34 MB`** (`16` uncompressed PNG sheets in `assets/characters/`) → **`6.6 MB`** (`assets/processed/characters/*.webp`, **-81% size reduction**), lazy-loaded per active character (~`380 KB`/sheet).
- **Court Backgrounds:** `4` Full-HD `1280×720` WebP courts + `2` foreground net crops = **`1.8 MB`** total (`assets/processed/courts/`).
- **Raw Pack (`47 MB`):** Preserved untouched in `assets/raw/` and excluded from git/GitHub Pages deploys via `.gitignore`.
- **Preloader:** Trimmed `preloadUrls` in `src/main.js` to load only the compressed WebP assets (~`600 KB` initial critical path).

---

## 4. Bugs Found & Fixed During This Pass
1. **Title Screen Modal Layering:** `#title-overlay` initially had `z-index: 60`, hiding `#settings-overlay` (`z-index: 30`); lowered `#title-overlay` to `z-index: 25`.
2. **Preloader Stale Paths:** `src/main.js` was still preloading legacy `barangay_day.jpg` and 2 MB `visor_guy_sheet.png`; updated to `molino2.webp` and `visor_guy_sheet.webp`.
3. **Mobile Landscape (`844×390`) Vertical Clipping:** Title `PLAY` button and Lobby bottom nav extended below `390px` height; added `@media (max-height: 480px)` compact rules in `styles.css`.
4. **Duplicate Sheet Detected:** `Using_the_attached_image_as_1a573677.jpg` (`3.2 MB`) and `gold-headband-boy.jpg` (`699 KB`) are the same character; deduplicated using the `3.2 MB` master.

---

## 5. Decisions Needed from Owner
1. **Duplicate Character Sheet:** Confirm keeping the `3.2 MB` `Using_the_attached_image_as_1a573677.jpg` as `Gold Headband` and deleting the lower-res `gold-headband-boy.jpg` from your source folder.
2. **Character Roster Names & 16th Slot:**
   - Currently `16` unique slots: `Visor Guy`, `Headband Girl`, `Bandana Fighter` (*Kuya Jobert*), `Red Headband`, `Ponytail Pro`, `Gold Headband`, `Gray Visor` *(slate-gray variant placeholder)*, `Slick Striker`, `Bald Warrior`, `Old Master`, `Vampire`, `Skeleton` *(4×3 single-angle)*, `Mummy`, `Werewolf`, `Tribal Mask`, `Red Demon`.
   - Confirm if you want to keep these display names/stats and whether you plan to generate dedicated `12×5` sheets for `Skeleton` and `Gray Visor`.
3. **Final Aura Lineup:** Currently `7` auras (`Electric Blue`, `Wind`, `Earth`, `Frost`, `Inferno`, `Cosmic`, `Golden Champion`). Confirm if you want `Water` and `Crystal/Gold` split into separate auras or kept unified with `Frost` and `Golden Champion`.

---

## 6. Prioritized Recommendations
1. **Gameplay & Mobile Polish:** Test touch controls & live FPS on a physical mid-range Android/iOS device; consider adding a dedicated mobile `ULTI` touch button next to `LOB`/`DASH`.
2. **Clean Legacy Files:** Once satisfied with `assets/processed/characters/*.webp`, remove legacy `assets/characters/*.png` (`34 MB`) and unused `ChibiFactory.js` / `CharacterAnimator.js` / `EmotionManager.js` to keep the GitHub Pages repo under `12 MB`.
3. **Progression & Replayability (Monetization-Free):** Add a 3-star per-court mastery tracker, daily mini-challenges (e.g. "Win 1 rally of 10+ hits"), and a Tournament bracket visualizer between rounds.
4. **Accessibility:** Add a `Reduced Motion` toggle in Settings (disables screen shake & logo bounce) and a `High-Contrast Ball` toggle for outdoor daylight readability on phones.
