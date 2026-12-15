/**
 * Tactical Sound Synthesizer (Web Audio API — 100% offline, zero external files)
 */
(function (root) {
  'use strict';

  class SoundFX {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    ensureCtx() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggle() {
      this.enabled = !this.enabled;
      return this.enabled;
    }

    tone(freq, duration, type = 'sine', volume = 0.14, startOffset = 0, endFreq = null) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    noise(duration, volume = 0.18, startOffset = 0, lowpassFreq = 900) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + startOffset;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(lowpassFreq, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    place() {
      this.tone(520, 0.07, 'triangle', 0.12, 0, 680);
    }

    remove() {
      this.tone(420, 0.07, 'triangle', 0.1, 0, 260);
    }

    dice() {
      for (let i = 0; i < 6; i++) {
        this.tone(300 + i * 75, 0.05, 'square', 0.06, i * 0.065);
      }
      this.tone(784, 0.18, 'triangle', 0.14, 0.42);
    }

    hit() {
      // Whistle down + explosion boom + tactical chime
      this.tone(880, 0.14, 'sine', 0.09, 0, 220);
      this.noise(0.38, 0.24, 0.12, 650);
      this.tone(130, 0.35, 'sawtooth', 0.18, 0.12, 42);
      this.tone(587, 0.16, 'triangle', 0.12, 0.35);
      this.tone(880, 0.22, 'triangle', 0.13, 0.48);
    }

    miss() {
      this.tone(620, 0.12, 'sine', 0.08, 0, 260);
      this.noise(0.18, 0.1, 0.11, 1400);
      this.tone(240, 0.16, 'sine', 0.09, 0.14, 170);
    }

    dud() {
      // Comical fizzle descending wah-wah
      this.tone(340, 0.18, 'sawtooth', 0.08, 0, 220);
      this.tone(210, 0.26, 'sawtooth', 0.08, 0.19, 130);
    }

    turnReady() {
      this.tone(523, 0.1, 'sine', 0.09, 0);
      this.tone(659, 0.14, 'sine', 0.1, 0.1);
    }

    victory() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => {
        this.tone(n, 0.22, 'triangle', 0.15, i * 0.13);
      });
    }

    defeat() {
      const notes = [440, 392, 349, 293];
      notes.forEach((n, i) => {
        this.tone(n, 0.25, 'sawtooth', 0.09, i * 0.16);
      });
    }

    emote() {
      this.tone(660, 0.08, 'sine', 0.08, 0);
      this.tone(880, 0.1, 'sine', 0.08, 0.08);
    }
  }

  root.SoundFX = new SoundFX();
})(window);
