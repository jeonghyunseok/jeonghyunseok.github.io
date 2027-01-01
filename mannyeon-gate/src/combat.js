/* 만년의 문 — 전투 (주인공 · 무기 6종 · 적 AI · 탄막 · 봉인 파열 · 유물/퍽 효과) */
'use strict';

/* ------------------------------------------------ 공용 효과 헬퍼 */
function shake(amt) { G.camera.shake = Math.max(G.camera.shake, amt); G.camera.shakeT = Math.max(G.camera.shakeT, 0.22); }
function addText(x, y, str, color, size, crit) {
  G.texts.push({ x: x + rand(-8, 8), y: y, str: String(str), color: color || '#fff', size: size || 16, t: 0, life: crit ? 0.85 : 0.65, vy: crit ? -62 : -48 });
  if (G.texts.length > 60) G.texts.shift();
}
function addParticle(x, y, vx, vy, life, size, color, kind, grav) {
  if (G.particles.length > 520) return;
  G.particles.push({ x: x, y: y, vx: vx, vy: vy, t: 0, life: life, size: size, color: color, kind: kind || 'spark', grav: grav || 0 });
}
function addRing(x, y, maxR, color, dur, lw) {
  G.rings.push({ x: x, y: y, r: 6, maxR: maxR, t: 0, dur: dur || 0.4, color: color || '#ffd166', lw: lw || 6 });
}
function spawnSparks(x, y, n, color) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2, sp = rand(60, 260);
    addParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 40, rand(0.22, 0.5), rand(2, 5), color, Math.random() < 0.3 ? 'star' : 'spark', 320);
  }
}
function toast(msg, ms) {
  if (window.showToast) window.showToast(msg, ms);
}
function addGauge(n) {
  var p = G.player; if (!p) return;
  p.gauge = clamp(p.gauge + n, 0, 100);
}
function heal(n) {
  var p = G.player; if (!p || n <= 0) return;
  var before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + n);
  if (Math.round(p.hp) > Math.round(before) && n >= 8) addText(p.x, p.y - 34, '+' + Math.round(p.hp - before), '#7ef0a0', 16);
}

/* ------------------------------------------------ 픽업 */
function dropPickups(x, y, xp, gold) {
  var S = G.stats;
  var n = clamp(Math.round(xp / 5), 1, 3);
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2, sp = rand(40, 120);
    G.pickups.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, type: 'xp', val: Math.max(1, Math.round(xp / n)), t: 0 });
  }
  if (gold && Math.random() < 0.75) {
    G.pickups.push({ x: x, y: y, vx: rand(-60, 60), vy: rand(-60, 60), type: 'coin', val: Math.round((2 + Math.random() * 3) * S.goldMul), t: 0 });
  }
  if (Math.random() < 0.11) {
    G.pickups.push({ x: x, y: y, vx: rand(-40, 40), vy: rand(-40, 40), type: 'heart', val: 10, t: 0 });
  }
}

/* 장비 획득 토스트 + 인벤토리 */
function giveLootItem(inst, tag) {
  if (typeof EquipSys === 'undefined' || !inst) return;
  EquipSys.addItem(inst);
  var r = EquipSys.rarityOf(inst);
  toast((tag || '🎁') + ' 장비 획득: ' + EquipSys.itemName(inst) + ' — ☰ 메뉴 > 장비에서 장착·강화', 2800);
  if (G.player) addText(G.player.x, G.player.y - 52, '장비!', r.color, 15, true);
  if (r.id === 'legend' || r.id === 'epic') { Sfx.sfx('relic'); addRing(G.player.x, G.player.y, 120, r.color, 0.5, 6); }
}

/* ------------------------------------------------ 주인공 공격 */
function doPlayerAttack() {
  var p = G.player, S = G.stats, w = WEAPONS[G.weapon];
  var heavy = p.combo === 2;
  p.combo = (p.combo + 1) % 3;
  p.comboT = 0.9;
  p.atkCd = w.cd * (heavy ? 1.4 : 1.0);
  p.atkCount++;
  // 조준 보정: 110px 안의 가장 가까운 적 쪽으로 살짝 회전
  var aimed = null, best = 150;
  var targets = allTargets();
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i]; var d = dist(p.x, p.y, t.x, t.y);
    if (d < best) { best = d; aimed = t; }
  }
  if (aimed) p.face = approachAngle(p.face, Math.atan2(aimed.y - p.y, aimed.x - p.x), 0.8);
  var ang = p.face;
  var heavyScale = heavy ? (1 + (w.heavy - 1) * S.heavyMul + (S.heavyMul - 1)) : 1;
  var dmg = ATTACK_BASE * w.dmg * heavyScale * S.atkMul;
  var range = w.range * (heavy ? 1.16 : 1);
  var arc = w.arc * (heavy ? 1.12 : 1);
  G.swings.push({
    x: p.x, y: p.y, ang: ang, arc: arc, range: range, t: 0, dur: heavy ? 0.25 : 0.18,
    dmg: dmg, weapon: w, heavy: heavy, hit: [], follow: true, color: w.color, accent: w.accent, dir: (p.combo % 2 ? 1 : -1), crit: false
  });
  // 전진
  moveWithSlide(p, Math.cos(ang) * (heavy ? 12 : 7), Math.sin(ang) * (heavy ? 12 : 7));
  Sfx.sfx(heavy ? 'slash3' : (p.combo === 1 ? 'slash2' : 'slash1'));
  // 무기별 특수
  if (w.kind === 'fan') {
    for (var k = -1; k <= 1; k++) {
      var a2 = ang + k * 0.34;
      G.fbullets.push({ x: p.x + Math.cos(a2) * 20, y: p.y + Math.sin(a2) * 20, vx: Math.cos(a2) * 470, vy: Math.sin(a2) * 470, r: 14, dmg: dmg * 0.75, t: 0, life: 0.75, color: w.color, kind: 'wind', ang: a2, hit: [] });
    }
  } else if (w.kind === 'talisman') {
    G.fbullets.push({ x: p.x + Math.cos(ang) * 18, y: p.y + Math.sin(ang) * 18, vx: Math.cos(ang) * 430, vy: Math.sin(ang) * 430, r: 11, dmg: dmg, t: 0, life: 1.4, color: w.color, kind: 'talisman', homing: 5.2, hit: [] });
  } else if (w.chain) {
    // 번개 연쇄: 주변 다른 적 1명에게
    var src = aimed || { x: p.x + Math.cos(ang) * 70, y: p.y + Math.sin(ang) * 70 };
    var chained = null, bd = 190;
    for (var q = 0; q < targets.length; q++) {
      var tt = targets[q]; if (tt === aimed) continue;
      var dd = dist(src.x, src.y, tt.x, tt.y);
      if (dd < bd) { bd = dd; chained = tt; }
    }
    if (chained) {
      G.effects = G.effects || [];
      G.effects.push({ kind: 'bolt', x1: src.x, y1: src.y, x2: chained.x, y2: chained.y, t: 0, life: 0.22, color: '#ffe08a' });
      dealDamage(chained, dmg * 0.55, { noCrit: true, fromX: p.x, fromY: p.y, knock: 0.2 });
      Sfx.sfx('thunder');
    }
  }
  // 분신 부적: 일정 타수마다 분신이 함께 베기
  if (S.flags.clone && p.atkCount % S.cloneEvery === 0) {
    var cang = ang + (Math.random() < 0.5 ? 0.9 : -0.9);
    G.swings.push({ x: p.x, y: p.y, ang: cang, arc: arc, range: range * 0.95, t: -0.08, dur: 0.22, dmg: dmg * 0.7, weapon: w, heavy: false, hit: [], follow: true, color: '#b9a4ff', accent: '#ffffff', dir: 1, ghost: true });
    addText(p.x, p.y - 40, '분신!', '#c7b3ff', 14);
  }
}

