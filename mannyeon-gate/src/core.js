/* 만년의 문 — 코어 (상태 · 월드 생성 · 충돌/슬라이딩 · 세이브/메타 · 입력) */
'use strict';

var G = {
  scene: 'title',        // title | intro | play | gate | ending
  modal: null,           // null | event | perk | menu | code | records
  era: 0, ng: 0, seed: 0, daily: false, rng: Math.random,
  t: 0, playTime: 0, hitStop: 0, timeScale: 1,
  weapon: 'dagger',
  relics: {}, perks: {},
  stats: null,
  usedEvents: [],
  kills: 0, gold: 0, deaths: 0, runStartTime: 0,
  world: null,
  player: null,
  enemies: [], ebullets: [], fbullets: [], swings: [], particles: [], texts: [],
  rings: [], pickups: [], telegraphs: [], zones: [], altars: [], npcs: [], chests: [],
  hiddenLights: [], boss: null, phantoms: [], ambient: [],
  camera: { x: 0, y: 0, zoom: 1, shake: 0, shakeT: 0 },
  input: { joyX: 0, joyY: 0, atkHeld: false, atkDown: false, dodgeReq: false, pulseReq: false, interactReq: false, capReq: false },
  equip: { weapon: null, armor: null, acc: null, talisman: null },
  inv: [], uidSeq: 1, companions: [], capCd: 0,
  keys: {},
  pendingPerks: 0, modalData: null,
  activeNpc: null, eventAltar: null,
  meta: null, save: null,
  flags: { god: false, noSpawn: false },
  waveBanner: 0
};

var WORLD_W = 2200, WORLD_H = 2200, WORLD_MARGIN = 64;
var SPAWN_PT = { x: 1100, y: 1840 };
var ARENA_PT = { x: 1100, y: 460, r: 260 };

