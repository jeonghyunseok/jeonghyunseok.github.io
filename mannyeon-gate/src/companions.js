/* 만년의 문 — 동료 시스템 (포획 · 최대 5마리 동행 · 합동 전투 · 보관함 · HUD 미니바) */
'use strict';

var COMP_ROLE_NAME = { melee: '근접', ranged: '원거리', support: '회복' };
var COMP_DEF = {
  wolf: { role: 'melee', hp: 56, atk: 8, cd: 0.86, spd: 1.2, knock: 0.5, desc: '빠른 근접 연타' },
  crow: { role: 'ranged', hp: 34, atk: 7, cd: 1.05, spd: 1.15, desc: '원거리 깃털 탄' },
  ice: { role: 'ranged', hp: 40, atk: 8, cd: 1.15, spd: 1.0, special: 'slow', desc: '얼음 탄 — 적을 잠시 얼린다' },
  foxfire: { role: 'ranged', hp: 36, atk: 8, cd: 0.95, spd: 1.15, desc: '빠른 여우불 탄' },
  bear: { role: 'melee', hp: 92, atk: 12, cd: 1.25, spd: 0.85, knock: 1.5, desc: '묵직한 근접 — 강한 넉백' },
  ghost: { role: 'support', hp: 44, atk: 6, cd: 1.3, spd: 1.0, special: 'heal', desc: '주기적으로 주인공 체력을 회복' },
  dokkaebi: { role: 'melee', hp: 58, atk: 10, cd: 0.95, spd: 1.08, knock: 0.8, desc: '방망이 근접 타격' },
  willowisp: { role: 'ranged', hp: 38, atk: 7, cd: 1.1, spd: 1.05, special: 'slow', desc: '도깨비불 — 적을 잠시 얼린다' },
  ink: { role: 'ranged', hp: 46, atk: 9, cd: 1.2, spd: 0.95, special: 'pierce', desc: '먹물 탄 — 적을 꿰뚫는다' },
  statue: { role: 'melee', hp: 96, atk: 11, cd: 1.3, spd: 0.8, knock: 1.2, desc: '돌처럼 단단한 근접' },
  robot: { role: 'melee', hp: 66, atk: 10, cd: 1.0, spd: 1.0, knock: 0.7, desc: '녹슨 주먹 근접' },
  alley: { role: 'melee', hp: 50, atk: 9, cd: 0.82, spd: 1.22, knock: 0.4, desc: '골목 닌자 근접' },
  shadow: { role: 'ranged', hp: 48, atk: 10, cd: 1.15, spd: 1.0, desc: '그림자 탄' },
  rivwolf: { role: 'melee', hp: 62, atk: 10, cd: 0.85, spd: 1.25, knock: 0.6, desc: '한강 늑대 돌진' },
  golem: { role: 'melee', hp: 110, atk: 14, cd: 1.4, spd: 0.78, knock: 1.4, desc: '거신의 묵직한 주먹' }
};
var COMP_MAX_PARTY = 5;
var COMP_MAX_OWNED = 24;
var COMP_DOWN_TIME = 14;

