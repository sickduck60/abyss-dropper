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

const $ = <T extends HTMLElement>(id: string): T =>
  document.getElementById(id) as T;

const screenBoot = $('screen-boot');
const bootStatus = $('boot-status');
const bootProgress = $('boot-progress');
const screenMenu = $('screen-menu');
const screenHud = $('screen-hud');

const modalLevels = $('modal-levels');
const modalShop = $('modal-shop');
const modalPause = $('modal-pause');
const modalClear = $('modal-clear');
const modalGameOver = $('modal-gameover');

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
let activeShopTab: 'chars' | 'skins' | 'gear' = 'chars';
let activeDockTab = 0; // 0: Hydro-Fins, 1: Abyss Shield, 2: Endless Mode
let missionExpanded = false;
let settingsPopOpen = false;

async function bootstrap(): Promise<void> {
  const container = $('game-container');
  engine = new AbyssEngine(container);
  engine.returnToMenuShowcase();

  engine.onFirstFrame = async () => {
    ytPlayables.signalFirstFrameReady();
    ytPlayables.init();
    bootProgress.style.width = '55%';
    bootStatus.textContent = 'Loading Cloud Save...';

    const save = await saveManager.load();
    soundEngine.init(save.mutedByUser);
    engine.setCameraMode(save.cameraMode);
    await saveManager.persist();

    bootProgress.style.width = '100%';
    bootStatus.textContent = 'Ready to Dive!';

    window.setTimeout(() => {
      screenBoot.classList.remove('active');
      screenMenu.classList.add('active');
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
  $('sign-level-num').textContent = `${nextLv.id}`;
  $('btn-play-campaign-label').textContent = `TAP TO DIVE • LV ${nextLv.id}`;
  $('btn-play-campaign-sub').textContent = `${nextLv.title} • ${nextLv.depth}m`;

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
  $('menu-char-label').textContent = `${eqChar.icon} ${eqChar.name}`;

  refreshDockTray();
  refreshMissionUI();
  refreshSoundLabels();
  refreshCamLabels();
}

function refreshDockTray(): void {
  const save = saveManager.get();
  for (let i = 0; i < 3; i++) {
    $(`dock-tab-${i}`).classList.toggle('active', activeDockTab === i);
  }

  const iconEl = $('dock-info-icon');
  const titleEl = $('dock-info-title');
  const subEl = $('dock-info-sub');
  const actionBtn = $('btn-dock-action') as HTMLButtonElement;
  const actionLabel = $('dock-action-label');
  const pearSvg = actionBtn.querySelector('.pear-icon');

  if (activeDockTab === 2) {
    iconEl.textContent = '∞';
    titleEl.textContent = 'Endless Abyss';
    subEl.textContent = `Best ${save.endlessBestDepth}m`;
    pearSvg?.classList.add('hidden');
    actionLabel.textContent = 'DIVE ∞';
    actionBtn.disabled = false;
    return;
  }

  const spec = activeDockTab === 0 ? UPGRADE_SPECS[0] : UPGRADE_SPECS[1];
  const lv = save.upgrades[spec.key];
  const isMax = lv >= spec.maxLevel;
  const cost = getUpgradeCost(spec, lv);

  iconEl.textContent = spec.icon;
  titleEl.textContent = spec.title;
  subEl.textContent = `Lv ${lv}/${spec.maxLevel}`;
  pearSvg?.classList.toggle('hidden', isMax);
  actionLabel.textContent = isMax ? 'MAXED' : `${cost}`;
  actionBtn.disabled = isMax || save.pearls < cost;
}

function refreshMissionUI(): void {
  const save = saveManager.get();
  const mission = DAILY_MISSIONS[save.missionIndex % DAILY_MISSIONS.length];
  const progress = Math.min(mission.target, save.missionProgress);
  const pct = Math.round((progress / mission.target) * 100);
  const readyToClaim = progress >= mission.target && !save.missionClaimed;

  $('mission-summary').textContent = readyToClaim
    ? `🎁 Mission Complete! Claim +${mission.reward} Pears`
    : `🎯 ${mission.title} (${progress}/${mission.target})`;
  $('mission-desc').textContent = mission.title;
  $('mission-count').textContent = `${progress}/${mission.target}`;
  $('mission-fill').style.width = `${pct}%`;
  $('mission-pill').classList.toggle('ready', readyToClaim);

  const claimBtn = $('btn-claim-mission');
  claimBtn.textContent = `🎁 Claim +${mission.reward} Pears`;
  claimBtn.classList.toggle('hidden', !readyToClaim);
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
  const label = save.mutedByUser ? '🔇' : '🔊';
  $('btn-menu-sound').textContent = label;
  $('btn-hud-sound').textContent = label;
}

function refreshCamLabels(): void {
  const mode = saveManager.get().cameraMode;
  const label = mode === 'pod' ? '🎥 Spirit' : '🎥 1P';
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
  modalLevels.classList.add('hidden');
  modalShop.classList.add('hidden');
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
  engine.setPaused(false);
  engine.returnToMenuShowcase();
  refreshMenuUI();
  const menuCenter = screenMenu.querySelector('.menu-center') as HTMLElement | null;
  if (menuCenter) slamElement(menuCenter);
}

function updateHudUI(hud: HudSnapshot): void {
  const biomeEl = $('hud-biome');
  biomeEl.textContent = hud.mode === 'level' ? `LV ${hud.levelId} • ${hud.biomeName}` : `ENDLESS • ${hud.biomeName}`;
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

  $('clear-title').textContent = `${res.title} Cleared!`;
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
    $('clear-slot-label').textContent = `LEVEL ${res.levelId + 1} UNLOCKED!`;
  } else if (nextLockedSkin) {
    slotPct = Math.min(100, (save.pearls / nextLockedSkin.cost) * 100);
    $('clear-slot-label').textContent = `NEXT SKIN: ${nextLockedSkin.name.toUpperCase()}`;
  } else {
    const targetScore = Math.max(res.score, prevBest, 1000);
    slotPct = beatBest ? 100 : (res.score / targetScore) * 100;
    $('clear-slot-label').textContent = beatBest ? 'NEW BEST SCORE!' : `BEST SCORE (${prevBest})`;
  }
  $('clear-slot-value').textContent = `${Math.round(slotPct)}%`;

  const dblBtn = $('btn-double-pearls') as HTMLButtonElement;
  dblBtn.disabled = false;
  dblBtn.textContent = `🎬 Watch Ad for 2× Pears (+${res.pearls})`;
  dblBtn.classList.remove('hidden');

  const nextBtn = $('btn-clear-next');
  nextBtn.textContent =
    res.levelId < HANDCRAFTED_LEVELS.length
      ? `LEVEL ${res.levelId + 1} →`
      : 'ENDLESS ABYSS →';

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
    res.mode === 'endless' ? 'ENDLESS DIVE ENDED' : `${res.title} Failed`;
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
    $('go-slot-label').textContent = 'DEPTH TO POOL';
    $('go-slot-value').textContent = `${Math.round(slotPct)}%`;
  } else {
    const goal = Math.max(500, prevEndlessBest);
    slotPct = beatEndless ? 100 : (res.score / goal) * 100;
    $('go-slot-label').textContent = beatEndless
      ? 'NEW ENDLESS BEST!'
      : `ENDLESS BEST (${goal})`;
    $('go-slot-value').textContent = `${Math.round(slotPct)}%`;
  }

  const reviveBtn = $('btn-revive-ad') as HTMLButtonElement;
  if (res.canRevive) {
    reviveBtn.classList.remove('hidden');
    reviveBtn.disabled = false;
    reviveBtn.textContent = '🎬 Rescue Shield Revive (Continue)';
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

    const tile = document.createElement('button');
    tile.className = `level-node${locked ? ' locked' : ''}`;
    tile.innerHTML = `
      <div class="node-marker" style="border-color:${theme.accentHex};color:${theme.accentHex}">${lv.id}</div>
      <div class="node-body">
        <div class="node-top">
          <span class="level-name">${lv.title}</span>
          <span class="node-depth">${lv.depth}m</span>
        </div>
        <div class="level-meta">${best > 0 ? `Best ${best}` : theme.subtitle}</div>
        <div class="level-stars">${locked ? '🔒 Locked' : '★'.repeat(stars) + '☆'.repeat(3 - stars)}</div>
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
    <div class="node-marker" style="border-color:#7CE8FF;color:#7CE8FF">∞</div>
    <div class="node-body">
      <div class="node-top">
        <span class="level-name">Endless Abyss</span>
        <span class="node-depth">${save.endlessBestDepth}m Best</span>
      </div>
      <div class="level-meta">Infinite Biomes • Checkpoints every 350m</div>
    </div>
  `;
  endlessNode.onclick = startEndlessRun;
  grid.appendChild(endlessNode);
}

function renderShopModal(): void {
  const save = saveManager.get();
  $('shop-pearls').textContent = `${save.pearls}`;

  $('tab-chars').classList.toggle('active', activeShopTab === 'chars');
  $('tab-skins').classList.toggle('active', activeShopTab === 'skins');
  $('tab-gear').classList.toggle('active', activeShopTab === 'gear');
  $('chars-grid').classList.toggle('hidden', activeShopTab !== 'chars');
  $('skins-char-banner').classList.toggle('hidden', activeShopTab !== 'skins');
  $('skins-grid').classList.toggle('hidden', activeShopTab !== 'skins');
  $('upgrades-grid').classList.toggle('hidden', activeShopTab !== 'gear');

  // 1. Characters Tab
  const charsGrid = $('chars-grid');
  charsGrid.innerHTML = '';
  for (const ch of CHARACTER_SPECS) {
    const unlocked = save.unlockedCharacters.includes(ch.id);
    const equipped = save.equippedCharacter === ch.id;
    const canAfford = !unlocked && save.pearls >= ch.cost;

    const card = document.createElement('div');
    card.className = `upgrade-card${equipped ? ' equipped' : ''}`;
    card.innerHTML = `
      <div class="upgrade-top">
        <div class="upgrade-icon">${ch.icon}</div>
        <div>
          <div class="upgrade-title">${ch.name} <span class="rarity-tag">${ch.tag}</span></div>
          <div class="upgrade-desc">${ch.desc}</div>
        </div>
      </div>
      <div class="upgrade-footer">
        <span class="upgrade-lv" style="color:${ch.accentCss}">${equipped ? 'SELECTED' : unlocked ? 'UNLOCKED' : 'LOCKED'}</span>
        <button class="upgrade-buy" ${equipped || (!unlocked && !canAfford) ? 'disabled' : ''}>
          ${equipped ? 'ACTIVE' : unlocked ? 'SELECT' : `${PEAR_SVG_SMALL} ${ch.cost}`}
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
      renderShopModal();
      refreshMenuUI();
    };
    charsGrid.appendChild(card);
  }

  // 2. Dive Rig Upgrades Tab
  const grid = $('upgrades-grid');
  grid.innerHTML = '';

  for (const spec of UPGRADE_SPECS) {
    const lv = save.upgrades[spec.key];
    const isMax = lv >= spec.maxLevel;
    const cost = getUpgradeCost(spec, lv);
    const canAfford = !isMax && save.pearls >= cost;

    const card = document.createElement('div');
    card.className = 'upgrade-card';
    card.innerHTML = `
      <div class="upgrade-top">
        <div class="upgrade-icon">${spec.icon}</div>
        <div>
          <div class="upgrade-title">${spec.title}</div>
          <div class="upgrade-desc">${spec.desc}</div>
        </div>
      </div>
      <div class="upgrade-footer">
        <span class="upgrade-lv" style="color:${spec.accent}">Lv ${lv}/${spec.maxLevel}</span>
        <button class="upgrade-buy" ${canAfford ? '' : 'disabled'}>
          ${isMax ? 'MAXED' : `${PEAR_SVG_SMALL} ${cost}`}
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
      renderShopModal();
      refreshMenuUI();
    };
    grid.appendChild(card);
  }

  // 3. Skins Tab (for currently equipped character)
  const activeChar =
    CHARACTER_SPECS.find((c) => c.id === save.equippedCharacter) ?? CHARACTER_SPECS[0];
  $('skins-char-banner').textContent = `${activeChar.icon} Skins for ${activeChar.name}`;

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
        <span class="upgrade-lv" style="color:${skin.accentCss}">${equipped ? 'EQUIPPED' : unlocked ? 'UNLOCKED' : 'LOCKED'}</span>
        <button class="upgrade-buy" ${equipped || (!unlocked && !canAfford) ? 'disabled' : ''}>
          ${equipped ? 'ACTIVE' : unlocked ? 'EQUIP' : `${PEAR_SVG_SMALL} ${skin.cost}`}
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
      renderShopModal();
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
    const nextLv = Math.min(HANDCRAFTED_LEVELS.length, saveManager.get().unlockedLevel);
    startLevelRun(nextLv);
  };
  $('btn-play-endless').onclick = startEndlessRun;

  $('btn-open-levels').onclick = () => {
    soundEngine.playClick();
    renderLevelsModal();
    openModalWithSlam(modalLevels);
  };
  $('btn-close-levels').onclick = () => {
    soundEngine.playClick();
    modalLevels.classList.add('hidden');
  };

  $('btn-open-shop').onclick = () => {
    soundEngine.playClick();
    settingsPopOpen = false;
    $('menu-settings-pop').classList.add('hidden');
    activeShopTab = 'gear';
    renderShopModal();
    openModalWithSlam(modalShop);
  };
  $('btn-open-chars').onclick = () => {
    soundEngine.playClick();
    settingsPopOpen = false;
    $('menu-settings-pop').classList.add('hidden');
    activeShopTab = 'chars';
    renderShopModal();
    openModalWithSlam(modalShop);
  };
  $('btn-menu-settings').onclick = () => {
    soundEngine.playClick();
    settingsPopOpen = !settingsPopOpen;
    $('menu-settings-pop').classList.toggle('hidden', !settingsPopOpen);
  };
  $('dock-tab-0').onclick = () => {
    soundEngine.playClick();
    activeDockTab = 0;
    refreshDockTray();
  };
  $('dock-tab-1').onclick = () => {
    soundEngine.playClick();
    activeDockTab = 1;
    refreshDockTray();
  };
  $('dock-tab-2').onclick = () => {
    soundEngine.playClick();
    activeDockTab = 2;
    refreshDockTray();
  };
  $('btn-dock-action').onclick = async () => {
    if (activeDockTab === 2) {
      startEndlessRun();
      return;
    }
    const save = saveManager.get();
    const spec = activeDockTab === 0 ? UPGRADE_SPECS[0] : UPGRADE_SPECS[1];
    const lv = save.upgrades[spec.key];
    const cost = getUpgradeCost(spec, lv);
    if (lv >= spec.maxLevel || save.pearls < cost) return;
    soundEngine.playClick();
    save.pearls -= cost;
    save.upgrades[spec.key] = lv + 1;
    await saveManager.persist();
    refreshMenuUI();
  };
  $('tab-chars').onclick = () => {
    soundEngine.playClick();
    activeShopTab = 'chars';
    renderShopModal();
  };
  $('tab-gear').onclick = () => {
    soundEngine.playClick();
    activeShopTab = 'gear';
    renderShopModal();
  };
  $('tab-skins').onclick = () => {
    soundEngine.playClick();
    activeShopTab = 'skins';
    renderShopModal();
  };
  $('btn-mission-toggle').onclick = () => {
    soundEngine.playClick();
    missionExpanded = !missionExpanded;
    $('mission-body').classList.toggle('hidden', !missionExpanded);
    $('mission-chevron').textContent = missionExpanded ? '▴' : '▾';
  };
  $('btn-claim-mission').onclick = async () => {
    const save = saveManager.get();
    const mission = DAILY_MISSIONS[save.missionIndex % DAILY_MISSIONS.length];
    if (save.missionProgress < mission.target || save.missionClaimed) return;
    soundEngine.playRewardEarned();
    save.pearls += mission.reward;
    save.missionIndex = (save.missionIndex + 1) % DAILY_MISSIONS.length;
    save.missionProgress = 0;
    save.missionClaimed = false;
    await saveManager.persist();
    refreshMenuUI();
  };
  screenMenu.addEventListener('pointermove', (e: PointerEvent) => {
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    engine.setMenuPointer(nx, ny);
  });
  $('btn-close-shop').onclick = () => {
    soundEngine.playClick();
    modalShop.classList.add('hidden');
  };

  $('btn-reward-pearls').onclick = async () => {
    soundEngine.playClick();
    const res = await ytPlayables.requestRewardedAd(
      'abyss-supply-pearls-v1',
      'Abyss Supply Drop (+100 Pears)'
    );
    if (res.rewarded) {
      soundEngine.playRewardEarned();
      const save = saveManager.get();
      save.pearls += 100;
      await saveManager.persist();
      renderShopModal();
      refreshMenuUI();
      showToast('+100 SPIRIT PEARS!', '#FFD166');
    }
  };

  $('btn-hud-pause').onclick = () => {
    soundEngine.playClick();
    userPaused = true;
    engine.setPaused(true);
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
      btn.textContent = '✓ 2× Pears Claimed!';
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
