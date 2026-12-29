/* 만년의 다이얼 — 렌더 (지형 · 소품 · 캐릭터 · 탄막 · 이펙트 · 분위기 파티클) */
'use strict';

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
  var a = { kind: kind, x: x, y: y, size: rand(2.5, 5.5), ph: rand(0, 6.28), rot: rand(0, 6.28), vr: rand(-2, 2), alpha: rand(0.5, 0.95) };
  switch (kind) {
    case 'snow': a.vx = rand(-14, 14); a.vy = rand(34, 78); break;
    case 'petal': a.vx = rand(18, 46); a.vy = rand(16, 36); a.size = rand(3.5, 6.5); break;
    case 'firefly': a.vx = rand(-18, 18); a.vy = rand(-14, 14); a.size = rand(2.5, 4.5); break;
    case 'ginkgo': a.vx = rand(14, 40); a.vy = rand(26, 52); a.size = rand(4, 7); break;
    case 'ember': a.vx = rand(-16, 16); a.vy = rand(-60, -26); a.size = rand(2, 4.5); break;
    case 'gold': a.vx = rand(-12, 12); a.vy = rand(-40, -14); a.size = rand(2.2, 4.8); break;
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
    ctx.save(); ctx.globalAlpha = a.alpha; ctx.translate(a.x, a.y); ctx.rotate(a.rot);
    switch (a.kind) {
      case 'snow': ctx.fillStyle = '#ffffff'; Art.ell(ctx, 0, 0, a.size, a.size); ctx.fill(); break;
      case 'petal': ctx.fillStyle = '#ffc2d1'; ctx.beginPath(); ctx.ellipse(0, 0, a.size, a.size * 0.55, 0, 0, 6.28); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; Art.ell(ctx, -a.size * 0.3, -a.size * 0.15, a.size * 0.35, a.size * 0.2); ctx.fill(); break;
      case 'firefly': { var g = 0.6 + Math.sin(a.ph * 5) * 0.4; ctx.fillStyle = 'rgba(255,240,140,' + (0.25 * g) + ')'; Art.ell(ctx, 0, 0, a.size * 3, a.size * 3); ctx.fill();
        ctx.fillStyle = 'rgba(255,246,170,' + (0.9 * g) + ')'; Art.ell(ctx, 0, 0, a.size, a.size); ctx.fill(); break; }
      case 'ginkgo': ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.moveTo(0, a.size); ctx.quadraticCurveTo(-a.size, 0, -a.size * 0.9, -a.size * 0.7); ctx.quadraticCurveTo(0, -a.size * 0.2, a.size * 0.9, -a.size * 0.7); ctx.quadraticCurveTo(a.size, 0, 0, a.size); ctx.fill(); break;
      case 'ember': ctx.fillStyle = 'rgba(255,170,90,0.85)'; Art.ell(ctx, 0, 0, a.size, a.size); ctx.fill();
        ctx.fillStyle = 'rgba(255,225,160,0.7)'; Art.ell(ctx, 0, 0, a.size * 0.45, a.size * 0.45); ctx.fill(); break;
      case 'gold': ctx.fillStyle = 'rgba(255,225,140,0.9)'; ctx.beginPath(); for (var s = 0; s < 4; s++) { var an = s * Math.PI / 2; ctx.lineTo(Math.cos(an) * a.size * (s % 2 ? 0.45 : 1.4), Math.sin(an) * a.size * (s % 2 ? 0.45 : 1.4)); } ctx.closePath(); ctx.fill(); break;
    }
    ctx.restore();
  }
}

/* ------------------------------------------------ NPC */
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

