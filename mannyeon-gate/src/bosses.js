/* 만년의 문 — 보스 6종 (고유 패턴 · 예고 텔레그래프 · 2페이즈 · 최종보스 과거 수호자 환영 소환) */
'use strict';

function lineDist(px, py, x1, y1, x2, y2) {
  var dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1;
  var u = clamp(((px - x1) * dx + (py - y1) * dy) / L, 0, 1);
  return Math.hypot(px - (x1 + dx * u), py - (y1 + dy * u));
}

function spawnBoss() {
  var era = ERAS[G.era], def = era.boss, ar = G.world.arena;
  var hpMul = Math.pow(1.35, G.ng);
  var partyN = (G.companions && G.companions.length) ? G.companions.length : 0;
  hpMul *= (1 + 0.13 * partyN);
  G.boss = {
    kind: def.kind, name: def.name, title: def.title, color: def,
    x: ar.x, y: ar.y - 30, r: def.r, hp: Math.round(def.hp * hpMul), maxHp: Math.round(def.hp * hpMul),
    phase: 1, state: 'intro', stateT: 1.7, cd: 1.5, move: null, lastMoves: [],
    face: 1, hitT: 0, dead: false, deadT: 0, handled: false, intro: true, isBoss: true,
    stunT: 0, actElapsed: 0, data: {}, seed: Math.random() * 6,
    leiT: 0, phantomSpawned: false, invulnT: 0, beam: null, dmgMul: Math.pow(1.2, G.ng),
    flashT: 0
  };
  G.ebullets.length = 0; G.telegraphs.length = 0; G.zones.length = 0;
  shake(9);
  Sfx.sfx('bossHorn');
  if (window.showBossCard) window.showBossCard(def);
  addRing(ar.x, ar.y, ar.r, '#ffd166', 0.9, 8);
  for (var i = 0; i < 24; i++) {
    var a = i / 24 * Math.PI * 2;
    addParticle(ar.x + Math.cos(a) * ar.r * 0.8, ar.y + Math.sin(a) * ar.r * 0.8, -Math.cos(a) * 80, -Math.sin(a) * 80, 0.7, 7, '#ffd166', 'star');
  }
}

function resetBoss() {
  var b = G.boss; if (!b) return;
  var ar = G.world.arena;
  b.hp = b.maxHp; b.phase = 1; b.state = 'idle'; b.stateT = 0; b.cd = 1.6; b.move = null; b.lastMoves = [];
  b.intro = false; b.invulnT = 0.8; b.beam = null; b.data = {}; b.phantomSpawned = false; b.leiT = 0;
  b.x = ar.x; b.y = ar.y - 30;
  G.ebullets.length = 0; G.telegraphs.length = 0; G.zones.length = 0;
  for (var i = 0; i < G.phantoms.length; i++) G.phantoms[i].dead = true;
  G.phantoms = [];
}

function bossDefeated(b) {
  if (b.dead) return;
  b.dead = true; b.deadT = 0; b.handled = false; b.hp = 0; b.beam = null;
  G.hitStop = 0.14; shake(16);
  Sfx.sfx('bossDie');
  G.ebullets.length = 0; G.telegraphs.length = 0; G.zones.length = 0; G.swings.length = 0;
  for (var i = 0; i < G.phantoms.length; i++) G.phantoms[i].dead = true;
  G.kills++;
  addRing(b.x, b.y, 340, '#ffd166', 0.9, 14);
  addRing(b.x, b.y, 220, '#fff2b0', 0.7, 9);
  for (var k = 0; k < 70; k++) {
    var a = Math.random() * Math.PI * 2, sp = rand(80, 520);
    addParticle(b.x, b.y - 20, Math.cos(a) * sp, Math.sin(a) * sp - 60, rand(0.4, 1.1), rand(3, 9), k % 2 ? '#ffd166' : (defColor(b).accent || '#fff'), k % 3 ? 'star' : 'spark', 180);
  }
  addText(b.x, b.y - 70, b.name + ' 격파!', '#ffd166', 26, true);
  // 보스 격파 보상 — 영웅 이상 장비 확정
  if (typeof EquipSys !== 'undefined') {
    var bossItem = EquipSys.rollBossItem(G.era);
    EquipSys.addItem(bossItem);
    var br = EquipSys.rarityOf(bossItem);
    toast('👑 수호자 보상: ' + EquipSys.itemName(bossItem) + ' — ☰ 메뉴 > 장비', 3200);
  }
  if (window.onBossDefeated) window.onBossDefeated(b);
}
function defColor(b) { return b.color || {}; }

