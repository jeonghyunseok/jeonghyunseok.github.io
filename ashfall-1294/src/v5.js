/* 재의 주파수 (ASHFALL · 129.4 MHz) v5 — 진화 · 융합 · 공명 편대 데이터 테이블
 * 게임 상태를 모르는 순수 데이터/규칙만 담는다. 실제 실행은 game.js가 EVV5를 읽어 처리. */
(function () {
  'use strict';
  const ELK = ['fire', 'water', 'grass', 'ice', 'rock', 'wind'];
  const ELKO = { fire: '불', water: '물', grass: '풀', ice: '얼음', rock: '바위', wind: '바람' };
  const ELHUE = { fire: -24, water: 168, grass: 96, ice: 152, rock: 32, wind: 116 };

  // ---- 1. 진화 (3단계) -------------------------------------------------------
  const EVO_LABEL = ['', '기본형', '각성형', '공명 정점형'];
  const EVO_ROMAN = ['', 'I', 'II', 'III'];
  // 14 기본 종별 진화명 [2단계(각성), 3단계(정점)]
  const SP_EVO = [
    ['싹틔운 슬라임', '만개한 재의 수호자'],
    ['꽃피운 먼지토끼', '백화의 질주자'],
    ['강철깃 녹슨새', '폭풍의 송신새'],
    ['이끼왕 잿빛곰', '숲을 되새긴 대곰'],
    ['화로지기 도깨불', '불씨의 대주술사'],
    ['만개버섯 포자요정', '꿈결 포자 여왕'],
    ['맹독갑 독성게', '잿물의 해왕'],
    ['진주공 장갑조개', '심해 파일런'],
    ['철날개 경계새', '유영 망루새'],
    ['모래폭풍 사구여우', '국경을 넘은 여우'],
    ['균열룡 용암도마뱀', '분화의 주파수룡'],
    ['무너진 요새 골렘', '최후의 아파트 거신'],
    ['서리송곳니 동결늑대', '동결 군주의 늑대'],
    ['빙관왕 결빙펭귄', '영원한 겨울의 펭귄왕']
  ];
  // 종별 한 단어 실루엣 이름 (하이브리드 조합명에 사용)
  const SP_WORD = ['슬라임', '토끼', '철새', '곰', '도깨비', '버섯요정', '게', '조개', '갈매기', '여우', '도마뱀', '골렘', '늑대', '펭귄'];
  // 진화 단계별 배율 (1→2→3)
  const EVO_MULT = [
    null,
    { dmg: 1.0, hp: 1.0, spd: 1.0, cd: 1.0 },
    { dmg: 1.5, hp: 1.45, spd: 1.07, cd: 0.92 },
    { dmg: 2.15, hp: 2.0, spd: 1.14, cd: 0.84 }
  ];
  // 진화 조건: idx = 현재 단계(1 또는 2)
  const EVO_COST = [
    null,
    { lv: 5, scrap: 12, batt: 1, core: 0 },
    { lv: 12, scrap: 40, batt: 4, core: 1 }
  ];
  const EVO_STAT_GAIN = [
    null,
    '+50% 공격 · +45% 체력 · 공격준비 -8%',
    '+115% 공격 · +100% 체력 · 공격준비 -16%'
  ];

  // ---- 2. 융합 / 합체 ---------------------------------------------------------
  // 같은 속성/다른 속성 2색 조합 접두어 (순서는 ELK 순)
  const COMB = {
    'fire|water': '증기', 'fire|grass': '화목', 'fire|ice': '열상', 'fire|rock': '용철', 'fire|wind': '화풍',
    'water|grass': '수림', 'water|ice': '서리', 'water|rock': '진흙', 'water|wind': '폭우',
    'grass|ice': '동결초', 'grass|rock': '이끼', 'grass|wind': '표풍',
    'ice|rock': '빙암', 'ice|wind': '눈보라', 'rock|wind': '모래'
  };
  // 융합 재료 B의 속성에서 승계되는 패시브 특성
  const TRAITS = {
    fire: { ko: '연소', desc: '편대 공격력 +10%', mods: { dmg: 1.10 } },
    water: { ko: '파동', desc: '편대 공격 준비 -8%', mods: { cd: 0.92 } },
    grass: { ko: '생장', desc: '편대 체력 +15% · 8초마다 재생', mods: { hp: 1.15 }, regenSec: 8 },
    ice: { ko: '동결', desc: '편대 치명타 +12% (치명타 ×1.6)', mods: { crit: 0.12 } },
    rock: { ko: '경화', desc: '받는 피해 -12%', mods: { taken: 0.88 } },
    wind: { ko: '가속', desc: '공격 준비 -6% · 이동속도 +6%', mods: { cd: 0.94, spd: 1.06 } }
  };
  // 시그니처 융합 레시피 8종 (sN = 기본종 id, aN = 변종 실루엣 arch)
  const RECIPES = [
    { id: 'ember', a: 's0', b: 's4', name: '불씨싹 잔향', desc: '꺼진 재에서 불꽃이 다시 싹을 틔운다', mods: { dmg: 1.12 }, regenSec: 10 },
    { id: 'gale', a: 's1', b: 's2', name: '질풍토끼', desc: '땅을 박차고 바람처럼 내닫는다', mods: { cd: 0.86, spd: 1.06 } },
    { id: 'bulwark', a: 's3', b: 's11', name: '이끼 강철거신', desc: '무너지지 않는 성벽이 되어 선다', mods: { taken: 0.85, hp: 1.15 } },
    { id: 'frost', a: 's9', b: 's12', name: '서리사구 늑대', desc: '모래와 서리를 함께 물고 달린다', mods: { crit: 0.15 } },
    { id: 'amp', a: 's10', b: 's13', name: '열빙 공명체', desc: '용암과 얼음 사이에서 129.4가 증폭된다', mods: { res: 1.25 } },
    { id: 'tide', a: 's6', b: 's7', name: '파도 철갑', desc: '잿물 파도를 등에 이고 버틴다', mods: { res: 1.1, dmg: 1.1 } },
    { id: 'hunt', a: 'a1', b: 'a5', name: '사냥의 이중주', desc: '여우와 늑대의 본능이 하나로 겹친다', mods: { dmg: 1.12 } },
    { id: 'night', a: 'a2', b: 'a9', name: '밤하늘의 비늘', desc: '용의 비늘에 박쥐의 밤이 스몄다', mods: { cd: 0.9, crit: 0.08 } }
  ];
  const RECIPE_BY_ID = {};
  for (const r of RECIPES) RECIPE_BY_ID[r.id] = r;
  function recipeFor(ka, kb) {
    for (const r of RECIPES) if ((r.a === ka && r.b === kb) || (r.a === kb && r.b === ka)) return r;
    return null;
  }
  // 별(성급) 배율 ★1~★5
  const STAR_MULT_DMG = [0, 1.0, 1.14, 1.28, 1.42, 1.56];
  const STAR_MULT_HP = [0, 1.0, 1.12, 1.24, 1.36, 1.48];

  // ---- 3. 활성 파티 · 전술 진형 ------------------------------------------------
  const PARTY_MAX = 6;
  const PARTY_DEFAULT_UNLOCK = 4;
  // 5·6번째 칸 해금: 코인 또는 기지 무선탑(antenna) 레벨
  const SLOT_UNLOCK = {
    5: { coins: 600, antenna: 1 },
    6: { coins: 1500, antenna: 3 }
  };
  const FORMATIONS = [
    { id: 'charge', ko: '돌격', desc: '전방에 집중 배치 · 화력 +8%', offs: [[0, 34], [-20, 22], [20, 22], [-34, 12], [34, 12], [0, 50]] },
    { id: 'guard', ko: '수호', desc: '플레이어 주변 방어 · 받는 피해 -8%', offs: [[0, 13], [-22, 4], [22, 4], [-16, -18], [16, -18], [0, -25]] },
    { id: 'spread', ko: '확산', desc: '넓게 포위 · 탐지/사거리 +12%', offs: [[-26, 16], [26, 16], [-46, -2], [46, -2], [-30, -26], [30, -26]] }
  ];
  const FORMATION_BY_ID = {};
  for (const f of FORMATIONS) FORMATION_BY_ID[f.id] = f;

  // ---- 4. 129.4 MHz 주파수 공명 ------------------------------------------------
  const RES = {
    singlePct: [0, 0, 0.15, 0.25],   // 같은 속성 2 / 3마리 이상
    harmony: { distinct: 3, cd: 0.85, spd: 1.08, resGain: 1.2 },
    over: { need: 2, dmg: 1.12, crit: 0.1, resGain: 1.15 },
    overT: 4.0,
    overDmg: 1.2,
    overCd: 0.45
  };
  const OD = {
    fire: { ko: '화염 충격파', desc: '주변 130px 광역 폭발', c: '#ff7b3a', c2: '#ffe066' },
    water: { ko: '파수 보호막', desc: '피해 1회 무효 보호막 + 체력 회복', c: '#3aa7ff', c2: '#d8f0ff' },
    grass: { ko: '생명 공명', desc: '편대 완전 치유 + 플레이어 회복', c: '#4fbf52', c2: '#dff6c0' },
    ice: { ko: '연쇄 번개', desc: '최대 5마리에게 연쇄 뇌격', c: '#7fe0f0', c2: '#ffffff' },
    rock: { ko: '지진 충격', desc: '광역 충격 + 넉백', c: '#e0b47e', c2: '#ffd84a' },
    wind: { ko: '돌풍 가속', desc: '광역 돌풍 + 회피·스태미나 회복', c: '#7fd4b8', c2: '#e6fff4' }
  };

  window.EVV5 = {
    ELK, ELKO, ELHUE, EVO_LABEL, EVO_ROMAN, SP_EVO, SP_WORD, EVO_MULT, EVO_COST, EVO_STAT_GAIN,
    COMB, TRAITS, RECIPES, RECIPE_BY_ID, recipeFor, STAR_MULT_DMG, STAR_MULT_HP,
    PARTY_MAX, PARTY_DEFAULT_UNLOCK, SLOT_UNLOCK, FORMATIONS, FORMATION_BY_ID,
    RES, OD
  };
})();
