export type BiomeId = 'cenote' | 'biolume' | 'obsidian' | 'cryo' | 'neon' | 'void';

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
    subtitle: 'Mossy Limestone Sinkhole',
    accentHex: '#34d399',
    skyColor: 0x072426,
    fogColor: 0x0a2e30,
    wallBaseColor: 0x1e4035,
    wallAccentColor: 0x34d399,
    wallEmissive: 0x063022,
    obstacleColor: 0x2d4f41,
    obstacleEmissive: 0x0b291e,
    hazardColor: 0x10b981,
    waterSurfaceColor: 0x2dd4bf,
    waterDeepColor: 0x042f2e,
    waterGlowColor: 0x5eead4,
    rimFloorColor: 0x1f352d,
    lightColor: 0xa7f3d0,
  },
  biolume: {
    id: 'biolume',
    name: 'Biolume Trench',
    subtitle: 'Deep Abyssal Coral Cavern',
    accentHex: '#38bdf8',
    skyColor: 0x040b24,
    fogColor: 0x071336,
    wallBaseColor: 0x102048,
    wallAccentColor: 0x38bdf8,
    wallEmissive: 0x081a42,
    obstacleColor: 0x172b5c,
    obstacleEmissive: 0x0b2859,
    hazardColor: 0x22d3ee,
    waterSurfaceColor: 0x38bdf8,
    waterDeepColor: 0x082f49,
    waterGlowColor: 0x7dd3fc,
    rimFloorColor: 0x111c3d,
    lightColor: 0x7dd3fc,
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Forge',
    subtitle: 'Volcanic Magma Shaft',
    accentHex: '#fb923c',
    skyColor: 0x1a0805,
    fogColor: 0x290c06,
    wallBaseColor: 0x261514,
    wallAccentColor: 0xf97316,
    wallEmissive: 0x3b1206,
    obstacleColor: 0x2b1d1c,
    obstacleEmissive: 0x431407,
    hazardColor: 0xfb923c,
    waterSurfaceColor: 0x2dd4bf,
    waterDeepColor: 0x0c4a6e,
    waterGlowColor: 0x67e8f9,
    rimFloorColor: 0x291716,
    lightColor: 0xfdba74,
  },
  cryo: {
    id: 'cryo',
    name: 'Cryo Spire',
    subtitle: 'Glacial Ice Chasm',
    accentHex: '#67e8f9',
    skyColor: 0x081c2e,
    fogColor: 0x0e2a42,
    wallBaseColor: 0x1e4363,
    wallAccentColor: 0xa5f3fc,
    wallEmissive: 0x0d2b45,
    obstacleColor: 0x2c5a7d,
    obstacleEmissive: 0x164e63,
    hazardColor: 0x67e8f9,
    waterSurfaceColor: 0x06b6d4,
    waterDeepColor: 0x083344,
    waterGlowColor: 0xa5f3fc,
    rimFloorColor: 0x1a3852,
    lightColor: 0xcffafe,
  },
  neon: {
    id: 'neon',
    name: 'Neon Conduit',
    subtitle: 'Sunken Cyber-Reactor',
    accentHex: '#e879f9',
    skyColor: 0x120524,
    fogColor: 0x1a0833,
    wallBaseColor: 0x1b1038,
    wallAccentColor: 0xe879f9,
    wallEmissive: 0x280c4a,
    obstacleColor: 0x231645,
    obstacleEmissive: 0x3b0764,
    hazardColor: 0xf472b6,
    waterSurfaceColor: 0x22d3ee,
    waterDeepColor: 0x0e2b4d,
    waterGlowColor: 0x67e8f9,
    rimFloorColor: 0x1a1033,
    lightColor: 0xf0abfc,
  },
  void: {
    id: 'void',
    name: 'Void Sanctuary',
    subtitle: 'Ancient Abyssal Citadel',
    accentHex: '#facc15',
    skyColor: 0x0a0514,
    fogColor: 0x120821,
    wallBaseColor: 0x1c132e,
    wallAccentColor: 0xfacc15,
    wallEmissive: 0x1e1136,
    obstacleColor: 0x231938,
    obstacleEmissive: 0x2e1065,
    hazardColor: 0xfbbf24,
    waterSurfaceColor: 0x38bdf8,
    waterDeepColor: 0x0c1b42,
    waterGlowColor: 0xfde047,
    rimFloorColor: 0x181129,
    lightColor: 0xfef08a,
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