/* ------------------------------------------------ 보스별 패턴 */
function tigerMoves(b) {
  return [
    {
      id: 'claw', tele: 0.32, act: 0.12, rest: 0.65,
      pick: function (b, d) { return d < 135; },
      pre: function (b) { G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 132, t: 0, dur: 0.32, color: '#ff6b6b' }); },
      start: function (b) {
        if (dist(b.x, b.y, G.player.x, G.player.y) < 138) hurtPlayer(16 * b.dmgMul);
        addRing(b.x, b.y, 138, '#bfe9ff', 0.26, 6); Sfx.sfx('slash3');
      }
    },
    {
      id: 'pounce', tele: 0.55, act: 0.34, rest: 1.0,
      pre: function (b) {
        var p = G.player, a = Math.atan2(p.y - b.y, p.x - b.x);
        var L = clamp(dist(b.x, b.y, p.x, p.y) + 90, 230, 450);
        b.data = { ax: b.x, ay: b.y, bx: clamp(b.x + Math.cos(a) * L, 120, WORLD_W - 120), by: clamp(b.y + Math.sin(a) * L, 120, WORLD_H - 120), hit: false };
        G.telegraphs.push({ type: 'line', x1: b.data.ax, y1: b.data.ay, x2: b.data.bx, y2: b.data.by, w: 80, t: 0, dur: 0.55, color: '#5bc0ff' });
      },
      start: function (b) { b.data.hit = false; Sfx.sfx('dodge'); },
      tick: function (b, dt, el) {
        var u = Math.min(1, el / 0.34);
        b.x = lerp(b.data.ax, b.data.bx, u); b.y = lerp(b.data.ay, b.data.by, u);
        if (!b.data.hit && dist(b.x, b.y, G.player.x, G.player.y) < b.r + G.player.r + 14) { b.data.hit = true; hurtPlayer(18 * b.dmgMul); }
        if (Math.random() < 0.7) addParticle(b.x + rand(-24, 24), b.y - 8, rand(-40, 40), rand(-40, 20), 0.35, 7, '#bfe9ff', 'spark');
      }
    },
    {
      id: 'frostCone', tele: 0.55, act: 0.22, rest: 0.95,
      pre: function (b) {
        var p = G.player, a = Math.atan2(p.y - b.y, p.x - b.x); b.data = { a: a };
        G.telegraphs.push({ type: 'cone', x: b.x, y: b.y, ang: a, arc: 1.0, len: 390, t: 0, dur: 0.55, color: '#5bc0ff' });
      },
      start: function (b) {
        var n = b.phase >= 2 ? 13 : 10;
        spawnFanBullets(b.x, b.y - 16, b.data.a, 1.0, n, 240, 8 * b.dmgMul, '#8fe0ff', { r: 8, life: 3.2 });
        Sfx.sfx('shoot');
      }
    },
    {
      id: 'iceRing', tele: 0.5, act: 0.25, rest: 1.05,
      pre: function (b) { G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 90, t: 0, dur: 0.5, color: '#5bc0ff' }); },
      start: function (b) {
        spawnRingBullets(b.x, b.y - 10, 16, 155, 9 * b.dmgMul, '#8fe0ff', 0, { r: 7 });
        spawnRingBullets(b.x, b.y - 10, 16, 120, 9 * b.dmgMul, '#c9f2ff', Math.PI / 16, { r: 7 });
        if (b.phase >= 2) spawnRingBullets(b.x, b.y - 10, 16, 95, 8 * b.dmgMul, '#5bc0ff', 0, { r: 7 });
        Sfx.sfx('shock');
      }
    }
  ];
}

function foxMoves(b) {
  return [
    {
      id: 'spiral', tele: 0.55, act: 1.45, rest: 1.0,
      pre: function (b) { G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 90, t: 0, dur: 0.55, color: '#ffb347' }); b.data = { a: Math.random() * 6.28, t: 0, snd: 0 }; },
      tick: function (b, dt, el) {
        b.data.t -= dt; b.data.snd -= dt;
        if (b.data.t <= 0) {
          b.data.t = 0.085; b.data.a += 0.2;
          var arms = b.phase >= 2 ? 6 : 4;
          for (var i = 0; i < arms; i++) { var a = b.data.a + i / arms * Math.PI * 2; spawnEnemyBullet(b.x, b.y - 14, Math.cos(a) * 160, Math.sin(a) * 160, 8, 8 * b.dmgMul, '#ffb347', { life: 3.4 }); }
          if (b.data.snd <= 0) { b.data.snd = 0.34; Sfx.sfx('shoot'); }
        }
      }
    },
    {
      id: 'foxfire', tele: 0.5, act: 0.18, rest: 1.0,
      pre: function (b) {
        var p = G.player; var list = [{ x: p.x, y: p.y }];
        for (var i = 0; i < 4; i++) { var a = i / 4 * 6.28 + b.seed; list.push({ x: clamp(p.x + Math.cos(a) * 170, 120, WORLD_W - 120), y: clamp(p.y + Math.sin(a) * 170, 120, WORLD_H - 120) }); }
        b.data = { list: list };
        list.forEach(function (c) { G.telegraphs.push({ type: 'circle', x: c.x, y: c.y, r: 56, t: 0, dur: 0.5, color: '#ff7a59' }); });
      },
      start: function (b) {
        var p = G.player;
        b.data.list.forEach(function (c) {
          addRing(c.x, c.y, 70, '#ffb347', 0.3, 5);
          if (dist(c.x, c.y, p.x, p.y) < 64) hurtPlayer(14 * b.dmgMul);
          spawnRingBullets(c.x, c.y, 6, 115, 8 * b.dmgMul, '#ffb347', Math.random() * 6, { life: 2.6, r: 6 });
        });
        var n = b.phase >= 2 ? 6 : 4;
        for (var i = 0; i < n; i++) { var a = i / n * 6.28 + 0.4; spawnEnemyBullet(b.x, b.y - 14, Math.cos(a) * 95, Math.sin(a) * 95, 10, 10 * b.dmgMul, '#ff7a59', { homing: 2.1, life: 5.2, r: 10, kind: 'orb' }); }
        Sfx.sfx('explode');
      }
    },
    {
      id: 'clones', tele: 0.6, act: 0.35, rest: 1.05,
      pre: function (b) {
        var p = G.player, ar = G.world.arena;
        var pts = [{ x: ar.x - 300, y: ar.y }, { x: ar.x + 300, y: ar.y }, { x: ar.x, y: ar.y - 300 }];
        var lines = [];
        pts.forEach(function (s) { lines.push({ x1: s.x, y1: s.y, x2: p.x, y2: p.y }); G.telegraphs.push({ type: 'line', x1: s.x, y1: s.y, x2: p.x, y2: p.y, w: 44, t: 0, dur: 0.6, color: '#ff7a59' }); });
        b.data = { lines: lines };
      },
      start: function (b) {
        var p = G.player, hit = false;
        b.data.lines.forEach(function (l) {
          if (lineDist(p.x, p.y, l.x1, l.y1, l.x2, l.y2) < 26) hit = true;
          for (var i = 0; i < 14; i++) { var u = i / 14; addParticle(lerp(l.x1, l.x2, u), lerp(l.y1, l.y2, u), rand(-30, 30), rand(-30, 30), 0.35, 6, '#ffb347', 'star'); }
        });
        if (hit) hurtPlayer(16 * b.dmgMul);
        Sfx.sfx('slash3');
      }
    },
    {
      id: 'charm', tele: 0.45, act: 0.22, rest: 0.95,
      pre: function (b) { G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 80, t: 0, dur: 0.45, color: '#ffb347' }); },
      start: function (b) {
        var n = 24;
        for (var i = 0; i < n; i++) { if (i % 6 === 0) continue; var a = i / n * 6.28; spawnEnemyBullet(b.x, b.y - 12, Math.cos(a) * 160, Math.sin(a) * 160, 7, 8 * b.dmgMul, '#ffd166', { life: 3.2 }); }
        spawnRingBullets(b.x, b.y - 12, 14, 110, 8 * b.dmgMul, '#ff8a59', 0.2, { life: 3.0 });
        Sfx.sfx('shock');
      }
    }
  ];
}

