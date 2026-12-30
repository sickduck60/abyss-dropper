import '@fontsource/rubik/latin-800.css';
import '@fontsource/rubik/latin-900.css';
import '@fontsource/chakra-petch/latin-700.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './style.css';
import { soundEngine } from './audio/soundEngine';
import { AbyssEngine, GameOverResult, HudSnapshot, LevelClearResult } from './game/engine';
import { HANDCRAFTED_LEVELS } from './game/levels';
import { BIOME_THEMES } from './game/themes';
import {
  LocaleCode,
  normalizeLocale,
  setLocale,
  SUPPORTED_LOCALES,
  t,
  TranslationKey,
} from './i18n/locales';
import { ytPlayables } from './sdk/ytPlayables';
import {
  CHARACTER_SPECS,
  countAffordableUpgrades,
  DAILY_MISSIONS,
  getUpgradeCost,
  saveManager,
  SPIRIT_SKINS,
  UPGRADE_SPECS,
} from './state/saveData';

const LEVEL_LOC_KEYS: Record<number, { title: TranslationKey; sub: TranslationKey }> = {
  1: { title: 'lv1Title', sub: 'lv1Sub' },
  2: { title: 'lv2Title', sub: 'lv2Sub' },
  3: { title: 'lv3Title', sub: 'lv3Sub' },
  4: { title: 'lv4Title', sub: 'lv4Sub' },
  5: { title: 'lv5Title', sub: 'lv5Sub' },
  6: { title: 'lv6Title', sub: 'lv6Sub' },
};

const UPGRADE_LOC_KEYS: Record<string, { title: TranslationKey; desc: TranslationKey }> = {
  aeroGlide: { title: 'upgAeroTitle', desc: 'upgAeroDesc' },
  shield: { title: 'upgShieldTitle', desc: 'upgShieldDesc' },
  magnet: { title: 'upgMagnetTitle', desc: 'upgMagnetDesc' },
  airBrake: { title: 'upgBrakeTitle', desc: 'upgBrakeDesc' },
};

const CHAR_LOC_KEYS: Record<string, { name: TranslationKey; desc: TranslationKey }> = {
  hood: { name: 'charHoodName', desc: 'charHoodDesc' },
  lumi: { name: 'charLumiName', desc: 'charLumiDesc' },
  cosmi: { name: 'charCosmiName', desc: 'charCosmiDesc' },
  spark: { name: 'charSparkName', desc: 'charSparkDesc' },
  jelly: { name: 'charJellyName', desc: 'charJellyDesc' },
  spore: { name: 'charSporeName', desc: 'charSporeDesc' },
};

const MISSION_LOC_KEYS: Record<string, TranslationKey> = {
  nohit500: 'misNoHit',
  pears20: 'misPears',
  nearmiss4: 'misNearMiss',
  score2000: 'misScore',
};

function levelTitleLoc(levelId: number, fallback: string): string {
  const keys = LEVEL_LOC_KEYS[levelId];
  return keys ? t(keys.title) : fallback;
}

function levelSubLoc(levelId: number, fallback: string): string {
  const keys = LEVEL_LOC_KEYS[levelId];
  return keys ? t(keys.sub) : fallback;
}

const $ = <T extends HTMLElement>(id: string): T =>
  document.getElementById(id) as T;

const screenBoot = $('screen-boot');
const bootStatus = $('boot-status');
const bootProgress = $('boot-progress');
const screenMenu = $('screen-menu');
const screenHud = $('screen-hud');

const modalLevels = $('modal-levels');
const modalSettings = $('modal-settings');
const modalPause = $('modal-pause');
const modalClear = $('modal-clear');
const modalGameOver = $('modal-gameover');
const drawerBackdrop = $('drawer-backdrop');
const homeTabPanel = $('home-tab-panel');
const tapStageCta = $('btn-play-campaign');

const hudToast = $('hud-toast');
const hudCallout = $('hud-callout');
const hudScoreEl = $('hud-score');
const hudComboEl = $('hud-combo');
const hudPearIcon = $('hud-pear-icon');
const joystickRing = $('joystick-ring');
const joystickKnob = $('joystick-knob');
const brakeBtn = $('btn-brake');

const PEAR_SVG_SMALL =
  '<svg class="pear-icon sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c.6 0 1 .5 1 1.1v2.2h-2V3.3c0-.6.4-1.1 1-1.1z" fill="#3B4252"/><path d="M13 4.8c2.4-1.8 5.2-1.4 6 .3-1.4 1.6-3.7 1.8-6-.3z" fill="#FFF3B0"/><path d="M12 5.2c-2.6 0-3.7 2.5-4.3 4.7-.7 2.3-2.5 3.8-2.5 6.8 0 3.3 2.9 5.5 6.8 5.5s6.8-2.2 6.8-5.5c0-3-1.8-4.5-2.5-6.8-.6-2.2-1.7-4.7-4.3-4.7z" fill="#FFD166" stroke="#0D1117" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 6c2 0 2.9 2.1 3.4 4.1.7 2.2 2.4 3.6 2.4 6.5 0 2.6-2.3 4.6-5.8 4.8V6z" fill="#FF9F1C" opacity="0.55"/></svg>';

