/* 만년의 문 — 데이터 (시대 6 · 보스 6 · 전설 이벤트 8 · 유물 16 · 무기 6 · 퍽 12) */
'use strict';

var WEAPONS = {
  dagger: {
    id: 'dagger', name: '황동 단검', icon: '🗡️', desc: '빠른 3연타 · 첫 불씨와 함께 깨어난 기본 무기',
    kind: 'melee', range: 80, arc: 2.05, cd: 0.23, dmg: 1.0, heavy: 1.7, knock: 1.0, color: '#ffd166', accent: '#fff3c4'
  },
  pick: {
    id: 'pick', name: '빙하 곡괭이', icon: '⛏️', desc: '넓고 묵직한 한 방 · 강한 넉백',
    kind: 'melee', range: 98, arc: 2.65, cd: 0.35, dmg: 1.45, heavy: 2.05, knock: 1.7, color: '#bfe9ff', accent: '#ffffff'
  },
  spear: {
    id: 'spear', name: '청동 방패검', icon: '🛡️', desc: '길게 찌르는 일격 · 앞줄 전부 관통',
    kind: 'melee', range: 132, arc: 0.72, cd: 0.25, dmg: 1.22, heavy: 2.0, knock: 1.05, pierce: true, color: '#b9e08a', accent: '#f2ffd6'
  },
  fan: {
    id: 'fan', name: '처용의 부채', icon: '🪭', desc: '부채꼴 바람 칼날 3장을 날린다',
    kind: 'fan', range: 66, arc: 2.2, cd: 0.30, dmg: 0.6, heavy: 1.5, knock: 0.8, proj: 'wind', color: '#9fd8ff', accent: '#ffffff'
  },
  talisman: {
    id: 'talisman', name: '전우치 부적', icon: '📜', desc: '적을 따라가는 부적을 던진다',
    kind: 'talisman', range: 44, arc: 1.5, cd: 0.30, dmg: 0.95, heavy: 1.55, knock: 0.7, proj: 'talisman', color: '#ffb27a', accent: '#fff1d6'
  },
  wrench: {
    id: 'wrench', name: '구산 렌치', icon: '🔧', desc: '360° 회전 타격 · 번개가 옆 적으로 튄다',
    kind: 'melee', range: 90, arc: 6.283, cd: 0.34, dmg: 1.0, heavy: 1.55, knock: 1.2, chain: true, color: '#ffe08a', accent: '#fffbe0'
  }
};
var WEAPON_ORDER = ['dagger', 'pick', 'spear', 'fan', 'talisman', 'wrench'];
var ATTACK_BASE = 17;   // 기본 한 방 위력 (무기 dmg 배율과 곱해진다)