var CompanionSystem = (function () {
  var FORM = [[30, -17], [30, 17], [54, -32], [54, 32], [78, 0]];

  function defOf(kind) { return COMP_DEF[kind] || COMP_DEF.wolf; }
  function activeList() {
    var out = [];
    if (!G.companions) return out;
    for (var i = 0; i < G.companions.length; i++) if (G.companions[i].active) out.push(G.companions[i]);
    return out;
  }
  function activeCount() { return activeList().length; }
  function maxUid() {
    var m = 0; if (!G.companions) return 0;
    for (var i = 0; i < G.companions.length; i++) if (G.companions[i].uid > m) m = G.companions[i].uid;
    return m;
  }
  function nextUid() {
    var base = Math.max(G.uidSeq || 1, maxUid() + 1);
    // 장비 uid와 겹치지 않게 큰 대역 사용
    G.uidSeq = base + 1;
    return base + 100000;
  }

  function makeCompanion(enemy) {
    var def = defOf(enemy.kind);
    var era = G.era || 0, ng = G.ng || 0;
    var hpScale = (1 + 0.26 * era + 0.22 * ng) * (def.hp / 50);
    var maxHp = Math.round(30 * hpScale + def.hp * 0.5);
    var atk = Math.round(def.atk * (1 + 0.34 * era) * (1 + 0.22 * ng) * 10) / 10;
    return {
      uid: nextUid(), kind: enemy.kind, name: enemy.name || (def.role === 'support' ? '역귀' : '길든 몬스터'),
      role: def.role, special: def.special || null, color: enemy.color || mobColor(enemy.kind),
      era: era, maxHp: maxHp, hp: maxHp, atk: atk, cd: def.cd, spd: def.spd, knock: def.knock || 0.4,
      active: false, downT: 0, x: enemy.x, y: enemy.y, r: 13, face: 1, hitT: 0, atkT: rand(0.15, 0.7),
      healT: rand(1, 3), stuckT: 0, seed: Math.random() * 6.28, bobT: Math.random() * 3
    };
  }

  function recruit(enemy, via) {
    if (!G.companions) G.companions = [];
    if (G.companions.length >= COMP_MAX_OWNED) {
      toast('동료 보관함이 가득 찼다 (최대 ' + COMP_MAX_OWNED + '마리)', 1800);
      return null;
    }
    var c = makeCompanion(enemy);
    var act = activeCount();
    c.active = act < COMP_MAX_PARTY;
    G.companions.push(c);
    Sfx.sfx('relic');
    addRing(c.x, c.y, 78, '#7fe8ff', 0.45, 5);
    addRing(c.x, c.y, 46, '#fff3c4', 0.35, 3);
    spawnSparks(c.x, c.y - 10, 16, '#9fe6ff');
    addText(c.x, c.y - 34, (via === 'auto' ? '자동 합류! ' : '포획 성공! ') + c.name, '#9fe6ff', 15, true);
    toast((c.active ? '🤝 ' : '📦 ') + c.name + (c.active ? ' — 동료로 합류! (' + activeCount() + '/5)' : ' — 보관함에 들어갔다 (동료 탭에서 교체)'), 2400);
    return c;
  }

  /* 자동 합류: 몬스터 처치 시 확률 */
  function onKill(t) {
    if (!t || t.isPhantom || t.dummy || !t.kind || !COMP_DEF[t.kind]) return;
    var chance = 0.15 + Math.min(0.12, G.era * 0.02);
    if (Math.random() < chance) recruit(t, 'auto');
  }

  /* 능동 포획 (포획 버튼) */
  function tryCapture() {
    if (G.scene !== 'play' || G.modal || !G.player) return false;
    if ((G.capCd || 0) > 0) { toast('포획 봉인을 다시 그리는 중…', 800); Sfx.sfx('uiBack'); return false; }
    var p = G.player, best = null, bd = 185;
    for (var i = 0; i < G.enemies.length; i++) {
      var e = G.enemies[i];
      if (e.dead || e.dummy || e.boss) continue;
      if (!COMP_DEF[e.kind]) continue;
      if (e.hp / e.maxHp > 0.7) continue;
      var d = dist(p.x, p.y, e.x, e.y);
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) {
      toast('◎ 체력 70% 이하로 약해진 몬스터 곁에서 [포획]을 눌러라', 1900);
      Sfx.sfx('uiBack'); G.capCd = 0.4;
      return false;
    }
    G.capCd = 1.15;
    var ratio = best.hp / best.maxHp;
    var chance = 0.55 + (1 - ratio) * 0.4 + G.era * 0.01;
    addRing(best.x, best.y, 64, '#7fe8ff', 0.35, 4);
    addRing(best.x, best.y, 34, '#fff3c4', 0.3, 3);
    spawnSparks(best.x, best.y - 10, 8, '#9fe6ff');
    Sfx.sfx('tele');
    if (Math.random() < chance) {
      best.dead = true;
      G.kills++;
      dropPickups(best.x, best.y, Math.round((best.xp || 8) * 0.6), true);
      recruit(best, 'active');
      return true;
    }
    best.stunT = Math.max(best.stunT || 0, 0.4);
    addText(best.x, best.y - 30, '포획 실패!', '#ff9f9f', 14);
    toast('✕ 몬스터가 버텨냈다 — 더 깎고 다시 시도하라', 1500);
    Sfx.sfx('sealDeny');
    return false;
  }

  function hurt(c, dmg) {
    if (!c || !c.active || c.downT > 0) return;
    c.hp = Math.max(0, c.hp - dmg);
    c.hitT = 0.18;
    if (c.hp <= 0) {
      c.downT = COMP_DOWN_TIME;
      addText(c.x, c.y - 26, c.name + ' 쓰러짐!', '#ff9f9f', 13);
      addRing(c.x, c.y, 40, '#ff9f9f', 0.3, 3);
      Sfx.sfx('hurt');
    }
  }
  function revive(c, pct) {
    if (!c || c.downT <= 0) return false;
    c.downT = 0; c.hp = Math.round(c.maxHp * (pct || 0.5));
    addRing(c.x, c.y, 44, '#9fe6ff', 0.35, 3);
    addText(c.x, c.y - 26, c.name + ' 부활!', '#9fe6ff', 13);
    return true;
  }
  function reviveAll(pct) {
    var n = 0, list = activeList();
    for (var i = 0; i < list.length; i++) if (revive(list[i], pct)) n++;
    return n;
  }
  function healAllOnHeart() {
    var list = activeList(), revived = false;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.downT > 0) { if (!revived) { revive(c, 0.6); revived = true; } }
      else c.hp = Math.min(c.maxHp, c.hp + 14);
    }
    // 보관 중 동료도 천천히 회복
    for (var j = 0; j < G.companions.length; j++) { var o = G.companions[j]; if (!o.active && o.downT <= 0) o.hp = Math.min(o.maxHp, o.hp + 8); }
    return revived;
  }

  function update(dt) {
    if (G.input.capReq) { G.input.capReq = false; tryCapture(); }
    if (G.capCd > 0) G.capCd = Math.max(0, G.capCd - dt);
    if (!G.companions || !G.companions.length) return;
    var p = G.player; if (!p) return;
    var list = activeList();
    var bx = -Math.cos(p.face), by = -Math.sin(p.face);
    var pxv = -by, pyv = bx;
    var targets = allTargets();
    var anyFoe = targets.length > 0;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      c.hitT = Math.max(0, c.hitT - dt);
      c.bobT += dt;
      if (c.downT > 0) {
        c.downT -= dt * (anyFoe ? 1 : 3.5);
        if (c.downT <= 0) revive(c, 0.5);
        continue;
      }
      var def = defOf(c.kind);
      var rng = c.role === 'melee' ? 250 : 270;
      var tg = null, td = rng, dx0, dy0, d0;
      for (var t = 0; t < targets.length; t++) {
        var tt = targets[t];
        d0 = dist(c.x, c.y, tt.x, tt.y);
        if (d0 < td) { td = d0; tg = tt; }
      }
      var engaging = !!tg;
      var tx, ty;
      if (engaging) {
        if (c.role === 'melee') {
          if (td > tg.r + 18) { tx = tg.x; ty = tg.y; }
          else { tx = c.x; ty = c.y; }
        } else {
          // 원거리·회복: 적과 130~180 거리 유지
          var away = Math.atan2(c.y - tg.y, c.x - tg.x);
          if (td < 115) { tx = tg.x + Math.cos(away) * 140; ty = tg.y + Math.sin(away) * 140; }
          else if (td > 210) { tx = tg.x; ty = tg.y; }
          else { tx = c.x; ty = c.y; }
        }
      } else {
        var fo = FORM[i] || FORM[4];
        tx = p.x + bx * fo[0] + pxv * fo[1];
        ty = p.y + by * fo[0] + pyv * fo[1];
      }
      var dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
      var spd = 196 * c.spd;
      if (d > 3) {
        var step = Math.min(d, spd * dt);
        moveWithSlide(c, dx / d * step, dy / d * step);
        if (engaging) c.face = (tg ? tg.x : tx) >= c.x ? 1 : -1;
        else if (Math.abs(dx) > 6) c.face = dx >= 0 ? 1 : -1;
      }
      // 플레이어와 너무 멀어지면 자동 복귀
      var dp = dist(c.x, c.y, p.x, p.y);
      if (dp > 480 && !engaging) {
        c.x = clamp(p.x + bx * 26 + pxv * rand(-14, 14), WORLD_MARGIN + 16, WORLD_W - WORLD_MARGIN - 16);
        c.y = clamp(p.y + by * 26 + pyv * rand(-14, 14), WORLD_MARGIN + 16, WORLD_H - WORLD_MARGIN - 16);
        c.stuckT = 0;
      } else if (!engaging && d > 34) {
        // 벽·장애물에 끼임 방지
        c.stuckT += dt;
        if (c.stuckT > 1.1) { c.x = tx; c.y = ty; c.stuckT = 0; }
      } else c.stuckT = 0;

      // 합동 공격
      c.atkT -= dt;
      if (tg && c.atkT <= 0) {
        if (c.role === 'melee' && td <= tg.r + 26) {
          c.atkT = c.cd;
          dealDamage(tg, c.atk, { noCrit: true, fromX: c.x, fromY: c.y, knock: c.knock, ally: true });
          addRing((c.x + tg.x) / 2, (c.y + tg.y) / 2, tg.r + 26, c.color, 0.18, 3);
          spawnSparks(tg.x, tg.y - tg.r * 0.6, 4, c.color);
          Sfx.sfx('slash1');
        } else if (c.role !== 'melee' && td <= 260) {
          c.atkT = c.cd;
          var ang = Math.atan2(tg.y - c.y, tg.x - c.x);
          G.fbullets.push({
            x: c.x, y: c.y - 8, vx: Math.cos(ang) * 330, vy: Math.sin(ang) * 330, r: 8,
            dmg: c.atk, t: 0, life: 1.5, color: c.color, kind: 'ally', ally: true,
            slow: def.special === 'slow', pierce: def.special === 'pierce', hit: []
          });
          Sfx.sfx('shoot');
        }
      }
      // 회복 지원형 (역귀 등)
      if (c.role === 'support') {
        c.healT -= dt;
        if (c.healT <= 0) {
          c.healT = 4.2;
          if (p.hp < p.maxHp) {
            heal(4);
            addRing(c.x, c.y, 42, '#9fe6ff', 0.32, 3);
            addText(p.x, p.y - 40, '+4', '#9fe6ff', 13);
          }
        }
      }
    }
  }

  /* ---- 저장/복원 ---- */
  function resetState(save) {
    G.companions = [];
    G.capCd = 0;
    if (save && Array.isArray(save.companions)) {
      for (var i = 0; i < save.companions.length && G.companions.length < COMP_MAX_OWNED; i++) {
        var o = save.companions[i]; if (!o || !COMP_DEF[o.kind]) continue;
        var d = defOf(o.kind);
        G.companions.push({
          uid: typeof o.uid === 'number' ? o.uid : (100000 + i + 1), kind: o.kind, name: o.name || '길든 몬스터',
          role: d.role, special: d.special || null, color: o.color || mobColor(o.kind), era: o.era || 0,
          maxHp: Math.max(10, o.maxHp || 50), hp: Math.max(0, Math.min(o.maxHp || 50, o.hp == null ? (o.maxHp || 50) : o.hp)),
          atk: o.atk || 8, cd: d.cd, spd: d.spd, knock: d.knock || 0.4,
          active: !!o.active, downT: Math.max(0, o.downT || 0), x: SPAWN_PT.x, y: SPAWN_PT.y, r: 13,
          face: 1, hitT: 0, atkT: rand(0.2, 0.8), healT: rand(1, 3), stuckT: 0, seed: Math.random() * 6.28, bobT: Math.random() * 3
        });
      }
      // 출전 인원이 5를 넘지 않도록 보정
      var act = 0;
      for (var j = 0; j < G.companions.length; j++) {
        if (G.companions[j].active) { act++; if (act > COMP_MAX_PARTY) G.companions[j].active = false; }
      }
    }
  }
  function exportState() {
    return G.companions.map(function (c) {
      return { uid: c.uid, kind: c.kind, name: c.name, color: c.color, era: c.era, maxHp: c.maxHp, hp: c.hp, atk: c.atk, active: c.active, downT: c.downT };
    });
  }

  return {
    defOf: defOf, activeList: activeList, activeCount: activeCount, maxUid: maxUid, makeCompanion: makeCompanion,
    recruit: recruit, onKill: onKill, tryCapture: tryCapture, hurt: hurt, revive: revive, reviveAll: reviveAll,
    healAllOnHeart: healAllOnHeart, update: update, resetState: resetState, exportState: exportState,
    FORM: FORM
  };
})();

