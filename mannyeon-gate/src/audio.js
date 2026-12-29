/* 만년의 문 — Web Audio 합성음 (효과음 30종+ · 봉인/문 열림 · 시대별 앰비언트) */
'use strict';

var Sfx = (function () {
  var ctx = null, master = null, musicGain = null, sfxGain = null;
  var muted = false;
  var noiseBuf = null;
  var musicTimer = null, musicEra = -1, musicStep = 0, musicPlaying = false;

  var SCALES = [
    [261.6, 293.7, 329.6, 392.0, 440.0, 523.3],   // 설원 — D 도리안 느낌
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
      // 2초짜리 무작위 소리 버퍼 (칼날·타격·돌문 소리용)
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

  function chord(tones, dur, vol, type, delay) {
    for (var i = 0; i < tones.length; i++) blip(tones[i], tones[i], dur, type || 'triangle', vol || 0.12, (delay || 0) + i * 0.04);
  }

  var SFX = {
    slash1: function () { noiseBurst(0.11, 0.22, 2400, 700, 1.1); blip(520, 240, 0.09, 'triangle', 0.10); },
    slash2: function () { noiseBurst(0.12, 0.24, 3000, 800, 1.2); blip(620, 280, 0.09, 'triangle', 0.10); },
    slash3: function () { noiseBurst(0.2, 0.3, 3600, 420, 1.0); blip(260, 110, 0.18, 'sawtooth', 0.10); blip(880, 440, 0.12, 'triangle', 0.08); },
    hit: function () { noiseBurst(0.07, 0.26, 900, 300, 0.9); blip(190, 90, 0.08, 'square', 0.09); },
    crit: function () { blip(1180, 1760, 0.09, 'square', 0.10); noiseBurst(0.12, 0.28, 2200, 500, 1.0); blip(240, 80, 0.14, 'sawtooth', 0.12); },
    hurt: function () { blip(220, 70, 0.26, 'sawtooth', 0.22); noiseBurst(0.16, 0.28, 500, 200, 0.8); },
    dodge: function () { noiseBurst(0.18, 0.2, 500, 2600, 1.6); blip(300, 620, 0.13, 'sine', 0.06); },
    burst: function () {
      blip(160, 880, 0.5, 'sine', 0.2); blip(320, 1760, 0.42, 'triangle', 0.1, 0.04);
      noiseBurst(0.5, 0.26, 400, 4200, 1.0); chord([523.3, 659.3, 784.0, 1046.5], 0.65, 0.09, 'triangle', 0.1);
    },
    pickup: function () { blip(880, 1320, 0.09, 'triangle', 0.12); },
    coin: function () { blip(1320, 1760, 0.07, 'square', 0.05); blip(1760, 1760, 0.09, 'triangle', 0.08, 0.05); },
    xp: function () { blip(660, 990, 0.07, 'sine', 0.07); },
    heal: function () { chord([523.3, 659.3, 784.0], 0.28, 0.1, 'sine'); },
    levelup: function () { chord([523.3, 659.3, 784.0, 1046.5], 0.4, 0.13, 'triangle'); blip(1568, 1568, 0.35, 'sine', 0.08, 0.22); },
    uiClick: function () { blip(700, 980, 0.05, 'square', 0.06); },
    uiBack: function () { blip(520, 360, 0.07, 'square', 0.06); },
    uiOpen: function () { blip(420, 760, 0.12, 'triangle', 0.09); },
    gateAppear: function () {
      blip(196, 147, 0.7, 'triangle', 0.12); noiseBurst(0.5, 0.12, 260, 120, 1.0, 0, 'lowpass');
      chord([392.0, 493.9, 587.3], 0.9, 0.08, 'sine', 0.15);
    },
    sealBreak: function () {
      noiseBurst(0.12, 0.24, 2600, 800, 1.6); blip(110, 70, 0.16, 'square', 0.18);
      chord([587.3, 880.0, 1174.7], 0.35, 0.09, 'triangle', 0.05);
    },
    sealDeny: function () { blip(180, 140, 0.09, 'square', 0.1); },
    gateOpen: function () {
      noiseBurst(0.9, 0.3, 160, 60, 0.8, 0, 'lowpass'); blip(80, 50, 0.8, 'sawtooth', 0.16);
      chord([392.0, 587.3, 784.0, 1174.7], 0.9, 0.12, 'triangle', 0.25);
      blip(1568, 2093, 0.55, 'sine', 0.07, 0.29);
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
    chimeNote: function (n) { var s = SCALES[musicEra < 0 ? 0 : musicEra]; blip(s[n % s.length], s[n % s.length], 0.18, 'triangle', 0.06); }
  };

  function sfx(name, arg) {
    if (muted) return;
    if (!ensure()) return;
    try { if (SFX[name]) SFX[name](arg); } catch (e) { }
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
    unlock: unlock, sfx: sfx,
    startMusic: startMusic, stopMusic: stopMusic, setMuted: setMuted, isMuted: isMuted,
    state: function () { return ctx ? ctx.state : 'none'; }
  };
})();