function getWispIconSvg(charId: string, cls = 'wisp-portrait-svg'): string {
  switch (charId) {
    case 'lumi':
      return `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 14 C24 5, 35 4, 37 12" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="37" cy="14" r="4.2" fill="#a5f3fc" stroke="#083344" stroke-width="1.4"/>
        <circle cx="37" cy="14" r="2" fill="#ffffff"/>
        <ellipse cx="23" cy="29" rx="13" ry="13.5" fill="#22d3ee" stroke="#083344" stroke-width="2"/>
        <ellipse cx="18" cy="29" rx="2.6" ry="3.3" fill="#ffffff"/>
        <ellipse cx="28" cy="29" rx="2.6" ry="3.3" fill="#ffffff"/>
        <ellipse cx="14.5" cy="33" rx="2.2" ry="1.3" fill="#fb7185"/>
        <ellipse cx="31.5" cy="33" rx="2.2" ry="1.3" fill="#fb7185"/>
      </svg>`;
    case 'cosmi':
      return `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">
        <ellipse cx="24" cy="10" rx="11" ry="3.2" fill="none" stroke="#fde047" stroke-width="2.8"/>
        <circle cx="24" cy="29" r="13" fill="#312e81" stroke="#0f172a" stroke-width="2"/>
        <ellipse cx="19" cy="29" rx="2.6" ry="3.3" fill="#fde047"/>
        <ellipse cx="29" cy="29" rx="2.6" ry="3.3" fill="#fde047"/>
        <circle cx="18" cy="27.8" r="1" fill="#ffffff"/>
        <circle cx="28" cy="27.8" r="1" fill="#ffffff"/>
        <ellipse cx="15" cy="33.2" rx="2.2" ry="1.2" fill="#fb7185"/>
        <ellipse cx="33" cy="33.2" rx="2.2" ry="1.2" fill="#fb7185"/>
      </svg>`;
    case 'spark':
      return `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">
        <ellipse cx="24" cy="9" rx="8.5" ry="2.6" fill="none" stroke="#fde047" stroke-width="2.4"/>
        <path d="M13 26 L4 16 L8 28 Z" fill="#fde047" stroke="#92400e" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M35 26 L44 16 L40 28 Z" fill="#fde047" stroke="#92400e" stroke-width="1.3" stroke-linejoin="round"/>
        <circle cx="24" cy="28" r="13.5" fill="none" stroke="#fbbf24" stroke-width="2.6"/>
        <circle cx="24" cy="28" r="10.5" fill="#f59e0b" stroke="#78350f" stroke-width="1.8"/>
        <ellipse cx="20" cy="27.5" rx="2.2" ry="2.8" fill="#fef9c3"/>
        <ellipse cx="28" cy="27.5" rx="2.2" ry="2.8" fill="#fef9c3"/>
        <ellipse cx="16.8" cy="31" rx="1.9" ry="1.1" fill="#fb7185"/>
        <ellipse cx="31.2" cy="31" rx="1.9" ry="1.1" fill="#fb7185"/>
      </svg>`;
    case 'jelly':
      return `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M14 29 C13 36, 15 41, 13 44 M20 30 C19 37, 21 41, 20 45 M28 30 C27 37, 29 41, 28 45 M34 29 C35 36, 33 41, 35 44" fill="none" stroke="#f9a8d4" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M10 26 C10 13, 38 13, 38 26 Z" fill="#f472b6" stroke="#831843" stroke-width="1.8"/>
        <ellipse cx="24" cy="26.5" rx="14.5" ry="3.2" fill="#fbcfe8" stroke="#831843" stroke-width="1.4"/>
        <ellipse cx="19" cy="21" rx="2.2" ry="2.8" fill="#ffffff"/>
        <ellipse cx="29" cy="21" rx="2.2" ry="2.8" fill="#ffffff"/>
        <ellipse cx="15.5" cy="24" rx="2" ry="1.1" fill="#be185d" opacity="0.65"/>
        <ellipse cx="32.5" cy="24" rx="2" ry="1.1" fill="#be185d" opacity="0.65"/>
      </svg>`;
    case 'spore':
      return `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M16 25 L14 40 C14 43, 34 43, 34 40 L32 25 Z" fill="#1e293b" stroke="#0f172a" stroke-width="1.8"/>
        <path d="M7 26 C7 11, 41 11, 41 26 Z" fill="#2dd4bf" stroke="#0f766e" stroke-width="2"/>
        <circle cx="24" cy="15" r="2.8" fill="#ccfbf1"/>
        <circle cx="15" cy="20" r="2.2" fill="#ccfbf1"/>
        <circle cx="33" cy="20" r="2.2" fill="#ccfbf1"/>
        <ellipse cx="20" cy="32" rx="2.2" ry="2.8" fill="#a5f3fc"/>
        <ellipse cx="28" cy="32" rx="2.2" ry="2.8" fill="#a5f3fc"/>
        <ellipse cx="17" cy="35.5" rx="1.8" ry="1.1" fill="#fb7185"/>
        <ellipse cx="31" cy="35.5" rx="1.8" ry="1.1" fill="#fb7185"/>
      </svg>`;
    case 'hood':
    default:
      return `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="7" r="2.4" fill="#fde047"/>
        <path d="M16 14 L13 7 L20 12 Z" fill="#334155"/>
        <path d="M32 14 L35 7 L28 12 Z" fill="#334155"/>
        <path d="M13 26 L10 41 C10 44, 38 44, 38 41 L35 26 Z" fill="#334155" stroke="#0f172a" stroke-width="1.8"/>
        <ellipse cx="24" cy="40.5" rx="14" ry="3" fill="none" stroke="#fbbf24" stroke-width="2"/>
        <ellipse cx="24" cy="19" rx="11.5" ry="9.5" fill="#475569" stroke="#0f172a" stroke-width="1.8"/>
        <ellipse cx="24" cy="21" rx="7.5" ry="5" fill="#05070b"/>
        <ellipse cx="20.5" cy="20.5" rx="2.1" ry="2.7" fill="#67e8f9"/>
        <ellipse cx="27.5" cy="20.5" rx="2.1" ry="2.7" fill="#67e8f9"/>
        <ellipse cx="17.2" cy="23.5" rx="1.6" ry="1" fill="#fb7185"/>
        <ellipse cx="30.8" cy="23.5" rx="1.6" ry="1" fill="#fb7185"/>
        <polygon points="24,29 29,34 24,39 19,34" fill="#fbbf24" stroke="#fef9c3" stroke-width="1.3"/>
      </svg>`;
  }
}

let engine: AbyssEngine;
let currentMode: 'level' | 'endless' = 'level';
let currentLevelId = 1;
let userPaused = false;
let toastTimeout = 0;
let retryBreatheTimeout = 0;
let scorePopAnim: Animation | null = null;
let pearPopAnim: Animation | null = null;
let calloutAnim: Animation | null = null;
let lastClearResult: LevelClearResult | null = null;
let lastGameOverResult: GameOverResult | null = null;
type HomeTab = 'dive' | 'tasks' | 'upgrades' | 'wisps' | 'skins';
let activeHomeTab: HomeTab = 'dive';
let selectedHomeMode: 'level' | 'endless' = 'level';

