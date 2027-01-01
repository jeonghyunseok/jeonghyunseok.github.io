/* 만년의 문 — 메인 (루프 · UI · 만년의 문 열기 · 전설 이벤트 · 퍽 · 세이브 · QA 훅) */
'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };
  var dom = {};
  var IDS = ['game', 'era-gate', 'era-year', 'era-name', 'btn-mute', 'btn-menu', 'hp-fill', 'hp-txt', 'lv-txt', 'xp-fill',
    'ico-hp', 'ico-attack', 'ico-dodge', 'ico-burst', 'ico-capture', 'btn-capture', 'party-bar',
    'objective', 'obj-ico', 'obj-txt', 'daily-chip', 'boss-bar', 'boss-name', 'boss-phase', 'boss-hp-fill', 'synergy-chips',
    'compass', 'compass-arrow', 'compass-dist', 'joy-zone', 'joy', 'joy-knob', 'btn-pulse', 'btn-dodge', 'btn-attack', 'pulse-pct',
    'toast', 'boss-card', 'boss-card-art', 'boss-card-name', 'boss-card-title', 'boss-card-line',
    'title', 'title-art', 'btn-continue', 'btn-new', 'btn-daily', 'btn-records', 'btn-code', 'title-saveinfo', 'title-meta',
    'era-intro', 'era-intro-art', 'era-intro-cv', 'era-intro-gate', 'era-intro-year', 'era-intro-name', 'era-intro-tag', 'era-intro-line',
    'gate', 'gate-panel', 'gate-name', 'gate-target', 'gate-cv', 'gate-stage', 'gate-seals', 'gate-hint', 'gate-step', 'gate-go',
    'event', 'ev-art', 'ev-name', 'ev-speaker', 'ev-text', 'ev-choices',
    'perk', 'perk-lv', 'perk-cards',
    'menu', 'menu-tabs', 'tab-journey', 'tab-equip', 'tab-party', 'tab-party-n', 'menu-objective', 'menu-stats', 'menu-relics', 'weapon-list', 'btn-resume', 'btn-return-spawn', 'btn-menu-sound', 'btn-menu-code', 'btn-menu-title',
    'code', 'code-text', 'btn-code-export', 'btn-code-import', 'code-msg', 'btn-code-close',
    'records', 'records-list', 'btn-records-close',
    'ending', 'end-art', 'end-cv', 'end-title', 'end-grade', 'end-text', 'end-stats', 'btn-ngplus', 'btn-ending-title'];
  var introTimer = null, toastTimer = null, bossCardTimer = null, gateLoop = null;
  var hudCache = {};
  var menuTab = 'journey';
  var gateState = { era: 0, broken: [false, false, false], opened: false, t0: 0, openedAt: 0, goTimer: null, denyT: 0 };
  var joy = { id: null, ox: 0, oy: 0 };

  function show(sel) { var el = typeof sel === 'string' ? $(sel.replace(/^#/, '')) : sel; if (el) el.classList.add('show'); }
  function hide(sel) { var el = typeof sel === 'string' ? $(sel.replace(/^#/, '')) : sel; if (el) el.classList.remove('show'); }
  function hideAllOverlays() {
    ['title', 'era-intro', 'gate', 'event', 'perk', 'menu', 'code', 'records', 'ending'].forEach(hide);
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
    G.gateCtx = dom.gateCv.getContext('2d');
    loadMeta();
    if (G.meta.muted) Sfx.setMuted(true);
    setupIcons();
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });
    bindTitle(); bindGlobalInput(); bindJoy(); bindActionButtons(); bindGate(); bindMenu(); bindCode(); bindRecords(); bindEnding();
    PartyUI.init(); bindTabs();
    refreshTitle();
    renderTitle(performance.now());
    G.last = performance.now();
    requestAnimationFrame(loop);
  }
  function toCamel(s) { return s.replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); }); }

  function paintIcon(cvEl, name, pal) {
    if (!cvEl) return;
    var sp = Art.iconCanvas(name, pal);
    cvEl.width = sp.width; cvEl.height = sp.height;
    var x = cvEl.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, sp.width, sp.height); x.drawImage(sp, 0, 0);
  }
  function setupIcons() {
    paintIcon(dom.icoAttack, 'sword');
    paintIcon(dom.icoDodge, 'wind');
    paintIcon(dom.icoBurst, 'seal');
    paintIcon(dom.icoHp, 'heart');
    paintIcon(dom.icoCapture, 'capture');
  }

  function resize() {
    G.cvw = window.innerWidth || 390;
    G.cvh = window.innerHeight || 844;
    var sc = (G.cvw < G.cvh) ? G.cvw / 244 : G.cvh / 400;
    if (sc < 1) sc = 1;
    G.pxScale = sc;
    G.vw = Math.max(120, Math.round(G.cvw / sc));
    G.vh = Math.max(120, Math.round(G.cvh / sc));
    G.dpr = 1;
    G.canvas.width = G.vw; G.canvas.height = G.vh;
    if (G.ctx) G.ctx.imageSmoothingEnabled = false;
    G.camera.zoom = Art.PS;
    if (G.scene === 'title') renderTitle(performance.now());
  }

  /* ============================================ 타이틀 */
  function refreshTitle() {
    loadMeta();
    var s = loadSave();
    dom.btnContinue.hidden = !s;
    if (s) {
      var era = ERAS[s.era];
      dom.btnContinue.textContent = '▶ 이어하기 — ' + era.gateLabel + ' 「' + era.name + '」 Lv.' + s.lvl + (s.ng ? ' · NG+' + s.ng : '') + (s.daily ? ' · 오늘의 도전' : '');
      dom.titleSaveinfo.textContent = '저장된 여정: ' + era.year + ' · 제단 ' + (s.altarsDone || 0) + '/2 · 유물 ' + (s.relics ? s.relics.length : 0) + '개 · 시간 ' + fmtTime(s.playTime || 0);
    } else {
      dom.titleSaveinfo.textContent = '';
    }
    var d = G.meta.daily;
    var dailyTxt = (d && d.date === todayStr() && d.bestScore) ? (' · 오늘 최고 ' + d.bestScore + '점') : '';
    dom.titleMeta.textContent = '무기 ' + G.meta.unlocked.length + '/6 해금 · 엔딩 ' + G.meta.endings.length + '/3 · 최고 NG+' + (G.meta.bestNg || 0) + dailyTxt;
    dom.btnMute.textContent = Sfx.isMuted() ? '✕' : '♪';
    dom.btnMenuSound.textContent = Sfx.isMuted() ? '✕ 소리 꺼짐' : '♪ 소리 켜짐';
  }

  function bindTitle() {
    dom.btnNew.addEventListener('click', function () { Sfx.unlock(); Sfx.sfx('uiClick'); startRun({}); });
    dom.btnContinue.addEventListener('click', function () {
      Sfx.unlock(); Sfx.sfx('uiClick');
      var s = loadSave(); if (s) startRun({ restore: s });
    });
    dom.btnDaily.addEventListener('click', function () {
      Sfx.unlock(); Sfx.sfx('uiClick');
      startRun({ daily: true, seed: dailySeed() });
    });
    dom.btnRecords.addEventListener('click', function () { Sfx.unlock(); Sfx.sfx('uiOpen'); openRecords(); });
    dom.btnCode.addEventListener('click', function () { Sfx.unlock(); Sfx.sfx('uiOpen'); openCode(); });
    dom.eraIntro.addEventListener('click', function () { beginPlay(); });
  }

  function goTitle() {
    clearTimeout(introTimer); clearTimeout(gateState.goTimer);
    if (gateLoop) { cancelAnimationFrame(gateLoop); gateLoop = null; }
    Sfx.stopMusic();
    hideAllOverlays(); clearInputs();
    G.scene = 'title'; G.modal = null;
    document.body.classList.add('title-mode');
    refreshTitle();
    show('#title');
    renderTitle(performance.now());
  }

  /* ============================================ 시작/시대 전환 */
  function startRun(opts) {
    opts = opts || {};
    loadMeta(); clearInputs(); hideAllOverlays();
    G.modal = null; G.pendingPerks = 0; G.usedEvents = []; G.kills = 0; G.gold = 0; G.deaths = 0; G.playTime = 0;
    G.spawnT = 0; G.hintArenaT = 0; G.effects = []; G.ambient = []; G.boss = null; G.phantoms = []; G.player = null;
    G.relics = {}; G.perks = {}; G.weapon = 'dagger'; G.hitStop = 0; G.camera.flash = 0;
    if (opts.restore) {
      var s = opts.restore;
      G.seed = s.seed >>> 0; G.ng = s.ng || 0; G.daily = !!s.daily;
      G.weapon = WEAPONS[s.weapon] ? s.weapon : 'dagger';
      (s.relics || []).forEach(function (id) { if (RELICS[id]) G.relics[id] = true; });
      G.perks = s.perks || {};
      G.usedEvents = (s.usedEvents || []).slice();
      G.kills = s.kills || 0; G.gold = s.gold || 0; G.deaths = s.deaths || 0; G.playTime = s.playTime || 0;
      EquipSys.resetState(s);
      CompanionSystem.resetState(s);
      var p = makePlayer(s.lvl || 1, s.xp || 0, s.xpNext || 30, s.gauge || 0, s.hp || 100, s.reviveUsed);
      G.player = p;
      recalcStats();
      p.maxHp = G.stats.baseHp; p.hp = clamp(s.hp || p.maxHp, 1, p.maxHp);
      setupEra(s.era, { altarsDone: s.altarsDone || 0, player: p });
      recalcStats(); p.maxHp = G.stats.baseHp; p.hp = clamp(p.hp, 1, p.maxHp);
    } else {
      G.seed = opts.seed !== undefined ? (opts.seed >>> 0) : ((Math.random() * 0xFFFFFFFE) >>> 0);
      G.ng = opts.ng || 0; G.daily = !!opts.daily;
      EquipSys.resetState(null);
      CompanionSystem.resetState(null);
      recalcStats();
      setupEra(0, { resetPlayer: true });
      recalcStats();
      G.player.hp = G.stats.baseHp;
    }
    PartyUI.resetIcons();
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

  function drawEraCard() {
    var cv = dom.eraIntroCv; if (!cv) return;
    cv.width = G.vw; cv.height = G.vh;
    var x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    Art.drawEraScene(x, G.era, G.vw, G.vh, 0);
  }
  function showEraIntro() {
    var era = ERAS[G.era];
    drawEraCard();
    if (dom.eraIntroArt) {
      dom.eraIntroArt.onerror = function () { dom.eraIntro.classList.remove('has-art'); dom.eraIntro.style.backgroundImage = ''; };
      dom.eraIntroArt.src = 'assets/illus/era' + G.era + '.webp';
      try { dom.eraIntro.style.backgroundImage = 'url("assets/illus/era' + G.era + '.webp")'; } catch (e) { }
      dom.eraIntro.classList.add('has-art');
    }
    dom.eraIntroGate.textContent = era.gateLabel;
    dom.eraIntroYear.textContent = era.year;
    dom.eraIntroName.textContent = era.name;
    dom.eraIntroTag.textContent = '“' + era.tagline + '”';
    dom.eraIntroLine.textContent = era.intro;
    document.body.classList.add('intro-mode');
    show('#era-intro');
    Sfx.unlock(); Sfx.sfx('era'); Sfx.startMusic(G.era);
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
    if (obj) showToast('◆ ' + ERAS[G.era].gateLabel + ' 「' + ERAS[G.era].name + '」 — ' + obj.label, 2400);
  }

  /* ============================================ 목표/나침반 */
  function getObjective() {
    if (!G.world || !G.player) return null;
    var p = G.player;
    var pending = G.altars.filter(function (a) { return !a.done; });
    if (pending.length) {
      pending.sort(function (a, b) { return dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y); });
      return { x: pending[0].x, y: pending[0].y, label: '전설의 제단 ' + (G.altars.length - pending.length) + '/2 — 빛나는 제단으로', ico: '◆' };
    }
    if (G.boss && !G.boss.dead) return { x: G.boss.x, y: G.boss.y, label: '보스: ' + G.boss.name + ' 격파!', ico: '⚔' };
    if (G.boss && G.boss.dead) return null;
    return { x: G.world.arena.x, y: G.world.arena.y, label: '만년의 문 — ' + (G.era === 5 ? '천년의 그림자' : '시대의 수호자'), ico: '🗿' };
  }

  function updateCompass(obj) {
    if (!obj || G.modal || G.scene !== 'play') { dom.compass.hidden = true; return; }
    if (G.boss && !G.boss.dead) { dom.compass.hidden = true; return; }
    var p = G.player;
    var dx = obj.x - p.x, dy = obj.y - p.y, d = Math.hypot(dx, dy);
    if (d < 46) { dom.compass.hidden = true; return; }
    dom.compass.hidden = false;
    var ang = Math.atan2(dy, dx);
    var cx = G.cvw / 2, cy = G.cvh / 2;
    var rx = Math.min(G.cvw * 0.36, 300), ry = Math.min(G.cvh * 0.31, 250);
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
    setTxt(dom.eraGate, 'gate', era.gateLabel);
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
    var b = G.boss;
    if (b && !b.dead) {
      dom.bossBar.hidden = false;
      var bPct = clamp(b.hp / b.maxHp * 100, 0, 100).toFixed(1) + '%';
      if (hudCache.bhp !== bPct) { hudCache.bhp = bPct; dom.bossHpFill.style.width = bPct; }
      setTxt(dom.bossName, 'bname', b.name);
      setTxt(dom.bossPhase, 'bphase', b.phase >= 2 ? '2페이즈' : '1페이즈');
    } else { dom.bossBar.hidden = true; }
    var sets = S.sets || [];
    var syn = (S.syn || []).join(',') + '|' + sets.map(function (x) { return x.id + x.tier; }).join(',');
    if (hudCache.syn !== syn) {
      hudCache.syn = syn;
      dom.synergyChips.innerHTML = '';
      (S.syn || []).forEach(function (sid) {
        var sy = null; SYNERGIES.forEach(function (x) { if (x.id === sid) sy = x; });
        if (sy) { var s = document.createElement('span'); s.className = 'syn-chip'; s.innerHTML = '✦ <b>' + sy.name + '</b>'; dom.synergyChips.appendChild(s); }
      });
      sets.forEach(function (st) {
        var s2 = document.createElement('span'); s2.className = 'syn-chip set'; s2.innerHTML = '❖ <b>' + st.name + ' ' + st.count + '/4</b>' + (st.tier >= 4 ? ' 4셋' : ' 2셋'); dom.synergyChips.appendChild(s2);
      });
    }
    if (window.PartyUI) PartyUI.updateHud();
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
    if (dom.bossCardArt) {
      dom.bossCardArt.onerror = function () { dom.bossCardArt.style.display = 'none'; };
      dom.bossCardArt.style.display = '';
      dom.bossCardArt.src = 'assets/illus/era' + G.era + '.webp';
    }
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
    if (G.scene === 'gate') { drawGateFrame(dtReal); return; }
    if (G.scene === 'title') { renderTitle(now); return; }
    if (G.scene === 'ending') { return; }
    if (G.hitStop > 0) { G.hitStop -= dtReal; render(); return; }
    if (G.scene === 'play' && !G.modal) {
      var dt = dtReal;
      G.t += dt; G.playTime += dt;
      updatePlayer(dt); updateSwings(dt);
      if (typeof CompanionSystem !== 'undefined') CompanionSystem.update(dt);
      if (G.boss) updateBoss(dt);
      if (G.phantoms.length) updatePhantoms(dt);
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
    dom.evArt.style.borderColor = ev.color || '#ffd166';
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
    Sfx.sfx('eventOpen');
  };

  function chooseEvent(i) {
    if (G.modal !== 'event' || !G.modalData) return;
    var ev = G.modalData, c = ev.choices[i]; if (!c) return;
    var p = G.player;
    Sfx.sfx('choice');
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
    if (done >= 2) toast('🗿 제단 2/2 — 만년의 문이 깨어난다! 수호자가 기다린다', 2800);
    else toast('◆ 제단 ' + done + '/2 — 나머지 제단을 찾아라 (나침반을 따라가)', 2400);
  }

  function grantRelic(id) {
    var R = RELICS[id]; if (!R) return;
    if (G.relics[id]) { heal(15); addGauge(20); toast(R.icon + ' ' + R.name + ' 중복 — 체력 +15 · 게이지 +20', 2200); return; }
    G.relics[id] = true;
    recalcStats();
    toast(R.icon + ' 전설 유물: ' + R.name + ' — ' + R.desc, 3200);
    addText(G.player.x, G.player.y - 46, R.name, '#ffd166', 20, true);
    addRing(G.player.x, G.player.y, 120, '#ffd166', 0.5, 6);
    Sfx.sfx('relic');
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
    Sfx.sfx('levelup');
  }

  function choosePerk(i) {
    if (G.modal !== 'perk' || !G.modalData) return;
    var pk = G.modalData[i]; if (!pk) return;
    G.perks[pk.id] = (G.perks[pk.id] || 0) + 1;
    if (pk.healNow) heal(pk.healNow);
    recalcStats(); G.pendingPerks = Math.max(0, G.pendingPerks - 1);
    hide('#perk'); G.modal = null; G.modalData = null; document.body.classList.remove('modal-open');
    Sfx.sfx('choice');
    toast(pk.icon + ' ' + pk.name + ' — ' + pk.desc, 2000);
    updateHUD(); saveRun();
  }

  /* ============================================ 만년의 문 열기 (시대 이동) */
  function buildGateSeals(era) {
    dom.gateSeals.innerHTML = '';
    for (var i = 0; i < 3; i++) {
      (function (idx) {
        var b = document.createElement('button');
        b.className = 'seal-btn'; b.setAttribute('data-i', String(idx));
        var cv = document.createElement('canvas'); cv.width = 16; cv.height = 22; cv.className = 'seal-cv';
        var x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
        drawSeal(x, 0, 0, false);
        var sp = document.createElement('span'); sp.textContent = era.gate.seals[idx];
        b.appendChild(cv); b.appendChild(sp);
        b.addEventListener('click', function () { tapSeal(idx); });
        dom.gateSeals.appendChild(b);
      })(i);
    }
  }
  function drawSeal(x, ox, oy, broken) {
    // 노란 부적 + 붉은 글씨 (16x22)
    x.clearRect(ox, oy, 16, 22);
    var paper = broken ? '#9a927e' : '#ffe08a', edge = broken ? '#5f5a4a' : '#241b32', ink = broken ? '#6a5f52' : '#c0392b';
    x.fillStyle = edge; x.fillRect(ox + 2, oy, 12, 22); x.fillRect(ox, oy + 2, 16, 18);
    x.fillStyle = paper; x.fillRect(ox + 3, oy + 1, 10, 20); x.fillRect(ox + 1, oy + 3, 14, 16);
    x.fillStyle = '#fff3c4'; x.fillRect(ox + 4, oy + 2, 4, 1);
    x.fillStyle = ink;
    x.fillRect(ox + 5, oy + 4, 6, 2); x.fillRect(ox + 7, oy + 6, 2, 8); x.fillRect(ox + 5, oy + 9, 6, 2); x.fillRect(ox + 4, oy + 15, 8, 2);
    if (broken) { x.fillStyle = '#3a3344'; x.fillRect(ox + 2, oy + 8, 12, 2); x.fillRect(ox + 8, oy + 4, 2, 10); }
  }

  window.openGate = function () {
    if (G.scene !== 'play') return;
    var next = ERAS[G.era + 1]; if (!next) return;
    var era = ERAS[G.era];
    G.scene = 'gate'; clearInputs();
    gateState = { era: G.era, broken: [false, false, false], opened: false, t0: performance.now(), openedAt: 0, goTimer: null, denyT: 0 };
    dom.gateName.textContent = era.gate.name;
    dom.gateTarget.textContent = '다음 문 · ' + next.gateLabel + ' · ' + next.year + ' ' + next.name;
    buildGateSeals(era);
    dom.gateGo.disabled = true; dom.gateGo.textContent = '다음 시대로 →';
    dom.gateHint.textContent = '문 앞의 봉인 부적 3장을 차례로 깨거나, 문을 밟아라';
    dom.gateHint.classList.remove('ok');
    dom.gateStep.disabled = false;
    dom.gatePanel.classList.remove('opened', 'deny');
    hideAllOverlays();
    show('#gate');
    document.body.classList.add('modal-open');
    Sfx.unlock(); Sfx.sfx('gateAppear');
    updateHUD();
  };

  function tapSeal(i) {
    if (G.scene !== 'gate' || gateState.opened) return;
    if (gateState.broken[i]) return;
    for (var k = 0; k < i; k++) {
      if (!gateState.broken[k]) {
        gateState.denyT = 0.5;
        dom.gatePanel.classList.remove('deny'); void dom.gatePanel.offsetWidth; dom.gatePanel.classList.add('deny');
        dom.gateHint.textContent = (k + 1) + '번째 봉인 「' + ERAS[G.era].gate.seals[k] + '」부터 차례로 깨라';
        Sfx.sfx('sealDeny');
        return;
      }
    }
    gateState.broken[i] = true;
    var btn = dom.gateSeals.querySelector('.seal-btn[data-i="' + i + '"]');
    if (btn) { btn.classList.add('broken'); var cv = btn.querySelector('canvas'); drawSeal(cv.getContext('2d'), 0, 0, true); }
    Sfx.sfx('sealBreak');
    var n = gateState.broken.filter(Boolean).length;
    if (n >= 3) { openGateDoors(); return; }
    dom.gateHint.textContent = '봉인 ' + n + '/3 해제 — 「' + ERAS[G.era].gate.seals[i] + '」이(가) 부서졌다';
  }
  function openGateDoors() {
    if (gateState.opened) return;
    gateState.opened = true; gateState.openedAt = performance.now();
    for (var i = 0; i < 3; i++) {
      if (!gateState.broken[i]) {
        gateState.broken[i] = true;
        var btn = dom.gateSeals.querySelector('.seal-btn[data-i="' + i + '"]');
        if (btn) { btn.classList.add('broken'); var cv = btn.querySelector('canvas'); drawSeal(cv.getContext('2d'), 0, 0, true); }
      }
    }
    dom.gateGo.disabled = false;
    dom.gateStep.disabled = true;
    dom.gateHint.textContent = '문이 활짝 열렸다 — ' + ERAS[G.era + 1].name + '으로!';
    dom.gateHint.classList.add('ok');
    dom.gatePanel.classList.add('opened');
    Sfx.sfx('gateOpen'); Sfx.sfx('warp');
    var fade = $('fade'); if (fade) { fade.classList.add('on'); setTimeout(function () { fade.classList.remove('on'); }, 260); }
    clearTimeout(gateState.goTimer);
    gateState.goTimer = setTimeout(function () { if (gateState.opened && G.scene === 'gate') goNextEra(); }, 1900);
  }
  function goNextEra() {
    if (G.scene !== 'gate' || !gateState.opened) return;
    clearTimeout(gateState.goTimer);
    Sfx.sfx('warp');
    G.scene = 'transition';
    var fade = $('fade'); if (fade) fade.classList.add('on');
    setTimeout(function () {
      hide('#gate'); document.body.classList.remove('modal-open');
      G.era++;
      setupEra(G.era, {});
      // 새 시대로 건너온 축하 보상 장비 1개
      var welcomeItem = EquipSys.rollItem(G.era, EquipSys.rollRarity(G.era, 0.6));
      EquipSys.addItem(welcomeItem);
      recalcStats();
      var wp = G.player; wp.maxHp = G.stats.baseHp;
      var p = G.player, sp = G.world.spawn;
      p.x = sp.x; p.y = sp.y; p.dodgeT = 0; p.ghosts = []; p.invuln = 1.8; p.combo = 0;
      G.camera.x = p.x - G.vw / 2 / G.camera.zoom; G.camera.y = p.y - G.vh / 2 / G.camera.zoom;
      hudCache = {};
      G.scene = 'intro';
      saveRun();
      showEraIntro();
      setTimeout(function () { if (G.scene === 'intro' || G.scene === 'play') toast('🎁 새 시대 선물: ' + EquipSys.itemName(welcomeItem) + ' — ☰ 메뉴 > 장비', 2800); }, 900);
      setTimeout(function () { if (fade) fade.classList.remove('on'); }, 160);
    }, 240);
  }
  function bindGate() {
    dom.gateStep.addEventListener('click', function () { if (G.scene === 'gate' && !gateState.opened) { Sfx.unlock(); Sfx.sfx('uiClick'); openGateDoors(); } });
    dom.gateGo.addEventListener('click', function () { if (G.scene === 'gate' && gateState.opened) goNextEra(); });
    dom.gateStage.addEventListener('click', function () { if (G.scene === 'gate' && !gateState.opened) { Sfx.unlock(); openGateDoors(); } });
    if (dom.gatePanel) dom.gatePanel.addEventListener('animationend', function () { dom.gatePanel.classList.remove('deny'); });
  }

  /* 문 열기 화면 캔버스 (200×160) */
  function drawGateFrame(dt) {
    var ctx = G.gateCtx, W = 200, H = 160, now = performance.now(), t = (now - gateState.t0) / 1000;
    var era = ERAS[G.era];
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    Art.drawEraScene(ctx, G.era, W, H, t);
    var g = Art.gateSprite(G.era, gateState.opened);
    var gs = 1.24, gw = Math.round(g.w * gs), gh = Math.round(g.h * gs);
    var gx = Math.round(W / 2 - gw / 2), gy = Math.round(H - 4 - gh);
    if (gateState.opened) {
      // 문 열림 빛줄기
      var ot = (now - gateState.openedAt) / 1000;
      var cx = W / 2, cy = gy + gh * 0.5;
      for (var r = 0; r < 18; r++) {
        var a = r / 18 * Math.PI * 2 + t * 0.3;
        var len = 30 + Math.min(80, ot * 90) + Math.sin(t * 4 + r) * 6;
        for (var d = 0; d < len; d += 3) {
          var dx = Math.round(cx + Math.cos(a) * d), dy = Math.round(cy + Math.sin(a) * d);
          if (dx < 0 || dx >= W || dy < 0 || dy >= H) continue;
          ctx.fillStyle = 'rgba(255,240,180,' + (0.5 * (1 - d / len)).toFixed(2) + ')';
          ctx.fillRect(dx, dy, 2, 2);
        }
      }
      Art.pxRing(ctx, cx, cy, Math.round(20 + ot * 70), 'rgba(255,236,150,' + Math.max(0, 0.9 - ot * 0.5).toFixed(2) + ')', 2, undefined, undefined, 1);
    }
    ctx.drawImage(g.c, gx, gy, gw, gh);
    // 떠 있는 봉인 부적 3장
    var pos = [[34, 66], [166, 60], [100, 26]];
    for (var i = 0; i < 3; i++) {
      if (gateState.broken[i]) continue;
      var px0 = pos[i][0] + Math.round(Math.sin(t * 1.7 + i * 2) * 3), py0 = pos[i][1] + Math.round(Math.cos(t * 2.2 + i) * 4);
      // 빛무리
      ctx.fillStyle = 'rgba(255,209,102,' + (0.25 + Math.sin(t * 4 + i) * 0.1).toFixed(2) + ')'; ctx.fillRect(px0 - 15, py0 - 19, 30, 38);
      var sc = 1.5, sw = Math.round(16 * sc), sh = Math.round(22 * sc);
      ctx.imageSmoothingEnabled = false;
      var sealC = Art.iconCanvas('sealbig');
      ctx.drawImage(sealC, 0, 0, 16, 22, px0 - (sw >> 1), py0 - (sh >> 1), sw, sh);
      // 반짝
      if (Math.sin(t * 5 + i * 2) > 0.6) { ctx.fillStyle = '#fffbe0'; ctx.fillRect(px0 + 12, py0 - 14, 2, 2); }
    }
  }

  /* ============================================ 메뉴 */
  function openMenu() {
    if (G.scene !== 'play' || G.modal) return;
    G.modal = 'menu';
    document.body.classList.add('modal-open');
    buildMenu();
    show('#menu');
    Sfx.sfx('uiOpen');
  }  function closeMenu() {
    if (G.modal !== 'menu') return;
    hide('#menu'); G.modal = null; document.body.classList.remove('modal-open');
    G.last = performance.now();
  }
  function buildMenu() {
    var obj = getObjective();
    dom.menuObjective.textContent = obj ? (obj.ico + ' ' + obj.label) : '문이 완전히 열렸다';
    var p = G.player;
    dom.menuStats.textContent = 'Lv.' + p.lvl + ' · 체력 ' + Math.ceil(p.hp) + '/' + p.maxHp + ' · 처치 ' + G.kills + ' · 골드 ' + G.gold + ' · 시간 ' + fmtTime(G.playTime) + (G.ng ? ' · NG+' + G.ng : '') + (G.daily ? ' · 오늘의 도전' : '');
    dom.menuRelics.innerHTML = '';
    Object.keys(G.relics).forEach(function (id) {
      var R = RELICS[id]; if (!R) return;
      var s = document.createElement('span'); s.className = 'relic-chip'; s.textContent = R.icon + ' ' + R.name; dom.menuRelics.appendChild(s);
    });
    (G.stats.syn || []).forEach(function (sid) {
      var sy = null; SYNERGIES.forEach(function (x) { if (x.id === sid) sy = x; });
      if (sy) { var s2 = document.createElement('span'); s2.className = 'relic-chip syn'; s2.textContent = '✦ ' + sy.name; dom.menuRelics.appendChild(s2); }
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
        G.weapon = wid; Sfx.sfx('uiClick'); buildMenu(); saveRun();
      });
      dom.weaponList.appendChild(b);
    });
    dom.btnMenuSound.textContent = Sfx.isMuted() ? '✕ 소리 꺼짐' : '♪ 소리 켜짐';
    // 장비 · 동료 탭 내용도 최신 상태로 다시 그린다
    if (window.EquipUI) EquipUI.render();
    if (window.PartyUI) PartyUI.render();
    switchTab(menuTab, true);
  }
  function switchTab(name, noRender) {
    menuTab = name || 'journey';
    var tabs = dom.menuTabs ? dom.menuTabs.querySelectorAll('.mtab') : [];
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-tab') === menuTab);
    var panes = { journey: dom.tabJourney, equip: dom.tabEquip, party: dom.tabParty };
    for (var k in panes) if (panes[k]) panes[k].hidden = (k !== menuTab);
    if (!noRender) {
      if (menuTab === 'equip' && window.EquipUI) EquipUI.render();
      if (menuTab === 'party' && window.PartyUI) PartyUI.render();
    }
  }
  function bindTabs() {
    if (!dom.menuTabs) return;
    var tabs = dom.menuTabs.querySelectorAll('.mtab');
    for (var i = 0; i < tabs.length; i++) {
      (function (b) {
        b.addEventListener('click', function () {
          Sfx.sfx('uiClick'); switchTab(b.getAttribute('data-tab'));
        });
      })(tabs[i]);
    }
  }
  window.syncMenuAfterChange = function () {
    hudCache = {};
    if (G.modal === 'menu' && G.player) {
      var p = G.player;
      dom.menuStats.textContent = 'Lv.' + p.lvl + ' · 체력 ' + Math.ceil(p.hp) + '/' + p.maxHp + ' · 처치 ' + G.kills + ' · 골드 ' + G.gold + ' · 시간 ' + fmtTime(G.playTime) + (G.ng ? ' · NG+' + G.ng : '') + (G.daily ? ' · 오늘의 도전' : '');
      if (window.PartyUI) { var n = document.getElementById('tab-party-n'); if (n) n.textContent = CompanionSystem.activeCount() + '/5'; }
    }
  };
  function bindMenu() {
    dom.btnResume.addEventListener('click', function () { Sfx.sfx('uiClick'); closeMenu(); });
    dom.btnMenu.addEventListener('click', function () { Sfx.unlock(); openMenu(); });
    dom.btnMute.addEventListener('click', function () { toggleMute(); });
    dom.btnReturnSpawn.addEventListener('click', function () {
      var p = G.player, sp = G.world.spawn;
      p.x = sp.x; p.y = sp.y; p.dodgeT = 0; p.invuln = 2.0;
      G.camera.x = p.x - G.vw / 2 / G.camera.zoom; G.camera.y = p.y - G.vh / 2 / G.camera.zoom;
      Sfx.sfx('warp'); closeMenu(); toast('🏠 스폰 위치로 돌아왔다', 1600);
    });
    dom.btnMenuSound.addEventListener('click', function () { toggleMute(); buildMenu(); });
    dom.btnMenuCode.addEventListener('click', function () { hide('#menu'); G.modal = null; document.body.classList.remove('modal-open'); openCode(); });
    dom.btnMenuTitle.addEventListener('click', function () { saveRun(); closeMenu(); goTitle(); });
  }
  function toggleMute() {
    Sfx.unlock();
    var m = Sfx.setMuted(!Sfx.isMuted());
    G.meta.muted = m; saveMeta();
    dom.btnMute.textContent = m ? '✕' : '♪';
    dom.btnMenuSound.textContent = m ? '✕ 소리 꺼짐' : '♪ 소리 켜짐';
    if (!m) Sfx.sfx('uiClick');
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
    dom.btnCodeClose.addEventListener('click', function () { Sfx.sfx('uiBack'); closeCode(); });
    dom.btnCodeExport.addEventListener('click', function () {
      Sfx.sfx('uiClick');
      var code = exportSaveCode();
      dom.codeText.value = code;
      var copied = false;
      try { dom.codeText.focus(); dom.codeText.select(); dom.codeText.setSelectionRange(0, code.length); } catch (e) { }
      try { copied = !!(document.execCommand && document.execCommand('copy')); } catch (e) { copied = false; }
      dom.codeMsg.classList.remove('err');
      dom.codeMsg.textContent = '저장 코드를 만들었어요 (' + code.length + '자). ' + (copied ? '클립보드에 복사했어요. ' : '코드를 길게 눌러 전체 선택·복사한 뒤 ') + '다른 기기에 붙여넣으세요.';
    });
    dom.btnCodeImport.addEventListener('click', function () {
      Sfx.sfx('uiClick');
      var res = importSaveCode(dom.codeText.value);
      if (!res.ok) { dom.codeMsg.classList.add('err'); dom.codeMsg.textContent = res.msg; Sfx.sfx('uiBack'); return; }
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
      list.innerHTML = '<div class="empty-note">아직 도전 기록이 없어요. 첫 여정을 시작해 보세요!</div>';
    } else {
      G.meta.records.slice().reverse().forEach(function (r) {
        var row = document.createElement('div'); row.className = 'rec-row';
        var E = ENDINGS[r.grade] || ENDINGS.C;
        row.innerHTML = '<b>' + E.title + '</b> — ' + E.grade + '<br>' + (r.date || '') + ' · Lv.' + r.lvl + ' · 유물 ' + r.relics + ' · 처치 ' + r.kills + ' · ' + fmtTime(r.time) + (r.ng ? ' · NG+' + r.ng : '') + (r.daily ? ' · ☀ 오늘의 도전' : '');
        list.appendChild(row);
      });
    }
    show('#records');
  }
  function bindRecords() {
    dom.btnRecordsClose.addEventListener('click', function () { Sfx.sfx('uiBack'); hide('#records'); });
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
    // 엔딩 도트 장면
    var cv = dom.endCv; cv.width = G.vw; cv.height = G.vh;
    var ex = cv.getContext('2d'); ex.imageSmoothingEnabled = false;
    Art.drawEndingScene(ex, G.vw, G.vh, 0);
    dom.endTitle.textContent = E.title;
    dom.endGrade.textContent = '「' + E.grade + '」';
    dom.endText.textContent = E.text;
    var chips = ['⏱ ' + fmtTime(G.playTime), 'Lv.' + G.player.lvl, '◆ 유물 ' + relicCount + '/16', '⚔ 처치 ' + G.kills, '🗿 NG+' + G.ng, '✦ 시너지 ' + ((G.stats.syn || []).length + (G.stats.sets || []).length), '🤝 동료 ' + CompanionSystem.activeCount() + '/5'];
    if (G.daily) chips.push('☀ 오늘의 도전');
    dom.endStats.innerHTML = '';
    chips.forEach(function (c) { var s = document.createElement('span'); s.className = 'end-chip'; s.textContent = c; dom.endStats.appendChild(s); });
    dom.btnNgplus.textContent = '🗿 두 번째 여정 시작 (NG+' + (G.ng + 1) + ')';
    // 등급별 엔딩 일러스트
    if (dom.endArt) {
      dom.endArt.onerror = function () { dom.endArt.style.display = 'none'; dom.ending.classList.remove('has-art'); dom.ending.style.backgroundImage = ''; };
      dom.endArt.style.display = '';
      dom.ending.classList.add('has-art');
      var endSrc = grade === 'A' ? 'assets/illus/ending_a.webp' : 'assets/illus/ending_b.webp';
      dom.endArt.src = endSrc;
      try { dom.ending.style.backgroundImage = 'url("' + endSrc + '")'; } catch (e) { }
    }
    hideAllOverlays();
    document.body.classList.add('title-mode');
    show('#ending');
    Sfx.stopMusic(); Sfx.sfx('cheer'); Sfx.sfx('chime');
  };
  function bindEnding() {
    dom.btnNgplus.addEventListener('click', function () {
      Sfx.unlock(); Sfx.sfx('warp');
      var nextNg = G.ng + 1;
      hide('#ending'); document.body.classList.remove('title-mode');
      startRun({ ng: nextNg });
    });
    dom.btnEndingTitle.addEventListener('click', function () { Sfx.sfx('uiClick'); goTitle(); });
  }

  /* ============================================ 입력: 키보드 */
  function bindGlobalInput() {
    window.addEventListener('keydown', function (e) {
      var code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(code) >= 0) e.preventDefault();
      Sfx.unlock();
      if (G.scene === 'gate') {
        if (code === 'Enter' || code === 'Space') { if (gateState.opened) goNextEra(); else openGateDoors(); }
        if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') tapSeal(parseInt(code.slice(-1), 10) - 1);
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
      Sfx.unlock();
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
        Sfx.unlock();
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
    wire(dom.btnCapture, function () { G.input.capReq = true; });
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
      dummyHp: G.dummy ? Math.round(G.dummy.hp) : null, phantoms: G.phantoms ? G.phantoms.filter(function (e) { return !e.dead; }).length : 0,
      gate: { broken: gateState.broken.slice(), opened: gateState.opened, era: gateState.era },
      equip: {
        weapon: G.equip.weapon ? EquipSys.itemName(G.equip.weapon) + ' (' + G.equip.weapon.rarity + ')' : null,
        armor: G.equip.armor ? EquipSys.itemName(G.equip.armor) + ' (' + G.equip.armor.rarity + ')' : null,
        acc: G.equip.acc ? EquipSys.itemName(G.equip.acc) + ' (' + G.equip.acc.rarity + ')' : null,
        talisman: G.equip.talisman ? EquipSys.itemName(G.equip.talisman) + ' (' + G.equip.talisman.rarity + ')' : null
      },
      inv: G.inv ? G.inv.map(function (it) { return { uid: it.uid, tpl: it.tpl, rarity: it.rarity, lvl: it.lvl || 0 }; }) : [],
      sets: G.stats && G.stats.sets ? G.stats.sets : [],
      stats: G.stats ? { atkMul: Math.round(G.stats.atkMul * 1000) / 1000, baseHp: G.stats.baseHp, crit: Math.round(G.stats.crit * 1000) / 1000, dmgTakenMul: Math.round(G.stats.dmgTakenMul * 1000) / 1000, speedMul: Math.round(G.stats.speedMul * 1000) / 1000 } : null,
      companions: (G.companions || []).map(function (c) { return { uid: c.uid, kind: c.kind, name: c.name, role: c.role, hp: Math.round(c.hp), maxHp: c.maxHp, atk: c.atk, active: !!c.active, downT: Math.round(c.downT || 0), x: Math.round(c.x), y: Math.round(c.y) }; }),
      partyCount: typeof CompanionSystem !== 'undefined' ? CompanionSystem.activeCount() : 0,
      capCd: Math.round((G.capCd || 0) * 100) / 100,
      objective: getObjective(), unlocked: G.meta ? G.meta.unlocked : [], endings: G.meta ? G.meta.endings : [],
      view: { w: G.vw, h: G.vh, cvw: G.cvw, cvh: G.cvh },
      audio: Sfx.state()
    };
  }
  window.__GATE__ = {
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
    tapSeal: function (i) { tapSeal(i); return gateState.broken.slice(); },
    openGateDoors: function () { openGateDoors(); return gateState.opened; },
    stepGate: function () { openGateDoors(); return gateState.opened; },
    goNext: function () { if (G.scene === 'gate' && gateState.opened) { goNextEra(); } return G.scene; },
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
    pulse: function () { if (G.player) { G.player.gauge = 100; fireBurst(); } },
    giveItem: function (era, rarity, slot) { var it = EquipSys.rollItem(era == null ? G.era : era, rarity || null, slot || null); EquipSys.addItem(it); recalcStats(); return it; },
    giveGold: function (n) { G.gold += n || 100; if (G.modal === 'menu') buildMenu(); return G.gold; },
    equipItem: function (uid) {
      var inst = null;
      for (var i = 0; i < G.inv.length; i++) if (G.inv[i].uid === uid) inst = G.inv[i];
      if (!inst) return false;
      return EquipSys.equipItem(inst);
    },
    unequipSlot: function (slot) { return EquipSys.unequipSlot(slot); },
    enhanceItem: function (uid) {
      var inst = null;
      for (var i = 0; i < G.inv.length; i++) if (G.inv[i].uid === uid) inst = G.inv[i];
      if (!inst) for (var s in G.equip) if (G.equip[s] && G.equip[s].uid === uid) inst = G.equip[s];
      if (!inst) return { ok: false };
      return EquipSys.enhance(inst);
    },
    salvageItem: function (uid) {
      for (var i = 0; i < G.inv.length; i++) if (G.inv[i].uid === uid) return EquipSys.salvage(G.inv[i]);
      return 0;
    },
    openEquipTab: function () { openMenu(); switchTab('equip'); return G.modal; },
    openPartyTab: function () { openMenu(); switchTab('party'); return G.modal; },
    switchTab: function (t) { switchTab(t); return menuTab; },
    capture: function () { return CompanionSystem.tryCapture(); },
    recruit: function (kind, name) {
      var e = { kind: kind, name: name || '테스트 동료', x: G.player.x + rand(-20, 20), y: G.player.y + 24, color: mobColor(kind), xp: 8 };
      return CompanionSystem.recruit(e, 'active');
    },
    captureEnemy: function (kind) {
      // 테스트용: 근처에 약해진 몬스터를 하나 소환해 포획한다
      var def = ERAS[G.era].mobs.filter(function (m) { return m.kind === kind; })[0] || ERAS[G.era].mobs[0];
      var e = { x: G.player.x + 40, y: G.player.y, r: def.r, kind: def.kind, name: def.name, ai: def.ai, hp: 1, maxHp: 100, speed: 0, dmg: 0, xp: 8, color: mobColor(def.kind), seed: 0.3, face: 0, hitT: 0, stunT: 0, windT: 0, aimA: 0, atkT: 99, kx: 0, ky: 0, aggro: false, aggroT: 0, wt: 0, wa: 0, dead: false, isEnemy: true, boss: false, dummy: false };
      G.enemies.push(e);
      return e;
    },
    openGate: function () { openGate(); return G.scene; },
    setScenePlay: function () { G.scene = 'play'; hideAllOverlays(); document.body.classList.remove('title-mode', 'intro-mode'); },
    era: ERAS, legends: LEGENDS, relics: RELICS, weapons: WEAPONS, perks: PERKS, synergies: SYNERGIES, endings: ENDINGS
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