/* 전설 유물 16종 (핵심 12 + 숨은 4) */
var RELICS = {
  dokkaebi_bat: { id: 'dokkaebi_bat', name: '도깨비 방망이', icon: '🏏', desc: '공격력 +20% · 금 나와라! 골드 +20%', stats: { atkMul: 0.2, goldMul: 0.2 }, set: 'dokkaebi' },
  dokkaebi_hat: { id: 'dokkaebi_hat', name: '도깨비 감투', icon: '🎩', desc: '회피 쿨다운 -25% · 회피 무적 +0.12초', stats: { dodgeCdMul: -0.25, invulnBonus: 0.12 }, set: 'dokkaebi' },
  gold_axe: { id: 'gold_axe', name: '금도끼', icon: '🪓', desc: '공격력 +30%', stats: { atkMul: 0.3 }, set: 'dokkaebi' },
  silver_axe: { id: 'silver_axe', name: '은도끼', icon: '🥈', desc: '치명타 확률 +20%', stats: { crit: 0.2 }, set: 'dokkaebi' },
  iron_axe: { id: 'iron_axe', name: '철도끼', icon: '🪨', desc: '최대 체력 +35', stats: { baseHp: 35 }, set: 'dokkaebi' },
  revive: { id: 'revive', name: '바리데기 생명수', icon: '🧪', desc: '쓰러져도 한 번 다시 일어난다', flag: 'revive' },
  lotus: { id: 'lotus', name: '장화홍련 연꽃', icon: '🪷', desc: '봉인 파열 시 체력 15 회복 · 최대 체력 +15', stats: { baseHp: 15, pulseHeal: 15 } },
  clone: { id: 'clone', name: '전우치 분신 부적', icon: '🀄', desc: '5번째 공격마다 분신이 함께 벤다', flag: 'clone' },
  reflect: { id: 'reflect', name: '전우치 반사 부적', icon: '🔮', desc: '근처의 탄막을 튕겨 되돌린다', flag: 'reflect' },
  critboom: { id: 'critboom', name: '여우구슬', icon: '🟠', desc: '치명타 시 여우불이 터진다', flag: 'critboom' },
  lifesteal: { id: 'lifesteal', name: '흡혈 구슬', icon: '🩸', desc: '적 처치 시 체력 5 회복', stats: { leechFlat: 5 } },
  songpouch: { id: 'songpouch', name: '혹부리 노랫주머니', icon: '👝', desc: '경험치 +30% · 골드 +30%', stats: { xpMul: 0.3, goldMul: 0.3 } },
  cheoyong_mask: { id: 'cheoyong_mask', name: '처용의 얼굴', icon: '🎭', desc: '주변 적이 느려진다 · 받는 피해 -10%', stats: { dmgTakenMul: -0.1, slowAura: 0.22 } },
  haetae_eye: { id: 'haetae_eye', name: '해태의 눈', icon: '👁️', desc: '봉인 반경 +25% · 받는 피해 -8%', stats: { pulseR: 0.25, dmgTakenMul: -0.08 } },
  honecheon: { id: 'honecheon', name: '혼천의 톱니', icon: '⚙️', desc: '봉인 게이지 획득 +30%', stats: { gaugeMul: 0.3 } },
  ureong_table: { id: 'ureong_table', name: '우렁각시 밥상', icon: '🍚', desc: '최대 체력 +25', stats: { baseHp: 25 } },
  baridegi_flower: { id: 'baridegi_flower', name: '저승꽃', icon: '🌺', desc: '치명타 +12% · 적중 시 체력 2 회복', stats: { crit: 0.12, hitHeal: 2 } }
};

var SYNERGIES = [
  { id: 'dokkaebi', name: '도깨비 대소동', need: ['dokkaebi_bat', 'dokkaebi_hat', 'gold_axe', 'silver_axe', 'iron_axe'], count: 2, desc: '도깨비 유물 2개 이상 — 공격력 +10% · 골드 자석', fx: { atkMul: 0.1, goldMagnet: 1 } },
  { id: 'baridegi', name: '연꽃 생명수', need: ['revive', 'lotus'], count: 2, desc: '부활 시 70% 체력으로 · 봉인 회복 +10', fx: { revivePct: 0.1, pulseHeal: 10 } },
  { id: 'jeonwoochi', name: '전우치 도술', need: ['clone', 'reflect'], count: 2, desc: '분신이 4번째 공격마다 · 반사 탄환 강화', fx: { cloneEvery: -1, reflectMul: 0.5 } },
  { id: 'gumiho', name: '여우의 만찬', need: ['critboom', 'lifesteal'], count: 2, desc: '치명타 폭발 +25% · 폭발 시 체력 3 회복', fx: { boomMul: 0.25, boomHeal: 3 } },
  { id: 'cheoyong', name: '처용가', need: ['cheoyong_mask', 'haetae_eye'], count: 2, desc: '봉인 기절 +0.7초 · 반경 +10%', fx: { stunAdd: 0.7, pulseR: 0.1 } },
  { id: 'gatekeeper', name: '만년의 문지기', need: ['honecheon', 'songpouch'], count: 2, desc: '게이지 획득 +15% · 경험치 +15%', fx: { gaugeMul: 0.15, xpMul: 0.15 } }
];

