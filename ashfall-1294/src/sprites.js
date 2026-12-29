/* 재의 주파수 (ASHFALL · 129.4 MHz) — procedural pixel art (tiles, characters, creatures, objects, icons) 
 * Everything is drawn once to offscreen canvases at 1 logical pixel per pixel. */
(function () {
  'use strict';
  const EVS = {};

  // ---------------------------------------------------------------- helpers
  function cv(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return c;
  }
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function hash2(x, y, s) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s | 0) + 1, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function px(x, a, b, w, h, c) { x.fillStyle = c; x.fillRect(a | 0, b | 0, w | 0, h | 0); }
  function circ(x, cx, cy, r, c) {
    x.fillStyle = c;
    for (let py = Math.floor(cy - r); py <= Math.ceil(cy + r); py++)
      for (let pxx = Math.floor(cx - r); pxx <= Math.ceil(cx + r); pxx++) {
        const dx = pxx + 0.5 - cx, dy = py + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) x.fillRect(pxx, py, 1, 1);
      }
  }
  function ell(x, cx, cy, rx, ry, c) {
    x.fillStyle = c;
    for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++)
      for (let pxx = Math.floor(cx - rx); pxx <= Math.ceil(cx + rx); pxx++) {
        const dx = (pxx + 0.5 - cx) / rx, dy = (py + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) x.fillRect(pxx, py, 1, 1);
      }
  }
  function sil(src, col) {
    const c = cv(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function outline(src, col) {
    const s = sil(src, col);
    const o = cv(src.width, src.height), x = o.getContext('2d');
    const off = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (const d of off) x.drawImage(s, d[0], d[1]);
    x.drawImage(src, 0, 0);
    return o;
  }
  function flipH(src) {
    const c = cv(src.width, src.height), x = c.getContext('2d');
    x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
    return c;
  }
  function scale(src, s) {
    if (s === 1) return src;
    const c = cv(src.width * s, src.height * s), x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function tint(src, col) { return sil(src, col); }

  EVS.cv = cv; EVS.px = px; EVS.circ = circ; EVS.ell = ell;
  EVS.outline = outline; EVS.flipH = flipH; EVS.scale = scale; EVS.tint = tint; EVS.hash2 = hash2;

  // ---------------------------------------------------------------- ground ids
  const G = EVS.G = {
    GRASS: 0, FLOWER: 1, MOSS: 2, FPATH: 3, PATH: 4, COBBLE: 5, SAND: 6, WET: 7, SNOW: 8, SPATH: 9,
    CANYON: 10, CPATH: 11, RUINS: 12, ICE: 13, BRIDGE_H: 14, BRIDGE_V: 15, WATER: 16, DEEP: 17,
    ROCK_C: 18, ROCK_S: 19, ROCK_G: 20, LAVA: 21, STAR: 22
  };
  const WATER_COL = EVS.WATER_COL = {
    shallow: { base: '#3f7a74', light: '#5e9a90', dark: '#336660', foam: '#c4ded6' },
    deep: { base: '#255856', light: '#377472', dark: '#1c4444', foam: '#9cc4be' },
    ice: { base: '#8fc0c8', light: '#d6f2f4', dark: '#6a9aa6', foam: '#eefcfc' }
  };

  // ---------------------------------------------------------------- tiles
  function grassBase(x, r) {
    px(x, 0, 0, 16, 16, '#67675a');
    for (let i = 0; i < 10; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, r() < 0.5 ? '#767667' : '#57584c');
  }
  function tuft(x, tx, ty, c1, c2) {
    px(x, tx, ty, 1, 3, c1); px(x, tx - 1, ty + 1, 1, 2, c2); px(x, tx + 1, ty + 2, 1, 1, c2); px(x, tx, ty, 1, 1, '#a2a070');
  }
  function makeTile(type, v) {
    const c = cv(16, 16), x = c.getContext('2d');
    const r = rng(type * 977 + v * 131 + 7);
    switch (type) {
      case G.GRASS: { // 잿빛 초원
        grassBase(x, r);
        if (v < 4) tuft(x, 3 + ((r() * 10) | 0), 4 + ((r() * 8) | 0), '#8b8a5e', '#76764e');
        if (v === 5) tuft(x, 10, 9, '#8b8a5e', '#76764e');
        if (v === 2) { px(x, 11, 3, 2, 1, '#3d3e36'); px(x, 12, 4, 1, 1, '#2e2f2a'); }
        break;
      }
      case G.FLOWER: { // 불씨풀
        px(x, 0, 0, 16, 16, '#64645a');
        for (let i = 0; i < 8; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, r() < 0.5 ? '#74746a' : '#55564e');
        const cols = [['#ff7a4a', '#ffd27a'], ['#ffb03a', '#fff0a0'], ['#ff5a4a', '#ffb07a'], ['#d86a2a', '#ffcf6a']];
        const n = 1 + ((r() * 2) | 0);
        for (let i = 0; i < n; i++) {
          const fx = 3 + ((r() * 10) | 0), fy = 4 + ((r() * 8) | 0);
          const cc = cols[(r() * 4) | 0];
          px(x, fx, fy + 2, 1, 2, '#5c6a4a');
          px(x, fx - 1, fy, 1, 1, cc[0]); px(x, fx + 1, fy, 1, 1, cc[0]); px(x, fx, fy - 1, 1, 1, cc[0]); px(x, fx, fy + 1, 1, 1, cc[0]);
          px(x, fx, fy, 1, 1, cc[1]);
        }
        break;
      }
      case G.MOSS: { // 오염 이끼·잔해
        px(x, 0, 0, 16, 16, '#4b5a49');
        for (let i = 0; i < 12; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, r() < 0.5 ? '#3e4c40' : '#5b6b56');
        if (v % 2 === 0) { const tx = 3 + ((r() * 10) | 0), ty = 4 + ((r() * 8) | 0); px(x, tx, ty, 3, 1, '#7a5a3c'); px(x, tx + 1, ty + 1, 1, 2, '#5e4530'); }
        if (v === 3) { px(x, 5, 6, 2, 1, '#8f9a6a'); px(x, 11, 12, 2, 1, '#8f9a6a'); }
        if (v === 1) { px(x, 8, 8, 2, 2, '#2f3e36'); px(x, 9, 9, 1, 1, '#8ff0a8'); }
        break;
      }
      case G.FPATH: { // 먼지 길
        px(x, 0, 0, 16, 16, '#7c6a52');
        for (let i = 0; i < 8; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, r() < 0.5 ? '#8e7b60' : '#675640');
        if (v % 2) px(x, 4 + ((r() * 6) | 0), 5 + ((r() * 6) | 0), 2, 1, '#5c4b36');
        if (v === 2) px(x, 10, 11, 2, 1, '#8b8a5e');
        break;
      }
      case G.PATH: { // 갈라진 아스팔트
        px(x, 0, 0, 16, 16, '#5b5e65');
        for (let i = 0; i < 9; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, r() < 0.5 ? '#6c7078' : '#4a4d54');
        const cy = 3 + ((r() * 10) | 0); px(x, 0, cy, 7, 1, '#2f3238'); px(x, 7, cy, 1, 2, '#2f3238'); px(x, 9, (cy + 7) % 14 + 1, 5, 1, '#2f3238');
        if (v % 3 === 0) px(x, 5 + ((r() * 7) | 0), 9 + ((r() * 4) | 0), 3, 1, '#a88f3a');
        break;
      }
      case G.COBBLE: { // 거점 철판 바닥
        px(x, 0, 0, 16, 16, '#3d4046');
        const plates = [[0, 0, 7, 7], [8, 0, 8, 7], [0, 8, 4, 8], [5, 8, 7, 8], [13, 8, 3, 8]];
        for (const b of plates) { px(x, b[0] + 1, b[1] + 1, b[2] - 1, b[3] - 1, '#555961'); px(x, b[0] + 1, b[1] + 1, b[2] - 1, 1, '#6a6f78'); px(x, b[0] + 1, b[1] + b[3] - 1, b[2] - 1, 1, '#454950'); }
        px(x, 2, 2, 1, 1, '#8a8f98'); px(x, 5, 2, 1, 1, '#8a8f98'); px(x, 10, 2, 1, 1, '#8a8f98');
        if (v % 2) px(x, 6 + ((r() * 5) | 0), 10 + ((r() * 4) | 0), 2, 1, '#7a5a3a');
        break;
      }
      case G.SAND: { // 방사능 모래·사구
        px(x, 0, 0, 16, 16, '#b09a6a');
        for (let i = 0; i < 9; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, r() < 0.5 ? '#c4ae7c' : '#97825a');
        const ry = 4 + ((r() * 8) | 0); px(x, 3, ry, 5, 1, '#a08a5c'); px(x, 9, (ry + 3) % 14 + 1, 4, 1, '#a08a5c');
        if (v === 3) { px(x, 6, 7, 2, 2, '#b8d84a'); px(x, 7, 7, 1, 1, '#e6f78a'); }
        break;
      }
      case G.WET: { // 오염된 갯벌
        px(x, 0, 0, 16, 16, '#56624c');
        for (let i = 0; i < 10; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, r() < 0.5 ? '#4a5642' : '#66745a');
        px(x, 3 + ((r() * 6) | 0), 7 + ((r() * 5) | 0), 4, 1, '#8fa86a');
        if (v % 2) px(x, 9 + ((r() * 4) | 0), 10 + ((r() * 4) | 0), 2, 1, '#a8c47a');
        break;
      }
      case G.SNOW: { // 동결 지대
        px(x, 0, 0, 16, 16, '#c2ced8');
        for (let i = 0; i < 9; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, r() < 0.6 ? '#dbe6ee' : '#a9b8c6');
        if (v % 2 === 0) px(x, 4 + ((r() * 8) | 0), 5 + ((r() * 7) | 0), 3, 1, '#a3b4c4');
        if (v === 1) { px(x, 8, 4, 1, 5, '#93a6b6'); px(x, 9, 8, 3, 1, '#93a6b6'); }
        break;
      }
      case G.SPATH: { // 얼어붙은 도로
        px(x, 0, 0, 16, 16, '#aebcc8');
        for (let i = 0; i < 6; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, '#98a8b6');
        px(x, 0, 6, 16, 1, '#8798a8'); px(x, v % 2 ? 5 : 10, 0, 1, 7, '#8798a8'); px(x, v % 2 ? 11 : 3, 7, 1, 9, '#8798a8');
        break;
      }
      case G.CANYON: { // 방사능 협곡
        px(x, 0, 0, 16, 16, '#a9683f');
        for (let i = 0; i < 9; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, r() < 0.5 ? '#c07e50' : '#8a5230');
        if (v % 2 === 0) { const cx = 4 + ((r() * 7) | 0), cy = 4 + ((r() * 7) | 0); px(x, cx, cy, 1, 2, '#74432a'); px(x, cx + 1, cy + 2, 2, 1, '#74432a'); }
        if (v === 2) px(x, 10, 5, 2, 1, '#b8d84a');
        break;
      }
      case G.CPATH: {
        px(x, 0, 0, 16, 16, '#c0824f');
        for (let i = 0; i < 6; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, '#d49a64');
        px(x, 0, 7, 16, 1, '#8a5a36'); px(x, v % 2 ? 8 : 4, 8, 1, 8, '#8a5a36');
        break;
      }
      case G.RUINS: { // 균열 콘크리트
        px(x, 0, 0, 16, 16, '#666970');
        px(x, 0, 0, 16, 1, '#7c808a'); px(x, 0, 7, 16, 1, '#3f4248'); px(x, 7, 0, 1, 8, '#3f4248'); px(x, 15, 8, 1, 8, '#3f4248');
        for (let i = 0; i < 4; i++) px(x, (r() * 14) | 0, (r() * 14) | 0, 1, 1, r() < 0.5 ? '#585b62' : '#767a84');
        if (v % 3 === 0) { px(x, 9, 10, 1, 2, '#8a5a3a'); px(x, 10, 12, 2, 1, '#8a5a3a'); }
        if (v === 2) px(x, 3, 4, 2, 1, '#939aa6');
        break;
      }
      case G.ICE: { // 독성 빙판
        px(x, 0, 0, 16, 16, '#86bcc4');
        for (let i = 0; i < 4; i++) { const ry = 2 + ((r() * 12) | 0), sx = (r() * 8) | 0; px(x, sx, ry, 5, 1, '#c8ecee'); px(x, sx + 5, ry + 1, 3, 1, '#639aa6'); }
        break;
      }
      case G.BRIDGE_H: { // 녹슨 철교
        px(x, 0, 0, 16, 16, '#7a5a46');
        for (let i = 0; i < 16; i += 4) px(x, i, 3, 1, 10, '#4e3628');
        for (let i = 2; i < 16; i += 4) px(x, i, 3, 1, 10, '#9a7352');
        px(x, 0, 0, 16, 2, '#3f2c22'); px(x, 0, 14, 16, 2, '#3f2c22');
        px(x, 0, 2, 16, 1, '#624534'); px(x, 0, 13, 16, 1, '#2c1e16');
        px(x, 3, 0, 2, 2, '#b08a62'); px(x, 11, 0, 2, 2, '#b08a62'); px(x, 3, 14, 2, 2, '#b08a62'); px(x, 11, 14, 2, 2, '#b08a62');
        break;
      }
      case G.BRIDGE_V: {
        px(x, 0, 0, 16, 16, '#7a5a46');
        for (let i = 0; i < 16; i += 4) px(x, 3, i, 10, 1, '#4e3628');
        for (let i = 2; i < 16; i += 4) px(x, 3, i, 10, 1, '#9a7352');
        px(x, 0, 0, 2, 16, '#3f2c22'); px(x, 14, 0, 2, 16, '#3f2c22');
        px(x, 2, 0, 1, 16, '#624534'); px(x, 13, 0, 1, 16, '#2c1e16');
        px(x, 0, 3, 2, 2, '#b08a62'); px(x, 0, 11, 2, 2, '#b08a62'); px(x, 14, 3, 2, 2, '#b08a62'); px(x, 14, 11, 2, 2, '#b08a62');
        break;
      }
      case G.ROCK_C:
      case G.ROCK_S:
      case G.ROCK_G: {
        const top = v === 1;
        let base, l1, l2, dk, topC, topD;
        if (type === G.ROCK_C) { base = '#8a4a3a'; l1 = '#a85f48'; l2 = '#6a3428'; dk = '#4e241c'; topC = '#c98a66'; topD = '#a86a4c'; }
        else if (type === G.ROCK_S) { base = '#47505e'; l1 = '#5e6a7c'; l2 = '#343c48'; dk = '#252c36'; topC = '#dbe6ee'; topD = '#b4c4d2'; }
        else { base = '#5f6168'; l1 = '#7c7f88'; l2 = '#484a50'; dk = '#33353a'; topC = '#8f929c'; topD = '#757882'; }
        px(x, 0, 0, 16, 16, base);
        for (let i = 0; i < 5; i++) {
          const bx = 1 + ((r() * 11) | 0), by = top ? 4 + ((r() * 8) | 0) : 2 + ((r() * 10) | 0);
          px(x, bx, by, 3 + ((r() * 3) | 0), 2, r() < 0.5 ? l1 : l2);
        }
        px(x, 3, top ? 8 : 4, 1, 5, dk); px(x, 11, top ? 6 : 10, 1, 4, dk); px(x, 6, 12, 3, 1, dk);
        if (top) {
          px(x, 0, 0, 16, 2, topC); px(x, 0, 2, 16, 1, topD);
          px(x, 2, 3, 2, 1, topD); px(x, 9, 3, 3, 1, topD); px(x, 0, 3, 16, 1, l1);
        } else px(x, 0, 0, 16, 1, l1);
        px(x, 0, 15, 16, 1, dk);
        break;
      }
      case G.LAVA: { // 붉은 균열 용융지
        px(x, 0, 0, 16, 16, '#261012');
        for (let i = 0; i < 5; i++) px(x, (r() * 14) | 0, (r() * 14) | 0, 2 + ((r() * 3) | 0), 2, r() < 0.5 ? '#a82a18' : '#6e1a12');
        const bx = 2 + ((r() * 7) | 0), by = 3 + ((r() * 7) | 0);
        px(x, bx, by, 6, 4, '#e8431a'); px(x, bx + 1, by + 1, 4, 2, '#ff8a2a'); px(x, bx + 2, by + 1, 2, 1, '#ffe066');
        px(x, bx + 7, by + 4, 3, 2, '#c0321a'); px(x, bx - 1, by + 5, 2, 1, '#ff8a2a');
        if (v % 2) px(x, (r() * 13) | 0, (r() * 13) | 0, 2, 1, '#ffb02a');
        px(x, 0, 0, 16, 1, '#1a0a0c');
        break;
      }
      case G.STAR: { // 그을린 균열 지대
        px(x, 0, 0, 16, 16, '#2f1f28');
        for (let i = 0; i < 7; i++) px(x, (r() * 16) | 0, (r() * 16) | 0, 1, 1, r() < 0.5 ? '#422c38' : '#22141c');
        px(x, 0, 0, 16, 1, '#5a2e3c'); px(x, 0, 0, 1, 16, '#5a2e3c');
        px(x, 0, 15, 16, 1, '#180c12'); px(x, 15, 0, 1, 16, '#180c12');
        const sx = 3 + ((r() * 9) | 0), sy = 3 + ((r() * 9) | 0);
        px(x, sx, sy - 1, 1, 3, '#ff6a4a'); px(x, sx - 1, sy, 3, 1, '#ff6a4a'); px(x, sx, sy, 1, 1, '#ffe0a8');
        if (v % 2 === 0) { px(x, (r() * 13) | 0, (r() * 13) | 0, 1, 1, '#a8485a'); px(x, (r() * 13) | 0, (r() * 13) | 0, 1, 1, '#ff8f6a'); }
        if (v === 3) { px(x, 4, 11, 5, 1, '#6a2a38'); px(x, 6, 10, 1, 3, '#6a2a38'); px(x, 7, 11, 1, 1, '#ff9a7a'); }
        break;
      }
      default: px(x, 0, 0, 16, 16, '#ff00ff');
    }
    return c;
  }

  const tileCache = {};
  EVS.tiles = function (type, variant, topEdge) {
    let arr = tileCache[type];
    if (!arr) { arr = tileCache[type] = []; }
    let i = topEdge ? 4 : (variant | 0) % 4;
    if (!arr[i]) arr[i] = makeTile(type, i);
    return arr[i];
  };

  // ---------------------------------------------------------------- humanoids
  const HUMAN_PAL = {
    hero: { o: '#16181e', H: '#7a5a36', h: '#563e24', s: '#f0c498', S: '#d09c70', e: '#20242e', g: '#b85a2a', G: '#e07a3a', d: '#7a3418', y: '#ffe08a', Y: '#d9a12e', b: '#3a3a40', B: '#ffd24a', p: '#3a3e48', P: '#25282f', f: '#3a3028', F: '#5a4a3a' },
    villagerA: { o: '#1f2530', H: '#5a4632', h: '#3f3022', s: '#f8cfa0', S: '#e0a878', e: '#20242e', g: '#3f7fd6', G: '#6aa6f4', d: '#2a5ca8', y: '#fff3d0', Y: '#e0cfa4', b: '#5c4026', B: '#d8b04a', p: '#6b6a4a', P: '#4c4b33', f: '#5a3a22', F: '#7a5230' },
    villagerB: { o: '#1f2530', H: '#b05a3a', h: '#8a3f28', s: '#fbd6ae', S: '#e3aa80', e: '#20242e', g: '#e86a8a', G: '#ff9ab4', d: '#b84a68', y: '#fff0e0', Y: '#e8cbb4', b: '#7a4a6a', B: '#ffe08a', p: '#8a5a7a', P: '#6a4260', f: '#6b3a4a', F: '#8a5062' },
    ranger: { o: '#1f2530', H: '#3f7a4a', h: '#2c5c36', s: '#f2c494', S: '#d8a070', e: '#20242e', g: '#3e8a52', G: '#62b672', d: '#2a6640', y: '#d8b04a', Y: '#b08830', b: '#5c4026', B: '#e8c04a', p: '#4a5a3a', P: '#33412a', f: '#4a3320', F: '#66482e' },
    traveler: { o: '#1f2530', H: '#e8c060', h: '#c89a3a', s: '#f8cfa0', S: '#e0a878', e: '#20242e', g: '#e29a3c', G: '#f6c26a', d: '#b07626', y: '#fff3d0', Y: '#d9c090', b: '#6a4a2c', B: '#f2cc4a', p: '#4a5a78', P: '#33425c', f: '#5a3a22', F: '#7a5230' },
    hermit: { o: '#1f2530', H: '#d8dbe4', h: '#a8b0c0', s: '#f2c494', S: '#d8a070', e: '#20242e', g: '#4a6ac8', G: '#7596e8', d: '#334c9a', y: '#e8f0ff', Y: '#b8c8e8', b: '#3a4a7a', B: '#c8d8f8', p: '#3a4a7a', P: '#2a3860', f: '#33384a', F: '#4a5068' },
    smith: { o: '#1f2530', H: '#8a8f9a', h: '#5f646e', s: '#e8b484', S: '#c89464', e: '#20242e', g: '#8a5a36', G: '#b07c50', d: '#5e3a20', y: '#e8e0d0', Y: '#c8bda8', b: '#3f2c1c', B: '#d8b04a', p: '#3a3f4e', P: '#262a36', f: '#3a2a1c', F: '#56402c' },
    roan: { o: '#1f2530', H: '#d8dbe4', h: '#a8b0c0', s: '#f0c8a0', S: '#d8a878', e: '#20242e', g: '#3f6a4a', G: '#5c8f66', d: '#2a4a34', y: '#e8e0c8', Y: '#c8b894', b: '#5c4026', B: '#d8b04a', p: '#4a4a3a', P: '#33332a', f: '#4a3320', F: '#66482e' },
    miru: { o: '#16181e', H: '#3fc0b8', h: '#2a9992', s: '#f8d4b0', S: '#e0b080', e: '#20242e', g: '#4a6a8c', G: '#78a0c4', d: '#294a68', y: '#8ff0c8', Y: '#4ab89a', b: '#3a4a5a', B: '#8ff0c8', p: '#33404c', P: '#232d38', f: '#2e343e', F: '#464e5a' },
    vendor: { o: '#16181e', H: '#4a4038', h: '#2e2822', s: '#f0c498', S: '#d09c70', e: '#20242e', g: '#6a7a4a', G: '#93a66a', d: '#434e2c', y: '#ffd27a', Y: '#d9a12e', b: '#5a4a2c', B: '#e8c04a', p: '#4a4038', P: '#332c24', f: '#3a3028', F: '#5a4a3a' },
    mechanic: { o: '#16181e', H: '#5a5560', h: '#3a3640', s: '#e8b484', S: '#c89464', e: '#20242e', g: '#8a5a36', G: '#b07c50', d: '#5e3a20', y: '#e8e0d0', Y: '#c8bda8', b: '#3f2c1c', B: '#d8b04a', p: '#3a3f4e', P: '#262a36', f: '#3a2a1c', F: '#56402c' },
    medic: { o: '#16181e', H: '#d8dbe4', h: '#a8b0c0', s: '#f4d0ac', S: '#dcae84', e: '#20242e', g: '#d8d2c0', G: '#f4efe0', d: '#a8a08a', y: '#ffd84a', Y: '#e0b03a', b: '#6a6a5a', B: '#ff5a4a', p: '#5a6058', P: '#3e443c', f: '#4a4a44', F: '#66665e' },
    radioman: { o: '#16181e', H: '#3a3e48', h: '#262a32', s: '#f0c498', S: '#d09c70', e: '#20242e', g: '#3e5a6a', G: '#6a8ea0', d: '#263c48', y: '#8ff0c8', Y: '#4ab89a', b: '#39424c', B: '#8ff0c8', p: '#333a44', P: '#22272e', f: '#2e3238', F: '#464a52' },
    guard: { o: '#16181e', H: '#3a3e34', h: '#24261e', s: '#f0c498', S: '#d09c70', e: '#20242e', g: '#4a5a3a', G: '#6b8052', d: '#2e3a24', y: '#ffd84a', Y: '#d9a12e', b: '#33352c', B: '#ffd84a', p: '#3a3e34', P: '#262a22', f: '#2e2a22', F: '#4a4436' },
    scav: { o: '#16181e', H: '#6a5038', h: '#44321f', s: '#f0c498', S: '#d09c70', e: '#20242e', g: '#8a6a3a', G: '#b08a52', d: '#5e4526', y: '#e8e0d0', Y: '#c8bda8', b: '#4a3a2a', B: '#ffb04a', p: '#4a443a', P: '#332e28', f: '#3a3028', F: '#5a4a3a' },
    survivorA: { o: '#16181e', H: '#4a4a56', h: '#30303a', s: '#f0c498', S: '#d09c70', e: '#20242e', g: '#5a6a7a', G: '#8098ac', d: '#3a4856', y: '#d8d2c0', Y: '#b0a890', b: '#4a4438', B: '#ffd27a', p: '#3e4852', P: '#2a323a', f: '#33302a', F: '#4e4a40' },
    survivorB: { o: '#16181e', H: '#8a5a3a', h: '#603e26', s: '#f8d4b0', S: '#e0b080', e: '#20242e', g: '#7a5a6a', G: '#a47f92', d: '#523a46', y: '#ffd27a', Y: '#d9a12e', b: '#4a3a4a', B: '#ffcf6a', p: '#4a3e48', P: '#332a32', f: '#3a2e34', F: '#56444c' }
  };
  EVS.HUMAN_PAL = HUMAN_PAL;

  const DOWN_BASE = [
    '................',
    '.....oooooo.....',
    '....oHHHHHHo....',
    '...oHHhhhhHHo...',
    '...oHhhhhhhho...',
    '...ohssssssho...',
    '...oseesseeso...',
    '...osssssssso...',
    '....oSSSSSSo....',
    '...oyYYYYYYyo...',
    '..oGGggggggddo..',
    '..oGggggggggdo..',
    '..osGggggggdso..',
    '...obbbbBBbbo...',
    '...odggggggdo...'
  ];
  const UP_BASE = [
    '................',
    '.....oooooo.....',
    '....oHHHHHHo....',
    '...oHHhhhhHHo...',
    '...oHhhhhhhho...',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '....oSSSSSSo....',
    '...oyYYYYYYyo...',
    '..oGGggggggddo..',
    '..oGggggggggdo..',
    '..osGggggggdso..',
    '...obbbbBBbbo...',
    '...odggggggdo...'
  ];
  const SIDE_BASE = [
    '................',
    '....oooooo......',
    '...oHHHHHHo.....',
    '..oHHhhhhHHo....',
    '..oHhhhhhhho....',
    '..ohhhsssso.....',
    '..ohhhsesso.....',
    '..ohhsssso......',
    '...oSSSSSo......',
    '...oyYYYYyo.....',
    '..oGGggggddo....',
    '..oGggggggdo....',
    '..osGgggggso....',
    '...obbbbBBbo....',
    '...odggggggo....'
  ];
  const LEGS = {
    down: [
      ['...oppp..pppo...', '...oPPP..PPPo...', '..offff..ffffo..'],
      ['...oPPP..pppo...', '...offf..PPPo...', '..offff.........'],
      ['...oppp..PPPo...', '...oPPP..fffo...', '.........ffffo..']
    ],
    up: [
      ['...oppp..pppo...', '...oPPP..PPPo...', '..offff..ffffo..'],
      ['...oPPP..pppo...', '...offf..PPPo...', '..offff.........'],
      ['...oppp..PPPo...', '...oPPP..fffo...', '.........ffffo..']
    ],
    side: [
      ['...oppppppo.....', '...oPPPPPPo.....', '..offfffffo.....'],
      ['..oppp..ppppo...', '..offf..PPPo....', '........ffffo...'],
      ['..oppp..ppppo...', '..oPPP..offfo...', '..offfo.........']
    ]
  };

  function matToCanvas(rows, pal, w, h) {
    const c = cv(w || 16, h || 18), x = c.getContext('2d');
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length && i < c.width; i++) {
        const ch = row[i];
        if (ch === '.' || ch === ' ') continue;
        const col = pal[ch];
        if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); }
      }
    }
    return c;
  }
  function buildDir(base, legs, pal) {
    const out = [];
    const n = legs.length >= 3 ? 3 : 1;
    for (let f = 0; f < n; f++) {
      out.push(matToCanvas(base.concat(legs[f]), pal, 16, 18));
    }
    return out;
  }

  // player: dirs 0 down, 1 left, 2 up, 3 right
  (function buildPlayer() {
    const P = HUMAN_PAL.hero;
    const d = buildDir(DOWN_BASE, LEGS.down, P);
    const u = buildDir(UP_BASE, LEGS.up, P);
    const s = buildDir(SIDE_BASE, LEGS.side, P);
    const l = s.map(flipH);
    EVS.player = { 0: d, 1: l, 2: u, 3: s };
    EVS.playerWhite = {};
    for (const dir of [0, 1, 2, 3]) EVS.playerWhite[dir] = EVS.player[dir].map(c => tint(c, '#ffffff'));
  })();

  EVS.makeNpc = function (style) {
    const P = HUMAN_PAL[style] || HUMAN_PAL.villagerA;
    const d = buildDir(DOWN_BASE, [LEGS.down[0]], P)[0];
    const u = buildDir(UP_BASE, [LEGS.up[0]], P)[0];
    const r = buildDir(SIDE_BASE, [LEGS.side[0]], P)[0];
    return { 0: d, 1: flipH(r), 2: u, 3: r };
  };

  // ---------------------------------------------------------------- creatures
  const EL = EVS.EL = {
    fire: { ko: '불', c: '#ff7b3a', c2: '#ffd166', dk: '#a83f1c', light: '#ffe3c2', strong: ['grass', 'ice'] },
    water: { ko: '물', c: '#3aa7ff', c2: '#bfe8ff', dk: '#1e6bb0', light: '#d8f0ff', strong: ['fire', 'rock'] },
    grass: { ko: '풀', c: '#4fbf52', c2: '#b6f08a', dk: '#267a3a', light: '#e0f8cc', strong: ['water', 'rock'] },
    ice: { ko: '얼음', c: '#7fe0f0', c2: '#e6fdff', dk: '#3b95ad', light: '#e0fbff', strong: ['grass', 'wind'] },
    rock: { ko: '바위', c: '#b98556', c2: '#e6c79c', dk: '#744f32', light: '#f0dfc6', strong: ['fire', 'ice'] },
    wind: { ko: '바람', c: '#7fd4b8', c2: '#e6fff4', dk: '#3f8f7a', light: '#e0fff4', strong: ['grass', 'water'] }
  };
  const EL_ORDER = ['fire', 'water', 'grass', 'ice', 'rock', 'wind'];
  EVS.EL_ORDER = EL_ORDER;
  EVS.matchup = function (atkEl, defEl) {
    if (!atkEl || !defEl) return 1;
    if (EL[atkEl].strong.indexOf(defEl) >= 0) return 1.6;
    if (EL[defEl].strong.indexOf(atkEl) >= 0) return 0.65;
    return 1;
  };

  // SPECIES order: 0..13
  EVS.SPECIES = [
    { id: 0, ko: '재슬라임', el: 'grass', biome: 'meadow', hp: 3, spd: 24, dmg: 1, xp: 4, coins: [1, 2], ai: 'hop' },
    { id: 1, ko: '먼지토끼', el: 'grass', biome: 'meadow', hp: 3, spd: 36, dmg: 1, xp: 5, coins: [1, 2], ai: 'hop' },
    { id: 2, ko: '녹슨새', el: 'wind', biome: 'meadow', hp: 2, spd: 34, dmg: 1, xp: 5, coins: [1, 3], ai: 'melee' },
    { id: 3, ko: '잿빛곰', el: 'grass', biome: 'forest', hp: 5, spd: 18, dmg: 1, xp: 7, coins: [2, 3], ai: 'melee' },
    { id: 4, ko: '도깨불', el: 'fire', biome: 'forest', hp: 3, spd: 24, dmg: 1, xp: 6, coins: [2, 3], ai: 'shoot', shot: 'fire' },
    { id: 5, ko: '포자요정', el: 'grass', biome: 'forest', hp: 3, spd: 20, dmg: 1, xp: 6, coins: [1, 3], ai: 'shoot', shot: 'grass' },
    { id: 6, ko: '독성게', el: 'water', biome: 'coast', hp: 3, spd: 30, dmg: 1, xp: 6, coins: [2, 3], ai: 'hop' },
    { id: 7, ko: '장갑조개', el: 'water', biome: 'coast', hp: 4, spd: 10, dmg: 1, xp: 6, coins: [2, 4], ai: 'shoot', shot: 'water' },
    { id: 8, ko: '경계새', el: 'wind', biome: 'coast', hp: 2, spd: 36, dmg: 1, xp: 6, coins: [1, 3], ai: 'melee' },
    { id: 9, ko: '사구여우', el: 'rock', biome: 'canyon', hp: 3, spd: 34, dmg: 1, xp: 6, coins: [2, 3], ai: 'melee' },
    { id: 10, ko: '용암도마뱀', el: 'fire', biome: 'canyon', hp: 4, spd: 26, dmg: 1, xp: 7, coins: [2, 4], ai: 'shoot', shot: 'fire' },
    { id: 11, ko: '콘크리트 골렘', el: 'rock', biome: 'canyon', hp: 6, spd: 14, dmg: 1, xp: 10, coins: [3, 5], ai: 'slam' },
    { id: 12, ko: '동결늑대', el: 'ice', biome: 'frost', hp: 4, spd: 34, dmg: 1, xp: 8, coins: [2, 4], ai: 'melee' },
    { id: 13, ko: '결빙펭귄', el: 'ice', biome: 'frost', hp: 3, spd: 24, dmg: 1, xp: 7, coins: [2, 3], ai: 'shoot', shot: 'ice' }
  ];

  function drawCreature(id, f) {
    const c = cv(18, 18), x = c.getContext('2d');
    const OL = '#1f2530', EYE = '#20242e';
    switch (id) {
      case 0: { // 풀슬라임
        const g = '#57cc64', gl = '#a6f29a';
        if (f === 0) { ell(x, 9, 11.5, 5.5, 4.3, g); ell(x, 9, 12.6, 3.8, 2.5, gl); ell(x, 6.2, 9.8, 1.8, 1.1, gl); }
        else { ell(x, 9, 12.6, 6.2, 3.3, g); ell(x, 9, 13.3, 4.3, 1.9, gl); }
        px(x, 5, 10, 2, 2, '#ffffff'); px(x, 11, 10, 2, 2, '#ffffff'); px(x, 6, 11, 1, 1, EYE); px(x, 12, 11, 1, 1, EYE);
        px(x, 8, 4, 2, 3, '#3f9a48'); px(x, 6, 3, 2, 2, '#7ee06e'); px(x, 10, 4, 2, 2, '#7ee06e');
        break;
      }
      case 1: { // 꽃토끼
        const cm = '#fff5e2', cr = '#e6d0b0', pk = '#ff9fb8';
        if (f === 0) {
          ell(x, 9, 12.8, 3.8, 3.1, cm); ell(x, 9, 8.6, 3.9, 3.3, cm);
          px(x, 5, 1, 2, 6, cm); px(x, 11, 1, 2, 6, cm); px(x, 5, 2, 1, 3, pk); px(x, 12, 2, 1, 3, pk);
        } else {
          ell(x, 9, 13.2, 4.2, 2.7, cm); ell(x, 9, 9.0, 3.9, 3.1, cm);
          px(x, 4, 2, 2, 6, cm); px(x, 12, 2, 2, 6, cm); px(x, 4, 3, 1, 3, pk); px(x, 13, 3, 1, 3, pk);
        }
        px(x, 6, 8, 1, 2, EYE); px(x, 11, 8, 1, 2, EYE); px(x, 9, 10, 1, 1, pk);
        px(x, 7, 12, 4, 1, '#58b85a'); px(x, 5, 3, 2, 2, '#ffd24a'); px(x, 4, 2, 1, 1, pk); px(x, 6, 2, 1, 1, pk);
        px(x, 6, 15, 2, 1, cr); px(x, 10, 15, 2, 1, cr);
        break;
      }
      case 2: { // 황금새
        const g = '#ffd24a', gd = '#e8a52c', gl = '#fff3b0', or = '#ff8a3a';
        ell(x, 9, f === 0 ? 10.6 : 11.0, 4.2, 3.7, g); ell(x, 9, 12.2, 2.8, 2.1, gl);
        if (f === 0) { ell(x, 4.2, 8, 1.9, 3, gd); ell(x, 13.8, 8, 1.9, 3, gd); }
        else { px(x, 1, 10, 3, 2, gd); px(x, 14, 10, 3, 2, gd); px(x, 1, 9, 2, 1, gd); px(x, 15, 9, 2, 1, gd); }
        px(x, 8, 4, 2, 2, gd); px(x, 9, 10, 2, 1, or); px(x, 9, 11, 2, 1, or);
        px(x, 6, 9, 1, 2, EYE); px(x, 12, 9, 1, 2, EYE); px(x, 8, 15, 3, 2, gd);
        px(x, 7, 15, 1, 1, or); px(x, 11, 15, 1, 1, or);
        break;
      }
      case 3: { // 이끼곰
        const fur = '#9a6b3f', dk = '#7a5230', moss = '#5fa84f', ml = '#86d06e', tan = '#e6c79a';
        ell(x, 9, f === 0 ? 12.5 : 13.0, 5.2, 3.7, fur);
        ell(x, 9, 10.6, 4.6, 2.6, moss); px(x, 6, 9, 1, 1, ml); px(x, 11, 9, 1, 1, ml); px(x, 9, 8, 1, 1, ml); px(x, 12, 11, 1, 1, ml);
        ell(x, 9, f === 0 ? 8 : 8.4, 4.1, 3.3, fur);
        circ(x, 5, 4.6, 1.7, fur); circ(x, 13, 4.6, 1.7, fur); px(x, 5, 4, 1, 1, tan); px(x, 12, 4, 1, 1, tan);
        ell(x, 9, 9.8, 2, 1.4, tan); px(x, 9, 9, 1, 1, '#3a2a1e');
        px(x, 6, 7, 1, 2, EYE); px(x, 12, 7, 1, 2, EYE);
        px(x, 4, 15, 2, 1, tan); px(x, 12, 15, 2, 1, tan);
        break;
      }
      case 4: { // 도깨불
        const b = '#4c2a3c', be = '#7c3d3a', fo = '#ff7b33', fy = '#ffe066', fr = '#e0462c';
        ell(x, 9, f === 0 ? 12 : 12.4, 4.1, 3.5, b); px(x, 3, 11, 2, 2, b); px(x, 13, 11, 2, 2, b); ell(x, 9, 13, 2.2, 1.6, be);
        if (f === 0) { px(x, 8, 2, 2, 3, fr); px(x, 6, 4, 2, 3, fo); px(x, 10, 4, 2, 3, fo); px(x, 8, 4, 2, 4, fy); px(x, 7, 6, 4, 2, fo); px(x, 9, 5, 1, 3, fy); }
        else { px(x, 8, 1, 2, 3, fr); px(x, 5, 4, 2, 2, fo); px(x, 11, 3, 2, 3, fo); px(x, 8, 3, 2, 4, fy); px(x, 7, 6, 4, 2, fo); }
        px(x, 6, 10, 2, 2, fy); px(x, 10, 10, 2, 2, fy); px(x, 7, 11, 1, 1, '#3a1a1a'); px(x, 11, 11, 1, 1, '#3a1a1a');
        px(x, 8, 13, 1, 1, '#ffffff'); px(x, 10, 13, 1, 1, '#ffffff');
        break;
      }
      case 5: { // 버섯요정
        const cap = '#e8503f', cd = '#b8352c', sp = '#fff2d8', bd = '#fff2d8', wg = '#bfeaf5', wd = '#8fd0e6';
        ell(x, 9, f === 0 ? 12.8 : 13.2, 2.5, 2.5, bd);
        ell(x, 9, f === 0 ? 7.5 : 8, 5.7, f === 0 ? 3.8 : 3.4, cap);
        px(x, 5, 10, 9, 1, cd);
        px(x, 6, 5, 2, 2, sp); px(x, 11, 6, 2, 2, sp); px(x, 8, 8, 1, 1, sp);
        px(x, 7, 12, 1, 2, EYE); px(x, 10, 12, 1, 2, EYE); px(x, 5, 13, 1, 1, '#ff9fb8'); px(x, 12, 13, 1, 1, '#ff9fb8');
        if (f === 0) { px(x, 2, 7, 3, 2, wg); px(x, 2, 9, 2, 1, wd); px(x, 13, 7, 3, 2, wg); px(x, 14, 9, 2, 1, wd); }
        else { px(x, 2, 11, 3, 2, wg); px(x, 13, 11, 3, 2, wg); px(x, 1, 10, 2, 1, wd); px(x, 15, 10, 2, 1, wd); }
        break;
      }
      case 6: { // 파도게
        const sh = '#2fa7c9', sd = '#1d7896', sl = '#7fdcf0', fo = '#ffffff';
        ell(x, 9, f === 0 ? 11.2 : 11.8, 4.8, f === 0 ? 3 : 2.6, sh);
        px(x, 6, 8, 2, 1, fo); px(x, 9, 7, 2, 1, fo); px(x, 11, 8, 2, 1, fo); px(x, 6, 10, 2, 1, sl);
        if (f === 0) { px(x, 2, 6, 3, 3, sh); px(x, 1, 5, 1, 2, sd); px(x, 1, 7, 1, 1, sd); px(x, 13, 6, 3, 3, sh); px(x, 16, 5, 1, 2, sd); px(x, 16, 7, 1, 1, sd); }
        else { px(x, 2, 10, 3, 2, sh); px(x, 1, 9, 1, 2, sd); px(x, 13, 10, 3, 2, sh); px(x, 16, 9, 1, 2, sd); }
        px(x, 7, 7, 1, 2, EYE); px(x, 10, 7, 1, 2, EYE); px(x, 7, 6, 1, 1, '#fff'); px(x, 10, 6, 1, 1, '#fff');
        px(x, 3, 14, 2, 1, sd); px(x, 7, 14, 2, 1, sd); px(x, 11, 14, 2, 1, sd); px(x, 14, 14, 2, 1, sd);
        break;
      }
      case 7: { // 진주조개
        const sh = '#7d86d6', sd = '#545aa8', sl = '#b8c0ff', pe = '#fff8ef', pd = '#d8d0c0';
        if (f === 0) {
          ell(x, 9, 12, 5.2, 3.8, sh);
          for (const vx of [5, 8, 11, 13]) px(x, vx, 10, 1, 4, sd);
          px(x, 4, 15, 10, 1, sd); ell(x, 6.5, 10, 1.2, 1.2, sl);
        } else {
          ell(x, 9, 13.4, 5.2, 2.8, sh); ell(x, 9, 6.5, 5, 2.4, sh); px(x, 4, 7, 10, 1, sd);
          circ(x, 9, 10.5, 2.2, pe); px(x, 8, 9, 1, 1, '#ffffff'); px(x, 4, 15, 10, 1, sd); px(x, 5, 4, 2, 1, sl);
        }
        break;
      }
      case 8: { // 갈매기
        const wh = '#f4f8ff', wd = '#cfdcec', wg = '#9fb3c8', bk = '#ffb23a';
        ell(x, 9, f === 0 ? 11 : 11.4, 3.9, 3.3, wh);
        if (f === 0) { ell(x, 4, 8, 2.1, 3, wg); ell(x, 14, 8, 2.1, 3, wg); }
        else { px(x, 1, 11, 3, 2, wg); px(x, 14, 11, 3, 2, wg); px(x, 1, 10, 2, 1, wg); px(x, 15, 10, 2, 1, wg); }
        ell(x, 9, 8.4, 2.6, 2.4, wh); px(x, 7, 8, 1, 1, EYE); px(x, 11, 8, 1, 1, EYE);
        px(x, 9, 9, 2, 1, bk); px(x, 8, 14, 3, 1, wd); px(x, 7, 15, 1, 1, bk); px(x, 11, 15, 1, 1, bk);
        break;
      }
      case 9: { // 모래여우
        const fu = '#eba754', fd = '#c47f33', cm = '#fff0d4';
        ell(x, 9, f === 0 ? 12.6 : 13, 4.1, 2.9, fu); ell(x, 9, 8.4, 3.7, 3.1, fu);
        px(x, 5, 3, 2, 3, fu); px(x, 5, 3, 1, 1, fd); px(x, 11, 3, 2, 3, fu); px(x, 12, 3, 1, 1, fd);
        ell(x, 9, 10.2, 1.9, 1.3, cm); px(x, 9, 10, 1, 1, '#3a2a1e');
        px(x, 6, 8, 1, 2, EYE); px(x, 12, 8, 1, 2, EYE);
        ell(x, 14.5, f === 0 ? 12 : 11.2, 2, 2.6, fu); px(x, 15, f === 0 ? 10 : 9, 2, 2, cm);
        px(x, 6, 15, 2, 1, cm); px(x, 10, 15, 2, 1, cm);
        break;
      }
      case 10: { // 불꽃도마뱀
        const b = '#e8583a', bd = '#b83c22', be = '#ffd66a', fl = '#ffb23a', fy = '#fff07a';
        ell(x, 9, f === 0 ? 11.6 : 12, 4.7, 2.7, b); ell(x, 9, 8.6, 3.5, 2.6, b); ell(x, 9, 12.6, 3, 1.2, be);
        px(x, 6, 8, 2, 1, '#fff'); px(x, 10, 8, 2, 1, '#fff'); px(x, 7, 8, 1, 1, EYE); px(x, 11, 8, 1, 1, EYE);
        if (f === 0) { px(x, 2, 9, 3, 2, fl); px(x, 1, 7, 2, 2, fy); px(x, 3, 7, 1, 2, fl); }
        else { px(x, 1, 8, 2, 2, fy); px(x, 2, 10, 3, 1, fl); px(x, 2, 6, 1, 2, fl); }
        px(x, 7, 6, 1, 1, be); px(x, 9, 5, 1, 2, be); px(x, 11, 6, 1, 1, be);
        px(x, 5, 14, 2, 1, bd); px(x, 11, 14, 2, 1, bd);
        break;
      }
      case 11: { // 고대돌령
        const st = '#a89f8f', sl = '#cfc8b6', sd = '#7a7266', ru = '#6fe8ff', mo = '#5fa84f';
        px(x, 5, 9, 8, 6, st); px(x, 5, 9, 8, 1, sl); px(x, 5, 14, 8, 1, sd);
        if (f === 0) { px(x, 2, 10, 3, 4, st); px(x, 13, 10, 3, 4, st); px(x, 2, 10, 1, 4, sl); px(x, 13, 10, 1, 4, sl); }
        else { px(x, 2, 8, 3, 4, st); px(x, 13, 8, 3, 4, st); px(x, 2, 8, 1, 4, sl); px(x, 13, 8, 1, 4, sl); }
        px(x, 6, 4, 6, 4, st); px(x, 6, 4, 6, 1, sl);
        px(x, 7, 6, 1, 2, ru); px(x, 10, 6, 1, 2, ru); px(x, 8, 11, 2, 2, ru);
        px(x, 5, 4, 2, 1, mo); px(x, 12, 5, 2, 1, mo);
        break;
      }
      case 12: { // 눈늑대
        const fu = '#cfe3f7', fl = '#eef8ff', fd = '#8fb0d4', ice = '#7fe6f7';
        ell(x, 9, f === 0 ? 12.4 : 12.8, 4.5, 2.9, fu); ell(x, 9, 8.4, 3.7, 3, fl);
        px(x, 5, 3, 2, 4, fu); px(x, 5, 3, 1, 1, fd); px(x, 11, 3, 2, 4, fu); px(x, 12, 3, 1, 1, fd);
        ell(x, 9, 10.2, 1.8, 1.3, '#ffffff'); px(x, 9, 10, 1, 1, '#3a4a5e');
        px(x, 6, 8, 1, 2, '#3a7ac8'); px(x, 12, 8, 1, 2, '#3a7ac8');
        ell(x, 14.5, f === 0 ? 11.5 : 12, 2, 2.5, fu); px(x, 15, f === 0 ? 9 : 10, 1, 1, fd);
        px(x, 11, 6, 1, 1, ice); px(x, f === 0 ? 13 : 14, 6, 1, 1, ice);
        px(x, 6, 15, 2, 1, fd); px(x, 10, 15, 2, 1, fd);
        break;
      }
      case 13: { // 서리펭귄
        const b = '#2e3d6e', bl = '#42569a', be = '#f4f8ff', cr = '#7fe6f7', bk = '#ffb23a';
        ell(x, 9, f === 0 ? 10.8 : 11.2, 4, f === 0 ? 4.5 : 4.1, b); ell(x, 9, 12, 2.8, 3.1, be);
        if (f === 0) { px(x, 3, 10, 2, 3, b); px(x, 13, 10, 2, 3, b); }
        else { px(x, 2, 9, 2, 3, b); px(x, 14, 9, 2, 3, b); }
        px(x, 8, 2, 2, 2, cr); px(x, 7, 3, 1, 1, '#d8fbff'); px(x, 10, 3, 1, 1, '#d8fbff');
        if (f === 0) { px(x, 6, 8, 2, 2, '#fff'); px(x, 10, 8, 2, 2, '#fff'); px(x, 7, 9, 1, 1, EYE); px(x, 11, 9, 1, 1, EYE); }
        else { px(x, 6, 9, 2, 1, EYE); px(x, 10, 9, 2, 1, EYE); }
        px(x, 8, 10, 2, 1, bk); px(x, 6, 15, 2, 1, bk); px(x, 10, 15, 2, 1, bk);
        break;
      }
    }
    return outline(c, OL);
  }

  EVS.creature = [];
  EVS.creatureWhite = [];
  EVS.creatureSil = [];
  (function buildCreatures() {
    for (let i = 0; i < EVS.SPECIES.length; i++) {
      const f = [outline(drawCreature(i, 0), '#1f2530'), outline(drawCreature(i, 1), '#1f2530')];
      EVS.creature[i] = f;
      EVS.creatureWhite[i] = f.map(c => tint(c, '#ffffff'));
      EVS.creatureSil[i] = sil(f[0], '#39434d');
    }
  })();

  const dataURLCache = {};
  EVS.creatureURL = function (id, sc, silh) {
    const key = id + '_' + sc + (silh ? 's' : '');
    if (dataURLCache[key]) return dataURLCache[key];
    const src = silh ? EVS.creatureSil[id] : EVS.creature[id][0];
    return (dataURLCache[key] = scale(src, sc || 2).toDataURL());
  };

  // ---------------------------------------------------------------- element icons (7x7 matrices)
  const EL_MAT = {
    fire: [['...r...', '..ro...', '..roo..', '.roYoo.', '.roYyo.', '..roo..', '...r...'], { o: '#ff8a3a', Y: '#ffe066', y: '#ffc23a', r: '#e8482c' }],
    water: [['...b...', '..bBb..', '..bBb..', '.bBBWb.', '.bBBWb.', '..bbb..', '...b...'], { b: '#2f8fe8', B: '#4fb2ff', W: '#d8f0ff' }],
    grass: [['.....gg', '....gGg', '...gGg.', '..gGgd.', '.gGgd..', '.gdd...', '.d.....'], { g: '#3fae4c', G: '#8fe07a', d: '#267a3a' }],
    ice: [['...c...', '.c.c.c.', '..cWc..', 'ccWWWcc', '..cWc..', '.c.c.c.', '...c...'], { c: '#6fd0e4', W: '#e6fdff' }],
    rock: [['...rr..', '..rRr..', '.rRRrr.', 'rRrrrdr', 'rRrrrdr', '.rrrdd.', '..ddd..'], { r: '#b98556', R: '#e6c79c', d: '#7a5232' }],
    wind: [['.gggg..', 'gWWWgg.', 'gW..gg.', 'gW.gWg.', 'gg.gWg.', '.gggWg.', '..ggg..'], { g: '#5cc0a4', W: '#e6fff4' }]
  };
  EVS.elIcon = function (el, sc) {
    const m = EL_MAT[el];
    const c = matToCanvas(m[0], m[1], 7, 7);
    return sc && sc !== 1 ? scale(c, sc) : c;
  };
  EVS.elIconURL = function (el, sc) { return EVS.elIcon(el, sc || 2).toDataURL(); };

  // ---------------------------------------------------------------- misc icons (for HUD / roster)
  const ICONS = {
    heart: [['.oo...oo.', 'oRSo.oRRo', 'oRSSRRRRo', 'oRSSRRRRo', '.oRRRRRo.', '..oRRRo..', '...oRo...', '....o....'], { o: '#40202a', R: '#ff5d6c', S: '#ffb3bd' }],
    heart_empty: [['.oo...oo.', 'oEeo.oEEo', 'oEEeEEEEo', 'oEEEEEEEo', '.oEEEEEo.', '..oEEEo..', '...oEo...', '....o....'], { o: '#40202a', E: '#5a5f74', e: '#7a7f95' }],
    orb: [['..oooo..', '.oyyyyo.', 'oyWyyyyo', 'oyyyyYyo', 'oYYYYYYo', 'oYYoYoYo', '.oYYYYo.', '..oooo..'], { o: '#4a2f12', y: '#ffe066', Y: '#f2b52e', W: '#fffbe0' }],
    paw: [['.oo..oo.', 'oPPo.oPPo', 'oPPo.oPPo', '.oo..oo.', '.oooooo.', 'oPPPPPPo', 'oPPPPPPo', '.oPPPPo.'], { o: '#4a3424', P: '#ffe6c8' }],
    coin: [['..oooo..', '.oGGGGo.', 'oGgGGGdo', 'oGGGGGdo', 'oGGGGGdo', 'oGGGGGdo', '.oGddddo', '..oooo..'], { o: '#5c3f10', G: '#ffd84a', g: '#fff3a8', d: '#d9a12e' }],
    sword: [['.........oo.', '........oWo.', '.......oWWo.', '......oWWo..', '.....oWWo...', '....oWWo....', '.oo.oWo.....', 'oGYooWo.....', 'oGGYo.......', '.oGGYo......', '..oGGYo.....', '...ooo......'], { o: '#1f2530', W: '#e8f0f8', G: '#f2c94a', Y: '#b8862c' }],
    roll: [['............', '............', '..oooooooo..', '.oWWWWWWWWo.', 'oWWooooooWWo', '.oooooooooo.', '............', '..oooooooo..', '.oWWWWWWWWo.', 'oWWooooooWWo', '.oooooooooo.', '............'], { o: '#1f2530', W: '#cfe8ff' }],
    sound_on: [['.....o......', '....oo..o...', '..ooo.o..o..', 'oWWW..o.o.o.', 'oWWWo.o.o.o.', 'oWWWo.o.o.o.', 'oWWW..o.o.o.', '..ooo.o..o..', '....oo..o...', '.....o......', '............', '............'], { o: '#1f2530', W: '#ffe9a8' }],
    sound_off: [['.....o......', '....oo......', '..ooo...o.o.', 'oWWW...o.o..', 'oWWWo...o...', 'oWWWo..o.o..', 'oWWW...o.o..', '..ooo.......', '....oo......', '.....o......', '............', '............'], { o: '#1f2530', W: '#8a90a2' }],
    close: [['oooooooo', 'oWWWWWWo', 'oWoWWoWo', 'oWWooWWo', 'oWWooWWo', 'oWoWWoWo', 'oWWWWWWo', 'oooooooo'], { o: '#2a1f18', W: '#fff2d8' }],
    arrow: [['...o...', '..oWo..', '.oWWWo.', 'oWWWWWo', '..oWo..', '..oWo..', '..ooo..'], { o: '#3a2a1c', W: '#fff2c8' }],
    map: [['oooooooooooo', 'oGgggGGggggo', 'oGggGgggGGgo', 'oGGgggggggGo', 'oWgggWWggggo', 'oWWggWWgggWo', 'oWWWWWWWWWgo', 'oGWWWWWWgggo', 'oGGWWWWggggo', 'oGGGgggggGgo', 'oooooooooooo', '............'], { o: '#1f2530', G: '#7fc85a', g: '#c9a25e', W: '#56b6dc' }],
    home: [['...oo...', '..oRro..', '.oRrrro.', 'oRrrrrro', '.owwwwo.', '.oWddWo.', '.oWddWo.', '.oooooo.'], { o: '#1f2530', R: '#ff7a5a', r: '#d8482e', w: '#fff2d8', W: '#e0c9a0', d: '#8a5a2c' }],
    bolt: [['...oo..', '..oYYo.', '.oYYo..', 'oYYooo.', 'oYYYYo.', '.ooYYo.', '..oYYo.', '..oYo..', '..oo...'], { o: '#3a2a08', Y: '#ffd84a' }],
    scroll: [['ooooooooo', 'oPPPPPPPo', 'oPdddddPo', 'oPPPPPPPo', 'oPddddPPo', 'oPPdddPPo', 'oPPPPPPPo', 'oPddPPdPo', 'ooooooooo'], { o: '#3a2412', P: '#e8c98a', d: '#8a5a2c' }],
    portal: [['...ooo...', '.ooPPPoo.', 'oPPpppPPo', 'oPppWppPo', 'oPpWWWpPo', 'oPppWppPo', 'oPPpppPPo', '.ooPPPoo.', '...ooo...'], { o: '#1c1030', P: '#8a4ad8', p: '#c890ff', W: '#fff0ff' }],
    star: [['...o...', '..oYo..', '.oYYYo.', 'oYYYYYo', '.oYYYo.', '..oYo..', '...o...'], { o: '#3a2a08', Y: '#ffe27a' }],
    boss: [['..ooooo..', '.oWWWWWo.', 'oWWWWWWWo', 'oWoWWoWWo', 'oWoWWoWWo', 'oWWWWWWWo', '.oWWWWWo.', '.oWoWoWo.', '.oo.o.oo.'], { o: '#1f2530', W: '#f4f8ff' }],
    plus: [['...o...', '...o...', '...o...', 'oWWWWWo', '...o...', '...o...', '...o...'], { o: '#1f2530', W: '#fff2d8' }],
    minus: [['.......', '.......', '.......', 'oWWWWWo', '.......', '.......', '.......'], { o: '#1f2530', W: '#fff2d8' }],
    locate: [['..ooo..', '.oWWWo.', 'oWWoWWo', 'oWo.oWo', 'oWWoWWo', '.oWWWo.', '..ooo..'], { o: '#1f2530', W: '#ffe27a' }],
    reset: [['..oooo..', '.oWWWWo.', 'oWW..oWo', 'oW....o.', 'oW......', 'oWo...Wo', '.oWWWWWo', '..oooo..'], { o: '#1f2530', W: '#ffd0c0' }],
    check: [['.......', '......o', '.....oW', 'o...oW.', 'oW.oW..', '.oWW...', '..o....'], { o: '#1d3a1e', W: '#8ff07a' }],
    chest: [['..oooo..', '.oGGGGo.', 'oGdGGdGo', 'oGGGGGGo', 'oGGyyGGo', 'oGdGGdGo', '.oGGGGo.', '..oooo..'], { o: '#3a2412', G: '#d9985a', d: '#f2c94a', y: '#fff3a8' }],
    scrap: [['..oooo..', '.oSSSSo.', 'oSsSSSdo', 'oSSsSSdo', 'oSSSSSdo', 'oSSSSSdo', '.oSSddo.', '..oooo..'], { o: '#2e1e10', S: '#b08a52', s: '#e6c88e', d: '#7a5a36' }],
    batt: [['..oooo..', '.oBBBBo.', 'oBllBBBo', 'oBlBBBBo', 'oBBBBBBo', 'oBBBBBBo', '.oBddBo.', '..oooo..'], { o: '#102220', B: '#3a8a7a', l: '#8ff0c8', d: '#1e5a50' }],
    core: [['..oooo..', '.oPPPPo.', 'oPWPPPPo', 'oPPWWPPo', 'oPPWWPPo', 'oPPPPPdo', '.oPPPPdo', '..oooo..'], { o: '#1c1430', P: '#a866ff', W: '#fff0ff', d: '#6a3ac8' }],
    gear: [['..oooo..', '.oGGGGo.', 'oGGooGGo', 'oGoGGGoo', 'oGoGGGoo', 'oGGooGGo', '.oGGGGo.', '..oooo..'], { o: '#1f2530', G: '#c9cad2', o2: '#8a8f9a' }]
  };
  EVS.icon = function (name, sc) {
    const m = ICONS[name];
    if (!m) return cv(1, 1);
    const w = Math.max.apply(null, m[0].map(r => r.length));
    const c = matToCanvas(m[0], m[1], w, m[0].length);
    return sc && sc !== 1 ? scale(c, sc) : c;
  };
  EVS.iconURL = function (name, sc) { return EVS.icon(name, sc || 2).toDataURL(); };

  // ---------------------------------------------------------------- objects (apocalypse)
  function deadTree(seed, frost) {
    const c = cv(36, 46), x = c.getContext('2d'), r = rng(seed);
    const bk = frost ? '#4a4440' : '#4f3a2c', bl = frost ? '#6b625c' : '#6e523c', bd = frost ? '#2e2a28' : '#33251c';
    // trunk
    px(x, 15, 28, 6, 17, bk); px(x, 15, 28, 2, 17, bl); px(x, 19, 29, 2, 16, bd);
    px(x, 11, 42, 5, 3, bd); px(x, 20, 42, 5, 3, bd);
    // twisted branches
    const br = [[17, 30, -1, -9], [17, 30, 1, -8], [17, 24, -2, -7], [17, 24, 2, -6], [17, 34, -1, -6], [17, 34, 2, -5]];
    for (let k = 0; k < br.length; k++) {
      const b = br[k]; let bx = b[0], by = b[1];
      for (let i = 0; i < 13; i++) {
        bx += b[2] * 0.55 + (r() - 0.5) * 0.5; by += b[3] * 0.12 + (i > 6 ? -0.15 : 0.05);
        px(x, bx, by, 2, 1, i % 3 === 0 ? bl : bk);
        if (i > 8 && r() < 0.4) px(x, bx - b[2], by + 1, 1, 1, bd);
      }
    }
    // sparse dead leaves / frost
    const lc = frost ? '#e6eef4' : (seed % 4 === 0 ? '#8b8a5e' : '#6b5a3a');
    for (let i = 0; i < 10; i++) { const a = r() * 6.28, d = 5 + r() * 9; px(x, 18 + Math.cos(a) * d, 14 + Math.sin(a) * d * 0.7, 1 + (r() < 0.3 ? 1 : 0), 1, lc); }
    if (frost) { px(x, 15, 28, 6, 1, '#dbe6ee'); px(x, 15, 29, 4, 1, '#b4c4d2'); px(x, 13, 41, 5, 1, '#e6eef4'); px(x, 20, 41, 4, 1, '#e6eef4'); }
    return outline(c, '#1c1714');
  }
  function wreckCar(v) {
    const c = cv(46, 30), x = c.getContext('2d');
    const body = ['#8a4a3a', '#3f5a6a', '#6a6a3a', '#5a4a5e'][v % 4];
    const hi = ['#b2664c', '#5b7a8a', '#8a8a52', '#7a6680'][v % 4];
    const dk = ['#5a2c22', '#263a46', '#43432a', '#3a2e3e'][v % 4];
    // body
    px(x, 3, 16, 40, 9, body); px(x, 3, 16, 40, 2, hi); px(x, 3, 23, 40, 2, dk);
    px(x, 10, 9, 26, 8, body); px(x, 10, 9, 26, 1, hi);
    // windows (cracked)
    px(x, 13, 11, 9, 5, '#1c2a30'); px(x, 24, 11, 9, 5, '#1c2a30');
    px(x, 15, 12, 2, 1, '#7aa4b0'); px(x, 26, 12, 2, 3, '#7aa4b0'); px(x, 13, 14, 4, 1, '#5a7a86');
    // rust patches
    for (let i = 0; i < 9; i++) px(x, 5 + ((i * 11) % 36), 17 + ((i * 3) % 6), 2 + (i % 2), 1, dk);
    // wheels (flat)
    for (const wx of [9, 33]) { ell(x, wx, 25, 4, 3.2, '#1f2024'); ell(x, wx, 25, 2, 1.6, '#3a3c42'); }
    // headlight / door
    px(x, 42, 18, 2, 2, '#ffe08a'); px(x, 4, 18, 2, 2, '#a84a3a');
    px(x, 22, 16, 1, 8, dk); px(x, 20, 19, 1, 2, hi);
    return outline(c, '#1a1616');
  }
  function barrel() {
    const c = cv(14, 20), x = c.getContext('2d');
    px(x, 2, 3, 10, 15, '#7a4a32'); px(x, 2, 3, 10, 2, '#a06a48'); px(x, 2, 16, 10, 2, '#4e2c1c');
    px(x, 2, 8, 10, 2, '#c9a03a'); px(x, 5, 8, 2, 2, '#2a2420'); px(x, 8, 8, 2, 2, '#2a2420');
    px(x, 3, 4, 1, 12, '#96603e'); px(x, 10, 4, 1, 12, '#5a3424');
    for (let i = 0; i < 4; i++) px(x, 4 + i * 2, 12 + (i % 2), 2, 1, '#5c3422');
    return outline(c, '#1e1410');
  }
  function rebar() {
    const c = cv(18, 36), x = c.getContext('2d');
    px(x, 6, 8, 5, 26, '#6a6e78'); px(x, 6, 8, 1, 26, '#8f95a2'); px(x, 10, 8, 1, 26, '#44474e');
    // bent top + exposed rebar
    px(x, 8, 4, 6, 4, '#6a6e78'); px(x, 8, 4, 6, 1, '#8f95a2'); px(x, 13, 2, 1, 4, '#8a5a3a'); px(x, 10, 2, 1, 4, '#8a5a3a');
    // rust streaks
    for (let i = 0; i < 8; i++) px(x, 6 + (i % 4), 10 + i * 3, 2, 1, '#8a5232');
    px(x, 4, 32, 10, 2, '#4a4e58');
    return outline(c, '#16181c');
  }
  function brokenLamp() {
    const c = cv(18, 46), x = c.getContext('2d');
    // leaning pole
    px(x, 9, 10, 3, 34, '#4a4e58'); px(x, 9, 10, 1, 34, '#7a808c');
    px(x, 7, 43, 7, 2, '#33363e');
    // arm
    px(x, 9, 8, 8, 2, '#4a4e58'); px(x, 9, 8, 8, 1, '#7a808c');
    // lamp housing (broken)
    px(x, 13, 10, 5, 4, '#2a2d34'); px(x, 14, 13, 3, 2, '#ffb04a'); px(x, 15, 13, 1, 1, '#fff0c0');
    for (let i = 0; i < 5; i++) px(x, 3 + (i % 3), 20 + i * 4, 2, 1, '#8a5232');
    return outline(c, '#14161a');
  }
  function sandbag() {
    const c = cv(24, 16), x = c.getContext('2d');
    const s = '#8a7a5c', sl = '#a89a78', sd = '#5e523c';
    ell(x, 6, 11, 5, 3, s); ell(x, 12, 11, 5, 3, s); ell(x, 18, 11, 5, 3, s);
    ell(x, 9, 6.5, 5, 3, s); ell(x, 15, 6.5, 5, 3, s);
    px(x, 3, 8, 3, 1, sl); px(x, 8, 8, 3, 1, sl); px(x, 14, 8, 3, 1, sl); px(x, 20, 8, 2, 1, sl);
    px(x, 7, 4, 3, 1, sl); px(x, 13, 4, 3, 1, sl);
    for (let i = 0; i < 5; i++) px(x, 2 + i * 5, 13, 3, 1, sd);
    return outline(c, '#241e14');
  }
  function antennaMast() {
    const c = cv(24, 58), x = c.getContext('2d');
    px(x, 11, 8, 2, 46, '#6a6e78'); px(x, 11, 8, 1, 46, '#9aa0ac');
    for (let i = 0; i < 5; i++) { const y = 14 + i * 8; px(x, 11 - i, y, 2 + i * 2 - 1, 1, '#5a5e68'); px(x, 11 + i, y, 1, 1, '#5a5e68'); }
    px(x, 3, 10, 18, 1, '#7a808c'); px(x, 5, 16, 14, 1, '#7a808c');
    px(x, 11, 2, 2, 6, '#8a5a3a'); px(x, 11, 2, 2, 2, '#ff5a4a');
    px(x, 8, 52, 8, 2, '#3a3d44');
    px(x, 2, 28, 4, 6, '#39424c'); px(x, 3, 29, 2, 2, '#8ff0c8');
    return outline(c, '#14161a');
  }
  function sigTower() {
    const c = cv(40, 78), x = c.getContext('2d');
    // base platform
    px(x, 6, 68, 28, 8, '#4a4e58'); px(x, 6, 68, 28, 2, '#7a808c'); px(x, 6, 74, 28, 2, '#2c2e34');
    px(x, 8, 66, 24, 3, '#5a5e68');
    // lattice mast
    for (let y = 10; y <= 68; y++) {
      const k = (y - 10) / 58; const hw = 2 + k * 9;
      px(x, Math.round(20 - hw), y, 2, 1, '#8a909c'); px(x, Math.round(20 + hw) - 1, y, 2, 1, '#8a909c');
      if (y % 6 === 0) px(x, Math.round(20 - hw) + 2, y, Math.round(hw * 2) - 3, 1, '#5a5e68');
      if (y % 6 === 3) { px(x, Math.round(20 - hw * 0.5), y, 2, 1, '#6a6e78'); px(x, Math.round(20 + hw * 0.5), y, 2, 1, '#6a6e78'); }
    }
    // dish + beacon
    ell(x, 20, 20, 7, 5, '#6a707c'); ell(x, 20, 20, 4.5, 3, '#39424c'); px(x, 19, 19, 2, 2, '#8ff0c8');
    px(x, 19, 2, 2, 9, '#8a5a3a'); px(x, 19, 1, 2, 3, '#ff5a4a');
    px(x, 4, 44, 6, 8, '#3a424c'); px(x, 5, 46, 4, 2, '#ffb04a'); px(x, 30, 36, 6, 8, '#3a424c'); px(x, 31, 38, 4, 2, '#8ff0c8');
    return outline(c, '#12141a');
  }
  function bunkerEnt() {
    const c = cv(46, 38), x = c.getContext('2d');
    // concrete bunker
    px(x, 2, 10, 42, 26, '#5a5d64'); px(x, 2, 10, 42, 3, '#7c808a'); px(x, 2, 34, 42, 2, '#3a3d44');
    px(x, 2, 24, 42, 2, '#43464c');
    for (let i = 0; i < 7; i++) px(x, 5 + ((i * 9) % 36), 15 + ((i * 5) % 16), 3, 2, '#6a6d75');
    // blast door
    px(x, 13, 16, 20, 20, '#26282e'); px(x, 15, 18, 16, 16, '#3e4650'); px(x, 15, 18, 16, 2, '#5a6470');
    for (let i = 0; i < 4; i++) px(x, 15, 21 + i * 4, 16, 1, '#2a3038');
    px(x, 22, 18, 2, 16, '#2a3038'); px(x, 26, 25, 3, 3, '#ffb04a');
    // hazard stripes
    for (let i = 0; i < 10; i++) px(x, 4 + i * 4, 12, 2, 2, i % 2 ? '#d8a03a' : '#2a2420');
    // lamp
    px(x, 21, 13, 4, 3, '#ff5a3a'); px(x, 22, 13, 2, 1, '#ffd0a0');
    return outline(c, '#16171c');
  }
  function beaconObj() {
    const c = cv(16, 40), x = c.getContext('2d');
    // tripod
    px(x, 7, 14, 2, 1, '#7a808c');
    for (let i = 0; i < 12; i++) { px(x, 7 - Math.round(i * 0.35), 16 + i, 1, 1, '#6a6e78'); px(x, 8 + Math.round(i * 0.35), 16 + i, 1, 1, '#6a6e78'); }
    px(x, 6, 27, 4, 1, '#4a4e58');
    // signal canister
    px(x, 5, 10, 6, 12, '#39424c'); px(x, 5, 10, 6, 2, '#5a6470');
    px(x, 6, 13, 4, 6, '#8ff0c8'); px(x, 7, 14, 2, 4, '#e6fff4');
    px(x, 7, 4, 2, 6, '#7a808c'); px(x, 7, 3, 2, 2, '#00e6c8');
    return outline(c, '#11161a');
  }
  function radioTable() {
    const c = cv(20, 22), x = c.getContext('2d');
    px(x, 2, 12, 16, 8, '#5a4a36'); px(x, 2, 12, 16, 2, '#7a6648'); px(x, 2, 19, 16, 1, '#332a1e');
    px(x, 4, 3, 12, 9, '#39424c'); px(x, 4, 3, 12, 1, '#5a6470');
    px(x, 5, 5, 6, 3, '#8ff0c8'); px(x, 6, 6, 3, 1, '#163a34');
    px(x, 12, 5, 2, 2, '#ffb04a'); px(x, 15, 5, 1, 1, '#ff5a4a'); px(x, 12, 8, 4, 1, '#8a909c');
    px(x, 14, 0, 1, 4, '#9aa0ac'); px(x, 16, 0, 1, 4, '#9aa0ac');
    return outline(c, '#14161a');
  }
  function medTent() {
    const c = cv(36, 40), x = c.getContext('2d');
    // tent body
    for (let y = 8; y < 36; y++) { const hw = 8 + (y - 8) * 0.36; px(x, Math.round(18 - hw), y, Math.round(hw * 2), 1, '#8a8468'); }
    for (let y = 8; y < 36; y++) { const hw = 8 + (y - 8) * 0.36; px(x, Math.round(18 - hw), y, Math.round(hw * 2), 1, y % 5 === 0 ? '#766f56' : '#8a8468'); px(x, Math.round(18 - hw), y, 2, 1, '#b4ac8e'); }
    px(x, 3, 34, 30, 2, '#5e5644');
    // entrance
    px(x, 14, 20, 8, 15, '#2a2a22'); px(x, 15, 21, 6, 13, '#4a4636');
    // amber cross (hazard medical)
    px(x, 16, 11, 4, 10, '#ffd84a'); px(x, 13, 14, 10, 4, '#ffd84a'); px(x, 17, 12, 2, 8, '#fff3b0'); px(x, 14, 15, 8, 2, '#fff3b0');
    px(x, 18, 4, 1, 5, '#5a5e68');
    return outline(c, '#1e1a10');
  }
  function scrapPile() {
    const c = cv(22, 16), x = c.getContext('2d');
    px(x, 3, 9, 16, 6, '#5a4a3a'); px(x, 5, 5, 8, 5, '#7a5236'); px(x, 11, 6, 8, 5, '#6a6e78'); px(x, 8, 3, 5, 4, '#8a5a3a');
    px(x, 6, 6, 4, 1, '#a06a48'); px(x, 13, 7, 4, 1, '#9aa0ac'); px(x, 9, 4, 2, 1, '#c08a5a');
    px(x, 14, 4, 1, 4, '#8a5a3a'); px(x, 4, 11, 2, 2, '#d8a03a'); px(x, 16, 10, 2, 2, '#8ff0c8');
    return outline(c, '#1a1410');
  }
  function hazardSign() {
    const c = cv(14, 20), x = c.getContext('2d');
    px(x, 6, 8, 2, 12, '#6a6e78'); px(x, 6, 8, 1, 12, '#8a909c');
    // diamond sign
    for (let i = 0; i < 9; i++) { const w = 1 + Math.min(i, 8 - i); px(x, 7 - w, 2 + i, w * 2, 1, i === 0 || i === 8 ? '#1e1c16' : '#e8c03a'); }
    px(x, 6, 4, 2, 3, '#1e1c16'); px(x, 6, 8, 2, 2, '#1e1c16'); px(x, 3, 4, 1, 1, '#1e1c16'); px(x, 10, 4, 1, 1, '#1e1c16'); px(x, 4, 8, 1, 1, '#1e1c16'); px(x, 9, 8, 1, 1, '#1e1c16');
    return outline(c, '#14120e');
  }
  function bush(berry) {
    const c = cv(18, 16), x = c.getContext('2d');
    circ(x, 9, 10.5, 5.6, '#3e4c40'); circ(x, 9, 10, 4.4, '#526450'); circ(x, 7, 8.5, 2.5, '#6b8066');
    px(x, 5, 13, 2, 3, '#4a3a2a'); px(x, 11, 13, 2, 3, '#4a3a2a');
    if (berry) {
      for (const p of [[5, 9], [10, 8], [8, 11], [12, 10]]) { px(x, p[0], p[1], 2, 3, '#c9a83a'); px(x, p[0], p[1], 2, 1, '#fff0a0'); px(x, p[0] + 1, p[1] + 1, 1, 1, '#8ff0c8'); }
    } else { px(x, 7, 10, 2, 1, '#2f3a32'); px(x, 11, 11, 1, 1, '#2f3a32'); }
    return outline(c, '#161c18');
  }
  function rockObj(stone) {
    const c = cv(18, 15), x = c.getContext('2d');
    const b = stone ? '#47505e' : '#5f6168', l = stone ? '#6a788a' : '#8a8e97', d = stone ? '#2a323e' : '#3a3c43';
    px(x, 3, 5, 12, 8, b); px(x, 4, 4, 9, 2, b); px(x, 6, 3, 5, 1, b); px(x, 4, 4, 6, 3, l); px(x, 3, 11, 12, 2, d);
    px(x, 7, 8, 1, 3, d); px(x, 11, 7, 3, 1, d); px(x, 5, 6, 1, 1, stone ? '#dbe6ee' : '#a8acb6');
    if (!stone) px(x, 9, 5, 4, 1, '#8a5a3a');
    return outline(c, '#181a20');
  }
  function cactus() {
    const c = cv(16, 20), x = c.getContext('2d');
    const g = '#6a7048', gd = '#4a5034', gl = '#8f9668';
    px(x, 7, 5, 2, 14, g); px(x, 7, 5, 1, 14, gl);
    px(x, 3, 9, 4, 1, g); px(x, 3, 7, 1, 3, g); px(x, 10, 11, 4, 1, g); px(x, 13, 9, 1, 3, g);
    px(x, 3, 7, 1, 1, gl); px(x, 13, 9, 1, 1, gl);
    px(x, 5, 12, 1, 1, '#d8d890'); px(x, 11, 13, 1, 1, '#d8d890');
    return outline(c, '#1c2014');
  }
  function pillar() {
    const c = cv(16, 40), x = c.getContext('2d');
    const st = '#6a6d75', sl = '#8a8e98', sd = '#44474e';
    px(x, 2, 35, 12, 4, st); px(x, 2, 35, 12, 1, sl); px(x, 2, 38, 12, 1, sd);
    px(x, 5, 10, 6, 25, st); px(x, 5, 10, 1, 25, sl); px(x, 9, 10, 2, 25, sd);
    px(x, 7, 12, 1, 14, sd); px(x, 4, 10, 8, 2, sl);
    px(x, 5, 8, 3, 2, st); px(x, 9, 9, 2, 1, sd); px(x, 6, 7, 2, 1, sl);
    // exposed rebar
    px(x, 6, 3, 1, 5, '#8a5a3a'); px(x, 9, 4, 1, 4, '#8a5a3a'); px(x, 6, 4, 4, 1, '#8a5a3a');
    px(x, 5, 20, 2, 1, '#8a8a5e');
    return outline(c, '#181a1e');
  }
  function arch() {
    const c = cv(44, 46), x = c.getContext('2d');
    const st = '#5a5d64', sl = '#7c808a', sd = '#3a3d44', ru = '#8a5232';
    for (const px0 of [4, 32]) { px(x, px0, 16, 7, 27, st); px(x, px0, 16, 2, 27, sl); px(x, px0 + 5, 16, 2, 27, sd); px(x, px0 - 1, 41, 9, 3, st); px(x, px0 - 1, 41, 9, 1, sl); }
    for (let a = 0.08; a < Math.PI - 0.08; a += 0.085) {
      if (a > 1.55 && a < 1.95) continue;
      const bx = 22 - Math.cos(a) * 17, by = 18 - Math.sin(a) * 12;
      px(x, bx - 2, by - 2, 5, 4, st); px(x, bx - 2, by - 2, 5, 1, sl);
      if (Math.floor(a * 14) % 2 === 0) px(x, bx - 2, by + 1, 5, 1, sd);
    }
    px(x, 4, 24, 2, 3, ru); px(x, 36, 28, 2, 2, ru); px(x, 15, 21, 3, 1, '#d8a03a');
    return outline(c, '#14161a');
  }
  function crystal() {
    const c = cv(18, 24), x = c.getContext('2d');
    const ic = '#8ff0a8', il = '#e6ffdc', id = '#3f9a6a', io = '#1a4a36';
    px(x, 8, 2, 2, 2, il); px(x, 7, 4, 4, 3, ic); px(x, 6, 7, 6, 10, ic); px(x, 7, 17, 4, 3, id); px(x, 8, 20, 2, 2, id);
    px(x, 7, 4, 1, 12, il);
    px(x, 2, 9, 2, 2, ic); px(x, 1, 11, 3, 7, ic); px(x, 2, 18, 2, 2, id); px(x, 2, 10, 1, 7, il);
    px(x, 14, 11, 2, 2, ic); px(x, 14, 13, 3, 6, ic); px(x, 15, 19, 2, 2, id); px(x, 15, 12, 1, 5, il);
    return outline(c, io);
  }
  function mushroomGlow() {
    const c = cv(14, 13), x = c.getContext('2d');
    const g = '#4ad8c8', gl = '#b8fff4', st = '#b8c4b8';
    px(x, 4, 7, 2, 5, st); px(x, 9, 9, 2, 3, st);
    ell(x, 5, 5.5, 4, 2.6, g); px(x, 9, 8.5, 4, 2.4, '#3fbfb4');
    px(x, 3, 4, 2, 1, gl); px(x, 6, 6, 1, 1, gl); px(x, 10, 8, 1, 1, gl);
    return outline(c, '#143a40');
  }
  function lantern() {
    const c = cv(14, 34), x = c.getContext('2d');
    px(x, 6, 12, 2, 20, '#4a4e58'); px(x, 6, 12, 1, 20, '#7a808c'); px(x, 4, 30, 6, 2, '#2c2e34');
    px(x, 3, 3, 8, 2, '#33363e'); px(x, 4, 5, 6, 7, '#2a2d34'); px(x, 5, 6, 4, 5, '#ffcf6a'); px(x, 5, 6, 4, 1, '#fff3c0');
    px(x, 4, 12, 6, 1, '#33363e'); px(x, 3, 6, 1, 5, '#d8a03a');
    return outline(c, '#14161a');
  }
  function fence() {
    const c = cv(16, 13), x = c.getContext('2d');
    px(x, 2, 2, 1, 10, '#6a6e78'); px(x, 13, 2, 1, 10, '#6a6e78');
    px(x, 0, 4, 16, 1, '#8a909c'); px(x, 0, 8, 16, 1, '#8a909c');
    for (let i = 0; i < 16; i += 3) { px(x, i, 5, 1, 3, '#6a6e78'); px(x, i + 1, 6, 1, 2, '#55595f'); }
    px(x, 4, 1, 2, 2, '#8a6238'); px(x, 10, 10, 2, 2, '#8a5232');
    return outline(c, '#1a1c20');
  }
  function chest(open) {
    const c = cv(18, 17), x = c.getContext('2d');
    // military supply crate
    if (!open) {
      px(x, 2, 4, 14, 11, '#5a6448'); px(x, 2, 4, 14, 2, '#7c8a62'); px(x, 2, 13, 14, 2, '#3c4430');
      px(x, 2, 7, 14, 1, '#3c4430'); px(x, 5, 4, 2, 11, '#c9a83a'); px(x, 11, 4, 2, 11, '#c9a83a');
      px(x, 8, 6, 2, 4, '#ffd84a'); px(x, 8, 8, 2, 1, '#3c4430');
      px(x, 8, 8, 1, 3, '#2a2c24'); px(x, 10, 8, 1, 3, '#2a2c24'); px(x, 9, 10, 1, 2, '#2a2c24');
    } else {
      px(x, 2, 1, 14, 4, '#5a6448'); px(x, 2, 1, 14, 1, '#7c8a62'); px(x, 5, 1, 2, 4, '#c9a83a'); px(x, 11, 1, 2, 4, '#c9a83a');
      px(x, 3, 5, 12, 3, '#20241c'); px(x, 5, 5, 2, 2, '#ffe68a'); px(x, 9, 4, 1, 2, '#fff3a8'); px(x, 12, 6, 1, 1, '#8ff0c8');
      px(x, 2, 8, 14, 7, '#5a6448'); px(x, 2, 8, 14, 1, '#7c8a62'); px(x, 2, 14, 14, 1, '#3c4430');
      px(x, 5, 8, 2, 7, '#c9a83a'); px(x, 11, 8, 2, 7, '#c9a83a'); px(x, 8, 10, 2, 2, '#ffd84a');
    }
    return outline(c, '#1a1c14');
  }
  function house(v) {
    // survivor shacks / bastions (v=4 workshop/forge)
    const c = cv(50, 60), x = c.getContext('2d');
    const P = [
      { w: '#7a7060', wd: '#5c5446', r: '#8a4a38', rd: '#5e2c22', rl: '#b0664a', beam: '#3e3a32', lamp: '#ffcf6a' },
      { w: '#5e6a72', wd: '#434d54', r: '#4a5a66', rd: '#2c3a44', rl: '#6a8090', beam: '#2e3438', lamp: '#8ff0c8' },
      { w: '#7a7258', wd: '#5a5440', r: '#6a6a3a', rd: '#43432a', rl: '#8f8f52', beam: '#383626', lamp: '#ffcf6a' },
      { w: '#6e6260', wd: '#4f4644', r: '#5a4a5e', rd: '#3a2e3e', rl: '#7a6680', beam: '#33302e', lamp: '#ff9a6a' },
      { w: '#666058', wd: '#4a4640', r: '#5a5158', rd: '#3c353c', rl: '#7a7078', beam: '#403c36', lamp: '#ff9a3a' }
    ][v % 5];
    const forge = v === 4;
    // chimney / vent
    px(x, 35, 4, 7, 15, forge ? '#5a5458' : '#6a6058'); px(x, 35, 4, 7, 2, '#3e3a38'); px(x, 35, 4, 2, 15, '#8a8078');
    // walls (corrugated metal)
    px(x, 6, 31, 38, 27, P.w); px(x, 6, 31, 38, 2, P.wd); px(x, 6, 56, 38, 2, P.wd);
    for (let i = 0; i < 9; i++) px(x, 8 + i * 4, 33, 1, 22, P.wd);
    // rust & patches
    for (let i = 0; i < 6; i++) px(x, 9 + ((i * 9) % 30), 37 + ((i * 7) % 16), 3, 2, forge ? '#3e3a38' : '#8a5232');
    px(x, 6, 31, 3, 27, P.beam); px(x, 41, 31, 3, 27, P.beam); px(x, 6, 42, 38, 2, P.beam);
    // door
    if (forge) {
      px(x, 19, 42, 13, 16, '#22201e'); px(x, 21, 45, 9, 12, '#ff9a3a'); px(x, 22, 48, 7, 9, '#ffe066'); px(x, 23, 52, 5, 5, '#fff3b0');
      px(x, 18, 41, 15, 2, '#5a5458');
      // hazard stripes over door
      for (let i = 0; i < 7; i++) px(x, 19 + i * 2, 40, 1, 2, i % 2 ? '#d8a03a' : '#2a2420');
    } else {
      px(x, 20, 43, 11, 15, '#3a342c'); px(x, 20, 43, 11, 2, '#25201a'); px(x, 22, 45, 2, 13, '#55504a'); px(x, 28, 50, 2, 2, '#ffd84a');
      px(x, 19, 57, 13, 1, '#8a8f98');
    }
    // windows (warm light)
    for (const wx of [10, 32]) {
      px(x, wx, 44, 7, 8, '#2c3038'); px(x, wx + 1, 45, 5, 6, P.lamp); px(x, wx + 3, 45, 1, 6, '#2c3038'); px(x, wx + 1, 47, 5, 1, '#2c3038');
      px(x, wx - 1, 52, 9, 2, P.beam);
    }
    // slanted corrugated roof
    for (let y = 0; y < 32; y++) {
      const hw = 8 + y * (19 / 32);
      const x0 = Math.ceil(25 - hw), w = Math.round(hw * 2);
      let col = P.r;
      if (y < 2) col = P.rl; else if (y % 5 === 4) col = P.rd;
      px(x, x0, y, w, 1, col);
      if (y % 5 === 0 && y > 0) { for (let k = 0; k < w; k += 5) px(x, x0 + k + ((y / 5) % 2) * 2, y, 2, 1, P.rd); }
    }
    px(x, 3, 30, 44, 3, P.rd); px(x, 5, 28, 40, 2, P.rl);
    // sandbags at base
    for (let i = 0; i < 4; i++) { ell(x, 5 + i * 3, 57, 2.5, 1.6, '#8a7a5c'); }
    return outline(c, '#14120f');
  }
  function fountain() {
    // clean-water tank/pump
    const c = cv(36, 34), x = c.getContext('2d');
    px(x, 4, 12, 28, 20, '#5a5e68'); px(x, 4, 12, 28, 3, '#7c808a'); px(x, 4, 30, 28, 2, '#3a3d44');
    px(x, 9, 16, 18, 10, '#8ff0c8'); px(x, 9, 16, 18, 1, '#d8fff0'); px(x, 13, 18, 2, 6, '#c8f8e8');
    px(x, 4, 22, 28, 1, '#43464c'); px(x, 16, 25, 4, 5, '#2c3038'); px(x, 17, 26, 2, 2, '#ffd84a');
    px(x, 16, 4, 4, 9, '#6a6e78'); px(x, 16, 4, 1, 9, '#8a909c'); px(x, 15, 3, 6, 2, '#8a909c');
    px(x, 8, 22, 3, 2, '#d8a03a'); px(x, 25, 22, 3, 2, '#d8a03a');
    return outline(c, '#14161a');
  }
  function signpost() {
    const c = cv(14, 18), x = c.getContext('2d');
    px(x, 6, 10, 2, 8, '#4a4e58'); px(x, 6, 10, 1, 8, '#7a808c');
    px(x, 1, 3, 12, 8, '#8a6a3a'); px(x, 1, 3, 12, 1, '#b08a52'); px(x, 1, 10, 12, 1, '#5e4526');
    px(x, 3, 5, 7, 1, '#2e2418'); px(x, 3, 7, 8, 1, '#2e2418'); px(x, 3, 9, 5, 1, '#2e2418');
    return outline(c, '#14110c');
  }
  function shrineBase() {
    // relay pylon (중계기)
    const c = cv(36, 48), x = c.getContext('2d');
    const st = '#565a64', sl = '#7e8490', sd = '#33363e', rl = '#8a5232';
    px(x, 2, 41, 32, 6, st); px(x, 2, 41, 32, 1, sl); px(x, 2, 46, 32, 1, sd);
    px(x, 7, 35, 22, 6, st); px(x, 7, 35, 22, 1, sl); px(x, 7, 40, 22, 1, sd);
    px(x, 12, 18, 12, 17, st); px(x, 12, 18, 2, 17, sl); px(x, 22, 18, 2, 17, sd);
    px(x, 15, 20, 2, 12, sd); px(x, 20, 20, 2, 12, sd);
    // cradle arms + core
    px(x, 6, 14, 5, 8, st); px(x, 6, 14, 5, 1, sl); px(x, 25, 14, 5, 8, st); px(x, 25, 14, 5, 1, sl);
    px(x, 12, 22, 12, 4, '#2c3038'); px(x, 14, 22, 8, 1, '#ffd84a');
    // antenna rods
    px(x, 17, 2, 2, 12, '#8a909c'); px(x, 12, 6, 12, 1, '#8a909c'); px(x, 14, 9, 8, 1, '#8a909c');
    px(x, 17, 0, 2, 2, '#ff5a4a');
    // rust
    px(x, 4, 42, 3, 1, rl); px(x, 28, 44, 3, 1, rl); px(x, 10, 36, 2, 1, rl);
    return outline(c, '#14161a');
  }
  function statue() {
    const c = cv(18, 32), x = c.getContext('2d');
    const st = '#5e626a', sl = '#8a909a', sd = '#3c4048', ru = '#8a5232';
    px(x, 2, 25, 14, 6, st); px(x, 2, 25, 14, 1, sl); px(x, 2, 30, 14, 1, sd);
    ell(x, 9, 18, 4.5, 6, st); ell(x, 9, 10, 3.5, 3.4, st); ell(x, 7.5, 17, 2, 4, sl);
    px(x, 4, 12, 2, 6, st); px(x, 11, 12, 2, 6, st);
    px(x, 7, 10, 1, 1, '#8ff0c8'); px(x, 10, 10, 1, 1, '#8ff0c8');
    px(x, 3, 26, 3, 1, ru); px(x, 12, 28, 2, 1, ru);
    return outline(c, '#16181c');
  }
  function anvil() {
    // workbench with vise & tools
    const c = cv(20, 16), x = c.getContext('2d');
    px(x, 1, 8, 18, 3, '#7a5a3a'); px(x, 1, 8, 18, 1, '#a07a52'); px(x, 2, 11, 3, 4, '#4a3a28'); px(x, 15, 11, 3, 4, '#4a3a28');
    px(x, 5, 4, 7, 4, '#5a6070'); px(x, 5, 4, 7, 1, '#8a92a8'); px(x, 11, 6, 3, 1, '#4a4f5e');
    px(x, 14, 3, 2, 5, '#8a909c'); px(x, 13, 3, 4, 1, '#c9a83a');
    return outline(c, '#16181c');
  }
  function campfireBase() {
    // fire barrel
    const c = cv(16, 14), x = c.getContext('2d');
    px(x, 3, 6, 10, 7, '#4a3a30'); px(x, 3, 6, 10, 1, '#7a6250'); px(x, 3, 12, 10, 1, '#241c16');
    px(x, 5, 8, 2, 2, '#2a2018'); px(x, 9, 8, 2, 2, '#2a2018'); px(x, 6, 10, 4, 1, '#2a2018');
    px(x, 1, 12, 14, 2, '#5a5e68');
    for (let i = 0; i < 5; i++) px(x, 4 + i, 5 - (i % 2), 2, 1, '#ff8a2a');
    return outline(c, '#18120e');
  }
  function lilypad() { // floating debris
    const c = cv(14, 10), x = c.getContext('2d');
    ell(x, 7, 5, 5.6, 3.4, '#4a5a4c'); ell(x, 6.5, 4.5, 3.4, 2, '#5e705c'); px(x, 9, 2, 3, 1, '#3f7a74'); px(x, 5, 4, 2, 1, '#8fa86a'); px(x, 8, 5, 1, 1, '#2a3028');
    return outline(c, '#16201c');
  }
  function shellDeco() { // toxic canister
    const c = cv(9, 8), x = c.getContext('2d');
    px(x, 2, 2, 5, 4, '#8a4a32'); px(x, 3, 1, 3, 6, '#a85f42'); px(x, 2, 5, 5, 1, '#4e2c1c'); px(x, 4, 3, 1, 1, '#b8d84a');
    return outline(c, '#241612');
  }
  function starDeco() { // glass shard / ember
    const c = cv(9, 9), x = c.getContext('2d');
    px(x, 4, 1, 1, 7, '#8fd8c8'); px(x, 1, 4, 7, 1, '#8fd8c8'); px(x, 2, 2, 2, 2, '#c8f0e8'); px(x, 5, 5, 2, 2, '#c8f0e8'); px(x, 2, 5, 2, 2, '#5e9a90'); px(x, 5, 2, 2, 2, '#5e9a90'); px(x, 3, 3, 3, 3, '#e6fff8');
    return outline(c, '#1e3a36');
  }
  function portalStone() {
    // crimson rift gate
    const c = cv(38, 48), x = c.getContext('2d');
    px(x, 3, 42, 14, 5, '#3e3448'); px(x, 3, 42, 14, 1, '#5e526c'); px(x, 3, 46, 14, 1, '#261e30');
    px(x, 21, 42, 14, 5, '#3e3448'); px(x, 21, 42, 14, 1, '#5e526c'); px(x, 21, 46, 14, 1, '#261e30');
    ell(x, 19, 23, 15.5, 20.5, '#5a3a58');
    ell(x, 19, 22, 13.5, 18, '#3e2240');
    x.globalCompositeOperation = 'destination-out';
    ell(x, 19, 23, 9.5, 15.5, '#000');
    x.globalCompositeOperation = 'source-over';
    const rc = '#ff8a6a';
    px(x, 5, 17, 2, 2, rc); px(x, 31, 17, 2, 2, rc); px(x, 10, 6, 2, 2, rc); px(x, 26, 6, 2, 2, rc); px(x, 18, 3, 2, 2, rc);
    px(x, 3, 27, 2, 2, rc); px(x, 33, 27, 2, 2, rc); px(x, 8, 37, 2, 2, '#ffd27a'); px(x, 28, 37, 2, 2, '#ffd27a');
    px(x, 7, 12, 3, 1, '#7c5a80'); px(x, 28, 31, 3, 1, '#7c5a80');
    return outline(c, '#1a0e1c');
  }
  function altarStone() {
    const c = cv(26, 28), x = c.getContext('2d');
    const st = '#4a4454', sl = '#6c6678', sd = '#2e2a38', ru = '#ff6a4a';
    px(x, 3, 22, 20, 5, st); px(x, 3, 22, 20, 1, sl); px(x, 3, 26, 20, 1, sd);
    px(x, 6, 17, 14, 5, st); px(x, 6, 17, 14, 1, sl); px(x, 6, 21, 14, 1, sd);
    px(x, 8, 13, 10, 4, st); px(x, 8, 13, 10, 1, sl);
    px(x, 3, 8, 3, 9, st); px(x, 3, 8, 1, 9, sl); px(x, 20, 8, 3, 9, st); px(x, 22, 8, 1, 9, sd);
    px(x, 4, 6, 2, 2, ru); px(x, 20, 6, 2, 2, ru);
    px(x, 11, 15, 4, 2, '#1e1a28'); px(x, 12, 18, 2, 2, ru);
    px(x, 8, 23, 2, 2, ru); px(x, 15, 24, 2, 1, ru);
    return outline(c, '#141018');
  }
  function noticeBoard() {
    const c = cv(26, 28), x = c.getContext('2d');
    px(x, 3, 17, 3, 10, '#4a4e58'); px(x, 3, 17, 1, 10, '#7a808c');
    px(x, 20, 17, 3, 10, '#4a4e58'); px(x, 20, 17, 1, 10, '#7a808c');
    px(x, 1, 3, 24, 15, '#5a5248'); px(x, 1, 3, 24, 2, '#7c7264'); px(x, 1, 16, 24, 2, '#3a342e');
    px(x, 3, 5, 5, 6, '#e8e0c8'); px(x, 4, 6, 3, 1, '#5a4a34'); px(x, 4, 8, 3, 1, '#5a4a34'); px(x, 5, 10, 1, 1, '#d84a3a');
    px(x, 9, 6, 7, 5, '#f4ecd8'); px(x, 10, 7, 5, 1, '#5a4a34'); px(x, 10, 9, 4, 1, '#5a4a34');
    px(x, 17, 5, 5, 6, '#ffd98a'); px(x, 18, 6, 3, 1, '#5a4a34'); px(x, 18, 8, 3, 1, '#5a4a34');
    px(x, 13, 12, 1, 3, '#d84a3a');
    return outline(c, '#16130e');
  }
  function lighthouse() { // watchtower (origin landmark)
    const c = cv(46, 78), x = c.getContext('2d');
    const st = '#565a64', sl = '#7c808a', sd = '#33363e', ru = '#8a5232';
    px(x, 6, 70, 34, 8, '#4a4e58'); px(x, 6, 70, 34, 1, '#7c808a'); px(x, 6, 76, 34, 1, '#2c2e34');
    // lattice tower
    for (let y = 20; y <= 70; y++) {
      const k = (y - 20) / 50; const hw = 9 + k * 6;
      px(x, Math.round(23 - hw), y, 3, 1, st); px(x, Math.round(23 + hw) - 2, y, 3, 1, sd);
      if (y % 7 === 0) px(x, Math.round(23 - hw) + 3, y, Math.round(hw * 2) - 5, 1, '#43464c');
    }
    // cabin
    px(x, 12, 10, 22, 12, st); px(x, 12, 10, 22, 2, sl); px(x, 15, 13, 16, 6, '#ffd27a'); px(x, 21, 13, 1, 6, '#33363e'); px(x, 26, 13, 1, 6, '#33363e');
    px(x, 10, 22, 26, 3, sd);
    // roof + antenna
    px(x, 14, 5, 18, 5, '#8a4a38'); px(x, 16, 3, 14, 2, '#b0664a'); px(x, 22, 0, 2, 4, '#8a909c'); px(x, 22, 0, 2, 2, '#ff5a4a');
    px(x, 4, 44, 4, 6, ru); px(x, 38, 52, 4, 5, ru);
    return outline(c, '#14161a');
  }
  function barricadeTower() { return sigTower(); }

  const objCache = {};
  EVS.obj = function (type, variant) {
    const key = type + '_' + (variant || 0);
    if (objCache[key]) return objCache[key];
    let c;
    switch (type) {
      case 'tree': c = deadTree((variant || 0) * 31 + 5 + 100, false); break;
      case 'pine': c = deadTree((variant || 0) * 17 + 40, false); break;
      case 'pine_snow': c = deadTree((variant || 0) * 19 + 70, true); break;
      case 'palm': c = deadTree(120, false); break;
      case 'bush_berry': c = bush(true); break;
      case 'bush': c = bush(false); break;
      case 'rock': c = rockObj(false); break;
      case 'rock_snow': c = rockObj(true); break;
      case 'cactus': c = cactus(); break;
      case 'pillar': c = pillar(); break;
      case 'arch': c = arch(); break;
      case 'crystal': c = crystal(); break;
      case 'mushroom': c = mushroomGlow(); break;
      case 'lantern': c = lantern(); break;
      case 'fence': c = fence(); break;
      case 'chest': c = chest(false); break;
      case 'chest_open': c = chest(true); break;
      case 'house': c = house(variant || 0); break;
      case 'forge': c = house(4); break;
      case 'fountain': c = fountain(); break;
      case 'sign': c = signpost(); break;
      case 'shrine': c = shrineBase(); break;
      case 'lighthouse': c = lighthouse(); break;
      case 'statue': c = statue(); break;
      case 'anvil': c = anvil(); break;
      case 'campfire': c = campfireBase(); break;
      case 'lily': c = lilypad(); break;
      case 'shell': c = shellDeco(); break;
      case 'star': c = starDeco(); break;
      case 'portal': c = portalStone(); break;
      case 'altar': c = altarStone(); break;
      case 'board': c = noticeBoard(); break;
      case 'wreck': c = wreckCar(variant || 0); break;
      case 'barrel': c = barrel(); break;
      case 'rebar': c = rebar(); break;
      case 'lamp': c = brokenLamp(); break;
      case 'sandbag': c = sandbag(); break;
      case 'antenna': c = antennaMast(); break;
      case 'signaltower': c = sigTower(); break;
      case 'bunker': c = bunkerEnt(); break;
      case 'beacon': c = beaconObj(); break;
      case 'radio': c = radioTable(); break;
      case 'medtent': c = medTent(); break;
      case 'scrappile': c = scrapPile(); break;
      case 'hazard': c = hazardSign(); break;
      default: c = cv(1, 1);
    }
    objCache[key] = c;
    return c;
  };

  EVS.drawCreature = drawCreature;

  // ================================================================ procedural creatures (무한 캐릭터)
  // 12 distinct pixel archetypes x 6 elements x 3 palettes x 5 rarity tiers, all seeded.
  const PROC_ARCH = EVS.PROC_ARCH = [
    { ko: '슬라임' }, { ko: '여우' }, { ko: '용' }, { ko: '곰' }, { ko: '부엉이' }, { ko: '늑대' },
    { ko: '도깨비' }, { ko: '거북' }, { ko: '고양이' }, { ko: '박쥐' }, { ko: '정령' }, { ko: '골렘' }
  ];
  EVS.RAR_KO = ['일반', '희귀', '영웅', '전설', '신화'];
  EVS.RAR_COL = ['#dfe7ee', '#5fb0ff', '#c07cff', '#ffd84a', '#ff7ac8'];
  EVS.RAR_PREF = [
    ['재', '녹슨', '먼지', '잿빛', '그을린'],
    ['안개', '배터리', '냉각', '연기', '이끼'],
    ['폭풍', '화염', '방사능', '수정', '심연'],
    ['고대', '붉은균열', '태양', '별빛', '월광'],
    ['창세', '무한', '오메가', '영원', '신성']
  ];
  // [main, light, belly, dark, accent] x 3 palettes per element
  const PROC_PAL = [
    [['#ff7b3a', '#ffb46a', '#ffe0a8', '#b23f1f', '#ffe066'], ['#e0462c', '#ff7a5a', '#ffd0b8', '#8e2414', '#ffd24a'], ['#5a7cff', '#94b4ff', '#e0e8ff', '#2a3fa8', '#9ff0ff']],
    [['#3aa7ff', '#7cc8ff', '#d0ecff', '#1e6bb0', '#bfe8ff'], ['#2fd0c8', '#7ff0e6', '#dcfff8', '#168a86', '#c4fff6'], ['#5a6cff', '#9aa8ff', '#e0e4ff', '#2c3aa8', '#c8d0ff']],
    [['#4fbf52', '#8be07a', '#dff6c0', '#267a3a', '#ffe066'], ['#7ab83a', '#b6e06a', '#f0f6c8', '#3f7a1e', '#ffd84a'], ['#2fa878', '#6fe0b0', '#d8fff0', '#186648', '#fff0a0']],
    [['#7fe0f0', '#b8f2fa', '#f0feff', '#3b95ad', '#ffffff'], ['#a8c8ff', '#d4e4ff', '#f8fbff', '#4a6ab8', '#c8f4ff'], ['#9be0d8', '#cff6f0', '#ffffff', '#3e8a80', '#e6fdff']],
    [['#b98556', '#e0b47e', '#f0dfc6', '#744f32', '#ffd84a'], ['#8f8a98', '#bcb8c8', '#e8e6ee', '#55505e', '#c8f4ff'], ['#a06a4a', '#d09a6a', '#f6e0c8', '#5e3a24', '#ffb04a']],
    [['#7fd4b8', '#b8f0dc', '#e8fff6', '#3f8f7a', '#ffffff'], ['#8fd0f0', '#c0e8fa', '#f0fbff', '#3f7aa0', '#fff6c8'], ['#b8d48a', '#dff0b8', '#f6ffe8', '#6a8a3a', '#ffffff']]
  ];
  EVS.PROC_PAL = PROC_PAL;
  function procArch(seed) {
    let h = Math.imul(seed | 0, 2654435761) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    h ^= h >>> 13;
    return (h >>> 0) % 12;
  }
  function procPalIdx(seed, el) {
    return Math.floor(hash2(seed | 0, el * 13 + 5, 71) * 3) % 3;
  }
  function procName(seed, rar) {
    const a = procArch(seed);
    const pi = Math.floor(hash2(seed | 0, a, 19) * 5) % 5;
    const rr = Math.max(0, Math.min(4, rar | 0));
    return EVS.RAR_PREF[rr][pi] + PROC_ARCH[a].ko;
  }
  EVS.procInfo = function (seed, elIdx, rar) {
    const arch = procArch(seed);
    return { arch: arch, elIdx: elIdx, rar: rar, pal: procPalIdx(seed, elIdx), name: procName(seed, rar), base: PROC_ARCH[arch].ko };
  };

  function drawCrest(x, cx, cy, el, P) {
    if (el === 0) { px(x, cx - 1, cy - 2, 2, 2, P.a); px(x, cx, cy - 4, 1, 2, '#ffe066'); px(x, cx - 2, cy - 1, 1, 1, P.a); px(x, cx + 1, cy - 1, 2, 1, P.a); }
    else if (el === 1) { px(x, cx, cy - 4, 1, 2, '#dff2ff'); px(x, cx - 1, cy - 2, 3, 2, P.a); px(x, cx, cy - 2, 1, 1, '#ffffff'); }
    else if (el === 2) { px(x, cx, cy - 2, 1, 2, P.d); px(x, cx + 1, cy - 4, 2, 2, P.a); px(x, cx + 1, cy - 3, 1, 1, P.l); px(x, cx - 2, cy - 3, 1, 2, P.a); }
    else if (el === 3) { px(x, cx, cy - 4, 1, 4, '#e6fdff'); px(x, cx + 1, cy - 3, 1, 2, P.a); px(x, cx - 1, cy - 2, 1, 2, P.a); }
    else if (el === 4) { px(x, cx - 2, cy - 2, 4, 2, P.a); px(x, cx - 1, cy - 3, 2, 1, P.l); px(x, cx - 2, cy - 1, 1, 1, P.d); }
    else { px(x, cx - 1, cy - 3, 3, 1, P.a); px(x, cx + 1, cy - 2, 2, 1, P.l); px(x, cx - 2, cy - 1, 2, 1, P.a); px(x, cx, cy, 2, 1, P.l); }
  }
  function drawRarDeco(x, rar, col) {
    if (rar === 1) { px(x, 14, 2, 2, 2, '#eaf8ff'); px(x, 3, 4, 1, 1, '#bfe8ff'); px(x, 15, 5, 1, 1, '#bfe8ff'); }
    else if (rar === 2) { px(x, 7, 0, 4, 2, '#b25cff'); px(x, 8, 0, 2, 1, '#e0b8ff'); px(x, 5, 2, 1, 1, '#e0b8ff'); px(x, 12, 2, 1, 1, '#e0b8ff'); }
    else if (rar === 3) { px(x, 5, 0, 8, 3, '#ffd84a'); px(x, 5, 0, 1, 2, '#ffd84a'); px(x, 7, 0, 1, 2, '#ffd84a'); px(x, 10, 0, 1, 2, '#ffd84a'); px(x, 12, 0, 1, 2, '#ffd84a'); px(x, 8, 1, 2, 1, '#ff5d6c'); px(x, 5, 2, 8, 1, '#c88a1e'); }
    else if (rar === 4) { px(x, 5, 0, 8, 3, '#ffd84a'); px(x, 5, 0, 1, 2, '#ffd84a'); px(x, 7, 0, 1, 2, '#ffd84a'); px(x, 10, 0, 1, 2, '#ffd84a'); px(x, 12, 0, 1, 2, '#ffd84a'); px(x, 8, 1, 2, 1, '#7ff0ff'); px(x, 5, 2, 8, 1, '#fff0a0'); px(x, 2, 2, 2, 2, '#ff9ae0'); px(x, 14, 1, 2, 2, '#9ff0ff'); px(x, 0, 8, 1, 1, '#fff6c8'); px(x, 17, 7, 1, 1, '#fff6c8'); }
  }
  function drawProcCreature(arch, el, palIdx, rar, f) {
    const c = cv(18, 18), x = c.getContext('2d');
    const pl = PROC_PAL[el][palIdx % 3];
    const P = { m: pl[0], l: pl[1], b: pl[2], d: pl[3], a: pl[4] };
    const EYE = '#20242e', WH = '#ffffff';
    let crestUsed = false, crestX = 9, crestY = 4;
    switch (arch) {
      case 0: { // slime
        if (f === 0) { ell(x, 9, 11.5, 5.5, 4.3, P.m); ell(x, 9, 12.6, 3.8, 2.5, P.b); ell(x, 6.2, 9.8, 1.8, 1.1, P.l); }
        else { ell(x, 9, 12.6, 6.2, 3.3, P.m); ell(x, 9, 13.3, 4.3, 1.9, P.b); ell(x, 5.6, 10.6, 1.4, 0.9, P.l); }
        px(x, 5, 10, 2, 2, WH); px(x, 11, 10, 2, 2, WH); px(x, 6, 11, 1, 1, EYE); px(x, 12, 11, 1, 1, EYE);
        crestX = 9; crestY = 4; crestUsed = true; break;
      }
      case 1: { // fox
        ell(x, 9, f === 0 ? 12.6 : 13, 4.1, 2.9, P.m); ell(x, 9, 8.4, 3.7, 3.1, P.m);
        px(x, 5, 3, 2, 3, P.m); px(x, 5, 3, 1, 1, P.d); px(x, 11, 3, 2, 3, P.m); px(x, 12, 3, 1, 1, P.d);
        ell(x, 9, 10.2, 1.9, 1.3, P.b); px(x, 9, 10, 1, 1, '#3a2a1e');
        px(x, 6, 8, 1, 2, EYE); px(x, 12, 8, 1, 2, EYE);
        ell(x, 14.5, f === 0 ? 12 : 11.2, 2, 2.6, P.m); px(x, 15, f === 0 ? 10 : 9, 2, 2, P.b);
        px(x, 6, 15, 2, 1, P.d); px(x, 10, 15, 2, 1, P.d);
        crestX = 9; crestY = 5; crestUsed = true; break;
      }
      case 2: { // dragon
        ell(x, 9, f === 0 ? 11.8 : 12.2, 3.6, 3.2, P.m); ell(x, 9, 13, 2.2, 1.6, P.b);
        ell(x, f === 0 ? 3.4 : 3.8, 9, 2.2, 3.4, P.l); ell(x, f === 0 ? 14.6 : 14.2, 9, 2.2, 3.4, P.l);
        ell(x, 9, 7.2, 3.8, 2.9, P.m); ell(x, 9, 8.9, 2.3, 1.4, P.b);
        px(x, 5, 2, 1, 3, P.a); px(x, 12, 2, 1, 3, P.a); px(x, 4, 1, 1, 2, P.a); px(x, 13, 1, 1, 2, P.a);
        px(x, 6, 6, 2, 2, WH); px(x, 7, 7, 1, 1, EYE); px(x, 10, 6, 2, 2, WH); px(x, 10, 7, 1, 1, EYE);
        px(x, 1, 13, 3, 2, P.m); px(x, 0, 14, 2, 1, P.d);
        px(x, 6, 14, 2, 1, P.d); px(x, 10, 14, 2, 1, P.d);
        break;
      }
      case 3: { // bear
        ell(x, 9, f === 0 ? 12.5 : 13, 5.2, 3.7, P.m); ell(x, 9, 10.8, 4.2, 2.2, P.l);
        ell(x, 9, f === 0 ? 8 : 8.4, 4.1, 3.3, P.m);
        circ(x, 5, 4.4, 1.7, P.m); circ(x, 13, 4.4, 1.7, P.m); px(x, 5, 4, 1, 1, P.b); px(x, 12, 4, 1, 1, P.b);
        ell(x, 9, 9.8, 2, 1.4, P.b); px(x, 9, 9, 1, 1, '#2a1a12');
        px(x, 6, 7, 1, 2, EYE); px(x, 12, 7, 1, 2, EYE);
        px(x, 4, 15, 2, 1, P.b); px(x, 12, 15, 2, 1, P.b);
        crestX = 9; crestY = 3; crestUsed = true; break;
      }
      case 4: { // owl
        ell(x, 9, f === 0 ? 10.5 : 11, 4.4, f === 0 ? 4.7 : 4.4, P.m); ell(x, 9, 12.4, 2.8, 2.8, P.b);
        px(x, 5, 2, 1, 4, P.a); px(x, 12, 2, 1, 4, P.a); px(x, 5, 2, 1, 1, P.l); px(x, 12, 2, 1, 1, P.l);
        px(x, 3, f === 0 ? 8 : 9, 2, 4, P.d); px(x, 13, f === 0 ? 8 : 9, 2, 4, P.d);
        px(x, 6, 8, 3, 3, WH); px(x, 10, 8, 3, 3, WH); px(x, 7, 9, 2, 2, EYE); px(x, 11, 9, 2, 2, EYE);
        px(x, 7, 9, 1, 1, '#ffffff'); px(x, 11, 9, 1, 1, '#ffffff');
        px(x, 8, 11, 2, 1, P.a); px(x, 9, 12, 1, 1, P.a);
        px(x, 6, 15, 2, 1, P.a); px(x, 10, 15, 2, 1, P.a);
        break;
      }
      case 5: { // wolf
        ell(x, 9, f === 0 ? 12.4 : 12.8, 4.5, 2.9, P.m); ell(x, 9, 8.4, 3.7, 3, P.m);
        px(x, 5, 3, 2, 4, P.m); px(x, 5, 3, 1, 1, P.d); px(x, 11, 3, 2, 4, P.m); px(x, 12, 3, 1, 1, P.d);
        ell(x, 9, 10.2, 1.8, 1.3, P.b); px(x, 9, 10, 1, 1, '#2a2a34');
        px(x, 6, 8, 1, 2, P.a); px(x, 12, 8, 1, 2, P.a);
        ell(x, 14.5, f === 0 ? 11.5 : 12, 2, 2.5, P.m);
        px(x, 6, 15, 2, 1, P.d); px(x, 10, 15, 2, 1, P.d);
        crestX = 9; crestY = 5; crestUsed = true; break;
      }
      case 6: { // oni / dokkaebi
        ell(x, 9, f === 0 ? 12 : 12.4, 4.1, 3.5, P.m); px(x, 3, 11, 2, 2, P.m); px(x, 13, 11, 2, 2, P.m); ell(x, 9, 13, 2.2, 1.6, P.b);
        ell(x, 9, 8, 4, 3.3, P.m);
        px(x, 5, 3, 2, 3, P.a); px(x, 11, 3, 2, 3, P.a); px(x, 5, 2, 1, 1, P.l); px(x, 12, 2, 1, 1, P.l);
        px(x, 6, 8, 2, 2, '#ffe066'); px(x, 10, 8, 2, 2, '#ffe066'); px(x, 7, 9, 1, 1, '#3a1a1a'); px(x, 11, 9, 1, 1, '#3a1a1a');
        px(x, 8, 11, 1, 2, WH); px(x, 10, 11, 1, 2, WH);
        px(x, 6, 15, 2, 1, P.d); px(x, 10, 15, 2, 1, P.d);
        break;
      }
      case 7: { // turtle
        ell(x, 9, f === 0 ? 11.8 : 12.2, 5.4, 3.9, P.m); ell(x, 9, 14, 4.6, 1.6, P.d);
        px(x, 6, 10, 2, 2, P.b); px(x, 9, 9, 2, 2, P.b); px(x, 12, 11, 2, 2, P.b); px(x, 8, 12, 2, 1, P.d);
        circ(x, 9, f === 0 ? 7.4 : 7.8, 2.5, P.l); px(x, 8, 7, 1, 1, EYE); px(x, 11, 7, 1, 1, EYE);
        px(x, 4, 14, 2, 2, P.l); px(x, 12, 14, 2, 2, P.l);
        px(x, 14, 13, 2, 1, P.l);
        crestX = 9; crestY = 4; crestUsed = true; break;
      }
      case 8: { // cat
        ell(x, 9, f === 0 ? 12.4 : 12.8, 3.8, 2.9, P.m); ell(x, 9, 8.4, 3.8, 3, P.m);
        px(x, 5, 3, 1, 4, P.m); px(x, 6, 4, 1, 3, P.m); px(x, 12, 3, 1, 4, P.m); px(x, 11, 4, 1, 3, P.m);
        px(x, 6, 8, 2, 2, WH); px(x, 10, 8, 2, 2, WH); px(x, 7, 9, 1, 1, EYE); px(x, 11, 9, 1, 1, EYE);
        px(x, 9, 10, 1, 1, P.a); px(x, 3, 10, 2, 1, P.b); px(x, 13, 10, 2, 1, P.b);
        px(x, 14, f === 0 ? 9 : 8, 1, 5, P.m); px(x, 13, f === 0 ? 8 : 7, 2, 1, P.m);
        px(x, 6, 15, 2, 1, P.b); px(x, 10, 15, 2, 1, P.b);
        crestX = 9; crestY = 5; crestUsed = true; break;
      }
      case 9: { // bat
        const wy = f === 0 ? 8 : 9;
        ell(x, 4, wy, 3.3, 2.1, P.l); ell(x, 14, wy, 3.3, 2.1, P.l);
        px(x, 1, wy - 2, 1, 2, P.m); px(x, 16, wy - 2, 1, 2, P.m);
        circ(x, 9, f === 0 ? 9.4 : 10, 3.0, P.m); ell(x, 9, 10.6, 1.6, 1.8, P.b);
        px(x, 6, 3, 1, 3, P.m); px(x, 11, 3, 1, 3, P.m); px(x, 6, 2, 1, 1, P.a); px(x, 11, 2, 1, 1, P.a);
        px(x, 7, 8, 1, 2, P.a); px(x, 10, 8, 1, 2, P.a);
        px(x, 8, 11, 1, 1, WH); px(x, 10, 11, 1, 1, WH);
        break;
      }
      case 10: { // spirit / wisp
        const b = f === 0 ? 0 : -1;
        circ(x, 9, 10 + b, 4.2, P.m); circ(x, 9, 10.5 + b, 2.4, P.l); px(x, 8, 9 + b, 2, 2, P.b);
        px(x, 8, 14 + b, 2, 2, P.m); px(x, 9, 16 + b, 1, 1, P.m);
        px(x, 7, 9 + b, 1, 2, EYE); px(x, 10, 9 + b, 1, 2, EYE);
        px(x, 3, 10 + b, 1, 1, P.a); px(x, 14, 10 + b, 1, 1, P.a); px(x, 4, 5 + b, 1, 1, P.a); px(x, 13, 5 + b, 1, 1, P.a);
        crestX = 9; crestY = 4 + b; crestUsed = true; break;
      }
      case 11: { // golem
        px(x, 5, 8, 8, 7, P.m); px(x, 5, 8, 8, 1, P.l); px(x, 11, 9, 2, 6, P.d);
        px(x, 2, 8, 3, 4, P.l); px(x, 13, 8, 3, 4, P.l); px(x, 2, 11, 3, 1, P.d); px(x, 13, 11, 3, 1, P.d);
        px(x, 6, 4, 6, 4, P.m); px(x, 6, 4, 6, 1, P.l);
        px(x, 7, 6, 1, 2, P.a); px(x, 10, 6, 1, 2, P.a);
        px(x, 8, 11, 2, 2, P.b); px(x, 8, 11, 1, 1, P.a);
        px(x, 6, f === 0 ? 15 : 14, 2, 1, P.d); px(x, 10, f === 0 ? 15 : 14, 2, 1, P.d);
        crestX = 9; crestY = 4; crestUsed = true; break;
      }
    }
    if (crestUsed) drawCrest(x, crestX, crestY, el, P);
    drawRarDeco(x, rar, P.a);
    return c;
  }

  const procCache = new Map();
  const PROC_CACHE_MAX = 420;
  EVS.procSprites = function (seed, elIdx, rar) {
    const key = (seed >>> 0) + ':' + elIdx + ':' + rar;
    let s = procCache.get(key);
    if (s) return s;
    const info = EVS.procInfo(seed, elIdx, rar);
    const f0 = outline(drawProcCreature(info.arch, elIdx, info.pal, rar, 0), '#1f2530');
    const f1 = outline(drawProcCreature(info.arch, elIdx, info.pal, rar, 1), '#1f2530');
    s = { frames: [f0, f1], white: [tint(f0, '#ffffff'), tint(f1, '#ffffff')], sil: sil(f0, '#39434d'), info: info };
    if (procCache.size > PROC_CACHE_MAX) { const k0 = procCache.keys().next().value; procCache.delete(k0); }
    procCache.set(key, s);
    return s;
  };
  EVS.procURL = function (seed, elIdx, rar, sc) {
    const k = 'p' + (seed >>> 0) + ':' + elIdx + ':' + rar + ':' + (sc || 2);
    if (dataURLCache[k]) return dataURLCache[k];
    const s = EVS.procSprites(seed, elIdx, rar);
    return (dataURLCache[k] = scale(s.frames[0], sc || 2).toDataURL());
  };
  // a fixed demo creature for each archetype (dex display of discovered forms)
  EVS.archDemoSeed = function (arch) { return arch + 12 * 37; };

  // ================================================================ story portraits (24x24)
  const portraitCache = {};
  EVS.portrait = function (id) {
    if (portraitCache[id]) return portraitCache[id];
    const c = cv(24, 24), x = c.getContext('2d');
    const bg = { roan: '#33301f', vern: '#3a2a22', miru: '#1c3a40', arin: '#34203c', hero: '#3a2c1c', lantern: '#1a2830', survivor: '#2e3238', mechanic: '#34302a', medic: '#333a34', vendor: '#3a3324', guard: '#2a3024', scav: '#362e24' }[id] || '#262c30';
    px(x, 0, 0, 24, 24, bg);
    px(x, 0, 0, 24, 1, 'rgba(255,255,255,0.10)'); px(x, 0, 23, 24, 1, 'rgba(0,0,0,0.28)');
    if (id === 'roan') {
      px(x, 4, 21, 16, 3, '#3f6a4a'); px(x, 5, 20, 14, 2, '#55895f');
      ell(x, 12, 15.5, 7.4, 5.4, '#3f6a4a');
      ell(x, 12, 10.5, 5.5, 5.5, '#f2c9a0');
      ell(x, 12, 5.5, 6, 3.2, '#d8dbe4'); px(x, 5, 6, 2, 5, '#d8dbe4'); px(x, 17, 6, 2, 5, '#d8dbe4');
      px(x, 6, 8, 3, 1, '#8a8f9a'); px(x, 15, 8, 3, 1, '#8a8f9a');
      px(x, 7, 9, 2, 2, '#20242e'); px(x, 15, 9, 2, 2, '#20242e'); px(x, 7, 9, 1, 1, '#ffffff'); px(x, 15, 9, 1, 1, '#ffffff');
      px(x, 11, 11, 2, 2, '#e0a878');
      ell(x, 12, 16.5, 4.4, 2.8, '#eef0f4'); px(x, 10, 14, 4, 1, '#c8ccd6');
      px(x, 9, 21, 6, 2, '#ffd84a');
    } else if (id === 'vern') {
      px(x, 3, 21, 18, 3, '#4a3a36');
      ell(x, 12, 15.5, 8.5, 6, '#6a3f2a');
      ell(x, 12, 10.5, 5.5, 5.5, '#d89a6a');
      ell(x, 12, 5.5, 6, 3, '#3a2a24'); px(x, 5, 6, 2, 4, '#3a2a24'); px(x, 17, 6, 2, 4, '#3a2a24');
      px(x, 4, 7, 16, 2, '#c8422e');
      px(x, 7, 10, 2, 1, '#2a2018'); px(x, 15, 10, 2, 1, '#2a2018');
      px(x, 7, 11, 2, 2, '#20242e'); px(x, 15, 11, 2, 2, '#20242e');
      px(x, 11, 12, 2, 2, '#b87a52');
      px(x, 8, 15, 8, 4, '#3a2a24'); px(x, 10, 15, 4, 1, '#8a5a3a');
      px(x, 1, 19, 4, 1, '#8a8f9a'); px(x, 0, 18, 2, 5, '#8a8f9a');
    } else if (id === 'miru') {
      px(x, 4, 21, 16, 3, '#3f6ab8');
      ell(x, 12, 15.5, 7, 5.2, '#4a7ac8');
      ell(x, 12, 10, 5.4, 5.4, '#f8d4b0');
      ell(x, 12, 5, 6.2, 3.4, '#3fc0b8'); px(x, 5, 5, 2, 4, '#3fc0b8'); px(x, 17, 5, 2, 4, '#3fc0b8');
      px(x, 4, 3, 4, 2, '#3fc0b8');
      px(x, 6, 9, 5, 1, '#1f2530'); px(x, 6, 12, 5, 1, '#1f2530'); px(x, 6, 9, 1, 4, '#1f2530'); px(x, 10, 9, 1, 4, '#1f2530');
      px(x, 13, 9, 5, 1, '#1f2530'); px(x, 13, 12, 5, 1, '#1f2530'); px(x, 13, 9, 1, 4, '#1f2530'); px(x, 17, 9, 1, 4, '#1f2530');
      px(x, 11, 10, 2, 1, '#1f2530');
      px(x, 7, 10, 3, 2, '#bfe8ff'); px(x, 14, 10, 3, 2, '#bfe8ff');
      px(x, 8, 11, 1, 1, '#20242e'); px(x, 15, 11, 1, 1, '#20242e');
      px(x, 11, 13, 2, 1, '#e8a888');
      px(x, 15, 18, 3, 5, '#fff2d8'); px(x, 16, 17, 1, 2, '#e8c98a'); px(x, 18, 15, 1, 4, '#ffd84a');
    } else if (id === 'arin') {
      ell(x, 12, 15, 8.5, 6, '#3a4a8a');
      ell(x, 12, 10.5, 5.4, 5.4, '#f4e8d8');
      ell(x, 12, 6.5, 7.4, 4.4, '#34448a'); px(x, 4, 6, 2, 8, '#34448a'); px(x, 18, 6, 2, 8, '#34448a');
      px(x, 6, 7, 12, 1, '#ffd84a');
      px(x, 7, 11, 2, 2, '#7ff0e8'); px(x, 15, 11, 2, 2, '#7ff0e8');
      px(x, 11, 13, 2, 1, '#d8b0a0');
      px(x, 10, 19, 4, 4, '#ffd84a'); px(x, 11, 20, 2, 2, '#fffbe0'); px(x, 11, 18, 2, 1, '#7a5a20'); px(x, 8, 21, 8, 1, '#ffd84a');
      px(x, 2, 2, 1, 1, '#fff6c8'); px(x, 21, 4, 1, 1, '#fff6c8'); px(x, 20, 1, 1, 1, '#7ff0e8');
    } else if (id === 'lantern') {
      // narrator: field radio
      px(x, 4, 7, 16, 12, '#39424c'); px(x, 4, 7, 16, 2, '#5a6470'); px(x, 5, 10, 9, 5, '#0e2422');
      px(x, 6, 12, 6, 1, '#8ff0c8'); px(x, 6, 14, 3, 1, '#8ff0c8'); px(x, 15, 11, 3, 3, '#ffb04a'); px(x, 15, 15, 1, 1, '#ff5a4a');
      px(x, 18, 2, 1, 6, '#9aa0ac'); px(x, 13, 2, 1, 5, '#9aa0ac'); px(x, 8, 19, 8, 2, '#2a3038');
      px(x, 2, 4, 1, 1, '#8ff0c8'); px(x, 21, 16, 1, 1, '#ffd27a');
    } else if (id === 'survivor') {
      ell(x, 12, 16, 7.4, 5.6, '#5a6a4a'); ell(x, 12, 10.5, 5.4, 5.4, '#e8c098');
      ell(x, 12, 6.5, 6.4, 3.4, '#4a4038'); px(x, 5, 6, 2, 6, '#4a4038'); px(x, 17, 6,2, 6, '#4a4038');
      px(x, 5, 8, 14, 2, '#8a8f9a'); px(x, 7, 9, 2, 2, '#20242e'); px(x, 15, 9, 2, 2, '#20242e');
      px(x, 11, 12, 2, 1, '#c08a64'); px(x, 9, 18, 6, 2, '#8a8f9a');
    } else if (id === 'mechanic') {
      ell(x, 12, 16, 7.6, 5.8, '#6a5038'); ell(x, 12, 10.5, 5.4, 5.4, '#dcae80');
      px(x, 5, 4, 14, 4, '#5a5560'); px(x, 5, 8, 14, 2, '#33363e'); px(x, 9, 2, 6, 3, '#ffb04a');
      px(x, 7, 10, 2, 2, '#20242e'); px(x, 15, 10, 2, 2, '#20242e'); px(x, 11, 13, 2, 1, '#8a5a3a');
      px(x, 2, 18, 5, 1, '#8a909c'); px(x, 1, 16, 2, 5, '#8a909c');
    } else if (id === 'medic') {
      ell(x, 12, 16, 7.2, 5.6, '#d8d2c0'); ell(x, 12, 10.5, 5.4, 5.4, '#f4d0ac');
      px(x, 5, 4, 14, 4, '#e8e4d6'); px(x, 7, 8, 3, 1, '#a8a08a'); px(x, 14, 8, 3, 1, '#a8a08a');
      px(x, 7, 10, 2, 2, '#20242e'); px(x, 15, 10, 2, 2, '#20242e');
      px(x, 10, 13, 4, 4, '#ffd84a'); px(x, 11, 14, 2, 2, '#fff3b0');
    } else if (id === 'vendor') {
      ell(x, 12, 16, 7.6, 5.8, '#6a7a4a'); ell(x, 12, 10.5, 5.4, 5.4, '#e8c098');
      ell(x, 12, 6, 7.4, 3, '#6a5034'); px(x, 4, 6, 16, 2, '#8a6a42');
      px(x, 7, 10, 2, 2, '#20242e'); px(x, 15, 10, 2, 2, '#20242e'); px(x, 11, 13, 2, 1, '#b07a58');
      px(x, 18, 15, 4, 5, '#c9a83a'); px(x, 19, 16, 2, 1, '#fff0a0');
    } else if (id === 'guard') {
      ell(x, 12, 16, 7.8, 5.8, '#4a5a3a'); ell(x, 12, 10.5, 5.4, 5.4, '#e8c098');
      px(x, 5, 4, 14, 5, '#3a3e34'); px(x, 6, 9, 12, 2, '#262a22'); px(x, 9, 9, 2, 2, '#8ff0c8'); px(x, 13, 9, 2, 2, '#8ff0c8');
      px(x, 11, 13, 2, 1, '#a87a56'); px(x, 18, 12, 6, 2, '#8a909c'); px(x, 21, 6, 2, 8, '#8a909c');
    } else if (id === 'scav') {
      ell(x, 12, 16, 7.4, 5.6, '#8a6a3a'); ell(x, 12, 10.5, 5.4, 5.4, '#e8c098');
      ell(x, 12, 6, 6.6, 3.2, '#4a3a2a'); px(x, 5, 7, 2, 4, '#4a3a2a'); px(x, 17, 7, 2, 4, '#4a3a2a');
      px(x, 7, 10, 2, 2, '#20242e'); px(x, 15, 10, 2, 2, '#20242e'); px(x, 11, 13, 2, 1, '#a87a56');
      px(x, 2, 3, 2, 18, '#7a808c'); px(x, 1, 4, 4, 2, '#ffb04a');
    } else { // hero
      px(x, 4, 21, 16, 3, '#2f7a4a');
      ell(x, 12, 15.5, 7, 5.2, '#2ea36e');
      ell(x, 12, 10, 5.4, 5.4, '#f8cfa0');
      ell(x, 12, 5, 6, 3.2, '#a86a36'); px(x, 5, 5, 2, 5, '#a86a36'); px(x, 17, 5, 2, 5, '#7a4a26');
      px(x, 7, 10, 2, 2, '#20242e'); px(x, 15, 10, 2, 2, '#20242e'); px(x, 7, 10, 1, 1, '#ffffff'); px(x, 15, 10, 1, 1, '#ffffff');
      px(x, 11, 12, 2, 1, '#e0a878');
      px(x, 9, 15, 6, 1, '#1d7a52'); px(x, 8, 21, 8, 1, '#ffd84a');
    }
    portraitCache[id] = c;
    return c;
  };

  window.EVS = EVS;
})();
