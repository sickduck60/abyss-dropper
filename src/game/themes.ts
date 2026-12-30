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
    accentHex: '#34D399',
    skyColor: 0x091d36,
    fogColor: 0x0e345c,
    wallBaseColor: 0x164e63,
    wallAccentColor: 0x34d399,
    wallEmissive: 0x0b323f,
    obstacleColor: 0x0f766e,
    obstacleEmissive: 0x0a4a45,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: 0xfde047,
    waterSurfaceColor: 0x2dd4bf,
    waterDeepColor: 0x0b2936,
    waterGlowColor: PALETTE.spectralCyan,
    rimFloorColor: 0x155e75,
    lightColor: 0xa5f3fc,
  },
  biolume: {
    id: 'biolume',
    name: 'Biolume Trench',
    subtitle: 'Spectral Spore Cavern',
    accentHex: '#22D3EE',
    skyColor: 0x081333,
    fogColor: 0x112a5e,
    wallBaseColor: 0x1e2968,
    wallAccentColor: 0x22d3ee,
    wallEmissive: 0x121e54,
    obstacleColor: 0x1d4ed8,
    obstacleEmissive: 0x14338f,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: 0x67e8f9,
    waterSurfaceColor: 0x22d3ee,
    waterDeepColor: 0x092433,
    waterGlowColor: PALETTE.spectralCyan,
    rimFloorColor: 0x1e3a8a,
    lightColor: 0xbfefff,
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Forge',
    subtitle: 'Molten Basalt Shaft',
    accentHex: '#FB923C',
    skyColor: 0x1b0b18,
    fogColor: 0x3a1426,
    wallBaseColor: 0x3b182a,
    wallAccentColor: 0xfb923c,
    wallEmissive: 0x2b101c,
    obstacleColor: 0x7c2d12,
    obstacleEmissive: 0x431407,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: 0xfde047,
    waterSurfaceColor: 0x2dd4bf,
    waterDeepColor: 0x0d2b3b,
    waterGlowColor: PALETTE.spectralCyan,
    rimFloorColor: 0x4a1d32,
    lightColor: 0xfed7aa,
  },
  cryo: {
    id: 'cryo',
    name: 'Cryo Spire',
    subtitle: 'Glacial Storm Chasm',
    accentHex: '#7DD3FC',
    skyColor: 0x081e3b,
    fogColor: 0x164675,
    wallBaseColor: 0x1b4573,
    wallAccentColor: 0x7dd3fc,
    wallEmissive: 0x0f3057,
    obstacleColor: 0x0284c7,
    obstacleEmissive: 0x075985,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: 0xfef08a,
    waterSurfaceColor: 0x38bdf8,
    waterDeepColor: 0x0a2538,
    waterGlowColor: PALETTE.spectralCyan,
    rimFloorColor: 0x1e40af,
    lightColor: 0xe0f2fe,
  },
  neon: {
    id: 'neon',
    name: 'Neon Conduit',
    subtitle: 'Deep Abyssal Reactor',
    accentHex: '#E879F9',
    skyColor: 0x14082c,
    fogColor: 0x2b1259,
    wallBaseColor: 0x2e1065,
    wallAccentColor: 0xe879f9,
    wallEmissive: 0x220c4f,
    obstacleColor: 0x6d28d9,
    obstacleEmissive: 0x4c1d95,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: 0x22d3ee,
    waterSurfaceColor: 0x22d3ee,
    waterDeepColor: 0x0d223b,
    waterGlowColor: PALETTE.spectralCyan,
    rimFloorColor: 0x4c1d95,
    lightColor: 0xf0abfc,
  },
  void: {
    id: 'void',
    name: 'Void Sanctuary',
    subtitle: 'Molten Core Citadel',
    accentHex: '#FBBF24',
    skyColor: 0x160924,
    fogColor: 0x36133d,
    wallBaseColor: 0x3b124d,
    wallAccentColor: 0xfbbf24,
    wallEmissive: 0x290b38,
    obstacleColor: 0x7e22ce,
    obstacleEmissive: 0x581c87,
    hazardColor: PALETTE.emberCrimson,
    safeRingColor: 0xfde047,
    waterSurfaceColor: 0x38bdf8,
    waterDeepColor: 0x1e0936,
    waterGlowColor: PALETTE.warmGold,
    rimFloorColor: 0x4c1d95,
    lightColor: 0xfde68a,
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