/* 레벨업 퍽 12종 */
var PERKS = [
  { id: 'atk', name: '날카로운 검날', icon: '⚔️', desc: '공격력 +15%', max: 4, fx: { atkMul: 0.15 } },
  { id: 'hp', name: '단단한 갑옷', icon: '❤️', desc: '최대 체력 +20 · 즉시 20 회복', max: 4, fx: { baseHp: 20 }, healNow: 20 },
  { id: 'spd', name: '빠른 발', icon: '👟', desc: '이동 속도 +10%', max: 3, fx: { speedMul: 0.1 } },
  { id: 'dodge', name: '짧은 호흡', icon: '💨', desc: '회피 쿨다운 -18%', max: 3, fx: { dodgeCdMul: -0.18 } },
  { id: 'gauge', name: '봉인 가속', icon: '✨', desc: '봉인 게이지 획득 +25%', max: 3, fx: { gaugeMul: 0.25 } },
  { id: 'reach', name: '봉인 확장', icon: '🌊', desc: '봉인 파열 반경·피해 +20%', max: 3, fx: { pulseR: 0.2, pulseDmg: 0.2 } },
  { id: 'combo', name: '연속 베기', icon: '🌀', desc: '3타(마무리) 피해 +25%', max: 3, fx: { heavyMul: 0.25 } },
  { id: 'crit', name: '부적 숙련', icon: '⚡', desc: '치명타 확률 +8%', max: 4, fx: { crit: 0.08 } },
  { id: 'leech', name: '생명의 샘', icon: '💧', desc: '적 처치 시 체력 3% 회복', max: 3, fx: { leechPct: 0.03 } },
  { id: 'lucky', name: '반짝이는 눈', icon: '🍀', desc: '경험치 +20% · 골드 +25%', max: 3, fx: { xpMul: 0.2, goldMul: 0.25 } },
  { id: 'guard', name: '강철 정신', icon: '🛡️', desc: '피격 무적 +0.25초 · 받는 피해 -10%', max: 3, fx: { invulnBonus: 0.25, dmgTakenMul: -0.1 } },
  { id: 'blast', name: '봉인 폭발', icon: '💥', desc: '봉인 파열 시 추가 폭발 (피해 +60%)', max: 2, fx: { blast: 1 } }
];

