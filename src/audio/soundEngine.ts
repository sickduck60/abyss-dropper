import { ytPlayables } from '../sdk/ytPlayables';

/**
 * Zero-dependency Web Audio API procedural sound synthesizer for Abyss Dropper.
 * Avoids external audio asset downloads and respects ytgame.system audio/pause state.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private userMuted = false;
  private platformEnabled = true;
  private gestureHooked = false;

  public init(userMuted: boolean): void {
    this.userMuted = userMuted;
    this.platformEnabled = ytPlayables.isAudioEnabled();

    ytPlayables.onAudioChange((enabled) => {
      this.platformEnabled = enabled;
      this.syncContextState();
    });

    ytPlayables.onPauseChange((paused) => {
      if (paused) {
        this.ctx?.suspend().catch(() => {});
      } else {
        this.syncContextState();
      }
    });

    if (!this.gestureHooked && typeof window !== 'undefined') {
      this.gestureHooked = true;
      const unlockOnGesture = () => {
        this.unlock();
      };
      window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
      window.addEventListener('touchstart', unlockOnGesture, { passive: true });
      window.addEventListener('keydown', unlockOnGesture, { passive: true });
    }
  }

  public setUserMuted(muted: boolean): void {
    this.userMuted = muted;
    this.syncContextState();
  }

  public isMuted(): boolean {
    return this.userMuted || !this.platformEnabled;
  }

  public unlock(): void {
    if (this.isMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore if context is not ready yet
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
    compressor.knee.setValueAtTime(18, this.ctx.currentTime);
    compressor.ratio.setValueAtTime(6, this.ctx.currentTime);

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.65, this.ctx.currentTime);

    this.masterGain.connect(compressor);
    compressor.connect(this.ctx.destination);
    return this.ctx;
  }

  private syncContextState(): void {
    if (!this.ctx) return;
    if (this.isMuted()) {
      this.ctx.suspend().catch(() => {});
    } else {
      this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number
  ): void {
    if (this.isMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (!this.isMuted()) {
            this.scheduleTone(ctx, freqStart, freqEnd, duration, type, gainPeak);
          }
        })
        .catch(() => {});
      return;
    }

    this.scheduleTone(ctx, freqStart, freqEnd, duration, type, gainPeak);
  }

  private scheduleTone(
    ctx: AudioContext,
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number
  ): void {
    const dest = this.masterGain ?? ctx.destination;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseSplash(): void {
    if (this.isMuted()) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const dest = this.masterGain ?? ctx.destination;
    const dur = 0.55;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.16));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + dur);
    filter.Q.setValueAtTime(1.4, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.52, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start();
  }

  public playClick(): void {
    this.tone(540, 780, 0.055, 'sine', 0.24);
  }

  public playPearl(
    chain = 1,
    tier: 'standard' | 'ember' | 'crystal' = 'standard'
  ): void {
    const mult = Math.min(1.85, 1 + (chain - 1) * 0.075);
    this.tone(740 * mult, 1280 * mult, 0.12, 'sine', 0.28);
    if (tier === 'ember') {
      window.setTimeout(() => {
        this.tone(1100 * mult, 1620 * mult, 0.14, 'triangle', 0.22);
      }, 35);
    } else if (tier === 'crystal') {
      window.setTimeout(() => {
        this.tone(1180 * mult, 1760 * mult, 0.16, 'sine', 0.26);
      }, 30);
      window.setTimeout(() => {
        this.tone(1560 * mult, 2340 * mult, 0.2, 'triangle', 0.22);
      }, 65);
    }
  }

  public playNearMiss(): void {
    this.tone(420, 960, 0.14, 'triangle', 0.22);
  }

  public playShieldBreak(): void {
    this.tone(620, 140, 0.26, 'sawtooth', 0.36);
    window.setTimeout(() => this.tone(360, 110, 0.2, 'triangle', 0.25), 50);
  }

  public playCrash(): void {
    this.tone(160, 38, 0.34, 'sawtooth', 0.48);
    this.tone(95, 28, 0.4, 'square', 0.3);
  }

  public playCheckpoint(): void {
    this.tone(523.25, 659.25, 0.14, 'sine', 0.28);
    window.setTimeout(() => this.tone(783.99, 1046.5, 0.2, 'triangle', 0.28), 75);
  }

  public playSplash(): void {
    this.playNoiseSplash();
    this.tone(320, 120, 0.22, 'sine', 0.36);
    window.setTimeout(() => this.tone(520, 880, 0.18, 'sine', 0.22), 90);
    window.setTimeout(() => this.tone(680, 1140, 0.2, 'sine', 0.2), 180);
  }

  public playLevelClear(): void {
    if (this.isMuted()) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.tone(freq, freq * 1.04, 0.2, 'triangle', 0.3);
      }, idx * 85);
    });
  }

  public playRewardEarned(): void {
    if (this.isMuted()) return;
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.tone(freq, freq * 1.03, 0.22, 'sine', 0.32);
      }, idx * 75);
    });
  }
}

export const soundEngine = new SoundEngine();