function allTargets() {
  var arr = [];
  for (var i = 0; i < G.enemies.length; i++) if (!G.enemies[i].dead) arr.push(G.enemies[i]);
  for (var j = 0; j < G.phantoms.length; j++) if (!G.phantoms[j].dead) arr.push(G.phantoms[j]);
  if (G.boss && !G.boss.dead && !G.boss.intro) arr.push(G.boss);
  return arr;
}

function updateSwings(dt) {
  var p = G.player;
  for (var i = G.swings.length - 1; i >= 0; i--) {
    var s = G.swings[i];
    s.t += dt;
    if (s.follow) { s.x = p.x; s.y = p.y; }
    if (s.t >= 0.02 && s.t <= s.dur * 0.8) {
      var targets = allTargets();
      for (var j = 0; j < targets.length; j++) {
        var tg = targets[j];
        if (s.hit.indexOf(tg) >= 0) continue;
        var dx = tg.x - s.x, dy = tg.y - s.y, d = Math.hypot(dx, dy) || 0.01;
        if (d > s.range + tg.r) continue;
        var da = Math.abs(angDiff(Math.atan2(dy, dx), s.ang));
        if (s.arc >= 6.2 || da <= s.arc / 2 + Math.atan2(tg.r * 0.8, Math.max(d, 1)) + 0.12) {
          s.hit.push(tg);
          dealDamage(tg, s.dmg, { fromX: s.x, fromY: s.y, knock: (s.weapon.knock || 1) * (s.heavy ? 1.35 : 1), heavy: s.heavy });
        }
      }
      // 파괴 소품(항아리)
      if (G.world && G.world.breakables) {
        for (var bq = 0; bq < G.world.breakables.length; bq++) {
          var pot = G.world.breakables[bq];
          if (pot.dead || s.hit.indexOf(pot) >= 0) continue;
          var pdx = pot.x - s.x, pdy = pot.y - s.y, pd = Math.hypot(pdx, pdy) || 0.01;
          if (pd > s.range + 16) continue;
          var pda = Math.abs(angDiff(Math.atan2(pdy, pdx), s.ang));
          if (s.arc >= 6.2 || pda <= s.arc / 2 + 0.3) { s.hit.push(pot); breakPot(pot); }
        }
      }
    }
    if (s.t > s.dur + 0.06) G.swings.splice(i, 1);
  }
}

/* ------------------------------------------------ 데미지 */
function dealDamage(target, base, opts) {
  opts = opts || {};
  if (!target || target.dead) return;
  if (target.isBoss && (target.intro || target.invulnT > 0)) return;
  var S = G.stats;
  var crit = !opts.noCrit && Math.random() < S.crit;
  var dmg = base * (crit ? S.critMul : 1) * (opts.mult || 1);
  dmg = Math.max(1, Math.round(dmg));
  target.hp -= dmg;
  target.hitT = 0.18;
  if (target.isEnemy || target.isPhantom) { target.aggro = true; target.aggroT = 6; }
  var txtCol = opts.ally ? '#9fe6ff' : (crit ? '#ffd84d' : '#ffffff');
  addText(target.x, target.y - target.r * 1.5, (crit ? '✦' : '') + dmg, txtCol, opts.ally ? 14 : (crit ? 23 : 16), crit && !opts.ally);
  spawnSparks(target.x, target.y - target.r * 0.8, crit ? 13 : (opts.ally ? 4 : 7), crit ? '#ffe066' : (opts.ally ? '#9fe6ff' : (target.color || '#fff')));
  G.hitStop = Math.max(G.hitStop, crit ? 0.05 : (opts.ally ? 0.012 : 0.024));
  shake(crit ? 5.2 : (opts.ally ? 1.2 : 2.2));
  Sfx.sfx(target.isBoss ? 'bossHit' : (crit ? 'crit' : 'hit'));
  if (!opts.ally) addGauge((crit ? 8 : 6) * S.gaugeMul);
  if (S.hitHeal) heal(S.hitHeal);
  // 넉백
  if (opts.knock && !target.isBoss && !target.dummy && (target.isEnemy || target.isPhantom)) {
    var a = Math.atan2(target.y - (opts.fromY || 0), target.x - (opts.fromX || 0));
    var force = 250 * opts.knock * (target.ai === 'tank' ? 0.35 : 1) * (target.isPhantom ? 0.4 : 1);
    target.kx = (target.kx || 0) + Math.cos(a) * force;
    target.ky = (target.ky || 0) + Math.sin(a) * force;
  }
  // 여우구슬: 치명타 폭발
  if (crit && S.flags.critboom) {
    var R = 84 * S.boomMul + 30;
    addRing(target.x, target.y, R, '#ffb347', 0.3, 5);
    var others = allTargets();
    for (var i = 0; i < others.length; i++) {
      var o = others[i]; if (o === target) continue;
      if (dist(o.x, o.y, target.x, target.y) < R + o.r) dealDamage(o, dmg * 0.5, { noCrit: true, fromX: target.x, fromY: target.y, knock: 0.5 });
    }
    if (S.boomHeal) heal(S.boomHeal);
    Sfx.sfx('explode');
  }
  if (target.isBoss) {
    if (target.hp <= 0) bossDefeated(target);
    return;
  }
  if (target.hp <= 0) killTarget(target);
}