/* 전래동화 분기 이벤트 8종 — 제단에서 무작위로 등장 */
var LEGENDS = [
  {
    id: 'dokkaebi', name: '도깨비의 세 도끼', icon: '👹', color: '#ff9f43',
    speaker: '도깨비',
    text: '“금 도끼냐, 은 도끼냐, 철 도끼냐! 참된 놈은 어느 놈이냐?”',
    choices: [
      { label: '금도끼 — 공격력 +30%', relic: 'gold_axe' },
      { label: '은도끼 — 치명타 확률 +20%', relic: 'silver_axe' },
      { label: '철도끼 — 최대 체력 +35', relic: 'iron_axe' }
    ]
  },
  {
    id: 'dokkaebi2', name: '도깨비 방망이와 감투', icon: '🏏', color: '#ffb74d',
    speaker: '도깨비',
    text: '“금 나와라 뚝딱! …감투를 쓸래, 방망이를 들래? 하나만!”',
    choices: [
      { label: '방망이 — 공격력 +20% · 골드 +20%', relic: 'dokkaebi_bat' },
      { label: '감투 — 회피 쿨다운 -25% · 무적 +0.12초', relic: 'dokkaebi_hat' }
    ]
  },
  {
    id: 'ureong', name: '우렁각시의 밥상', icon: '🍚', color: '#8bd17c',
    speaker: '우렁각시',
    text: '“고단했지요. 뜨끈한 밥 한 상 차려 놨어요. 다 먹고 힘내요.”',
    choices: [
      { label: '한 상 뚝딱 — 완전 회복 · 최대 체력 +25', relic: 'ureong_table', heal: 'full' },
      { label: '반만 먹기 — 체력 40% 회복 · 봉인 게이지 +50', healPct: 0.4, gauge: 50 }
    ]
  },
  {
    id: 'baridegi', name: '바리데기의 생명수', icon: '🧪', color: '#7ec8e3',
    speaker: '바리데기',
    text: '“저승 길을 일곱 번 건너온 물이야. 한 모금이면 죽음도 비켜 간다.”',
    choices: [
      { label: '생명수 — 쓰러져도 한 번 부활', relic: 'revive' },
      { label: '저승꽃 — 치명타 +12% · 적중 시 회복 +2', relic: 'baridegi_flower' }
    ]
  },
  {
    id: 'jeonwoochi', name: '전우치의 부적', icon: '📜', color: '#ffb27a',
    speaker: '전우치',
    text: '“도술은 종이가 아니라 마음에서 나와. 하나만 골라 봐, 어때?”',
    choices: [
      { label: '분신 부적 — 5번째 공격마다 분신 베기', relic: 'clone' },
      { label: '반사 부적 — 다가오는 탄막을 되돌린다', relic: 'reflect' }
    ]
  },
  {
    id: 'gumiho', name: '구미호의 여우구슬', icon: '🟠', color: '#ff8a65',
    speaker: '구미호',
    text: '“사람의 혼을 삼키는 구슬이지. …너는 괴물을 삼키고 싶어?”',
    choices: [
      { label: '여우구슬 — 치명타 시 폭발', relic: 'critboom' },
      { label: '흡혈 구슬 — 적 처치 시 체력 +5', relic: 'lifesteal' }
    ]
  },
  {
    id: 'hokburi', name: '혹부리 영감의 노랫주머니', icon: '👝', color: '#d4a373',
    speaker: '혹부리 영감',
    text: '“노래 한 곡 불러 줄 테니, 이 주머니만 갖고 가시지요. 혹은 붙을 거예요!”',
    choices: [
      { label: '노랫주머니 — 경험치 +30% · 골드 +30%', relic: 'songpouch' },
      { label: '처용의 얼굴 — 주변 적 둔화 · 받는 피해 -10%', relic: 'cheoyong_mask' }
    ]
  },
  {
    id: 'haetae_eye', name: '해태의 눈', icon: '👁️', color: '#7bd3d4',
    speaker: '해태 석상',
    text: '“불을 삼키는 수호수가 눈을 깜빡이더니, 한쪽 눈을 네게 건넸다.”',
    choices: [
      { label: '해태의 눈 — 봉인 반경 +25% · 받는 피해 -8%', relic: 'haetae_eye' },
      { label: '혼천의 톱니 — 봉인 게이지 획득 +30%', relic: 'honecheon' }
    ]
  }
];