var PROP_RADIUS = {
  dolmen: 38, icepine: 30, rock: 30, iceShard: 24, campfire: 0,
  sindansu: 42, blossom: 32, bronzeAltar: 34, pavilion: 56, stoneLantern: 20, lotus: 0,
  hanok: 62, jar: 28, haesigye: 28, pine: 28,
  container: 56, lamp: 16, factory: 58, railSign: 16,
  glassTower: 36, holoRing: 20, planter: 26
};

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, k) { return a + (b - a) * k; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function rand(a, b) { return a + Math.random() * (b - a); }
function randi(a, b) { return Math.floor(rand(a, b + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
function approachAngle(cur, target, k) { return cur + angDiff(target, cur) * Math.min(1, k); }

/* ------------------------------------------------ localStorage */
function lsGet(key, def) {
  try { var s = localStorage.getItem(key); return s ? JSON.parse(s) : def; } catch (e) { return def; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { }
}

function defaultMeta() {
  return { v: 1, unlocked: ['dagger'], endings: [], bestNg: 0, records: [], daily: { date: '', bestScore: 0, bestTime: 0 } };
}
function loadMeta() {
  var m = lsGet('mannyeon:meta', null) || defaultMeta();
  if (!m.unlocked || !m.unlocked.length) m.unlocked = ['dagger'];
  if (!m.endings) m.endings = [];
  if (!m.records) m.records = [];
  if (!m.daily) m.daily = { date: '', bestScore: 0, bestTime: 0 };
  G.meta = m;
  return m;
}
function saveMeta() { lsSet('mannyeon:meta', G.meta); }

function todayStr() {
  var d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function dailySeed() {
  var s = todayStr().replace(/-/g, '');
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* ------------------------------------------------ 상태 계산 */
function recalcStats() {
  var S = {
    baseHp: 100, atkMul: 1, speedMul: 1, crit: 0.05, critMul: 1.75, dodgeCdMul: 1, invulnBonus: 0,
    pulseR: 1, pulseDmg: 1, heavyMul: 1, gaugeMul: 1, xpMul: 1, goldMul: 1,
    leechPct: 0, leechFlat: 0, hitHeal: 0, dmgTakenMul: 1, pulseHeal: 0, blast: 0, stunAdd: 0,
    cloneEvery: 5, reflectMul: 1, boomMul: 1, boomHeal: 0, revivePct: 0.6, slowAura: 0,
    flags: {}, syn: []
  };
  var lvl = G.player ? G.player.lvl : 1;
  S.baseHp += (lvl - 1) * 8;
  function addFx(fx) {
    for (var k in fx) {
      if (k === 'goldMagnet') { S.flags.goldMagnet = true; continue; }
      if (k === 'revivePct') { S.revivePct += fx[k]; continue; }
      if (k === 'reflectMul') { S.reflectMul += fx[k]; continue; }
      if (k === 'cloneEvery') { S.cloneEvery += fx[k]; continue; }
      if (typeof S[k] === 'number') S[k] += fx[k];
    }
  }
  for (var id in G.relics) {
    if (!G.relics[id]) continue;
    var R = RELICS[id]; if (!R) continue;
    if (R.stats) addFx(R.stats);
    if (R.flag) S.flags[R.flag] = true;
  }
  for (var pid in G.perks) {
    var n = G.perks[pid]; if (!n) continue;
    var P = null; for (var i = 0; i < PERKS.length; i++) if (PERKS[i].id === pid) P = PERKS[i];
    if (P && P.fx) for (var c = 0; c < n; c++) addFx(P.fx);
  }
  for (var s = 0; s < SYNERGIES.length; s++) {
    var syn = SYNERGIES[s], have = 0;
    for (var j = 0; j < syn.need.length; j++) if (G.relics[syn.need[j]]) have++;
    if (have >= syn.count) {
      S.syn.push(syn.id);
      if (syn.fx) addFx(syn.fx);
    }
  }
  // 장비 4슬롯 + 세트 시너지
  S.sets = [];
  if (typeof EquipSys !== 'undefined' && EquipSys.applyStats) EquipSys.applyStats(S);
  if (S.cloneEvery < 2) S.cloneEvery = 2;
  G.stats = S;
  if (G.player) { G.player.maxHp = S.baseHp; if (G.player.hp > G.player.maxHp) G.player.hp = G.player.maxHp; }
  return S;
}

/* ------------------------------------------------ 월드 생성 */
function collideAt(x, y, r) {
  if (x < WORLD_MARGIN + r || x > WORLD_W - WORLD_MARGIN - r || y < WORLD_MARGIN + r || y > WORLD_H - WORLD_MARGIN - r) return true;
  var obs = G.world.obstacles;
  for (var i = 0; i < obs.length; i++) {
    var o = obs[i]; var dx = x - o.x, dy = y - o.y;
    var rr = o.r + r;
    if (dx * dx + dy * dy < rr * rr) return true;
  }
  return false;
}
function resolveOverlap(e) {
  var obs = G.world.obstacles;
  for (var pass = 0; pass < 2; pass++) {
    for (var i = 0; i < obs.length; i++) {
      var o = obs[i]; var dx = e.x - o.x, dy = e.y - o.y;
      var d = Math.hypot(dx, dy), rr = o.r + e.r;
      if (d < rr) {
        if (d < 0.001) { dx = 1; dy = 0; d = 1; }
        var push = rr - d + 0.5;
        e.x += dx / d * push; e.y += dy / d * push;
      }
    }
  }
  e.x = clamp(e.x, WORLD_MARGIN + e.r, WORLD_W - WORLD_MARGIN - e.r);
  e.y = clamp(e.y, WORLD_MARGIN + e.r, WORLD_H - WORLD_MARGIN - e.r);
}
function moveWithSlide(e, dx, dy) {
  if (!dx && !dy) return;
  var nx = e.x + dx, ny = e.y + dy;
  if (!collideAt(nx, ny, e.r)) { e.x = nx; e.y = ny; return; }
  if (!collideAt(e.x + dx, e.y, e.r)) { e.x += dx; return; }
  if (!collideAt(e.x, e.y + dy, e.r)) { e.y += dy; return; }
  resolveOverlap(e);
}
function inWater(world, x, y, pad) {
  for (var i = 0; i < world.waters.length; i++) {
    var w = world.waters[i];
    var dx = (x - w.x) / (w.rx + (pad || 0)), dy = (y - w.y) / (w.ry + (pad || 0));
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

function buildWorld(eraIdx, seed) {
  var era = ERAS[eraIdx];
  var rng = Art.rngFrom((seed + eraIdx * 7919 + 13) >>> 0);
  var world = {
    w: WORLD_W, h: WORLD_H, seed: (seed >>> 0),
    spawn: { x: SPAWN_PT.x, y: SPAWN_PT.y },
    arena: { x: ARENA_PT.x, y: ARENA_PT.y, r: ARENA_PT.r },
    altarPos: [], obstacles: [], props: [], waters: [], terrain: null, rng: rng
  };
  // 제단 2곳 (좌우 측면) — 판마다 약간씩 위치가 바뀐다
  world.altarPos = [
    { x: clamp(440 + (rng() - 0.5) * 160, 300, 620), y: clamp(1240 + (rng() - 0.5) * 200, 980, 1500) },
    { x: clamp(1760 + (rng() - 0.5) * 160, 1580, 1900), y: clamp(1200 + (rng() - 0.5) * 200, 960, 1480) }
  ];
  // 물가 (모서리 연못)
  world.waters = [
    { x: 240 + rng() * 60, y: 250 + rng() * 60, rx: 200, ry: 140, rot: 0.2 },
    { x: 1960 - rng() * 60, y: 1980 - rng() * 60, rx: 220, ry: 150, rot: -0.15 }
  ];
  if (eraIdx === 0 || eraIdx === 5) world.waters.push({ x: 200, y: 1980, rx: 160, ry: 120, rot: 0.1 });

  // key locations for spacing checks
  var keepClear = [
    { x: world.spawn.x, y: world.spawn.y, r: 240 },
    { x: world.arena.x, y: world.arena.y, r: 330 },
    { x: world.altarPos[0].x, y: world.altarPos[0].y, r: 130 },
    { x: world.altarPos[1].x, y: world.altarPos[1].y, r: 130 }
  ];
  // NPC 자리도 비워 둔다
  era.npcs.forEach(function (n) { keepClear.push({ x: world.spawn.x + n.dx, y: world.spawn.y + n.dy, r: 90 }); });

  function okSpot(x, y, r, extraClear) {
    if (x < 150 || x > WORLD_W - 150 || y < 150 || y > WORLD_H - 150) return false;
    if (inWater(world, x, y, r + 30)) return false;
    for (var i = 0; i < keepClear.length; i++) {
      if (dist(x, y, keepClear[i].x, keepClear[i].y) < keepClear[i].r + r) return false;
    }
    for (var j = 0; j < world.props.length; j++) {
      if (dist(x, y, world.props[j].x, world.props[j].y) < 120 + r * (extraClear || 0)) return false;
    }
    return true;
  }

  var targetProps = 46;
  var tries = 0;
  while (world.props.length < targetProps && tries < 3000) {
    tries++;
    var type = era.props[(rng() * era.props.length) | 0];
    var r = PROP_RADIUS[type] || 28;
    var x = 150 + rng() * (WORLD_W - 300), y = 150 + rng() * (WORLD_H - 300);
    if (!okSpot(x, y, r, 0.3)) continue;
    var prop = { type: type, x: x, y: y, r: r, seed: rng() };
    world.props.push(prop);
    if (r > 0) world.obstacles.push({ x: x, y: y - 8, r: r });
  }
  // 통로 보장: 스폰↔제단↔결계 직선 경로에서 걸리는 장애물 제거
  function clearCorridor(ax, ay, bx, by, halfW) {
    for (var i = world.obstacles.length - 1; i >= 0; i--) {
      var o = world.obstacles[i];
      var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
      var u = clamp(((o.x - ax) * dx + (o.y - ay) * dy) / L, 0, 1);
      var px = ax + dx * u, py = ay + dy * u;
      if (dist(o.x, o.y, px, py) < halfW + o.r) {
        world.obstacles.splice(i, 1);
        for (var k = world.props.length - 1; k >= 0; k--) {
          if (world.props[k].r > 0 && dist(world.props[k].x, world.props[k].y - 8, o.x, o.y) < 1.5) { world.props.splice(k, 1); break; }
        }
      }
    }
  }
  clearCorridor(world.spawn.x, world.spawn.y, world.arena.x, world.arena.y, 46);
  clearCorridor(world.spawn.x, world.spawn.y, world.altarPos[0].x, world.altarPos[0].y, 40);
  clearCorridor(world.spawn.x, world.spawn.y, world.altarPos[1].x, world.altarPos[1].y, 40);
  clearCorridor(world.altarPos[0].x, world.altarPos[0].y, world.arena.x, world.arena.y, 40);
  clearCorridor(world.altarPos[1].x, world.altarPos[1].y, world.arena.x, world.arena.y, 40);

  // 파괴 소품(항아리) — 길목 곳곳에. 공격·봉인 파열로 깨면 골드·회복·게이지
  world.breakables = [];
  var bTries = 0;
  while (world.breakables.length < 12 && bTries < 800) {
    bTries++;
    var bx = 160 + rng() * (WORLD_W - 320), by = 160 + rng() * (WORLD_H - 320);
    if (inWater(world, bx, by, 10)) continue;
    var hitObs = false;
    for (var oI = 0; oI < world.obstacles.length; oI++) { if (dist(bx, by, world.obstacles[oI].x, world.obstacles[oI].y) < world.obstacles[oI].r + 22) { hitObs = true; break; } }
    if (hitObs) continue;
    if (dist(bx, by, world.spawn.x, world.spawn.y) < 110) continue;
    var dup = false;
    for (var bI = 0; bI < world.breakables.length; bI++) if (dist(bx, by, world.breakables[bI].x, world.breakables[bI].y) < 110) dup = true;
    if (dup) continue;
    world.breakables.push({ type: 'pot', x: bx, y: by, hp: 1, dead: false, seed: rng() });
  }
  world.terrain = Art.buildTerrain(era, world, rng);
  return world;
}

/* ------------------------------------------------ 시대 세팅 */
function setupEra(eraIdx, opts) {
  opts = opts || {};
  var era = ERAS[eraIdx];
  G.era = eraIdx;
  G.world = buildWorld(eraIdx, G.seed);
  var world = G.world;

  G.enemies = []; G.ebullets = []; G.fbullets = []; G.swings = []; G.texts = [];
  G.rings = []; G.pickups = []; G.telegraphs = []; G.zones = []; G.phantoms = [];
  G.particles = []; G.boss = null; G.activeNpc = null; G.eventAltar = null;

  // 제단
  G.altars = world.altarPos.map(function (ap, i) {
    return { x: ap.x, y: ap.y, idx: i, done: false, revealed: false, t: 0 };
  });
  if (opts.altarsDone) { for (var i = 0; i < opts.altarsDone && i < G.altars.length; i++) G.altars[i].done = true; }

  // NPC
  G.npcs = era.npcs.map(function (n, i) {
    return { x: world.spawn.x + n.dx, y: world.spawn.y + n.dy, name: n.name, kind: n.kind, color: n.color, lines: n.lines, lineIdx: 0, showT: 0, seed: i * 1.7 + 0.3 };
  });

  // 상자: 무기 상자 1 + 보물 상자 1
  G.chests = [];
  var chestTries = 0;
  var locked = WEAPON_ORDER.filter(function (id) { return G.meta.unlocked.indexOf(id) < 0; });
  var chestTypes = [locked.length ? 'weapon' : 'treasure', 'treasure'];
  for (var ct = 0; ct < chestTypes.length; ct++) {
    for (var tr = 0; tr < 400; tr++) {
      var cx = 260 + Math.random() * (WORLD_W - 520), cy = 260 + Math.random() * (WORLD_H - 520);
      if (dist(cx, cy, world.spawn.x, world.spawn.y) < 380) continue;
      if (dist(cx, cy, world.arena.x, world.arena.y) < 360) continue;
      if (inWater(world, cx, cy, 40) || collideAt(cx, cy, 26)) continue;
      var nearOther = false;
      for (var q = 0; q < G.chests.length; q++) if (dist(cx, cy, G.chests[q].x, G.chests[q].y) < 300) nearOther = true;
      if (nearOther) continue;
      G.chests.push({ x: cx, y: cy, type: chestTypes[ct], opened: false, t: 0, weapon: ct === 0 && locked.length ? locked[eraIdx % locked.length] : null });
      break;
    }
  }

  // 숨은 빛기둥 4개 (봉인 파열로 드러남)
  G.hiddenLights = [];
  for (var hl = 0; hl < 4; hl++) {
    for (var ht = 0; ht < 200; ht++) {
      var hx = 240 + Math.random() * (WORLD_W - 480), hy = 240 + Math.random() * (WORLD_H - 480);
      if (collideAt(hx, hy, 24) || inWater(world, hx, hy, 20)) continue;
      if (dist(hx, hy, world.arena.x, world.arena.y) < 320) continue;
      G.hiddenLights.push({ x: hx, y: hy, revealed: false, taken: false });
      break;
    }
  }

  // 몬스터 초기 배치
  var count = 12 + G.ng * 2;
  for (var m = 0; m < count; m++) spawnRandomEnemy(true);

  // 플레이어
  if (opts.player) {
    G.player = opts.player; G.player.maxHp = G.stats.baseHp;
  } else if (!G.player || opts.resetPlayer) {
    var hp0 = G.stats ? G.stats.baseHp : 100;
    G.player = {
      x: world.spawn.x, y: world.spawn.y, r: 13, hp: hp0, maxHp: hp0,
      lvl: 1, xp: 0, xpNext: 24, gauge: 0, face: -Math.PI / 2,
      moving: false, atkCd: 0, combo: 0, comboT: 0, atkCount: 0,
      dodgeT: 0, dodgeCd: 0, dodgeDir: 0, invuln: 1.5, hitT: 0,
      ghosts: [], reviveUsed: false, stuckT: 0, pulseAnim: 0
    };
  }
  G.player.x = clamp(G.player.x, WORLD_MARGIN + 20, WORLD_W - WORLD_MARGIN - 20);
  G.player.y = clamp(G.player.y, WORLD_MARGIN + 20, WORLD_H - WORLD_MARGIN - 20);
  G.player.maxHp = G.stats.baseHp;

  initAmbient(eraIdx);
  G.camera.x = G.player.x - G.vw / 2 / G.camera.zoom;
  G.camera.y = G.player.y - G.vh / 2 / G.camera.zoom;
  G.camera.shake = 0; G.camera.shakeT = 0;
}

function spawnRandomEnemy(initial) {
  var era = ERAS[G.era], p = G.player;
  var world = G.world;
  for (var tr = 0; tr < 60; tr++) {
    var x, y;
    if (initial) { x = 200 + Math.random() * (WORLD_W - 400); y = 200 + Math.random() * (WORLD_H - 400); }
    else {
      var a = Math.random() * Math.PI * 2, d = rand(520, 700);
      x = clamp(p.x + Math.cos(a) * d, 180, WORLD_W - 180);
      y = clamp(p.y + Math.sin(a) * d, 180, WORLD_H - 180);
    }
    if (collideAt(x, y, 20) || inWater(world, x, y, 20)) continue;
    if (initial) {
      if (dist(x, y, world.spawn.x, world.spawn.y) < 420) continue;
      if (dist(x, y, world.arena.x, world.arena.y) < 340) continue;
      if (dist(x, y, G.altars[0].x, G.altars[0].y) < 200) continue;
      if (dist(x, y, G.altars[1].x, G.altars[1].y) < 200) continue;
    } else {
      if (dist(x, y, world.spawn.x, world.spawn.y) < 320) continue;
      if (dist(x, y, world.arena.x, world.arena.y) < world.arena.r + 60) continue;
    }
    var def = era.mobs[(Math.random() * era.mobs.length) | 0];
    var partyN = (G.companions && G.companions.length) ? G.companions.length : 0;
    var hpMul = Math.pow(1.3, G.ng) * (1 + 0.16 * partyN);
    var e = {
      x: x, y: y, r: def.r, kind: def.kind, name: def.name, ai: def.ai,
      hp: Math.round(def.hp * hpMul), maxHp: Math.round(def.hp * hpMul),
      speed: def.speed * (1 + G.ng * 0.06), dmg: Math.round(def.dmg * Math.pow(1.18, G.ng)), xp: def.xp,
      color: mobColor(def.kind), seed: Math.random(), face: Math.random() * 6.28,
      hitT: 0, stunT: 0, windT: 0, aimA: 0, atkT: rand(0.5, 1.6), kx: 0, ky: 0, aggroT: 0, aggro: false,
      wt: 0, wa: Math.random() * 6.28, dead: false, isEnemy: true, boss: false
    };
    G.enemies.push(e);
    return e;
  }
  return null;
}

function mobColor(kind) {
  switch (kind) {
    case 'wolf': return '#9fb8cc'; case 'crow': return '#5f6f8f'; case 'ice': return '#9fdcf2';
    case 'foxfire': return '#ff9f5c'; case 'bear': return '#8a7a6a'; case 'ghost': return '#d8d4f0';
    case 'dokkaebi': return '#f08a5c'; case 'willowisp': return '#9fd8ff'; case 'ink': return '#5a4f6a';
    case 'statue': return '#b0a898'; case 'robot': return '#8fa3b5'; case 'alley': return '#7d6a8d';
    case 'shadow': return '#4b5170'; case 'golem': return '#5fb9c9'; case 'rivwolf': return '#7f9fd8';
    default: return '#9fb8cc';
  }
}

/* ------------------------------------------------ 입력 */
function getMoveVec() {
  var x = 0, y = 0, k = G.keys;
  if (k['ArrowLeft'] || k['KeyA']) x -= 1;
  if (k['ArrowRight'] || k['KeyD']) x += 1;
  if (k['ArrowUp'] || k['KeyW']) y -= 1;
  if (k['ArrowDown'] || k['KeyS']) y += 1;
  x += G.input.joyX; y += G.input.joyY;
  var l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  return { x: x, y: y, len: Math.min(1, l) };
}

function clearInputs() {
  G.input.atkHeld = false; G.input.atkDown = false; G.input.dodgeReq = false;
  G.input.pulseReq = false; G.input.interactReq = false; G.input.capReq = false; G.input.joyX = 0; G.input.joyY = 0;
  G.keys = {};
}

/* ------------------------------------------------ 세이브 */
function buildSaveObj() {
  var p = G.player;
  return {
    v: 1, seed: G.seed, era: G.era, ng: G.ng, daily: G.daily, weapon: G.weapon,
    lvl: p.lvl, xp: p.xp, xpNext: p.xpNext, hp: Math.round(p.hp), gauge: Math.round(p.gauge),
    relics: Object.keys(G.relics), perks: G.perks, kills: G.kills, gold: G.gold, deaths: G.deaths,
    playTime: Math.round(G.playTime), reviveUsed: !!p.reviveUsed,
    altarsDone: G.altars.filter(function (a) { return a.done; }).length,
    usedEvents: G.usedEvents.slice(),
    equip: { weapon: G.equip.weapon, armor: G.equip.armor, acc: G.equip.acc, talisman: G.equip.talisman },
    inv: G.inv.slice(), uidSeq: G.uidSeq || 1,
    companions: (typeof CompanionSystem !== 'undefined') ? CompanionSystem.exportState() : [],
    ts: Date.now()
  };
}
function saveRun() {
  if (G.scene !== 'play' && G.scene !== 'intro') return;
  if (!G.player || !G.world) return;
  G.save = buildSaveObj();
  lsSet('mannyeon:save', G.save);
}
function clearSave() { G.save = null; try { localStorage.removeItem('mannyeon:save'); } catch (e) { } }
function loadSave() {
  var s = lsGet('mannyeon:save', null);
  if (!s || s.v !== 1 || typeof s.era !== 'number' || s.era < 0 || s.era > 5) return null;
  return s;
}

function b64enc(str) {
  var bytes = new TextEncoder().encode(str), bin = '';
  for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function b64dec(b64) {
  var bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function exportSaveCode() {
  var payload = {
    kind: 'GATE10K', v: 1,
    meta: { unlocked: G.meta.unlocked, endings: G.meta.endings, bestNg: G.meta.bestNg, records: G.meta.records.slice(-10) },
    save: (G.scene === 'play' || G.scene === 'intro' || G.scene === 'gate') && G.player ? buildSaveObj() : null
  };
  return 'GATE10K.' + b64enc(JSON.stringify(payload));
}
function importSaveCode(code) {
  code = (code || '').trim();
  if (code.indexOf('GATE10K.') !== 0) return { ok: false, msg: 'GATE10K. 로 시작하는 코드를 붙여넣어 주세요.' };
  var payload;
  try { payload = JSON.parse(b64dec(code.slice(8))); } catch (e) { return { ok: false, msg: '코드를 읽지 못했어요. 잘리지 않았는지 확인해 주세요.' }; }
  if (!payload || payload.kind !== 'GATE10K' || payload.v !== 1) return { ok: false, msg: '이 게임의 저장 코드가 아니에요.' };
  if (payload.meta) {
    if (Array.isArray(payload.meta.unlocked)) {
      payload.meta.unlocked.forEach(function (w) { if (WEAPONS[w] && G.meta.unlocked.indexOf(w) < 0) G.meta.unlocked.push(w); });
    }
    if (Array.isArray(payload.meta.endings)) payload.meta.endings.forEach(function (e) { if (G.meta.endings.indexOf(e) < 0) G.meta.endings.push(e); });
    if (typeof payload.meta.bestNg === 'number') G.meta.bestNg = Math.max(G.meta.bestNg, payload.meta.bestNg);
    if (Array.isArray(payload.meta.records)) {
      payload.meta.records.forEach(function (r) { if (r && r.grade) G.meta.records.push(r); });
      if (G.meta.records.length > 30) G.meta.records = G.meta.records.slice(-30);
    }
    saveMeta();
  }
  if (payload.save && typeof payload.save.era === 'number') {
    var s = payload.save;
    s.v = 1;
    lsSet('mannyeon:save', s);
    return { ok: true, msg: '저장 코드를 불러왔어요. ' + ERAS[s.era].gateLabel + ' 「' + ERAS[s.era].name + '」에서 이어서 시작합니다.', hasSave: true, save: s };
  }
  return { ok: true, msg: '기록과 해금을 불러왔어요.', hasSave: false, save: null };
}