/* =========================================================== 동료 도트 렌더 */
(function () {
  var PS = Art.PS;
  function shadow(c, lx, ly, rx, ry, a) {
    c.fillStyle = 'rgba(30,24,50,' + (a || 0.22) + ')';
    for (var y = -ry; y <= ry; y++) {
      var hw = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
      if (hw > 0) c.fillRect(lx - hw, ly + y, hw * 2, 1);
    }
  }
  Art.drawCompanion = function (c, comp, t) {
    var lx = Math.round(comp.x * PS), ly = Math.round(comp.y * PS);
    var spr = Art.mobSpr(comp.kind);
    var down = comp.downT > 0;
    shadow(c, lx, ly + 1, Math.round(comp.r * PS * 0.8), 3, down ? 0.12 : 0.22);
    if (down) {
      // 쓰러진 동료 — 흐릿한 혼불 + 남은 시간
      c.save(); c.globalAlpha = 0.28 + Math.sin(t * 6 + comp.seed) * 0.08;
      c.drawImage(spr, lx - Math.floor(spr.width / 2), ly + 2 - spr.height + 2);
      c.restore();
      Art.pxRing(c, lx, ly - 2, Math.round(8 + Math.sin(t * 4 + comp.seed) * 1.5), 'rgba(159,230,255,0.75)', 1);
      return;
    }
    var moving = Math.sin(comp.bobT * 10 + comp.seed) * 1.6;
    var bob = Math.round(Math.sin(t * 6 + comp.seed) * 1.1);
    var hop = Math.abs(Math.sin(comp.bobT * 9 + comp.seed)) > 0.72 ? -1 : 0;
    var dx = lx - Math.floor(spr.width / 2), dy = ly + 2 - spr.height + bob + hop;
    c.save();
    if ((comp.hitT || 0) > 0) c.globalAlpha = 0.72;
    if (comp.face < 0) { c.translate(lx, 0); c.scale(-1, 1); c.translate(-lx, 0); }
    c.drawImage(spr, dx, dy);
    if ((comp.hitT || 0) > 0) {
      c.globalAlpha = 0.55; c.drawImage(Art.h.sil(spr, '#ffffff'), dx, dy);
    }
    c.restore();
    // 길들임 표식 (청록 띠) — 작고 또렷하게
    c.fillStyle = '#7fe8ff'; c.fillRect(lx - 3, ly - 3, 6, 1);
    c.fillStyle = '#ffffff'; c.fillRect(lx - 1, ly - 4, 2, 1);
    // 체력이 줄었을 때만 머리 위 HP 바
    if (comp.hp < comp.maxHp) {
      var bw = 18, bx = lx - (bw >> 1), by = dy - 5;
      c.fillStyle = 'rgba(24,18,44,0.78)'; c.fillRect(bx - 1, by - 1, bw + 2, 4);
      c.fillStyle = '#7fe8ff'; c.fillRect(bx, by, Math.round(bw * Math.max(0, comp.hp / comp.maxHp)), 2);
    }
    // 공격 직후 반짝임
    if (comp.atkT > comp.cd - 0.12) {
      var k = 1 - (comp.cd - comp.atkT) / 0.12;
      c.fillStyle = 'rgba(255,255,255,' + (0.75 * k).toFixed(2) + ')';
      c.fillRect(lx + (comp.face >= 0 ? 8 : -10), ly - 12, 2, 2);
    }
  };
})();

