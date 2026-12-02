class SoundEffects {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

    gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(gainVal, ctx.currentTime + delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration + 0.02);
  }

  public playCard() {
    this.playTone(340, 0.09, 'triangle', 0.09);
    this.playTone(460, 0.08, 'sine', 0.06, 0.03);
  }

  public drawCard() {
    this.playTone(250, 0.08, 'sine', 0.06);
  }

  public actionCard() {
    this.playTone(420, 0.1, 'triangle', 0.09);
    this.playTone(580, 0.14, 'triangle', 0.08, 0.06);
  }

  public unoCall() {
    this.playTone(523.25, 0.11, 'triangle', 0.1);
    this.playTone(659.25, 0.11, 'triangle', 0.1, 0.09);
    this.playTone(783.99, 0.18, 'triangle', 0.11, 0.18);
  }

  public penalty() {
    this.playTone(240, 0.14, 'sawtooth', 0.05);
    this.playTone(190, 0.2, 'sawtooth', 0.05, 0.1);
  }

  public victory() {
    this.playTone(523.25, 0.15, 'triangle', 0.1, 0);
    this.playTone(659.25, 0.15, 'triangle', 0.1, 0.1);
    this.playTone(783.99, 0.15, 'triangle', 0.1, 0.2);
    this.playTone(1046.5, 0.35, 'triangle', 0.12, 0.3);
  }
}

export const soundFX = new SoundEffects();
