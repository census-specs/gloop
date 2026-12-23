class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.13,
    delay = 0
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump(tier = 0) {
    const mult = 1 + tier * 0.18;
    this.tone(240 * mult, 540 * mult, 0.13, 'sine', 0.13);
    if (tier >= 1) {
      this.tone(420 * mult, 780 * mult, 0.15, 'triangle', 0.09, 0.03);
    }
  }

  public playPuff() {
    this.tone(310, 520, 0.11, 'sine', 0.09);
    this.tone(460, 620, 0.08, 'sine', 0.06, 0.03);
  }

  public playBounce() {
    this.tone(200, 690, 0.2, 'sine', 0.15);
    this.tone(360, 820, 0.14, 'triangle', 0.08, 0.04);
  }

  public playWallJump() {
    this.tone(280, 590, 0.11, 'triangle', 0.12);
  }

  public playStomp(combo = 1) {
    const mult = Math.min(1.8, 1 + (combo - 1) * 0.16);
    this.tone(160 * mult, 420 * mult, 0.13, 'triangle', 0.16);
    this.tone(340 * mult, 620 * mult, 0.11, 'sine', 0.12, 0.04);
  }

  public playAbsorb() {
    this.tone(420, 260, 0.09, 'sine', 0.11);
    this.tone(320, 640, 0.12, 'sine', 0.12, 0.05);
  }

  public playPearl() {
    this.tone(740, 990, 0.07, 'sine', 0.08);
  }

  public playGift() {
    this.tone(523.25, 523.25, 0.1, 'triangle', 0.13);
    this.tone(659.25, 659.25, 0.12, 'triangle', 0.13, 0.06);
    this.tone(783.99, 1046.5, 0.24, 'sine', 0.13, 0.12);
  }

  public playHeal() {
    this.tone(523.25, 659.25, 0.14, 'sine', 0.12);
    this.tone(659.25, 880, 0.2, 'sine', 0.12, 0.08);
  }

  public playSqueeze() {
    this.tone(320, 190, 0.07, 'sine', 0.05);
  }

  public playCheckpoint() {
    this.tone(392, 523.25, 0.15, 'sine', 0.11);
    this.tone(523.25, 659.25, 0.22, 'sine', 0.11, 0.08);
  }

  public playTalkBlip(pitch = 1) {
    const base = (310 + Math.random() * 140) * pitch;
    this.tone(base, base * 1.15, 0.07, 'triangle', 0.08);
  }

  public playHurt() {
    this.tone(240, 95, 0.2, 'sawtooth', 0.09);
    this.tone(160, 70, 0.22, 'square', 0.05, 0.04);
  }

  public playUnlock() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.01, 0.17, 'triangle', 0.13, i * 0.08);
    });
  }

  public playShoot() {
    this.tone(420, 180, 0.1, 'triangle', 0.1);
    this.tone(240, 120, 0.08, 'sine', 0.06, 0.02);
  }

  public playDnaAbsorb() {
    const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.04, 0.22, 'sine', 0.12, i * 0.09);
      this.tone(n * 0.5, n * 0.5, 0.18, 'triangle', 0.05, i * 0.09 + 0.03);
    });
  }

  public playBoost() {
    this.tone(290, 680, 0.14, 'triangle', 0.11);
    this.tone(520, 860, 0.1, 'sine', 0.06, 0.02);
  }

  public playPortal() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.12, 0.18, 'sine', 0.11, i * 0.07);
    });
  }

  public playTrap() {
    this.tone(180, 68, 0.35, 'sawtooth', 0.1);
    this.tone(120, 55, 0.42, 'triangle', 0.12, 0.12);
    this.tone(220, 140, 0.25, 'square', 0.04, 0.24);
  }

  public playAcidSizzle() {
    this.tone(420, 140, 0.16, 'sawtooth', 0.07);
    this.tone(720, 260, 0.12, 'triangle', 0.05, 0.03);
  }

  public playShield() {
    this.tone(440, 660, 0.14, 'sine', 0.11);
    this.tone(660, 990, 0.22, 'triangle', 0.12, 0.06);
  }

  public playAntidote() {
    this.tone(523.25, 783.99, 0.16, 'sine', 0.12);
    this.tone(783.99, 1174.66, 0.22, 'sine', 0.11, 0.08);
  }

  public playPoison() {
    this.tone(260, 150, 0.2, 'sawtooth', 0.07);
    this.tone(190, 110, 0.22, 'triangle', 0.06, 0.07);
  }

  public playCrusher() {
    this.tone(125, 52, 0.22, 'sawtooth', 0.11);
  }

  public playToothClack() {
    this.tone(180, 72, 0.08, 'square', 0.07);
    this.tone(110, 48, 0.11, 'triangle', 0.12, 0.01);
  }

  public playSlideBoost() {
    this.tone(360, 620, 0.09, 'sine', 0.055);
  }

  public playExtraLife() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.02, 0.16, 'triangle', 0.12, i * 0.065);
    });
  }

  public playLoseLife() {
    this.tone(310, 190, 0.18, 'triangle', 0.12);
    this.tone(220, 110, 0.28, 'sawtooth', 0.08, 0.14);
  }

  public playGameOver() {
    const notes = [329.63, 293.66, 261.63, 196.0];
    notes.forEach((n, i) => {
      this.tone(n, n * 0.96, i === 3 ? 0.5 : 0.2, 'sawtooth', 0.08, i * 0.18);
      this.tone(n * 0.5, n * 0.48, i === 3 ? 0.5 : 0.2, 'triangle', 0.09, i * 0.18);
    });
  }

  public playElectricZap() {
    this.tone(920, 260, 0.07, 'sawtooth', 0.09);
    this.tone(1180, 420, 0.09, 'square', 0.06, 0.05);
    this.tone(760, 180, 0.14, 'sawtooth', 0.08, 0.11);
  }

  public playMalus() {
    this.tone(360, 210, 0.12, 'sawtooth', 0.07);
    this.tone(240, 145, 0.16, 'triangle', 0.08, 0.08);
  }

  public playMazeSlide() {
    this.tone(300, 560, 0.08, 'sine', 0.07);
  }

  public playMazeBump() {
    this.tone(155, 88, 0.07, 'triangle', 0.09);
  }

  public playFinish() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, n, i === notes.length - 1 ? 0.48 : 0.14, 'triangle', 0.14, i * 0.1);
    });
  }
}

export const gameAudio = new GameAudio();