function killTarget(t) {
  if (t.dead) return;
  t.dead = true;
  var S = G.stats;
  var isPhantom = !!t.isPhantom;
  Sfx.sfx(isPhantom ? 'explode' : 'enemyDie');
  spawnSparks(t.x, t.y - t.r * 0.8, isPhantom ? 24 : 14, t.color || '#fff');
  addRing(t.x, t.y, t.r * 3, t.color || '#fff', 0.32, 4);
  if (!isPhantom) {
    G.kills++;
    addGauge(10 * S.gaugeMul);
    dropPickups(t.x, t.y, t.xp || 8, true);
    heal(S.leechFlat + S.leechPct * G.player.maxHp);
    // 장비 드랍 (일반 몬스터도 낮은 확률로)
    if (typeof EquipSys !== 'undefined' && !t.dummy && Math.random() < 0.18 + G.era * 0.01) {
      giveLootItem(EquipSys.rollItem(G.era), '🎁');
    }
    // 동료 자동 합류
    if (typeof CompanionSystem !== 'undefined') CompanionSystem.onKill(t);
  } else {
    addGauge(12 * S.gaugeMul);
    dropPickups(t.x, t.y, 14, false);
  }
}

function breakPot(pot) {
  if (pot.dead) return;
  pot.dead = true;
  Sfx.sfx('smash');
  spawnSparks(pot.x, pot.y - 12, 10, '#c98a52');
  addRing(pot.x, pot.y, 44, '#e2a23b', 0.25, 4);
  for (var i = 0; i < 3; i++) {
    G.pickups.push({ x: pot.x, y: pot.y, vx: rand(-90, 90), vy: rand(-90, 90), type: 'coin', val: Math.round((1 + Math.random() * 2) * G.stats.goldMul), t: 0 });
  }
  if (Math.random() < 0.28) G.pickups.push({ x: pot.x, y: pot.y, vx: rand(-40, 40), vy: rand(-40, 40), type: 'heart', val: 8, t: 0 });
  else if (Math.random() < 0.35) addGauge(8 * G.stats.gaugeMul);
}

/* ------------------------------------------------ 주인공 피격 */
function hurtPlayer(dmg) {
  var p = G.player;
  if (!p || G.scene !== 'play' || G.modal) return;
  if (G.flags.god) return;
  if (p.invuln > 0 || p.dodgeT > 0) return;
  var d = Math.max(1, Math.round(dmg * G.stats.dmgTakenMul));
  p.hp -= d;
  p.invuln = 0.85 + G.stats.invulnBonus;
  p.hitT = 0.25;
  p.combo = 0;
  G.hitStop = Math.max(G.hitStop, 0.055);
  shake(6.5);
  addText(p.x, p.y - 36, '-' + d, '#ff6b6b', 19);
  spawnSparks(p.x, p.y - 16, 10, '#ff8a8a');
  Sfx.sfx('hurt');
  if (p.hp <= 0) playerDown();
}

function playerDown() {
  var p = G.player;
  if (G.stats.flags.revive && !p.reviveUsed) {
    p.reviveUsed = true;
    p.hp = Math.round(p.maxHp * G.stats.revivePct);
    p.invuln = 2.6;
    addRing(p.x, p.y, 180, '#7ec8e3', 0.6, 8);
    spawnSparks(p.x, p.y - 20, 26, '#9fe6ff');
    addText(p.x, p.y - 42, '생명수!', '#9fe6ff', 22, true);
    toast('🧪 바리데기의 생명수 — 다시 일어섰다!', 2200);
    Sfx.sfx('heal'); Sfx.sfx('relic');
    return;
  }
  G.deaths++;
  p.hp = Math.round(p.maxHp * 0.6);
  p.invuln = 2.8;
  p.dodgeT = 0; p.dodgeCd = 0;
  p.x = G.world.spawn.x; p.y = G.world.spawn.y;
  G.ebullets.length = 0; G.telegraphs.length = 0; G.zones.length = 0; G.swings.length = 0;
  if (G.boss && !G.boss.dead) resetBoss();
  addRing(p.x, p.y, 130, '#ffd166', 0.5, 7);
  toast('✨ 체크포인트에서 다시 일어났다 — 유물은 그대로', 2400);
  Sfx.sfx('warp');
}

