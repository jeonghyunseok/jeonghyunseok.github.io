/* 만년의 문 — 픽셀 렌더 (논리 픽셀 버퍼 · 지형 · 소품 · 캐릭터 · 탄막 · 이펙트 · 분위기 파티클) */
'use strict';

var RPS = Art.PS;
function WX(v) { return Math.round(v * RPS); }

/* ------------------------------------------------ 분위기 파티클 */
function initAmbient(eraIdx) {
  G.ambient = [];
  var kind = ERAS[eraIdx].theme.ambient;
  for (var i = 0; i < 54; i++) G.ambient.push(newAmbient(kind, true));
}
function newAmbient(kind, initial) {
  var cam = G.camera, vw = G.vw / cam.zoom, vh = G.vh / cam.zoom;
  var x = cam.x + rand(-40, vw + 40), y = cam.y + rand(-40, vh + 40);
  if (!initial) {
    if (kind === 'snow' || kind === 'petal' || kind === 'ginkgo') { y = cam.y - 20; x = cam.x + rand(0, vw); }
    else if (kind === 'ember' || kind === 'gold') { y = cam.y + vh + 20; x = cam.x + rand(0, vw); }
  }
  var a = { kind: kind, x: x, y: y, size: rand(1.6, 3.4), ph: rand(0, 6.28), rot: rand(0, 6.28), vr: rand(-2, 2), alpha: rand(0.5, 0.95) };
  switch (kind) {
    case 'snow': a.vx = rand(-14, 14); a.vy = rand(34, 78); break;
    case 'petal': a.vx = rand(18, 46); a.vy = rand(16, 36); a.size = rand(2.2, 3.8); break;
    case 'firefly': a.vx = rand(-18, 18); a.vy = rand(-14, 14); a.size = rand(1.6, 2.8); break;
    case 'ginkgo': a.vx = rand(14, 40); a.vy = rand(26, 52); a.size = rand(2.4, 4.0); break;
    case 'ember': a.vx = rand(-16, 16); a.vy = rand(-60, -26); a.size = rand(1.4, 2.8); break;
    case 'gold': a.vx = rand(-12, 12); a.vy = rand(-40, -14); a.size = rand(1.5, 3.0); break;
    default: a.vx = 0; a.vy = 20;
  }
  return a;
}
function updateAmbient(dt) {
  var cam = G.camera, vw = G.vw / cam.zoom, vh = G.vh / cam.zoom;
  var kind = ERAS[G.era].theme.ambient;
  for (var i = 0; i < G.ambient.length; i++) {
    var a = G.ambient[i];
    a.ph += dt;
    a.x += (a.vx + Math.sin(a.ph * 1.7) * 14) * dt;
    a.y += a.vy * dt;
    a.rot += a.vr * dt;
    if (a.x < cam.x - 60 || a.x > cam.x + vw + 60 || a.y < cam.y - 60 || a.y > cam.y + vh + 60) G.ambient[i] = newAmbient(kind, false);
  }
}
function drawAmbient(ctx) {
  for (var i = 0; i < G.ambient.length; i++) {
    var a = G.ambient[i];
    var lx = WX(a.x), ly = WX(a.y), s = Math.max(1, Math.round(a.size));
    ctx.fillStyle = 'rgba(255,255,255,' + a.alpha.toFixed(2) + ')';
    switch (a.kind) {
      case 'snow': ctx.fillStyle = 'rgba(255,255,255,' + (a.alpha * 0.95).toFixed(2) + ')'; ctx.fillRect(lx, ly, s, s); break;
      case 'petal': ctx.fillStyle = 'rgba(255,196,214,' + a.alpha.toFixed(2) + ')'; ctx.fillRect(lx, ly, s + 1, 1); ctx.fillRect(lx + 1, ly + 1, 1, 1); break;
      case 'firefly': {
        var g = 0.55 + Math.sin(a.ph * 5) * 0.45;
        ctx.fillStyle = 'rgba(255,240,140,' + (0.28 * g).toFixed(2) + ')'; ctx.fillRect(lx - 2, ly - 2, 5, 5);
        ctx.fillStyle = 'rgba(255,250,190,' + (0.95 * g).toFixed(2) + ')'; ctx.fillRect(lx, ly, 1, 1);
        break;
      }
      case 'ginkgo': ctx.fillStyle = 'rgba(255,201,60,' + a.alpha.toFixed(2) + ')'; ctx.fillRect(lx, ly, s, 1); ctx.fillRect(lx + 1, ly + 1, s - 1, 1); break;
      case 'ember': ctx.fillStyle = 'rgba(255,170,90,' + a.alpha.toFixed(2) + ')'; ctx.fillRect(lx, ly, s, s); ctx.fillStyle = 'rgba(255,228,160,' + a.alpha.toFixed(2) + ')'; ctx.fillRect(lx, ly, 1, 1); break;
      case 'gold': ctx.fillStyle = 'rgba(255,228,150,' + a.alpha.toFixed(2) + ')'; ctx.fillRect(lx, ly, 1, 1); ctx.fillRect(lx - 1, ly + 1, 3, 1); ctx.fillRect(lx, ly + 2, 1, 1); break;
    }
  }
}

