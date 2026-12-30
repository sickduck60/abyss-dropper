import { BiomeId } from './themes';

export const SHAFT_RADIUS = 13.5;

export type ObstacleBlueprint =
  | {
      kind: 'ring';
      y: number;
      holeX: number;
      holeZ: number;
      holeRadius: number;
      thickness?: number;
      rotSpeed?: number;
    }
  | {
      kind: 'twinHole';
      y: number;
      hole1: { x: number; z: number; r: number };
      hole2: { x: number; z: number; r: number };
      thickness?: number;
      rotSpeed?: number;
    }
  | {
      kind: 'beam';
      y: number;
      width: number;
      thickness?: number;
      angle: number;
      rotSpeed?: number;
      cross?: boolean;
    }
  | {
      kind: 'block';
      y: number;
      x: number;
      z: number;
      radius: number;
      height?: number;
      oscX?: number;
      oscZ?: number;
      oscSpeed?: number;
      phase?: number;
    }
  | {
      kind: 'gate';
      y: number;
      gapWidth: number;
      angle: number;
      thickness?: number;
      oscAmp?: number;
      oscSpeed?: number;
      rotSpeed?: number;
    };

export type PearTier = 'standard' | 'ember' | 'crystal';

export interface PearlLine {
  y: number;
  x: number;
  z: number;
  count?: number;
  stepY?: number;
  tier?: PearTier;
  arcAngle?: number;
  arcRadius?: number;
}

export interface WaterPoolSpec {
  x: number;
  z: number;
  radius: number;
  secondary?: { x: number; z: number; radius: number };
}

export interface LevelDefinition {
  id: number;
  biome: BiomeId;
  title: string;
  depth: number;
  baseSpeed: number;
  maxSpeed: number;
  pool: WaterPoolSpec;
  obstacles: ObstacleBlueprint[];
  pearls: PearlLine[];
}

