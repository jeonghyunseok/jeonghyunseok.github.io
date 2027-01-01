/* 만년의 문 — 장비 시스템 (4슬롯 · 4등급 · 강화 · 비교 · 분해 · 세트 시너지) */
'use strict';

var EQUIP_SLOT_ORDER = ['weapon', 'armor', 'acc', 'talisman'];
var EQUIP_SLOTS = {
  weapon: { id: 'weapon', name: '무기', ico: '⚔', desc: '공격력 · 치명타' },
  armor: { id: 'armor', name: '방어구', ico: '🛡', desc: '체력 · 피해 감소' },
  acc: { id: 'acc', name: '장신구', ico: '💠', desc: '치명타 · 속도 · 수집' },
  talisman: { id: 'talisman', name: '부적', ico: '📜', desc: '봉인 · 회복 · 특수' }
};

var RARITY = {
  common: { id: 'common', name: '일반', color: '#aab4c4', mult: 1.00, w: 58, salvage: 14, maxLv: 5 },
  rare: { id: 'rare', name: '희귀', color: '#38d6c4', mult: 1.35, w: 28, salvage: 38, maxLv: 5 },
  epic: { id: 'epic', name: '영웅', color: '#c08cff', mult: 1.75, w: 12, salvage: 95, maxLv: 5 },
  legend: { id: 'legend', name: '전설', color: '#ffd166', mult: 2.25, w: 2, salvage: 240, maxLv: 5 }
};
var RARITY_ORDER = ['common', 'rare', 'epic', 'legend'];
var EQUIP_MAX_LV = 5;
var ENHANCE_STEP = 0.14;   // 강화 1단계당 +14%

/* 시대별 · 슬롯별 장비 원형 (tpl = era + '_' + slot) */
var EQUIP_TPL = {
  // ── BC 10,000 마고의 설원 — 마고의 혼 세트
  '0_weapon': { name: '마고의 뼈칼', ico: '🗡', set: 'mago', stats: { atkMul: 0.06, crit: 0.02 } },
  '0_armor': { name: '서리 털갑', ico: '🧥', set: 'mago', stats: { baseHp: 12, dmgTakenMul: -0.02 } },
  '0_acc': { name: '얼음 고리', ico: '💍', set: 'mago', stats: { crit: 0.03, gaugeMul: 0.05 } },
  '0_talisman': { name: '고인돌 부적', ico: '📜', set: 'mago', stats: { pulseR: 0.05, pulseDmg: 0.05 } },
  // ── BC 2,333 신단수의 새벽 — 신단수의 축복 세트
  '1_weapon': { name: '청동 단검', ico: '🗡', set: 'sindan', stats: { atkMul: 0.07, heavyMul: 0.05 } },
  '1_armor': { name: '곰가죽 갑옷', ico: '🧥', set: 'sindan', stats: { baseHp: 16, dmgTakenMul: -0.02 } },
  '1_acc': { name: '새벽 노리개', ico: '💠', set: 'sindan', stats: { xpMul: 0.08, speedMul: 0.03 } },
  '1_talisman': { name: '신단수 잎 부적', ico: '📜', set: 'sindan', stats: { gaugeMul: 0.08, atkMul: 0.03 } },
  // ── AD 676 처용의 성곽 — 처용가 세트
  '2_weapon': { name: '처용의 부채검', ico: '🗡', set: 'cheoyong', stats: { atkMul: 0.08, crit: 0.03 } },
  '2_armor': { name: '기와 갑주', ico: '🧥', set: 'cheoyong', stats: { baseHp: 20, dmgTakenMul: -0.03 } },
  '2_acc': { name: '달빛 귀걸이', ico: '💠', set: 'cheoyong', stats: { speedMul: 0.04, dodgeCdMul: -0.04 } },
  '2_talisman': { name: '노래 인장', ico: '📜', set: 'cheoyong', stats: { pulseDmg: 0.08, pulseR: 0.05 } },
  // ── AD 1446 전우치의 도성 — 도성의 지혜 세트
  '3_weapon': { name: '먹빛 언월도', ico: '🗡', set: 'hanok', stats: { atkMul: 0.09, heavyMul: 0.06 } },
  '3_armor': { name: '한옥 두루마기', ico: '🧥', set: 'hanok', stats: { baseHp: 24, dmgTakenMul: -0.03 } },
  '3_acc': { name: '해시계 반지', ico: '💍', set: 'hanok', stats: { crit: 0.04, gaugeMul: 0.06 } },
  '3_talisman': { name: '훈민 부적', ico: '📜', set: 'hanok', stats: { xpMul: 0.08, goldMul: 0.10 } },
  // ── AD 1978 구산의 철교 — 철교의 바람 세트
  '4_weapon': { name: '강철 렌치도', ico: '🗡', set: 'rail', stats: { atkMul: 0.10, crit: 0.03 } },
  '4_armor': { name: '철교 작업복', ico: '🧥', set: 'rail', stats: { baseHp: 28, dmgTakenMul: -0.04 } },
  '4_acc': { name: '노을 목걸이', ico: '💠', set: 'rail', stats: { goldMul: 0.10, leechFlat: 2 } },
  '4_talisman': { name: '은여우 꼬리 부적', ico: '📜', set: 'rail', stats: { dodgeCdMul: -0.06, speedMul: 0.04 } },
  // ── AD 2027 한강의 문 — 만년의 문지기 세트
  '5_weapon': { name: '만년의 검', ico: '🗡', set: 'hangang', stats: { atkMul: 0.12, crit: 0.04, heavyMul: 0.05 } },
  '5_armor': { name: '새벽의 갑옷', ico: '🧥', set: 'hangang', stats: { baseHp: 34, dmgTakenMul: -0.04 } },
  '5_acc': { name: '한강의 빛 구슬', ico: '💠', set: 'hangang', stats: { gaugeMul: 0.08, xpMul: 0.08, crit: 0.03 } },
  '5_talisman': { name: '천년 인장', ico: '📜', set: 'hangang', stats: { pulseDmg: 0.10, pulseR: 0.08, atkMul: 0.04 } }
};