function populateLanguageSelect(currentLoc: LocaleCode): void {
  const menu = $('lang-menu');
  const currentLbl = $('lang-current-label');
  menu.innerHTML = '';

  const activeItem =
    SUPPORTED_LOCALES.find((l) => l.code === currentLoc) ?? SUPPORTED_LOCALES[0];
  currentLbl.textContent = activeItem.label;

  for (const item of SUPPORTED_LOCALES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cta-slate bouncy lang-opt-btn${item.code === currentLoc ? ' active' : ''}`;
    btn.dataset.lang = item.code;
    btn.textContent = item.label;
    btn.onclick = async () => {
      soundEngine.playClick();
      const loc = normalizeLocale(item.code);
      const save = saveManager.get();
      save.language = loc;
      setLocale(loc);
      populateLanguageSelect(loc);
      applyLocaleStrings();
      refreshMenuUI();
      toggleLangMenu(false);
      await saveManager.persist();
    };
    menu.appendChild(btn);
  }
}

function toggleLangMenu(open?: boolean): void {
  const menu = $('lang-menu');
  const toggleBtn = $('btn-lang-toggle');
  const next = open !== undefined ? open : menu.classList.contains('hidden');
  menu.classList.toggle('hidden', !next);
  toggleBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
}

function applyLocaleStrings(): void {
  $('title-settings').textContent = `⚙️ ${t('settingsTitle')}`;
  $('label-cam-setting').textContent = t('camSettingLabel');
  $('sub-cam-setting').textContent = t('camSettingSub');
  $('label-sound-setting').textContent = t('soundSettingLabel');
  $('sub-sound-setting').textContent = t('soundSettingSub');
  $('label-lang').textContent = t('languageLabel');
  $('label-tab-tasks').textContent = t('tabTasks');
  $('label-tab-upgrades').textContent = t('tabUpgrades');
  $('label-tab-wisps').textContent = t('tabWisps');
  $('label-tab-skins').textContent = t('tabSkins');
  $('sublbl-tasks').textContent = t('tabTasks');
  $('sublbl-upgrades').textContent = t('tabUpgrades');
  $('sublbl-wisps').textContent = t('tabWisps');
  $('sublbl-skins').textContent = t('tabSkins');
  $('btn-mode-normal').textContent = t('modeNormalShort');
  $('btn-mode-endless').textContent = t('modeEndlessShort');
  $('btn-play-campaign-label').textContent = `▶ ${t('ctaTapToDive')}`;
  $('supply-title').textContent = t('supplyDropTitle');
  $('supply-desc').textContent = t('supplyDropDesc');
  $('btn-reward-pearls').textContent = `🎬 ${t('supplyDropBtn')}`;
  $('hud-brake-label').textContent = t('hudBrake');

  $('title-descent-map').textContent = `🗺️ ${t('descentMap')}`;
  $('pause-title').textContent = t('pausedTitle');
  $('btn-resume').textContent = `▶ ${t('resumeBtn')}`;
  $('btn-pause-restart').textContent = `↻ ${t('restartBtn')}`;
  $('btn-pause-menu').textContent = `🏠 ${t('exitMenuBtn')}`;

  $('clear-badge').textContent = `🌊 ${t('poolLandingBadge')}`;
  $('clear-lbl-score').textContent = t('statScore');
  $('clear-new-badge').textContent = t('newBadge');
  $('clear-lbl-time').textContent = t('statTime');
  $('clear-lbl-pears').textContent = t('statPears');
  $('clear-lbl-nearmiss').textContent = t('statNearMiss');
  $('btn-clear-menu').textContent = t('menuBtn');

  $('go-badge').textContent = `💀 ${t('diveTerminatedBadge')}`;
  $('go-lbl-depth').textContent = t('statDepth');
  $('go-lbl-score').textContent = t('statScore');
  $('go-new-badge').textContent = t('newBadge');
  $('go-lbl-pears').textContent = t('statPearsKept');
  $('go-lbl-nearmiss').textContent = t('statNearMiss');
  $('btn-go-retry').textContent = `↻ ${t('tryAgainBtn')}`;
  $('btn-go-menu').textContent = t('menuBtn');
}

function spawnMenuBubbles(): void {
  const layer = $('bubbles-layer');
  layer.innerHTML = '';
  for (let i = 0; i < 22; i++) {
    const b = document.createElement('div');
    const size = Math.random() * 10 + 4;
    b.className = 'bio-bubble';
    b.style.width = `${size}px`;
    b.style.height = `${size}px`;
    b.style.left = `${Math.random() * 100}%`;
    b.style.bottom = `-${Math.random() * 40 + 10}px`;
    b.style.animation = `bubbleUp ${Math.random() * 7 + 5.5}s linear infinite`;
    b.style.animationDelay = `-${Math.random() * 10}s`;
    layer.appendChild(b);
  }
}

async function bootstrap(): Promise<void> {
  spawnMenuBubbles();
  const container = $('game-container');
  engine = new AbyssEngine(container);
  engine.returnToMenuShowcase();
  bootStatus.textContent = t('bootInit');

  engine.onFirstFrame = async () => {
    ytPlayables.signalFirstFrameReady();
    ytPlayables.init();
    bootProgress.style.width = '55%';
    const sdkLang = await ytPlayables.getLanguage();

    const save = await saveManager.load();
    const loc = save.language ?? normalizeLocale(sdkLang);
    save.language = loc;
    setLocale(loc);
    populateLanguageSelect(loc);
    applyLocaleStrings();
    bootStatus.textContent = t('bootLoadSave');

    soundEngine.init(save.mutedByUser);
    engine.setCameraMode(save.cameraMode);
    engine.applyEquippedSkin();
    await saveManager.persist();

    bootProgress.style.width = '100%';
    bootStatus.textContent = t('bootReady');

    window.setTimeout(() => {
      screenBoot.classList.remove('active');
      screenMenu.classList.add('active');
      setHomeTab('dive', false);
      refreshMenuUI();
      const menuCenter = screenMenu.querySelector('.menu-center') as HTMLElement | null;
      if (menuCenter) slamElement(menuCenter);
      ytPlayables.signalGameReady();
    }, 180);
  };

  engine.onHudUpdate = updateHudUI;
  engine.onScorePop = triggerScorePop;
  engine.onPearPop = triggerPearPop;
  engine.onNearMissCallout = triggerNearMissCallout;
  engine.onToast = showToast;
  engine.onLevelClear = handleLevelClear;
  engine.onGameOver = handleGameOver;

  ytPlayables.onPauseChange((sdkPaused) => {
    engine.setPaused(sdkPaused || userPaused);
  });

  ytPlayables.onAudioChange(() => {
    refreshSoundLabels();
  });

  wireButtons();
  wireTouchJoystick();
}

function refreshMenuUI(): void {
  const save = saveManager.get();
  $('menu-pearls').textContent = `${save.pearls}`;
  $('stat-best-score').textContent = `${save.highScore}`;
  $('stat-endless-depth').textContent = `${save.endlessBestDepth}m`;

  const clearedCount = Object.keys(save.levelBestScores).length;
  $('stat-levels-cleared').textContent = `${clearedCount}/${HANDCRAFTED_LEVELS.length}`;

  const nextLvId = Math.min(HANDCRAFTED_LEVELS.length, save.unlockedLevel);
  const nextLv = HANDCRAFTED_LEVELS.find((l) => l.id === nextLvId) ?? HANDCRAFTED_LEVELS[0];

  $('btn-mode-normal').classList.toggle('active', selectedHomeMode === 'level');
  $('btn-mode-endless').classList.toggle('active', selectedHomeMode === 'endless');
  tapStageCta.classList.toggle('endless-active', selectedHomeMode === 'endless');
  $('btn-play-campaign-label').textContent = `▶ ${t('ctaTapToDive')}`;
  $('btn-play-campaign-sub').textContent =
    selectedHomeMode === 'endless'
      ? `∞ ${t('endlessBtn')} • ${t('endlessSub', { m: save.endlessBestDepth })}`
      : `${t('hudLv', { n: nextLv.id })} • ${levelTitleLoc(nextLv.id, nextLv.title)} • ${nextLv.depth}m`;

  const affordable = countAffordableUpgrades(save);
  const shopBadge = $('shop-badge');
  if (affordable > 0) {
    shopBadge.textContent = `${affordable}`;
    shopBadge.classList.remove('hidden');
  } else {
    shopBadge.classList.add('hidden');
  }

  const eqChar =
    CHARACTER_SPECS.find((c) => c.id === save.equippedCharacter) ?? CHARACTER_SPECS[0];
  const charLoc = CHAR_LOC_KEYS[eqChar.id];
  $('menu-char-label').innerHTML = `${getWispIconSvg(eqChar.id, 'char-chip-svg')} ${charLoc ? t(charLoc.name) : eqChar.name}`;

  if (activeHomeTab !== 'dive') {
    renderHomePanel();
  }
  refreshMissionUI();
  refreshSoundLabels();
  refreshCamLabels();
}

function setHomeTab(tab: HomeTab, _animate = true): void {
  activeHomeTab = tab;
  $('home-tab-tasks').classList.toggle('active', tab === 'tasks');
  $('home-tab-upgrades').classList.toggle('active', tab === 'upgrades');
  $('home-tab-wisps').classList.toggle('active', tab === 'wisps');
  $('home-tab-skins').classList.toggle('active', tab === 'skins');
  $('subtab-tasks').classList.toggle('active', tab === 'tasks');
  $('subtab-upgrades').classList.toggle('active', tab === 'upgrades');
  $('subtab-wisps').classList.toggle('active', tab === 'wisps');
  $('subtab-skins').classList.toggle('active', tab === 'skins');

  const isDive = tab === 'dive';
  screenMenu.classList.toggle('panel-open', !isDive);
  engine.setMenuShowcaseFocus(!isDive);
  drawerBackdrop.classList.toggle('hidden', isDive);

  if (!isDive) {
    homeTabPanel.classList.remove('top-tasks', 'top-upgrades', 'top-wisps', 'top-skins');
    homeTabPanel.classList.add(`top-${tab}`);
    renderHomePanel();
  }
}

function refreshMissionUI(): void {
  const save = saveManager.get();
  const mission = DAILY_MISSIONS[save.missionIndex % DAILY_MISSIONS.length];
  const progress = Math.min(mission.target, save.missionProgress);
  const readyToClaim = progress >= mission.target && !save.missionClaimed;
  $('mission-badge').classList.toggle('hidden', !readyToClaim);
}

function updateMissionProgressFromRun(stats: {
  depthReached: number;
  noHit: boolean;
  pearls: number;
  nearMisses: number;
  score: number;
}): void {
  const save = saveManager.get();
  if (save.missionClaimed) return;
  const mission = DAILY_MISSIONS[save.missionIndex % DAILY_MISSIONS.length];
  let achieved = 0;
  if (mission.kind === 'noHitDepth') {
    achieved = stats.noHit ? stats.depthReached : 0;
  } else if (mission.kind === 'runPears') {
    achieved = stats.pearls;
  } else if (mission.kind === 'runNearMiss') {
    achieved = stats.nearMisses;
  } else if (mission.kind === 'runScore') {
    achieved = stats.score;
  }
  if (achieved > save.missionProgress) {
    save.missionProgress = Math.min(mission.target, achieved);
  }
}

function refreshSoundLabels(): void {
  const save = saveManager.get();
  $('btn-menu-sound').classList.toggle('active', !save.mutedByUser);
  $('btn-hud-sound').textContent = save.mutedByUser ? '🔇' : '🔊';
}

function refreshCamLabels(): void {
  const mode = saveManager.get().cameraMode;
  const label = mode === 'pod' ? `🎥 ${t('camSpirit')}` : `🎥 ${t('camFirst')}`;
  $('btn-menu-cam').textContent = label;
  $('btn-hud-cam').textContent = label;
}

function toggleSound(): void {
  soundEngine.unlock();
  const save = saveManager.get();
  save.mutedByUser = !save.mutedByUser;
  soundEngine.setUserMuted(save.mutedByUser);
  if (!save.mutedByUser) soundEngine.playClick();
  saveManager.persist();
  refreshSoundLabels();
}

function toggleCamera(): void {
  soundEngine.playClick();
  const save = saveManager.get();
  save.cameraMode = save.cameraMode === 'pod' ? 'firstPerson' : 'pod';
  engine.setCameraMode(save.cameraMode);
  saveManager.persist();
  refreshCamLabels();
}

function startLevelRun(levelId: number): void {
  soundEngine.unlock();
  soundEngine.playClick();
  currentMode = 'level';
  currentLevelId = levelId;
  userPaused = false;
  closeAllModals();
  screenMenu.classList.remove('active');
  screenHud.classList.remove('hidden');
  engine.setPaused(ytPlayables.isPaused());
  engine.startLevel(levelId);
}

function startEndlessRun(): void {
  soundEngine.unlock();
  soundEngine.playClick();
  currentMode = 'endless';
  userPaused = false;
  closeAllModals();
  screenMenu.classList.remove('active');
  screenHud.classList.remove('hidden');
  engine.setPaused(ytPlayables.isPaused());
  engine.startEndless();
}

function closeAllModals(): void {
  drawerBackdrop.classList.add('hidden');
  modalSettings.classList.add('hidden');
  modalLevels.classList.add('hidden');
  modalPause.classList.add('hidden');
  modalClear.classList.add('hidden');
  modalGameOver.classList.add('hidden');
}

function slamElement(el: HTMLElement): void {
  el.animate(
    [
      {
        opacity: 0.35,
        transform: 'translateY(-55vh) scaleX(0.95) scaleY(1.06)',
        offset: 0,
        easing: 'cubic-bezier(0.55, 0.05, 0.9, 0.3)',
      },
      {
        opacity: 1,
        transform: 'translateY(10px) scaleX(1.04) scaleY(0.95)',
        offset: 0.68,
      },
      {
        opacity: 1,
        transform: 'translateY(-4px) scaleX(0.99) scaleY(1.02)',
        offset: 0.86,
      },
      {
        opacity: 1,
        transform: 'translateY(0) scale(1, 1)',
        offset: 1,
      },
    ],
    { duration: 350, easing: 'ease-out', fill: 'none' }
  );
}

function openModalWithSlam(backdrop: HTMLElement): void {
  backdrop.classList.remove('hidden');
  const card = backdrop.querySelector('.modal-card') as HTMLElement | null;
  if (card) slamElement(card);
}

function animateSlotBar(
  fillEl: HTMLElement,
  confettiHost: HTMLElement,
  targetPct: number,
  crossedThreshold: boolean
): void {
  const clamped = Math.max(4, Math.min(100, Math.round(targetPct)));
  confettiHost.innerHTML = '';
  fillEl.animate(
    [
      { width: '0%', offset: 0 },
      { width: `${clamped}%`, offset: 1 },
    ],
    { duration: 430, easing: 'cubic-bezier(0.18, 0.88, 0.32, 1)', fill: 'forwards' }
  );

  if (crossedThreshold) {
    window.setTimeout(() => {
      const colors = ['#FFD166', '#FF9F1C', '#7CE8FF', '#FFF3B0'];
      for (let i = 0; i < 14; i++) {
        const spark = document.createElement('span');
        spark.className = 'ui-spark';
        spark.style.left = `${clamped}%`;
        spark.style.background = colors[i % colors.length];
        confettiHost.appendChild(spark);

        const angle = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const dist = 18 + Math.random() * 28;
        const tx = Math.cos(angle) * dist;
        const ty = Math.sin(angle) * dist - 8;
        spark.animate(
          [
            { opacity: 1, transform: 'translate(-50%, -50%) scale(1.2) rotate(0deg)' },
            {
              opacity: 0,
              transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0.3) rotate(${Math.round(Math.random() * 180)}deg)`,
            },
          ],
          { duration: 460, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
        );
      }
    }, 360);
  }
}