/* ------------------------------------------------ 봉인 파열 (Q) */
function fireBurst() {
  var p = G.player, S = G.stats;
  p.gauge = 0;
  p.pulseAnim = 0.5;
  var R = 260 * S.pulseR;
  var dmg = 46 * S.pulseDmg * S.atkMul;
  addRing(p.x, p.y, R, '#ffd166', 0.55, 12);
  addRing(p.x, p.y, R * 0.72, '#fff2b0', 0.42, 7);
  addRing(p.x, p.y, R * 1.12, '#ffb347', 0.68, 4);
  G.camera.flash = 0.35;
  shake(8.5);
  G.hitStop = Math.max(G.hitStop, 0.07);
  Sfx.sfx('burst');
  // 적 피해 + 기절
  var targets = allTargets();
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (dist(p.x, p.y, t.x, t.y) < R + t.r) {
      if (t.isBoss) {
        dealDamage(t, dmg * 0.85, { fromX: p.x, fromY: p.y, knock: 0 });
        t.stunT = Math.max(t.stunT || 0, 0.4);
      } else {
        dealDamage(t, dmg, { fromX: p.x, fromY: p.y, knock: 1.2 });
        if (!t.dead) t.stunT = Math.max(t.stunT || 0, 2.2 + S.stunAdd);
      }
      addParticle(t.x, t.y - t.r, 0, -40, 0.5, 6, '#ffe08a', 'star');
    }
  }
  // 탄막 소거
  for (var b = G.ebullets.length - 1; b >= 0; b--) {
    var eb = G.ebullets[b];
    if (dist(p.x, p.y, eb.x, eb.y) < R) {
      spawnSparks(eb.x, eb.y, 3, eb.color || '#ffd166');
      G.ebullets.splice(b, 1);
    }
  }
  // 제단·숨은 빛기둥 드러내기
  for (var a = 0; a < G.altars.length; a++) {
    var al = G.altars[a];
    if (al.done) continue;
    var da = dist(p.x, p.y, al.x, al.y);
    if (da < R + 120) { al.revealed = true; }
    if (da < R) { /* 제단이 봉인 파열에 반응해 바로 열림 */ if (window.openLegendEvent) window.openLegendEvent(al); }
  }
  for (var h = 0; h < G.hiddenLights.length; h++) {
    var hl = G.hiddenLights[h];
    if (!hl.taken && dist(p.x, p.y, hl.x, hl.y) < R * 2.4) { hl.revealed = true; addText(hl.x, hl.y - 20, '빛기둥!', '#ffe08a', 15); }
  }
  // 파괴 소품
  if (G.world && G.world.breakables) {
    for (var pb = 0; pb < G.world.breakables.length; pb++) {
      var pot2 = G.world.breakables[pb];
      if (!pot2.dead && dist(p.x, p.y, pot2.x, pot2.y) < R) breakPot(pot2);
    }
  }
  // 봉인 회복
  if (S.pulseHeal) heal(S.pulseHeal);
  // 쓰러진 동료도 봉인 파열로 되살아난다
  if (typeof CompanionSystem !== 'undefined') CompanionSystem.reviveAll(0.4);
  // 봉인 폭발 퍽
  if (S.blast > 0) {
    G.rings.push({ x: p.x, y: p.y, r: 6, maxR: R * 1.35, t: -0.14, dur: 0.55, color: '#ff8a5c', lw: 8, blast: true, dmg: dmg * 0.6 * S.blast });
  }
}

/* ------------------------------------------------ 탄막 */
function spawnEnemyBullet(x, y, vx, vy, r, dmg, color, opts) {
  if (G.ebullets.length > 320) return;
  opts = opts || {};
  G.ebullets.push({
    x: x, y: y, vx: vx, vy: vy, r: r || 7, dmg: dmg || 8, color: color || '#ff7a7a',
    life: opts.life || 4.2, t: 0, homing: opts.homing || 0, curve: opts.curve || 0, kind: opts.kind || 'dot', spin: 0
  });
}
function spawnRingBullets(x, y, n, speed, dmg, color, offset, opts) {
  for (var i = 0; i < n; i++) {
    var a = offset + i / n * Math.PI * 2;
    spawnEnemyBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, (opts && opts.r) || 7, dmg, color, opts);
  }
}
function spawnFanBullets(x, y, ang, arc, n, speed, dmg, color, opts) {
  for (var i = 0; i < n; i++) {
    var a = ang + (n === 1 ? 0 : (-arc / 2 + arc * i / (n - 1)));
    spawnEnemyBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, (opts && opts.r) || 7, dmg, color, opts);
  }
}

