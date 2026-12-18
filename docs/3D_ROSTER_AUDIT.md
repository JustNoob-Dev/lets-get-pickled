# Let's Get Pickled — 3D Roster Audit (15 Visible Characters)

**Branch:** `feat/3d-roster` *(branched from `feat/art-pack-integration` `3c3b106` because `origin/main` is still at `ba5c2d4` awaiting art-pack PR merge)*  
**Reference:** 2D WebP portraits in `assets/processed/characters/<id>.webp` vs. 3D procedural heroes built by `src/characters/ChibiFactory.js`.

---

## 1. Current `ChibiFactory.js` Capabilities & Budget
- **Base Rig (`CharacterAnimator.js`):** Shared procedural hierarchy (`root` → `shadow`, `footRing`, `rig` → `leftLeg`, `rightLeg`, `shorts/skirt`, `torso`, `belt`, `backPatch`, `collar`, `headGroup`, `leftArm`, `rightArm` → `paddleGroup`).
- **Supported `headType` face textures (256×256 `CanvasTexture`):** `human`, `master`, `skull`, `panther`, `maskara`, `vampire`, `mummy`.
- **Supported `hairStyle`:** `none`, `short`, `side_part`, `spiky`, `ponytail`, `bob`, `tied_back`, `slick_back`.
- **Supported preset `accessory`:** `headband`, `bandana` (with knot + tails + wristbands), `visor`, `master_beard`, `tribal_crown`, `panther_ears`, `skull_horns`, `vampire_ears`, `mummy_wrap`.
- **Base Cost per Hero:** `~24–30` meshes, `~1,800–2,300` triangles, `~22–28` draw calls (`MeshToonMaterial` + 2 small `CanvasTexture`s).

---

## 2. 15-Character Comparison & Mismatch Rating

| # | `id` | Display Name | Rating | Mismatches vs. 2D Portrait (`assets/processed/characters/`) | New Low-Poly Parts Needed | Est. Poly / Draw Calls |
|---|---|---|---|---|---|---|
| 1 | `joshua` | Visor Guy | **Match** | White polo, blue trim, white visor, short brown hair match closely | None | ~1,950 tris / 25 DC |
| 2 | `jazel` | Headband Girl | **Match** | Blue tank, white pleated skirt, blue headband, brown bob match closely | None | ~2,100 tris / 27 DC |
| 3 | `jobert` | Bandana Fighter | **Match** | Black/red fighter outfit, spiky black hair, tied red bandana + knot/tails + red wristbands match closely | None | ~2,180 tris / 29 DC |
| 4 | `teng` | Red Headband | **Match** | Red polo & skirt, brown bob, red headband match closely | None | ~2,100 tris / 27 DC |
| 5 | `gold_headband` | Gold Headband | **Match** | Spiky brown hair, gold headband, gray polo match closely | None | ~2,120 tris / 27 DC |
| 6 | `slick_dark` | Slick Striker | **Match** | `side_part` black hair, black outfit with red trim match closely | None | ~1,920 tris / 24 DC |
| 7 | `kalansay` | Skeleton | **Match** | Skull face, purple headband, twin white horns, white/purple kit match closely | None | ~2,060 tris / 27 DC |
| 8 | `ponytail_pro` | Ponytail Pro | **Close** | Gray tank + ponytail match, but `acc='earring'` is not rendered yet | Small gold hoop earring torus (+48 tris) | ~2,020 tris / 26 DC |
| 9 | `vampire` | Vampire | **Close** | `characters.js` still sets `hairStyle:'side_part', accessory:'none'` instead of `slick_back` + `vampire_ears` | Wire existing `slick_back` + `vampire_ears` in `characters.js` (small fix!) | ~2,140 tris / 29 DC |
| 10 | `mummy` | Mummy | **Close** | `characters.js` still sets `accessory:'visor'` instead of `mummy_wrap` | Wire existing `mummy_wrap` in `characters.js` (small fix!) | ~2,260 tris / 32 DC |
| 11 | `bald_warrior` | Bald Warrior | **Weak** | `headType:'warrior'` falls through to default human face; missing 3 red claw scars, chin goatee, and hoop earring | Warrior face texture (claw scars) + goatee cone + hoop earring (Batch 2) | ~1,980 tris / 26 DC |
| 12 | `lolo` | **Old Master** *(Batch 1)* | **Weak** | Missing wrapped **white turban**, **round glasses**, and fuller white mustache/beard | Wrapped turban dome + band, 2 glasses ring frames, fuller white beard/mustache (+140 tris, +6 DC) | ~2,220 tris / 31 DC |
| 13 | `bantay` | **Werewolf** *(Batch 1)* | **Weak** | Uses generic panther face/ears; missing **3D wolf muzzle snout**, **fluffy cheek tufts**, **tall pointed wolf ears with inner ear**, and glowing yellow wolf eyes/fangs | Wolf muzzle box/nose, pointed wolf ears, cheek tufts, `werewolf` face texture (+160 tris, +6 DC) | ~2,200 tris / 30 DC |
| 14 | `maskara` | **Tribal Mask** *(Batch 1)* | **Weak** | Red/yellow maskara texture doesn't match the **carved blue tribal mask with orange markings**, missing **side ivory horns** and **3-feather red/blue/white crest** + brown hair behind mask | Carved blue `maskara` face texture, 2 side horns, 3-feather crest, brown back hair (+140 tris, +6 DC) | ~2,240 tris / 31 DC |
| 15 | `red_demon` | **Red Demon** *(Batch 1)* | **Weak** | `headType:'demon'` & `accessory:'demon_horns'` are unimplemented — renders as bald red human with no horns, no headband, no fangs | `demon` face texture (fierce brows + sharp fangs + glowing eyes), curved demon horns, red headband (+130 tris, +5 DC) | ~2,150 tris / 29 DC |

---

## 3. Summary
- **7 Match** (`joshua`, `jazel`, `jobert`, `teng`, `gold_headband`, `slick_dark`, `kalansay`)
- **3 Close** (`vampire`, `mummy` — 1-line config fixes; `ponytail_pro` — small earring)
- **5 Weak** — **4 targeted in Batch 1** (`bantay` Werewolf, `red_demon` Red Demon, `maskara` Tribal Mask, `lolo` Old Master) + `bald_warrior` deferred to Batch 2.
- All Batch 1 additions stay under `+160` triangles and `+6` draw calls per hero, preserving 60 FPS mobile performance.