/* =========================================================== 동료 HUD 미니바 */
var PartyUI = (function () {
  var slots = [], built = false, lastKind = [];
  function activeList() { return window.CompanionSystem ? CompanionSystem.activeList() : []; }
  function iconData(cv, kind) {
    var spr = Art.mobSpr(kind);
    cv.width = 26; cv.height = 26;
    var x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    x.clearRect(0, 0, 26, 26);
    var sc = Math.min(24 / spr.width, 24 / spr.height);
    var w = Math.max(1, Math.round(spr.width * sc)), h = Math.max(1, Math.round(spr.height * sc));
    x.drawImage(spr, 0, 0, spr.width, spr.height, Math.round((26 - w) / 2), Math.round((26 - h) / 2), w, h);
  }
  function init() {
    var bar = document.getElementById('party-bar'); if (!bar) return;
    bar.innerHTML = '';
    slots = []; lastKind = [];
    for (var i = 0; i < COMP_MAX_PARTY; i++) {
      var s = document.createElement('div'); s.className = 'p-slot empty';
      s.innerHTML = '<canvas class="p-ico" width="26" height="26"></canvas><div class="p-hp"><i></i></div><span class="p-dn"></span>';
      bar.appendChild(s);
      slots.push({ el: s, cv: s.querySelector('canvas'), hp: s.querySelector('.p-hp i'), dn: s.querySelector('.p-dn') });
      lastKind.push(null);
    }
    built = true;
  }
  function updateHud() {
    if (!built) init();
    var bar = document.getElementById('party-bar'); if (!bar) return;
    var list = activeList();
    bar.hidden = list.length === 0;
    for (var i = 0; i < COMP_MAX_PARTY; i++) {
      var sl = slots[i], c = list[i];
      if (!c) {
        sl.el.className = 'p-slot empty';
        if (lastKind[i] !== null) { lastKind[i] = null; var xx = sl.cv.getContext('2d'); xx.clearRect(0, 0, 26, 26); }
        sl.hp.style.width = '0%';
        sl.dn.textContent = '';
        continue;
      }
      if (lastKind[i] !== c.kind) { lastKind[i] = c.kind; iconData(sl.cv, c.kind); }
      var down = c.downT > 0;
      sl.el.className = 'p-slot' + (down ? ' down' : '') + (c.hitT > 0 ? ' hit' : '');
      var pct = clamp(c.hp / c.maxHp * 100, 0, 100);
      sl.hp.style.width = pct.toFixed(0) + '%';
      sl.dn.textContent = down ? Math.ceil(c.downT) + 's' : '';
    }
  }
  function roleBadge(c) { return '<span class="cp-role r-' + c.role + '">' + COMP_ROLE_NAME[c.role] + '</span>'; }

  function render() {
    var root = document.getElementById('tab-party'); if (!root) return;
    root.innerHTML = '';
    var list = activeList();
    var mine = G.companions || [];
    var cb = document.getElementById('tab-party-n'); if (cb) cb.textContent = list.length + '/5';

    var head = document.createElement('div'); head.className = 'cp-head';
    head.innerHTML = '<b>출전 ' + list.length + '/' + COMP_MAX_PARTY + '</b> · 보관 ' + (mine.length - list.length) + '마리';
    root.appendChild(head);
    var tip = document.createElement('div'); tip.className = 'cp-tip';
    tip.textContent = '전장에서 몬스터 체력을 70% 이하로 깎고 [포획] 버튼을 누르거나, 처치하면 낮은 확률로 자동 합류한다. 출전 동료는 뒤를 따라다니며 스스로 적을 공격한다.';
    root.appendChild(tip);

    function compRow(c, inParty) {
      var row = document.createElement('div'); row.className = 'cp-row' + (c.downT > 0 ? ' down' : '');
      var cv = document.createElement('canvas'); cv.className = 'cp-ico'; cv.width = 34; cv.height = 34;
      iconDataBig(cv, c.kind);
      var info = document.createElement('div'); info.className = 'cp-info';
      var def = CompanionSystem.defOf(c.kind);
      info.innerHTML = '<span class="cp-line"><b>' + c.name + '</b> ' + roleBadge(c) + ' <small>' + (ERAS[c.era] ? ERAS[c.era].short : '') + ' 출신</small></span>' +
        '<span>공격 ' + c.atk + ' · 체력 ' + Math.ceil(c.hp) + '/' + c.maxHp + ' · ' + def.desc + '</span>' +
        '<div class="p-hp cp-hp"><i style="width:' + clamp(c.hp / c.maxHp * 100, 0, 100).toFixed(0) + '%"></i></div>';
      var acts = document.createElement('div'); acts.className = 'cp-acts';
      if (inParty) {
        var b1 = document.createElement('button'); b1.className = 'mbtn'; b1.textContent = '보관';
        b1.addEventListener('click', function () { c.active = false; Sfx.sfx('uiClick'); render(); });
        acts.appendChild(b1);
      } else {
        var b2 = document.createElement('button'); b2.className = 'mbtn primary'; b2.textContent = '출전';
        b2.disabled = list.length >= COMP_MAX_PARTY;
        b2.addEventListener('click', function () { c.active = true; c.downT = 0; c.hp = Math.max(1, c.hp); Sfx.sfx('choice'); render(); });
        acts.appendChild(b2);
        var b3 = document.createElement('button'); b3.className = 'mbtn danger'; b3.textContent = '놓아주기 (+' + compReleaseGold(c) + ')';
        b3.addEventListener('click', function () {
          var g = compReleaseGold(c);
          var i = G.companions.indexOf(c); if (i >= 0) G.companions.splice(i, 1);
          G.gold += g; toast('보관함에서 놓아주었다 — 엽전 +' + g, 1400); Sfx.sfx('coin'); render(); if (window.syncMenuAfterChange) window.syncMenuAfterChange();
        });
        acts.appendChild(b3);
      }
      row.appendChild(cv); row.appendChild(info); row.appendChild(acts);
      return row;
    }
    function iconDataBig(cv, kind) {
      var spr = Art.mobSpr(kind);
      var x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
      x.clearRect(0, 0, 34, 34);
      var sc = Math.min(32 / spr.width, 32 / spr.height);
      var w = Math.max(1, Math.round(spr.width * sc)), h = Math.max(1, Math.round(spr.height * sc));
      x.drawImage(spr, 0, 0, spr.width, spr.height, Math.round((34 - w) / 2), Math.round((34 - h) / 2), w, h);
    }
    function compReleaseGold(c) { return 8 + c.era * 5 + Math.round(c.atk); }

    var secP = document.createElement('div'); secP.className = 'menu-sec'; secP.textContent = '출전 진형 (부채꼴 후방 5슬롯)';
    root.appendChild(secP);
    var box = document.createElement('div'); box.className = 'cp-list';
    for (var i = 0; i < COMP_MAX_PARTY; i++) {
      if (list[i]) box.appendChild(compRow(list[i], true));
      else {
        var em = document.createElement('div'); em.className = 'cp-empty-row';
        em.innerHTML = '<span class="cp-slot-n">' + (i + 1) + '번 자리</span> 비어 있음';
        box.appendChild(em);
      }
    }
    root.appendChild(box);
    var stash = mine.filter(function (c) { return !c.active; });
    var secS = document.createElement('div'); secS.className = 'menu-sec'; secS.textContent = '보관함 (' + stash.length + ')';
    root.appendChild(secS);
    var box2 = document.createElement('div'); box2.className = 'cp-list';
    if (!stash.length) { var n = document.createElement('div'); n.className = 'eq-empty'; n.textContent = '보관 중인 동료가 없다.'; box2.appendChild(n); }
    stash.forEach(function (c) { box2.appendChild(compRow(c, false)); });
    root.appendChild(box2);
    cb = document.getElementById('tab-party-n'); if (cb) cb.textContent = list.length + '/5';
  }
  function resetIcons() { for (var i = 0; i < lastKind.length; i++) lastKind[i] = null; }
  return { init: init, updateHud: updateHud, render: render, resetIcons: resetIcons };
})();