function giantMoves(b) {
  return [
    {
      id: 'plague', tele: 0.6, act: 0.16, rest: 1.0,
      pre: function (b) {
        var p = G.player; var list = [{ x: p.x, y: p.y }];
        for (var i = 0; i < 4; i++) { var a = Math.random() * 6.28, d = rand(90, 190); list.push({ x: clamp(p.x + Math.cos(a) * d, 140, WORLD_W - 140), y: clamp(p.y + Math.sin(a) * d, 140, WORLD_H - 140) }); }
        b.data = { list: list };
        list.forEach(function (c) { G.telegraphs.push({ type: 'circle', x: c.x, y: c.y, r: 88, t: 0, dur: 0.6, color: '#b56bd6' }); });
      },
      start: function (b) {
        var p = G.player;
        b.data.list.forEach(function (c) {
          G.zones.push({ x: c.x, y: c.y, r: 88, dur: 4.2, dmg: 8 * b.dmgMul, t: 0, tickT: 0.1, kind: 'poison', color: '#b56bd6' });
          addRing(c.x, c.y, 96, '#b56bd6', 0.35, 5);
          if (dist(c.x, c.y, p.x, p.y) < 92) hurtPlayer(12 * b.dmgMul);
        });
        Sfx.sfx('shock');
      }
    },
    {
      id: 'slam', tele: 0.5, act: 0.2, rest: 1.0,
      pre: function (b) { G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 155, t: 0, dur: 0.5, color: '#ff6b6b' }); },
      start: function (b) {
        var p = G.player;
        if (dist(b.x, b.y, p.x, p.y) < 165) hurtPlayer(18 * b.dmgMul);
        addRing(b.x, b.y, 165, '#ff6b6b', 0.35, 8);
        spawnRingBullets(b.x, b.y - 10, 18, 175, 9 * b.dmgMul, '#c98ae6', 0, { r: 8 });
        spawnRingBullets(b.x, b.y - 10, 18, 120, 9 * b.dmgMul, '#8f5fc0', Math.PI / 18, { r: 8 });
        shake(6); Sfx.sfx('explode');
      }
    },
    {
      id: 'wisps', tele: 0.35, act: 1.15, rest: 0.95,
      pre: function (b) { b.data = { t: 0, side: Math.random() < 0.5 ? 1 : -1 }; G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 70, t: 0, dur: 0.35, color: '#b56bd6' }); },
      tick: function (b, dt, el) {
        b.data.t -= dt;
        if (b.data.t <= 0) {
          b.data.t = 0.12;
          var p = G.player, a = Math.atan2(p.y - (b.y - 20), p.x - b.x);
          spawnEnemyBullet(b.x, b.y - 20, Math.cos(a) * 220, Math.sin(a) * 220, 7, 8 * b.dmgMul, '#d99fff', { life: 3 });
          spawnEnemyBullet(b.x, b.y - 20, Math.cos(a + 0.14 * b.data.side) * 210, Math.sin(a + 0.14 * b.data.side) * 210, 7, 8 * b.dmgMul, '#d99fff', { life: 3 });
        }
      }
    },
    {
      id: 'charge', tele: 0.5, act: 0.34, rest: 1.1,
      pre: function (b) {
        var p = G.player, a = Math.atan2(p.y - b.y, p.x - b.x), L = Math.min(430, dist(b.x, b.y, p.x, p.y) + 110);
        b.data = { ax: b.x, ay: b.y, bx: clamp(b.x + Math.cos(a) * L, 120, WORLD_W - 120), by: clamp(b.y + Math.sin(a) * L, 120, WORLD_H - 120), hit: false };
        G.telegraphs.push({ type: 'line', x1: b.data.ax, y1: b.data.ay, x2: b.data.bx, y2: b.data.by, w: 92, t: 0, dur: 0.5, color: '#b56bd6' });
      },
      start: function (b) { b.data.hit = false; Sfx.sfx('dodge'); },
      tick: function (b, dt, el) {
        var u = Math.min(1, el / 0.34);
        b.x = lerp(b.data.ax, b.data.bx, u); b.y = lerp(b.data.ay, b.data.by, u);
        if (!b.data.hit && dist(b.x, b.y, G.player.x, G.player.y) < b.r + G.player.r + 16) { b.data.hit = true; hurtPlayer(17 * b.dmgMul); }
        if (Math.random() < 0.7) addParticle(b.x + rand(-30, 30), b.y - 6, rand(-30, 30), rand(-30, 10), 0.35, 7, '#b56bd6', 'dust');
      }
    }
  ];
}

