import { ytPlayables } from '../sdk/ytPlayables';

export type CameraMode = 'pod' | 'firstPerson';

export interface UpgradeLevels {
  aeroGlide: number; // Lateral steering responsiveness (0..5)
  shield: number;    // Starting Abyss Shield hits (0..3)
  magnet: number;    // Pearl pickup radius (0..4)
  airBrake: number;  // Aero-Brake tank & recharge speed (0..4)
}

export interface UpgradeSpec {
  key: keyof UpgradeLevels;
  title: string;
  desc: string;
  icon: string;
  accent: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
}

export const UPGRADE_SPECS: UpgradeSpec[] = [
  {
    key: 'aeroGlide',
    title: 'Hydro-Fins',
    desc: 'Sharper mid-air steering agility',
    icon: '🪽',
    accent: '#38bdf8',
    maxLevel: 5,
    baseCost: 45,
    costStep: 55,
  },
  {
    key: 'shield',
    title: 'Abyss Shield',
    desc: '+1 Impact Shield per dive',
    icon: '🛡️',
    accent: '#22d3ee',
    maxLevel: 3,
    baseCost: 85,
    costStep: 115,
  },
  {
    key: 'magnet',
    title: 'Pear Magnet',
    desc: 'Wider Spirit-Wisp Pear pull radius',
    icon: '🧲',
    accent: '#FFD166',
    maxLevel: 4,
    baseCost: 40,
    costStep: 50,
  },
  {
    key: 'airBrake',
    title: 'Aero-Brake',
    desc: 'Longer & faster-charging slow-fall',
    icon: '🪂',
    accent: '#a855f7',
    maxLevel: 4,
    baseCost: 50,
    costStep: 60,
  },
];

export function getUpgradeCost(spec: UpgradeSpec, level: number): number {
  return spec.baseCost + level * spec.costStep;
}

export function countAffordableUpgrades(save: PlayerSaveData): number {
  let count = 0;
  for (const spec of UPGRADE_SPECS) {
    const lv = save.upgrades[spec.key];
    if (lv < spec.maxLevel && save.pearls >= getUpgradeCost(spec, lv)) {
      count += 1;
    }
  }
  return count;
}

export interface PlayerSaveData {
  highScore: number;
  endlessBestDepth: number;
  endlessBestScore: number;
  pearls: number;
  unlockedLevel: number;
  levelBestScores: Record<string, number>;
  levelStars: Record<string, number>;
  upgrades: UpgradeLevels;
  cameraMode: CameraMode;
  mutedByUser: boolean;
}

const DEFAULT_SAVE: PlayerSaveData = {
  highScore: 0,
  endlessBestDepth: 0,
  endlessBestScore: 0,
  pearls: 0,
  unlockedLevel: 1,
  levelBestScores: {},
  levelStars: {},
  upgrades: {
    aeroGlide: 0,
    shield: 0,
    magnet: 0,
    airBrake: 0,
  },
  cameraMode: 'pod',
  mutedByUser: false,
};

class SaveManager {
  private data: PlayerSaveData = structuredClone(DEFAULT_SAVE);

  public async load(): Promise<PlayerSaveData> {
    const raw = await ytPlayables.loadData();
    if (!raw) {
      this.data = structuredClone(DEFAULT_SAVE);
      return this.data;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
      this.data = {
        highScore: clampNum(parsed.highScore, 0),
        endlessBestDepth: clampNum(parsed.endlessBestDepth, 0),
        endlessBestScore: clampNum(parsed.endlessBestScore, 0),
        pearls: clampNum(parsed.pearls, 0),
        unlockedLevel: Math.max(1, Math.min(6, Math.floor(clampNum(parsed.unlockedLevel, 1)))),
        levelBestScores: sanitizeRecord(parsed.levelBestScores),
        levelStars: sanitizeRecord(parsed.levelStars),
        cameraMode: parsed.cameraMode === 'firstPerson' ? 'firstPerson' : 'pod',
        mutedByUser: Boolean(parsed.mutedByUser),
        upgrades: {
          aeroGlide: clampInt(parsed.upgrades?.aeroGlide, 0, 5),
          shield: clampInt(parsed.upgrades?.shield, 0, 3),
          magnet: clampInt(parsed.upgrades?.magnet, 0, 4),
          airBrake: clampInt(parsed.upgrades?.airBrake, 0, 4),
        },
      };
    } catch {
      this.data = structuredClone(DEFAULT_SAVE);
    }

    return this.data;
  }

  public get(): PlayerSaveData {
    return this.data;
  }

  public async persist(): Promise<void> {
    await ytPlayables.saveData(JSON.stringify(this.data));
  }
}

function clampNum(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.floor(val));
}

function clampInt(val: unknown, min: number, max: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function sanitizeRecord(obj: unknown): Record<string, number> {
  if (!obj || typeof obj !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      result[k] = Math.floor(v);
    }
  }
  return result;
}

export const saveManager = new SaveManager();