/* 시대 6 — 각 시대의 끝에는 수호자가 지키는 「만년의 문」이 있다 */
var ERAS = [
  {
    id: 0, gateLabel: '첫째 문', year: 'BC 10,000', name: '마고의 설원', short: '설원',
    tagline: '얼음 밑에 잠긴 땅이 아직 숨 쉬고 있단다',
    intro: '서해가 아직 얼음으로 덮인 시절. 고인돌 아래 첫 번째 문이 숨을 쉰다.',
    gate: { kind: 'dolmen', name: '고대의 돌문', seals: ['서리 인장', '고인돌 인장', '불씨 인장'] },
    theme: {
      base: '#dff3f7', ground: ['#e6f5f8', '#d5edf3', '#c9e6ee', '#eef9fb'], detail: ['#a7cfdb', '#ffffff', '#bfe0d6'],
      path: ['#f6fafc', '#d3e6ee', '#b6d3e0'], pathEdge: '#9dbfce',
      water: '#58bfd9', waterHi: '#c9f4fa', waterDeep: '#2f93b8',
      propPalette: ['#8ea9b8', '#e8f4f7', '#c7dde4', '#d9b56e'],
      ambient: 'snow', accent: '#ff9f43', accent2: '#2e6fa8'
    },
    props: ['dolmen', 'icepine', 'rock', 'dolmen', 'icepine', 'campfire', 'iceShard'],
    mobs: [
      { name: '빙하 늑대', kind: 'wolf', hp: 42, speed: 104, dmg: 9, r: 15, xp: 8, ai: 'melee' },
      { name: '눈보라 까마귀', kind: 'crow', hp: 26, speed: 150, dmg: 7, r: 12, xp: 7, ai: 'fast' },
      { name: '얼음 정령', kind: 'ice', hp: 34, speed: 78, dmg: 8, r: 13, xp: 9, ai: 'ranged' }
    ],
    boss: {
      kind: 'tiger', name: '서리 범', title: '산군 · 설원의 호랑이', hp: 900, r: 36,
      body: '#dff2fb', stripe: '#4b7fae', accent: '#ffcf5c', eye: '#ffb347',
      line: '“산을 지키던 범이 얼음에 발이 묶였다. 포효가 눈보라를 깨운다.”'
    },
    npcs: [
      { name: '마고할미', kind: 'grandma', dx: 120, dy: -60, color: '#e8f4fa',
        lines: ['“얘야, 얼음 밑에 잠긴 땅이 아직 숨 쉬고 있단다.”', '“설원의 범을 잠재우면, 만년의 문이 너를 부를 게야.”'] },
      { name: '불씨 지기', kind: 'kid', dx: -130, dy: 20, color: '#ffb04a',
        lines: ['“첫 불씨는 꺼지지 않아요. 옛 문도 그렇겠죠!”', '“제단 두 곳에 옛 목소리가 남아 있어요.”'] }
    ]
  },
  {
    id: 1, gateLabel: '둘째 문', year: 'BC 2,333', name: '신단수의 새벽', short: '신단수',
    tagline: '단군과 웅녀가 산을 내려오던 날',
    intro: '청동 제단 위로 새벽이 번진다. 아홉 꼬리가 너를 본다.',
    gate: { kind: 'sindansu', name: '신단수의 문', seals: ['새벽 인장', '청동 인장', '곰의 인장'] },
    theme: {
      base: '#b4e0c2', ground: ['#9bd5b0', '#8bcb9f', '#a9dcb6', '#7fc296'], detail: ['#e9f3cf', '#6fae89', '#ffe28a'],
      path: ['#efe3b5', '#e2d29d', '#d3c189'], pathEdge: '#c0ad7c',
      water: '#43b6c8', waterHi: '#b6f2f7', waterDeep: '#2b8fa8',
      propPalette: ['#7a9a6b', '#c9a25c', '#f2d6a2', '#e78f7a'],
      ambient: 'petal', accent: '#ffd166', accent2: '#2f7d6b'
    },
    props: ['sindansu', 'blossom', 'bronzeAltar', 'rock', 'sindansu', 'blossom', 'rock'],
    mobs: [
      { name: '여우 불꽃', kind: 'foxfire', hp: 34, speed: 148, dmg: 8, r: 13, xp: 9, ai: 'fast' },
      { name: '곰 도깨비', kind: 'bear', hp: 78, speed: 66, dmg: 13, r: 19, xp: 13, ai: 'tank' },
      { name: '청동 까마귀', kind: 'crow', hp: 36, speed: 86, dmg: 8, r: 13, xp: 9, ai: 'ranged' }
    ],
    boss: {
      kind: 'fox', name: '아홉 꼬리 구미호', title: '천년 여우 · 아홉 꼬리', hp: 1350, r: 34,
      body: '#ffb347', stripe: '#ff7a59', accent: '#fff0c2', eye: '#ff4d4d',
      line: '“아홉 꼬리가 달빛을 찢는다. 눈을 봐야 해, 꼬리가 아니라.”'
    },
    npcs: [
      { name: '웅녀', kind: 'bearwoman', dx: 130, dy: 30, color: '#f6efe2',
        lines: ['“곰의 몸으로 백일을 견뎌야 사람이 된단다.”', '“여우는 꼬리가 아니라 눈을 봐야 해.”'] },
      { name: '단군', kind: 'king', dx: -130, dy: -40, color: '#ffe3a1',
        lines: ['“하늘이 고스를 내렸으니, 이제 네 차례다.”', '“신단수 아래 제단에서 옛 목소리를 들어라.”'] }
    ]
  },
  {
    id: 2, gateLabel: '셋째 문', year: 'AD 676', name: '처용의 성곽', short: '처용 성곽',
    tagline: '처용이 달을 밟고 노래하던 밤',
    intro: '처용가가 기와 위로 흐르던 밤. 역신이 성 밖에서 몸을 불렸다.',
    gate: { kind: 'giwa', name: '기와 홍살문', seals: ['달빛 인장', '기와 인장', '노래 인장'] },
    theme: {
      base: '#d3d4f0', ground: ['#c9cbea', '#bcbfe2', '#d8d6f2', '#b2b6dc'], detail: ['#9aa0cf', '#ece8fb', '#e58c7c'],
      path: ['#f1e7cf', '#e2d6ba', '#cfc2a4'], pathEdge: '#b6a98c',
      water: '#74cbe6', waterHi: '#d0f4fc', waterDeep: '#3f96b8',
      propPalette: ['#8a8fb8', '#f0e8d8', '#e58c7c', '#7fbfae'],
      ambient: 'firefly', accent: '#ff8f8f', accent2: '#5a5fa8'
    },
    props: ['pavilion', 'stoneLantern', 'lotus', 'pavilion', 'stoneLantern', 'rock', 'blossom'],
    mobs: [
      { name: '역귀', kind: 'ghost', hp: 44, speed: 112, dmg: 9, r: 15, xp: 9, ai: 'melee' },
      { name: '도깨비', kind: 'dokkaebi', hp: 40, speed: 142, dmg: 9, r: 13, xp: 9, ai: 'fast' },
      { name: '도깨비불', kind: 'willowisp', hp: 36, speed: 80, dmg: 8, r: 13, xp: 10, ai: 'ranged' }
    ],
    boss: {
      kind: 'giant', name: '역신의 거인', title: '疫神 · 붉은 눈의 거인', hp: 1800, r: 42,
      body: '#b56bd6', stripe: '#6f3f9a', accent: '#ff6b6b', eye: '#ff4d4d',
      line: '“성 안에 역병이 어른거린다. 처용의 노래가 아니면 쫓을 수 없다.”'
    },
    npcs: [
      { name: '처용', kind: 'dancer', dx: 125, dy: -55, color: '#ffffff',
        lines: ['“달빛은 노래를 기억한다. 네 걸음도 그러하겠지.”', '“역신은 두려움 냄새를 맡아. 흔들리지 마.”'] },
      { name: '바리데기', kind: 'goddess', dx: -125, dy: 45, color: '#9fd8ff',
        lines: ['“저승꽃은 한 번 피면 다시 지지 않아. 가져가.”', '“제단에 네가 닿으면, 내 목소리가 들릴 거야.”'] }
    ]
  },
  {
    id: 3, gateLabel: '넷째 문', year: 'AD 1446', name: '전우치의 도성', short: '먹빛 도성',
    tagline: '한옥 지붕 아래 해시계가 눈을 뜨다',
    intro: '훈민정음이 첫소리를 내던 해. 먹빛 화염이 궁궐을 핥고 있다.',
    gate: { kind: 'inkgate', name: '먹빛 부적문', seals: ['훈민 인장', '부적 인장', '해시계 인장'] },
    theme: {
      base: '#f5e1ba', ground: ['#f1d9a8', '#e9cc94', '#f7e6c2', '#dfc188'], detail: ['#c7d78e', '#a88a56', '#fff3d6'],
      path: ['#e6c88f', '#d8b67a', '#c6a268'], pathEdge: '#ad8a54',
      water: '#5cbfc6', waterHi: '#c1f2f4', waterDeep: '#33909a',
      propPalette: ['#a5673f', '#6b4a36', '#d9b06a', '#5f8f6a'],
      ambient: 'ginkgo', accent: '#f08a4b', accent2: '#5b4636'
    },
    props: ['hanok', 'jar', 'haesigye', 'hanok', 'jar', 'pine', 'lotus'],
    mobs: [
      { name: '먹 물결', kind: 'ink', hp: 42, speed: 82, dmg: 9, r: 15, xp: 10, ai: 'ranged' },
      { name: '부적 도깨비', kind: 'dokkaebi', hp: 46, speed: 146, dmg: 10, r: 14, xp: 10, ai: 'fast' },
      { name: '석상 해태', kind: 'statue', hp: 92, speed: 60, dmg: 14, r: 20, xp: 15, ai: 'tank' }
    ],
    boss: {
      kind: 'haetae', name: '먹빛 해태', title: '먹빛 화염의 수호수', hp: 2300, r: 38,
      body: '#f0e3c8', stripe: '#3a3344', accent: '#ff8a3d', eye: '#ff5c3d',
      line: '“먹물을 너무 많이 먹은 수호수가 궁궐을 태우려 한다.”'
    },
    npcs: [
      { name: '전우치', kind: 'taoist', dx: 130, dy: 25, color: '#fff1d0',
        lines: ['“부적은 종이가 아니라 마음이야. 자, 하나 줄까?”', '“해태 녀석, 먹을 너무 많이 먹어서 화가 났군.”'] },
      { name: '장영실', kind: 'scholar', dx: -130, dy: -45, color: '#cfe3ff',
        lines: ['“별의 굴레를 맞춘 지금, 네 걸음도 맞출 수 있겠구나.”', '“해시계 그림자를 따라가면 제단이 보일 게야.”'] }
    ]
  },
  {
    id: 4, gateLabel: '다섯째 문', year: 'AD 1978', name: '구산의 철교', short: '구산 철교',
    tagline: '골목 골목 노을이 번지던 해',
    intro: '강 건너 공장 굴뚝에 노을이 내려앉았다. 철교 아래에서 무언가 꿈틀거린다.',
    gate: { kind: 'arch', name: '철교 아치문', seals: ['노을 인장', '쇠다리 인장', '은여우 인장'] },
    theme: {
      base: '#e8c29b', ground: ['#e3bb92', '#d8ad84', '#ecc9a2', '#cfa37c'], detail: ['#b7c98c', '#9d7c5c', '#f6dcb4'],
      path: ['#c4cbd3', '#b2bac4', '#9fa8b3'], pathEdge: '#7f8993',
      water: '#ee9466', waterHi: '#ffe2b8', waterDeep: '#c96c4c',
      propPalette: ['#b65f3c', '#5b7d8f', '#e0b34f', '#7d6a8d'],
      ambient: 'ember', accent: '#ff9f43', accent2: '#3f7a94'
    },
    props: ['container', 'lamp', 'factory', 'railSign', 'container', 'lamp', 'factory'],
    mobs: [
      { name: '녹슨 로봇', kind: 'robot', hp: 56, speed: 96, dmg: 11, r: 16, xp: 11, ai: 'melee' },
      { name: '골목 도깨비', kind: 'alley', hp: 42, speed: 152, dmg: 10, r: 13, xp: 10, ai: 'fast' },
      { name: '철교 갈매기', kind: 'crow', hp: 40, speed: 86, dmg: 9, r: 13, xp: 11, ai: 'ranged' }
    ],
    boss: {
      kind: 'imoogi', name: '강철 이무기', title: '철교 비히모스', hp: 3100, r: 40,
      body: '#8fa3b5', stripe: '#3d5468', accent: '#ffb347', eye: '#ffdd57',
      line: '“철교 기둥을 감고 있는 거대한 강철 비늘이 번쩍인다.”'
    },
    npcs: [
      { name: '골목 소년', kind: 'boy', dx: 125, dy: 35, color: '#ffd166',
        lines: ['“은여우가 철교 위를 지나가면 행운이 온대요!”', '“황금잉어는 강물이 노을로 물들 때만 보여요.”'] },
      { name: '은여우', kind: 'silverfox', dx: -130, dy: -35, color: '#eef6ff',
        lines: ['“구산의 강은 예전에 바다였어. 너도 그 냄새를 맡았지.”', '“쇠로 만든 이무기가 다리를 삼키려 하니 조심해.”'] }
    ]
  },
  {
    id: 5, gateLabel: '여섯째 문', year: 'AD 2027', name: '한강의 문', short: '한강의 문',
    tagline: '한강 위로 만년의 문이 열린다',
    intro: '모든 시대의 문이 하나로 겹쳐진다. 천년의 그림자가 고개를 든다.',
    gate: { kind: 'golden', name: '만년의 문', seals: ['새벽 인장', '노을 인장', '만년 인장'] },
    theme: {
      base: '#fbe0b0', ground: ['#f7d79c', '#f1cc88', '#fde6bc', '#e9c078'], detail: ['#ffb37a', '#fff3d6', '#7fd6c8'],
      path: ['#f6f0e4', '#e9e1d0', '#d8cebb'], pathEdge: '#c2b59c',
      water: '#68c3e6', waterHi: '#ffe7b8', waterDeep: '#3c8fc0',
      propPalette: ['#6fd3e0', '#f7f2e2', '#ff9f6e', '#7f9fe0'],
      ambient: 'gold', accent: '#ff8a5c', accent2: '#2f8fb0'
    },
    props: ['glassTower', 'holoRing', 'lamp', 'planter', 'glassTower', 'holoRing', 'planter'],
    mobs: [
      { name: '그림자 정령', kind: 'shadow', hp: 48, speed: 86, dmg: 10, r: 14, xp: 12, ai: 'ranged' },
      { name: '한강 늑대', kind: 'rivwolf', hp: 54, speed: 156, dmg: 11, r: 15, xp: 12, ai: 'fast' },
      { name: '빛의 거신', kind: 'golem', hp: 104, speed: 62, dmg: 15, r: 21, xp: 17, ai: 'tank' }
    ],
    boss: {
      kind: 'shadow', name: '천년의 그림자', title: '만년의 문을 삼키려는 자', hp: 4200, r: 42,
      body: '#3b3f52', stripe: '#f2f2f2', accent: '#ff7a59', eye: '#ff4d4d',
      line: '“만년의 빛을 삼키려는 그림자. 이제 문을 활짝 열 시간이다.”'
    },
    npcs: [
      { name: '마고할미', kind: 'grandma', dx: 125, dy: -50, color: '#fff1d6',
        lines: ['“만년을 건너 여기야. 이제 그 문을 닫으려는 놈이 있지.”', '“여는 건 네 손에 달렸단다.”'] },
      { name: '바리데기', kind: 'goddess', dx: -125, dy: 40, color: '#9fd8ff',
        lines: ['“저승꽃도 이 문 앞에서 피었어.”', '“문이 열리면, 모든 목소리가 함께 울릴 거야.”'] }
    ]
  }
];