var EQUIP_SETS = {
  mago: { id: 'mago', name: '마고의 혼', era: 0, two: { baseHp: 15 }, four: { dmgTakenMul: -0.06, slowAura: 0.12 }, twoTxt: '최대 체력 +15', fourTxt: '받는 피해 -6% · 주변 적 둔화' },
  sindan: { id: 'sindan', name: '신단수의 축복', era: 1, two: { atkMul: 0.06 }, four: { crit: 0.08, xpMul: 0.10 }, twoTxt: '공격력 +6%', fourTxt: '치명타 +8% · 경험치 +10%' },
  cheoyong: { id: 'cheoyong', name: '처용가', era: 2, two: { gaugeMul: 0.10 }, four: { pulseR: 0.10, invulnBonus: 0.15 }, twoTxt: '봉인 게이지 획득 +10%', fourTxt: '봉인 반경 +10% · 피격 무적 +0.15초' },
  hanok: { id: 'hanok', name: '도성의 지혜', era: 3, two: { goldMul: 0.15 }, four: { atkMul: 0.08, gaugeMul: 0.08 }, twoTxt: '골드 +15%', fourTxt: '공격력 +8% · 봉인 게이지 +8%' },
  rail: { id: 'rail', name: '철교의 바람', era: 4, two: { speedMul: 0.06 }, four: { dodgeCdMul: -0.12, crit: 0.05 }, twoTxt: '이동 속도 +6%', fourTxt: '회피 쿨다운 -12% · 치명타 +5%' },
  hangang: { id: 'hangang', name: '만년의 문지기', era: 5, two: { atkMul: 0.10 }, four: { baseHp: 30, pulseDmg: 0.15, dmgTakenMul: -0.05 }, twoTxt: '공격력 +10%', fourTxt: '최대 체력 +30 · 봉인 피해 +15% · 받는 피해 -5%' }
};