/* ------------------------------------------------ 픽셀 텍스트 */
function setPixFont(ctx, size, bold) { ctx.font = (bold ? '700 ' : '') + Math.max(7, size) + 'px Galmuri11, Pretendard, sans-serif'; }
function pixText(ctx, str, x, y, col, size, align, outline) {
  setPixFont(ctx, size, true);
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'alphabetic';
  if (outline !== false) { ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(24,18,36,0.92)'; ctx.strokeText(str, Math.round(x), Math.round(y)); }
  ctx.fillStyle = col; ctx.fillText(str, Math.round(x), Math.round(y));
}
function wrapText(ctx, text, maxW) {
  var out = [], line = '';
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    if (ch === '\n') { out.push(line); line = ''; continue; }
    if (ctx.measureText(line + ch).width > maxW && line.length) { out.push(line); line = ch; }
    else line += ch;
  }
  if (line) out.push(line);
  return out;
}
function pxBox(ctx, x, y, w, h, fill, border, shadow) {
  if (shadow) { ctx.fillStyle = 'rgba(24,18,36,0.45)'; ctx.fillRect(x + 2, y + 2, w, h); }
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = border;
  ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillRect(x + 1, y + 1, w - 2, 1); ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 2, y + 2, w - 4, 1);
}

/* ------------------------------------------------ NPC */
function drawNpc(ctx, n, t) {
  Art.drawNpc(ctx, n, t);
  var lx = WX(n.x), ly = WX(n.y);
  // 이름표
  setPixFont(ctx, 8, true);
  var tw = Math.ceil(ctx.measureText(n.name).width);
  ctx.fillStyle = 'rgba(24,18,44,0.82)'; ctx.fillRect(lx - (tw >> 1) - 4, ly + 5, tw + 8, 12);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(lx - (tw >> 1) - 4, ly + 5, tw + 8, 1); ctx.fillRect(lx - (tw >> 1) - 4, ly + 16, tw + 8, 1);
  ctx.fillStyle = '#fff6dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(n.name, lx, ly + 14);
  // 말풍선
  if (n.showT > 0) {
    setPixFont(ctx, 9, true);
    var text = n.lines[n.lineIdx];
    var lines = wrapText(ctx, text, 124);
    var lw = 0; for (var i = 0; i < lines.length; i++) lw = Math.max(lw, Math.ceil(ctx.measureText(lines[i]).width));
    var bw = Math.max(lw + 14, tw + 16, 56), bh = 8 + lines.length * 12 + 8;
    var camL = G._camL, camT = G._camT;
    var bx = clamp(lx - (bw >> 1), camL + 4, camL + G.vw - bw - 4), by = Math.max(camT + 4, ly - 46 - bh);
    ctx.globalAlpha = Math.min(1, n.showT * 6);
    pxBox(ctx, bx, by, bw, bh, '#fffaf0', '#241b32', true);
    ctx.fillStyle = '#f08a3c'; ctx.fillRect(bx + 1, by + 1, bw - 2, 2);
    // 꼬리
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(lx - 2, by + bh - 1, 5, 3); ctx.fillRect(lx - 1, by + bh + 2, 3, 2);
    ctx.fillStyle = '#241b32'; ctx.fillRect(lx - 3, by + bh + 4, 7, 1); ctx.fillRect(lx - 4, by + bh, 1, 2); ctx.fillRect(lx + 3, by + bh, 1, 2);
    ctx.fillStyle = '#b85f22'; ctx.textAlign = 'left'; ctx.fillText(n.name, bx + 6, by + 14);
    ctx.fillStyle = '#2c2a35';
    for (var k = 0; k < lines.length; k++) ctx.fillText(lines[k], bx + 6, by + 25 + k * 12);
    ctx.globalAlpha = 1;
  }
}