var ENDINGS = {
  A: {
    key: 'A', grade: '만년의 새벽', color: '#ffb347',
    title: 'ENDING A · 만년의 새벽',
    text: '천년의 그림자가 무너지자 12,000년의 목소리가 한꺼번에 문을 두드리기 시작한다. 마고의 눈보라, 신단수의 바람, 처용의 달빛, 도깨비의 웃음, 철교 위 노을, 그리고 네가 활짝 연 만년의 문. 한반도가 다시 숨을 쉰다.'
  },
  B: {
    key: 'B', grade: '다시 스치는 문', color: '#7ec8e3',
    title: 'ENDING B · 다시 스치는 문',
    text: '그림자는 걷히었지만, 아직 열지 못한 문이 곳곳에 남아 있다. 봉인의 등불이 천천히 다음 문을 가리킨다.'
  },
  C: {
    key: 'C', grade: '혼자 남은 등불', color: '#c9b8e8',
    title: 'ENDING C · 혼자 남은 등불',
    text: '그림자가 걷히자 고요한 황금빛 한 줄기만 남았다. 문 건너편에서 누군가 응답할 때까지, 너는 다시 부적을 꺼내 든다.'
  }
};

var TIPS = [
  '제단 두 곳의 전설을 깨우면 수호자의 문이 열린다.',
  '공격을 맞히면 봉인 게이지가 차오른다. 가득 차면 봉인 파열을 켜라.',
  '봉인 파열은 탄막을 지우고 적을 기절시키며, 숨은 빛기둥을 드러낸다.',
  '회피(💨) 중에는 잠깐 무적이다. 보스의 붉은 예고를 보고 구르자.',
  '죽어도 유물은 그대로. 체크포인트에서 다시 일어난다.',
  '무기 상자를 열면 새 무기가 해금되고, 메뉴에서 바꿔 들 수 있다.',
  '같은 계열 유물을 모으면 시너지가 발동한다 (도깨비·바리데기·전우치…).',
  '수호자를 쓰러뜨리면 문 앞의 봉인 부적 3장이 빛난다. 차례로 깨거나 문을 밟아라.'
];