function exitToMenu(): void {
  soundEngine.playClick();
  userPaused = false;
  window.clearTimeout(retryBreatheTimeout);
  $('btn-go-retry').classList.remove('breathing');
  closeAllModals();
  screenHud.classList.add('hidden');
  screenMenu.classList.add('active');
  setHomeTab('dive', false);
  engine.setPaused(false);
  engine.returnToMenuShowcase();
  refreshMenuUI();
  const menuCenter = screenMenu.querySelector('.menu-center') as HTMLElement | null;
  if (menuCenter) slamElement(menuCenter);
}

function updateHudUI(hud: HudSnapshot): void {
  const biomeEl = $('hud-biome');
  biomeEl.textContent =
    hud.mode === 'level'
      ? `${t('hudLv', { n: hud.levelId })} • ${hud.biomeName}`
      : `${t('hudEndless')} • ${hud.biomeName}`;
  biomeEl.style.color = hud.accentHex;

  hudScoreEl.textContent = `${hud.score}`;
  hudComboEl.classList.remove('heat-cool', 'heat-warm', 'heat-hot', 'heat-inferno');
  if (hud.combo > 1) {
    hudComboEl.textContent = `x${hud.combo}`;
    hudComboEl.classList.remove('hidden');
    if (hud.combo >= 8) hudComboEl.classList.add('heat-inferno');
    else if (hud.combo >= 5) hudComboEl.classList.add('heat-hot');
    else if (hud.combo >= 3) hudComboEl.classList.add('heat-warm');
    else hudComboEl.classList.add('heat-cool');
  } else {
    hudComboEl.classList.add('hidden');
  }

  $('hud-pearls').textContent = `${hud.pearls}`;
  $('hud-shields').textContent = `${hud.shields}`;

  // Iconic Shield Hearts
  const heartsEl = $('hud-hearts');
  const maxHearts = Math.max(1, hud.maxShields);
  let heartsHtml = '';
  for (let i = 0; i < maxHearts; i++) {
    heartsHtml += i < hud.shields ? '<span class="heart full">♥</span>' : '<span class="heart empty">♡</span>';
  }
  heartsEl.innerHTML = `${heartsHtml}<span id="hud-shields" class="sr-only-num">${hud.shields}</span>`;

  // Color-shifting Speedometer
  $('hud-speed').textContent = `${hud.speedMps} m/s`;
  const speedPct = Math.max(8, Math.min(100, ((hud.speedMps - 24) / 44) * 100));
  const speedBar = $('hud-speed-bar');
  speedBar.style.width = `${speedPct}%`;
  speedBar.style.background =
    hud.speedMps >= 52
      ? '#FF3B5C'
      : hud.speedMps >= 40
        ? '#FF9F1C'
        : '#34d399';

  // Slim Vertical Depth / Altitude Rail
  const depthFill = $('hud-depth-fill');
  const depthMarker = $('hud-depth-marker');
  const poolIcon = $('hud-pool-icon');
  if (hud.mode === 'level' && hud.totalDepth > 0) {
    const pct = Math.min(100, (hud.depthMeters / hud.totalDepth) * 100);
    $('hud-depth-label').textContent = `${hud.remainingMeters}m`;
    depthFill.style.height = `${pct}%`;
    depthMarker.style.top = `${pct}%`;
    poolIcon.classList.remove('hidden');
  } else {
    const segPct = ((hud.depthMeters % 350) / 350) * 100;
    $('hud-depth-label').textContent = `${hud.depthMeters}m`;
    depthFill.style.height = `${segPct}%`;
    depthMarker.style.top = `${segPct}%`;
    poolIcon.classList.add('hidden');
  }

  // Flashing Bottom-Edge Hazard Warning Indicator
  const warnEl = $('hud-warning');
  if (hud.warning.active) {
    warnEl.classList.remove('hidden');
    warnEl.style.left = `${50 + hud.warning.xNorm * 34}%`;
    warnEl.style.transform = `translateX(-50%) scale(${1 + hud.warning.urgency * 0.28})`;
  } else {
    warnEl.classList.add('hidden');
  }

  $('hud-brake-fill').style.width = `${Math.round(hud.brakeEnergy * 100)}%`;
  brakeBtn.classList.toggle('active', hud.isBraking);
}

