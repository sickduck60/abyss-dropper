export interface YTGameNamespace {
  readonly SDK_VERSION?: string;
  readonly IN_PLAYABLES_ENV?: boolean;
  readonly game: {
    firstFrameReady(): void;
    gameReady(): void;
    saveData(data: string): Promise<void>;
    loadData(): Promise<string>;
  };
  readonly engagement: {
    sendScore(score: { value: number }): Promise<void>;
  };
  readonly system: {
    isAudioEnabled(): boolean;
    onAudioEnabledChange(callback: (isAudioEnabled: boolean) => void): () => void;
    onPause(callback: () => void): () => void;
    onResume(callback: () => void): () => void;
    getLanguage(): Promise<string>;
  };
  readonly ads?: {
    requestInterstitialAd(): Promise<void>;
    requestRewardedAd(rewardId: string): Promise<boolean>;
  };
}

declare global {
  interface Window {
    ytgame?: YTGameNamespace;
  }
}

export {};
