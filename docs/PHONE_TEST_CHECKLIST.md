# Let's Get Pickled — Real Phone Verification Checklist

**Test URL (after merge or local LAN IP):** `https://justnoob-dev.github.io/lets-get-pickled/?fps=1`  
**Recommended Test Devices:** 1 mid-range Android (Chrome) + 1 iOS iPhone (Safari), testing both Portrait (`390×844`) and Landscape (`844×390`).

| # | Area | Test Steps | Expected Result | Pass / Fail | Notes |
|---|---|---|---|---|---|
| 1 | **Fresh Storage Onboarding** | Open in a Private/Incognito tab (`localStorage` empty), load `/?fps=1`, tap **PLAY** on Title Screen | 4-step **Quick Guide** opens automatically, defaults to **Touch** mode, can step through or tap **SKIP**, and does not reappear after reload | [ ] Pass / [ ] Fail | |
| 2 | **Title Screen & Audio Unlock** | Tap **Settings** gear on Title Screen, close it, then tap **PLAY** | Settings opens cleanly on top of Title Screen; tap sound plays (Web Audio unlocked on first gesture); transitions smoothly to Lobby | [ ] Pass / [ ] Fail | |
| 3 | **Lobby Layout (Portrait & Landscape)** | Rotate phone between Portrait and Landscape in Lobby | Zero horizontal scroll/overflow; centered **Let's Get Pickled** logo, profile pill, coins, trophies, play buttons, and 6-tab bottom nav all visible and tappable (`>= 44px`) | [ ] Pass / [ ] Fail | |
| 4 | **Character Select (15 Visible + Lock)** | Tap **CHANGE CHARACTER** or **LOCKER**; verify 15 characters (`Gray Visor` hidden); tap CPU's locked character | All 15 portraits load crisp with zero broken images; locked CPU character shows `TAKEN` + padlock and toast when tapped | [ ] Pass / [ ] Fail | |
| 5 | **9-Aura Shop & Locker** | Open **SHOP → Auras** and **LOCKER → AURA**; tap an owned aura (`Electric Blue` / `Wind`) and a locked aura (`Inferno 150 C`) | All 9 circular/cropped aura icons render cleanly; rarity pills (`Common`/`Rare`/`Epic`/`Legendary`), green `EQUIPPED`, and dashed grey locked rows display cleanly | [ ] Pass / [ ] Fail | |
| 6 | **1v1 Match & Touch Controls** | Start **1v1 Quick Play**; drag virtual left joystick; test **TAP DINK**, **HOLD DRIVE** (release on gold sweet spot), **LOB**, **DASH**, and **ULTI** (at 100%) | Responsive movement, smooth lunge/stamina drain, distinct dink/drive/lob/ulti arcs, 3D heroes animate cleanly | [ ] Pass / [ ] Fail | |
| 7 | **2v2 Doubles in Landscape (`?fps=1`)** | Rotate to Landscape, start **2v2 DOUBLES**, play a full rally with all 4 3D heroes | Wooden scoreboard aligned inside planks; `#fps-debug-badge` stays smooth (~50–60 FPS); pooled impact/trail/dust/confetti FX cause no stutter | [ ] Pass / [ ] Fail | |
| 8 | **Pause & Tab-Switch Auto-Pause** | During an active rally, tap **Pause** → **RESUME**; then switch browser tabs or lock phone and return | Active match automatically pauses on tab switch / backgrounding; resuming continues cleanly with zero stuck ball or leaked timers | [ ] Pass / [ ] Fail | |
| 9 | **Match Result & Persistence** | Complete a match through `#gameover-overlay`; reload the page | Ribbon title, 3-star rating, trophy/medal, fiesta confetti (on win), and smooth coin count-up display; coins, XP, character, and aura persist after reload | [ ] Pass / [ ] Fail | |
| 10 | **Zero Errors / 404s** | Check remote DevTools (or Safari Web Inspector) during the full session | `0` console errors, `0` failed/404 network requests, self-hosted `fredoka-latin.woff2` loads cleanly | [ ] Pass / [ ] Fail | |
