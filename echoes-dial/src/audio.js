/* 만년의 다이얼 — Web Audio 합성음 (효과음 30종+ · 라디오 지직거림 · 시대별 앰비언트) */
'use strict';

var DialAudio = (function () {
  var ctx = null, master = null, musicGain = null, sfxGain = null;
  var muted = false;
  var staticSrc = null, staticGain = null, staticFilter = null, staticOn = false;
  var noiseBuf = null;
  var musicTimer = null, musicEra = -1, musicStep = 0, musicPlaying = false;

  var SCALES = [
    [261.6, 293.7, 329.6, 392.0, 440.0, 523.3],   // 빙하해 — D 도리안 느낌
    [293.7, 329.6, 392.0, 440.0, 493.9, 587.3],   // 신단수
    [329.6, 392.0, 440.0, 493.9, 587.3, 659.3],   // 처용
    [349.2, 392.0, 440.0, 523.3, 587.3, 698.5],   // 1446
    [261.6, 311.1, 349.2, 392.0, 466.2, 523.3],   // 1978
    [392.0, 440.0, 493.9, 587.3, 659.3, 784.0]    // 2027
  ];

  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.85; sfxGain.connect(master);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
      // 2초 화이트노이즈 버퍼
      var len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }

  function unlock() {
    var c = ensure();
    if (!c) return;
    if (c.state === 'suspended') { try { c.resume().catch(function () { }); } catch (e) { } }
  }

  function now() { return ctx ? ctx.currentTime : 0; }

  function blip(f0, f1, dur, type, vol, delay, dest) {
    if (!ctx) return;
    try {
      var t = now() + (delay || 0);
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(Math.max(20, f0), t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.2), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || sfxGain);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { }
  }

  function noiseBurst(dur, vol, f0, f1, q, delay, type) {
    if (!ctx || !noiseBuf) return;
    try {
      var t = now() + (delay || 0);
      var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      var f = ctx.createBiquadFilter(); f.type = type || 'bandpass';
      f.Q.value = q || 1.2;
      f.frequency.setValueAtTime(Math.max(30, f0), t);
      if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0003, vol || 0.2), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(sfxGain);
      s.start(t); s.stop(t + dur + 0.03);
    } catch (e) { }
  }

  function chord(freqs, dur, vol, type, delay) {
    for (var i = 0; i < freqs.length; i++) blip(freqs[i], freqs[i], dur, type || 'triangle', vol || 0.12, (delay || 0) + i * 0.04);
  }

  var SFX = {
    slash1: function () { noiseBurst(0.11, 0.22, 2400, 700, 1.1); blip(520, 240, 0.09, 'triangle', 0.10); },
    slash2: function () { noiseBurst(0.12, 0.24, 3000, 800, 1.2); blip(620, 280, 0.09, 'triangle', 0.10); },
    slash3: function () { noiseBurst(0.2, 0.3, 3600, 420, 1.0); blip(260, 110, 0.18, 'sawtooth', 0.10); blip(880, 440, 0.12, 'triangle', 0.08); },
    hit: function () { noiseBurst(0.07, 0.26, 900, 300, 0.9); blip(190, 90, 0.08, 'square', 0.09); },
    crit: function () { blip(1180, 1760, 0.09, 'square', 0.10); noiseBurst(0.12, 0.28, 2200, 500, 1.0); blip(240, 80, 0.14, 'sawtooth', 0.12); },
    hurt: function () { blip(220, 70, 0.26, 'sawtooth', 0.22); noiseBurst(0.16, 0.28, 500, 200, 0.8); },
    dodge: function () { noiseBurst(0.18, 0.2, 500, 2600, 1.6); blip(300, 620, 0.13, 'sine', 0.06); },
    pulse: function () {
      blip(160, 1294, 0.5, 'sine', 0.2); blip(320, 2588, 0.42, 'triangle', 0.1, 0.04);
      noiseBurst(0.5, 0.26, 400, 4800, 1.0); chord([523.3, 659.3, 784.0, 1046.5], 0.65, 0.09, 'triangle', 0.1);
    },
    pickup: function () { blip(880, 1320, 0.09, 'triangle', 0.12); },
    coin: function () { blip(1320, 1760, 0.07, 'square', 0.05); blip(1760, 1760, 0.09, 'triangle', 0.08, 0.05); },
    xp: function () { blip(660, 990, 0.07, 'sine', 0.07); },
    heal: function () { chord([523.3, 659.3, 784.0], 0.28, 0.1, 'sine'); },
    levelup: function () { chord([523.3, 659.3, 784.0, 1046.5], 0.4, 0.13, 'triangle'); blip(1568, 1568, 0.35, 'sine', 0.08, 0.22); },
    uiClick: function () { blip(700, 980, 0.05, 'square', 0.06); },
    uiBack: function () { blip(520, 360, 0.07, 'square', 0.06); },
    uiOpen: function () { blip(420, 760, 0.12, 'triangle', 0.09); },
    dialTick: function () { noiseBurst(0.025, 0.1, 1400, 1400, 4.0); blip(1200, 800, 0.02, 'square', 0.04); },
    dialLock: function () {
      blip(90, 60, 0.14, 'square', 0.22); noiseBurst(0.05, 0.24, 2400, 900, 2);
      chord([392.0, 587.3, 784.0, 1174.7], 0.9, 0.12, 'triangle', 0.09);
      blip(1568, 2093, 0.55, 'sine', 0.07, 0.12);
    },
    bossHorn: function () { blip(98, 73, 0.9, 'sawtooth', 0.22); blip(147, 110, 0.9, 'sawtooth', 0.13, 0.03); noiseBurst(0.6, 0.14, 220, 90, 1.0, 0, 'lowpass'); },
    bossHit: function () { noiseBurst(0.08, 0.22, 700, 260, 0.8); blip(140, 70, 0.1, 'square', 0.1); },
    bossDie: function () {
      blip(220, 40, 1.1, 'sawtooth', 0.24); noiseBurst(1.0, 0.3, 1800, 120, 0.7);
      chord([523.3, 659.3, 784.0, 1046.5, 1318.5], 1.1, 0.11, 'triangle', 0.35);
    },
    explode: function () { noiseBurst(0.35, 0.34, 700, 120, 0.7, 0, 'lowpass'); blip(150, 45, 0.3, 'sawtooth', 0.18); },
    shoot: function () { blip(720, 480, 0.09, 'triangle', 0.07); noiseBurst(0.05, 0.08, 2200, 1200, 2); },
    enemyDie: function () { noiseBurst(0.16, 0.22, 1000, 260, 1.0); blip(320, 120, 0.14, 'triangle', 0.1); },
    tele: function () { blip(300, 520, 0.1, 'sine', 0.06); },
    eventOpen: function () { chord([440, 554.4, 659.3], 0.35, 0.11, 'triangle'); noiseBurst(0.3, 0.08, 900, 2400, 1.4); },
    choice: function () { blip(660, 1100, 0.14, 'triangle', 0.13); chord([660, 880, 1100], 0.22, 0.07, 'sine', 0.06); },
    relic: function () { chord([587.3, 740.0, 880.0, 1174.7], 0.5, 0.12, 'triangle'); },
    era: function () { chord([261.6, 392.0, 523.3, 784.0], 1.2, 0.12, 'sine'); noiseBurst(0.9, 0.14, 300, 3600, 1.2); },
    cheer: function () { chord([523.3, 659.3, 784.0, 1046.5], 0.8, 0.12, 'triangle'); blip(1046.5, 1568, 0.6, 'sine', 0.08, 0.3); },
    chime: function () { blip(880, 880, 0.5, 'sine', 0.1); blip(1318.5, 1318.5, 0.6, 'sine', 0.08, 0.12); },
    thunder: function () { noiseBurst(0.35, 0.26, 3000, 500, 1.0); blip(900, 200, 0.16, 'sawtooth', 0.08); },
    shock: function () { noiseBurst(0.3, 0.25, 380, 90, 0.8, 0, 'lowpass'); blip(120, 50, 0.25, 'sine', 0.16); },
    shield: function () { blip(520, 1040, 0.18, 'sine', 0.1); },
    warp: function () { blip(200, 1600, 0.45, 'sine', 0.12); noiseBurst(0.45, 0.16, 600, 4200, 1.6); },
    smash: function () { noiseBurst(0.16, 0.26, 1500, 420, 1.6); blip(260, 90, 0.12, 'triangle', 0.1); },
    tuneNote: function (n) { var s = SCALES[musicEra < 0 ? 0 : musicEra]; blip(s[n % s.length], s[n % s.length], 0.18, 'triangle', 0.06); }
  };

  function sfx(name, arg) {
    if (muted) return;
    if (!ensure()) return;
    try { if (SFX[name]) SFX[name](arg); } catch (e) { }
  }

  /* ---------- 라디오 지직거림 (다이얼 화면) ---------- */
  function startStatic() {
    if (!ensure() || !noiseBuf) return;
    try {
      if (!staticSrc) {
        staticSrc = ctx.createBufferSource(); staticSrc.buffer = noiseBuf; staticSrc.loop = true;
        staticFilter = ctx.createBiquadFilter(); staticFilter.type = 'bandpass'; staticFilter.Q.value = 0.9; staticFilter.frequency.value = 1600;
        staticGain = ctx.createGain(); staticGain.gain.value = 0.0001;
        staticSrc.connect(staticFilter); staticFilter.connect(staticGain); staticGain.connect(master);
        staticSrc.start();
      }
      staticOn = true;
      var t = now();
      staticGain.gain.cancelScheduledValues(t);
      staticGain.gain.setValueAtTime(0.0001, t);
      staticGain.gain.exponentialRampToValueAtTime(0.22, t + 0.08);
    } catch (e) { }
  }
  // level 0(맑음) ~ 1(지직거림 심함)
  function setStatic(level) {
    if (!ctx || !staticOn || !staticGain) return;
    try {
      var t = now(); var lv = Math.max(0, Math.min(1, level));
      staticGain.gain.setTargetAtTime(0.0001 + lv * lv * 0.3, t, 0.04);
      staticFilter.frequency.setTargetAtTime(500 + (1 - lv) * 3100, t, 0.05);
      staticFilter.Q.setTargetAtTime(0.5 + lv * 0.8, t, 0.05);
    } catch (e) { }
  }
  function stopStatic() {
    if (!ctx || !staticGain) return;
    try {
      var t = now();
      staticGain.gain.cancelScheduledValues(t);
      staticGain.gain.setTargetAtTime(0.0001, t, 0.06);
      staticOn = false;
    } catch (e) { }
  }

  /* ---------- 시대별 잔잔한 앰비언트 ---------- */
  function startMusic(eraIdx) {
    if (!ensure()) return;
    musicEra = eraIdx;
    if (musicPlaying) return;
    musicPlaying = true; musicStep = 0;
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = setInterval(function () {
      if (!ctx || muted || !musicPlaying) return;
      try {
        var sc = SCALES[musicEra < 0 ? 0 : musicEra];
        musicStep++;
        // 3음 아르페지오 + 가끔 베이스
        var pat = [0, 2, 4, 2, 1, 3, 5, 3];
        var idx = pat[musicStep % pat.length];
        var f = sc[idx];
        if (musicStep % 2 === 0) blip(f, f, 0.42, 'sine', 0.075, 0, musicGain);
        if (musicStep % 4 === 1) blip(f * 2, f * 2, 0.22, 'triangle', 0.03, 0, musicGain);
        if (musicStep % 8 === 0) blip(sc[0] / 2, sc[0] / 2, 0.9, 'sine', 0.09, 0, musicGain);
        if (musicStep % 8 === 4) blip(sc[3] / 2, sc[3] / 2, 0.7, 'sine', 0.06, 0, musicGain);
      } catch (e) { }
    }, 300);
  }
  function stopMusic() {
    musicPlaying = false;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }
  function setMuted(m) {
    muted = !!m;
    if (master && ctx) { try { master.gain.setTargetAtTime(muted ? 0 : 0.6, now(), 0.03); } catch (e) { } }
    return muted;
  }
  function isMuted() { return muted; }

  return {
    unlock: unlock, sfx: sfx, startStatic: startStatic, setStatic: setStatic, stopStatic: stopStatic,
    startMusic: startMusic, stopMusic: stopMusic, setMuted: setMuted, isMuted: isMuted,
    state: function () { return ctx ? ctx.state : 'none'; }
  };
})();
