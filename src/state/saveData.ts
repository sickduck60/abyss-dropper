import { LocaleCode } from '../i18n/locales';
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

export type CharacterId = 'hood' | 'lumi' | 'cosmi' | 'spark' | 'jelly' | 'spore';

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  tag: string;
  desc: string;
  icon: string;
  cost: number;
  defaultSkinId: string;
  accentCss: string;
}

export const CHARACTER_SPECS: CharacterSpec[] = [
  {
    id: 'hood',
    name: 'Ember Hood',
    tag: 'Starter',
    desc: 'Chibi hooded spirit hugging a fragile core',
    icon: '🕯️',
    cost: 0,
    defaultSkinId: 'ember',
    accentCss: '#FF9F1C',
  },
  {
    id: 'lumi',
    name: 'Lumi',
    tag: '01 • Biolume',
    desc: 'Glowing angler-lantern wisp with wispy tail',
    icon: '🏮',
    cost: 80,
    defaultSkinId: 'lumi-teal',
    accentCss: '#7CE8FF',
  },
  {
    id: 'cosmi',
    name: 'Cosmi',
    tag: '02 • Celestial',
    desc: 'Cosmic star wisp crowned with a floating halo',
    icon: '🪐',
    cost: 120,
    defaultSkinId: 'cosmi-orbit',
    accentCss: '#FFD166',
  },
  {
    id: 'spark',
    name: 'Spark',
    tag: '05 • Winged Core',
    desc: 'Radiant golden core with twin flapping wings',
    icon: '🪽',
    cost: 180,
    defaultSkinId: 'spark-sunfire',
    accentCss: '#FF9F1C',
  },
  {
    id: 'jelly',
    name: 'Jelly',
    tag: '06 • Medusa',
    desc: 'Translucent abyssal jelly with trailing tendrils',
    icon: '🪼',
    cost: 220,
    defaultSkinId: 'jelly-rose',
    accentCss: '#F472B6',
  },
  {
    id: 'spore',
    name: 'Spore',
    tag: '09 • Shroom',
    desc: 'Spotted bioluminescent cap & stubby spirit',
    icon: '🍄',
    cost: 260,
    defaultSkinId: 'spore-biolume',
    accentCss: '#2DD4BF',
  },
];

export interface SpiritSkinSpec {
  id: string;
  characterId: CharacterId;
  name: string;
  rarity: 'Starter' | 'Rare' | 'Epic' | 'Mythic';
  statNote: string;
  cost: number;
  cloakHex: number;
  trimHex: number;
  eyeHex: number;
  coreHex: number;
  accentCss: string;
}