/* ------------------------------------------------ 예고 텔레그래프 */
function drawTelegraph(ctx, tg) {
  var prog = clamp(tg.t / tg.dur, 0, 1);
  var a = 0.12 + 0.26 * prog;
  if (tg.type === 'circle') {
    var cx = WX(tg.x), cy = WX(tg.y), r = Math.round(tg.r * RPS);
    ctx.fillStyle = Art.rgba(tg.color, a);
    for (var y = -r; y <= r; y++) { var hw = Math.floor(Math.sqrt(Math.max(0, r * r - y * y))); ctx.fillRect(cx - hw, cy + y, hw * 2, 1); }
    Art.pxRing(ctx, cx, cy, r, Art.rgba(tg.color, 0.95), 2, undefined, undefined, 1);
    var pr = Math.max(1, Math.round(r * prog));
    ctx.fillStyle = Art.rgba(tg.color, 0.28);
    for (var y2 = -pr; y2 <= pr; y2++) { var hw2 = Math.floor(Math.sqrt(Math.max(0, pr * pr - y2 * y2))); ctx.fillRect(cx - hw2, cy + y2, hw2 * 2, 1); }
    Art.pxRing(ctx, cx, cy, pr, 'rgba(255,255,255,0.85)', 1);
  } else if (tg.type === 'line') {
    var x1 = WX(tg.x1), y1 = WX(tg.y1), x2 = WX(tg.x2), y2 = WX(tg.y2);
    var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx), w = Math.max(3, Math.round((tg.w || 30) * RPS));
    ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang);
    ctx.fillStyle = Art.rgba(tg.color, a); ctx.fillRect(0, -(w >> 1), len, w);
    Art.pxRing; // keep
    ctx.fillStyle = Art.rgba(tg.color, 0.9);
    ctx.fillRect(0, -(w >> 1), len, 2); ctx.fillRect(0, (w >> 1) - 2, len, 2);
    for (var d = 0; d < len; d += 14) { ctx.fillRect(d, -(w >> 1), 5, 2); ctx.fillRect(d, (w >> 1) - 2, 5, 2); }
    ctx.fillStyle = Art.rgba(tg.color, 0.32); ctx.fillRect(0, -(w >> 2), Math.round(len * prog), w >> 1);
    ctx.fillStyle = Art.rgba(tg.color, 0.75); ctx.beginPath(); ctx.moveTo(len, 0); ctx.lineTo(len - 12, -w * 0.42); ctx.lineTo(len - 12, w * 0.42); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (tg.type === 'cone') {
    var lx = WX(tg.x), ly = WX(tg.y), len2 = Math.round(tg.len * RPS), arc = tg.arc;
    ctx.save(); ctx.translate(lx, ly);
    ctx.fillStyle = Art.rgba(tg.color, a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, len2, tg.ang - arc / 2, tg.ang + arc / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = Art.rgba(tg.color, 0.3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, Math.round(len2 * prog), tg.ang - arc / 2, tg.ang + arc / 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = Art.rgba(tg.color, 0.95); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, len2, tg.ang - arc / 2, tg.ang + arc / 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(tg.ang - arc / 2) * len2, Math.sin(tg.ang - arc / 2) * len2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(tg.ang + arc / 2) * len2, Math.sin(tg.ang + arc / 2) * len2); ctx.stroke();
    ctx.restore();
  }
}

function drawZone(ctx, z, t) {
  var prog = z.t / z.dur;
  var fade = prog > 0.85 ? (1 - prog) / 0.15 : 1;
  var cx = WX(z.x), cy = WX(z.y), r = Math.round(z.r * RPS);
  if (z.kind === 'poison') {
    ctx.fillStyle = Art.rgba(z.color, 0.26 * fade);
    for (var y = -r; y <= r; y++) { var hw = Math.floor(Math.sqrt(Math.max(0, r * r - y * y))); ctx.fillRect(cx - hw, cy + y, hw * 2, 1); }
    Art.pxRing(ctx, cx, cy, r, Art.rgba(z.color, 0.9 * fade), 2, undefined, undefined, 1);
    for (var i = 0; i < 6; i++) {
      var a = t * 1.5 + i * 1.05, rr = r * (0.25 + 0.55 * ((Math.sin(t * 2 + i) + 1) / 2));
      ctx.fillStyle = 'rgba(228,190,255,' + (0.75 * fade).toFixed(2) + ')';
      ctx.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr) - (i % 3), 2, 2);
    }
  } else {
    ctx.fillStyle = 'rgba(30,32,48,' + (0.36 * fade).toFixed(3) + ')';
    for (var y2 = -r; y2 <= r; y2++) { var hw2 = Math.floor(Math.sqrt(Math.max(0, r * r - y2 * y2))); ctx.fillRect(cx - hw2, cy + y2, hw2 * 2, 1); }
    Art.pxRing(ctx, cx, cy, r, 'rgba(255,255,255,' + (0.75 * fade).toFixed(2) + ')', 2, undefined, undefined, 1);
    for (var g = 0; g < 7; g++) {
      var gx = cx - r + ((Math.sin(t * 9 + g * 2.3) * 0.5 + 0.5) * r * 2);
      var gy = cy - r * 0.6 + ((Math.cos(t * 7 + g * 1.7) * 0.5 + 0.5) * r * 1.2);
      ctx.fillStyle = g % 2 ? 'rgba(255,122,89,' + (0.8 * fade).toFixed(2) + ')' : 'rgba(255,255,255,' + (0.8 * fade).toFixed(2) + ')';
      ctx.fillRect(Math.round(gx), Math.round(gy), 8, 2);
    }
  }
}

