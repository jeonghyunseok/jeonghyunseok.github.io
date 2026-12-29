/* 재의 주파수 (ASHFALL · 129.4 MHz) v4 — Ashfall: infinite open-world apocalyptic RPG loop
 * zone-scaled world · procedural survivor towns & fast travel · gear/crafting/refining · bunkers/towers/factories · 기지·파견·지명수배·회수 테이프·기상 재해·도전과제 · 4대 세력/4종 엔딩 */
(function () {
  'use strict';
  const EVS = window.EVS, EVW = window.EVW, EVA = window.EVA, ST = window.EVSTORY, CODEX = window.EVCODEX, V5 = window.EVV5;
  const G = EVS.G, SPECIES = EVS.SPECIES, EL = EVS.EL, EL_ORDER = EVS.EL_ORDER;
  const T = 16, CS = 16, CPX = CS * T, STEP = 1 / 60;
  const SPAWN_X = 8 * T + 8, SPAWN_Y = 8 * T + 11;
  const MAX_ROSTER = 120, MAX_PARTY = 6, DAY_LEN = 150;
  const LOAD_R = 2, WILD_R = 1;
  const $ = id => document.getElementById(id);

  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randInt(a, b) { return Math.floor(rand(a, b + 1)); }
  function smooth(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function fmt(n) {
    n = Math.round(n);
    if (n < 10000) return String(n);
    if (n < 1000000) { const k = n / 1000; return (k >= 100 ? Math.floor(k) : Math.floor(k * 10) / 10) + 'k'; }
    const m = n / 1000000; return (m >= 100 ? Math.floor(m) : Math.floor(m * 10) / 10) + 'M';
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { } }
  function jget(k) { try { return JSON.parse(lsGet(k) || 'null'); } catch (e) { return null; } }

  // ------------------------------------------------------------------ world seed & boot order
  const K = { world: 'ev3_world', pos: 'ev3_pos', stats: 'ev3_stats', party: 'ev3_party', dex: 'ev3_dex', chunks: 'ev3_chunks', bounty: 'ev3_bounty', opts: 'ev3_opts', story: 'ev3_story', towns: 'ev3_towns', base: 'ev3_base', dispatch: 'ev3_dispatch', tapes: 'ev3_tapes', ach: 'ev3_ach', bountyboss: 'ev3_bounty_boss' };
  const savedWorld = jget(K.world) || {};
  const WORLD_SEED = (typeof savedWorld.seed === 'number' && savedWorld.seed) ? savedWorld.seed : 20261228;
  EVW.init(WORLD_SEED);

  // ------------------------------------------------------------------ canvas & view
  const canvas = $('game'), ctx = canvas.getContext('2d');
  let VW = 220, VH = 460, ZOOM = 1.9, cssScale = 1.9;
  const lightCanvas = document.createElement('canvas'), lctx = lightCanvas.getContext('2d');

  function resize() {
    const w = Math.max(200, window.innerWidth), h = Math.max(200, window.innerHeight);
    ZOOM = w < h ? w / 204 : h / 366;
    ZOOM = Math.max(1.1, Math.min(4.2, ZOOM));
    VW = Math.ceil(w / ZOOM); VH = Math.ceil(h / ZOOM);
    canvas.width = VW; canvas.height = VH;
    ctx.imageSmoothingEnabled = false;
    lightCanvas.width = VW; lightCanvas.height = VH;
    cssScale = w / VW;
    positionIdleJoy();
  }

  // ------------------------------------------------------------------ state
  const state = {
    started: false, titleT: 0, realT: 0,
    timeOfDay: 0.16, shake: 0, hitstop: 0, flash: 0, hurtFlash: 0,
    shopOpen: false, mapOpen: false, partyOpen: false, bountyOpen: false, storyOpen: false,
    dialogOpen: false, endingOpen: false,
    bubble: null, fishCd: 0, saveAcc: 0, optsAcc: 0, mmT: 0, hudAcc: 0, echoAcc: 0,
    bless: 0, maxDist: 0, riftClears: 0, riftNext: 34, riftBusy: null, fused: 0,
    rifts: {}, shrines: {}, shrineSeen: {}, chests: {}, altars: {}, visited: {}, visitedArr: [], visitedDirty: false,
    bushes: {}, bushT: 0,
    bounties: [], bountyTier: 1,
    party: { roster: [], active: [], seq: 1, unlocked: V5.PARTY_DEFAULT_UNLOCK, form: 'charge' },
    v5: { partyTab: 'active', menuOpen: false, menuTab: 'base', evoPick: null, fuA: null, fuB: null },
    res: { gauge: 0, combo: 0, overT: 0, count: 0, combatT: 0, bestCombo: 0 },
    waves: [],
    dex: { sp: {}, ar: {}, rr: {}, seeds: {}, seedCount: 0, caught: 0 },
    story: { stage: 0, beats: {}, echoes: {}, unread: {}, choice: null },
    storyQueue: [], beatPlaying: null,
    wilds: [], npcs: [], pickups: [], particles: [], floaters: [], projectiles: [], thrown: [],
    rings: [], beams: [], shrineFx: [], trail: [],
    pcx: 0, pcy: 0, pcxInit: false, loadQueue: [],
    toastQ: [], toastCur: null, toastT: 0,
    armFuse: null, fuseUID: null,
    mapView: { cx: 0.5, cy: 0.5, zoom: 1 },
    optsStarted: false, _muted: false,
    wildSeq: 1,
    // v3 systems
    towns: {}, townShop: {}, townRep: {}, radioLog: {}, townDirty: false,
    forgeOpen: false, forgeMode: 'field', forgeTown: null, townOpen: false, townCur: null,
    maxZone: 0, maxRep: 0, craftCount: 0, equipCount: 0,
    bunkers: {}, towers: {}, factories: {}, encounters: {}, townAcc: 0, boardTown: null,
    // v4 systems (all persisted under new ev3_* keys with defaults for old saves)
    base: { fac: {}, faction: { shelter: 0, steel: 0, silence: 0, tower: 0 }, enhCount: 0, rerollCount: 0, baseCount: 0 },
    dispatch: { seq: 1, items: [], doneCount: 0 },
    tapes: {}, tapesUnread: {},
    ach: { done: {}, claimed: {} },
    bountyBoss: {},
    huntTrack: null, huntTab: 'boss', storyTab: 'timeline',
    env: { cur: null, tLeft: 0, nextIn: 18, acc: 0 },
    baseOpen: false, dispatchOpen: false, huntOpen: false, confirmOpen: false, codexOpen: false,
    saveOpen: false, saveMode: 'export',
    hasSave: false, dispAcc: 0, regenAcc: 0
  };
  const player = state.player = {
    x: SPAWN_X, y: SPAWN_Y, dir: 0, hp: 4, maxHp: 4, baseHp: 4, coins: 0, orbs: 5, orbs2: 0, orbs3: 0, orbTier: 0,
    scrap: 0, batt: 0, core: 0, medkits: 1, gear: { weapon: null, armor: null, chip: null }, inv: [], sword: 1,
    stamina: 3, staminaDelay: 0, iframes: 0, attackT: -1, attackCd: 0, attackDir: 0, attackId: 0,
    hitSet: null, slashEl: null, dashT: 0, dashDX: 0, dashDY: 0, dashCd: 0, walkT: 0, moving: false,
    stepT: 0, dead: 0, kbx: 0, kby: 0, kbt: 0, trail: [], lastTx: -999, lastTy: -999,
    shieldT: 0
  };
  const cam = { x: player.x, y: player.y };
  let followers = [];

  // ------------------------------------------------------------------ pricing / progression
  function swordCost() { return Math.round(10 * Math.pow(player.sword, 1.42)); }
  function heartCost() { return Math.round(15 * Math.pow(player.baseHp - 3, 1.35)); }
  const ORB_COST = 3;
  function swordDmg() {
    let d = Math.max(1, Math.round(player.sword * Math.pow(1.1, state.bless))) + gearStats().atk;
    const ri = resonanceInfo();
    if (ri.single && ri.single.el === swordElement()) d *= (1 + ri.single.pct);
    if (ri.over) d *= V5.RES.over.dmg;
    if (state.res.overT > 0) d *= V5.RES.overDmg;
    if (state.party.form === 'charge') d *= 1.08;
    return Math.max(1, Math.round(d));
  }
  function dropMult() { return Math.pow(1.1, state.bless) * (1 + gearStats().drop / 100) * (1 + facLv('antenna') * 0.03); }
  function levelOf(exp) { return 1 + Math.max(0, Math.floor((Math.sqrt(64 + 8 * exp) - 8) / 4)); }
  function expForLevel(L) { const n = L - 1; return 2 * n * n + 8 * n; }
  function compDmg(lvl) { return Math.max(1, Math.round((1 + Math.floor(lvl * 0.55)) * Math.pow(1.1, state.bless) * (1 + facLv('generator') * 0.05))); }
  function bladeColor() {
    const s = player.sword;
    if (s >= 25) return '#ff9ae0';
    if (s >= 18) return '#ff8a6a';
    if (s >= 12) return '#c890ff';
    if (s >= 8) return '#7fd4ff';
    if (s >= 5) return '#8ff0b0';
    if (s >= 3) return '#ffe27a';
    return '#dfe8f2';
  }

  // ================================================================== v3 systems: zone tier / gear / craft / towns
  const RAR_KO = EVS.RAR_KO, RAR_COL = EVS.RAR_COL;
  const RAR_CSS = ['#e0d8c8', '#6fb6ff', '#c890ff', '#ffd84a', '#ff8ad0'];
  const SLOT_KEYS = ['weapon', 'armor', 'chip'];
  const SLOT_KO = ['무기', '방어구', '코어칩'];
  const GEAR_NAMES = [
    ['쇠파이프', '녹슨 마체테', '전동 톱날', '플라즈마 커터', '균열 대검'],
    ['방탄 조끼', '철판 갑옷', '방호 슈트', '오염 차단복', '균열 외골격'],
    ['신호칩', '전리품 칩', '포획 모듈', '정밀 조준칩', '오염 코어']
  ];
  const RAR_PRE = ['낡은', '단단한', '정밀한', '고대의', '오메가'];
  const ORB_NAME = ['기본', '강화', '고위험'];
  const ORB_MULT = [1, 1.35, 1.85];
  let gearSeq = 1;

  function zoneAtWorld(x, y) { return EVW.zoneAtTile(Math.floor(x / T), Math.floor(y / T)); }
  function rarColCss(r) { return RAR_CSS[clamp(r | 0, 0, 4)]; }

  // ================================================================== v3.1 safe zones (every survivor town)
  // The origin shelter (0,0) and every procedurally generated town own a circular safe zone
  // (radius 196px — fully covers the 256px town chunk plus a small apron). Inside it: no hostile
  // spawns, enemies/bosses/projectiles are stopped or pushed back at the boundary, and no
  // damage can ever reach the player.
  const TOWN_SAFE_R = EVW.TOWN_SAFE_PX || 196;
  const PORTRAIT_ART = {
    roan: 'assets/portrait-roan.webp', miru: 'assets/portrait-miru.webp', vern: 'assets/portrait-vern.webp',
    arin: 'assets/portrait-arin.webp', hero: 'assets/portrait-hero.webp', survivor: 'assets/portrait-trader.webp'
  };
  function townIdentityAtChunk(cx, cy) {
    if (cx === 0 && cy === 0) return { id: '0,0', cx: 0, cy: 0, name: '0호 피난소', origin: true, zone: 0 };
    return EVW.townAtChunk(cx, cy);
  }
  function safeTownAt(x, y) {
    const tcx = Math.floor(x / CPX), tcy = Math.floor(y / CPX);
    let best = null, bd = TOWN_SAFE_R;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cx = tcx + dx, cy = tcy + dy;
      const town = townIdentityAtChunk(cx, cy);
      if (!town) continue;
      const mx = cx * CPX + 8 * T + 8, my = cy * CPX + 8 * T + 8;
      const d = Math.hypot(x - mx, y - my);
      if (d < bd) { bd = d; best = { town: town, cx: cx, cy: cy, x: mx, y: my, dist: d }; }
    }
    return best;
  }
  function isSafePos(x, y) { return !!safeTownAt(x, y); }
  function playerInSafeZone() { return player.dead <= 0 && isSafePos(player.x, player.y); }
  function pushOutOfSafe(w) {
    const s = safeTownAt(w.x, w.y);
    if (!s) return false;
    let ang = Math.atan2(w.y - s.y, w.x - s.x);
    if (!isFinite(ang)) ang = Math.PI;
    const R = TOWN_SAFE_R + (w.boss ? 26 : 12);
    for (let k = 0; k < 8; k++) {
      const a = ang + (k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.55);
      const nx = s.x + Math.cos(a) * R, ny = s.y + Math.sin(a) * R;
      if (w.boss || freeAt(nx, ny, 5)) { w.x = nx; w.y = ny; return true; }
    }
    w.x = s.x + Math.cos(ang) * R; w.y = s.y + Math.sin(ang) * R;
    return true;
  }

  // ---------------- gear
  function gearName(slot, tier, rar) {
    const band = tier <= 2 ? 0 : tier <= 4 ? 1 : tier <= 6 ? 2 : tier <= 8 ? 3 : 4;
    return RAR_PRE[rar] + ' ' + GEAR_NAMES[slot][band];
  }
  const GEAR_SETS = [
    { ko: '고철', col: '#c9a48a' },
    { ko: '신호', col: '#8ff0c8' },
    { ko: '균열', col: '#c890ff' },
    { ko: '동결', col: '#9fd0ff' }
  ];
  function makeGear(slot, tier, rar) {
    slot = slot | 0; tier = Math.max(1, tier | 0); rar = clamp(rar | 0, 0, 4);
    const g = { id: gearSeq++, s: slot, r: rar, t: tier, n: gearName(slot, tier, rar), set: Math.floor(Math.random() * 4), enh: 0, atk: 0, def: 0, hp: 0, catch: 0, drop: 0, crit: 0 };
    if (slot === 0) g.atk = 1 + Math.round(tier * 1.5) + rar * 2 + randInt(0, 1);
    else if (slot === 1) { g.def = 2 + Math.round(tier * 1.2) + rar * 2; g.hp = 1 + Math.round(tier * 0.6) + rar; }
    else { g.catch = 3 + tier * 1.5 + rar * 2.5; g.drop = 2 + tier * 1.2 + rar * 2; g.crit = rar * 1.5; }
    return g;
  }
  function normGear(g) {
    if (!g || typeof g !== 'object') return null;
    const slot = clamp(g.s | 0, 0, 2), rar = clamp(g.r | 0, 0, 4), tier = clamp(g.t | 0, 1, 20);
    const id = (g.id | 0) || (gearSeq++);
    if (id >= gearSeq) gearSeq = id + 1;
    return {
      id: id, s: slot, r: rar, t: tier, n: String(g.n || gearName(slot, tier, rar)).slice(0, 30),
      set: g.set != null ? clamp(g.set | 0, 0, 3) : ((id + tier) % 4), enh: clamp(g.enh | 0, 0, 10),
      atk: Math.max(0, g.atk | 0), def: Math.max(0, g.def | 0), hp: Math.max(0, g.hp | 0),
      catch: Math.max(0, +g.catch || 0), drop: Math.max(0, +g.drop || 0), crit: Math.max(0, +g.crit || 0)
    };
  }
  function gearEff(g) {
    const m = 1 + 0.12 * (g.enh || 0);
    return { atk: Math.round((g.atk || 0) * m), def: Math.round((g.def || 0) * m), hp: Math.round((g.hp || 0) * m), catch: (g.catch || 0) * m, drop: (g.drop || 0) * m, crit: (g.crit || 0) * m };
  }
  function equippedSetCounts() {
    const c = [0, 0, 0, 0];
    for (const k of SLOT_KEYS) { const g = player.gear[k]; if (g) c[clamp(g.set | 0, 0, 3)]++; }
    return c;
  }
  // v4 세트 효과 — 같은 계열 2셋 / 3셋 장착 시 실제 수치 반영
  function setBonus() {
    const c = equippedSetCounts();
    const b = { atkPct: 0, hpPct: 0, catchPct: 0, dropPct: 0, critPct: 0, dmgReduce: 0, active: [] };
    if (c[0] >= 2) { b.atkPct += 15; b.active.push('고철 2: 공격 +15%'); }
    if (c[0] >= 3) { b.dmgReduce += 10; b.active.push('고철 3: 피해 -10%'); }
    if (c[1] >= 2) { b.catchPct += 12; b.active.push('신호 2: 포획 +12%'); }
    if (c[1] >= 3) { b.dropPct += 15; b.active.push('신호 3: 드랍 +15%'); }
    if (c[2] >= 2) { b.atkPct += 10; b.critPct += 8; b.active.push('균열 2: 공격 +10% · 치명 +8%'); }
    if (c[2] >= 3) { b.atkPct += 10; b.active.push('균열 3: 공격 +20%'); }
    if (c[3] >= 2) { b.dmgReduce += 12; b.active.push('동결 2: 피해 -12%'); }
    if (c[3] >= 3) { b.hpPct += 20; b.active.push('동결 3: 체력 +20%'); }
    return b;
  }
  function gearStats() {
    const out = { atk: 0, def: 0, hp: 0, catch: 0, drop: 0, crit: 0 };
    for (const k of SLOT_KEYS) {
      const g = player.gear[k]; if (!g) continue;
      const e = gearEff(g);
      out.atk += e.atk; out.def += e.def; out.hp += e.hp; out.catch += e.catch; out.drop += e.drop; out.crit += e.crit;
    }
    const sb = setBonus();
    out.atk += Math.round(out.atk * sb.atkPct / 100);
    out.hp += Math.round(out.hp * sb.hpPct / 100);
    out.catch += sb.catchPct; out.drop += sb.dropPct; out.crit += sb.critPct;
    return out;
  }
  function applyGearHp() {
    const g = gearStats();
    player.maxHp = player.baseHp + g.hp + facHpBonus();
    if (player.hp > player.maxHp) player.hp = player.maxHp;
    if (player.hp < 1) player.hp = 1;
  }
  function gearPower(g) { const e = gearEff(g); return e.atk + e.def * 0.7 + e.hp * 0.8 + e.catch * 0.3 + e.drop * 0.3; }
  function gearStatLine(g) {
    const e = gearEff(g);
    const p = [];
    if (e.atk) p.push('공격 +' + e.atk);
    if (e.def) p.push('방어 +' + e.def);
    if (e.hp) p.push('체력 +' + e.hp);
    if (e.catch) p.push('포획 +' + Math.round(e.catch) + '%');
    if (e.drop) p.push('드랍 +' + Math.round(e.drop) + '%');
    if (e.crit) p.push('치명 +' + Math.round(e.crit) + '%');
    return p.join(' · ');
  }
  function rarWeighted(z, bonus) {
    const b = bonus || 0;
    const w = [
      Math.max(0.08, 0.62 - z * 0.085),
      0.24 + z * 0.012,
      0.09 + z * 0.030 + b,
      0.035 + z * 0.026 + b * 0.6,
      0.012 + z * 0.012 + b * 0.25
    ];
    let sum = 0; for (const x of w) sum += x;
    let r = Math.random() * sum;
    for (let i = 0; i < 5; i++) { r -= w[i]; if (r <= 0) return i; }
    return 4;
  }
  function addGearToInv(g) {
    if (player.inv.length >= 24) {
      let wi = 0, wv = 1e9;
      for (let i = 0; i < player.inv.length; i++) { const v = gearPower(player.inv[i]); if (v < wv) { wv = v; wi = i; } }
      if (gearPower(g) <= wv) { player.scrap += 1 + g.t; return false; }
      const old = player.inv.splice(wi, 1)[0]; player.scrap += 1 + old.t;
    }
    player.inv.push(g);
    return true;
  }
  function equipFromInv(i) {
    const g = player.inv[i]; if (!g) return;
    const k = SLOT_KEYS[g.s];
    const cur = player.gear[k];
    player.gear[k] = g; player.inv.splice(i, 1);
    if (cur) player.inv.push(cur);
    state.equipCount++; applyGearHp();
    EVA.sfx.equip(); saveStats(); checkEchoes(); renderForge(); updateHUD(true);
  }
  function unequipSlot(k) {
    const g = player.gear[k]; if (!g) return;
    if (player.inv.length >= 24) { queueToast('book', '보관 칸이 가득 찼다', '다른 장비를 해체해 자리를 비워 줘'); EVA.sfx.deny(); return; }
    player.gear[k] = null; player.inv.push(g); applyGearHp();
    EVA.sfx.equip(); saveStats(); renderForge(); updateHUD(true);
  }
  function dismantleInv(i) {
    const g = player.inv[i]; if (!g) return;
    const gain = 1 + g.t * 2 + g.r;
    player.scrap += gain; player.inv.splice(i, 1);
    addFaction('steel', 1);
    EVA.sfx.craft(); addFloater(player.x, player.y - 24, '+' + gain, '#c9a83a', 1, null);
    saveStats(); renderForge(); updateHUD(true);
  }

  // ---------------- crafting & upgrades
  const RECIPES = [
    { id: 'orb', ko: '기본 포획 오브', sc: 3, bt: 0, co: 0, cap: 5, minTier: 0, desc: '+1 기본 오브' },
    { id: 'medkit', ko: '구급키트', sc: 3, bt: 1, co: 0, cap: 0, minTier: 0, desc: '+1 구급키트' },
    { id: 'orb2', ko: '강화 오브', sc: 4, bt: 2, co: 0, cap: 10, minTier: 1, desc: '포획률 ×1.35' },
    { id: 'orb3', ko: '고위험 오브', sc: 6, bt: 2, co: 1, cap: 25, minTier: 3, desc: '포획률 ×1.85' },
    { id: 'gear', ko: '장비 제작', sc: 8, bt: 2, co: 0, cap: 20, minTier: 1, desc: '거점 등급 장비 1개' }
  ];
  function orbCount() { return player.orbTier === 2 ? player.orbs3 : player.orbTier === 1 ? player.orbs2 : player.orbs; }
  function orbMult() { return ORB_MULT[player.orbTier] || 1; }
  function spendOrb() {
    if (player.orbTier === 2 && player.orbs3 > 0) { player.orbs3--; return; }
    if (player.orbTier === 1 && player.orbs2 > 0) { player.orbs2--; return; }
    player.orbs--;
  }
  function cycleOrbTier() {
    let t = player.orbTier;
    for (let k = 0; k < 3; k++) {
      t = (t + 1) % 3;
      if (t === 0 || (t === 1 && player.orbs2 > 0) || (t === 2 && player.orbs3 > 0)) break;
    }
    player.orbTier = t; EVA.sfx.pop(); saveStats(); updateHUD(true);
    queueToast('egg', '포획 오브: ' + ORB_NAME[t], '포획률 ×' + ORB_MULT[t].toFixed(2));
  }
  function craft(id) {
    const r = RECIPES.find(x => x.id === id); if (!r) return;
    const isTown = state.forgeMode === 'town';
    const tier = isTown && state.forgeTown ? Math.max(1, state.forgeTown.zone) : 0;
    if (r.minTier > 0 && (!isTown || tier < r.minTier)) { EVA.sfx.deny(); queueToast('book', '설계도 미보유', '거점 정비소 Z' + r.minTier + ' 이상에서 해금'); return; }
    const disc = facDiscount();
    const cSc = Math.max(0, Math.round(r.sc * (1 - disc))), cBt = Math.max(0, Math.round(r.bt * (1 - disc))), cCo = r.co, cCap = Math.max(0, Math.round(r.cap * (1 - disc)));
    if (player.scrap < cSc || player.batt < cBt || player.core < cCo || player.coins < cCap) { EVA.sfx.deny(); return; }
    player.scrap -= cSc; player.batt -= cBt; player.core -= cCo; player.coins -= cCap;
    state.craftCount++;
    addFaction('steel', 1);
    if (id === 'orb') player.orbs++;
    else if (id === 'orb2') player.orbs2++;
    else if (id === 'orb3') player.orbs3++;
    else if (id === 'medkit') player.medkits++;
    else if (id === 'gear') {
      const bonus = (state.forgeTown && state.forgeTown.bonus === 'gear' ? 0.10 : 0) + facLv('workshop') * 0.01;
      const g = makeGear(Math.floor(Math.random() * 3), tier, rarWeighted(tier, bonus));
      const kept = addGearToInv(g);
      queueToast('bolt', (kept ? '제작: ' : '자동 해체: ') + g.n, RAR_KO[g.r] + ' · ' + gearStatLine(g));
    }
    EVA.sfx.craft();
    burstParticles(player.x, player.y - 16, '#ffd27a', 10, 'spark');
    saveStats(); checkEchoes(); renderForge(); updateHUD(true);
  }
  function upgradeCost(kind) {
    const town = state.forgeTown;
    const mult = state.forgeMode === 'town' ? ((town && town.bonus === 'upgrade') ? 0.8 : 1) : 1.4;
    return Math.round((kind === 'sword' ? swordCost() : heartCost()) * mult);
  }
  function upgradeStat(kind) {
    const cost = upgradeCost(kind);
    if (player.coins < cost) { EVA.sfx.deny(); return; }
    player.coins -= cost;
    if (kind === 'sword') {
      player.sword++; addFloater(player.x, player.y - 26, String(player.sword), '#ffd84a', 2, '▲');
      burstParticles(player.x, player.y - 16, bladeColor(), 12, 'spark');
    } else {
      player.baseHp++; applyGearHp(); player.hp = player.maxHp; burstHearts(player.x, player.y - 16, 4);
    }
    EVA.sfx.buy(); EVA.sfx.heal(); saveStats(); renderForge(); updateHUD(true);
  }
  function useMedkit() {
    if (player.medkits <= 0 || player.hp >= player.maxHp) { EVA.sfx.deny(); return; }
    player.medkits--; player.hp = Math.min(player.maxHp, player.hp + Math.max(2, Math.ceil(player.maxHp * 0.5)));
    EVA.sfx.heal(); burstHearts(player.x, player.y - 14, 3); saveStats(); renderForge(); updateHUD(true);
  }
  function fieldHealCost() { return 20 + zoneAtWorld(player.x, player.y) * 10; }
  function fieldHeal() {
    if (state.forgeMode === 'town') { healFull(); EVA.sfx.heal(); renderForge(); updateHUD(true); return; }
    const cost = fieldHealCost();
    if (player.coins < cost) { EVA.sfx.deny(); return; }
    player.coins -= cost; healFull(); EVA.sfx.heal(); renderForge(); updateHUD(true);
  }

  function openForge(mode, town) {
    closeMap(); closeParty(); closeBounty(); closeTownVendor(); closeBase(); closeDispatch(); closeHunt(); closeStory();
    state.forgeOpen = true; state.forgeMode = mode === 'town' ? 'town' : 'field'; state.forgeTown = town || null;
    $('forge-overlay').hidden = false;
    $('forge-title').textContent = mode === 'town' ? '정비소' : '현장 정비';
    $('forge-sub').textContent = mode === 'town' && town ? (town.npcNames && town.npcNames.mechanic ? town.npcNames.mechanic + ' · ' : '') + town.name + ' · Z' + town.zone : '간이 작업대';
    const pb = $('forge-portrait-box'); if (pb) pb.hidden = mode !== 'town';
    const fico = $('forge-head-ico'); if (fico) fico.style.display = mode === 'town' ? 'none' : '';
    renderForge();
    EVA.sfx.pop();
  }
  function closeForge() { if (!state.forgeOpen) return; state.forgeOpen = false; $('forge-overlay').hidden = true; }
  function renderForge() {
    if (!state.forgeOpen) return;
    const isTown = state.forgeMode === 'town';
    const tier = isTown && state.forgeTown ? Math.max(1, state.forgeTown.zone) : 0;
    const gs = gearStats();
    const slots = $('forge-slots'); slots.innerHTML = '';
    SLOT_KEYS.forEach((k, i) => {
      const g = player.gear[k];
      const b = document.createElement('button'); b.className = 'fg-slot' + (g ? ' r' + g.r : '');
      b.innerHTML = '<span class="fg-slot-k">' + SLOT_KO[i] + (g ? ' · ' + GEAR_SETS[clamp(g.set | 0, 0, 3)].ko : '') + '</span>' + (g ?
        '<b style="color:' + rarColCss(g.r) + '">' + esc(g.n) + (g.enh ? ' +' + g.enh : '') + '</b><span>' + esc(gearStatLine(g)) + '</span>' :
        '<span class="fg-empty">비어 있음</span>');
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (g) unequipSlot(k); });
      slots.appendChild(b);
    });
    $('forge-stats').innerHTML = '<span>공격 <b>+' + gs.atk + '</b></span><span>방어 <b>' + Math.round(Math.min(0.6, gs.def * 0.03) * 100) + '%</b></span><span>체력 <b>+' + gs.hp + '</b></span><span>포획 <b>+' + Math.round(gs.catch) + '%</b></span><span>드랍 <b>+' + Math.round(gs.drop) + '%</b></span><span>치명 <b>+' + Math.round(gs.crit) + '%</b></span>';
    const rb = $('forge-recipes'); rb.innerHTML = '';
    for (const r of RECIPES) {
      const locked = r.minTier > 0 && (!isTown || tier < r.minTier);
      const can = !locked && player.scrap >= r.sc && player.batt >= r.bt && player.core >= r.co && player.coins >= r.cap;
      const row = document.createElement('button'); row.className = 'fg-rec' + (can ? '' : ' off') + (locked ? ' locked' : '');
      let cost = '';
      if (r.sc) cost += '<i class="c-sc">고철 ' + r.sc + '</i>';
      if (r.bt) cost += '<i class="c-bt">배터리 ' + r.bt + '</i>';
      if (r.co) cost += '<i class="c-co">코어 ' + r.co + '</i>';
      if (r.cap) cost += '<i class="c-cap">캡 ' + r.cap + '</i>';
      row.innerHTML = '<b>' + r.ko + '</b><span class="fg-rec-d">' + (locked ? '거점 정비소 Z' + r.minTier + '+ 해금' : r.desc) + '</span><span class="fg-rec-c">' + cost + '</span>';
      row.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!locked) craft(r.id); });
      rb.appendChild(row);
    }
    const ab = $('forge-actions'); ab.innerHTML = '';
    const mkAct = (label, sub, fn, disabled) => {
      const b = document.createElement('button'); b.className = 'fg-act' + (disabled ? ' off' : '');
      b.innerHTML = '<b>' + label + '</b><span>' + sub + '</span>';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!disabled) fn(); });
      ab.appendChild(b);
    };
    if (isTown) mkAct('거점 치료', '무료 · 체력 전부 회복', fieldHeal, false);
    else mkAct('응급 처치', '캡 ' + fieldHealCost() + ' · 체력 전부 회복', fieldHeal, player.coins < fieldHealCost());
    mkAct('구급키트 사용', '보유 ' + player.medkits + ' · 체력 절반 회복', useMedkit, player.medkits <= 0 || player.hp >= player.maxHp);
    mkAct('검 강화 → Lv.' + (player.sword + 1), '캡 ' + upgradeCost('sword') + (isTown ? '' : ' · 현장 +40%'), () => upgradeStat('sword'), player.coins < upgradeCost('sword'));
    mkAct('체력 강화 → ' + (player.baseHp + 1), '캡 ' + upgradeCost('heart') + (isTown ? '' : ' · 현장 +40%'), () => upgradeStat('heart'), player.coins < upgradeCost('heart'));
    // v4 — gear refinement: +enhance (up to +10) & reroll (rarity/set/options)
    const sb = setBonus();
    const setInfo = $('forge-set-info');
    if (setInfo) setInfo.textContent = sb.active.length ? sb.active.join(' · ') : ('세트 2/3: ' + GEAR_SETS.map(s => s.ko).join('·'));
    const rfw = $('forge-refine');
    if (rfw) {
      rfw.innerHTML = '';
      let anyEq = false;
      SLOT_KEYS.forEach((k, i) => {
        const g = player.gear[k]; if (!g) return;
        anyEq = true;
        const cE = refineCost(g, 'enh'), cR = refineCost(g, 'reroll');
        const maxE = (g.enh || 0) >= 10;
        const row = document.createElement('div'); row.className = 'rf-row';
        row.innerHTML = '<div class="rf-main"><b style="color:' + rarColCss(g.r) + '">' + esc(g.n) + (g.enh ? ' +' + g.enh : '') + '</b><span>' + SLOT_KO[i] + ' · ' + GEAR_SETS[clamp(g.set | 0, 0, 3)].ko + ' 세트 · ' + esc(gearStatLine(g)) + '</span></div>' +
          '<button class="rf-btn' + (maxE ? ' off' : '') + '"><b>강화 +' + Math.min(10, (g.enh || 0) + 1) + '</b><small>' + (maxE ? '최대' : '고철 ' + cE.sc + '·배 ' + cE.bt + (cE.co ? '·코 ' + cE.co : '')) + '</small></button>' +
          '<button class="rf-btn' + (canPay(cR) ? '' : ' off') + '"><b>재주조</b><small>고철 ' + cR.sc + '·코어 ' + cR.co + '</small></button>';
        const rb2 = row.querySelectorAll('.rf-btn');
        rb2[0].addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!maxE && canPay(cE)) enhanceGear(k); else EVA.sfx.deny(); });
        rb2[1].addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (canPay(cR)) rerollGear(k); else EVA.sfx.deny(); });
        rfw.appendChild(row);
      });
      if (!anyEq) rfw.innerHTML = '<div class="rf-empty">장착한 장비가 없다 — 슬롯에 장비를 장착하면 +강화 / 재주조가 열린다</div>';
    }
    const inv = $('forge-inv'); inv.innerHTML = '';
    $('forge-inv-n').textContent = player.inv.length + '/24';
    if (!player.inv.length) inv.innerHTML = '<div class="fg-empty2">보유한 장비가 없다 — 야생·보스·거점 상점에서 얻자</div>';
    player.inv.slice().sort((a, b) => gearPower(b) - gearPower(a)).forEach((g) => {
      const i = player.inv.indexOf(g);
      const row = document.createElement('div'); row.className = 'fg-item r' + g.r;
      row.innerHTML = '<button class="fg-item-main"><b style="color:' + rarColCss(g.r) + '">' + esc(g.n) + '</b><span>' + RAR_KO[g.r] + ' · ' + esc(gearStatLine(g)) + '</span></button><button class="fg-scrap" aria-label="해체">해체</button>';
      row.querySelector('.fg-item-main').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); equipFromInv(i); });
      row.querySelector('.fg-scrap').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); dismantleInv(i); });
      inv.appendChild(row);
    });
    $('forge-note').textContent = isTown ? '거점 등급이 높을수록 좋은 장비·상위 오브 설계도가 열린다.' : '상위 오브 · 장비 제작은 거점 정비소에서만 열린다.';
  }

  // ================================================================== v4 systems
  // (기지 · 파견 · 회수 테이프 · 지명수배 보스 · 장비 제련 · 환경 이벤트 · 도전과제)
  const LORE = ST.LORE;
  const FACILITIES = LORE.FACILITIES, MISSIONS = LORE.MISSIONS, BOSSES = LORE.BOSSES, TAPES = LORE.TAPES, ACHS = LORE.ACHIEVEMENTS, ENV_EVENTS = LORE.ENV_EVENTS;

  // ---------------- base facilities (0호 피난소)
  function facLv(id) { return clamp(state.base.fac[id] | 0, 0, 8); }
  function totalFacLv() { let n = 0; for (const f of FACILITIES) n += facLv(f.id); return n; }
  function facHpBonus() { return facLv('water'); }
  function facRegenSec() { return Math.max(8, 30 - facLv('water') * 3); }
  function facDiscount() { return Math.min(0.4, facLv('workshop') * 0.05); }
  function dispSlotMax(penOverride) {
    const lv = penOverride != null ? penOverride : facLv('pen');
    return Math.min(3, 1 + Math.floor(lv / 2));
  }
  function facCost(id) {
    const f = FACILITIES.find(x => x.id === id); if (!f) return null;
    const n = facLv(id); if (n >= f.max) return null;
    return { sc: Math.round(14 * Math.pow(1.6, n)), bt: Math.round(5 * Math.pow(1.55, n)), co: n >= 2 ? Math.floor(1 + (n - 2) / 2) : 0 };
  }
  function facCanPay(c) { return !!c && player.scrap >= c.sc && player.batt >= c.bt && player.core >= c.co; }
  function facEffectText(f, n) {
    if (f.id === 'water') return '최대 체력 +' + n + ' · 자동 회복 ' + Math.max(8, 30 - n * 3) + '초';
    if (f.id === 'generator') return '동료 공격 +' + (n * 5) + '% · 치명 +' + (n * 2) + '%';
    if (f.id === 'antenna') return '드랍·보상 +' + (n * 3) + '% · 테이프 +' + (n * 10) + '%';
    if (f.id === 'workshop') return '비용 -' + Math.round(Math.min(0.4, n * 0.05) * 100) + '% · 재주조 +' + (n * 2) + '%';
    if (f.id === 'pen') return '포획 +' + (n * 4) + '% · 파견 슬롯 ' + dispSlotMax(n) + '개';
    return '';
  }
  function upgradeFacility(id) {
    const f = FACILITIES.find(x => x.id === id); if (!f) return false;
    const c = facCost(id);
    if (!c || !facCanPay(c)) { EVA.sfx.deny(); return false; }
    player.scrap -= c.sc; player.batt -= c.bt; player.core -= c.co;
    state.base.fac[id] = facLv(id) + 1;
    state.base.baseCount = (state.base.baseCount || 0) + 1;
    applyGearHp();
    if (id === 'water') player.hp = Math.min(player.maxHp, player.hp + 1);
    saveStats(); saveBase();
    EVA.sfx.buy(); EVA.sfx.craft();
    burstParticles(player.x, player.y - 16, '#ffd27a', 12, 'spark');
    queueToast('home', f.ko + ' Lv.' + facLv(id), facEffectText(f, facLv(id)));
    checkEchoes(); checkAchievements(); renderBase(); updateHUD(true);
    return true;
  }
  function openBase() {
    if (state.baseOpen) return;
    closeMap(); closeParty(); closeBounty(); closeTownVendor(); closeForge(); closeDispatch(); closeHunt(); closeStory(); closeBounty();
    state.baseOpen = true; $('base-overlay').hidden = false;
    renderBase(); EVA.sfx.pop();
  }
  function closeBase() { if (!state.baseOpen) return; state.baseOpen = false; $('base-overlay').hidden = true; }
  function renderBase() {
    if (!state.baseOpen) return;
    $('base-res').innerHTML = '<span>고철 <b>' + fmt(player.scrap) + '</b></span><span>배터리 <b>' + fmt(player.batt) + '</b></span><span>코어 <b>' + fmt(player.core) + '</b></span><span>캡 <b>' + fmt(player.coins) + '</b></span>';
    $('base-sub').textContent = '시설 합계 Lv.' + totalFacLv() + ' · 파견 슬롯 ' + dispSlotMax() + '개';
    const list = $('base-list'); list.innerHTML = '';
    for (const f of FACILITIES) {
      const lv = facLv(f.id), c = facCost(f.id);
      const row = document.createElement('div'); row.className = 'fac-row';
      const can = facCanPay(c);
      row.innerHTML = '<span class="fac-ico"><canvas></canvas></span>' +
        '<div class="fac-main"><b>' + esc(f.ko) + '<i>Lv.' + lv + ' / ' + f.max + '</i></b><span>' + esc(f.desc) + '</span><span class="fac-eff">' + esc(facEffectText(f, lv)) + '</span></div>' +
        '<button class="fac-btn' + (can ? '' : ' off') + '">' + (c ? (lv === 0 ? '건설' : '강화') : '최대') + (c ? '<small>고철 ' + c.sc + ' · 배 ' + c.bt + (c.co ? ' · 코 ' + c.co : '') + '</small>' : '') + '</button>';
      const cv = row.querySelector('canvas');
      if (f.ico.indexOf('el:') === 0) putIcon(cv, EVS.elIcon(f.ico.slice(3), 2)); else putIcon(cv, EVS.icon(f.ico, 2));
      row.querySelector('.fac-btn').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (can) upgradeFacility(f.id); else EVA.sfx.deny(); });
      list.appendChild(row);
    }
  }

  // ---------------- companion dispatch (real-time, Date.now based → offline progress)
  function idleFriendsForDispatch() {
    return state.party.roster.filter(r => state.party.active.indexOf(r.u) < 0 && !state.dispatch.items.some(it => it.uid === r.u));
  }
  function startDispatch(mid, uid) {
    const m = MISSIONS.find(x => x.id === mid); if (!m) return false;
    if (state.dispatch.items.length >= dispSlotMax()) { EVA.sfx.deny(); queueToast('book', '파견 슬롯이 가득 찼다', '수용소를 업그레이드하면 슬롯이 늘어난다'); return false; }
    const idle = idleFriendsForDispatch();
    if (!idle.length) { EVA.sfx.deny(); queueToast('book', '파견할 친구가 없다', '파티에 없는 보관소 친구가 필요하다'); return false; }
    let friend = uid ? idle.find(r => r.u === uid) : null;
    if (!friend) friend = idle.slice().sort((a, b) => levelOf(b.x) - levelOf(a.x))[0];
    const now = Date.now();
    state.dispatch.items.push({ id: 'd' + (state.dispatch.seq++), uid: friend.u, mid: m.id, startAt: now, endAt: now + m.dur * 1000, dur: m.dur });
    saveDispatch(); EVA.sfx.pop();
    queueToast('home', '탐사대 파견 · ' + m.ko, nameOf(friend) + ' · ' + m.dur + '초');
    renderDispatch(); updateHUD(true);
    return true;
  }
  function cancelDispatch(id) {
    const i = state.dispatch.items.findIndex(it => it.id === id); if (i < 0) return;
    state.dispatch.items.splice(i, 1); saveDispatch(); renderDispatch(); updateHUD(true);
  }
  function claimDispatch(id) {
    const i = state.dispatch.items.findIndex(it => it.id === id); if (i < 0) return false;
    const it = state.dispatch.items[i];
    if (Date.now() < it.endAt) { EVA.sfx.deny(); return false; }
    const m = MISSIONS.find(x => x.id === it.mid); if (!m) { state.dispatch.items.splice(i, 1); saveDispatch(); return false; }
    const r = rosterByUid(it.uid);
    const lvMult = 1 + Math.min(1.2, levelOf(r ? r.x : 1) * 0.05) + facLv('antenna') * 0.03;
    const rr = (a) => randInt(a[0], a[1]);
    const coins = Math.round(rr(m.coins) * lvMult), sc = Math.round(rr(m.scrap) * lvMult), bt = Math.round(rr(m.batt) * lvMult), co = rr(m.core);
    player.coins += coins; player.scrap += sc; player.batt += bt; player.core += co;
    const parts = ['캡 +' + coins];
    if (sc) parts.push('고철 +' + sc);
    if (bt) parts.push('배터리 +' + bt);
    if (co) parts.push('코어 +' + co);
    if (m.eggRarMin != null) {
      hatchEgg({ seed: (Math.random() * 0x7fffffff) | 0, elIdx: Math.floor(Math.random() * 6), rar: clamp(rarWeighted(Math.max(2, facLv('antenna') >= 2 ? 4 : 3), 0.1), m.eggRarMin, 4) });
      parts.push('희귀 알');
    }
    if (m.tapeChance && Math.random() < Math.min(1, m.tapeChance * (1 + facLv('antenna') * 0.15))) {
      const tp = grantTape('dispatch');
      if (tp) parts.push('테이프');
    }
    state.dispatch.items.splice(i, 1);
    state.dispatch.doneCount = (state.dispatch.doneCount || 0) + 1;
    addFaction('tower', 1);
    saveStats(); saveDispatch(); EVA.sfx.chest(); EVA.sfx.buy();
    burstParticles(player.x, player.y - 16, '#ffd27a', 12, 'spark');
    queueToast('home', '탐사대 귀환 · ' + m.ko, parts.join(' · '));
    checkEchoes(); checkAchievements(); renderDispatch(); updateHUD(true);
    return true;
  }
  function openDispatch() {
    if (state.dispatchOpen) return;
    closeMap(); closeParty(); closeBounty(); closeTownVendor(); closeForge(); closeBase(); closeHunt(); closeStory(); closeBounty();
    state.dispatchOpen = true; $('dispatch-overlay').hidden = false;
    renderDispatch(); EVA.sfx.pop();
  }
  function closeDispatch() { if (!state.dispatchOpen) return; state.dispatchOpen = false; $('dispatch-overlay').hidden = true; }
  function renderDispatch() {
    if (!state.dispatchOpen) return;
    const maxS = dispSlotMax();
    const idleN = idleFriendsForDispatch().length;
    $('dispatch-sub').textContent = '파견 가능 ' + idleN + '마리 · 슬롯 ' + state.dispatch.items.length + '/' + maxS + ' (수용소 Lv.' + facLv('pen') + ')';
    const slots = $('dispatch-slots'); slots.innerHTML = '';
    if (!state.dispatch.items.length) slots.innerHTML = '<div class="disp-empty">파견 중인 탐사대가 없다 — 아래 임무를 골라 보내자</div>';
    for (const it of state.dispatch.items) {
      const m = MISSIONS.find(x => x.id === it.mid), r = rosterByUid(it.uid);
      if (!m) continue;
      const now = Date.now(), left = Math.max(0, Math.ceil((it.endAt - now) / 1000)), ready = left <= 0;
      const total = (it.dur || m.dur) * 1000, prog = clamp(1 - (it.endAt - now) / total, 0, 1);
      const row = document.createElement('div'); row.className = 'disp-item' + (ready ? ' ready' : '');
      row.innerHTML = (r ? '<img class="sp" src="' + urlOf(r, 2) + '" alt="">' : '') +
        '<div class="disp-main"><b>' + (r ? esc(nameOf(r)) + ' · ' : '') + esc(m.ko) + '</b><span class="disp-time">' + (ready ? '귀환 완료 — 수령 대기' : '남은 시간 ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')) + '</span><div class="disp-bar"><i style="width:' + Math.round(prog * 100) + '%"></i></div></div>' +
        '<div class="disp-btns"><button class="disp-btn' + (ready ? '' : ' off') + '">' + (ready ? '수령' : '탐사중') + '</button><button class="disp-btn" style="background:#3a2420;border-color:#6a3a30;color:#ffc0a8">취소</button></div>';
      const btns = row.querySelectorAll('button');
      btns[0].addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); claimDispatch(it.id); });
      btns[1].addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cancelDispatch(it.id); });
      slots.appendChild(row);
    }
    const ms = $('dispatch-missions'); ms.innerHTML = '';
    const full = state.dispatch.items.length >= maxS;
    for (const m of MISSIONS) {
      const can = !full && idleN > 0;
      const row = document.createElement('div'); row.className = 'miss-row';
      row.innerHTML = '<div class="miss-main"><b>' + esc(m.ko) + '<i>' + m.dur + '초</i></b><span>' + esc(m.desc) + '</span><span class="miss-rew">' + esc(m.rew) + '</span></div>' +
        '<button class="miss-btn' + (can ? '' : ' off') + '">' + (full ? '슬롯 가득' : idleN ? '파견' : '친구 없음') + '</button>';
      row.querySelector('.miss-btn').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (can) startDispatch(m.id); });
      ms.appendChild(row);
    }
  }

  // ---------------- recovered tapes (16 audio logs)
  function tapeCount() { return Object.keys(state.tapes).length; }
  function truths() {
    const out = { roan: false, miru: false, vern: false, arin: false };
    for (const tp of TAPES) if (tp.truth && state.tapes[tp.id]) out[tp.truth] = true;
    return out;
  }
  function isTrueReady() { const t = truths(); return tapeCount() >= 12 && t.roan && t.miru && t.vern && t.arin; }
  function grantTape(srcOrId) {
    let tp = null;
    if (srcOrId && srcOrId.indexOf('t') === 0) tp = TAPES.find(x => x.id === srcOrId && !state.tapes[x.id]) || null;
    if (!tp && srcOrId) tp = TAPES.find(x => x.src === srcOrId && !state.tapes[x.id]) || null;
    if (!tp) tp = TAPES.find(x => !state.tapes[x.id]) || null;
    if (!tp) return null;
    state.tapes[tp.id] = 1; state.tapesUnread[tp.id] = 1;
    addFaction('tower', 1);
    saveTapes(); updateStoryDot();
    queueToast('book', '회수 테이프 · ' + tp.tag, tp.ko);
    EVA.sfx.radio();
    if (tp.truth) queueToast('star', '진실 확인 — ' + ({ roan: '로안', miru: '미루', vern: '베른', arin: '아린' }[tp.truth]), '테이프 ' + tapeCount() + '/16' + (isTrueReady() ? ' · 진 엔딩 해금!' : ''));
    checkEchoes(); checkAchievements(); updateHUD(true);
    return tp;
  }

  // ---------------- faction reputation
  function addFaction(id, n) {
    if (!id || !(id in state.base.faction)) return;
    state.base.faction[id] = clamp((state.base.faction[id] || 0) + n, 0, 999);
    saveBase();
  }
  function factionRank(v) { return v >= 30 ? '전설' : v >= 15 ? '핵심' : v >= 5 ? '신뢰' : v > 0 ? '동조' : '무명'; }

  // ---------------- achievements
  function checkAchievements() {
    let newly = 0;
    for (const a of ACHS) {
      if (state.ach.done[a.id]) continue;
      const c = a.cond; let ok = false;
      if (c.type === 'dist') ok = state.maxDist >= c.n;
      else if (c.type === 'town') ok = discoveredTownCount() >= c.n;
      else if (c.type === 'catch') ok = state.dex.caught >= c.n;
      else if (c.type === 'fuse') ok = state.fused >= c.n;
      else if (c.type === 'nboss') ok = Object.keys(state.bountyBoss).length >= c.n;
      else if (c.type === 'base') ok = totalFacLv() >= c.n;
      else if (c.type === 'tape') ok = tapeCount() >= c.n;
      else if (c.type === 'dispatch') ok = (state.dispatch.doneCount || 0) >= c.n;
      else if (c.type === 'enh') ok = (state.base.enhCount || 0) >= c.n;
      else if (c.type === 'ending') ok = state.story.stage >= 5 || !!state.story.choice;
      if (ok) { state.ach.done[a.id] = 1; newly++; queueToast('star', '도전과제 달성 · ' + a.ko, '보상 수령 대기'); }
    }
    if (newly) { saveAch(); if (state.huntOpen && state.huntTab === 'ach') renderHunt(); updateHUD(true); }
    return newly;
  }
  function achClaimableCount() { let n = 0; for (const a of ACHS) if (state.ach.done[a.id] && !state.ach.claimed[a.id]) n++; return n; }
  function claimAch(id) {
    const a = ACHS.find(x => x.id === id); if (!a || !state.ach.done[id] || state.ach.claimed[id]) { EVA.sfx.deny(); return false; }
    state.ach.claimed[id] = 1;
    player.coins += a.rw.coins || 0; player.batt += a.rw.batt || 0; player.core += a.rw.core || 0;
    player.scrap += a.rw.scrap || 0; player.orbs += a.rw.orbs || 0;
    saveStats(); saveAch(); EVA.sfx.chest(); EVA.sfx.buy(); EVA.sfx.buy();
    queueToast('star', '보상 수령 · ' + a.ko, '캡 +' + (a.rw.coins || 0) + (a.rw.core ? ' · 코어 +' + a.rw.core : ''));
    if (state.huntOpen) renderHunt(); updateHUD(true);
    return true;
  }

  // ---------------- environment events (acid rain / radioactive storm / EMP interference — none darken the screen)
  function envActive() { return state.env.cur && state.env.tLeft > 0 ? state.env.cur : null; }
  function envDef(id) { return ENV_EVENTS.find(e => e.id === id) || null; }
  function envBonus() { return envActive() && !playerInSafeZone() ? 1.5 : 1; }
  function triggerEnv(id) {
    const ev = envDef(id) || ENV_EVENTS[Math.floor(Math.random() * ENV_EVENTS.length)];
    state.env.cur = ev.id; state.env.tLeft = 28 + Math.random() * 6;
    queueToast('portal', '기상 재해 · ' + ev.ko, ev.desc);
    EVA.sfx.alarm();
    updateHUD(true);
  }
  function updateEnv(dt) {
    if (state.env.cur) {
      state.env.tLeft -= dt;
      if (state.env.tLeft <= 0) {
        const ev = envDef(state.env.cur);
        state.env.cur = null; state.env.tLeft = 0; state.env.nextIn = 70 + Math.random() * 40;
        if (ev) queueToast('portal', ev.ko + ' 종료', '하늘이 다시 잠잠해졌다');
        updateHUD(true);
      }
    } else {
      state.env.nextIn -= dt;
      if (state.env.nextIn <= 0) triggerEnv();
    }
  }

  // ---------------- named bounty bosses (6)
  function resolveBossChunk(def) {
    if (def._rc) return def._rc;
    for (let r = 0; r <= 14; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const cx = def.cx + dx, cy = def.cy + dy;
        if (cx === 0 && cy === 0) continue;
        if (EVW.townAtChunk(cx, cy)) continue;
        const px = cx * CPX + 8 * T + 8, py = cy * CPX + 8 * T + 8;
        if (EVW.inTownSafeZone(px, py, 16)) continue;
        const ch = EVW.chunk(cx, cy);
        if (ch.town) continue;
        if (ch.biome === EVW.B.WATER) continue;
        if (!EVW.walkable(cx * CS + 8, cy * CS + 8)) continue;
        def._rc = { cx: cx, cy: cy, key: cx + ',' + cy, px: px, py: py };
        return def._rc;
      }
    }
    def._rc = { cx: def.cx, cy: def.cy, key: def.cx + ',' + def.cy, px: def.cx * CPX + 136, py: def.cy * CPX + 136 };
    return def._rc;
  }
  function spawnNamedBossOnChunk(ch) {
    for (const def of BOSSES) {
      if (state.bountyBoss[def.id]) continue;
      if (Math.max(Math.abs(ch.cx - def.cx), Math.abs(ch.cy - def.cy)) > 3) continue;
      const rc = resolveBossChunk(def);
      if (rc.key !== ch.key) continue;
      if (state.wilds.some(w => w.alive && w.nb === def.id)) continue;
      let bx = rc.px, by = rc.py + 6;
      if (!freeAt(bx, by, 8)) {
        let found = false;
        for (let r = 16; r <= 96 && !found; r += 16) for (let a = 0; a < 8 && !found; a++) {
          const ang = a * Math.PI / 4;
          const nx = rc.px + Math.cos(ang) * r, ny = rc.py + Math.sin(ang) * r;
          if (freeAt(nx, ny, 8) && !isSafePos(nx, ny)) { bx = nx; by = ny; found = true; }
        }
      }
      const lvl = def.lvl;
      const b = makeBoss({ seed: ((def.id.charCodeAt(1) * 7777 + lvl * 131) | 0), elIdx: def.elIdx, rar: def.rar, lvl: lvl, mini: false, chunkKey: ch.key, x: bx, y: by });
      b.nb = def.id; b.nbStyle = def.style; b.ko = def.ko; b.name = def.ko;
      b.maxHp = Math.round(b.maxHp * (def.hpMult || 1)); b.hp = b.maxHp;
      b.scale = def.scale || 2.6;
      b.dmg = Math.max(2, b.dmg);
      b.xp = Math.round(b.xp * 2);
      b.homeX = bx; b.homeY = by;
      state.wilds.push(b);
      if (state.huntTrack === def.id) queueToast('boss', '지명수배 발견 · ' + def.ko, 'Z' + def.zone + ' · Lv.' + def.lvl + ' — 토벌하라');
      break;
    }
  }
  function trackBoss(id) {
    if (state.huntTrack === id) { state.huntTrack = null; saveBountyBoss(); renderHunt(); updateHUD(true); return; }
    const def = BOSSES.find(b => b.id === id); if (!def) return;
    if (state.bountyBoss[id]) { EVA.sfx.deny(); return; }
    state.huntTrack = id; saveBountyBoss();
    const rc = resolveBossChunk(def);
    const ang = Math.atan2(rc.py - player.y, rc.px - player.x) * 180 / Math.PI + 90;
    const dist = Math.round(Math.hypot(rc.px - player.x, rc.py - player.y) / T);
    queueToast('boss', '수배자 추적 · ' + def.ko, 'Z' + def.zone + ' · 약 ' + dist + 'm · 지도/미니맵 표식', ang);
    EVA.sfx.pop(); renderHunt(); updateHUD(true);
  }
  function openHunt(tab) {
    if (state.huntOpen) { if (tab) { state.huntTab = tab; renderHunt(); } else closeHunt(); return; }
    closeMap(); closeParty(); closeBounty(); closeTownVendor(); closeForge(); closeBase(); closeDispatch(); closeStory(); closeBounty();
    state.huntOpen = true; if (tab) state.huntTab = tab;
    $('hunt-overlay').hidden = false; renderHunt(); EVA.sfx.pop();
  }
  function closeHunt() { if (!state.huntOpen) return; state.huntOpen = false; $('hunt-overlay').hidden = true; }
  function renderHunt() {
    if (!state.huntOpen) return;
    document.querySelectorAll('#hunt-tabs .v4-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === state.huntTab));
    const bossPane = $('hunt-list'), achPane = $('ach-list');
    bossPane.hidden = state.huntTab !== 'boss'; achPane.hidden = state.huntTab !== 'ach';
    if (state.huntTab === 'boss') {
      const dead = Object.keys(state.bountyBoss).length;
      const trDef = state.huntTrack ? BOSSES.find(b => b.id === state.huntTrack) : null;
      $('hunt-sub').textContent = '토벌 ' + dead + '/' + BOSSES.length + ' · 추적 중: ' + (trDef ? trDef.ko : '없음');
      bossPane.innerHTML = '';
      BOSSES.forEach((def, bi) => {
        const isDead = !!state.bountyBoss[def.id], tr = state.huntTrack === def.id;
        const row = document.createElement('div'); row.className = 'hunt-card' + (isDead ? ' dead' : '') + (tr ? ' tracked' : '');
        const cd = CODEX.BOSS[bi];
        row.innerHTML = '<img class="hunt-sp" src="' + (cd ? cd.img : EVS.procURL(((def.id.charCodeAt(1) * 7777 + def.lvl * 131) | 0), def.elIdx, def.rar, 2)) + '" alt="">' +
          '<div class="hunt-main"><b>' + esc(def.ko) + '<i>Z' + def.zone + ' · Lv.' + def.lvl + '</i></b><span>' + esc(def.sub) + '</span>' +
          '<span class="hunt-pat">패턴 · ' + esc(def.pattern) + '</span><span class="hunt-lore">' + esc(def.lore) + '</span>' +
          '<span>보상 · 캡 ' + def.rewards.coins + ' · 코어 ' + def.rewards.core + ' · 고등급 장비 2점 · 세력 평판 · 테이프</span></div>' +
          '<div class="hunt-btns"><button class="hunt-btn detail" aria-label="' + esc(def.ko) + ' 상세">상세</button><button class="hunt-btn track' + (tr ? ' on' : '') + (isDead ? ' off' : '') + '">' + (isDead ? '토벌 완료' : tr ? '추적 해제' : '추적') + '</button></div>';
        const openBoss = (e) => { e.preventDefault(); e.stopPropagation(); openCodex('boss', bi); };
        row.querySelector('.hunt-sp').addEventListener('pointerdown', openBoss);
        row.querySelector('.hunt-main').addEventListener('pointerdown', openBoss);
        row.querySelector('.hunt-btn.detail').addEventListener('pointerdown', openBoss);
        row.querySelector('.hunt-btn.track').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!isDead) trackBoss(def.id); });
        bossPane.appendChild(row);
      });
    } else {
      const claimable = achClaimableCount();
      $('hunt-sub').textContent = '달성 ' + Object.keys(state.ach.done).length + '/' + ACHS.length + ' · 수령 대기 ' + claimable;
      achPane.innerHTML = '';
      for (const a of ACHS) {
        const done = !!state.ach.done[a.id], cl = !!state.ach.claimed[a.id];
        const row = document.createElement('div'); row.className = 'ach-row' + (done ? ' done' : '') + (cl ? ' claimed' : '');
        const rw = [];
        if (a.rw.coins) rw.push('캡 ' + a.rw.coins); if (a.rw.batt) rw.push('배터리 ' + a.rw.batt); if (a.rw.core) rw.push('코어 ' + a.rw.core); if (a.rw.scrap) rw.push('고철 ' + a.rw.scrap); if (a.rw.orbs) rw.push('오브 ' + a.rw.orbs);
        row.innerHTML = '<div class="ach-main"><b>' + esc(a.ko) + '</b><span>' + esc(a.desc) + '</span><span class="ach-rw">보상 · ' + rw.join(' · ') + '</span></div>' +
          (cl ? '<span class="ach-mark">수령 완료</span>' : done ? '<button class="hunt-btn">보상 수령</button>' : '<span class="ach-mark" style="color:#7a8ea0">미달성</span>');
        const btn = row.querySelector('button'); if (btn) btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); claimAch(a.id); });
        achPane.appendChild(row);
      }
    }
  }

  // ------------------------------------------------------------------ creature codex detail modal (v4.1)
  // Entry points: dex grid (all 14 base species, locked silhouette for un-found), party slots + roster cards
  // (owned companions / procedural variants), and the wanted board (6 named bosses). Transient UI only — no ev3_* key is touched.
  let codexView = null;
  function elMatch(el) {
    const strong = EL[el].strong.slice();
    const weak = [];
    for (const k of EL_ORDER) if (k !== el && EL[k].strong.indexOf(el) >= 0) weak.push(k);
    return { strong: strong, weak: weak };
  }
  function elChipHtml(el, extra) {
    return '<span class="cd-el' + (extra ? ' ' + extra : '') + '" style="--c:' + EL[el].c + '">' +
      '<img src="' + EVS.elIconURL(el, 2) + '" alt="">' + esc(EL[el].ko) + '</span>';
  }
  function matchupHtml(el) {
    const m = elMatch(el);
    return '<div class="cd-match">' +
      '<div class="cd-strong"><b>▲ 유리</b>' + m.strong.map(k => elChipHtml(k)).join('') + '<i>피해 ×1.6</i></div>' +
      '<div class="cd-weak"><b>▼ 약점</b>' + m.weak.map(k => elChipHtml(k)).join('') + '<i>피해 ×0.65</i></div>' +
      '</div>';
  }
  function cdSec(label, text, cls) {
    return '<div class="cd-sec' + (cls ? ' ' + cls : '') + '"><div class="cd-lab">' + esc(label) + '</div><p>' + esc(text) + '</p></div>';
  }
  function procDetail(r) {
    const info = EVS.procInfo(r.p, r.e, r.r);
    const el = EL_ORDER[r.e], rar = Math.max(0, Math.min(4, r.r | 0));
    const sp = CODEX.ARCH_TO_SP[info.arch], base = CODEX.MON[sp], baseName = SPECIES[sp].ko;
    const name = info.name;
    const prefix = name.length > info.base.length ? name.slice(0, name.length - info.base.length) : EVS.RAR_KO[rar];
    const lines = CODEX.ECHO_PROC[r.e] || CODEX.ECHO_PROC[0];
    const echo = lines[Math.abs(r.p | 0) % lines.length];
    const match = elMatch(el);
    const catchMult = [1, 0.9, 0.78, 0.62, 0.5][rar] || 1;
    return {
      img: base.img, el: el,
      code: 'VAR · ' + CODEX.RAR_CODE[rar] + '-' + String(info.arch + 1).padStart(2, '0') + ' · ' + EVS.RAR_KO[rar],
      title: CODEX.ARCH_TITLE[info.arch] + ' · ' + EL[el].ko + ' 변종',
      zone: CODEX.RAR_ZONE[rar] + ' · ' + CODEX.EL_BIOME[el],
      role: CODEX.ARCH_ROLE_KO[info.arch] + ' · ' + EVS.RAR_KO[rar] + ' 등급',
      origin: prefix + '의 기억이 ' + baseName + '의 잔향에 ' + EL[el].ko + '의 파동으로 겹쳐져 태어난 변종 잔향체. ' + base.title +
        ' 계열의 실루엣에 ' + EL[el].ko + ' 빛이 덧입혀졌고, ' + EVS.RAR_KO[rar] + ' 등급일수록 여러 겹의 잔향이 다시 겹쳐진 흔적이 몸 표면에 남는다.',
      behavior: CODEX.ARCH_BEHAVIOR[info.arch] + ' ' + CODEX.RAR_BEHAVIOR[rar],
      echo: echo,
      weakNote: '약점 ' + match.weak.map(k => EL[k].ko).join('·') + '(▼) · 유리 ' + match.strong.map(k => EL[k].ko).join('·') + '(▲). 체력 50% 이하로 약화시킨 뒤 오브를 던져라. ' +
        EVS.RAR_KO[rar] + ' 등급은 포획 보정 ×' + catchMult.toFixed(2) + '이라 강화 오브(×1.35)나 고위험 오브(×1.85)를 권장한다.',
      combo: '실루엣 ' + info.base + ' × ' + EL[el].ko + ' 파동 × ' + EVS.RAR_KO[rar] + ' 등급 (시드 ' + (r.p >>> 0) + ')'
    };
  }
  function codexEvoHtml(r) {
    const ev = clamp(r.ev | 0, 1, 3) || 1, st = clamp(r.st | 0, 1, 5) || 1;
    const m = modsOf(r);
    let h = '<div class="cd-sec"><div class="cd-lab">진화 · 융합 정보</div>';
    h += '<div class="cd-rows">' +
      '<div class="cd-row"><span class="cd-k">현재 단계</span><span class="cd-v">' + V5.EVO_ROMAN[ev] + ' ' + V5.EVO_LABEL[ev] + ' · ' + esc(evoNameOf(r, ev)) + (st > 1 ? ' · ★' + st + ' 성급' : '') + '</span></div>' +
      '<div class="cd-row"><span class="cd-k">전투 배율</span><span class="cd-v">공격 ×' + m.dmg.toFixed(2) + ' · 체력 ×' + m.hp.toFixed(2) + ' · 공격준비 ×' + m.cd.toFixed(2) + (m.crit > 0 ? ' · 치명 +' + Math.round(m.crit * 100) + '%' : '') + '</span></div>' +
      (r.h ? '<div class="cd-row"><span class="cd-k">융합 계보</span><span class="cd-v">' + esc(r.h.pa) + ' × ' + esc(r.h.pb) + ' · 부속성 ' + esc(EL[EL_ORDER[r.h.e2]].ko) + ' · [' + esc((V5.TRAITS[r.h.tr] || {}).ko || '') + '] ' + esc((V5.TRAITS[r.h.tr] || {}).desc || '') + (r.h.rc && V5.RECIPE_BY_ID[r.h.rc] ? ' · 시그니처 「' + esc(V5.RECIPE_BY_ID[r.h.rc].name) + '」' : '') + '</span></div>' : '') +
      '</div>';
    // v5: 진화 3단계 미리보기 (현재 단계 강조 · 이후 단계는 회색 실루엣)
    const hh = r.h ? ' style="--hh:' + hyDeg(r) + 'deg"' : '';
    h += '<div class="cd-evo-stages">';
    for (let s = 1; s <= 3; s++) {
      const cls = s === ev ? ' cur' : (s === ev + 1 ? ' next' : '');
      const stl = s > ev ? ' style="filter:grayscale(1) brightness(.7);opacity:.65"' : hh;
      if (s > ev && hh) { /* keep grayscale for preview */ }
      h += '<div class="cd-evo-st' + cls + '"><img src="' + urlOf(r, 2) + '" alt=""' + stl + '><b>' + V5.EVO_ROMAN[s] + ' ' + esc(evoNameOf(r, s)) + '</b><span>' + V5.EVO_LABEL[s] + '</span></div>';
    }
    h += '</div>';
    if (ev < 3) {
      const ck = evoCheck(r);
      h += '<div class="cd-row" style="margin-top:6px"><span class="cd-k">다음 진화</span><span class="cd-v">' + esc(evoNameOf(r, ev + 1)) + ' · ' + esc(V5.EVO_STAT_GAIN[ev]) + ' — 조건: ' + (ck.c ? 'Lv.' + ck.c.lv + ' · 고철 ' + ck.c.scrap + ' · 배터리 ' + ck.c.batt + (ck.c.core ? ' · 코어 ' + ck.c.core : '') : '') + (ck.ok ? ' (지금 가능)' : '') + '</span></div>';
    } else {
      h += '<div class="cd-row" style="margin-top:6px"><span class="cd-k">다음 진화</span><span class="cd-v">최대 진화(공명 정점형 III) 완료</span></div>';
    }
    h += '</div>';
    return h;
  }
  function openCodex(kind, key) {
    if (!CODEX || !$('codex-overlay')) return;
    codexView = { kind: kind, key: key };
    state.codexOpen = true;
    $('codex-overlay').hidden = false;
    renderCodex();
    EVA.sfx.pop();
  }
  function openCodexForRoster(uid) { if (rosterByUid(uid)) openCodex('roster', uid); }
  function closeCodex() {
    if (!state.codexOpen) return;
    state.codexOpen = false; codexView = null;
    $('codex-overlay').hidden = true;
  }
  function codexTotal() {
    if (!codexView) return 1;
    if (codexView.kind === 'mon') return CODEX.MON.length;
    if (codexView.kind === 'boss') return CODEX.BOSS.length;
    return Math.max(1, state.party.roster.length);
  }
  function codexStep(dir) {
    if (!state.codexOpen || !codexView) return;
    const n = codexTotal();
    if (n <= 1) return;
    if (codexView.kind === 'roster') {
      const roster = state.party.roster;
      let i = roster.findIndex(x => x.u === codexView.key); if (i < 0) i = 0;
      i = (i + dir + roster.length) % roster.length;
      codexView.key = roster[i].u;
    } else {
      codexView.key = ((codexView.key + dir) % n + n) % n;
    }
    renderCodex();
    EVA.sfx.pop();
  }
  function renderCodex() {
    if (!state.codexOpen || !codexView || !CODEX) return;
    const card = $('codex-card'), imgEl = $('codex-img');
    let v = null, countTxt = '', glow = '#8fa2b6';
    if (codexView.kind === 'mon') {
      const i = codexView.key, d = CODEX.MON[i], sp = SPECIES[i];
      const found = !!state.dex.sp[i];
      v = {
        found: found, img: d.img, el: found ? d.el : null,
        code: found ? d.code : ('E-' + String(i + 1).padStart(3, '0') + ' · 미확인'),
        kicker: '도감 No.' + String(i + 1).padStart(2, '0') + (found ? ' · 발견' : ' · 미발견'),
        name: found ? sp.ko : '???', title: found ? d.title : '미확인 잔향체',
        zone: d.zone, role: d.role, origin: d.origin, behavior: d.behavior, echo: d.echo, weakNote: d.weakNote, hint: d.hint
      };
      glow = found ? EL[d.el].c : '#5b6a78';
      countTxt = String(i + 1).padStart(2, '0') + ' / ' + CODEX.MON.length;
    } else if (codexView.kind === 'boss') {
      const i = codexView.key, bd = BOSSES[i], cd = CODEX.BOSS[i];
      if (!bd || !cd) { closeCodex(); return; }
      const dead = !!state.bountyBoss[bd.id];
      const rw = bd.rewards || {};
      const repKo = ({ steel: '고철 연맹', silence: '침묵 교단', tower: '붉은 탑 연구단', shelter: '0호 피난소' })[bd.rep] || '세력';
      const tape = bd.tape ? (TAPES || []).find(t => t.id === bd.tape) : null;
      const rewardTxt = '캡 ' + rw.coins + ' · 에너지 코어 ' + rw.core + ' · 고철 ' + rw.scrap + ' · 배터리 ' + rw.batt + ' · ' +
        (EVS.RAR_KO[rw.gearRar] || '고등급') + ' 장비 2점 · ' + repKo + ' 평판' + (tape ? ' · 테이프 「' + tape.ko + '」' : '');
      v = {
        found: true, dead: dead, img: cd.img, el: cd.el, code: cd.code,
        kicker: '지명수배 · Z' + bd.zone + ' · Lv.' + bd.lvl + (dead ? ' · 토벌 완료' : ' · 수배 중'),
        name: bd.ko, title: cd.title, zone: cd.zone, role: cd.role,
        origin: bd.lore + ' ' + cd.originExtra,
        behavior: bd.pattern + ' ' + cd.behaviorExtra,
        echo: cd.echo, weakNote: cd.weakNote, rewardTxt: rewardTxt,
        tapeRef: tape ? '[' + tape.tag + '] 「' + tape.ko + '」 — ' + (tape.who || '미상') : ''
      };
      glow = '#ff705a';
      countTxt = String(i + 1).padStart(2, '0') + ' / ' + CODEX.BOSS.length;
    } else if (codexView.kind === 'roster') {
      const roster = state.party.roster, r = rosterByUid(codexView.key);
      if (!r) { closeCodex(); return; }
      countTxt = String(roster.indexOf(r) + 1).padStart(2, '0') + ' / ' + roster.length;
      const lvl = levelOf(r.x), inParty = state.party.active.indexOf(r.u) >= 0, isLead = state.party.active[0] === r.u;
      const evNow = clamp(r.ev | 0, 1, 3) || 1, stNow = clamp(r.st | 0, 1, 5) || 1;
      const ownTxt = '보유 동료 · Lv.' + lvl + (stNow > 1 ? ' · ★' + stNow : '') + ' · 진화 ' + V5.EVO_ROMAN[evNow] + (isLead ? ' · 선두' : inParty ? ' · 파티' : ' · 보관');
      if (isProc(r)) {
        const pd = procDetail(r);
        v = {
          found: true, img: pd.img, el: pd.el, code: pd.code, kicker: '변종 잔향체 · ' + ownTxt + ' · ' + EVS.RAR_KO[r.r | 0],
          name: nameOf(r), title: pd.title, zone: pd.zone, role: pd.role, origin: pd.origin, behavior: pd.behavior,
          echo: pd.echo, weakNote: pd.weakNote, combo: pd.combo,
          proc: { el: r.e | 0, pal: EVS.procInfo(r.p, r.e, r.r).pal, rar: r.r | 0 },
          evoHtml: codexEvoHtml(r), hy: r.h ? r.h.e2 : null
        };
        glow = EVS.RAR_COL[r.r | 0] || glow;
      } else {
        const d = CODEX.MON[r.s];
        v = {
          found: true, img: d.img, el: d.el, code: d.code, kicker: '도감 No.' + String(r.s + 1).padStart(2, '0') + ' · ' + ownTxt,
          name: nameOf(r), title: d.title, zone: d.zone, role: d.role, origin: d.origin, behavior: d.behavior, echo: d.echo, weakNote: d.weakNote,
          evoHtml: codexEvoHtml(r), hy: r.h ? r.h.e2 : null
        };
        glow = EL[d.el].c;
      }
    }
    if (!v) return;
    card.dataset.kind = (codexView.kind === 'boss') ? 'boss' : (v.proc ? 'proc' : 'mon');
    card.classList.toggle('locked', !v.found);
    card.style.setProperty('--glow', glow);
    card.style.setProperty('--elc', v.el ? EL[v.el].c : '#8fa2b6');
    // procedural echo-variant: recolour the base illustration toward its element / palette, framed by rarity glow
    const HUE = { 0: -18, 1: 169, 2: 84, 3: 149, 4: -8, 5: 122 };
    imgEl.style.filter = v.proc
      ? 'grayscale(.6) sepia(1) hue-rotate(' + ((HUE[v.proc.el] || 0) + (v.proc.pal || 0) * 14) + 'deg) saturate(2.1) brightness(' + (1.0 + (v.proc.rar || 0) * 0.05).toFixed(2) + ')'
      : (v.hy != null ? 'saturate(1.3) hue-rotate(' + (V5.ELHUE[EL_ORDER[v.hy]] || 0) + 'deg)' : '');
    imgEl.src = v.img;
    imgEl.alt = v.found ? (v.name + ' 일러스트') : '미확인 잔향체 실루엣';
    $('codex-el').innerHTML = v.el ? elChipHtml(v.el) : '<span class="cd-el unknown">? 미확인</span>';
    $('codex-code').textContent = v.code;
    $('codex-count').textContent = countTxt;
    $('codex-kicker').textContent = v.kicker;
    $('codex-name').textContent = v.name;
    $('codex-title').textContent = v.title;
    const navOn = codexTotal() > 1;
    $('codex-prev').hidden = !navOn; $('codex-next').hidden = !navOn;
    const body = $('codex-body');
    if (!v.found) {
      body.innerHTML = '<div class="cd-lockcard">' +
        '<div class="cd-lock-head"><span class="cd-lock-pulse"></span>미확인 주파수 · 129.4 노이즈</div>' +
        '<p class="cd-lock-desc">129.4 대역에서 잡히는 정체 불명의 잔향. 체력 50% 이하로 약화시켜 포획 오브로 봉인하면 도감에 풀 컬러 일러스트와 상세 기록이 열린다.</p>' +
        '<div class="cd-row"><span class="cd-k">추정 구역</span><span class="cd-v">' + esc(v.zone) + '</span></div>' +
        '<div class="cd-row"><span class="cd-k">관측 힌트</span><span class="cd-v">' + esc(v.hint) + '</span></div>' +
        '<div class="cd-lock-foot">도감 ' + String(codexView.key + 1).padStart(2, '0') + '번 칸 · 미발견 상태 — 정체는 포획 후 공개</div>' +
        '</div>';
      return;
    }
    let h = matchupHtml(v.el);
    if (v.evoHtml) h += v.evoHtml;
    h += '<div class="cd-rows">' +
      '<div class="cd-row"><span class="cd-k">출현 구역</span><span class="cd-v">' + esc(v.zone) + '</span></div>' +
      '<div class="cd-row"><span class="cd-k">유형</span><span class="cd-v">' + esc(v.role) + '</span></div>' +
      (v.combo ? '<div class="cd-row"><span class="cd-k">생성 조합</span><span class="cd-v">' + esc(v.combo) + '</span></div>' : '') +
      '</div>';
    h += cdSec('기원 · 왜 이런 모습으로 남았나', v.origin);
    h += cdSec('습성 · 위험 패턴', v.behavior);
    h += '<div class="cd-sec cd-echo-sec"><div class="cd-lab">주파수 기록 · 129.4 MHz</div><blockquote class="cd-echo">' + esc(v.echo) + '</blockquote></div>';
    h += cdSec('공략 · 포획 팁', v.weakNote, 'cd-tip');
    if (v.rewardTxt) h += cdSec('확정 보상', v.rewardTxt, 'cd-reward');
    if (v.tapeRef) h += cdSec('관련 기록 · 회수 테이프', v.tapeRef, 'cd-tape');
    body.innerHTML = h;
    body.scrollTop = 0;
  }

  // ---------------- gear refinement (+enhance up to +10, reroll rarity/options)
  function refineCost(g, kind) {
    const n = g.enh || 0, d = facDiscount();
    if (kind === 'enh') return { sc: Math.max(1, Math.round((6 + n * 4 + g.t * 2) * (1 - d))), bt: Math.max(0, Math.round((1 + Math.floor(n / 2)) * (1 - d))), co: n >= 5 ? 1 : 0 };
    if (kind === 'reroll') return { sc: Math.max(1, Math.round((8 + g.t * 2) * (1 - d))), bt: 0, co: 1 };
    return null;
  }
  function canPay(c) { return !!c && player.scrap >= c.sc && player.batt >= c.bt && player.core >= c.co; }
  function enhanceGear(slotKey) {
    const g = player.gear[slotKey]; if (!g) { EVA.sfx.deny(); return false; }
    if ((g.enh || 0) >= 10) { EVA.sfx.deny(); queueToast('bolt', '최대 강화 +10', g.n); return false; }
    const c = refineCost(g, 'enh');
    if (!canPay(c)) { EVA.sfx.deny(); return false; }
    player.scrap -= c.sc; player.batt -= c.bt; player.core -= c.co;
    g.enh = (g.enh || 0) + 1;
    state.base.enhCount = (state.base.enhCount || 0) + 1;
    addFaction('steel', 1); applyGearHp();
    saveStats(); saveBase(); EVA.sfx.craft(); EVA.sfx.lvl();
    burstParticles(player.x, player.y - 16, '#ffd27a', 12, 'spark');
    queueToast('bolt', '강화 성공 · ' + g.n + ' +' + g.enh, gearStatLine(g));
    checkEchoes(); checkAchievements(); renderForge(); updateHUD(true);
    return true;
  }
  function rerollGear(slotKey) {
    const g = player.gear[slotKey]; if (!g) { EVA.sfx.deny(); return false; }
    const c = refineCost(g, 'reroll');
    if (!canPay(c)) { EVA.sfx.deny(); return false; }
    player.scrap -= c.sc; player.core -= c.co;
    const tier = Math.max(1, g.t);
    const bonus = 0.03 + facLv('workshop') * 0.02;
    const rar = rarWeighted(tier, bonus);
    const ng = makeGear(g.s, tier, rar);
    g.r = rar; g.n = ng.n; g.atk = ng.atk; g.def = ng.def; g.hp = ng.hp; g.catch = ng.catch; g.drop = ng.drop; g.crit = ng.crit;
    g.set = Math.floor(Math.random() * 4);
    state.base.rerollCount = (state.base.rerollCount || 0) + 1;
    addFaction('steel', 1); applyGearHp();
    saveStats(); saveBase(); EVA.sfx.craft(); EVA.sfx.lvl();
    burstParticles(player.x, player.y - 16, RAR_COL[rar], 12, 'spark');
    queueToast('bolt', '재주조 · ' + g.n, RAR_KO[rar] + ' · ' + GEAR_SETS[g.set].ko + ' 세트 · ' + gearStatLine(g));
    renderForge(); updateHUD(true);
    return true;
  }

  // ---------------- town vendor
  function shopStock(town) {
    if (!state.townShop[town.id]) {
      const tier = Math.max(1, town.zone);
      const items = [];
      const sd = Math.abs(town.cx * 131 + town.cy * 71);
      const nGear = 2 + (tier >= 3 ? 1 : 0);
      for (let i = 0; i < nGear; i++) {
        const rar = rarWeighted(tier, town.bonus === 'gear' ? 0.12 : 0);
        items.push({ k: 'gear', g: makeGear((sd + i) % 3, tier, rar) });
      }
      items.push({ k: 'orbs', n: 3, price: 10 });
      items.push({ k: 'medkits', n: 1, price: 12 });
      items.push({ k: 'scrap', n: 4, price: 16 });
      if (tier >= 2) items.push({ k: 'batt', n: 1, price: 22 });
      if (tier >= 2) items.push({ k: 'orbs2', n: 1, price: 45 });
      if (tier >= 3) items.push({ k: 'orbs3', n: 1, price: 110 });
      if (tier >= 4) items.push({ k: 'core', n: 1, price: 120 });
      if (tier >= 4) items.push({ k: 'egg', n: 1, price: 160 });
      state.townShop[town.id] = { items: items, sold: {} };
    }
    return state.townShop[town.id];
  }
  function itemPrice(town, it) {
    let mult = 1;
    if (town.bonus === 'orb' && (it.k === 'orbs' || it.k === 'orbs2' || it.k === 'orbs3')) mult *= 0.7;
    if (town.bonus === 'med' && (it.k === 'medkits' || it.k === 'orbs')) mult *= 0.75;
    if (town.bonus === 'scrap' && (it.k === 'scrap' || it.k === 'batt')) mult *= 0.7;
    if (it.k === 'gear') return Math.round((16 + it.g.t * 14) * (1 + it.g.r * 0.85) * mult);
    if (it.k === 'core') return Math.round(it.price * mult);
    return Math.round(it.price * mult);
  }
  function itemLabel(it) {
    if (it.k === 'gear') return it.g.n;
    if (it.k === 'orbs') return '기본 오브 ×' + it.n;
    if (it.k === 'orbs2') return '강화 오브 ×' + it.n;
    if (it.k === 'orbs3') return '고위험 오브 ×' + it.n;
    if (it.k === 'medkits') return '구급키트 ×' + it.n;
    if (it.k === 'scrap') return '고철 ×' + it.n;
    if (it.k === 'batt') return '배터리 ×' + it.n;
    if (it.k === 'core') return '에너지 코어 ×' + it.n;
    if (it.k === 'egg') return '희귀 알 ×1';
    return it.k;
  }
  function itemSub(it) {
    if (it.k === 'gear') return RAR_KO[it.g.r] + ' · ' + gearStatLine(it.g);
    if (it.k === 'orbs') return '포획률 ×1.00';
    if (it.k === 'orbs2') return '포획률 ×1.35';
    if (it.k === 'orbs3') return '포획률 ×1.85';
    if (it.k === 'medkits') return '체력 절반 회복';
    if (it.k === 'scrap') return '제작·해체 재료';
    if (it.k === 'batt') return '제작·강화 재료';
    if (it.k === 'core') return '고급 제작 재료';
    if (it.k === 'egg') return '무작위 친구 부화 · 고등급 확률 ↑';
    return '';
  }
  function openTownVendor(town) {
    if (!town) return;
    closeMap(); closeParty(); closeBounty(); closeForge();
    state.townOpen = true; state.townCur = town;
    $('town-overlay').hidden = false;
    $('town-name').textContent = town.name;
    $('town-desc').textContent = (town.desc || '') + (town.origin ? ' · 시작 거점' : ' · Z' + town.zone + ' 거점');
    const vn = town.npcNames && town.npcNames.vendor ? town.npcNames.vendor : '행상';
    const vName = $('town-vendor-name'); if (vName) vName.textContent = vn;
    const vQuote = $('town-vendor-quote'); if (vQuote) vQuote.textContent = ' · 「' + town.name + '」 보급품을 펼쳤다';
    renderTownShop();
    EVA.sfx.pop();
  }
  function closeTownVendor() { if (!state.townOpen) return; state.townOpen = false; $('town-overlay').hidden = true; }
  function renderTownShop() {
    const town = state.townCur; if (!town) return;
    const st = shopStock(town);
    const tierRow = $('town-tier-row');
    const rep = state.townRep[town.id] || 0;
    tierRow.innerHTML = '<span>구역 <b>Z' + (town.zone || 0) + '</b></span><span>평판 <b>' + rep + '</b></span><span>보유 캡 <b>' + fmt(player.coins) + '</b></span>' +
      (town.bonus && town.bonus !== 'none' && town.bonus !== 'origin' ? '<span class="town-bonus">특화 · ' + ({ scrap: '고철/배터리 -30%', med: '구급품/오브 -25%', orb: '오브 -30%', gear: '장비 제작 등급 ↑', upgrade: '강화 -20%' }[town.bonus] || town.bonus) + '</span>' : '');
    const list = $('town-shop-list'); list.innerHTML = '';
    st.items.forEach((it, i) => {
      const price = itemPrice(town, it);
      const sold = !!st.sold[i];
      const row = document.createElement('div'); row.className = 'town-item' + (sold ? ' sold' : '');
      row.innerHTML = '<div class="ti-txt"><b' + (it.k === 'gear' ? ' style="color:' + rarColCss(it.g.r) + '"' : '') + '>' + esc(itemLabel(it)) + '</b><span>' + esc(itemSub(it)) + '</span></div>' +
        '<button class="ti-buy">' + (sold ? '완료' : '캡 ' + fmt(price)) + '</button>';
      row.querySelector('.ti-buy').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!sold) buyTownItem(i); });
      list.appendChild(row);
    });
  }
  function buyTownItem(i) {
    const town = state.townCur; if (!town) return;
    const st = shopStock(town); const it = st.items[i]; if (!it || st.sold[i]) return;
    const price = itemPrice(town, it);
    if (player.coins < price) { EVA.sfx.deny(); return; }
    if (it.k === 'gear' && player.inv.length >= 24) { EVA.sfx.deny(); queueToast('book', '장비 칸이 가득 찼다', '장비를 해체해 자리를 비워 줘'); return; }
    player.coins -= price; st.sold[i] = 1;
    if (it.k === 'gear') { addGearToInv(it.g); queueToast('bolt', '구매: ' + it.g.n, RAR_KO[it.g.r] + ' · ' + gearStatLine(it.g)); }
    else if (it.k === 'orbs') player.orbs += it.n;
    else if (it.k === 'orbs2') player.orbs2 += it.n;
    else if (it.k === 'orbs3') player.orbs3 += it.n;
    else if (it.k === 'medkits') player.medkits += it.n;
    else if (it.k === 'scrap') player.scrap += it.n;
    else if (it.k === 'batt') player.batt += it.n;
    else if (it.k === 'core') player.core += it.n;
    else if (it.k === 'egg') hatchEgg({ seed: (Math.random() * 0x7fffffff) | 0, elIdx: Math.floor(Math.random() * 6), rar: clamp(rarWeighted(Math.max(2, town.zone), 0.15), 1, 4) });
    EVA.sfx.buy();
    saveStats(); saveTowns(); renderTownShop(); updateHUD(true);
  }

  // ---------------- towns: discovery, reputation, fast travel
  function discoverTown(town, viaSignal) {
    if (!town || state.towns[town.id]) return false;
    state.towns[town.id] = { id: town.id, name: town.name, cx: town.cx, cy: town.cy, zone: town.zone, tier: town.tier, theme: town.theme, themeKo: town.themeKo, bonus: town.bonus, origin: !!town.origin };
    state.townDirty = true;
    saveTowns();
    if (viaSignal) queueToast('home', '신호 포착 · ' + town.name, 'Z' + town.zone + ' 거점 좌표 확보');
    else { queueToast('home', '거점 발견 · ' + town.name, 'Z' + town.zone + ' · 지도에서 빠른 이동 해금'); }
    if (!viaSignal) { EVA.sfx.radio(); addExp(15 + town.zone * 8); }
    addFaction('shelter', 2);
    checkEchoes(); updateStoryDot();
    return true;
  }
  function addRep(townId, n) {
    if (!townId) return;
    state.townRep[townId] = (state.townRep[townId] || 0) + n;
    if (state.townRep[townId] > state.maxRep) state.maxRep = state.townRep[townId];
    checkEchoes();
    saveWorld();
  }
  function checkTownHere() {
    const ch = EVW.peek(state.pcx, state.pcy); if (!ch || !ch.town) return;
    if (ch.town.origin) return;
    if (!state.towns[ch.town.id]) discoverTown(ch.town, false);
  }
  function checkZoneProgress() {
    const d = Math.hypot(player.x / T - 8.5, player.y / T - 8.5);
    const z = EVW.zoneIndexAtDist(d);
    if (z > state.maxZone) {
      state.maxZone = z;
      if (z >= 2) {
        const zi = EVW.zoneInfo(z);
        queueToast('portal', 'Z' + z + ' · ' + zi.ko, 'Lv.' + zi.lv[0] + '~' + zi.lv[1] + ' · 보상 ×' + EVW.zoneMult(z).toFixed(1));
        EVA.sfx.alarm();
      }
      saveWorld(); checkEchoes();
    }
  }
  function warpToTown(id) {
    if (id === '0,0') { teleportHome(); return; }
    const t = state.towns[id]; if (!t) return;
    if (t.origin) { teleportHome(); return; }
    player.x = t.cx * CPX + 8 * T + 8; player.y = t.cy * CPX + 8 * T + 11;
    player.dead = 0; player.kbt = 0; player.dashT = 0; player.iframes = 1.2;
    resetTrail(player.x, player.y);
    followers.forEach((f, i) => { f.x = player.x; f.y = player.y + 15 + i * 13; });
    cam.x = player.x; cam.y = player.y - 8;
    player.lastTx = -999; player.lastTy = -999;
    state.flash = Math.max(state.flash, 0.5);
    savePos(); EVA.sfx.warp(); closeMap(); closeParty(); closeBounty(); closeTownVendor();
    state.pcxInit = false; updateStreaming();
    queueToast('home', t.name, '빠른 이동 완료');
  }
  let mapWarpArm = { id: null, t: 0 };
  function renderTownChips() {
    const box = $('map-towns'); if (!box) return;
    box.innerHTML = '';
    const list = [{ id: '0,0', name: '0호 피난소', zone: 0, origin: true }].concat(
      Object.values(state.towns).filter(t => t.id !== '0,0').sort((a, b) => (a.zone - b.zone) || (Math.hypot(a.cx, a.cy) - Math.hypot(b.cx, b.cy)))
    );
    for (const t of list) {
      const b = document.createElement('button'); b.className = 'town-chip z' + Math.min(6, t.zone || 0) + (mapWarpArm.id === t.id ? ' arm' : '');
      b.innerHTML = '<i>Z' + (t.zone || 0) + '</i><b>' + esc(t.name) + '</b>';
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        const now = Date.now();
        if (mapWarpArm.id === t.id && now - mapWarpArm.t < 3200) { mapWarpArm.id = null; warpToTown(t.id); }
        else {
          mapWarpArm = { id: t.id, t: now };
          renderTownChips(); EVA.sfx.pop();
          setTimeout(() => { if (mapWarpArm.id === t.id && Date.now() - mapWarpArm.t >= 3100) { mapWarpArm.id = null; renderTownChips(); } }, 3200);
        }
      });
      box.appendChild(b);
    }
  }

  // ---------------- encounters: bunker / signal tower / factory
  function spawnEncounterWild(encKey, lvl, rarBonus) {
    const chKey = encKey; const ch = EVW.peek(+chKey.split(',')[0], +chKey.split(',')[1]);
    const z = zoneAtWorld(player.x, player.y);
    const seed = (Math.random() * 0x7fffffff) | 0;
    const elIdx = Math.floor(Math.random() * 6);
    const w = makeWild({ proc: true, sp: -1, seed: seed, elIdx: elIdx, rar: clamp(rarWeighted(Math.max(1, z), rarBonus || 0), 0, 4), tx: 0, ty: 0, encKey: encKey }, lvl, encKey);
    const ang = Math.random() * 6.283, d = rand(26, 54);
    let nx = player.x + Math.cos(ang) * d, ny = player.y + Math.sin(ang) * d;
    if (!freeAt(nx, ny, 5)) { nx = player.x + rand(-20, 20); ny = player.y + rand(20, 34); }
    w.x = nx; w.y = ny; w.homeX = nx; w.homeY = ny; w.wx = nx; w.wy = ny;
    w.state = 'alert'; w.st = 0;
    state.wilds.push(w);
    return w;
  }
  function regEnc(key, type, ids) {
    state.encounters[key] = { key: key, type: type, ids: ids };
  }
  function encKill(w) {
    if (!w.encKey) return null;
    const enc = state.encounters[w.encKey]; if (!enc) return null;
    return enc;
  }
  function checkEncounterDone(encKey) {
    const enc = state.encounters[encKey]; if (!enc) return;
    const alive = state.wilds.some(w => w.encKey === encKey && w.alive);
    if (alive) return;
    delete state.encounters[encKey];
    finishEncounter(enc);
  }
  function finishEncounter(enc) {
    const key = enc.key; const parts = key.split(','); const ch = EVW.peek(+parts[0], +parts[1]);
    const z = ch ? EVW.zoneOfChunk(ch.cx, ch.cy) : zoneAtWorld(player.x, player.y);
    const tier = Math.max(1, z);
    const zm = EVW.zoneMult(z);
    if (enc.type === 'bunker') {
      if (state.bunkers[key]) return;
      state.bunkers[key] = 1; saveWorld();
      const caps = Math.round((40 + tier * 22) * zm * rand(0.9, 1.15));
      player.coins += caps;
      for (let i = 0; i < 4 + tier; i++) spawnPickup(player.x + rand(-14, 14), player.y + rand(-10, 10), 'scrap', randInt(1, 2 + Math.floor(tier / 2)));
      for (let i = 0; i < 1 + Math.floor(tier / 2); i++) spawnPickup(player.x + rand(-14, 14), player.y + rand(-10, 10), 'batt', 1);
      if (tier >= 2 || Math.random() < 0.5) spawnPickup(player.x, player.y, 'core', 1);
      spawnPickup(player.x + rand(-10, 10), player.y, 'gear', makeGear(Math.floor(Math.random() * 3), tier, rarWeighted(tier, 0.10)));
      EVA.sfx.ending(); state.flash = Math.max(state.flash, 0.5);
      queueToast('star', '오염 벙커 정리 완료', 'Z' + z + ' 전리품 ×' + zm.toFixed(1) + ' · 캡 +' + fmt(caps));
      addFaction('steel', 1); grantTape('bunker');
      bountyEvent('boss');
      addExp(Math.round((18 + tier * 8) * zm));
    } else if (enc.type === 'tower') {
      if (state.towers[key]) return;
      state.towers[key] = 1; saveWorld();
      const caps = Math.round((30 + tier * 18) * zm);
      player.coins += caps;
      for (let i = 0; i < 3 + tier; i++) spawnPickup(player.x + rand(-14, 14), player.y + rand(-10, 10), 'scrap', randInt(1, 2));
      spawnPickup(player.x, player.y, 'batt', 2);
      if (tier >= 3) spawnPickup(player.x, player.y, 'core', 1);
      EVA.sfx.radio(); EVA.sfx.ending(); state.flash = Math.max(state.flash, 0.4);
      queueToast('portal', '신호탑 점령 완료', '주변 신호 해금 · 캡 +' + fmt(caps));
      addFaction('tower', 2); grantTape('tower');
      // reveal nearest undiscovered town via signal (scan lattice cells around this chunk)
      const ch2 = ch || { cx: state.pcx, cy: state.pcy };
      let bestT = null, bd = 1e9;
      for (let gy = Math.floor(ch2.cy / 5) - 2; gy <= Math.floor(ch2.cy / 5) + 2; gy++) for (let gx = Math.floor(ch2.cx / 5) - 2; gx <= Math.floor(ch2.cx / 5) + 2; gx++) {
        for (let ox = 1; ox <= 3; ox++) for (let oy = 1; oy <= 3; oy++) {
          const tw = EVW.townAtChunk(gx * 5 + ox, gy * 5 + oy);
          if (!tw || state.towns[tw.id]) continue;
          const dd = Math.hypot(tw.cx - ch2.cx, tw.cy - ch2.cy);
          if (dd < bd) { bd = dd; bestT = tw; }
        }
      }
      if (bestT) discoverTown(bestT, true);
      addExp(Math.round((15 + tier * 6) * zm));
      bountyEvent('shrine');
    } else if (enc.type === 'factory') {
      if (state.factories[key]) return;
      state.factories[key] = 1; saveWorld();
      const caps = Math.round((80 + tier * 30) * zm);
      player.coins += caps;
      for (let i = 0; i < 6 + tier; i++) spawnPickup(player.x + rand(-16, 16), player.y + rand(-10, 10), 'scrap', randInt(2, 3));
      for (let i = 0; i < 2 + Math.floor(tier / 2); i++) spawnPickup(player.x + rand(-14, 14), player.y + rand(-10, 10), 'batt', 1);
      if (tier >= 2) spawnPickup(player.x, player.y, 'core', 1 + Math.floor(tier / 4));
      spawnPickup(player.x + rand(-10, 10), player.y - 6, 'gear', makeGear(Math.floor(Math.random() * 3), tier, rarWeighted(tier, 0.25)));
      spawnPickup(player.x + rand(-10, 10), player.y + 6, 'gear', makeGear(Math.floor(Math.random() * 3), tier, rarWeighted(tier, 0.15)));
      EVA.sfx.ending(); state.flash = Math.max(state.flash, 0.7);
      queueToast('bolt', '폐공장 보스 구역 정리 완료', 'Z' + z + ' 장비 2점 · 캡 +' + fmt(caps));
      addFaction('steel', 2); grantTape('factory');
      addExp(Math.round((30 + tier * 12) * zm));
      bountyEvent('boss');
    }
  }
  function startBunkerEnc(ch, o) {
    const key = ch.key;
    if (state.bunkers[key]) { showBubble('이미 정리된 벙커다', o.x, o.y - 30); return; }
    if (state.encounters[key]) { showBubble('안쪽에서 아직 무언가 움직인다', o.x, o.y - 30); return; }
    const z = EVW.zoneOfChunk(ch.cx, ch.cy), lvl = Math.max(2, ch.level + 1);
    const ids = [];
    const boss = makeBoss({ seed: (Math.random() * 0x7fffffff) | 0, elIdx: Math.floor(Math.random() * 6), rar: clamp(1 + Math.floor(z / 2), 1, 4), lvl: lvl, mini: true, chunkKey: key, x: o.x, y: o.y + 22 });
    boss.encKey = key; state.wilds.push(boss); ids.push(boss.id);
    const nAdd = 2 + Math.min(3, Math.floor(z / 2));
    for (let i = 0; i < nAdd; i++) { const w = spawnEncounterWild(key, lvl, 0.04); ids.push(w.id); }
    boss.encKey = key;
    regEnc(key, 'bunker', ids);
    state.shake = 6; state.flash = Math.max(state.flash, 0.35); EVA.sfx.alarm();
    queueToast('star', '오염 벙커 개방', '경비를 모두 정리하면 전리품이 열린다');
  }
  function startTowerEnc(ch, o) {
    const key = ch.key;
    if (state.towers[key]) { showBubble('이미 점령한 신호탑이다', o.x, o.y - 60); return; }
    if (state.encounters[key]) { showBubble('경비 병력이 아직 남아 있다', o.x, o.y - 60); return; }
    const z = EVW.zoneOfChunk(ch.cx, ch.cy), lvl = Math.max(2, ch.level);
    const ids = [];
    for (let i = 0; i < 4; i++) { const w = spawnEncounterWild(key, lvl, 0.05); ids.push(w.id); }
    regEnc(key, 'tower', ids);
    state.shake = 5; EVA.sfx.alarm();
    queueToast('portal', '신호탑 점령전 시작', '경비 4기리를 모두 정리하라');
  }
  function startFactoryEnc(ch, o) {
    const key = ch.key;
    if (state.factories[key]) { showBubble('이미 점령한 폐공장이다', o.x, o.y - 50); return; }
    if (state.encounters[key]) { showBubble('보스가 아직 살아 있다', o.x, o.y - 50); return; }
    const z = EVW.zoneOfChunk(ch.cx, ch.cy), lvl = Math.max(3, ch.level + 2);
    const b = makeBoss({ seed: (Math.random() * 0x7fffffff) | 0, elIdx: Math.floor(Math.random() * 6), rar: clamp(2 + Math.floor(z / 3), 2, 4), lvl: lvl, mini: false, chunkKey: key, x: o.x, y: o.y + 26 });
    b.encKey = key; state.wilds.push(b);
    regEnc(key, 'factory', [b.id]);
    state.shake = 7; state.flash = Math.max(state.flash, 0.45); EVA.sfx.ending();
    queueToast('bolt', '폐공장 보스 출현', 'Lv.' + lvl + ' · 처치하면 희귀 장비를 떨어뜨린다');
  }

  // ---------------- town NPC runtimes
  function spawnChunkNpcs(ch) {
    for (const n of ch.npcs) {
      state.npcs.push({
        id: n.id, role: n.role || 'flavor', name: n.name || '', style: n.style, x: n.x, y: n.y, home: [n.x, n.y],
        wander: n.wander || 0, dir: 0, wait: rand(0.5, 3), tx: n.x, ty: n.y, talking: 0,
        chunkKey: ch.key, townId: ch.town ? ch.town.id : '0,0'
      });
    }
  }
  function syncTownNpcs() {
    const pcx = state.pcx, pcy = state.pcy, want = {};
    for (let dy = -WILD_R; dy <= WILD_R; dy++) for (let dx = -WILD_R; dx <= WILD_R; dx++) {
      const ch = EVW.peek(pcx + dx, pcy + dy);
      if (!ch || !ch.town) continue;
      want[ch.key] = 1;
      if (!ch._npcSpawned) { ch._npcSpawned = true; spawnChunkNpcs(ch); }
    }
    EVW.eachLoaded(ch => { if (ch._npcSpawned && !want[ch.key]) ch._npcSpawned = false; });
    state.npcs = state.npcs.filter(n => want[n.chunkKey]);
  }
  function townOfNpc(n) {
    if (!n.townId || n.townId === '0,0') { const c = EVW.peek(0, 0); return (c && c.town) || { id: '0,0', name: '0호 피난소', origin: true, zone: 0, tier: 0, cx: 0, cy: 0, bonus: 'none' }; }
    const ps = n.townId.split(','); const ch = EVW.peek(+ps[0], +ps[1]);
    return (ch && ch.town) || null;
  }

  // ------------------------------------------------------------------ creature descriptors
  const RAR_MULT = [
    { hp: 1, dmg: 1, xp: 1, coin: 1, catch: 1 },
    { hp: 1.3, dmg: 1.18, xp: 1.5, coin: 1.5, catch: 0.9 },
    { hp: 1.7, dmg: 1.4, xp: 2.3, coin: 2.2, catch: 0.78 },
    { hp: 2.3, dmg: 1.65, xp: 3.6, coin: 3.3, catch: 0.62 },
    { hp: 3.2, dmg: 1.95, xp: 5.6, coin: 5, catch: 0.5 }
  ];
  const PROC_BASE = {
    hp: [3, 3, 5, 5, 3, 4, 4, 4, 3, 3, 3, 6],
    spd: [22, 36, 26, 19, 24, 34, 26, 22, 32, 34, 20, 14],
    xp: [4, 5, 8, 7, 6, 6, 7, 6, 6, 6, 6, 9],
    coin: [1, 1, 2, 2, 2, 2, 2, 2, 1, 1, 2, 3],
    ai: ['hop', 'melee', 'shoot', 'melee', 'shoot', 'melee', 'melee', 'slam', 'melee', 'melee', 'shoot', 'slam']
  };
  function wildStats(proc, sp, seed, elIdx, rar, lvl) {
    let base, el;
    if (proc) {
      const info = EVS.procInfo(seed, elIdx, rar);
      const a = info.arch;
      base = { hp: PROC_BASE.hp[a], spd: PROC_BASE.spd[a], xp: PROC_BASE.xp[a], coin: PROC_BASE.coin[a], ai: PROC_BASE.ai[a], ko: info.name };
      el = EL_ORDER[elIdx];
    } else {
      const d = SPECIES[sp];
      base = { hp: d.hp, spd: d.spd, xp: d.xp, coin: (d.coins[0] + d.coins[1]) / 2, ai: d.ai, ko: d.ko };
      el = d.el; rar = 0;
    }
    const rm = RAR_MULT[rar] || RAR_MULT[0];
    const l1 = Math.max(0, lvl - 1);
    return {
      el: el, rar: rar, name: base.ko, ai: base.ai, shot: el,
      maxHp: Math.max(2, Math.round(base.hp * rm.hp * (1 + 0.22 * l1 + 0.004 * l1 * l1))),
      spd: base.spd * (1 + Math.min(0.4, lvl * 0.004)),
      dmg: 1 + Math.floor(lvl / 9) + (rar >= 3 ? 1 : 0),
      xp: Math.max(1, Math.round(base.xp * rm.xp * (1 + 0.16 * l1))),
      coins: Math.max(1, Math.round(base.coin * 2 * rm.coin * (1 + 0.2 * l1))),
      catchMult: rm.catch
    };
  }
  // roster entry helpers
  function isProc(r) { return r.p != null; }
  function rarOf(r) { return isProc(r) ? (r.r || 0) : 0; }
  function elNameOf(r) { return isProc(r) ? EL_ORDER[r.e] : SPECIES[r.s].el; }
  function nameOf(r) { return evoNameOf(r, r.ev || 1); }
  function spritesOf(r) { return isProc(r) ? EVS.procSprites(r.p, r.e, r.r) : { frames: EVS.creature[r.s], white: EVS.creatureWhite[r.s] }; }
  function urlOf(r, sc, silh) { return isProc(r) ? EVS.procURL(r.p, r.e, r.r, sc) : EVS.creatureURL(r.s, sc, silh); }
  function rosterByUid(uid) { for (const r of state.party.roster) if (r.u === uid) return r; return null; }
  function leadRoster() { return state.party.active.length ? rosterByUid(state.party.active[0]) : null; }
  function swordElement() { const r = leadRoster(); return r ? elNameOf(r) : null; }
  function litCount() { return Object.keys(state.shrines).length; }

  // ================================================================== v5: 진화 · 융합 · 공명 헬퍼
  function v5norm(r) {
    if (!r) return r;
    let ev = r.ev | 0; if (ev < 1) ev = 1; if (ev > 3) ev = 3; r.ev = ev;
    let st = r.st | 0; if (st < 1) st = 1; if (st > 5) st = 5; r.st = st;
    if (r.h && typeof r.h === 'object') {
      const e2 = clamp(r.h.e2 | 0, 0, 5);
      r.h = { e2: e2, tr: String(r.h.tr || EL_ORDER[e2]), rc: r.h.rc ? String(r.h.rc) : null, nm: String(r.h.nm || '융합체').slice(0, 24), pa: String(r.h.pa || '').slice(0, 24), pb: String(r.h.pb || '').slice(0, 24) };
    } else r.h = null;
    return r;
  }
  function lineageKey(r) { return isProc(r) ? ('a' + EVS.procInfo(r.p, r.e, r.r).arch) : ('s' + r.s); }
  function baseNameOf(r) {
    if (r.h && r.h.nm) return r.h.nm;
    if (isProc(r)) return EVS.procInfo(r.p, r.e, r.r).name;
    return SPECIES[r.s].ko;
  }
  function archWordOf(r) { return isProc(r) ? EVS.PROC_ARCH[EVS.procInfo(r.p, r.e, r.r).arch].ko : V5.SP_WORD[r.s]; }
  function evoNameOf(r, stage) {
    const st = clamp(stage || r.ev || 1, 1, 3);
    const base = baseNameOf(r);
    if (st <= 1) return base;
    if (r.h && r.h.nm) return (st === 2 ? '각성 ' : '정점 ') + base;
    if (!isProc(r)) return V5.SP_EVO[r.s][st - 2];
    return (st === 2 ? '각성 ' : '정점 ') + base;
  }
  function applyMods(m, o) { if (!o) return; for (const k in o) { if (k === 'crit') m[k] += o[k]; else m[k] *= o[k]; } }
  function modsOf(r) {
    const ev = clamp(r.ev | 0, 1, 3) || 1, star = clamp(r.st | 0, 1, 5) || 1;
    const m = { dmg: 1, hp: 1, spd: 1, cd: 1, crit: 0, taken: 1, res: 1, regenSec: 0, sig: false };
    const em = V5.EVO_MULT[ev];
    m.dmg *= em.dmg; m.hp *= em.hp; m.spd *= em.spd; m.cd *= em.cd;
    m.dmg *= V5.STAR_MULT_DMG[star]; m.hp *= V5.STAR_MULT_HP[star];
    if (r.h) {
      // v5: 융합체 기본 보정 (하이브리드 자체의 상승)
      m.dmg *= 1.12; m.hp *= 1.10;
      const tr = V5.TRAITS[r.h.tr] || V5.TRAITS[EL_ORDER[r.h.e2]];
      if (tr) { applyMods(m, tr.mods); if (tr.regenSec && (!m.regenSec || tr.regenSec < m.regenSec)) m.regenSec = tr.regenSec; }
      const rc = r.h.rc ? V5.RECIPE_BY_ID[r.h.rc] : null;
      if (rc) {
        applyMods(m, rc.mods);
        if (rc.regenSec && (!m.regenSec || rc.regenSec < m.regenSec)) m.regenSec = rc.regenSec;
        m.dmg *= 1.15; m.sig = true;
      }
    }
    return m;
  }
  function resonanceInfo() {
    const act = state.party.active.map(rosterByUid).filter(Boolean);
    const cnt = {}, els = {};
    let ef = 0;
    for (const r of act) {
      const e = elNameOf(r); cnt[e] = (cnt[e] || 0) + 1; els[e] = 1;
      if (r.h && r.h.e2 != null) els[EL_ORDER[r.h.e2]] = 1;
      if ((r.ev | 0) >= 2 || r.h) ef++;
    }
    let single = null;
    for (const e of EL_ORDER) if ((cnt[e] || 0) >= 2 && (!single || cnt[e] > single.count)) single = { el: e, count: cnt[e], pct: V5.RES.singlePct[Math.min(3, cnt[e])] };
    const distinct = Object.keys(els).length;
    return { active: act.length, cnt: cnt, single: single, distinct: distinct, harmony: distinct >= V5.RES.harmony.distinct, over: ef >= V5.RES.over.need, ef: ef };
  }
  function resGainMult(ri) {
    ri = ri || resonanceInfo();
    let g = 1;
    if (ri.harmony) g *= V5.RES.harmony.resGain;
    if (ri.over) g *= V5.RES.over.resGain;
    for (const uid of state.party.active) { const r = rosterByUid(uid); if (r) g *= modsOf(r).res; }
    return g;
  }
  function addRes(v) {
    if (!state.started || state.res.overT > 0) return;
    if (state.res.gauge >= 100) return;
    state.res.combatT = 6;
    state.res.gauge = Math.min(100, state.res.gauge + v * resGainMult());
  }
  function antennaSlotUnlocked() {
    let n = V5.PARTY_DEFAULT_UNLOCK;
    for (let s = 5; s <= V5.PARTY_MAX; s++) { const c = V5.SLOT_UNLOCK[s]; if (facLv('antenna') >= c.antenna) n = s; }
    return n;
  }
  function maxPartyUnlocked() { return clamp(Math.max(state.party.unlocked | 0, antennaSlotUnlocked()), V5.PARTY_DEFAULT_UNLOCK, V5.PARTY_MAX); }
  function formationDef() { return V5.FORMATION_BY_ID[state.party.form] || V5.FORMATIONS[0]; }
  function memberModsAgg() {
    const agg = { taken: 1, crit: 0, regenSec: 0, spd: 1, res: 1 };
    for (const uid of state.party.active) { const r = rosterByUid(uid); if (!r) continue; const m = modsOf(r); agg.taken *= m.taken; if (m.crit > agg.crit) agg.crit = m.crit; if (m.regenSec && (!agg.regenSec || m.regenSec < agg.regenSec)) agg.regenSec = m.regenSec; if (m.spd > agg.spd) agg.spd = m.spd; agg.res *= m.res; }
    return agg;
  }
  function setFormation(id) {
    if (!V5.FORMATION_BY_ID[id]) return;
    state.party.form = id; saveParty();
    if (state.partyOpen) renderPartyOverlay();
    updateHUD(true); EVA.sfx.pop();
  }
  function unlockPartySlot(n) {
    n = n | 0;
    if (n <= maxPartyUnlocked() || n > V5.PARTY_MAX) return false;
    // unlock in order
    if (n !== maxPartyUnlocked() + 1) return false;
    const cost = V5.SLOT_UNLOCK[n]; if (!cost) return false;
    if (!(facLv('antenna') >= cost.antenna)) {
      if (player.coins < cost.coins) { EVA.sfx.deny(); return false; }
      player.coins -= cost.coins; saveStats();
    }
    state.party.unlocked = n; saveParty(); updateHUD(true);
    EVA.sfx.lvl(); state.flash = Math.max(state.flash, 0.2);
    queueToast('star', '편대 ' + n + '번째 칸 해금', '최대 ' + V5.PARTY_MAX + '마리까지 함께 싸운다');
    if (state.partyOpen) renderPartyOverlay();
    return true;
  }

  // ---- 진화 ----
  function evoCostOf(r) { const ev = clamp(r.ev | 0, 1, 3) || 1; return ev >= 3 ? null : V5.EVO_COST[ev]; }
  function evoCheck(r) {
    const c = evoCostOf(r);
    if (!c) return { max: true, ok: false, c: null, lv: levelOf(r.x), lack: [] };
    const lv = levelOf(r.x), lack = [];
    if (lv < c.lv) lack.push('Lv.' + c.lv);
    if (c.scrap && player.scrap < c.scrap) lack.push('고철 ' + c.scrap);
    if (c.batt && player.batt < c.batt) lack.push('배터리 ' + c.batt);
    if (c.core && player.core < c.core) lack.push('코어 ' + c.core);
    return { max: false, ok: lack.length === 0, c: c, lv: lv, lack: lack };
  }
  function doEvolve(uid) {
    const r = rosterByUid(uid); if (!r) return false;
    const ck = evoCheck(r);
    if (ck.max || !ck.ok) { EVA.sfx.deny(); return false; }
    const c = ck.c;
    player.scrap -= c.scrap; player.batt -= c.batt; if (c.core) player.core -= c.core;
    r.ev = (clamp(r.ev | 0, 1, 3) || 1) + 1;
    saveStats(); saveParty(); syncFollowers(); updateHUD(true);
    EVA.sfx.lvl(); EVA.sfx.craft();
    state.flash = Math.max(state.flash, 0.26); state.shake = Math.max(state.shake, 3.6); state.hitstop = Math.max(state.hitstop, 0.08);
    const f = followers.find(ff => ff.uid === uid);
    const fx = f ? f.x : player.x, fy = f ? f.y - 8 : player.y - 10;
    const ec = EL[elNameOf(r)];
    state.rings.push({ x: fx, y: fy, r: 6, maxR: 54, t: 0, life: 0.6, col: ec.c2 });
    state.rings.push({ x: fx, y: fy, r: 3, maxR: 34, t: 0, life: 0.5, col: '#ffffff' });
    burstParticles(fx, fy, ec.c, 18, 'spark'); burstParticles(fx, fy - 4, '#ffe27a', 12, 'dot');
    addFloater(fx, fy - 18, '진화!', '#ffe27a', 2, '▲');
    queueToast('star', evoNameOf(r) + ' 진화', V5.EVO_LABEL[r.ev] + ' · ' + V5.EVO_STAT_GAIN[r.ev - 1]);
    state.v5.evoPick = uid;
    if (state.partyOpen) renderPartyOverlay();
    checkEchoes();
    return true;
  }

  // ---- 융합 / 합체 ----
  function sameLineage(a, b) {
    if (isProc(a) !== isProc(b)) return false;
    if (isProc(a)) { if (a.p !== b.p || a.e !== b.e) return false; }
    else if (a.s !== b.s) return false;
    const ha = a.h ? a.h.e2 : -1, hb = b.h ? b.h.e2 : -1;
    return ha === hb;
  }
  function pairKeyIdx(e1, e2) { const i = EL_ORDER.indexOf(e1), j = EL_ORDER.indexOf(e2); return [Math.min(i, j), Math.max(i, j)]; }
  function fusionInfo(a, b) {
    if (!a || !b || a.u === b.u) return null;
    if (state.party.roster.length < 2) return null;
    const same = sameLineage(a, b);
    const eA = elNameOf(a), eB = elNameOf(b);
    const iA = EL_ORDER.indexOf(eA), iB = EL_ORDER.indexOf(eB);
    const evoBase = Math.max(a.ev | 0 || 1, b.ev | 0 || 1);
    if (same) {
      const stMax = Math.max(a.st | 0 || 1, b.st | 0 || 1);
      const ok = stMax < 5;
      const star = Math.min(5, stMax + 1);
      const lvlB = levelOf(b.x);
      const expGain = Math.round(b.x * 0.45 + expForLevel(lvlB) * 0.35);
      const rNew = isProc(a) ? Math.min(4, Math.max(a.r | 0, b.r | 0) + (Math.max(a.r | 0, b.r | 0) < 4 ? 1 : 0)) : null;
      const res = { ok: ok, kind: 'same', a: a, b: b, name: evoNameOf(a, evoBase), evo: evoBase, star: star, starTxt: '★' + star, expGain: expGain, rNew: rNew, e1: eA, e2: a.h ? EL_ORDER[a.h.e2] : null, h: a.h, trait: a.h ? (V5.TRAITS[a.h.tr] || null) : null, recipe: a.h && a.h.rc ? V5.RECIPE_BY_ID[a.h.rc] : null, lvlBefore: levelOf(a.x), lvlAfter: levelOf(Math.min(100000000, a.x + expGain)), sig: modsOf(a).sig };
      if (!ok) res.reason = '이미 최대 성급(★5)이다';
      return res;
    }
    // 이종 융합 → 하이브리드 잔향체
    const ka = lineageKey(a), kb = lineageKey(b);
    const recipe = V5.recipeFor(ka, kb);
    const e1 = eA, e2 = eB;
    const tr = V5.TRAITS[e2];
    let nm;
    if (recipe) nm = recipe.name;
    else if (iA === iB) nm = '공명 ' + archWordOf(a);
    else { const pk = pairKeyIdx(e1, e2); nm = V5.COMB[EL_ORDER[pk[0]] + '|' + EL_ORDER[pk[1]]] + ' ' + archWordOf(a); }
    const h = { e2: EL_ORDER.indexOf(e2), tr: e2, rc: recipe ? recipe.id : null, nm: nm, pa: baseNameOf(a), pb: baseNameOf(b) };
    const expGain = Math.round(b.x * 0.4);
    const preview = { u: '__pv', s: a.s, p: a.p, e: a.e, r: a.r, x: a.x, ev: evoBase, st: Math.max(a.st | 0 || 1, b.st | 0 || 1), h: h };
    const mB = modsOf(preview);
    return { ok: true, kind: 'hybrid', a: a, b: b, name: evoNameOf(preview, evoBase), baseName: nm, evo: evoBase, star: preview.st, starTxt: preview.st > 1 ? '★' + preview.st : '', expGain: expGain, e1: e1, e2: e2, h: h, h2: { e2: h.e2, tr: h.tr, rc: h.rc, nm: h.nm, pa: h.pa, pb: h.pb }, trait: tr, recipe: recipe, lvlBefore: levelOf(a.x), lvlAfter: levelOf(Math.min(100000000, a.x + expGain)), mods: mB, sig: mB.sig, rNew: isProc(a) && isProc(b) ? Math.max(a.r | 0, b.r | 0) : null };
  }
  function doFusion(uidA, uidB, skipConfirm) {
    const a = rosterByUid(uidA), b = rosterByUid(uidB);
    const pv = fusionInfo(a, b);
    if (!pv || !pv.ok) { EVA.sfx.deny(); return false; }
    if (!skipConfirm) {
      const lines = [];
      lines.push('재료 ' + nameOf(b) + ' 1마리가 소모된다.');
      lines.push('결과: ' + pv.name + (pv.starTxt ? ' ' + pv.starTxt : '') + (pv.evo > 1 ? ' · 진화 ' + V5.EVO_ROMAN[pv.evo] : ''));
      if (pv.kind === 'hybrid') lines.push('승계 특성: [' + pv.trait.ko + '] ' + pv.trait.desc + (pv.recipe ? ' · 시그니처 「' + pv.recipe.name + '」' : ''));
      else lines.push('승급 보상: 경험치 +' + pv.expGain + (pv.rNew != null ? ' · 등급 상승' : '') + (pv.kind === 'same' && pv.evo >= 1 ? '' : ''));
      if (state.party.active.indexOf(b.u) >= 0) lines.push('※ ' + nameOf(b) + '은(는) 출격 중이라 편대에서 빠진다.');
      if (state.party.active.indexOf(a.u) >= 0) lines.push('※ ' + nameOf(a) + '의 출격 자리는 유지된다.');
      openConfirm(pv.kind === 'same' ? '동종 합체 · 승급' : '이종 융합 · 하이브리드', lines.join('\n'), function () { doFusion(uidA, uidB, true); }, pv.kind === 'same' ? '합체 실행' : '융합 실행');
      return true;
    }
    // ---- execute
    a.ev = pv.evo; a.st = pv.star;
    if (pv.kind === 'same') {
      a.x = Math.min(100000000, a.x + pv.expGain);
      if (pv.rNew != null) a.r = pv.rNew;
    } else {
      a.h = pv.h2;
      a.x = Math.min(100000000, a.x + pv.expGain);
      if (pv.rNew != null) a.r = pv.rNew;
    }
    const bi = state.party.roster.indexOf(b); if (bi >= 0) state.party.roster.splice(bi, 1);
    const ai = state.party.active.indexOf(b.u); if (ai >= 0) state.party.active.splice(ai, 1);
    state.fused++;
    state.v5.fuA = null; state.v5.fuB = null;
    saveWorld(); saveParty(); saveStats(); syncFollowers(); updateHUD(true);
    EVA.sfx.lvl(); EVA.sfx.shrine();
    state.flash = Math.max(state.flash, 0.34); state.shake = Math.max(state.shake, 5.2); state.hitstop = Math.max(state.hitstop, 0.11);
    const f = followers.find(ff => ff.uid === a.u); const fx = f ? f.x : player.x, fy = f ? f.y - 8 : player.y - 12;
    const c1 = EL[pv.e1].c, c2 = pv.e2 ? EL[pv.e2].c : '#ffffff';
    state.rings.push({ x: fx, y: fy, r: 5, maxR: 64, t: 0, life: 0.7, col: c1 });
    state.rings.push({ x: fx, y: fy, r: 4, maxR: 48, t: 0, life: 0.6, col: c2 });
    burstParticles(fx, fy, c1, 20, 'spark'); burstParticles(fx, fy, c2, 16, 'spark'); burstParticles(fx, fy - 4, '#ffffff', 10, 'dot');
    addFloater(fx, fy - 20, pv.kind === 'same' ? '승급 ★' + pv.star : '융합!', '#ffe27a', 2, '▲');
    queueToast(pv.kind === 'same' ? 'bolt' : 'star', pv.kind === 'same' ? '합체 승급 · ' + pv.name + ' ★' + pv.star : '융합 탄생 · ' + pv.name,
      pv.kind === 'hybrid' ? (EL[pv.e1].ko + '×' + EL[pv.e2].ko + (pv.recipe ? ' 시그니처' : ' 하이브리드') + ' · [' + pv.trait.ko + ']') : ('경험치 +' + pv.expGain + (pv.rNew != null ? ' · 등급 상승' : '')));
    if (state.v5.evoPick === b.u) state.v5.evoPick = null;
    if (state.partyOpen) renderPartyOverlay();
    checkEchoes();
    return true;
  }

  // ---- 129.4 MHz 오버드라이브 ----
  function triggerOverdrive() {
    if (!state.started || isPaused() || player.dead > 0) return false;
    if (state.res.gauge < 100) { EVA.sfx.deny(); return false; }
    const el = swordElement() || 'fire';
    const od = V5.OD[el] || V5.OD.fire;
    const act = state.party.active.map(rosterByUid).filter(Boolean);
    let bestDmg = 1; for (const r of act) bestDmg = Math.max(bestDmg, modsOf(r).dmg);
    state.res.gauge = 0; state.res.overT = V5.RES.overT; state.res.combo = 0; state.res.count++;
    state.hitstop = 0.12; state.shake = Math.max(state.shake, 8.5); state.flash = Math.max(state.flash, 0.32);
    EVA.sfx.ending(); EVA.sfx.lvl();
    const px = player.x, py = player.y - 6;
    state.waves.push({ x: px, y: py, t: 0, life: 0.75, r0: 14, r1: 152, col: od.c, col2: od.c2 });
    state.waves.push({ x: px, y: py, t: 0, life: 0.6, r0: 6, r1: 88, col: '#ffffff', col2: od.c2 });
    burstParticles(px, py, od.c, 30, 'spark'); burstParticles(px, py, od.c2, 18, 'dot');
    addFloater(px, py - 26, '129.4!', od.c2, 2, '▲');
    const base = Math.max(4, Math.round((swordDmg() * 2.2 + 6) * Math.min(2.6, 0.55 + bestDmg * 0.7)));
    let hitN = 0;
    if (el === 'ice') {
      // 연쇄 번개: 가까운 최대 5마리
      const list = [];
      for (const w of state.wilds) {
        if (!w.alive || w.inOrb || (!w.boss && w.weakened)) continue;
        if (w.boss && w.state === 'intro') continue;
        const d = Math.hypot(w.x - px, wcy(w) - py);
        if (d < 170) list.push({ w: w, d: d });
      }
      list.sort((p, q) => p.d - q.d);
      let prev = { x: px, y: py };
      for (const it of list.slice(0, 5)) {
        const w = it.w;
        state.rings.push({ x: w.x, y: wcy(w), r: 4, maxR: 34, t: 0, life: 0.4, col: od.c });
        burstParticles(w.x, wcy(w), od.c2, 10, 'spark');
        w.stunT = Math.max(w.stunT || 0, 0.9);
        applyWildDamage(w, Math.round(base * 1.5), 'ice', 'over');
        hitN++;
        prev = { x: w.x, y: wcy(w) };
      }
    } else {
      const R = el === 'rock' ? 115 : el === 'fire' ? 130 : 150;
      for (const w of state.wilds.slice()) {
        if (!w.alive || w.inOrb || (!w.boss && w.weakened)) continue;
        if (w.boss && w.state === 'intro') continue;
        const d = Math.hypot(w.x - px, wcy(w) - py);
        if (d > R + (w.boss ? 10 * w.scale : 0)) continue;
        let dmg = base;
        if (el === 'fire') dmg = Math.round(base * 1.15);
        else if (el === 'rock') { dmg = Math.round(base * 1.25); if (!w.boss) { w.stunT = Math.max(w.stunT || 0, 0.35); } }
        else if (el === 'wind') dmg = Math.round(base * 0.9);
        else if (el === 'water') dmg = Math.round(base * 0.65);
        applyWildDamage(w, dmg, el, 'over');
        hitN++;
      }
    }
    if (el === 'water') {
      player.shieldT = 5; player.hp = Math.min(player.maxHp, player.hp + 1);
      addFloater(px, py - 40, '보호막', '#8fd8ff', 1, null); saveStats();
    } else if (el === 'grass') {
      player.hp = Math.min(player.maxHp, player.hp + 3);
      for (const f of followers) { f.hp = f.maxHp || f.hp; f.downT = 0; f.hurtT = 1.2; }
      burstHearts(px, py - 10, 6); saveStats();
    } else if (el === 'wind') {
      player.stamina = 3; player.dashCd = 0;
    }
    state.res.lastEl = el; state.res.lastHit = hitN;
    // 129.4 발동 문구는 다른 토스트를 기다리지 않고 즉시 표시
    state.toastQ.length = 0; state.toastCur = null; state.toastT = 0; $('toast').hidden = true;
    queueToast('bolt', '129.4 MHz · ' + od.ko, od.desc + (hitN ? ' · ' + hitN + '마리 적중' : ''));
    updateToast(0);
    updateHUD(true);
    return true;
  }

  // ------------------------------------------------------------------ save / load
  function loadAll() {
    try {
      const o = jget(K.opts);
      if (o) { if (o.muted) state._muted = true; if (o.started) state.optsStarted = true; }
      if (typeof savedWorld.time === 'number') state.timeOfDay = savedWorld.time;
      if (typeof savedWorld.bless === 'number') state.bless = savedWorld.bless;
      if (typeof savedWorld.maxDist === 'number') state.maxDist = savedWorld.maxDist;
      if (typeof savedWorld.riftClears === 'number') state.riftClears = savedWorld.riftClears;
      if (typeof savedWorld.riftNext === 'number') state.riftNext = savedWorld.riftNext;
      if (typeof savedWorld.fused === 'number') state.fused = savedWorld.fused;
      if (typeof savedWorld.maxZone === 'number') state.maxZone = Math.max(0, savedWorld.maxZone | 0);
      if (typeof savedWorld.maxRep === 'number') state.maxRep = Math.max(0, savedWorld.maxRep | 0);
      if (typeof savedWorld.craftCount === 'number') state.craftCount = Math.max(0, savedWorld.craftCount | 0);
      if (typeof savedWorld.equipCount === 'number') state.equipCount = Math.max(0, savedWorld.equipCount | 0);
      if (Array.isArray(savedWorld.bunkers)) for (const k of savedWorld.bunkers.slice(0, 400)) state.bunkers[k] = 1;
      if (Array.isArray(savedWorld.towers)) for (const k of savedWorld.towers.slice(0, 200)) state.towers[k] = 1;
      if (Array.isArray(savedWorld.factories)) for (const k of savedWorld.factories.slice(0, 200)) state.factories[k] = 1;
      if (savedWorld.rep && typeof savedWorld.rep === 'object') for (const k in savedWorld.rep) state.townRep[k] = Math.max(0, Math.min(999, savedWorld.rep[k] | 0));
      if (Array.isArray(savedWorld.rifts)) for (const rf of savedWorld.rifts) {
        if (rf && typeof rf.cx === 'number' && typeof rf.cy === 'number') state.rifts[rf.cx + ',' + rf.cy] = { cx: rf.cx, cy: rf.cy, el: rf.el | 0, seed: rf.seed | 0, lvl: Math.max(1, rf.lvl | 0), st: 'portal' };
      }
      const st = jget(K.stats);
      if (st) {
        if (typeof st.coins === 'number') player.coins = Math.max(0, st.coins);
        if (typeof st.orbs === 'number') player.orbs = Math.max(0, st.orbs | 0);
        if (typeof st.orbs2 === 'number') player.orbs2 = Math.max(0, st.orbs2 | 0);
        if (typeof st.orbs3 === 'number') player.orbs3 = Math.max(0, st.orbs3 | 0);
        if (typeof st.orbTier === 'number') player.orbTier = clamp(st.orbTier | 0, 0, 2);
        if (typeof st.scrap === 'number') player.scrap = Math.max(0, st.scrap | 0);
        if (typeof st.batt === 'number') player.batt = Math.max(0, st.batt | 0);
        if (typeof st.core === 'number') player.core = Math.max(0, st.core | 0);
        if (typeof st.medkits === 'number') player.medkits = Math.max(0, Math.min(99, st.medkits | 0));
        if (typeof st.sword === 'number') player.sword = Math.max(1, st.sword | 0);
        if (typeof st.maxHp === 'number') player.baseHp = Math.max(4, st.maxHp | 0);
        if (st.gear && typeof st.gear === 'object') {
          for (const k of SLOT_KEYS) player.gear[k] = normGear(st.gear[k]);
        }
        if (Array.isArray(st.inv)) for (const g of st.inv.slice(0, 24)) { const ng = normGear(g); if (ng) player.inv.push(ng); }
        applyGearHp();
        if (typeof st.hp === 'number') player.hp = Math.max(1, Math.min(player.maxHp, st.hp));
      }
      const p = jget(K.pos);
      if (p && typeof p.x === 'number' && typeof p.y === 'number') {
        if (isFinite(p.x) && isFinite(p.y)) {
          let sx = p.x, sy = p.y;
          if (!freeAt(sx, sy, 5)) {
            // nudge to the nearest free spot instead of resetting to the village
            outer: for (let r = 4; r <= 48; r += 4) {
              for (let dy = -r; dy <= r; dy += 8) for (let dx = -r; dx <= r; dx += 8) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
                if (freeAt(sx + dx, sy + dy, 5)) { sx += dx; sy += dy; break outer; }
              }
            }
          }
          if (freeAt(sx, sy, 5)) { player.x = sx; player.y = sy; }
        }
      }
      const party = jget(K.party);
      if (party && Array.isArray(party.roster)) {
        state.party.seq = Math.max(1, party.seq | 0);
        const seen = {};
        for (const r of party.roster) {
          if (!r || typeof r.u !== 'string' || seen[r.u]) continue;
          if (state.party.roster.length >= MAX_ROSTER) break;
          if (r.p != null) {
            if (typeof r.p !== 'number' || r.e < 0 || r.e > 5) continue;
            const rr = clamp(r.r | 0, 0, 4);
            state.party.roster.push(v5norm({ u: r.u, p: r.p | 0, e: r.e | 0, r: rr, x: Math.max(0, r.x | 0), ev: r.ev, st: r.st, h: r.h }));
          } else {
            if (typeof r.s !== 'number' || r.s < 0 || r.s >= SPECIES.length) continue;
            state.party.roster.push(v5norm({ u: r.u, s: r.s | 0, x: Math.max(0, r.x | 0), ev: r.ev, st: r.st, h: r.h }));
          }
          seen[r.u] = 1;
        }
        if (typeof party.unl === 'number') state.party.unlocked = clamp(party.unl | 0, V5.PARTY_DEFAULT_UNLOCK, V5.PARTY_MAX);
        if (typeof party.form === 'string' && V5.FORMATION_BY_ID[party.form]) state.party.form = party.form;
        if (Array.isArray(party.active)) {
          for (const uid of party.active) {
            if (state.party.active.length >= maxPartyUnlocked()) break;
            if (rosterByUid(uid) && state.party.active.indexOf(uid) < 0) state.party.active.push(uid);
          }
        }
      }
      const dx = jget(K.dex);
      if (dx) {
        if (Array.isArray(dx.sp)) for (const id of dx.sp) if (id >= 0 && id < SPECIES.length) state.dex.sp[id] = 1;
        if (Array.isArray(dx.ar)) for (const id of dx.ar) if (id >= 0 && id < 12) state.dex.ar[id] = 1;
        if (Array.isArray(dx.rr)) for (const id of dx.rr) if (id >= 0 && id <= 4) state.dex.rr[id] = 1;
        if (Array.isArray(dx.sd)) for (const sd of dx.sd) { if (state.dex.seedCount < 500) { state.dex.seeds[sd] = 1; state.dex.seedCount++; } }
        if (typeof dx.c === 'number') state.dex.caught = dx.c;
      }
      const ch = jget(K.chunks);
      if (ch) {
        if (Array.isArray(ch.lit)) for (const it of ch.lit) { const [k, el] = String(it).split(':'); if (k) state.shrines[k] = el || 'grass'; }
        if (Array.isArray(ch.seen)) for (const it of ch.seen) { const [k, el] = String(it).split(':'); if (k) state.shrineSeen[k] = el || 'grass'; }
        if (Array.isArray(ch.chest)) for (const k of ch.chest) state.chests[k] = 1;
        if (Array.isArray(ch.alt)) for (const k of ch.alt) state.altars[k] = 1;
        if (Array.isArray(ch.vis)) for (const k of ch.vis) { if (!state.visited[k]) { state.visited[k] = 1; state.visitedArr.push(k); } }
      }
      const bq = jget(K.bounty);
      if (bq && Array.isArray(bq.list) && bq.list.length) {
        state.bountyTier = Math.max(1, bq.tier | 0);
        state.bounties = bq.list.slice(0, 3).map(b => ({ t: b.t, el: b.el | 0, need: Math.max(1, b.need | 0), prog: Math.max(0, b.prog | 0), base: b.base | 0, tier: Math.max(1, b.tier | 0), coins: b.coins | 0, orbs: b.orbs | 0, exp: b.exp | 0, scrap: Math.max(0, b.scrap | 0) }));
      }
      const sr = jget(K.story);
      if (sr) {
        state.story.stage = clamp(sr.stage | 0, 0, 5);
        if (Array.isArray(sr.beats)) for (const b of sr.beats) state.story.beats[b] = 1;
        if (Array.isArray(sr.echoes)) for (const e of sr.echoes) state.story.echoes[e] = 1;
        if (Array.isArray(sr.unread)) for (const u of sr.unread) state.story.unread[u] = 1;
        if (sr.choice === 'seal' || sr.choice === 'open') state.story.choice = sr.choice;
      }
      const tw = jget(K.towns);
      if (tw) {
        if (Array.isArray(tw.list)) for (const t of tw.list) {
          if (!t || typeof t.id !== 'string') continue;
          state.towns[t.id] = { id: t.id, name: String(t.name || '거점').slice(0, 24), cx: t.cx | 0, cy: t.cy | 0, zone: clamp(t.zone | 0, 0, 20), tier: clamp(t.tier | 0, 0, 9), theme: t.theme || 'scrap', themeKo: t.themeKo || '', bonus: t.bonus || 'none', origin: !!t.origin };
        }
        if (tw.shop && typeof tw.shop === 'object') {
          for (const k in tw.shop) {
            const sh = tw.shop[k];
            if (!sh || !Array.isArray(sh.items)) continue;
            state.townShop[k] = { items: sh.items.slice(0, 16).map(it => it && it.k === 'gear' ? { k: 'gear', g: normGear(it.g) } : { k: it.k, n: it.n | 0, price: it.price | 0 }).filter(Boolean), sold: sh.sold || {} };
          }
        }
        if (Array.isArray(tw.radio)) for (const k of tw.radio.slice(0, 200)) state.radioLog[k] = 1;
      }
      // ---- v4 save keys (defaults used when an older v3.x save lacks them)
      const bs = jget(K.base);
      if (bs) {
        if (bs.fac && typeof bs.fac === 'object') for (const f of FACILITIES) state.base.fac[f.id] = clamp(bs.fac[f.id] | 0, 0, f.max);
        if (bs.faction && typeof bs.faction === 'object') for (const k in state.base.faction) state.base.faction[k] = clamp(bs.faction[k] | 0, 0, 999);
        state.base.enhCount = Math.max(0, bs.enhCount | 0);
        state.base.rerollCount = Math.max(0, bs.rerollCount | 0);
        state.base.baseCount = Math.max(0, bs.baseCount | 0);
      }
      const dp = jget(K.dispatch);
      if (dp) {
        state.dispatch.seq = Math.max(1, dp.seq | 0);
        state.dispatch.doneCount = Math.max(0, dp.doneCount | 0);
        if (Array.isArray(dp.items)) for (const it of dp.items.slice(0, 3)) {
          if (!it || typeof it.uid !== 'string') continue;
          const m = MISSIONS.find(x => x.id === it.mid); if (!m) continue;
          state.dispatch.items.push({ id: String(it.id || ('d' + (state.dispatch.seq++))), uid: it.uid, mid: m.id, startAt: +it.startAt || Date.now(), endAt: +it.endAt || Date.now(), dur: m.dur });
        }
      }
      const tpj = jget(K.tapes);
      if (tpj) {
        if (Array.isArray(tpj.own)) for (const id of tpj.own) { if (TAPES.some(x => x.id === id)) state.tapes[id] = 1; }
        if (Array.isArray(tpj.unread)) for (const id of tpj.unread) { if (state.tapes[id]) state.tapesUnread[id] = 1; }
      }
      const acj = jget(K.ach);
      if (acj) {
        if (Array.isArray(acj.done)) for (const id of acj.done) if (ACHS.some(a => a.id === id)) state.ach.done[id] = 1;
        if (Array.isArray(acj.claimed)) for (const id of acj.claimed) if (state.ach.done[id]) state.ach.claimed[id] = 1;
      }
      const bbj = jget(K.bountyboss);
      if (bbj) {
        if (bbj.dead && typeof bbj.dead === 'object') for (const id of Object.keys(bbj.dead)) if (BOSSES.some(b => b.id === id)) state.bountyBoss[id] = +bbj.dead[id] || 1;
        if (typeof bbj.track === 'string' && BOSSES.some(b => b.id === bbj.track) && !state.bountyBoss[bbj.track]) state.huntTrack = bbj.track;
      }
      applyGearHp();
    } catch (e) { }
    if (!state.bounties.length) { state.bounties = [rollBounty(1), rollBounty(1), rollBounty(2)]; }
  }
  function saveWorld() {
    lsSet(K.world, JSON.stringify({
      v: 3, seed: WORLD_SEED, time: Math.round(state.timeOfDay * 1000) / 1000, bless: state.bless, maxDist: Math.round(state.maxDist),
      riftClears: state.riftClears, riftNext: Math.max(1, Math.round(state.riftNext)), fused: state.fused,
      maxZone: state.maxZone, maxRep: state.maxRep, craftCount: state.craftCount, equipCount: state.equipCount,
      bunkers: Object.keys(state.bunkers).slice(-400), towers: Object.keys(state.towers).slice(-200), factories: Object.keys(state.factories).slice(-200),
      rep: state.townRep,
      rifts: Object.values(state.rifts).map(rf => ({ cx: rf.cx, cy: rf.cy, el: rf.el, seed: rf.seed, lvl: rf.lvl }))
    }));
  }
  function saveTowns() {
    const list = Object.values(state.towns).slice(-120).map(t => ({ id: t.id, name: t.name, cx: t.cx, cy: t.cy, zone: t.zone, tier: t.tier, theme: t.theme, themeKo: t.themeKo, bonus: t.bonus, origin: !!t.origin }));
    const shop = {};
    for (const t of list) if (state.townShop[t.id]) shop[t.id] = state.townShop[t.id];
    lsSet(K.towns, JSON.stringify({ list: list, shop: shop, radio: Object.keys(state.radioLog).slice(-200) }));
    state.townDirty = false;
  }
  function savePos() { if (state.started) lsSet(K.pos, JSON.stringify({ x: Math.round(player.x), y: Math.round(player.y) })); }
  function saveStats() {
    lsSet(K.stats, JSON.stringify({
      coins: Math.round(player.coins), orbs: player.orbs, orbs2: player.orbs2, orbs3: player.orbs3, orbTier: player.orbTier,
      scrap: player.scrap, batt: player.batt, core: player.core, medkits: player.medkits,
      sword: player.sword, maxHp: player.baseHp, hp: Math.max(1, player.hp),
      gear: player.gear, inv: player.inv.slice(0, 24)
    }));
  }
  function saveParty() {
    lsSet(K.party, JSON.stringify({ seq: state.party.seq, roster: state.party.roster, active: state.party.active, unl: Math.max(state.party.unlocked | 0, antennaSlotUnlocked()), form: state.party.form }));
  }
  function saveDex() {
    lsSet(K.dex, JSON.stringify({
      sp: Object.keys(state.dex.sp).map(Number), ar: Object.keys(state.dex.ar).map(Number), rr: Object.keys(state.dex.rr).map(Number),
      sd: Object.keys(state.dex.seeds).slice(0, 500).map(Number), c: state.dex.caught
    }));
  }
  function saveChunks() {
    lsSet(K.chunks, JSON.stringify({
      lit: Object.keys(state.shrines).map(k => k + ':' + state.shrines[k]),
      seen: Object.keys(state.shrineSeen).slice(-400).map(k => k + ':' + state.shrineSeen[k]),
      chest: Object.keys(state.chests).slice(-600), alt: Object.keys(state.altars).slice(-300),
      vis: state.visitedArr.slice(-2600)
    }));
    state.visitedDirty = false;
  }
  function saveBounty() { lsSet(K.bounty, JSON.stringify({ tier: state.bountyTier, list: state.bounties })); }
  function saveOpts() { lsSet(K.opts, JSON.stringify({ muted: EVA.isMuted(), started: state.started || !!state.optsStarted })); }
  function saveStory() {
    lsSet(K.story, JSON.stringify({
      stage: state.story.stage, beats: Object.keys(state.story.beats), echoes: Object.keys(state.story.echoes),
      unread: Object.keys(state.story.unread), choice: state.story.choice
    }));
  }
  function saveBase() {
    lsSet(K.base, JSON.stringify({ fac: state.base.fac, faction: state.base.faction, enhCount: state.base.enhCount, rerollCount: state.base.rerollCount, baseCount: state.base.baseCount }));
  }
  function saveDispatch() {
    lsSet(K.dispatch, JSON.stringify({ seq: state.dispatch.seq, doneCount: state.dispatch.doneCount, items: state.dispatch.items }));
  }
  function saveTapes() {
    lsSet(K.tapes, JSON.stringify({ own: Object.keys(state.tapes), unread: Object.keys(state.tapesUnread) }));
  }
  function saveAch() {
    lsSet(K.ach, JSON.stringify({ done: Object.keys(state.ach.done), claimed: Object.keys(state.ach.claimed) }));
  }
  function saveBountyBoss() {
    lsSet(K.bountyboss, JSON.stringify({ dead: state.bountyBoss, track: state.huntTrack }));
  }
  function flushSaves() {
    if (!state.started) return;
    savePos(); saveStats(); saveOpts(); saveParty(); saveWorld(); saveBounty(); saveStory();
    saveBase(); saveDispatch(); saveTapes(); saveAch(); saveBountyBoss();
    if (state.visitedDirty) saveChunks();
    if (state.townDirty) saveTowns();
  }

  // ------------------------------------------------------------------ helpers: tiles, world
  function walkable(tx, ty) { return EVW.walkable(tx, ty); }
  function freeAt(px, py, r) {
    const pts = [[-r, -r], [r, -r], [-r, r], [r, r], [0, 0]];
    for (let k = 0; k < pts.length; k++) {
      const tx = Math.floor((px + pts[k][0]) / T), ty = Math.floor((py + pts[k][1]) / T);
      if (!walkable(tx, ty)) return false;
    }
    return true;
  }
  function moveEnt(e, dx, dy, r) {
    r = r || 5;
    if (dx !== 0) { if (freeAt(e.x + dx, e.y, r)) e.x += dx; else if (freeAt(e.x + dx * 0.4, e.y, r)) e.x += dx * 0.4; }
    if (dy !== 0) { if (freeAt(e.x, e.y + dy, r)) e.y += dy; else if (freeAt(e.x, e.y + dy * 0.4, r)) e.y += dy * 0.4; }
  }
  function dirAngle(d) { return d === 0 ? Math.PI / 2 : d === 1 ? Math.PI : d === 2 ? -Math.PI / 2 : 0; }
  // v4.1 — 밤 구간 제거: 시간이 흘러도 화면을 어둡게 덮지 않는다(항상 밝고 잘 보이는 고시인성 조명 유지).
  function nightAmount(t) { return 0; }
  function sunsetAmount(t) {
    if (t > 0.36 && t < 0.60) return Math.sin(Math.PI * (t - 0.36) / 0.24);
    if (t > 0.90 && t < 1.0) return Math.sin(Math.PI * (t - 0.90) / 0.10) * 0.45;
    if (t < 0.04) return Math.sin(Math.PI * (t + 0.10) / 0.14) * 0.45;
    return 0;
  }
  function nearbyChunks(radius) {
    const out = [];
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      const ch = EVW.peek(state.pcx + dx, state.pcy + dy);
      if (ch) out.push(ch);
    }
    return out;
  }
  function hexA(hex, a) {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a.toFixed(3) + ')';
  }

  // ------------------------------------------------------------------ streaming / visited
  function markVisited(pcx, pcy) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const k = (pcx + dx) + ',' + (pcy + dy);
      if (!state.visited[k]) {
        state.visited[k] = 1; state.visitedArr.push(k); state.visitedDirty = true;
        if (state.visitedArr.length > 2600) { const old = state.visitedArr.shift(); delete state.visited[old]; }
      }
    }
  }
  function onChunkLoaded(ch) {
    if (!ch._inited) {
      ch._inited = true;
      if (ch.shrine && !state.shrineSeen[ch.key] && state.visited[ch.key]) { state.shrineSeen[ch.key] = ch.shrine.el; saveChunks(); }
    }
    const rf = state.rifts[ch.key];
    if (rf && rf.st === 'portal' && !ch.portal) EVW.addPortal(ch);
  }
  function updateStreaming() {
    const pcx = Math.floor(player.x / CPX), pcy = Math.floor(player.y / CPX);
    if (pcx !== state.pcx || pcy !== state.pcy || !state.pcxInit) {
      const firstInit = !state.pcxInit;
      state.pcx = pcx; state.pcy = pcy; state.pcxInit = true;
      markVisited(pcx, pcy);
      state.loadQueue = [];
      for (let dy = -LOAD_R; dy <= LOAD_R; dy++) for (let dx = -LOAD_R; dx <= LOAD_R; dx++) {
        const cx = pcx + dx, cy = pcy + dy;
        if (!EVW.peek(cx, cy)) state.loadQueue.push([cx, cy, dx * dx + dy * dy]);
      }
      state.loadQueue.sort((a, b) => a[2] - b[2]);
      EVW.releaseFar(pcx, pcy, 3);
      // ensure any already-loaded chunk inside wild radius is inited
      for (let dy = -WILD_R; dy <= WILD_R; dy++) for (let dx = -WILD_R; dx <= WILD_R; dx++) {
        const ch = EVW.peek(pcx + dx, pcy + dy);
        if (ch) onChunkLoaded(ch);
      }
      if (firstInit) {
        // generate & bake the whole 5x5 window right away (synchronous, one-time)
        while (state.loadQueue.length) { const q = state.loadQueue.shift(); const ch = EVW.chunk(q[0], q[1]); onChunkLoaded(ch); }
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const ch = EVW.peek(pcx + dx, pcy + dy); if (ch && !ch.ground) EVW.bakeGround(ch); }
      }
      state.wildDirty = true;
    }
    // generate at most 1 queued chunk per frame (no boundary hitches)
    if (state.loadQueue.length) {
      const q = state.loadQueue.shift();
      const ch = EVW.chunk(q[0], q[1]);
      onChunkLoaded(ch);
      state.wildDirty = true;
    }
    if (state.wildDirty) { state.wildDirty = false; syncChunkWilds(); }
  }
  function bakeNear() {
    // pre-bake at most one chunk in the 3x3 around player per frame
    const ring = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, -1], [-1, 1], [0, 0]];
    for (const d of ring) {
      const ch = EVW.peek(state.pcx + d[0], state.pcy + d[1]);
      if (ch && !ch.ground) { EVW.bakeGround(ch); return; }
    }
  }
  function syncChunkWilds() {
    const pcx = state.pcx, pcy = state.pcy;
    const want = {};
    for (let dy = -WILD_R; dy <= WILD_R; dy++) for (let dx = -WILD_R; dx <= WILD_R; dx++) {
      const ch = EVW.peek(pcx + dx, pcy + dy);
      if (!ch) continue;
      want[ch.key] = 1;
      if (!ch.spawned) {
        ch.spawned = true;
        for (const desc of ch.creatures) {
          // v3.1: wild hostiles never spawn inside a town safe zone (tame friends are allowed)
          if (!desc.tame && isSafePos(desc.tx * T + 8, desc.ty * T + 12)) continue;
          state.wilds.push(makeWild(desc, ch.level, ch.key));
        }
      }
      spawnNamedBossOnChunk(ch);
    }
    for (const w of state.wilds) {
      if (w.boss) continue;
      if (!want[w.chunkKey]) w.gone = true;
    }
    state.wilds = state.wilds.filter(w => !w.gone && (w.boss || w.alive || w.respawnT > 0));
    for (const ek in state.encounters) {
      if (!state.wilds.some(w => w.encKey === ek && w.alive)) delete state.encounters[ek];
    }
    EVW.eachLoaded(ch => {
      const d = Math.max(Math.abs(ch.cx - pcx), Math.abs(ch.cy - pcy));
      if (d > WILD_R && ch.spawned) ch.spawned = false;
    });
    syncTownNpcs();
  }

  // ------------------------------------------------------------------ runtime init
  function initRuntime() {
    const vch = EVW.chunk(0, 0);
    state.npcs = [];
    vch._npcSpawned = true;
    spawnChunkNpcs(vch);
    for (let i = 0; i < state.party.active.length; i++) createFollower(state.party.active[i], i);
    resetTrail(player.x, player.y);
    cam.x = player.x; cam.y = player.y;
  }
  function resetTrail(x, y) { player.trail = [{ x: x, y: y + 45 }, { x: x, y: y + 30 }, { x: x, y: y + 15 }, { x: x, y: y }]; }

  function makeWild(desc, lvl, chunkKey) {
    const s = wildStats(desc.proc, desc.sp, desc.seed, desc.elIdx, desc.rar, lvl);
    const x = desc.tx * T + 8, y = desc.ty * T + 12;
    return {
      id: state.wildSeq++, proc: !!desc.proc, sp: desc.proc ? -1 : desc.sp, seed: desc.seed, elIdx: desc.elIdx, rar: desc.rar,
      el: s.el, ko: s.name, ai: s.ai, shot: s.shot, lvl: lvl,
      hp: s.maxHp, maxHp: s.maxHp, dmg: s.dmg, spd: s.spd, xp: s.xp, coinV: s.coins, catchMult: s.catchMult,
      x: x, y: y, homeX: x, homeY: y, tx: desc.tx, ty: desc.ty, chunkKey: chunkKey || (state.pcx + ',' + state.pcy),
      state: 'idle', st: 0, dir: 1, face: 1, cd: rand(0.8, 2.2), wx: x, wy: y, wanderT: rand(1, 3),
      phase: Math.random() * 6.28, alive: true, respawnT: 0, lx: 0, ly: 0, lungeHit: false,
      hitT: 0, kbx: 0, kby: 0, kbT: 0, hpShowT: 0, weakened: false, inOrb: false, boss: false, mini: false, scale: 1, tame: !!desc.tame,
      encKey: desc.encKey || null, zone: zoneAtWorld(x, y)
    };
  }
  function makeBoss(o) {
    const s = wildStats(true, -1, o.seed, o.elIdx, o.rar, o.lvl);
    const scale = o.mini ? 1.7 : 2.35;
    const maxHp = Math.round((o.mini ? 26 + o.lvl * 9 : 70 + o.lvl * 20) * (1 + o.rar * 0.22));
    const dmg = 2 + Math.floor(o.lvl / 7) + (o.rar >= 3 ? 1 : 0);
    return {
      id: state.wildSeq++, proc: true, sp: -1, seed: o.seed, elIdx: o.elIdx, rar: o.rar,
      el: s.el, ko: s.name, ai: 'boss', shot: s.shot, lvl: o.lvl,
      hp: maxHp, maxHp: maxHp, dmg: dmg, spd: o.mini ? 30 : 26, xp: s.xp * (o.mini ? 2 : 4), coinV: 0, catchMult: 0,
      x: o.x, y: o.y, homeX: o.x, homeY: o.y, tx: 0, ty: 0, chunkKey: o.chunkKey,
      state: 'intro', st: 0, dir: 1, face: 1, cd: 1.0, wx: o.x, wy: o.y, wanderT: 2, phase: Math.random() * 6.28,
      alive: true, respawnT: 0, lx: 0, ly: 0, lungeHit: false, hitT: 0, kbx: 0, kby: 0, kbT: 0, hpShowT: 99,
      weakened: false, inOrb: false, boss: true, mini: !!o.mini, scale: scale, tame: false, pat: 0, patKind: 0, telR: 50,
      encKey: o.encKey || null, zone: zoneAtWorld(o.x, o.y)
    };
  }
  function wcy(w) { return w.y - (w.boss ? 9 * w.scale : 7); }
  function wrad(w) { return (w.boss ? 9 * w.scale + 8 : 12); }

  // ------------------------------------------------------------------ followers (party companions)
  function createFollower(uid, slot) {
    const f = { uid: uid, x: player.x, y: player.y, face: 1, hopT: Math.random() * 6, moving: false, cd: rand(0.6, 1.4), atkT: 0, targetId: null, shot: false, lvlFx: 0,
      hp: 0, maxHp: 0, hurtT: 0, downT: 0, regenT: 0, gx: null, gy: null };
    followers.push(f);
    return f;
  }
  function followerMaxHp(r) {
    const lvl = levelOf(r.x);
    const m = modsOf(r);
    return Math.max(3, Math.round((3 + lvl * 0.5) * m.hp));
  }
  function syncFollowerStats() {
    for (const f of followers) {
      const r = rosterByUid(f.uid); if (!r) continue;
      const mh = followerMaxHp(r);
      if (f.maxHp !== mh) {
        const ratio = f.maxHp > 0 ? f.hp / f.maxHp : 1;
        f.maxHp = mh; f.hp = Math.max(1, Math.min(mh, Math.round(mh * ratio)));
      }
      if (!(f.hp > 0)) { f.hp = f.maxHp; }
    }
  }
  function syncFollowers() {
    followers = followers.filter(f => state.party.active.indexOf(f.uid) >= 0 && rosterByUid(f.uid));
    for (let i = 0; i < state.party.active.length; i++) {
      const uid = state.party.active[i];
      if (!followers.some(f => f.uid === uid)) {
        const f = createFollower(uid, i);
        const r = rosterByUid(uid);
        f.maxHp = followerMaxHp(r); f.hp = f.maxHp;
        const p = sampleTrail(16 + i * 11);
        f.x = p.x; f.y = p.y; f.gx = p.x; f.gy = p.y;
      }
    }
    followers.sort((a, b) => state.party.active.indexOf(a.uid) - state.party.active.indexOf(b.uid));
    syncFollowerStats();
  }
  function pushTrail() {
    const tr = player.trail; const last = tr[tr.length - 1];
    if (!last || Math.hypot(player.x - last.x, player.y - last.y) >= 1.5) {
      tr.push({ x: player.x, y: player.y });
      if (tr.length > 260) tr.shift();
    }
  }
  function sampleTrail(behind) {
    const tr = player.trail; if (!tr || !tr.length) return { x: player.x, y: player.y };
    let need = behind, cur = { x: player.x, y: player.y };
    for (let i = tr.length - 1; i >= 0; i--) {
      const pt = tr[i]; const dx = cur.x - pt.x, dy = cur.y - pt.y; const d = Math.hypot(dx, dy);
      if (d >= need) { const t = need / (d || 1); return { x: cur.x - dx * t, y: cur.y - dy * t }; }
      need -= d; cur = pt;
    }
    return { x: cur.x, y: cur.y };
  }

  // ------------------------------------------------------------------ particles / floaters / toast
  function addParticle(x, y, vx, vy, life, color, size, grav, shape) {
    if (state.particles.length > 240) return;
    state.particles.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, c: color, s: size || 1, g: grav == null ? 60 : grav, sh: shape || 0 });
  }
  function burstParticles(x, y, color, n, kind) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = rand(18, 60);
      addParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 15, rand(0.25, 0.55), color, kind === 'spark' ? 2 : randInt(1, 2), 90, kind === 'spark' ? 1 : 0);
    }
  }
  function burstHearts(x, y, n) {
    for (let i = 0; i < n; i++) addParticle(x + rand(-8, 8), y + rand(-4, 4), rand(-8, 8), rand(-30, -16), rand(0.6, 1.0), '#ff8fa0', 2, -8, 2);
  }
  function addFloater(x, y, txt, color, size, badge) {
    if (state.floaters.length > 48) state.floaters.shift();
    const jx = (Math.random() - 0.5) * 10, jy = (Math.random() - 0.5) * 6;
    state.floaters.push({ x: x + jx, y: y + jy, txt: txt, c: color || '#ffffff', s: size || 1, b: badge || null, t: 0, life: 0.66 });
  }
  function queueToast(icon, title, sub, arrowDeg) { state.toastQ.push({ icon: icon, title: title, sub: sub || '', arrow: arrowDeg == null ? null : arrowDeg }); }
  function updateToast(dt) {
    if (state.toastCur) { state.toastT -= dt; if (state.toastT <= 0) { state.toastCur = null; $('toast').hidden = true; } }
    if (!state.toastCur && state.toastQ.length) {
      const tt = state.toastCur = state.toastQ.shift();
      drawToastIcon(tt);
      $('toast-text').innerHTML = esc(tt.title) + (tt.sub ? '<small>' + esc(tt.sub) + '</small>' : '');
      $('toast').hidden = false;
      state.toastT = 2.8;
    }
  }
  function drawToastIcon(tt) {
    const c = $('toast-ico'), g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 40, 40);
    let ic;
    if (tt.icon === 'book') ic = EVS.icon('scroll', 4);
    else if (tt.icon === 'star') ic = EVS.icon('star', 4);
    else if (tt.icon === 'egg') ic = EVS.icon('orb', 4);
    else if (tt.icon === 'bolt') ic = EVS.icon('bolt', 4);
    else if (tt.icon === 'home') ic = EVS.icon('home', 4);
    else ic = EVS.icon('portal', 4);
    if (tt.arrow != null) {
      g.save(); g.translate(20, 20); g.rotate(tt.arrow * Math.PI / 180);
      g.drawImage(ic, -14, -14, 28, 28);
      g.fillStyle = '#ffe27a';
      g.beginPath(); g.moveTo(0, -18); g.lineTo(6, -10); g.lineTo(-6, -10); g.closePath(); g.fill();
      g.restore();
    } else {
      const s = ic.width;
      g.drawImage(ic, Math.round(20 - s / 2), Math.round(20 - s / 2));
    }
  }

  // ------------------------------------------------------------------ projectiles
  function spawnProjectile(o) {
    state.projectiles.push({
      x: o.x, y: o.y, vx: o.vx, vy: o.vy, el: o.el || null, dmg: o.dmg || 1, owner: o.owner || 'ally',
      life: o.life || 1.8, r: o.r || 5, t: 0, dead: false, kind: o.kind || 'normal', splash: o.splash || 0, pierce: o.pierce || 0, hitSet: null
    });
  }

  // ------------------------------------------------------------------ pickups
  function spawnPickup(x, y, type, val) {
    const a = Math.random() * 6.283, sp = rand(26, 62);
    state.pickups.push({ x: x, y: y - 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, z: 0, vz: rand(40, 80), type: type, val: val == null ? 1 : val, age: 0, dead: false, t: 0 });
  }
  function spawnCoins(x, y, total) {
    let left = Math.round(total);
    while (left > 0) { const v = Math.min(left, randInt(1, 3)); spawnPickup(x, y, 'coin', v); left -= v; }
  }

  // ------------------------------------------------------------------ wild creatures
  function wildById(id) { for (const w of state.wilds) if (w.id === id) return w; return null; }
  function findCatchTarget() {
    let best = null, bd = 108, bestWeak = null, bdw = 118;
    for (const w of state.wilds) {
      if (!w.alive || w.inOrb || w.boss) continue;
      const d = Math.hypot(w.x - player.x, w.y - player.y);
      if (w.weakened && d < bdw) { bdw = d; bestWeak = w; }
      if (d < bd) { bd = d; best = w; }
    }
    return { target: bestWeak || best, weakened: !!bestWeak };
  }

  function applyWildDamage(w, baseDmg, el, source) {
    if (!w.alive || w.inOrb) return;
    if (w.boss && w.state === 'intro') return;
    // v5: 129.4 공명 게이지 충전 · 오버드라이브 콤보
    if (source === 'sword') addRes(1.1);
    else if (source === 'over') { /* 발동 중 */ }
    else if (source && source.uid !== undefined) addRes(0.8);
    if (state.res.overT > 0 && (source === 'sword' || (source && source.uid !== undefined) || source === 'over')) {
      state.res.combo++; if (state.res.combo > state.res.bestCombo) state.res.bestCombo = state.res.combo;
    }
    const mult = EVS.matchup(el, w.el);
    let dmg = Math.round(baseDmg * mult);
    if (mult < 1) dmg = Math.max(1, Math.round(baseDmg * 0.65));
    else if (mult === 1) dmg = Math.max(1, Math.round(baseDmg));
    let critHit = false;
    if (source === 'sword' && Math.random() * 100 < gearStats().crit) { dmg = Math.max(1, Math.round(dmg * 1.5)); critHit = true; }
    w.hp = Math.max(0, w.hp - dmg);
    w.hitT = 0.12; w.hpShowT = 4.5;
    const col = (mult > 1 || critHit) ? '#ffd84a' : mult < 1 ? '#a9b4bd' : '#ffffff';
    addFloater(w.x, wcy(w) - 18, String(dmg), col, (mult > 1 || critHit) ? 2 : 1, (mult > 1 || critHit) ? '▲' : mult < 1 ? '▼' : null);
    if (mult > 1 || critHit) {
      burstParticles(w.x, wcy(w), '#ffe27a', 14, 'spark');
      if (el) burstParticles(w.x, wcy(w), EL[el].c, 8, 'spark');
      EVA.sfx.crit(); state.shake = Math.max(state.shake, 4.2); state.hitstop = Math.max(state.hitstop, 0.052);
    } else if (mult < 1) {
      burstParticles(w.x, wcy(w), '#9aa4ae', 4, 'dot');
      EVA.sfx.weak(); state.hitstop = Math.max(state.hitstop, 0.018); state.shake = Math.max(state.shake, 1.2);
    } else {
      burstParticles(w.x, wcy(w), '#ffffff', 5, 'dot');
      EVA.sfx.hit(); state.hitstop = Math.max(state.hitstop, 0.03); state.shake = Math.max(state.shake, 2.1);
    }
    if (!w.boss) {
      if (source === 'sword') { const ang = Math.atan2(w.y - player.y, w.x - player.x); w.kbx = Math.cos(ang) * 170; w.kby = Math.sin(ang) * 170; w.kbT = 0.12; }
      else { const ang = Math.atan2(w.y - (source && source.y || player.y), w.x - (source && source.x || player.x)); w.kbx = Math.cos(ang) * 90; w.kby = Math.sin(ang) * 90; w.kbT = 0.09; }
    }
    w.weakened = w.hp > 0 && (w.hp / w.maxHp) <= 0.5;
    if (w.hp <= 0) { killWild(w); return; }
    if (!w.tame && !w.boss && (w.state === 'idle' || w.state === 'return' || w.state === 'alert')) { w.state = 'hurt'; w.st = 0; }
  }

  function killWild(w) {
    if (w.boss) { w.alive = false; w.gone = true; bossRewards(w); return; }
    if (state.started) addRes(2.0);
    w.alive = false; w.respawnT = 16; w.state = 'idle'; w.inOrb = false;
    const dm = dropMult();
    const envB = envBonus();
    const z = w.zone != null ? w.zone : zoneAtWorld(w.x, w.y);
    const zm = EVW.zoneMult(z), tier = Math.max(1, z);
    spawnCoins(w.x, w.y - 8, Math.max(1, Math.round(w.coinV * dm * envB * rand(0.85, 1.15) * (0.8 + zm * 0.35))));
    if (Math.random() < 0.2) spawnPickup(w.x, w.y - 8, 'heart', 1);
    if (Math.random() < Math.min(0.15, 0.04 * dm)) spawnPickup(w.x, w.y - 8, 'orb', 1);
    // apocalypse resources: scrap / battery / core / gear scale with zone distance
    if (Math.random() < Math.min(0.95, 0.5 + z * 0.05)) spawnPickup(w.x, w.y - 8, 'scrap', randInt(1, 1 + Math.floor(z * 0.8) + (w.rar >= 2 ? 1 : 0)));
    if (Math.random() < Math.min(0.6, 0.08 + z * 0.05 + w.rar * 0.02)) spawnPickup(w.x, w.y - 8, 'batt', 1);
    if (w.rar >= 2 && Math.random() < 0.05 + z * 0.02) spawnPickup(w.x, w.y - 8, 'core', 1);
    if (Math.random() < Math.min(0.3, 0.025 + z * 0.018 + w.rar * 0.015) + (envB > 1 ? 0.05 : 0)) {
      spawnPickup(w.x, w.y - 8, 'gear', makeGear(Math.floor(Math.random() * 3), tier, Math.max(0, rarWeighted(tier, 0.02) - 1)));
    }
    if (facLv('antenna') > 0 && Math.random() < 0.0008 * facLv('antenna') * envB) grantTape('wild');
    burstParticles(w.x, w.y - 12, EL[w.el].c, 10, 'dot');
    burstParticles(w.x, w.y - 12, '#ffffff', 6, 'spark');
    state.shake = Math.max(state.shake, 1.5);
    addExp(Math.round(w.xp * dm));
    EVA.sfx.pop();
    bountyEvent('kill', { el: w.el, lvl: w.lvl, rar: w.rar, proc: w.proc });
    if (w.encKey) checkEncounterDone(w.encKey);
  }
  function namedBossRewards(w) {
    const def = BOSSES.find(b => b.id === w.nb); if (!def) return;
    state.bountyBoss[def.id] = Date.now();
    if (state.huntTrack === def.id) state.huntTrack = null;
    const rw = def.rewards, dm = dropMult(), env = envBonus();
    const payCoins = Math.round(rw.coins * dm * env);
    player.coins += payCoins; player.scrap += rw.scrap; player.batt += rw.batt; player.core += rw.core;
    const tier = Math.max(1, def.zone);
    const g1 = makeGear(Math.floor(Math.random() * 3), tier, clamp(rw.gearRar, 1, 4));
    const g2 = makeGear(Math.floor(Math.random() * 3), tier, clamp(rw.gearRar - 1, 1, 4));
    addGearToInv(g1); addGearToInv(g2);
    addFaction(def.rep, 3); addFaction('tower', 1);
    addExp(Math.round((60 + def.lvl * 14) * dm));
    let tapeTxt = '';
    const tp = (def.tape && !state.tapes[def.tape]) ? grantTape(def.tape) : grantTape('boss');
    if (tp) tapeTxt = ' · 테이프 「' + tp.ko + '」';
    burstParticles(w.x, w.y - 20, EL[w.el].c, 26, 'spark'); burstParticles(w.x, w.y - 20, '#ffffff', 14, 'spark');
    EVA.sfx.ending(); state.flash = Math.max(state.flash, 0.7); state.shake = 7;
    queueToast('star', '지명수배 토벌 완료 · ' + def.ko, 'Z' + def.zone + ' · 캡 +' + payCoins + ' · 코어 +' + rw.core + ' · ' + RAR_KO[g1.r] + ' 장비 2점' + tapeTxt);
    saveStats(); saveBountyBoss(); saveBase(); checkEchoes(); checkAchievements(); updateHUD(true);
    if (state.huntOpen) renderHunt();
  }
  function bossRewards(w) {
    if (w.nb) { namedBossRewards(w); return; }
    const dm = dropMult();
    const z = w.zone != null ? w.zone : zoneAtWorld(w.x, w.y);
    const tier = Math.max(1, z), zm = EVW.zoneMult(z);
    const coins = Math.round((w.mini ? 24 + w.lvl * 5 : 70 + w.lvl * 14) * (1 + w.rar * 0.25) * dm * (0.8 + zm * 0.3));
    spawnCoins(w.x, w.y - 10, coins);
    for (let i = 0; i < 4 + Math.floor(tier * 1.5); i++) spawnPickup(w.x + rand(-12, 12), w.y - 10, 'scrap', randInt(2, 3));
    for (let i = 0; i < 1 + Math.floor(tier / 2); i++) spawnPickup(w.x + rand(-12, 12), w.y - 10, 'batt', 1);
    if (Math.random() < 0.6 + tier * 0.05) spawnPickup(w.x, w.y - 12, 'core', 1);
    if (!w.mini || Math.random() < 0.5) spawnPickup(w.x + rand(-10, 10), w.y - 12, 'gear', makeGear(Math.floor(Math.random() * 3), tier, rarWeighted(tier, w.mini ? 0.05 : 0.15)));
    const orbs = w.mini ? 2 + Math.floor(w.lvl / 12) : 5 + Math.floor(w.lvl / 8);
    for (let i = 0; i < Math.min(14, Math.round(orbs * Math.min(2, dm))); i++) spawnPickup(w.x + rand(-8, 8), w.y - 10, 'orb', 1);
    addExp(Math.round(w.xp * 2 * dm));
    if (!w.mini) {
      const r = Math.random();
      let rar = 1;
      if (r >= 0.94) rar = 4; else if (r >= 0.74) rar = 3; else if (r >= 0.42) rar = 2; else rar = 1;
      if (w.lvl >= 20 && rar < 2) rar = 2;
      if (z >= 4 && Math.random() < 0.35) rar = Math.min(4, rar + 1);
      spawnPickup(w.x, w.y - 16, 'egg', { seed: (Math.random() * 0x7fffffff) | 0, elIdx: Math.floor(Math.random() * 6), rar: rar });
      if (Math.random() < 0.35) spawnPickup(w.x + 8, w.y - 12, 'egg', { seed: (Math.random() * 0x7fffffff) | 0, elIdx: Math.floor(Math.random() * 6), rar: Math.max(1, rar - 1) });
      if (!w.encKey) {
        delete state.rifts[w.chunkKey];
        if (state.riftBusy === w.chunkKey) state.riftBusy = null;
        state.riftClears++;
        state.riftNext = 58 + Math.random() * 36;
        addFaction('silence', 2);
        saveWorld();
        queueStory('act2');
        EVA.sfx.ending(); state.flash = Math.max(state.flash, 0.6); state.shake = 6;
        burstParticles(w.x, w.y - 20, EL[w.el].c, 26, 'spark'); burstParticles(w.x, w.y - 20, '#ffffff', 14, 'spark');
        queueToast('egg', '균열이 잠잠해졌다', '기억 파편을 손에 넣었다 · Z' + z + ' 보상');
        state.flower = true;
      } else {
        EVA.sfx.ending(); state.flash = Math.max(state.flash, 0.5); state.shake = 6;
        burstParticles(w.x, w.y - 20, EL[w.el].c, 22, 'spark'); burstParticles(w.x, w.y - 20, '#ffffff', 12, 'spark');
        queueToast('bolt', '폐공장 보스 처치', '희귀 장비 · 알을 떨어뜨렸다');
      }
    } else {
      if (Math.random() < 0.5) spawnPickup(w.x, w.y - 14, 'egg', { seed: (Math.random() * 0x7fffffff) | 0, elIdx: Math.floor(Math.random() * 6), rar: Math.random() < 0.3 ? 2 : 1 });
      EVA.sfx.chest(); state.shake = 5;
    }
    bountyEvent('boss');
    if (w.encKey) checkEncounterDone(w.encKey);
    saveStats(); updateHUD(true);
  }

  function addExp(amount) {
    if (!state.party.active.length || amount <= 0) return;
    let changed = false;
    for (const uid of state.party.active) {
      const r = rosterByUid(uid); if (!r) continue;
      const before = levelOf(r.x);
      r.x = Math.min(100000000, r.x + amount);
      const after = levelOf(r.x);
      if (after > before) {
        const f = followers.find(ff => ff.uid === uid);
        if (f) { f.lvlFx = 1.1; burstParticles(f.x, f.y - 14, '#ffe27a', 16, 'spark'); burstParticles(f.x, f.y - 14, '#ffffff', 8, 'spark'); }
        EVA.sfx.lvl();
      }
      changed = true;
    }
    if (changed) saveParty();
  }

  function updateWild(w, dt, t) {
    if (w.inOrb) return;
    if (w.hitT > 0) w.hitT -= dt;
    if (w.hpShowT > 0) w.hpShowT -= dt;
    if (w.cd > 0) w.cd -= dt;
    if (!w.alive) {
      if (w.boss) return;
      w.respawnT -= dt;
      if (w.respawnT <= 0) {
        const d = Math.hypot(w.homeX - player.x, w.homeY - player.y);
        if (d > 26 * T) { w.alive = true; w.x = w.homeX; w.y = w.homeY; w.hp = w.maxHp; w.state = 'idle'; w.st = 0; w.weakened = false; w.cd = 1.2; w.hpShowT = 0; }
        else w.respawnT = 3;
      }
      return;
    }
    if (w.stunT > 0) { w.stunT -= dt; if (w.kbT > 0) { w.kbT -= dt; moveEnt(w, w.kbx * dt, w.kby * dt, 5); } return; }
    if (w.boss) { updateBoss(w, dt, t); return; }
    // v3.1 safe zone: wild hostiles are stopped at the boundary and drop their target
    const pSafe = playerInSafeZone();
    if (!w.tame && isSafePos(w.x, w.y)) {
      pushOutOfSafe(w);
      if (isSafePos(w.homeX, w.homeY)) { w.homeX = w.x; w.homeY = w.y; w.wx = w.x; w.wy = w.y; w.wanderT = rand(1.5, 3); }
      if (w.state !== 'return' && w.state !== 'idle') { w.state = 'return'; w.st = 0; }
      w.lungeHit = true; w.kbT = 0;
    }
    if (pSafe && !w.tame && w.state !== 'idle' && w.state !== 'return') { w.state = 'return'; w.st = 0; w.lungeHit = true; }
    if (w.kbT > 0) { w.kbT -= dt; moveEnt(w, w.kbx * dt, w.kby * dt, 5); }
    if (!w.tame && isSafePos(w.x, w.y)) {
      pushOutOfSafe(w);
      if (isSafePos(w.homeX, w.homeY)) { w.homeX = w.x; w.homeY = w.y; w.wx = w.x; w.wy = w.y; }
      if (w.state !== 'return' && w.state !== 'idle') { w.state = 'return'; w.st = 0; }
      w.lungeHit = true; w.kbT = 0;
    }
    const dx = player.x - w.x, dy = player.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    const canSee = !w.tame && !pSafe && player.dead <= 0 && dist < 92;
    const spd = w.spd;
    switch (w.state) {
      case 'idle': {
        w.wanderT -= dt;
        if (w.wanderT <= 0) {
          w.wanderT = rand(1.6, 3.8);
          const a = Math.random() * 6.283, rr = rand(8, 36);
          const nx = w.homeX + Math.cos(a) * rr, ny = w.homeY + Math.sin(a) * rr;
          if (freeAt(nx, ny, 5) && (w.tame || !isSafePos(nx, ny))) { w.wx = nx; w.wy = ny; }
        }
        const mdx = w.wx - w.x, mdy = w.wy - w.y; const md = Math.hypot(mdx, mdy);
        if (md > 2) { const sp = spd * 0.32 * dt; moveEnt(w, mdx / md * Math.min(sp, md), mdy / md * Math.min(sp, md), 5); if (Math.abs(mdx) > 1) w.face = mdx > 0 ? 1 : -1; }
        if (canSee && (dist < 86 || w.hp < w.maxHp)) { w.state = 'alert'; w.st = 0; }
        break;
      }
      case 'alert': w.st += dt; w.face = dx > 0 ? 1 : -1; if (w.st > 0.34) { w.state = 'chase'; w.st = 0; } break;
      case 'chase': {
        if (player.dead > 0 || dist > 165) { w.state = 'return'; w.st = 0; break; }
        w.face = dx > 0 ? 1 : -1;
        if (w.ai === 'shoot') {
          if (dist > 72) moveEnt(w, dx / dist * spd * dt, dy / dist * spd * dt, 5);
          else if (dist < 50) moveEnt(w, -dx / dist * spd * 0.8 * dt, -dy / dist * spd * 0.8 * dt, 5);
          if (w.cd <= 0 && dist < 122) { w.state = 'windup'; w.st = 0; }
        } else {
          const reach = w.ai === 'slam' ? 30 : 23;
          if (dist > reach) moveEnt(w, dx / dist * spd * dt, dy / dist * spd * dt, 5);
          if (dist < reach + 4 && w.cd <= 0) { w.state = 'windup'; w.st = 0; }
        }
        break;
      }
      case 'windup': {
        w.st += dt; w.face = dx > 0 ? 1 : -1;
        const need = w.ai === 'slam' ? 0.58 : (w.ai === 'shoot' ? 0.38 : 0.34);
        if (w.st >= need) {
          if (w.ai === 'shoot') {
            const ang = Math.atan2(player.y - 6 - (w.y - 8), player.x - w.x);
            spawnProjectile({ x: w.x, y: w.y - 8, vx: Math.cos(ang) * 62, vy: Math.sin(ang) * 62, el: w.shot || w.el, dmg: w.dmg, owner: 'foe', life: 2.8, r: 5 });
            EVA.sfx.wobble();
            w.state = 'recover'; w.st = 0; w.cd = 1.5 + Math.random() * 0.6;
          } else {
            w.state = 'lunge'; w.st = 0; w.lx = dx / dist; w.ly = dy / dist; w.lungeHit = false; w.lungeAlly = false;
            EVA.sfx.swing();
          }
        }
        break;
      }
      case 'lunge': {
        w.st += dt;
        const lsp = spd * (w.ai === 'slam' ? 2.5 : 3.5);
        moveEnt(w, w.lx * lsp * dt, w.ly * lsp * dt, 5);
        if (!w.lungeHit && Math.hypot(player.x - w.x, (player.y - 4) - (w.y - 6)) < 15) { w.lungeHit = true; hurtPlayer(w.dmg); }
        if (!w.lungeAlly && followers.some(f => f.downT <= 0 && Math.hypot(f.x - w.x, (f.y - 8) - (w.y - 6)) < 15)) { w.lungeAlly = true; damageAlliesInRadius(w.x, w.y - 6, 14, w.dmg); }
        if (w.st > (w.ai === 'slam' ? 0.26 : 0.22) || w.lungeHit) { w.state = 'recover'; w.st = 0; w.cd = w.ai === 'slam' ? 1.3 : 0.95; }
        break;
      }
      case 'recover': w.st += dt; if (w.st > 0.42) { w.state = 'chase'; w.st = 0; } break;
      case 'return': {
        const hx = w.homeX - w.x, hy = w.homeY - w.y; const hd = Math.hypot(hx, hy);
        if (hd > 3) moveEnt(w, hx / hd * spd * 0.8 * dt, hy / hd * spd * 0.8 * dt, 5);
        if (canSee && dist < 80) { w.state = 'alert'; w.st = 0; }
        else if (hd <= 4) { w.state = 'idle'; w.wx = w.x; w.wy = w.y; }
        break;
      }
      case 'hurt': w.st += dt; if (w.st > 0.16) { w.state = w.tame ? 'idle' : 'chase'; w.st = 0; } break;
    }
    // soft separation
    for (const o of state.wilds) {
      if (o === w || !o.alive || o.inOrb || o.boss) continue;
      const sx = w.x - o.x, sy = w.y - o.y; const sd = Math.hypot(sx, sy);
      if (sd > 0.01 && sd < 11) { const push = (11 - sd) * 0.5; w.x += sx / sd * push; w.y += sy / sd * push; }
    }
  }

  function updateBoss(w, dt, t) {
    // v3.1 safe zone: bosses cannot enter a town safe zone and never attack while the player is inside one
    if (isSafePos(w.x, w.y)) {
      pushOutOfSafe(w); w.kbT = 0; w.lungeHit = true; w.state = 'chase'; w.st = 0; w.cd = Math.max(w.cd, 0.9);
    }
    if (playerInSafeZone()) { w.lungeHit = true; return; }
    if (w.kbT > 0) { w.kbT -= dt; moveEnt(w, w.kbx * dt, w.kby * dt, 6); }
    const dx = player.x - w.x, dy = player.y - w.y; const dist = Math.hypot(dx, dy) || 1;
    // leash
    if (!w.mini && Math.hypot(w.homeX - w.x, w.homeY - w.y) > 46 * T) { bossRetreat(w); return; }
    if (w.mini && Math.hypot(w.homeX - player.x, w.homeY - player.y) > 46 * T && player.dead <= 0) { w.alive = false; w.gone = true; return; }
    switch (w.state) {
      case 'intro':
        w.st += dt; w.face = dx > 0 ? 1 : -1;
        if (w.st > 0.95) { w.state = 'chase'; w.st = 0; w.cd = 0.6; }
        break;
      case 'chase': {
        w.face = dx > 0 ? 1 : -1;
        if (player.dead > 0) break;
        const nbS = w.nbStyle;
        const chaseSpd = w.spd * (nbS === 'charge' ? 1.3 : nbS === 'ambush' ? 1.15 : 1);
        if (dist > 46) moveEnt(w, dx / dist * chaseSpd * dt, dy / dist * chaseSpd * dt, 6);
        else if (dist < 28) moveEnt(w, -dx / dist * w.spd * 0.45 * dt, -dy / dist * w.spd * 0.45 * dt, 6);
        if (w.cd <= 0 && dist < 120) {
          w.state = 'windup'; w.st = 0;
          w.pat = (w.pat || 0) + 1;
          const nPat = (w.lvl > 12 || nbS) ? 3 : 2;
          w.patKind = w.pat % nPat;
          w.telR = w.patKind === 0 ? 48 : w.patKind === 1 ? 66 : 34;
          EVA.sfx.wobble();
        }
        break;
      }
      case 'windup': {
        w.st += dt; w.face = dx > 0 ? 1 : -1;
        if (w.st >= 0.64) {
          const nbS = w.nbStyle;
          if (w.patKind === 0) {
            if (nbS === 'ambush') {
              // 은신 후 기습 — 사라졌다가 플레이어 주변에 나타난다
              const a2 = Math.random() * 6.283, nx = player.x + Math.cos(a2) * 34, ny = player.y + Math.sin(a2) * 34;
              if (freeAt(nx, ny, 6) && !isSafePos(nx, ny)) { burstParticles(w.x, wcy(w), '#d8e8ff', 12, 'spark'); w.x = nx; w.y = ny; burstParticles(w.x, wcy(w), '#d8e8ff', 12, 'spark'); }
            }
            const ddx = player.x - w.x, ddy = player.y - w.y, dd = Math.hypot(ddx, ddy) || 1;
            w.state = 'lunge'; w.st = 0; w.lx = ddx / dd; w.ly = ddy / dd; w.lungeHit = false; w.lungeAlly = false; EVA.sfx.swing();
          } else if (w.patKind === 1) {
            const n = (w.mini ? 6 : 8 + (w.lvl > 25 ? 2 : 0)) + (nbS === 'storm' ? 4 : nbS === 'resonance' ? 2 : 0);
            const ps = nbS === 'storm' ? 70 : 62;
            for (let k = 0; k < n; k++) { const a = k * 6.283 / n + t; spawnProjectile({ x: w.x, y: w.y - 9 * w.scale * 0.5, vx: Math.cos(a) * ps, vy: Math.sin(a) * ps, el: w.el, dmg: w.dmg, owner: 'foe', life: 2.8, r: 6 }); }
            if (nbS === 'fan' || nbS === 'resonance') {
              const ang = Math.atan2((player.y - 6) - (w.y - 12), player.x - w.x);
              const cnt = nbS === 'fan' ? 5 : 4;
              for (let k = 0; k < cnt; k++) { const off = (k - (cnt - 1) / 2) * 0.22; spawnProjectile({ x: w.x, y: w.y - 12, vx: Math.cos(ang + off) * 78, vy: Math.sin(ang + off) * 78, el: w.el, dmg: w.dmg, owner: 'foe', life: 2.8, r: 6 }); }
            }
            EVA.sfx.wobble(); w.state = 'recover'; w.st = 0; w.cd = (nbS === 'storm' ? 1.35 : 1.5) + Math.random() * 0.5;
          } else {
            const ang = Math.atan2((player.y - 6) - (w.y - 12), player.x - w.x);
            const offs = nbS === 'fan' ? [-0.56, -0.28, 0, 0.28, 0.56] : (nbS === 'resonance' ? [-0.42, -0.21, 0, 0.21, 0.42] : [-0.28, 0, 0.28]);
            for (const off of offs) spawnProjectile({ x: w.x, y: w.y - 12, vx: Math.cos(ang + off) * 78, vy: Math.sin(ang + off) * 78, el: w.el, dmg: w.dmg, owner: 'foe', life: 2.8, r: 6 });
            EVA.sfx.wobble(); w.state = 'recover'; w.st = 0; w.cd = 1.25 + Math.random() * 0.5;
          }
        }
        break;
      }
      case 'lunge': {
        w.st += dt;
        const lsp = w.spd * (w.nbStyle === 'charge' ? 5.6 : w.nbStyle === 'ambush' ? 5.0 : 4.2);
        moveEnt(w, w.lx * lsp * dt, w.ly * lsp * dt, 6);
        if (!w.lungeHit && Math.hypot(player.x - w.x, player.y - w.y) < 18 + 9 * w.scale) { w.lungeHit = true; hurtPlayer(w.dmg); }
        if (!w.lungeAlly && followers.some(f => f.downT <= 0 && Math.hypot(f.x - w.x, (f.y - 8) - w.y) < 18 + 9 * w.scale)) { w.lungeAlly = true; damageAlliesInRadius(w.x, w.y, 18 + 9 * w.scale, w.dmg); }
        if (w.st > (w.nbStyle === 'charge' ? 0.34 : 0.3) || w.lungeHit) { w.state = 'recover'; w.st = 0; w.cd = w.nbStyle === 'charge' ? 0.45 : 1.1; }
        break;
      }
      case 'recover': w.st += dt; if (w.st > 0.5) { w.state = 'chase'; w.st = 0; } break;
      case 'hurt': w.st += dt; if (w.st > 0.14) { w.state = 'chase'; w.st = 0; } break;
    }
  }
  function bossRetreat(w) {
    w.alive = false; w.gone = true;
    if (w.nb) return;
    if (!w.mini) { const rf = state.rifts[w.chunkKey]; if (rf) { rf.st = 'portal'; } if (state.riftBusy === w.chunkKey) state.riftBusy = null; saveWorld(); }
  }

  // ------------------------------------------------------------------ player
  function hurtPlayer(dmg) {
    if (player.iframes > 0 || player.dashT > 0 || player.dead > 0) return;
    if (playerInSafeZone()) return; // v3.1 absolute guard: zero damage inside any town safe zone
    if (player.shieldT > 0) {
      player.shieldT = 0; state.flash = Math.max(state.flash, 0.2); state.shake = Math.max(state.shake, 2);
      EVA.sfx.warp(); burstParticles(player.x, player.y - 8, '#8fd8ff', 14, 'spark');
      addFloater(player.x, player.y - 26, '보호막!', '#8fd8ff', 1, null); updateHUD(true); return;
    }
    const def = gearStats().def;
    if (def > 0) dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.6, def * 0.03))));
    const sb = setBonus();
    if (sb.dmgReduce > 0) dmg = Math.max(1, Math.round(dmg * (1 - sb.dmgReduce / 100)));
    const agg = memberModsAgg();
    dmg = Math.max(1, Math.round(dmg * agg.taken * (state.party.form === 'guard' ? 0.92 : 1)));
    addRes(1.2);
    player.hp = Math.max(0, player.hp - dmg);
    player.iframes = 1.05;
    state.shake = Math.max(state.shake, 5);
    state.hitstop = Math.max(state.hitstop, 0.055);
    state.hurtFlash = 0.35;
    EVA.sfx.hurt();
    burstParticles(player.x, player.y - 8, '#ff6a7a', 8, 'dot');
    saveStats();
    if (player.hp <= 0) { player.dead = 0.9; }
  }
  function healFull() {
    player.hp = player.maxHp;
    burstHearts(player.x, player.y - 14, 5);
    for (const f of followers) { f.lvlFx = Math.max(f.lvlFx, 0.6); f.hp = f.maxHp || f.hp; f.downT = 0; burstHearts(f.x, f.y - 14, 2); }
    saveStats();
  }
  function damageAlliesInRadius(x, y, r, dmg) {
    if (!followers.length || playerInSafeZone()) return;
    const agg = memberModsAgg();
    for (const f of followers) {
      if (f.downT > 0) continue;
      if (Math.hypot(f.x - x, (f.y - 8) - y) > r + 8) continue;
      const d = Math.max(1, Math.round(dmg * agg.taken * (state.party.form === 'guard' ? 0.88 : 1)));
      f.hp = Math.max(0, f.hp - d); f.hurtT = 1.8; f.regenT = 0;
      addFloater(f.x, f.y - 24, '-' + d, '#ff9a8a', 1, null);
      if (f.hp <= 0) { f.downT = 6; f.atkT = 0; f.shot = false; burstParticles(f.x, f.y - 8, '#8ff0c8', 10, 'dot'); }
    }
  }
  function harvestBush(b) {
    const key = b.tx + ',' + b.ty;
    if (state.bushes[key] != null && state.bushT - state.bushes[key] < 22) return false;
    state.bushes[key] = state.bushT;
    burstParticles(b.x, b.y - 8, '#58b85a', 8, 'dot');
    spawnPickup(b.x, b.y - 8, 'heart', 1);
    spawnPickup(b.x + 3, b.y - 8, 'heart', 1);
    if (Math.random() < 0.3) spawnPickup(b.x, b.y - 8, 'orb', 1);
    EVA.sfx.berry();
    return true;
  }

  function doAction() {
    if (!state.started || isPaused()) return;
    if (player.attackCd > 0 || player.dashT > 0 || player.dead > 0) return;
    const it = findInteractable();
    if (it) { doInteract(it); return; }
    player.attackT = 0; player.attackCd = 0.34; player.attackId++; player.attackDir = player.dir;
    player.hitSet = {}; player.slashEl = swordElement();
    EVA.sfx.swing();
    if (state.shopOpen) { const d = Math.hypot(player.x - villageShop().x, player.y - villageShop().y); if (d > 60) closeShop(); }
  }
  function villageShop() { const v = EVW.peek(0, 0); return (v && v.shop) ? v.shop : { x: 11 * T, y: 6 * T }; }
  function villageAnvil() { const v = EVW.peek(0, 0); return (v && v.anvil) ? v.anvil : { x: 10 * T, y: 6 * T }; }

  function findInteractable() {
    let best = null, bd = 1e9;
    const consider = (type, x, y, r, data) => { const d = Math.hypot(player.x - x, player.y - y); if (d <= r && d < bd) { bd = d; best = { type: type, data: data }; } };
    for (const ch of nearbyChunks(1)) {
      for (const o of ch.objects) {
        if (o.x + 44 < player.x || o.x - 44 > player.x || o.y + 44 < player.y || o.y - 44 > player.y) continue;
        switch (o.t) {
          case 'chest': if (!state.chests[ch.key] && ch.chest) consider('chest', ch.chest.x, ch.chest.y - 2, 26, ch.chest); break;
          case 'shrine': if (ch.shrine) consider('shrine', ch.shrine.fx, ch.shrine.fy - 2, 30, ch.shrine); break;
          case 'campfire': consider('campfire', o.x, o.y - 2, 30, o); break;
          case 'board': consider('board', o.x, o.y - 4, 26, o); break;
          case 'fountain': consider('fountain', o.x, o.y - 8, 32, o); break;
          case 'bush_berry': {
            const key = o.tx + ',' + o.ty;
            if (state.bushes[key] == null || state.bushT - state.bushes[key] >= 22) consider('bush', o.x, o.y - 4, 22, o);
            break;
          }
          case 'altar': if (!state.altars[ch.key]) consider('altar', o.x, o.y - 6, 30, { ch: ch, o: o }); break;
          case 'bunker': consider('bunker', o.x, o.y - 4, 34, { ch: ch, o: o }); break;
          case 'signaltower': consider('tower', o.x, o.y - 8, 34, { ch: ch, o: o }); break;
          case 'forge': if (o.factory) consider('factory', o.x, o.y - 4, 34, { ch: ch, o: o }); break;
          case 'beacon': consider('beacon', o.x, o.y - 4, 20, o); break;
          case 'radio': consider('radio', o.x, o.y - 4, 24, o); break;
          case 'medtent': consider('medtent', o.x, o.y - 4, 32, o); break;
        }
      }
    }
    for (const n of state.npcs) { if (Math.abs(n.x - player.x) > 60 || Math.abs(n.y - player.y) > 60) continue; consider('npc', n.x, n.y - 6, 30, n); }
    return best;
  }

  function doInteract(it) {
    switch (it.type) {
      case 'chest': openChest(it.data); break;
      case 'shrine': lightShrine(it.data); break;
      case 'campfire':
        healFull(); EVA.sfx.heal();
        for (let i = 0; i < 6; i++) addParticle(it.data.x + rand(-5, 5), it.data.y - 14, rand(-6, 6), rand(-34, -18), rand(0.4, 0.8), '#ffb04a', 2, -10, 1);
        break;
      case 'npc': talkNpc(it.data); break;
      case 'bush': harvestBush(it.data); break;
      case 'board': {
        const ch = EVW.peek(it.data.tx >> 4, it.data.ty >> 4);
        openBounty(ch && ch.town ? ch.town.id : '0,0'); break;
      }
      case 'fountain':
        if (player.hp < player.maxHp) { player.hp++; saveStats(); burstHearts(it.data.x, it.data.y - 24, 1); }
        showBubble('정수 탱크 — 깨끗한 물이다', it.data.x, it.data.y - 34); break;
      case 'altar': startAltar(it.data.ch, it.data.o); break;
      case 'bunker': startBunkerEnc(it.data.ch, it.data.o); break;
      case 'tower': startTowerEnc(it.data.ch, it.data.o); break;
      case 'factory': startFactoryEnc(it.data.ch, it.data.o); break;
      case 'beacon': {
        const ch = EVW.peek(it.data.tx >> 4, it.data.ty >> 4);
        if (ch && ch.town) discoverTown(ch.town, false);
        EVA.sfx.radio(); showBubble('거점 신호 활성 — 지도에서 빠른 이동', it.data.x, it.data.y - 32); break;
      }
      case 'radio': {
        const ch = EVW.peek(it.data.tx >> 4, it.data.ty >> 4);
        if (ch && ch.town) logTownRadio(ch.town);
        closeMap(); closeParty(); closeBounty(); closeForge(); openStory(); break;
      }
      case 'medtent':
        healFull(); EVA.sfx.heal();
        showBubble('의무 천막 — 체력이 회복됐다', it.data.x, it.data.y - 36); break;
    }
  }
  function logTownRadio(town) {
    if (!town || town.origin) return;
    if (state.radioLog[town.id]) return;
    state.radioLog[town.id] = 1; state.townDirty = true; saveTowns();
    addRep(town.id, 1);
    addFaction('shelter', 1);
    queueToast('book', '라디오 로그 기록', town.name + ' · 평판 +1');
    grantTape('town');
    EVA.sfx.radio();
  }

  function openChest(c) {
    state.chests[c.id] = 1;
    saveChunks();
    EVA.sfx.chest();
    burstParticles(c.x, c.y - 6, '#ffe27a', 14, 'spark');
    burstParticles(c.x, c.y - 6, '#ffd84a', 8, 'dot');
    const dm = dropMult();
    const z = zoneAtWorld(c.x, c.y), zm = EVW.zoneMult(z), tier = Math.max(1, z);
    spawnCoins(c.x, c.y - 4, Math.round(c.coins * dm * (0.7 + zm * 0.4)));
    for (let i = 0; i < (c.orbs || 0); i++) if (Math.random() < Math.min(1.5, dm)) spawnPickup(c.x, c.y - 4, 'orb', 1);
    for (let i = 0; i < 2 + Math.floor(z * 0.8); i++) spawnPickup(c.x + rand(-8, 8), c.y - 4, 'scrap', randInt(1, 2 + Math.floor(z / 3)));
    if (Math.random() < 0.35 + z * 0.04) spawnPickup(c.x, c.y - 4, 'batt', 1);
    if (z >= 3 && Math.random() < 0.12 + z * 0.02) spawnPickup(c.x, c.y - 4, 'core', 1);
    if (Math.random() < 0.08 + z * 0.025) spawnPickup(c.x, c.y - 4, 'gear', makeGear(Math.floor(Math.random() * 3), tier, rarWeighted(tier, 0)));
    state.shake = Math.max(state.shake, 2.5);
    state.flash = Math.max(state.flash, 0.25);
    bountyEvent('chest');
    updateHUD(true);
  }

  function lightShrine(s) {
    if (state.shrines[s.id]) {
      EVA.sfx.wobble();
      burstParticles(s.fx, s.fy - 26, EL[s.el].c, 5, 'spark');
      return;
    }
    state.shrines[s.id] = s.el;
    saveChunks();
    state.flash = 0.85; state.shake = 3.5;
    EVA.sfx.shrine();
    state.shrineFx.push({ x: s.x - 1, y: s.y - 34, el: s.el, t: 0 });
    burstParticles(s.x, s.y - 32, EL[s.el].c, 18, 'spark');
    burstParticles(s.x, s.y - 32, '#fff3b0', 10, 'spark');
    addExp(12);
    addFaction('tower', 1);
    spawnPickup(s.fx, s.fy, 'scrap', 3);
    if (Math.random() < 0.5) spawnPickup(s.fx, s.fy, 'batt', 1);
    const n = litCount();
    bountyEvent('shrine');
    if (n % 5 === 0) triggerBlessing(n === 5 && !state.story.beats.act4);
    if (n >= 1) queueStory('act1');
    if (n >= 3) queueStory('act3');
    if (n >= 5) queueStory('act4');
    updateHUD(true);
  }
  function triggerBlessing(silent) {
    state.bless++;
    state.flash = 1.0; state.shake = 4.5;
    EVA.sfx.ending();
    for (const ch of nearbyChunks(2)) if (ch.shrine && state.shrines[ch.key]) state.shrineFx.push({ x: ch.shrine.x - 1, y: ch.shrine.y - 34, el: ch.shrine.el, t: 0 });
    state.shrineFx.push({ x: player.x, y: player.y - 20, el: 'wind', t: 0 });
    if (!silent) queueToast('star', '신호 증폭 ×' + state.bless, '공격과 드롭 +10% (누적 +' + Math.round((Math.pow(1.1, state.bless) - 1) * 100) + '%)');
    saveWorld();
  }
  function startAltar(ch, o) {
    state.altars[ch.key] = 1; saveChunks();
    const elIdx = Math.floor(Math.random() * 6);
    const rar = 1 + Math.floor(Math.random() * 3);
    const seed = (Math.random() * 0x7fffffff) | 0;
    const b = makeBoss({ seed: seed, elIdx: elIdx, rar: rar, lvl: Math.max(2, ch.level + 1), mini: true, chunkKey: ch.key, x: o.x, y: o.y + 6 });
    state.wilds.push(b);
    state.shake = 6; state.flash = Math.max(state.flash, 0.35);
    EVA.sfx.shrine();
    burstParticles(o.x, o.y - 20, '#c890ff', 18, 'spark');
    updateHUD(true);
  }

  // ------------------------------------------------------------------ rifts
  function updateRifts(dt) {
    if (!state.riftsInit) { state.riftsInit = true; }
    state.riftNext -= dt;
    if (state.riftNext <= 0 && Object.keys(state.rifts).length < 3 && !dlg.active && !state.endingOpen) spawnRift();
    for (const key in state.rifts) {
      const rf = state.rifts[key];
      if (rf.st !== 'portal') continue;
      const ch = EVW.peek(rf.cx, rf.cy);
      if (!ch) continue;
      if (!ch.portal) EVW.addPortal(ch);
      if (!ch.portal) continue;
      const p = ch.portal;
      if (Math.hypot(player.x - p.x, player.y - p.y) < 30 && player.dead <= 0) startRiftBoss(rf, ch);
    }
  }
  function spawnRift() {
    const pcx = state.pcx, pcy = state.pcy;
    const cands = [];
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const dd = Math.max(Math.abs(dx), Math.abs(dy));
      if (dd < 2 || dd > 3) continue;
      const cx = pcx + dx, cy = pcy + dy;
      if (cx === 0 && cy === 0) continue;
      if (EVW.townAtChunk(cx, cy)) continue; // v3.1: a rift never opens inside a survivor town
      const k = cx + ',' + cy;
      if (state.rifts[k] || state.visited[k]) continue;
      if (EVW.chunkDist(cx, cy) < 2.2) continue;
      cands.push([cx, cy]);
    }
    if (!cands.length) { state.riftNext = 7; return; }
    const pick = cands[Math.floor(Math.random() * cands.length)];
    const cx = pick[0], cy = pick[1], k = cx + ',' + cy;
    const ch = EVW.chunk(cx, cy);
    if (ch.town) { state.riftNext = 5; return; }
    if (ch.biome === EVW.B.WATER) { state.riftNext = 5; return; }
    const elIdx = Math.floor(Math.random() * 6);
    const seed = (Math.random() * 0x7fffffff) | 0;
    const lvl = Math.max(2, EVW.chunkLevel(cx, cy) + 2);
    state.rifts[k] = { cx: cx, cy: cy, el: elIdx, seed: seed, lvl: lvl, st: 'portal' };
    EVW.addPortal(ch);
    saveWorld();
    const p = ch.portal;
    const ang = Math.atan2(p.y - player.y, p.x - player.x) * 180 / Math.PI + 90;
    queueToast('portal', '보랏빛 균열이 열렸다', '미탐험 땅 · 약 ' + Math.round(Math.hypot(p.x - player.x, p.y - player.y) / T) + 'm', ang);
    EVA.sfx.wobble();
    state.riftNext = 50 + Math.random() * 30;
  }
  function startRiftBoss(rf, ch) {
    if (state.riftBusy === ch.key) return;
    rf.st = 'boss';
    state.riftBusy = ch.key;
    const p = ch.portal;
    const b = makeBoss({ seed: rf.seed, elIdx: rf.el, rar: 2 + Math.floor(Math.random() * 2), lvl: rf.lvl, mini: false, chunkKey: ch.key, x: p.x, y: p.y + 4 });
    state.wilds.push(b);
    saveWorld();
    state.shake = 6; state.flash = 0.45;
    EVA.sfx.ending();
    burstParticles(p.x, p.y - 24, '#c890ff', 20, 'spark');
  }

  // ------------------------------------------------------------------ catching
  function throwOrb() {
    if (!state.started || isPaused()) return;
    if (player.dead > 0) return;
    if (orbCount() <= 0) {
      EVA.sfx.deny(); wiggleEl($('btn-catch')); flashEl($('wallet'));
      if (player.orbTier !== 0 && (player.orbTier === 2 ? player.orbs2 : player.orbs) > 0) { player.orbTier = 0; saveStats(); updateHUD(true); }
      return;
    }
    if (state.party.roster.length >= MAX_ROSTER) { EVA.sfx.deny(); flashEl($('btn-party')); queueToast('book', '보관소가 가득 찼다', '친구를 합체해 자리를 비워 줘'); return; }
    const fc = findCatchTarget();
    if (!fc.target) { EVA.sfx.deny(); return; }
    const w = fc.target;
    const useTier = orbCount() > 0 ? player.orbTier : 0;
    spendOrb();
    saveStats();
    player.dir = Math.abs(w.x - player.x) > Math.abs(w.y - player.y) ? (w.x > player.x ? 3 : 1) : (w.y > player.y ? 0 : 2);
    EVA.sfx.orbThrow();
    state.thrown.push({
      x0: player.x, y0: player.y - 10, x1: w.x, y1: w.y - 7, t: 0, dur: 0.34,
      x: player.x, y: player.y - 10, z: 0, targetId: w.id, phase: 'fly', wobbles: 0, wt: 0, shakeX: 0, success: false, chance: 0, tier: useTier
    });
  }
  function updateThrown(dt) {
    for (const o of state.thrown) {
      o.t += dt;
      if (o.phase === 'fly') {
        const k = Math.min(1, o.t / o.dur);
        o.x = o.x0 + (o.x1 - o.x0) * k;
        o.y = o.y0 + (o.y1 - o.y0) * k;
        o.z = Math.sin(k * Math.PI) * 22;
        if (Math.random() < 0.5) addParticle(o.x + rand(-2, 2), o.y - o.z, rand(-6, 6), rand(-4, 4), 0.25, '#ffe27a', 1, 0, 1);
        if (k >= 1) {
          const w = wildById(o.targetId);
          if (w && w.alive) {
            w.inOrb = true; w.hpShowT = 0;
            const ratio = w.hp / w.maxHp;
            const base = ratio <= 0.5 ? 0.55 + 0.4 * (1 - ratio) : 0.1 + 0.35 * (1 - ratio);
            const penBonus = 1 + facLv('pen') * 0.04;
            o.chance = clamp(base * (w.catchMult || 1) * ORB_MULT[o.tier || 0] * (1 + gearStats().catch / 100) * penBonus * envBonus(), 0.04, 0.97);
            o.success = Math.random() < o.chance;
            if (!o.success) o.failAt = randInt(1, 3);
            burstParticles(o.x, o.y, EL[w.el].c, 8, 'spark');
            addParticle(o.x, o.y, 0, 0, 0.2, '#ffffff', 3, 0, 1);
          } else { o.dead = true; }
          o.phase = 'drop'; o.t = 0; o.dropY = o.y;
        }
      } else if (o.phase === 'drop') {
        o.y = o.dropY + Math.min(6, o.t * 60);
        if (o.t > 0.14) { o.phase = 'wobble'; o.t = 0; o.wobbles = 0; o.wt = 0; EVA.sfx.wobble(); }
      } else if (o.phase === 'wobble') {
        o.wt += dt;
        o.shakeX = Math.sin(o.wt * 26) * 3 * Math.max(0, 1 - o.wt / 0.38);
        if (o.wt >= 0.42) {
          o.wobbles++;
          if (!o.success && o.wobbles >= o.failAt) { o.phase = 'break'; o.t = 0; }
          else if (o.wobbles >= 3) { o.phase = 'caught'; o.t = 0; }
          else { o.wt = 0; EVA.sfx.wobble(); burstParticles(o.x + o.shakeX, o.y - 4, '#ffe27a', 3, 'spark'); }
        }
      } else if (o.phase === 'break') {
        if (o.t > 0.12) {
          const w = wildById(o.targetId);
          if (w) { w.inOrb = false; w.state = 'alert'; w.st = 0; w.hpShowT = 4; burstParticles(o.x, o.y - 4, '#ffffff', 8, 'spark'); burstParticles(o.x, o.y - 4, EL[w.el].c, 6, 'dot'); }
          EVA.sfx.catchFail();
          state.shake = Math.max(state.shake, 2.5);
          addFloater(o.x, o.y - 20, '0', '#c8d0d8', 1, '▼');
          o.dead = true;
        }
      } else if (o.phase === 'caught') {
        if (o.t > 0.2) {
          const w = wildById(o.targetId);
          if (w) catchCreature(w, o.x, o.y);
          burstParticles(o.x, o.y - 4, '#ffe27a', 18, 'spark');
          burstParticles(o.x, o.y - 4, '#ffffff', 10, 'spark');
          burstHearts(o.x, o.y - 10, 4);
          state.flash = Math.max(state.flash, 0.35);
          o.dead = true;
        }
      }
    }
    state.thrown = state.thrown.filter(o => !o.dead);
  }

  function registerDex(kind, info) {
    if (kind === 'core') { state.dex.sp[info.sp] = 1; }
    else {
      if (!state.dex.seeds[info.seed] && state.dex.seedCount < 500) { state.dex.seeds[info.seed] = 1; state.dex.seedCount++; }
      const arch = EVS.procInfo(info.seed, info.elIdx || 0, info.rar).arch;
      state.dex.ar[arch] = 1;
      state.dex.rr[info.rar] = 1;
    }
    state.dex.caught++;
    saveDex();
  }
  function catchCreature(w, ox, oy) {
    w.alive = false; w.inOrb = false; w.respawnT = 16; w.state = 'idle'; w.weakened = false; w.gone = false;
    const seq = state.party.seq++;
    let entry;
    if (w.proc) entry = { u: 'k' + seq.toString(36), p: w.seed, e: w.elIdx, r: w.rar, x: 0, ev: 1, st: 1, h: null };
    else entry = { u: 'k' + seq.toString(36), s: w.sp, x: 0, ev: 1, st: 1, h: null };
    state.party.roster.push(entry);
    if (state.party.active.length < maxPartyUnlocked()) state.party.active.push(entry.u);
    registerDex(w.proc ? 'proc' : 'core', w.proc ? { seed: w.seed, elIdx: w.elIdx, rar: w.rar } : { sp: w.sp });
    saveParty();
    syncFollowers();
    EVA.sfx.catchOk();
    addExp(Math.round(w.xp * 1.5 * dropMult()));
    const pill = $('btn-party'); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
    bountyEvent('catch');
    if (state.partyOpen) renderPartyOverlay();
    // move it out of the wild list after the orb animation finishes
    const idx = state.wilds.indexOf(w); if (idx >= 0) state.wilds.splice(idx, 1);
    if (w.encKey) checkEncounterDone(w.encKey);
    updateHUD(true);
  }
  function hatchEgg(e) {
    if (state.party.roster.length >= MAX_ROSTER) { player.coins += 50; saveStats(); updateHUD(true); return; }
    const seq = state.party.seq++;
    const entry = { u: 'k' + seq.toString(36), p: e.seed, e: e.elIdx, r: e.rar, x: 0, ev: 1, st: 1, h: null };
    state.party.roster.push(entry);
    if (state.party.active.length < maxPartyUnlocked()) state.party.active.push(entry.u);
    registerDex('proc', { seed: e.seed, elIdx: e.elIdx, rar: e.rar });
    saveParty(); syncFollowers();
    burstHearts(player.x, player.y - 14, 6);
    burstParticles(player.x, player.y - 16, EVS.RAR_COL[e.rar], 16, 'spark');
    EVA.sfx.catchOk();
    queueToast('egg', nameOf(entry) + ' 탄생', EVS.RAR_KO[e.rar] + ' · ' + EL[EL_ORDER[e.elIdx]].ko);
    const pill = $('btn-party'); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
    if (state.partyOpen) renderPartyOverlay();
    updateHUD(true);
  }

  // ------------------------------------------------------------------ shop (infinite upgrades)
  function openShop() {
    state.shopOpen = true;
    $('shop').hidden = false;
    updateShopUI();
    EVA.sfx.pop();
  }
  function closeShop() { if (!state.shopOpen) return; state.shopOpen = false; $('shop').hidden = true; }
  function updateShopUI() {
    const shop = $('shop');
    if (shop.hidden) return;
    shop.querySelectorAll('.shop-btn').forEach(btn => {
      const kind = btn.dataset.buy;
      btn.classList.remove('disabled');
      let cost = 0;
      if (kind === 'sword') cost = swordCost();
      else if (kind === 'heart') cost = heartCost();
      else cost = ORB_COST;
      btn.querySelector('b').textContent = fmt(cost);
      const lvEl = btn.querySelector('.shop-lv');
      if (lvEl) { lvEl.style.display = ''; lvEl.textContent = 'Lv.' + (kind === 'sword' ? player.sword : player.maxHp); }
      if (player.coins < cost) btn.classList.add('disabled');
    });
  }
  function buy(kind) {
    if (!state.shopOpen) return;
    let cost = 0;
    if (kind === 'sword') {
      cost = swordCost();
      if (player.coins < cost) { EVA.sfx.deny(); return; }
      player.coins -= cost; player.sword++;
      EVA.sfx.buy(); state.flash = Math.max(state.flash, 0.25);
      burstParticles(player.x, player.y - 16, bladeColor(), 14, 'spark');
      addFloater(player.x, player.y - 26, String(player.sword), '#ffd84a', 2, '▲');
    } else if (kind === 'heart') {
      cost = heartCost();
      if (player.coins < cost) { EVA.sfx.deny(); return; }
      player.coins -= cost; player.maxHp++; player.hp = player.maxHp;
      EVA.sfx.buy(); EVA.sfx.heal();
      burstHearts(player.x, player.y - 16, 4);
    } else {
      cost = ORB_COST;
      if (player.coins < cost) { EVA.sfx.deny(); return; }
      player.coins -= cost; player.orbs++;
      EVA.sfx.buy();
      burstParticles(player.x, player.y - 16, '#ffe27a', 6, 'spark');
    }
    saveStats();
    updateShopUI();
    updateHUD(true);
  }

  // ------------------------------------------------------------------ bounties
  function rollBounty(tier) {
    const pool = tier < 2 ? ['kill', 'chest', 'dist', 'catch']
      : tier < 4 ? ['kill', 'el', 'chest', 'catch', 'dist', 'shrine']
        : ['kill', 'el', 'chest', 'catch', 'boss', 'dist', 'shrine', 'el', 'kill'];
    const t = pool[Math.floor(Math.random() * pool.length)];
    const b = { t: t, el: 0, need: 1, prog: 0, base: 0, tier: tier, coins: 0, orbs: 0, exp: 0 };
    if (t === 'kill') b.need = 3 + Math.floor(tier * 0.8);
    else if (t === 'el') { b.el = Math.floor(Math.random() * 6); b.need = 2 + Math.floor(tier * 0.5); }
    else if (t === 'chest') b.need = 1 + Math.floor(tier / 3);
    else if (t === 'catch') b.need = 1 + Math.floor(tier / 4);
    else if (t === 'boss') b.need = 1;
    else if (t === 'dist') { b.need = Math.round((45 + tier * 15) / 5) * 5; b.base = Math.floor(state.maxDist); }
    else if (t === 'shrine') b.need = 1 + Math.floor(tier / 5);
    b.coins = Math.round((14 + tier * 10) * (1 + tier * 0.08));
    b.orbs = (tier % 3 === 0 ? 1 : 0) + (tier > 6 ? 1 : 0) + (t === 'boss' ? 2 : 0);
    b.exp = 10 + tier * 5;
    b.scrap = 2 + Math.floor(tier * 1.3) + (t === 'boss' ? 4 : 0);
    if (t === 'dist') b.coins = Math.round(b.coins * 0.8);
    if (t === 'boss') b.coins = Math.round(b.coins * 1.6);
    return b;
  }
  function getProg(b) {
    if (b.t === 'dist') return clamp(Math.floor(state.maxDist) - b.base, 0, b.need);
    return Math.min(b.prog, b.need);
  }
  function bountyEvent(kind, info) {
    let changed = false;
    for (const b of state.bounties) {
      if (getProg(b) >= b.need) continue;
      if (kind === 'kill' && b.t === 'kill') b.prog++;
      else if (kind === 'kill' && b.t === 'el' && info && info.el === EL_ORDER[b.el]) b.prog++;
      else if (kind === 'chest' && b.t === 'chest') b.prog++;
      else if (kind === 'catch' && b.t === 'catch') b.prog++;
      else if (kind === 'boss' && b.t === 'boss') b.prog++;
      else if (kind === 'shrine' && b.t === 'shrine') b.prog++;
      else continue;
      changed = true;
    }
    if (changed) saveBounty();
  }
  function claimBounty(i) {
    const b = state.bounties[i];
    if (!b || getProg(b) < b.need) { EVA.sfx.deny(); return; }
    const dm = dropMult();
    const bt = state.boardTown && state.boardTown !== '0,0' ? state.towns[state.boardTown] : null;
    const tz = bt ? Math.max(1, bt.zone) : 0;
    const tmult = 1 + tz * 0.14;
    player.coins += Math.round(b.coins * dm * tmult); player.orbs += b.orbs;
    player.scrap += Math.round(((b.scrap || 2) + tz) * dm * (bt && bt.bonus === 'scrap' ? 1.5 : 1));
    if (bt) { addRep(state.boardTown, 1); }
    addFaction('shelter', 1);
    addExp(Math.round(b.exp * dm * tmult));
    burstParticles(player.x, player.y - 16, '#ffe27a', 14, 'spark');
    EVA.sfx.chest(); EVA.sfx.buy();
    state.bountyTier = Math.max(state.bountyTier, b.tier) + 1;
    state.bounties[i] = rollBounty(state.bountyTier);
    saveStats(); saveBounty();
    updateHUD(true);
    if (state.bountyOpen) renderBountyPop();
  }
  function bountyIconCanvas(b) {
    const c = document.createElement('canvas');
    let ic;
    if (b.t === 'kill') ic = EVS.icon('sword', 2);
    else if (b.t === 'el') ic = EVS.elIcon(EL_ORDER[b.el], 2);
    else if (b.t === 'chest') ic = EVS.icon('chest', 2);
    else if (b.t === 'catch') ic = EVS.icon('orb', 2);
    else if (b.t === 'boss') ic = EVS.icon('boss', 2);
    else if (b.t === 'dist') ic = EVS.icon('locate', 2);
    else ic = EVS.icon('star', 2);
    c.width = 22; c.height = 22;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const s = Math.min(22, ic.width * 2);
    g.drawImage(ic, Math.round((22 - ic.width * 2) / 2), Math.round((22 - ic.height * 2) / 2), ic.width * 2, ic.height * 2);
    return c;
  }
  function renderBountyPop() {
    const list = $('bounty-list'); list.innerHTML = '';
    state.bounties.forEach((b, i) => {
      const prog = getProg(b); const done = prog >= b.need;
      const row = document.createElement('button');
      row.className = 'bq' + (done ? ' done' : '');
      const iconW = document.createElement('span'); iconW.className = 'bq-ico';
      iconW.appendChild(bountyIconCanvas(b));
      const progW = document.createElement('span'); progW.className = 'bq-prog';
      progW.innerHTML = prog + '<i>/' + b.need + '</i>';
      const rew = document.createElement('span'); rew.className = 'bq-rew';
      const c1 = EVS.icon('coin', 1.5); // 12px
      const cs = document.createElement('canvas'); cs.width = 12; cs.height = 12;
      const cg = cs.getContext('2d'); cg.imageSmoothingEnabled = false; cg.drawImage(c1, 0, 0, 12, 12);
      const s1 = document.createElement('span'); s1.appendChild(cs); s1.appendChild(document.createTextNode(fmt(b.coins))); rew.appendChild(s1);
      {
        const sc = document.createElement('canvas'); sc.width = 12; sc.height = 12;
        const sg = sc.getContext('2d'); sg.imageSmoothingEnabled = false; sg.drawImage(EVS.icon('scrap', 1.5), 0, 0, 12, 12);
        const ss = document.createElement('span'); ss.appendChild(sc); ss.appendChild(document.createTextNode(String((b.scrap || 0) + (state.boardTown && state.boardTown !== '0,0' && state.towns[state.boardTown] ? Math.max(1, state.towns[state.boardTown].zone) : 0)))); rew.appendChild(ss);
      }
      if (b.orbs > 0) {
        const os = document.createElement('canvas'); os.width = 12; os.height = 12;
        const og = os.getContext('2d'); og.imageSmoothingEnabled = false; og.drawImage(EVS.icon('orb', 1.5), 0, 0, 12, 12);
        const s2 = document.createElement('span'); s2.appendChild(os); s2.appendChild(document.createTextNode(String(b.orbs))); rew.appendChild(s2);
      }
      const cl = document.createElement('span'); cl.className = 'bq-claim';
      const cc = document.createElement('canvas'); cc.width = 18; cc.height = 18;
      const cg2 = cc.getContext('2d'); cg2.imageSmoothingEnabled = false; cg2.drawImage(EVS.icon('check', 2.4), 0, 0, 18, 18);
      cl.appendChild(cc);
      row.appendChild(iconW); row.appendChild(progW); row.appendChild(rew); row.appendChild(cl);
      row.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); claimBounty(i); });
      list.appendChild(row);
    });
  }
  function openBounty(townId) {
    if (state.bountyOpen && (!townId || townId === state.boardTown)) { closeBounty(); return; }
    state.boardTown = townId || '0,0';
    const bt = state.towns[state.boardTown];
    $('bounty-town').textContent = bt && !bt.origin ? bt.name + ' · Z' + bt.zone : '피난소 의뢰';
    state.bountyOpen = true; $('bounty-pop').hidden = false;
    renderBountyPop();
    EVA.sfx.pop();
  }
  function closeBounty() { if (!state.bountyOpen) return; state.bountyOpen = false; $('bounty-pop').hidden = true; }

  // ------------------------------------------------------------------ UI helpers
  function putIcon(el, ic) {
    if (!el) return;
    el.width = ic.width; el.height = ic.height;
    const x = el.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(ic, 0, 0);
  }
  function wiggleEl(el) {
    if (!el || !el.animate) return;
    el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 260 });
  }
  function flashEl(el) {
    if (!el) return;
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  function drawPortrait(cv, id, art) {
    const img = $('dlg-portrait-img');
    if (img) {
      if (art) {
        if (img.getAttribute('src') !== art) img.src = art;
        img.hidden = false; cv.hidden = true; cv.style.display = 'none';
        img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
        return;
      }
      img.hidden = true; cv.hidden = false; cv.style.display = '';
    }
    const p = EVS.portrait(id);
    cv.width = 24; cv.height = 24;
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 24, 24); x.drawImage(p, 0, 0, 24, 24);
  }
  function miniPortrait(id, px2) {
    const art = PORTRAIT_ART[id];
    if (art) {
      const im = document.createElement('img');
      im.src = art; im.alt = ''; im.className = 'st-port';
      im.style.width = (px2 || 30) + 'px'; im.style.height = (px2 || 30) + 'px';
      return im;
    }
    const c = document.createElement('canvas'); c.width = 24; c.height = 24;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(EVS.portrait(id), 0, 0);
    c.className = 'st-port'; c.style.width = (px2 || 30) + 'px'; c.style.height = (px2 || 30) + 'px';
    return c;
  }

  function setupHUD() {
    putIcon($('ico-coin'), EVS.icon('coin', 2));
    putIcon($('ico-orb'), EVS.icon('orb', 2));
    putIcon($('ico-scrap'), EVS.icon('scrap', 2));
    putIcon($('ico-batt'), EVS.icon('batt', 2));
    putIcon($('ico-kit'), EVS.icon('gear', 2));
    putIcon($('forge-head-ico'), EVS.icon('gear', 2));
    putIcon($('town-head-ico'), EVS.icon('home', 2));
    putIcon($('ico-paw'), EVS.icon('paw', 2));
    putIcon($('party-head-ico'), EVS.icon('paw', 2));
    putIcon($('ico-catch'), EVS.icon('orb', 2));
    putIcon($('ico-dash'), EVS.icon('roll', 2));
    putIcon($('ico-atk'), EVS.icon('sword', 2));
    putIcon($('ico-book'), EVS.icon('scroll', 2));
    putIcon($('ico-bounty'), EVS.icon('scroll', 2));
    putIcon($('bounty-head-ico'), EVS.icon('scroll', 2));
    putIcon($('story-head-ico'), EVS.icon('scroll', 2));
    putIcon($('ico-home'), EVS.icon('home', 2));
    putIcon($('ico-book2'), EVS.icon('scroll', 2));
    putIcon($('ico-locate'), EVS.icon('locate', 2));
    putIcon($('ico-plus'), EVS.icon('plus', 2));
    putIcon($('ico-minus'), EVS.icon('minus', 2));
    putIcon($('ico-reset'), EVS.icon('reset', 2));
    putIcon($('dex-ico'), EVS.icon('paw', 2));
    putIcon($('ico-base'), EVS.icon('home', 2));
    putIcon($('ico-dispatch'), EVS.icon('locate', 2));
    putIcon($('ico-hunt'), EVS.icon('boss', 2));
    putIcon($('base-head-ico'), EVS.icon('home', 2));
    putIcon($('dispatch-head-ico'), EVS.icon('locate', 2));
    putIcon($('hunt-head-ico'), EVS.icon('boss', 2));
    putIcon($('menu-head-ico'), EVS.icon('scroll', 2));
    putIcon($('ico-book2b'), EVS.icon('paw', 2));
    putIcon($('ico-reset2'), EVS.icon('reset', 2));
    putIcon($('ico-export'), EVS.icon('scroll', 2));
    putIcon($('ico-import'), EVS.icon('portal', 2));
    // shrine icon
    const sc = document.createElement('canvas'); sc.width = 8; sc.height = 8; const sx = sc.getContext('2d');
    EVS.px(sx, 3, 0, 2, 8, '#2a1f18'); EVS.px(sx, 0, 3, 8, 2, '#2a1f18'); EVS.px(sx, 3, 1, 2, 6, '#ffd84a'); EVS.px(sx, 1, 3, 6, 2, '#ffd84a'); EVS.px(sx, 3, 3, 2, 2, '#fff6c8');
    putIcon($('ico-shrine'), sc);
    document.querySelectorAll('.shop-ico').forEach(c => { const n = c.dataset.ico; putIcon(c, EVS.icon(n === 'orb' ? 'orb' : n, 2)); });
    document.querySelectorAll('.mini-coin').forEach(c => putIcon(c, EVS.icon('coin', 2)));
    setSoundIcon();
    buildEmblem();
  }
  function buildEmblem() {
    const em = $('title-emblem'); em.width = 60; em.height = 55; const ex = em.getContext('2d'); ex.imageSmoothingEnabled = false;
    // fractured hazard ring
    for (let a = 0; a < 6.29; a += 0.022) {
      if (a > 0.72 && a < 0.96) continue;
      const r = 22 + Math.sin(a * 3) * 0.8;
      const x = Math.round(30 + Math.cos(a) * r), y = Math.round(27 + Math.sin(a) * r);
      ex.fillStyle = (a > 0.7 && a < 1.05) ? '#ffb04a' : '#6a4a3a'; ex.fillRect(x, y, 2, 2);
      if (a % 0.44 < 0.045) { ex.fillStyle = '#c9a84a'; ex.fillRect(x - 1, y - 1, 4, 1); }
    }
    // hazard trefoil
    for (const ang of [0, 2.094, 4.189]) {
      ex.save(); ex.translate(30, 27); ex.rotate(ang);
      ex.fillStyle = '#ffb04a'; ex.fillRect(-7, -18, 14, 9); ex.fillRect(-4, -10, 8, 4);
      ex.fillStyle = '#ffe27a'; ex.fillRect(-5, -17, 10, 3);
      ex.fillStyle = '#a85a1c'; ex.fillRect(-7, -10, 14, 1);
      ex.restore();
    }
    ex.fillStyle = '#1a1216'; ex.beginPath(); ex.arc(30, 27, 6.2, 0, 6.29); ex.fill();
    ex.fillStyle = '#ffe27a'; ex.fillRect(28, 25, 4, 4); ex.fillStyle = '#fff6c8'; ex.fillRect(29, 26, 2, 2);
    // antenna mast above the ring
    ex.fillStyle = '#8a909c'; ex.fillRect(29, 0, 2, 6); ex.fillRect(26, 3, 8, 1);
    ex.fillStyle = '#ff5a4a'; ex.fillRect(29, 0, 2, 2);
    // fracture slash
    for (let i = 0; i < 30; i++) {
      const x = 10 + i, y = 8 + Math.round(i * 1.35) + (i % 3 === 0 ? 1 : 0);
      if (x > 28 && x < 34 && y > 22 && y < 32) continue;
      ex.fillStyle = '#161016'; ex.fillRect(x, y, 2, 2);
      ex.fillStyle = '#3a2a2e'; ex.fillRect(x + 1, y + 1, 1, 1);
    }
    // ash / embers
    ex.fillStyle = '#8ff0c8'; ex.fillRect(6, 12, 1, 1); ex.fillRect(52, 40, 2, 2); ex.fillRect(48, 8, 1, 1); ex.fillRect(14, 46, 1, 1);
    ex.fillStyle = '#ffb04a'; ex.fillRect(8, 34, 2, 1); ex.fillRect(50, 22, 1, 2); ex.fillRect(22, 4, 1, 1);
  }
  function makeSoundCanvas(muted) {
    // v5.1: 어두운 메뉴 배경에서도 스피커·음파가 또렷하게 보이도록 밝은 색으로 직접 그린다.
    const c = document.createElement('canvas'); c.width = 24; c.height = 24;
    c.style.width = '22px'; c.style.height = '22px';
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const col = muted ? '#8a90a2' : '#ffe9a8', wcol = muted ? '#c08a6a' : '#ffd84a';
    const P = (a, b, w, h, cc) => EVS.px(x, a * 2, b * 2, w * 2, h * 2, cc);
    P(1, 5, 2, 2, col); P(3, 4, 1, 4, col); P(4, 3, 1, 6, col); P(5, 2, 1, 8, col);
    if (muted) {
      for (let i = 0; i < 5; i++) { P(7 + i, 4 + i, 1, 1, wcol); P(11 - i, 4 + i, 1, 1, wcol); }
    } else {
      P(7, 4, 1, 1, wcol); P(8, 5, 1, 2, wcol); P(7, 7, 1, 1, wcol);
      P(9, 3, 1, 1, wcol); P(10, 4, 1, 1, wcol); P(10, 5, 1, 2, wcol); P(10, 7, 1, 1, wcol); P(9, 8, 1, 1, wcol);
    }
    return c;
  }
  function setSoundIcon() {
    const host = $('sound-ico');
    if (host) {
      host.innerHTML = '';
      host.appendChild(makeSoundCanvas(EVA.isMuted()));
      const sub = $('menu-sound-sub'); if (sub) sub.textContent = EVA.isMuted() ? '음소거됨' : '켜짐';
      return;
    }
    const b = $('btn-sound'); if (!b) return; b.innerHTML = '';
    const c = EVS.icon(EVA.isMuted() ? 'sound_off' : 'sound_on', 2);
    c.style.width = '20px'; c.style.height = '20px'; b.appendChild(c);
  }

  const hudCache = { hp: '', coins: -1, orbs: -1, scrap: -1, batt: -1, shrine: -1, party: -1, lead: 'x', catchReady: null, catchNone: null, zone: '', bounty: '', story: '', zoneT: 0, disp: '', hunt: '', base: '', env: '', lv: '', resG: -1, resOver: null, resCombo: '', resKey: '', menuDot: null, partyDot: '' };
  function updateHUD(force) {
    const hpSig = player.hp + '/' + player.maxHp;
    if (force || hpSig !== hudCache.hp) {
      hudCache.hp = hpSig;
      const hc = $('hearts'); hc.innerHTML = '';
      const full = EVS.iconURL('heart', 2), empty = EVS.iconURL('heart_empty', 2);
      if (player.maxHp <= 8) {
        hc.classList.remove('compact');
        for (let i = 0; i < player.maxHp; i++) { const im = new Image(); im.src = i < player.hp ? full : empty; hc.appendChild(im); }
      } else {
        hc.classList.add('compact');
        const im = new Image(); im.src = full; hc.appendChild(im);
        const sp = document.createElement('span'); sp.className = 'hp-num'; sp.textContent = player.hp + '/' + player.maxHp; hc.appendChild(sp);
      }
    }
    { // v5: 선두 Lv 표시
      const lr = leadRoster(); const lvSig = lr ? String(levelOf(lr.x)) : '-';
      if (force || lvSig !== hudCache.lv) { hudCache.lv = lvSig; const el = $('lead-lv'); if (el) el.textContent = lr ? 'Lv.' + lvSig : 'Lv.-'; }
    }
    if (force || player.coins !== hudCache.coins) { hudCache.coins = player.coins; $('coin-num').textContent = fmt(player.coins); if (state.shopOpen) updateShopUI(); }
    const orbNow = orbCount(), orbSig = orbNow + ':' + player.orbTier;
    if (force || orbSig !== hudCache.orbs) {
      hudCache.orbs = orbSig;
      $('orb-num').textContent = (player.orbTier ? ORB_NAME[player.orbTier][0] + ' ' : '') + orbNow;
      $('catch-count').textContent = orbNow;
      const cb = $('btn-catch'); cb.classList.toggle('tier1', player.orbTier === 1); cb.classList.toggle('tier2', player.orbTier === 2);
    }
    if (force || player.scrap !== hudCache.scrap) { hudCache.scrap = player.scrap; $('scrap-num').textContent = fmt(player.scrap); }
    if (force || player.batt !== hudCache.batt) { hudCache.batt = player.batt; $('batt-num').textContent = fmt(player.batt); }
    const ls = litCount();
    if (force || ls !== hudCache.shrine) { hudCache.shrine = ls; const sn = $('shrine-num'); if (sn) sn.textContent = String(ls); }
    const pc = state.party.roster.length;
    if (force || pc !== hudCache.party) { hudCache.party = pc; $('party-num').textContent = String(pc); }
    const lead = leadRoster();
    const leadKey = lead ? elNameOf(lead) : 'none';
    if (force || leadKey !== hudCache.lead) {
      hudCache.lead = leadKey;
      const pill = $('btn-party'); const le = $('lead-el');
      if (lead) { pill.classList.add('has-lead'); putIcon(le, EVS.elIcon(elNameOf(lead), 2)); }
      else pill.classList.remove('has-lead');
    }
    // bounty pill
    let claimable = 0;
    for (const b of state.bounties) if (getProg(b) >= b.need) claimable++;
    const bSig = state.bounties.length + ':' + claimable;
    if (force || bSig !== hudCache.bounty) {
      hudCache.bounty = bSig;
      $('bounty-num').textContent = claimable > 0 ? String(claimable) : String(state.bounties.length);
      const bp = $('btn-bounty'); bp.classList.toggle('ready', claimable > 0);
      $('bounty-dot').hidden = claimable <= 0;
      if (claimable > 0 && !force) EVA.sfx.pop();
      if (state.bountyOpen) renderBountyPop();
    }
    // story dot (연대기 미읽 + 회수 테이프 미읽)
    const unread = storyUnreadCount();
    const sSig = String(unread);
    if (force || sSig !== hudCache.story) { hudCache.story = sSig; $('story-dot').hidden = unread <= 0; }
    // v4 hud dots — 파견 수령 / 도전과제 보상 / 기지 건설 가능
    const dispReady = state.dispatch.items.filter(it => Date.now() >= it.endAt).length;
    const dSig = state.dispatch.items.length + ':' + dispReady;
    if (force || dSig !== hudCache.disp) {
      hudCache.disp = dSig;
      const dd = $('dispatch-dot'); if (dd) dd.hidden = dispReady <= 0;
      const db = $('btn-dispatch'); if (db) db.classList.toggle('ready', dispReady > 0);
      if (dispReady > 0 && !force) EVA.sfx.pop();
    }
    const achReady = achClaimableCount();
    const hSig = Object.keys(state.ach.done).length + ':' + achReady;
    if (force || hSig !== hudCache.hunt) {
      hudCache.hunt = hSig;
      const hd = $('hunt-dot'); if (hd) hd.hidden = achReady <= 0;
      const hb = $('btn-hunt'); if (hb) hb.classList.toggle('ready', achReady > 0);
    }
    let facAff = 0;
    for (const f of FACILITIES) { const c = facCost(f.id); if (c && facCanPay(c)) facAff++; }
    const bSig2 = totalFacLv() + ':' + facAff;
    if (force || bSig2 !== hudCache.base) {
      hudCache.base = bSig2;
      const bd = $('base-dot'); if (bd) bd.hidden = facAff <= 0;
      const bb2 = $('btn-base'); if (bb2) bb2.classList.toggle('ready', facAff > 0);
    }
    // environment event badge
    const evNow = envActive();
    const evSig = evNow ? (evNow + ':' + Math.ceil(state.env.tLeft) + ':' + (isSafePos(player.x, player.y) ? 'S' : '')) : '';
    if (force || evSig !== hudCache.env) {
      hudCache.env = evSig;
      const eb = $('env-badge');
      if (eb) {
        if (!evNow) eb.hidden = true;
        else {
          const ed = envDef(evNow);
          eb.hidden = false;
          const cv = $('env-cv'); if (cv && ed) putIcon(cv, ed.ico === 'star' ? EVS.icon('bolt', 2) : EVS.elIcon(ed.ico, 2));
          $('env-name').textContent = ed ? ed.ko : '';
          const safeHere = isSafePos(player.x, player.y);
          eb.classList.toggle('safe', safeHere);
          $('env-t').textContent = (safeHere ? '안전지대 무해' : '야외 보상 ×1.5') + ' · ' + Math.max(0, Math.ceil(state.env.tLeft)) + 's';
        }
      }
    }
    // stamina
    const bars = $('stamina').children;
    for (let i = 0; i < bars.length; i++) { const v = Math.max(0, Math.min(1, player.stamina - i)); bars[i].style.setProperty('--f', v.toFixed(2)); }
    // catch readiness
    const fc = state.started ? findCatchTarget() : { target: null, weakened: false };
    const canCatch = !!fc.target && orbCount() > 0 && pc < MAX_ROSTER;
    const ready = canCatch && fc.weakened;
    const none = !canCatch;
    if (ready !== hudCache.catchReady || none !== hudCache.catchNone) {
      hudCache.catchReady = ready; hudCache.catchNone = none;
      const cb = $('btn-catch');
      cb.classList.toggle('ready', ready); cb.classList.toggle('none', none);
    }
    $('btn-dash').classList.toggle('cooling', player.stamina < 1);
    // ---- v5: 129.4 공명 버튼 상태 (원형 게이지 · 점등 · 콤보)
    const btnRes = $('btn-res');
    if (btnRes) {
      const gPct = Math.floor(state.res.gauge);
      if (force || gPct !== hudCache.resG) {
        hudCache.resG = gPct;
        btnRes.style.setProperty('--g', String(gPct));
        const pc = $('res-pct'); if (pc) pc.textContent = gPct + '%';
        btnRes.classList.toggle('ready', gPct >= 100 && state.res.overT <= 0);
      }
      const overOn = state.res.overT > 0;
      if (force || overOn !== hudCache.resOver) { hudCache.resOver = overOn; btnRes.classList.toggle('over', overOn); }
      const comboTxt = overOn && state.res.combo > 0 ? ('×' + state.res.combo) : '';
      if (force || comboTxt !== hudCache.resCombo) {
        hudCache.resCombo = comboTxt;
        const rc = $('res-combo'); if (rc) { rc.hidden = !comboTxt; if (comboTxt) $('res-combo-n').textContent = comboTxt; }
      }
      const ri = resonanceInfo();
      const riKey = (ri.single ? 'S' + ri.single.el + ri.single.count : '') + (ri.harmony ? 'H' : '') + (ri.over ? 'O' : '');
      if (force || riKey !== hudCache.resKey) {
        hudCache.resKey = riKey;
        const sb = $('res-badge');
        if (sb) {
          const parts = [];
          if (ri.single) parts.push(EL[ri.single.el].ko + '×' + ri.single.count);
          if (ri.harmony) parts.push('화음');
          if (ri.over) parts.push('과공명 129.4');
          if (parts.length) { sb.hidden = false; sb.textContent = parts.join(' · '); } else sb.hidden = true;
        }
      }
    }
    { // v5: 메뉴 버튼 알림 점 (기록/의뢰/파견/업적/기지)
      const mDot = (unread > 0) || (claimable > 0) || (dispReady > 0) || (achReady > 0) || (facAff > 0);
      if (force || mDot !== hudCache.menuDot) { hudCache.menuDot = mDot; const md = $('menu-dot'); if (md) md.hidden = !mDot; }
    }
    { // v5.1: 편성 버튼 · 진화 탭 알림 점 (진화 조건 충족 몬스터 / 출격 빈 칸)
      let evoReady = false;
      for (const r of state.party.roster) { if (evoCheck(r).ok) { evoReady = true; break; } }
      const openSlot = state.party.active.length < maxPartyUnlocked();
      const partyDot = evoReady || openSlot;
      const pdSig = (partyDot ? 'P' : '') + (evoReady ? 'E' : '');
      if (force || pdSig !== hudCache.partyDot) {
        hudCache.partyDot = pdSig;
        const pd = $('party-dot'); if (pd) pd.hidden = !partyDot;
        const ed = $('evo-dot'); if (ed) ed.hidden = !evoReady;
      }
    }
    // zone pill (throttled)
    const now = performance.now();
    if (force || now - hudCache.zoneT > 260) {
      hudCache.zoneT = now;
      const ptx = Math.floor(player.x / T), pty = Math.floor(player.y / T);
      const chPeek = EVW.peek(state.pcx, state.pcy);
      const bi = (chPeek && chPeek.town) ? EVW.B.TOWN : EVW.biomeAtTile(ptx, pty);
      const dist = Math.round(Math.hypot(player.x / T - 8.5, player.y / T - 8.5));
      const z = EVW.zoneIndexAtDist(dist);
      const zi = EVW.zoneInfo(z);
      const safeHere = !!safeTownAt(player.x, player.y);
      const sig = bi + ':' + z + ':' + dist + ':' + (safeHere ? 'S' : '');
      if (sig !== hudCache.zone) {
        hudCache.zone = sig;
        $('zone-lv').textContent = 'Z' + z + ' · Lv.' + zi.lv[0] + '~' + zi.lv[1];
        $('zone-dist').textContent = dist + 'm';
        const ico = EVW.BIOMES[bi].ico;
        putIcon($('zone-ico'), ico === 'star' ? EVS.icon('star', 2) : ico === 'home' ? EVS.icon('home', 2) : EVS.elIcon(ico, 2));
        const zp = $('zone-pill'); zp.className = 'pill z' + Math.min(5, z) + (safeHere ? ' safe' : '');
        const tag = $('safe-tag'); if (tag) tag.hidden = !safeHere;
      }
    }
  }
  function updateStoryDot() {
    const unread = storyUnreadCount();
    const d = $('story-dot'); if (d) d.hidden = unread <= 0;
    hudCache.story = String(unread);
  }

  // ------------------------------------------------------------------ world map overlay (infinite, pannable, zoomable)
  const ZOOMS = [48, 24, 12, 6];
  const mapCanvas = $('worldmap');
  const mapDragging = { on: false, lastX: 0, lastY: 0, moved: 0 };
  const mapPointers = new Map();
  let pinchStart = null;
  function openMap() {
    if (state.mapOpen) return;
    state.mapOpen = true; $('map-overlay').hidden = false;
    state.mapView.cx = player.x / CPX; state.mapView.cy = player.y / CPX;
    renderTownChips();
    renderBigMap();
    EVA.sfx.pop();
  }
  function closeMap() { if (!state.mapOpen) return; state.mapOpen = false; $('map-overlay').hidden = true; }
  function toggleMap() { if (!state.started) return; if (state.mapOpen) closeMap(); else { closeParty(); closeBounty(); openMap(); } }
  function biomeColForChunk(cx, cy) {
    // dominant biome colour estimate using centre tile
    const b = EVW.biomeAtTile(cx * CS + 8, cy * CS + 8);
    return EVW.BIOMES[b].col;
  }
  function mapPos(wx, wy, z, ccx, ccy) {
    return [Math.round(288 + (wx / CPX - ccx) * z), Math.round(288 + (wy / CPX - ccy) * z)];
  }
  function renderBigMap() {
    const g = mapCanvas.getContext('2d');
    const W = 576, z = ZOOMS[state.mapView.zoom];
    const ccx = state.mapView.cx, ccy = state.mapView.cy;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0b1624'; g.fillRect(0, 0, W, W);
    const halfC = W / 2 / z;
    const cx0 = Math.floor(ccx - halfC) - 1, cx1 = Math.ceil(ccx + halfC) + 1;
    const cy0 = Math.floor(ccy - halfC) - 1, cy1 = Math.ceil(ccy + halfC) + 1;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const px0 = Math.round(W / 2 + (cx - ccx) * z), py0 = Math.round(W / 2 + (cy - ccy) * z);
      const k = cx + ',' + cy;
      const vis = state.visited[k];
      const ch = EVW.peek(cx, cy);
      if (vis) {
        if (ch && ch.map && z >= 12) g.drawImage(ch.map, 0, 0, CS, CS, px0, py0, z, z);
        else { g.fillStyle = biomeColForChunk(cx, cy); g.fillRect(px0, py0, z, z); }
      } else {
        g.fillStyle = '#101f31'; g.fillRect(px0, py0, z, z);
        if (ch && ch.biome === EVW.B.WATER) { g.fillStyle = '#132a40'; g.fillRect(px0, py0, z, z); }
      }
    }
    // faint grid
    if (z >= 12) {
      g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1;
      for (let cx = cx0; cx <= cx1 + 1; cx++) { const px0 = Math.round(W / 2 + (cx - ccx) * z) + 0.5; g.beginPath(); g.moveTo(px0, 0); g.lineTo(px0, W); g.stroke(); }
      for (let cy = cy0; cy <= cy1 + 1; cy++) { const py0 = Math.round(W / 2 + (cy - ccy) * z) + 0.5; g.beginPath(); g.moveTo(0, py0); g.lineTo(W, py0); g.stroke(); }
    }
    // discovered shrines (seen map keys: chunk key 'cx,cy' string with possibly negative coords)
    const drawDia = (x, y, r, col) => { g.fillStyle = col; for (let i = -r; i <= r; i++) { const w = r - Math.abs(i); g.fillRect(Math.round(x - w), Math.round(y + i), w * 2 + 1, 1); } };
    for (const k in state.shrineSeen) {
      const parts = k.split(',');
      const cx = parseInt(parts[0], 10), cy = parseInt(parts[1], 10);
      if (!isFinite(cx) || !isFinite(cy)) continue;
      const [mx, my] = mapPos((cx + 0.5) * CPX, (cy + 0.5) * CPX, z, ccx, ccy);
      if (mx < -10 || mx > W + 10 || my < -10 || my > W + 10) continue;
      const lit = !!state.shrines[k];
      drawDia(mx, my, 6, '#101820'); drawDia(mx, my, 4, lit ? '#ffd84a' : '#9aa8b8'); if (lit) drawDia(mx, my, 2, '#fff6c8');
    }
    // active rifts
    const pulse = 0.5 + 0.5 * Math.sin(state.realT * 5);
    for (const k in state.rifts) {
      const rf = state.rifts[k];
      const [mx, my] = mapPos((rf.cx + 0.5) * CPX, (rf.cy + 0.5) * CPX, z, ccx, ccy);
      if (mx < -14 || mx > W + 14 || my < -14 || my > W + 14) continue;
      drawDia(mx, my, 8 + Math.round(pulse * 3), 'rgba(200,144,255,' + (0.25 + 0.25 * pulse).toFixed(2) + ')');
      drawDia(mx, my, 6, '#1c1030'); drawDia(mx, my, 4, '#a866ff'); drawDia(mx, my, 2, '#ffe9ff');
    }
    // v4 named bounty bosses (tracked one pulses)
    for (const def of BOSSES) {
      if (state.bountyBoss[def.id]) continue;
      const rc = resolveBossChunk(def);
      const [bx2, by2] = mapPos(rc.px, rc.py, z, ccx, ccy);
      if (bx2 < -14 || bx2 > W + 14 || by2 < -14 || by2 > W + 14) continue;
      const tr = state.huntTrack === def.id;
      if (tr) drawDia(bx2, by2, 9 + Math.round(pulse * 2), 'rgba(255,90,74,0.35)');
      drawDia(bx2, by2, 7, '#101014'); drawDia(bx2, by2, 5, tr ? '#ff5a4a' : '#b8563a'); drawDia(bx2, by2, 2, '#fff0c0');
    }
    // zone rings (distance tiers from origin)
    const ocx = Math.round(W / 2 + (0.5 - ccx) * z), ocy = Math.round(W / 2 + (0.5 - ccy) * z);
    for (let zi = 1; zi < EVW.ZONES.length; zi++) {
      const rad = Math.round(EVW.ZONES[zi].from / 16 * z);
      if (rad < 8 || rad > W * 2) continue;
      g.strokeStyle = zi % 2 ? 'rgba(255,210,122,0.26)' : 'rgba(143,240,200,0.22)'; g.lineWidth = 1;
      g.beginPath(); g.arc(ocx, ocy, rad, 0, 6.29); g.stroke();
      if (rad < W * 0.72) { g.fillStyle = 'rgba(255,225,160,0.7)'; g.font = '11px Galmuri11, monospace'; g.fillText('Z' + zi, ocx + Math.round(rad * 0.71) + 2, ocy - Math.round(rad * 0.71)); }
    }
    // discovered survivor towns
    for (const tk in state.towns) {
      const tw = state.towns[tk]; if (tw.origin) continue;
      const [mx, my] = mapPos(tw.cx * CPX + 136, tw.cy * CPX + 136, z, ccx, ccy);
      if (mx < -14 || mx > W + 14 || my < -14 || my > W + 14) continue;
      g.fillStyle = '#0c1014'; g.fillRect(mx - 6, my - 6, 12, 12);
      g.fillStyle = tw.bonus === 'gear' ? '#ffd27a' : tw.bonus === 'med' ? '#8ff0c8' : tw.bonus === 'orb' ? '#c890ff' : tw.bonus === 'upgrade' ? '#8fc8ff' : '#e8e0cc';
      g.fillRect(mx - 5, my - 5, 10, 4); g.fillStyle = '#c9bda4'; g.fillRect(mx - 5, my - 1, 10, 5); g.fillStyle = '#4a3a28'; g.fillRect(mx - 1, my + 1, 2, 3);
      g.fillStyle = '#00e6c8'; g.fillRect(mx + 4, my - 6, 2, 2);
    }
    // village home marker (chunk 0,0 centre → world (128,128) = tile (8,8))
    {
      const [vx, vy] = mapPos(128, 128, z, ccx, ccy);
      if (vx > -12 && vx < W + 12 && vy > -12 && vy < W + 12) {
        g.fillStyle = '#1f2530'; g.fillRect(vx - 6, vy - 6, 12, 12);
        g.fillStyle = '#e8503c'; g.fillRect(vx - 5, vy - 5, 10, 4); g.fillStyle = '#fff2d8'; g.fillRect(vx - 4, vy - 1, 8, 6); g.fillStyle = '#8a5a2c'; g.fillRect(vx - 1, vy + 1, 3, 4);
      }
    }
    // boss markers (active bosses in loaded chunks)
    for (const w of state.wilds) {
      if (!w.boss || !w.alive) continue;
      const [mx, my] = mapPos(w.x, w.y, z, ccx, ccy);
      drawDia(mx, my, 6, '#ff5a5a'); drawDia(mx, my, 3, '#fff0c0');
    }
    // player marker
    const [pxx, pyy] = mapPos(player.x, player.y, z, ccx, ccy);
    const pl = 7 + Math.sin(state.realT * 5) * 2.5;
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(pxx, pyy, pl, 0, 6.29); g.fill();
    g.fillStyle = '#101820'; g.fillRect(pxx - 4, pyy - 4, 8, 8);
    g.fillStyle = '#fff6d4'; g.fillRect(pxx - 3, pyy - 3, 6, 6);
    g.fillStyle = '#e8453c'; g.fillRect(pxx - 1, pyy - 1, 2, 2);
    // frame
    g.strokeStyle = 'rgba(255,246,220,.18)'; g.lineWidth = 2; g.strokeRect(1, 1, W - 2, W - 2);
    const mdist = Math.round(Math.hypot(player.x / T - 8.5, player.y / T - 8.5));
    $('map-coord').textContent = 'Z' + EVW.zoneIndexAtDist(mdist) + ' · ' + mdist + 'm';
  }
  function mapZoom(delta) {
    state.mapView.zoom = clamp(state.mapView.zoom + delta, 0, ZOOMS.length - 1);
    renderBigMap();
  }
  function mapCenterPlayer() {
    state.mapView.cx = player.x / CPX; state.mapView.cy = player.y / CPX;
    renderBigMap();
  }
  function teleportHome() {
    player.x = SPAWN_X; player.y = SPAWN_Y; player.dead = 0; player.kbt = 0; player.dashT = 0; player.iframes = 1.2;
    resetTrail(player.x, player.y);
    followers.forEach((f, i) => { f.x = player.x; f.y = player.y + 15 + i * 13; });
    cam.x = player.x; cam.y = player.y - 8;
    player.lastTx = -999; player.lastTy = -999;
    state.flash = Math.max(state.flash, 0.35);
    savePos();
    EVA.sfx.pop();
    closeMap();
    state.pcxInit = false; // force window refresh
    updateStreaming();
  }

  // ------------------------------------------------------------------ party hub v5: 출격(최대 6) | 보관소 | 진화 | 융합
  function onTap(el, fn) { if (!el) return; el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(e); }); }
  function openParty(tab) {
    if (state.partyOpen) { if (tab) { state.v5.partyTab = tab; renderPartyOverlay(); } return; }
    state.partyOpen = true; $('party-overlay').hidden = false; state.armFuse = null;
    if (tab) state.v5.partyTab = tab;
    renderPartyOverlay();
    EVA.sfx.pop();
  }
  function closeParty() { if (!state.partyOpen) return; state.partyOpen = false; $('party-overlay').hidden = true; state.armFuse = null; }
  function setPartyTab(tab) {
    state.v5.partyTab = tab;
    document.querySelectorAll('#party-tabs .pt-tab').forEach(b => b.classList.toggle('on', b.dataset.ptab === tab));
    document.querySelectorAll('#party-overlay .pv-pane').forEach(p => { p.hidden = p.dataset.ppane !== tab; });
    EVA.sfx.pop();
  }
  function evoTag(r) {
    const ev = clamp(r.ev | 0, 1, 3) || 1;
    if (r.h) return { txt: V5.EVO_ROMAN[ev] + '·융', cls: 'hy' };
    if (ev >= 3) return { txt: 'III', cls: 'iii' };
    if (ev === 2) return { txt: 'II', cls: 'ii' };
    return null;
  }
  function hyDeg(r) { return r && r.h ? (V5.ELHUE[EL_ORDER[r.h.e2]] || 0) : 0; }
  function starsTxt(r) { const s = clamp(r.st | 0, 1, 5) || 1; return s > 1 ? '★' + s : ''; }
  function makePickCard(r, opts) {
    opts = opts || {};
    const lvl = levelOf(r.x); const el = elNameOf(r);
    const d = document.createElement('div');
    let cls = 'pick-card';
    if (opts.inParty) cls += ' in-party';
    if (opts.cls) cls += ' ' + opts.cls;
    if (r.h) cls += ' hybrid';
    if (modsOf(r).sig) cls += ' sig';
    if (opts.dim) cls += ' dim';
    d.className = cls;
    const tg = evoTag(r); const st = starsTxt(r);
    d.innerHTML =
      (tg ? '<span class="pc-tag ' + tg.cls + '">' + tg.txt + '</span>' : '') +
      '<img class="pc-eli" src="' + EVS.elIconURL(el, 2) + '" alt="">' +
      (r.h ? '<img class="pc-eli2" src="' + EVS.elIconURL(EL_ORDER[r.h.e2], 2) + '" alt="">' : '') +
      '<img class="sp" src="' + urlOf(r, 2) + '" alt=""' + (r.h ? ' style="--hh:' + hyDeg(r) + 'deg"' : '') + '>' +
      '<div class="pc-name">' + esc(nameOf(r)) + '</div>' +
      '<div class="pc-sub">Lv.' + lvl + (opts.sub ? ' · ' + esc(opts.sub) : '') + '</div>' +
      (st ? '<span class="pc-star">' + st + '</span>' : '');
    if (opts.onClick) onTap(d, opts.onClick);
    return d;
  }
  function renderSynergyBar() {
    const ri = resonanceInfo();
    const box = $('pv-synergy');
    let h = '';
    if (ri.single) h += '<span class="syn-chip on-single">단일 공명 · ' + EL[ri.single.el].ko + ' ×' + ri.single.count + ' <i>+' + Math.round(ri.single.pct * 100) + '%</i></span>';
    else h += '<span class="syn-chip">단일 공명 <i>같은 속성 2마리</i></span>';
    if (ri.harmony) h += '<span class="syn-chip on-harmony">화음 공명 <i>' + ri.distinct + '속성 · 준비 -15%</i></span>';
    else h += '<span class="syn-chip">화음 공명 <i>3속성 이상</i></span>';
    if (ri.over) h += '<span class="syn-chip on-over">과공명 129.4 <i>진화·융합 ' + ri.ef + '마리</i></span>';
    else h += '<span class="syn-chip">과공명 129.4 <i>진화·융합 2마리</i></span>';
    box.innerHTML = h;
  }
  function renderActivePane() {
    const slots = $('party-slots'); slots.innerHTML = '';
    const unlocked = maxPartyUnlocked();
    for (let i = 0; i < V5.PARTY_MAX; i++) {
      const uid = state.party.active[i]; const r = uid ? rosterByUid(uid) : null;
      const d = document.createElement('div');
      const locked = i >= unlocked;
      d.className = 'slot' + (r ? ' filled' : '') + (i === 0 && r ? ' lead' : '') + (locked ? ' locked' : '');
      if (locked) {
        const cost = V5.SLOT_UNLOCK[i + 1];
        const freeByAnt = cost && facLv('antenna') >= cost.antenna;
        d.innerHTML = '<div class="lock-ico">🔒</div><div class="slot-unlock-t">' + (i + 1) + '번째 칸</div><div class="slot-unlock-c">' +
          (cost ? (freeByAnt ? '무선탑 Lv.' + cost.antenna + ' 해금 가능' : cost.coins + '캡 · 무선탑 Lv.' + cost.antenna) : '') + '</div>';
        onTap(d, () => {
          if (unlockPartySlot(i + 1)) { renderPartyOverlay(); }
          else { EVA.sfx.deny(); queueToast('bolt', '해금 조건 부족', cost ? ('코인 ' + cost.coins + ' 또는 기지 무선탑 Lv.' + cost.antenna) : ''); }
        });
      } else if (r) {
        const lvl = levelOf(r.x); const el = elNameOf(r);
        const tg = evoTag(r); const st = starsTxt(r);
        d.innerHTML = (i === 0 ? '<span class="lead-star">★</span>' : '') +
          (tg ? '<span class="slot-evo ' + tg.cls + '">' + tg.txt + '</span>' : '') +
          '<img class="el-badge" src="' + EVS.elIconURL(el, 2) + '" alt="">' +
          '<img class="sp' + (r.h ? ' hy-img' : '') + '" src="' + urlOf(r, 2) + '" alt=""' + (r.h ? ' style="--hh:' + hyDeg(r) + 'deg"' : '') + '>' +
          '<div class="slot-name">' + esc(nameOf(r)) + '</div><div class="slot-lv">Lv.' + lvl + '</div>' +
          (st ? '<span class="slot-stars">' + st + '</span>' : '');
        onTap(d, () => { makeLead(uid); });
      } else {
        d.innerHTML = '<div class="empty-paw">+</div>';
      }
      slots.appendChild(d);
    }
    // 전술 진형 3종
    const fb = $('form-btns'); fb.innerHTML = '';
    for (const f of V5.FORMATIONS) {
      const b = document.createElement('button');
      b.className = 'form-btn' + (state.party.form === f.id ? ' on' : '');
      b.innerHTML = '<b>' + f.ko + '</b><small>' + f.desc + '</small>';
      onTap(b, () => setFormation(f.id));
      fb.appendChild(b);
    }
    // 친구 선택
    const pg = $('party-pick'); pg.innerHTML = '';
    if (!state.party.roster.length) { pg.innerHTML = '<div class="ev-empty" style="grid-column:1/-1">아직 친구가 없어 — 약해진 잔향체에게 포획 오브를 던져 봐!</div>'; }
    for (const r of state.party.roster) {
      pg.appendChild(makePickCard(r, { inParty: state.party.active.indexOf(r.u) >= 0, onClick: () => togglePartyMember(r.u) }));
    }
  }
  function renderStoragePane() {
    // 보관소: 친구 카드(탭 → 도감 상세) + 도감
    const rg = $('roster-grid'); rg.innerHTML = '';
    if (!state.party.roster.length) {
      rg.innerHTML = '<div id="roster-empty">아직 친구가 없어 — 약해진 오염체에게 포획 오브를 던져 봐!</div>';
    } else {
      for (const r of state.party.roster) {
        rg.appendChild(makePickCard(r, {
          inParty: state.party.active.indexOf(r.u) >= 0,
          onClick: () => { openCodex('roster', r.u); }
        }));
      }
    }
    // core dex (14)
    const dg = $('dex-grid'); dg.innerHTML = '';
    let caught = 0;
    for (let i = 0; i < SPECIES.length; i++) {
      const ok = !!state.dex.sp[i]; if (ok) caught++;
      const d = document.createElement('div');
      d.className = 'dexcell' + (ok ? ' caught' : '');
      d.innerHTML = (ok ? '<img class="el-badge" src="' + EVS.elIconURL(SPECIES[i].el, 2) + '" alt="">' : '') +
        '<img src="' + EVS.creatureURL(i, 2, !ok) + '" alt="">';
      d.title = SPECIES[i].ko;
      d.setAttribute('role', 'button');
      d.setAttribute('aria-label', (ok ? SPECIES[i].ko : '미발견 잔향체 ' + String(i + 1).padStart(2, '0')) + ' — 상세 보기');
      d.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); openCodex('mon', i); });
      dg.appendChild(d);
    }
    const found = caught + state.dex.seedCount;
    $('party-count').textContent = state.party.roster.length + '마리';
    $('dex-core').textContent = caught + '/' + SPECIES.length;
    $('dex-found').textContent = String(found);
    $('dex-caught').textContent = String(state.dex.caught);
    const ag = $('dex-arch-grid'); ag.innerHTML = '';
    let archN = 0;
    for (let a = 0; a < 12; a++) {
      const ok = !!state.dex.ar[a]; if (ok) archN++;
      const seed = EVS.archDemoSeed(a);
      const cel = document.createElement('div');
      cel.className = 'arch-cell' + (ok ? ' on' : '');
      const im = document.createElement('img');
      im.src = EVS.procURL(seed, a % 6, 0, 2);
      im.alt = EVS.PROC_ARCH[a].ko;
      cel.appendChild(im);
      ag.appendChild(cel);
    }
    $('dex-arch').textContent = archN + '/12';
    const cnt = [0, 0, 0, 0, 0];
    for (const r of state.party.roster) cnt[rarOf(r)]++;
    const rr = $('dex-rar-row'); rr.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const ok = !!state.dex.rr[i] || cnt[i] > 0;
      const sp = document.createElement('span');
      sp.className = 'rar-chip' + (ok ? ' on' : '');
      sp.style.color = ok ? (i >= 3 ? EVS.RAR_COL[i] : '#3a2a1c') : '';
      sp.innerHTML = EVS.RAR_KO[i] + ' <b>' + cnt[i] + '</b>';
      rr.appendChild(sp);
    }
  }
  function renderEvoPane() {
    const list = $('evo-list'), det = $('evo-detail');
    if (!state.party.roster.length) {
      det.innerHTML = '<div class="ev-empty">진화할 친구가 없다 — 먼저 잔향체를 포획해 보라.</div>';
      list.innerHTML = '';
      return;
    }
    if (!state.v5.evoPick || !rosterByUid(state.v5.evoPick)) state.v5.evoPick = state.party.roster[0].u;
    const r = rosterByUid(state.v5.evoPick);
    const lvl = levelOf(r.x), el = elNameOf(r), ev = clamp(r.ev | 0, 1, 3) || 1;
    const ck = evoCheck(r);
    const m = modsOf(r);
    const curEl = evoNameOf(r, ev);
    const nextEl = evoNameOf(r, Math.min(3, ev + 1));
    const hhAttr = r.h ? ' style="--hh:' + hyDeg(r) + 'deg"' : '';
    let h = '<div class="ev-card">';
    h += '<div class="ev-top"><img class="sp' + (r.h ? ' hy-img' : '') + '" src="' + urlOf(r, 2) + '" alt=""' + hhAttr + '>' +
      '<div class="ev-info"><b>' + esc(curEl) + (starsTxt(r) ? ' ' + starsTxt(r) : '') + '</b>' +
      '<span class="ev-sub">' + esc(EL[el].ko) + (r.h ? '×' + esc(EL[EL_ORDER[r.h.e2]].ko) : '') + ' · Lv.' + lvl + ' · 진화 ' + V5.EVO_ROMAN[ev] + ' (' + V5.EVO_LABEL[ev] + ')</span>' +
      '<span class="ev-sub">공격 ×' + m.dmg.toFixed(2) + ' · 체력 ×' + m.hp.toFixed(2) + ' · 준비 ×' + m.cd.toFixed(2) + (m.crit > 0 ? ' · 치명 +' + Math.round(m.crit * 100) + '%' : '') + '</span></div></div>';
    h += '<div class="ev-path">';
    for (let s = 1; s <= 3; s++) {
      const cls = s === ev ? ' cur' : (s === ev + 1 ? ' next' : '');
      h += '<div class="ev-stage' + cls + '"><img src="' + urlOf(r, 2) + '" alt=""' + (s > ev ? ' style="filter:grayscale(.7) brightness(.75);opacity:.7"' : (r.h ? ' style="--hh:' + hyDeg(r) + 'deg"' : '')) + '>' +
        '<b>' + esc(evoNameOf(r, s)) + '</b><span>' + V5.EVO_ROMAN[s] + ' ' + V5.EVO_LABEL[s] + '</span></div>';
    }
    h += '</div>';
    if (ck.max) {
      h += '<div class="ev-desc">이미 <b>공명 정점형(III)</b> — 최대 진화 단계에 도달했다.</div>';
      h += '<button class="big-btn off" id="btn-evolve" disabled>최대 진화 완료</button>';
    } else {
      const c = ck.c;
      h += '<div class="ev-desc">다음 진화 → <b>' + esc(nextEl) + '</b> · ' + V5.EVO_STAT_GAIN[ev] + '</div>';
      h += '<div class="ev-chips">' +
        '<span class="ev-chip ' + (lvl >= c.lv ? 'ok' : 'no') + '">Lv.' + lvl + ' / Lv.' + c.lv + '</span>' +
        '<span class="ev-chip ' + (player.scrap >= c.scrap ? 'ok' : 'no') + '">고철 ' + player.scrap + '/' + c.scrap + '</span>' +
        '<span class="ev-chip ' + (player.batt >= c.batt ? 'ok' : 'no') + '">배터리 ' + player.batt + '/' + c.batt + '</span>' +
        (c.core ? '<span class="ev-chip ' + (player.core >= c.core ? 'ok' : 'no') + '">코어 ' + player.core + '/' + c.core + '</span>' : '') +
        '</div>';
      h += '<button class="big-btn' + (ck.ok ? '' : ' off') + '" id="btn-evolve"' + (ck.ok ? '' : ' disabled') + '>' +
        (ck.ok ? '진화 실행 → ' + V5.EVO_LABEL[ev + 1] : '조건 부족: ' + esc(ck.lack.join(' · '))) + '</button>';
    }
    h += '</div>';
    det.innerHTML = h;
    const be = $('btn-evolve');
    if (be && !ck.max) onTap(be, () => { doEvolve(r.u); });
    list.innerHTML = '';
    for (const rr of state.party.roster) {
      const e2 = clamp(rr.ev | 0, 1, 3) || 1;
      const okc = evoCheck(rr);
      const card = makePickCard(rr, {
        cls: rr.u === r.u ? 'sel' : '',
        sub: '진화 ' + V5.EVO_ROMAN[e2] + (okc.max ? '' : okc.ok ? '↑' : ''),
        onClick: () => { state.v5.evoPick = rr.u; EVA.sfx.pop(); renderEvoPane(); }
      });
      list.appendChild(card);
    }
  }
  function pkChip(txt, ok) { return '<span class="ev-chip ' + (ok ? 'ok' : '') + '">' + esc(txt) + '</span>'; }
  function renderFusionPane() {
    const a = state.v5.fuA ? rosterByUid(state.v5.fuA) : null;
    const b = state.v5.fuB ? rosterByUid(state.v5.fuB) : null;
    if (state.v5.fuA && !a) state.v5.fuA = null;
    if (state.v5.fuB && !b) state.v5.fuB = null;
    const slotA = $('fu-a'), slotB = $('fu-b');
    const slotHtml = (r, k) => {
      if (!r) return '<span class="fs-k ' + (k === 'B' ? 'b' : '') + '">' + k + '</span><span>' + (k === 'A' ? '기준 몬스터 선택' : '재료 몬스터 선택') + '</span>';
      return '<span class="fs-k ' + (k === 'B' ? 'b' : '') + '">' + k + '</span>' +
        '<img class="' + (r.h ? 'hy-img' : '') + '" src="' + urlOf(r, 2) + '" alt=""' + (r.h ? ' style="--hh:' + hyDeg(r) + 'deg"' : '') + '>' +
        '<span class="fs-t"><b>' + esc(nameOf(r)) + (starsTxt(r) ? ' ' + starsTxt(r) : '') + '</b><span>Lv.' + levelOf(r.x) + ' · 진화 ' + V5.EVO_ROMAN[clamp(r.ev | 0, 1, 3) || 1] + '</span></span>';
    };
    slotA.className = 'fu-slot' + (a ? ' filled' : '') + (state.v5.fuPick === 'A' ? ' sel' : '');
    slotB.className = 'fu-slot b' + (b ? ' filled' : '') + (state.v5.fuPick === 'B' ? ' sel' : '');
    slotA.innerHTML = slotHtml(a, 'A');
    slotB.innerHTML = slotHtml(b, 'B');
    const pvBox = $('fu-preview');
    let h = '';
    if (a && b) {
      const pv = fusionInfo(a, b);
      if (!pv) { h = '<div class="ev-empty">같은 몬스터끼리는 융합할 수 없다.</div>'; }
      else {
        const m0 = modsOf(a);
        const m1 = pv.kind === 'same' ? (function () { const pvEntry = { u: a.u, s: a.s, p: a.p, e: a.e, r: pv.rNew != null ? pv.rNew : a.r, x: a.x, ev: pv.evo, st: pv.star, h: a.h }; return modsOf(pvEntry); })() : pv.mods;
        const hy = pv.kind === 'hybrid';
        const hh = hy ? (V5.ELHUE[pv.e2] || 0) : hyDeg(a);
        h += '<div class="fu-card"><div class="fu-top">' +
          '<img class="sp' + (hy || a.h ? ' hy-img' : '') + '" src="' + urlOf(a, 2) + '" alt=""' + (hy || a.h ? ' style="--hh:' + hh + 'deg"' : '') + '>' +
          '<div class="fu-info"><b>' + esc(pv.name) + (pv.starTxt ? ' ' + pv.starTxt : '') + '</b>' +
          '<span class="fu-sub">' + (hy ? ('하이브리드 · ' + esc(EL[pv.e1].ko) + '×' + esc(EL[pv.e2].ko)) : '동종 승급 합체') + ' · 진화 ' + V5.EVO_ROMAN[pv.evo] + (isProc(a) && pv.rNew != null ? ' · 등급 ' + EVS.RAR_KO[pv.rNew] : '') + '</span>' +
          '<span class="fu-sub">Lv.' + pv.lvlBefore + ' → Lv.' + pv.lvlAfter + ' (+' + pv.expGain + ' exp)</span></div></div>' +
          '<div class="fu-chips">' +
          pkChip(hy ? ('★' + pv.star + ' · 융합체') : ('★' + pv.star + ' 성급 승급'), pv.ok) +
          (hy ? '<span class="ev-chip trait">[' + esc(pv.trait.ko) + '] ' + esc(pv.trait.desc) + '</span>' : '') +
          (pv.recipe ? '<span class="ev-chip sig">시그니처 「' + esc(pv.recipe.name) + '」</span>' : '') +
          pkChip('공격 ×' + m0.dmg.toFixed(2) + ' → ×' + m1.dmg.toFixed(2), pv.ok) +
          pkChip('체력 ×' + m0.hp.toFixed(2) + ' → ×' + m1.hp.toFixed(2), pv.ok) +
          (m1.cd < m0.cd ? pkChip('준비 ×' + m0.cd.toFixed(2) + ' → ×' + m1.cd.toFixed(2), true) : '') +
          (m1.crit > m0.crit ? pkChip('치명 ×' + m0.crit.toFixed(2) + ' → ×' + m1.crit.toFixed(2), true) : '') +
          (m1.taken < m0.taken ? pkChip('받는 피해 ×' + m0.taken.toFixed(2) + ' → ×' + m1.taken.toFixed(2), true) : '') +
          (m1.res > m0.res ? pkChip('공명 충전 ×' + m0.res.toFixed(2) + ' → ×' + m1.res.toFixed(2), true) : '') +
          '</div>';
        if (hy) h += '<div class="ev-desc">계보: <b>' + esc(pv.h2.pa) + '</b> × <b>' + esc(pv.h2.pb) + '</b> · 승계 특성은 재료 B의 「' + esc(EL[pv.e2].ko) + '」 속성에서 온다.</div>';
        else h += '<div class="ev-desc">같은 종 2마리를 합쳐 <b>성급</b>을 올리고 경험치·등급을 승계한다.' + (pv.ok ? '' : ' <b>' + esc(pv.reason || '') + '</b>') + '</div>';
        h += '<button class="big-btn fuse' + (pv.ok ? '' : ' off') + '" id="btn-fuse"' + (pv.ok ? '' : ' disabled') + '>' +
          (pv.ok ? (hy ? '융합 실행 (재료 ' + esc(baseNameOf(b)) + ' 소모)' : '합체 실행 (★' + pv.star + ' 승급)') : esc(pv.reason || '재료 조건 부족')) + '</button></div>';
      }
    } else {
      h = '<div class="ev-empty">' + (state.v5.fuPick === 'B' ? '재료 B로 쓸 몬스터를 고르세요' : '기준 A와 재료 B를 고르면 결과를 미리 보여준다') + '</div>';
    }
    pvBox.innerHTML = h;
    const bf = $('btn-fuse');
    if (bf) onTap(bf, () => { if (a && b) doFusion(a.u, b.u); });
    const list = $('fu-list'); list.innerHTML = '';
    const pick = state.v5.fuPick;
    for (const r of state.party.roster) {
      let cls = '', dim = false;
      if (pick === 'A' && r.u === state.v5.fuA) cls = 'sel-a';
      if (pick === 'B' && r.u === state.v5.fuB) cls = 'sel';
      if (pick === 'B' && r.u === state.v5.fuA) dim = true;
      if (pick === 'A' && r.u === state.v5.fuB) dim = true;
      const card = makePickCard(r, {
        cls: cls, dim: dim,
        onClick: () => {
          if (pick === 'B') {
            if (r.u === state.v5.fuA) return;
            state.v5.fuB = r.u; state.v5.fuPick = null;
          } else {
            if (r.u === state.v5.fuB) state.v5.fuB = null;
            state.v5.fuA = r.u; state.v5.fuPick = 'B';
          }
          EVA.sfx.pop(); renderFusionPane();
        }
      });
      list.appendChild(card);
    }
    $('fu-hint').textContent = pick === 'B' ? '이제 재료(B)를 고르세요' : (pick === 'A' ? '기준(A)을 고르세요' : (a && b ? '결과 확인 후 실행' : '기준(A)을 먼저 고르세요'));
  }
  function renderPartyOverlay() {
    $('party-count').textContent = state.party.roster.length + '마리';
    renderSynergyBar();
    const tab = state.v5.partyTab || 'active';
    document.querySelectorAll('#party-tabs .pt-tab').forEach(b => b.classList.toggle('on', b.dataset.ptab === tab));
    document.querySelectorAll('#party-overlay .pv-pane').forEach(p => { p.hidden = p.dataset.ppane !== tab; });
    renderActivePane();
    renderStoragePane();
    renderEvoPane();
    renderFusionPane();
  }
  function autoParty() {
    const scored = state.party.roster.slice().map(r => ({ r: r, sc: levelOf(r.x) + ((r.ev | 0) - 1) * 6 + ((r.st | 0) - 1) * 3 + (r.h ? 5 : 0) + rarOf(r) * 2 + (r.h && r.h.rc ? 6 : 0) }))
      .sort((a, b) => b.sc - a.sc);
    const maxN = maxPartyUnlocked();
    const next = scored.slice(0, maxN).map(o => o.r.u);
    if (next.length) state.party.active = next;
    saveParty(); syncFollowers(); updateHUD(true); renderPartyOverlay();
    EVA.sfx.pop();
  }
  function makeLead(uid) {
    const i = state.party.active.indexOf(uid);
    if (i <= 0) return;
    state.party.active.splice(i, 1);
    state.party.active.unshift(uid);
    saveParty(); syncFollowers(); updateHUD(true); renderPartyOverlay();
    EVA.sfx.pop();
  }
  function togglePartyMember(uid) {
    if (state.armFuse === uid) { state.armFuse = null; renderPartyOverlay(); return; }
    const i = state.party.active.indexOf(uid);
    if (i >= 0) {
      if (i > 0) { makeLead(uid); return; }
      if (state.party.active.length <= 1) return;
      state.party.active.splice(i, 1);
    } else {
      const maxN = maxPartyUnlocked();
      if (state.party.active.length < maxN) state.party.active.push(uid);
      else state.party.active[maxN - 1] = uid;
    }
    saveParty(); syncFollowers(); updateHUD(true); renderPartyOverlay();
    EVA.sfx.pop();
  }
  function doFuse(donorUID) {
    const lead = leadRoster(); if (!lead) return;
    const donor = rosterByUid(donorUID);
    if (!donor || donor.u === lead.u) return;
    const dlvl = levelOf(donor.x);
    const gain = Math.round(expForLevel(dlvl) * 0.35 + 8 + rarOf(donor) * 12 + dlvl * 2);
    const before = levelOf(lead.x);
    lead.x = Math.min(100000000, lead.x + gain);
    const after = levelOf(lead.x);
    const di = state.party.roster.indexOf(donor);
    state.party.roster.splice(di, 1);
    const ai = state.party.active.indexOf(donor.u); if (ai >= 0) state.party.active.splice(ai, 1);
    state.armFuse = null;
    state.fused++;
    saveWorld(); saveParty(); syncFollowers(); updateHUD(true); renderPartyOverlay();
    EVA.sfx.lvl();
    addFloater(player.x, player.y - 26, '+' + gain, '#ffd84a', 2, '▲');
    burstParticles(player.x, player.y - 16, '#ffe27a', 16, 'spark');
    if (after > before) addFloater(player.x, player.y - 40, 'Lv' + after, '#ffffff', 2, '▲');
    queueToast('bolt', '합체', esc(nameOf(donor)) + ' → ' + esc(nameOf(lead)) + ' (Lv.' + after + ')');
    checkEchoes();
  }

  // ------------------------------------------------------------------ story: dialogue, beats, chronicle
  const dlg = { active: false, lines: [], idx: -1, after: null, scriptId: null };
  function isPaused() {
    return state.dialogOpen || state.endingOpen || state.storyOpen || state.mapOpen || state.partyOpen || state.bountyOpen || state.forgeOpen || state.townOpen || state.baseOpen || state.dispatchOpen || state.huntOpen || state.confirmOpen || state.codexOpen || state.v5.menuOpen;
  }
  function playLines(lines, after, scriptId) {
    dlg.lines = lines.slice(); dlg.idx = -1; dlg.after = after || null; dlg.scriptId = scriptId || null;
    dlg.active = true; state.dialogOpen = true;
    $('dialog').hidden = false;
    nextDialogLine();
  }
  function playScript(id, after) {
    const sc = ST.SCRIPTS[id];
    if (!sc) { if (after) after(); return; }
    playLines(sc.lines, after, id);
  }
  function nextDialogLine() {
    dlg.idx++;
    if (dlg.idx >= dlg.lines.length) { closeDialog(true); return; }
    const ln = dlg.lines[dlg.idx];
    if (ln.choice) { showDialogChoice(ln); return; }
    renderDialogLine(ln);
  }
  function renderDialogLine(ln) {
    const c = ST.CAST[ln.w] || ST.CAST.narrator;
    drawPortrait($('dlg-portrait-cv'), c.portrait, c.art || PORTRAIT_ART[c.portrait] || '');
    const nm = $('dlg-name'); nm.textContent = c.name; nm.style.visibility = c.name ? 'visible' : 'hidden';
    const tx = $('dlg-text'); tx.textContent = ln.t; tx.classList.toggle('narr', ln.w === 'narrator');
    $('dlg-choices').hidden = true; $('dlg-choices').innerHTML = '';
    $('dlg-next').classList.remove('off');
  }
  function showDialogChoice(ln) {
    $('dlg-next').classList.add('off');
    const box = $('dlg-choices'); box.hidden = false; box.innerHTML = '';
    for (const opt of ln.choice) {
      const locked = opt.req === 'witness' && !isTrueReady();
      const b = document.createElement('button'); b.className = 'dlg-choice' + (locked ? ' locked' : '');
      if (locked) {
        const tr = truths();
        b.innerHTML = '<b>🔒 ' + esc(opt.t) + '</b><span>해금 조건 — 회수 테이프 12/16 (현재 ' + tapeCount() + ') · 진실 확인 ' + (tr.roan && tr.miru && tr.vern && tr.arin ? '4/4' : ((tr.roan ? 1 : 0) + (tr.miru ? 1 : 0) + (tr.vern ? 1 : 0) + (tr.arin ? 1 : 0)) + '/4') + '</span>';
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); EVA.sfx.deny(); });
      } else {
        b.innerHTML = '<b>' + esc(opt.t) + '</b><span>' + esc(opt.d || '') + '</span>';
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); selectChoice(opt); });
      }
      box.appendChild(b);
    }
  }
  function selectChoice(opt) {
    EVA.sfx.pop();
    if (dlg.scriptId === 'act4') {
      state.story.choice = opt.e || (opt.t.indexOf('닫') >= 0 ? 'seal' : 'open');
      saveStory();
    }
    dlg.lines.splice(dlg.idx + 1, 0, ...opt.add);
    $('dlg-choices').hidden = true; $('dlg-choices').innerHTML = '';
    nextDialogLine();
  }
  function closeDialog(completed) {
    dlg.active = false; state.dialogOpen = false; $('dialog').hidden = true;
    $('dlg-choices').hidden = true; $('dlg-choices').innerHTML = '';
    const cb = dlg.after; dlg.after = null; dlg.scriptId = null;
    if (cb) cb(completed);
  }
  function queueStory(beat) {
    if (state.story.beats[beat]) return;
    if (state.storyQueue.indexOf(beat) >= 0) return;
    state.storyQueue.push(beat);
  }
  function runStoryQueue() {
    if (dlg.active || state.endingOpen) return;
    while (state.storyQueue.length) {
      const beat = state.storyQueue.shift();
      if (state.story.beats[beat]) continue;
      closeBounty(); closeMap(); closeParty(); closeShop();
      playScript(beat, () => onBeatDone(beat));
      return;
    }
  }
  function onBeatDone(beat) {
    state.story.beats[beat] = 1;
    if (beat === 'prologue') {
      state.story.stage = Math.max(state.story.stage, 1);
      player.orbs += 2; player.scrap = Math.max(player.scrap, 4); player.batt = Math.max(player.batt, 2); saveStats();
      spawnTameFriend();
      state.timeOfDay = 0.16;
    } else if (beat === 'act1') state.story.stage = Math.max(state.story.stage, 2);
    else if (beat === 'act2') { state.story.stage = Math.max(state.story.stage, 3); player.orbs += 2; saveStats(); }
    else if (beat === 'act3') state.story.stage = Math.max(state.story.stage, 4);
    else if (beat === 'act4') {
      state.story.stage = 5;
      if (!state.story.choice) state.story.choice = 'open';
    }
    unlockEcho(beat);
    saveStory(); saveWorld();
    updateHUD(true);
    checkAchievements();
    if (beat === 'act4') showEndingCard(state.story.choice);
    else { checkEchoes(); runStoryQueue(); }
  }
  function spawnTameFriend() {
    for (let k = 0; k < 14; k++) {
      const ang = k * 0.47 + 0.6, d = 26 + (k % 3) * 7;
      const x = player.x + Math.cos(ang) * d, y = player.y + Math.sin(ang) * d * 0.7;
      if (!freeAt(x, y, 5)) continue;
      const w = makeWild({ proc: false, sp: 1, seed: 0, elIdx: 0, rar: 0, tx: Math.floor(x / T), ty: Math.floor(y / T), tame: true }, 1, state.pcx + ',' + state.pcy);
      w.x = x; w.y = y; w.homeX = x; w.homeY = y; w.wx = x; w.wy = y; w.maxHp = 2; w.hp = 2; w.tame = true;
      state.wilds.push(w);
      burstHearts(x, y - 12, 3);
      return;
    }
  }
  function unlockEcho(id) {
    if (state.story.echoes[id]) return;
    state.story.echoes[id] = 1;
    if (id.indexOf('e_') === 0) {
      state.story.unread[id] = 1;
      const e = ST.ECHOES.find(x => x.id === id);
      if (e) queueToast('book', '연대기에 기록되었다', e.title);
    }
    saveStory();
    updateStoryDot();
  }
  function discoveredTownCount() { let n = 0; for (const k in state.towns) if (k !== '0,0' && !state.towns[k].origin) n++; return n; }
  function checkEchoes() {
    const lit = litCount();
    let maxRar = -1; for (const k in state.dex.rr) maxRar = Math.max(maxRar, parseInt(k, 10));
    for (const e of ST.ECHOES) {
      if (e.main || state.story.echoes[e.id]) continue;
      const c = e.cond; let ok = false;
      if (c.type === 'shrine') ok = lit >= c.n;
      else if (c.type === 'rift') ok = state.riftClears >= c.n;
      else if (c.type === 'dist') ok = state.maxDist >= c.n;
      else if (c.type === 'rar') ok = maxRar >= c.n;
      else if (c.type === 'fuse') ok = state.fused >= c.n;
      else if (c.type === 'town') ok = discoveredTownCount() >= c.n;
      else if (c.type === 'zone') ok = state.maxZone >= c.n;
      else if (c.type === 'craft') ok = state.craftCount >= c.n;
      else if (c.type === 'gear') ok = state.equipCount >= c.n;
      else if (c.type === 'bunker') ok = Object.keys(state.bunkers).length >= c.n;
      else if (c.type === 'tower') ok = Object.keys(state.towers).length >= c.n;
      else if (c.type === 'rep') ok = state.maxRep >= c.n;
      else if (c.type === 'tape') ok = tapeCount() >= c.n;
      else if (c.type === 'nboss') ok = Object.keys(state.bountyBoss).length >= c.n;
      else if (c.type === 'base') ok = totalFacLv() >= c.n;
      else if (c.type === 'dispatch') ok = (state.dispatch.doneCount || 0) >= c.n;
      else if (c.type === 'enh') ok = (state.base.enhCount || 0) >= c.n;
      else if (c.type === 'choice') ok = state.story.choice === c.c;
      if (ok) unlockEcho(e.id);
    }
  }
  function showEndingCard(choice) {
    const ch = (choice && ST.ENDINGS[choice]) ? choice : 'open';
    const e = ST.ENDINGS[ch];
    state.endingOpen = true;
    $('ending-kicker').textContent = e.kicker;
    $('ending-title').textContent = e.title;
    $('ending-line').textContent = e.line;
    $('ending-stats').textContent = '켜진 중계기 ' + litCount() + ' · 발견한 거점 ' + discoveredTownCount() + ' · 봉인한 친구 ' + state.party.roster.length + ' · 회수 테이프 ' + tapeCount() + '/16 · 수배자 ' + Object.keys(state.bountyBoss).length + '/6';
    const eb = $('ending-box');
    if (eb) { eb.classList.toggle('seal', ch === 'seal'); eb.classList.toggle('steel', ch === 'steel'); eb.classList.toggle('witness', ch === 'witness'); eb.classList.toggle('open', ch === 'open'); }
    $('ending-card').hidden = false;
    EVA.sfx.ending();
    state.flash = Math.max(state.flash, 1.0);
    saveWorld(); saveStory(); checkAchievements();
  }
  function hideEndingCard() {
    $('ending-card').hidden = true;
    state.endingOpen = false;
    checkEchoes();
    runStoryQueue();
    saveOpts();
  }

  // chronicle drawer
  function echoLines(e) {
    if (e.lines) {
      const arr = e.lines.map(t => ({ w: 'narrator', t: t }));
      if (e.s && state.story.choice === 'seal') arr.push({ w: 'narrator', t: e.s });
      return arr;
    }
    const src = ST.SCRIPTS[e.script]; const out = [];
    for (const ln of src.lines) {
      if (ln.choice) {
        const cur = state.story.choice || 'open';
        const pick = ln.choice.find(o => (o.e || (o.t.indexOf('닫') >= 0 ? 'seal' : 'open')) === cur) || ln.choice[2];
        for (const a of pick.add) out.push(a);
      } else out.push(ln);
    }
    return out;
  }
  function openStory(tab) {
    if (state.storyOpen) { if (tab) { state.storyTab = tab; renderStory(); } return; }
    closeMap(); closeParty(); closeBounty(); closeForge(); closeBase(); closeDispatch(); closeHunt(); closeTownVendor();
    if (tab) state.storyTab = tab;
    state.storyOpen = true; $('story-overlay').hidden = false;
    state.story.unread = {}; state.tapesUnread = {}; saveStory(); saveTapes(); updateStoryDot();
    renderStory();
    EVA.sfx.pop();
  }
  function closeStory() { if (!state.storyOpen) return; state.storyOpen = false; $('story-overlay').hidden = true; }
  function storyUnreadCount() { return Object.keys(state.story.unread).length + Object.keys(state.tapesUnread).length; }
  function condMet(c) {
    if (!c) return true;
    if (c.type === 'always') return true;
    if (c.type === 'stage') return state.story.stage >= c.n;
    if (c.type === 'shrine') return litCount() >= c.n;
    if (c.type === 'tape') return tapeCount() >= c.n;
    if (c.type === 'tower') return Object.keys(state.towers).length >= c.n;
    if (c.type === 'factory') return Object.keys(state.factories).length >= c.n;
    if (c.type === 'town') return discoveredTownCount() >= c.n;
    if (c.type === 'zone') return state.maxZone >= c.n;
    if (c.type === 'truth') return !!truths()[c.c];
    return false;
  }
  function condLabel(c) {
    if (!c) return '';
    if (c.type === 'stage') return '스토리 제' + c.n + '막 진행';
    if (c.type === 'shrine') return '중계기 ' + c.n + '개';
    if (c.type === 'tape') return '회수 테이프 ' + c.n + '개';
    if (c.type === 'tower') return '신호탑 ' + c.n + '곳 점령';
    if (c.type === 'factory') return '폐공장 ' + c.n + '곳 정리';
    if (c.type === 'town') return '거점 ' + c.n + '곳 발견';
    if (c.type === 'zone') return '구역 Z' + c.n + ' 도달';
    if (c.type === 'truth') return ({ roan: '로안', miru: '미루', vern: '베른', arin: '아린' }[c.c] || c.c) + '의 진실이 담긴 테이프';
    return '';
  }
  function storyCard(portraitKey, title, preview, bodyHtml, locked) {
    const entry = document.createElement('div');
    entry.className = 'st-entry' + (locked ? ' locked' : '');
    const head = document.createElement('div'); head.className = 'st-head';
    if (portraitKey) { const im = miniPortrait(portraitKey, 30); if (im) head.appendChild(im); }
    const tt = document.createElement('div'); tt.className = 'st-t';
    const tEl = document.createElement('b'); tEl.textContent = title;
    const pEl = document.createElement('span'); pEl.textContent = preview;
    tt.appendChild(tEl); tt.appendChild(pEl); head.appendChild(tt);
    if (!locked) { const ch = document.createElement('span'); ch.className = 'st-chev'; ch.textContent = '▾'; head.appendChild(ch); }
    else { const lk = document.createElement('span'); lk.className = 'st-lock'; lk.textContent = '🔒'; }
    entry.appendChild(head);
    if (!locked && bodyHtml) {
      const body = document.createElement('div'); body.className = 'st-body'; body.innerHTML = bodyHtml;
      entry.appendChild(body);
      head.addEventListener('click', () => { entry.classList.toggle('open'); });
    }
    return entry;
  }

  function renderStory() {
    const list = $('story-list'); list.innerHTML = '';
    const tab = state.storyTab || 'timeline';
    document.querySelectorAll('#story-tabs .st-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    const sub = $('story-sub'), count = $('story-count');
    if (tab === 'timeline') {
      let tlOpen = 0;
      for (const tl of LORE.TIMELINE) if (condMet(tl.cond)) tlOpen++;
      for (const tl of LORE.TIMELINE) {
        const ok = condMet(tl.cond);
        const body = '<div class="st-line"><p><span class="st-tag">' + esc(tl.when) + '</span>' + esc(tl.t) + '</p></div>';
        list.appendChild(storyCard('lantern', ok ? tl.ko : '???', ok ? tl.when : '조건 · ' + condLabel(tl.cond), body, !ok));
      }
      const secT = document.createElement('div'); secT.className = 'st-section-t'; secT.textContent = '연대기 · 해금된 이야기'; list.appendChild(secT);
      let unlocked = 0;
      for (const e of ST.ECHOES) {
        const has = !!state.story.echoes[e.id];
        if (has) unlocked++;
        let portKey = 'lantern';
        if (has || !e.cond) {
          if (e.script) {
            const lines = ST.SCRIPTS[e.script].lines;
            const first = lines.find(l => l.w && l.w !== 'narrator' && ST.CAST[l.w] && ST.CAST[l.w].art) || lines.find(l => l.w);
            portKey = (ST.CAST[first ? first.w : 'narrator'] || ST.CAST.narrator).portrait;
          }
        }
        if (!has) { list.appendChild(storyCard(portKey, '???', '조건 · ' + (e.condLabel || ''), '', true)); continue; }
        const ls = echoLines(e);
        const plain = ls.map(l => l.t).join(' ');
        let body = '';
        for (const ln of ls) {
          const c = ST.CAST[ln.w] || ST.CAST.narrator;
          body += '<div class="st-line' + (ln.w === 'hero' ? ' hero' : '') + '"><span class="sp' + (ln.w === 'narrator' ? ' narr' : '') + '">' + esc(c.name || '—') + '</span><p>' + esc(ln.t) + '</p></div>';
        }
        list.appendChild(storyCard(portKey, e.title, plain.slice(0, 46) + (plain.length > 46 ? '…' : ''), body, false));
      }
      sub.textContent = '연표 ' + tlOpen + '/' + LORE.TIMELINE.length + ' · 연대기 ' + unlocked + '/' + ST.ECHOES.length;
      count.textContent = tlOpen + '/' + LORE.TIMELINE.length;
    } else if (tab === 'factions') {
      sub.textContent = '4대 생존 세력 · 세력 평판';
      count.textContent = LORE.FACTIONS.length + ' 세력';
      const truthMap = { shelter: 'roan', steel: 'vern', silence: 'miru', tower: 'arin' };
      const tr = truths();
      for (const f of LORE.FACTIONS) {
        const rep = state.base.faction[f.id] || 0;
        const pct = Math.min(100, Math.round(rep / 30 * 100));
        const secOk = !!tr[truthMap[f.id]];
        const nextAt = rep < 5 ? 5 : rep < 15 ? 15 : rep < 30 ? 30 : rep + 1;
        const body = '<div class="st-line"><p>' + esc(f.desc) + '</p></div>' +
          '<div class="st-rep"><div class="st-rep-bar"><i style="width:' + pct + '%;background:' + f.col + '"></i></div>' +
          '<div class="st-rep-info"><span>세력 평판 <b>' + rep + '</b> · ' + factionRank(rep) + '</span><span>다음 등급까지 ' + (nextAt - rep) + '</span></div></div>' +
          '<div class="st-line"><p><span class="st-tag ' + (secOk ? 'truth' : 'locked') + '">' + (secOk ? '진실 확인' : '비밀 기록') + '</span>' + (secOk ? esc(f.secret) : esc('조건 · ' + condLabel({ type: 'truth', c: truthMap[f.id] }))) + '</p></div>';
        const key = f.id === 'shelter' ? 'roan' : f.id === 'steel' ? 'vern' : f.id === 'silence' ? 'miru' : 'arin';
        list.appendChild(storyCard(key, f.ko, '「' + f.creed + '」 · ' + f.sub, body, false));
      }
    } else if (tab === 'people') {
      let pOpen = 0;
      for (const p of LORE.PEOPLE) if (condMet(p.unlock)) pOpen++;
      sub.textContent = '인물 도감 · ' + pOpen + '/' + LORE.PEOPLE.length + ' 해금';
      count.textContent = pOpen + '/' + LORE.PEOPLE.length;
      for (const p of LORE.PEOPLE) {
        const ok = condMet(p.unlock);
        const pkey = p.id === 'bas' ? 'survivor' : p.id;
        if (!ok) { list.appendChild(storyCard(pkey, '???', '조건 · ' + condLabel(p.unlock), '', true)); continue; }
        const secOk = condMet(p.secretCond);
        const body = '<div class="st-line"><p>' + esc(p.desc) + '</p></div>' +
          '<div class="st-line"><p><span class="st-tag ' + (secOk ? 'truth' : 'locked') + '">' + (secOk ? '비밀 기록' : '봉인된 비밀') + '</span>' + (secOk ? esc(p.secret) : esc('조건 · ' + condLabel(p.secretCond))) + '</p></div>';
        list.appendChild(storyCard(pkey, p.ko, p.role, body, false));
      }
    } else {
      const own = tapeCount();
      const trN = Object.values(truths()).filter(Boolean).length;
      sub.textContent = '회수 테이프 · ' + own + '/' + TAPES.length + ' · 진실 ' + trN + '/4';
      count.textContent = own + '/' + TAPES.length;
      for (const tp of TAPES) {
        const has = !!state.tapes[tp.id];
        if (!has) { list.appendChild(storyCard('lantern', '??? · ' + tp.tag, '미회수 · ' + tp.hint, '', true)); continue; }
        const body = '<div class="st-line"><p><span class="st-tag owned">' + esc(tp.who) + '</span>' + esc(tp.text) + '</p></div>' +
          (tp.truth ? '<div class="st-line"><p><span class="st-tag truth">진실 확인 · ' + ({ roan: '로안', miru: '미루', vern: '베른', arin: '아린' }[tp.truth]) + '</span>열린 주파수 · 129.4의 증인 엔딩의 열쇠</p></div>' : '');
        list.appendChild(storyCard('lantern', tp.ko, tp.tag + ' · ' + tp.who, body, false));
      }
    }
  }

  // ------------------------------------------------------------------ bubbles & NPC talk
  function showBubble(text, wx, wy) {
    state.bubble = { text: text, wx: wx, wy: wy, t: 2.8 };
    const b = $('bubble'); b.textContent = text; b.hidden = false;
  }
  function talkNpc(n) {
    n.talking = 2.4;
    const town = townOfNpc(n);
    const origin = !!(town && town.origin);
    const role = n.role || 'flavor';
    const st = { stage: state.story.stage, lit: litCount(), choice: state.story.choice, tapes: tapeCount(), truth: truths() };
    if (role === 'vendor') { openTownVendor(town); return; }
    if (role === 'mechanic') { openForge('town', town); return; }
    if (role === 'medic') { healFull(); EVA.sfx.heal(); showBubble('치료 완료 — 체력이 회복됐다', n.x, n.y - 24); return; }
    let lines = null;
    if (origin && ST.NPC[role]) lines = ST.NPC[role](st, true, town);
    let after = null;
    if (!lines && role === 'radio') {
      if (town && !town.origin) { logTownRadio(town); after = function () { openStory(); }; }
      lines = ST.NPC.radioman(st, origin, town);
    }
    if (!lines && role === 'guard') lines = ST.townTalk('guard', town, st);
    if (!lines) lines = [{ w: 'survivor', t: ST.flavorLine(town) }];
    if (lines && lines.length) { closeShop(); playLines(lines, after, null); }
  }

  // ------------------------------------------------------------------ start
  function startFromTitle() {
    if (state.started) return;
    state.started = true;
    $('title').classList.add('hide');
    document.body.classList.remove('title-mode');
    setTimeout(() => { $('title').style.display = 'none'; }, 400);
    EVA.resume();
    EVA.startMusic();
    saveOpts();
    cam.x = player.x; cam.y = player.y;
    updateHUD(true);
    if (!state.story.beats.prologue && state.story.stage === 0) queueStory('prologue');
    runStoryQueue();
  }

  // ------------------------------------------------------------------ input state
  const input = { jx: 0, jy: 0, keys: {} };
  function getMove() {
    if (!state.started || isPaused()) return { x: 0, y: 0 };
    let x = input.jx, y = input.jy;
    const k = input.keys;
    if (k['a'] || k['arrowleft']) x -= 1;
    if (k['d'] || k['arrowright']) x += 1;
    if (k['w'] || k['arrowup']) y -= 1;
    if (k['s'] || k['arrowdown']) y += 1;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x: x, y: y };
  }
  function tryDash() {
    if (!state.started || isPaused()) return;
    if (player.stamina < 1 || player.dashT > 0 || player.dashCd > 0 || player.dead > 0) { EVA.sfx.deny(); return; }
    let mv = getMove();
    if (Math.hypot(mv.x, mv.y) < 0.2) { const a = dirAngle(player.dir); mv = { x: Math.cos(a), y: Math.sin(a) }; }
    const l = Math.hypot(mv.x, mv.y) || 1;
    player.dashDX = mv.x / l; player.dashDY = mv.y / l;
    player.dashT = 0.19; player.dashCd = 0.3;
    player.stamina -= 1; player.staminaDelay = 0.55;
    state.shake = Math.max(state.shake, 1.3);
    EVA.sfx.dash();
    for (let i = 0; i < 6; i++) addParticle(player.x + rand(-4, 4), player.y + rand(-2, 2), -player.dashDX * rand(10, 40), -player.dashDY * rand(10, 40) - 6, rand(0.2, 0.45), '#f0e6d0', 2, 0, 0);
  }

  // ------------------------------------------------------------------ update
  function updateParticles(dt) {
    for (const pa of state.particles) { pa.life -= dt; pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.vy += pa.g * dt; if (pa.life <= 0) pa.dead = true; }
    state.particles = state.particles.filter(pa => !pa.dead);
    for (const fl of state.floaters) { fl.t += dt; fl.y -= dt * 26; if (fl.t >= fl.life) fl.dead = true; }
    state.floaters = state.floaters.filter(f => !f.dead);
    for (const r of state.rings) { r.t += dt; if (r.t >= r.life) r.dead = true; }
    state.rings = state.rings.filter(r => !r.dead);
    for (const fx of state.shrineFx) { fx.t += dt; if (fx.t > 3.0) fx.dead = true; if (fx.t < 1.4 && Math.random() < 0.5) addParticle(fx.x + rand(-14, 14), fx.y + rand(-6, 30), rand(-8, 8), rand(-40, -20), rand(0.4, 0.9), EL[fx.el].c, 2, -20, 1); }
    state.shrineFx = state.shrineFx.filter(f => !f.dead);
  }

  function update(dt) {
    const t = state.realT;
    state.bushT += dt;
    updateToast(dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 24);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.2);
    if (state.hurtFlash > 0) state.hurtFlash = Math.max(0, state.hurtFlash - dt * 2.2);
    if (state.fishCd > 0) state.fishCd -= dt;
    if (state.bubble) { state.bubble.t -= dt; if (state.bubble.t <= 0) { state.bubble = null; $('bubble').hidden = true; } }

    if (!state.started) {
      state.titleT += dt;
      cam.x = SPAWN_X + Math.sin(state.titleT * 0.16) * 52;
      cam.y = SPAWN_Y - 16 + Math.cos(state.titleT * 0.12) * 26;
      return;
    }
    // story queue
    if (!dlg.active && !state.endingOpen && state.storyQueue.length) runStoryQueue();
    // v4: dispatch countdown refreshes while its overlay is open (paused state)
    if (state.dispatchOpen) { state.dispAcc += dt; if (state.dispAcc > 0.5) { state.dispAcc = 0; renderDispatch(); } }
    // paused states (menus / dialogue / ending)
    if (isPaused()) { updateParticles(dt); return; }

    state.timeOfDay += dt / DAY_LEN;
    if (state.timeOfDay >= 1) state.timeOfDay -= 1;
    updateEnv(dt);
    updateResonance(dt);

    updateStreaming();
    bakeNear();

    // ---------------- player
    const p = player;
    if (p.iframes > 0) p.iframes -= dt;
    if (p.attackCd > 0) p.attackCd -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;
    if (p.staminaDelay > 0) p.staminaDelay -= dt;
    if (p.staminaDelay <= 0 && p.stamina < 3) p.stamina = Math.min(3, p.stamina + dt * 1.5);
    if (p.dead > 0) {
      p.dead -= dt;
      if (p.dead <= 0) {
        p.x = SPAWN_X; p.y = SPAWN_Y; p.hp = p.maxHp; p.iframes = 2.0; p.kbt = 0;
        resetTrail(p.x, p.y); followers.forEach((f, i) => { f.x = p.x; f.y = p.y + 15 + i * 12; });
        cam.x = p.x; cam.y = p.y; saveStats(); state.flash = 0.5;
        state.pcxInit = false;
        // reset any active boss fights
        for (const w of state.wilds.slice()) if (w.boss) bossRetreat(w);
      }
    }
    const mv = getMove();
    const moving = Math.hypot(mv.x, mv.y) > 0.12;
    if (p.dashT > 0) {
      p.dashT -= dt;
      moveEnt(p, p.dashDX * 255 * dt, p.dashDY * 255 * dt, 5);
      if (Math.random() < 0.6) addParticle(p.x - p.dashDX * 4, p.y - 2, rand(-6, 6), rand(-8, 0), 0.3, '#e8e0cc', 2, 0, 0);
      if (p.dashT <= 0) p.dashT = 0;
      p.moving = true;
    } else if (p.dead <= 0) {
      let spd = 76;
      if (p.attackT >= 0) spd *= 0.55;
      if (moving) {
        moveEnt(p, mv.x * spd * dt, mv.y * spd * dt, 5);
        if (Math.abs(mv.x) > Math.abs(mv.y)) p.dir = mv.x > 0 ? 3 : 1; else if (Math.abs(mv.y) > 0.05) p.dir = mv.y > 0 ? 0 : 2;
        p.walkT += dt * (6.5 + 4.5 * Math.hypot(mv.x, mv.y));
        p.stepT -= dt;
        if (p.stepT <= 0) { p.stepT = 0.3; EVA.sfx.step(); }
        if (Math.random() < 0.25) addParticle(p.x + rand(-3, 3), p.y, rand(-4, 4), rand(-5, -1), 0.25, '#d9c9a8', 1, 0, 0);
      }
      p.moving = moving;
    }
    if (p.kbt > 0) { p.kbt -= dt; moveEnt(p, p.kbx * dt, p.kby * dt, 5); }
    // v4 정수탑: 자동 회복
    if (p.dead <= 0 && p.hp < p.maxHp && facLv('water') > 0) {
      state.regenAcc += dt;
      if (state.regenAcc >= facRegenSec()) { state.regenAcc = 0; p.hp = Math.min(p.maxHp, p.hp + 1); addFloater(p.x, p.y - 24, '+1', '#8ff0c8', 1, null); saveStats(); }
    }
    if (p.attackT >= 0) {
      p.attackT += dt;
      if (p.attackT >= 0.05 && p.attackT <= 0.19) attackHitCheck();
      if (p.attackT >= 0.27) p.attackT = -1;
    }
    pushTrail();
    // distance record + zone progress
    const distT = Math.hypot(p.x / T - 8.5, p.y / T - 8.5);
    if (distT > state.maxDist) state.maxDist = distT;
    state.townAcc += dt;
    if (state.townAcc > 0.3) { state.townAcc = 0; checkTownHere(); checkZoneProgress(); }

    // camera (no bounds — infinite world)
    let lookX = 0, lookY = 0;
    if (p.dir === 3) lookX = 14; else if (p.dir === 1) lookX = -14; else if (p.dir === 0) lookY = 12; else lookY = -12;
    cam.x += (p.x + lookX - cam.x) * Math.min(1, dt * 6.5);
    cam.y += (p.y - 8 + lookY - cam.y) * Math.min(1, dt * 6.5);

    // shop auto close when walking away
    if (state.shopOpen) {
      const d = Math.hypot(p.x - villageShop().x, p.y - villageShop().y);
      if (d > 52) closeShop();
    }

    // ---------------- followers
    updateFollowers(dt, t);

    // ---------------- npcs (village)
    for (const n of state.npcs) {
      if (n.talking > 0) n.talking -= dt;
      if (Math.abs(n.x - p.x) > 420 || Math.abs(n.y - p.y) > 420) continue;
      if (!n.wander) { n.dir = (p.x > n.x + 6) ? 3 : p.x < n.x - 6 ? 1 : n.dir; continue; }
      if (n.wait > 0) { n.wait -= dt; continue; }
      const dx = n.tx - n.x, dy = n.ty - n.y; const d = Math.hypot(dx, dy);
      if (d < 1.5) {
        n.wait = rand(1.4, 4.2);
        const r = n.wander * T;
        const ax = n.home[0] + rand(-r, r), ay = n.home[1] + rand(-r, r);
        if (freeAt(ax, ay, 5) && Math.hypot(ax - p.x, ay - p.y) > 14) { n.tx = ax; n.ty = ay; }
      } else {
        const sp = 15 * dt;
        moveEnt(n, dx / d * Math.min(sp, d), dy / d * Math.min(sp, d), 5);
        if (Math.abs(dx) > Math.abs(dy)) n.dir = dx > 0 ? 3 : 1; else n.dir = dy > 0 ? 0 : 2;
      }
    }

    // ---------------- wilds
    for (const w of state.wilds) updateWild(w, dt, t);
    state.wilds = state.wilds.filter(w => !w.gone);

    // ---------------- rifts
    updateRifts(dt);

    // ---------------- thrown orbs
    updateThrown(dt);

    // ---------------- projectiles
    for (const pr of state.projectiles) {
      pr.t += dt; pr.life -= dt;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (pr.t > 0.03 && Math.random() < 0.5) {
        const c = pr.el ? EL[pr.el].c : '#ffffff';
        addParticle(pr.x + rand(-2, 2), pr.y + rand(-2, 2), rand(-6, 6), rand(-6, 6), 0.22, c, 1, 0, 1);
      }
      if (pr.owner === 'ally') {
        for (const w of state.wilds) {
          if (!w.alive || w.inOrb) continue;
          if (w.hitSet && pr.hitSet && pr.hitSet[w.id]) continue;
          if (!w.boss && w.weakened) continue;
          if (Math.hypot(w.x - pr.x, wcy(w) - pr.y) < wrad(w) + pr.r) {
            applyWildDamage(w, pr.dmg, pr.el, pr);
            if (pr.splash > 0) {
              for (const o of state.wilds) {
                if (o === w || !o.alive || o.inOrb || (!o.boss && o.weakened)) continue;
                if (o.boss && o.state === 'intro') continue;
                if (Math.hypot(o.x - pr.x, wcy(o) - pr.y) < pr.splash) applyWildDamage(o, Math.max(1, Math.round(pr.dmg * 0.6)), pr.el, pr);
              }
              burstParticles(pr.x, pr.y, EL[pr.el].c, 8, 'spark');
              state.shake = Math.max(state.shake, 2);
            }
            if (pr.pierce > 0) { pr.pierce--; pr.hitSet = pr.hitSet || {}; pr.hitSet[w.id] = 1; }
            else { pr.dead = true; break; }
          }
        }
      } else {
        if (isSafePos(pr.x, pr.y)) { // v3.1: hostile shots dissolve at the safe-zone boundary
          if (pr.el) burstParticles(pr.x, pr.y, EL[pr.el].c, 5, 'spark');
          pr.dead = true;
        } else if (p.dead <= 0 && Math.hypot(p.x - pr.x, (p.y - 7) - pr.y) < 10) { hurtPlayer(pr.dmg); pr.dead = true; }
        else if (p.dead <= 0) { damageAlliesInRadius(pr.x, pr.y, 10, Math.max(1, Math.round(pr.dmg * 0.6))); }
      }
      if (pr.life <= 0 || !freeAt(pr.x, pr.y, 2)) {
        if (pr.el) burstParticles(pr.x, pr.y, EL[pr.el].c, 5, 'spark');
        if (pr.splash > 0 && pr.owner === 'ally' && pr.life <= 0) {
          for (const o of state.wilds) { if (!o.alive || o.inOrb || (!o.boss && o.weakened)) continue; if (Math.hypot(o.x - pr.x, wcy(o) - pr.y) < pr.splash) applyWildDamage(o, Math.max(1, Math.round(pr.dmg * 0.6)), pr.el, pr); }
          burstParticles(pr.x, pr.y, EL[pr.el].c, 8, 'spark');
        }
        pr.dead = true;
      }
    }
    state.projectiles = state.projectiles.filter(pr => !pr.dead);

    // ---------------- pickups
    for (const pk of state.pickups) {
      pk.t += dt; pk.age += dt;
      if (pk.age < 0.42) {
        pk.x += pk.vx * dt; pk.y += pk.vy * dt; pk.vx *= 0.9; pk.vy *= 0.9;
        pk.z += pk.vz * dt; pk.vz -= 260 * dt;
        if (pk.z < 0) { pk.z = 0; pk.vz = -pk.vz * 0.45; }
      } else {
        const dx = p.x - pk.x, dy = (p.y - 8) - (pk.y - pk.z); const d = Math.hypot(dx, dy) || 1;
        const sp = Math.min(d, (60 + (pk.age - 0.42) * 420) * dt);
        pk.x += dx / d * sp; pk.y += dy / d * sp;
        if (d < 9) {
          pk.dead = true;
          if (pk.type === 'coin') { player.coins += pk.val; EVA.sfx.coin(); addFloater(p.x, p.y - 22, '+' + pk.val, '#ffd84a', 1, null); }
          else if (pk.type === 'heart') { if (player.hp < player.maxHp) { player.hp++; EVA.sfx.berry(); burstHearts(p.x, p.y - 14, 2); } else player.coins += 1; }
          else if (pk.type === 'orb') { player.orbs += pk.val; EVA.sfx.pop(); addParticle(p.x, p.y - 18, 0, -20, 0.3, '#ffe27a', 2, 0, 1); }
          else if (pk.type === 'scrap') { player.scrap += pk.val; EVA.sfx.coin(); addFloater(p.x, p.y - 22, '+' + pk.val, '#e6c88e', 1, null); }
          else if (pk.type === 'batt') { player.batt += pk.val; EVA.sfx.pop(); addFloater(p.x, p.y - 22, '+배터리', '#8ff0c8', 1, null); }
          else if (pk.type === 'core') { player.core += pk.val; EVA.sfx.lvl(); addFloater(p.x, p.y - 22, '+코어', '#d0a0ff', 2, null); }
          else if (pk.type === 'gear') {
            const g = normGear(pk.val); if (g) {
              const kept = addGearToInv(g);
              queueToast('bolt', (kept ? '획득: ' : '자동 해체: ') + g.n, RAR_KO[g.r] + ' · ' + gearStatLine(g));
            }
            EVA.sfx.chest();
          }
          else if (pk.type === 'egg') { hatchEgg(pk.val); }
          saveStats(); updateHUD(true);
        }
      }
    }
    state.pickups = state.pickups.filter(pk => !pk.dead);

    // ---------------- fx
    updateParticles(dt);
    for (const bm of state.beams) { bm.t += dt; if (bm.t >= bm.life) bm.dead = true; }
    state.beams = state.beams.filter(b => !b.dead);

    // ---------------- periodic saves & echo checks
    state.saveAcc += dt;
    if (state.saveAcc > 1.2) {
      state.saveAcc = 0;
      savePos();
      if (state.visitedDirty) saveChunks();
    }
    state.optsAcc += dt;
    if (state.optsAcc > 5) { state.optsAcc = 0; saveOpts(); saveWorld(); }
    state.echoAcc += dt;
    if (state.echoAcc > 0.6) { state.echoAcc = 0; checkEchoes(); checkAchievements(); updateHUD(false); }
  }

  function updateResonance(dt) {
    if (player.shieldT > 0) player.shieldT = Math.max(0, player.shieldT - dt);
    if (state.res.overT > 0) {
      state.res.overT -= dt;
      if (Math.random() < dt * 9 && followers.length) {
        const f = followers[Math.floor(Math.random() * followers.length)];
        const rr = rosterByUid(f.uid);
        if (rr) addParticle(f.x + rand(-8, 8), f.y - 10 + rand(-8, 8), rand(-10, 10), rand(-24, -8), 0.4, EL[elNameOf(rr)].c2, 2, 0, 1);
      }
      if (state.res.overT <= 0) { state.res.overT = 0; state.res.combo = 0; updateHUD(true); }
    }
    // 교전 중 완만한 자연 충전 (안전지대에서는 충전 안 됨)
    let near = false;
    for (const w of state.wilds) { if (w.alive && !w.inOrb && Math.hypot(w.x - player.x, w.y - player.y) < 120) { near = true; break; } }
    if (near && state.res.overT <= 0 && state.res.gauge < 100 && !playerInSafeZone()) state.res.gauge = Math.min(100, state.res.gauge + dt * 0.9 * resGainMult());
    // 생장/불씨싹 등 재생 특성
    const agg = memberModsAgg();
    if (agg.regenSec > 0) {
      state.res.regenAcc = (state.res.regenAcc || 0) + dt;
      if (state.res.regenAcc >= agg.regenSec) {
        state.res.regenAcc = 0;
        if (player.hp < player.maxHp && player.hp > 0 && player.dead <= 0) {
          player.hp = Math.min(player.maxHp, player.hp + 1);
          addFloater(player.x, player.y - 26, '+1', '#8ff0c8', 1, null); saveStats();
        }
      }
    }
    for (const wv of state.waves) { wv.t += dt; if (wv.t >= wv.life) wv.dead = true; }
    state.waves = state.waves.filter(w => !w.dead);
  }

  function updateFollowers(dt, t) {
    const p = player;
    const ri = resonanceInfo();
    const adef = memberModsAgg();
    const over = state.res.overT > 0;
    const fd = formationDef();
    const a = dirAngle(p.dir);
    const fx = Math.cos(a), fy = Math.sin(a), sx = -fy, sy = fx;
    for (let i = 0; i < followers.length; i++) {
      const f = followers[i];
      const r = rosterByUid(f.uid); if (!r) continue;
      const el = elNameOf(r);
      const m = modsOf(r);
      // ---- v5: 동료 HP / 기절 / 재생 ----
      if (f.maxHp <= 0) { f.maxHp = followerMaxHp(r); f.hp = f.maxHp; }
      if (f.hurtT > 0) f.hurtT -= dt;
      if (f.downT > 0) {
        f.downT -= dt;
        if (f.downT <= 0) {
          f.hp = Math.max(1, Math.round(f.maxHp * 0.6)); f.hurtT = 1.4; f.downT = 0;
          state.rings.push({ x: f.x, y: f.y - 6, r: 4, maxR: 30, t: 0, life: 0.45, col: '#8ff0c8' });
          addFloater(f.x, f.y - 22, '복귀', '#8ff0c8', 1, null);
        }
      } else if (f.hp < f.maxHp) {
        f.regenT += dt * (f.hurtT > 0 ? 1 : 2.4);
        if (f.regenT >= 2.5) { f.regenT = 0; f.hp = Math.min(f.maxHp, f.hp + 1); }
      }
      // ---- v5.1: 전술 진형 대형 (slot별 오프셋 + 끊김 없는 추적 · 동료끼리 겹침 방지) ----
      const off = fd.offs[i % fd.offs.length];
      const dxT = p.x + sx * off[0] + fx * off[1];
      const dyT = p.y + sy * off[0] + fy * off[1];
      const distT = Math.hypot(dxT - f.x, dyT - f.y);
      if (f.gx == null || distT > 150 || Math.hypot(f.gx - f.x, f.gy - f.y) > 220) {
        if (distT > 136) { f.x = dxT; f.y = dyT; }
        f.gx = dxT; f.gy = dyT;
      }
      // 목표점을 더 빠르게 따라잡아 방향 전환 때 한 박자 늦는 느낌을 줄인다
      f.gx += (dxT - f.gx) * Math.min(1, dt * 6.5);
      f.gy += (dyT - f.gy) * Math.min(1, dt * 6.5);
      let dx = f.gx - f.x, dy = f.gy - f.y;
      // 동료끼리 너무 가깝게 붙으면 서로 살짝 밀어낸다 (막힘·한 덩어리 방지)
      for (let j = 0; j < followers.length; j++) {
        if (j === i) continue;
        const o = followers[j];
        const ox = f.x - o.x, oy = f.y - o.y; const od = Math.hypot(ox, oy);
        if (od > 0.01 && od < 11) { const push = (11 - od) * 0.55; dx += ox / od * push; dy += oy / od * push; }
      }
      const d = Math.hypot(dx, dy);
      f.moving = d > 1.8;
      if (d > 0.5) {
        // 멀리 떨어지면 가속해서 따라붙고, 가까우면 부드럽게 착지
        const boost = d > 44 ? 1.4 : 1;
        const step = Math.min(d, Math.max(d * 9, 42) * dt * boost, 244 * dt);
        f.x += dx / d * step; f.y += dy / d * step;
        if (Math.abs(dx) > 0.6 && Math.abs(dx) >= Math.abs(dy) * 0.6) f.face = dx > 0 ? 1 : -1;
      }
      f.hopT += dt * (f.moving ? 11 : 3.5);
      if (f.cd > 0) f.cd -= dt;
      if (f.lvlFx > 0) f.lvlFx -= dt;
      if (f.downT > 0) { f.atkT = 0; f.shot = false; continue; }
      if (f.atkT > 0) {
        f.atkT -= dt;
        if (!f.shot && f.atkT <= 0.15) {
          f.shot = true;
          const tw = wildById(f.targetId);
          if (tw && tw.alive && !tw.inOrb && (tw.boss || !tw.weakened)) {
            const lvl = levelOf(r.x);
            // v5 damage stack: 진화·별·융합 특성 → 단일 공명 → 과공명 → 오버드라이브 → 진형
            let dmgF = compDmg(lvl) * m.dmg;
            if (ri.single && ri.single.el === el) dmgF *= (1 + ri.single.pct);
            if (ri.over) dmgF *= V5.RES.over.dmg;
            if (over) dmgF *= V5.RES.overDmg;
            if (fd.id === 'charge') dmgF *= 1.08;
            const critC = adef.crit + m.crit + (ri.over ? V5.RES.over.crit : 0);
            if (critC > 0 && Math.random() < critC) dmgF *= 1.6;
            if (Math.random() * 100 < facLv('generator') * 2) dmgF *= 1.5;
            const dmg = Math.max(1, Math.round(dmgF));
            const ang = Math.atan2(wcy(tw) - (f.y - 8), tw.x - f.x);
            if (el === 'ice') {
              // frost nova around the follower
              let hit = false;
              for (const w of state.wilds) {
                if (!w.alive || w.inOrb || (!w.boss && w.weakened)) continue;
                if (w.boss && w.state === 'intro') continue;
                if (Math.hypot(w.x - f.x, wcy(w) - (f.y - 6)) < (fd.id === 'spread' ? 52 : 46) + (w.boss ? 9 * w.scale : 0)) { applyWildDamage(w, dmg, 'ice', f); hit = true; }
              }
              state.rings.push({ x: f.x, y: f.y - 6, r: 4, maxR: 46, t: 0, life: 0.42, col: '#bff2ff' });
              EVA.sfx.wobble();
            } else if (el === 'grass') {
              for (const off of [-0.32, 0, 0.32]) spawnProjectile({ x: f.x, y: f.y - 8, vx: Math.cos(ang + off) * 132, vy: Math.sin(ang + off) * 132, el: 'grass', dmg: Math.max(1, Math.round(dmg * 0.72)), owner: 'ally', life: 1.3, r: 4, kind: 'leaf' });
              EVA.sfx.pop();
            } else if (el === 'water') {
              spawnProjectile({ x: f.x, y: f.y - 8, vx: Math.cos(ang) * 86, vy: Math.sin(ang) * 86, el: 'water', dmg: dmg, owner: 'ally', life: 2.0, r: 10, kind: 'wave', pierce: 2 });
              EVA.sfx.pop();
            } else if (el === 'rock') {
              spawnProjectile({ x: f.x, y: f.y - 8, vx: Math.cos(ang) * 96, vy: Math.sin(ang) * 96, el: 'rock', dmg: Math.max(1, Math.round(dmg * 1.15)), owner: 'ally', life: 1.6, r: 7, kind: 'boulder', splash: 26 });
              EVA.sfx.pop();
            } else if (el === 'wind') {
              for (const off of [-0.17, 0, 0.17]) spawnProjectile({ x: f.x, y: f.y - 8, vx: Math.cos(ang + off) * 196, vy: Math.sin(ang + off) * 196, el: 'wind', dmg: Math.max(1, Math.round(dmg * 0.72)), owner: 'ally', life: 0.9, r: 4, kind: 'wind', pierce: 1 });
              EVA.sfx.pop();
            } else {
              spawnProjectile({ x: f.x, y: f.y - 8, vx: Math.cos(ang) * 132, vy: Math.sin(ang) * 132, el: 'fire', dmg: dmg, owner: 'ally', life: 1.5, r: 5, kind: 'burst', splash: 22 });
              EVA.sfx.pop();
            }
          }
        }
      } else {
        f.shot = false;
        if (f.cd <= 0 && !state.endingOpen && p.dead <= 0) {
          let tw = null, td = fd.id === 'spread' ? 118 : 104;
          for (const w of state.wilds) {
            if (!w.alive || w.inOrb) continue;
            if (!w.boss && w.weakened) continue;
            if (w.boss && w.state === 'intro') continue;
            const d = Math.hypot(w.x - f.x, wcy(w) - f.y);
            // 내 주변에 적이 없어도 플레이어가 교전 중인 적(플레이어 84px 이내)은 돕는다
            const pd = Math.hypot(w.x - p.x, wcy(w) - p.y);
            const dEff = (pd < 84 && Math.hypot(f.x - p.x, f.y - p.y) < 110) ? Math.min(d, pd + 26) : d;
            if (dEff < td) { td = dEff; tw = w; }
          }
          if (tw) {
            f.targetId = tw.id; f.atkT = 0.3; f.shot = false;
            let cdm = (1.5 - levelOf(r.x) * 0.04) * m.cd;
            if (ri.harmony) cdm *= V5.RES.harmony.cd;
            if (over) cdm *= V5.RES.overCd;
            f.cd = Math.max(0.35, cdm);
            f.face = tw.x >= f.x ? 1 : -1;
          }
        }
      }
    }
  }

  function attackHitCheck() {
    const p = player;
    const ang = dirAngle(p.attackDir);
    const cx = p.x + Math.cos(ang) * 14, cy = p.y - 5 + Math.sin(ang) * 14;
    for (const w of state.wilds) {
      if (!w.alive || w.inOrb) continue;
      if (p.hitSet[w.id]) continue;
      const d = Math.hypot(w.x - cx, wcy(w) - cy);
      if (d < 21 + (w.boss ? 9 * w.scale : 0)) { p.hitSet[w.id] = 1; applyWildDamage(w, swordDmg(), p.slashEl, 'sword'); }
    }
    for (const ch of nearbyChunks(0).concat(nearbyChunks(1))) {
      for (const o of ch.objects) {
        if (o.t !== 'bush_berry') continue;
        if (Math.abs(o.x - cx) > 30 || Math.abs(o.y - cy) > 30) continue;
        if (Math.hypot(o.x - cx, (o.y - 4) - cy) < 17) harvestBush(o);
      }
    }
    for (const pr of state.projectiles) {
      if (pr.owner === 'foe' && Math.hypot(pr.x - cx, (pr.y - 4) - cy) < 15) {
        pr.dead = true;
        burstParticles(pr.x, pr.y, pr.el ? EL[pr.el].c : '#fff', 6, 'spark');
        EVA.sfx.weak();
      }
    }
  }

  // ------------------------------------------------------------------ rendering
  function drawWater(t, x0, x1, y0, y1) {
    const W = EVS.WATER_COL;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const g = EVW.tileAt(x, y);
        if (g !== G.WATER && g !== G.DEEP) continue;
        const c = g === G.DEEP ? W.deep : W.shallow;
        const bx = x * T, by = y * T;
        ctx.fillStyle = c.base; ctx.fillRect(bx, by, T, T);
        const hh = EVS.hash2(x, y, 41);
        const s1 = Math.floor((t * 7 + hh * 16) % 16);
        ctx.fillStyle = c.light; ctx.fillRect(bx + s1, by + 3 + ((hh * 9) | 0), 4, 1);
        const s2 = Math.floor((t * 5 + hh * 31 + 8) % 16);
        ctx.fillStyle = c.dark; ctx.fillRect(bx + s2, by + 9 + ((hh * 5) | 0), 3, 1);
        if (hh > 0.72) { ctx.fillStyle = c.light; ctx.fillRect(bx + ((hh * 97) % 12 | 0), by + 12 + Math.round(Math.sin(t * 2 + hh * 9) * 1.4), 2, 1); }
        const wob = Math.round(Math.sin(t * 2.6 + (x + y) * 0.8) * 1.2);
        const up = EVW.tileAt(x, y - 1), dn = EVW.tileAt(x, y + 1), lf = EVW.tileAt(x - 1, y), rt = EVW.tileAt(x + 1, y);
        const isW = v => v === G.WATER || v === G.DEEP;
        ctx.fillStyle = c.foam;
        if (!isW(up)) {
          ctx.fillRect(bx, by, T, 1 + Math.max(0, wob));
          for (let k = 0; k < T; k += 3) { const h2 = EVS.hash2(x * 16 + k, y, 52); if (h2 < 0.5) ctx.fillRect(bx + k, by + 1 + Math.abs(wob), 2, 1); }
        }
        if (!isW(dn)) ctx.fillRect(bx, by + 15 - Math.max(0, wob), T, 1 + Math.max(0, wob));
        if (!isW(lf)) { ctx.fillRect(bx, by, 1 + Math.max(0, wob), T); for (let k = 0; k < T; k += 4) if (EVS.hash2(x, y * 16 + k, 53) < 0.5) ctx.fillRect(bx + 1 + Math.abs(wob), by + k, 1, 2); }
        if (!isW(rt)) ctx.fillRect(bx + 15 - Math.max(0, wob), by, 1 + Math.max(0, wob), T);
      }
    }
  }
  function drawShadow(x, y, w) {
    ctx.fillStyle = 'rgba(12,22,28,0.28)';
    ctx.fillRect(Math.round(x - w), Math.round(y - 1), Math.round(w * 2), 2);
    ctx.fillRect(Math.round(x - w + 2), Math.round(y + 1), Math.round(w * 2 - 4), 1);
  }
  function flameAt(x, y, t, scale) {
    const s = scale || 1;
    const sway = Math.round(Math.sin(t * 12) * 1.2 * s), sway2 = Math.round(Math.sin(t * 19 + 1) * 1 * s);
    const cols = ['#e8492a', '#ff8a2a', '#ffd24a', '#fff6c0'];
    const shapes = [[6, 9, 0], [4, 6, 1], [2, 4, 2]];
    for (let k = 0; k < shapes.length; k++) {
      const w = Math.round((shapes[k][0] + (k === 0 ? 1 : 0)) * s), h = Math.round(shapes[k][1] * s);
      const sw = k === 0 ? sway : k === 1 ? sway2 : sway;
      ctx.fillStyle = cols[k];
      ctx.fillRect(Math.round(x - w / 2) + sw, Math.round(y - h), w, h);
    }
    ctx.fillStyle = cols[3];
    ctx.fillRect(Math.round(x - s) + sway2, Math.round(y - 3 * s), Math.max(1, Math.round(1 * s)), Math.max(1, Math.round(2 * s)));
  }
  function drawOrbSprite(cx, cy, z, sq) {
    const w = Math.round(8 * (sq || 1)), h = Math.round(8 * (sq || 1));
    const x = Math.round(cx - w / 2), y = Math.round(cy - z - h / 2);
    ctx.fillStyle = '#4a2f12'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ffe98a'; ctx.fillRect(x, y, w, Math.max(1, h / 2 | 0));
    ctx.fillStyle = '#e8a52e'; ctx.fillRect(x, y + (h / 2 | 0), w, Math.max(1, h / 2 | 0));
    ctx.fillStyle = '#fffbe0'; ctx.fillRect(x + 1, y + 1, Math.max(1, w / 3 | 0), Math.max(1, h / 3 | 0));
    ctx.fillStyle = '#4a2f12'; ctx.fillRect(x, y + (h / 2 | 0) - 1, w, 1);
    ctx.fillRect(x + (w / 2 | 0) - 1, y + (h / 2 | 0) - 2, 2, 3);
  }
  function drawEggSprite(cx, cy, z, rar, elIdx) {
    const x = Math.round(cx), y = Math.round(cy - z);
    const col = EVS.RAR_COL[rar] || '#fff2d8';
    const elc = EL[EL_ORDER[elIdx]].c;
    ctx.fillStyle = '#1f2530';
    ctx.fillRect(x - 4, y - 5, 8, 10); ctx.fillRect(x - 5, y - 3, 10, 6); ctx.fillRect(x - 3, y - 6, 6, 12);
    ctx.fillStyle = '#fff2d8';
    ctx.fillRect(x - 3, y - 4, 6, 8); ctx.fillRect(x - 4, y - 2, 8, 4); ctx.fillRect(x - 2, y - 5, 4, 10);
    ctx.fillStyle = col;
    ctx.fillRect(x - 2, y - 3, 2, 2); ctx.fillRect(x + 1, y, 2, 2); ctx.fillRect(x - 2, y + 2, 2, 1); ctx.fillRect(x - 3, y - 1, 1, 2);
    ctx.fillStyle = elc; ctx.fillRect(x, y - 1, 1, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 3, y - 4, 1, 2);
  }
  function drawBeam(cx, baseY, h, col, col2, alpha, halfW) {
    if (alpha <= 0.004) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, baseY - h, 0, baseY);
    g.addColorStop(0, hexA(col, 0)); g.addColorStop(0.35, col); g.addColorStop(1, col2);
    ctx.fillStyle = g;
    for (let dx = -halfW; dx <= halfW; dx++) {
      const k = 1 - Math.abs(dx) / (halfW + 0.6);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha * k * k));
      ctx.fillRect(cx + dx, baseY - h, 1, h);
    }
    ctx.restore();
  }
  function drawShrine(o, t) {
    const img = EVS.obj('shrine');
    ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height));
    const ox = o.x - 1, oy = o.y - 34;
    const lit = !!state.shrines[o.id];
    const el = EL[o.el];
    const r = 5;
    if (lit) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const hr = 15 + Math.sin(t * 3) * 2;
      const hg = ctx.createRadialGradient(ox, oy, 1, ox, oy, hr);
      hg.addColorStop(0, hexA(el.c, 0.55)); hg.addColorStop(0.5, hexA(el.c, 0.22)); hg.addColorStop(1, hexA(el.c, 0));
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(ox, oy, hr, 0, 6.29); ctx.fill();
      ctx.restore();
      ctx.fillStyle = el.dk; ctx.fillRect(ox - 4, oy - 5, 8, 10); ctx.fillRect(ox - 5, oy - 3, 10, 6);
      ctx.fillStyle = el.c; ctx.fillRect(ox - 4, oy - 4, 8, 8); ctx.fillRect(ox - 5, oy - 2, 10, 4);
      ctx.fillStyle = el.c2; ctx.fillRect(ox - 3, oy - 3, 4, 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ox - 3, oy - 4, 2, 2);
      if (Math.random() < 0.08) addParticle(ox + rand(-8, 8), oy + rand(-6, 8), rand(-6, 6), rand(-16, -6), 0.5, el.c2, 1, -6, 1);
    } else {
      ctx.fillStyle = '#4b4f5c'; ctx.fillRect(ox - 4, oy - 5, 8, 10); ctx.fillRect(ox - 5, oy - 3, 10, 6);
      ctx.fillStyle = '#7d8494'; ctx.fillRect(ox - 4, oy - 4, 8, 8); ctx.fillRect(ox - 5, oy - 2, 10, 4);
      ctx.fillStyle = '#b8c0d0'; ctx.fillRect(ox - 3, oy - 3, 2, 2);
      ctx.fillStyle = el.dk; ctx.fillRect(ox, oy - 1, 2, 2);
    }
    if (lit) {
      const na = nightAmount(state.timeOfDay);
      const a = 0.10 + 0.20 * na + 0.04 * Math.sin(t * 3 + o.tx);
      drawBeam(ox, oy + 2, 96, el.c, el.c2, a, 8);
    }
  }
  function drawObject(o, t) {
    const type = o.t;
    if (type === 'npc') return;
    if (type === 'shrine') { drawShrine(o, t); return; }
    if (type === 'campfire') {
      const img = EVS.obj('campfire'); ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height));
      flameAt(o.x, o.y - 4, t + o.tx * 0.7, 1);
      if (Math.random() < 0.03) addParticle(o.x + rand(-2, 2), o.y - 14, rand(-5, 5), rand(-22, -12), 0.5, '#ffb04a', 1, -10, 1);
      return;
    }
    if (type === 'chest') {
      const img = EVS.obj(state.chests[o.id] ? 'chest_open' : 'chest');
      ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height));
      if (!state.chests[o.id] && Math.sin(t * 3 + o.tx * 2) > 0.86) { ctx.fillStyle = '#fff6c8'; ctx.fillRect(Math.round(o.x + 3), Math.round(o.y - 16), 2, 2); }
      return;
    }
    if (type === 'bush_berry') {
      const h = state.bushes[o.tx + ',' + o.ty];
      const bare = h != null && state.bushT - h < 22;
      const img = EVS.obj(bare ? 'bush' : 'bush_berry');
      ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height));
      return;
    }
    if (type === 'portal') {
      const chkey = (o.tx >> 4) + ',' + (o.ty >> 4);
      const rf = state.rifts[chkey];
      const active = !!rf && rf.st === 'portal';
      const img = EVS.obj('portal');
      const bob = Math.round(Math.sin(t * 2 + o.tx) * 1.2);
      ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height) + bob);
      const cx = o.x, cy = o.y - 25;
      const pulse = 0.75 + 0.25 * Math.sin(t * 4 + o.tx);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 16);
      const c1 = active ? '#c890ff' : '#5a6a98';
      g.addColorStop(0, hexA(active ? '#fff0ff' : '#b8c8e8', (active ? 0.85 : 0.35) * pulse));
      g.addColorStop(0.45, hexA(c1, (active ? 0.55 : 0.22) * pulse));
      g.addColorStop(1, hexA(c1, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(cx, cy, 8.5, 13.5, 0, 0, 6.29); ctx.fill();
      ctx.restore();
      if (Math.random() < (active ? 0.28 : 0.06)) addParticle(cx + rand(-7, 7), cy + rand(-11, 11), rand(-6, 6), rand(-20, -6), rand(0.4, 0.8), active ? '#e0b8ff' : '#a8b8d8', 1, -8, 1);
      if (active) drawBeam(cx, cy + 6, 130, '#c890ff', '#ffd27a', 0.26 + 0.08 * Math.sin(t * 3), 9);
      return;
    }
    if (type === 'altar') {
      const img = EVS.obj('altar');
      ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height));
      const used = !!state.altars[(o.tx >> 4) + ',' + (o.ty >> 4)];
      const oy = o.y - 23 + Math.sin(t * 2.4 + o.tx) * 2;
      if (!used) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(o.x, oy, 0, o.x, oy, 12);
        g.addColorStop(0, 'rgba(255,220,255,0.7)'); g.addColorStop(0.5, 'rgba(192,124,255,0.35)'); g.addColorStop(1, 'rgba(192,124,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, oy, 12, 0, 6.29); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#2a1846'; ctx.fillRect(Math.round(o.x) - 3, Math.round(oy) - 3, 6, 6);
        ctx.fillStyle = '#c890ff'; ctx.fillRect(Math.round(o.x) - 2, Math.round(oy) - 2, 4, 4);
        ctx.fillStyle = '#ffe9ff'; ctx.fillRect(Math.round(o.x) - 1, Math.round(oy) - 2, 1, 2);
        if (Math.random() < 0.1) addParticle(o.x + rand(-5, 5), oy + rand(-4, 4), rand(-4, 4), rand(-14, -4), 0.5, '#c890ff', 1, -8, 1);
      } else {
        ctx.fillStyle = '#3a3448'; ctx.fillRect(Math.round(o.x) - 2, Math.round(o.y) - 22, 4, 4);
      }
      return;
    }
    if (type === 'house' || type === 'forge') {
      const img = EVS.obj(type === 'forge' ? 'forge' : 'house', o.v);
      ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height));
      return;
    }
    if (type === 'fountain') {
      const img = EVS.obj('fountain');
      ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height));
      for (let k = 0; k < 3; k++) {
        const a = t * 2.2 + k * 2.1;
        ctx.fillStyle = k === 1 ? '#d8f6ff' : '#9fe4f6';
        ctx.fillRect(Math.round(o.x - 8 + Math.cos(a) * 6), Math.round(o.y - 14 + Math.sin(a * 1.3) * 2), 2, 1);
      }
      if (Math.random() < 0.06) addParticle(o.x + rand(-3, 3), o.y - 26, rand(-4, 4), rand(-14, -6), 0.4, '#bfeaff', 1, 60, 0);
      return;
    }
    if (type === 'board') {
      const img = EVS.obj('board');
      ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height));
      if (Math.sin(t * 3 + 1) > 0.9) { ctx.fillStyle = '#fff6c8'; ctx.fillRect(Math.round(o.x + 4), Math.round(o.y - 22), 2, 2); }
      return;
    }
    if (type === 'lantern' || type === 'lily' || type === 'shell' || type === 'star' || type === 'mushroom' || type === 'crystal' || type === 'pillar' || type === 'fence' || type === 'statue' || type === 'anvil') {
      const img = EVS.obj(type);
      ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height));
      return;
    }
    const img = EVS.obj(type, o.v);
    if (img && img.width > 1) ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.y - img.height));
  }
  function drawNpc(n, t) {
    drawShadow(n.x, n.y - 1, 6);
    const sprites = EVS._npcCache || (EVS._npcCache = {});
    const set = sprites[n.style] || (sprites[n.style] = EVS.makeNpc(n.style));
    const img = set[n.dir] || set[0];
    const bob = n.talking > 0 ? (Math.sin(t * 14) > 0 ? -1 : 0) : 0;
    ctx.drawImage(img, Math.round(n.x - 8), Math.round(n.y - 16 + bob));
    if (n.id === 'smith' && Math.sin(t * 3) > 0.9) { ctx.fillStyle = '#fff6c8'; ctx.fillRect(Math.round(n.x + 4), Math.round(n.y - 22), 2, 2); }
    if (n.talking > 0) { ctx.fillStyle = '#ffe27a'; ctx.fillRect(Math.round(n.x) - 1, Math.round(n.y - 28), 2, 2); }
  }
  function drawPlayer(t) {
    const p = player;
    if (p.dead > 0) return;
    drawShadow(p.x, p.y - 1, 6);
    // v5: 발밑 원형 포커스 링 + 보호막 표시
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = p.shieldT > 0 ? 'rgba(140,220,255,0.95)' : 'rgba(255,246,214,0.85)';
    ctx.beginPath(); ctx.ellipse(Math.round(p.x) + 0.5, Math.round(p.y) - 0.5, 11, 5.5, 0, 0, 6.29); ctx.stroke();
    if (p.shieldT > 0) {
      ctx.strokeStyle = 'rgba(140,220,255,0.45)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y - 8, 14 + Math.sin(t * 6) * 1.5, 0, 6.29); ctx.stroke();
    }
    ctx.restore();
    if (p.iframes > 0 && p.dashT <= 0 && Math.floor(t * 18) % 2 === 0) return;
    let frame = 0;
    if (p.dashT > 0) frame = 1;
    else if (p.moving) frame = 1 + (Math.floor(p.walkT) % 2);
    const img = EVS.player[p.dir][frame];
    const bob = (p.moving && p.dashT <= 0) ? -Math.abs(Math.sin(p.walkT * Math.PI)) * 1 : 0;
    const dx = Math.round(p.x - 8), dy = Math.round(p.y - 16 + bob);
    // v5: 밝은 림 아웃라인
    const wh = EVS.playerWhite[p.dir][frame];
    ctx.globalAlpha = 0.9;
    ctx.drawImage(wh, dx - 1, dy); ctx.drawImage(wh, dx + 1, dy); ctx.drawImage(wh, dx, dy - 1); ctx.drawImage(wh, dx, dy + 1);
    ctx.globalAlpha = 1;
    const el = swordElement();
    if (el && Math.sin(t * 4 + 1) > 0.55) {
      ctx.fillStyle = EL[el].c;
      ctx.fillRect(dx + (p.dir === 1 ? -1 : p.dir === 3 ? 16 : 2), dy + 14, 1, 1);
    }
    ctx.drawImage(img, dx, dy);
    if (p.attackT < 0) {
      const hx = p.dir === 1 ? dx - 2 : dx + 14, hy = dy + 10;
      const blade = bladeColor();
      ctx.fillStyle = '#6b3a1e'; ctx.fillRect(hx, hy, 2, 4);
      ctx.fillStyle = blade; ctx.fillRect(hx, hy - 4, 2, 4);
      ctx.fillStyle = '#b8862c'; ctx.fillRect(hx - 1, hy, 4, 1);
    }
    if (p.attackT >= 0) drawSlash(p);
  }
  function drawSlash(p) {
    const prog = p.attackT / 0.27;
    const baseAng = dirAngle(p.attackDir);
    const a0 = baseAng - 1.9, a1 = baseAng + 1.15;
    const cur = a0 + (a1 - a0) * Math.min(1, prog * 1.12);
    const el = p.slashEl ? EL[p.slashEl] : null;
    const c1 = el ? el.c : '#dff3ff', c2 = el ? el.c2 : '#ffffff', dk = el ? el.dk : '#7aa8c8';
    const cx = p.x, cy = p.y - 6;
    const trailStart = Math.max(a0, cur - 1.45);
    for (let a = trailStart; a <= cur; a += 0.09) {
      const f = (a - trailStart) / Math.max(0.01, cur - trailStart);
      const rad = 16 - (cur - a) * 1.6;
      const px0 = Math.round(cx + Math.cos(a) * rad), py0 = Math.round(cy + Math.sin(a) * rad);
      ctx.globalAlpha = 0.35 + f * 0.6;
      ctx.fillStyle = f > 0.82 ? c2 : f > 0.45 ? c1 : dk;
      const sz = f > 0.78 ? 2 : 1;
      ctx.fillRect(px0, py0, sz, sz);
      if (f > 0.55) ctx.fillRect(Math.round(cx + Math.cos(a) * (rad - 2)), Math.round(cy + Math.sin(a) * (rad - 2)), 1, 1);
    }
    ctx.globalAlpha = 1;
    const blade = bladeColor();
    for (let r = 9; r <= 24; r++) {
      const bx = Math.round(cx + Math.cos(cur) * r), by = Math.round(cy + Math.sin(cur) * r);
      ctx.fillStyle = r >= 23 ? '#ffffff' : blade;
      ctx.fillRect(bx, by, 2, 2);
      if (el && r > 12 && r < 22) { ctx.fillStyle = c1; ctx.globalAlpha = 0.6; ctx.fillRect(bx + 1, by + 1, 1, 1); ctx.globalAlpha = 1; }
    }
    const gx = Math.round(cx + Math.cos(cur) * 8), gy = Math.round(cy + Math.sin(cur) * 8);
    ctx.fillStyle = '#b8862c'; ctx.fillRect(gx - 1, gy - 1, 4, 4);
    ctx.fillStyle = '#6b3a1e'; ctx.fillRect(gx - (Math.cos(cur) * 2 | 0), gy - (Math.sin(cur) * 2 | 0), 2, 2);
  }
  function drawFollower(f, t) {
    const r = rosterByUid(f.uid); if (!r) return;
    const el = elNameOf(r);
    const vis = spritesOf(r);
    const frame = f.moving ? (Math.floor(f.hopT * 1.1) % 2) : 0;
    const hop = f.moving ? Math.abs(Math.sin(f.hopT)) * 2.4 : Math.abs(Math.sin(f.hopT)) * 0.6;
    const atkHop = f.atkT > 0 ? Math.sin((f.atkT / 0.3) * Math.PI) * 3 : 0;
    const down = f.downT > 0;
    const ev = clamp(r.ev | 0, 1, 3) || 1;
    const S = 0.82 + (ev >= 3 ? 0.1 : ev === 2 ? 0.05 : 0); // 진화할수록 커지지만 플레이어보단 작게
    drawShadow(f.x, f.y - 1, 5);
    // v5: 아군 식별용 민트 발밑 링 (적의 붉은 링과 즉시 구분)
    ctx.save();
    ctx.strokeStyle = down ? 'rgba(160,170,180,0.5)' : 'rgba(120,255,205,0.62)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(Math.round(f.x) + 0.5, Math.round(f.y) - 0.5, 8, 4, 0, 0, 6.29); ctx.stroke();
    if (r.h && !down) { ctx.strokeStyle = hexA(EL[EL_ORDER[r.h.e2]].c, 0.6); ctx.beginPath(); ctx.ellipse(f.x, f.y - 0.5, 10, 5, 0, 0, 6.29); ctx.stroke(); }
    if (ev >= 2 && !down) {
      ctx.globalCompositeOperation = 'lighter';
      const a = 0.12 + 0.06 * Math.sin(t * 4 + f.hopT);
      const rad = ev >= 3 ? 16 : 12;
      const g = ctx.createRadialGradient(f.x, f.y - 9, 1, f.x, f.y - 9, rad);
      g.addColorStop(0, hexA(EL[el].c2, a * 1.5)); g.addColorStop(1, hexA(EL[el].c2, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y - 9, rad, 0, 6.29); ctx.fill();
    }
    ctx.restore();
    if (down) {
      ctx.globalAlpha = 0.35;
      ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y - 7)); ctx.scale(0.82, 0.82); ctx.rotate(0.5); ctx.drawImage(vis.frames[0], -9, -8); ctx.restore();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#c8d0d8'; ctx.font = 'bold 8px Galmuri11, monospace'; ctx.textAlign = 'center'; ctx.fillText('복귀 ' + Math.ceil(f.downT), Math.round(f.x), Math.round(f.y - 20)); ctx.textAlign = 'left';
      return;
    }
    const img = vis.frames[f.atkT > 0 ? 1 : frame];
    ctx.save();
    ctx.translate(Math.round(f.x), Math.round(f.y - 10 - hop - atkHop));
    if (f.face < 0) ctx.scale(-S, S); else ctx.scale(S, S);
    ctx.drawImage(img, -9, -8);
    ctx.restore();
    // 작은 속성 핍 (이름표 없음 — 화면 복잡도 최소화)
    const eic = elIconSmall(el);
    ctx.globalAlpha = 0.85;
    ctx.drawImage(eic, Math.round(f.x) - 3, Math.round(f.y - 24 - hop), 6, 6);
    ctx.globalAlpha = 1;
    // v5: 동료 HP 바 — 피해 입은 동안만 얇고 선명하게
    if (f.hurtT > 0 || f.hp < f.maxHp) {
      const bw = 16, bx = Math.round(f.x - bw / 2), by = Math.round(f.y - 28 - hop);
      const ratio = Math.max(0, Math.min(1, f.hp / (f.maxHp || 1)));
      ctx.fillStyle = 'rgba(8,16,22,0.9)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
      ctx.fillStyle = ratio > 0.5 ? '#7fe0a8' : ratio > 0.25 ? '#ffd84a' : '#ff6a5a';
      ctx.fillRect(bx, by, Math.max(1, Math.round(bw * ratio)), 2);
    }
    if (f.lvlFx > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, f.lvlFx) * 0.6; ctx.fillStyle = '#ffe27a';
      ctx.beginPath(); ctx.arc(f.x, f.y - 10, 12 + (1.1 - f.lvlFx) * 10, 0, 6.29); ctx.fill(); ctx.restore();
    }
  }
  const _elSmall = {};
  function elIconSmall(el) { return _elSmall[el] || (_elSmall[el] = EVS.elIcon(el, 1)); }

  function drawWild(w, t) {
    if (!w.alive || w.inOrb) return;
    const vis = w.proc ? EVS.procSprites(w.seed, w.elIdx, w.rar) : { frames: EVS.creature[w.sp], white: EVS.creatureWhite[w.sp] };
    const s = w.scale || 1;
    drawShadow(w.x, w.y - 1, w.boss ? 8 * s : 7);
    // v5: 적/보스 위험 외곽 — 붉은/주황 발밑 링
    ctx.save();
    ctx.lineWidth = w.boss ? 2 : 1.2;
    ctx.strokeStyle = w.boss ? 'rgba(255,90,80,0.85)' : 'rgba(255,150,70,0.6)';
    ctx.beginPath(); ctx.ellipse(Math.round(w.x) + 0.5, Math.round(w.y) - 1, w.boss ? 12 * s : 9, w.boss ? 5.5 * s : 4.5, 0, 0, 6.29); ctx.stroke();
    ctx.restore();
    // boss telegraph / intro ring
    if (w.boss) {
      if (w.state === 'intro') {
        const k = Math.min(1, w.st / 0.95);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = hexA('#c890ff', 0.7 * (1 - k * 0.5)); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(w.x, w.y - 4, 20 + k * 60, 0, 6.29); ctx.stroke();
        ctx.restore();
      } else if (w.state === 'windup') {
        const k = Math.min(1, w.st / 0.64);
        const R = w.telR || 50;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = hexA('#ff6a5a', 0.45 + 0.45 * k); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(w.x, w.y - 3, Math.max(4, R * k), 0, 6.29); ctx.stroke();
        ctx.fillStyle = hexA('#ff6a5a', 0.08 + 0.14 * k);
        ctx.beginPath(); ctx.arc(w.x, w.y - 3, R, 0, 6.29); ctx.fill();
        ctx.restore();
      }
    }
    const frame = (Math.floor(t * 4 + w.phase) % 2);
    let img = (w.hitT > 0 || w.flash > 0) ? vis.white[frame] : vis.frames[frame];
    if (w.state === 'windup' && !w.boss && Math.floor(t * 20) % 2 === 0) img = vis.white[frame];
    const shakeX = w.state === 'windup' ? Math.round(Math.sin(t * 70) * (w.boss ? 2 : 1.2)) : 0;
    ctx.save();
    ctx.translate(Math.round(w.x + shakeX), Math.round(w.y - 2));
    if (w.face < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, Math.round(-9 * s), Math.round(-18 * s + 1), Math.round(18 * s), Math.round(18 * s));
    ctx.restore();
    // alert "!" / windup marker (non-boss)
    const topY = Math.round(w.y - (w.boss ? 18 * s + 16 : 30));
    if (!w.boss && (w.state === 'alert' || w.state === 'windup')) {
      const inWindup = w.state === 'windup';
      ctx.fillStyle = '#1f2530';
      ctx.fillRect(Math.round(w.x - 1), topY - 13, 3, 1); ctx.fillRect(Math.round(w.x - 2), topY - 11, 1, 6); ctx.fillRect(Math.round(w.x + 2), topY - 11, 1, 6); ctx.fillRect(Math.round(w.x - 2), topY - 5, 5, 1);
      ctx.fillStyle = inWindup ? '#ff6a5a' : '#ffe27a';
      ctx.fillRect(Math.round(w.x - 1), topY - 12, 3, 7);
    }
    // HP bar
    if (w.boss) {
      const bw = 30, bx = Math.round(w.x - bw / 2), by = topY;
      ctx.fillStyle = '#101820'; ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
      ctx.fillStyle = '#3a4854'; ctx.fillRect(bx, by, bw, 4);
      const ratio = w.hp / w.maxHp;
      ctx.fillStyle = ratio > 0.5 ? '#c890ff' : ratio > 0.25 ? '#ffb04a' : '#ff5a5a';
      ctx.fillRect(bx, by, Math.max(1, Math.round(bw * ratio)), 4);
      // element badge + weakness arrows (elements strong against boss)
      ctx.fillStyle = '#101820'; ctx.fillRect(bx - 11, by - 2, 9, 8);
      ctx.drawImage(elIconSmall(w.el), bx - 10, by - 1, 7, 7);
      let wx = bx + bw + 4;
      for (const e of EL_ORDER) {
        if (EL[e].strong.indexOf(w.el) < 0) continue;
        ctx.fillStyle = '#101820'; ctx.fillRect(wx - 1, by - 2, 9, 8);
        ctx.drawImage(elIconSmall(e), wx, by - 1, 7, 7);
        // up arrow (weakness ▲)
        ctx.fillStyle = '#ffd84a';
        ctx.fillRect(wx + 2, by - 6, 3, 1); ctx.fillRect(wx + 1, by - 5, 5, 1); ctx.fillRect(wx, by - 4, 7, 1);
        wx += 11;
      }
      // crown for bosses
      const cy = Math.round(w.y - 18 * s - 4);
      ctx.fillStyle = '#7a4a10'; ctx.fillRect(Math.round(w.x) - 7, cy - 1, 14, 4);
      ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(w.x) - 6, cy, 12, 2); ctx.fillRect(Math.round(w.x) - 6, cy - 2, 2, 2); ctx.fillRect(Math.round(w.x) - 1, cy - 3, 2, 3); ctx.fillRect(Math.round(w.x) + 4, cy - 2, 2, 2);
      if (w.nb) {
        const nm = w.ko || '';
        ctx.font = 'bold 9px Galmuri11, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#101820'; ctx.fillText(nm, Math.round(w.x) + 1, by - 9);
        ctx.fillStyle = '#ffb04a'; ctx.fillText(nm, Math.round(w.x), by - 10);
        ctx.textAlign = 'left';
      }
    } else {
      const showBar = w.hp < w.maxHp || w.hpShowT > 0 || w.state === 'windup';
      if (showBar) {
        const bx = Math.round(w.x - 8), by = Math.round(w.y - 31);
        ctx.fillStyle = '#101820'; ctx.fillRect(bx - 1, by - 1, 18, 5);
        ctx.fillStyle = '#3a4854'; ctx.fillRect(bx, by, 16, 3);
        const ratio = w.hp / w.maxHp;
        ctx.fillStyle = ratio > 0.5 ? '#6fdc6a' : ratio > 0.25 ? '#ffb04a' : '#ff5a5a';
        ctx.fillRect(bx, by, Math.max(1, Math.round(16 * ratio)), 3);
        ctx.fillStyle = '#101820'; ctx.fillRect(bx - 10, by - 2, 9, 8);
        ctx.fillStyle = EL[w.el].c; ctx.fillRect(bx - 9, by - 1, 7, 6);
        ctx.drawImage(elIconSmall(w.el), bx - 9, by - 1, 7, 7);
      }
      if (w.weakened) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 6 + w.phase);
        const oy = Math.round(w.y - 46 + Math.sin(t * 4 + w.phase) * 1.5);
        ctx.globalAlpha = 0.55 + pulse * 0.45;
        ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(Math.round(w.x), oy + 3, 6.5 + pulse * 2.5, 0, 6.29); ctx.stroke();
        ctx.globalAlpha = 0.35 + pulse * 0.3;
        ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(Math.round(w.x), oy + 3, 9 + pulse * 3.5, 0, 6.29); ctx.stroke();
        ctx.globalAlpha = 1;
        drawOrbSprite(w.x, oy + 3, 0, 0.8);
      }
    }
  }
  function drawFloater(fl) {
    const k = fl.t / fl.life;
    const alpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    ctx.globalAlpha = Math.max(0, alpha);
    const s = fl.s;
    drawPixelText(fl.txt, Math.round(fl.x - (fl.txt.length * 4 * s) / 2), Math.round(fl.y), fl.c, s);
    if (fl.b) {
      const bx = Math.round(fl.x + (fl.txt.length * 4 * s) / 2 + 2), by = Math.round(fl.y + 1);
      const tri = fl.b === '▲' ? [1, 3, 5, 7] : [7, 5, 3, 1];
      ctx.fillStyle = '#101820';
      for (let r = 0; r < 4; r++) ctx.fillRect(bx + 3 - (tri[r] >> 1) - 1, by + r - 1, tri[r] + 2, 1);
      for (let r = 0; r < 4; r++) ctx.fillRect(bx + 3 - (tri[r] >> 1) - 1, by + r + 1, tri[r] + 2, 1);
      ctx.fillStyle = fl.c;
      for (let r = 0; r < 4; r++) ctx.fillRect(bx + 3 - (tri[r] >> 1), by + r, tri[r], 1);
    }
    ctx.globalAlpha = 1;
  }
  const DIG = {
    '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
    '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111', '+': '000010111010000', '-': '000000111000000',
    'L': '100100100100111', 'v': '000101101101100'
  };
  function drawPixelText(txt, x, y, col, s) {
    for (let pass = 0; pass < 2; pass++) {
      const ox = x + (pass === 0 ? 1 : 0), oy = y + (pass === 0 ? 1 : 0);
      ctx.fillStyle = pass === 0 ? '#101820' : col;
      for (let ci = 0; ci < txt.length; ci++) {
        const pat = DIG[txt[ci]];
        if (!pat) continue;
        for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (pat[r * 3 + c] === '1') ctx.fillRect(ox + (ci * 4 + c) * s, oy + r * s, s, s);
      }
    }
  }
  function drawProjectile(pr, t) {
    const el = pr.el ? EL[pr.el] : null;
    const c = el ? el.c : '#ffffff', c2 = el ? el.c2 : '#ffffff', dk = el ? el.dk : '#888888';
    const x = Math.round(pr.x), y = Math.round(pr.y);
    const ang = Math.atan2(pr.vy, pr.vx);
    ctx.save(); ctx.translate(x, y);
    const big = pr.kind === 'wave' ? 1.5 : pr.kind === 'boulder' ? 1.4 : pr.kind === 'burst' ? 1.15 : 1;
    ctx.scale(big, big);
    ctx.fillStyle = '#101820';
    if (pr.el === 'fire') {
      ctx.fillRect(-4, -4, 8, 8);
      ctx.fillStyle = c; ctx.fillRect(-3, -3, 6, 6);
      ctx.fillStyle = c2; ctx.fillRect(-2, -2, 4, 4); ctx.fillStyle = '#fff6c0'; ctx.fillRect(-1, -1, 2, 2);
    } else if (pr.el === 'water') {
      ctx.fillRect(-3, -5, 6, 9); ctx.fillStyle = c; ctx.fillRect(-2, -4, 4, 7); ctx.fillStyle = c2; ctx.fillRect(-2, -5, 2, 3); ctx.fillStyle = '#eafcff'; ctx.fillRect(-1, -4, 1, 2);
    } else if (pr.el === 'grass') {
      ctx.fillRect(-5, -3, 10, 6); ctx.fillStyle = c; ctx.fillRect(-4, -2, 8, 4); ctx.fillStyle = c2; ctx.fillRect(-3, -2, 4, 2); ctx.fillStyle = dk; ctx.fillRect(1, 0, 4, 1);
    } else if (pr.el === 'ice') {
      ctx.fillRect(-2, -5, 4, 10); ctx.fillRect(-5, -1, 10, 2); ctx.fillStyle = c; ctx.fillRect(-1, -4, 2, 8); ctx.fillRect(-4, -1, 8, 2); ctx.fillStyle = c2; ctx.fillRect(-1, -2, 2, 4); ctx.fillRect(-2, -1, 4, 2);
    } else if (pr.el === 'rock') {
      ctx.fillRect(-4, -4, 8, 8); ctx.fillStyle = c; ctx.fillRect(-3, -3, 6, 5); ctx.fillStyle = c2; ctx.fillRect(-3, -3, 3, 2); ctx.fillStyle = dk; ctx.fillRect(-1, 1, 4, 2);
    } else if (pr.el === 'wind') {
      ctx.fillRect(-4, -4, 4, 1); ctx.fillRect(-5, -2, 8, 1); ctx.fillRect(-4, 0, 6, 1); ctx.fillRect(-3, 2, 8, 1); ctx.fillStyle = c; ctx.fillRect(-3, -4, 3, 1); ctx.fillRect(-4, -2, 6, 1); ctx.fillRect(-3, 0, 5, 1); ctx.fillRect(-2, 2, 6, 1); ctx.fillStyle = c2; ctx.fillRect(-2, -2, 3, 1); ctx.fillRect(-1, 0, 3, 1);
    } else {
      ctx.fillRect(-3, -3, 6, 6); ctx.fillStyle = c; ctx.fillRect(-2, -2, 4, 4); ctx.fillStyle = c2; ctx.fillRect(-1, -1, 2, 2);
    }
    ctx.restore();
    ctx.fillStyle = dk; ctx.fillRect(Math.round(pr.x - Math.cos(ang) * 7), Math.round(pr.y - Math.sin(ang) * 7), 2, 2);
  }

  function drawEnvFx(id, t) {
    if (id === 'acid') {
      ctx.fillStyle = 'rgba(90,190,90,0.13)'; ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = 'rgba(170,255,140,0.55)';
      for (let i = 0; i < 46; i++) {
        const hx = (i * 73.13 + Math.floor(t * 3) * 17) % VW;
        const base = (i * 37.7) % VH;
        const y = (base + t * 150 + i * 29) % (VH + 12) - 6;
        ctx.fillRect(Math.round(hx), Math.round(y), 1, 4);
      }
    } else if (id === 'storm') {
      const k = 0.10 + 0.05 * Math.sin(t * 7);
      ctx.fillStyle = 'rgba(255,140,50,' + k.toFixed(3) + ')'; ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = 'rgba(210,255,120,0.35)';
      for (let i = 0; i < 34; i++) {
        const x = ((i * 91.3 + t * 90 * (i % 2 ? 1 : -1)) % VW + VW) % VW;
        const y = (i * 53.9 + Math.sin(t * 2 + i) * 8 + VH) % VH;
        ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
      }
    } else if (id === 'emp') {
      // EMP 간섭 — 화면을 어둡게 하지 않고 밝은 잔광·입자만 흔든다.
      ctx.fillStyle = 'rgba(150,200,255,0.07)'; ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = 'rgba(200,225,255,0.6)';
      for (let i = 0; i < 22; i++) {
        const x = (i * 137.7 + t * 46 * (i % 2 ? 1 : -1) + VW * 4) % VW;
        const y = (i * 91.1 + Math.sin(t * 3 + i) * 10 + VH) % VH;
        ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
      }
      ctx.strokeStyle = 'rgba(190,220,255,0.28)';
      for (let i = 0; i < 3; i++) {
        const yy = ((t * 70 + i * VH / 3) % VH);
        ctx.fillStyle = 'rgba(190,220,255,0.20)'; ctx.fillRect(0, Math.round(yy), VW, 1);
      }
    }
  }
  function render(t) {
    const camL = Math.round(cam.x - VW / 2), camT = Math.round(cam.y - VH / 2);
    const sx = state.shake > 0.2 ? Math.round((Math.random() * 2 - 1) * state.shake * 0.6) : 0;
    const sy = state.shake > 0.2 ? Math.round((Math.random() * 2 - 1) * state.shake * 0.6) : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#1b5f99';
    ctx.fillRect(0, 0, VW, VH);
    ctx.save();
    ctx.translate(-camL + sx, -camT + sy);

    const x0 = Math.floor((camL - 16) / T), x1 = Math.floor((camL + VW + 16) / T);
    const y0 = Math.floor((camT - 16) / T), y1 = Math.floor((camT + VH + 32) / T);
    drawWater(t, x0, x1, y0, y1);

    // ground chunks
    const ccx0 = Math.floor((camL - 8) / CPX), ccx1 = Math.floor((camL + VW + 8) / CPX);
    const ccy0 = Math.floor((camT - 8) / CPX), ccy1 = Math.floor((camT + VH + 8) / CPX);
    const viewChunks = [];
    for (let cy = ccy0; cy <= ccy1; cy++) for (let cx = ccx0; cx <= ccx1; cx++) {
      const ch = EVW.peek(cx, cy); if (!ch) continue;
      viewChunks.push(ch);
      ctx.drawImage(EVW.ground(ch), cx * CPX, cy * CPX);
    }
    // v5: 바닥 대비를 한 톤 차분하게 (배경이 눈을 찌르지 않도록)
    ctx.fillStyle = 'rgba(18, 26, 30, 0.10)';
    ctx.fillRect(camL - 4, camT - 4, VW + 8, VH + 8);
    // v5: 129.4 공명 파동 링 (밝은 확산링)
    for (const wv of state.waves) {
      const k = wv.t / wv.life;
      const rr = wv.r0 + (wv.r1 - wv.r0) * (1 - Math.pow(1 - k, 2));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = hexA(wv.col, Math.max(0, 0.9 * (1 - k))); ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(wv.x, wv.y, rr, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = hexA(wv.col2, Math.max(0, 0.8 * (1 - k))); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(wv.x, wv.y, rr * 0.72, 0, 6.29); ctx.stroke();
      ctx.restore();
    }
    // ground rings (frost nova, etc.)
    for (const r of state.rings) {
      const k = r.t / r.life;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = hexA(r.col, 0.8 * (1 - k)); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r + (r.maxR - r.r) * k, 0, 6.29); ctx.stroke();
      ctx.restore();
    }
    const draws = [];
    for (const ch of viewChunks) {
      for (const o of ch.objects) {
        if (o.x + 44 < camL || o.x - 44 > camL + VW || o.y < camT - 8 || o.y - 96 > camT + VH) continue;
        draws.push({ y: o.y, k: 0, o: o });
      }
    }
    for (const w of state.wilds) {
      if (!w.alive || w.inOrb) continue;
      const m = w.boss ? 60 : 26;
      if (w.x + m < camL || w.x - m > camL + VW || w.y < camT - 20 || w.y - (w.boss ? 100 : 48) > camT + VH) continue;
      draws.push({ y: w.y, k: 1, o: w });
    }
    for (const n of state.npcs) {
      if (n.x + 20 < camL || n.x - 20 > camL + VW || n.y < camT - 10 || n.y - 30 > camT + VH) continue;
      draws.push({ y: n.y, k: 2, o: n });
    }
    if (state.started) for (const f of followers) draws.push({ y: f.y + 0.1, k: 3, o: f });
    draws.push({ y: player.y + 0.2, k: 4, o: player });
    draws.sort((a, b) => a.y - b.y);
    for (const d of draws) {
      if (d.k === 0) drawObject(d.o, t);
      else if (d.k === 1) drawWild(d.o, t);
      else if (d.k === 2) drawNpc(d.o, t);
      else if (d.k === 3) drawFollower(d.o, t);
      else drawPlayer(t);
    }
    // thrown orbs
    for (const o of state.thrown) {
      const sq = o.phase === 'wobble' ? 1 + Math.sin(o.wt * 22) * 0.12 : 1;
      drawShadow(o.x, o.y + 2, 4);
      drawOrbSprite(o.x + (o.shakeX || 0), o.y - 4, o.z, sq);
      if (o.phase === 'wobble') {
        const tick = Math.floor(o.wt * 10) % 2;
        ctx.fillStyle = tick ? '#ffe27a' : '#fff6c8';
        ctx.fillRect(Math.round(o.x - 10 - (o.wobbles * 2)), Math.round(o.y - 6), 2, 2);
        ctx.fillRect(Math.round(o.x + 8 + (o.wobbles * 2)), Math.round(o.y - 6), 2, 2);
      }
      if (o.phase === 'caught') { ctx.fillStyle = '#fff6c8'; ctx.fillRect(Math.round(o.x - 2), Math.round(o.y - 12 - o.t * 30), 2, 2); }
    }
    // projectiles
    for (const pr of state.projectiles) drawProjectile(pr, t);
    // pickups
    for (const pk of state.pickups) {
      const x = Math.round(pk.x), y = Math.round(pk.y - pk.z);
      const blink = Math.sin(pk.t * 9) > 0.75;
      if (pk.type === 'coin') {
        ctx.fillStyle = '#5c3f10'; ctx.fillRect(x - 4, y - 4, 8, 8);
        ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.fillStyle = blink ? '#fff6c0' : '#fff3a8'; ctx.fillRect(x - 2, y - 2, 2, 2);
        ctx.fillStyle = '#d9a12e'; ctx.fillRect(x + 1, y, 2, 2);
      } else if (pk.type === 'heart') {
        ctx.fillStyle = '#40202a'; ctx.fillRect(x - 4, y - 4, 8, 8);
        ctx.fillStyle = '#ff5d6c'; ctx.fillRect(x - 3, y - 3, 3, 3); ctx.fillRect(x, y - 3, 3, 3); ctx.fillRect(x - 3, y - 1, 6, 2); ctx.fillRect(x - 2, y + 2, 4, 1); ctx.fillRect(x - 1, y + 3, 2, 1);
        ctx.fillStyle = '#ffb3bd'; ctx.fillRect(x - 2, y - 2, 1, 1);
      } else if (pk.type === 'egg') {
        drawEggSprite(x, y, 0, pk.val.rar, pk.val.elIdx);
      } else if (pk.type === 'scrap') {
        ctx.fillStyle = '#2e1e10'; ctx.fillRect(x - 4, y - 4, 8, 8);
        ctx.fillStyle = '#b08a52'; ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.fillStyle = blink ? '#fff0c8' : '#e6c88e'; ctx.fillRect(x - 3, y - 3, 6, 2); ctx.fillRect(x - 1, y - 1, 2, 4);
        ctx.fillStyle = '#7a5a36'; ctx.fillRect(x - 3, y + 1, 2, 2); ctx.fillRect(x + 1, y + 1, 2, 2);
      } else if (pk.type === 'batt') {
        ctx.fillStyle = '#0e201e'; ctx.fillRect(x - 3, y - 5, 6, 10);
        ctx.fillStyle = '#3a8a7a'; ctx.fillRect(x - 2, y - 4, 4, 8);
        ctx.fillStyle = blink ? '#d8fff4' : '#8ff0c8'; ctx.fillRect(x - 2, y - 2, 4, 2); ctx.fillRect(x - 1, y - 5, 2, 1);
        ctx.fillStyle = '#1e5a50'; ctx.fillRect(x - 2, y + 2, 4, 2);
      } else if (pk.type === 'core') {
        ctx.fillStyle = '#1c1430';
        for (let i = -4; i <= 4; i++) { const w = 4 - Math.abs(i); ctx.fillRect(x - w, y + i, w * 2 + 1, 1); }
        ctx.fillStyle = '#a866ff';
        for (let i = -3; i <= 3; i++) { const w = 3 - Math.abs(i); ctx.fillRect(x - w, y + i, w * 2 + 1, 1); }
        ctx.fillStyle = blink ? '#ffffff' : '#fff0ff'; ctx.fillRect(x - 1, y - 2, 2, 3); ctx.fillRect(x - 2, y - 1, 4, 1);
      } else if (pk.type === 'gear') {
        const gr = pk.val && pk.val.r != null ? pk.val.r : 0;
        const gc = ['#c9cad2', '#5fb0ff', '#c07cff', '#ffd84a', '#ff7ac8'][gr] || '#c9cad2';
        ctx.fillStyle = '#14161a'; ctx.fillRect(x - 5, y - 5, 10, 10);
        ctx.fillStyle = gc; ctx.fillRect(x - 4, y - 4, 8, 4); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x - 4, y, 8, 4);
        ctx.fillStyle = blink ? '#ffffff' : '#fff6c8'; ctx.fillRect(x - 1, y - 3, 2, 2); ctx.fillStyle = '#3a2a18'; ctx.fillRect(x - 1, y + 1, 2, 2);
      } else {
        drawOrbSprite(x, y, 0, 1);
      }
    }
    // particles
    for (const pa of state.particles) {
      const k = pa.life / pa.max;
      ctx.globalAlpha = Math.max(0, Math.min(1, k * 1.4));
      ctx.fillStyle = pa.c;
      const sz = pa.s;
      if (pa.sh === 2) {
        const x = Math.round(pa.x), y = Math.round(pa.y);
        ctx.fillRect(x - 1, y - 1, 1, 1); ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y + 1, 1, 1);
      } else if (pa.sh === 1) {
        const x = Math.round(pa.x), y = Math.round(pa.y);
        ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
      } else {
        ctx.fillRect(Math.round(pa.x), Math.round(pa.y), sz, sz);
      }
    }
    ctx.globalAlpha = 1;
    for (const fl of state.floaters) drawFloater(fl);
    for (const fx of state.shrineFx) {
      const k = Math.min(1, fx.t / 0.4);
      const el = EL[fx.el];
      const fade = Math.max(0, 1 - Math.max(0, (fx.t - 1.4) / 1.6));
      const a = 0.9 * k * fade;
      drawBeam(fx.x, fx.y, 150, el.c, el.c2, a * 0.85, 14);
      drawBeam(fx.x, fx.y, 150, el.c2, '#ffffff', a, 5);
    }
    ctx.restore();

    drawLighting(t, camL, camT);
    const evCur = envActive();
    if (evCur) drawEnvFx(evCur, state.realT);

    if (state.flash > 0) { ctx.fillStyle = 'rgba(255,250,230,' + Math.min(0.8, state.flash).toFixed(3) + ')'; ctx.fillRect(0, 0, VW, VH); }
    if (state.hurtFlash > 0) {
      ctx.fillStyle = 'rgba(220,50,60,' + (state.hurtFlash * 0.5).toFixed(3) + ')';
      ctx.fillRect(0, 0, VW, 6); ctx.fillRect(0, VH - 6, VW, 6); ctx.fillRect(0, 0, 6, VH); ctx.fillRect(VW - 6, 0, 6, VH);
    }
    if (state.started && player.dead > 0) {
      ctx.fillStyle = 'rgba(10,14,22,' + Math.min(0.85, (0.9 - player.dead) * 1.05).toFixed(3) + ')';
      ctx.fillRect(0, 0, VW, VH);
    }
    drawMinimap(t);
    if (state.bubble) {
      const b = $('bubble');
      const cssX = (state.bubble.wx - camL) * cssScale, cssY = (state.bubble.wy - camT) * cssScale;
      const bw = b.offsetWidth || 120;
      const cx = Math.max(bw / 2 + 6, Math.min(window.innerWidth - bw / 2 - 6, cssX));
      b.style.left = cx + 'px';
      b.style.top = Math.max(70, cssY) + 'px';
    }
  }

  function addLight(list, wx, wy, r, strength, col) {
    const sx = wx - (cam.x - VW / 2), sy = wy - (cam.y - VH / 2);
    if (sx < -r - 4 || sx > VW + r + 4 || sy < -r - 4 || sy > VH + r + 4) return;
    list.push([sx, sy, r, strength, col]);
  }
  function drawLighting(t, camL, camT) {
    const na = nightAmount(state.timeOfDay), sa = sunsetAmount(state.timeOfDay);
    if (na <= 0.02 && sa <= 0.02) return;
    const lights = [];
    if (na > 0.02) {
      addLight(lights, player.x, player.y - 10, 46, 0.72, null);
      for (const ch of nearbyChunks(2)) {
        for (const o of ch.objects) {
          if (o.x < camL - 70 || o.x > camL + VW + 70 || o.y < camT - 40 || o.y > camT + VH + 90) continue;
          if (o.t === 'campfire') { const fl = 0.9 + 0.1 * Math.sin(t * 11 + o.tx); addLight(lights, o.x, o.y - 8, 66 * fl, 0.95, '#ff9a3a'); }
          else if (o.t === 'lantern') addLight(lights, o.x, o.y - 22, 44, 0.85, '#ffd27a');
          else if (o.t === 'house') { addLight(lights, o.x - 12, o.y - 14, 30, 0.7, '#ffcf7a'); addLight(lights, o.x + 10, o.y - 14, 30, 0.7, '#ffcf7a'); }
          else if (o.t === 'forge') addLight(lights, o.x, o.y - 12, 38, 0.9, '#ff9a3a');
          else if (o.t === 'shrine' && state.shrines[o.id]) addLight(lights, o.x - 1, o.y - 34, 56, 0.95, EL[o.el].c);
          else if (o.t === 'mushroom') addLight(lights, o.x, o.y - 6, 24, 0.6, '#6fe8dc');
          else if (o.t === 'crystal') addLight(lights, o.x, o.y - 10, 22, 0.45, '#8fe8f6');
          else if (o.t === 'portal') {
            const chkey = (o.tx >> 4) + ',' + (o.ty >> 4);
            const rf = state.rifts[chkey];
            if (rf && rf.st === 'portal') addLight(lights, o.x, o.y - 24, 70, 0.95, '#b57aff');
            else addLight(lights, o.x, o.y - 24, 30, 0.4, '#7a8ac0');
          }
          else if (o.t === 'altar' && !state.altars[ch.key]) addLight(lights, o.x, o.y - 22, 44, 0.8, '#c07cff');
          else if (o.t === 'fountain') addLight(lights, o.x, o.y - 16, 34, 0.5, '#8ff0c8');
          else if (o.t === 'lamp') addLight(lights, o.x + 4, o.y - 30, 40, 0.85, '#ffb04a');
          else if (o.t === 'beacon') addLight(lights, o.x, o.y - 24, 54, 0.9, '#00e6c8');
          else if (o.t === 'radio') addLight(lights, o.x, o.y - 12, 26, 0.6, '#8ff0c8');
          else if (o.t === 'signaltower') addLight(lights, o.x, o.y - 66, 60, 0.8, '#ff5a4a');
          else if (o.t === 'bunker') addLight(lights, o.x, o.y - 24, 34, 0.7, '#ff5a3a');
          else if (o.t === 'medtent') addLight(lights, o.x, o.y - 22, 30, 0.6, '#ffd84a');
        }
      }
      for (const w of state.wilds) {
        if (!w.boss || !w.alive) continue;
        addLight(lights, w.x, wcy(w), 70, 0.85, EL[w.el].c);
      }
    }
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, VW, VH);
    lctx.fillStyle = 'rgba(13, 20, 56, ' + (0.60 * na).toFixed(3) + ')';
    lctx.fillRect(0, 0, VW, VH);
    if (sa > 0.01) { lctx.fillStyle = 'rgba(255, 122, 52, ' + (0.13 * sa).toFixed(3) + ')'; lctx.fillRect(0, 0, VW, VH); }
    if (na > 0.02) {
      lctx.globalCompositeOperation = 'destination-out';
      for (const L of lights) {
        const sxp = L[0], syp = L[1], r = L[2], st = L[3];
        const g = lctx.createRadialGradient(sxp, syp, r * 0.12, sxp, syp, r);
        g.addColorStop(0, 'rgba(0,0,0,' + (0.98 * st).toFixed(3) + ')');
        g.addColorStop(0.55, 'rgba(0,0,0,' + (0.72 * st).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = g;
        lctx.beginPath(); lctx.arc(sxp, syp, r, 0, 6.29); lctx.fill();
      }
      lctx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(lightCanvas, 0, 0);
    if (na > 0.05) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      for (const L of lights) {
        if (!L[4]) continue;
        const g = ctx.createRadialGradient(L[0], L[1], 0, L[0], L[1], L[2] * 0.7);
        g.addColorStop(0, hexA(L[4], 0.30 * na));
        g.addColorStop(1, hexA(L[4], 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(L[0], L[1], L[2] * 0.7, 0, 6.29); ctx.fill();
      }
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------ minimap radar
  const mm = $('minimap'), mmx = mm.getContext('2d');
  const mmCv = document.createElement('canvas'); mmCv.width = 96; mmCv.height = 96;
  const mmCtx = mmCv.getContext('2d');
  function drawMinimap(t) {
    const ptx = Math.floor(player.x / T), pty = Math.floor(player.y / T);
    if (t - state.mmT > 0.16) {
      state.mmT = t;
      const g = mmCtx; g.imageSmoothingEnabled = false;
      const R = 24;
      for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) {
        const tt = EVW.tileAt(ptx - R + i, pty - R + j);
        g.fillStyle = EVW.MAPCOL[tt] || '#333';
        g.fillRect(i * 2, j * 2, 2, 2);
      }
      g.fillStyle = 'rgba(8,14,24,0.16)'; g.fillRect(0, 0, 96, 96);
    }
    mmx.imageSmoothingEnabled = false;
    mmx.clearRect(0, 0, 96, 96);
    mmx.drawImage(mmCv, 0, 0);
    // markers in loaded chunks
    const R = 24;
    const toMM = (wx, wy) => [Math.round(48 + (wx / T - (ptx + 0.5)) * 2), Math.round(48 + (wy / T - (pty + 0.5)) * 2)];
    const dia = (g, x, y, r, col) => { g.fillStyle = col; for (let i = -r; i <= r; i++) { const w = r - Math.abs(i); g.fillRect(Math.round(x - w), Math.round(y + i), w * 2 + 1, 1); } };
    for (const ch of nearbyChunks(1)) {
      if (ch.shrine) {
        const [mx, my] = toMM(ch.shrine.x, ch.shrine.y);
        if (Math.abs(mx - 48) <= 48 && Math.abs(my - 48) <= 48) {
          const lit = !!state.shrines[ch.key];
          dia(mmx, mx, my, 4, '#101820'); dia(mmx, mx, my, 3, lit ? '#ffd84a' : '#c8d0d8'); if (lit) dia(mmx, mx, my, 1, '#fff6c8');
        }
      }
      if (ch.portal) {
        const chkey = ch.key; const rf = state.rifts[chkey];
        const [mx, my] = toMM(ch.portal.x, ch.portal.y);
        if (Math.abs(mx - 48) <= 48 && Math.abs(my - 48) <= 48) {
          if (rf && rf.st === 'portal') { const p = 0.5 + 0.5 * Math.sin(t * 6); dia(mmx, mx, my, 4 + Math.round(p), 'rgba(200,144,255,0.45)'); dia(mmx, mx, my, 3, '#a866ff'); dia(mmx, mx, my, 1, '#ffe9ff'); }
          else dia(mmx, mx, my, 2, '#6a7ba8');
        }
      }
      if (ch.altar && !state.altars[ch.key]) { const [mx, my] = toMM(ch.altar.x, ch.altar.y); if (Math.abs(mx - 48) < 48 && Math.abs(my - 48) < 48) dia(mmx, mx, my, 2, '#c07cff'); }
    }
    // village home marker if within radar
    { const [hx, hy] = toMM(136, 144); if (Math.abs(hx - 48) < 48 && Math.abs(hy - 48) < 48) { mmx.fillStyle = '#e8503c'; mmx.fillRect(hx - 2, hy - 3, 5, 3); mmx.fillStyle = '#fff2d8'; mmx.fillRect(hx - 2, hy, 5, 3); mmx.fillStyle = '#1f2530'; mmx.fillRect(hx - 3, hy - 4, 7, 1); } }
    // bosses
    for (const w of state.wilds) {
      if (!w.alive || !w.boss) continue;
      const [mx, my] = toMM(w.x, w.y);
      if (Math.abs(mx - 48) < 48 && Math.abs(my - 48) < 48) { dia(mmx, mx, my, 4, '#101820'); dia(mmx, mx, my, 3, '#ff5a5a'); dia(mmx, mx, my, 1, '#fff0c0'); }
    }
    // active rifts outside radar → edge blips
    for (const k in state.rifts) {
      const rf = state.rifts[k];
      const wx = (rf.cx + 0.5) * CPX, wy = (rf.cy + 0.5) * CPX;
      const dx = wx / T - (ptx + 0.5), dy = wy / T - (pty + 0.5);
      const d = Math.hypot(dx, dy);
      if (d <= R) continue;
      const ux = dx / d, uy = dy / d;
      const ex = 48 + ux * 44, ey = 48 + uy * 44;
      const p = 0.5 + 0.5 * Math.sin(t * 6);
      dia(mmx, ex, ey, 3 + Math.round(p), 'rgba(200,144,255,0.5)'); dia(mmx, ex, ey, 2, '#c890ff');
    }
    // v4 tracked named boss blip (inside radar or edge indicator)
    if (state.huntTrack && !state.bountyBoss[state.huntTrack]) {
      const def = BOSSES.find(b => b.id === state.huntTrack);
      if (def) {
        const rc = resolveBossChunk(def);
        const dx = rc.px / T - (ptx + 0.5), dy = rc.py / T - (pty + 0.5);
        const d = Math.hypot(dx, dy);
        if (d <= R) { const [mx, my] = toMM(rc.px, rc.py); dia(mmx, mx, my, 4, '#101820'); dia(mmx, mx, my, 3, '#ff5a4a'); dia(mmx, mx, my, 1, '#fff0c0'); }
        else { const ux = dx / d, uy = dy / d; const ex = 48 + ux * 44, ey = 48 + uy * 44; const p = 0.5 + 0.5 * Math.sin(t * 7); dia(mmx, ex, ey, 3 + Math.round(p), 'rgba(255,90,74,0.5)'); dia(mmx, ex, ey, 2, '#ff6a5a'); }
      }
    }
    // player
    const blink = Math.floor(t * 4) % 2;
    mmx.fillStyle = '#101820'; mmx.fillRect(46, 46, 4, 4);
    mmx.fillStyle = blink ? '#ffffff' : '#ffe27a'; mmx.fillRect(47, 47, 2, 2);
  }

  // ------------------------------------------------------------------ input wiring & loop
  const joyEl = $('joy'), knob = $('joy-knob'), joyZone = $('joy-zone');
  let joyId = null, joyOx = 0, joyOy = 0;
  const JOY_R = 42;
  function positionIdleJoy() {
    if (joyId !== null) return;
    const w = window.innerWidth, h = window.innerHeight;
    joyEl.style.left = Math.round(84) + 'px';
    joyEl.style.top = Math.round(h - 132) + 'px';
    knob.style.transform = 'translate(-50%,-50%)';
  }
  function joyDown(e) {
    e.preventDefault();
    if (!state.started) { startFromTitle(); return; }
    if (joyId !== null || isPaused()) return;
    joyId = e.pointerId;
    try { joyZone.setPointerCapture(joyId); } catch (err) { }
    joyOx = Math.max(64, Math.min(window.innerWidth * 0.52, e.clientX));
    joyOy = Math.max(window.innerHeight * 0.42, Math.min(window.innerHeight - 56, e.clientY));
    joyEl.style.left = joyOx + 'px'; joyEl.style.top = joyOy + 'px';
    joyEl.classList.add('active');
    input.jx = 0; input.jy = 0;
    knob.style.transform = 'translate(-50%,-50%)';
  }
  function joyMove(e) {
    if (e.pointerId !== joyId) return;
    e.preventDefault();
    let dx = e.clientX - joyOx, dy = e.clientY - joyOy;
    const len = Math.hypot(dx, dy);
    if (len > JOY_R) { dx = dx / len * JOY_R; dy = dy / len * JOY_R; }
    knob.style.transform = 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + dy.toFixed(1) + 'px))';
    const mag = Math.min(1, len / JOY_R);
    if (mag < 0.16) { input.jx = 0; input.jy = 0; return; }
    const ang = Math.atan2(dy, dx);
    input.jx = Math.cos(ang) * mag; input.jy = Math.sin(ang) * mag;
  }
  function joyUp(e) {
    if (e.pointerId !== joyId) return;
    joyId = null; input.jx = 0; input.jy = 0;
    joyEl.classList.remove('active');
    positionIdleJoy();
  }
  function bindHold(btn, fn) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      btn.classList.add('pressed');
      fn();
    });
    const up = () => btn.classList.remove('pressed');
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('pointerleave', up);
  }

  let resetArm = 0, resetT = null;
  let confirmCb = null;
  function detectSave() {
    const o = jget(K.opts);
    return !!(o && o.started) || !!jget(K.stats) || !!jget(K.story) || !!jget(K.world);
  }
  function refreshTitleMenu() {
    state.hasSave = detectSave();
    const cont = $('btn-continue'), nw = $('btn-newgame'), solo = $('btn-newgame-solo');
    if (cont) cont.hidden = !state.hasSave;
    if (nw) nw.hidden = !state.hasSave;
    if (solo) solo.hidden = state.hasSave;
    const info = $('title-saveinfo');
    if (info) info.innerHTML = state.hasSave
      ? ('저장된 기록 · <b>캡 ' + fmt(player.coins) + '</b> · 친구 <b>' + state.party.roster.length + '</b>마리 · 중계기 <b>' + litCount() + '</b> · 스테이지 <b>' + (state.story.stage >= 5 ? '클리어' : state.story.stage) + '</b>')
      : '저장된 기록이 없다 — 새 게임으로 시작';
  }
  function openConfirm(title, msg, onOk, okLabel) {
    confirmCb = onOk || null;
    $('confirm-title').textContent = title;
    $('confirm-msg').textContent = msg;
    $('confirm-ok').textContent = okLabel || '처음부터 시작';
    $('confirm-modal').hidden = false;
    state.confirmOpen = true;
  }
  function closeConfirm() {
    state.confirmOpen = false;
    $('confirm-modal').hidden = true;
    confirmCb = null;
  }
  function acceptConfirm() {
    const cb = confirmCb; closeConfirm();
    if (cb) cb();
  }
  function requestNewGame() {
    openConfirm('새 게임(초기화)', '현재 기록(Lv·거점·친구·장비·테이프)이 모두 초기화되고 처음부터 시작됩니다.', resetGame);
  }
  function onNewGameClick() {
    if (state.hasSave) requestNewGame();
    else startFromTitle();
  }
  function resetGame() {
    // 「새 게임」: ev3_* (및 남은 ev2_*)를 전부 지우고 프롤로그부터 다시 시작
    const keys = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.indexOf('ev3_') === 0 || k.indexOf('ev2_') === 0)) keys.push(k);
      }
    } catch (e) { }
    Object.values(K).forEach(k => { if (keys.indexOf(k) < 0) keys.push(k); });
    keys.forEach(lsDel);
    lsSet(K.opts, JSON.stringify({ muted: EVA.isMuted(), started: false }));
    try { sessionStorage.setItem('ev4_autostart', '1'); } catch (e) { }
    state.started = false;
    location.reload();
  }

  // ------------------------------------------------------------------ v5.1: 저장 코드 내보내기 / 불러오기
  // 피클 미니앱 ↔ 폰 브라우저(GitHub Pages)처럼 origin이 다른 기기 사이에서 세이브를 옮기거나 백업한다.
  // JSON → UTF-8 base64 텍스트 코드. prompt()/alert() 없이 인페이지 모달로만 동작.
  const SAVE_CODE_PREFIX = 'ASH1294.';
  function b64EncUtf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = ''; const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(bin);
  }
  function b64DecUtf8(b64) {
    const bin = atob(b64); const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function collectSaveKeys() {
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.indexOf('ev3_') === 0 || k.indexOf('ev2_') === 0)) out[k] = localStorage.getItem(k);
      }
    } catch (e) { }
    Object.values(K).forEach(k => { if (out[k] == null) { const v = lsGet(k); if (v != null) out[k] = v; } });
    return out;
  }
  function exportSaveCode() {
    flushSaves();
    const keys = collectSaveKeys();
    const json = JSON.stringify({ g: 'ashfall-1294', v: 51, t: Date.now(), keys: keys });
    return SAVE_CODE_PREFIX + b64EncUtf8(json);
  }
  function parseSaveCode(code) {
    if (code == null || !String(code).trim()) return { ok: false, err: '저장 코드가 비어 있다.' };
    let s = String(code).trim().replace(/\s+/g, '');
    if (s.indexOf(SAVE_CODE_PREFIX) === 0) s = s.slice(SAVE_CODE_PREFIX.length);
    if (!s) return { ok: false, err: '저장 코드가 비어 있다.' };
    let obj = null;
    try { obj = JSON.parse(b64DecUtf8(s)); } catch (e) { return { ok: false, err: '저장 코드를 읽을 수 없다. 코드가 잘리거나 바뀌지 않았는지 확인해라.' }; }
    if (!obj || obj.g !== 'ashfall-1294' || !obj.keys || typeof obj.keys !== 'object') return { ok: false, err: '재의 주파수 저장 코드가 아니다.' };
    const keys = {}; let n = 0, bytes = 0, bad = 0;
    for (const k in obj.keys) {
      if (!/^ev[23]_/.test(k)) continue;
      const v = obj.keys[k];
      if (typeof v !== 'string' || v.length > 4000000) { bad++; continue; }
      keys[k] = v; n++; bytes += v.length;
    }
    if (!n) return { ok: false, err: '저장 코드에 옮길 기록이 없다.' };
    return { ok: true, prefix: SAVE_CODE_PREFIX, keys: keys, n: n, bytes: bytes, bad: bad, savedAt: +obj.t || 0, info: summarizeSaveKeys(keys) };
  }
  function summarizeSaveKeys(keys) {
    const out = { coins: 0, roster: 0, evoMax: 1, maxDist: 0, stage: 0, fused: 0, shrines: 0, tapes: 0 };
    try { const st = JSON.parse(keys.ev3_stats || 'null'); if (st) out.coins = Math.round(+st.coins || 0); } catch (e) { }
    try {
      const p = JSON.parse(keys.ev3_party || 'null');
      if (p && Array.isArray(p.roster)) {
        out.roster = p.roster.length;
        for (const r of p.roster) { const ev = clamp((r && r.ev) | 0, 1, 3) || 1; if (ev > out.evoMax) out.evoMax = ev; }
      }
    } catch (e) { }
    try { const w = JSON.parse(keys.ev3_world || 'null'); if (w) { out.maxDist = Math.round(+w.maxDist || 0); out.fused = w.fused | 0; } } catch (e) { }
    try { const s = JSON.parse(keys.ev3_story || 'null'); if (s) out.stage = s.stage | 0; } catch (e) { }
    try { const t = JSON.parse(keys.ev3_tapes || 'null'); if (t && Array.isArray(t.own)) out.tapes = t.own.length; } catch (e) { }
    try { const c = JSON.parse(keys.ev3_chunks || 'null'); if (c && Array.isArray(c.lit)) out.shrines = c.lit.length; } catch (e) { }
    return out;
  }
  function saveSummaryText(info) {
    if (!info) return '';
    return '캡 ' + fmt(info.coins) + ' · 친구 ' + info.roster + '마리 · 진화 ' + (V5.EVO_ROMAN[info.evoMax] || 'I') + ' · 최대 ' + info.maxDist + 'm · 중계기 ' + info.shrines + ' · 테이프 ' + info.tapes + ' · 융합 ' + info.fused + '회';
  }
  function openSaveModal(mode) {
    if (!state.started) return;
    closeMenu();
    state.saveOpen = true; state.saveMode = mode === 'import' ? 'import' : 'export';
    $('save-modal').hidden = false;
    const ta = $('save-code'), title = $('save-title'), desc = $('save-desc'), msg = $('save-msg');
    msg.textContent = ''; msg.className = '';
    if (state.saveMode === 'export') {
      const code = exportSaveCode();
      ta.value = code; ta.readOnly = true;
      title.textContent = '저장 내보내기 (복사)';
      desc.textContent = '아래 코드를 복사해 폰 브라우저(깃허브 페이지)나 다른 기기의 「저장 불러오기」에 붙여넣으면 그대로 이어서 할 수 있다. 기록을 지우기 전에 백업으로도 남겨 둘 수 있다.';
      $('save-copy').hidden = false; $('save-load').hidden = true;
      let info = null; try { info = summarizeSaveKeys(collectSaveKeys()); } catch (e) { }
      msg.textContent = '기록: ' + saveSummaryText(info) + ' · ' + Math.ceil(code.length / 1024) + 'KB (' + code.length + '자)';
    } else {
      ta.value = ''; ta.readOnly = false;
      title.textContent = '저장 불러오기';
      desc.textContent = '다른 기기(피클 미니앱 · 폰 브라우저)에서 「저장 내보내기」로 복사한 저장 코드를 아래에 붙여넣고 불러오기를 누르세요. 현재 기록은 저장 코드의 기록으로 덮어쓴다.';
      $('save-copy').hidden = true; $('save-load').hidden = false;
      setTimeout(function () { try { ta.focus(); } catch (e) { } }, 60);
    }
    EVA.sfx.pop();
  }
  function closeSaveModal() {
    if (!state.saveOpen) return;
    state.saveOpen = false; $('save-modal').hidden = true;
  }
  async function copySaveCode() {
    const ta = $('save-code'), msg = $('save-msg'); if (!ta) return false;
    const code = ta.value; if (!code) return false;
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(code); ok = true; }
    } catch (e) { ok = false; }
    if (!ok) {
      try { ta.focus(); ta.select(); if (ta.setSelectionRange) ta.setSelectionRange(0, code.length); ok = !!document.execCommand('copy'); } catch (e) { ok = false; }
    }
    if (ok) {
      msg.textContent = '복사됨 ✓ — 이제 폰 브라우저의 「기록/설정 > 저장 불러오기」에 붙여넣어라.';
      msg.className = 'ok'; EVA.sfx.pop();
    } else {
      try { ta.focus(); ta.select(); } catch (e) { }
      msg.textContent = '자동 복사가 막혔다 — 코드를 길게 눌러 전체 선택한 뒤 복사해라.';
      msg.className = 'err'; EVA.sfx.deny();
    }
    return ok;
  }
  function applyParsedSave(res) {
    const when = res.savedAt ? (' · ' + new Date(res.savedAt).toLocaleString('ko-KR')) : '';
    openConfirm('저장 불러오기',
      '현재 기록을 덮어쓰고 저장 코드의 기록으로 이어서 시작한다.\n\n저장 코드: ' + saveSummaryText(res.info) + ' · ' + res.n + '개 항목' + when,
      function () {
        const old = [];
        try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && (k.indexOf('ev3_') === 0 || k.indexOf('ev2_') === 0)) old.push(k); } } catch (e) { }
        old.forEach(lsDel);
        for (const k in res.keys) lsSet(k, res.keys[k]);
        const o = jget(K.opts) || {}; o.started = true; lsSet(K.opts, JSON.stringify(o));
        try { sessionStorage.setItem('ev4_autostart', '1'); } catch (e) { }
        location.reload();
      }, '불러오기');
  }
  function submitImportCode() {
    const ta = $('save-code'), msg = $('save-msg');
    const res = parseSaveCode(ta.value);
    if (!res.ok) { msg.textContent = res.err; msg.className = 'err'; EVA.sfx.deny(); return false; }
    msg.textContent = ''; msg.className = '';
    applyParsedSave(res);
    return true;
  }
  function verifySaveCode(code) {
    const r = parseSaveCode(code);
    return r.ok ? { ok: true, n: r.n, bytes: r.bytes, info: r.info, savedAt: r.savedAt } : { ok: false, err: r.err };
  }
  function importSaveCode(code) {
    const r = parseSaveCode(code);
    if (r.ok) applyParsedSave(r);
    return r.ok;
  }

  // ------------------------------------------------------------------ v5: 메뉴 허브 드로어
  function openMenu(tab) {
    if (!state.started) return;
    state.v5.menuOpen = true; $('menu-overlay').hidden = false;
    if (tab) state.v5.menuTab = tab;
    renderMenu();
    EVA.sfx.pop();
  }
  function closeMenu() { if (!state.v5.menuOpen) return; state.v5.menuOpen = false; $('menu-overlay').hidden = true; }
  function setMenuTab(tab) {
    state.v5.menuTab = tab;
    document.querySelectorAll('#menu-tabs .v4-tab').forEach(b => b.classList.toggle('on', b.dataset.mtab === tab));
    document.querySelectorAll('#menu-body .menu-pane').forEach(p => { p.hidden = p.dataset.mpane !== tab; });
    renderMenu();
    EVA.sfx.pop();
  }
  function renderMenu() {
    const tab = state.v5.menuTab || 'base';
    document.querySelectorAll('#menu-tabs .v4-tab').forEach(b => b.classList.toggle('on', b.dataset.mtab === tab));
    document.querySelectorAll('#menu-body .menu-pane').forEach(p => { p.hidden = p.dataset.mpane !== tab; });
    let facAff = 0; for (const f of FACILITIES) { const c = facCost(f.id); if (c && facCanPay(c)) facAff++; }
    const bi = $('menu-base-info');
    if (bi) bi.innerHTML =
      '<div class="mi-row"><span>기지 시설 총합</span><span>Lv.' + totalFacLv() + '</span></div>' +
      '<div class="mi-row"><span>무선탑(편대 해금)</span><span>Lv.' + facLv('antenna') + '</span></div>' +
      '<div class="mi-row"><span>건설 가능 시설</span><span>' + facAff + '개</span></div>' +
      '<div class="mi-row"><span>편대 칸</span><span>' + maxPartyUnlocked() + ' / ' + V5.PARTY_MAX + '</span></div>';
    const dsub = $('menu-dispatch-sub');
    if (dsub) { const ready = state.dispatch.items.filter(it => Date.now() >= it.endAt).length; dsub.textContent = state.dispatch.items.length ? ('진행 ' + state.dispatch.items.length + '건 · 수령 가능 ' + ready + '건') : '보관소의 친구를 보내 보상 받기'; }
    const bsub = $('menu-bounty-sub');
    if (bsub) { let cl = 0; for (const b of state.bounties) if (getProg(b) >= b.need) cl++; bsub.textContent = '의뢰 ' + state.bounties.length + '건 · 수령 가능 ' + cl + '건'; }
    const hsub = $('menu-hunt-sub');
    if (hsub) hsub.textContent = '수배 보스 ' + Object.keys(state.bountyBoss).length + '/' + BOSSES.length + ' · 도전과제 보상 ' + achClaimableCount() + '건';
    const ci = $('menu-craft-info');
    if (ci) ci.innerHTML =
      '<div class="mi-row"><span>보유 고철 · 배터리 · 코어</span><span>' + player.scrap + ' · ' + player.batt + ' · ' + player.core + '</span></div>' +
      '<div class="mi-row"><span>무기 Lv · 체력</span><span>Lv.' + player.sword + ' · ♥' + player.baseHp + '</span></div>' +
      '<div class="mi-row"><span>보유 장비</span><span>' + player.inv.length + ' / 24</span></div>';
    const si = $('menu-sys-info');
    if (si) si.innerHTML =
      '<div class="mi-row"><span>최대 탐험 거리</span><span>' + Math.round(state.maxDist) + 'm</span></div>' +
      '<div class="mi-row"><span>중계기 · 회수 테이프</span><span>' + litCount() + ' · ' + tapeCount() + ' / ' + TAPES.length + '</span></div>' +
      '<div class="mi-row"><span>융합 누적</span><span>' + state.fused + '회</span></div>' +
      '<div class="mi-row"><span>스테이지</span><span>' + (state.story.stage >= 5 ? '클리어' : state.story.stage) + '</span></div>';
  }

  function bindMapControls() {
    const cv = mapCanvas;
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      cv.setPointerCapture(e.pointerId);
      mapPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mapPointers.size === 2) {
        const pts = Array.from(mapPointers.values());
        pinchStart = { d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom: state.mapView.zoom };
      } else {
        mapDragging.on = true; mapDragging.lastX = e.clientX; mapDragging.lastY = e.clientY; mapDragging.moved = 0;
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!mapPointers.has(e.pointerId)) return;
      e.preventDefault();
      const prev = mapPointers.get(e.pointerId);
      mapPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mapPointers.size === 2 && pinchStart) {
        const pts = Array.from(mapPointers.values());
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const ratio = d / (pinchStart.d || 1);
        const nz = clamp(pinchStart.zoom + Math.round(Math.log2(ratio) * 2), 0, ZOOMS.length - 1);
        if (nz !== state.mapView.zoom) { state.mapView.zoom = nz; renderBigMap(); }
        return;
      }
      if (!mapDragging.on) return;
      const rect = cv.getBoundingClientRect();
      const sc = 576 / rect.width;
      const dx = (e.clientX - mapDragging.lastX) * sc, dy = (e.clientY - mapDragging.lastY) * sc;
      mapDragging.lastX = e.clientX; mapDragging.lastY = e.clientY;
      mapDragging.moved += Math.abs(dx) + Math.abs(dy);
      const z = ZOOMS[state.mapView.zoom];
      state.mapView.cx -= dx / z; state.mapView.cy -= dy / z;
      renderBigMap();
    });
    const endPoint = (e) => {
      mapPointers.delete(e.pointerId);
      if (mapPointers.size < 2) pinchStart = null;
      if (mapPointers.size === 0) mapDragging.on = false;
    };
    cv.addEventListener('pointerup', endPoint);
    cv.addEventListener('pointercancel', endPoint);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); mapZoom(e.deltaY > 0 ? 1 : -1); }, { passive: false });
    $('map-zoom-in').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); mapZoom(-1); });
    $('map-zoom-out').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); mapZoom(1); });
    $('map-locate').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); mapCenterPlayer(); EVA.sfx.pop(); });
    $('map-home').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); teleportHome(); });
    $('map-story').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeMap(); openStory(); });
    $('map-reset').addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const btn = $('map-reset');
      if (resetArm && Date.now() - resetArm < 3200) { requestNewGame(); return; }
      resetArm = Date.now();
      btn.classList.add('armed');
      clearTimeout(resetT);
      resetT = setTimeout(() => { resetArm = 0; btn.classList.remove('armed'); }, 3200);
    });
  }

  function bindUI() {
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 200));

    // v5.1: 첫 터치/키 입력에서 AudioContext 해제 (iPhone Safari 자동재생 정책 대응)
    const unlockAudio = () => { try { EVA.init(); EVA.resume(); } catch (e) { } };
    window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
    window.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });
    window.addEventListener('keydown', unlockAudio, { capture: true });
    // 데스크톱(마우스)이면 놀고 있는 조이스틱을 숨긴다. 터치가 들어오면 다시 표시.
    try { if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) document.body.classList.add('desk'); } catch (e) { }
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { document.body.classList.remove('desk'); document.body.classList.remove('kb'); } }, true);

    joyZone.addEventListener('pointerdown', joyDown);
    joyZone.addEventListener('pointermove', joyMove);
    joyZone.addEventListener('pointerup', joyUp);
    joyZone.addEventListener('pointercancel', joyUp);

    $('title').addEventListener('pointerdown', (e) => { e.stopPropagation(); });
    $('btn-continue').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); startFromTitle(); });
    $('btn-newgame').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); onNewGameClick(); });
    $('btn-newgame-solo').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); startFromTitle(); });

    bindHold($('btn-attack'), doAction);
    bindHold($('btn-dash'), tryDash);
    bindHold($('btn-catch'), throwOrb);

    $('btn-sound').addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      EVA.init(); EVA.resume();
      EVA.setMuted(!EVA.isMuted());
      setSoundIcon(); saveOpts();
    });
    $('btn-sound').addEventListener('click', (e) => { e.preventDefault(); });

    $('btn-story').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeMenu(); openStory(); });
    $('btn-kit').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeMenu(); if (state.forgeOpen) closeForge(); else openForge('field'); });
    $('forge-close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeForge(); });
    $('forge-overlay').addEventListener('pointerdown', (e) => { if (e.target === $('forge-overlay')) closeForge(); });
    $('town-close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeTownVendor(); });
    $('town-overlay').addEventListener('pointerdown', (e) => { if (e.target === $('town-overlay')) closeTownVendor(); });
    $('orb-num').parentElement.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cycleOrbTier(); });
    $('story-close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeStory(); });
    $('story-overlay').addEventListener('pointerdown', (e) => { if (e.target === $('story-overlay')) closeStory(); });

    $('minimap-box').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); toggleMap(); });
    $('map-close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeMap(); });
    $('map-overlay').addEventListener('pointerdown', (e) => { if (e.target === $('map-overlay')) closeMap(); });

    $('btn-party').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeMenu(); if (state.partyOpen) closeParty(); else { closeMap(); closeBounty(); openParty(); } });
    $('party-close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeParty(); });
    $('party-overlay').addEventListener('pointerdown', (e) => { if (e.target === $('party-overlay')) closeParty(); });

    $('btn-bounty').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeMenu(); if (state.bountyOpen) closeBounty(); else { closeMap(); closeParty(); openBounty(); } });
    $('bounty-close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeBounty(); });
    document.addEventListener('pointerdown', (e) => {
      if (!state.bountyOpen) return;
      const pop = $('bounty-pop'), btn = $('btn-bounty');
      if (pop.contains(e.target) || btn.contains(e.target)) return;
      closeBounty();
    });

    $('shop').addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const b = e.target.closest('.shop-btn'); if (b) buy(b.dataset.buy);
    });

    // ---- v4 overlays: 기지 / 파견 / 수배 / 기록 탭 / 새 게임 확인 모달
    $('btn-base').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeMenu(); if (state.baseOpen) closeBase(); else openBase(); });
    $('base-close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeBase(); });
    $('base-overlay').addEventListener('pointerdown', (e) => { if (e.target === $('base-overlay')) closeBase(); });
    $('btn-dispatch').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeMenu(); if (state.dispatchOpen) closeDispatch(); else openDispatch(); });
    $('dispatch-close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeDispatch(); });
    $('dispatch-overlay').addEventListener('pointerdown', (e) => { if (e.target === $('dispatch-overlay')) closeDispatch(); });
    $('btn-hunt').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeMenu(); if (state.huntOpen) closeHunt(); else openHunt(); });
    // ---- v5 menu hub · party hub tabs · overdrive
    onTap($('btn-menu'), () => { if (state.v5.menuOpen) closeMenu(); else openMenu(); });
    onTap($('menu-close'), closeMenu);
    $('menu-overlay').addEventListener('pointerdown', (e) => { if (e.target === $('menu-overlay')) closeMenu(); });
    document.querySelectorAll('#menu-tabs .v4-tab').forEach(b => onTap(b, () => setMenuTab(b.dataset.mtab)));
    onTap($('btn-party-dex'), () => { closeMenu(); openParty('storage'); });
    onTap($('menu-newgame'), () => { closeMenu(); requestNewGame(); });
    // v5.1: 저장 코드 내보내기 / 불러오기
    onTap($('btn-save-export'), () => openSaveModal('export'));
    onTap($('btn-save-import'), () => openSaveModal('import'));
    onTap($('save-close'), closeSaveModal);
    onTap($('save-done'), closeSaveModal);
    $('save-modal').addEventListener('pointerdown', (e) => { if (e.target === $('save-modal')) closeSaveModal(); });
    $('save-copy').addEventListener('click', (e) => { e.preventDefault(); copySaveCode(); });
    onTap($('save-load'), submitImportCode);
    onTap($('btn-res'), () => triggerOverdrive());
    onTap($('btn-autoparty'), () => autoParty());
    document.querySelectorAll('#party-tabs .pt-tab').forEach(b => onTap(b, () => setPartyTab(b.dataset.ptab)));
    onTap($('fu-a'), () => { state.v5.fuPick = 'A'; EVA.sfx.pop(); renderFusionPane(); });
    onTap($('fu-b'), () => { state.v5.fuPick = 'B'; EVA.sfx.pop(); renderFusionPane(); });
    onTap($('fu-clear'), () => { state.v5.fuA = null; state.v5.fuB = null; state.v5.fuPick = null; EVA.sfx.pop(); renderFusionPane(); });
    onTap($('btn-sound'), () => { renderMenu(); });
    $('hunt-close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeHunt(); });
    $('hunt-overlay').addEventListener('pointerdown', (e) => { if (e.target === $('hunt-overlay')) closeHunt(); });
    document.querySelectorAll('#hunt-tabs .v4-tab').forEach(b => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); state.huntTab = b.dataset.tab; renderHunt(); EVA.sfx.pop(); }));
    document.querySelectorAll('#story-tabs .st-tab').forEach(b => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); state.storyTab = b.dataset.tab; renderStory(); EVA.sfx.pop(); }));
    $('forge-newgame').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); requestNewGame(); });
    $('confirm-cancel').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeConfirm(); });
    $('confirm-ok').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); acceptConfirm(); });
    $('confirm-modal').addEventListener('pointerdown', (e) => { if (e.target === $('confirm-modal')) closeConfirm(); });
    // codex detail modal (v4.1)
    $('codex-close').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeCodex(); });
    $('codex-prev').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); codexStep(-1); });
    $('codex-next').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); codexStep(1); });
    $('codex-overlay').addEventListener('pointerdown', (e) => { if (e.target === $('codex-overlay')) closeCodex(); });

    // dialogue tap-to-advance + skip
    $('dialog').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!$('dlg-choices').hidden) return; // waiting for a choice
      nextDialogLine();
    });
    $('dlg-skip').addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (dlg.active) closeDialog(true);
    });
    $('ending-continue').addEventListener('pointerdown', (e) => { e.preventDefault(); hideEndingCard(); });

    window.addEventListener('keydown', (e) => {
      const k = (e.key || '').toLowerCase();
      const tgt = e.target;
      if (state.saveOpen) { if (k === 'escape') { e.preventDefault(); closeSaveModal(); } return; }
      if (tgt && (tgt.tagName === 'TEXTAREA' || tgt.tagName === 'INPUT')) return;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'spacebar'].indexOf(k) >= 0) e.preventDefault();
      if (state.confirmOpen) { if (k === 'escape') closeConfirm(); return; }
      if (state.codexOpen) { if (k === 'escape') closeCodex(); else if (k === 'arrowleft') codexStep(-1); else if (k === 'arrowright') codexStep(1); return; }
      if (!state.started) { if (k === 'enter' || k === ' ') { if (state.hasSave) startFromTitle(); else startFromTitle(); } return; }
      if (dlg.active) {
        if (k === 'escape') { if (dlg.active) closeDialog(true); return; }
        if ($('dlg-choices').hidden && (k === ' ' || k === 'enter' || k === 'e' || k === 'z')) nextDialogLine();
        return;
      }
      if (state.endingOpen) { if (k === ' ' || k === 'enter' || k === 'escape') hideEndingCard(); return; }
      if (k === 'escape') { closeMap(); closeParty(); closeShop(); closeStory(); closeBounty(); closeForge(); closeTownVendor(); closeBase(); closeDispatch(); closeHunt(); closeMenu(); return; }
      if (state.v5.menuOpen) return;
      if (state.baseOpen) { if (k === 'escape') closeBase(); return; }
      if (state.dispatchOpen) { if (k === 'escape') closeDispatch(); return; }
      if (state.huntOpen) { if (k === 'escape') closeHunt(); return; }
      if (state.forgeOpen) { if (k === 'escape' || k === 'e' || k === 'k') closeForge(); return; }
      if (state.townOpen) { if (k === 'escape') closeTownVendor(); return; }
      if (k === 'r') { if (state.forgeOpen) closeForge(); else openForge('field'); return; }
      if (state.mapOpen) { if (k === 'm') toggleMap(); if (k === 'p') closeMap(); if (k === 'b') openStory(); return; }
      if (state.partyOpen) { if (k === 'p' || k === 'escape') closeParty(); return; }
      if (state.storyOpen) { if (k === 'escape' || k === 'b') closeStory(); return; }
      if (state.bountyOpen) { if (k === 'escape' || k === 'b') closeBounty(); return; }
      document.body.classList.add('kb');
      if (e.repeat) { input.keys[k] = true; return; }
      input.keys[k] = true;
      if (k === ' ' || k === 'j' || k === 'e' || k === 'z') doAction();
      if (k === 'shift' || k === 'k' || k === 'x') tryDash();
      if (k === 'q' || k === 'c' || k === 'f') throwOrb();
      if (k === 'g') triggerOverdrive();
      if (k === 'm') toggleMap();
      if (k === 'p') { closeMenu(); if (state.partyOpen) closeParty(); else openParty(); }
      if (k === 'b') { if (state.bountyOpen) closeBounty(); else openBounty(); }
      if (k === 'l') openStory();
      if (k === 'h') teleportHome();
    });
    window.addEventListener('keyup', (e) => { input.keys[(e.key || '').toLowerCase()] = false; });
    window.addEventListener('blur', () => { input.keys = {}; input.jx = 0; input.jy = 0; });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { flushSaves(); if (EVA.ctx && EVA.ctx.state === 'running') { try { EVA.ctx.suspend(); } catch (err) { } } }
      else if (state.started) { EVA.resume(); }
    });
    window.addEventListener('pagehide', flushSaves);
    window.addEventListener('beforeunload', flushSaves);
  }

  // ------------------------------------------------------------------ main loop
  let lastNow = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!lastNow) lastNow = now;
    let dt = (now - lastNow) / 1000; lastNow = now;
    if (dt > 0.1) dt = 0.1;
    state.realT = now / 1000;
    if (state.hitstop > 0) state.hitstop -= dt;
    else {
      acc += dt; let steps = 0;
      while (acc >= STEP && steps < 4) { update(STEP); acc -= STEP; steps++; }
      if (acc > STEP) acc = 0;
    }
    render(state.realT);
    updateHUD(false);
  }

  // ------------------------------------------------------------------ boot
  loadAll();
  if (state._muted) EVA.setMuted(true);
  positionIdleJoy();
  setupHUD();
  updateStreaming();
  initRuntime();
  bindUI();
  bindMapControls();
  resize();
  updateHUD(true);
  refreshTitleMenu();

  // 참고: 저장 데이터가 있어도 타이틀 화면에서 「이어하기 / 새 게임」을 고른다.
  // 「새 게임」으로 초기화한 직후에만(sessionStorage flag) 바로 프롤로그를 시작한다.
  let autoStartNew = false;
  try { autoStartNew = sessionStorage.getItem('ev4_autostart') === '1'; if (autoStartNew) sessionStorage.removeItem('ev4_autostart'); } catch (e) { }
  if (autoStartNew) {
    startFromTitle();
  } else {
    document.body.classList.add('title-mode');
  }
  positionIdleJoy();

  // debugging / test hooks
  window.__EV = {
    state: state, player: player, cam: cam, EVS: EVS, EVW: EVW, EVW_GET: EVW,
    start: startFromTitle, action: doAction, dash: tryDash, throwOrb: throwOrb, buy: buy,
    openParty: openParty, closeParty: closeParty, openMap: openMap, closeMap: closeMap, renderBigMap: renderBigMap,
    openStory: openStory, closeStory: closeStory, openBounty: openBounty, closeBounty: closeBounty,
    renderPartyOverlay: renderPartyOverlay, renderBountyPop: renderBountyPop, renderStory: renderStory,
    teleport: function (tx, ty) {
      player.x = tx * T + 8; player.y = ty * T + 11; resetTrail(player.x, player.y);
      followers.forEach((f, i) => { f.x = player.x; f.y = player.y + 15 + i * 12; });
      cam.x = player.x; cam.y = player.y; player.lastTx = -1;
      state.pcxInit = false; updateStreaming();
    },
    teleportPx: function (x, y) {
      player.x = x; player.y = y; resetTrail(player.x, player.y);
      followers.forEach((f, i) => { f.x = player.x; f.y = player.y + 15 + i * 12; });
      cam.x = player.x; cam.y = player.y; player.lastTx = -1;
      state.pcxInit = false; updateStreaming();
    },
    teleportHome: teleportHome,
    setTime: function (t0) { state.timeOfDay = t0; },
    addExp: addExp, levelOf: levelOf, litCount: litCount,
    give: function (o) {
      if (o.coins != null) player.coins = o.coins; if (o.orbs != null) player.orbs = o.orbs; if (o.sword != null) player.sword = o.sword;
      if (o.scrap != null) player.scrap = o.scrap; if (o.batt != null) player.batt = o.batt; if (o.core != null) player.core = o.core;
      if (o.orbs2 != null) player.orbs2 = o.orbs2; if (o.orbs3 != null) player.orbs3 = o.orbs3; if (o.medkits != null) player.medkits = o.medkits;
      if (o.maxHp != null) { player.baseHp = o.maxHp; applyGearHp(); player.hp = player.maxHp; }
      saveStats(); updateHUD(true);
    },
    gearStats: gearStats, makeGear: makeGear, addGear: function (g) { const ng = normGear(g); addGearToInv(ng); saveStats(); renderForge(); updateHUD(true); return ng; },
    equipFromInv: equipFromInv, unequipSlot: unequipSlot, dismantleInv: dismantleInv,
    openForge: openForge, closeForge: closeForge, craft: craft, upgradeStat: upgradeStat, useMedkit: useMedkit,
    openTownVendor: openTownVendor, closeTownVendor: closeTownVendor, buyTownItem: buyTownItem, shopStock: shopStock,
    warpToTown: warpToTown, discoverTown: discoverTown, renderTownChips: renderTownChips,
    townAtChunk: EVW.townAtChunk, zoneInfo: EVW.zoneInfo, zoneAtWorld: zoneAtWorld, zoneMult: EVW.zoneMult,
    cycleOrbTier: cycleOrbTier, orbCount: orbCount,
    checkTownHere: checkTownHere, checkZoneProgress: checkZoneProgress,
    logTownRadio: logTownRadio,
    talkRole: function (role) { const n = state.npcs.find(x => x.role === role); if (!n) return false; talkNpc(n); return true; },
    startBunkerAt: function (cx, cy) { const ch = EVW.chunk(cx, cy); if (ch.bunker) startBunkerEnc(ch, ch.bunker.obj); return !!ch.bunker; },
    startTowerAt: function (cx, cy) { const ch = EVW.chunk(cx, cy); if (ch.tower) startTowerEnc(ch, ch.tower.obj); return !!ch.tower; },
    startFactoryAt: function (cx, cy) { const ch = EVW.chunk(cx, cy); if (ch.factory) startFactoryEnc(ch, ch.factory.obj); return !!ch.factory; },
    findTown: function (cx0, cy0, maxR) {
      let best = null, bd = 1e9;
      for (let cy = cy0 - maxR; cy <= cy0 + maxR; cy++) for (let cx = cx0 - maxR; cx <= cx0 + maxR; cx++) {
        const tw = EVW.townAtChunk(cx, cy); if (!tw) continue;
        const dd = Math.hypot(cx - cx0, cy - cy0); if (dd < bd) { bd = dd; best = tw; }
      }
      return best;
    },
    discoverCount: discoveredTownCount,
    litShrineAt: function (cx, cy) { const ch = EVW.chunk(cx, cy); if (ch.shrine) lightShrine(ch.shrine); return !!ch.shrine; },
    forceRift: function () { state.riftNext = 0; },
    spawnRiftAt: function (cx, cy, elIdx) {
      const ch = EVW.chunk(cx, cy);
      const k = cx + ',' + cy;
      state.rifts[k] = { cx: cx, cy: cy, el: elIdx | 0, seed: (Math.random() * 0x7fffffff) | 0, lvl: Math.max(2, EVW.chunkLevel(cx, cy) + 2), st: 'portal' };
      EVW.addPortal(ch);
      return ch.portal;
    },
    startRiftBossAt: function (cx, cy) { const ch = EVW.chunk(cx, cy); const rf = state.rifts[cx + ',' + cy]; if (rf && ch.portal) startRiftBoss(rf, ch); return !!rf; },
    spawnWild: function (sp, dx, dy) { const w = makeWild({ proc: false, sp: sp, seed: 0, elIdx: 0, rar: 0, tx: 0, ty: 0 }, 1, state.pcx + ',' + state.pcy); w.x = player.x + (dx || 30); w.y = player.y + (dy || 0); w.homeX = w.x; w.homeY = w.y; w.wx = w.x; w.wy = w.y; state.wilds.push(w); return w; },
    spawnProcWild: function (seed, elIdx, rar, dx, dy) { const w = makeWild({ proc: true, sp: -1, seed: seed, elIdx: elIdx, rar: rar, tx: 0, ty: 0 }, 5, state.pcx + ',' + state.pcy); w.x = player.x + (dx || 30); w.y = player.y + (dy || 0); w.homeX = w.x; w.homeY = w.y; w.wx = w.x; w.wy = w.y; state.wilds.push(w); return w; },
    wildById: wildById,
    safeAt: safeTownAt, isSafe: isSafePos, SAFE_R: TOWN_SAFE_R,
    hurtPlayer: hurtPlayer, spawnProjectile: spawnProjectile,
    spawnBoss: function (dx, dy) {
      const b = makeBoss({ seed: 1234567, elIdx: 0, rar: 2, lvl: 5, mini: true, chunkKey: state.pcx + ',' + state.pcy, x: player.x + (dx || 30), y: player.y + (dy || 0) });
      b.homeX = b.x; b.homeY = b.y; state.wilds.push(b); return b;
    },
    hurtWild: function (w, dmg, el) { applyWildDamage(w, dmg, el || null, 'test'); },
    catchInstant: function (w) { catchCreature(w, w.x, w.y); },
    addProcFriend: function (seed, elIdx, rar) { hatchEgg({ seed: seed, elIdx: elIdx, rar: rar }); },
    addCoreFriend: function (sp, lvl) { const seq = state.party.seq++; const e = v5norm({ u: 'k' + seq.toString(36), s: sp, x: expForLevel(lvl || 1), ev: 1, st: 1, h: null }); state.party.roster.push(e); if (state.party.active.length < maxPartyUnlocked()) state.party.active.push(e.u); registerDex('core', { sp: sp }); saveParty(); syncFollowers(); updateHUD(true); return e; },
    fuse: doFuse,
    nextDialog: nextDialogLine, dlgState: dlg, closeDialog: closeDialog,
    hideEndingCard: hideEndingCard, showEndingCard: showEndingCard,
    claimBounty: claimBounty,
    checkEchoes: checkEchoes,
    // ---- v4 test / debug hooks ----
    checkAchievements: checkAchievements,
    nightAmount: nightAmount,
    envDef: envDef,
    FACILITIES: FACILITIES, MISSIONS: MISSIONS, BOSSES: BOSSES, TAPES: TAPES, ACHS: ACHS,
    facLv: facLv, facCost: facCost, totalFacLv: totalFacLv, upgradeFacility: upgradeFacility,
    openBase: openBase, closeBase: closeBase, renderBase: renderBase,
    openDispatch: openDispatch, closeDispatch: closeDispatch, renderDispatch: renderDispatch, startDispatch: startDispatch, claimDispatch: claimDispatch,
    openHunt: openHunt, closeHunt: closeHunt, renderHunt: renderHunt, trackBoss: trackBoss, resolveBossChunk: resolveBossChunk,
    openCodex: openCodex, closeCodex: closeCodex, codexStep: codexStep, renderCodex: renderCodex, openCodexForRoster: openCodexForRoster,
    namedBosses: function () { return state.wilds.filter(w => w.nb).map(w => ({ id: w.nb, ko: w.ko, hp: w.hp, maxHp: w.maxHp, x: w.x, y: w.y })); },
    teleportChunk: function (cx, cy) {
      player.x = cx * CPX + 8 * T + 8; player.y = cy * CPX + 8 * T + 11; resetTrail(player.x, player.y);
      followers.forEach((f, i) => { f.x = player.x; f.y = player.y + 15 + i * 12; });
      cam.x = player.x; cam.y = player.y; player.lastTx = -1;
      state.pcxInit = false; updateStreaming();
    },
    grantTape: grantTape, tapeCount: tapeCount, truths: truths, isTrueReady: isTrueReady, addFaction: addFaction,
    saveTapes: saveTapes, saveBase: saveBase, saveDispatch: saveDispatch, saveAch: saveAch, saveBountyBoss: saveBountyBoss, saveParty: saveParty, saveStats: saveStats,
    enhanceGear: enhanceGear, rerollGear: rerollGear, setBonus: setBonus, refineCost: refineCost,
    claimAch: claimAch, triggerEnv: triggerEnv, envActive: envActive, envBonus: envBonus,
    requestNewGame: requestNewGame, resetGame: resetGame, openConfirm: openConfirm, closeConfirm: closeConfirm, refreshTitleMenu: refreshTitleMenu,
    flushSaves: flushSaves,
    update: update, render: render,
    // ---- v5 hooks: 진화 · 융합 · 진형 · 공명 · 메뉴
    v5: V5, resonanceInfo: resonanceInfo, addRes: addRes, triggerOverdrive: triggerOverdrive,
    evoCheck: evoCheck, doEvolve: doEvolve, evoCostOf: evoCostOf, evoNameOf: evoNameOf, modsOf: modsOf,
    fusionInfo: fusionInfo, doFusion: doFusion, sameLineage: sameLineage,
    setFormation: setFormation, unlockPartySlot: unlockPartySlot, maxPartyUnlocked: maxPartyUnlocked, autoParty: autoParty, setPartyTab: setPartyTab,
    openMenu: openMenu, closeMenu: closeMenu, setMenuTab: setMenuTab, renderMenu: renderMenu, openTap: onTap,
    exportSaveCode: exportSaveCode, parseSaveCode: parseSaveCode, verifySaveCode: verifySaveCode, importSaveCode: importSaveCode,
    openSaveModal: openSaveModal, closeSaveModal: closeSaveModal, copySaveCode: copySaveCode, submitImportCode: submitImportCode,
    serverGauge: function (g) { state.res.gauge = clamp(g, 0, 100); updateHUD(true); },
    get followers() { return followers; },
    resize: resize, VW: function () { return VW; }, VH: function () { return VH; }, ZOOM: function () { return ZOOM; }
  };

  requestAnimationFrame(frame);
})();
