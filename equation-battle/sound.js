/**
 * Tactical Sound Synthesizer (Web Audio API — 100% offline, zero external files)
 * Includes iOS / iPadOS Safari & mobile browser audio session unlocking.
 */
(function (root) {
  'use strict';

  // Minimal 1-sample silent WAV to switch iOS/iPadOS AVAudioSession to playback
  const SILENT_WAV_DATA_URI =
    'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQIAAAAAAA==';

  class SoundFX {
    constructor() {
      this.enabled = true;
      this.ctx = null;
      this.master = null;
      this.unlocked = false;
      this.mediaUnlocked = false;
      this._silentAudio = null;
      this._bindUnlockListeners();
    }

    _configureAudioSession() {
      try {
        if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      } catch (_) {}
    }

    _bindUnlockListeners() {
      const onGesture = () => {
        if (!this.enabled) return;
        if (this.ctx && this.ctx.state === 'running' && this.unlocked && this.mediaUnlocked) {
          return;
        }
        this.unlock();
      };

      const opts = { capture: true, passive: true };
      ['pointerdown', 'touchstart', 'mousedown', 'click', 'keydown'].forEach((evt) => {
        document.addEventListener(evt, onGesture, opts);
      });

      document.addEventListener('visibilitychange', () => {
        if (
          document.visibilityState === 'visible' &&
          this.enabled &&
          this.ctx &&
          this.ctx.state !== 'running'
        ) {
          this.ctx.resume().catch(() => {});
        }
      });
    }

    ensureCtx() {
      if (!this.enabled) return null;
      this._configureAudioSession();
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        const gain = this.ctx.createGain();
        gain.gain.value = 1.65;
        if (typeof this.ctx.createDynamicsCompressor === 'function') {
          const comp = this.ctx.createDynamicsCompressor();
          comp.threshold.value = -10;
          comp.knee.value = 12;
          comp.ratio.value = 6;
          comp.attack.value = 0.003;
          comp.release.value = 0.15;
          gain.connect(comp);
          comp.connect(this.ctx.destination);
        } else {
          gain.connect(this.ctx.destination);
        }
        this.master = gain;
      }
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureCtx();
      if (!ctx) return;

      try {
        if (!this.mediaUnlocked && typeof Audio !== 'undefined') {
          if (!this._silentAudio) {
            this._silentAudio = new Audio(SILENT_WAV_DATA_URI);
            this._silentAudio.setAttribute('playsinline', '');
            this._silentAudio.preload = 'auto';
          }
          const p = this._silentAudio.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              this.mediaUnlocked = true;
            }).catch(() => {});
          } else {
            this.mediaUnlocked = true;
          }
        }
      } catch (_) {}

      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start(0);
      } catch (_) {}

      if (ctx.state !== 'running') {
        ctx
          .resume()
          .then(() => {
            if (ctx.state === 'running') this.unlocked = true;
          })
          .catch(() => {});
      } else {
        this.unlocked = true;
      }
    }

    _withRunningCtx(fn) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      if (ctx.state === 'running') {
        fn(ctx);
        return;
      }
      const requestedAt = Date.now();
      ctx
        .resume()
        .then(() => {
          if (!this.enabled) return;
          if (ctx.state === 'running' && Date.now() - requestedAt < 400) {
            this.unlocked = true;
            fn(ctx);
          }
        })
        .catch(() => {});
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.unlock();
      }
      return this.enabled;
    }

    tone(freq, duration, type = 'sine', volume = 0.14, startOffset = 0, endFreq = null) {
      this._withRunningCtx((ctx) => {
        const now = ctx.currentTime + startOffset;
        const attack = Math.min(0.015, duration * 0.35);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(Math.max(0.0002, volume), now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain);
        gain.connect(this.master || ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      });
    }

    noise(duration, volume = 0.18, startOffset = 0, lowpassFreq = 900) {
      this._withRunningCtx((ctx) => {
        const now = ctx.currentTime + startOffset;
        const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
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
        gain.gain.setValueAtTime(Math.max(0.0002, volume), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.master || ctx.destination);
        src.start(now);
        src.stop(now + duration + 0.02);
      });
    }

    keyTap() {
      this.tone(620, 0.032, 'triangle', 0.07, 0, 520);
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

    bombWhistle() {
      // Classic aerial bomb descending whistle (~0.62s)
      this.tone(1180, 0.6, 'sine', 0.08, 0, 260);
      this.tone(1240, 0.58, 'triangle', 0.035, 0.02, 275);
    }

    hit() {
      // Heavy explosion boom + debris crackle + tactical chime
      this.noise(0.45, 0.28, 0, 720);
      this.tone(145, 0.42, 'sawtooth', 0.2, 0, 38);
      this.tone(90, 0.36, 'sine', 0.22, 0.02, 30);
      this.tone(587, 0.16, 'triangle', 0.12, 0.24);
      this.tone(880, 0.22, 'triangle', 0.13, 0.36);
    }

    miss() {
      // Ground thud + dust puff
      this.noise(0.24, 0.13, 0, 1300);
      this.tone(180, 0.2, 'sine', 0.12, 0, 85);
    }

    dud() {
      // Metallic clunk + comical fizzle descending wah-wah
      this.tone(240, 0.08, 'triangle', 0.14, 0, 140);
      this.noise(0.16, 0.05, 0.06, 2200);
      this.tone(330, 0.18, 'sawtooth', 0.08, 0.12, 210);
      this.tone(205, 0.26, 'sawtooth', 0.08, 0.3, 125);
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