function updateBullets(dt) {
  var p = G.player, S = G.stats;
  // 아군 탄막
  for (var i = G.fbullets.length - 1; i >= 0; i--) {
    var b = G.fbullets[i];
    b.t += dt;
    if (b.homing) {
      var tg = null, bd = 420;
      var list = allTargets();
      for (var q = 0; q < list.length; q++) {
        var d0 = dist(b.x, b.y, list[q].x, list[q].y);
        if (d0 < bd) { bd = d0; tg = list[q]; }
      }
      if (tg) {
        var want = Math.atan2(tg.y - b.y, tg.x - b.x);
        var cur = Math.atan2(b.vy, b.vx);
        var na = cur + angDiff(want, cur) * Math.min(1, b.homing * dt);
        var sp = Math.hypot(b.vx, b.vy);
        b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
      }
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    var dead = b.t > b.life || b.x < 20 || b.x > WORLD_W - 20 || b.y < 20 || b.y > WORLD_H - 20;
    if (!dead) {
      var tgs = allTargets();
      for (var j = 0; j < tgs.length; j++) {
        var t = tgs[j];
        if (b.hit.indexOf(t) >= 0) continue;
        if (dist(b.x, b.y, t.x, t.y) < b.r + t.r) {
          b.hit.push(t);
          dealDamage(t, b.dmg, { fromX: b.x, fromY: b.y, knock: 0.5, ally: !!b.ally });
          if (b.slow && !t.dead && !t.isBoss) t.stunT = Math.max(t.stunT || 0, 0.35);
          spawnSparks(b.x, b.y, 5, b.color);
          if (b.kind === 'talisman' || b.hit.length >= (b.pierce ? 5 : 2)) { dead = true; break; }
        }
      }
    }
    if (dead) G.fbullets.splice(i, 1);
  }
  // 적 탄막
  var reflectCd = p.reflectCd || 0;
  if (reflectCd > 0) p.reflectCd = reflectCd - dt;
  for (var k = G.ebullets.length - 1; k >= 0; k--) {
    var e = G.ebullets[k];
    e.t += dt;
    if (e.homing) {
      var w2 = Math.atan2(p.y - e.y, p.x - e.x);
      var c2 = Math.atan2(e.vy, e.vx);
      var a2 = c2 + angDiff(w2, c2) * Math.min(1, e.homing * dt);
      var s2 = Math.hypot(e.vx, e.vy);
      e.vx = Math.cos(a2) * s2; e.vy = Math.sin(a2) * s2;
    }
    if (e.curve) {
      var cc = Math.atan2(e.vy, e.vx) + e.curve * dt;
      var sp2 = Math.hypot(e.vx, e.vy);
      e.vx = Math.cos(cc) * sp2; e.vy = Math.sin(cc) * sp2;
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    var gone = e.t > e.life || e.x < 20 || e.x > WORLD_W - 20 || e.y < 20 || e.y > WORLD_H - 20;
    if (gone) { G.ebullets.splice(k, 1); continue; }
    var dp = dist(e.x, e.y, p.x, p.y);
    // 반사 부적: 가까운 탄막을 튕겨낸다
    if (S.flags.reflect && dp < 74 + e.r && dp > 6 && (p.reflectCd || 0) <= 0 && !e.reflected) {
      p.reflectCd = 0.12;
      e.reflected = true;
      var an = Math.atan2(p.y - e.y, p.x - e.x);
      var sv = Math.max(260, Math.hypot(e.vx, e.vy) * 1.15);
      G.fbullets.push({ x: e.x, y: e.y, vx: Math.cos(an) * sv, vy: Math.sin(an) * sv, r: 10, dmg: e.dmg * 1.6 * S.reflectMul, t: 0, life: 1.6, color: '#ffe08a', kind: 'reflect', hit: [] });
      spawnSparks(e.x, e.y, 6, '#ffe08a');
      Sfx.sfx('shoot');
      G.ebullets.splice(k, 1);
      continue;
    }
    if (dp < e.r + p.r - 2) {
      hurtPlayer(e.dmg);
      spawnSparks(e.x, e.y, 4, e.color);
      G.ebullets.splice(k, 1);
      continue;
    }
    // 적 탄막 → 동행 동료 피격
    if (G.companions && G.companions.length) {
      var hitComp = null;
      for (var ci = 0; ci < G.companions.length; ci++) {
        var cc = G.companions[ci];
        if (!cc.active || cc.downT > 0) continue;
        if (dist(e.x, e.y, cc.x, cc.y) < e.r + 12) { hitComp = cc; break; }
      }
      if (hitComp) {
        CompanionSystem.hurt(hitComp, Math.max(2, Math.round(e.dmg * 0.85)));
        spawnSparks(e.x, e.y, 4, e.color);
        G.ebullets.splice(k, 1);
        continue;
      }
    }
  }
}

/* ------------------------------------------------ 적 업데이트 */
function updateEnemies(dt) {
  var p = G.player, S = G.stats;
  for (var i = G.enemies.length - 1; i >= 0; i--) {
    var e = G.enemies[i];
    if (e.dead) { G.enemies.splice(i, 1); continue; }
    e.hitT = Math.max(0, e.hitT - dt);
    // 넉백
    if (Math.abs(e.kx) > 1 || Math.abs(e.ky) > 1) {
      moveWithSlide(e, e.kx * dt, e.ky * dt);
      var damp = Math.pow(0.0009, dt);
      e.kx *= damp; e.ky *= damp;
    } else { e.kx = 0; e.ky = 0; }
    if (e.stunT > 0) { e.stunT -= dt; continue; }
    if (e.aggroT > 0) { e.aggroT -= dt; if (e.aggroT <= 0) e.aggro = false; }
    var dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    var slow = 1;
    if (S.slowAura && d < 230) slow -= S.slowAura;
    e.face = Math.atan2(dy, dx);
    if (!e.aggro && d > 560) {
      e.wt -= dt;
      if (e.wt <= 0) { e.wt = rand(1.4, 3); e.wa = Math.random() * Math.PI * 2; }
      moveWithSlide(e, Math.cos(e.wa) * e.speed * 0.32 * dt, Math.sin(e.wa) * e.speed * 0.32 * dt);
      continue;
    }
    e.aggro = true; e.aggroT = Math.max(e.aggroT, 0.5);
    e.atkT -= dt;
    // 공격 예고 중
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        if (e.ai === 'melee' || e.ai === 'fast') {
          var la = e.aimA;
          moveWithSlide(e, Math.cos(la) * 42, Math.sin(la) * 42);
          var d2 = dist(e.x, e.y, p.x, p.y);
          if (d2 < e.r + p.r + 30) hurtPlayer(e.dmg);
        } else if (e.ai === 'ranged') {
          var n = G.era >= 2 ? 2 : 1;
          for (var s = 0; s < n; s++) {
            var a = e.aimA + (n === 1 ? 0 : (s === 0 ? -0.16 : 0.16));
            spawnEnemyBullet(e.x, e.y - e.r * 0.7, Math.cos(a) * 205, Math.sin(a) * 205, 7, e.dmg, '#ff8a7a', { life: 3.2 });
          }
          Sfx.sfx('shoot');
        } else if (e.ai === 'tank') {
          if (dist(e.x, e.y, p.x, p.y) < e.r + 58) hurtPlayer(e.dmg);
          addRing(e.x, e.y, e.r + 58, '#ff8a5c', 0.3, 6);
          shake(4);
          Sfx.sfx('shock');
        }
      }
    } else if (e.ai === 'melee') {
      if (d < e.r + p.r + 30 && e.atkT <= 0) { e.windT = 0.42; e.aimA = e.face; e.atkT = 1.25; }
      else if (d > e.r + p.r + 6) moveWithSlide(e, dx / d * e.speed * slow * dt, dy / d * e.speed * slow * dt);
    } else if (e.ai === 'fast') {
      var zig = Math.sin(G.t * 5 + e.seed * 10) * 0.55;
      var ang = Math.atan2(dy, dx) + zig;
      if (d > e.r + p.r + 12) moveWithSlide(e, Math.cos(ang) * e.speed * slow * dt, Math.sin(ang) * e.speed * slow * dt);
      if (d < e.r + p.r + 34 && e.atkT <= 0) { e.windT = 0.3; e.aimA = e.face; e.atkT = 1.05; }
    } else if (e.ai === 'ranged') {
      if (d < 200) moveWithSlide(e, -dx / d * e.speed * slow * dt, -dy / d * e.speed * slow * dt);
      else if (d > 350) moveWithSlide(e, dx / d * e.speed * slow * dt, dy / d * e.speed * slow * dt);
      else {
        var sa = Math.atan2(dy, dx) + Math.PI / 2 * (e.seed > 0.5 ? 1 : -1);
        moveWithSlide(e, Math.cos(sa) * e.speed * 0.55 * slow * dt, Math.sin(sa) * e.speed * 0.55 * slow * dt);
      }
      if (e.atkT <= 0 && d < 440) { e.windT = 0.5; e.aimA = e.face; e.atkT = 1.8 + Math.random() * 0.6; }
    } else if (e.ai === 'tank') {
      if (d < e.r + p.r + 42 && e.atkT <= 0) {
        e.windT = 0.62; e.aimA = e.face; e.atkT = 2.0;
        G.telegraphs.push({ type: 'circle', x: e.x, y: e.y, r: e.r + 54, t: 0, dur: 0.62, color: '#ff6b6b', follow: e, ox: 0, oy: 0 });
      } else if (d > e.r + p.r + 24) moveWithSlide(e, dx / d * e.speed * slow * dt, dy / d * e.speed * slow * dt);
    }
    // 접촉 피해
    if (!e.dummy && dist(e.x, e.y, p.x, p.y) < e.r + p.r - 3) hurtPlayer(e.dmg * 0.55);
    // 적과 맞닿은 동료는 조금씩 상처를 입는다
    if (!e.dummy && G.companions && G.companions.length) {
      e.compHitT = (e.compHitT || 0) - dt;
      if (e.compHitT <= 0) {
        for (var ccx = 0; ccx < G.companions.length; ccx++) {
          var cm = G.companions[ccx];
          if (!cm.active || cm.downT > 0) continue;
          if (dist(e.x, e.y, cm.x, cm.y) < e.r + 14) {
            e.compHitT = 0.75;
            CompanionSystem.hurt(cm, Math.max(2, Math.round(e.dmg * 0.45)));
            spawnSparks(cm.x, cm.y - 8, 3, '#ff9f9f');
            break;
          }
        }
      }
    }
    // 적끼리 겹침 완화
    for (var j = i - 1; j >= 0; j--) {
      var o = G.enemies[j]; if (o.dead) continue;
      var ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
      var min = e.r + o.r - 4;
      if (od > 0.01 && od < min) {
        var push = (min - od) * 0.5;
        e.x += ox / od * push; e.y += oy / od * push;
        o.x -= ox / od * push; o.y -= oy / od * push;
      }
    }
  }
}

