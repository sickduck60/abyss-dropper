# ABYSS DROPPER

A 3D vertical dropper arcade game built with **Three.js + TypeScript + Vite** for **YouTube Playables** and web browsers.

**Play Live on GitHub Pages:** https://sickduck60.github.io/abyss-dropper/

---

## Gameplay & Features

- **Hooded Ember-Spirit & Fragile Core**: Dive as a small hooded spirit wearing a billowing charcoal cloak (`#3B4252`) with pale spectral cyan eyes (`#7CE8FF`) and a pulsing ember core (`#FF9F1C` → `#FFF3B0`) that heats up with speed and combo multipliers.
- **6 Handcrafted Themed Levels + Water Landing Pools**:
  1. **Sunlit Cenote** (`420m`) — Upper Chasm Sinkhole
  2. **Biolume Trench** (`560m`) — Spectral Spore Cavern
  3. **Obsidian Forge** (`700m`) — Molten Basalt Shaft
  4. **Cryo Spire** (`840m`) — Glacial Storm Chasm (Twin Pools)
  5. **Neon Conduit** (`980m`) — Deep Abyssal Reactor
  6. **Void Sanctuary** (`1150m`) — Molten Core Citadel
- **Endless Abyss Mode**: Infinite procedural vertical descent with Aqua Checkpoint Rings every `350m` and dynamic depth fog shifting (`0–500m` Cold Storm Blue `#1A232E` → `500–1000m` Deep Teal `#0E383C` → `1000m+` Charcoal-Violet `#241623`).
- **3-Tier Spirit-Wisp Pears**:
  - **Standard (`1x`, Warm Gold `#FFD166`)** — Guiding paths
  - **Ember-Core (`5x`, Amber-Orange `#FF9F1C`)** — Risky near-hazard placements
  - **Crystal (`25x`, Spectral Cyan `#7CE8FF`)** — Rare precision & checkpoint rewards
- **Minimal Vertical HUD & Diegetic Juice**: Left-side vertical depth rail, color-shifting speedometer, shield hearts, bottom-edge `! ▼` hazard warning indicators, landing zone reticle focus, elastic overshoot score pops, combo heat shake (`x2`–`x10`), near-miss stretch callouts (`CLOSE!`, `WHOOSH!`, `PERFECT!`), and micro-freeze hitstop with directional camera shake.
- **Progression & Customization**: Vertical scrolling **Descent Map**, **Dive Rig** upgrades (`Hydro-Fins`, `Abyss Shield`, `Pear Magnet`, `Aero-Brake`), unlockable **Spirit Skins**, and collapsible **Daily Missions**.

## Controls

- **Desktop**: `WASD` / `Arrow Keys` to steer laterally, `Space` / `Shift` to hold **Aero-Brake** (spreads cloak to slow fall)
- **Mobile / Touch**: Touch-drag anywhere to steer with the virtual thumbstick, hold **BRAKE** button to slow fall

## YouTube Playables SDK Integration

- `ytgame.game.firstFrameReady()`, `gameReady()`, `loadData()` before `saveData()`
- `ytgame.engagement.sendScore()`
- `ytgame.system` audio & pause/resume lifecycle
- Natural-break interstitials (`requestInterstitialAd`) & opt-in rewarded ads (`requestRewardedAd`) with a built-in Local Ad Simulator when `ytgame.IN_PLAYABLES_ENV` is false
- Zero external runtime font, image, or audio network calls (self-hosted `@fontsource` fonts + procedural Three.js textures + Web Audio synthesizer)

## Commands

```bash
npm install      # Install dependencies
npm run dev      # Start local Vite dev server with Local Ad Simulator
npm run build    # Type-check (tsc --noEmit) and build production bundle into dist/
npm run package  # Build and package abyss-dropper-playable.zip for YouTube Playables
```

## License

Copyright © 2026 sickduck60. **All Rights Reserved.** See [LICENSE](./LICENSE).
