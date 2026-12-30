export type BiomeId = 'cenote' | 'biolume' | 'obsidian' | 'cryo' | 'neon' | 'void';

/**
 * 60/30/10 Abyss Color Architecture:
 * - 60% Low-Contrast Cool Environment (#0D1117 base, #1A232E fog, #2B3544 walls)
 * - 30% High-Contrast Warm Spirit (#3B4252 cloak, #FF9F1C->#FFF3B0 core, #7CE8FF eyes)
 * - 10% Alert Accents (#FF3B5C lethal hazards, #FFD166 collectibles/rings, #F4F6F8 HUD)
 */
export const PALETTE = {
  abyssBase: 0x0d1117,
  fogUpperChasm: 0x1a232e,    // 0m - 500m
  fogBiolumeZone: 0x0e383c,   // 500m - 1000m
  fogMoltenCore: 0x241623,    // 1000m+
  rockWall: 0x2b3544,
  obstacleBody: 0x252e3c,
  cloakCharcoal: 0x3b4252,
  emberAmber: 0xff9f1c,
  flameWhiteGold: 0xfff3b0,
  spectralCyan: 0x7ce8ff,
  emberCrimson: 0xff3b5c,
  warmGold: 0xffd166,
} as const;

export interface BiomeTheme {
  id: BiomeId;
  name: string;
  subtitle: string;
  accentHex: string;
  skyColor: number;
  fogColor: number;
  wallBaseColor: number;
  wallAccentColor: number;
  wallEmissive: number;
  obstacleColor: number;
  obstacleEmissive: number;
  hazardColor: number;
  safeRingColor: number;
  waterSurfaceColor: number;
  waterDeepColor: number;
  waterGlowColor: number;
  rimFloorColor: number;
  lightColor: number;
}

export const BIOME_THEMES: Record<BiomeId, BiomeTheme> = {
  cenote: {
    id: 'cenote',
    name: 'Sunlit Cenote',
    subtitle: 'Upper Chasm Sinkhole',
    accentHex: '#7CE8FF',
    skyColor: PALETTE.abyssBase,
    fogColor: PALETTE.fogUpperChasm,
    wallBaseColor: PALETTE.rockWall,
    wallAccentColor: 0x4b5c73,
    wallEmissive: 0x0b111a,
    obstacleColor: PALETTE.obstacleBody,
    obstacleEmissive: 0x0c131d,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: PALETTE.warmGold,
    waterSurfaceColor: 0x2dd4bf,
    waterDeepColor: 0x0b2936,
    waterGlowColor: PALETTE.spectralCyan,
    rimFloorColor: PALETTE.rockWall,
    lightColor: 0xcbd5e1,
  },
  biolume: {
    id: 'biolume',
    name: 'Biolume Trench',
    subtitle: 'Spectral Spore Cavern',
    accentHex: '#7CE8FF',
    skyColor: PALETTE.abyssBase,
    fogColor: PALETTE.fogBiolumeZone,
    wallBaseColor: PALETTE.rockWall,
    wallAccentColor: 0x3b6e78,
    wallEmissive: 0x091922,
    obstacleColor: PALETTE.obstacleBody,
    obstacleEmissive: 0x0c1824,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: PALETTE.warmGold,
    waterSurfaceColor: 0x22d3ee,
    waterDeepColor: 0x092433,
    waterGlowColor: PALETTE.spectralCyan,
    rimFloorColor: PALETTE.rockWall,
    lightColor: 0xbfefff,
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Forge',
    subtitle: 'Molten Basalt Shaft',
    accentHex: '#FFD166',
    skyColor: PALETTE.abyssBase,
    fogColor: PALETTE.fogUpperChasm,
    wallBaseColor: PALETTE.rockWall,
    wallAccentColor: 0x4f4352,
    wallEmissive: 0x131018,
    obstacleColor: PALETTE.obstacleBody,
    obstacleEmissive: 0x14121b,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: PALETTE.warmGold,
    waterSurfaceColor: 0x2dd4bf,
    waterDeepColor: 0x0d2b3b,
    waterGlowColor: PALETTE.spectralCyan,
    rimFloorColor: PALETTE.rockWall,
    lightColor: 0xdbe2ef,
  },
  cryo: {
    id: 'cryo',
    name: 'Cryo Spire',
    subtitle: 'Glacial Storm Chasm',
    accentHex: '#7CE8FF',
    skyColor: PALETTE.abyssBase,
    fogColor: PALETTE.fogBiolumeZone,
    wallBaseColor: PALETTE.rockWall,
    wallAccentColor: 0x526b84,
    wallEmissive: 0x0d1724,
    obstacleColor: PALETTE.obstacleBody,
    obstacleEmissive: 0x0e1a29,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: PALETTE.warmGold,
    waterSurfaceColor: 0x38bdf8,
    waterDeepColor: 0x0a2538,
    waterGlowColor: PALETTE.spectralCyan,
    rimFloorColor: PALETTE.rockWall,
    lightColor: 0xd8eefc,
  },
  neon: {
    id: 'neon',
    name: 'Neon Conduit',
    subtitle: 'Deep Abyssal Reactor',
    accentHex: '#FFD166',
    skyColor: PALETTE.abyssBase,
    fogColor: PALETTE.fogMoltenCore,
    wallBaseColor: PALETTE.rockWall,
    wallAccentColor: 0x4c4161,
    wallEmissive: 0x120f1c,
    obstacleColor: PALETTE.obstacleBody,
    obstacleEmissive: 0x141020,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: PALETTE.warmGold,
    waterSurfaceColor: 0x22d3ee,
    waterDeepColor: 0x0d223b,
    waterGlowColor: PALETTE.spectralCyan,
    rimFloorColor: PALETTE.rockWall,
    lightColor: 0xd8d2e8,
  },
  void: {
    id: 'void',
    name: 'Void Sanctuary',
    subtitle: 'Molten Core Citadel',
    accentHex: '#FFD166',
    skyColor: PALETTE.abyssBase,
    fogColor: PALETTE.fogMoltenCore,
    wallBaseColor: PALETTE.rockWall,
    wallAccentColor: 0x544557,
    wallEmissive: 0x140e1a,
    obstacleColor: PALETTE.obstacleBody,
    obstacleEmissive: 0x150f1e,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: PALETTE.warmGold,
    waterSurfaceColor: 0x38bdf8,
    waterDeepColor: 0x0e1d36,
    waterGlowColor: PALETTE.warmGold,
    rimFloorColor: PALETTE.rockWall,
    lightColor: 0xe2d9e6,
  },
};

export const BIOME_ORDER: BiomeId[] = [
  'cenote',
  'biolume',
  'obsidian',
  'cryo',
  'neon',
  'void',
];