function haetaeMoves(b) {
  return [
    {
      id: 'spray', tele: 0.65, act: 1.15, rest: 1.0,
      pre: function (b) {
        var p = G.player, a = Math.atan2(p.y - b.y, p.x - b.x); b.data = { a: a, t: 0 };
        G.telegraphs.push({ type: 'cone', x: b.x, y: b.y, ang: a, arc: 1.15, len: 340, t: 0, dur: 0.65, color: '#ff8a3d' });
      },
      tick: function (b, dt, el) {
        b.data.t -= dt;
        if (b.data.t <= 0) {
          b.data.t = 0.055;
          var off = Math.sin(el * 3.2) * 0.55, arms = b.phase >= 2 ? 2 : 1;
          for (var k = 0; k < arms; k++) {
            var a = b.data.a + off + (arms > 1 && k === 1 ? Math.PI : 0);
            spawnEnemyBullet(b.x + Math.cos(a) * 20, b.y - 16 + Math.sin(a) * 20, Math.cos(a) * 235, Math.sin(a) * 235, 7, 8 * b.dmgMul, k ? '#ff6b6b' : '#ff8a3d', { life: 2.6 });
          }
        }
      }
    },
    {
      id: 'pillars', tele: 0.6, act: 0.16, rest: 0.95,
      pre: function (b) {
        var p = G.player; var list = [];
        for (var i = 0; i < 7; i++) { var x = clamp(p.x + rand(-200, 200), 120, WORLD_W - 120), y = clamp(p.y + rand(-200, 200), 120, WORLD_H - 120); list.push({ x: x, y: y }); G.telegraphs.push({ type: 'circle', x: x, y: y, r: 60, t: 0, dur: 0.6, color: '#ff8a3d' }); }
        list.push({ x: p.x, y: p.y }); G.telegraphs.push({ type: 'circle', x: p.x, y: p.y, r: 60, t: 0, dur: 0.6, color: '#ff5c3d' });
        b.data = { list: list };
      },
      start: function (b) {
        var p = G.player, hit = false;
        b.data.list.forEach(function (c) { addRing(c.x, c.y, 68, '#ff8a3d', 0.3, 6); spawnSparks(c.x, c.y - 4, 6, '#ff8a3d'); if (dist(c.x, c.y, p.x, p.y) < 62) hit = true; });
        if (hit) hurtPlayer(13 * b.dmgMul);
        Sfx.sfx('explode');
      }
    },
    {
      id: 'lunge', tele: 0.5, act: 0.32, rest: 1.0,
      pre: function (b) {
        var p = G.player, a = Math.atan2(p.y - b.y, p.x - b.x), L = Math.min(420, dist(b.x, b.y, p.x, p.y) + 100);
        b.data = { ax: b.x, ay: b.y, bx: clamp(b.x + Math.cos(a) * L, 120, WORLD_W - 120), by: clamp(b.y + Math.sin(a) * L, 120, WORLD_H - 120), hit: false };
        G.telegraphs.push({ type: 'line', x1: b.data.ax, y1: b.data.ay, x2: b.data.bx, y2: b.data.by, w: 84, t: 0, dur: 0.5, color: '#ff8a3d' });
      },
      start: function (b) { b.data.hit = false; Sfx.sfx('dodge'); },
      tick: function (b, dt, el) {
        var u = Math.min(1, el / 0.32);
        b.x = lerp(b.data.ax, b.data.bx, u); b.y = lerp(b.data.ay, b.data.by, u);
        if (!b.data.hit && dist(b.x, b.y, G.player.x, G.player.y) < b.r + G.player.r + 14) { b.data.hit = true; hurtPlayer(18 * b.dmgMul); }
      }
    },
    {
      id: 'orbs', tele: 0.45, act: 0.22, rest: 0.95,
      pre: function (b) { G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 80, t: 0, dur: 0.45, color: '#ff8a3d' }); },
      start: function (b) {
        spawnRingBullets(b.x, b.y - 12, 18, 150, 8 * b.dmgMul, '#ff8a3d', 0, { life: 3.2 });
        for (var i = 0; i < 5; i++) { var a = Math.atan2(G.player.y - b.y, G.player.x - b.x) + (i - 2) * 0.16; spawnEnemyBullet(b.x, b.y - 14, Math.cos(a) * 235, Math.sin(a) * 235, 7, 8 * b.dmgMul, '#3a3344', { life: 2.8 }); }
        Sfx.sfx('shock');
      }
    }
  ];
}

