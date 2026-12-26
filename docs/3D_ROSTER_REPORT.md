# Let's Get Pickled — Batch 1 3D Roster Report

**Branch:** `feat/3d-roster` *(branched from `feat/art-pack-integration` `3c3b106` because `origin/main` is still at `ba5c2d4` awaiting art-pack PR merge)*  
**Scope:** Batch 1 — **Werewolf (`bantay`)**, **Red Demon (`red_demon`)**, **Tribal Mask (`maskara`)**, and **Old Master (`lolo`)**, plus small config wiring fixes for **Vampire** (`slick_back` + `vampire_ears`) and **Mummy** (`mummy_wrap`). Zero gameplay, physics, AI, rewards, or progression changes.

---

## 1. Side-by-Side Results (`docs/3d_compare/`)

| Hero | Comparison Image | What Matched | Minor Notes |
|---|---|---|---|
| **Werewolf (`bantay`)** | `docs/3d_compare/werewolf_compare.png` | Dark charcoal fur, tall pointed wolf ears with gray inner triangles, cheek fur tufts, protruding 3D wolf snout + dark nose, glowing yellow slanted eyes, white fangs, blue/gold jersey | Clean silhouette from front and rear in `2v2` |
| **Red Demon (`red_demon`)** | `docs/3d_compare/red_demon_compare.png` | Curved dark-crimson demon horns, red fighter headband, fierce black brows + glowing yellow eyes, twin white fangs, pointed red ears, crimson/black kit | Strong readability on pedestal & mobile |
| **Tribal Mask (`maskara`)** | `docs/3d_compare/tribal_mask_compare.png` | Carved cobalt-blue wooden mask with orange cheek war-paint stripes, glowing eye sockets, carved fangs, 3-feather red/blue/white crest, twin ivory side horns, brown hair behind mask | Clean silhouette and distinct color palette |
| **Old Master (`lolo`)** | `docs/3d_compare/old_master_compare.png` | Wrapped white turban dome + angled band, round black-rimmed spectacles, bushy white brows, full white mustache & beard, red/white polo | Mustache sits snugly against lower glasses rim (chibi proportion, zero clipping/z-fighting) |

*(Small fixes also applied in `characters.js`: `vampire` wired to `slick_back` + `vampire_ears`; `mummy` wired to `mummy_wrap`.)*

---

## 2. QA & Performance Impact
- **Original Test Suites (all unmodified, `EXIT=0`):**
  - `test_p43_progression.mjs`: **`28/28` PASS (`P43_EXIT=0`)**
  - `test_p44_onboarding.mjs`: **`9/9` PASS (`P44_EXIT=0`)**
  - `test_p45_auras.mjs`: **`12/12` PASS (`P45_EXIT=0`)**
- **Browser QA (`1366×768`, `390×844`, `844×390`):**
  - **Console errors:** `0` | **404s:** `0` (`50/50` HTTP `200`) | **Horizontal overflow:** `0` across all viewports.
  - **Live `1v1` (Old Master) & `2v2` (Werewolf):** All 4 Batch 1 heroes animate cleanly using the existing `CharacterAnimator.js` rig with zero glitches.
- **FPS Before vs. After (`?fps=1` `performance.now()` deltas):**
  - Desktop `1366×768`: **Before: `60 FPS`** → **After: `56–58 FPS` Lobby, `60 FPS` live `1v1` & `2v2`**.
  - Mobile Portrait `390×844` & Landscape `844×390`: **Before: `54–60 FPS`** → **After: `60 FPS`**.
  - **Added Poly/Draw Cost:** `+130` to `+160` triangles and `+5` to `+6` draw calls per Batch 1 hero — negligible impact on WebGL performance.

---

## 3. Effort for Remaining Characters
Only **2 visible characters** remain for Batch 2 polish (all other 13 visible characters are now **Match**):
1. **Bald Warrior (`bald_warrior`):** Add `headType: 'warrior'` face texture (3 red claw scars across brow/scalp) + low-poly chin goatee cone + small gold hoop earring torus (~**30–45 min**, `+60` tris).
2. **Ponytail Pro (`ponytail_pro`):** Wire `accessory: 'earring'` gold hoop earring torus (~**15 min**, `+48` tris).
- **Total Remaining Effort:** **~1 hour** for 100% of the 15 visible characters to reach **Match** status.

**Status:** Stopped here as requested. Waiting for your approval before implementing Batch 2 (`bald_warrior` + `ponytail_pro`).