export const SPIRIT_SKINS: SpiritSkinSpec[] = [
  // Ember Hood Skins
  {
    id: 'ember',
    characterId: 'hood',
    name: 'Charcoal Ember',
    rarity: 'Starter',
    statNote: 'Balanced • Amber Core',
    cost: 0,
    cloakHex: 0x3b4252,
    trimHex: 0xff9f1c,
    eyeHex: 0x7ce8ff,
    coreHex: 0xff9f1c,
    accentCss: '#FF9F1C',
  },
  {
    id: 'frost',
    characterId: 'hood',
    name: 'Spectral Frost',
    rarity: 'Rare',
    statNote: 'Crisp • Cyan Wake',
    cost: 90,
    cloakHex: 0x22384f,
    trimHex: 0x7ce8ff,
    eyeHex: 0xfff3b0,
    coreHex: 0x7ce8ff,
    accentCss: '#7CE8FF',
  },
  {
    id: 'gilded',
    characterId: 'hood',
    name: 'Gilded Wisp',
    rarity: 'Epic',
    statNote: 'Radiant • Gold Trail',
    cost: 180,
    cloakHex: 0x3d2e1e,
    trimHex: 0xffd166,
    eyeHex: 0xfff3b0,
    coreHex: 0xffd166,
    accentCss: '#FFD166',
  },
  {
    id: 'crimson',
    characterId: 'hood',
    name: 'Void Crimson',
    rarity: 'Mythic',
    statNote: 'Fierce • Crimson Spark',
    cost: 300,
    cloakHex: 0x2d1624,
    trimHex: 0xff3b5c,
    eyeHex: 0xffd166,
    coreHex: 0xff3b5c,
    accentCss: '#FF3B5C',
  },
  // Lumi Skins
  {
    id: 'lumi-teal',
    characterId: 'lumi',
    name: 'Abyssal Teal',
    rarity: 'Starter',
    statNote: 'Cyan Biolume • Lantern Glow',
    cost: 0,
    cloakHex: 0x2dd4bf,
    trimHex: 0x7ce8ff,
    eyeHex: 0xfff3b0,
    coreHex: 0x7ce8ff,
    accentCss: '#7CE8FF',
  },
  {
    id: 'lumi-rose',
    characterId: 'lumi',
    name: 'Rose Lantern',
    rarity: 'Rare',
    statNote: 'Coral Wisp • Gold Bulb',
    cost: 60,
    cloakHex: 0xfb7185,
    trimHex: 0xffd166,
    eyeHex: 0xfff3b0,
    coreHex: 0xffd166,
    accentCss: '#FB7185',
  },
  {
    id: 'lumi-gold',
    characterId: 'lumi',
    name: 'Sunlit Angler',
    rarity: 'Epic',
    statNote: 'Warm Gold • Flame Core',
    cost: 120,
    cloakHex: 0xffd166,
    trimHex: 0xfff3b0,
    eyeHex: 0x7ce8ff,
    coreHex: 0xff9f1c,
    accentCss: '#FFD166',
  },
  // Cosmi Skins
  {
    id: 'cosmi-orbit',
    characterId: 'cosmi',
    name: 'Midnight Orbit',
    rarity: 'Starter',
    statNote: 'Starlight • Gold Halo',
    cost: 0,
    cloakHex: 0x241d4f,
    trimHex: 0xffd166,
    eyeHex: 0xffd166,
    coreHex: 0xffd166,
    accentCss: '#FFD166',
  },
  {
    id: 'cosmi-nebula',
    characterId: 'cosmi',
    name: 'Nebula Rose',
    rarity: 'Rare',
    statNote: 'Violet Drift • Pink Ring',
    cost: 70,
    cloakHex: 0x4c1d95,
    trimHex: 0xf472b6,
    eyeHex: 0x7ce8ff,
    coreHex: 0xf472b6,
    accentCss: '#F472B6',
  },
  {
    id: 'cosmi-eclipse',
    characterId: 'cosmi',
    name: 'Solar Eclipse',
    rarity: 'Epic',
    statNote: 'Obsidian • Amber Corona',
    cost: 140,
    cloakHex: 0x161b26,
    trimHex: 0xff9f1c,
    eyeHex: 0xfff3b0,
    coreHex: 0xff9f1c,
    accentCss: '#FF9F1C',
  },
  // Spark Skins
  {
    id: 'spark-sunfire',
    characterId: 'spark',
    name: 'Sunfire Brass',
    rarity: 'Starter',
    statNote: 'Golden Wings • Amber Core',
    cost: 0,
    cloakHex: 0xff9f1c,
    trimHex: 0xffd166,
    eyeHex: 0xfff3b0,
    coreHex: 0xfff3b0,
    accentCss: '#FF9F1C',
  },
  {
    id: 'spark-seraph',
    characterId: 'spark',
    name: 'Frost Seraph',
    rarity: 'Rare',
    statNote: 'Azure Wings • Ice Core',
    cost: 80,
    cloakHex: 0x38bdf8,
    trimHex: 0x7ce8ff,
    eyeHex: 0xf4f6f8,
    coreHex: 0x7ce8ff,
    accentCss: '#7CE8FF',
  },
  {
    id: 'spark-crimson',
    characterId: 'spark',
    name: 'Crimson Relic',
    rarity: 'Mythic',
    statNote: 'Scarlet Wings • Ember Halo',
    cost: 160,
    cloakHex: 0xff3b5c,
    trimHex: 0xffd166,
    eyeHex: 0xfff3b0,
    coreHex: 0xff3b5c,
    accentCss: '#FF3B5C',
  },
  // Jelly Skins
  {
    id: 'jelly-rose',
    characterId: 'jelly',
    name: 'Sakura Medusa',
    rarity: 'Starter',
    statNote: 'Translucent Pink • Cyan Eyes',
    cost: 0,
    cloakHex: 0xf472b6,
    trimHex: 0xfbcfe8,
    eyeHex: 0x7ce8ff,
    coreHex: 0xf472b6,
    accentCss: '#F472B6',
  },
  {
    id: 'jelly-moon',
    characterId: 'jelly',
    name: 'Moonlight Veil',
    rarity: 'Rare',
    statNote: 'Ice Lavender • Gold Pulse',
    cost: 80,
    cloakHex: 0x7ce8ff,
    trimHex: 0xa5b4fc,
    eyeHex: 0xfff3b0,
    coreHex: 0x7ce8ff,
    accentCss: '#7CE8FF',
  },
  {
    id: 'jelly-amber',
    characterId: 'jelly',
    name: 'Solar Jelly',
    rarity: 'Epic',
    statNote: 'Glowing Amber • Flame Tendrils',
    cost: 150,
    cloakHex: 0xff9f1c,
    trimHex: 0xffd166,
    eyeHex: 0xfff3b0,
    coreHex: 0xffd166,
    accentCss: '#FFD166',
  },
  // Spore Skins
  {
    id: 'spore-biolume',
    characterId: 'spore',
    name: 'Biolume Cap',
    rarity: 'Starter',
    statNote: 'Teal Cap • Cyan Spots',
    cost: 0,
    cloakHex: 0x0d9488,
    trimHex: 0x7ce8ff,
    eyeHex: 0xfff3b0,
    coreHex: 0x2dd4bf,
    accentCss: '#2DD4BF',
  },
  {
    id: 'spore-crimson',
    characterId: 'spore',
    name: 'Toadstool Glow',
    rarity: 'Rare',
    statNote: 'Crimson Cap • Cream Spots',
    cost: 80,
    cloakHex: 0xff3b5c,
    trimHex: 0xfff3b0,
    eyeHex: 0xffd166,
    coreHex: 0xff9f1c,
    accentCss: '#FF3B5C',
  },
  {
    id: 'spore-void',
    characterId: 'spore',
    name: 'Twilight Morel',
    rarity: 'Mythic',
    statNote: 'Indigo Cap • Gold Spores',
    cost: 160,
    cloakHex: 0x4338ca,
    trimHex: 0xffd166,
    eyeHex: 0x7ce8ff,
    coreHex: 0xffd166,
    accentCss: '#818CF8',
  },
];