function imoogiMoves(b) {
  return [
    {
      id: 'railBeam', tele: 0.8, act: 0.22, rest: 1.0,
      pre: function (b) {
        var p = G.player, ar = G.world.arena, L = 420;
        var lines = [
          { x1: ar.x - L, y1: p.y, x2: ar.x + L, y2: p.y },
          { x1: p.x, y1: ar.y - L, x2: p.x, y2: ar.y + L },
          { x1: ar.x - 300, y1: ar.y - 300, x2: ar.x + 300, y2: ar.y + 300 },
          { x1: ar.x - 300, y1: ar.y + 300, x2: ar.x + 300, y2: ar.y - 300 }
        ];
        if (b.phase >= 2) {
          lines.push({ x1: ar.x - L, y1: p.y - 130, x2: ar.x + L, y2: p.y - 130 });
          lines.push({ x1: ar.x - L, y1: p.y + 130, x2: ar.x + L, y2: p.y + 130 });
        }
        b.data = { lines: lines };
        lines.forEach(function (l) { G.telegraphs.push({ type: 'line', x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2, w: 26, t: 0, dur: 0.8, color: '#ffdd57' }); });
      },
      start: function (b) {
        var p = G.player, hit = false;
        b.data.lines.forEach(function (l) { if (lineDist(p.x, p.y, l.x1, l.y1, l.x2, l.y2) < 20) hit = true; });
        if (hit) hurtPlayer(20 * b.dmgMul);
        addRing(b.x, b.y, 300, '#ffdd57', 0.3, 8); shake(8); Sfx.sfx('thunder');
      }
    },
    {
      id: 'missiles', tele: 0.5, act: 0.18, rest: 0.95,
      pre: function (b) {
        var p = G.player; var list = [{ x: p.x, y: p.y }];
        for (var i = 0; i < 5; i++) { var a = Math.random() * 6.28; list.push({ x: clamp(p.x + Math.cos(a) * rand(90, 200), 140, WORLD_W - 140), y: clamp(p.y + Math.sin(a) * rand(90, 200), 140, WORLD_H - 140) }); }
        b.data = { list: list };
        list.forEach(function (c) { G.telegraphs.push({ type: 'circle', x: c.x, y: c.y, r: 66, t: 0, dur: 0.5, color: '#ff9f43' }); });
      },
      start: function (b) {
        var p = G.player, hit = false;
        b.data.list.forEach(function (c) { addRing(c.x, c.y, 74, '#ffb347', 0.3, 6); spawnSparks(c.x, c.y - 4, 8, '#ffb347'); if (dist(c.x, c.y, p.x, p.y) < 68) hit = true; });
        if (hit) hurtPlayer(14 * b.dmgMul);
        Sfx.sfx('explode');
      }
    },
    {
      id: 'charge', tele: 0.5, act: 0.34, rest: 1.05,
      pre: function (b) {
        var p = G.player, a = Math.atan2(p.y - b.y, p.x - b.x), L = Math.min(460, dist(b.x, b.y, p.x, p.y) + 110);
        b.data = { ax: b.x, ay: b.y, bx: clamp(b.x + Math.cos(a) * L, 120, WORLD_W - 120), by: clamp(b.y + Math.sin(a) * L, 120, WORLD_H - 120), hit: false };
        G.telegraphs.push({ type: 'line', x1: b.data.ax, y1: b.data.ay, x2: b.data.bx, y2: b.data.by, w: 92, t: 0, dur: 0.5, color: '#ffdd57' });
      },
      start: function (b) { b.data.hit = false; Sfx.sfx('dodge'); },
      tick: function (b, dt, el) {
        var u = Math.min(1, el / 0.34);
        b.x = lerp(b.data.ax, b.data.bx, u); b.y = lerp(b.data.ay, b.data.by, u);
        if (!b.data.hit && dist(b.x, b.y, G.player.x, G.player.y) < b.r + G.player.r + 16) { b.data.hit = true; hurtPlayer(18 * b.dmgMul); }
        if (Math.random() < 0.6) spawnSparks(b.x + rand(-20, 20), b.y - 10, 2, '#ffdd57');
      }
    },
    {
      id: 'sparks', tele: 0.4, act: 1.1, rest: 0.95,
      pre: function (b) { G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 80, t: 0, dur: 0.4, color: '#ffdd57' }); b.data = { t: 0, a: Math.random() * 6 }; },
      tick: function (b, dt, el) {
        b.data.t -= dt;
        if (b.data.t <= 0) {
          b.data.t = 0.075; b.data.a += 0.19;
          var arms = b.phase >= 2 ? 4 : 3;
          for (var i = 0; i < arms; i++) { var a = b.data.a + i / arms * 6.28; spawnEnemyBullet(b.x, b.y - 14, Math.cos(a) * 175, Math.sin(a) * 175, 7, 8 * b.dmgMul, '#ffdd57', { life: 3.2 }); }
        }
      }
    }
  ];
}

