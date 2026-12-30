// Moss & Mortar — Procedural Web Audio Synthesizer & Stylized Text Bleeps
window.MM = window.MM || {};

(function () {
  let ctx = null;
  let enabled = true;
  let lastBleepAt = 0;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type = 'triangle', gainPeak = 0.08, endFreq = null, delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur = 0.09, gainPeak = 0.05, filterFreq = 900) {
    const c = ensure();
    if (!c) return;
    const sampleRate = c.sampleRate;
    const len = Math.max(1, Math.floor(sampleRate * dur));
    const buf = c.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = c.createGain();
    const now = c.currentTime;
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start(now);
  }

  window.MM.Audio = {
    setEnabled(val) {
      enabled = !!val;
    },
    isEnabled() {
      return enabled;
    },
    unlock() {
      ensure();
    },
    playStep() {
      noiseBurst(0.04, 0.016, 420);
    },
    playTill() {
      noiseBurst(0.09, 0.06, 320);
      tone(140, 0.08, 'sine', 0.05, 85);
    },
    playWater() {
      noiseBurst(0.14, 0.045, 1600);
      tone(540, 0.07, 'sine', 0.03, 760);
    },
    playPlant() {
      tone(320, 0.07, 'triangle', 0.06, 480);
    },
    playHarvest() {
      tone(523.25, 0.09, 'triangle', 0.08, 659.25);
      tone(659.25, 0.14, 'triangle', 0.07, 783.99, 0.06);
    },
    playChop() {
      noiseBurst(0.08, 0.07, 650);
      tone(160, 0.09, 'square', 0.04, 90);
    },
    playMine() {
      tone(680, 0.06, 'square', 0.045, 290);
      noiseBurst(0.06, 0.05, 1900);
    },
    playHurt() {
      tone(210, 0.15, 'sawtooth', 0.06, 110);
    },
    playCoin() {
      tone(784, 0.08, 'triangle', 0.07);
      tone(1046.5, 0.16, 'triangle', 0.07, null, 0.07);
    },
    playSplash() {
      noiseBurst(0.18, 0.06, 1100);
      tone(420, 0.12, 'sine', 0.04, 210);
    },
    playBleep(pitch = 330) {
      const now = performance.now();
      if (now - lastBleepAt < 58) return;
      lastBleepAt = now;
      const jitter = (Math.random() - 0.5) * 45;
      tone(pitch + jitter, 0.045, 'triangle', 0.045, pitch + jitter * 0.4);
    },
    playWingRestore() {
      const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
      notes.forEach((n, i) => {
        tone(n, 0.45, 'triangle', 0.08, null, i * 0.09);
      });
    },
    playDayStart() {
      tone(392.0, 0.18, 'sine', 0.05);
      tone(523.25, 0.25, 'sine', 0.05, null, 0.12);
    },
    playClick() {
      tone(520, 0.035, 'triangle', 0.04, 620);
    }
  };
})();