export const DEFAULT_SKIN_IDS = CHARACTER_SPECS.map((c) => c.defaultSkinId);

export interface DailyMissionSpec {
  id: string;
  title: string;
  target: number;
  reward: number;
  kind: 'noHitDepth' | 'runPears' | 'runNearMiss' | 'runScore';
}

export const DAILY_MISSIONS: DailyMissionSpec[] = [
  {
    id: 'nohit500',
    title: 'Fall 500m in a dive without taking a hit',
    target: 500,
    reward: 75,
    kind: 'noHitDepth',
  },
  {
    id: 'pears20',
    title: 'Collect 20 Spirit Pears in a single dive',
    target: 20,
    reward: 65,
    kind: 'runPears',
  },
  {
    id: 'nearmiss4',
    title: 'Trigger 4 Near Misses in one run',
    target: 4,
    reward: 80,
    kind: 'runNearMiss',
  },
  {
    id: 'score2000',
    title: 'Reach 2,000 Score in a single dive',
    target: 2000,
    reward: 90,
    kind: 'runScore',
  },
];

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
  unlockedCharacters: CharacterId[];
  equippedCharacter: CharacterId;
  unlockedSkins: string[];
  equippedSkin: string;
  equippedSkinByChar: Record<string, string>;
  missionIndex: number;
  missionProgress: number;
  missionClaimed: boolean;
  cameraMode: CameraMode;
  mutedByUser: boolean;
  language?: LocaleCode;
}

