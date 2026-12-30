/**
 * YouTube Playables SDK integration layer for Abyss Dropper.
 *
 * Covers:
 * - Pre-roll lifecycle (firstFrameReady / gameReady)
 * - Interstitial ads at natural breaks (ytgame.ads.requestInterstitialAd)
 * - Opt-in Rewarded ads (ytgame.ads.requestRewardedAd(rewardId))
 * - Audio state (isAudioEnabled / onAudioEnabledChange)
 * - System pause/resume (onPause / onResume)
 * - Cloud saves (loadData before saveData) & score submission (sendScore)
 * - Local-only Ad Simulator when ytgame.IN_PLAYABLES_ENV is false
 */

type PauseHandler = (paused: boolean) => void;
type AudioHandler = (enabled: boolean) => void;

export interface RewardedAdResult {
  rewarded: boolean;
  reason: 'earned' | 'not_earned' | 'error' | 'unavailable';
}

const INTERSTITIAL_COOLDOWN_MS = 45_000;
const LOCAL_SAVE_KEY = 'abyss_dropper_save_v1';

class YouTubePlayablesService {
  private firstFrameSent = false;
  private gameReadySent = false;
  private dataLoaded = false;
  private audioEnabled = true;
  private systemPaused = false;
  private adActive = false;
  private lastInterstitialAt = 0;

  private pauseListeners = new Set<PauseHandler>();
  private audioListeners = new Set<AudioHandler>();
  private initialized = false;

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;

    const yt = window.ytgame;
    if (!yt) return;

    try {
      this.audioEnabled = this.isInPlayablesEnv()
        ? (yt.system?.isAudioEnabled?.() ?? true)
        : true;
    } catch {
      this.audioEnabled = true;
    }

