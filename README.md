# ABYSS DROPPER — YouTube Playables 3D Arcade

A 3D vertical dropper arcade game built with **Three.js + TypeScript + Vite**, integrated with the **YouTube Playables SDK (`ytgame`)** and packager workflow.

## Features

- **6 Handcrafted Themed Levels**:
  1. **Sunlit Cenote** (`420m`) — Mossy limestone sinkhole & emerald cenote pool
  2. **Biolume Trench** (`560m`) — Glowing coral chasm & twin-hole portals
  3. **Obsidian Forge** (`700m`) — Volcanic magma rotors & geothermal pool
  4. **Cryo Spire** (`840m`) — Glacial shutters & twin meltwater pools
  5. **Neon Conduit** (`980m`) — Sunken cyber-reactor lasers & coolant basin
  6. **Void Sanctuary** (`1150m`) — Ancient abyssal citadel gauntlet
- **Water Landing Pools**: Animated caustic water pools at the bottom of each level with splash particles, buoyant deceleration, and water splash synthesis.
- **Endless Abyss Mode**: Infinite procedural descent cycling through all 6 biomes every `350m` with Aqua Checkpoint Rings, escalating fall speed, and near-miss combo multipliers.
- **Dive Gear & Upgrades**: Spend collected Abyss Pearls on **Hydro-Fins**, **Abyss Shield**, **Pearl Magnet**, and **Aero-Brake**.
- **YouTube Playables SDK Integration**:
  - `ytgame.game.firstFrameReady()`, `gameReady()`, `loadData()`, `saveData()`
  - `ytgame.engagement.sendScore()`
  - `ytgame.system` audio & pause/resume handlers
  - Natural-break interstitials (`requestInterstitialAd`) and opt-in rewarded ads (`requestRewardedAd`) with a local simulator when `ytgame.IN_PLAYABLES_ENV` is false.
  - Zero external runtime asset/font network calls.

## Commands

- `npm run dev` — Start local Vite dev server with the built-in Local Ad Simulator
- `npm run build` — Type-check (`tsc --noEmit`) and build production bundle into `dist/`
- `npm run package` — Build and package `abyss-dropper-playable.zip` with `index.html` at the zip root