/* ------------------------------------------------ 픽업/링/파티클/텍스트/예고선 */
function updatePickups(dt) {
  var p = G.player, S = G.stats;
  for (var i = G.pickups.length - 1; i >= 0; i--) {
    var k = G.pickups[i];
    k.t += dt;
    k.x += k.vx * dt; k.y += k.vy * dt;
    k.vx *= Math.pow(0.02, dt); k.vy *= Math.pow(0.02, dt);
    var d = dist(k.x, k.y, p.x, p.y);
    var mag = k.type === 'coin' ? (S.flags.goldMagnet ? 420 : 170) : 170;
    if (k.t > 0.25 && d < mag) {
      var a = Math.atan2(p.y - k.y, p.x - k.x), sp = 360 + (mag - d);
      k.x += Math.cos(a) * sp * dt; k.y += Math.sin(a) * sp * dt;
    }
    if (d < 26) {
      if (k.type === 'xp') { gainXP(k.val); Sfx.sfx('xp'); }
      else if (k.type === 'coin') { G.gold += k.val; Sfx.sfx('coin'); }
      else if (k.type === 'heart') { heal(k.val); Sfx.sfx('heal'); if (typeof CompanionSystem !== 'undefined') CompanionSystem.healAllOnHeart(); }
      addParticle(k.x, k.y, 0, -30, 0.35, 5, k.type === 'heart' ? '#ff8a9a' : (k.type === 'coin' ? '#ffd166' : '#9fe6ff'), 'star');
      G.pickups.splice(i, 1); continue;
    }
    if (k.t > 22) G.pickups.splice(i, 1);
  }
}

function updateRings(dt) {
  for (var i = G.rings.length - 1; i >= 0; i--) {
    var r = G.rings[i];
    r.t += dt;
    if (r.t < 0) continue;
    if (r.blast && !r.done && r.t >= 0.1) {
      r.done = true;
      var targets = allTargets();
      for (var k = 0; k < targets.length; k++) {
        var t = targets[k];
        if (dist(r.x, r.y, t.x, t.y) < r.maxR + t.r) dealDamage(t, r.dmg, { noCrit: true, fromX: r.x, fromY: r.y, knock: 0.8 });
      }
      Sfx.sfx('explode');
    }
    if (r.t > r.dur) G.rings.splice(i, 1);
  }
}

function updateTelegraphs(dt) {
  for (var i = G.telegraphs.length - 1; i >= 0; i--) {
    var tg = G.telegraphs[i];
    tg.t += dt;
    if (tg.follow) { tg.x = tg.follow.x; tg.y = tg.follow.y; }
    if (tg.t >= tg.dur) G.telegraphs.splice(i, 1);
  }
}

