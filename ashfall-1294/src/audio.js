/* 재의 주파수 (ASHFALL · 129.4 MHz) — tiny Web Audio chiptune & SFX (safe fallback when AudioContext is missing) */
(function () {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, sfxBus = null, musBus = null;
  let muted = false, musicOn = true;
  let noiseBuf = null;
  let schedTimer = null, nextT = 0, stepIdx = 0, tempo = 82; // 8th steps
  let musicWanted = false;

  // gentle pentatonic melody (C major-ish, 48 eighth-note loop: [semitone offset from C4 or null])
  const MELODY = [
    12, null, 15, null, 19, null, 15, null, 14, null, 12, null, 10, null, null, null,
    12, null, 15, null, 22, null, 19, null, 17, null, 15, null, 12, null, null, null,
    8, null, 12, null, 15, null, 14, null, 12, null, 8, null, 7, null, null, null,
    3, null, 7, null, 12, null, 14, null, 15, null, 14, null, 12, null, null, null,
    15, null, 19, null, 24, null, 19, null, 17, null, 15, null, 14, null, null, null,
    12, null, 15, null, 19, null, 22, null, 19, null, 17, null, 15, null, null, null
  ];
  const BASS = [0, null, null, null, 3, null, null, null, 5, null, null, null, 0, null, null, null,
    0, null, null, null, 8, null, null, null, 5, null, null, null, 7, null, null, null];
  const C4 = 261.63;
  function mtof(m) { return C4 * Math.pow(2, m / 12); }

  function init() {
    if (ctx) return true;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.42; sfxBus.connect(master);
      musBus = ctx.createGain(); musBus.gain.value = 0.16; musBus.connect(master);
      const len = ctx.sampleRate * 0.5;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return !!ctx;
  }
  function resume() {
    if (!init()) return;
    // iPhone Safari: 첫 사용자 제스처 안에서 resume()을 불러야 소리가 풀린다. Promise 거절도 조용히 무시.
    if (ctx.state !== 'running') {
      try { const p = ctx.resume(); if (p && p.catch) p.catch(function () { }); } catch (e) { }
    }
  }
  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.value = muted ? 0 : 0.55;
  }
  function isMuted() { return muted; }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!ctx || muted) return;
    const t = (when || ctx.currentTime);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.2), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, filterFreq, type, when, sweepTo) {
    if (!ctx || muted) return;
    const t = (when || ctx.currentTime);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.setValueAtTime(filterFreq || 1200, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, vol || 0.15), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus);
    s.start(t); s.stop(t + dur + 0.02);
  }

  const S = {
    step() { noise(0.045, 0.05, 480, 'lowpass', 0, 200); },
    swing() { noise(0.12, 0.16, 2400, 'bandpass', 0, 700); },
    hit() { tone(190, 0.09, 'square', 0.22, 0, 70); noise(0.07, 0.14, 900, 'lowpass'); },
    crit() { tone(660, 0.07, 'square', 0.2); tone(990, 0.1, 'square', 0.2, (ctx ? ctx.currentTime + 0.06 : 0)); noise(0.06, 0.1, 2400, 'highpass'); },
    weak() { tone(200, 0.12, 'triangle', 0.14, 0, 140); },
    hurt() { tone(220, 0.18, 'sawtooth', 0.2, 0, 90); },
    coin() { tone(988, 0.06, 'square', 0.14); tone(1319, 0.14, 'square', 0.14, ctx ? ctx.currentTime + 0.055 : 0); },
    orbThrow() { tone(420, 0.14, 'triangle', 0.16, 0, 720); noise(0.08, 0.06, 1600, 'bandpass'); },
    wobble() { tone(520, 0.07, 'square', 0.12, 0, 440); noise(0.04, 0.06, 500, 'lowpass'); },
    catchOk() {
      if (!ctx) return; const t = ctx.currentTime;
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.16, t + i * 0.07));
      tone(1568, 0.3, 'triangle', 0.12, t + 0.28); noise(0.2, 0.06, 3600, 'highpass', t + 0.25);
    },
    catchFail() { tone(300, 0.1, 'square', 0.14, 0, 200); tone(180, 0.16, 'square', 0.14, ctx ? ctx.currentTime + 0.1 : 0, 120); noise(0.08, 0.1, 800, 'lowpass'); },
    berry() { tone(660, 0.06, 'triangle', 0.16); tone(880, 0.09, 'triangle', 0.16, ctx ? ctx.currentTime + 0.05 : 0); },
    dash() { noise(0.14, 0.16, 900, 'bandpass', 0, 2800); tone(300, 0.08, 'triangle', 0.07, 0, 500); },
    chest() {
      if (!ctx) return; const t = ctx.currentTime;
      [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.13, 'square', 0.14, t + i * 0.055));
    },
    shrine() {
      if (!ctx) return; const t = ctx.currentTime;
      [261.6, 329.6, 392, 523.3, 659.3, 784].forEach((f, i) => { tone(f, 1.3, 'triangle', 0.11, t + i * 0.04); tone(f * 2, 0.8, 'sine', 0.04, t + 0.15 + i * 0.03); });
      noise(0.8, 0.05, 4200, 'highpass', t + 0.1);
    },
    ending() {
      if (!ctx) return; const t = ctx.currentTime;
      [392, 523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => { tone(f, 2.2, 'triangle', 0.12, t + i * 0.16); tone(f / 2, 2.0, 'sine', 0.08, t + i * 0.16); });
    },
    heal() { if (!ctx) return; const t = ctx.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'sine', 0.15, t + i * 0.08)); },
    buy() { if (!ctx) return; const t = ctx.currentTime; tone(784, 0.08, 'square', 0.15, t); tone(1047, 0.16, 'square', 0.15, t + 0.08); },
    lvl() { if (!ctx) return; const t = ctx.currentTime; [659, 784, 988, 1319, 1568].forEach((f, i) => tone(f, 0.14, 'square', 0.11, t + i * 0.06)); },
    pop() { tone(700, 0.06, 'square', 0.12, 0, 1100); },
    deny() { tone(160, 0.1, 'square', 0.1, 0, 120); },
    craft() { if (!ctx) return; const t = ctx.currentTime; tone(240, 0.06, 'square', 0.16, t, 120); noise(0.08, 0.14, 2200, 'bandpass', t + 0.02, 600); tone(660, 0.12, 'triangle', 0.14, t + 0.12); tone(880, 0.18, 'triangle', 0.12, t + 0.2); },
    equip() { if (!ctx) return; const t = ctx.currentTime; tone(420, 0.05, 'square', 0.14, t); tone(560, 0.08, 'square', 0.14, t + 0.06); noise(0.05, 0.08, 3000, 'highpass', t + 0.05); },
    warp() { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < 6; i++) tone(220 + i * 90, 0.12, 'triangle', 0.12, t + i * 0.05, 400 + i * 140); noise(0.3, 0.07, 800, 'bandpass', t, 3600); },
    radio() { if (!ctx) return; const t = ctx.currentTime; noise(0.22, 0.1, 1800, 'bandpass', t, 900); tone(880, 0.08, 'square', 0.1, t + 0.1); tone(660, 0.12, 'square', 0.1, t + 0.2); noise(0.15, 0.06, 2400, 'bandpass', t + 0.3, 1200); },
    alarm() { if (!ctx) return; const t = ctx.currentTime; tone(440, 0.16, 'sawtooth', 0.12, t, 660); tone(440, 0.16, 'sawtooth', 0.12, t + 0.22, 660); noise(0.2, 0.08, 1400, 'bandpass', t); }
  };

  // ---- ambient chiptune scheduler ----------------------------------------
  function scheduleLoop() {
    if (!ctx || !musicOn) return;
    const stepDur = 60 / (tempo * 2);
    while (nextT < ctx.currentTime + 0.35) {
      const m = MELODY[stepIdx % MELODY.length];
      const b = BASS[stepIdx % BASS.length];
      const t = nextT;
      if (m !== null && m !== undefined) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = mtof(m);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.10, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 1.6);
        o.connect(g); g.connect(musBus); o.start(t); o.stop(t + stepDur * 1.7);
      }
      if (b !== null && b !== undefined) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = mtof(b - 24);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.12, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 3.4);
        o.connect(g); g.connect(musBus); o.start(t); o.stop(t + stepDur * 3.5);
      }
      // soft hi-hat every other step
      if (stepIdx % 4 === 2) {
        const s = ctx.createBufferSource(); s.buffer = noiseBuf;
        const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.018, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        s.connect(f); f.connect(g); g.connect(musBus); s.start(t); s.stop(t + 0.06);
      }
      nextT += stepDur; stepIdx++;
    }
  }
  function startMusic() {
    if (!init()) return;
    resume();
    musicWanted = true;
    if (schedTimer) return;
    nextT = ctx.currentTime + 0.15; stepIdx = 0;
    schedTimer = setInterval(scheduleLoop, 90);
  }
  function stopMusic() { musicWanted = false; if (schedTimer) { clearInterval(schedTimer); schedTimer = null; } }
  function setMusicOn(on) { musicOn = !!on; if (!musicOn) stopMusic(); else if (musicWanted) { musicWanted = false; startMusic(); } }

  window.EVA = { init, resume, setMuted, isMuted, sfx: S, startMusic, stopMusic, setMusicOn, get ctx() { return ctx; } };
})();
