// Procedural Web Audio horror soundscape — zero external files

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientGain = null;
    this.ambientStarted = false;
    this.noiseBuffer = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.noiseBuffer = this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambientStarted && this.ctx) {
      this._startAmbient();
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(m ? 0 : 0.06, this.ctx.currentTime, 0.1);
    }
  }

  _createNoiseBuffer() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  _startAmbient() {
    this.ambientStarted = true;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.055;
    gain.connect(ctx.destination);
    this.ambientGain = gain;

    // Low eerie wind / house drone
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 110;
    filter.Q.value = 2.4;

    // Subtle LFO modulating wind pitch
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 35;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    src.connect(filter);
    filter.connect(gain);
    src.start();
  }

  _ready() {
    return !this.muted && this.ctx && this.ctx.state === 'running';
  }

  playClick(high = false) {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(high ? 1100 : 750, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.035);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playFootstep(sprint = false) {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = sprint ? 320 : 210;
    const g = ctx.createGain();
    g.gain.setValueAtTime(sprint ? 0.14 : 0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now, Math.random() * 1.2, 0.1);
  }

  playEmfBeep(level) {
    if (!this._ready() || level < 2) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = level >= 5 ? 'sawtooth' : 'square';
    const freq = 420 + level * 145;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(level >= 5 ? 0.09 : 0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playSpiritBoxStatic(hasReply) {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Radio sweep static burst
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.linearRampToValueAtTime(700, now + 0.45);
    bp.Q.value = 1.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.002, now + (hasReply ? 0.95 : 0.48));
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now, Math.random(), hasReply ? 1.0 : 0.5);

    if (hasReply) {
      // Creepy modulated formant whisper voice
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(145, now + 0.15);
      osc.frequency.linearRampToValueAtTime(102, now + 0.85);
      osc2.frequency.setValueAtTime(295, now + 0.15);
      osc2.frequency.linearRampToValueAtTime(190, now + 0.85);

      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(920, now + 0.15);
      f.frequency.linearRampToValueAtTime(520, now + 0.85);
      f.Q.value = 5.5;

      const vg = ctx.createGain();
      vg.gain.setValueAtTime(0.001, now + 0.12);
      vg.gain.linearRampToValueAtTime(0.18, now + 0.28);
      vg.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

      osc.connect(f);
      osc2.connect(f);
      f.connect(vg);
      vg.connect(ctx.destination);
      osc.start(now + 0.12);
      osc2.start(now + 0.12);
      osc.stop(now + 0.98);
      osc2.stop(now + 0.98);
    }
  }

  playGhostKnock() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.22;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135 - i * 18, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    }
  }

  playDoor(locked = false) {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = locked ? 'square' : 'sawtooth';
    osc.frequency.setValueAtTime(locked ? 160 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(locked ? 90 : 125, now + 0.22);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 480;
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playHeartbeat(intensity = 0.5) {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const vol = 0.08 + intensity * 0.22;
    [0, 0.17].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 68 : 54, t);
      osc.frequency.exponentialRampToValueAtTime(30, t + 0.12);
      g.gain.setValueAtTime(vol * (idx === 0 ? 1 : 0.72), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  playHuntStart() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Heavy door lock + eerie low drone growl
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 1.4);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 340;
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    osc.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.55);
  }

  playDeathScare() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 950;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now, 0, 1.15);

    [195, 207, 415].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 1.0);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.1);
    });
  }

  playReportChime(correct) {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = correct ? [392, 493.88, 587.33] : [260, 220, 175];
    notes.forEach((n, i) => {
      const t = now + i * 0.14;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  playThunder() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, now);
    lp.frequency.exponentialRampToValueAtTime(48, now + 2.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
    src.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 2.7);
  }
}
