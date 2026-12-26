# Let's Get Pickled — Sprite Sheet & Asset Pipeline Specification

## 1. Reproducible Pipeline
- **Scripts:** `scripts/build_assets.swift` + `scripts/build_assets.sh`
- **Source Root (Read-Only):** `assets/raw/` (excluded from GitHub Pages deploy via `.gitignore`; never modified by scripts)
- **Output Root:** `assets/processed/`
  - `assets/processed/characters/`: Foot-aligned `1920×1080` (`160×216`/cell) WebP atlases + portraits + per-character JSON atlas metadata (`<id>.json`).
  - `assets/processed/courts/`: Compressed `1280×720` WebP court backgrounds (`molino2.webp`, `dulongbayan.webp`, `arena_early.webp`, `arena_finals.webp`) + cropped foreground net overlays (`molino2_net.png`, `dulongbayan_net.png`).

## 2. Chroma-Key & Normalization Parameters
- **Key Color:** Solid magenta `#FF00FF` (RGB `255, 0, 255`).
- **Color-Distance Ramp:**
  - `dist < 92`: fully transparent (`alpha = 0`).
  - `92 <= dist < 142`: smooth linear alpha ramp with red/blue channel clamping toward green (`despill`) and premultiplied alpha output.
  - `dist >= 142`: opaque pixels with `min(r, b) - g > 32 && g < 115` are despilled to eliminate JPEG pink fringe on thick black outlines.
- **Bounds Detection & Foot Anchor:** Each cell's non-transparent bounding box is detected independently (no blind grid crop), scaled proportionally into `160×216` with horizontal centering (`anchorX = 0.5`) and a locked `10px` bottom baseline (`anchorY = 0.9537`) so characters never jitter vertically across idle/run/swing/reaction frames.

## 3. Verified `12×5` Sprite Sheet Layout (60 Frames)
Visually verified across all 14 `12×5` sheets in `assets/raw/char sheets/`:

| Columns (0-indexed) | Camera Angle | In-Game Usage |
|---|---|---|
| `0–3` (Cols 1–4) | **FRONT** (facing viewer) | Opponents (top of court), Lobby pedestal showcase, Character Select portraits |
| `4–7` (Cols 5–8) | **BACK** (seen from behind) | Player & Doubles Partner (bottom of court) |
| `8–11` (Cols 9–12) | **SIDE** (profile facing right) | Strong lateral movement / dash (horizontally mirrored via negative UV `repeat.x` when moving left) |

| Row (0-indexed) | Animation State | Frame Notes |
|---|---|---|
| `0` (Row 1) | `idle` | 4-frame ready stance breathing bob |
| `1` (Row 2) | `move` | 4-frame run / shuffle stride |
| `2` (Row 3) | `swing` (Forehand / Drive / Dink / Lob / Smash) | 4-frame paddle swing arc (non-looping) |
| `3` (Row 4) | `serve` (Underhand / Backhand swing) | 4-frame underhand toss & strike |
| `4` (Row 5) | `reactions` | Frames `0–1`: Win celebration hop; Frames `2–3`: Lose slump / dismay |

**Fallback Format (`4×3` — Skeleton):**
- `kalansay` (`skeleton_sheet.webp`, `4×3`): Row 0 = Idle, Row 1 = Run, Row 2 = Swing (front-only single angle; win/lose fall back cleanly to Row 0/2).

## 4. Duplicate Source Sheet Audit
- `assets/raw/char sheets/Using_the_attached_image_as_1a573677.jpg` (`3.2 MB`, SHA-256 `ca4bbcf5…`) and `assets/raw/char sheets/gold-headband-boy.jpg` (`699 KB`, SHA-256 `522bdd82…`) depict the **exact same character** (`gold_headband` — spiky brown hair, gold headband, gray polo).
- **Decision:** Do **not** add a duplicate character. The pipeline uses the cleaner `3.2 MB` master (`Using_the_attached_image_as_1a573677.jpg`) to generate `gold_headband_sheet.webp`.
- **16th Slot:** `gray_visor` (`gray_visor_sheet.webp`, slate-gray visor variant) keeps the 4×4 Character Select grid complete until a dedicated `gray-visor-boy` sheet is provided.