const DEFAULT_SKIN_BY_CHAR: Record<string, string> = {
  hood: 'ember',
  lumi: 'lumi-teal',
  cosmi: 'cosmi-orbit',
  spark: 'spark-sunfire',
  jelly: 'jelly-rose',
  spore: 'spore-biolume',
};

const VALID_CHAR_IDS: CharacterId[] = ['hood', 'lumi', 'cosmi', 'spark', 'jelly', 'spore'];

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
  unlockedCharacters: ['hood'],
  equippedCharacter: 'hood',
  unlockedSkins: [...DEFAULT_SKIN_IDS],
  equippedSkin: 'ember',
  equippedSkinByChar: { ...DEFAULT_SKIN_BY_CHAR },
  missionIndex: 0,
  missionProgress: 0,
  missionClaimed: false,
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
      const unlockedCharacters: CharacterId[] = Array.isArray(parsed.unlockedCharacters)
        ? parsed.unlockedCharacters.filter((c): c is CharacterId =>
            VALID_CHAR_IDS.includes(c as CharacterId)
          )
        : ['hood'];
      if (!unlockedCharacters.includes('hood')) unlockedCharacters.unshift('hood');

      const equippedCharacter: CharacterId =
        typeof parsed.equippedCharacter === 'string' &&
        unlockedCharacters.includes(parsed.equippedCharacter as CharacterId)
          ? (parsed.equippedCharacter as CharacterId)
          : 'hood';

      const unlockedSkins = Array.isArray(parsed.unlockedSkins)
        ? parsed.unlockedSkins.filter((s): s is string => typeof s === 'string')
        : [...DEFAULT_SKIN_IDS];
      for (const defId of DEFAULT_SKIN_IDS) {
        if (!unlockedSkins.includes(defId)) unlockedSkins.push(defId);
      }

      const equippedSkinByChar: Record<string, string> = { ...DEFAULT_SKIN_BY_CHAR };
      if (parsed.equippedSkinByChar && typeof parsed.equippedSkinByChar === 'object') {
        for (const [k, v] of Object.entries(parsed.equippedSkinByChar)) {
          if (typeof v === 'string' && unlockedSkins.includes(v)) {
            equippedSkinByChar[k] = v;
          }
        }
      }
      if (
        typeof parsed.equippedSkin === 'string' &&
        unlockedSkins.includes(parsed.equippedSkin) &&
        !parsed.equippedSkinByChar
      ) {
        equippedSkinByChar.hood = parsed.equippedSkin;
      }

      const equippedSkin = equippedSkinByChar[equippedCharacter] ?? DEFAULT_SKIN_BY_CHAR[equippedCharacter];

      this.data = {
        highScore: clampNum(parsed.highScore, 0),
        endlessBestDepth: clampNum(parsed.endlessBestDepth, 0),
        endlessBestScore: clampNum(parsed.endlessBestScore, 0),
        pearls: clampNum(parsed.pearls, 0),
        unlockedLevel: Math.max(1, Math.min(6, Math.floor(clampNum(parsed.unlockedLevel, 1)))),
        levelBestScores: sanitizeRecord(parsed.levelBestScores),
        levelStars: sanitizeRecord(parsed.levelStars),
        unlockedCharacters,
        equippedCharacter,
        unlockedSkins,
        equippedSkin,
        equippedSkinByChar,
        missionIndex: clampNum(parsed.missionIndex, 0) % DAILY_MISSIONS.length,
        missionProgress: clampNum(parsed.missionProgress, 0),
        missionClaimed: Boolean(parsed.missionClaimed),
        cameraMode: parsed.cameraMode === 'firstPerson' ? 'firstPerson' : 'pod',
        mutedByUser: Boolean(parsed.mutedByUser),
        language: typeof parsed.language === 'string' ? (parsed.language as LocaleCode) : undefined,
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