    try {
      yt.system?.onAudioEnabledChange?.((enabled: boolean) => {
        this.audioEnabled = enabled;
        this.emitAudioChange();
      });

      yt.system?.onPause?.(() => {
        this.systemPaused = true;
        this.emitPauseChange();
      });

      yt.system?.onResume?.(() => {
        this.systemPaused = false;
        this.emitPauseChange();
      });
    } catch {
      // Safe fallback outside Playables environment
    }
  }

  public isInPlayablesEnv(): boolean {
    return Boolean(window.ytgame?.IN_PLAYABLES_ENV);
  }

  public isAudioEnabled(): boolean {
    return this.audioEnabled && !this.systemPaused && !this.adActive;
  }

  public isPaused(): boolean {
    return this.systemPaused || this.adActive;
  }

  public onPauseChange(cb: PauseHandler): () => void {
    this.pauseListeners.add(cb);
    return () => this.pauseListeners.delete(cb);
  }

  public onAudioChange(cb: AudioHandler): () => void {
    this.audioListeners.add(cb);
    return () => this.audioListeners.delete(cb);
  }

  public signalFirstFrameReady(): void {
    if (this.firstFrameSent) return;
    this.firstFrameSent = true;
    try {
      window.ytgame?.game.firstFrameReady();
    } catch {
      // Safe no-op outside Playables environment
    }
  }

  public signalGameReady(): void {
    if (this.gameReadySent) return;
    this.gameReadySent = true;
    try {
      window.ytgame?.game.gameReady();
    } catch {
      // Safe no-op outside Playables environment
    }
  }

  public async getLanguage(): Promise<string> {
    try {
      const sdkLang = await window.ytgame?.system?.getLanguage?.();
      if (sdkLang) return sdkLang;
    } catch {
      // Fallback to browser navigator language
    }
    return typeof navigator !== 'undefined' ? navigator.language || 'en' : 'en';
  }

  public async loadData(): Promise<string> {
    const yt = window.ytgame;
    let sdkRaw = '';
    if (yt?.game?.loadData) {
      try {
        sdkRaw = (await yt.game.loadData()) || '';
      } catch {
        sdkRaw = '';
      }
    }

    this.dataLoaded = true;
    if (sdkRaw || this.isInPlayablesEnv()) {
      return sdkRaw;
    }

    try {
      return localStorage.getItem(LOCAL_SAVE_KEY) ?? '';
    } catch {
      return '';
    }
  }

  public async saveData(serialized: string): Promise<void> {
    // Requirement: loadData() must finish before saveData() is called
    if (!this.dataLoaded) return;
    // Requirement: up to 3 MiB UTF-16 string
    if (serialized.length * 2 > 3 * 1024 * 1024) return;

    const yt = window.ytgame;
    if (yt?.game?.saveData) {
      try {
        await yt.game.saveData(serialized);
      } catch {
        // Ignore transient save errors
      }
    }

    if (!this.isInPlayablesEnv()) {
      try {
        localStorage.setItem(LOCAL_SAVE_KEY, serialized);
      } catch {
        // Ignore storage quota issues in local mode
      }
    }
  }

  public async sendScore(value: number): Promise<void> {
    const cleanScore = Math.max(0, Math.floor(value));
    const yt = window.ytgame;
    if (!yt) return;

    try {
      await yt.engagement.sendScore({ value: cleanScore });
    } catch {
      // Safe no-op locally or if score API rejects
    }
  }

  /**
   * Requests an interstitial ad at a natural breakpoint (never mid-gameplay).
   */
  public async requestInterstitialAd(
    breakpointLabel: string,
    respectCooldown = true
  ): Promise<boolean> {
    const now = Date.now();
    if (respectCooldown && now - this.lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) {
      return false;
    }

    if (this.adActive) return false;
    this.adActive = true;
    this.emitPauseChange();
    this.emitAudioChange();

    try {
      const ads = window.ytgame?.ads;
      if (this.isInPlayablesEnv() && ads?.requestInterstitialAd) {
        await ads.requestInterstitialAd();
        this.lastInterstitialAt = Date.now();
        return true;
      }

      if (!this.isInPlayablesEnv()) {
        const shown = await this.runLocalInterstitialSimulator(breakpointLabel);
        if (shown) {
          this.lastInterstitialAt = Date.now();
        }
        return shown;
      }

      return false;
    } catch {
      return false;
    } finally {
      this.adActive = false;
      this.emitPauseChange();
      this.emitAudioChange();
    }
  }

  /**
   * Requests an opt-in rewarded ad with a unique, non-PII rewardId.
   */
  public async requestRewardedAd(
    rewardId: string,
    rewardTitle: string
  ): Promise<RewardedAdResult> {
    if (!rewardId || this.adActive) {
      return { rewarded: false, reason: 'unavailable' };
    }

    this.adActive = true;
    this.emitPauseChange();
    this.emitAudioChange();

    try {
      const ads = window.ytgame?.ads;
      if (this.isInPlayablesEnv() && ads?.requestRewardedAd) {
        const earned = await ads.requestRewardedAd(rewardId);
        return {
          rewarded: Boolean(earned),
          reason: earned ? 'earned' : 'not_earned',
        };
      }

      if (!this.isInPlayablesEnv()) {
        return await this.runLocalRewardedSimulator(rewardId, rewardTitle);
      }

      return { rewarded: false, reason: 'unavailable' };
    } catch {
      return { rewarded: false, reason: 'error' };
    } finally {
      this.adActive = false;
      this.emitPauseChange();
      this.emitAudioChange();
    }
  }

  public getCooldownRemainingSeconds(): number {
    const elapsed = Date.now() - this.lastInterstitialAt;
    if (elapsed >= INTERSTITIAL_COOLDOWN_MS) return 0;
    return Math.ceil((INTERSTITIAL_COOLDOWN_MS - elapsed) / 1000);
  }

  private emitPauseChange(): void {
    const paused = this.isPaused();
    this.pauseListeners.forEach((cb) => cb(paused));
  }

  private emitAudioChange(): void {
    const enabled = this.isAudioEnabled();
    this.audioListeners.forEach((cb) => cb(enabled));
  }

  private runLocalInterstitialSimulator(breakpointLabel: string): Promise<boolean> {
    return new Promise((resolve) => {
      const overlay = document.getElementById('yt-ad-simulator');
      const badge = document.getElementById('sim-badge');
      const title = document.getElementById('sim-title');
      const desc = document.getElementById('sim-desc');
      const meta = document.getElementById('sim-meta');
      const progress = document.getElementById('sim-progress');
      const actions = document.getElementById('sim-actions');

      if (!overlay || !badge || !title || !desc || !meta || !progress || !actions) {
        resolve(false);
        return;
      }

      badge.textContent = 'LOCAL INTERSTITIAL AD TEST';
      title.textContent = 'Natural Break Interstitial';
      desc.textContent =
        'Simulates ytgame.ads.requestInterstitialAd() at a natural transition. Audio & gameplay are paused.';
      meta.textContent = `Trigger: ${breakpointLabel} | API: ytgame.ads.requestInterstitialAd()`;
      progress.style.width = '0%';
      actions.innerHTML = '';

      const continueBtn = document.createElement('button');
      continueBtn.className = 'sim-btn sim-btn-primary';
      continueBtn.textContent = 'Continue (2s)';
      continueBtn.disabled = true;
      continueBtn.style.opacity = '0.55';
      actions.appendChild(continueBtn);

      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');

      let elapsed = 0;
      const duration = 2000;
      const interval = window.setInterval(() => {
        elapsed += 100;
        const pct = Math.min(100, (elapsed / duration) * 100);
        progress.style.width = `${pct}%`;

        if (elapsed >= duration) {
          window.clearInterval(interval);
          continueBtn.disabled = false;
          continueBtn.style.opacity = '1';
          continueBtn.textContent = 'Close Ad & Continue';
        } else {
          const left = Math.ceil((duration - elapsed) / 1000);
          continueBtn.textContent = `Continue (${left}s)`;
        }
      }, 100);

      continueBtn.onclick = () => {
        window.clearInterval(interval);
        overlay.classList.remove('active');
        overlay.setAttribute('aria-hidden', 'true');
        resolve(true);
      };
    });
  }

  private runLocalRewardedSimulator(
    rewardId: string,
    rewardTitle: string
  ): Promise<RewardedAdResult> {
    return new Promise((resolve) => {
      const overlay = document.getElementById('yt-ad-simulator');
      const badge = document.getElementById('sim-badge');
      const title = document.getElementById('sim-title');
      const desc = document.getElementById('sim-desc');
      const meta = document.getElementById('sim-meta');
      const progress = document.getElementById('sim-progress');
      const actions = document.getElementById('sim-actions');

      if (!overlay || !badge || !title || !desc || !meta || !progress || !actions) {
        resolve({ rewarded: false, reason: 'unavailable' });
        return;
      }

      badge.textContent = 'LOCAL REWARDED AD TEST';
      title.textContent = rewardTitle;
      desc.textContent =
        'Simulates ytgame.ads.requestRewardedAd(rewardId). Test earning, skipping, or ad-fill error.';
      meta.textContent = `ytgame.ads.requestRewardedAd("${rewardId}")`;
      progress.style.width = '0%';
      actions.innerHTML = '';

      const earnBtn = document.createElement('button');
      earnBtn.className = 'sim-btn sim-btn-primary';
      earnBtn.textContent = 'Finish Ad (3s)';
      earnBtn.disabled = true;
      earnBtn.style.opacity = '0.55';

      const skipBtn = document.createElement('button');
      skipBtn.className = 'sim-btn sim-btn-secondary';
      skipBtn.textContent = 'Skip (No Reward)';

      const failBtn = document.createElement('button');
      failBtn.className = 'sim-btn sim-btn-danger';
      failBtn.textContent = 'Simulate Ad Error';

      actions.appendChild(earnBtn);
      actions.appendChild(skipBtn);
      actions.appendChild(failBtn);

      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');

      let elapsed = 0;
      const duration = 2500;
      const interval = window.setInterval(() => {
        elapsed += 100;
        const pct = Math.min(100, (elapsed / duration) * 100);
        progress.style.width = `${pct}%`;

        if (elapsed >= duration) {
          window.clearInterval(interval);
          earnBtn.disabled = false;
          earnBtn.style.opacity = '1';
          earnBtn.textContent = 'Claim Reward (true)';
        } else {
          const left = Math.ceil((duration - elapsed) / 1000);
          earnBtn.textContent = `Watching Ad (${left}s)`;
        }
      }, 100);

      const finish = (result: RewardedAdResult) => {
        window.clearInterval(interval);
        overlay.classList.remove('active');
        overlay.setAttribute('aria-hidden', 'true');
        resolve(result);
      };

      earnBtn.onclick = () => finish({ rewarded: true, reason: 'earned' });
      skipBtn.onclick = () => finish({ rewarded: false, reason: 'not_earned' });
      failBtn.onclick = () => finish({ rewarded: false, reason: 'error' });
    });
  }
}

export const ytPlayables = new YouTubePlayablesService();
