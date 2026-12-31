// Pure Web Audio API sound effect synthesizer — zero external audio assets required

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'sine',
    peakGain = 0.14,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.tone(520, 0, 0.055, 'triangle', 0.06, 680);
  }

  playCorrect() {
    // Cheerful crisp "ding" fifth + octave
    this.tone(587.33, 0, 0.16, 'triangle', 0.14); // D5
    this.tone(880, 0.07, 0.28, 'sine', 0.16); // A5
  }

  playMatch() {
    // Snappy arcade pair match pop
    this.tone(659.25, 0, 0.12, 'triangle', 0.13); // E5
    this.tone(987.77, 0.06, 0.2, 'sine', 0.15); // B5
  }

  playPartial() {
    // Warm gentle "almost there" double chime for accent-only warning
    this.tone(523.25, 0, 0.14, 'sine', 0.12); // C5
    this.tone(659.25, 0.11, 0.22, 'triangle', 0.11); // E5
  }

  playWrong() {
    // Soft muted descending buzz (non-harsh)
    this.tone(220, 0, 0.18, 'sawtooth', 0.08, 165);
    this.tone(175, 0.12, 0.22, 'triangle', 0.1, 130);
  }

  playCombo(comboMultiplier: number) {
    // Escalating bright harmonic arpeggio scaled by combo count
    const base = 523.25 * Math.pow(1.06, Math.min(comboMultiplier, 6));
    this.tone(base, 0, 0.11, 'triangle', 0.13);
    this.tone(base * 1.25, 0.06, 0.13, 'triangle', 0.14);
    this.tone(base * 1.5, 0.12, 0.24, 'sine', 0.16);
  }

  playLevelUp() {
    // Celebratory sunlit arcade fanfare
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.tone(n, idx * 0.08, idx === notes.length - 1 ? 0.45 : 0.16, 'triangle', 0.15);
    });
  }

  playFinish() {
    // Warm session completion melody
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => {
      this.tone(n, idx * 0.09, idx === notes.length - 1 ? 0.4 : 0.16, 'sine', 0.15);
    });
  }
}

export const soundEngine = new SoundEngine();
