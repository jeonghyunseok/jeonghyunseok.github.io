/* 재의 주파수 (ASHFALL · 129.4 MHz) v4
 * Infinite seeded chunk world (16x16 tiles = 256px). Chunk (0,0) is 「0호 피난소」.
 * Every chunk's difficulty, loot tier, creature rarity and structures scale with
 * distance from the origin (Zone 1..6+). Survivor towns generate procedurally on
 * a jittered 5x5-chunk lattice so there is always a settlement within reach. */
(function () {
  'use strict';
  const EVS = window.EVS, G = EVS.G;
  const T = 16, CS = 16, CPX = CS * T, TILES = CS * CS;
  const SPAWN_TX = 8, SPAWN_TY = 8;
  const SEA = 0.36;
  // v3.1 — field solid-obstacle density multiplier (0.44 ≈ 44% of the v3 scatter thresholds,
  // then the main-axis corridors and clearings thin it further to ~35-40% overall).
  const SOLID_K = 0.44;
  const TOWN_SAFE_PX = 196;     // circular safe zone around every town center (covers the whole town chunk)
  const TOWN_CLEAR_PAD = 10;    // extra breathing room around towns where structures/obstacles/creatures never spawn

  const B = {
    MEADOW: 0, FOREST: 1, COAST: 2, CANYON: 3, FROST: 4, VOLCANO: 5, VILLAGE: 6, WATER: 7, TOWN: 8,
    ASH: 0, RUST: 1, BOG: 2, SAND: 3, SHELTER: 6
  };
  const BIOMES = [
    { ko: '잿빛 초원', col: '#6c6b5c', el: ['grass', 'wind'], ico: 'grass' },
    { ko: '녹슨 폐공단', col: '#7a5642', el: ['rock', 'fire', 'wind'], ico: 'rock' },
    { ko: '오염 늪지', col: '#4a6a56', el: ['water', 'grass', 'wind'], ico: 'water' },
    { ko: '방사능 협곡', col: '#b07a4c', el: ['rock', 'fire', 'wind'], ico: 'rock' },
    { ko: '동결 정전 구역', col: '#b8c6d2', el: ['ice', 'water', 'wind'], ico: 'ice' },
    { ko: '붉은 균열지대', col: '#5a2a34', el: ['fire', 'rock', 'wind', 'ice'], ico: 'star' },
    { ko: '0호 피난소', col: '#5a5e66', el: ['grass', 'wind', 'water'], ico: 'grass' },
    { ko: '오염 해역', col: '#3a7a74', el: [], ico: 'water' },
    { ko: '생존자 거점', col: '#7a6a4a', el: ['grass', 'wind', 'water'], ico: 'home' }
  ];
  const EL_IDX = { fire: 0, water: 1, grass: 2, ice: 3, rock: 4, wind: 5 };
  const CORE_BY_BIOME = [[0, 1, 2], [3, 4, 5, 11], [6, 7, 8], [9, 10, 11], [12, 13], [4, 10, 11, 13, 2, 9], [0, 1, 2], [], [0, 1, 2]];

  // ---------------------------------------------------------------- zones (distance tiers)
  // distance is measured in tiles (= meters) from the origin plaza.
  const ZONES = [
    { z: 0, ko: '0호 피난소', from: 0, to: 24, lv: [1, 3] },
    { z: 1, ko: '외곽 잿빛 지대', from: 24, to: 120, lv: [1, 5] },
    { z: 2, ko: '근교 폐공단 지대', from: 120, to: 260, lv: [6, 11] },
    { z: 3, ko: '중거리 오염 지대', from: 260, to: 450, lv: [12, 19] },
    { z: 4, ko: '원거리 동결 지대', from: 450, to: 680, lv: [20, 29] },
    { z: 5, ko: '심층 방사능 지대', from: 680, to: 950, lv: [30, 42] },
    { z: 6, ko: '최전선 균열 지대', from: 950, to: 1e9, lv: [43, 60] }
  ];
  function zoneIndexAtDist(d) {
    for (let i = 0; i < ZONES.length; i++) if (d < ZONES[i].to) return i;
    return 6 + Math.floor((d - 950) / 420);
  }
  function zoneInfo(z) {
    if (z < ZONES.length) return ZONES[z];
    const ex = z - 6;
    return { z: z, ko: '최전선 균열 지대', from: 950 + (ex - 1) * 420, to: 950 + ex * 420, lv: [43 + ex * 18, 60 + ex * 18] };
  }
  function levelAtDist(d) {
    if (d < 24) return 1 + Math.floor(d / 14); // 1..2
    const z = zoneIndexAtDist(d);
    const zi = zoneInfo(z);
    if (z >= 6) return 43 + Math.floor((d - 950) / 40);
    const t = Math.max(0, Math.min(1, (d - zi.from) / (zi.to - zi.from)));
    return Math.max(zi.lv[0], Math.round(zi.lv[0] + t * (zi.lv[1] - zi.lv[0])));
  }
  function zoneMult(z) { return 1 + Math.max(0, z) * 0.55; }

  // ---------------------------------------------------------------- towns (procedural settlements)
  const TOWN_CELL = 5;
  const TOWN_THEMES = {
    1: [
      { key: 'scrap', ko: '스크랩 시장', desc: '폐부품과 잡동사니가 오가는 교환 거점', pre: ['톱니', '고철', '녹슨'], bonus: 'scrap', house: [0, 3], col: '#8a6a3a' },
      { key: 'ashcamp', ko: '재의 야영지', desc: '모닥불 곁에서 생존자들이 숨을 고르는 곳', pre: ['잿빛', '먼지', '연기'], bonus: 'med', house: [2, 0], col: '#7a6e58' }
    ],
    2: [
      { key: 'waterfort', ko: '정수장 요새', desc: '깨끗한 물을 지키는 철문 요새', pre: ['맑은', '철문', '은빛'], bonus: 'med', house: [1, 4], col: '#5a7a8a' },
      { key: 'factory', ko: '폐공장 교역소', desc: '멈춘 용광로 아래 열린 부품 시장', pre: ['용광로', '톱니', '붉은'], bonus: 'gear', house: [3, 4], col: '#8a5a42' }
    ],
    3: [
      { key: 'metro', ko: '지하철 벙커', desc: '불 꺼진 승강장을 개조한 지하 피난처', pre: ['9호선', '깊은', '술렁'], bonus: 'gear', house: [1, 2], col: '#4a6a72' },
      { key: 'marsh', ko: '수몰 야영지', desc: '오염된 물 위에 뜬 나무 잔교의 거점', pre: ['갈대', '안개', '녹조'], bonus: 'orb', house: [2, 0], col: '#4a7a5a' }
    ],
    4: [
      { key: 'power', ko: '발전소 쉘터', desc: '마지막 예비 전력을 나눠 쓰는 동결 쉘터', pre: ['정전', '예비', '차가운'], bonus: 'upgrade', house: [1, 4], col: '#6a8aa0' },
      { key: 'frostobs', ko: '결빙 관측소', desc: '얼어붙은 계측기 옆에 세운 관측 거점', pre: ['서리', '빙결', '백야'], bonus: 'gear', house: [1, 2], col: '#8aa6b8' }
    ],
    5: [
      { key: 'dune', ko: '사구 순찰초소', desc: '방사능 모래바람을 감시하는 국경 초소', pre: ['모래', '노을', '붉은사구'], bonus: 'gear', house: [3, 0], col: '#b07a4a' },
      { key: 'lab', ko: '방사능 연구소', desc: '버려진 계측실을 되살린 정밀 거점', pre: ['계측', '라임', '오염'], bonus: 'orb', house: [1, 3], col: '#9a8a4a' }
    ],
    6: [
      { key: 'redtower', ko: '붉은 탑 전초기지', desc: '균열 최전선을 지키는 강철 전초기지', pre: ['붉은탑', '균열', '심홍'], bonus: 'gear', house: [3, 4], col: '#8a3a3a' },
      { key: 'riftwatch', ko: '균열 감시소', desc: '땅이 찢어지는 소리를 듣는 감시 거점', pre: ['심연', '용융', '잿불'], bonus: 'upgrade', house: [4, 3], col: '#6a3a48' }
    ]
  };
  const NPC_NAMES = ['로드', '켄', '미르', '바스', '노아', '테오', '린', '유진', '하루', '세라', '한별', '단', '이안', '소라', '제이', '무진', '가온', '서린', '재하', '온별'];

  let SEED = 20261228;
  const cache = new Map();
  const townCache = new Map();

  // ---------------------------------------------------------------- noise
  function ihashInt(x, y, s) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s | 0) + 1, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return h >>> 0;
  }
  function ihash(x, y, s) { return ihashInt(x, y, s) / 4294967296; }
  function vnoise(x, y, s) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = ihash(ix, iy, s), b = ihash(ix + 1, iy, s), c = ihash(ix, iy + 1, s), d = ihash(ix + 1, iy + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s, oct) {
    let amp = 1, freq = 1, sum = 0, norm = 0;
    for (let i = 0; i < oct; i++) {
      sum += vnoise(x * freq, y * freq, s + i * 101) * amp;
      norm += amp; amp *= 0.5; freq *= 2.03;
    }
    return sum / norm;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ---------------------------------------------------------------- terrain fields
  function tileDistFromSpawn(tx, ty) {
    const dx = tx + 0.5 - (SPAWN_TX + 0.5), dy = ty + 0.5 - (SPAWN_TY + 0.5);
    return Math.hypot(dx, dy);
  }
  function vInf(d) {
    if (d <= 18) return 1;
    if (d >= 34) return 0;
    const k = (34 - d) / 16;
    return k * k * (3 - 2 * k);
  }
  function elevAt(tx, ty, vi) {
    let e = fbm(tx / 26 + 31.7, ty / 26 + 71.3, SEED + 11, 2) * 0.78 + fbm(tx / 9.5, ty / 9.5, SEED + 13, 2) * 0.22;
    if (vi > 0) e = e * (1 - vi) + 0.58 * vi;
    return e;
  }
  function moistAt(tx, ty) { return fbm(tx / 22 + 100.5, ty / 22 - 40.2, SEED + 23, 2); }
  function tempAt(tx, ty) { return fbm(tx / 30 - 60.3, ty / 30 + 80.8, SEED + 37, 2); }
  function starAt(tx, ty) { return fbm(tx / 16 + 300.1, ty / 16 - 200.7, SEED + 71, 2); }
  function lavaAt(tx, ty) { return fbm(tx / 7 + 500.3, ty / 7 - 300.9, SEED + 97, 2); }

  function snowThr(d) { return 0.43 - Math.min(0.08, d / 2400); }
  function volcThr(d) { return Math.max(0.50, 0.70 - d / 1400); }

  function biomeAtTile(tx, ty) {
    const d = tileDistFromSpawn(tx, ty);
    const vi = vInf(d);
    const e = elevAt(tx, ty, vi);
    if (e < SEA + 0.02) return B.WATER;
    if (e < SEA + 0.045) return B.COAST;
    if (vi > 0.55 || d < 22) return B.MEADOW;
    const star = starAt(tx, ty);
    if (d > 70 && star > volcThr(d)) return B.VOLCANO;
    if (tempAt(tx, ty) < snowThr(d)) return B.FROST;
    if (moistAt(tx, ty) < 0.44 && tempAt(tx, ty) > 0.51) return B.CANYON;
    if (moistAt(tx, ty) > 0.57) return B.FOREST;
    return B.MEADOW;
  }

  // pure terrain tile (no structures) — used for unloaded neighbours & map
  function rawTile(tx, ty) {
    const d = tileDistFromSpawn(tx, ty);
    const vi = vInf(d);
    const e = elevAt(tx, ty, vi);
    if (e < SEA - 0.055) return G.DEEP;
    if (e < SEA) return G.WATER;
    if (e < SEA + 0.02) return G.WET;
    if (e < SEA + 0.045) return G.SAND;
    if (vi > 0.55) return ihash(tx, ty, SEED + 5) < 0.12 ? G.FLOWER : G.GRASS;
    const star = starAt(tx, ty);
    if (d > 70 && star > volcThr(d)) {
      const lv = lavaAt(tx, ty);
      if (lv > 0.66) return G.LAVA;
      if (lv > 0.60) return G.CANYON;
      return G.STAR;
    }
    const temp = tempAt(tx, ty);
    if (temp < snowThr(d)) return ihash(tx, ty, SEED + 8) < 0.08 ? G.SPATH : G.SNOW;
    const m = moistAt(tx, ty);
    if (m < 0.44 && temp > 0.51) return ihash(tx, ty, SEED + 9) < 0.08 ? G.CPATH : G.CANYON;
    if (m > 0.57) return ihash(tx, ty, SEED + 7) < 0.07 ? G.GRASS : G.MOSS;
    return ihash(tx, ty, SEED + 5) < 0.12 ? G.FLOWER : G.GRASS;
  }

  function chunkDist(cx, cy) { return Math.hypot(cx, cy); }
  function chunkDistMeters(cx, cy) {
    const tx = cx * CS + 8, ty = cy * CS + 8;
    return Math.hypot(tx + 0.5 - SPAWN_TX - 0.5, ty + 0.5 - SPAWN_TY - 0.5);
  }
  function chunkLevel(cx, cy) {
    return Math.max(1, levelAtDist(chunkDistMeters(cx, cy)));
  }
  function zoneOfChunk(cx, cy) { return zoneIndexAtDist(chunkDistMeters(cx, cy)); }
  function zoneAtTile(tx, ty) { return zoneIndexAtDist(tileDistFromSpawn(tx, ty)); }
  function isBlockTile(t) { return t === G.WATER || t === G.DEEP || t === G.LAVA; }

  // ---------------------------------------------------------------- rng
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // ---------------------------------------------------------------- map colours
  const MAPCOL = {};
  MAPCOL[G.GRASS] = '#6f6e60'; MAPCOL[G.FLOWER] = '#7c7460'; MAPCOL[G.MOSS] = '#4c5a48';
  MAPCOL[G.FPATH] = '#7c6a52'; MAPCOL[G.PATH] = '#5b5e65'; MAPCOL[G.COBBLE] = '#565a62';
  MAPCOL[G.SAND] = '#b09a6a'; MAPCOL[G.WET] = '#56624c'; MAPCOL[G.SNOW] = '#c2ced8'; MAPCOL[G.SPATH] = '#aebcc8';
  MAPCOL[G.CANYON] = '#a9683f'; MAPCOL[G.CPATH] = '#c0824f'; MAPCOL[G.RUINS] = '#666970'; MAPCOL[G.ICE] = '#86bcc4';
  MAPCOL[G.BRIDGE_H] = '#7a5a46'; MAPCOL[G.BRIDGE_V] = '#7a5a46';
  MAPCOL[G.WATER] = '#3f7a74'; MAPCOL[G.DEEP] = '#255856';
  MAPCOL[G.ROCK_C] = '#8a4a3a'; MAPCOL[G.ROCK_S] = '#47505e'; MAPCOL[G.ROCK_G] = '#5f6168';
  MAPCOL[G.LAVA] = '#e8431a'; MAPCOL[G.STAR] = '#2f1f28';

  // ---------------------------------------------------------------- town lookup (deterministic, no chunk needed)
  function townThemeFor(z, cx, cy) {
    const set = TOWN_THEMES[z] || TOWN_THEMES[6];
    return set[ihashInt(cx, cy, SEED + 9201) % set.length];
  }
  function townAtChunk(cx, cy) {
    const k = cx + ',' + cy;
    if (townCache.has(k)) return townCache.get(k);
    const gx = Math.floor(cx / TOWN_CELL), gy = Math.floor(cy / TOWN_CELL);
    let out = null;
    // candidate belongs to exactly one cell; chunk must be inside its own cell range [gx*5+1 .. gx*5+3]
    if (ihash(gx, gy, SEED + 9101) <= 0.68) {
      const ox = 1 + Math.floor(ihash(gx, gy, SEED + 9102) * 3);
      const oy = 1 + Math.floor(ihash(gx, gy, SEED + 9103) * 3);
      if (gx * TOWN_CELL + ox === cx && gy * TOWN_CELL + oy === cy) {
        const d = chunkDistMeters(cx, cy);
        const z = zoneIndexAtDist(d);
        const centerTile = rawTile(cx * CS + 8, cy * CS + 8);
        if (z >= 1 && !isBlockTile(centerTile) && centerTile !== G.WET) {
          const th = townThemeFor(z >= 6 ? 6 : z, cx, cy);
          const pre = th.pre[ihashInt(cx, cy, SEED + 9301) % th.pre.length];
          const nn = (salt) => NPC_NAMES[ihashInt(cx, cy, SEED + 9400 + salt) % NPC_NAMES.length];
          out = {
            id: k, cx: cx, cy: cy, zone: z, tier: Math.min(9, z), theme: th.key, themeKo: th.ko, desc: th.desc,
            bonus: th.bonus, house: th.house, col: th.col, name: pre + ' ' + th.ko,
            x: cx * CPX + 8 * T + 8, y: cy * CPX + 8 * T + 8,
            npcNames: { vendor: '행상 ' + nn(1), mechanic: '정비사 ' + nn(2), medic: '의무병 ' + nn(3), radioman: '무전원 ' + nn(4), guard: '경비 ' + nn(5) }
          };
        }
      }
    }
    townCache.set(k, out);
    return out;
  }

  // ---------------------------------------------------------------- town safe zone (v3.1)
  // True when a world-pixel point falls inside any survivor town's safe circle (origin 0,0 included).
  function inTownSafeZone(wx, wy, pad) {
    const R = TOWN_SAFE_PX + (pad || 0);
    const tcx = Math.floor(wx / CPX), tcy = Math.floor(wy / CPX);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cx = tcx + dx, cy = tcy + dy;
      const isTown = (cx === 0 && cy === 0) || !!townAtChunk(cx, cy);
      if (!isTown) continue;
      const mx = cx * CPX + 8 * T + 8, my = cy * CPX + 8 * T + 8;
      const ddx = wx - mx, ddy = wy - my;
      if (ddx * ddx + ddy * ddy < R * R) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- chunk builders
  function addObj(chunk, t, tx, ty, extra) {
    const o = { t: t, tx: tx, ty: ty, x: tx * T + 8, y: (ty + 1) * T + 2 };
    if (extra) for (const k in extra) o[k] = extra[k];
    chunk.objects.push(o);
    return o;
  }
  function localIdx(chunk, tx, ty) { return (ty - chunk.cy * CS) * CS + (tx - chunk.cx * CS); }
  function inChunk(chunk, tx, ty) { return tx >= chunk.cx * CS && tx < chunk.cx * CS + CS && ty >= chunk.cy * CS && ty < chunk.cy * CS + CS; }
  function setSolid(chunk, tx, ty) { if (inChunk(chunk, tx, ty)) chunk.solid[localIdx(chunk, tx, ty)] = 1; }
  function setTile(chunk, tx, ty, t) { if (inChunk(chunk, tx, ty)) chunk.tiles[localIdx(chunk, tx, ty)] = t; }
  function getTile(chunk, tx, ty) { return inChunk(chunk, tx, ty) ? chunk.tiles[localIdx(chunk, tx, ty)] : 255; }

  function buildMapCanvas(chunk) {
    const c = document.createElement('canvas'); c.width = CS; c.height = CS;
    const g = c.getContext('2d');
    for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
      const t = chunk.tiles[ly * CS + lx];
      g.fillStyle = MAPCOL[t] || '#333';
      g.fillRect(lx, ly, 1, 1);
    }
    for (const o of chunk.objects) {
      const lx = o.tx - chunk.cx * CS, ly = o.ty - chunk.cy * CS;
      let col = null;
      if (o.t === 'tree' || o.t === 'pine') col = '#4a3a2c';
      else if (o.t === 'pine_snow') col = '#8fa4b4';
      else if (o.t === 'house') col = ['#8a4a38', '#4a5a66', '#6a6a3a', '#5a4a5e', '#5a5158'][o.v] || '#8a4a38';
      else if (o.t === 'forge') col = '#5a5458';
      else if (o.t === 'fountain') col = '#8ff0c8';
      else if (o.t === 'shrine') col = '#ffe27a';
      else if (o.t === 'portal') col = '#c8668a';
      else if (o.t === 'altar') col = '#a05a8a';
      else if (o.t === 'pillar') col = '#8a8e98';
      else if (o.t === 'wreck') col = '#6a4a3a';
      else if (o.t === 'beacon') col = '#00e6c8';
      else if (o.t === 'radio') col = '#8ff0c8';
      else if (o.t === 'medtent') col = '#ffd84a';
      else if (o.t === 'bunker') col = '#4a545e';
      else if (o.t === 'signaltower') col = '#9aa0ac';
      else if (o.t === 'board') col = '#c9a83a';
      else if (o.t === 'campfire') col = '#ff8a2a';
      if (col) { g.fillStyle = col; g.fillRect(lx, ly, 1, 1); }
    }
    chunk.map = c;
  }

  // ---------------------------------------------------------------- shared town builder (also used for 0호 피난소)
  function townGroundTheme(chunk, b) {
    const tiles = chunk.tiles, idx = (tx, ty) => ty * CS + tx;
    const h = (tx, ty, s) => ihash(tx, ty, SEED + s);
    let opts;
    if (b === B.RUST) opts = [[G.RUINS, G.PATH], [G.RUINS, G.RUINS], [G.GRASS, G.FPATH]];
    else if (b === B.BOG) opts = [[G.MOSS, G.WET], [G.MOSS, G.GRASS], [G.WET, G.MOSS]];
    else if (b === B.SAND) opts = [[G.SAND, G.CANYON], [G.CANYON, G.SAND], [G.SAND, G.CPATH]];
    else if (b === B.FROST) opts = [[G.SNOW, G.SPATH], [G.SPATH, G.SPATH], [G.SNOW, G.SNOW]];
    else if (b === B.VOLCANO) opts = [[G.STAR, G.CANYON], [G.STAR, G.STAR], [G.CANYON, G.STAR]];
    else opts = [[G.GRASS, G.FLOWER], [G.GRASS, G.GRASS], [G.FLOWER, G.GRASS]];
    const o = opts[ihashInt(chunk.cx, chunk.cy, SEED + 8801) % opts.length];
    for (let ty = 0; ty < CS; ty++) for (let tx = 0; tx < CS; tx++) tiles[idx(tx, ty)] = (tx + ty) % 2 === 0 ? o[0] : o[1];
  }

  function buildTownLayout(chunk, town) {
    const tiles = chunk.tiles, solid = chunk.solid;
    const BX = chunk.cx * CS, BY = chunk.cy * CS; // global tile origin of this chunk
    const idx = (tx, ty) => ty * CS + tx;
    const occ = new Uint8Array(TILES), road = new Uint8Array(TILES);
    const addO = (t, lx, ly, extra) => addObj(chunk, t, BX + lx, BY + ly, extra);
    const setS = (lx, ly) => setSolid(chunk, BX + lx, BY + ly);
    const markOcc = (tx, ty, r) => {
      const R = Math.ceil(r);
      for (let y = Math.max(0, ty - R); y <= Math.min(CS - 1, ty + R); y++)
        for (let x = Math.max(0, tx - R); x <= Math.min(CS - 1, tx + R); x++)
          if ((x - tx) * (x - tx) + (y - ty) * (y - ty) <= r * r) occ[idx(x, y)] = 1;
    };
    const free = (tx, ty) => tx >= 1 && ty >= 1 && tx < CS - 1 && ty < CS - 1 && !solid[idx(tx, ty)] && !road[idx(tx, ty)] && !occ[idx(tx, ty)] && !isBlockTile(tiles[idx(tx, ty)]);
    const findSpot = (tx, ty, r) => {
      let best = null, bd = 1e9;
      for (let y = Math.max(1, ty - r); y <= Math.min(CS - 2, ty + r); y++) for (let x = Math.max(1, tx - r); x <= Math.min(CS - 2, tx + r); x++) {
        if (!free(x, y)) continue;
        const dd = (x - tx) * (x - tx) + (y - ty) * (y - ty);
        if (dd < bd) { bd = dd; best = [x, y]; }
      }
      return best || [tx, ty];
    };
    // plaza + 4 roads to the chunk edge (local tile coords)
    for (let ty = 0; ty < CS; ty++) for (let tx = 0; tx < CS; tx++) {
      const dx = tx + 0.5 - 8.2, dy = ty + 0.5 - 7.5;
      if (dx * dx + dy * dy <= 3.6 * 3.6) { tiles[idx(tx, ty)] = G.COBBLE; road[idx(tx, ty)] = 1; }
    }
    const setPath = (tx, ty) => { if (tx < 0 || ty < 0 || tx >= CS || ty >= CS) return; tiles[idx(tx, ty)] = G.PATH; road[idx(tx, ty)] = 1; };
    for (let ty = 0; ty <= 3; ty++) setPath(8, ty);
    for (let ty = 11; ty <= 15; ty++) setPath(8, ty);
    for (let tx = 0; tx <= 4; tx++) setPath(tx, 8);
    for (let tx = 12; tx <= 15; tx++) setPath(tx, 8);

    const hv = town.house || [0, 3];
    // two shacks
    const houses = [[3, 2, hv[0]], [12, 2, hv[1 % hv.length]]];
    for (const hs of houses) {
      addO('house', hs[0], hs[1], { v: hs[2], w: 50, h: 60 });
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 0; dy++) setS(hs[0] + dx, hs[1] + dy);
      markOcc(hs[0], hs[1], 2.5);
    }
    // workshop (forge) + medical tent
    addO('forge', 3, 11, { v: 4, w: 50, h: 60 });
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 0; dy++) setS(3 + dx, 11 + dy);
    markOcc(3, 11, 2.5);
    addO('medtent', 12, 11, { w: 36, h: 40 });
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 0; dy++) setS(12 + dx, 11 + dy);
    markOcc(12, 11, 2.4);
    // notice board, campfire, beacon, radio, antenna
    addO('board', 5, 6, { w: 26, h: 28, id: 'board:' + town.id });
    setS(5, 6); markOcc(5, 6, 1.2);
    addO('campfire', 10, 10, { id: 'town:' + town.id });
    setS(10, 10); markOcc(10, 10, 1.5);
    addO('beacon', 7, 12, { id: 'beacon:' + town.id });
    setS(7, 12); markOcc(7, 12, 1.2);
    addO('radio', 9, 5, { id: 'radio:' + town.id });
    setS(9, 5); markOcc(9, 5, 1.2);
    addO('antenna', 12, 7, { w: 24, h: 58 });
    setS(12, 7); markOcc(12, 7, 1.3);
    addO('fountain', 8, 5, { w: 36, h: 34 });
    setS(7, 4); setS(8, 4); setS(7, 5); setS(8, 5);
    markOcc(8, 5, 2.4);
    // emergency lanterns around plaza
    let lc = 0;
    for (let k = 0; k < 14 && lc < 6; k++) {
      const a = k * (Math.PI * 2 / 14) + 0.42;
      const tx = Math.round(8.2 + Math.cos(a) * 4.4), ty = Math.round(7.5 + Math.sin(a) * 4.4);
      if (!free(tx, ty)) continue;
      addO('lantern', tx, ty); setS(tx, ty); markOcc(tx, ty, 1.0); lc++;
    }
    // dressing: sandbags, barrels, scrap heaps, hazard signs
    for (const p of [[1, 7, 'sandbag'], [15, 7, 'sandbag'], [8, 1, 'sandbag'], [6, 14, 'barrel'], [11, 14, 'barrel'], [14, 5, 'scrappile'], [1, 13, 'scrappile'], [10, 1, 'hazard'], [5, 1, 'rebar'], [14, 4, 'barrel']]) {
      const tx = p[0], ty = p[1];
      if (solid[idx(tx, ty)] || road[idx(tx, ty)]) continue;
      addO(p[2], tx, ty);
      if (p[2] !== 'scrappile' && p[2] !== 'hazard') setS(tx, ty);
      markOcc(tx, ty, 0.9);
    }
    // NPCs with roles
    const npcDefs = [
      { id: 'vendor', role: 'vendor', style: 'vendor', tx: 5, ty: 4, wander: 0, name: town.npcNames ? town.npcNames.vendor : '행상' },
      { id: 'mechanic', role: 'mechanic', style: 'mechanic', tx: 5, ty: 11, wander: 0, name: town.npcNames ? town.npcNames.mechanic : '정비사' },
      { id: 'medic', role: 'medic', style: 'medic', tx: 11, ty: 10, wander: 0, name: town.npcNames ? town.npcNames.medic : '의무병' },
      { id: 'radioman', role: 'radio', style: 'radioman', tx: 9, ty: 6, wander: 0, name: town.npcNames ? town.npcNames.radioman : '무전원' },
      { id: 'guard', role: 'guard', style: 'guard', tx: 6, ty: 10, wander: 1, name: town.npcNames ? town.npcNames.guard : '경비' },
      { id: 'surv1', role: 'flavor', style: 'survivorA', tx: 7, ty: 9, wander: 2, name: '생존자' },
      { id: 'surv2', role: 'flavor', style: 'survivorB', tx: 10, ty: 8, wander: 2, name: '생존자' },
      { id: 'scav1', role: 'flavor', style: 'scav', tx: 6, ty: 12, wander: 2, name: '탐험가' }
    ];
    for (const nd of npcDefs) {
      const sp = findSpot(nd.tx, nd.ty, 2);
      addO('npc', sp[0], sp[1], { id: nd.id });
      chunk.npcs.push({ id: nd.id, role: nd.role, name: nd.name, style: nd.style, tx: BX + sp[0], ty: BY + sp[1], x: (BX + sp[0]) * T + 8, y: (BY + sp[1]) * T + 12, wander: nd.wander });
      markOcc(sp[0], sp[1], 1.1);
    }
    // scattered props on the outskirts
    for (let ty = 1; ty < CS - 1; ty++) for (let tx = 1; tx < CS - 1; tx++) {
      const i = idx(tx, ty);
      if (solid[i] || road[i] || occ[i]) continue;
      const ddx = tx + 0.5 - 8, ddy = ty + 0.5 - 8;
      if (ddx * ddx + ddy * ddy < 5.0 * 5.0) continue;
      const v = ihash(BX + tx, BY + ty, SEED + 8816);
      if (v < 0.04) { addO('scrappile', tx, ty); markOcc(tx, ty, 0.8); continue; }
      if (v > 0.985) { addO('hazard', tx, ty); markOcc(tx, ty, 0.7); }
    }
    chunk.town = town;
    chunk.biome = B.TOWN;
    chunk.level = Math.max(1, chunk.level);
  }

  // handcrafted origin shelter (chunk 0,0): 「0호 피난소」
  function genOrigin(chunk) {
    chunk.biome = B.VILLAGE;
    chunk.level = 1;
    const tiles = chunk.tiles;
    const idx = (tx, ty) => ty * CS + tx;
    const h = (tx, ty, s) => ihash(tx, ty, SEED + s);
    for (let ty = 0; ty < CS; ty++) for (let tx = 0; tx < CS; tx++) tiles[idx(tx, ty)] = h(tx, ty, 5) < 0.13 ? G.FLOWER : G.GRASS;
    const town = {
      id: '0,0', cx: 0, cy: 0, zone: 0, tier: 0, theme: 'origin', themeKo: '0호 피난소', bonus: 'none', house: [1, 0], col: '#5a5e66',
      name: '0호 피난소', desc: '모든 신호가 시작된 지하 피난소', origin: true,
      x: 8 * T + 8, y: 8 * T + 8,
      npcNames: { vendor: '보급관 켄', mechanic: '정비사 베른', medic: '의무관 세라', radioman: '무전원 미루', guard: '경비대장 로안' }
    };
    buildTownLayout(chunk, town);
    chunk.biome = B.VILLAGE; chunk.town = town;
    // origin landmark + elder/miru cabin NPCs override for story
    addObj(chunk, 'lighthouse', 14, 14, { w: 46, h: 78 });
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 0; dy++) setSolid(chunk, 14 + dx, 14 + dy);
    // story NPCs extra: elder Roan (guard post) and archivist Miru (radio) are the role NPCs above.
    // gentle starter creatures outside the plaza
    const cand = [];
    for (let ty = 1; ty < CS - 1; ty++) for (let tx = 1; tx < CS - 1; tx++) {
      const i = idx(tx, ty); const t = tiles[i];
      if (chunk.solid[i] || isBlockTile(t) || t === G.PATH || t === G.COBBLE) continue;
      if (Math.hypot(tx - 8, ty - 8) < 6.2) continue;
      cand.push([tx, ty]);
    }
    // v3.1: the shelter is a safe zone — no wild hostiles spawn inside it (tame friends still appear via story).
    buildMapCanvas(chunk);
  }

  // procedural wilderness chunk
  function genChunk(cx, cy) {
    const chunk = {
      cx: cx, cy: cy, key: cx + ',' + cy, level: chunkLevel(cx, cy),
      tiles: new Uint8Array(TILES), solid: new Uint8Array(TILES),
      objects: [], npcs: [], creatures: [],
      shrine: null, chest: null, camp: null, portal: null, altar: null, bunker: null, tower: null, factory: null, town: null,
      ground: null, map: null, spawned: false, biome: B.MEADOW
    };
    if (cx === 0 && cy === 0) { genOrigin(chunk); return chunk; }

    const tiles = chunk.tiles, solid = chunk.solid;
    const cd = chunkDist(cx, cy);
    const rnd = mulberry32(ihashInt(cx, cy, SEED + 555));
    const bx = cx * CS, by = cy * CS;
    const occ = new Uint8Array(TILES);
    const idx = (lx, ly) => ly * CS + lx;
    const h = (tx, ty, s) => ihash(tx, ty, SEED + s);
    const setO = (lx, ly, r) => {
      const R = Math.ceil(r);
      for (let y = Math.max(0, ly - R); y <= Math.min(CS - 1, ly + R); y++)
        for (let x = Math.max(0, lx - R); x <= Math.min(CS - 1, lx + R); x++)
          if ((x - lx) * (x - lx) + (y - ly) * (y - ly) <= r * r) occ[idx(x, y)] = 1;
    };

    // 0) town chunks take over completely (force land)
    const town = townAtChunk(cx, cy);
    if (town) {
      const b = [B.MEADOW, B.MEADOW, B.RUST, B.BOG, B.FROST, B.SAND, B.VOLCANO][Math.min(6, town.zone)];
      chunk.biome = B.TOWN;
      townGroundTheme(chunk, b);
      buildTownLayout(chunk, town);
      buildMapCanvas(chunk);
      return chunk;
    }

    // 1) terrain
    const biomeCount = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
      const tx = bx + lx, ty = by + ly;
      const t = rawTile(tx, ty);
      tiles[idx(lx, ly)] = t;
      if (!isBlockTile(t)) biomeCount[biomeAtTile(tx, ty)]++;
    }
    let tot = 0, dom = 0, domN = -1;
    for (let b = 0; b < 7; b++) { tot += biomeCount[b]; if (biomeCount[b] > domN) { domN = biomeCount[b]; dom = b; } }
    chunk.biome = tot < 64 ? B.WATER : dom;

    // paths leaving the origin shelter across the four borders
    if (cy === 0 && cx === 1) { for (let ly = 7; ly <= 9; ly++) for (let lx = 0; lx <= 1; lx++) { const i = idx(lx, ly); if (!isBlockTile(tiles[i])) tiles[i] = G.PATH; } }
    if (cy === 0 && cx === -1) { for (let ly = 7; ly <= 9; ly++) for (let lx = 14; lx <= 15; lx++) { const i = idx(lx, ly); if (!isBlockTile(tiles[i])) tiles[i] = G.PATH; } }
    if (cx === 0 && cy === 1) { for (let lx = 7; lx <= 9; lx++) for (let ly = 0; ly <= 1; ly++) { const i = idx(lx, ly); if (!isBlockTile(tiles[i])) tiles[i] = G.PATH; } }
    if (cx === 0 && cy === -1) { for (let lx = 7; lx <= 9; lx++) for (let ly = 14; ly <= 15; ly++) { const i = idx(lx, ly); if (!isBlockTile(tiles[i])) tiles[i] = G.PATH; } }

    const freeSpot = (lx, ly) => {
      if (lx < 1 || ly < 1 || lx >= CS - 1 || ly >= CS - 1) return false;
      const i = idx(lx, ly);
      if (solid[i] || occ[i] || isBlockTile(tiles[i])) return false;
      // v3.1: keep the 2-tile-wide main cross corridors and the chunk-center plaza clear of structures
      if (lx === 7 || lx === 8 || ly === 7 || ly === 8) return false;
      const pdx = lx - 7.5, pdy = ly - 7.5;
      if (pdx * pdx + pdy * pdy <= 2.6 * 2.6) return false;
      // v3.1: nothing is generated inside or right around a town's safe zone
      if (inTownSafeZone((bx + lx) * T + 8, (by + ly) * T + 8, TOWN_CLEAR_PAD)) return false;
      return true;
    };
    const pickSpot = (tries) => {
      for (let k = 0; k < tries; k++) {
        const lx = 1 + Math.floor(rnd() * (CS - 2)), ly = 1 + Math.floor(rnd() * (CS - 2));
        if (freeSpot(lx, ly)) return [lx, ly];
      }
      return null;
    };

    // 2) structures (reserved clearings first)
    // v3.1: structures and their solid footprints may never intrude on the reserved main-axis corridors
    const onAxisL = (x, y) => x === 7 || x === 8 || y === 7 || y === 8;
    const landTiles = biomeCount[0] + biomeCount[1] + biomeCount[2] + biomeCount[3] + biomeCount[4] + biomeCount[5];
    if (landTiles > 40 && cd >= 1.6) {
      const rShrine = rnd(), rChest = rnd(), rCamp = rnd(), rPortal = rnd(), rAltar = rnd(), rBunker = rnd(), rTower = rnd(), rFactory = rnd(), rEl = rnd();
      const bEls = BIOMES[chunk.biome === B.WATER ? B.COAST : chunk.biome].el;
      // relay shrine
      if (cd >= 2.1 && rShrine < 0.21) {
        for (let tries = 0; tries < 30 && !chunk.shrine; tries++) {
          const lx = 2 + Math.floor(rnd() * (CS - 4)), ly = 2 + Math.floor(rnd() * (CS - 5));
          if (!freeSpot(lx, ly)) continue;
          const tx = bx + lx, ty = by + ly;
          const okBlock = !isBlockTile(tiles[idx(lx - 1, ly - 1)]) && !isBlockTile(tiles[idx(lx, ly - 1)]) && !isBlockTile(tiles[idx(lx - 1, ly)]) && !isBlockTile(tiles[idx(lx, ly)]);
          const okFront = !isBlockTile(tiles[idx(lx - 1, ly + 1)]) && !isBlockTile(tiles[idx(lx, ly + 1)]) && !solid[idx(lx - 1, ly + 1)] && !solid[idx(lx, ly + 1)];
          if (!okBlock || !okFront || onAxisL(lx - 1, ly) || onAxisL(lx, ly - 1)) continue;
          const elName = bEls[Math.floor(rEl * bEls.length) % bEls.length] || 'grass';
          setSolid(chunk, tx - 1, ty - 1); setSolid(chunk, tx, ty - 1); setSolid(chunk, tx - 1, ty); setSolid(chunk, tx, ty);
          const o = addObj(chunk, 'shrine', tx, ty, { id: chunk.key, el: elName });
          chunk.shrine = { id: chunk.key, el: elName, tx: tx, ty: ty, x: o.x, y: o.y, fx: tx * T + 8, fy: (ty + 1) * T + 8, obj: o };
          setO(lx, ly, 4.4); occ[idx(lx - 1, ly + 1)] = 1; occ[idx(lx, ly + 1)] = 1; occ[idx(lx - 1, ly)] = 1; occ[idx(lx, ly)] = 1;
        }
      }
      // supply crate
      if (rChest < 0.42) {
        const sp = pickSpot(24);
        if (sp) {
          const tx = bx + sp[0], ty = by + sp[1];
          const coins = Math.round((10 + cd * 4.2) * (0.8 + rnd() * 0.5));
          const orbs = cd > 5 && rnd() < 0.4 ? 2 : (rnd() < 0.32 ? 1 : 0);
          solid[idx(sp[0], sp[1])] = 1;
          const o = addObj(chunk, 'chest', tx, ty, { id: chunk.key, coins: coins, orbs: orbs });
          chunk.chest = { id: chunk.key, tx: tx, ty: ty, x: o.x, y: o.y, coins: coins, orbs: orbs, obj: o };
          setO(sp[0], sp[1], 2.4);
        }
      }
      // campfire
      if (rCamp < 0.24) {
        const sp = pickSpot(20);
        if (sp) {
          const tx = bx + sp[0], ty = by + sp[1];
          solid[idx(sp[0], sp[1])] = 1;
          addObj(chunk, 'campfire', tx, ty, { id: 'camp:' + chunk.key });
          chunk.camp = { tx: tx, ty: ty, x: tx * T + 8, y: (ty + 1) * T + 2 };
          setO(sp[0], sp[1], 2.6);
        }
      }
      // rift gate
      if (cd >= 2.5 && rPortal < 0.085) {
        const sp = pickSpot(20);
        if (sp) {
          const tx = bx + sp[0], ty = by + sp[1];
          const o = addObj(chunk, 'portal', tx, ty, { id: 'rift:' + chunk.key, ancient: true });
          chunk.portal = { id: chunk.key, tx: tx, ty: ty, x: o.x, y: o.y, obj: o };
          setO(sp[0], sp[1], 3.2);
        }
      }
      // contamination altar (mini-boss)
      if (cd >= 2.5 && rAltar < 0.06) {
        const sp = pickSpot(20);
        if (sp) {
          const tx = bx + sp[0], ty = by + sp[1];
          solid[idx(sp[0], sp[1])] = 1;
          const o = addObj(chunk, 'altar', tx, ty, { id: chunk.key });
          chunk.altar = { id: chunk.key, tx: tx, ty: ty, x: o.x, y: o.y, obj: o };
          setO(sp[0], sp[1], 3.2);
        }
      }
      // contaminated bunker (wave dungeon)
      if (cd >= 2.2 && rBunker < 0.11) {
        for (let tries = 0; tries < 30 && !chunk.bunker; tries++) {
          const lx = 2 + Math.floor(rnd() * (CS - 4)), ly = 2 + Math.floor(rnd() * (CS - 4));
          if (!freeSpot(lx, ly) || !freeSpot(lx + 1, ly) || !freeSpot(lx, ly - 1)) continue;
          if (onAxisL(lx + 1, ly) || onAxisL(lx, ly - 1)) continue;
          const tx = bx + lx, ty = by + ly;
          setSolid(chunk, tx, ty); setSolid(chunk, tx + 1, ty); setSolid(chunk, tx, ty - 1);
          const o = addObj(chunk, 'bunker', tx, ty, { id: chunk.key });
          chunk.bunker = { id: chunk.key, tx: tx, ty: ty, x: o.x, y: o.y, obj: o };
          setO(lx, ly, 4.4); occ[idx(lx, ly + 1)] = 1; occ[idx(lx + 1, ly + 1)] = 1;
        }
      }
      // signal tower (capture point)
      if (cd >= 3.0 && rTower < 0.075) {
        for (let tries = 0; tries < 24 && !chunk.tower; tries++) {
          const lx = 3 + Math.floor(rnd() * (CS - 6)), ly = 3 + Math.floor(rnd() * (CS - 6));
          if (!freeSpot(lx, ly) || !freeSpot(lx + 1, ly) || !freeSpot(lx, ly + 1)) continue;
          if (onAxisL(lx, ly - 1)) continue;
          const tx = bx + lx, ty = by + ly;
          setSolid(chunk, tx, ty); setSolid(chunk, tx, ty - 1);
          const o = addObj(chunk, 'signaltower', tx, ty, { id: chunk.key });
          chunk.tower = { id: chunk.key, tx: tx, ty: ty, x: o.x, y: o.y, obj: o };
          setO(lx, ly, 4.4); occ[idx(lx, ly + 1)] = 1; occ[idx(lx + 1, ly + 1)] = 1;
        }
      }
      // scavenger factory (boss arena)
      if (cd >= 2.6 && rFactory < 0.06) {
        for (let tries = 0; tries < 24 && !chunk.factory; tries++) {
          const lx = 3 + Math.floor(rnd() * (CS - 6)), ly = 3 + Math.floor(rnd() * (CS - 6));
          if (!freeSpot(lx, ly) || !freeSpot(lx + 1, ly) || !freeSpot(lx - 1, ly)) continue;
          if (onAxisL(lx - 1, ly) || onAxisL(lx + 1, ly) || onAxisL(lx, ly - 1) || onAxisL(lx - 1, ly - 1) || onAxisL(lx + 1, ly - 1)) continue;
          const tx = bx + lx, ty = by + ly;
          for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 0; dy++) setSolid(chunk, tx + dx, ty + dy);
          const o = addObj(chunk, 'forge', tx, ty, { v: 4, id: chunk.key, factory: true });
          chunk.factory = { id: chunk.key, tx: tx, ty: ty, x: o.x, y: o.y, obj: o };
          setO(lx, ly, 4.6); occ[idx(lx, ly + 1)] = 1; occ[idx(lx - 1, ly + 1)] = 1; occ[idx(lx + 1, ly + 1)] = 1;
        }
      }
    }

    // 3) scatter props by ground / biome (apocalypse dressing; never inside reserved clearings)
    for (let ly = 1; ly < CS - 1; ly++) for (let lx = 1; lx < CS - 1; lx++) {
      const i = idx(lx, ly), tx = bx + lx, ty = by + ly;
      const g = tiles[i];
      if (isBlockTile(g) || solid[i] || occ[i]) continue;
      const b = biomeAtTile(tx, ty);
      const lmax = (p, salt) => {
        const v = h(tx, ty, salt);
        if (v >= p) return false;
        return h(tx - 1, ty, salt) >= v && h(tx + 1, ty, salt) >= v && h(tx, ty - 1, salt) >= v && h(tx, ty + 1, salt) >= v;
      };
      // v3.1 — passable dressing keeps its v3 rate; every SOLID obstacle uses lmaxS/hS (× SOLID_K)
      // and is skipped on the reserved cross corridors and the chunk-center plaza.
      const onAxis = lx === 7 || lx === 8 || ly === 7 || ly === 8;
      const pdx = lx - 7.5, pdy = ly - 7.5;
      const noSolid = onAxis || (pdx * pdx + pdy * pdy <= 2.6 * 2.6);
      const lmaxS = (p, salt) => !noSolid && lmax(p * SOLID_K, salt);
      const hS = (salt, p) => !noSolid && h(tx, ty, salt) < p * SOLID_K;
      if (g === G.MOSS) {
        if (b === B.RUST) {
          if (lmaxS(0.06, 11)) { addObj(chunk, 'rebar', tx, ty); solid[i] = 1; setO(lx, ly, 0.9); continue; }
          if (lmaxS(0.04, 12)) { addObj(chunk, 'barrel', tx, ty); solid[i] = 1; setO(lx, ly, 0.8); continue; }
          if (lmaxS(0.022, 13)) { addObj(chunk, 'wreck', tx, ty, { v: (tx + ty) & 3 }); solid[i] = 1; setO(lx, ly, 1.6); continue; }
          if (h(tx, ty, 14) < 0.02) { addObj(chunk, 'scrappile', tx, ty); setO(lx, ly, 0.7); continue; }
          if (lmax(0.05, 15)) { addObj(chunk, 'bush_berry', tx, ty); setO(lx, ly, 0.7); continue; }
        } else {
          if (lmaxS(0.16, 11)) { addObj(chunk, 'tree', tx, ty, { v: (tx * 7 + ty) % 3 }); solid[i] = 1; setO(lx, ly, 1.0); continue; }
          if (lmax(0.05, 13)) { addObj(chunk, 'bush_berry', tx, ty); setO(lx, ly, 0.8); continue; }
          if (h(tx, ty, 14) < 0.016) { addObj(chunk, 'mushroom', tx, ty); continue; }
          if (lmaxS(0.025, 15)) { addObj(chunk, 'rock', tx, ty); solid[i] = 1; continue; }
        }
      } else if (g === G.GRASS || g === G.FLOWER) {
        if (b === B.VOLCANO || g === G.STAR) {
          if (lmaxS(0.05, 33)) { addObj(chunk, 'pillar', tx, ty); solid[i] = 1; setO(lx, ly, 0.8); continue; }
          if (hS(34, 0.02)) { addObj(chunk, 'crystal', tx, ty); solid[i] = 1; setO(lx, ly, 0.8); continue; }
          if (lmaxS(0.04, 35)) { addObj(chunk, 'rock', tx, ty); solid[i] = 1; continue; }
        } else if (b === B.RUST) {
          if (lmaxS(0.045, 16)) { addObj(chunk, 'wreck', tx, ty, { v: (tx + ty) & 3 }); solid[i] = 1; setO(lx, ly, 1.6); continue; }
          if (lmaxS(0.05, 17)) { addObj(chunk, 'barrel', tx, ty); solid[i] = 1; setO(lx, ly, 0.8); continue; }
          if (lmaxS(0.04, 18)) { addObj(chunk, 'lamp', tx, ty); solid[i] = 1; setO(lx, ly, 0.8); continue; }
          if (h(tx, ty, 19) < 0.022) { addObj(chunk, 'scrappile', tx, ty); continue; }
        } else {
          if (lmaxS(0.045, 16)) { addObj(chunk, 'tree', tx, ty, { v: (tx * 3 + ty) % 3 }); solid[i] = 1; setO(lx, ly, 1.0); continue; }
          if (h(tx, ty, 17) < 0.014) { addObj(chunk, 'bush_berry', tx, ty); setO(lx, ly, 0.7); continue; }
          if (hS(18, 0.008)) { addObj(chunk, 'rebar', tx, ty); solid[i] = 1; continue; }
          if (h(tx, ty, 20) < 0.006) { addObj(chunk, 'hazard', tx, ty); continue; }
        }
      } else if (g === G.CANYON || g === G.CPATH) {
        if (b === B.VOLCANO) {
          if (lmaxS(0.06, 36)) { tiles[i] = G.ROCK_C; solid[i] = 1; continue; }
        }
        if (lmaxS(0.07, 19)) { tiles[i] = G.ROCK_C; solid[i] = 1; continue; }
        if (lmaxS(0.04, 20)) { addObj(chunk, 'cactus', tx, ty); solid[i] = 1; setO(lx, ly, 0.8); continue; }
        if (lmaxS(0.035, 21)) { addObj(chunk, 'rock', tx, ty); solid[i] = 1; continue; }
        if (h(tx, ty, 22) < 0.012) { addObj(chunk, 'hazard', tx, ty); continue; }
        if (hS(23, 0.01)) { addObj(chunk, 'rebar', tx, ty); solid[i] = 1; continue; }
      } else if (g === G.SAND || g === G.WET) {
        if (lmaxS(0.03, 24)) { addObj(chunk, 'wreck', tx, ty, { v: (tx * 2 + ty) & 3 }); solid[i] = 1; setO(lx, ly, 1.6); continue; }
        if (h(tx, ty, 25) < 0.014) { addObj(chunk, 'shell', tx, ty, { x: tx * T + 8, y: ty * T + 12 }); continue; }
        if (h(tx, ty, 26) < 0.01) { addObj(chunk, 'star', tx, ty, { x: tx * T + 8, y: ty * T + 12 }); continue; }
        if (lmaxS(0.018, 27)) { addObj(chunk, 'barrel', tx, ty); solid[i] = 1; continue; }
      } else if (g === G.SNOW || g === G.SPATH) {
        if (lmaxS(0.045, 28)) { tiles[i] = G.ROCK_S; solid[i] = 1; continue; }
        if (lmaxS(0.22, 29)) { addObj(chunk, 'pine_snow', tx, ty, { v: (tx + ty) & 1 }); solid[i] = 1; setO(lx, ly, 1.0); continue; }
        if (hS(30, 0.02)) { addObj(chunk, 'crystal', tx, ty); solid[i] = 1; setO(lx, ly, 0.8); continue; }
        if (lmaxS(0.03, 31)) { addObj(chunk, 'rock_snow', tx, ty); solid[i] = 1; continue; }
        if (lmaxS(0.018, 32)) { addObj(chunk, 'wreck', tx, ty, { v: 1 }); solid[i] = 1; setO(lx, ly, 1.6); continue; }
      } else if (g === G.STAR) {
        if (lmaxS(0.05, 33)) { addObj(chunk, 'pillar', tx, ty); solid[i] = 1; setO(lx, ly, 0.8); continue; }
        if (hS(34, 0.025)) { addObj(chunk, 'crystal', tx, ty); solid[i] = 1; setO(lx, ly, 0.8); continue; }
        if (lmaxS(0.04, 35)) { addObj(chunk, 'rock', tx, ty); solid[i] = 1; continue; }
        if (lmaxS(0.02, 37)) { addObj(chunk, 'rebar', tx, ty); solid[i] = 1; continue; }
      }
    }

    // toxic foam debris on water edges
    for (let ly = 1; ly < CS - 1; ly++) for (let lx = 1; lx < CS - 1; lx++) {
      const i = idx(lx, ly), g = tiles[i];
      if (g !== G.WATER) continue;
      if (h(bx + lx, by + ly, 41) > 0.05) continue;
      const shore = !isBlockTile(tiles[i - 1]) || !isBlockTile(tiles[i + 1]) || !isBlockTile(tiles[i - CS]) || !isBlockTile(tiles[i + CS]);
      if (shore) addObj(chunk, 'lily', bx + lx, by + ly, { y: (by + ly) * T + 12 });
    }

    // 4) creature spawn descriptors — quantity, rarity and procedural chance scale with distance
    const z = zoneOfChunk(cx, cy);
    let count = 2;
    if (cd >= 1.5) count = 2 + Math.floor(rnd() * 2) + (cd > 4 ? Math.floor(rnd() * 2) : 0);
    if (cd >= 8) count += 1;
    if (cd >= 20) count += 1;
    const elsIdx = BIOMES[chunk.biome === B.WATER ? B.COAST : chunk.biome].el.map(e => EL_IDX[e]);
    for (let k = 0; k < count; k++) {
      let sp = pickSpot(16);
      if (!sp) continue;
      const lx = sp[0], ly = sp[1], tx = bx + lx, ty = by + ly;
      if (cd < 1.5) {
        const sps = [0, 1, 2];
        chunk.creatures.push({ proc: false, sp: sps[Math.floor(rnd() * 3)], seed: 0, elIdx: 0, rar: 0, tx: tx, ty: ty });
      } else {
        const pProc = Math.min(0.9, 0.2 + cd * 0.05 + z * 0.02);
        if (rnd() < pProc) {
          const w0 = Math.max(0.10, 0.84 - z * 0.115 - cd * 0.005);
          const w1 = 0.10 + z * 0.032;
          const w2 = 0.03 + z * 0.024 + cd * 0.001;
          const w3 = 0.008 + z * 0.014;
          const w4 = 0.002 + z * 0.006;
          const boost = chunk.biome === B.VOLCANO ? 1.5 : 1;
          const w = [w0, w1, w2 * boost, w3 * boost, w4 * boost];
          let sum = 0; for (const x of w) sum += x;
          let r = rnd() * sum, rar = 0;
          for (let q = 0; q < 5; q++) { r -= w[q]; if (r <= 0) { rar = q; break; } rar = q; }
          const elIdx = elsIdx.length ? elsIdx[Math.floor(rnd() * elsIdx.length)] : (Math.floor(rnd() * 6));
          const seed = ihashInt(tx, ty, SEED + 700 + k) | 0;
          chunk.creatures.push({ proc: true, sp: -1, seed: seed, elIdx: elIdx, rar: rar, tx: tx, ty: ty });
        } else {
          const list = CORE_BY_BIOME[chunk.biome === B.WATER ? B.COAST : chunk.biome];
          const spCore = list[Math.floor(rnd() * list.length)] || 0;
          chunk.creatures.push({ proc: false, sp: spCore, seed: 0, elIdx: 0, rar: 0, tx: tx, ty: ty });
        }
      }
      setO(lx, ly, 1.2);
    }

    buildMapCanvas(chunk);
    return chunk;
  }

  // ---------------------------------------------------------------- ground bake
  const GFAM = {};
  GFAM[G.GRASS] = 1; GFAM[G.FLOWER] = 1; GFAM[G.MOSS] = 1;
  GFAM[G.PATH] = 2; GFAM[G.FPATH] = 2; GFAM[G.CPATH] = 2; GFAM[G.SPATH] = 2;
  GFAM[G.SAND] = 3; GFAM[G.WET] = 3;
  GFAM[G.SNOW] = 4; GFAM[G.COBBLE] = 5; GFAM[G.RUINS] = 5; GFAM[G.CANYON] = 6; GFAM[G.ICE] = 7; GFAM[G.STAR] = 8;
  function gfam(t) { return GFAM[t] || 0; }

  function groundNear(tx, ty) {
    const cx = tx >> 4, cy = ty >> 4;
    const ch = cache.get(cx + ',' + cy);
    if (ch) return ch.tiles[(ty & 15) * CS + (tx & 15)];
    return rawTile(tx, ty);
  }

  function bakeGround(chunk) {
    const c = document.createElement('canvas'); c.width = CPX; c.height = CPX;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const tiles = chunk.tiles, bx = chunk.cx * CS, by = chunk.cy * CS;
    for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
      const i = ly * CS + lx, t = tiles[i];
      if (t === G.WATER || t === G.DEEP) continue;
      let topEdge = false;
      if (t === G.ROCK_C || t === G.ROCK_S || t === G.ROCK_G) {
        const up = ly > 0 ? tiles[i - CS] : groundNear(bx + lx, by + ly - 1);
        topEdge = up !== t;
      }
      const v = (ihash(bx + lx, by + ly, SEED + 9) * 4) | 0;
      g.drawImage(EVS.tiles(t, v, topEdge), lx * T, ly * T);
    }
    // organic edges
    for (let ly = 0; ly < CS; ly++) for (let lx = 0; lx < CS; lx++) {
      const i = ly * CS + lx, t = tiles[i], fam = gfam(t);
      if (!fam) continue;
      const tx = bx + lx, ty = by + ly;
      const nb = [[0, -1, 'top'], [1, 0, 'right'], [0, 1, 'bottom'], [-1, 0, 'left']];
      for (const d of nb) {
        const nx = tx + d[0], ny = ty + d[1];
        const nt = (nx >= bx && nx < bx + CS && ny >= by && ny < by + CS) ? tiles[(ny - by) * CS + (nx - bx)] : groundNear(nx, ny);
        const nf = gfam(nt);
        const px0 = lx * T, py0 = ly * T;
        if (fam >= 2 && nf === 1) {
          const gc = nt === G.MOSS ? '#4b5a49' : '#67675a';
          const gd = nt === G.MOSS ? '#3e4c40' : '#57584c';
          g.fillStyle = gc;
          if (d[2] === 'top') {
            g.fillRect(px0, py0, 16, 2);
            for (let k = 0; k < 16; k += 2) { const hh = ihash(tx * 16 + k, ty, SEED + 3); if (hh < 0.5) g.fillRect(px0 + k, py0 + 2, 2, 1); if (hh < 0.2) { g.fillStyle = gd; g.fillRect(px0 + k, py0, 1, 2); g.fillStyle = gc; } }
          } else if (d[2] === 'bottom') {
            g.fillRect(px0, py0 + 14, 16, 2);
            for (let k = 0; k < 16; k += 2) { const hh = ihash(tx * 16 + k, ty, SEED + 4); if (hh < 0.5) g.fillRect(px0 + k, py0 + 13, 2, 1); }
          } else if (d[2] === 'left') {
            g.fillRect(px0, py0, 2, 16);
            for (let k = 0; k < 16; k += 2) { if (ihash(tx, ty * 16 + k, SEED + 5) < 0.5) g.fillRect(px0 + 2, py0 + k, 1, 2); }
          } else {
            g.fillRect(px0 + 14, py0, 2, 16);
            for (let k = 0; k < 16; k += 2) { if (ihash(tx, ty * 16 + k, SEED + 6) < 0.5) g.fillRect(px0 + 13, py0 + k, 1, 2); }
          }
        } else if (nf === 0 && (nt === G.WATER || nt === G.DEEP) && (fam === 3 || fam === 4 || fam === 2 || fam === 5 || fam === 8)) {
          g.fillStyle = fam === 4 ? '#aebcc8' : fam === 3 ? '#8f8a62' : fam === 8 ? '#2a1a22' : '#4f6a62';
          g.globalAlpha = 0.55;
          if (d[2] === 'bottom') g.fillRect(px0, py0 + 13, 16, 3);
          else if (d[2] === 'top') g.fillRect(px0, py0, 16, 2);
          else if (d[2] === 'left') g.fillRect(px0, py0, 2, 16);
          else g.fillRect(px0 + 14, py0, 2, 16);
          g.globalAlpha = 1;
        }
      }
    }
    chunk.ground = c;
    return c;
  }

  // ---------------------------------------------------------------- public api
  function getChunk(cx, cy) {
    const k = cx + ',' + cy;
    let ch = cache.get(k);
    if (!ch) { ch = genChunk(cx, cy); cache.set(k, ch); }
    return ch;
  }
  function peekChunk(cx, cy) { return cache.get(cx + ',' + cy) || null; }
  function tileAt(tx, ty) { const ch = getChunk(tx >> 4, ty >> 4); return ch.tiles[(ty & 15) * CS + (tx & 15)]; }
  function solidAt(tx, ty) { const ch = getChunk(tx >> 4, ty >> 4); return ch.solid[(ty & 15) * CS + (tx & 15)]; }
  function walkable(tx, ty) {
    const ch = getChunk(tx >> 4, ty >> 4);
    const i = (ty & 15) * CS + (tx & 15);
    if (ch.solid[i]) return false;
    const t = ch.tiles[i];
    return t !== G.WATER && t !== G.DEEP && t !== G.LAVA;
  }
  function ground(chunk) { return chunk.ground || bakeGround(chunk); }
  function addPortal(chunk) {
    if (chunk.portal) return chunk.portal;
    const occ = new Uint8Array(TILES);
    for (const o of chunk.objects) { if (inChunk(chunk, o.tx, o.ty)) { const li = localIdx(chunk, o.tx, o.ty); occ[li] = 1; if (o.tx > chunk.cx * CS) occ[li - 1] = 1; if (o.tx < chunk.cx * CS + CS - 1) occ[li + 1] = 1; } }
    let best = null, bd = 1e9;
    for (let ly = 1; ly < CS - 1; ly++) for (let lx = 1; lx < CS - 1; lx++) {
      const i = ly * CS + lx;
      if (chunk.solid[i] || occ[i]) continue;
      const t = chunk.tiles[i];
      if (t === G.WATER || t === G.DEEP || t === G.LAVA || t === G.SAND || t === G.WET) continue;
      let open = 0;
      for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = idxN(lx + d[0], ly + d[1]); if (!chunk.solid[ni] && !isBlockTile(chunk.tiles[ni])) open++; }
      if (open < 3) continue;
      const dd = (lx - 8) * (lx - 8) + (ly - 8) * (ly - 8) + (ihash(lx, ly, SEED + 77) * 4);
      if (dd < bd) { bd = dd; best = [lx, ly]; }
    }
    if (!best) {
      best = [8, 8];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const lx = 8 + dx, ly = 8 + dy, i = ly * CS + lx;
        chunk.solid[i] = 0;
        if (isBlockTile(chunk.tiles[i])) chunk.tiles[i] = G.RUINS;
      }
      chunk.ground = null;
    }
    const tx = chunk.cx * CS + best[0], ty = chunk.cy * CS + best[1];
    const o = addObj(chunk, 'portal', tx, ty, { id: 'rift:' + chunk.key });
    chunk.portal = { id: chunk.key, tx: tx, ty: ty, x: o.x, y: o.y, obj: o };
    return chunk.portal;
  }
  function idxN(lx, ly) { return Math.max(0, Math.min(CS - 1, ly)) * CS + Math.max(0, Math.min(CS - 1, lx)); }

  function releaseFar(pcx, pcy, r) {
    for (const [k, ch] of cache) {
      if (Math.max(Math.abs(ch.cx - pcx), Math.abs(ch.cy - pcy)) > r) cache.delete(k);
    }
  }
  function eachLoaded(fn) { for (const ch of cache.values()) fn(ch); }

  window.EVW = {
    T: T, CS: CS, CPX: CPX, B: B, BIOMES: BIOMES, EL_IDX: EL_IDX, ZONES: ZONES, TOWN_THEMES: TOWN_THEMES,
    SPAWN_TX: SPAWN_TX, SPAWN_TY: SPAWN_TY,
    init: function (seed) { SEED = (seed | 0) || 20261228; cache.clear(); townCache.clear(); },
    getSeed: function () { return SEED; },
    chunk: getChunk, peek: peekChunk, tileAt: tileAt, solidAt: solidAt, walkable: walkable, rawTile: rawTile,
    biomeAtTile: biomeAtTile, chunkDist: chunkDist, chunkDistMeters: chunkDistMeters, chunkLevel: chunkLevel, tileDistFromSpawn: tileDistFromSpawn,
    zoneIndexAtDist: zoneIndexAtDist, zoneInfo: zoneInfo, levelAtDist: levelAtDist, zoneOfChunk: zoneOfChunk, zoneAtTile: zoneAtTile, zoneMult: zoneMult,
    townAtChunk: townAtChunk, inTownSafeZone: inTownSafeZone, TOWN_SAFE_PX: TOWN_SAFE_PX, SOLID_K: SOLID_K,
    ground: ground, bakeGround: bakeGround, addPortal: addPortal, releaseFar: releaseFar, eachLoaded: eachLoaded,
    MAPCOL: MAPCOL
  };
})();
