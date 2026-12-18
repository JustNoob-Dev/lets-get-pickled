# Let's Get Pickled — Phase 0 Codebase Audit

**Branch:** `feat/art-pack-integration` (branched from `refactor/architecture-foundation`)  
**Hosting:** Static GitHub Pages (`https://justnoob-dev.github.io/lets-get-pickled/`) — zero backend required.

---

## 1. Tech Stack & Runtime Architecture
- **Core:** Vanilla ES6 Modules (`index.html` + `src/main.js`), zero bundler required.
- **Renderer:** Three.js `0.170.0` loaded via jsDelivr `<script type="importmap">`.
- **Audio:** 100% procedural Web Audio API (`src/audio/SoundEngine.js`) — zero external audio downloads; unlocks on first user gesture.
- **Persistence:** `localStorage` via `SaveManager.js` & `ProfileManager.js` (v4 schema with automatic v1→v2→v3→v4 migration).
- **Fonts:** Google Fonts (`Fredoka`, `Nunito`) with web-safe rounded fallbacks.

## 2. File Structure (`src/` & `assets/`)
- `src/core/`: `Game.js` (match state machine, serve/rally/scoring orchestration), `GameLoop.js` (`requestAnimationFrame` with `dt` clamped to `0.05s`), `GameState.js` (`MENU`, `SERVE_WAIT`, `PLAYING`, `POINT_PAUSE`, `PAUSED`, `GAMEOVER`).
- `src/gameplay/`:
  - `ball/BallController.js` (spinning 2D billboard ball sprite + ground shadow + bounce squash)
  - `physics/BallPhysics.js` (Velocity-Verlet midpoint integration, spin-aware landing prediction, exact `z=0` net crossing with center-sag & net-cord dribble)
  - `player/InputManager.js` (WASD/Arrows, Space/Mouse charge, Q/Right-Click Lob, R Ulti, Shift/E Dash, C Camera, F Flip, M Mute, Esc Pause, Touch Joystick + Hit/Lob/Dash)
  - `player/PlayerController.js` (frame-rate-independent acceleration/deceleration, directional lunge with extended reach window, stamina, 3D aim ring, 4 shot tiers)
  - `rules/PickleballRules.js` (Two-Bounce rule, Kitchen/NVZ volley fault, first-bounce out detection)
  - `scoring/ScoreManager.js` (Rally 7, Rally 11, Side-Out 11, doubles serve rotation)
- `src/ai/OpponentAI.js`: Difficulty-scaled (`easy` / `medium` / `hard`) doubles/singles AI with home positioning, landing anticipation, partner coordination, and believable errors.
- `src/characters/`: `characters.js` (16-character roster config), `SpriteCharacter.js` (2.5D animated Three.js billboard supporting `12×5` multi-angle and `4×3` sheets). *Legacy/unused:* `ChibiFactory.js`, `CharacterAnimator.js`, `EmotionManager.js`.
- `src/world/`: `SceneManager.js` (Three.js WebGLRenderer, DPR capped at `2`, shadow map `2048×2048`), `CourtBuilder.js` (3D Molino II, Dulong Bayan, Championship courts), `EnvironmentBuilder.js` (roof, banderitas, crowd, pets, pedestal, rally board), `VFXManager.js`, `effects.js` (pooled prop sprites), `AuraManager.js` (action-only full-body cosmetic aura), `stages.js`.
- `src/equipment/`: `PaddleCatalog.js` (4 balanced playstyles + cosmetic skins), `AuraCatalog.js` (6 auras).
- `src/systems/`: `SaveManager.js`, `ProfileManager.js`, `ProgressionManager.js`, `RewardManager.js`, `UnlockManager.js`, `UnlockCatalog.js`, `AchievementCatalog.js`.
- `src/ui/`: `Lobby.js`, `CharacterSelect.js` (3-column arcade layout + P1/CPU lock), `GameHUD.js`, `MenuManager.js`, `OnboardingModal.js`.

## 3. Screen / State Flow
`Loading Overlay` → `Lobby (#menu-overlay, GAME_STATE.MENU)` → Modals (`Locker / Character Select`, `Cosmetic Shop`, `Progression & Awards`, `Select Court`, `Settings`, `How to Play`, `Onboarding`) → Match (`SERVE_WAIT` → `PLAYING` → `POINT_PAUSE` → `GAMEOVER` → `#gameover-overlay`) or `PAUSED (#pause-overlay)`.

## 4. Bugs, Gaps & Performance Findings Identified in Audit
1. **Missing Title Screen:** Game currently enters the Lobby directly without the `Title-screen.jpg` entry screen (live Molino II court, animated logo, glossy `PLAY` button, Settings gear).
2. **Heavy Character Asset Weight (`34 MB`):** `assets/characters/` currently stores 16 uncompressed `1920×1080` PNGs (~2 MB each). Generating compressed **WebP** atlases + JSON metadata in `assets/processed/` and lazy-loading only the active characters will reduce runtime transfer by >80%.
3. **No Auto-Pause on Tab Blur:** Switching browser tabs or backgrounding a phone during an active rally does not automatically pause the match (`visibilitychange` / `blur` not bound).
4. **No Court Alignment Debug Overlay:** No keyboard toggle exists to draw calibrated gameplay court lines (baselines, sidelines, kitchen, net line) over the court for visual alignment verification.
5. **Duplicate Source Sheet:** `assets/raw/char sheets/Using_the_attached_image_as_1a573677.jpg` appears visually identical to `gold-headband-boy.jpg` (must be verified in Phase 1 and excluded from roster duplication).
6. **Aura Gameplay Tint & Earth Aura:** Equipped aura currently triggers full-body particles on actions, but does not tint ball trail / hit burst accents, and the 7th sliced elemental orb (`Earth`) is not yet wired into `AuraCatalog.js`.
7. **Raw Assets Exclusion:** `assets/raw/` (`47 MB`) must remain untouched on disk and excluded from git/GitHub Pages deploys via `.gitignore`.
8. **Physics Timestep:** `BallPhysics.step` uses Velocity-Verlet midpoint integration with clamped `dt <= 0.05s`, which is already frame-rate-stable across 60/120/144 Hz, though adding a fixed-step accumulator or sub-stepping when `dt > 1/60` guarantees identical trajectories on high-jitter mobile devices.