var STAT_LABEL = {
  atkMul: '공격력', baseHp: '최대 체력', crit: '치명타 확률', critMul: '치명타 피해', heavyMul: '마무리 일격',
  speedMul: '이동 속도', dodgeCdMul: '회피 쿨다운', gaugeMul: '봉인 게이지', xpMul: '경험치', goldMul: '골드',
  dmgTakenMul: '받는 피해', pulseR: '봉인 반경', pulseDmg: '봉인 피해', leechFlat: '처치 회복', invulnBonus: '피격 무적', slowAura: '주변 둔화'
};
var STAT_ORDER = ['atkMul', 'baseHp', 'crit', 'critMul', 'heavyMul', 'speedMul', 'dodgeCdMul', 'gaugeMul', 'xpMul', 'goldMul', 'dmgTakenMul', 'pulseR', 'pulseDmg', 'leechFlat', 'invulnBonus', 'slowAura'];

function statFmt(k, v) {
  if (!v) return '0';
  var sign = v > 0 ? '+' : '-';
  var a = Math.abs(v);
  if (k === 'baseHp' || k === 'leechFlat') return sign + Math.round(a);
  if (k === 'invulnBonus') return sign + (Math.round(a * 100) / 100) + '초';
  var pct = Math.round(a * 1000) / 10;
  return sign + (pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)) + '%';
}