function triggerScorePop(): void {
  scorePopAnim?.cancel();
  scorePopAnim = hudScoreEl.animate(
    [
      { transform: 'scale(1.3)', offset: 0 },
      { transform: 'scale(1.3)', offset: 0.24 },
      {
        transform: 'scale(1)',
        offset: 1,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    ],
    { duration: 210, fill: 'none' }
  );
}

function triggerPearPop(): void {
  pearPopAnim?.cancel();
  pearPopAnim = hudPearIcon.animate(
    [
      { transform: 'scale(1.25, 0.82)', offset: 0 },
      { transform: 'scale(0.92, 1.25)', offset: 0.35 },
      {
        transform: 'scale(1, 1)',
        offset: 1,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    ],
    { duration: 240, fill: 'none' }
  );
}

function triggerNearMissCallout(label: string, color: string): void {
  hudCallout.textContent = label;
  hudCallout.style.color = color;
  calloutAnim?.cancel();
  calloutAnim = hudCallout.animate(
    [
      {
        opacity: 1,
        transform: 'translate(-50%, 8px) skewX(-8deg) scale(1.24, 1.04)',
        offset: 0,
      },
      {
        opacity: 1,
        transform: 'translate(-50%, -10px) skewX(-8deg) scale(0.96, 1.11)',
        offset: 0.3,
      },
      {
        opacity: 0,
        transform: 'translate(-50%, -34px) skewX(-8deg) scale(0.9, 1.14)',
        offset: 1,
      },
    ],
    { duration: 500, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
  );
}

function showToast(text: string, color = '#38bdf8', momentum = false): void {
  hudToast.textContent = text;
  hudToast.style.color = color;
  hudToast.style.borderColor = color;
  hudToast.classList.toggle('momentum', momentum);
  hudToast.classList.add('show');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    hudToast.classList.remove('show');
  }, 1500);
}

async function handleLevelClear(res: LevelClearResult): Promise<void> {
  lastClearResult = res;
  const save = saveManager.get();
  const prevBest = save.levelBestScores[String(res.levelId)] ?? 0;
  const newlyUnlocked =
    res.levelId >= save.unlockedLevel && res.levelId < HANDCRAFTED_LEVELS.length;
  const beatBest = res.score > prevBest;

  save.pearls += res.pearls;
  const isNewHigh = res.score > save.highScore;
  save.highScore = Math.max(save.highScore, res.score);
  save.levelBestScores[String(res.levelId)] = Math.max(prevBest, res.score);
  save.levelStars[String(res.levelId)] = Math.max(
    save.levelStars[String(res.levelId)] ?? 0,
    res.stars
  );
  if (newlyUnlocked) {
    save.unlockedLevel = res.levelId + 1;
  }

  updateMissionProgressFromRun({
    depthReached: res.depthReached,
    noHit: res.noHit,
    pearls: res.pearls,
    nearMisses: res.nearMisses,
    score: res.score,
  });

  await saveManager.persist();
  ytPlayables.sendScore(res.score);

  const locTitle = levelTitleLoc(res.levelId, res.title);
  $('clear-title').textContent = t('levelCleared', { title: locTitle });
  $('clear-stars').textContent = '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars);
  $('clear-score').textContent = `${res.score}`;
  $('clear-new-badge').classList.toggle('hidden', !beatBest && !isNewHigh);
  $('clear-time').textContent = `${res.timeSeconds}s`;
  $('clear-pearls').textContent = `+${res.pearls}`;
  $('clear-nearmiss').textContent = `${res.nearMisses}`;

  // Progress bar toward Next Level or Next Spirit Skin unlock
  const nextLockedSkin = SPIRIT_SKINS.find((sk) => !save.unlockedSkins.includes(sk.id));
  let slotPct = 100;
  if (newlyUnlocked) {
    slotPct = 100;
    $('clear-slot-label').textContent = t('nextLevelUnlock', { n: res.levelId + 1 });
  } else if (nextLockedSkin) {
    slotPct = Math.min(100, (save.pearls / nextLockedSkin.cost) * 100);
    $('clear-slot-label').textContent = t('nextSkinLabel', {
      name: nextLockedSkin.name.toUpperCase(),
    });
  } else {
    const targetScore = Math.max(res.score, prevBest, 1000);
    slotPct = beatBest ? 100 : (res.score / targetScore) * 100;
    $('clear-slot-label').textContent = beatBest
      ? t('newBestScore')
      : t('bestScoreGoal', { n: prevBest });
  }
  $('clear-slot-value').textContent = `${Math.round(slotPct)}%`;

  const dblBtn = $('btn-double-pearls') as HTMLButtonElement;
  dblBtn.disabled = false;
  dblBtn.textContent = `🎬 ${t('watchDoublePears', { n: res.pearls })}`;
  dblBtn.classList.remove('hidden');

  const nextBtn = $('btn-clear-next');
  nextBtn.textContent =
    res.levelId < HANDCRAFTED_LEVELS.length
      ? t('nextLevelBtn', { n: res.levelId + 1 })
      : t('endlessNextBtn');

  openModalWithSlam(modalClear);
  animateSlotBar(
    $('clear-slot-fill'),
    $('clear-slot-confetti'),
    slotPct,
    newlyUnlocked || beatBest
  );
}

async function handleGameOver(res: GameOverResult): Promise<void> {
  lastGameOverResult = res;
  const save = saveManager.get();
  const prevEndlessBest = save.endlessBestScore;
  const beatEndless = res.mode === 'endless' && res.score > prevEndlessBest;
  const isNewHigh = res.score > save.highScore;

  save.pearls += res.pearls;
  save.highScore = Math.max(save.highScore, res.score);
  if (res.mode === 'endless') {
    save.endlessBestDepth = Math.max(save.endlessBestDepth, res.depthReached);
    save.endlessBestScore = Math.max(save.endlessBestScore, res.score);
  }
  updateMissionProgressFromRun({
    depthReached: res.depthReached,
    noHit: false,
    pearls: res.pearls,
    nearMisses: res.nearMisses,
    score: res.score,
  });
  await saveManager.persist();
  ytPlayables.sendScore(res.score);

  $('gameover-title').textContent =
    res.mode === 'endless'
      ? t('endlessEnded')
      : t('levelFailed', { title: levelTitleLoc(currentLevelId, res.title) });
  $('gameover-reason').textContent = res.reason;
  $('go-depth').textContent =
    res.totalDepth > 0 ? `${res.depthReached}/${res.totalDepth}m` : `${res.depthReached}m`;
  $('go-score').textContent = `${res.score}`;
  $('go-new-badge').classList.toggle('hidden', !beatEndless && !isNewHigh);
  $('go-pearls').textContent = `+${res.pearls}`;
  $('go-nearmiss').textContent = `${res.nearMisses}`;

  let slotPct = 0;
  if (res.mode === 'level' && res.totalDepth > 0) {
    slotPct = (res.depthReached / res.totalDepth) * 100;
    $('go-slot-label').textContent = t('depthToPool');
    $('go-slot-value').textContent = `${Math.round(slotPct)}%`;
  } else {
    const goal = Math.max(500, prevEndlessBest);
    slotPct = beatEndless ? 100 : (res.score / goal) * 100;
    $('go-slot-label').textContent = beatEndless
      ? t('newEndlessBest')
      : t('endlessBestGoal', { n: goal });
    $('go-slot-value').textContent = `${Math.round(slotPct)}%`;
  }

  const reviveBtn = $('btn-revive-ad') as HTMLButtonElement;
  if (res.canRevive) {
    reviveBtn.classList.remove('hidden');
    reviveBtn.disabled = false;
    reviveBtn.textContent = `🎬 ${t('watchRevive')}`;
  } else {
    reviveBtn.classList.add('hidden');
  }

  const retryBtn = $('btn-go-retry');
  retryBtn.classList.remove('breathing');
  window.clearTimeout(retryBreatheTimeout);
  retryBreatheTimeout = window.setTimeout(() => {
    retryBtn.classList.add('breathing');
  }, 500);

  openModalWithSlam(modalGameOver);
  animateSlotBar(
    $('go-slot-fill'),
    $('go-slot-confetti'),
    slotPct,
    beatEndless
  );
}

function renderLevelsModal(): void {
  const save = saveManager.get();
  const grid = $('levels-grid');
  grid.innerHTML = '';

  for (const lv of HANDCRAFTED_LEVELS) {
    const locked = lv.id > save.unlockedLevel;
    const stars = save.levelStars[String(lv.id)] ?? 0;
    const best = save.levelBestScores[String(lv.id)] ?? 0;
    const theme = BIOME_THEMES[lv.biome];

    const isCurrent = !locked && lv.id === save.unlockedLevel;
    const tile = document.createElement('button');
    tile.className = `level-node${locked ? ' locked' : isCurrent ? ' current' : ''}`;
    const locTitle = levelTitleLoc(lv.id, lv.title);
    const locSub = levelSubLoc(lv.id, theme.subtitle);
    tile.innerHTML = `
      <div class="node-marker">${lv.id}</div>
      <div class="node-body">
        <div class="node-top">
          <span class="level-name">${locTitle}</span>
          <span class="node-depth">${lv.depth}m</span>
        </div>
        <div class="level-meta">${best > 0 ? t('bestLabel', { n: best }) : locSub}</div>
        <div class="level-stars">${locked ? `🔒 ${t('statusLocked')}` : '★'.repeat(stars) + '☆'.repeat(3 - stars)}</div>
      </div>
    `;
    if (!locked) {
      tile.onclick = () => startLevelRun(lv.id);
    }
    grid.appendChild(tile);
  }

  // Deepest node: Endless Abyss
  const endlessNode = document.createElement('button');
  endlessNode.className = 'level-node endless-node';
  endlessNode.innerHTML = `
    <div class="node-marker">∞</div>
    <div class="node-body">
      <div class="node-top">
        <span class="level-name">${t('endlessBtn')}</span>
        <span class="node-depth">${t('endlessSub', { m: save.endlessBestDepth })}</span>
      </div>
      <div class="level-meta">${t('endlessSubMap')}</div>
    </div>
  `;
  endlessNode.onclick = startEndlessRun;
  grid.appendChild(endlessNode);
}

function renderHomePanel(): void {
  if (activeHomeTab === 'dive') return;
  const save = saveManager.get();
  $('drawer-pearls').textContent = `${save.pearls}`;

  const panelTitle = $('home-panel-title');
  if (activeHomeTab === 'tasks') panelTitle.textContent = `🎯 ${t('tabTasks')}`;
  else if (activeHomeTab === 'upgrades') panelTitle.textContent = `⚙️ ${t('tabUpgrades')}`;
  else if (activeHomeTab === 'wisps') panelTitle.textContent = `👤 ${t('tabWisps')}`;
  else panelTitle.textContent = `✨ ${t('tabSkins')}`;

  $('tasks-grid').classList.toggle('hidden', activeHomeTab !== 'tasks');
  $('upgrades-grid').classList.toggle('hidden', activeHomeTab !== 'upgrades');
  $('chars-grid').classList.toggle('hidden', activeHomeTab !== 'wisps');
  $('skins-char-banner').classList.toggle('hidden', activeHomeTab !== 'skins');
  $('skins-grid').classList.toggle('hidden', activeHomeTab !== 'skins');

  // 0. Tasks Tab
  const tasksGrid = $('tasks-grid');
  tasksGrid.innerHTML = '';
  const activeIdx = save.missionIndex % DAILY_MISSIONS.length;
  for (let offset = 0; offset < DAILY_MISSIONS.length; offset++) {
    const idx = (activeIdx + offset) % DAILY_MISSIONS.length;
    const mission = DAILY_MISSIONS[idx];
    const isActive = offset === 0;
    const progress = isActive ? Math.min(mission.target, save.missionProgress) : 0;
    const pct = Math.round((progress / mission.target) * 100);
    const ready = isActive && progress >= mission.target && !save.missionClaimed;
    const misText = MISSION_LOC_KEYS[mission.id] ? t(MISSION_LOC_KEYS[mission.id]) : mission.title;

    const card = document.createElement('div');
    card.className = `task-card${isActive ? ' active-task' : ' queued-task'}${ready ? ' ready-task' : ''}`;
    card.innerHTML = `
      <div class="task-head">
        <span class="task-status-pill">${ready ? t('taskReady') : isActive ? t('taskActive') : t('taskQueued')}</span>
        <span class="task-reward-pill">+${mission.reward} ${PEAR_SVG_SMALL}</span>
      </div>
      <div class="task-title">${misText}</div>
      <div class="task-progress-row">
        <div class="task-track">
          <div class="task-fill" style="width:${pct}%"></div>
        </div>
        <span class="task-count">${progress}/${mission.target}</span>
      </div>
    `;

    if (ready) {
      const claimBtn = document.createElement('button');
      claimBtn.type = 'button';
      claimBtn.className = 'gold-slab-btn sm full';
      claimBtn.textContent = `🎁 ${t('missionClaim', { n: mission.reward })}`;
      claimBtn.onclick = async () => {
        soundEngine.playRewardEarned();
        save.pearls += mission.reward;
        save.missionIndex = (save.missionIndex + 1) % DAILY_MISSIONS.length;
        save.missionProgress = 0;
        save.missionClaimed = false;
        await saveManager.persist();
        renderHomePanel();
        refreshMenuUI();
      };
      card.appendChild(claimBtn);
    }

    tasksGrid.appendChild(card);
  }

  // 1. Wisps Tab
  const charsGrid = $('chars-grid');
  charsGrid.innerHTML = '';
  for (const ch of CHARACTER_SPECS) {
    const unlocked = save.unlockedCharacters.includes(ch.id);
    const equipped = save.equippedCharacter === ch.id;
    const canAfford = !unlocked && save.pearls >= ch.cost;
    const chKeys = CHAR_LOC_KEYS[ch.id];
    const chName = chKeys ? t(chKeys.name) : ch.name;
    const chDesc = chKeys ? t(chKeys.desc) : ch.desc;

    const card = document.createElement('div');
    card.className = `upgrade-card${equipped ? ' equipped' : ''}`;
    card.innerHTML = `
      <div class="upgrade-top">
        <div class="upgrade-icon">${getWispIconSvg(ch.id)}</div>
        <div>
          <div class="upgrade-title">${chName} <span class="rarity-tag">${ch.tag}</span></div>
          <div class="upgrade-desc">${chDesc}</div>
        </div>
      </div>
      <div class="upgrade-footer">
        <span class="upgrade-lv" style="color:${ch.accentCss}">${equipped ? t('statusSelected') : unlocked ? t('statusUnlocked') : t('statusLocked')}</span>
        <button class="upgrade-buy${equipped ? ' is-active' : ''}" ${equipped || (!unlocked && !canAfford) ? 'disabled' : ''}>
          ${equipped ? t('btnActive') : unlocked ? t('btnSelect') : `${PEAR_SVG_SMALL} ${ch.cost}`}
        </button>
      </div>
    `;

    const btn = card.querySelector('.upgrade-buy') as HTMLButtonElement;
    btn.onclick = async () => {
      if (equipped) return;
      soundEngine.playClick();
      if (!unlocked) {
        if (save.pearls < ch.cost) return;
        save.pearls -= ch.cost;
        save.unlockedCharacters.push(ch.id);
        if (!save.unlockedSkins.includes(ch.defaultSkinId)) {
          save.unlockedSkins.push(ch.defaultSkinId);
        }
      }
      save.equippedCharacter = ch.id;
      save.equippedSkin = save.equippedSkinByChar[ch.id] ?? ch.defaultSkinId;
      engine.applyEquippedSkin();
      await saveManager.persist();
      renderHomePanel();
      refreshMenuUI();
    };
    charsGrid.appendChild(card);
  }

  // 2. Upgrades Tab
  const grid = $('upgrades-grid');
  grid.innerHTML = '';

  for (const spec of UPGRADE_SPECS) {
    const lv = save.upgrades[spec.key];
    const isMax = lv >= spec.maxLevel;
    const cost = getUpgradeCost(spec, lv);
    const canAfford = !isMax && save.pearls >= cost;
    const uKeys = UPGRADE_LOC_KEYS[spec.key];
    const uTitle = uKeys ? t(uKeys.title) : spec.title;
    const uDesc = uKeys ? t(uKeys.desc) : spec.desc;

    const card = document.createElement('div');
    card.className = 'upgrade-card';
    card.innerHTML = `
      <div class="upgrade-top">
        <div class="upgrade-icon">${spec.icon}</div>
        <div>
          <div class="upgrade-title">${uTitle}</div>
          <div class="upgrade-desc">${uDesc}</div>
        </div>
      </div>
      <div class="upgrade-footer">
        <span class="upgrade-lv" style="color:${spec.accent}">${t('lvShort', { lv, max: spec.maxLevel })}</span>
        <button class="upgrade-buy${isMax ? ' is-active' : ''}" ${canAfford ? '' : 'disabled'}>
          ${isMax ? t('btnMaxed') : `${PEAR_SVG_SMALL} ${cost}`}
        </button>
      </div>
    `;

    const buyBtn = card.querySelector('.upgrade-buy') as HTMLButtonElement;
    buyBtn.onclick = async () => {
      if (isMax || save.pearls < cost) return;
      soundEngine.playClick();
      save.pearls -= cost;
      save.upgrades[spec.key] = lv + 1;
      await saveManager.persist();
      renderHomePanel();
      refreshMenuUI();
    };
    grid.appendChild(card);
  }

  // 3. Skins Tab (for currently equipped character)
  const activeChar =
    CHARACTER_SPECS.find((c) => c.id === save.equippedCharacter) ?? CHARACTER_SPECS[0];
  const activeCharKeys = CHAR_LOC_KEYS[activeChar.id];
  const activeCharName = activeCharKeys ? t(activeCharKeys.name) : activeChar.name;
  $('skins-char-banner').innerHTML = `${getWispIconSvg(activeChar.id, 'char-chip-svg')} ${t('skinsFor', { name: activeCharName })}`;

  const skinsGrid = $('skins-grid');
  skinsGrid.innerHTML = '';
  const charSkins = SPIRIT_SKINS.filter((s) => s.characterId === save.equippedCharacter);
  const currentSkinId = save.equippedSkinByChar[save.equippedCharacter] ?? activeChar.defaultSkinId;

  for (const skin of charSkins) {
    const unlocked = save.unlockedSkins.includes(skin.id);
    const equipped = currentSkinId === skin.id;
    const canAfford = !unlocked && save.pearls >= skin.cost;

    const card = document.createElement('div');
    card.className = `upgrade-card${equipped ? ' equipped' : ''}`;
    card.innerHTML = `
      <div class="upgrade-top">
        <div class="skin-swatch" style="background:${skin.accentCss};box-shadow:0 0 12px ${skin.accentCss}55"></div>
        <div>
          <div class="upgrade-title">${skin.name} <span class="rarity-tag">${skin.rarity}</span></div>
          <div class="upgrade-desc">${skin.statNote}</div>
        </div>
      </div>
      <div class="upgrade-footer">
        <span class="upgrade-lv" style="color:${skin.accentCss}">${equipped ? t('statusEquipped') : unlocked ? t('statusUnlocked') : t('statusLocked')}</span>
        <button class="upgrade-buy${equipped ? ' is-active' : ''}" ${equipped || (!unlocked && !canAfford) ? 'disabled' : ''}>
          ${equipped ? t('btnActive') : unlocked ? t('btnEquip') : `${PEAR_SVG_SMALL} ${skin.cost}`}
        </button>
      </div>
    `;

    const btn = card.querySelector('.upgrade-buy') as HTMLButtonElement;
    btn.onclick = async () => {
      if (equipped) return;
      soundEngine.playClick();
      if (!unlocked) {
        if (save.pearls < skin.cost) return;
        save.pearls -= skin.cost;
        save.unlockedSkins.push(skin.id);
      }
      save.equippedSkinByChar[save.equippedCharacter] = skin.id;
      save.equippedSkin = skin.id;
      engine.applyEquippedSkin();
      await saveManager.persist();
      renderHomePanel();
      refreshMenuUI();
    };
    skinsGrid.appendChild(card);
  }
}

function wireButtons(): void {
  $('btn-menu-sound').onclick = toggleSound;
  $('btn-hud-sound').onclick = toggleSound;
  $('btn-menu-cam').onclick = toggleCamera;
  $('btn-hud-cam').onclick = toggleCamera;

  $('btn-play-campaign').onclick = () => {
    if (selectedHomeMode === 'endless') {
      startEndlessRun();
      return;
    }
    const nextLv = Math.min(HANDCRAFTED_LEVELS.length, saveManager.get().unlockedLevel);
    startLevelRun(nextLv);
  };
  $('btn-play-endless').onclick = startEndlessRun;

  $('btn-play-campaign-sub').onclick = (e: MouseEvent) => {
    e.stopPropagation();
    soundEngine.playClick();
    renderLevelsModal();
    openModalWithSlam(modalLevels);
  };
  $('btn-open-map').onclick = () => {
    soundEngine.playClick();
    renderLevelsModal();
    openModalWithSlam(modalLevels);
  };
  $('btn-close-levels').onclick = () => {
    soundEngine.playClick();
    modalLevels.classList.add('hidden');
  };
  modalLevels.onclick = (e: MouseEvent) => {
    if (e.target === modalLevels) {
      soundEngine.playClick();
      modalLevels.classList.add('hidden');
    }
  };

  $('btn-menu-settings').onclick = () => {
    soundEngine.playClick();
    toggleLangMenu(false);
    modalSettings.classList.remove('hidden');
  };
  $('btn-close-settings').onclick = () => {
    soundEngine.playClick();
    toggleLangMenu(false);
    modalSettings.classList.add('hidden');
  };
  modalSettings.onclick = (e: MouseEvent) => {
    if (e.target === modalSettings) {
      soundEngine.playClick();
      toggleLangMenu(false);
      modalSettings.classList.add('hidden');
    }
  };
  drawerBackdrop.onclick = (e: MouseEvent) => {
    if (e.target === drawerBackdrop) {
      soundEngine.playClick();
      setHomeTab('dive');
    }
  };
  $('btn-lang-toggle').onclick = () => {
    soundEngine.playClick();
    toggleLangMenu();
  };

  $('home-tab-tasks').onclick = () => {
    soundEngine.playClick();
    setHomeTab(activeHomeTab === 'tasks' ? 'dive' : 'tasks');
  };
  $('home-tab-upgrades').onclick = () => {
    soundEngine.playClick();
    setHomeTab(activeHomeTab === 'upgrades' ? 'dive' : 'upgrades');
  };
  $('home-tab-wisps').onclick = () => {
    soundEngine.playClick();
    setHomeTab(activeHomeTab === 'wisps' ? 'dive' : 'wisps');
  };
  $('home-tab-skins').onclick = () => {
    soundEngine.playClick();
    setHomeTab(activeHomeTab === 'skins' ? 'dive' : 'skins');
  };
  $('subtab-tasks').onclick = () => {
    soundEngine.playClick();
    setHomeTab('tasks');
  };
  $('subtab-upgrades').onclick = () => {
    soundEngine.playClick();
    setHomeTab('upgrades');
  };
  $('subtab-wisps').onclick = () => {
    soundEngine.playClick();
    setHomeTab('wisps');
  };
  $('subtab-skins').onclick = () => {
    soundEngine.playClick();
    setHomeTab('skins');
  };
  $('btn-close-home-panel').onclick = () => {
    soundEngine.playClick();
    setHomeTab('dive');
  };
  $('btn-mode-normal').onclick = () => {
    soundEngine.playClick();
    selectedHomeMode = 'level';
    refreshMenuUI();
    renderLevelsModal();
    openModalWithSlam(modalLevels);
  };
  $('btn-mode-endless').onclick = () => {
    soundEngine.playClick();
    selectedHomeMode = 'endless';
    refreshMenuUI();
  };
  screenMenu.addEventListener('pointermove', (e: PointerEvent) => {
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    engine.setMenuPointer(nx, ny);
  });
  $('btn-reward-pearls').onclick = async () => {
    soundEngine.playClick();
    const res = await ytPlayables.requestRewardedAd(
      'abyss-supply-pearls-v1',
      t('supplyDropTitle')
    );
    if (res.rewarded) {
      soundEngine.playRewardEarned();
      const save = saveManager.get();
      save.pearls += 100;
      await saveManager.persist();
      renderHomePanel();
      refreshMenuUI();
      showToast(t('missionCompleteToast'), '#FFD166');
    }
  };

  $('btn-hud-pause').onclick = () => {
    soundEngine.playClick();
    userPaused = true;
    engine.setPaused(true);
    $('pause-badge').textContent =
      currentMode === 'endless'
        ? `⏸ ${t('hudEndless')}`
        : `⏸ ${t('hudLv', { n: currentLevelId })}`;
    openModalWithSlam(modalPause);
  };

  $('btn-resume').onclick = () => {
    soundEngine.playClick();
    userPaused = false;
    modalPause.classList.add('hidden');
    engine.setPaused(ytPlayables.isPaused());
  };

  $('btn-pause-restart').onclick = () => {
    if (currentMode === 'level') startLevelRun(currentLevelId);
    else startEndlessRun();
  };

  $('btn-pause-menu').onclick = exitToMenu;
  $('btn-clear-menu').onclick = exitToMenu;
  $('btn-go-menu').onclick = exitToMenu;

  $('btn-double-pearls').onclick = async () => {
    if (!lastClearResult) return;
    const btn = $('btn-double-pearls') as HTMLButtonElement;
    btn.disabled = true;
    const res = await ytPlayables.requestRewardedAd(
      'abyss-double-pearls-v1',
      `2× Spirit Pears (+${lastClearResult.pearls})`
    );
    if (res.rewarded) {
      soundEngine.playRewardEarned();
      const save = saveManager.get();
      save.pearls += lastClearResult.pearls;
      await saveManager.persist();
      $('clear-pearls').textContent = `+${lastClearResult.pearls * 2}`;
      btn.textContent = t('doublePearsClaimed');
      refreshMenuUI();
    } else {
      btn.disabled = false;
    }
  };

  $('btn-clear-next').onclick = async () => {
    soundEngine.playClick();
    await ytPlayables.requestInterstitialAd('level_clear_next', true);
    if (currentLevelId < HANDCRAFTED_LEVELS.length) {
      startLevelRun(currentLevelId + 1);
    } else {
      startEndlessRun();
    }
  };

  $('btn-revive-ad').onclick = async () => {
    if (!lastGameOverResult?.canRevive) return;
    const btn = $('btn-revive-ad') as HTMLButtonElement;
    btn.disabled = true;
    const res = await ytPlayables.requestRewardedAd(
      'abyss-revive-checkpoint-v1',
      'Rescue Shield Revive'
    );
    if (res.rewarded) {
      soundEngine.playRewardEarned();
      modalGameOver.classList.add('hidden');
      engine.reviveRun();
    } else {
      btn.disabled = false;
    }
  };

  $('btn-go-retry').onclick = async () => {
    soundEngine.playClick();
    window.clearTimeout(retryBreatheTimeout);
    $('btn-go-retry').classList.remove('breathing');
    await ytPlayables.requestInterstitialAd('game_over_retry', true);
    if (currentMode === 'level') startLevelRun(currentLevelId);
    else startEndlessRun();
  };

  // Aero-Brake hold button (touch & mouse)
  const startBrake = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    engine.setTouchBraking(true);
  };
  const stopBrake = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    engine.setTouchBraking(false);
  };
  brakeBtn.addEventListener('pointerdown', startBrake);
  brakeBtn.addEventListener('pointerup', stopBrake);
  brakeBtn.addEventListener('pointercancel', stopBrake);
  brakeBtn.addEventListener('pointerleave', stopBrake);
}

function wireTouchJoystick(): void {
  const container = $('game-container');
  let activePointerId: number | null = null;
  let originX = 0;
  let originY = 0;
  const maxRadius = 46;

  container.addEventListener('pointerdown', (e: PointerEvent) => {
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    originX = e.clientX;
    originY = e.clientY;
    joystickRing.style.left = `${originX}px`;
    joystickRing.style.top = `${originY}px`;
    joystickKnob.style.transform = 'translate(0px, 0px)';
    joystickRing.classList.remove('hidden');
    container.setPointerCapture(e.pointerId);
  });

  container.addEventListener('pointermove', (e: PointerEvent) => {
    if (e.pointerId !== activePointerId) return;
    const dx = e.clientX - originX;
    const dy = e.clientY - originY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;

    joystickKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    engine.setJoystickInput(kx / maxRadius, ky / maxRadius);
  });

  const endDrag = (e: PointerEvent) => {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    joystickRing.classList.add('hidden');
    engine.setJoystickInput(0, 0);
  };

  container.addEventListener('pointerup', endDrag);
  container.addEventListener('pointercancel', endDrag);
}

bootstrap();