function updateZones(dt) {
  var p = G.player;
  for (var i = G.zones.length - 1; i >= 0; i--) {
    var z = G.zones[i];
    z.t += dt;
    if (z.tickT === undefined) z.tickT = 0;
    z.tickT -= dt;
    if (z.tickT <= 0 && dist(p.x, p.y, z.x, z.y) < z.r + p.r - 4) {
      z.tickT = 0.45;
      hurtPlayer(z.dmg);
    }
    if (z.t >= z.dur) G.zones.splice(i, 1);
  }
}

function updateParticles(dt) {
  for (var i = G.particles.length - 1; i >= 0; i--) {
    var q = G.particles[i];
    q.t += dt;
    q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.grav) q.vy += q.grav * dt;
    q.vx *= Math.pow(0.3, dt); q.vy *= Math.pow(0.3, dt);
    if (q.t >= q.life) G.particles.splice(i, 1);
  }
  for (var j = G.texts.length - 1; j >= 0; j--) {
    var tx = G.texts[j];
    tx.t += dt; tx.y += tx.vy * dt; tx.vy *= Math.pow(0.2, dt);
    if (tx.t >= tx.life) G.texts.splice(j, 1);
  }
  if (G.effects) {
    for (var e = G.effects.length - 1; e >= 0; e--) {
      G.effects[e].t += dt;
      if (G.effects[e].t >= G.effects[e].life) G.effects.splice(e, 1);
    }
  }
}

function updateCamera(dt) {
  var p = G.player, cam = G.camera;
  var viewW = G.vw / cam.zoom, viewH = G.vh / cam.zoom;
  var tx = p.x - viewW / 2, ty = p.y - viewH / 2;
  cam.x = lerp(cam.x, tx, Math.min(1, dt * 7));
  cam.y = lerp(cam.y, ty, Math.min(1, dt * 7));
  cam.x = clamp(cam.x, 0, Math.max(0, WORLD_W - viewW));
  cam.y = clamp(cam.y, 0, Math.max(0, WORLD_H - viewH));
  if (cam.shakeT > 0) { cam.shakeT -= dt; if (cam.shakeT <= 0) cam.shake = 0; }
  if (cam.flash > 0) cam.flash = Math.max(0, cam.flash - dt * 2.2);
}

/* ------------------------------------------------ 상자/제단/결계/NPC */
function openChest(ch) {
  var p = G.player, S = G.stats;
  ch.opened = true;
  Sfx.sfx('relic');
  spawnSparks(ch.x, ch.y - 20, 22, '#ffd166');
  addRing(ch.x, ch.y, 110, '#ffd166', 0.45, 6);
  if (ch.type === 'weapon' && ch.weapon) {
    if (G.meta.unlocked.indexOf(ch.weapon) < 0) G.meta.unlocked.push(ch.weapon);
    saveMeta();
    var w = WEAPONS[ch.weapon];
    toast(w.icon + ' 새 무기 해금: ' + w.name + ' — 메뉴(☰)에서 바꿔 들 수 있어요', 3200);
    addText(ch.x, ch.y - 46, w.name + '!', '#ffd166', 20, true);
  } else {
    var g = Math.round(18 * S.goldMul);
    G.gold += g;
    heal(20);
    addGauge(30 * S.gaugeMul);
    toast('🎁 보물 상자 — 골드 +' + g + ' · 체력 +20 · 게이지 +30', 2400);
  }
  // 상자에서는 장비도 하나씩 나온다 (무기 상자는 확정, 보물 상자는 높은 등급 확률)
  if (typeof EquipSys !== 'undefined') {
    var item = ch.type === 'weapon' ? EquipSys.rollItem(G.era, EquipSys.rollRarity(G.era, 0.5)) : EquipSys.rollItem(G.era);
    setTimeout(function () { if (G.scene === 'play') giveLootItem(item, '🎁'); }, 420);
  }
}

function interactNearby() {
  var p = G.player;
  for (var i = 0; i < G.chests.length; i++) {
    var c = G.chests[i];
    if (!c.opened && dist(p.x, p.y, c.x, c.y) < 56) { openChest(c); return; }
  }
  for (var a = 0; a < G.altars.length; a++) {
    var al = G.altars[a];
    if (!al.done && dist(p.x, p.y, al.x, al.y) < 70) { if (window.openLegendEvent) window.openLegendEvent(al); return; }
  }
}

function checkAltarsAndArena() {
  var p = G.player;
  // 제단 근처에 서면 자동으로 전설 이벤트
  for (var a = 0; a < G.altars.length; a++) {
    var al = G.altars[a];
    if (al.done) continue;
    if (dist(p.x, p.y, al.x, al.y) < 50) {
      if (window.openLegendEvent) window.openLegendEvent(al);
      return;
    }
  }
  // 상자 자동 열기
  for (var c = 0; c < G.chests.length; c++) {
    var ch = G.chests[c];
    if (!ch.opened && dist(p.x, p.y, ch.x, ch.y) < 44) { openChest(ch); return; }
  }
  // 숨은 빛기둥 획득
  for (var h = 0; h < G.hiddenLights.length; h++) {
    var hl = G.hiddenLights[h];
    if (!hl.taken && hl.revealed && dist(p.x, p.y, hl.x, hl.y) < 36) {
      hl.taken = true;
      gainXP(16 + G.era * 4);
      G.gold += 12;
      addGauge(16 * G.stats.gaugeMul);
      heal(10);
      spawnSparks(hl.x, hl.y - 10, 18, '#ffe08a');
      addText(hl.x, hl.y - 30, '빛기둥!', '#ffe08a', 18, true);
      Sfx.sfx('pickup');
    }
  }
  // NPC 대화 표시
  G.activeNpc = null;
  for (var n = 0; n < G.npcs.length; n++) {
    var npc = G.npcs[n];
    var dn = dist(p.x, p.y, npc.x, npc.y);
    if (dn < 108) {
      if (npc.showT <= 0) npc.lineIdx = (npc.lineIdx + 1) % npc.lines.length;
      npc.showT = 0.35; G.activeNpc = npc;
    } else {
      npc.showT -= 1 / 60;
    }
  }
  // 보스 결계 진입
  var ar = G.world.arena;
  var inArena = dist(p.x, p.y, ar.x, ar.y) < ar.r - 10;
  var doneCount = 0; for (var k = 0; k < G.altars.length; k++) if (G.altars[k].done) doneCount++;
  if (inArena && !G.boss && doneCount >= 2 && G.scene === 'play') {
    spawnBoss();
  } else if (inArena && !G.boss && doneCount < 2 && G.scene === 'play') {
    if (!G.hintArenaT || G.t - G.hintArenaT > 5) {
      G.hintArenaT = G.t;
      toast('🔒 결계가 닫혀 있다 — 전설의 제단 ' + doneCount + '/2 를 먼저 깨워라', 2600);
    }
  }
  // 보스 리쉬(결계 밖으로 너무 오래 나가면 초기화)
  if (G.boss && !G.boss.dead) {
    var db = dist(p.x, p.y, ar.x, ar.y);
    if (db > ar.r + 110) {
      G.boss.leiT = (G.boss.leiT || 0) + 1 / 60;
      if (G.boss.leiT > 3.5) { resetBoss(); toast('결계가 보스를 다시 불러들였다', 2200); }
    } else G.boss.leiT = 0;
  }
}