function shadowMoves(b) {
  return [
    {
      id: 'staticWaves', tele: 0.5, act: 0.3, rest: 0.9,
      pre: function (b) { G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 90, t: 0, dur: 0.5, color: '#ffffff' }); },
      start: function (b) {
        var n = 26, i, a;
        for (i = 0; i < n; i++) { if ((i >= 4 && i <= 6) || (i >= 17 && i <= 19)) continue; a = i / n * 6.28; spawnEnemyBullet(b.x, b.y - 10, Math.cos(a) * 155, Math.sin(a) * 155, 7, 8 * b.dmgMul, '#ffffff', { life: 3.4 }); }
        for (i = 0; i < n; i++) { if ((i >= 10 && i <= 12) || (i >= 22 && i <= 24)) continue; a = i / n * 6.28 + 0.12; spawnEnemyBullet(b.x, b.y - 10, Math.cos(a) * 118, Math.sin(a) * 118, 7, 8 * b.dmgMul, '#ff7a59', { life: 3.6 }); }
        Sfx.sfx('shock');
      }
    },
    {
      id: 'jam', tele: 0.75, act: 0.16, rest: 1.0,
      pre: function (b) {
        var p = G.player; var pts = [{ x: p.x, y: p.y }];
        for (var i = 0; i < 3; i++) { var a = Math.random() * 6.28, d = rand(110, 190); pts.push({ x: clamp(p.x + Math.cos(a) * d, 140, WORLD_W - 140), y: clamp(p.y + Math.sin(a) * d, 140, WORLD_H - 140) }); }
        b.data = { pts: pts };
        pts.forEach(function (c) { G.telegraphs.push({ type: 'circle', x: c.x, y: c.y, r: 102, t: 0, dur: 0.75, color: '#ffffff' }); });
      },
      start: function (b) {
        b.data.pts.forEach(function (c) { G.zones.push({ x: c.x, y: c.y, r: 100, dur: 2.8, dmg: 10 * b.dmgMul, t: 0, tickT: 0.1, kind: 'jam', color: '#3b3f52' }); addRing(c.x, c.y, 108, '#ffffff', 0.3, 5); });
        Sfx.sfx('shock');
      }
    },
    {
      id: 'sweep', tele: 0.7, act: 1.3, rest: 1.05,
      pre: function (b) {
        var p = G.player, a = Math.atan2(p.y - b.y, p.x - b.x);
        b.data = { a: a, dir: Math.random() < 0.5 ? 1 : -1, hitCd: 0 };
        b.beam = { ang: a, len: 430, w: 18, color: '#ff7a59', t: 0, dur: 2.6 };
      },
      tick: function (b, dt, el) {
        var sweep = 0.95;
        var ang = b.data.a + b.data.dir * (el / 1.3 - 0.5) * sweep;
        if (b.beam) b.beam.ang = ang; b.data.hitCd -= dt;
        var p = G.player, dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy);
        if (d < 430 && Math.abs(angDiff(Math.atan2(dy, dx), ang)) < Math.atan2(20, Math.max(d, 30)) && b.data.hitCd <= 0) { b.data.hitCd = 0.4; hurtPlayer(14 * b.dmgMul); }
      }
    },
    {
      id: 'spiral', tele: 0.4, act: 0.95, rest: 0.9,
      pre: function (b) { G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 80, t: 0, dur: 0.4, color: '#ffffff' }); b.data = { t: 0, a: Math.random() * 6 }; },
      tick: function (b, dt, el) {
        b.data.t -= dt;
        if (b.data.t <= 0) {
          b.data.t = 0.065; b.data.a += 0.17;
          var arms = b.phase >= 2 ? 3 : 2;
          for (var i = 0; i < arms; i++) { var a = b.data.a + i / arms * 6.28; spawnEnemyBullet(b.x, b.y - 12, Math.cos(a) * 170, Math.sin(a) * 170, 7, 8 * b.dmgMul, '#ffffff', { life: 3.3 }); }
        }
      }
    },
    {
      id: 'inversion', tele: 0.6, act: 0.25, rest: 1.0, minPhase: 2,
      pre: function (b) { G.telegraphs.push({ type: 'circle', x: b.x, y: b.y, r: 110, t: 0, dur: 0.6, color: '#ff7a59' }); },
      start: function (b) {
        var n = 22;
        for (var i = 0; i < n; i++) { var a = i / n * 6.28, R = 430; var x = b.x + Math.cos(a) * R, y = b.y + Math.sin(a) * R; spawnEnemyBullet(x, y, -Math.cos(a) * 150, -Math.sin(a) * 150, 7, 8 * b.dmgMul, '#ff7a59', { life: 3.2 }); }
        spawnRingBullets(b.x, b.y - 10, 16, 140, 8 * b.dmgMul, '#ffffff', Math.PI / 16, { life: 3.2 });
        Sfx.sfx('shock');
      }
    }
  ];
}

function movesFor(kind, b) {
  switch (kind) {
    case 'tiger': return tigerMoves(b);
    case 'fox': return foxMoves(b);
    case 'giant': return giantMoves(b);
    case 'haetae': return haetaeMoves(b);
    case 'imoogi': return imoogiMoves(b);
    case 'shadow': return shadowMoves(b);
  }
  return tigerMoves(b);
}

/* ------------------------------------------------ 보스 미니언 */
function spawnMinion(def, x, y) {
  var hpMul = Math.pow(1.3, G.ng);
  G.enemies.push({
    x: x, y: y, r: def.r, kind: def.kind, name: def.name, ai: def.ai,
    hp: Math.round(def.hp * 1.3 * hpMul), maxHp: Math.round(def.hp * 1.3 * hpMul),
    speed: def.speed, dmg: def.dmg, xp: def.xp, color: mobColor(def.kind), seed: Math.random(),
    face: 0, hitT: 0, stunT: 0, windT: 0, aimA: 0, atkT: 0.8, kx: 0, ky: 0, aggro: true, aggroT: 99,
    wt: 0, wa: 0, dead: false, isEnemy: true, boss: false
  });
}

