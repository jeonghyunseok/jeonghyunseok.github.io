/* 만년의 다이얼 — 절차적 아트 (지형 생성 · 소품 · 주인공 · 몬스터 14종 · 보스 6종) */
'use strict';

var Art = (function () {

  function rngFrom(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry, rot) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2);
  }
  function shade(hex, amt) {
    // hex '#rrggbb' 밝기 보정
    var c = hex.replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    var n = parseInt(c, 16);
    var r = clamp((n >> 16) + amt, 0, 255), g = clamp((n >> 8 & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function rgba(hex, a) {
    var c = hex.replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    var n = parseInt(c, 16);
    return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* =========================================================== 지형 생성 */
  function buildTerrain(era, world, rng) {
    var W = world.w, H = world.h, th = era.theme;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    c.fillStyle = th.base; c.fillRect(0, 0, W, H);

    // 1) 큰 색면 패치 (부드러운 지형 얼룩)
    for (var i = 0; i < 150; i++) {
      var px = rng() * W, py = rng() * H, pr = 120 + rng() * 300;
      var col = th.patches[(rng() * th.patches.length) | 0];
      var g = c.createRadialGradient(px, py, 0, px, py, pr);
      g.addColorStop(0, rgba(col, (th.patchAlpha || 0.7) * 0.9));
      g.addColorStop(0.6, rgba(col, (th.patchAlpha || 0.7) * 0.45));
      g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.beginPath(); c.arc(px, py, pr, 0, Math.PI * 2); c.fill();
    }
    // 2) 작은 붓터치 / 풀숲 점묘
    for (var j = 0; j < 1300; j++) {
      var x = rng() * W, y = rng() * H, r = 2 + rng() * 7;
      c.fillStyle = rgba(rng() < 0.5 ? th.grass : th.patches[(rng() * th.patches.length) | 0], 0.35 + rng() * 0.3);
      ell(c, x, y, r * (1 + rng()), r * 0.55, rng() * 3); c.fill();
    }
    // 3) 흙길 (스폰 → 제단 → 송신탑) — 부드러운 곡선 띠
    function ribbon(pts, w1, color, edge) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.strokeStyle = edge; c.lineWidth = w1 + 16; c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (var k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]);
      c.stroke();
      c.strokeStyle = color; c.lineWidth = w1; c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (var k2 = 1; k2 < pts.length; k2++) c.lineTo(pts[k2][0], pts[k2][1]);
      c.stroke();
    }
    var sp = world.spawn, ax = world.arena;
    var a1 = world.altarPos[0], a2 = world.altarPos[1];
    function curve(a, b, bend) {
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      var cx = mx - dy / len * bend, cy = my + dx / len * bend;
      var pts = [];
      for (var s = 0; s <= 12; s++) {
        var u = s / 12;
        pts.push([(1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * cx + u * u * b.x, (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * cy + u * u * b.y]);
      }
      return pts;
    }
    ribbon(curve(sp, { x: ax.x, y: ax.y + 60 }, 90 * (rng() - 0.5)), 46, rgba(th.path, 0.85), rgba(th.pathEdge, 0.5));
    ribbon(curve(sp, a1, 120 * (rng() - 0.5)), 34, rgba(th.path, 0.7), rgba(th.pathEdge, 0.4));
    ribbon(curve(sp, a2, 120 * (rng() - 0.5)), 34, rgba(th.path, 0.7), rgba(th.pathEdge, 0.4));
    ribbon(curve(a1, a2, 180), 26, rgba(th.path, 0.5), rgba(th.pathEdge, 0.25));

    // 4) 물결 (연못) — 모서리 둘레
    world.waters.forEach(function (w) {
      // 물가 흙 테두리
      c.fillStyle = rgba(th.pathEdge, 0.65);
      ell(c, w.x, w.y, w.rx + 16, w.ry + 14, w.rot || 0); c.fill();
      var wg = c.createRadialGradient(w.x - w.rx * 0.25, w.y - w.ry * 0.25, 10, w.x, w.y, Math.max(w.rx, w.ry));
      wg.addColorStop(0, th.waterHi); wg.addColorStop(0.55, th.water); wg.addColorStop(1, th.waterDeep);
      c.fillStyle = wg; ell(c, w.x, w.y, w.rx, w.ry, w.rot || 0); c.fill();
      // 물결 하이라이트
      c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = 3; c.lineCap = 'round';
      for (var ww = 0; ww < 7; ww++) {
        var ox = (rng() - 0.5) * w.rx * 1.2, oy = (rng() - 0.5) * w.ry * 1.2, lw = 14 + rng() * 26;
        c.beginPath(); c.moveTo(w.x + ox - lw, w.y + oy); c.quadraticCurveTo(w.x + ox, w.y + oy - 7, w.x + ox + lw, w.y + oy); c.stroke();
      }
      // 연잎
      for (var lf = 0; lf < 5; lf++) {
        var lx = w.x + (rng() - 0.5) * w.rx * 1.2, ly = w.y + (rng() - 0.5) * w.ry * 1.1;
        c.fillStyle = 'rgba(74,160,110,0.85)'; ell(c, lx, ly, 12 + rng() * 8, 8 + rng() * 4, rng()); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.25)'; ell(c, lx - 3, ly - 2, 4, 2); c.fill();
      }
    });

    // 5) 시대별 바닥 무늬 (돌 타일 / 아스팔트 균열 / 유리 반사)
    if (era.id === 2 || era.id === 3) {
      c.strokeStyle = rgba('#ffffff', 0.14); c.lineWidth = 2;
      for (var gx = 0; gx < W; gx += 96) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke(); }
      for (var gy = 0; gy < H; gy += 96) { c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke(); }
    }
    if (era.id === 4) {
      c.strokeStyle = rgba('#6c5a4a', 0.18); c.lineWidth = 2;
      for (var k = 0; k < 60; k++) {
        var cxx = rng() * W, cyy = rng() * H;
        c.beginPath(); c.moveTo(cxx, cyy); c.lineTo(cxx + (rng() - 0.5) * 90, cyy + (rng() - 0.5) * 90); c.stroke();
      }
    }
    if (era.id === 5) {
      // 유리 광장 격자 반사
      c.strokeStyle = rgba('#ffffff', 0.2); c.lineWidth = 1.5;
      for (var s = -H; s < W; s += 140) { c.beginPath(); c.moveTo(s, 0); c.lineTo(s + H, H); c.stroke(); }
    }
    // 6) 경계 숲/울타리 장식 은은한 원형 명암
    var vg = c.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, rgba(th.pathEdge, 0.35));
    c.fillStyle = vg; c.fillRect(0, 0, W, H);

    // 7) 보스 결계 원 (바닥 룬)
    c.save(); c.translate(ax.x, ax.y);
    c.strokeStyle = rgba(th.accent2, 0.38); c.lineWidth = 6; c.setLineDash([26, 18]);
    c.beginPath(); c.arc(0, 0, ax.r, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    c.strokeStyle = rgba(th.accent, 0.3); c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, ax.r - 30, 0, Math.PI * 2); c.stroke();
    for (var q = 0; q < 12; q++) {
      var an = q / 12 * Math.PI * 2;
      c.beginPath(); c.moveTo(Math.cos(an) * (ax.r - 46), Math.sin(an) * (ax.r - 46)); c.lineTo(Math.cos(an) * (ax.r - 10), Math.sin(an) * (ax.r - 10)); c.stroke();
    }
    c.restore();

    return cv;
  }

  /* =========================================================== 소품 */
  function shadow(c, x, y, rx, ry) {
    c.fillStyle = 'rgba(30,40,60,0.22)';
    ell(c, x, y, rx, ry); c.fill();
  }

  function drawProp(c, type, x, y, t, pal, eraId) {
    var p0 = pal[0] || '#888', p1 = pal[1] || '#ccc', p2 = pal[2] || '#ddd', p3 = pal[3] || '#aaa';
    c.save(); c.translate(x, y);
    switch (type) {
      case 'dolmen': {
        shadow(c, 0, 4, 38, 12);
        c.fillStyle = shade(p0, -10); rr(c, -24, -46, 14, 48, 5); c.fill(); rr(c, 12, -44, 14, 46, 5); c.fill();
        c.fillStyle = p0; rr(c, -34, -64, 68, 22, 9); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.45)'; rr(c, -30, -62, 44, 7, 4); c.fill();
        c.fillStyle = 'rgba(130,170,190,0.5)'; ell(c, 6, -30, 16, 6); c.fill();
        break;
      }
      case 'icepine': {
        shadow(c, 0, 4, 30, 10);
        c.fillStyle = '#8a6a4a'; rr(c, -6, -34, 12, 36, 3); c.fill();
        for (var i = 0; i < 3; i++) {
          var yy = -30 - i * 24, ww = 38 - i * 9;
          c.fillStyle = i % 2 ? '#5da58a' : '#3f8f76';
          c.beginPath(); c.moveTo(0, yy - 44); c.lineTo(ww, yy); c.lineTo(-ww, yy); c.closePath(); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.85)';
          c.beginPath(); c.moveTo(0, yy - 44); c.lineTo(ww * 0.62, yy - 12); c.lineTo(ww * 0.2, yy - 16); c.lineTo(0, yy - 28); c.lineTo(-ww * 0.3, yy - 14); c.lineTo(-ww * 0.62, yy - 12); c.closePath(); c.fill();
        }
        break;
      }
      case 'rock': {
        shadow(c, 0, 4, 30, 10);
        c.fillStyle = p0; c.beginPath(); c.moveTo(-28, 2); c.lineTo(-22, -24); c.lineTo(-4, -38); c.lineTo(18, -30); c.lineTo(30, -4); c.lineTo(22, 4); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.moveTo(-20, -22); c.lineTo(-4, -36); c.lineTo(10, -30); c.lineTo(-4, -22); c.closePath(); c.fill();
        c.fillStyle = rgba(p1, 0.6); ell(c, 12, -8, 10, 5); c.fill();
        break;
      }
      case 'iceShard': {
        shadow(c, 0, 4, 22, 8);
        c.fillStyle = '#aee3f2';
        c.beginPath(); c.moveTo(-16, 2); c.lineTo(-8, -48); c.lineTo(2, 2); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(0, 2); c.lineTo(10, -62); c.lineTo(22, 2); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.7)';
        c.beginPath(); c.moveTo(10, -60); c.lineTo(14, 0); c.lineTo(4, 0); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-8, -46); c.lineTo(-4, 0); c.lineTo(-9, 0); c.closePath(); c.fill();
        break;
      }
      case 'campfire': {
        shadow(c, 0, 4, 22, 7);
        c.fillStyle = '#7a5236'; rr(c, -20, -8, 40, 10, 5); c.fill();
        c.fillStyle = '#9a6b46'; c.save(); c.rotate(0.3); rr(c, -20, -10, 40, 8, 4); c.fill(); c.restore();
        var fl = 1 + Math.sin(t * 9) * 0.14, fl2 = 1 + Math.sin(t * 13 + 1) * 0.2;
        c.fillStyle = '#ff9f43'; c.beginPath(); c.moveTo(-12, -8); c.quadraticCurveTo(-14, -30 * fl, 0, -46 * fl2); c.quadraticCurveTo(14, -30 * fl, 12, -8); c.closePath(); c.fill();
        c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(-7, -22 * fl, 0, -32 * fl2); c.quadraticCurveTo(7, -22 * fl, 6, -8); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,240,180,0.22)'; ell(c, 0, -18, 54, 40); c.fill();
        break;
      }
      case 'sindansu': {
        shadow(c, 0, 6, 46, 14);
        c.fillStyle = '#7a5638'; rr(c, -12, -64, 24, 68, 8); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.25)'; rr(c, -8, -60, 5, 56, 3); c.fill();
        var can = [['#2f8f6b', 78, -104], ['#49a87e', 62, -126], ['#74c79a', 44, -144]];
        for (var k = 0; k < can.length; k++) {
          c.fillStyle = can[k][0]; ell(c, 0, can[k][2], can[k][1], can[k][1] * 0.62); c.fill();
        }
        // 붉은 신령 리본
        c.strokeStyle = '#ff6b6b'; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-14, -60); c.quadraticCurveTo(-30 - Math.sin(t * 2) * 4, -44, -24, -28); c.stroke();
        c.beginPath(); c.moveTo(14, -60); c.quadraticCurveTo(30 + Math.sin(t * 2 + 1) * 4, -44, 26, -26); c.stroke();
        c.fillStyle = '#fff3c4'; ell(c, -20, -116, 6, 6); c.fill(); ell(c, 26, -92, 5, 5); c.fill(); ell(c, 8, -138, 5, 5); c.fill();
        break;
      }
      case 'blossom': {
        shadow(c, 0, 4, 32, 10);
        c.fillStyle = '#7d5c45'; rr(c, -7, -42, 14, 46, 5); c.fill();
        c.fillStyle = '#f7a8b8'; ell(c, 0, -66, 44, 30); c.fill();
        c.fillStyle = '#ffd0d8'; ell(c, -16, -76, 24, 16); c.fill(); ell(c, 20, -62, 20, 14); c.fill();
        c.fillStyle = '#fff0f3'; ell(c, 4, -84, 14, 9); c.fill();
        c.fillStyle = '#e8788e'; ell(c, -22, -60, 5, 5); c.fill(); ell(c, 18, -74, 5, 5); c.fill(); ell(c, 0, -54, 4, 4); c.fill();
        break;
      }
      case 'bronzeAltar': {
        shadow(c, 0, 6, 40, 12);
        c.fillStyle = shade(p1, -30); rr(c, -32, -20, 64, 24, 6); c.fill();
        c.fillStyle = p1; rr(c, -24, -44, 48, 26, 6); c.fill();
        c.fillStyle = p2; rr(c, -30, -54, 60, 12, 5); c.fill();
        c.fillStyle = 'rgba(255,240,180,0.8)'; ell(c, 0, -56, 22, 6); c.fill();
        c.strokeStyle = p1; c.lineWidth = 4;
        c.beginPath(); c.moveTo(-20, -54); c.lineTo(-26, -80); c.stroke();
        c.beginPath(); c.moveTo(20, -54); c.lineTo(26, -80); c.stroke();
        c.fillStyle = p3; ell(c, -26, -82, 5, 5); c.fill(); ell(c, 26, -82, 5, 5); c.fill();
        break;
      }
      case 'pavilion': {
        shadow(c, 0, 6, 62, 16);
        c.fillStyle = '#e8dcc4'; rr(c, -46, -44, 92, 48, 3); c.fill();
        c.fillStyle = '#c9564a'; rr(c, -46, -46, 92, 8, 2); c.fill();
        for (var pc = -36; pc <= 36; pc += 24) { c.fillStyle = '#a3443a'; rr(c, pc - 4, -44, 8, 46, 2); c.fill(); }
        // 팔작지붕
        c.fillStyle = '#4f5a7a'; c.beginPath(); c.moveTo(-70, -44); c.quadraticCurveTo(-46, -50, -30, -76); c.lineTo(30, -76); c.quadraticCurveTo(46, -50, 70, -44); c.quadraticCurveTo(40, -40, 0, -40); c.quadraticCurveTo(-40, -40, -70, -44); c.closePath(); c.fill();
        c.fillStyle = '#6b79a3'; c.beginPath(); c.moveTo(-64, -46); c.quadraticCurveTo(-42, -52, -28, -74); c.lineTo(28, -74); c.quadraticCurveTo(42, -52, 64, -46); c.closePath(); c.fill();
        c.fillStyle = '#f2e6c8'; rr(c, -34, -78, 68, 7, 3); c.fill();
        c.fillStyle = 'rgba(255,220,140,0.9)'; ell(c, 0, -86, 6, 6); c.fill();
        break;
      }
      case 'stoneLantern': {
        shadow(c, 0, 4, 22, 8);
        c.fillStyle = '#9aa0b0'; rr(c, -8, -30, 16, 34, 3); c.fill();
        rr(c, -22, -8, 44, 10, 4); c.fill();
        c.fillStyle = '#c7ccd8'; rr(c, -14, -52, 28, 24, 4); c.fill();
        c.fillStyle = '#ffe9a8'; rr(c, -8, -48, 16, 16, 3); c.fill();
        c.fillStyle = 'rgba(255,230,150,0.25)'; ell(c, 0, -40, 40, 32); c.fill();
        c.fillStyle = '#7f8698'; c.beginPath(); c.moveTo(-22, -52); c.lineTo(0, -74); c.lineTo(22, -52); c.closePath(); c.fill();
        c.fillStyle = '#a9afc0'; ell(c, 0, -76, 5, 5); c.fill();
        break;
      }
      case 'lotus': {
        shadow(c, 0, 2, 24, 8);
        c.fillStyle = '#4aa06e'; ell(c, -14, -6, 18, 9); c.fill(); ell(c, 12, 2, 16, 8); c.fill();
        c.fillStyle = '#ffb3d1';
        for (var lp = 0; lp < 5; lp++) { var la = -Math.PI / 2 + (lp - 2) * 0.5; ell(c, Math.cos(la) * 12, -20 + Math.sin(la) * 12, 8, 16, la + Math.PI / 2); c.fill(); }
        c.fillStyle = '#fff0b3'; ell(c, 0, -22, 7, 7); c.fill();
        c.fillStyle = '#ffd6e6'; ell(c, 0, -26, 5, 9); c.fill();
        break;
      }
      case 'hanok': {
        shadow(c, 0, 8, 70, 16);
        c.fillStyle = '#f3e6cb'; rr(c, -52, -40, 104, 46, 4); c.fill();
        c.fillStyle = '#a5673f'; rr(c, -52, -42, 104, 10, 3); c.fill();
        c.fillStyle = '#7a4a2c'; rr(c, -18, -34, 36, 40, 3); c.fill();
        c.fillStyle = 'rgba(255,225,170,0.55)'; rr(c, -14, -30, 28, 18, 2); c.fill();
        for (var hw = -44; hw <= 44; hw += 44) { c.fillStyle = '#c98552'; rr(c, hw - 4, -36, 8, 42, 2); c.fill(); }
        c.fillStyle = '#5b4636'; c.beginPath(); c.moveTo(-78, -36); c.quadraticCurveTo(-50, -46, -34, -76); c.lineTo(34, -76); c.quadraticCurveTo(50, -46, 78, -36); c.quadraticCurveTo(40, -30, 0, -30); c.quadraticCurveTo(-40, -30, -78, -36); c.closePath(); c.fill();
        c.fillStyle = '#7a5f49'; c.beginPath(); c.moveTo(-70, -40); c.quadraticCurveTo(-46, -48, -30, -72); c.lineTo(30, -72); c.quadraticCurveTo(46, -48, 70, -40); c.closePath(); c.fill();
        c.fillStyle = '#e9d8b8'; rr(c, -36, -78, 72, 8, 3); c.fill();
        break;
      }
      case 'pot': {
        shadow(c, 0, 3, 16, 6);
        c.fillStyle = '#9a6238'; Art.ell(c, 0, -14, 14, 15); c.fill();
        c.fillStyle = '#b97a4a'; Art.ell(c, -3, -18, 8, 8); c.fill();
        c.fillStyle = '#74462a'; rr(c, -8, -32, 16, 6, 3); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.4)'; Art.ell(c, -5, -20, 3, 5); c.fill();
        c.strokeStyle = '#e2a23b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-12, -12); c.quadraticCurveTo(0, -8, 12, -12); c.stroke();
        break;
      }
      case 'jar': {
        shadow(c, 0, 4, 30, 10);
        var jc = ['#8a5a3c', '#a06a45', '#6f462f'];
        for (var jj = 0; jj < 3; jj++) {
          var jx = -20 + jj * 20, jh = 40 - jj * 6;
          c.fillStyle = jc[jj]; ell(c, jx, -jh * 0.45, 15, jh * 0.5); c.fill();
          rr(c, jx - 8, -jh - 4, 16, 8, 3); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.28)'; ell(c, jx - 4, -jh * 0.62, 4, jh * 0.2); c.fill();
        }
        break;
      }
      case 'sundial': {
        shadow(c, 0, 4, 24, 8);
        c.fillStyle = '#b9a98a'; rr(c, -16, -14, 32, 18, 4); c.fill();
        c.fillStyle = '#d8c9a8'; ell(c, 0, -30, 34, 12); c.fill();
        c.fillStyle = '#f2e9d2'; ell(c, 0, -32, 28, 9); c.fill();
        c.strokeStyle = '#8a7a5c'; c.lineWidth = 2; ell(c, 0, -32, 18, 6); c.stroke();
        c.fillStyle = '#7a6848'; c.beginPath(); c.moveTo(0, -32); c.lineTo(-12, -58); c.lineTo(6, -34); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,210,90,0.55)'; ell(c, 12, -36, 6, 4); c.fill();
        break;
      }
      case 'pine': {
        shadow(c, 0, 4, 28, 9);
        c.fillStyle = '#7a5638'; rr(c, -6, -34, 12, 38, 4); c.fill();
        c.fillStyle = '#3f7f52'; ell(c, 0, -54, 34, 22); c.fill();
        c.fillStyle = '#5aa46a'; ell(c, -14, -62, 20, 14); c.fill(); ell(c, 16, -50, 18, 12); c.fill();
        c.fillStyle = '#86c98a'; ell(c, 2, -68, 14, 9); c.fill();
        break;
      }
      case 'container': {
        shadow(c, 0, 8, 60, 14);
        c.fillStyle = p0; rr(c, -56, -46, 112, 52, 4); c.fill();
        c.fillStyle = shade(p0, 30); rr(c, -56, -46, 112, 10, 4); c.fill();
        c.strokeStyle = rgba('#000000', 0.18); c.lineWidth = 3;
        for (var cx = -40; cx <= 40; cx += 16) { c.beginPath(); c.moveTo(cx, -44); c.lineTo(cx, 2); c.stroke(); }
        c.fillStyle = '#ffffff'; rr(c, -22, -30, 44, 16, 3); c.fill();
        c.fillStyle = p0; c.font = '700 12px Jua, sans-serif'; c.textAlign = 'center'; c.fillText('구산', 0, -18);
        break;
      }
      case 'lamp': {
        shadow(c, 0, 4, 14, 5);
        c.fillStyle = '#5a6470'; rr(c, -4, -96, 8, 100, 3); c.fill();
        c.fillStyle = '#7f8a98'; rr(c, -16, -98, 32, 10, 5); c.fill();
        c.fillStyle = '#ffe39a'; ell(c, 0, -92, 10, 8); c.fill();
        var lg = c.createRadialGradient(0, -86, 4, 0, -86, 90);
        lg.addColorStop(0, 'rgba(255,220,130,0.42)'); lg.addColorStop(1, 'rgba(255,220,130,0)');
        c.fillStyle = lg; c.beginPath(); c.moveTo(0, -90); c.lineTo(-52, 8); c.lineTo(52, 8); c.closePath(); c.fill();
        break;
      }
      case 'factory': {
        shadow(c, 0, 8, 62, 16);
        c.fillStyle = p1; rr(c, -58, -58, 116, 64, 4); c.fill();
        c.fillStyle = shade(p1, 24); rr(c, -58, -58, 116, 12, 3); c.fill();
        c.fillStyle = '#ffd98a';
        for (var fw = -44; fw <= 30; fw += 22) { rr(c, fw, -38, 14, 16, 2); c.fill(); }
        c.fillStyle = shade(p1, -24); rr(c, 22, -100, 22, 104, 3); c.fill();
        c.fillStyle = '#e8e0d0'; rr(c, 20, -104, 26, 10, 3); c.fill();
        for (var sm = 0; sm < 3; sm++) {
          var sy = -112 - ((t * 14 + sm * 16) % 48);
          c.fillStyle = 'rgba(255,255,255,' + (0.34 - sm * 0.1) + ')';
          ell(c, 33 + Math.sin(t + sm) * 5, sy, 8 + sm * 3, 6 + sm * 2); c.fill();
        }
        break;
      }
      case 'railSign': {
        shadow(c, 0, 4, 14, 5);
        c.fillStyle = '#6a7480'; rr(c, -4, -84, 8, 88, 3); c.fill();
        c.fillStyle = '#3d5468'; rr(c, -26, -108, 52, 30, 6); c.fill();
        c.fillStyle = '#ffdd57'; ell(c, -12, -93, 6, 6); c.fill(); ell(c, 4, -93, 6, 6); c.fill();
        c.fillStyle = '#ffffff'; rr(c, -10, -84, 20, 5, 2); c.fill();
        break;
      }
      case 'glassTower': {
        shadow(c, 0, 8, 42, 12);
        var gg = c.createLinearGradient(-30, 0, 30, 0);
        gg.addColorStop(0, '#9fe7f2'); gg.addColorStop(0.5, '#e9fbff'); gg.addColorStop(1, '#6fcfe0');
        c.fillStyle = gg; rr(c, -30, -98, 60, 104, 8); c.fill();
        c.strokeStyle = 'rgba(47,143,176,0.5)'; c.lineWidth = 2;
        for (var ty = -86; ty < 0; ty += 16) { c.beginPath(); c.moveTo(-28, ty); c.lineTo(28, ty); c.stroke(); }
        c.fillStyle = '#ff9f6e'; rr(c, -34, -108, 68, 12, 5); c.fill();
        c.fillStyle = '#fff7d6'; ell(c, 0, -114, 6, 6); c.fill();
        c.fillStyle = 'rgba(255,240,180,0.35)'; ell(c, 0, -56, 44, 56); c.fill();
        break;
      }
      case 'holoRing': {
        shadow(c, 0, 4, 22, 7);
        c.fillStyle = '#7f9fe0'; rr(c, -6, -26, 12, 30, 3); c.fill();
        c.save(); c.translate(0, -58); c.rotate(t * 0.8);
        c.strokeStyle = 'rgba(111,211,224,0.9)'; c.lineWidth = 5;
        c.beginPath(); c.ellipse(0, 0, 34, 13, 0, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(255,159,110,0.85)'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(0, 0, 22, 8, 1.2, 0, Math.PI * 2); c.stroke();
        c.restore();
        c.fillStyle = 'rgba(255,240,200,0.75)'; ell(c, 0, -58, 6, 6); c.fill();
        break;
      }
      case 'planter': {
        shadow(c, 0, 4, 28, 9);
        c.fillStyle = '#d9c7a8'; rr(c, -24, -18, 48, 22, 5); c.fill();
        c.fillStyle = '#8a6a4a'; rr(c, -5, -54, 10, 40, 3); c.fill();
        c.fillStyle = '#5fb98a'; ell(c, 0, -70, 32, 20); c.fill();
        c.fillStyle = '#8ee0aa'; ell(c, -10, -76, 16, 11); c.fill();
        c.fillStyle = '#ffd166'; ell(c, -14, -80, 3, 3); c.fill(); ell(c, 10, -68, 3, 3); c.fill(); ell(c, 16, -80, 3, 3); c.fill();
        break;
      }
      default: {
        shadow(c, 0, 4, 26, 9);
        c.fillStyle = p0; ell(c, 0, -22, 26, 26); c.fill();
      }
    }
    c.restore();
  }

  /* 송신탑 (시대마다 다른 실루엣, 보스 결계 중심) */
  function drawTower(c, eraId, x, y, t, pal) {
    c.save(); c.translate(x, y);
    shadow(c, 0, 6, 64, 20);
    var glow = 0.5 + Math.sin(t * 2.2) * 0.25;
    if (eraId === 0) {
      c.fillStyle = '#9fb4c0'; rr(c, -40, -40, 80, 46, 8); c.fill();
      c.fillStyle = '#c7d9e2'; rr(c, -26, -80, 52, 44, 8); c.fill();
      c.fillStyle = '#e6f3f8'; c.beginPath(); c.moveTo(-34, -78); c.lineTo(0, -150); c.lineTo(34, -78); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,210,110,' + glow + ')'; ell(c, 0, -96, 12, 16); c.fill();
    } else if (eraId === 1) {
      c.fillStyle = '#c9a25c'; rr(c, -38, -34, 76, 40, 6); c.fill();
      c.fillStyle = '#e2bd72'; rr(c, -22, -76, 44, 46, 6); c.fill();
      c.fillStyle = '#f2d79a'; rr(c, -12, -122, 24, 50, 6); c.fill();
      c.strokeStyle = '#d9b25e'; c.lineWidth = 6; c.beginPath(); c.arc(0, -140, 24, 0, Math.PI * 2); c.stroke();
      c.fillStyle = 'rgba(255,220,120,' + glow + ')'; ell(c, 0, -140, 10, 10); c.fill();
    } else if (eraId === 2) {
      for (var i = 0; i < 4; i++) {
        var w = 60 - i * 11, yy = -34 - i * 34;
        c.fillStyle = i % 2 ? '#e8e2d0' : '#cfd4e4'; rr(c, -w / 2, yy - 8, w, 12, 4); c.fill();
        c.fillStyle = '#5a5fa8'; rr(c, -w / 2 - 8, yy - 14, w + 16, 9, 4); c.fill();
      }
      c.fillStyle = 'rgba(255,180,160,' + glow + ')'; ell(c, 0, -150, 10, 8); c.fill();
      c.fillStyle = '#ffd166'; rr(c, -3, -186, 6, 36, 3); c.fill();
    } else if (eraId === 3) {
      c.fillStyle = '#a5673f'; rr(c, -34, -140, 12, 146, 3); c.fill(); rr(c, 22, -140, 12, 146, 3); c.fill();
      c.fillStyle = '#7a4a2c'; rr(c, -46, -60, 92, 66, 4); c.fill();
      c.fillStyle = '#5b4636'; c.beginPath(); c.moveTo(-64, -140); c.quadraticCurveTo(-40, -150, -28, -178); c.lineTo(28, -178); c.quadraticCurveTo(40, -150, 64, -140); c.closePath(); c.fill();
      c.fillStyle = '#e9d8b8'; rr(c, -30, -182, 60, 8, 3); c.fill();
      c.fillStyle = 'rgba(255,190,110,' + glow + ')'; ell(c, 0, -110, 12, 12); c.fill();
    } else if (eraId === 4) {
      c.strokeStyle = '#8fa3b5'; c.lineWidth = 7;
      c.beginPath(); c.moveTo(-34, 0); c.lineTo(-10, -150); c.lineTo(10, -150); c.lineTo(34, 0); c.stroke();
      c.lineWidth = 4;
      for (var r1 = -118; r1 < -10; r1 += 30) {
        var ww = 14 + (-r1) / 150 * 18;
        c.beginPath(); c.moveTo(-ww, r1); c.lineTo(ww, r1); c.stroke();
      }
      c.beginPath(); c.moveTo(-30, -105); c.lineTo(30, -70); c.stroke();
      c.beginPath(); c.moveTo(30, -105); c.lineTo(-30, -70); c.stroke();
      c.fillStyle = 'rgba(255,180,70,' + glow + ')'; ell(c, 0, -158, 10, 10); c.fill();
    } else {
      c.fillStyle = '#f7f2e2'; c.beginPath(); c.moveTo(-24, 0); c.lineTo(-8, -170); c.lineTo(8, -170); c.lineTo(24, 0); c.closePath(); c.fill();
      c.strokeStyle = '#6fd3e0'; c.lineWidth = 4;
      for (var r2 = 0; r2 < 3; r2++) {
        var rr2 = 26 + r2 * 16 + Math.sin(t * 2 + r2) * 6;
        c.beginPath(); c.ellipse(0, -60 - r2 * 40, rr2, 8, 0, 0, Math.PI * 2); c.stroke();
      }
      c.fillStyle = 'rgba(255,170,100,' + glow + ')'; ell(c, 0, -176, 12, 12); c.fill();
      c.fillStyle = 'rgba(255,230,150,0.35)'; ell(c, 0, -176, 34, 34); c.fill();
    }
    c.restore();
  }

  /* 전설 제단 */
  function drawAltar(c, a, t) {
    var active = !a.done, pulse = 0.5 + Math.sin(t * 3 + a.x) * 0.5;
    c.save(); c.translate(a.x, a.y);
    if (a.done) {
      // 완료된 제단: 은은한 꺼진 돌
      c.fillStyle = 'rgba(40,50,70,0.12)'; ell(c, 0, 4, 34, 10); c.fill();
      c.fillStyle = '#b8b2a2'; rr(c, -24, -26, 48, 30, 5); c.fill();
      c.fillStyle = '#d6cfbc'; rr(c, -16, -42, 32, 22, 5); c.fill();
      c.restore(); return;
    }
    // 빛기둥
    var gh = 190;
    var lg = c.createLinearGradient(0, -gh, 0, 0);
    lg.addColorStop(0, 'rgba(255,220,120,0)');
    lg.addColorStop(0.5, 'rgba(255,210,110,0.32)');
    lg.addColorStop(1, 'rgba(255,230,140,0.55)');
    c.fillStyle = lg; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-12, -gh); c.lineTo(12, -gh); c.lineTo(26, 0); c.closePath(); c.fill();
    // 룬 링
    c.strokeStyle = 'rgba(255,200,80,' + (0.45 + pulse * 0.5) + ')'; c.lineWidth = 4;
    c.setLineDash([10, 8]); c.save(); c.rotate(t * 0.7); c.beginPath(); c.arc(0, -4, 48, 0, Math.PI * 2); c.stroke(); c.restore();
    c.setLineDash([]);
    c.fillStyle = 'rgba(40,50,70,0.18)'; ell(c, 0, 4, 32, 10); c.fill();
    c.fillStyle = '#c6bda8'; rr(c, -24, -26, 48, 30, 5); c.fill();
    c.fillStyle = '#e6dcc2'; rr(c, -16, -42, 32, 22, 5); c.fill();
    c.fillStyle = 'rgba(255,210,90,' + (0.6 + pulse * 0.4) + ')'; ell(c, 0, -46, 10, 7 + pulse * 3); c.fill();
    // 떠도는 조각
    for (var i = 0; i < 4; i++) {
      var an = t * 1.3 + i * 1.57, rr2 = 34 + i * 4;
      c.fillStyle = 'rgba(255,230,150,0.8)';
      ell(c, Math.cos(an) * rr2, -40 - i * 12 + Math.sin(t * 2 + i) * 5, 4, 4); c.fill();
    }
    c.restore();
  }

  /* =========================================================== 주인공 */
  function drawPlayer(c, p, t) {
    var x = p.x, y = p.y, f = p.face;
    shadow(c, x, y + 2, 16, 7);
    c.save(); c.translate(x, y);
    var bob = Math.sin(t * 12) * (p.moving ? 2.2 : 0.8);
    var tilt = Math.sin(t * 12) * (p.moving ? 0.08 : 0);
    // 스카프 꼬리
    c.strokeStyle = '#e8684a'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-Math.cos(f) * 4 - Math.sin(f) * 4, -24); c.quadraticCurveTo(-Math.cos(f) * 20 + Math.sin(t * 8) * 4, -26 + Math.sin(t * 7) * 3, -Math.cos(f) * 28, -18 + Math.sin(t * 9) * 5); c.stroke();
    c.save(); c.rotate(tilt * 0.4);
    // 망토 (겨자색)
    c.fillStyle = '#e2a23b';
    c.beginPath(); c.moveTo(-12, -22); c.quadraticCurveTo(-20, -2 + bob, -10, 2); c.lineTo(10, 2); c.quadraticCurveTo(20, -2 + bob, 12, -22); c.closePath(); c.fill();
    c.fillStyle = '#c9872b'; c.beginPath(); c.moveTo(-12, -22); c.quadraticCurveTo(-18, -8, -10, 2); c.lineTo(-2, 2); c.quadraticCurveTo(-8, -10, -4, -22); c.closePath(); c.fill();
    // 다리
    c.fillStyle = '#4a5568';
    var step = p.moving ? Math.sin(t * 14) * 4 : 0;
    rr(c, -8 + step, -4, 7, 9, 3); c.fill(); rr(c, 1 - step, -4, 7, 9, 3); c.fill();
    // 팔 + 황동 수신기 (앞쪽)
    var hx = Math.cos(f) * 15, hy = Math.sin(f) * 15 - 16;
    c.strokeStyle = '#e2a23b'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(Math.cos(f) * 5, -18); c.lineTo(hx, hy); c.stroke();
    c.fillStyle = '#b8862b'; rr(c, hx - 7, hy - 10, 14, 16, 3); c.fill();
    c.fillStyle = '#ffe08a'; rr(c, hx - 4, hy - 7, 8, 5, 2); c.fill();
    c.strokeStyle = '#8a6420'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx + 5, hy - 10); c.lineTo(hx + 7, hy - 22); c.stroke();
    // 머리
    c.fillStyle = '#ffd9b8'; ell(c, 0, -30 + bob * 0.4, 12, 12); c.fill();
    c.fillStyle = '#3d2b24';
    c.beginPath(); c.arc(0, -33 + bob * 0.4, 12.5, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(0, -36, -12.5, -33); c.fill();
    // 눈 (바라보는 방향)
    var ex = Math.cos(f) * 4.5, ey = Math.sin(f) * 2.5;
    c.fillStyle = '#2b1e18'; ell(c, ex - 4, -29 + ey, 2.2, 2.8); c.fill(); ell(c, ex + 4, -29 + ey, 2.2, 2.8); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.85)'; ell(c, ex - 4.7, -30 + ey, 0.8, 1); c.fill(); ell(c, ex + 3.3, -30 + ey, 0.8, 1); c.fill();
    // 볼터치
    c.fillStyle = 'rgba(255,130,110,0.35)'; ell(c, ex - 8, -25 + ey, 3, 2); c.fill(); ell(c, ex + 8, -25 + ey, 3, 2); c.fill();
    c.restore();
    c.restore();
  }

  /* =========================================================== 몬스터 14종 */
  function drawMob(c, e, t) {
    var x = e.x, y = e.y, r = e.r, k = e.kind, fl = e.hitT > 0;
    shadow(c, x, y + 2, r * 0.95, r * 0.42);
    c.save(); c.translate(x, y);
    var bob = Math.sin(t * 6 + e.seed * 9) * 2;
    var fdir = Math.cos(e.face || 0) >= 0 ? 1 : -1;
    if (e.stunT > 0) { c.rotate(Math.sin(t * 30) * 0.04); }
    c.scale(fdir, 1);
    var base = e.color || '#8fa3b5', dark = shade(base, -46), light = shade(base, 40);
    switch (k) {
      case 'wolf':
      case 'glitchwolf': {
        c.fillStyle = base; ell(c, 0, -r * 0.9 + bob, r * 1.25, r * 0.78); c.fill();
        c.fillStyle = dark; ell(c, -r * 0.6, -r * 1.35 + bob, r * 0.55, r * 0.5); c.fill();
        // 꼬리
        c.strokeStyle = base; c.lineWidth = r * 0.36; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-r * 1.1, -r * 0.8 + bob); c.quadraticCurveTo(-r * 1.8, -r * 1.2, -r * 1.55, -r * 1.7); c.stroke();
        // 머리
        c.fillStyle = light; ell(c, r * 0.95, -r * 1.1 + bob, r * 0.66, r * 0.58); c.fill();
        c.fillStyle = base;
        c.beginPath(); c.moveTo(r * 0.55, -r * 1.5 + bob); c.lineTo(r * 0.62, -r * 2.05 + bob); c.lineTo(r * 0.95, -r * 1.6 + bob); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(r * 1.05, -r * 1.55 + bob); c.lineTo(r * 1.28, -r * 2.05 + bob); c.lineTo(r * 1.45, -r * 1.45 + bob); c.closePath(); c.fill();
        c.fillStyle = k === 'glitchwolf' ? '#7ef9ff' : '#ffd166'; ell(c, r * 1.2, -r * 1.18 + bob, r * 0.14, r * 0.16); c.fill(); ell(c, r * 0.87, -r * 1.18 + bob, r * 0.12, r * 0.14); c.fill();
        c.fillStyle = '#2b1e18'; ell(c, r * 1.5, -r * 0.98 + bob, r * 0.12, r * 0.1); c.fill();
        if (k === 'glitchwolf') { c.fillStyle = 'rgba(126,249,255,0.7)'; rr(c, -r, -r * 1.6 + bob, r * 0.5, 3, 1); c.fill(); rr(c, r * 0.1, -r * 0.3 + bob, r * 0.7, 3, 1); c.fill(); }
        break;
      }
      case 'crow': {
        var flap = Math.sin(t * 16 + e.seed * 5) * 0.7;
        c.fillStyle = dark; ell(c, 0, -r * 1.5 + bob, r * 0.75, r * 0.6); c.fill();
        c.fillStyle = base;
        c.save(); c.translate(-r * 0.3, -r * 1.7 + bob); c.rotate(-0.4 + flap); ell(c, -r * 0.8, 0, r * 1.0, r * 0.42); c.fill(); c.restore();
        c.save(); c.translate(r * 0.2, -r * 1.7 + bob); c.rotate(0.3 - flap); ell(c, r * 0.8, 0, r * 1.0, r * 0.42); c.fill(); c.restore();
        c.fillStyle = light; ell(c, r * 0.55, -r * 1.6 + bob, r * 0.42, r * 0.4); c.fill();
        c.fillStyle = '#ffd166'; c.beginPath(); c.moveTo(r * 0.85, -r * 1.55 + bob); c.lineTo(r * 1.3, -r * 1.45 + bob); c.lineTo(r * 0.85, -r * 1.38 + bob); c.closePath(); c.fill();
        c.fillStyle = '#2b1e18'; ell(c, r * 0.65, -r * 1.68 + bob, r * 0.1, r * 0.12); c.fill();
        break;
      }
      case 'ice': {
        c.fillStyle = 'rgba(160,225,245,0.35)'; ell(c, 0, -r * 1.4 + bob, r * 1.5, r * 1.5); c.fill();
        c.fillStyle = base;
        c.beginPath(); c.moveTo(0, -r * 2.7 + bob); c.lineTo(r * 0.9, -r * 1.3 + bob); c.lineTo(r * 0.5, -r * 0.4 + bob); c.lineTo(-r * 0.5, -r * 0.4 + bob); c.lineTo(-r * 0.9, -r * 1.3 + bob); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(0, -r * 2.6 + bob); c.lineTo(r * 0.35, -r * 1.3 + bob); c.lineTo(0, -r * 0.6 + bob); c.lineTo(-r * 0.2, -r * 1.3 + bob); c.closePath(); c.fill();
        c.fillStyle = '#1f4b70'; ell(c, -r * 0.22, -r * 1.35 + bob, r * 0.12, r * 0.18); c.fill(); ell(c, r * 0.22, -r * 1.35 + bob, r * 0.12, r * 0.18); c.fill();
        break;
      }
      case 'foxfire': {
        var f1 = 1 + Math.sin(t * 11 + e.seed) * 0.18;
        c.fillStyle = 'rgba(255,150,70,0.3)'; ell(c, 0, -r * 1.4 + bob, r * 1.7, r * 1.7); c.fill();
        c.fillStyle = '#ff8a3d'; c.beginPath(); c.moveTo(-r * 0.75, -r * 0.6 + bob); c.quadraticCurveTo(-r * 0.9, -r * 2.2 * f1 + bob, 0, -r * 2.7 * f1 + bob); c.quadraticCurveTo(r * 0.9, -r * 2.2 * f1 + bob, r * 0.75, -r * 0.6 + bob); c.closePath(); c.fill();
        c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(-r * 0.36, -r * 0.6 + bob); c.quadraticCurveTo(-r * 0.4, -r * 1.5 * f1 + bob, 0, -r * 1.9 * f1 + bob); c.quadraticCurveTo(r * 0.4, -r * 1.5 * f1 + bob, r * 0.36, -r * 0.6 + bob); c.closePath(); c.fill();
        c.fillStyle = '#2b1e18'; ell(c, -r * 0.16, -r * 1.15 + bob, r * 0.1, r * 0.14); c.fill(); ell(c, r * 0.16, -r * 1.15 + bob, r * 0.1, r * 0.14); c.fill();
        break;
      }
      case 'bear': {
        c.fillStyle = base; ell(c, 0, -r * 0.95 + bob, r * 1.05, r * 1.0); c.fill();
        c.fillStyle = light; ell(c, 0, -r * 1.1 + bob, r * 0.62, r * 0.6); c.fill();
        c.fillStyle = base; ell(c, -r * 0.55, -r * 1.72 + bob, r * 0.26, r * 0.26); c.fill(); ell(c, r * 0.55, -r * 1.72 + bob, r * 0.26, r * 0.26); c.fill();
        c.fillStyle = '#ffd6a5'; ell(c, 0, -r * 0.92 + bob, r * 0.3, r * 0.24); c.fill();
        c.fillStyle = '#2b1e18'; ell(c, -r * 0.22, -r * 1.22 + bob, r * 0.1, r * 0.12); c.fill(); ell(c, r * 0.22, -r * 1.22 + bob, r * 0.1, r * 0.12); c.fill();
        // 뿔
        c.fillStyle = '#f4e6c8'; c.beginPath(); c.moveTo(-r * 0.3, -r * 1.85 + bob); c.lineTo(-r * 0.45, -r * 2.3 + bob); c.lineTo(-r * 0.05, -r * 1.9 + bob); c.closePath(); c.fill();
        c.fillStyle = '#c9a25c'; rr(c, r * 0.7, -r * 1.4 + bob, r * 0.22, r * 1.1, 4); c.fill();
        break;
      }
      case 'ghost': {
        c.fillStyle = 'rgba(240,240,255,0.92)';
        c.beginPath(); c.moveTo(0, -r * 2.5 + bob); c.quadraticCurveTo(r * 1.2, -r * 2.1 + bob, r * 0.95, -r * 0.5); c.quadraticCurveTo(r * 0.5, -r * 0.9, 0, -r * 0.4); c.quadraticCurveTo(-r * 0.5, -r * 0.9, -r * 0.95, -r * 0.5); c.quadraticCurveTo(-r * 1.2, -r * 2.1 + bob, 0, -r * 2.5 + bob); c.fill();
        c.fillStyle = '#b56bd6'; c.beginPath(); c.arc(0, -r * 1.6 + bob, r * 0.7, Math.PI, 0); c.lineTo(r * 0.7, -r * 1.2 + bob); c.lineTo(-r * 0.7, -r * 1.2 + bob); c.closePath(); c.fill();
        c.fillStyle = '#ff5c6c'; ell(c, -r * 0.25, -r * 1.55 + bob, r * 0.12, r * 0.2); c.fill(); ell(c, r * 0.25, -r * 1.55 + bob, r * 0.12, r * 0.2); c.fill();
        break;
      }
      case 'dokkaebi':
      case 'alley': {
        c.fillStyle = k === 'alley' ? '#7d6a8d' : base; ell(c, 0, -r * 0.95 + bob, r * 0.95, r * 0.95); c.fill();
        c.fillStyle = light; ell(c, 0, -r * 1.35 + bob, r * 0.66, r * 0.6); c.fill();
        c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(-r * 0.4, -r * 1.75 + bob); c.lineTo(-r * 0.62, -r * 2.4 + bob); c.lineTo(-r * 0.1, -r * 1.9 + bob); c.closePath(); c.fill();
        c.fillStyle = '#fff6d6'; c.beginPath(); c.moveTo(r * 0.5, -r * 1.5 + bob); c.lineTo(r * 1.25, -r * 1.8 + bob); c.lineTo(r * 0.72, -r * 1.25 + bob); c.closePath(); c.fill();
        c.fillStyle = '#2b1e18'; ell(c, -r * 0.22, -r * 1.42 + bob, r * 0.11, r * 0.13); c.fill(); ell(c, r * 0.24, -r * 1.42 + bob, r * 0.11, r * 0.13); c.fill();
        c.fillStyle = '#ff6b6b'; rr(c, -r * 0.12, -r * 1.12 + bob, r * 0.32, r * 0.16, 3); c.fill();
        if (k === 'alley') { c.fillStyle = '#e8433f'; rr(c, -r * 0.55, -r * 1.36 + bob, r * 1.1, r * 0.28, 3); c.fill(); }
        else { c.fillStyle = '#c9a25c'; rr(c, r * 0.75, -r * 1.9 + bob, r * 0.22, r * 1.4, 4); c.fill(); }
        break;
      }
      case 'willowisp': {
        var w1 = 1 + Math.sin(t * 8 + e.seed) * 0.15;
        c.fillStyle = 'rgba(130,210,255,0.28)'; ell(c, 0, -r * 1.5 + bob, r * 1.6, r * 1.6); c.fill();
        c.fillStyle = '#9fd8ff'; ell(c, 0, -r * 1.5 + bob, r * 0.72 * w1, r * 0.8 * w1); c.fill();
        c.fillStyle = '#ffffff'; ell(c, 0, -r * 1.5 + bob, r * 0.36 * w1, r * 0.42 * w1); c.fill();
        c.strokeStyle = 'rgba(160,220,255,0.8)'; c.lineWidth = 3; c.lineCap = 'round';
        for (var q = 0; q < 3; q++) { c.beginPath(); c.moveTo((q - 1) * r * 0.5, -r * 0.8 + bob); c.quadraticCurveTo((q - 1) * r * 0.9 + Math.sin(t * 5 + q) * 4, -r * 0.2, (q - 1) * r * 0.5, 0); c.stroke(); }
        c.fillStyle = '#1f4b70'; ell(c, -r * 0.2, -r * 1.55 + bob, r * 0.1, r * 0.14); c.fill(); ell(c, r * 0.2, -r * 1.55 + bob, r * 0.1, r * 0.14); c.fill();
        break;
      }
      case 'ink': {
        var ib = Math.sin(t * 5 + e.seed) * 3;
        c.fillStyle = 'rgba(60,50,80,0.3)'; ell(c, 0, -r * 1.2 + bob, r * 1.4, r * 1.3); c.fill();
        c.fillStyle = '#3a3344';
        c.beginPath(); c.moveTo(-r, -r * 0.3); c.quadraticCurveTo(-r * 1.3, -r * 2.1 + ib, 0, -r * 2.4 + ib); c.quadraticCurveTo(r * 1.3, -r * 2.1 - ib, r, -r * 0.3); c.quadraticCurveTo(r * 0.5, -r * 0.7, 0, -r * 0.2); c.quadraticCurveTo(-r * 0.5, -r * 0.7, -r, -r * 0.3); c.fill();
        c.fillStyle = '#ff8a3d'; ell(c, -r * 0.28, -r * 1.45 + bob, r * 0.14, r * 0.2); c.fill(); ell(c, r * 0.28, -r * 1.45 + bob, r * 0.14, r * 0.2); c.fill();
        c.fillStyle = 'rgba(255,138,61,0.6)'; ell(c, 0, -r * 1.0 + bob, r * 0.3, r * 0.12); c.fill();
        break;
      }
      case 'statue': {
        c.fillStyle = base; rr(c, -r * 0.9, -r * 1.6 + bob * 0.4, r * 1.8, r * 1.6, r * 0.25); c.fill();
        c.fillStyle = light; rr(c, -r * 0.66, -r * 2.25 + bob * 0.4, r * 1.32, r * 0.9, r * 0.25); c.fill();
        c.fillStyle = dark; rr(c, -r * 0.56, -r * 2.6 + bob * 0.4, r * 1.12, r * 0.3, 4); c.fill();
        c.fillStyle = '#ff8a3d'; c.beginPath(); c.moveTo(-r * 0.2, -r * 2.6 + bob * 0.4); c.lineTo(0, -r * 3.2 + bob * 0.4); c.lineTo(r * 0.2, -r * 2.6 + bob * 0.4); c.closePath(); c.fill();
        c.fillStyle = '#2b1e18'; ell(c, -r * 0.24, -r * 1.7 + bob * 0.4, r * 0.12, r * 0.14); c.fill(); ell(c, r * 0.24, -r * 1.7 + bob * 0.4, r * 0.12, r * 0.14); c.fill();
        break;
      }
      case 'robot': {
        c.fillStyle = base; rr(c, -r * 0.9, -r * 1.75 + bob, r * 1.8, r * 1.5, 5); c.fill();
        c.fillStyle = light; rr(c, -r * 0.7, -r * 2.35 + bob, r * 1.4, r * 0.7, 5); c.fill();
        c.fillStyle = '#3d5468'; rr(c, -r * 0.9, -r * 1.3 + bob, r * 1.8, r * 0.2, 3); c.fill();
        c.fillStyle = '#ffdd57'; ell(c, -r * 0.28, -r * 2.05 + bob, r * 0.16, r * 0.16); c.fill(); ell(c, r * 0.28, -r * 2.05 + bob, r * 0.16, r * 0.16); c.fill();
        c.strokeStyle = dark; c.lineWidth = 3; c.beginPath(); c.moveTo(r * 0.3, -r * 2.4 + bob); c.lineTo(r * 0.5, -r * 2.9 + bob); c.stroke();
        c.fillStyle = '#ff9f43'; ell(c, r * 0.5, -r * 2.95 + bob, r * 0.14, r * 0.14); c.fill();
        break;
      }
      case 'noise': {
        c.fillStyle = base; rr(c, -r * 0.9, -r * 2.1 + bob, r * 1.8, r * 1.9, 4); c.fill();
        for (var nb = 0; nb < 5; nb++) {
          var nx = -r * 0.8 + ((Math.sin(t * 7 + nb * 2 + e.seed * 5) * 0.5 + 0.5) * r * 1.3);
          var ny = -r * 2.0 + ((Math.cos(t * 5 + nb * 3) * 0.5 + 0.5) * r * 1.3);
          c.fillStyle = nb % 2 ? 'rgba(255,255,255,0.85)' : 'rgba(255,122,89,0.85)';
          c.fillRect(nx, ny + bob, r * 0.3, r * 0.16);
        }
        c.fillStyle = '#ff4d4d'; rr(c, -r * 0.5, -r * 1.55 + bob, r * 1.0, r * 0.22, 3); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.5)'; rr(c, -r * 1.1, -r * 1.0 + bob, r * 0.3, r * 0.12, 2); c.fill();
        break;
      }
      case 'golem': {
        c.fillStyle = base; rr(c, -r * 0.95, -r * 1.7 + bob * 0.5, r * 1.9, r * 1.7, r * 0.25); c.fill();
        c.fillStyle = light; rr(c, -r * 0.6, -r * 2.35 + bob * 0.5, r * 1.2, r * 0.8, r * 0.2); c.fill();
        c.fillStyle = '#2f8fb0'; rr(c, -r * 0.42, -r * 1.55 + bob * 0.5, r * 0.84, r * 0.16, 2); c.fill(); rr(c, -r * 0.42, -r * 1.25 + bob * 0.5, r * 0.84, r * 0.16, 2); c.fill();
        c.fillStyle = '#ff7a59'; ell(c, 0, -r * 1.98 + bob * 0.5, r * 0.2, r * 0.2); c.fill();
        c.fillStyle = 'rgba(111,211,224,0.6)'; rr(c, -r * 1.2, -r * 1.4 + bob * 0.5, r * 0.34, r * 0.9, 4); c.fill(); rr(c, r * 0.86, -r * 1.4 + bob * 0.5, r * 0.34, r * 0.9, 4); c.fill();
        break;
      }
      default: {
        c.fillStyle = base; ell(c, 0, -r, r, r); c.fill();
      }
    }
    c.restore();
    if (fl) {
      c.save(); c.globalAlpha = 0.75; c.fillStyle = '#ffffff';
      ell(c, x, y - r, r * 1.05, r * 1.05); c.fill(); c.restore();
    }
  }

  /* =========================================================== 보스 6종 */
  function drawBoss(c, b, t) {
    var x = b.x, y = b.y, r = b.r, k = b.kind;
    shadow(c, x, y + 4, r * 1.5, r * 0.55);
    c.save(); c.translate(x, y);
    var bob = Math.sin(t * 3) * 4;
    var tele = b.state === 'tele' ? 1 : 0;
    var faceL = (b.face || 0) < 0 ? -1 : 1;
    c.scale(faceL, 1);
    if (tele) { c.translate(Math.sin(t * 70) * 1.8, 0); }
    var col = b.color || {};
    var body = col.body || '#ddd', stripe = col.stripe || '#556', accent = col.accent || '#ffb347';

    if (k === 'tiger') {
      // 서리 범 — 빙하 호랑이
      c.fillStyle = 'rgba(160,220,250,0.22)'; ell(c, 0, -r * 0.8 + bob, r * 2.1, r * 1.4); c.fill();
      // 몸통
      c.fillStyle = body; ell(c, -r * 0.25, -r * 0.9 + bob, r * 1.55, r * 0.92); c.fill();
      // 등 줄무늬
      c.strokeStyle = stripe; c.lineWidth = r * 0.16; c.lineCap = 'round';
      for (var i = 0; i < 4; i++) {
        c.beginPath(); c.moveTo(-r * 1.2 + i * r * 0.42, -r * 1.6 + bob); c.quadraticCurveTo(-r * 1.05 + i * r * 0.42, -r * 1.1 + bob, -r * 1.25 + i * r * 0.42, -r * 0.7 + bob); c.stroke();
      }
      // 꼬리
      c.strokeStyle = body; c.lineWidth = r * 0.3;
      c.beginPath(); c.moveTo(-r * 1.6, -r * 0.8 + bob); c.quadraticCurveTo(-r * 2.4, -r * 1.2 + bob, -r * 2.1, -r * 1.9 + bob + Math.sin(t * 5) * 8); c.stroke();
      c.strokeStyle = stripe; c.lineWidth = r * 0.16;
      c.beginPath(); c.moveTo(-r * 2.2, -r * 1.4 + bob); c.lineTo(-r * 2.15, -r * 1.55 + bob); c.stroke();
      // 다리
      c.fillStyle = body; rr(c, -r * 0.9, -r * 0.5 + bob, r * 0.42, r * 0.55, 6); c.fill(); rr(c, r * 0.35, -r * 0.5 + bob, r * 0.42, r * 0.55, 6); c.fill();
      // 머리
      c.fillStyle = body; ell(c, r * 0.95, -r * 1.25 + bob * 0.5, r * 0.92, r * 0.82); c.fill();
      // 귀
      c.fillStyle = body; c.beginPath(); c.moveTo(r * 0.45, -r * 1.75 + bob * 0.5); c.lineTo(r * 0.55, -r * 2.45 + bob * 0.5); c.lineTo(r * 0.95, -r * 1.9 + bob * 0.5); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(r * 1.1, -r * 1.85 + bob * 0.5); c.lineTo(r * 1.38, -r * 2.45 + bob * 0.5); c.lineTo(r * 1.66, -r * 1.7 + bob * 0.5); c.closePath(); c.fill();
      c.fillStyle = stripe; c.beginPath(); c.moveTo(r * 0.58, -r * 1.95 + bob * 0.5); c.lineTo(r * 0.64, -r * 2.28 + bob * 0.5); c.lineTo(r * 0.82, -r * 2.0 + bob * 0.5); c.closePath(); c.fill();
      // 이마 줄무늬
      c.strokeStyle = stripe; c.lineWidth = r * 0.12;
      c.beginPath(); c.moveTo(r * 0.7, -r * 1.7 + bob * 0.5); c.lineTo(r * 0.85, -r * 1.45 + bob * 0.5); c.stroke();
      c.beginPath(); c.moveTo(r * 1.05, -r * 1.72 + bob * 0.5); c.lineTo(r * 1.18, -r * 1.5 + bob * 0.5); c.stroke();
      // 주둥이
      c.fillStyle = '#fff'; ell(c, r * 1.38, -r * 1.0 + bob * 0.5, r * 0.4, r * 0.3); c.fill();
      // 입/송곳니
      c.fillStyle = '#7a3040'; ell(c, r * 1.32, -r * 0.86 + bob * 0.5, r * 0.24, r * 0.14); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(r * 1.18, -r * 0.86 + bob * 0.5); c.lineTo(r * 1.24, -r * 0.65 + bob * 0.5); c.lineTo(r * 1.3, -r * 0.86 + bob * 0.5); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(r * 1.4, -r * 0.86 + bob * 0.5); c.lineTo(r * 1.46, -r * 0.65 + bob * 0.5); c.lineTo(r * 1.52, -r * 0.86 + bob * 0.5); c.closePath(); c.fill();
      // 눈
      var eg = 0.7 + Math.sin(t * 6) * 0.3;
      c.fillStyle = 'rgba(255,200,80,' + (0.3 * eg) + ')'; ell(c, r * 1.12, -r * 1.35 + bob * 0.5, r * 0.3, r * 0.22); c.fill(); ell(c, r * 0.72, -r * 1.35 + bob * 0.5, r * 0.26, r * 0.2); c.fill();
      c.fillStyle = '#ffb347'; ell(c, r * 1.12, -r * 1.35 + bob * 0.5, r * 0.14, r * 0.15); c.fill(); ell(c, r * 0.72, -r * 1.35 + bob * 0.5, r * 0.12, r * 0.14); c.fill();
      c.fillStyle = '#2b1e18'; ell(c, r * 1.15, -r * 1.35 + bob * 0.5, r * 0.05, r * 0.12); c.fill(); ell(c, r * 0.74, -r * 1.35 + bob * 0.5, r * 0.05, r * 0.11); c.fill();
      // 서리 김
      for (var s2 = 0; s2 < 3; s2++) { c.fillStyle = 'rgba(200,240,255,' + (0.35 - s2 * 0.1) + ')'; ell(c, r * (1.6 + s2 * 0.3), -r * (0.8 + (s2 % 2) * 0.4) + bob + Math.sin(t * 4 + s2) * 6, r * 0.28, r * 0.2); c.fill(); }
    } else if (k === 'fox') {
      // 구미호 — 아홉 꼬리
      var tails = 9;
      for (var i = 0; i < tails; i++) {
        var ang = -Math.PI * 0.92 + (i / (tails - 1)) * Math.PI * 0.84 + Math.sin(t * 2 + i * 0.6) * 0.12;
        var len = r * (2.15 + (i % 2) * 0.25);
        c.save(); c.translate(-r * 0.2, -r * 0.9 + bob);
        c.rotate(ang + Math.PI / 2);
        var tg = c.createLinearGradient(0, 0, 0, -len);
        tg.addColorStop(0, '#ff8a4c'); tg.addColorStop(0.72, '#ffb347'); tg.addColorStop(1, '#fff3d6');
        c.fillStyle = tg;
        c.beginPath(); c.moveTo(-r * 0.3, 0); c.quadraticCurveTo(-r * 0.6, -len * 0.55, 0, -len); c.quadraticCurveTo(r * 0.6, -len * 0.55, r * 0.3, 0); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,240,200,0.85)'; ell(c, 0, -len + r * 0.2, r * 0.2, r * 0.28); c.fill();
        c.restore();
      }
      // 몸통
      c.fillStyle = body; ell(c, 0, -r * 0.85 + bob, r * 0.9, r * 0.95); c.fill();
      c.fillStyle = '#fff1d6'; ell(c, 0.1 * r, -r * 0.75 + bob, r * 0.5, r * 0.62); c.fill();
      // 머리
      c.fillStyle = body; ell(c, r * 0.15, -r * 1.85 + bob, r * 0.72, r * 0.64); c.fill();
      // 귀
      c.fillStyle = body; c.beginPath(); c.moveTo(-r * 0.3, -r * 2.25 + bob); c.lineTo(-r * 0.42, -r * 3.05 + bob); c.lineTo(r * 0.08, -r * 2.42 + bob); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(r * 0.45, -r * 2.3 + bob); c.lineTo(r * 0.78, -r * 3.05 + bob); c.lineTo(r * 0.78, -r * 2.2 + bob); c.closePath(); c.fill();
      c.fillStyle = '#ff7a59'; c.beginPath(); c.moveTo(-r * 0.26, -r * 2.35 + bob); c.lineTo(-r * 0.34, -r * 2.82 + bob); c.lineTo(-r * 0.02, -r * 2.46 + bob); c.closePath(); c.fill();
      // 눈 (구미호의 붉은 눈)
      c.fillStyle = 'rgba(255,70,70,0.3)'; ell(c, r * 0.0, -r * 1.95 + bob, r * 0.22, r * 0.16); c.fill(); ell(c, r * 0.42, -r * 1.95 + bob, r * 0.22, r * 0.16); c.fill();
      c.fillStyle = '#ff4d4d'; ell(c, r * 0.02, -r * 1.95 + bob, r * 0.1, r * 0.13); c.fill(); ell(c, r * 0.4, -r * 1.95 + bob, r * 0.1, r * 0.13); c.fill();
      c.fillStyle = '#2b1e18'; ell(c, r * 0.04, -r * 1.95 + bob, r * 0.04, r * 0.11); c.fill(); ell(c, r * 0.42, -r * 1.95 + bob, r * 0.04, r * 0.11); c.fill();
      // 이마 무늬 + 주둥이
      c.fillStyle = '#ff7a59'; c.beginPath(); c.moveTo(r * 0.2, -r * 2.35 + bob); c.lineTo(r * 0.32, -r * 2.55 + bob); c.lineTo(r * 0.44, -r * 2.35 + bob); c.closePath(); c.fill();
      c.fillStyle = '#fff'; ell(c, r * 0.22, -r * 1.55 + bob, r * 0.26, r * 0.2); c.fill();
      c.fillStyle = '#2b1e18'; ell(c, r * 0.32, -r * 1.58 + bob, r * 0.07, r * 0.05); c.fill();
      // 여우불
      for (var f2 = 0; f2 < 4; f2++) {
        var fa = t * 1.4 + f2 * 1.57;
        c.fillStyle = 'rgba(255,170,80,0.8)';
        ell(c, Math.cos(fa) * r * 2.2, -r * 1.4 + Math.sin(fa) * r * 0.8, r * 0.16, r * 0.22); c.fill();
      }
    } else if (k === 'giant') {
      // 역신 — 거인
      c.fillStyle = 'rgba(150,80,200,0.22)'; ell(c, 0, -r * 1.2 + bob, r * 2.3, r * 1.8); c.fill();
      // 다리/하의 연기
      c.fillStyle = shade(body, -40); c.beginPath(); c.moveTo(-r * 0.9, -r * 0.2); c.quadraticCurveTo(-r * 1.2, -r * 1.2, r * 0, -r * 1.1); c.quadraticCurveTo(r * 1.2, -r * 1.2, r * 0.9, -r * 0.2); c.quadraticCurveTo(r * 0.4, -r * 0.5, 0, 0); c.quadraticCurveTo(-r * 0.4, -r * 0.5, -r * 0.9, -r * 0.2); c.fill();
      // 몸통
      c.fillStyle = body; rr(c, -r * 0.95, -r * 1.9 + bob, r * 1.9, r * 1.7, r * 0.4); c.fill();
      // 배 무늬
      c.fillStyle = 'rgba(255,255,255,0.2)'; ell(c, 0, -r * 1.15 + bob, r * 0.5, r * 0.6); c.fill();
      // 어깨/팔
      c.fillStyle = shade(body, -20); ell(c, -r * 1.25, -r * 1.55 + bob, r * 0.5, r * 0.62); c.fill(); ell(c, r * 1.25, -r * 1.55 + bob, r * 0.5, r * 0.62); c.fill();
      c.fillStyle = body; ell(c, -r * 1.32, -r * 1.05 + bob, r * 0.4, r * 0.5); c.fill(); ell(c, r * 1.32, -r * 1.05 + bob, r * 0.4, r * 0.5); c.fill();
      // 머리
      c.fillStyle = light2(body, 24); ell(c, 0, -r * 2.35 + bob, r * 0.7, r * 0.66); c.fill();
      // 뿔
      c.fillStyle = accent; c.beginPath(); c.moveTo(-r * 0.5, -r * 2.8 + bob); c.lineTo(-r * 0.78, -r * 3.45 + bob); c.lineTo(-r * 0.18, -r * 2.9 + bob); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(r * 0.5, -r * 2.8 + bob); c.lineTo(r * 0.78, -r * 3.45 + bob); c.lineTo(r * 0.18, -r * 2.9 + bob); c.closePath(); c.fill();
      // 눈
      c.fillStyle = 'rgba(255,70,70,0.35)'; ell(c, -r * 0.28, -r * 2.42 + bob, r * 0.24, r * 0.16); c.fill(); ell(c, r * 0.28, -r * 2.42 + bob, r * 0.24, r * 0.16); c.fill();
      c.fillStyle = '#ff4d4d'; ell(c, -r * 0.28, -r * 2.42 + bob, r * 0.13, r * 0.13); c.fill(); ell(c, r * 0.28, -r * 2.42 + bob, r * 0.13, r * 0.13); c.fill();
      // 입
      c.fillStyle = '#3d1f4a'; rr(c, -r * 0.3, -r * 2.1 + bob, r * 0.6, r * 0.14, 4); c.fill();
      // 역병 깃발
      c.strokeStyle = '#6f3f9a'; c.lineWidth = r * 0.14; c.beginPath(); c.moveTo(-r * 1.3, -r * 1.5 + bob); c.lineTo(-r * 1.6, -r * 2.9 + bob); c.stroke();
      c.fillStyle = accent; c.beginPath(); c.moveTo(-r * 1.6, -r * 2.9 + bob); c.lineTo(-r * 2.1, -r * 2.7 + bob + Math.sin(t * 6) * 6); c.lineTo(-r * 1.58, -r * 2.4 + bob); c.closePath(); c.fill();
    } else if (k === 'haetae') {
      // 타락한 해태
      c.fillStyle = 'rgba(255,110,50,0.22)'; ell(c, 0, -r * 1.1 + bob, r * 2.0, r * 1.5); c.fill();
      // 몸통
      c.fillStyle = body; ell(c, -r * 0.2, -r * 0.95 + bob, r * 1.45, r * 0.95); c.fill();
      // 갈기
      for (var m = 0; m < 7; m++) {
        var ma = Math.PI * 0.9 + m * 0.32;
        c.fillStyle = m % 2 ? stripe : '#5b4a6b';
        ell(c, r * 0.55 + Math.cos(ma) * r * 0.8, -r * 1.6 + Math.sin(ma) * r * 0.62 + bob * 0.5, r * 0.34, r * 0.26, ma); c.fill();
      }
      // 다리
      c.fillStyle = shade(body, -20); rr(c, -r * 1.1, -r * 0.5 + bob, r * 0.48, r * 0.55, 8); c.fill(); rr(c, r * 0.3, -r * 0.5 + bob, r * 0.48, r * 0.55, 8); c.fill();
      // 머리
      c.fillStyle = light2(body, 18); ell(c, r * 0.95, -r * 1.3 + bob * 0.6, r * 0.82, r * 0.74); c.fill();
      // 뿔
      c.fillStyle = '#d9b06a'; c.beginPath(); c.moveTo(r * 0.78, -r * 1.95 + bob * 0.6); c.lineTo(r * 0.95, -r * 2.65 + bob * 0.6); c.lineTo(r * 1.14, -r * 1.9 + bob * 0.6); c.closePath(); c.fill();
      // 눈
      c.fillStyle = 'rgba(255,90,60,0.35)'; ell(c, r * 1.15, -r * 1.45 + bob * 0.6, r * 0.2, r * 0.16); c.fill();
      c.fillStyle = '#ff5c3d'; ell(c, r * 1.15, -r * 1.45 + bob * 0.6, r * 0.11, r * 0.12); c.fill();
      c.fillStyle = '#2b1e18'; ell(c, r * 1.18, -r * 1.45 + bob * 0.6, r * 0.04, r * 0.1); c.fill();
      // 먹빛 화염 입
      c.fillStyle = '#3a3344'; ell(c, r * 1.45, -r * 1.05 + bob * 0.6, r * 0.34, r * 0.24); c.fill();
      var hf = 1 + Math.sin(t * 10) * 0.2;
      c.fillStyle = '#3a3344'; c.beginPath(); c.moveTo(r * 1.5, -r * 1.05 + bob * 0.6); c.quadraticCurveTo(r * 2.2, -r * 1.5 * hf + bob, r * 2.55, -r * 0.95 + bob); c.quadraticCurveTo(r * 2.0, -r * 0.7 + bob, r * 1.5, -r * 0.9 + bob * 0.6); c.closePath(); c.fill();
      c.fillStyle = '#ff8a3d'; c.beginPath(); c.moveTo(r * 1.6, -r * 1.0 + bob * 0.6); c.quadraticCurveTo(r * 2.0, -r * 1.3 * hf + bob, r * 2.3, -r * 0.95 + bob); c.quadraticCurveTo(r * 1.95, -r * 0.82 + bob, r * 1.6, -r * 0.94 + bob * 0.6); c.closePath(); c.fill();
      // 꼬리
      c.strokeStyle = stripe; c.lineWidth = r * 0.28; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-r * 1.55, -r * 1.0 + bob); c.quadraticCurveTo(-r * 2.3, -r * 1.6 + bob, -r * 1.9, -r * 2.2 + bob + Math.sin(t * 5) * 8); c.stroke();
      c.fillStyle = '#3a3344'; ell(c, -r * 1.9, -r * 2.25 + bob, r * 0.24, r * 0.24); c.fill();
    } else if (k === 'imoogi') {
      // 강철 이무기 — 철교 비히모스
      // 감긴 몸통 (사인 곡선)
      for (var s = 8; s >= 0; s--) {
        var sx = -r * 1.8 + s * r * 0.52, sy = -r * 0.58 - Math.sin(s * 0.9 + t * 2.2) * r * 0.34 + bob * 0.4;
        var rad = r * (0.56 - s * 0.03);
        c.fillStyle = s % 2 ? body : shade(body, -22);
        ell(c, sx, sy, rad, rad); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.25)'; ell(c, sx - rad * 0.25, sy - rad * 0.3, rad * 0.35, rad * 0.25); c.fill();
        c.fillStyle = accent; ell(c, sx + rad * 0.15, sy + rad * 0.45, rad * 0.24, rad * 0.18); c.fill();
      }
      // 머리
      c.fillStyle = body; ell(c, r * 0.95, -r * 1.35 + bob * 0.5, r * 0.95, r * 0.68); c.fill();
      c.fillStyle = shade(body, 30); ell(c, r * 1.3, -r * 1.45 + bob * 0.5, r * 0.62, r * 0.42); c.fill();
      // 입 아귀
      c.fillStyle = '#2c3d4e'; c.beginPath(); c.moveTo(r * 1.05, -r * 1.12 + bob * 0.5); c.lineTo(r * 2.05, -r * 1.05 + bob * 0.5); c.lineTo(r * 1.15, -r * 0.95 + bob * 0.5); c.closePath(); c.fill();
      c.fillStyle = '#ffdd57'; ell(c, r * 1.33, -r * 1.42 + bob * 0.5, r * 0.16, r * 0.16); c.fill();
      c.fillStyle = '#2b1e18'; ell(c, r * 1.36, -r * 1.42 + bob * 0.5, r * 0.05, r * 0.13); c.fill();
      // 뿔 + 수염
      c.fillStyle = accent; c.beginPath(); c.moveTo(r * 0.9, -r * 1.9 + bob * 0.5); c.lineTo(r * 0.6, -r * 2.65 + bob * 0.5); c.lineTo(r * 1.12, -r * 1.98 + bob * 0.5); c.closePath(); c.fill();
      c.strokeStyle = '#ffb347'; c.lineWidth = r * 0.1; c.lineCap = 'round';
      c.beginPath(); c.moveTo(r * 1.75, -r * 1.15 + bob * 0.5); c.quadraticCurveTo(r * 2.3, -r * 1.0, r * 2.35 + Math.sin(t * 5) * 8, -r * 1.45 + bob * 0.5); c.stroke();
      // 전기 스파크
      for (var sp = 0; sp < 3; sp++) {
        var sa = t * 3 + sp * 2.1;
        c.fillStyle = 'rgba(255,221,87,0.85)'; ell(c, r * 0.4 + Math.cos(sa) * r * 1.5, -r * 1.1 + Math.sin(sa) * r * 0.6 + bob, r * 0.1, r * 0.1); c.fill();
      }
    } else if (k === 'noise') {
      // 침묵의 노이즈 — 0.0 MHz
      var ph2 = b.phase >= 2;
      // 바깥 정적 고리
      for (var q = 0; q < 3; q++) {
        c.strokeStyle = q % 2 ? 'rgba(255,255,255,' + (0.5 - q * 0.12) + ')' : 'rgba(255,122,89,' + (0.55 - q * 0.12) + ')';
        c.lineWidth = r * 0.12;
        c.beginPath(); c.arc(0, -r * 1.25 + bob, r * (1.35 + q * 0.34) + Math.sin(t * 4 + q) * 4, t * (q % 2 ? -1 : 1), t * (q % 2 ? -1 : 1) + Math.PI * 1.4); c.stroke();
      }
      // 코어
      c.fillStyle = '#3b3f52'; ell(c, 0, -r * 1.25 + bob, r * 1.02, r * 1.02); c.fill();
      c.fillStyle = ph2 ? '#ff5c6c' : '#f2f2f2'; ell(c, 0, -r * 1.25 + bob, r * 0.62, r * 0.62); c.fill();
      c.fillStyle = '#3b3f52'; ell(c, 0, -r * 1.25 + bob, r * 0.34, r * 0.34); c.fill();
      // 눈 슬릿
      c.fillStyle = '#ff4d4d'; rr(c, -r * 0.5, -r * 1.32 + bob, r * 1.0, r * 0.2, r * 0.1); c.fill();
      c.fillStyle = '#fff'; rr(c, -r * 0.3, -r * 1.28 + bob, r * 0.2, r * 0.06, 2); c.fill();
      // 글리치 블록
      for (var gb = 0; gb < 9; gb++) {
        var ga = t * 2 + gb * 0.7, gr = r * (1.1 + (gb % 3) * 0.35);
        c.fillStyle = gb % 3 === 0 ? 'rgba(255,122,89,0.9)' : 'rgba(255,255,255,0.9)';
        c.fillRect(Math.cos(ga) * gr - r * 0.1, -r * 1.25 + Math.sin(ga) * gr * 0.7 + bob, r * (0.2 + (gb % 2) * 0.12), r * 0.1);
      }
      if (ph2) { c.fillStyle = 'rgba(255,90,110,0.2)'; ell(c, 0, -r * 1.25 + bob, r * 2.5, r * 2.3); c.fill(); }
    }
    c.restore();
    // 피격 플래시
    if (b.hitT > 0) {
      c.save(); c.globalAlpha = Math.min(0.7, b.hitT * 5); c.fillStyle = '#ffffff';
      ell(c, x, y - r * 1.1, r * 1.7, r * 1.5); c.fill(); c.restore();
    }
  }
  function light2(hex, amt) { return shade(hex, amt); }

  return {
    rngFrom: rngFrom, buildTerrain: buildTerrain, drawProp: drawProp, drawTower: drawTower, drawAltar: drawAltar,
    drawPlayer: drawPlayer, drawMob: drawMob, drawBoss: drawBoss, shadow: shadow, rr: rr, ell: ell, shade: shade, rgba: rgba
  };
})();