/* ------------------------------------------------ 스윙 · 탄막 · 파티클 */
function drawSwing(ctx, s) {
  if (s.t < 0) return;
  var prog = clamp(s.t / s.dur, 0, 1);
  var alpha = Math.max(0, 1 - prog * prog);
  var r = s.range * RPS * (0.72 + 0.28 * prog);
  var half = s.arc / 2;
  var lx = WX(s.x), ly = Math.round(s.y * RPS);
  ctx.save(); ctx.translate(lx, ly);
  // 각도 세그먼트를 도트 사각 블록으로 쌓아 16-bit 검기 궤적을 만든다
  function pixelArc(radius, a0, a1, thick, col, dash) {
    var steps = Math.max(10, Math.round(Math.abs(a1 - a0) * radius * 0.9));
    ctx.fillStyle = col;
    for (var i = 0; i <= steps; i++) {
      if (dash && (i % 4) < 1) continue;
      var a = a0 + (a1 - a0) * (i / steps);
      var rr = radius + Math.sin(a * 3 + i * 0.5) * 1.2;
      var px0 = Math.round(Math.cos(a) * rr), py0 = Math.round(Math.sin(a) * rr);
      ctx.fillRect(px0 - (thick >> 1), py0 - (thick >> 1), thick, thick);
    }
  }
  if (s.arc >= 6.2) {
    ctx.rotate(s.ang + prog * 1.4);
    pixelArc(r * 0.78, 0, Math.PI * 1.45, Math.max(2, Math.round(5 * (1 - prog * 0.4))), Art.rgba(s.color, alpha * 0.5));
    pixelArc(r * 0.86, 0.05, Math.PI * 1.5, Math.max(2, Math.round(7 * (1 - prog * 0.5))), Art.rgba(s.color, alpha * 0.9));
    pixelArc(r * 0.97, 0.1, Math.PI * 1.35, 2, Art.rgba(s.accent, alpha));
  } else if (s.arc <= 0.95) {
    ctx.rotate(s.ang);
    var len = r * (0.5 + 0.5 * prog);
    pixelArc(len * 0.52, -0.085, 0.085, 2, Art.rgba(s.color, alpha * 0.55));
    pixelArc(len * 0.8, -0.06, 0.06, 2, Art.rgba(s.color, alpha * 0.85));
    pixelArc(len, -0.028, 0.028, 3, Art.rgba(s.accent, alpha));
    pixelArc(len * 0.9, -0.15, -0.05, 2, Art.rgba(s.color, alpha * 0.7));
    pixelArc(len * 0.9, 0.05, 0.15, 2, Art.rgba(s.color, alpha * 0.7));
    ctx.fillStyle = Art.rgba(s.accent, alpha * 0.95); ctx.fillRect(Math.round(len) - 2, -2, 4, 4);
  } else {
    var a0 = s.ang - half, a1 = s.ang + half;
    var sweep = a0 + (a1 - a0) * Math.min(1, prog * 1.25);
    ctx.fillStyle = Art.rgba(s.color, alpha * 0.55);
    ctx.beginPath(); ctx.arc(0, 0, r, a0, sweep, false); ctx.arc(0, 0, r * 0.52, sweep, a0, true); ctx.closePath(); ctx.fill();
    // 내부 궤적: 픽셀 블록 호
    pixelArc(r * 0.62, a0, sweep, 2, Art.rgba(s.color, alpha * 0.75), true);
    pixelArc(r * 0.78, a0, sweep, Math.max(2, Math.round(4 * (1 - prog * 0.4))), Art.rgba(s.color, alpha * 0.9));
    pixelArc(r * 0.95, a0, sweep, s.heavy ? 4 : 3, Art.rgba(s.accent, alpha));
    if (s.heavy) {
      pixelArc(r * 0.85, a0 + 0.08, sweep, 2, Art.rgba(s.accent, alpha * 0.7));
      pixelArc(r * 1.04, sweep - 0.22, sweep, 3, Art.rgba('#ffffff', alpha * 0.8));
    }
    // 잔류 스파크
    ctx.fillStyle = Art.rgba(s.accent, alpha * 0.8);
    for (var sp = 0; sp < 4; sp++) {
      var sa = sweep - sp * 0.09, sr = r * (0.9 + (sp % 2) * 0.08);
      ctx.fillRect(Math.round(Math.cos(sa) * sr), Math.round(Math.sin(sa) * sr), 2, 2);
    }
  }
  ctx.restore();
}
function drawEnemyBullet(ctx, b) {
  var r = Math.max(2, Math.round(b.r * RPS * 0.78));
  var lx = WX(b.x), ly = WX(b.y);
  // 잔광
  ctx.fillStyle = Art.rgba(b.color, 0.22); ctx.fillRect(lx - r - 2, ly - r - 2, (r + 2) * 2, (r + 2) * 2);
  Art.pxOrb(ctx, lx, ly, r, b.color, '#241b32');
  if (b.kind === 'orb') Art.pxRing(ctx, lx, ly, r + 2 + (Math.floor(b.t * 10) % 2), 'rgba(255,255,255,0.55)', 1);
}
function drawFriendlyBullet(ctx, b) {
  var lx = WX(b.x), ly = WX(b.y);
  if (b.kind === 'ally') {
    // 동료 탄 — 색 orb + 잔광
    var ar = Math.max(2, Math.round((b.r || 8) * RPS * 0.8));
    ctx.fillStyle = Art.rgba(b.color || '#9fe6ff', 0.25); ctx.fillRect(lx - ar - 2, ly - ar - 2, (ar + 2) * 2, (ar + 2) * 2);
    Art.pxOrb(ctx, lx, ly, ar, b.color || '#9fe6ff', '#241b32');
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(lx - 1, ly - 1, 2, 2);
    return;
  }
  var sp = Art.fbSprite(b.kind === 'wind' ? 'wind' : (b.kind === 'talisman' ? 'talisman' : 'reflect'));
  var sc = b.kind === 'wind' ? 2 : 2;
  var w = sp.width * sc, h = sp.height * sc;
  if (b.kind === 'wind') {
    // 바람 칼날은 진행 방향으로 눕힌다
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
    ctx.drawImage(sp, Math.round(-w / 2), Math.round(-h / 2), w, h); ctx.restore();
  } else {
    ctx.fillStyle = Art.rgba(b.color, 0.3); ctx.fillRect(lx - 6, ly - 6, 12, 12);
    ctx.drawImage(sp, lx - (w >> 1), ly - (h >> 1), w, h);
  }
}
function drawParticle(ctx, q) {
  var k = 1 - q.t / q.life;
  var lx = WX(q.x), ly = WX(q.y), s = Math.max(1, Math.round(q.size * RPS));
  ctx.globalAlpha = Math.max(0, Math.min(1, k * 1.2));
  ctx.fillStyle = q.color;
  if (q.kind === 'star') { ctx.fillRect(lx, ly - s, 1, s * 2 + 1); ctx.fillRect(lx - s, ly, s * 2 + 1, 1); }
  else if (q.kind === 'dust') ctx.fillRect(lx - s, ly - 1, s * 2, 2);
  else ctx.fillRect(lx - (s >> 1), ly - (s >> 1), s, s);
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------ 타이틀 장면 */
function renderTitle(now) {
  var ctx = G.ctx, W = G.vw, H = G.vh;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  Art.drawTitleScene(ctx, W, H, now / 1000);
}

/* ------------------------------------------------ 메인 렌더 */
function render() {
  var ctx = G.ctx, vw = G.vw, vh = G.vh;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, vw, vh);
  if (!G.world || !G.player) { ctx.fillStyle = '#bfe6e8'; ctx.fillRect(0, 0, vw, vh); return; }
  var world = G.world, era = ERAS[G.era], t = G.t, cam = G.camera;
  var sh = cam.shakeT > 0 ? cam.shake : 0;
  var camL = Math.round(cam.x * RPS + (Math.random() - 0.5) * sh * RPS);
  var camT = Math.round(cam.y * RPS + (Math.random() - 0.5) * sh * RPS);
  if (world.terrain) {
    camL = clamp(camL, 0, Math.max(0, world.terrain.width - vw));
    camT = clamp(camT, 0, Math.max(0, world.terrain.height - vh));
    ctx.drawImage(world.terrain, camL, camT, Math.min(vw, world.terrain.width), Math.min(vh, world.terrain.height), 0, 0, Math.min(vw, world.terrain.width), Math.min(vh, world.terrain.height));
  } else { ctx.fillStyle = era.theme.base; ctx.fillRect(0, 0, vw, vh); }
  G._camL = camL; G._camT = camT;

  ctx.save();
  ctx.translate(-camL, -camT);

  // 물결 반짝임 (픽셀)
  for (var w = 0; w < world.waters.length; w++) {
    var ww = world.waters[w];
    if (ww.x + ww.rx < cam.x - 40 || ww.x - ww.rx > cam.x + vw / RPS + 40 || ww.y + ww.ry < cam.y - 40 || ww.y - ww.ry > cam.y + vh / RPS + 40) continue;
    for (var s = 0; s < 7; s++) {
      var ph = t * 1.1 + s * 1.3;
      var lx = WX(ww.x + Math.sin(ph * 0.6 + s * 2.1) * ww.rx * 0.55), ly = WX(ww.y + Math.cos(ph * 0.5 + s * 1.7) * ww.ry * 0.55);
      var lw = 3 + (s % 3) * 2;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.45 + Math.sin(ph) * 0.25).toFixed(2) + ')';
      ctx.fillRect(lx - lw, ly, lw * 2, 1);
    }
  }

  // 결계 룬 (보스 아레나)
  var ar = world.arena;
  var arL = WX(ar.x), arT = WX(ar.y), arR = Math.round(ar.r * RPS);
  if (G.boss && !G.boss.dead) {
    Art.pxRing(ctx, arL, arT, arR, Art.rgba(era.theme.accent, 0.55 + Math.sin(t * 4) * 0.25), 2, undefined, undefined, 1);
    Art.pxRing(ctx, arL, arT, arR - 6, Art.rgba(era.theme.accent2, 0.4), 1, undefined, undefined, 1);
  }

  // 제단 · 숨은 빛기둥
  for (var a = 0; a < G.altars.length; a++) {
    var al = G.altars[a];
    if (al.x < cam.x - 120 || al.x > cam.x + vw / RPS + 120 || al.y < cam.y - 240 || al.y > cam.y + vh / RPS + 120) continue;
    if (al.revealed && !al.done) {
      var rr = 40 + Math.round(Math.sin(t * 4) * 3);
      Art.pxRing(ctx, WX(al.x), WX(al.y) + 4, rr, 'rgba(255,209,102,' + (0.5 + Math.sin(t * 5) * 0.3).toFixed(2) + ')', 2);
    }
    Art.drawAltar(ctx, al, t);
  }
  for (var h = 0; h < G.hiddenLights.length; h++) {
    var hl = G.hiddenLights[h];
    if (hl.taken || !hl.revealed) continue;
    var gl = 0.6 + Math.sin(t * 4 + hl.x) * 0.3;
    var hx = WX(hl.x), hy = WX(hl.y);
    for (var yy = 0; yy < 84; yy++) {
      var u = yy / 84, hw = Math.round(12 - u * 8);
      ctx.fillStyle = 'rgba(255,230,140,' + ((0.42 * gl) * (1 - u)).toFixed(3) + ')';
      ctx.fillRect(hx - hw, hy - 10 - yy, hw * 2, 1);
    }
    Art.pxOrb(ctx, hx, hy - 12, 5, 'rgba(255,240,160,' + gl.toFixed(2) + ')', '#c98a2e');
    ctx.fillStyle = '#fffbe0'; ctx.fillRect(hx - 2, hy - 14, 4, 4);
  }

  // 만년의 문 (아레나 중심, 보스 격파 시 열림)
  var gateOpen = !!(G.boss && G.boss.dead);
  Art.drawGate(ctx, G.era, ar.x, ar.y - 68, t, gateOpen, 1);

  // 텔레그래프 · 장판
  for (var tg = 0; tg < G.telegraphs.length; tg++) drawTelegraph(ctx, G.telegraphs[tg]);
  for (var zn = 0; zn < G.zones.length; zn++) drawZone(ctx, G.zones[zn], t);

  // 보스 광선
  if (G.boss && G.boss.beam) {
    var bm = G.boss.beam, b0 = G.boss;
    ctx.save(); ctx.translate(WX(b0.x), WX(b0.y) - 14); ctx.rotate(bm.ang);
    var bl = Math.round(bm.len * RPS), bw = Math.max(4, Math.round(bm.w * RPS));
    ctx.fillStyle = Art.rgba(bm.color, 0.85); ctx.fillRect(0, -(bw >> 1), bl, bw);
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(0, -2, Math.round(bl * 0.94), 4);
    ctx.fillStyle = Art.rgba(bm.color, 0.28); ctx.fillRect(0, -bw, bl, bw * 2);
    ctx.restore();
  }

  // 픽업 · 상자
  for (var pk = 0; pk < G.pickups.length; pk++) Art.drawPickup(ctx, G.pickups[pk], t);
  for (var ch = 0; ch < G.chests.length; ch++) {
    var cc = G.chests[ch];
    if (cc.x < cam.x - 60 || cc.x > cam.x + vw / RPS + 60 || cc.y < cam.y - 60 || cc.y > cam.y + vh / RPS + 60) continue;
    Art.drawChest(ctx, cc, t);
  }

  // y 정렬 액터
  var actors = [];
  for (var pi = 0; pi < world.props.length; pi++) {
    var pr = world.props[pi];
    if (pr.x < cam.x - 90 || pr.x > cam.x + vw / RPS + 90 || pr.y < cam.y - 150 || pr.y > cam.y + vh / RPS + 90) continue;
    actors.push({ y: pr.y, type: 'prop', o: pr });
  }
  if (world.breakables) for (var po = 0; po < world.breakables.length; po++) {
    var pt0 = world.breakables[po];
    if (pt0.dead) continue;
    if (pt0.x < cam.x - 40 || pt0.x > cam.x + vw / RPS + 40 || pt0.y < cam.y - 40 || pt0.y > cam.y + vh / RPS + 40) continue;
    actors.push({ y: pt0.y, type: 'pot', o: pt0 });
  }
  for (var ni = 0; ni < G.npcs.length; ni++) {
    var nn = G.npcs[ni];
    if (nn.x < cam.x - 60 || nn.x > cam.x + vw / RPS + 60 || nn.y < cam.y - 80 || nn.y > cam.y + vh / RPS + 60) continue;
    actors.push({ y: nn.y, type: 'npc', o: nn });
  }
  for (var ei = 0; ei < G.enemies.length; ei++) if (!G.enemies[ei].dead) actors.push({ y: G.enemies[ei].y, type: 'enemy', o: G.enemies[ei] });
  for (var ec = 0; ec < G.phantoms.length; ec++) if (!G.phantoms[ec].dead) actors.push({ y: G.phantoms[ec].y, type: 'phantom', o: G.phantoms[ec] });
  if (G.boss && !G.boss.dead) actors.push({ y: G.boss.y, type: 'boss', o: G.boss });
  if (G.companions && G.companions.length) {
    for (var cpi = 0; cpi < G.companions.length; cpi++) {
      var cp = G.companions[cpi];
      if (!cp.active) continue;
      if (cp.x < cam.x - 60 || cp.x > cam.x + vw / RPS + 60 || cp.y < cam.y - 80 || cp.y > cam.y + vh / RPS + 60) continue;
      actors.push({ y: cp.y, type: 'comp', o: cp });
    }
  }
  actors.push({ y: G.player.y, type: 'player', o: G.player });
  actors.sort(function (p, q) { return p.y - q.y; });

  var p = G.player;
  for (var i = 0; i < actors.length; i++) {
    var ac = actors[i], o = ac.o;
    if (ac.type === 'prop') {
      Art.drawProp(ctx, o.type, o.x, o.y, t, era.theme.propPalette, G.era);
    } else if (ac.type === 'pot') {
      Art.drawProp(ctx, 'pot', o.x, o.y, t, era.theme.propPalette, G.era);
    } else if (ac.type === 'npc') {
      drawNpc(ctx, o, t);
    } else if (ac.type === 'enemy') {
      Art.drawMob(ctx, o, t);
      if (o.windT > 0) {
        var ex = WX(o.x), ey = WX(o.y);
        if (o.ai === 'melee' || o.ai === 'fast') {
          ctx.save(); ctx.translate(ex, ey); ctx.rotate(o.aimA); ctx.fillStyle = 'rgba(255,90,90,0.3)';
          ctx.beginPath(); ctx.moveTo(Math.round(o.r * RPS * 0.6), 0); ctx.arc(0, 0, Math.round(o.r * RPS) + 22, -0.5, 0.5); ctx.closePath(); ctx.fill(); ctx.restore();
        } else if (o.ai === 'ranged') {
          ctx.save(); ctx.strokeStyle = 'rgba(255,120,90,0.7)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(ex, ey - Math.round(o.r * RPS * 0.7)); ctx.lineTo(ex + Math.cos(o.aimA) * 160, ey - Math.round(o.r * RPS * 0.7) + Math.sin(o.aimA) * 160); ctx.stroke(); ctx.restore();
        }
      }
      if (o.stunT > 0) {
        for (var st = 0; st < 3; st++) { var sa = t * 5 + st * 2.1; ctx.fillStyle = '#ffe066'; ctx.fillRect(Math.round(WX(o.x) + Math.cos(sa) * 8), Math.round(WX(o.y) - Math.round(o.r * RPS) * 2 - 4 + Math.sin(sa) * 2), 2, 2); }
      }
      if (o.hp < o.maxHp) {
        var bw2 = 20, bx2 = WX(o.x) - (bw2 >> 1), by2 = WX(o.y) - Math.round(o.r * RPS) * 2 - 8;
        ctx.fillStyle = 'rgba(24,18,44,0.75)'; ctx.fillRect(bx2 - 1, by2 - 1, bw2 + 2, 4);
        ctx.fillStyle = '#ff7a7a'; ctx.fillRect(bx2, by2, Math.round(bw2 * Math.max(0, o.hp / o.maxHp)), 2);
        // 포획 가능 표식 (체력 70% 이하)
        if (!o.dummy && o.hp / o.maxHp <= 0.7) {
          var pulse2 = 0.6 + Math.sin(t * 6 + o.seed * 5) * 0.35;
          Art.pxRing(ctx, bx2 + (bw2 >> 1), by2 - 6, 4 + (Math.floor(t * 4) % 2), 'rgba(127,232,255,' + pulse2.toFixed(2) + ')', 1);
        }
      }
    } else if (ac.type === 'phantom') {
      Art.drawPhantom(ctx, o, t);
      var ew = 24, ex2 = WX(o.x) - (ew >> 1), ey2 = WX(o.y) - Math.round(o.r * RPS) * 2 - 6;
      if (o.hp < o.maxHp) {
        ctx.fillStyle = 'rgba(24,18,44,0.75)'; ctx.fillRect(ex2 - 1, ey2 - 1, ew + 2, 4);
        ctx.fillStyle = '#b9a4ff'; ctx.fillRect(ex2, ey2, Math.round(ew * Math.max(0, o.hp / o.maxHp)), 2);
      }
      pixText(ctx, o.name, WX(o.x), ey2 - 3, 'rgba(255,255,255,0.9)', 7, 'center');
    } else if (ac.type === 'comp') {
      Art.drawCompanion(ctx, o, t);
    } else if (ac.type === 'boss') {
      // 보스 오라 (픽셀 링)
      Art.pxRing(ctx, WX(o.x), WX(o.y) + 2, Math.round(o.r * RPS * 1.5 + Math.sin(t * 4) * 2), Art.rgba(era.boss.accent, 0.55), 2, undefined, undefined, 1);
      Art.drawBoss(ctx, o, t);
    } else if (ac.type === 'player') {
      for (var gI = 0; gI < p.ghosts.length; gI++) Art.drawGhost(ctx, p.ghosts[gI]);
      if (!(p.invuln > 0 && p.hitT > 0 && Math.floor(t * 30) % 2 === 0)) Art.drawPlayer(ctx, p, t);
      if (p.dodgeCd > 0) {
        var frac = 1 - p.dodgeCd / (0.9 * Math.max(0.35, G.stats.dodgeCdMul));
        Art.pxRing(ctx, WX(p.x), WX(p.y) + 3, 12, 'rgba(255,255,255,' + (0.3 + frac * 0.4).toFixed(2) + ')', 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(frac, 0, 1));
      }
    }
  }

  // 스윙 · 탄막
  for (var sw = 0; sw < G.swings.length; sw++) drawSwing(ctx, G.swings[sw]);
  for (var fb = 0; fb < G.fbullets.length; fb++) drawFriendlyBullet(ctx, G.fbullets[fb]);
  for (var eb = 0; eb < G.ebullets.length; eb++) drawEnemyBullet(ctx, G.ebullets[eb]);

  // 링 · 전기 · 파티클
  for (var rg = 0; rg < G.rings.length; rg++) {
    var r = G.rings[rg]; if (r.t < 0) continue;
    var rp = clamp(r.t / r.dur, 0, 1);
    var rad = Math.round((r.r + (r.maxR - r.r) * (1 - Math.pow(1 - rp, 2))) * RPS);
    ctx.globalAlpha = 1 - rp;
    Art.pxRing(ctx, WX(r.x), WX(r.y), rad, r.color, Math.max(1, Math.round(r.lw * RPS * (1 - rp * 0.5))), undefined, undefined, 1);
    ctx.globalAlpha = 1;
  }
  if (G.effects) {
    for (var ef = 0; ef < G.effects.length; ef++) {
      var e = G.effects[ef];
      if (e.kind === 'bolt') {
        ctx.globalAlpha = 1 - e.t / e.life;
        var x1 = WX(e.x1), y1 = WX(e.y1), x2 = WX(e.x2), y2 = WX(e.y2);
        var segs = 5;
        ctx.fillStyle = e.color;
        for (var sg = 0; sg < segs; sg++) {
          var u0 = sg / segs, u1 = (sg + 1) / segs;
          var jx = (sg % 2 ? 4 : -4), jy = (sg % 2 ? -3 : 3);
          ctx.fillRect(Math.round(lerp(x1, x2, u0)), Math.round(lerp(y1, y2, u0) + (sg ? jx : 0)), Math.max(2, Math.round(Math.abs(x2 - x1) / segs)), 2);
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  for (var pt = 0; pt < G.particles.length; pt++) drawParticle(ctx, G.particles[pt]);
  drawAmbient(ctx);

  // 데미지 텍스트
  for (var tx = 0; tx < G.texts.length; tx++) {
    var tt = G.texts[tx], k = 1 - tt.t / tt.life;
    ctx.globalAlpha = Math.max(0, Math.min(1, k * 1.6));
    pixText(ctx, tt.str, WX(tt.x), WX(tt.y), tt.color, Math.max(8, Math.round(tt.size * 0.62)), 'center', true);
    ctx.globalAlpha = 1;
  }
  // 영역 밖 화면은 위쪽에서 잘려 보이지 않으므로 좌표 원복
  ctx.restore();

  // 화면 플래시
  if (G.camera.flash > 0) { ctx.fillStyle = 'rgba(255,240,190,' + (G.camera.flash * 0.5).toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh); }
}