/* ------------------------------------------------ 최종보스 환영 */
function spawnPhantom(kind, x, y, idx) {
  var def = ERAS[0].boss;
  for (var i = 0; i < ERAS.length; i++) if (ERAS[i].boss.kind === kind) def = ERAS[i].boss;
  var hp = Math.round(230 * Math.pow(1.3, G.ng));
  G.phantoms.push({
    kind: kind, name: '환영 · ' + def.name, x: x, y: y, r: 26,
    hp: hp, maxHp: hp, phase: 1, state: 'idle', stateT: 0, face: 1, color: def, hitT: 0,
    dead: false, isPhantom: true, isBoss: false, cd: 1.8 + idx * 0.5, t: 0, seed: Math.random() * 6,
    kx: 0, ky: 0, orbitA: idx * Math.PI, data: {}
  });
}

function updatePhantoms(dt) {
  var p = G.player, b = G.boss;
  var ar = G.world.arena;
  for (var i = G.phantoms.length - 1; i >= 0; i--) {
    var e = G.phantoms[i];
    if (e.dead) { G.phantoms.splice(i, 1); continue; }
    e.hitT = Math.max(0, e.hitT - dt);
    e.t += dt;
    if (Math.abs(e.kx) > 1 || Math.abs(e.ky) > 1) {
      e.x += e.kx * dt; e.y += e.ky * dt;
      var damp = Math.pow(0.001, dt); e.kx *= damp; e.ky *= damp;
    }
    e.orbitA += dt * 0.7;
    var cx = b && !b.dead ? b.x : ar.x, cy = b && !b.dead ? b.y : ar.y;
    var tx = clamp(cx + Math.cos(e.orbitA) * 150, ar.x - ar.r + 60, ar.x + ar.r - 60);
    var ty = clamp(cy + Math.sin(e.orbitA) * 150, ar.y - ar.r + 60, ar.y + ar.r - 60);
    e.face = p.x >= e.x ? 1 : -1;
    if (e.state === 'idle') {
      e.x = lerp(e.x, tx, Math.min(1, dt * 3)); e.y = lerp(e.y, ty, Math.min(1, dt * 3));
      e.cd -= dt;
      if (e.cd <= 0) {
        e.cd = 2.9;
        e.data = { hit: false };
        if (e.kind === 'tiger' || e.kind === 'imoogi') {
          // 돌진 환영
          var a = Math.atan2(p.y - e.y, p.x - e.x), L = Math.min(360, dist(e.x, e.y, p.x, p.y) + 80);
          e.data.ax = e.x; e.data.ay = e.y;
          e.data.bx = clamp(e.x + Math.cos(a) * L, 120, WORLD_W - 120); e.data.by = clamp(e.y + Math.sin(a) * L, 120, WORLD_H - 120);
          G.telegraphs.push({ type: 'line', x1: e.data.ax, y1: e.data.ay, x2: e.data.bx, y2: e.data.by, w: 46, t: 0, dur: 0.55, color: '#c7b3ff' });
          e.state = 'tele'; e.stateT = 0.55; e.pat = 'dash';
        } else {
          G.telegraphs.push({ type: 'circle', x: e.x, y: e.y, r: 64, t: 0, dur: 0.5, color: '#c7b3ff' });
          e.state = 'tele'; e.stateT = 0.5; e.pat = 'ring';
        }
        Sfx.sfx('tele');
      }
    } else if (e.state === 'tele') {
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = 'act'; e.stateT = e.pat === 'dash' ? 0.26 : 0.12; e.actEl = 0; e.data.hit = false;
        if (e.pat === 'ring') {
          spawnRingBullets(e.x, e.y - 10, 12, 140, 8 * e.dmgMul || 8, '#c7b3ff', Math.random() * 6, { life: 3 });
          for (var k = -1; k <= 1; k++) { var aa = Math.atan2(p.y - e.y, p.x - e.x) + k * 0.18; spawnEnemyBullet(e.x, e.y - 10, Math.cos(aa) * 190, Math.sin(aa) * 190, 7, 8, '#ffb347', { life: 3 }); }
          Sfx.sfx('shoot');
        } else Sfx.sfx('dodge');
      }
    } else if (e.state === 'act') {
      e.stateT -= dt; e.actEl += dt;
      if (e.pat === 'dash') {
        var u = Math.min(1, e.actEl / 0.26);
        e.x = lerp(e.data.ax, e.data.bx, u); e.y = lerp(e.data.ay, e.data.by, u);
        if (!e.data.hit && dist(e.x, e.y, p.x, p.y) < e.r + p.r + 10) { e.data.hit = true; hurtPlayer(13); }
      }
      if (e.stateT <= 0) { e.state = 'idle'; }
    }
  }
}