var EquipSys = (function () {
  function tplOf(inst) { return inst ? EQUIP_TPL[inst.tpl] : null; }
  function rarityOf(inst) { return RARITY[inst && inst.rarity] || RARITY.common; }
  function slotOf(inst) { var t = tplOf(inst); return t ? inst.tpl.split('_')[1] : null; }
  function eraOf(inst) { var t = tplOf(inst); return t ? parseInt(inst.tpl.split('_')[0], 10) : 0; }
  function nextUid() {
    var max = G.uidSeq || 1;
    for (var i = 0; i < G.inv.length; i++) if (G.inv[i].uid >= max) max = G.inv[i].uid + 1;
    for (var s in G.equip) if (G.equip[s] && G.equip[s].uid >= max) max = G.equip[s].uid + 1;
    if (window.CompanionSystem) max = Math.max(max, CompanionSystem.maxUid() + 1);
    G.uidSeq = max + 1;
    return max;
  }
  function validInst(o) {
    return o && typeof o.tpl === 'string' && EQUIP_TPL[o.tpl] && RARITY[o.rarity] && typeof o.uid === 'number';
  }

  function itemStats(inst) {
    var t = tplOf(inst); if (!t) return {};
    var r = rarityOf(inst), lv = Math.max(0, Math.min(EQUIP_MAX_LV, inst.lvl || 0));
    var scale = r.mult * (1 + ENHANCE_STEP * lv);
    var out = {};
    for (var k in t.stats) {
      var v = t.stats[k];
      if (k === 'baseHp' || k === 'leechFlat') out[k] = Math.max(1, Math.round(v * scale));
      else out[k] = Math.round(v * scale * 1000) / 1000;
    }
    return out;
  }

  function rollRarity(eraIdx, bonus) {
    var weights = {};
    for (var i = 0; i < RARITY_ORDER.length; i++) {
      var id = RARITY_ORDER[i];
      weights[id] = RARITY[id].w;
    }
    weights.rare += eraIdx * 4 + (bonus || 0) * 10;
    weights.epic += eraIdx * 3 + (bonus || 0) * 22;
    weights.legend += eraIdx * 0.8 + (bonus || 0) * 7;
    var total = 0; for (var k in weights) total += weights[k];
    var r = Math.random() * total;
    for (var j = 0; j < RARITY_ORDER.length; j++) { r -= weights[RARITY_ORDER[j]]; if (r <= 0) return RARITY_ORDER[j]; }
    return 'common';
  }

  function rollItem(eraIdx, forceRarity, slot) {
    eraIdx = clamp(eraIdx | 0, 0, 5);
    var sl = slot || EQUIP_SLOT_ORDER[(Math.random() * 4) | 0];
    var rar = forceRarity || rollRarity(eraIdx, 0);
    return { uid: nextUid(), tpl: eraIdx + '_' + sl, rarity: rar, lvl: 0 };
  }
  function rollBossItem(eraIdx) {
    var r = Math.random();
    var rar = r < 0.14 ? 'legend' : (r < 0.78 ? 'epic' : 'rare');
    return rollItem(eraIdx, rar);
  }

  function itemName(inst, withLv) {
    var t = tplOf(inst); if (!t) return '?';
    var r = rarityOf(inst);
    var nm = t.name;
    if (r.id === 'legend') nm = '전설 · ' + nm;
    else if (r.id === 'epic') nm = '영웅 · ' + nm;
    return nm + ((inst.lvl || 0) > 0 ? ' +' + inst.lvl : '');
  }
  function enhanceCost(inst) {
    var r = rarityOf(inst);
    return Math.round((16 + (inst.lvl || 0) * 15) * r.mult);
  }
  function salvageValue(inst) {
    var r = rarityOf(inst);
    return Math.round(r.salvage * (1 + 0.45 * (inst.lvl || 0)));
  }

  /* ---- 인벤토리 조작 ---- */
  function addItem(inst, silent) {
    // 빈 슬롯이면 바로 자동 장착
    var slot = slotOf(inst);
    if (slot && G.equip && !G.equip[slot]) {
      G.equip[slot] = inst;
      recalcStats();
      return inst;
    }
    G.inv.push(inst);
    if (G.inv.length > 36) {
      // 가방이 가득 차면 가장 낮은 가치부터 자동 분해
      var worstIdx = 0, worst = 1e9;
      for (var i = 0; i < G.inv.length; i++) {
        var r = rarityOf(G.inv[i]);
        var score = RARITY_ORDER.indexOf(r.id) * 10 + (G.inv[i].lvl || 0);
        if (score < worst) { worst = score; worstIdx = i; }
      }
      var gone = G.inv.splice(worstIdx, 1)[0];
      var g = salvageValue(gone); G.gold += g;
      if (!silent) toast('🎒 가방이 가득 차 «' + itemName(gone) + '» 자동 분해 (+' + g + ' 엽전)', 2400);
    }
    return inst;
  }
  function removeFromInv(inst) {
    var i = G.inv.indexOf(inst); if (i >= 0) G.inv.splice(i, 1);
  }
  function equipItem(inst) {
    var slot = slotOf(inst); if (!slot) return false;
    var cur = G.equip[slot];
    if (cur === inst) return false;
    removeFromInv(inst);
    if (cur) G.inv.push(cur);
    G.equip[slot] = inst;
    recalcStats(); Sfx.sfx('choice');
    return true;
  }
  function unequipSlot(slot) {
    var cur = G.equip[slot]; if (!cur) return false;
    G.equip[slot] = null; G.inv.push(cur); recalcStats(); Sfx.sfx('uiClick');
    return true;
  }
  function salvage(inst) {
    var g = salvageValue(inst);
    if (G.equip[slotOf(inst)] === inst) G.equip[slotOf(inst)] = null;
    removeFromInv(inst);
    G.gold += g; recalcStats(); Sfx.sfx('coin');
    return g;
  }
  function enhance(inst) {
    var lv = inst.lvl || 0;
    if (lv >= EQUIP_MAX_LV) return { ok: false, msg: '이미 최대 강화(+' + EQUIP_MAX_LV + ')예요' };
    var cost = enhanceCost(inst);
    if (G.gold < cost) return { ok: false, msg: '엽전이 부족해요 (' + cost + ' 필요)' };
    G.gold -= cost; inst.lvl = lv + 1;
    recalcStats(); Sfx.sfx('levelup');
    return { ok: true, msg: itemName(inst) + ' 강화 성공!', lvl: inst.lvl, cost: cost };
  }

  /* ---- 스탯 반영 (recalcStats에서 호출) ---- */
  function applyStats(S) {
    S.sets = [];
    if (!S) return;
    var counts = {};
    for (var i = 0; i < EQUIP_SLOT_ORDER.length; i++) {
      var inst = G.equip && G.equip[EQUIP_SLOT_ORDER[i]];
      if (!inst) continue;
      var st = itemStats(inst);
      for (var k in st) if (typeof S[k] === 'number') S[k] += st[k];
      var t = tplOf(inst); if (t && t.set) counts[t.set] = (counts[t.set] || 0) + 1;
    }
    for (var sid in EQUIP_SETS) {
      var n = counts[sid] || 0; if (n < 2) continue;
      var set = EQUIP_SETS[sid];
      S.sets.push({ id: sid, name: set.name, count: n, tier: n >= 4 ? 4 : 2 });
      for (var k2 in set.two) if (typeof S[k2] === 'number') S[k2] += set.two[k2];
      if (n >= 4) for (var k3 in set.four) if (typeof S[k3] === 'number') S[k3] += set.four[k3];
    }
  }

  /* ---- 저장/복원 ---- */
  function resetState(save) {
    G.equip = { weapon: null, armor: null, acc: null, talisman: null };
    G.inv = [];
    if (save) {
      var eq = save.equip || {};
      for (var i = 0; i < EQUIP_SLOT_ORDER.length; i++) {
        var sl = EQUIP_SLOT_ORDER[i], o = eq[sl];
        if (validInst(o) && slotOf(o) === sl) G.equip[sl] = { uid: o.uid, tpl: o.tpl, rarity: o.rarity, lvl: Math.max(0, Math.min(EQUIP_MAX_LV, o.lvl || 0)) };
      }
      if (Array.isArray(save.inv)) {
        for (var j = 0; j < save.inv.length && G.inv.length < 36; j++) {
          var it = save.inv[j];
          if (validInst(it)) G.inv.push({ uid: it.uid, tpl: it.tpl, rarity: it.rarity, lvl: Math.max(0, Math.min(EQUIP_MAX_LV, it.lvl || 0)) });
        }
      }
      G.uidSeq = Math.max(1, save.uidSeq || 1);
    } else {
      G.uidSeq = 1;
    }
  }
  function exportState() {
    return { equip: G.equip, inv: G.inv, uidSeq: G.uidSeq };
  }

  return {
    tplOf: tplOf, rarityOf: rarityOf, slotOf: slotOf, eraOf: eraOf, itemStats: itemStats, itemName: itemName,
    rollRarity: rollRarity, rollItem: rollItem, rollBossItem: rollBossItem,
    enhanceCost: enhanceCost, salvageValue: salvageValue,
    addItem: addItem, equipItem: equipItem, unequipSlot: unequipSlot, salvage: salvage, enhance: enhance,
    applyStats: applyStats, resetState: resetState, exportState: exportState, nextUid: nextUid
  };
})();