/* ------------------------------------------------ 레벨업 */
function gainXP(n) {
  var p = G.player; if (!p) return;
  p.xp += n * G.stats.xpMul;
  var leveled = false;
  while (p.xp >= p.xpNext) {
    p.xp -= p.xpNext;
    p.lvl++;
    p.xpNext = Math.round(20 + p.lvl * 15);
    G.pendingPerks++;
    leveled = true;
    heal(10);
  }
  if (leveled) {
    Sfx.sfx('levelup');
    addRing(p.x, p.y, 130, '#ffe08a', 0.5, 6);
    addText(p.x, p.y - 44, 'Lv.' + p.lvl + '!', '#ffe08a', 22, true);
    recalcStats();
  }
}

/* ------------------------------------------------ 주인공 업데이트 */
function updatePlayer(dt) {
  var p = G.player, S = G.stats, inp = G.input;
  p.atkCd = Math.max(0, p.atkCd - dt);
  p.comboT -= dt; if (p.comboT <= 0) p.combo = 0;
  p.dodgeCd = Math.max(0, p.dodgeCd - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.hitT = Math.max(0, p.hitT - dt);
  if (p.pulseAnim > 0) p.pulseAnim = Math.max(0, p.pulseAnim - dt);
  // 아주 조금씩 게이지 자동 충전 (절대 막힘 방지)
  p.gauge = clamp(p.gauge + dt * 0.9 * S.gaugeMul, 0, 100);

  var mv = getMoveVec();
  p.moving = mv.len > 0.12;

  // 회피
  if (inp.dodgeReq) {
    inp.dodgeReq = false;
    if (p.dodgeCd <= 0 && p.dodgeT <= 0) {
      var ang = mv.len > 0.15 ? Math.atan2(mv.y, mv.x) : p.face;
      p.dodgeDir = ang;
      p.dodgeT = 0.19;
      p.dodgeCd = 0.9 * Math.max(0.35, S.dodgeCdMul);
      p.invuln = Math.max(p.invuln, 0.3 + S.invulnBonus);
      p.ghosts.push({ x: p.x, y: p.y, face: p.face, life: 0.3 });
      Sfx.sfx('dodge');
      for (var d = 0; d < 4; d++) addParticle(p.x, p.y - 10, rand(-50, 50), rand(-30, 20), 0.3, 5, 'rgba(255,255,255,0.7)', 'dust');
    }
  }
  if (p.dodgeT > 0) {
    p.dodgeT -= dt;
    moveWithSlide(p, Math.cos(p.dodgeDir) * 640 * dt, Math.sin(p.dodgeDir) * 640 * dt);
    p.ghosts.push({ x: p.x, y: p.y, face: p.face, life: 0.22 });
    p.face = approachAngle(p.face, p.dodgeDir, 0.4);
    if (Math.random() < 0.5) addParticle(p.x, p.y - 8, rand(-30, 30), rand(-20, 10), 0.25, 5, 'rgba(255,230,150,0.7)', 'dust');
  } else {
    var spd = 196 * S.speedMul;
    moveWithSlide(p, mv.x * spd * dt, mv.y * spd * dt);
    if (mv.len > 0.15) p.face = approachAngle(p.face, Math.atan2(mv.y, mv.x), 0.35);
  }
  // 잔상
  for (var g = p.ghosts.length - 1; g >= 0; g--) {
    p.ghosts[g].life -= dt;
    if (p.ghosts[g].life <= 0) p.ghosts.splice(g, 1);
  }
  // 끼임 자동 탈출
  if (collideAt(p.x, p.y, p.r)) {
    p.stuckT += dt;
    resolveOverlap(p);
    if (p.stuckT > 2.5) { p.x = G.world.spawn.x; p.y = G.world.spawn.y; p.stuckT = 0; toast('위치를 되돌렸어요', 1500); }
  } else p.stuckT = 0;

  // 공격
  if ((inp.atkHeld || inp.atkDown) && p.atkCd <= 0 && p.dodgeT <= 0) {
    inp.atkDown = false;
    doPlayerAttack();
  }
  // 봉인 파열
  if (inp.pulseReq) {
    inp.pulseReq = false;
    if (p.gauge >= 100) fireBurst();
    else { toast('✨ 봉인 게이지 ' + Math.floor(p.gauge) + '% — 적을 베면 차오른다', 1400); Sfx.sfx('uiBack'); }
  }
  if (inp.interactReq) { inp.interactReq = false; interactNearby(); }
}