/* ------------------------------------------------ 보스 업데이트 */
function updateBoss(dt) {
  var b = G.boss, p = G.player, ar = G.world.arena;
  if (!b) return;
  b.hitT = Math.max(0, b.hitT - dt);
  if (b.invulnT > 0) b.invulnT -= dt;
  if (b.stunT > 0) b.stunT -= dt;
  if (b.beam) { b.beam.t += dt; if (b.beam.t >= b.beam.dur) b.beam = null; }

  if (b.dead) {
    b.deadT += dt;
    if (!b.handled && b.deadT > (G.era === 5 ? 2.3 : 1.7)) {
      b.handled = true;
      if (G.era === 5) { if (window.showEnding) window.showEnding(); }
      else if (window.openGate) window.openGate();
    }
    return;
  }
  if (b.intro) {
    b.stateT -= dt;
    if (b.stateT <= 0) { b.intro = false; b.state = 'idle'; b.cd = 0.9; }
    return;
  }
  // 2페이즈 전환
  if (b.phase === 1 && b.hp <= b.maxHp * 0.5) {
    b.phase = 2; b.invulnT = 0.5; b.cd = 0.8; b.state = 'idle'; b.move = null; b.beam = null;
    shake(11); Sfx.sfx('bossHorn'); Sfx.sfx('thunder');
    addRing(b.x, b.y, 260, '#ff7a59', 0.7, 10);
    if (window.showBossPhase) window.showBossPhase(b);
    if (b.kind === 'tiger') {
      var md = ERAS[G.era].mobs[0];
      spawnMinion(md, ar.x - 160, ar.y + 100); spawnMinion(md, ar.x + 160, ar.y + 100);
      addText(b.x, b.y - 70, '빙하 늑대 소환!', '#bfe9ff', 20, true);
    } else if (b.kind === 'fox') {
      var na = Math.random() * 6.28;
      b.x = clamp(ar.x + Math.cos(na) * 140, ar.x - ar.r + 70, ar.x + ar.r - 70);
      b.y = clamp(ar.y + Math.sin(na) * 140, ar.y - ar.r + 70, ar.y + ar.r - 70);
      addRing(b.x, b.y, 120, '#ffb347', 0.4, 6); Sfx.sfx('warp');
    } else if (b.kind === 'shadow' && !b.phantomSpawned) {
      b.phantomSpawned = true;
      var kinds = ['tiger', 'fox', 'haetae', 'imoogi'];
      var k1 = kinds[(Math.random() * 4) | 0], k2 = kinds[(Math.random() * 4) | 0];
      spawnPhantom(k1, ar.x - 170, ar.y + 110, 0);
      spawnPhantom(k2, ar.x + 170, ar.y + 110, 1);
      addText(b.x, b.y - 80, '과거 수호자의 환영 소환!', '#ff7a59', 22, true);
      toast('⚠ 천년의 그림자 — 과거 수호자의 환영과 뒤집힌 탄막!', 3000);
    }
  }

  var dxp = p.x - b.x, dyp = p.y - b.y, dp = Math.hypot(dxp, dyp) || 1;
  b.face = dxp >= 0 ? 1 : -1;

  // 접촉 피해
  if (dp < b.r + p.r - 4) hurtPlayer(11 * b.dmgMul);

  if (b.state === 'idle') {
    // 결계 안에서 천천히 추격/거리 유지
    var want = 165;
    var spd = (b.phase >= 2 ? 78 : 52) * (1 + G.ng * 0.05);
    if (dp > want + 40) { b.x += dxp / dp * spd * dt; b.y += dyp / dp * spd * dt; }
    else if (dp < want - 50) { b.x -= dxp / dp * spd * dt; b.y -= dyp / dp * spd * dt; }
    // 결계 밖으로 못 나가게
    var cdx = b.x - ar.x, cdy = b.y - ar.y, cd = Math.hypot(cdx, cdy);
    if (cd > ar.r - 50) {
      var k = (ar.r - 50) / cd;
      b.x = ar.x + cdx * k; b.y = ar.y + cdy * k;
    }
    b.cd -= dt;
    if (b.cd <= 0) {
      var moves = movesFor(b.kind, b).filter(function (m) { return (m.minPhase || 1) <= b.phase; });
      // 가까운 거리 전용 기술(claw/pick) 우선 고려
      var nearMoves = moves.filter(function (m) { return m.pick && m.pick(b, dp); });
      var cand = nearMoves.length ? nearMoves : moves.filter(function (m) { return b.lastMoves.indexOf(m.id) < 0; });
      if (!cand.length) cand = moves;
      // pick 함수가 있는 기술은 조건을 만족할 때만
      var usable = cand.filter(function (m) { return !m.pick || m.pick(b, dp); });
      if (!usable.length) usable = moves.filter(function (m) { return !m.pick; });
      var mv = usable[(Math.random() * usable.length) | 0];
      b.lastMoves.push(mv.id); if (b.lastMoves.length > 2) b.lastMoves.shift();
      // 결계 밖으로 나가는 돌진류는 시작 전 위치 보정
      b.move = mv; b.state = 'tele';
      b.stateT = mv.tele * (b.phase >= 2 ? 0.88 : 1);
      b.data = {};
      if (mv.pre) mv.pre(b);
      Sfx.sfx('tele');
    }
  } else if (b.state === 'tele') {
    b.stateT -= dt;
    if (b.stateT <= 0) {
      b.state = 'act'; b.actT = b.move.act; b.actElapsed = 0;
      if (b.move.start) b.move.start(b);
    }
  } else if (b.state === 'act') {
    b.actT -= dt; b.actElapsed += dt;
    if (b.move.tick) b.move.tick(b, dt, b.actElapsed);
    if (b.actT <= 0) {
      b.state = 'idle';
      b.cd = (b.move.rest || 0.95) * (b.phase >= 2 ? 0.76 : 1) / (1 + 0.06 * G.ng);
      if (b.move && b.move.id === 'sweep') b.beam = null;
      b.move = null;
      // 결계 밖이면 복귀
      var cdx2 = b.x - ar.x, cdy2 = b.y - ar.y, cd2 = Math.hypot(cdx2, cdy2);
      if (cd2 > ar.r - 50) { var k2 = (ar.r - 50) / cd2; b.x = ar.x + cdx2 * k2; b.y = ar.y + cdy2 * k2; }
    }
  }
  // 보스 기절(봉인 파열) 중에는 상태 진행이 느려짐
  if (b.stunT > 0 && b.state === 'tele') b.stateT += dt * 0.95;
}