function drawNpc(ctx, n, t) {
  var bob = Math.sin(t * 3 + n.seed * 4) * 2;
  Art.shadow(ctx, n.x, n.y + 3, 15, 6);
  ctx.save(); ctx.translate(n.x, n.y);
  // 수선(로브)
  ctx.fillStyle = n.color || '#fff2d0';
  ctx.beginPath(); ctx.moveTo(-12, -27 + bob); ctx.quadraticCurveTo(-17, -4, -12, 1); ctx.lineTo(12, 1); ctx.quadraticCurveTo(17, -4, 12, -27 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(60,50,80,0.14)';
  ctx.beginPath(); ctx.moveTo(-12, -27 + bob); ctx.quadraticCurveTo(-16, -6, -12, 1); ctx.lineTo(-4, 1); ctx.quadraticCurveTo(-8, -8, -4, -27 + bob); ctx.closePath(); ctx.fill();
  // 띠
  ctx.fillStyle = '#e8684a'; ctx.fillRect(-12, -14 + bob, 24, 4);
  // 머리
  ctx.fillStyle = '#ffe0c2'; Art.ell(ctx, 0, -35 + bob, 10.5, 10.5); ctx.fill();
  // 머리카락 (종류별)
  ctx.fillStyle = '#4a3a33';
  if (n.kind === 'grandma') { ctx.fillStyle = '#e8eef4'; ctx.beginPath(); ctx.arc(0, -37 + bob, 11.5, Math.PI, 0); ctx.fill(); Art.ell(ctx, 0, -47 + bob, 5, 4); ctx.fill(); }
  else if (n.kind === 'goddess' || n.kind === 'dancer' || n.kind === 'silverfox') { ctx.fillStyle = n.kind === 'dancer' ? '#2b2438' : '#dfe9f5'; ctx.beginPath(); ctx.arc(0, -37 + bob, 11.5, Math.PI, 0); ctx.fill(); Art.ell(ctx, -11, -26 + bob, 4, 12); ctx.fill(); Art.ell(ctx, 11, -26 + bob, 4, 12); ctx.fill(); }
  else if (n.kind === 'king' || n.kind === 'scholar') { ctx.fillStyle = '#2b2438'; ctx.beginPath(); ctx.arc(0, -37 + bob, 11, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#d9b25e'; ctx.fillRect(-9, -49 + bob, 18, 5); }
  else { ctx.beginPath(); ctx.arc(0, -37 + bob, 11, Math.PI, 0); ctx.fill(); }
  // 눈
  ctx.fillStyle = '#2b1e18'; Art.ell(ctx, -3.6, -34 + bob, 1.7, 2.1); ctx.fill(); Art.ell(ctx, 3.6, -34 + bob, 1.7, 2.1); ctx.fill();
  ctx.fillStyle = 'rgba(255,140,120,0.4)'; Art.ell(ctx, -7, -30 + bob, 2.6, 1.6); ctx.fill(); Art.ell(ctx, 7, -30 + bob, 2.6, 1.6); ctx.fill();
  // 손에 든 표식 (은은한 빛)
  var gl = 0.5 + Math.sin(t * 3 + n.seed) * 0.4;
  ctx.fillStyle = 'rgba(255,220,130,' + (0.35 * gl) + ')'; Art.ell(ctx, 15, -18 + bob, 8, 8); ctx.fill();
  ctx.fillStyle = '#ffe08a'; Art.ell(ctx, 15, -18 + bob, 3, 3); ctx.fill();
  ctx.restore();
  // 이름표
  ctx.save();
  ctx.font = '700 12px Jua, Galmuri11, sans-serif'; ctx.textAlign = 'center';
  var tw = ctx.measureText(n.name).width;
  ctx.fillStyle = 'rgba(30,36,52,0.62)'; Art.rr(ctx, n.x - tw / 2 - 8, n.y + 8, tw + 16, 18, 9); ctx.fill();
  ctx.fillStyle = '#fff6dc'; ctx.fillText(n.name, n.x, n.y + 21);
  ctx.restore();
  // 말풍선
  if (n.showT > 0) {
    ctx.save();
    ctx.font = '600 13px Jua, Galmuri11, sans-serif';
    var lines = wrapText(ctx, n.lines[n.lineIdx], 190);
    var lw = 0; for (var i = 0; i < lines.length; i++) lw = Math.max(lw, ctx.measureText(lines[i]).width);
    var bw = Math.max(lw + 26, ctx.measureText(n.name).width + 30, 110), bh = 16 + lines.length * 17 + 12;
    var camV = G.camera, viewW = G.vw / (camV.zoom || 1), viewH = G.vh / (camV.zoom || 1);
    var bx = clamp(n.x - bw / 2, camV.x + 8, camV.x + viewW - bw - 8), by = Math.max(camV.y + 8, n.y - 62 - bh);
    ctx.globalAlpha = Math.min(1, n.showT * 6);
    ctx.fillStyle = 'rgba(30,36,52,0.2)'; Art.rr(ctx, bx + 2, by + 3, bw, bh, 12); ctx.fill();
    ctx.fillStyle = '#fffaf0'; Art.rr(ctx, bx, by, bw, bh, 12); ctx.fill();
    ctx.strokeStyle = '#e2a23b'; ctx.lineWidth = 2; Art.rr(ctx, bx, by, bw, bh, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(n.x - 7, by + bh - 1); ctx.lineTo(n.x, by + bh + 8); ctx.lineTo(n.x + 7, by + bh - 1); ctx.closePath();
    ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.fillStyle = '#c97a1e'; ctx.textAlign = 'left'; ctx.font = '700 12px Jua, Galmuri11, sans-serif';
    ctx.fillText(n.name, bx + 13, by + 16);
    ctx.fillStyle = '#2c2a35'; ctx.font = '600 13px Jua, Galmuri11, sans-serif';
    for (var k = 0; k < lines.length; k++) ctx.fillText(lines[k], bx + 13, by + 33 + k * 17);
    ctx.restore();
  }
}

/* ------------------------------------------------ 예고 텔레그래프 */
function drawTelegraph(ctx, tg) {
  var prog = clamp(tg.t / tg.dur, 0, 1);
  var a = 0.12 + 0.26 * prog;
  ctx.save();
  if (tg.type === 'circle') {
    ctx.fillStyle = Art.rgba(tg.color, a); Art.ell(ctx, tg.x, tg.y, tg.r, tg.r); ctx.fill();
    ctx.strokeStyle = Art.rgba(tg.color, 0.9); ctx.lineWidth = 3; ctx.setLineDash([10, 7]);
    Art.ell(ctx, tg.x, tg.y, tg.r, tg.r); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = Art.rgba(tg.color, 0.3); Art.ell(ctx, tg.x, tg.y, tg.r * prog, tg.r * prog); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; Art.ell(ctx, tg.x, tg.y, tg.r * prog, tg.r * prog); ctx.stroke();
  } else if (tg.type === 'line') {
    var dx = tg.x2 - tg.x1, dy = tg.y2 - tg.y1, len = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx), w = tg.w || 30;
    ctx.translate(tg.x1, tg.y1); ctx.rotate(ang);
    ctx.fillStyle = Art.rgba(tg.color, a); Art.rr(ctx, 0, -w / 2, len, w, 10); ctx.fill();
    ctx.strokeStyle = Art.rgba(tg.color, 0.9); ctx.lineWidth = 3; ctx.setLineDash([16, 10]); Art.rr(ctx, 0, -w / 2, len, w, 10); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = Art.rgba(tg.color, 0.32); Art.rr(ctx, 0, -w * 0.22, len * prog, w * 0.44, 4); ctx.fill();
    // 화살촉
    ctx.fillStyle = Art.rgba(tg.color, 0.75); ctx.beginPath(); ctx.moveTo(len, 0); ctx.lineTo(len - 22, -w * 0.42); ctx.lineTo(len - 22, w * 0.42); ctx.closePath(); ctx.fill();
  } else if (tg.type === 'cone') {
    var a0 = tg.ang - tg.arc / 2, a1 = tg.ang + tg.arc / 2;
    ctx.translate(tg.x, tg.y);
    ctx.fillStyle = Art.rgba(tg.color, a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, tg.len, a0, a1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = Art.rgba(tg.color, 0.9); ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = Art.rgba(tg.color, 0.3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, tg.len * prog, a0, a1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, tg.len * prog, a0, a1); ctx.stroke();
  }
  ctx.restore();
}

function drawZone(ctx, z, t) {
  var prog = z.t / z.dur;
  var fade = prog > 0.85 ? (1 - prog) / 0.15 : 1;
  ctx.save();
  if (z.kind === 'poison') {
    ctx.fillStyle = Art.rgba(z.color, 0.26 * fade); Art.ell(ctx, z.x, z.y, z.r, z.r); ctx.fill();
    ctx.strokeStyle = Art.rgba(z.color, 0.85 * fade); ctx.lineWidth = 3; ctx.setLineDash([9, 7]); Art.ell(ctx, z.x, z.y, z.r, z.r); ctx.stroke(); ctx.setLineDash([]);
    for (var i = 0; i < 5; i++) {
      var a = t * 1.5 + i * 1.26, rr = z.r * (0.25 + 0.55 * ((Math.sin(t * 2 + i) + 1) / 2));
      ctx.fillStyle = 'rgba(220,180,255,' + (0.5 * fade) + ')';
      Art.ell(ctx, z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr, 7, 5); ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(30,32,48,' + (0.3 * fade) + ')'; Art.ell(ctx, z.x, z.y, z.r, z.r); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.7 * fade) + ')'; ctx.lineWidth = 3; Art.ell(ctx, z.x, z.y, z.r, z.r); ctx.stroke();
    for (var g = 0; g < 6; g++) {
      var gx = z.x - z.r + ((Math.sin(t * 9 + g * 2.3) * 0.5 + 0.5) * z.r * 2);
      var gy = z.y - z.r * 0.6 + ((Math.cos(t * 7 + g * 1.7) * 0.5 + 0.5) * z.r * 1.2);
      ctx.fillStyle = g % 2 ? 'rgba(255,122,89,' + (0.7 * fade) + ')' : 'rgba(255,255,255,' + (0.7 * fade) + ')';
      ctx.fillRect(gx, gy, 14, 4);
    }
  }
  ctx.restore();
}

/* ------------------------------------------------ 픽업/상자 */
function drawPickup(ctx, k, t) {
  var bob = Math.sin(t * 4 + k.x * 0.05) * 3;
  ctx.save(); ctx.translate(k.x, k.y + bob);
  if (k.type === 'xp') {
    ctx.fillStyle = 'rgba(120,230,255,0.25)'; Art.ell(ctx, 0, 0, 13, 13); ctx.fill();
    ctx.fillStyle = '#7fe6ff'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 0); ctx.lineTo(0, 8); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(3, 0); ctx.lineTo(0, 5); ctx.lineTo(-3, 0); ctx.closePath(); ctx.fill();
  } else if (k.type === 'coin') {
    ctx.fillStyle = 'rgba(255,210,90,0.3)'; Art.ell(ctx, 0, 0, 13, 13); ctx.fill();
    ctx.fillStyle = '#ffd166'; Art.ell(ctx, 0, 0, 7, 7); ctx.fill();
    ctx.fillStyle = '#fff3b8'; Art.ell(ctx, -2, -2, 2.5, 2.5); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,120,140,0.3)'; Art.ell(ctx, 0, 0, 14, 14); ctx.fill();
    ctx.fillStyle = '#ff7a8a';
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.bezierCurveTo(-11, -1, -7, -10, 0, -4); ctx.bezierCurveTo(7, -10, 11, -1, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd0d8'; Art.ell(ctx, -3, -4, 2, 2); ctx.fill();
  }
  ctx.restore();
}

function drawChest(ctx, ch, t) {
  var gl = 0.5 + Math.sin(t * 3 + ch.x) * 0.5;
  ctx.save(); ctx.translate(ch.x, ch.y);
  Art.shadow(ctx, 0, 3, 26, 9);
  if (!ch.opened) {
    ctx.fillStyle = 'rgba(255,220,120,' + (0.22 + gl * 0.2) + ')'; Art.ell(ctx, 0, -14, 44, 34); ctx.fill();
    ctx.fillStyle = ch.type === 'weapon' ? '#8a5a3c' : '#a5673f'; Art.rr(ctx, -22, -30, 44, 30, 5); ctx.fill();
    ctx.fillStyle = ch.type === 'weapon' ? '#e8c66a' : '#d9b06a'; Art.rr(ctx, -24, -34, 48, 12, 6); ctx.fill();
    ctx.fillStyle = '#ffd166'; Art.rr(ctx, -4, -22, 8, 12, 3); ctx.fill();
    ctx.fillStyle = '#fff7d6'; ctx.font = '700 13px Jua, Galmuri11, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(ch.type === 'weapon' ? '⚔ 무기 상자' : '🎁 보물 상자', 0, -44 - gl * 3);
  } else {
    ctx.fillStyle = '#7a5a44'; Art.rr(ctx, -22, -14, 44, 14, 4); ctx.fill();
    ctx.fillStyle = '#a5673f'; ctx.save(); ctx.translate(-22, -14); ctx.rotate(-0.4); Art.rr(ctx, 0, -8, 44, 10, 4); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

/* ------------------------------------------------ 주인공 잔상/스윙/탄막 */
function drawGhost(ctx, g, k) {
  ctx.save(); ctx.globalAlpha = Math.max(0, g.life * 2.2) * 0.5 * k;
  ctx.fillStyle = '#ffd166'; Art.ell(ctx, g.x, g.y - 18, 12, 16); ctx.fill();
  ctx.fillStyle = '#ffd9b8'; Art.ell(ctx, g.x, g.y - 31, 9, 9); ctx.fill();
  ctx.restore();
}

function drawSwing(ctx, s) {
  if (s.t < 0) return;
  var prog = clamp(s.t / s.dur, 0, 1);
  var alpha = Math.max(0, 1 - prog * prog);
  var r = s.range * (0.72 + 0.28 * prog);
  var half = s.arc / 2;
  ctx.save(); ctx.translate(s.x, s.y);
  if (s.arc >= 6.2) {
    // 회전 베기
    ctx.rotate(s.ang + prog * 1.4);
    ctx.strokeStyle = Art.rgba(s.color, alpha * 0.85); ctx.lineWidth = 13 * (1 - prog * 0.4); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 1.5); ctx.stroke();
    ctx.strokeStyle = Art.rgba(s.accent, alpha); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0.1, Math.PI * 1.3); ctx.stroke();
  } else if (s.arc <= 0.95) {
    // 찌르기
    ctx.rotate(s.ang);
    var len = r * (0.5 + 0.5 * prog);
    ctx.fillStyle = Art.rgba(s.color, alpha * 0.75);
    ctx.beginPath(); ctx.moveTo(len * 0.25, 0); ctx.lineTo(len, -10 * (1 - prog * 0.5)); ctx.lineTo(len * 1.04, 0); ctx.lineTo(len, 10 * (1 - prog * 0.5)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = Art.rgba(s.accent, alpha); ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(len * 0.3, 0); ctx.lineTo(len * 1.02, 0); ctx.stroke();
    ctx.fillStyle = Art.rgba(s.accent, alpha * 0.9); Art.ell(ctx, len, 0, 6, 6); ctx.fill();
  } else {
    // 호 베기: 바깥 호 + 안쪽 초승달
    var dir = s.dir || 1;
    var a0 = s.ang - half, a1 = s.ang + half;
    var sweep = a0 + (a1 - a0) * Math.min(1, prog * 1.25);
    var startA = s.ang - half;
    ctx.fillStyle = Art.rgba(s.color, alpha * 0.55);
    ctx.beginPath();
    ctx.arc(0, 0, r, startA, sweep, false);
    ctx.arc(0, 0, r * 0.52, sweep, startA, true);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = Art.rgba(s.accent, alpha); ctx.lineWidth = 4 + (s.heavy ? 3 : 0); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.94, startA, sweep, false); ctx.stroke();
    if (s.heavy) {
      ctx.strokeStyle = Art.rgba(s.accent, alpha * 0.55); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.78, startA + 0.1, sweep, false); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawEnemyBullet(ctx, b) {
  ctx.save(); ctx.translate(b.x, b.y);
  ctx.fillStyle = Art.rgba(b.color, 0.28); Art.ell(ctx, 0, 0, b.r * 2.0, b.r * 2.0); ctx.fill();
  ctx.fillStyle = b.color; Art.ell(ctx, 0, 0, b.r, b.r); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; Art.ell(ctx, -b.r * 0.2, -b.r * 0.2, b.r * 0.42, b.r * 0.42); ctx.fill();
  if (b.kind === 'orb') {
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; Art.ell(ctx, 0, 0, b.r * 1.35 + Math.sin(b.t * 12) * 2, b.r * 1.35 + Math.sin(b.t * 12) * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawFriendlyBullet(ctx, b) {
  ctx.save(); ctx.translate(b.x, b.y);
  var ang = Math.atan2(b.vy, b.vx);
  if (b.kind === 'wind') {
    ctx.rotate(ang);
    ctx.fillStyle = Art.rgba(b.color, 0.9);
    ctx.beginPath(); ctx.arc(-10, 0, 22, -0.7, 0.7); ctx.arc(10, 0, 16, 0.7, -0.7, true); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(-10, 0, 22, -0.6, 0.6); ctx.stroke();
  } else if (b.kind === 'talisman') {
    ctx.rotate(b.t * 12);
    ctx.fillStyle = 'rgba(255,190,110,0.35)'; Art.ell(ctx, 0, 0, 20, 20); ctx.fill();
    ctx.fillStyle = '#ffe08a'; Art.rr(ctx, -7, -12, 14, 24, 3); ctx.fill();
    ctx.fillStyle = '#c0392b'; Art.rr(ctx, -3, -8, 6, 16, 2); ctx.fill();
  } else {
    ctx.rotate(b.t * 10);
    ctx.fillStyle = 'rgba(255,224,138,0.4)'; Art.ell(ctx, 0, 0, 18, 18); ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath(); for (var s = 0; s < 4; s++) { var a = s * Math.PI / 2; ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.lineTo(Math.cos(a + 0.78) * 4, Math.sin(a + 0.78) * 4); } ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawParticle(ctx, q) {
  var k = 1 - q.t / q.life;
  ctx.save(); ctx.globalAlpha = Math.max(0, k);
  if (q.kind === 'star') {
    ctx.translate(q.x, q.y); ctx.rotate(q.t * 6);
    ctx.fillStyle = q.color;
    ctx.beginPath(); ctx.moveTo(0, -q.size * 1.6); ctx.lineTo(q.size * 0.45, -q.size * 0.4); ctx.lineTo(q.size * 1.6, 0); ctx.lineTo(q.size * 0.45, q.size * 0.4); ctx.lineTo(0, q.size * 1.6); ctx.lineTo(-q.size * 0.45, q.size * 0.4); ctx.lineTo(-q.size * 1.6, 0); ctx.lineTo(-q.size * 0.45, -q.size * 0.4); ctx.closePath(); ctx.fill();
  } else if (q.kind === 'dust') {
    ctx.fillStyle = q.color; Art.ell(ctx, q.x, q.y, q.size * (1.4 - k * 0.4), q.size * (1.4 - k * 0.4)); ctx.fill();
  } else {
    ctx.fillStyle = q.color; Art.ell(ctx, q.x, q.y, q.size * (0.4 + k * 0.6), q.size * (0.4 + k * 0.6)); ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------------------------ 메인 렌더 */
function render() {
  var ctx = G.ctx, vw = G.vw, vh = G.vh;
  ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  ctx.clearRect(0, 0, vw, vh);
  if (!G.world || !G.player) { ctx.fillStyle = '#bfe6e8'; ctx.fillRect(0, 0, vw, vh); return; }
  var world = G.world, era = ERAS[G.era], t = G.t, cam = G.camera, zoom = cam.zoom;
  var camX = cam.x, camY = cam.y;
  var sh = cam.shakeT > 0 ? cam.shake : 0;
  var sx = (Math.random() - 0.5) * sh, sy = (Math.random() - 0.5) * sh;
  ctx.setTransform(G.dpr * zoom, 0, 0, G.dpr * zoom, -(camX + sx) * G.dpr * zoom, -(camY + sy) * G.dpr * zoom);

  // 1) 지형 (보이는 영역만 잘라 그리기)
  var x0 = Math.max(0, Math.floor(camX - 30)), y0 = Math.max(0, Math.floor(camY - 30));
  var x1 = Math.min(WORLD_W, Math.ceil(camX + vw / zoom + 30)), y1 = Math.min(WORLD_H, Math.ceil(camY + vh / zoom + 30));
  if (world.terrain && x1 > x0 && y1 > y0) ctx.drawImage(world.terrain, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);

  // 2) 물결 반짝임
  for (var w = 0; w < world.waters.length; w++) {
    var ww = world.waters[w];
    if (ww.x + ww.rx < camX || ww.x - ww.rx > camX + vw / zoom || ww.y + ww.ry < camY || ww.y - ww.ry > camY + vh / zoom) continue;
    ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (var s = 0; s < 6; s++) {
      var ph = t * 1.2 + s * 1.3;
      var lx = ww.x + Math.sin(ph * 0.6 + s * 2.1) * ww.rx * 0.6, ly = ww.y + Math.cos(ph * 0.5 + s * 1.7) * ww.ry * 0.6;
      var lw = 10 + Math.sin(ph) * 6;
      ctx.beginPath(); ctx.moveTo(lx - lw, ly); ctx.quadraticCurveTo(lx, ly - 4, lx + lw, ly); ctx.stroke();
    }
    ctx.restore();
  }

  // 3) 결계 룬 (회전)
  var ar = world.arena;
  ctx.save(); ctx.translate(ar.x, ar.y); ctx.rotate(t * 0.15);
  ctx.strokeStyle = Art.rgba(era.theme.accent2, 0.32); ctx.lineWidth = 5; ctx.setLineDash([20, 16]);
  ctx.beginPath(); ctx.arc(0, 0, ar.r - 12, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  if (G.boss && !G.boss.dead) {
    ctx.save(); ctx.strokeStyle = Art.rgba(era.theme.accent, 0.35 + Math.sin(t * 4) * 0.15); ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(ar.x, ar.y, ar.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }

  // 4) 제단 · 숨은 빛기둥 · 송신탑
  for (var a = 0; a < G.altars.length; a++) {
    var al = G.altars[a];
    // 화면 안에 있을 때만
    if (al.x < camX - 120 || al.x > camX + vw / zoom + 120 || al.y < camY - 240 || al.y > camY + vh / zoom + 120) continue;
    if (al.revealed && !al.done) { ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(t * 5) * 0.3; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; Art.ell(ctx, al.x, al.y + 4, 62 + Math.sin(t * 4) * 5, 34); ctx.stroke(); ctx.restore(); }
    Art.drawAltar(ctx, al, t);
  }
  for (var h = 0; h < G.hiddenLights.length; h++) {
    var hl = G.hiddenLights[h];
    if (hl.taken || !hl.revealed) continue;
    var gl = 0.6 + Math.sin(t * 4 + hl.x) * 0.3;
    var lg = ctx.createLinearGradient(0, hl.y - 120, 0, hl.y);
    lg.addColorStop(0, 'rgba(255,225,130,0)'); lg.addColorStop(1, 'rgba(255,225,130,' + (0.45 * gl) + ')');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(hl.x - 18, hl.y); ctx.lineTo(hl.x - 8, hl.y - 120); ctx.lineTo(hl.x + 8, hl.y - 120); ctx.lineTo(hl.x + 18, hl.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,235,160,' + gl + ')'; Art.ell(ctx, hl.x, hl.y - 16, 12, 12); ctx.fill();
    ctx.fillStyle = '#fff8d8'; Art.ell(ctx, hl.x, hl.y - 16, 6, 6); ctx.fill();
  }
  Art.drawTower(ctx, G.era, ar.x, ar.y - 30, t, era.theme.propPalette);

  // 5) 텔레그래프 · 장판
  for (var tg = 0; tg < G.telegraphs.length; tg++) drawTelegraph(ctx, G.telegraphs[tg]);
  for (var zn = 0; zn < G.zones.length; zn++) drawZone(ctx, G.zones[zn], t);

  // 6) 보스 광선
  if (G.boss && G.boss.beam) {
    var bm = G.boss.beam, b0 = G.boss;
    ctx.save(); ctx.translate(b0.x, b0.y - 20); ctx.rotate(bm.ang);
    var bg = ctx.createLinearGradient(0, 0, bm.len, 0);
    bg.addColorStop(0, 'rgba(255,255,255,0.95)'); bg.addColorStop(0.6, Art.rgba(bm.color, 0.85)); bg.addColorStop(1, Art.rgba(bm.color, 0));
    ctx.fillStyle = bg; Art.rr(ctx, 0, -bm.w / 2, bm.len, bm.w, bm.w / 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; Art.rr(ctx, 0, -4, bm.len * 0.92, 8, 4); ctx.fill();
    ctx.restore();
  }
  if (G.boss && G.boss.laserLines) { /* (확장 여지) */ }

  // 7) 픽업 · 상자
  for (var pk = 0; pk < G.pickups.length; pk++) drawPickup(ctx, G.pickups[pk], t);
  for (var ch = 0; ch < G.chests.length; ch++) {
    var c = G.chests[ch];
    if (c.x < camX - 80 || c.x > camX + vw / zoom + 80 || c.y < camY - 80 || c.y > camY + vh / zoom + 80) continue;
    drawChest(ctx, c, t);
  }

  // 8) y정렬 액터 (소품 · NPC · 적 · 메아리 · 보스 · 주인공)
  var actors = [];
  for (var pi = 0; pi < world.props.length; pi++) {
    var pr = world.props[pi];
    if (pr.x < camX - 120 || pr.x > camX + vw / zoom + 120 || pr.y < camY - 180 || pr.y > camY + vh / zoom + 120) continue;
    actors.push({ y: pr.y, type: 'prop', o: pr });
  }
  if (world.breakables) for (var po = 0; po < world.breakables.length; po++) {
    var pt0 = world.breakables[po];
    if (pt0.dead) continue;
    if (pt0.x < camX - 60 || pt0.x > camX + vw / zoom + 60 || pt0.y < camY - 60 || pt0.y > camY + vh / zoom + 60) continue;
    actors.push({ y: pt0.y, type: 'pot', o: pt0 });
  }
  for (var ni = 0; ni < G.npcs.length; ni++) actors.push({ y: G.npcs[ni].y, type: 'npc', o: G.npcs[ni] });
  for (var ei = 0; ei < G.enemies.length; ei++) if (!G.enemies[ei].dead) actors.push({ y: G.enemies[ei].y, type: 'enemy', o: G.enemies[ei] });
  for (var ec = 0; ec < G.echoes.length; ec++) if (!G.echoes[ec].dead) actors.push({ y: G.echoes[ec].y, type: 'echo', o: G.echoes[ec] });
  if (G.boss && !G.boss.dead) actors.push({ y: G.boss.y, type: 'boss', o: G.boss });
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
      // 공격 예고 표시
      if (o.windT > 0) {
        if (o.ai === 'melee' || o.ai === 'fast') {
          ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.aimA); ctx.fillStyle = 'rgba(255,90,90,0.28)';
          ctx.beginPath(); ctx.moveTo(o.r * 0.6, 0); ctx.arc(0, 0, o.r + 46, -0.5, 0.5); ctx.closePath(); ctx.fill(); ctx.restore();
        } else if (o.ai === 'ranged') {
          ctx.save(); ctx.strokeStyle = 'rgba(255,120,90,0.65)'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
          ctx.beginPath(); ctx.moveTo(o.x, o.y - o.r * 0.7); ctx.lineTo(o.x + Math.cos(o.aimA) * 320, o.y - o.r * 0.7 + Math.sin(o.aimA) * 320); ctx.stroke(); ctx.restore();
        }
      }
      if (o.stunT > 0) {
        ctx.save(); ctx.fillStyle = '#ffe066';
        for (var st = 0; st < 3; st++) { var sa = t * 5 + st * 2.1; Art.ell(ctx, o.x + Math.cos(sa) * 14, o.y - o.r * 2 - 8 + Math.sin(sa) * 4, 3.5, 3.5); ctx.fill(); }
        ctx.restore();
      }
      if (o.hp < o.maxHp) {
        var bw = 36, bx = o.x - bw / 2, by = o.y - o.r * 2.6 - 8;
        ctx.fillStyle = 'rgba(30,30,50,0.55)'; Art.rr(ctx, bx, by, bw, 5, 2.5); ctx.fill();
        ctx.fillStyle = '#ff7a7a'; Art.rr(ctx, bx, by, bw * Math.max(0, o.hp / o.maxHp), 5, 2.5); ctx.fill();
      }
    } else if (ac.type === 'echo') {
      Art.drawBoss(ctx, o, t);
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#7a5fd0'; Art.ell(ctx, o.x, o.y - 8, o.r * 1.2, o.r * 0.9); ctx.fill(); ctx.restore();
      if (o.hp < o.maxHp) {
        var ew = 46, ex = o.x - ew / 2, ey = o.y - o.r * 2.7 - 6;
        ctx.fillStyle = 'rgba(30,30,50,0.55)'; Art.rr(ctx, ex, ey, ew, 5, 2.5); ctx.fill();
        ctx.fillStyle = '#b9a4ff'; Art.rr(ctx, ex, ey, ew * Math.max(0, o.hp / o.maxHp), 5, 2.5); ctx.fill();
      }
      ctx.save(); ctx.font = '700 11px Jua, Galmuri11, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(o.name, o.x, ey - 5); ctx.restore();
    } else if (ac.type === 'boss') {
      // 보스 오라
      ctx.save(); ctx.globalAlpha = 0.4 + Math.sin(t * 5) * 0.15;
      ctx.strokeStyle = era.boss.accent; ctx.lineWidth = 4;
      Art.ell(ctx, o.x, o.y - 4, o.r * 1.9 + Math.sin(t * 4) * 5, o.r * 0.7); ctx.stroke(); ctx.restore();
      Art.drawBoss(ctx, o, t);
    } else if (ac.type === 'player') {
      for (var gI = 0; gI < p.ghosts.length; gI++) drawGhost(ctx, p.ghosts[gI], 1);
      // 무적 깜빡임
      if (p.invuln > 0 && p.hitT > 0) { ctx.save(); ctx.globalAlpha = 0.65; }
      Art.drawPlayer(ctx, p, t);
      if (p.invuln > 0 && p.hitT > 0) ctx.restore();
      // 회피 쿨다운 링
      if (p.dodgeCd > 0) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y + 4, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.dodgeCd / (0.9 * Math.max(0.35, G.stats.dodgeCdMul)))); ctx.stroke(); ctx.restore();
      }
    }
  }

  // 9) 스윙 · 탄막
  for (var sw = 0; sw < G.swings.length; sw++) drawSwing(ctx, G.swings[sw]);
  for (var fb = 0; fb < G.fbullets.length; fb++) drawFriendlyBullet(ctx, G.fbullets[fb]);
  for (var eb = 0; eb < G.ebullets.length; eb++) drawEnemyBullet(ctx, G.ebullets[eb]);

  // 10) 링 · 전기 · 파티클
  for (var rg = 0; rg < G.rings.length; rg++) {
    var r = G.rings[rg]; if (r.t < 0) continue;
    var rp = clamp(r.t / r.dur, 0, 1);
    ctx.save(); ctx.globalAlpha = 1 - rp; ctx.strokeStyle = r.color; ctx.lineWidth = r.lw * (1 - rp * 0.6);
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r + (r.maxR - r.r) * (1 - Math.pow(1 - rp, 2)), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  if (G.effects) {
    for (var ef = 0; ef < G.effects.length; ef++) {
      var e = G.effects[ef];
      if (e.kind === 'bolt') {
        ctx.save(); ctx.globalAlpha = 1 - e.t / e.life; ctx.strokeStyle = e.color; ctx.lineWidth = 4; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(e.x1, e.y1);
        var segs = 5;
        for (var sg = 1; sg < segs; sg++) { var u = sg / segs; ctx.lineTo(lerp(e.x1, e.x2, u) + rand(-14, 14), lerp(e.y1, e.y2, u) + rand(-14, 14)); }
        ctx.lineTo(e.x2, e.y2); ctx.stroke(); ctx.restore();
      }
    }
  }
  for (var pt = 0; pt < G.particles.length; pt++) drawParticle(ctx, G.particles[pt]);
  // 11) 분위기 파티클
  drawAmbient(ctx);
  // 12) 데미지 텍스트
  for (var tx = 0; tx < G.texts.length; tx++) {
    var tt = G.texts[tx], k = 1 - tt.t / tt.life;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, k * 1.6));
    ctx.font = '700 ' + tt.size + 'px Jua, Galmuri11, sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,26,40,0.75)'; ctx.strokeText(tt.str, tt.x, tt.y);
    ctx.fillStyle = tt.color; ctx.fillText(tt.str, tt.x, tt.y);
    ctx.restore();
  }

  // 화면 플래시 (파동 등)
  ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  if (G.camera.flash > 0) { ctx.fillStyle = 'rgba(255,240,190,' + (G.camera.flash * 0.55) + ')'; ctx.fillRect(0, 0, vw, vh); }
  // 모서리 부드러운 비네트 (밝은 색조 — 캄캄함 금지)
  var vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.42, vw / 2, vh / 2, Math.max(vw, vh) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,30,60,0.16)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
}