/* =========================================================== 장비 탭 UI */
var EquipUI = (function () {
  var selKey = null;   // 'eq:slot' 또는 인벤토리 uid
  function $(id) { return document.getElementById(id); }
  function statUnion(a, b) {
    var keys = {};
    for (var k in a) keys[k] = 1; for (var k2 in b) keys[k2] = 1;
    return STAT_ORDER.filter(function (k) { return keys[k]; });
  }
  function chipEl(txt, cls) { var s = document.createElement('span'); s.className = cls || 'eq-chip'; s.textContent = txt; return s; }

  function render() {
    var root = $('tab-equip'); if (!root || !G.player) return;
    root.innerHTML = '';
    // ---- 4슬롯
    var slots = document.createElement('div'); slots.className = 'eq-slots';
    EQUIP_SLOT_ORDER.forEach(function (sl) {
      var def = EQUIP_SLOTS[sl], inst = G.equip[sl];
      var b = document.createElement('button');
      b.className = 'eq-slot' + (inst ? ' filled r-' + inst.rarity : ' empty') + (selKey === 'eq:' + sl ? ' sel' : '');
      b.setAttribute('data-slot', sl);
      var rar = inst ? EquipSys.rarityOf(inst) : null;
      b.innerHTML = '<span class="eq-slot-top">' + def.ico + ' ' + def.name + '</span>' +
        (inst ? '<b style="color:' + rar.color + '">' + EquipSys.itemName(inst) + '</b><small>' + rar.name + '</small>' : '<b class="eq-none">비어 있음</b><small>' + def.desc + '</small>');
      b.addEventListener('click', function () {
        if (!inst) { selKey = null; render(); return; }
        selKey = 'eq:' + sl; Sfx.sfx('uiClick'); render();
      });
      slots.appendChild(b);
    });
    root.appendChild(slots);

    // ---- 세트 시너지
    var counts = {};
    EQUIP_SLOT_ORDER.forEach(function (sl) { var it = G.equip[sl]; if (it) { var t = EquipSys.tplOf(it); if (t && t.set) counts[t.set] = (counts[t.set] || 0) + 1; } });
    var setWrap = document.createElement('div'); setWrap.className = 'eq-sets';
    var activeSets = 0;
    for (var sid in EQUIP_SETS) {
      var set = EQUIP_SETS[sid], n = counts[sid] || 0;
      if (n <= 0) continue;
      var chip = document.createElement('div');
      chip.className = 'eq-set' + (n >= 2 ? ' on' : '');
      chip.innerHTML = '<b>✦ ' + set.name + ' ' + n + '/4</b>' +
        '<span class="' + (n >= 2 ? 'ok' : '') + '">2세트: ' + set.twoTxt + '</span>' +
        '<span class="' + (n >= 4 ? 'ok' : '') + '">4세트: ' + set.fourTxt + '</span>';
      setWrap.appendChild(chip); if (n >= 2) activeSets++;
    }
    if (!setWrap.children.length) {
      var note = document.createElement('div'); note.className = 'eq-set-note';
      note.textContent = '같은 시대 세트 장비를 2개·4개 장착하면 세트 시너지가 발동한다 (마고·신단수·처용·도성·철교·한강).';
      setWrap.appendChild(note);
    }
    root.appendChild(setWrap);

    // ---- 가방
    var sec = document.createElement('div'); sec.className = 'menu-sec';
    sec.innerHTML = '가방 <span class="eq-gold">엽전 ' + G.gold + ' · ' + G.inv.length + '개</span>';
    root.appendChild(sec);
    var list = document.createElement('div'); list.className = 'eq-list';
    if (!G.inv.length) {
      var em = document.createElement('div'); em.className = 'eq-empty'; em.textContent = '가방이 비었다 — 몬스터·보물상자·보스를 잡으면 장비가 떨어진다.';
      list.appendChild(em);
    }
    // 희귀도 높은 순 → 강화 순
    var sorted = G.inv.slice().sort(function (a, b) {
      var d = RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
      if (d) return d;
      return (b.lvl || 0) - (a.lvl || 0);
    });
    sorted.forEach(function (inst) {
      var t = EquipSys.tplOf(inst), r = EquipSys.rarityOf(inst), sl = EquipSys.slotOf(inst);
      var b = document.createElement('button');
      b.className = 'eq-row r-' + inst.rarity + (selKey === inst.uid ? ' sel' : '');
      b.setAttribute('data-uid', String(inst.uid));
      b.innerHTML = '<span class="eq-ico">' + (t ? t.ico : '❔') + '</span>' +
        '<span class="eq-row-main"><b style="color:' + r.color + '">' + EquipSys.itemName(inst) + '</b><small>' + EQUIP_SLOTS[sl].name + ' · ' + r.name + '</small></span>' +
        '<span class="eq-row-tag">' + (sl ? EQUIP_SLOTS[sl].ico : '') + '</span>';
      b.addEventListener('click', function () { selKey = inst.uid; Sfx.sfx('uiClick'); render(); });
      list.appendChild(b);
    });
    root.appendChild(list);

    // ---- 선택 상세 (비교 · 강화 · 분해)
    var detail = document.createElement('div'); detail.className = 'eq-detail';
    var sel = null, selIsEquipped = false, selSlot = null;
    if (selKey && typeof selKey === 'string' && selKey.indexOf('eq:') === 0) {
      selSlot = selKey.slice(3); sel = G.equip[selSlot]; selIsEquipped = !!sel;
    } else if (typeof selKey === 'number') {
      for (var i = 0; i < G.inv.length; i++) if (G.inv[i].uid === selKey) { sel = G.inv[i]; break; }
      if (sel) selSlot = EquipSys.slotOf(sel);
    }
    if (!sel && sorted.length) { sel = sorted[0]; selSlot = EquipSys.slotOf(sel); }
    if (sel) {
      var tp = EquipSys.tplOf(sel), rr = EquipSys.rarityOf(sel);
      var curEquipped = (!selIsEquipped && selSlot) ? G.equip[selSlot] : null;
      var head = document.createElement('div'); head.className = 'eq-d-head';
      head.innerHTML = '<b style="color:' + rr.color + '">' + (tp ? tp.ico : '') + ' ' + EquipSys.itemName(sel) + '</b>' +
        '<small>' + EQUIP_SLOTS[selSlot].name + ' · ' + rr.name + ' · ' + (tp && tp.set ? EQUIP_SETS[tp.set].name : '') + '</small>';
      detail.appendChild(head);

      var mine = EquipSys.itemStats(sel), other = curEquipped ? EquipSys.itemStats(curEquipped) : null;
      var box = document.createElement('div'); box.className = 'eq-stats';
      statUnion(mine, other || {}).forEach(function (k) {
        var v = mine[k] || 0, o = other ? (other[k] || 0) : 0;
        var row = document.createElement('div'); row.className = 'eq-stat';
        var delta = Math.round((v - o) * 1000) / 1000;
        var dHtml = '';
        if (other) {
          if (delta > 0.0001) dHtml = '<i class="up">+' + statFmt(k, delta).replace('+', '') + '</i>';
          else if (delta < -0.0001) dHtml = '<i class="down">' + statFmt(k, delta) + '</i>';
        }
        row.innerHTML = '<span>' + STAT_LABEL[k] + '</span><b>' + statFmt(k, v) + '</b>' + dHtml;
        box.appendChild(row);
      });
      detail.appendChild(box);
      if (curEquipped) {
        var cmp = document.createElement('div'); cmp.className = 'eq-cmp';
        cmp.innerHTML = '현재 장착: <b style="color:' + EquipSys.rarityOf(curEquipped).color + '">' + EquipSys.itemName(curEquipped) + '</b> 대비 <i class="up">초록 ▲</i> / <i class="down">빨강 ▼</i>';
        detail.appendChild(cmp);
      }

      var btns = document.createElement('div'); btns.className = 'eq-btns';
      if (selIsEquipped) {
        var bU = document.createElement('button'); bU.className = 'mbtn'; bU.id = 'eq-unequip'; bU.textContent = '해제';
        bU.addEventListener('click', function () { EquipSys.unequipSlot(selSlot); toast('해제 — ' + EquipSys.itemName(sel) + '을(를) 가방에 넣었다', 1400); selKey = sel.uid; render(); if (window.syncMenuAfterChange) window.syncMenuAfterChange(); });
        btns.appendChild(bU);
      } else {
        var bE = document.createElement('button'); bE.className = 'mbtn primary'; bE.id = 'eq-equip'; bE.textContent = '장착';
        bE.addEventListener('click', function () {
          EquipSys.equipItem(sel);
          toast('⚔ 장착 — ' + EquipSys.itemName(sel), 1500);
          render(); if (window.syncMenuAfterChange) window.syncMenuAfterChange();
        });
        btns.appendChild(bE);
      }
      var lv = sel.lvl || 0, maxed = lv >= EQUIP_MAX_LV, cost = EquipSys.enhanceCost(sel);
      var bH = document.createElement('button'); bH.className = 'mbtn eq-enh'; bH.id = 'eq-enhance';
      bH.textContent = maxed ? '강화 최고 (+' + EQUIP_MAX_LV + ')' : '강화 +' + (lv + 1) + ' (' + cost + ' 엽전)';
      if (maxed) bH.disabled = true;
      bH.addEventListener('click', function () {
        var res = EquipSys.enhance(sel);
        if (!res.ok) { toast('✕ ' + res.msg, 1500); Sfx.sfx('uiBack'); return; }
        toast('✨ ' + res.msg + ' — 엽전 -' + res.cost, 1500);
        render(); if (window.syncMenuAfterChange) window.syncMenuAfterChange();
      });
      btns.appendChild(bH);
      var bS = document.createElement('button'); bS.className = 'mbtn danger'; bS.id = 'eq-salvage';
      bS.textContent = '분해 (+' + EquipSys.salvageValue(sel) + ')';
      bS.addEventListener('click', function () {
        var g = EquipSys.salvage(sel); selKey = null;
        toast('♻ 분해 — 엽전 +' + g, 1400);
        render(); if (window.syncMenuAfterChange) window.syncMenuAfterChange();
      });
      btns.appendChild(bS);
      detail.appendChild(btns);
    }
    root.appendChild(detail);
  }
  return { render: render, reset: function () { selKey = null; } };
})();