export const HANDCRAFTED_LEVELS: LevelDefinition[] = [
  // LEVEL 1: Sunlit Cenote (420m) - Welcoming, lush, clear sightlines
  {
    id: 1,
    biome: 'cenote',
    title: 'Sunlit Cenote',
    depth: 420,
    baseSpeed: 28,
    maxSpeed: 40,
    pool: { x: 0, z: 0, radius: 6.2 },
    obstacles: [
      { kind: 'ring', y: 360, holeX: 0, holeZ: 0, holeRadius: 5.4, thickness: 2.2 },
      { kind: 'ring', y: 310, holeX: 3.5, holeZ: 1.5, holeRadius: 4.9, thickness: 2.2 },
      { kind: 'block', y: 265, x: -3.2, z: -2.0, radius: 2.6, height: 3.5 },
      { kind: 'block', y: 265, x: 4.0, z: 3.0, radius: 2.4, height: 3.5 },
      { kind: 'ring', y: 215, holeX: -3.8, holeZ: -2.5, holeRadius: 4.6, thickness: 2.4 },
      { kind: 'beam', y: 165, width: 2.2, angle: 0.4, rotSpeed: 0.55 },
      { kind: 'ring', y: 118, holeX: 2.8, holeZ: -3.2, holeRadius: 4.3, thickness: 2.4 },
      { kind: 'gate', y: 74, gapWidth: 7.4, angle: 0.2, oscAmp: 1.8, oscSpeed: 1.2 },
      { kind: 'ring', y: 36, holeX: 0, holeZ: 0, holeRadius: 5.8, thickness: 2.0 },
    ],
    pearls: [
      { y: 385, x: 0, z: 0, count: 4, stepY: 6 },
      { y: 332, x: 3.5, z: 1.5, count: 4, stepY: 5.5 },
      { y: 238, x: -3.8, z: -2.5, count: 4, stepY: 5.5 },
      { y: 140, x: 2.8, z: -3.2, count: 4, stepY: 5.5 },
      { y: 52, x: 0, z: 0, count: 5, stepY: 5 },
    ],
  },

  // LEVEL 2: Biolume Trench (560m) - Twin-hole choices & glowing spores
  {
    id: 2,
    biome: 'biolume',
    title: 'Biolume Trench',
    depth: 560,
    baseSpeed: 31,
    maxSpeed: 45,
    pool: { x: 2.4, z: -1.8, radius: 5.4 },
    obstacles: [
      { kind: 'ring', y: 500, holeX: -2.5, holeZ: 2.5, holeRadius: 4.8, thickness: 2.2 },
      { kind: 'block', y: 452, x: 0, z: 0, radius: 3.2, height: 4.0, oscX: 4.5, oscSpeed: 1.3 },
      {
        kind: 'twinHole',
        y: 402,
        hole1: { x: -4.8, z: 0, r: 4.1 },
        hole2: { x: 5.2, z: 0, r: 3.1 },
        thickness: 2.4,
      },
      { kind: 'beam', y: 350, width: 2.1, angle: 0, rotSpeed: -0.75 },
      { kind: 'block', y: 300, x: -4.2, z: 3.6, radius: 2.7, oscZ: 3.2, oscSpeed: 1.5 },
      { kind: 'block', y: 300, x: 4.2, z: -3.6, radius: 2.7, oscZ: -3.2, oscSpeed: 1.5 },
      { kind: 'ring', y: 245, holeX: 4.2, holeZ: 3.2, holeRadius: 4.2, thickness: 2.4 },
      { kind: 'gate', y: 192, gapWidth: 6.4, angle: 1.1, oscAmp: 2.6, oscSpeed: 1.5 },
      { kind: 'beam', y: 140, width: 2.0, angle: 0.7, rotSpeed: 0.85, cross: true },
      { kind: 'ring', y: 86, holeX: -3.0, holeZ: -3.0, holeRadius: 4.3, thickness: 2.4 },
      { kind: 'ring', y: 38, holeX: 2.4, holeZ: -1.8, holeRadius: 5.0, thickness: 2.2 },
    ],
    pearls: [
      { y: 520, x: -2.5, z: 2.5, count: 4, stepY: 5 },
      { y: 422, x: 5.2, z: 0, count: 4, stepY: 4.5, tier: 'ember' }, // Risky smaller hole -> 5x Ember-Core Pears!
      { y: 356, x: 0, z: 6.8, count: 1, tier: 'crystal' },            // Rare 25x Crystal Pear near outer beam edge
      { y: 266, x: 4.2, z: 3.2, count: 4, stepY: 5 },
      { y: 108, x: -3.0, z: -3.0, count: 4, stepY: 5 },
      { y: 56, x: 2.4, z: -1.8, count: 4, stepY: 4.5 },
    ],
  },

  // LEVEL 3: Obsidian Forge (700m) - Spinning rotors & geothermal pools
  {
    id: 3,
    biome: 'obsidian',
    title: 'Obsidian Forge',
    depth: 700,
    baseSpeed: 34,
    maxSpeed: 49,
    pool: { x: -3.2, z: 2.6, radius: 4.8 },
    obstacles: [
      { kind: 'ring', y: 635, holeX: 3.8, holeZ: -2.0, holeRadius: 4.3, thickness: 2.4 },
      { kind: 'beam', y: 582, width: 2.3, angle: 0, rotSpeed: 1.05, cross: true },
      { kind: 'gate', y: 528, gapWidth: 6.0, angle: 0.4, oscAmp: 2.8, oscSpeed: 1.7 },
      { kind: 'block', y: 476, x: 0, z: 0, radius: 3.4, height: 4.2, oscX: 5.2, oscZ: 2.2, oscSpeed: 1.6 },
      { kind: 'ring', y: 422, holeX: -4.5, holeZ: 3.2, holeRadius: 3.9, thickness: 2.6 },
      { kind: 'beam', y: 368, width: 2.4, angle: 1.2, rotSpeed: -1.15 },
      {
        kind: 'twinHole',
        y: 314,
        hole1: { x: -4.5, z: -3.5, r: 3.6 },
        hole2: { x: 4.8, z: 3.2, r: 3.2 },
        thickness: 2.6,
      },
      { kind: 'block', y: 260, x: -3.6, z: 0, radius: 2.6, oscZ: 4.8, oscSpeed: 1.8 },
      { kind: 'block', y: 260, x: 3.6, z: 0, radius: 2.6, oscZ: -4.8, oscSpeed: 1.8 },
      { kind: 'ring', y: 205, holeX: 4.2, holeZ: -4.0, holeRadius: 3.8, thickness: 2.6 },
      { kind: 'gate', y: 150, gapWidth: 5.6, angle: -0.6, rotSpeed: 0.55 },
      { kind: 'beam', y: 96, width: 2.2, angle: 0.3, rotSpeed: 1.15, cross: true },
      { kind: 'ring', y: 44, holeX: -3.2, holeZ: 2.6, holeRadius: 4.6, thickness: 2.2 },
    ],
    pearls: [
      { y: 655, x: 3.8, z: -2.0, count: 4, stepY: 5 },
      { y: 444, x: -4.5, z: 3.2, count: 4, stepY: 5 },
      { y: 334, x: 4.8, z: 3.2, count: 4, stepY: 4.5, tier: 'ember' },
      { y: 226, x: 4.2, z: -4.0, count: 4, stepY: 5 },
      { y: 158, x: 0, z: -7.0, count: 1, tier: 'crystal' },
      { y: 64, x: -3.2, z: 2.6, count: 5, stepY: 4.5 },
    ],
  },

  // LEVEL 4: Cryo Spire (840m) - Twin pools + fast glacial shutters
  {
    id: 4,
    biome: 'cryo',
    title: 'Cryo Spire',
    depth: 840,
    baseSpeed: 37,
    maxSpeed: 53,
    pool: { x: -4.6, z: 0, radius: 4.1, secondary: { x: 4.6, z: 0, radius: 4.1 } },
    obstacles: [
      { kind: 'ring', y: 775, holeX: 0, holeZ: 4.4, holeRadius: 4.0, thickness: 2.4 },
      { kind: 'gate', y: 720, gapWidth: 5.8, angle: 0, oscAmp: 3.2, oscSpeed: 1.9 },
      { kind: 'block', y: 666, x: -4.0, z: -2.5, radius: 2.8, height: 5.0 },
      { kind: 'block', y: 666, x: 4.0, z: 2.5, radius: 2.8, height: 5.0 },
      { kind: 'block', y: 666, x: 0, z: 0, radius: 2.5, height: 5.0, oscX: 3.8, oscSpeed: 1.7 },
      { kind: 'ring', y: 610, holeX: 4.6, holeZ: -3.2, holeRadius: 3.7, thickness: 2.6 },
      { kind: 'beam', y: 554, width: 2.3, angle: 0.5, rotSpeed: 1.3, cross: true },
      { kind: 'ring', y: 498, holeX: -4.6, holeZ: 3.2, holeRadius: 3.6, thickness: 2.6 },
      { kind: 'gate', y: 440, gapWidth: 5.4, angle: 1.57, oscAmp: 3.4, oscSpeed: 2.0 },
      {
        kind: 'twinHole',
        y: 382,
        hole1: { x: -4.8, z: -2.2, r: 3.4 },
        hole2: { x: 4.8, z: 2.2, r: 3.4 },
        thickness: 2.5,
        rotSpeed: 0.32,
      },
      { kind: 'beam', y: 325, width: 2.4, angle: 0, rotSpeed: -1.45 },
      { kind: 'block', y: 268, x: 0, z: -4.0, radius: 3.0, oscZ: 5.2, oscSpeed: 2.1 },
      { kind: 'ring', y: 212, holeX: 0, holeZ: 0, holeRadius: 3.6, thickness: 2.6 },
      { kind: 'gate', y: 156, gapWidth: 5.2, angle: 0.8, rotSpeed: -0.75 },
      { kind: 'beam', y: 100, width: 2.1, angle: 0, rotSpeed: 1.2, cross: true },
      { kind: 'block', y: 45, x: 0, z: 0, radius: 3.4, height: 4.5 }, // Central ice spire splitting the twin pools!
    ],
    pearls: [
      { y: 795, x: 0, z: 4.4, count: 4, stepY: 5 },
      { y: 632, x: 4.6, z: -3.2, count: 4, stepY: 5 },
      { y: 520, x: -4.6, z: 3.2, count: 4, stepY: 5, tier: 'ember' },
      { y: 335, x: 5.8, z: 0, count: 1, tier: 'crystal' },
      { y: 235, x: 0, z: 0, count: 5, stepY: 4.5 },
      { y: 70, x: -4.6, z: 0, count: 5, stepY: 5 },
      { y: 70, x: 4.6, z: 0, count: 5, stepY: 5 },
    ],
  },

  // LEVEL 5: Neon Conduit (980m) - Rotating cyber gates & tight rings
  {
    id: 5,
    biome: 'neon',
    title: 'Neon Conduit',
    depth: 980,
    baseSpeed: 40,
    maxSpeed: 57,
    pool: { x: 0, z: 4.2, radius: 4.0 },
    obstacles: [
      { kind: 'ring', y: 912, holeX: 4.2, holeZ: 0, holeRadius: 3.7, thickness: 2.5 },
      { kind: 'beam', y: 856, width: 2.3, angle: 0, rotSpeed: 1.5, cross: true },
      { kind: 'gate', y: 800, gapWidth: 5.2, angle: 0.2, rotSpeed: 0.9 },
      { kind: 'ring', y: 742, holeX: -4.5, holeZ: -3.5, holeRadius: 3.5, thickness: 2.6 },
      { kind: 'block', y: 684, x: -4.2, z: 0, radius: 2.9, oscX: 3.4, oscSpeed: 2.2 },
      { kind: 'block', y: 684, x: 4.2, z: 0, radius: 2.9, oscX: -3.4, oscSpeed: 2.2 },
      {
        kind: 'twinHole',
        y: 626,
        hole1: { x: 0, z: -5.2, r: 3.3 },
        hole2: { x: 0, z: 5.2, r: 3.1 },
        thickness: 2.5,
        rotSpeed: -0.45,
      },
      { kind: 'beam', y: 568, width: 2.4, angle: 0.8, rotSpeed: -1.65, cross: true },
      { kind: 'ring', y: 510, holeX: 4.8, holeZ: 3.8, holeRadius: 3.4, thickness: 2.6 },
      { kind: 'gate', y: 452, gapWidth: 5.0, angle: 1.2, oscAmp: 3.6, oscSpeed: 2.3 },
      { kind: 'block', y: 394, x: 0, z: 0, radius: 3.6, oscX: 5.5, oscZ: 5.5, oscSpeed: 1.8 },
      { kind: 'ring', y: 336, holeX: -5.0, holeZ: 2.5, holeRadius: 3.4, thickness: 2.6 },
      { kind: 'beam', y: 278, width: 2.4, angle: 0, rotSpeed: 1.75, cross: true },
      { kind: 'gate', y: 220, gapWidth: 5.0, angle: -0.5, rotSpeed: -1.0 },
      { kind: 'ring', y: 162, holeX: 3.8, holeZ: -4.2, holeRadius: 3.4, thickness: 2.6 },
      { kind: 'beam', y: 104, width: 2.2, angle: 0.4, rotSpeed: 1.4 },
      { kind: 'ring', y: 48, holeX: 0, holeZ: 4.2, holeRadius: 4.1, thickness: 2.4 },
    ],
    pearls: [
      { y: 932, x: 4.2, z: 0, count: 4, stepY: 5 },
      { y: 762, x: -4.5, z: -3.5, count: 4, stepY: 5, tier: 'ember' },
      { y: 530, x: 4.8, z: 3.8, count: 4, stepY: 4.5, tier: 'ember' },
      { y: 404, x: 0, z: 7.4, count: 1, tier: 'crystal' },
      { y: 356, x: -5.0, z: 2.5, count: 4, stepY: 5 },
      { y: 182, x: 3.8, z: -4.2, count: 4, stepY: 5 },
      { y: 68, x: 0, z: 4.2, count: 5, stepY: 4.5 },
    ],
  },

  // LEVEL 6: Void Sanctuary (1150m) - Master precision gauntlet
  {
    id: 6,
    biome: 'void',
    title: 'Void Sanctuary',
    depth: 1150,
    baseSpeed: 42,
    maxSpeed: 62,
    pool: { x: 0, z: 0, radius: 3.6 },
    obstacles: [
      { kind: 'ring', y: 1080, holeX: -4.8, holeZ: 3.0, holeRadius: 3.5, thickness: 2.6 },
      { kind: 'beam', y: 1022, width: 2.4, angle: 0, rotSpeed: 1.7, cross: true },
      { kind: 'gate', y: 964, gapWidth: 4.9, angle: 0.6, rotSpeed: -1.1 },
      { kind: 'block', y: 906, x: 0, z: 0, radius: 3.4, oscX: 5.8, oscSpeed: 2.3 },
      { kind: 'block', y: 906, x: 0, z: 0, radius: 3.0, oscZ: 5.8, oscSpeed: 2.3, phase: 1.57 },
      { kind: 'ring', y: 848, holeX: 5.0, holeZ: -3.4, holeRadius: 3.3, thickness: 2.6 },
      {
        kind: 'twinHole',
        y: 788,
        hole1: { x: -5.2, z: 0, r: 3.1 },
        hole2: { x: 5.2, z: 0, r: 3.1 },
        thickness: 2.6,
        rotSpeed: 0.62,
      },
      { kind: 'beam', y: 730, width: 2.5, angle: 0.4, rotSpeed: -1.85, cross: true },
      { kind: 'ring', y: 672, holeX: 0, holeZ: 5.4, holeRadius: 3.2, thickness: 2.6 },
      { kind: 'gate', y: 614, gapWidth: 4.8, angle: 1.4, oscAmp: 3.8, oscSpeed: 2.4 },
      { kind: 'block', y: 556, x: -4.5, z: -4.5, radius: 2.9, oscX: 4.5, oscSpeed: 2.1 },
      { kind: 'block', y: 556, x: 4.5, z: 4.5, radius: 2.9, oscX: -4.5, oscSpeed: 2.1 },
      { kind: 'ring', y: 498, holeX: -5.2, holeZ: -2.8, holeRadius: 3.2, thickness: 2.6 },
      { kind: 'beam', y: 440, width: 2.4, angle: 0, rotSpeed: 1.9, cross: true },
      {
        kind: 'twinHole',
        y: 382,
        hole1: { x: 0, z: -5.4, r: 3.0 },
        hole2: { x: 0, z: 5.4, r: 3.0 },
        thickness: 2.6,
        rotSpeed: -0.7,
      },
      { kind: 'gate', y: 324, gapWidth: 4.7, angle: 0.3, rotSpeed: 1.2 },
      { kind: 'ring', y: 266, holeX: 4.8, holeZ: 4.2, holeRadius: 3.2, thickness: 2.6 },
      { kind: 'beam', y: 208, width: 2.4, angle: 0.8, rotSpeed: -1.85, cross: true },
      { kind: 'block', y: 150, x: -4.2, z: 0, radius: 2.8, oscZ: 5.2, oscSpeed: 2.2 },
      { kind: 'block', y: 150, x: 4.2, z: 0, radius: 2.8, oscZ: -5.2, oscSpeed: 2.2 },
      { kind: 'ring', y: 94, holeX: 0, holeZ: 0, holeRadius: 3.4, thickness: 2.5 },
      { kind: 'beam', y: 46, width: 2.0, angle: 0, rotSpeed: 1.35 },
    ],
    pearls: [
      { y: 1100, x: -4.8, z: 3.0, count: 4, stepY: 5 },
      { y: 868, x: 5.0, z: -3.4, count: 4, stepY: 4.5, tier: 'ember' },
      { y: 692, x: 0, z: 5.4, count: 4, stepY: 4.5, tier: 'ember' },
      { y: 518, x: -5.2, z: -2.8, count: 4, stepY: 4.5, tier: 'ember' },
      { y: 392, x: 0, z: 0, count: 1, tier: 'crystal' },
      { y: 286, x: 4.8, z: 4.2, count: 5, stepY: 4.5 },
      { y: 114, x: 0, z: 0, count: 6, stepY: 4.5 },
    ],
  },
];
