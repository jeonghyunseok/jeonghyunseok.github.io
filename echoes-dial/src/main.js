/* 만년의 다이얼 — 메인 (루프 · UI · 다이얼 튜닝 · 전설 이벤트 · 퍽 · 세이브 · QA 훅) */
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };
  var dom = {};
  var IDS = ['game', 'era-freq', 'era-year', 'era-name', 'btn-mute', 'btn-menu', 'hp-fill', 'hp-txt', 'lv-txt', 'xp-fill',
    'objective', 'obj-ico', 'obj-txt', 'daily-chip', 'boss-bar', 'boss-name', 'boss-phase', 'boss-hp-fill', 'synergy-chips',
    'compass', 'compass-arrow', 'compass-dist', 'joy-zone', 'joy', 'joy-knob', 'btn-pulse', 'btn-dodge', 'btn-attack', 'pulse-pct',
    'toast', 'boss-card', 'boss-card-name', 'boss-card-title', 'boss-card-line',
    'title', 'btn-continue', 'btn-new', 'btn-daily', 'btn-records', 'btn-code', 'title-saveinfo', 'title-meta',
    'era-intro', 'era-intro-img', 'era-intro-freq', 'era-intro-year', 'era-intro-name', 'era-intro-tag', 'era-intro-line',
    'dial', 'dial-target', 'dial-noise', 'dial-freq', 'dial-track', 'dial-ticks', 'dial-knob', 'dial-hint', 'dial-auto', 'dial-go',
    'event', 'ev-art', 'ev-name', 'ev-speaker', 'ev-text', 'ev-choices',
    'perk', 'perk-lv', 'perk-cards',
    'menu', 'menu-objective', 'menu-stats', 'menu-relics', 'weapon-list', 'btn-resume', 'btn-return-spawn', 'btn-menu-sound', 'btn-menu-code', 'btn-menu-title',
    'code', 'code-text', 'btn-code-export', 'btn-code-import', 'code-msg', 'btn-code-close',
    'records', 'records-list', 'btn-records-close',
    'ending', 'end-img', 'end-title', 'end-grade', 'end-text', 'end-stats', 'btn-ngplus', 'btn-ending-title'];
  var introTimer = null, toastTimer = null, bossCardTimer = null;
  var hudCache = {};
  var dialState = { value: 0, target: 0, locked: false, dragging: false, autoT: 0, tickAcc: 0, prevVal: 0, goTimer: null, lockedAt: 0 };
  var joy = { id: null, ox: 0, oy: 0 };

  function show(sel) { var el = typeof sel === 'string' ? $(sel.replace(/^#/, '')) : sel; if (el) el.classList.add('show'); }
  function hide(sel) { var el = typeof sel === 'string' ? $(sel.replace(/^#/, '')) : sel; if (el) el.classList.remove('show'); }
  function hideAllOverlays() {
    ['title', 'era-intro', 'dial', 'event', 'perk', 'menu', 'code', 'records', 'ending'].forEach(hide);
    document.body.classList.remove('modal-open', 'intro-mode');
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* ============================================ 초기화 */
  function init() {
    IDS.forEach(function (id) { dom[toCamel(id)] = $(id); });
    G.canvas = dom.game;
    G.ctx = G.canvas.getContext('2d');
    G.dialNoiseCtx = dom.dialNoise.getContext('2d');
    loadMeta();
    if (G.meta.muted) DialAudio.setMuted(true);
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });
    bindTitle(); bindGlobalInput(); bindJoy(); bindActionButtons(); bindDial(); bindMenu(); bindCode(); bindRecords(); bindEnding();
    refreshTitle();
    G.last = performance.now();
    requestAnimationFrame(loop);
  }
  function toCamel(s) { return s.replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); }); }

  function resize() {
    G.vw = window.innerWidth || 390;
    G.vh = window.innerHeight || 844;
    G.dpr = Math.min(window.devicePixelRatio || 1, 2);
    G.canvas.width = Math.max(1, Math.round(G.vw * G.dpr));
    G.canvas.height = Math.max(1, Math.round(G.vh * G.dpr));
    G.camera.zoom = G.vw < 640 ? 1.18 : clamp(Math.min(G.vw / 1020, G.vh / 700), 1.0, 1.22);
  }

  /* ============================================ 타이틀 */
  function refreshTitle() {
    loadMeta();
    var s = loadSave();
    dom.btnContinue.hidden = !s;
    if (s) {
      var era = ERAS[s.era];
      dom.btnContinue.textContent = '▶ 이어하기 — ' + era.freqLabel + ' 「' + era.name + '」 Lv.' + s.lvl + (s.ng ? ' · NG+' + s.ng : '') + (s.daily ? ' · 오늘의 주파수' : '');
      dom.titleSaveinfo.textContent = '저장된 방송: ' + era.year + ' · 제단 ' + (s.altarsDone || 0) + '/2 · 유물 ' + (s.relics ? s.relics.length : 0) + '개 · 시간 ' + fmtTime(s.playTime || 0);
    } else {
      dom.titleSaveinfo.textContent = '';
    }
    var d = G.meta.daily;
    var dailyTxt = (d && d.date === todayStr() && d.bestScore) ? (' · 오늘 최고 ' + d.bestScore + '점') : '';
    dom.titleMeta.textContent = '무기 ' + G.meta.unlocked.length + '/6 해금 · 엔딩 ' + G.meta.endings.length + '/3 · 최고 NG+' + (G.meta.bestNg || 0) + dailyTxt;
    dom.btnMute.textContent = DialAudio.isMuted() ? '🔇' : '🔊';
    dom.btnMenuSound.textContent = DialAudio.isMuted() ? '🔇 소리 꺼짐' : '🔊 소리 켜짐';
  }

  function bindTitle() {
    dom.btnNew.addEventListener('click', function () { DialAudio.unlock(); DialAudio.sfx('uiClick'); startRun({}); });
    dom.btnContinue.addEventListener('click', function () {
      DialAudio.unlock(); DialAudio.sfx('uiClick');
      var s = loadSave(); if (s) startRun({ restore: s });
    });
    dom.btnDaily.addEventListener('click', function () {
      DialAudio.unlock(); DialAudio.sfx('uiClick');
      startRun({ daily: true, seed: dailySeed() });
    });
    dom.btnRecords.addEventListener('click', function () { DialAudio.unlock(); DialAudio.sfx('uiOpen'); openRecords(); });
    dom.btnCode.addEventListener('click', function () { DialAudio.unlock(); DialAudio.sfx('uiOpen'); openCode(); });
    dom.eraIntro.addEventListener('click', function () { beginPlay(); });
  }

  function goTitle() {
    clearTimeout(introTimer); clearTimeout(dialState.goTimer);
    DialAudio.stopMusic(); DialAudio.stopStatic();
    hideAllOverlays(); clearInputs();
    G.scene = 'title'; G.modal = null;
    document.body.classList.add('title-mode');
    refreshTitle();
    show('#title');
  }

  /* ============================================ 시작/시대 전환 */
  function startRun(opts) {
    opts = opts || {};
    loadMeta(); clearInputs(); hideAllOverlays();
    G.modal = null; G.pendingPerks = 0; G.usedEvents = []; G.kills = 0; G.gold = 0; G.deaths = 0; G.playTime = 0;
    G.spawnT = 0; G.hintArenaT = 0; G.effects = []; G.ambient = []; G.boss = null; G.echoes = []; G.player = null;
    G.relics = {}; G.perks = {}; G.weapon = 'dagger'; G.hitStop = 0; G.camera.flash = 0;
    if (opts.restore) {
      var s = opts.restore;
      G.seed = s.seed >>> 0; G.ng = s.ng || 0; G.daily = !!s.daily;
      G.weapon = WEAPONS[s.weapon] ? s.weapon : 'dagger';
      (s.relics || []).forEach(function (id) { if (RELICS[id]) G.relics[id] = true; });
      G.perks = s.perks || {};
      G.usedEvents = (s.usedEvents || []).slice();
      G.kills = s.kills || 0; G.gold = s.gold || 0; G.deaths = s.deaths || 0; G.playTime = s.playTime || 0;
      var p = makePlayer(s.lvl || 1, s.xp || 0, s.xpNext || 30, s.gauge || 0, s.hp || 100, s.reviveUsed);
      G.player = p;
      recalcStats();
      p.maxHp = G.stats.baseHp; p.hp = clamp(s.hp || p.maxHp, 1, p.maxHp);
      setupEra(s.era, { altarsDone: s.altarsDone || 0, player: p });
      recalcStats(); p.maxHp = G.stats.baseHp; p.hp = clamp(p.hp, 1, p.maxHp);
    } else {
      G.seed = opts.seed !== undefined ? (opts.seed >>> 0) : ((Math.random() * 0xFFFFFFFE) >>> 0);
      G.ng = opts.ng || 0; G.daily = !!opts.daily;
      recalcStats();
      setupEra(0, { resetPlayer: true });
      recalcStats();
      G.player.hp = G.stats.baseHp;
    }
    G.runStartTime = Date.now();
    document.body.classList.remove('title-mode');
    G.scene = 'intro';
    saveRun();
    showEraIntro();
    updateHUD();
  }

  function makePlayer(lvl, xp, xpNext, gauge, hp, reviveUsed) {
    return {
      x: SPAWN_PT.x, y: SPAWN_PT.y, r: 13, hp: hp || 100, maxHp: 100,
      lvl: lvl || 1, xp: xp || 0, xpNext: xpNext || 24, gauge: gauge || 0, face: -Math.PI / 2,
      moving: false, atkCd: 0, combo: 0, comboT: 0, atkCount: 0,
      dodgeT: 0, dodgeCd: 0, dodgeDir: 0, invuln: 1.8, hitT: 0, ghosts: [],
      reviveUsed: !!reviveUsed, stuckT: 0, pulseAnim: 0, reflectCd: 0
    };
  }

  function showEraIntro() {
    var era = ERAS[G.era];
    dom.eraIntroImg.src = era.img;
    dom.eraIntroFreq.textContent = era.freqLabel;
    dom.eraIntroYear.textContent = era.year;
    dom.eraIntroName.textContent = era.name;
    dom.eraIntroTag.textContent = '“' + era.tagline + '”';
    dom.eraIntroLine.textContent = era.intro;
    document.body.classList.add('intro-mode');
    show('#era-intro');
    DialAudio.unlock(); DialAudio.sfx('era'); DialAudio.startMusic(G.era);
    clearTimeout(introTimer);
    introTimer = setTimeout(beginPlay, 2800);
  }

  function beginPlay() {
    if (G.scene !== 'intro') return;
    clearTimeout(introTimer);
    hide('#era-intro'); document.body.classList.remove('intro-mode');
    G.scene = 'play';
    if (G.player) G.player.invuln = Math.max(G.player.invuln, 1.4);
    G.last = performance.now();
    var obj = getObjective();
    if (obj) showToast('🎯 ' + ERAS[G.era].freqLabel + ' 「' + ERAS[G.era].name + '」 — ' + obj.label, 2400);
  }

  /* ============================================ 목표/나침반 */
  function getObjective() {
    if (!G.world || !G.player) return null;
    var p = G.player;
    var pending = G.altars.filter(function (a) { return !a.done; });
    if (pending.length) {
      pending.sort(function (a, b) { return dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y); });
      return { x: pending[0].x, y: pending[0].y, label: '전설의 제단 ' + (G.altars.length - pending.length) + '/2 — 빛나는 제단으로', ico: '✦' };
    }
    if (G.boss && !G.boss.dead) return { x: G.boss.x, y: G.boss.y, label: '보스: ' + G.boss.name + ' 격파!', ico: '⚔' };
    if (G.boss && G.boss.dead) return null;
    return { x: G.world.arena.x, y: G.world.arena.y, label: '송신탑 결계 — ' + (G.era === 5 ? '침묵의 노이즈' : '시대의 수호자'), ico: '📡' };
  }

  function updateCompass(obj) {
    if (!obj || G.modal || G.scene !== 'play') { dom.compass.hidden = true; return; }
    if (G.boss && !G.boss.dead) { dom.compass.hidden = true; return; }
    var p = G.player;
    var dx = obj.x - p.x, dy = obj.y - p.y, d = Math.hypot(dx, dy);
    if (d < 46) { dom.compass.hidden = true; return; }
    dom.compass.hidden = false;
    var ang = Math.atan2(dy, dx);
    var cx = G.vw / 2, cy = G.vh / 2;
    var rx = Math.min(G.vw * 0.36, 300), ry = Math.min(G.vh * 0.31, 250);
    var x = cx + Math.cos(ang) * rx, y = cy + Math.sin(ang) * ry;
    dom.compass.style.left = x + 'px';
    dom.compass.style.top = y + 'px';
    dom.compassArrow.style.transform = 'rotate(' + ang + 'rad)';
    dom.compassDist.textContent = Math.round(d / 10) + 'm';
  }

  /* ============================================ HUD */
  function setTxt(el, key, val) { if (hudCache[key] !== val) { hudCache[key] = val; el.textContent = val; } }
  function updateHUD() {
    if (!G.player || !G.world) return;
    var p = G.player, era = ERAS[G.era], S = G.stats;
    setTxt(dom.eraFreq, 'freq', era.freqLabel);
    setTxt(dom.eraYear, 'year', era.year);
    setTxt(dom.eraName, 'ename', era.name + (G.ng ? ' · NG+' + G.ng : ''));
    var hpPct = clamp(p.hp / p.maxHp * 100, 0, 100).toFixed(1) + '%';
    if (hudCache.hp !== hpPct) { hudCache.hp = hpPct; dom.hpFill.style.width = hpPct; }
    setTxt(dom.hpTxt, 'hptxt', Math.ceil(p.hp) + '/' + p.maxHp);
    setTxt(dom.lvTxt, 'lv', 'Lv.' + p.lvl);
    var xpPct = clamp(p.xp / p.xpNext * 100, 0, 100).toFixed(1) + '%';
    if (hudCache.xp !== xpPct) { hudCache.xp = xpPct; dom.xpFill.style.width = xpPct; }
    var g = Math.floor(p.gauge);
    setTxt(dom.pulsePct, 'pct', g + '%');
    if (hudCache.pct2 !== g) { hudCache.pct2 = g; dom.btnPulse.classList.toggle('ready', g >= 100); }
    var obj = getObjective();
    if (obj) { setTxt(dom.objTxt, 'obj', obj.label); setTxt(dom.objIco, 'obji', obj.ico); }
    dom.dailyChip.hidden = !G.daily;
    updateCompass(obj);
    // 보스 바
    var b = G.boss;
    if (b && !b.dead) {
      dom.bossBar.hidden = false;
      var bPct = clamp(b.hp / b.maxHp * 100, 0, 100).toFixed(1) + '%';
      if (hudCache.bhp !== bPct) { hudCache.bhp = bPct; dom.bossHpFill.style.width = bPct; }
      setTxt(dom.bossName, 'bname', b.name);
      setTxt(dom.bossPhase, 'bphase', b.phase >= 2 ? '2페이즈' : '1페이즈');
    } else { dom.bossBar.hidden = true; }
    // 시너지 칩
    var syn = (S.syn || []).join(',');
    if (hudCache.syn !== syn) {
      hudCache.syn = syn;
      dom.synergyChips.innerHTML = '';
      (S.syn || []).forEach(function (sid) {
        var sy = null; SYNERGIES.forEach(function (x) { if (x.id === sid) sy = x; });
        if (sy) { var s = document.createElement('span'); s.className = 'syn-chip'; s.innerHTML = '⚡ <b>' + sy.name + '</b>'; dom.synergyChips.appendChild(s); }
      });
    }
  }
  window.showToast = function (msg, ms) {
    dom.toast.textContent = msg; dom.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { dom.toast.hidden = true; }, ms || 2000);
  };
  window.showBossCard = function (def) {
    dom.bossCardName.textContent = def.name;
    dom.bossCardTitle.textContent = def.title;
    dom.bossCardLine.textContent = def.line || '';
    dom.bossCard.hidden = false;
    clearTimeout(bossCardTimer);
    bossCardTimer = setTimeout(function () { dom.bossCard.hidden = true; }, 2600);
    dom.bossBar.hidden = false;
  };
  window.showBossPhase = function (b) { toast('⚠ ' + b.name + ' — 2페이즈!', 2200); };
  window.onBossDefeated = function (b) { dom.bossCard.hidden = true; dom.bossBar.hidden = true; saveRun(); };

  /* ============================================ 루프 */
  function loop(now) {
    requestAnimationFrame(loop);
    var dtReal = Math.min(0.05, (now - G.last) / 1000); G.last = now;
    if (G.scene === 'dial') { updateDialFrame(dtReal); return; }
    if (G.scene === 'title' || G.scene === 'ending') { return; }
    if (G.hitStop > 0) { G.hitStop -= dtReal; render(); return; }
    if (G.scene === 'play' && !G.modal) {
      var dt = dtReal;
      G.t += dt; G.playTime += dt;
      updatePlayer(dt); updateSwings(dt);
      if (G.boss) updateBoss(dt);
      if (G.echoes.length) updateEchoes(dt);
      updateEnemies(dt); updateBullets(dt); updatePickups(dt); updateRings(dt);
      updateTelegraphs(dt); updateZones(dt); updateParticles(dt); updateCamera(dt); updateAmbient(dt);
      checkAltarsAndArena();
      G.spawnT = (G.spawnT || 0) + dt;
      if (G.spawnT > 3.6 && !G.boss && !G.flags.noSpawn && G.enemies.length < 12 + G.ng * 2) { G.spawnT = 0; spawnRandomEnemy(false); }
      if (G.pendingPerks > 0) openPerkModal();
      updateHUD();
      render();
    } else if (G.scene === 'intro') {
      G.t += dtReal * 0.5;
      updateAmbient(dtReal * 0.5); updateCamera(dtReal); updateParticles(dtReal);
      render();
    } else {
      render();
    }
  }

  /* ============================================ 전설 이벤트 */
  window.openLegendEvent = function (altar) {
    if (G.scene !== 'play' || G.modal || !altar || altar.done) return;
    G.eventAltar = altar;
    G.modal = 'event';
    document.body.classList.add('modal-open');
    var pool = LEGENDS.filter(function (l) { return G.usedEvents.indexOf(l.id) < 0; });
    if (!pool.length) { G.usedEvents = []; pool = LEGENDS.slice(); }
    var ev = pool[(Math.random() * pool.length) | 0];
    G.usedEvents.push(ev.id);
    G.modalData = ev;
    dom.evArt.textContent = ev.icon;
    dom.evName.textContent = ev.name;
    dom.evSpeaker.textContent = '— ' + ev.speaker + ' —';
    dom.evText.textContent = ev.text;
    dom.evChoices.innerHTML = '';
    ev.choices.forEach(function (c, i) {
      var b = document.createElement('button');
      b.className = 'ev-choice'; b.textContent = c.label; b.setAttribute('data-i', String(i));
      b.addEventListener('click', function () { chooseEvent(i); });
      dom.evChoices.appendChild(b);
    });
    show('#event');
    DialAudio.sfx('eventOpen');
  };

  function chooseEvent(i) {
    if (G.modal !== 'event' || !G.modalData) return;
    var ev = G.modalData, c = ev.choices[i]; if (!c) return;
    var p = G.player;
    DialAudio.sfx('choice');
    if (c.relic) grantRelic(c.relic);
    recalcStats();
    if (c.heal === 'full') { p.hp = p.maxHp; }
    if (c.healPct) heal(Math.round(p.maxHp * c.healPct));
    if (c.gauge) addGauge(c.gauge);
    var altar = G.eventAltar;
    if (altar && !altar.done) {
      altar.done = true; altar.revealed = false;
      addRing(altar.x, altar.y, 140, '#ffd166', 0.65, 8);
      spawnSparks(altar.x, altar.y - 30, 24, '#ffd166');
    }
    G.eventAltar = null; G.modalData = null;
    hide('#event'); G.modal = null; document.body.classList.remove('modal-open');
    saveRun(); updateHUD();
    var done = G.altars.filter(function (a) { return a.done; }).length;
    if (done >= 2) toast('📡 제단 2/2 — 송신탑 결계가 열렸다! 보스가 기다린다', 2800);
    else toast('✦ 제단 ' + done + '/2 — 나머지 제단을 찾아라 (나침반을 따라가)', 2400);
  }

  function grantRelic(id) {
    var R = RELICS[id]; if (!R) return;
    if (G.relics[id]) { heal(15); addGauge(20); toast(R.icon + ' ' + R.name + ' 중복 — 체력 +15 · 게이지 +20', 2200); return; }
    G.relics[id] = true;
    recalcStats();
    toast(R.icon + ' 전설 유물: ' + R.name + ' — ' + R.desc, 3200);
    addText(G.player.x, G.player.y - 46, R.name, '#ffd166', 20, true);
    addRing(G.player.x, G.player.y, 120, '#ffd166', 0.5, 6);
    DialAudio.sfx('relic');
    updateHUD();
  }

  /* ============================================ 레벨업 퍽 */
  function openPerkModal() {
    if (G.modal || G.scene !== 'play') return;
    var avail = PERKS.filter(function (pk) { return (G.perks[pk.id] || 0) < pk.max; });
    if (!avail.length) { G.pendingPerks = 0; return; }
    var pool = avail.slice(), pick3 = [];
    while (pick3.length < Math.min(3, pool.length)) { var i = (Math.random() * pool.length) | 0; pick3.push(pool.splice(i, 1)[0]); }
    G.modal = 'perk'; G.modalData = pick3;
    document.body.classList.add('modal-open');
    dom.perkLv.textContent = G.player.lvl;
    dom.perkCards.innerHTML = '';
    pick3.forEach(function (pk, idx) {
      var n = G.perks[pk.id] || 0;
      var b = document.createElement('button');
      b.className = 'perk-card'; b.setAttribute('data-i', String(idx));
      b.innerHTML = '<span class="perk-ico">' + pk.icon + '</span><span class="perk-info"><b>' + pk.name + '</b><span>' + pk.desc + '</span></span><span class="perk-lv">' + (n > 0 ? (n + '/' + pk.max) : 'NEW') + '</span>';
      b.addEventListener('click', function () { choosePerk(idx); });
      dom.perkCards.appendChild(b);
    });
    show('#perk');
    DialAudio.sfx('levelup');
  }

  function choosePerk(i) {
    if (G.modal !== 'perk' || !G.modalData) return;
    var pk = G.modalData[i]; if (!pk) return;
    G.perks[pk.id] = (G.perks[pk.id] || 0) + 1;
    if (pk.healNow) heal(pk.healNow);
    recalcStats(); G.pendingPerks = Math.max(0, G.pendingPerks - 1);
    hide('#perk'); G.modal = null; G.modalData = null; document.body.classList.remove('modal-open');
    DialAudio.sfx('choice');
    toast(pk.icon + ' ' + pk.name + ' — ' + pk.desc, 2000);
    updateHUD(); saveRun();
  }

  /* ============================================ 다이얼 튜닝 */
  window.openDial = function () {
    if (G.scene !== 'play') return;
    var next = ERAS[G.era + 1]; if (!next) return;
    G.scene = 'dial'; clearInputs();
    dialState.target = next.freq;
    dialState.value = clamp(next.freq + (Math.random() < 0.5 ? -1 : 1) * rand(14, 30), 0.5, 129.5);
    dialState.locked = false; dialState.autoT = 0; dialState.tickAcc = 0; dialState.prevVal = dialState.value;
    dom.dialTarget.textContent = next.freqLabel + ' · ' + next.name;
    dom.dialGo.disabled = true; dom.dialGo.textContent = '이 시대로 도약 →';
    dom.dialHint.textContent = '노이즈가 맑은 공명으로 바뀌는 지점을 찾아라';
    dom.dialHint.classList.remove('ok');
    dom.dialTrack.classList.remove('locked');
    dom.dialFreq.parentNode.classList.remove('locked');
    var dp = dom.dial.querySelector('.dial-panel'); if (dp) dp.classList.remove('locked');
    buildDialTicks();
    hideAllOverlays();
    show('#dial');
    document.body.classList.add('modal-open');
    DialAudio.unlock(); DialAudio.startStatic();
    DialAudio.sfx('eventOpen');
    updateDialVisual();
  };

  function buildDialTicks() {
    var html = '';
    for (var f = 0; f <= 130; f += 2.5) {
      var pct = f / 130 * 100;
      var major = Math.abs(f % 10) < 0.01;
      html += '<i class="' + (major ? 'major' : '') + '" style="left:' + pct.toFixed(2) + '%"></i>';
    }
    html += '<i class="target" style="left:' + (dialState.target / 130 * 100).toFixed(2) + '%"></i>';
    dom.dialTicks.innerHTML = html;
  }

  function setDialValue(v) {
    if (dialState.locked) return;
    v = clamp(v, 0, 130);
    dialState.tickAcc += Math.abs(v - dialState.prevVal); dialState.prevVal = v;
    if (dialState.tickAcc > 1.4) { dialState.tickAcc = 0; DialAudio.sfx('dialTick'); }
    if (Math.abs(v - dialState.target) <= 1.0) { lockDial(); return; }
    dialState.value = v;
    updateDialVisual();
  }
  function updateDialVisual() {
    var v = dialState.value;
    dom.dialFreq.textContent = v.toFixed(1);
    dom.dialKnob.style.left = (v / 130 * 100) + '%';
    var diff = Math.abs(v - dialState.target);
    var detune = clamp(diff / 22, 0, 1);
    DialAudio.setStatic(Math.max(0.05, detune));
  }
  function lockDial() {
    if (dialState.locked) return;
    dialState.locked = true;
    dialState.value = dialState.target; dialState.autoT = 0;
    dom.dialFreq.textContent = dialState.target.toFixed(1);
    dom.dialKnob.style.left = (dialState.target / 130 * 100) + '%';
    dom.dialTrack.classList.add('locked');
    dom.dialFreq.parentNode.classList.add('locked');
    var dp2 = dom.dial.querySelector('.dial-panel'); if (dp2) dp2.classList.add('locked');
    var next = ERAS[G.era + 1];
    dom.dialHint.textContent = '찰칵! 주파수가 맞았다 — ' + next.freqLabel + ' 「' + next.name + '」';
    dom.dialHint.classList.add('ok');
    dom.dialGo.disabled = false;
    DialAudio.setStatic(0); DialAudio.sfx('dialLock');
    dialState.lockedAt = performance.now();
    clearTimeout(dialState.goTimer);
    dialState.goTimer = setTimeout(function () { if (dialState.locked && G.scene === 'dial') goNextEra(); }, 1250);
  }
  function goNextEra() {
    if (G.scene !== 'dial') return;
    clearTimeout(dialState.goTimer);
    DialAudio.stopStatic(); DialAudio.sfx('warp');
    G.scene = 'transition';
    var fade = $('fade'); if (fade) fade.classList.add('on');
    setTimeout(function () {
      hide('#dial'); document.body.classList.remove('modal-open');
      G.era++;
      setupEra(G.era, {});
      var p = G.player, sp = G.world.spawn;
      p.x = sp.x; p.y = sp.y; p.dodgeT = 0; p.ghosts = []; p.invuln = 1.8; p.combo = 0;
      G.camera.x = p.x - G.vw / 2 / G.camera.zoom; G.camera.y = p.y - G.vh / 2 / G.camera.zoom;
      hudCache = {};
      G.scene = 'intro';
      saveRun();
      showEraIntro();
      setTimeout(function () { if (fade) fade.classList.remove('on'); }, 160);
    }, 240);
  }

  function updateDialFrame(dt) {
    if (dialState.autoT > 0 && !dialState.locked) {
      dialState.autoT -= dt;
      var diff = dialState.target - dialState.value;
      var step = Math.sign(diff) * Math.max(24, Math.min(60, Math.abs(diff) * 3 + 16)) * dt;
      if (Math.abs(diff) <= Math.abs(step) + 1.0) { lockDial(); }
      else setDialValue(dialState.value + step);
      if (Math.abs(diff) <= 1.0) lockDial();
    }
    drawDialNoise();
  }

  function drawDialNoise() {
    var cv = dom.dialNoise, c = G.dialNoiseCtx, W = cv.width, H = cv.height;
    var tt = performance.now() / 1000;
    var diff = Math.abs(dialState.value - dialState.target);
    var quality = dialState.locked ? 1 : clamp(1 - diff / 16, 0, 1);
    c.fillStyle = '#17303b'; c.fillRect(0, 0, W, H);
    // 스캔라인
    c.fillStyle = 'rgba(255,255,255,0.04)';
    for (var y = 0; y < H; y += 4) c.fillRect(0, y, W, 1);
    // 지직거리는 노이즈 막대
    var cols = 90, cw = W / cols;
    for (var i = 0; i < cols; i++) {
      var rand = Math.random();
      if (rand < 0.25 + quality * 0.55) continue;
      var amp = (1 - quality) * (0.2 + rand * 0.8) * H * 0.42 + 1;
      c.globalAlpha = 0.3 + Math.random() * 0.55;
      c.fillStyle = quality > 0.75 ? '#ffd166' : (i % 5 === 0 ? '#ff9f7a' : '#9fe6ff');
      c.fillRect(i * cw, H / 2 - amp, cw * 0.7, amp * 2);
    }
    c.globalAlpha = 1;
    // 맑은 파형 (목표에 가까울수록 또렷)
    if (quality > 0.45) {
      var q = (quality - 0.45) / 0.55;
      c.strokeStyle = 'rgba(255,209,102,' + (0.95 * q) + ')'; c.lineWidth = 3; c.lineJoin = 'round';
      c.beginPath();
      for (var x = 0; x <= W; x += 5) {
        var env = Math.sin(x / W * Math.PI);
        var yy = H / 2 + Math.sin(x * 0.045 + tt * 5) * H * 0.26 * q * env + Math.sin(x * 0.11 - tt * 3) * H * 0.08 * q * env;
        if (x === 0) c.moveTo(x, yy); else c.lineTo(x, yy);
      }
      c.stroke();
    }
    if (dialState.locked) {
      c.fillStyle = 'rgba(255,220,130,0.16)'; c.fillRect(0, 0, W, H);
    }
    // 주파수 숫자
    c.font = '700 20px Jua, Galmuri11, sans-serif'; c.textAlign = 'left'; c.fillStyle = 'rgba(255,247,230,0.8)';
    c.fillText((dialState.value).toFixed(1) + ' MHz', 12, 26);
    c.textAlign = 'right';
    c.fillText(dialState.locked ? 'RESONANCE ✓' : ('STATIC ' + Math.round((1 - quality) * 100) + '%'), W - 12, 26);
  }

  function bindDial() {
    var track = dom.dialTrack;
    function fromX(clientX) {
      var r = track.getBoundingClientRect();
      return clamp((clientX - r.left) / r.width, 0, 1) * 130;
    }
    track.addEventListener('pointerdown', function (e) {
      if (G.scene !== 'dial' || dialState.locked) return;
      e.preventDefault();
      dialState.dragging = true; dialState.autoT = 0;
      try { track.setPointerCapture(e.pointerId); } catch (err) { }
      setDialValue(fromX(e.clientX));
      DialAudio.unlock();
    });
    track.addEventListener('pointermove', function (e) {
      if (!dialState.dragging || G.scene !== 'dial') return;
      e.preventDefault();
      setDialValue(fromX(e.clientX));
    });
    function endDrag(e) { dialState.dragging = false; }
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    dom.dialAuto.addEventListener('click', function () {
      if (G.scene !== 'dial' || dialState.locked) return;
      DialAudio.unlock(); DialAudio.sfx('uiClick');
      dialState.autoT = 8;
      dom.dialHint.textContent = '📡 자동 탐색 중…';
    });
    dom.dialGo.addEventListener('click', function () {
      if (G.scene === 'dial' && dialState.locked) { DialAudio.sfx('warp'); goNextEra(); }
    });
  }

  /* ============================================ 메뉴 */
  function openMenu() {
    if (G.scene !== 'play' || G.modal) return;
    G.modal = 'menu';
    document.body.classList.add('modal-open');
    buildMenu();
    show('#menu');
    DialAudio.sfx('uiOpen');
  }
  function closeMenu() {
    if (G.modal !== 'menu') return;
    hide('#menu'); G.modal = null; document.body.classList.remove('modal-open');
    G.last = performance.now();
  }
  function buildMenu() {
    var obj = getObjective();
    dom.menuObjective.textContent = obj ? (obj.ico + ' ' + obj.label) : '주파수가 완전히 켜졌다';
    var p = G.player;
    dom.menuStats.textContent = 'Lv.' + p.lvl + ' · 체력 ' + Math.ceil(p.hp) + '/' + p.maxHp + ' · 처치 ' + G.kills + ' · 골드 ' + G.gold + ' · 시간 ' + fmtTime(G.playTime) + (G.ng ? ' · NG+' + G.ng : '') + (G.daily ? ' · 오늘의 주파수' : '');
    dom.menuRelics.innerHTML = '';
    Object.keys(G.relics).forEach(function (id) {
      var R = RELICS[id]; if (!R) return;
      var s = document.createElement('span'); s.className = 'relic-chip'; s.textContent = R.icon + ' ' + R.name; dom.menuRelics.appendChild(s);
    });
    (G.stats.syn || []).forEach(function (sid) {
      var sy = null; SYNERGIES.forEach(function (x) { if (x.id === sid) sy = x; });
      if (sy) { var s2 = document.createElement('span'); s2.className = 'relic-chip syn'; s2.textContent = '⚡ ' + sy.name; dom.menuRelics.appendChild(s2); }
    });
    if (!Object.keys(G.relics).length) dom.menuRelics.innerHTML = '<span class="relic-chip">아직 전설 유물이 없다 — 제단을 찾아라</span>';
    dom.weaponList.innerHTML = '';
    WEAPON_ORDER.forEach(function (wid) {
      var w = WEAPONS[wid], owned = G.meta.unlocked.indexOf(wid) >= 0, cur = G.weapon === wid;
      var b = document.createElement('button');
      b.className = 'wbtn' + (cur ? ' on' : '') + (owned ? '' : ' locked');
      b.innerHTML = '<b>' + w.icon + ' ' + w.name + (cur ? ' ✓' : '') + '</b>' + (owned ? w.desc : '🔒 상자에서 해금');
      b.addEventListener('click', function () {
        if (!owned) { toast('🔒 무기 상자에서 해금할 수 있어요', 1500); return; }
        G.weapon = wid; DialAudio.sfx('uiClick'); buildMenu(); saveRun();
      });
      dom.weaponList.appendChild(b);
    });
    dom.btnMenuSound.textContent = DialAudio.isMuted() ? '🔇 소리 꺼짐' : '🔊 소리 켜짐';
  }
  function bindMenu() {
    dom.btnResume.addEventListener('click', function () { DialAudio.sfx('uiClick'); closeMenu(); });
    dom.btnMenu.addEventListener('click', function () { DialAudio.unlock(); openMenu(); });
    dom.btnMute.addEventListener('click', function () { toggleMute(); });
    dom.btnReturnSpawn.addEventListener('click', function () {
      var p = G.player, sp = G.world.spawn;
      p.x = sp.x; p.y = sp.y; p.dodgeT = 0; p.invuln = 2.0;
      G.camera.x = p.x - G.vw / 2 / G.camera.zoom; G.camera.y = p.y - G.vh / 2 / G.camera.zoom;
      DialAudio.sfx('warp'); closeMenu(); toast('🏠 스폰 위치로 돌아왔다', 1600);
    });
    dom.btnMenuSound.addEventListener('click', function () { toggleMute(); buildMenu(); });
    dom.btnMenuCode.addEventListener('click', function () { hide('#menu'); G.modal = null; document.body.classList.remove('modal-open'); openCode(); });
    dom.btnMenuTitle.addEventListener('click', function () { saveRun(); closeMenu(); goTitle(); });
  }
  function toggleMute() {
    DialAudio.unlock();
    var m = DialAudio.setMuted(!DialAudio.isMuted());
    G.meta.muted = m; saveMeta();
    dom.btnMute.textContent = m ? '🔇' : '🔊';
    dom.btnMenuSound.textContent = m ? '🔇 소리 꺼짐' : '🔊 소리 켜짐';
    if (!m) DialAudio.sfx('uiClick');
  }

  /* ============================================ 저장 코드 / 기록 */
  function openCode() {
    show('#code');
    dom.codeMsg.textContent = ''; dom.codeMsg.classList.remove('err');
  }
  function closeCode() {
    hide('#code');
    if (G.scene === 'title') { refreshTitle(); }
  }
  function bindCode() {
    dom.btnCodeClose.addEventListener('click', function () { DialAudio.sfx('uiBack'); closeCode(); });
    dom.btnCodeExport.addEventListener('click', function () {
      DialAudio.sfx('uiClick');
      var code = exportSaveCode();
      dom.codeText.value = code;
      var copied = false;
      try { dom.codeText.focus(); dom.codeText.select(); dom.codeText.setSelectionRange(0, code.length); } catch (e) { }
      try { copied = !!(document.execCommand && document.execCommand('copy')); } catch (e) { copied = false; }
      dom.codeMsg.classList.remove('err');
      dom.codeMsg.textContent = '저장 코드를 만들었어요 (' + code.length + '자). ' + (copied ? '클립보드에 복사했어요. ' : '코드를 길게 눌러 전체 선택·복사한 뒤 ') + '다른 기기에 붙여넣으세요.';
    });
    dom.btnCodeImport.addEventListener('click', function () {
      DialAudio.sfx('uiClick');
      var res = importSaveCode(dom.codeText.value);
      if (!res.ok) { dom.codeMsg.classList.add('err'); dom.codeMsg.textContent = res.msg; DialAudio.sfx('uiBack'); return; }
      dom.codeMsg.classList.remove('err'); dom.codeMsg.textContent = res.msg;
      if (res.hasSave && res.save) {
        closeCode(); refreshTitle();
        startRun({ restore: res.save });
      } else refreshTitle();
    });
  }
  function openRecords() {
    var list = dom.recordsList; list.innerHTML = '';
    if (!G.meta.records.length) {
      list.innerHTML = '<div class="empty-note">아직 방송 기록이 없어요. 첫 방송을 시작해 보세요!</div>';
    } else {
      G.meta.records.slice().reverse().forEach(function (r) {
        var row = document.createElement('div'); row.className = 'rec-row';
        var E = ENDINGS[r.grade] || ENDINGS.C;
        row.innerHTML = '<b>' + E.title + '</b> — ' + E.grade + '<br>' + (r.date || '') + ' · Lv.' + r.lvl + ' · 유물 ' + r.relics + ' · 처치 ' + r.kills + ' · ' + fmtTime(r.time) + (r.ng ? ' · NG+' + r.ng : '') + (r.daily ? ' · ☀ 오늘의 주파수' : '');
        list.appendChild(row);
      });
    }
    show('#records');
  }
  function bindRecords() {
    dom.btnRecordsClose.addEventListener('click', function () { DialAudio.sfx('uiBack'); hide('#records'); });
  }

  /* ============================================ 엔딩 */
  window.showEnding = function () {
    if (G.scene !== 'play') return;
    G.scene = 'ending'; clearInputs();
    var relicCount = Object.keys(G.relics).length;
    var grade = (relicCount >= 8 || G.ng >= 1) ? 'A' : (relicCount >= 4 ? 'B' : 'C');
    var E = ENDINGS[grade];
    if (G.meta.endings.indexOf(grade) < 0) G.meta.endings.push(grade);
    G.meta.bestNg = Math.max(G.meta.bestNg, G.ng);
    G.meta.records.push({ grade: grade, ng: G.ng, lvl: G.player.lvl, relics: relicCount, kills: G.kills, time: Math.round(G.playTime), date: todayStr(), daily: G.daily });
    if (G.meta.records.length > 30) G.meta.records = G.meta.records.slice(-30);
    if (G.daily) {
      var d = G.meta.daily;
      if (!d || d.date !== todayStr()) d = G.meta.daily = { date: todayStr(), bestScore: 0, bestTime: 0 };
      var score = 1000 + relicCount * 100 + G.player.lvl * 30 - Math.round(G.playTime / 10) + G.ng * 500;
      if (score > d.bestScore) d.bestScore = score;
      if (!d.bestTime || G.playTime < d.bestTime) d.bestTime = Math.round(G.playTime);
    }
    saveMeta(); clearSave();
    dom.endTitle.textContent = E.title;
    dom.endGrade.textContent = '「' + E.grade + '」';
    dom.endText.textContent = E.text;
    var chips = ['⏱ ' + fmtTime(G.playTime), 'Lv.' + G.player.lvl, '✦ 유물 ' + relicCount + '/16', '⚔ 처치 ' + G.kills, '📡 NG+' + G.ng, '⚡ 시너지 ' + (G.stats.syn || []).length];
    if (G.daily) chips.push('☀ 오늘의 주파수');
    dom.endStats.innerHTML = '';
    chips.forEach(function (c) { var s = document.createElement('span'); s.className = 'end-chip'; s.textContent = c; dom.endStats.appendChild(s); });
    dom.btnNgplus.textContent = '📡 두 번째 방송 시작 (NG+' + (G.ng + 1) + ')';
    hideAllOverlays();
    document.body.classList.add('title-mode');
    show('#ending');
    DialAudio.stopMusic(); DialAudio.sfx('cheer'); DialAudio.sfx('chime');
  };
  function bindEnding() {
    dom.btnNgplus.addEventListener('click', function () {
      DialAudio.unlock(); DialAudio.sfx('warp');
      var nextNg = G.ng + 1;
      hide('#ending'); document.body.classList.remove('title-mode');
      startRun({ ng: nextNg });
    });
    dom.btnEndingTitle.addEventListener('click', function () { DialAudio.sfx('uiClick'); goTitle(); });
  }

  /* ============================================ 입력: 키보드 */
  function bindGlobalInput() {
    window.addEventListener('keydown', function (e) {
      var code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(code) >= 0) e.preventDefault();
      DialAudio.unlock();
      if (G.scene === 'dial') {
        if (code === 'ArrowLeft' || code === 'KeyA') { dialState.autoT = 0; setDialValue(dialState.value - (e.shiftKey ? 2.5 : 0.5)); }
        else if (code === 'ArrowRight' || code === 'KeyD') { dialState.autoT = 0; setDialValue(dialState.value + (e.shiftKey ? 2.5 : 0.5)); }
        else if (code === 'Enter' || code === 'Space') {
          if (dialState.locked) goNextEra();
          else if (Math.abs(dialState.value - dialState.target) <= 3) lockDial();
        }
        return;
      }
      if (G.scene === 'intro') { if (code === 'Enter' || code === 'Space' || code === 'Escape') beginPlay(); return; }
      if (G.scene !== 'play') return;
      if (G.modal === 'menu' && (code === 'Escape' || code === 'KeyP')) { closeMenu(); return; }
      if (G.modal) return;
      G.keys[code] = true;
      document.body.classList.add('kb');
      if (e.repeat) return;
      if (code === 'Space' || code === 'KeyJ') { G.input.atkHeld = true; G.input.atkDown = true; }
      else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') { G.input.dodgeReq = true; }
      else if (code === 'KeyQ') { G.input.pulseReq = true; }
      else if (code === 'KeyE') { G.input.interactReq = true; }
      else if (code === 'Escape' || code === 'KeyP') { openMenu(); }
      else if (code === 'KeyM') { toggleMute(); }
    });
    window.addEventListener('keyup', function (e) {
      delete G.keys[e.code];
      if (e.code === 'Space' || e.code === 'KeyJ') G.input.atkHeld = false;
    });
    window.addEventListener('blur', function () { G.keys = {}; G.input.atkHeld = false; G.input.joyX = 0; G.input.joyY = 0; });
  }

  /* ============================================ 입력: 터치 조이스틱 */
  function bindJoy() {
    var zone = dom.joyZone, knob = dom.joyKnob, joyEl = dom.joy;
    var MAXR = 46;
    function start(e) {
      if (G.scene !== 'play' || G.modal) return;
      if (joy.id !== null) return;
      joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY;
      document.body.classList.remove('kb');
      try { zone.setPointerCapture(e.pointerId); } catch (err) { }
      joyEl.hidden = false;
      joyEl.style.left = joy.ox + 'px'; joyEl.style.top = joy.oy + 'px';
      knob.style.transform = 'translate(0px, 0px)';
      DialAudio.unlock();
      e.preventDefault();
    }
    function move(e) {
      if (joy.id !== e.pointerId) return;
      e.preventDefault();
      var dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
      var d = Math.hypot(dx, dy);
      if (d > MAXR) { dx = dx / d * MAXR; dy = dy / d * MAXR; }
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      var nx = dx / MAXR, ny = dy / MAXR;
      var mag = Math.hypot(nx, ny);
      if (mag < 0.16) { G.input.joyX = 0; G.input.joyY = 0; }
      else { G.input.joyX = nx; G.input.joyY = ny; }
    }
    function end(e) {
      if (joy.id !== e.pointerId) return;
      joy.id = null; joyEl.hidden = true;
      G.input.joyX = 0; G.input.joyY = 0;
    }
    zone.addEventListener('pointerdown', start);
    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  /* ============================================ 입력: 액션 버튼 */
  function bindActionButtons() {
    function wire(el, down, up) {
      el.addEventListener('pointerdown', function (e) {
        if (G.scene !== 'play' || G.modal) return;
        e.preventDefault(); e.stopPropagation();
        DialAudio.unlock();
        el.classList.add('pressed');
        down();
      });
      function rel() { el.classList.remove('pressed'); if (up) up(); }
      el.addEventListener('pointerup', rel);
      el.addEventListener('pointercancel', rel);
      el.addEventListener('pointerleave', function () { if (el.classList.contains('pressed') && el !== dom.btnAttack) rel(); });
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    wire(dom.btnAttack, function () { G.input.atkHeld = true; G.input.atkDown = true; }, function () { G.input.atkHeld = false; });
    wire(dom.btnDodge, function () { G.input.dodgeReq = true; });
    wire(dom.btnPulse, function () { G.input.pulseReq = true; });
  }

  /* ============================================ QA / 디버그 훅 */
  function snapshot() {
    var p = G.player;
    return {
      scene: G.scene, modal: G.modal, era: G.era, ng: G.ng, seed: G.seed, daily: G.daily, weapon: G.weapon,
      lvl: p ? p.lvl : 0, hp: p ? Math.round(p.hp) : 0, maxHp: p ? p.maxHp : 0, gauge: p ? Math.round(p.gauge) : 0,
      xp: p ? Math.round(p.xp) : 0, xpNext: p ? p.xpNext : 0,
      player: p ? { x: Math.round(p.x), y: Math.round(p.y) } : null,
      relics: Object.keys(G.relics), perks: Object.keys(G.perks), syn: G.stats ? (G.stats.syn || []) : [],
      altars: G.altars ? G.altars.map(function (a) { return { x: Math.round(a.x), y: Math.round(a.y), done: a.done }; }) : [],
      boss: G.boss ? { kind: G.boss.kind, name: G.boss.name, hp: Math.round(G.boss.hp), maxHp: G.boss.maxHp, phase: G.boss.phase, state: G.boss.state, dead: G.boss.dead, intro: G.boss.intro } : null,
      enemies: G.enemies ? G.enemies.length : 0, pots: (G.world && G.world.breakables) ? G.world.breakables.filter(function (b) { return !b.dead; }).length : 0, ebullets: G.ebullets ? G.ebullets.length : 0, fbullets: G.fbullets ? G.fbullets.length : 0,
      kills: G.kills, gold: G.gold, deaths: G.deaths, playTime: Math.round(G.playTime),
      dummyHp: G.dummy ? Math.round(G.dummy.hp) : null, echoes: G.echoes ? G.echoes.filter(function (e) { return !e.dead; }).length : 0,
      dial: { value: dialState.value, target: dialState.target, locked: dialState.locked },
      objective: getObjective(), unlocked: G.meta ? G.meta.unlocked : [], endings: G.meta ? G.meta.endings : [],
      audio: DialAudio.state()
    };
  }
  window.__DIAL__ = {
    snapshot: snapshot,
    start: function (opts) { startRun(opts || {}); return true; },
    skipIntro: function () { beginPlay(); return G.scene; },
    teleport: function (x, y) {
      G.player.x = x; G.player.y = y;
      G.camera.x = x - G.vw / 2 / G.camera.zoom; G.camera.y = y - G.vh / 2 / G.camera.zoom;
    },
    gotoAltar: function (i) { var a = G.altars[i]; this.teleport(a.x, a.y + 40); return { x: a.x, y: a.y }; },
    completeAltar: function (i) { var a = G.altars[i]; if (a) { a.done = true; a.revealed = false; } return G.altars.filter(function (x) { return x.done; }).length; },
    choose: function (i) { if (G.modal === 'event') chooseEvent(i); else if (G.modal === 'perk') choosePerk(i); },
    choosePerk: function (i) { choosePerk(i); },
    dismissPerks: function () { var n = 0; while (G.modal === 'perk' && n < 30) { choosePerk(0); n++; } return n; },
    goArena: function () { var a = G.world.arena; this.teleport(a.x, a.y + 170); return { x: a.x, y: a.y }; },
    hurtBoss: function (n) {
      var b = G.boss; if (!b || b.dead) return null;
      b.hp = Math.max(0, b.hp - (n || 100));
      if (b.hp <= 0) { bossDefeated(b); return 'dead'; }
      return b.hp;
    },
    killBoss: function () { var b = G.boss; if (!b || b.dead) return false; b.hp = 1; bossDefeated(b); return true; },
    forceBossEnd: function () { if (G.boss && G.boss.dead && !G.boss.handled) { G.boss.deadT = 99; } },
    killAllEnemies: function () { G.enemies.forEach(function (e) { if (!e.dead) killTarget(e); }); G.ebullets.length = 0; },
    clearBullets: function () { G.ebullets.length = 0; },
    setDial: function (v) { setDialValue(v); return { value: dialState.value, locked: dialState.locked }; },
    startAutoDial: function () { if (G.scene === 'dial') dialState.autoT = 8; },
    lockDial: function () { if (G.scene === 'dial' && !dialState.locked) lockDial(); return dialState.locked; },
    goNext: function () { if (G.scene === 'dial' && dialState.locked) { goNextEra(); } return G.scene; },
    giveRelic: function (id) { grantRelic(id); return Object.keys(G.relics); },
    giveXp: function (n) { gainXP(n); return G.player.lvl; },
    chooseEvent: function (i) { chooseEvent(i); return G.modal; },
    openMenu: openMenu, closeMenu: closeMenu,
    noSpawn: function (b) { G.flags.noSpawn = !!b; },
    god: function (b) { G.flags.god = !!b; },
    heal: function () { if (G.player) G.player.hp = G.player.maxHp; },
    clearPickups: function () { G.pickups.length = 0; G.texts.length = 0; },
    spawnDummy: function (hp) {
      var p = G.player;
      G.dummy = { x: p.x + 88, y: p.y, r: 20, kind: 'bear', name: '허수아비', ai: 'melee', hp: hp || 1000000, maxHp: hp || 1000000, speed: 0, dmg: 0, xp: 0, color: '#c9a25c', seed: 0.5, face: 0, hitT: 0, stunT: 0, windT: 0, aimA: 0, atkT: 999, kx: 0, ky: 0, aggro: true, aggroT: 9999, wt: 0, wa: 0, dead: false, isEnemy: true, boss: false, dummy: true };
      G.enemies.push(G.dummy);
      return true;
    },
    killPlayer: function () { if (G.player) { G.flags.god = false; G.player.invuln = 0; G.player.dodgeT = 0; hurtPlayer(9999); } return { hp: Math.round(G.player.hp), x: Math.round(G.player.x), y: Math.round(G.player.y), deaths: G.deaths }; },
    openChestAt: function (i) { var c = G.chests[i]; if (c) { G.player.x = c.x; G.player.y = c.y + 20; openChest(c); } return G.meta.unlocked; },
    setWeapon: function (w) { if (WEAPONS[w]) G.weapon = w; return G.weapon; },
    hurtPlayer: function (n) { if (G.player) { G.player.invuln = 0; hurtPlayer(n); } },
    pulse: function () { if (G.player) { G.player.gauge = 100; firePulse(); } },
    openDial: function () { openDial(); return G.scene; },
    setScenePlay: function () { G.scene = 'play'; hideAllOverlays(); document.body.classList.remove('title-mode', 'intro-mode'); },
    era: ERAS, legends: LEGENDS, relics: RELICS, weapons: WEAPONS, perks: PERKS, synergies: SYNERGIES, endings: ENDINGS
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
