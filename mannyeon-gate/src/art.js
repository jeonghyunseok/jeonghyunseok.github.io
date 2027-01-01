/* 만년의 문 — 픽셀 아트 코어 (16px 도트 타일 · 6시대 지형 · 소품 23종 · 만년의 문 · 제단 · 픽업) */
'use strict';

var Art = (function () {
  var PS = 0.75;         // 세계 단위 → 논리 픽셀
  var TS = 16;           // 타일 논리 픽셀
  var INK = '#241b32';

  /* =========================================================== 기본 도트 헬퍼 */
  function cv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); var x = c.getContext('2d'); x.imageSmoothingEnabled = false; return c; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(x, y, s) {
    var h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((s | 0) + 1, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function rngFrom(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function pEll(c, cx, cy, rx, ry, col) {
    c.fillStyle = col;
    var x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) c.fillRect(x, y, 1, 1);
    }
  }
  function pRing(c, cx, cy, rx, ry, col) {
    c.fillStyle = col;
    var x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1), y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      var d = dx * dx + dy * dy;
      if (d <= 1 && d >= 0.72) c.fillRect(x, y, 1, 1);
    }
  }
  function pLine(c, x0, y0, x1, y1, col, w) {
    w = w || 1;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    c.fillStyle = col;
    for (var n = 0; n < 999; n++) {
      c.fillRect(x0, y0, w, w);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }
  function pRect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function pFrame(c, x, y, w, h, col) {
    c.fillStyle = col; c.fillRect(x, y, w, 1); c.fillRect(x, y + h - 1, w, 1); c.fillRect(x, y, 1, h); c.fillRect(x + w - 1, y, 1, h);
  }
  function sil(src, col) {
    var c = cv(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function outline(src, col) {
    var s = sil(src, col || INK);
    var o = cv(src.width, src.height), x = o.getContext('2d');
    var off = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (var i = 0; i < off.length; i++) x.drawImage(s, off[i][0], off[i][1]);
    x.drawImage(src, 0, 0);
    return o;
  }
  function flipH(src) {
    var c = cv(src.width, src.height), x = c.getContext('2d');
    x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
    return c;
  }
  function hex2rgb(h) {
    h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16); return [n >> 16, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    var A = hex2rgb(a), B = hex2rgb(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }
  function shade(hex, amt) {
    var c = hex2rgb(hex);
    return 'rgb(' + clamp(c[0] + amt, 0, 255) + ',' + clamp(c[1] + amt, 0, 255) + ',' + clamp(c[2] + amt, 0, 255) + ')';
  }
  function rgba(hex, a) { var c = hex2rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  /* 문자열 격자 → 스프라이트 캔버스 */
  var BASE_PAL = {
    k: '#241b32', K: '#161022', w: '#ffffff', W: '#fff4dc', g: '#cfd6e0', G: '#8d97a8',
    s: '#ffd6b0', S: '#e0a57e', h: '#3b2a4d', H: '#5a4370',
    r: '#e2503f', R: '#a8302c', y: '#ffd166', Y: '#c98a2e', o: '#f08a3c', O: '#b85f22',
    b: '#5f8fe0', B: '#2f4f9a', c: '#8fd8ff', C: '#3f8fcf', t: '#5fc7b8', T: '#2f8f88',
    e: '#8fd06a', E: '#4f9a55', n: '#9a6a45', N: '#6b4630', p: '#b06bd6', P: '#6f3f9a',
    m: '#f2b8d0', M: '#c9688c', d: '#4a5568', D: '#2f3646'
  };
  function mkSprite(rows, pal, w) {
    var W = w || 0, i;
    for (i = 0; i < rows.length; i++) if (rows[i].length > W) W = rows[i].length;
    var c = cv(W, rows.length), x = c.getContext('2d');
    var P = {}; for (var kk in BASE_PAL) P[kk] = BASE_PAL[kk];
    if (pal) for (var pk in pal) P[pk] = pal[pk];
    for (var y = 0; y < rows.length; y++) {
      var row = rows[y];
      for (var xx = 0; xx < row.length; xx++) {
        var ch = row[xx]; if (ch === '.' || ch === ' ') continue;
        var col = P[ch]; if (!col) continue;
        x.fillStyle = col; x.fillRect(xx, y, 1, 1);
      }
    }
    return c;
  }
  function mkOutlined(rows, pal, w) { return outline(mkSprite(rows, pal, w), INK); }

  /* =========================================================== 타일셋 (시대별 6종) */
  var _tiles = {}, _pathSt = {}, _arena = {}, _prop = {}, _gate = {}, _scene = {};

  function makeTile(eraId, v) {
    var th = ERAS[eraId].theme, g = th.ground, d = th.detail;
    var c = cv(16, 16), x = c.getContext('2d');
    var s = eraId * 131 + v * 17 + 3;
    px(x, 0, 0, 16, 16, g[0]);
    for (var i = 0; i < 12; i++) {
      var rx = (hash(i, 1, s) * 16) | 0, ry = (hash(i, 2, s) * 16) | 0;
      px(x, rx, ry, 1, 1, hash(i, 3, s) < 0.45 ? g[1] : g[2]);
    }
    if (eraId === 0) {
      if (v === 4) { // 얼어붙은 풀숲
        px(x, 4, 9, 1, 4, '#c9b56c'); px(x, 3, 8, 1, 2, '#d8c67c'); px(x, 5, 8, 1, 2, '#d8c67c');
        px(x, 10, 8, 1, 5, '#c9b56c'); px(x, 9, 7, 1, 2, '#d8c67c'); px(x, 11, 7, 1, 2, '#d8c67c');
      } else if (v === 5) { // 얼음 균열
        pLine(x, 2, 4, 7, 7, '#aed4e2'); pLine(x, 7, 7, 11, 6, '#aed4e2'); pLine(x, 7, 7, 9, 12, '#aed4e2');
        px(x, 3, 4, 1, 1, '#ffffff'); px(x, 10, 6, 1, 1, '#ffffff');
      }
    } else if (eraId === 1) {
      if (v === 4) { // 꽃
        var fx = 3 + ((hash(1, 4, s) * 9) | 0), fy = 4 + ((hash(2, 4, s) * 7) | 0);
        px(x, fx, fy + 1, 1, 3, '#4f9a55'); px(x, fx - 1, fy, 1, 1, hash(3, 4, s) < 0.5 ? '#fff3a0' : '#ffd6e6');
        px(x, fx + 1, fy, 1, 1, hash(3, 4, s) < 0.5 ? '#fff3a0' : '#ffd6e6'); px(x, fx, fy - 1, 1, 1, '#ffffff');
        var fx2 = 3 + ((hash(4, 5, s) * 9) | 0), fy2 = 4 + ((hash(5, 5, s) * 7) | 0);
        px(x, fx2, fy2, 1, 1, '#fff3a0'); px(x, fx2, fy2 + 1, 1, 2, '#4f9a55');
      } else if (v === 5) {
        px(x, 6, 8, 1, 4, d[1]); px(x, 5, 9, 1, 2, d[1]); px(x, 7, 9, 1, 2, d[1]); px(x, 6, 7, 1, 1, d[2]);
        px(x, 11, 5, 1, 3, d[1]); px(x, 10, 6, 1, 1, d[1]);
      }
    } else if (eraId === 2) { // 돌 바닥 격자
      var off = (v === 1 || v === 3) ? 8 : 0;
      px(x, 0, 0, 16, 1, g[2]); px(x, 0, 8, 16, 1, g[2]);
      px(x, off, 0, 1, 8, g[2]); px(x, (off + 8) % 16, 8, 1, 8, g[2]);
      px(x, (off + 3) % 16, 3, 4, 1, g[3]); px(x, (off + 3) % 16, 10, 4, 1, g[3]);
      if (v === 4) { px(x, 2, 10, 3, 2, d[2]); px(x, 12, 2, 2, 2, d[2]); }
      if (v === 5) { pLine(x, 11, 1, 14, 5, g[2]); }
    } else if (eraId === 3) { // 흙바닥 + 풀숲 / 자갈
      if (v === 4) { px(x, 4, 9, 1, 4, d[0]); px(x, 3, 10, 1, 2, d[0]); px(x, 5, 10, 1, 2, d[0]); px(x, 10, 7, 1, 5, d[0]); px(x, 9, 8, 1, 2, d[0]); px(x, 11, 8, 1, 2, d[0]); px(x, 4, 8, 1, 1, '#e2eeaa'); }
      if (v === 5) { px(x, 3, 4, 2, 1, d[1]); px(x, 4, 5, 1, 1, d[1]); px(x, 10, 11, 2, 1, d[1]); px(x, 11, 12, 1, 1, d[1]); }
    } else if (eraId === 4) { // 마른 땅 + 자갈 / 마른 풀
      if (v === 4) { px(x, 4, 6, 3, 2, g[3]); px(x, 5, 5, 2, 1, '#d9dee4'); px(x, 10, 10, 2, 2, g[3]); px(x, 9, 4, 2, 1, g[3]); px(x, 6, 8, 2, 1, '#b9a589'); }
      if (v === 5) { px(x, 4, 8, 1, 4, d[0]); px(x, 3, 9, 1, 2, d[0]); px(x, 5, 9, 1, 2, d[0]); px(x, 11, 6, 1, 4, d[0]); px(x, 10, 7, 1, 2, d[0]); px(x, 12, 7, 1, 2, d[0]); px(x, 4, 7, 1, 1, '#d6dca6'); }
    } else { // 2027 한강 공원
      if (v === 4) { px(x, 3, 10, 1, 3, '#7fcf94'); px(x, 2, 10, 1, 1, '#a6d49c'); px(x, 4, 10, 1, 1, '#a6d49c'); px(x, 10, 8, 1, 5, '#7fcf94'); px(x, 9, 9, 1, 1, '#a6d49c'); px(x, 11, 9, 1, 1, '#a6d49c'); }
      if (v === 5) { px(x, 4, 6, 2, 2, '#fffaf0'); px(x, 4, 6, 1, 1, '#ffd166'); px(x, 11, 10, 2, 2, '#fffaf0'); px(x, 12, 10, 1, 1, '#ff9f9f'); px(x, 9, 5, 1, 2, '#8fbf8a'); }
    }
    return c;
  }
  function tileset(eraId) {
    if (_tiles[eraId]) return _tiles[eraId];
    var arr = []; for (var v = 0; v < 6; v++) arr.push(makeTile(eraId, v));
    _tiles[eraId] = arr; return arr;
  }

  function pathTile(eraId) {
    if (_pathSt[eraId]) return _pathSt[eraId];
    var th = ERAS[eraId].theme, p = th.path;
    var S = 24, c = cv(S, S), x = c.getContext('2d');
    var s = eraId * 57 + 9;
    px(x, 0, 0, S, S, p[0]);
    for (var y = 0; y < S; y++) for (var xx = 0; xx < S; xx++) {
      var hv = hash(xx, y, s);
      if (hv < 0.10) px(x, xx, y, 1, 1, p[1]);
      else if (hv < 0.145) px(x, xx, y, 1, 1, p[2]);
      else if (hv > 0.985) px(x, xx, y, 1, 1, '#ffffff');
    }
    // 돌 조각 줄눈 몇 줄
    for (var k = 0; k < 2; k++) {
      var ly = 4 + ((hash(k, 2, s) * 16) | 0), lx = (hash(k, 3, s) * 18) | 0;
      px(x, lx, ly, 6, 1, p[2]); px(x, lx + 2, ly + 9, 5, 1, p[2]);
    }
    _pathSt[eraId] = c; return c;
  }

  /* =========================================================== 아레나 광장 (시대별 원형 돌광장) */
  function arenaCanvas(eraId) {
    if (_arena[eraId]) return _arena[eraId];
    var th = ERAS[eraId].theme;
    var R = Math.round(ARENA_PT.r * PS) + 20; // 여유
    var S = R * 2 + 8, c = cv(S, S), x = c.getContext('2d');
    var cx = S / 2, cy = S / 2, r0 = ARENA_PT.r * PS;
    var stone = mix(th.path[0], '#ffffff', 0.12), stoneD = mix(th.path[1], '#000000', 0.08), stoneL = mix(th.path[0], '#ffffff', 0.4);
    var cxr = Math.round(cx), cyr = Math.round(cy);
    for (var y = 0; y < S; y++) for (var xx = 0; xx < S; xx++) {
      var dx = xx + 0.5 - cx, dy = y + 0.5 - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d > r0) continue;
      var ang = Math.atan2(dy, dx);
      var seg = Math.floor((ang + Math.PI) / (Math.PI * 2) * 24);
      var ring = Math.floor(d / 13);
      var hv = hash(ring, seg + eraId * 100, 7);
      var col = hv < 0.25 ? stoneD : hv < 0.85 ? stone : stoneL;
      // 동심원 줄눈
      if (d % 13 < 1.2) col = th.pathEdge;
      if ((ang + Math.PI) / (Math.PI * 2) * 24 % 1 < 0.055 && d > 30) col = th.pathEdge;
      // 바깥 테두리
      if (d > r0 - 5) col = mix(th.accent2, th.pathEdge, 0.5);
      else if (Math.abs(d - r0 + 8) < 1.6) col = th.accent;
      px(x, xx, y, 1, 1, col);
    }
    // 룬 눈금 24개
    for (var q = 0; q < 24; q++) {
      var a = q / 24 * Math.PI * 2;
      pLine(x, cx + Math.cos(a) * (r0 - 30), cy + Math.sin(a) * (r0 - 30), cx + Math.cos(a) * (r0 - 14), cy + Math.sin(a) * (r0 - 14), rgba(th.accent, 0.9), q % 2 ? 1 : 2);
    }
    // 중앙 문양: 두 겹 팔각 + 문 모양
    pRing(x, cx, cy, r0 * 0.42, r0 * 0.42, rgba(th.accent2, 0.8));
    pRing(x, cx, cy, r0 * 0.42 - 3, r0 * 0.42 - 3, rgba(th.accent, 0.55));
    for (var s2 = 0; s2 < 8; s2++) {
      var a2 = s2 / 8 * Math.PI * 2 + Math.PI / 8;
      pLine(x, cx + Math.cos(a2) * r0 * 0.22, cy + Math.sin(a2) * r0 * 0.22, cx + Math.cos(a2) * r0 * 0.4, cy + Math.sin(a2) * r0 * 0.4, rgba(th.accent2, 0.75), 2);
    }
    pFrame(x, cxr - 11, cyr - 16, 22, 32, rgba(th.accent2, 0.85));
    pFrame(x, cxr - 7, cyr - 12, 14, 24, rgba(th.accent, 0.8));
    pEll(x, cx, cy - 2, 5, 5, rgba(th.accent, 0.9));
    c.__cx = cx; c.__cy = cy;
    _arena[eraId] = c; return c;
  }

  /* =========================================================== 물 (픽셀 타원) */
  function drawWater(c, w, era) {
    var th = era.theme;
    var cx = w.x * PS, cy = w.y * PS, rx = w.rx * PS, ry = w.ry * PS, rot = w.rot || 0;
    var cos = Math.cos(rot), sin = Math.sin(rot);
    var ext = Math.max(rx, ry) + 14;
    var x0 = Math.max(0, Math.floor(cx - ext)), x1 = Math.min(c.width - 1, Math.ceil(cx + ext));
    var y0 = Math.max(0, Math.floor(cy - ext)), y1 = Math.min(c.height - 1, Math.ceil(cy + ext));
    var shore = mix(th.pathEdge, '#ffffff', 0.25), foam = th.waterHi, s = era.id * 17 + 5;
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      var rxp = dx * cos + dy * sin, ryp = -dx * sin + dy * cos;
      var nx = rxp / rx, ny = ryp / ry;
      var d = Math.sqrt(nx * nx + ny * ny);
      var wob = (hash(x, y, s) - 0.5) * 0.06;
      if (d > 1.1 + wob) continue;
      var col;
      if (d > 1.0 + wob) {
        if (hash(x, y, s + 1) < 0.62) col = shore; else continue;
      } else if (d > 0.9) {
        col = hash(x, y, s + 2) < 0.5 ? foam : th.water;
      } else {
        var depth = 1 - d / 0.9;
        col = depth > 0.62 ? th.waterDeep : th.water;
        // 물결 줄
        var wv = Math.sin((x + Math.sin(y * 0.13 + era.id) * 5) * 0.16 + y * 0.05) + hash(x, y, s + 3) * 1.2;
        if (wv > 1.42) col = th.waterHi;
        if (depth > 0.62 && wv > 1.5) col = mix(th.waterDeep, th.waterHi, 0.5);
      }
      if (col) px(c, x, y, 1, 1, col);
    }
  }

  /* =========================================================== 지형 생성 */
  function buildTerrain(era, world, rng) {
    var CW = Math.floor(WORLD_W * PS), CH = Math.floor(WORLD_H * PS);
    var out = cv(CW, CH), c = out.getContext('2d');
    var tiles = tileset(era.id);
    var seed = (world.seed | 0) >>> 0;
    var cols = Math.ceil(CW / TS), rows = Math.ceil(CH / TS);
    for (var ty = 0; ty < rows; ty++) for (var tx = 0; tx < cols; tx++) {
      var hv = hash(tx, ty, seed + era.id * 31 + 7);
      var r2 = hash(tx, ty + 999, seed + era.id * 31 + 11);
      var r3 = hash(tx, ty + 1999, seed + era.id * 31 + 13);
      var v;
      if (era.id === 2) v = hv < 0.25 ? 1 : hv < 0.5 ? 2 : hv < 0.75 ? 3 : 0;
      else v = hv < 0.25 ? 1 : hv < 0.5 ? 2 : hv < 0.75 ? 3 : 0;
      if (r2 < 0.035) v = 4; else if (r3 < 0.03) v = 5;
      c.drawImage(tiles[v], tx * TS, ty * TS);
    }
    // 큰 결의 얼룩 (스티플 타원)
    var gcol = era.theme.ground;
    for (var bi = 0; bi < 46; bi++) {
      var bx0 = hash(bi, 1, seed + 5) * CW, by0 = hash(bi, 2, seed + 5) * CH;
      var brx = 26 + hash(bi, 3, seed + 5) * 44, bry = brx * (0.45 + hash(bi, 4, seed + 5) * 0.3);
      var bcol = bi % 2 ? gcol[1] : gcol[2];
      for (var yy3 = Math.floor(by0 - bry); yy3 <= by0 + bry; yy3++) {
        if (yy3 < 0 || yy3 >= CH) continue;
        for (var xx3 = Math.floor(bx0 - brx); xx3 <= bx0 + brx; xx3++) {
          if (xx3 < 0 || xx3 >= CW) continue;
          var ex = (xx3 - bx0) / brx, ey = (yy3 - by0) / bry, ed = ex * ex + ey * ey;
          if (ed > 1) continue;
          var dens = (1 - ed) * 0.72;
          if (hash(xx3, yy3, seed + bi) < dens) px(c, xx3, yy3, 1, 1, bcol);
        }
      }
    }
    // 물가
    for (var wi = 0; wi < world.waters.length; wi++) drawWater(c, world.waters[wi], era);

    // 길 — 스폰→제단→결계 (마스크에 타원을 찍어 패턴을 입힌다)
    var mask = cv(CW, CH), mc = mask.getContext('2d');
    mc.fillStyle = '#ffffff';
    function stampLine(ax, ay, bx, by, bend, big) {
      var mx = (ax + bx) / 2, my = (ay + by) / 2;
      var dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
      var cx = mx - dy / len * bend, cy = my + dx / len * bend;
      var steps = Math.max(8, Math.round(len * PS / 6));
      for (var s2 = 0; s2 <= steps; s2++) {
        var u = s2 / steps;
        var x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * cx + u * u * bx;
        var y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * cy + u * u * by;
        var rx = (big ? 27 : 22) + 2 * Math.sin(s2 * 0.7), ry = rx * 0.8;
        mc.beginPath(); mc.ellipse(x * PS, y * PS, rx, ry, 0, 0, Math.PI * 2); mc.fill();
      }
    }
    var sp = world.spawn, ar = world.arena, a1 = world.altarPos[0], a2 = world.altarPos[1];
    stampLine(sp.x, sp.y, ar.x, ar.y + 60, 90 * (rng() - 0.5), true);
    stampLine(sp.x, sp.y, a1.x, a1.y, 120 * (rng() - 0.5), false);
    stampLine(sp.x, sp.y, a2.x, a2.y, 120 * (rng() - 0.5), false);
    stampLine(a1.x, a1.y, a2.x, a2.y, 180, false);
    var patC = cv(CW, CH), pc = patC.getContext('2d');
    var pat = pc.createPattern(pathTile(era.id), 'repeat');
    pc.fillStyle = pat; pc.fillRect(0, 0, CW, CH);
    pc.globalCompositeOperation = 'destination-in';
    pc.drawImage(mask, 0, 0);
    c.drawImage(patC, 0, 0);
    // 길 가장자리 어두운 흙 테두리 (마스크 외곽 1px)
    var edgeC = cv(CW, CH), ec = edgeC.getContext('2d');
    ec.drawImage(mask, 0, 0);
    ec.globalCompositeOperation = 'destination-out';
    ec.drawImage(mask, 0, 0, CW - 2, CH - 2, 1, 1, CW - 2, CH - 2);
    ec.globalCompositeOperation = 'source-in';
    ec.fillStyle = era.theme.pathEdge; ec.fillRect(0, 0, CW, CH);
    c.globalAlpha = 0.85; c.drawImage(edgeC, 0, 0); c.globalAlpha = 1;

    // 아레나 광장
    var ac = arenaCanvas(era.id);
    var arL = Math.round((ar.x - ar.r) * PS), arT = Math.round((ar.y - ar.r) * PS);
    c.drawImage(ac, ac.__cx - (ar.r * PS + 4), ac.__cy - (ar.r * PS + 4), (ar.r * PS + 4) * 2, (ar.r * PS + 4) * 2, arL - 4, arT - 4, (ar.r * PS + 4) * 2, (ar.r * PS + 4) * 2);

    // 스폰 발자국 (작은 돌 원)
    pRing(c, sp.x * PS, sp.y * PS, 30, 22, rgba(era.theme.pathEdge, 0.8));
    pRing(c, sp.x * PS, sp.y * PS, 24, 17, rgba(era.theme.accent, 0.55));

    // 제단 섬돌
    for (var a = 0; a < world.altarPos.length; a++) {
      var ap = world.altarPos[a];
      pEll(c, ap.x * PS, ap.y * PS + 4, 26, 14, rgba(era.theme.pathEdge, 0.8));
      pEll(c, ap.x * PS, ap.y * PS + 3, 21, 11, mix(era.theme.path[0], '#ffffff', 0.3));
      pRing(c, ap.x * PS, ap.y * PS + 3, 22, 12, rgba(era.theme.accent, 0.8));
    }

    // 바닥 장식 데칼 (시대별 디테일 — 풀숲·조약돌·꽃·균열·낙엽)
    var decalN = 260;
    for (var di = 0; di < decalN; di++) {
      var ddx = Math.floor(hash(di, 31, seed + 17) * CW), ddy = Math.floor(hash(di, 37, seed + 19) * CH);
      if (ddx < 12 || ddy < 12 || ddx > CW - 14 || ddy > CH - 14) continue;
      if (inWater(world, ddx / PS, ddy / PS, 6)) continue;
      var dv = hash(di, 41, seed + 23);
      if (era.id === 0) {
        if (dv < 0.34) { px(c, ddx, ddy, 1, 3, '#c9b56c'); px(c, ddx - 1, ddy + 1, 1, 2, '#d8c67c'); px(c, ddx + 1, ddy + 1, 1, 2, '#d8c67c'); }
        else if (dv < 0.62) { px(c, ddx, ddy, 3, 1, '#bfe0ee'); px(c, ddx + 1, ddy - 1, 1, 1, '#ffffff'); px(c, ddx + 1, ddy + 1, 1, 1, '#a7cfdb'); }
        else if (dv < 0.82) { px(c, ddx, ddy, 2, 2, '#a7cfdb'); px(c, ddx, ddy, 1, 1, '#e8f7fc'); }
        else { px(c, ddx, ddy, 1, 1, '#ffffff'); px(c, ddx + 2, ddy + 1, 1, 1, '#ffffff'); }
      } else if (era.id === 1) {
        if (dv < 0.42) { px(c, ddx, ddy + 1, 1, 3, '#4f9a55'); px(c, ddx - 1, ddy, 1, 1, dv < 0.2 ? '#fff3a0' : '#ffd6e6'); px(c, ddx + 1, ddy, 1, 1, dv < 0.3 ? '#ffffff' : '#ffe28a'); px(c, ddx, ddy - 1, 1, 1, '#fff3a0'); }
        else if (dv < 0.7) { px(c, ddx, ddy, 1, 2, '#6fae89'); px(c, ddx + 2, ddy + 1, 1, 2, '#6fae89'); px(c, ddx + 1, ddy - 1, 1, 1, '#a8d8b0'); }
        else if (dv < 0.86) { px(c, ddx, ddy, 3, 1, '#c9a25c'); px(c, ddx + 1, ddy, 1, 1, '#f2d6a2'); }
        else { px(c, ddx, ddy, 2, 2, '#7fc296'); px(c, ddx, ddy, 1, 1, '#a9dcb6'); }
      } else if (era.id === 2) {
        if (dv < 0.4) { px(c, ddx, ddy, 4, 1, '#9aa0cf'); px(c, ddx + 1, ddy + 1, 2, 1, '#b2b6dc'); }
        else if (dv < 0.7) { px(c, ddx, ddy, 3, 2, '#7fbfae'); px(c, ddx, ddy, 1, 1, '#a5d8ca'); px(c, ddx + 2, ddy + 1, 1, 1, '#6aa898'); }
        else if (dv < 0.88) { px(c, ddx, ddy, 2, 1, '#e58c7c'); px(c, ddx + 1, ddy + 1, 1, 1, '#f4b0a4'); }
        else { px(c, ddx, ddy, 1, 3, '#ece8fb'); }
      } else if (era.id === 3) {
        if (dv < 0.38) { px(c, ddx, ddy, 3, 1, '#e8b53c'); px(c, ddx + 1, ddy + 1, 1, 1, '#ffd166'); px(c, ddx, ddy, 1, 1, '#c9932c'); }
        else if (dv < 0.66) { px(c, ddx, ddy + 1, 1, 3, '#7f9a5c'); px(c, ddx - 1, ddy + 2, 1, 1, '#a8bf6e'); px(c, ddx + 1, ddy + 1, 1, 2, '#6a8a4c'); }
        else if (dv < 0.86) { px(c, ddx, ddy, 2, 2, '#a88a56'); px(c, ddx, ddy, 1, 1, '#d8b67a'); }
        else { px(c, ddx, ddy, 3, 1, '#fff3d6'); }
      } else if (era.id === 4) {
        if (dv < 0.36) { px(c, ddx, ddy, 4, 2, '#a8654a'); px(c, ddx + 1, ddy, 2, 1, '#c9835c'); }
        else if (dv < 0.66) { px(c, ddx, ddy, 1, 3, '#8f9a6a'); px(c, ddx - 1, ddy + 1, 1, 2, '#b0b884'); px(c, ddx + 1, ddy + 1, 1, 2, '#6f7a52'); }
        else if (dv < 0.86) { px(c, ddx, ddy, 2, 2, '#9d7c5c'); px(c, ddx, ddy, 1, 1, '#c9a680'); }
        else { px(c, ddx, ddy, 1, 1, '#ffd166'); px(c, ddx + 2, ddy, 1, 1, '#ffb347'); }
      } else {
        if (dv < 0.36) { px(c, ddx, ddy + 1, 1, 3, '#7fcf94'); px(c, ddx - 1, ddy, 1, 1, '#a6e0b4'); px(c, ddx + 1, ddy + 1, 1, 2, '#5fb07a'); }
        else if (dv < 0.66) { px(c, ddx, ddy, 2, 2, '#fffaf0'); px(c, ddx, ddy, 1, 1, dv < 0.5 ? '#ffd166' : '#ff9f9f'); }
        else if (dv < 0.86) { px(c, ddx, ddy, 3, 1, '#d8cebb'); px(c, ddx + 1, ddy + 1, 1, 1, '#f6f0e4'); }
        else { px(c, ddx, ddy, 1, 1, '#6fd3e0'); px(c, ddx + 1, ddy + 1, 1, 1, '#b8f0fa'); }
      }
    }

    // 세계 경계 띠 (짙은 흙빛)
    var bw = 10, bcol = rgba(era.theme.pathEdge, 0.55);
    for (var b = 0; b < bw; b++) {
      var al = 0.5 - b * 0.045;
      c.fillStyle = rgba(era.theme.pathEdge, al);
      c.fillRect(b, 0, 1, CH); c.fillRect(CW - 1 - b, 0, 1, CH); c.fillRect(0, b, CW, 1); c.fillRect(0, CH - 1 - b, CW, 1);
    }
    return out;
  }

  /* =========================================================== 소품 23종 (도트 스프라이트) */
  function propSpec(type) {
    switch (type) {
      case 'dolmen': return [58, 48];
      case 'icepine': return [44, 60];
      case 'rock': return [40, 32];
      case 'iceShard': return [32, 46];
      case 'campfire': return [32, 28];
      case 'sindansu': return [76, 90];
      case 'blossom': return [58, 56];
      case 'bronzeAltar': return [52, 50];
      case 'pavilion': return [92, 82];
      case 'stoneLantern': return [32, 58];
      case 'lotus': return [40, 24];
      case 'hanok': return [110, 84];
      case 'jar': return [54, 42];
      case 'haesigye': return [40, 44];
      case 'pine': return [54, 60];
      case 'container': return [92, 54];
      case 'lamp': return [28, 92];
      case 'factory': return [104, 96];
      case 'railSign': return [40, 84];
      case 'glassTower': return [54, 100];
      case 'holoRing': return [48, 70];
      case 'planter': return [52, 44];
      case 'pot': return [24, 28];
      default: return [40, 40];
    }
  }
  function propSprite(type, eraId) {
    var key = type + ':' + eraId;
    if (_prop[key]) return _prop[key];
    var sp = propSpec(type), W = sp[0], H = sp[1];
    var tmp = cv(W + 2, H + 2), x = tmp.getContext('2d'); x.translate(1, 1);
    var pal = ERAS[eraId].theme.propPalette;
    var p0 = pal[0], p1 = pal[1], p2 = pal[2], p3 = pal[3];
    switch (type) {
      case 'dolmen': {
        pEll(x, 14, 44, 10, 4, shade('#9eb6c2', -30)); pFrame(x, 10, 20, 12, 26, '#fff8d8');
        px(x, 10, 22, 12, 24, '#93aebb'); px(x, 12, 22, 3, 22, '#b3cdd9'); px(x, 10, 40, 12, 6, '#7f9aa8');
        px(x, 34, 24, 13, 22, '#93aebb'); px(x, 37, 24, 3, 20, '#b3cdd9'); px(x, 34, 40, 13, 6, '#7f9aa8'); px(x, 36, 20, 11, 4, '#b3cdd9');
        px(x, 6, 14, 46, 10, '#a9c3cf'); px(x, 6, 14, 46, 3, '#d9ecf3'); px(x, 8, 24, 42, 3, '#7a96a4');
        px(x, 22, 16, 2, 4, '#5f8194'); px(x, 28, 18, 2, 2, '#5f8194'); px(x, 36, 16, 2, 4, '#5f8194');
        px(x, 12, 22, 2, 2, '#7ac09a'); px(x, 48, 22, 2, 2, '#7ac09a'); px(x, 20, 30, 1, 1, '#d8ecf2');
        break;
      }
      case 'icepine': {
        px(x, 19, 40, 6, 18, '#7c5a3e'); px(x, 21, 40, 2, 16, '#9a7450');
        var tiers = [[36, 40, '#2f7f70', '#eaf8fb'], [28, 26, '#3b907e', '#f4fcff'], [20, 12, '#4aa38e', '#ffffff']];
        for (var t = 0; t < tiers.length; t++) {
          var bw = tiers[t][0], by = tiers[t][1], col = tiers[t][2], snow = tiers[t][3];
          for (var r = 0; r < 16; r++) {
            var w2 = Math.round(bw * (r + 1) / 16);
            px(x, 22 - w2, by + r, w2 * 2, 1, col);
            if (r < 9) px(x, 22 - Math.round(w2 * (1 - r / 12)), by + r, Math.round(w2 * 2 * (1 - r / 12)), 1, snow);
          }
        }
        px(x, 22, 8, 1, 1, '#ffffff'); px(x, 10, 30, 2, 1, '#bfe6ee'); px(x, 32, 44, 2, 1, '#bfe6ee');
        break;
      }
      case 'rock': {
        px(x, 6, 22, 28, 6, '#7f95a4'); px(x, 9, 14, 22, 9, '#93a9b6'); px(x, 12, 8, 15, 7, '#a9bec9');
        px(x, 13, 9, 8, 3, '#d2e2ea'); px(x, 24, 16, 5, 3, '#c1d4dd'); px(x, 8, 26, 24, 2, '#66798a');
        px(x, 15, 22, 3, 2, '#5f7385'); px(x, 27, 24, 2, 2, '#5f7385'); px(x, 11, 20, 2, 1, '#7ac09a');
        break;
      }
      case 'iceShard': {
        for (var i2 = 0; i2 < 3; i2++) {
          var bx = [4, 12, 22][i2], top = [12, 2, 18][i2], base = [44, 44, 44][i2], ww = [9, 12, 7][i2];
          for (var yy = top; yy < base; yy++) {
            var u = (yy - top) / (base - top), half = Math.round(1 + u * ww * 0.5);
            px(x, bx + ww * 0.5 - half + 6, yy, half * 2, 1, i2 === 1 ? '#9edcf2' : '#b8e8f7');
            px(x, bx + ww * 0.5 - half + 6, yy, 1 + Math.round(u * 2), 1, '#ffffff');
          }
        }
        px(x, 8, 40, 20, 4, '#8fd0e6'); px(x, 10, 40, 10, 1, '#e6f8ff');
        break;
      }
      case 'campfire': {
        px(x, 4, 20, 24, 4, '#6b4630'); px(x, 6, 17, 20, 3, '#8a5c3c'); px(x, 12, 18, 8, 2, '#a8744c');
        // 불꽃
        px(x, 12, 12, 8, 8, '#f08a3c'); px(x, 14, 6, 4, 8, '#ffb347'); px(x, 15, 3, 2, 5, '#ffd166');
        px(x, 15, 12, 3, 6, '#ffe58a'); px(x, 9, 14, 2, 5, '#ff9f43'); px(x, 21, 14, 2, 5, '#ff9f43');
        px(x, 10, 22, 2, 1, '#ffcf5c'); px(x, 20, 23, 2, 1, '#ffcf5c');
        break;
      }
      case 'sindansu': {
        // 신단수 — 거대한 신령 나무
        px(x, 30, 54, 16, 36, '#6e4a30'); px(x, 33, 54, 4, 34, '#8f6440'); px(x, 42, 58, 3, 30, '#5a3a26');
        px(x, 24, 84, 28, 5, '#5a3a26'); px(x, 26, 82, 10, 3, '#7c5638');
        // 뿌리
        pLine(x, 30, 86, 20, 89, '#6e4a30', 2); pLine(x, 46, 86, 56, 89, '#6e4a30', 2);
        // 수관 (여러 덩어리)
        pEll(x, 38, 44, 34, 22, '#2f8a63'); pEll(x, 16, 50, 14, 12, '#2f8a63'); pEll(x, 60, 50, 14, 12, '#2f8a63');
        pEll(x, 26, 34, 20, 16, '#3fa377'); pEll(x, 50, 34, 20, 16, '#3fa377'); pEll(x, 38, 24, 22, 16, '#56bb8b');
        pEll(x, 30, 22, 12, 8, '#7fd6a4'); pEll(x, 48, 30, 10, 7, '#7fd6a4'); pEll(x, 20, 40, 8, 5, '#6bc79a');
        // 하이라이트 픽셀
        for (var h1 = 0; h1 < 26; h1++) px(x, 10 + ((hash(h1, 3, 11) * 56) | 0), 14 + ((hash(h1, 4, 11) * 40) | 0), 1, 1, hash(h1, 5, 11) < 0.5 ? '#8fe0ae' : '#2b7f5c');
        // 붉은 신령 리본
        px(x, 26, 62, 4, 2, '#e2503f'); px(x, 24, 66, 2, 4, '#e2503f'); px(x, 46, 62, 4, 2, '#e2503f'); px(x, 50, 66, 2, 4, '#e2503f');
        px(x, 30, 70, 2, 2, '#ffd166'); px(x, 44, 70, 2, 2, '#ffd166'); px(x, 36, 18, 2, 2, '#fff3c4'); px(x, 18, 36, 2, 2, '#fff3c4'); px(x, 58, 42, 2, 2, '#fff3c4');
        break;
      }
      case 'blossom': {
        px(x, 24, 34, 8, 22, '#7d5c45'); px(x, 26, 34, 2, 20, '#9a7656'); px(x, 16, 30, 14, 4, '#7d5c45'); px(x, 32, 24, 14, 4, '#7d5c45');
        pEll(x, 28, 20, 24, 15, '#f2a0b6'); pEll(x, 14, 24, 12, 9, '#f2a0b6'); pEll(x, 44, 22, 12, 9, '#f2a0b6');
        pEll(x, 22, 12, 12, 8, '#ffc4d4'); pEll(x, 38, 14, 10, 7, '#ffc4d4'); pEll(x, 28, 6, 8, 5, '#ffe0e8');
        for (var b1 = 0; b1 < 18; b1++) px(x, 8 + ((hash(b1, 1, 5) * 42) | 0), 8 + ((hash(b1, 2, 5) * 26) | 0), 1, 1, hash(b1, 3, 5) < 0.5 ? '#e8788e' : '#ffffff');
        px(x, 10, 34, 2, 2, '#f7c6d3'); px(x, 44, 34, 2, 2, '#f7c6d3');
        break;
      }
      case 'bronzeAltar': {
        px(x, 4, 40, 44, 6, '#7a5a2c'); px(x, 8, 32, 36, 9, '#a8823e'); px(x, 10, 30, 32, 3, '#d9b25e');
        px(x, 14, 22, 24, 9, '#c9a25c'); px(x, 16, 20, 20, 3, '#f2d79a');
        px(x, 10, 34, 6, 4, '#e2bd72'); px(x, 36, 34, 6, 4, '#e2bd72');
        // 청동 제단의 불 Bowl
        pEll(x, 26, 18, 12, 4, '#d9b25e'); pEll(x, 26, 16, 9, 3, '#875f1f');
        px(x, 24, 8, 4, 8, '#ffb347'); px(x, 25, 3, 2, 6, '#ffd166'); px(x, 23, 12, 2, 4, '#f08a3c'); px(x, 27, 12, 2, 4, '#f08a3c');
        px(x, 12, 26, 2, 2, '#fff3c4'); px(x, 38, 26, 2, 2, '#fff3c4');
        break;
      }
      case 'pavilion': {
        // 처용의 성곽 — 기와 누각
        px(x, 10, 66, 72, 8, '#a9adc8'); px(x, 14, 62, 64, 5, '#c7cae0'); px(x, 14, 62, 64, 1, '#eceafb');
        px(x, 16, 34, 60, 29, '#e8dcc4'); px(x, 16, 34, 60, 3, '#c9564a');
        for (var pc = 22; pc <= 66; pc += 13) { px(x, pc, 36, 4, 27, '#a3443a'); px(x, pc, 36, 1, 27, '#c9564a'); }
        px(x, 30, 44, 32, 19, '#3f3a5c'); px(x, 32, 46, 28, 15, '#5a5fa8'); px(x, 36, 50, 6, 8, '#fff1c8'); px(x, 50, 50, 6, 8, '#fff1c8');
        // 팔작지붕
        for (var r = 0; r < 22; r++) {
          var w = 12 + r * 1.6, yy = 12 + r;
          px(x, 46 - w, yy, w * 2, 1, r % 4 === 0 ? '#6b79a3' : '#4f5a7a');
          if (r > 16) px(x, 46 - w, yy, 4, 1, '#3f4763'); if (r > 16) px(x, 42 + w, yy, 4, 1, '#3f4763');
        }
        px(x, 24, 11, 44, 3, '#f2e6c8'); px(x, 22, 10, 6, 2, '#f2e6c8'); px(x, 64, 10, 6, 2, '#f2e6c8');
        px(x, 45, 2, 2, 8, '#ffd166'); px(x, 44, 5, 4, 2, '#ffe8a3');
        px(x, 18, 56, 3, 2, '#ffd166'); px(x, 71, 56, 3, 2, '#ffd166');
        break;
      }
      case 'stoneLantern': {
        px(x, 10, 40, 12, 12, '#8a90a8'); px(x, 8, 50, 16, 4, '#70768e'); px(x, 11, 38, 10, 2, '#a9afc8');
        px(x, 6, 26, 20, 14, '#a9afc8'); px(x, 8, 28, 16, 10, '#ffe9a8'); px(x, 11, 30, 4, 6, '#fff8d8'); px(x, 17, 30, 3, 4, '#ffd166');
        px(x, 4, 22, 24, 5, '#c7ccd8'); px(x, 8, 18, 16, 4, '#8a90a8'); px(x, 12, 14, 8, 4, '#a9afc8'); px(x, 14, 10, 4, 4, '#c7ccd8');
        px(x, 15, 4, 2, 6, '#8a90a8');
        break;
      }
      case 'lotus': {
        pEll(x, 8, 18, 7, 3, '#4aa06e'); pEll(x, 32, 19, 6, 3, '#3f8f60'); px(x, 6, 16, 4, 2, '#6bc78a');
        px(x, 16, 12, 3, 8, '#ffb3d1'); px(x, 23, 12, 3, 8, '#ffb3d1'); px(x, 14, 16, 12, 6, '#ffd0e2');
        px(x, 18, 8, 5, 6, '#ffe0ec'); px(x, 20, 6, 2, 2, '#fff3b8'); px(x, 19, 14, 3, 4, '#f78fb5'); px(x, 22, 14, 3, 4, '#f78fb5');
        break;
      }
      case 'hanok': {
        // 한옥 — 기와집
        px(x, 6, 72, 90, 6, '#c9b48a'); px(x, 10, 68, 82, 5, '#e6d4ac');
        px(x, 12, 40, 78, 29, '#f3e6cb'); px(x, 12, 40, 78, 3, '#a5673f');
        px(x, 12, 42, 4, 27, '#c98552'); px(x, 42, 44, 4, 25, '#c98552'); px(x, 86, 42, 4, 27, '#c98552');
        px(x, 46, 48, 22, 21, '#7a4a2c'); px(x, 49, 51, 16, 10, '#ffe2a8'); px(x, 56, 51, 2, 18, '#7a4a2c');
        px(x, 18, 50, 16, 12, '#fff0c8'); px(x, 18, 50, 16, 1, '#a5673f'); px(x, 25, 50, 1, 12, '#a5673f'); px(x, 18, 56, 16, 1, '#a5673f');
        px(x, 70, 50, 14, 12, '#fff0c8'); px(x, 70, 50, 14, 1, '#a5673f'); px(x, 77, 50, 1, 12, '#a5673f'); px(x, 70, 56, 14, 1, '#a5673f');
        // 기와지붕 (처마가 들린다)
        for (var r2 = 0; r2 < 34; r2++) {
          var w2 = 14 + Math.pow(r2 / 34, 0.7) * 38, yy2 = 8 + r2;
          px(x, 51 - w2, yy2, w2 * 2, 1, r2 % 5 === 0 ? '#4a3a2e' : '#5b4636');
          if (r2 % 5 === 1) px(x, 51 - w2, yy2, w2 * 2, 1, '#6f5847');
          if (r2 > 28) { px(x, 51 - w2 - 3, yy2 - 2, 3, 3, '#4a3a2e'); px(x, 48 + w2, yy2 - 2, 3, 3, '#4a3a2e'); }
        }
        px(x, 36, 6, 30, 4, '#e9d8b8'); px(x, 33, 4, 6, 3, '#e9d8b8'); px(x, 63, 4, 6, 3, '#e9d8b8');
        px(x, 44, 2, 2, 4, '#ffd166');
        break;
      }
      case 'jar': {
        var jc = [['#6b4630', '#9a6a45', '#b98a5e'], ['#5c3c2a', '#8a5a3c', '#a97a52'], ['#7a5236', '#a06a45', '#c08f62']];
        for (var j = 0; j < 3; j++) {
          var jx = 8 + j * 15, jh = 26 - j * 4;
          pEll(x, jx, 38 - jh / 2, 8, jh / 2, jc[j][1]);
          pEll(x, jx - 2, 38 - jh * 0.66, 2, jh * 0.2, jc[j][2]);
          px(x, jx - 4, 38 - jh - 3, 8, 4, jc[j][0]); px(x, jx - 5, 38 - jh, 10, 3, jc[j][1]);
          px(x, jx - 8, 36, 16, 2, jc[j][0]);
        }
        break;
      }
      case 'haesigye': {
        px(x, 8, 32, 24, 10, '#b9a98a'); px(x, 8, 32, 24, 2, '#e6d8b8'); px(x, 12, 28, 16, 5, '#d8c9a8');
        pEll(x, 20, 22, 17, 6, '#d8c9a8'); pEll(x, 20, 20, 15, 5, '#f2e9d2'); pRing(x, 20, 20, 13, 4, '#9a8a68');
        px(x, 19, 8, 2, 12, '#7a6848'); pLine(x, 20, 8, 28, 18, '#7a6848', 1); px(x, 26, 16, 3, 2, '#ffd166');
        px(x, 14, 20, 2, 1, '#c2b08a'); px(x, 10, 34, 2, 2, '#8a7a5c');
        break;
      }
      case 'pine': {
        px(x, 24, 40, 6, 18, '#7a5638'); px(x, 26, 40, 2, 16, '#9a7450');
        pEll(x, 27, 30, 22, 12, '#2f6f4a'); pEll(x, 14, 36, 13, 8, '#2f6f4a'); pEll(x, 40, 36, 13, 8, '#2f6f4a');
        pEll(x, 27, 20, 18, 10, '#3f8a5c'); pEll(x, 18, 24, 10, 6, '#5aa46a'); pEll(x, 36, 26, 10, 6, '#4b9a64');
        pEll(x, 27, 12, 10, 6, '#5aa46a'); px(x, 24, 10, 5, 2, '#86c98a'); px(x, 14, 30, 5, 2, '#6bb47a');
        px(x, 20, 20, 3, 1, '#2a5f40'); px(x, 34, 28, 3, 1, '#2a5f40');
        break;
      }
      case 'container': {
        px(x, 4, 16, 84, 34, p0); px(x, 4, 16, 84, 4, shade(p0, 30)); px(x, 4, 46, 84, 4, shade(p0, -30));
        for (var cc = 10; cc <= 80; cc += 8) { px(x, cc, 20, 2, 26, shade(p0, -22)); px(x, cc + 3, 20, 1, 26, shade(p0, 22)); }
        px(x, 30, 26, 30, 14, '#f6f0e2'); px(x, 32, 28, 26, 10, p0);
        px(x, 34, 30, 3, 3, '#f6f0e2'); px(x, 40, 30, 3, 3, '#f6f0e2'); px(x, 46, 30, 12, 2, '#f6f0e2');
        px(x, 34, 35, 22, 2, '#f6f0e2'); px(x, 8, 42, 76, 2, shade(p0, -40)); px(x, 80, 16, 4, 34, shade(p0, -12));
        break;
      }
      case 'lamp': {
        px(x, 12, 24, 4, 66, '#4a5562'); px(x, 13, 24, 1, 64, '#768391'); px(x, 8, 86, 12, 4, '#3b4652'); px(x, 10, 82, 8, 4, '#5a6775');
        px(x, 6, 22, 16, 4, '#5a6775'); px(x, 8, 14, 12, 8, '#fff0b0'); px(x, 10, 12, 8, 2, '#768391'); px(x, 11, 16, 3, 4, '#fffbe6');
        px(x, 5, 17, 2, 4, '#ffe39a'); px(x, 21, 17, 2, 4, '#ffe39a');
        break;
      }
      case 'factory': {
        px(x, 4, 42, 96, 48, p1); px(x, 4, 42, 96, 4, shade(p1, 26)); px(x, 4, 86, 96, 4, shade(p1, -30));
        for (var f = 0; f < 9; f++) { px(x, 10 + f * 10, 56, 6, 8, f % 3 === 1 ? '#8a94a0' : '#ffd98a'); px(x, 10 + f * 10, 54, 6, 1, shade(p1, -20)); }
        px(x, 12, 72, 80, 3, shade(p1, -25)); px(x, 12, 78, 80, 2, shade(p1, 18));
        // 굴뚝 둘
        px(x, 70, 10, 14, 40, shade(p1, -26)); px(x, 72, 6, 10, 6, '#e8e0d0'); px(x, 72, 8, 2, 2, '#c0392b'); px(x, 76, 8, 2, 2, '#c0392b');
        px(x, 84, 20, 10, 30, shade(p1, -26)); px(x, 86, 16, 6, 6, '#e8e0d0');
        px(x, 40, 26, 10, 16, shade(p1, -18)); px(x, 42, 26, 6, 14, '#f2e8d6');
        for (var sm = 0; sm < 4; sm++) { px(x, 74 - sm * 2, 2 - sm, 4 + sm, 3, rgba('#ffffff', 0.5 - sm * 0.1)); px(x, 88 + sm, 10 - sm, 3 + sm, 2, rgba('#ffffff', 0.4 - sm * 0.08)); }
        break;
      }
      case 'railSign': {
        px(x, 12, 26, 4, 54, '#5a6470'); px(x, 13, 26, 1, 52, '#8a97a4'); px(x, 8, 78, 12, 4, '#3d4854');
        px(x, 2, 6, 24, 22, '#3d5468'); px(x, 4, 8, 20, 18, '#4f6b84'); px(x, 6, 6, 3, 3, '#ffdd57'); px(x, 18, 6, 3, 3, '#ffdd57');
        px(x, 8, 12, 5, 5, '#ffdd57'); px(x, 16, 12, 5, 5, '#ffdd57'); px(x, 8, 14, 5, 1, '#3d5468'); px(x, 16, 14, 5, 1, '#3d5468');
        px(x, 7, 20, 14, 3, '#ffffff'); px(x, 9, 21, 10, 1, '#3d5468');
        break;
      }
      case 'glassTower': {
        px(x, 10, 14, 34, 80, '#6fcfe0'); px(x, 10, 14, 6, 80, '#c9f4fb'); px(x, 38, 14, 6, 80, '#4fa9be');
        for (var ty = 20; ty < 90; ty += 8) { px(x, 12, ty, 30, 2, '#2f8fb0'); px(x, 16 + (ty % 16 ? 8 : 0), ty - 8, 6, 6, '#eafcff'); }
        px(x, 6, 8, 42, 8, '#ff9f6e'); px(x, 8, 6, 38, 3, '#ffc49a'); px(x, 22, 0, 10, 8, '#fff3c4'); px(x, 25, 2, 4, 4, '#ff9f6e');
        px(x, 12, 92, 30, 5, '#4f8ea3'); px(x, 14, 92, 12, 1, '#9fe2ee');
        break;
      }
      case 'holoRing': {
        px(x, 18, 22, 10, 44, '#7f9fe0'); px(x, 20, 22, 3, 44, '#b8cdff'); px(x, 12, 62, 22, 5, '#5a78b8');
        pEll(x, 23, 30, 20, 6, 'rgba(111,211,224,0.6)'); pRing(x, 23, 30, 20, 6, '#6fd3e0'); pRing(x, 23, 30, 14, 4, '#ffb98a');
        px(x, 21, 10, 4, 4, '#fff3c4'); px(x, 22, 14, 2, 6, '#ffe1a0'); px(x, 8, 40, 2, 2, '#9fe8f2'); px(x, 38, 44, 2, 2, '#9fe8f2');
        break;
      }
      case 'planter': {
        px(x, 4, 24, 44, 18, '#d9c7a8'); px(x, 4, 24, 44, 3, '#f2e6cc'); px(x, 6, 40, 40, 2, '#b09e80');
        px(x, 8, 18, 36, 7, '#8a6a4a'); px(x, 22, 12, 4, 8, '#7a5a3c');
        pEll(x, 24, 12, 17, 9, '#4f9f78'); pEll(x, 14, 14, 8, 5, '#6bc28f'); pEll(x, 34, 14, 8, 5, '#6bc28f'); pEll(x, 24, 6, 9, 5, '#8ee0aa');
        px(x, 12, 8, 2, 2, '#ffd166'); px(x, 28, 4, 2, 2, '#ff8a8a'); px(x, 36, 12, 2, 2, '#ffd166'); px(x, 20, 14, 2, 2, '#ff8a8a');
        break;
      }
      case 'pot': {
        pEll(x, 12, 18, 9, 8, '#8a5a3c'); pEll(x, 9, 15, 3, 3, '#b98a5e'); px(x, 6, 8, 12, 4, '#6b4630'); px(x, 5, 9, 14, 2, '#9a6a45');
        px(x, 6, 21, 12, 2, '#e2a23b'); px(x, 7, 20, 10, 1, '#ffd166');
        break;
      }
      default: pEll(x, W / 2, H - 12, W * 0.35, H * 0.3, p0);
    }
    var fin = outline(tmp, INK);
    var o = { c: fin, w: fin.width, h: fin.height, by: H + 1 };
    _prop[key] = o; return o;
  }
  function drawProp(c, type, x, y, t, pal, eraId) {
    var sp = propSprite(type, eraId == null ? 0 : eraId);
    var lx = Math.round(x * PS), ly = Math.round(y * PS);
    // 발밑 그림자 (픽셀 타원)
    var sw = Math.min(sp.w * 0.42, 30), sh = Math.max(3, sw * 0.32);
    c.fillStyle = 'rgba(30,24,50,0.22)';
    for (var yy = -sh; yy <= sh; yy++) { var hw = Math.floor(sw * Math.sqrt(Math.max(0, 1 - (yy * yy) / (sh * sh)))); if (hw > 0) c.fillRect(lx - hw, ly + yy, hw * 2, 1); }
    c.drawImage(sp.c, lx - Math.floor(sp.w / 2), ly - sp.by);
  }

  /* =========================================================== 만년의 문 (시대별 6종) */
  function gateSprite(eraId, open) {
    var key = eraId + ':' + (open ? 'o' : 'c');
    if (_gate[key]) return _gate[key];
    var W = 96, H = 108;
    var tmp = cv(W + 2, H + 2), x = tmp.getContext('2d'); x.translate(1, 1);
    var th = ERAS[eraId].theme;
    function light() {
      // 문 안쪽의 황금빛
      for (var yy = 40; yy < 104; yy++) for (var xx = 30; xx < 66; xx++) {
        var u = (yy - 40) / 64, v2 = Math.abs(xx - 48) / 18;
        if (v2 < 1 - u * 0.12) {
          var hv = hash(xx, yy, 77);
          var col = u < 0.25 ? '#fffbe0' : (hv < 0.3 ? '#ffe58a' : hv < 0.75 ? '#ffd166' : '#ffb347');
          if (v2 > 0.8) col = hv < 0.5 ? '#fff3b8' : col;
          px(x, xx, yy, 1, 1, col);
        }
      }
      px(x, 46, 64, 4, 4, '#ffffff'); px(x, 44, 80, 8, 2, '#fffbe0'); px(x, 47, 52, 2, 2, '#ffffff');
    }
    function doorLeaves(a) { px(x, 30, 42, 18, 62, a); px(x, 48, 42, 18, 62, a); px(x, 46, 42, 2, 62, INK); px(x, 33, 46, 2, 54, shade(a, 22)); px(x, 51, 46, 2, 54, shade(a, 22)); px(x, 42, 70, 3, 5, '#ffd166'); px(x, 51, 70, 3, 5, '#ffd166'); }
    if (eraId === 0) { // 고대의 돌문
      px(x, 8, 40, 22, 66, '#8fa9b6'); px(x, 8, 40, 5, 66, '#c7dde6'); px(x, 8, 100, 22, 6, '#6f8896');
      px(x, 66, 40, 22, 66, '#8fa9b6'); px(x, 73, 40, 5, 66, '#c7dde6'); px(x, 66, 100, 22, 6, '#6f8896');
      px(x, 4, 22, 88, 20, '#9fb9c6'); px(x, 4, 22, 88, 5, '#d9ecf3'); px(x, 4, 38, 88, 4, '#7a94a2');
      px(x, 14, 26, 4, 6, '#5f8194'); px(x, 44, 27, 8, 8, '#ffd166'); px(x, 46, 29, 4, 4, '#fff3c4'); px(x, 76, 26, 4, 6, '#5f8194');
      px(x, 30, 46, 2, 50, '#6f8896'); px(x, 64, 46, 2, 50, '#6f8896');
      if (open) { light(); } else { doorLeaves('#8fa9b6'); px(x, 30, 42, 36, 4, '#7a94a2'); px(x, 40, 66, 16, 10, '#ffd166'); px(x, 42, 68, 12, 6, '#fff3c4'); }
      // 이끼
      px(x, 10, 96, 4, 3, '#7ac09a'); px(x, 80, 50, 3, 3, '#7ac09a'); px(x, 20, 36, 3, 2, '#7ac09a');
    } else if (eraId === 1) { // 신단수의 문
      // 두 그루 나무가 아치를 이룬다
      px(x, 6, 54, 16, 52, '#6e4a30'); px(x, 9, 54, 4, 50, '#8f6440'); px(x, 74, 54, 16, 52, '#6e4a30'); px(x, 76, 54, 4, 50, '#8f6440');
      pEll(x, 16, 40, 20, 18, '#2f8a63'); pEll(x, 80, 40, 20, 18, '#2f8a63'); pEll(x, 48, 22, 30, 16, '#3fa377');
      pEll(x, 22, 30, 12, 9, '#56bb8b'); pEll(x, 74, 30, 12, 9, '#56bb8b'); pEll(x, 48, 14, 18, 9, '#6bc79a');
      for (var h1 = 0; h1 < 30; h1++) px(x, 4 + ((hash(h1, 1, 3) * 88) | 0), 8 + ((hash(h1, 2, 3) * 40) | 0), 1, 1, hash(h1, 3, 3) < 0.5 ? '#8fe0ae' : '#2b7f5c');
      px(x, 22, 54, 8, 4, '#e2503f'); px(x, 66, 54, 8, 4, '#e2503f'); px(x, 24, 58, 3, 8, '#e2503f'); px(x, 69, 58, 3, 8, '#e2503f');
      px(x, 30, 46, 36, 4, '#c9a25c'); px(x, 30, 46, 36, 1, '#f2d79a');
      if (open) { light(); } else { doorLeaves('#8a6a45'); px(x, 42, 62, 12, 14, '#ffd166'); px(x, 44, 64, 8, 10, '#fff3c4'); px(x, 45, 67, 6, 1, '#8a6a45'); px(x, 45, 70, 6, 1, '#8a6a45'); }
    } else if (eraId === 2) { // 기와 홍살문 — 한국 전통 홍살문(일주문형 기와지붕 + 곧은 수직 붉은살 + 부적문)
      // 높은 두 기둥과 돌 기단
      px(x, 12, 44, 12, 62, '#c9564a'); px(x, 12, 44, 3, 62, '#e07a6a'); px(x, 18, 44, 2, 62, '#a3443a');
      px(x, 72, 44, 12, 62, '#c9564a'); px(x, 75, 44, 3, 62, '#e07a6a'); px(x, 72, 44, 2, 62, '#a3443a');
      px(x, 8, 100, 20, 6, '#6c6f8f'); px(x, 8, 100, 20, 1, '#9aa0cf'); px(x, 68, 100, 20, 6, '#6c6f8f'); px(x, 68, 100, 20, 1, '#9aa0cf');
      // 기와 팔작지붕 (한국 처마 — 끝이 하늘로 살짝 들린다)
      for (var r = 0; r < 14; r++) { var w = 26 + r * 2.4; px(x, 48 - w, 18 + r, w * 2, 1, r % 4 === 0 ? '#5a5fa8' : '#434a86'); if (r > 9) { px(x, 48 - w - 3, 18 + r - 2, 3, 3, '#434a86'); px(x, 45 + w, 18 + r - 2, 3, 3, '#434a86'); } }
      px(x, 34, 16, 28, 3, '#d8d6f2'); px(x, 30, 14, 6, 2, '#c7cae0'); px(x, 60, 14, 6, 2, '#c7cae0');
      // 단청 처마 띠
      px(x, 6, 31, 84, 4, '#2f8f88'); px(x, 8, 32, 80, 1, '#7fd6c8'); px(x, 10, 34, 6, 1, '#ffd166'); px(x, 22, 34, 6, 1, '#e58c7c'); px(x, 34, 34, 6, 1, '#ffd166'); px(x, 58, 34, 6, 1, '#ffd166'); px(x, 70, 34, 6, 1, '#e58c7c'); px(x, 82, 34, 6, 1, '#ffd166');
      // 붉은 창살 — 토리이처럼 휘어진 이중 가로대가 아니라 곧은 수직 홍살만
      px(x, 14, 38, 68, 3, '#c9564a'); px(x, 14, 38, 68, 1, '#e88c7c');
      var bars = [24, 32, 40, 48, 56, 64, 72];
      for (var b = 0; b < bars.length; b++) {
        if (bars[b] === 40 || bars[b] === 48 || bars[b] === 56) continue; // 가운데는 문틀
        px(x, bars[b], 41, 3, 58, '#e2503f'); px(x, bars[b], 41, 1, 58, '#ff8a7a'); px(x, bars[b], 41, 1, 1, '#ffd166');
      }
      // 부적문 틀 (직사각형 목문 + 먹줄)
      px(x, 39, 44, 21, 56, '#8a2f2f'); px(x, 40, 46, 19, 52, '#e8dcc4'); px(x, 40, 46, 19, 2, '#c9b48a'); px(x, 49, 46, 2, 52, '#a3443a');
      px(x, 43, 52, 5, 12, '#ffe08a'); px(x, 44, 54, 3, 2, '#c0392b'); px(x, 45, 56, 1, 6, '#c0392b'); px(x, 52, 52, 5, 12, '#ffe08a'); px(x, 53, 54, 3, 2, '#c0392b'); px(x, 54, 56, 1, 6, '#c0392b');
      // 양쪽 기둥의 부적과 등불
      px(x, 12, 56, 12, 3, '#ffd166'); px(x, 16, 62, 4, 8, '#ffe9a8'); px(x, 17, 64, 2, 4, '#fffbe6'); px(x, 72, 56, 12, 3, '#ffd166'); px(x, 76, 62, 4, 8, '#ffe9a8'); px(x, 77, 64, 2, 4, '#fffbe6');
      if (open) { light(); } else { doorLeaves('#e8dcc4'); px(x, 44, 76, 11, 11, '#ffd166'); px(x, 46, 78, 7, 7, '#fff3c4'); }
    } else if (eraId === 3) { // 먹빛 부적문
      px(x, 10, 42, 16, 64, '#3a3344'); px(x, 10, 42, 4, 64, '#5b4a6b'); px(x, 70, 42, 16, 64, '#3a3344'); px(x, 72, 42, 4, 64, '#5b4a6b');
      px(x, 6, 102, 24, 5, '#a5673f'); px(x, 66, 102, 24, 5, '#a5673f');
      // 먹빛 지붕
      for (var r3 = 0; r3 < 18; r3++) { var w3 = 26 + r3 * 2.2; px(x, 48 - w3, 14 + r3, w3 * 2, 1, r3 % 5 === 0 ? '#4f4660' : '#2f2a3a'); if (r3 > 13) { px(x, 48 - w3 - 4, 14 + r3 - 3, 4, 4, '#2f2a3a'); px(x, 44 + w3, 14 + r3 - 3, 4, 4, '#2f2a3a'); } }
      px(x, 30, 12, 36, 4, '#f08a4b'); px(x, 44, 2, 8, 10, '#ffd166'); px(x, 46, 4, 4, 6, '#fff3c4');
      // 부적
      px(x, 14, 50, 8, 18, '#ffe08a'); px(x, 16, 53, 4, 2, '#c0392b'); px(x, 17, 56, 2, 8, '#c0392b'); px(x, 74, 50, 8, 18, '#ffe08a'); px(x, 76, 53, 4, 2, '#c0392b'); px(x, 77, 56, 2, 8, '#c0392b');
      px(x, 20, 72, 8, 18, '#ffe08a'); px(x, 22, 75, 4, 2, '#c0392b'); px(x, 23, 78, 2, 8, '#c0392b'); px(x, 68, 72, 8, 18, '#ffe08a'); px(x, 70, 75, 4, 2, '#c0392b'); px(x, 71, 78, 2, 8, '#c0392b');
      if (open) { light(); } else { doorLeaves('#3a3344'); px(x, 38, 60, 20, 22, '#ffe08a'); px(x, 40, 64, 16, 2, '#c0392b'); px(x, 42, 68, 12, 2, '#c0392b'); px(x, 46, 70, 4, 10, '#c0392b'); }
    } else if (eraId === 4) { // 철교 아치문
      // 강철 아치
      for (var k = 0; k <= 40; k++) {
        var a = Math.PI * (k / 40);
        var ax = 48 - Math.cos(a) * 40, ay = 52 - Math.sin(a) * 34;
        px(x, ax - 3, ay - 2, 7, 7, '#8fa3b5'); px(x, ax - 3, ay - 2, 7, 1, '#c7d6e0'); px(x, ax - 3, ay - 2, 1, 7, '#c7d6e0');
        if (k % 8 === 0) px(x, ax - 1, ay, 2, 2, '#3d5468');
      }
      px(x, 4, 52, 12, 54, '#6f8395'); px(x, 4, 52, 3, 54, '#a9bccb'); px(x, 80, 52, 12, 54, '#6f8395'); px(x, 83, 52, 3, 54, '#a9bccb');
      px(x, 2, 100, 18, 6, '#3d5468'); px(x, 76, 100, 18, 6, '#3d5468');
      // 사다리꼴 보강재
      for (var q = 0; q < 4; q++) { pLine(x, 14 + q * 4, 60 + q * 10, 30, 66 + q * 10, '#7f94a6', 2); pLine(x, 82 - q * 4, 60 + q * 10, 66, 66 + q * 10, '#7f94a6', 2); }
      px(x, 30, 52, 36, 4, '#ffb347'); px(x, 34, 56, 28, 2, '#ffd166');
      px(x, 14, 54, 3, 3, '#ffdd57'); px(x, 79, 54, 3, 3, '#ffdd57');
      if (open) { light(); } else { doorLeaves('#7f94a6'); px(x, 42, 68, 12, 12, '#ffb347'); px(x, 44, 70, 8, 8, '#ffe08a'); px(x, 33, 46, 30, 2, '#c7d6e0'); }
    } else { // 만년의 문 (황금)
      px(x, 8, 40, 18, 66, '#fff3d6'); px(x, 8, 40, 5, 66, '#ffe08a'); px(x, 12, 40, 2, 66, '#ffb347'); px(x, 70, 40, 18, 66, '#fff3d6'); px(x, 73, 40, 5, 66, '#ffe08a'); px(x, 82, 40, 2, 66, '#ffb347');
      px(x, 4, 100, 26, 7, '#ff9f6e'); px(x, 66, 100, 26, 7, '#ff9f6e'); px(x, 6, 100, 22, 2, '#ffd0a8'); px(x, 68, 100, 22, 2, '#ffd0a8');
      px(x, 2, 28, 92, 16, '#ffd166'); px(x, 2, 28, 92, 4, '#fff3c4'); px(x, 2, 40, 92, 4, '#ff9f6e');
      px(x, 46, 6, 4, 24, '#ffb347'); px(x, 42, 12, 12, 4, '#ffd166'); px(x, 44, 20, 8, 3, '#fff3c4');
      px(x, 12, 32, 4, 4, '#ff9f6e'); px(x, 80, 32, 4, 4, '#ff9f6e'); px(x, 46, 30, 4, 4, '#ffffff');
      for (var ss = 0; ss < 3; ss++) { px(x, 26, 50 + ss * 18, 4, 4, '#ff9f6e'); px(x, 66, 50 + ss * 18, 4, 4, '#ff9f6e'); }
      if (open) { light(); px(x, 20, 20, 3, 3, '#ffffff'); px(x, 74, 16, 2, 2, '#fffbe0'); px(x, 30, 10, 2, 2, '#fffbe0'); }
      else { doorLeaves('#ffe9b0'); px(x, 38, 60, 20, 24, '#ff9f6e'); px(x, 40, 62, 16, 20, '#ffd166'); px(x, 44, 66, 8, 8, '#fffbe0'); px(x, 46, 76, 4, 4, '#fffbe0'); }
    }
    var fin = outline(tmp, INK);
    var o = { c: fin, w: fin.width, h: fin.height, by: H + 1 };
    _gate[key] = o; return o;
  }
  /* 세계의 문 (결계 중심) */
  function drawGate(c, eraId, x, y, t, open, scale) {
    var g = gateSprite(eraId, open);
    var lx = Math.round(x * PS), ly = Math.round(y * PS);
    if (scale && scale !== 1) {
      var w = g.w * scale, h = g.h * scale;
      c.imageSmoothingEnabled = false;
      c.drawImage(g.c, 0, 0, g.w, g.h, lx - Math.floor(w / 2), ly - Math.floor(g.by * scale), w, h);
    } else {
      c.imageSmoothingEnabled = false;
      c.drawImage(g.c, lx - Math.floor(g.w / 2), ly - g.by);
    }
    if (open) {
      // 문가에서 빛나는 먼지
      for (var i = 0; i < 7; i++) {
        var a = t * 1.3 + i * 0.9, r = 10 + i * 3.2;
        var dx = Math.round(lx + Math.cos(a) * r * 0.7), dy = Math.round(ly - 24 - ((t * 18 + i * 11) % 46));
        c.fillStyle = i % 2 ? 'rgba(255,246,200,0.9)' : 'rgba(255,209,102,0.9)';
        c.fillRect(dx, dy, i % 3 ? 2 : 1, i % 3 ? 2 : 1);
      }
    }
  }

  /* =========================================================== 전설 제단 */
  function altarSprite(done) {
    var key = 'altar:' + (done ? 1 : 0);
    if (_prop[key]) return _prop[key];
    var W = 56, H = 54, tmp = cv(W + 2, H + 2), x = tmp.getContext('2d'); x.translate(1, 1);
    pEll(x, 28, 48, 22, 5, '#8a8676');
    px(x, 10, 34, 36, 12, '#b8b2a2'); px(x, 10, 34, 36, 3, '#d6cfbc'); px(x, 14, 44, 28, 4, '#8f8a7a');
    px(x, 16, 22, 24, 13, '#d6cfbc'); px(x, 16, 22, 24, 3, '#efe8d6'); px(x, 20, 26, 3, 8, '#a8a292'); px(x, 33, 26, 3, 8, '#a8a292');
    px(x, 22, 16, 12, 7, done ? '#9a9484' : '#ffd166'); px(x, 24, 14, 8, 4, done ? '#b8b2a2' : '#fff3c4');
    px(x, 8, 24, 5, 4, '#c9c2b0'); px(x, 43, 24, 5, 4, '#c9c2b0');
    var fin = outline(tmp, INK);
    var o = { c: fin, w: fin.width, h: fin.height, by: H + 1 };
    _prop[key] = o; return o;
  }
  function drawAltar(c, a, t) {
    var lx = Math.round(a.x * PS), ly = Math.round(a.y * PS);
    var done = a.done;
    if (!done) {
      var pulse = 0.5 + Math.sin(t * 3 + a.x) * 0.5;
      // 빛기둥 (픽셀 사다리꼴)
      for (var yy = 0; yy < 120; yy++) {
        var u = yy / 120, hw = Math.round(15 - u * 9 + Math.sin(t * 2 + yy * 0.08) * 1.5);
        var al = (0.10 + u * 0.26) * (0.65 + pulse * 0.35);
        c.fillStyle = 'rgba(255,224,130,' + al.toFixed(3) + ')';
        c.fillRect(lx - hw, ly - 34 - yy, hw * 2, 1);
      }
      // 룬 링
      for (var q = 0; q < 16; q++) {
        var an = t * 0.7 + q / 16 * Math.PI * 2;
        if (q % 2) continue;
        c.fillStyle = 'rgba(255,209,102,' + (0.5 + pulse * 0.45).toFixed(2) + ')';
        c.fillRect(Math.round(lx + Math.cos(an) * 30), Math.round(ly - 2 + Math.sin(an) * 10), 2, 2);
      }
      // 떠도는 조각
      for (var i = 0; i < 4; i++) {
        var aa = t * 1.3 + i * 1.57, rr = 22 + i * 3;
        c.fillStyle = 'rgba(255,230,150,0.9)';
        c.fillRect(Math.round(lx + Math.cos(aa) * rr), Math.round(ly - 30 - i * 8 + Math.sin(t * 2 + i) * 4), 2, 2);
      }
    }
    var sp = altarSprite(done);
    c.drawImage(sp.c, lx - Math.floor(sp.w / 2), ly - sp.by);
  }

  /* =========================================================== 상자 · 픽업 · 탄막 */
  function chestSprite(type, opened) {
    var key = 'chest:' + type + ':' + (opened ? 1 : 0);
    if (_prop[key]) return _prop[key];
    var tmp = cv(30, 30), x = tmp.getContext('2d'); x.translate(1, 19); // 기준선 y=18
    var body = type === 'weapon' ? '#6f86c9' : '#a5673f', trim = type === 'weapon' ? '#d6e2ff' : '#ffd166';
    if (!opened) {
      px(x, -12, -12, 24, 14, body); px(x, -12, -12, 24, 2, shade(body, 28)); px(x, -12, 0, 24, 2, shade(body, -30));
      px(x, -13, -17, 26, 6, shade(body, 14)); px(x, -13, -17, 26, 2, shade(body, 38));
      px(x, -2, -12, 4, 8, trim); px(x, -3, -14, 6, 3, trim); px(x, -1, -9, 2, 3, '#7a5a1e');
      px(x, -12, -12, 1, 14, trim); px(x, 11, -12, 1, 14, trim);
    } else {
      px(x, -12, -6, 24, 8, shade(body, -10)); px(x, -12, -6, 24, 2, shade(body, 20));
      px(x, -13, -18, 24, 5, shade(body, 26)); px(x, 8, -16, 6, 8, shade(body, 14)); px(x, -2, -8, 4, 3, trim);
    }
    var fin = outline(tmp, INK);
    var o = { c: fin, w: fin.width, h: fin.height, by: 19 };
    _prop[key] = o; return o;
  }
  function drawChest(c, ch, t) {
    var lx = Math.round(ch.x * PS), ly = Math.round(ch.y * PS);
    var gl = 0.5 + Math.sin(t * 3 + ch.x) * 0.5;
    if (!ch.opened) {
      // 반짝임 표시
      for (var i = 0; i < 4; i++) {
        var a = t * 1.4 + i * 1.57;
        if (Math.sin(a) > 0.3) { c.fillStyle = 'rgba(255,236,150,0.95)'; c.fillRect(Math.round(lx + Math.cos(a) * 16), Math.round(ly - 22 + Math.sin(a * 1.3) * 10), 2, 2); }
      }
    }
    var sp = chestSprite(ch.type, ch.opened);
    c.drawImage(sp.c, lx - Math.floor(sp.w / 2), ly - sp.by);
    if (!ch.opened) {
      // 작은 이름표 (픽셀 점)
      c.fillStyle = 'rgba(36,27,50,0.75)'; c.fillRect(lx - 17, ly - 40, 34, 2); c.fillRect(lx - 17, ly - 40, 2, 5); c.fillRect(lx + 15, ly - 40, 2, 5);
      c.fillStyle = ch.type === 'weapon' ? '#9fc2ff' : '#ffd166'; c.fillRect(lx - 13, ly - 43 + (gl > 0.75 ? -1 : 0), 26, 2);
    }
  }
  function pickupSprite(type) {
    var key = 'pk:' + type;
    if (_prop[key]) return _prop[key];
    var rows;
    if (type === 'xp') rows = ['.kkk.', 'kccck', 'kcwck', 'kccck', 'kcpck', '.kck.', '..k..'];
    else if (type === 'coin') rows = ['.kkkk.', 'kyyyyk', 'kyWyyK', 'kyyyyK', 'kyyyyK', '.kyyk.', '..kk..'];
    else rows = ['kk.kk', 'krkrk', 'krukr', '.krrk.', '..kk..'];
    var c = mkSprite(rows, { c: '#8fe6ff', p: '#3fa9d9', k: INK, y: '#ffd166', W: '#fff3b8', K: '#c98a2e', r: '#ff7a8a', u: '#ffd0d8' });
    var o = { c: c, w: c.width, h: c.height };
    _prop[key] = o; return o;
  }
  function drawPickup(c, k, t) {
    var bob = Math.round(Math.sin(t * 4 + k.x * 0.05) * 1.6);
    var lx = Math.round(k.x * PS) - 4, ly = Math.round(k.y * PS) - 6 + bob;
    var sp = pickupSprite(k.type);
    // 반짝이는 배경 1px
    c.fillStyle = k.type === 'heart' ? 'rgba(255,140,160,0.25)' : (k.type === 'coin' ? 'rgba(255,220,120,0.28)' : 'rgba(140,230,255,0.28)');
    for (var i = 0; i < 3; i++) { c.fillRect(lx - 2 + (i % 2) * 10, ly + 1 + i * 2, 2, 2); }
    c.drawImage(sp.c, lx - 1, ly);
  }

  /* 픽셀 원 (탄막·이펙트) */
  function pxOrb(c, cx, cy, r, col, outlineCol) {
    cx = Math.round(cx); cy = Math.round(cy);
    for (var y = -r - 1; y <= r + 1; y++) for (var x = -r - 1; x <= r + 1; x++) {
      var d = x * x + y * y;
      if (d <= (r + 1) * (r + 1)) { c.fillStyle = (d > r * r) ? (outlineCol || INK) : col; c.fillRect(cx + x, cy + y, 1, 1); }
    }
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.fillRect(cx - Math.max(1, Math.floor(r * 0.45)), cy - Math.max(1, Math.floor(r * 0.45)), Math.max(1, Math.floor(r * 0.32)), Math.max(1, Math.floor(r * 0.32)));
  }
  function pxRing(c, cx, cy, r, col, thick, a0, a1, dash) {
    if (r < 1) return;
    var steps = Math.max(16, Math.ceil(r * 7));
    c.fillStyle = col;
    var full = (a0 === undefined);
    if (full) { a0 = 0; a1 = Math.PI * 2; }
    for (var i = 0; i < steps; i++) {
      if (dash && (i % 6) < 2) continue;
      var a = a0 + (a1 - a0) * (i / steps);
      var x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
      c.fillRect(x, y, thick || 1, thick || 1);
    }
  }

  /* =========================================================== 아이콘 (캔버스용 픽셀 아이콘) */
  function iconCanvas(name, pal) {
    var key = 'ico:' + name;
    if (_prop[key]) return _prop[key];
    var rows;
    if (name === 'sword') rows = ['......kk', '.....kwk', '....kwk.', '...kwk..', 'k.kwk...', '.kwk....', 'kyk.....', 'k.y.....', '.k......'];
    else if (name === 'wind') rows = ['..kkk...', '.kccck..', 'kc..cck.', 'k..k..k.', '...kkk..', '..k.....', '.kkkkk..', '.....k..', '..kkk...'];
    else if (name === 'seal') rows = ['..kkkk..', '.kyyyyk.', 'kyrrrryk', 'kyryrryk', 'kyrryryk', 'kyryrryk', 'kyrrrryk', '.kyyyyk.', '..kkkk..'];
    else if (name === 'heart') rows = ['.kk.kk.', 'krrkrrk', 'krWrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'];
    else if (name === 'capture') rows = ['...kk...', '..kcck..', '.kcwwck.', 'kcwkkwck', 'kcwkkwck', '.kcwwck.', '..kcck..', '...kk...'];
    else if (name === 'star') rows = ['...k...', '..kyk..', '.kyyyk.', 'kyyWyyk', '.kyyyk.', '..kyk..', '...k...'];
    else if (name === 'sealbig') rows = [
      '....kkkkkkkk....',
      '...kyyyyyyyyk...',
      '..kyyyyyyyyyyk..',
      '..kyykrrrrkyyk..',
      '..kyykyyyykyyk..',
      '..kyyykrrkyyyk..',
      '..kyyyykkyyyyk..',
      '..kyyykkkkyyyk..',
      '..kyyyykkyyyyk..',
      '..kyyykrrkyyyk..',
      '..kyykyyyykyyk..',
      '..kyyykrrkyyyk..',
      '..kyyyykkyyyyk..',
      '..kyyykrrkyyyk..',
      '..kyykyyyykyyk..',
      '..kyykrrrrkyyk..',
      '..kyyyyyyyyyyk..',
      '..kyyyyyyyyyyk..',
      '...kyyyyyyyyk...',
      '....kkkkkkkk....'
    ];
    else rows = ['kkkk', 'kyyk', 'kyyk', 'kkkk'];
    var c = mkSprite(rows, pal || (name === 'sealbig' || name === 'seal' ? { y: '#ffe08a', Y: '#c98a2e', r: '#c0392b', R: '#e2503f' } : (name === 'capture' ? { c: '#7fe8ff', w: '#e8fcff', k: INK } : null)));
    _prop[key] = c; return c;
  }

  return {
    PS: PS, TS: TS, INK: INK,
    rngFrom: rngFrom, hash: hash, clamp: clamp, mix: mix, shade: shade, rgba: rgba, hex2rgb: hex2rgb,
    buildTerrain: buildTerrain, drawProp: drawProp, drawGate: drawGate, gateSprite: gateSprite,
    drawAltar: drawAltar, drawChest: drawChest, drawPickup: drawPickup, propSprite: propSprite, chestSprite: chestSprite,
    pxOrb: pxOrb, pxRing: pxRing, iconCanvas: iconCanvas,
    h: { cv: cv, px: px, pEll: pEll, pRing: pRing, pLine: pLine, pRect: pRect, pFrame: pFrame, sil: sil, outline: outline, flipH: flipH, mkSprite: mkSprite, mkOutlined: mkOutlined, hash: hash, mix: mix, shade: shade, rgba: rgba, clamp: clamp, INK: INK, BASE_PAL: BASE_PAL }
  };
})();
