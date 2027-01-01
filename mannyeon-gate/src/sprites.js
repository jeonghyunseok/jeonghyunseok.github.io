/* 만년의 문 — 도트 스프라이트 (주인공 · NPC 10종 · 몬스터 15종 · 보스 6종 · 타이틀/시대/엔딩 장면) */
'use strict';

(function () {
  var H = Art.h, cv = H.cv, px = H.px, pEll = H.pEll, pRing = H.pRing, pLine = H.pLine, mkSprite = H.mkSprite, mkOutlined = H.mkOutlined, outline = H.outline, flipH = H.flipH, hash = H.hash, mix = H.mix, rgba = H.rgba, INK = H.INK;
  var PS = Art.PS;
  var _spr = {};

  function shadowPx(c, lx, ly, rx, ry, a) {
    c.fillStyle = 'rgba(30,24,50,' + (a || 0.24) + ')';
    for (var y = -ry; y <= ry; y++) {
      var hw = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
      if (hw > 0) c.fillRect(lx - hw, ly + y, hw * 2, 1);
    }
  }

  /* =========================================================== 주인공 (봉인지기) — 4방향 × 걷기 2프레임 · 4톤 명암 */
  var P_DOWN_A = [
    ".....kkkkkk.....",
    "....khHHhhhk....",
    "...khHhhhhHhk...",
    "...kWWWWWWWWk...",
    "...khSssssShk...",
    "...khskkskshk...",
    "...khssSssshk...",
    "....kssSsssk....",
    "....krrRrrrk....",
    "...kyyWyyWyyk...",
    "..kyyykyykyyyk..",
    "..kyyykyykyyyk..",
    "..ksyykyykyysk..",
    "...kyyyYYyyyk...",
    "...kYYYYYYYYk...",
    "...kNNNNNNNNk...",
    "...kNNNkkNNNk...",
    "...kNNNkkNNNk...",
    "...kBBBkkBBBk...",
    "..kBBBBkkBBBBk.."
  ];
  var P_DOWN_B = P_DOWN_A.slice(0, 15).concat([
    "...kNNNNNNNNk...",
    "..kNNNNkkNNNNk..",
    "..kNNNk..kNNNk..",
    "..kBBBk..kBBBk..",
    ".kBBBBk..kBBBBk."
  ]);
  var P_UP_A = [
    ".....kkkkkk.....",
    "....khhhhhhk....",
    "...khHHhhhhhk...",
    "...khhhhhhhhk...",
    "...khhhhhhhhk...",
    "...khHHHHHHhk...",
    "...khhhhhhhhk...",
    "....khhhhhhk....",
    "....krrRrrrk....",
    "...kyyWyyWyyk...",
    "..kyyykyykyyyk..",
    "..kyyykyykyyyk..",
    "..ksyykyykyysk..",
    "...kyyyYYyyyk...",
    "...kYYYYYYYYk...",
    "...kNNNNNNNNk...",
    "...kNNNkkNNNk...",
    "...kNNNkkNNNk...",
    "...kBBBkkBBBk...",
    "..kBBBBkkBBBBk.."
  ];
  var P_UP_B = P_UP_A.slice(0, 15).concat([
    "...kNNNNNNNNk...",
    "..kNNNNkkNNNNk..",
    "..kNNNk..kNNNk..",
    "..kBBBk..kBBBk..",
    ".kBBBBk..kBBBBk."
  ]);
  var P_RIGHT_A = [
    "....kkkkkkk.....",
    "...khHHhhhhk....",
    "..khHHhhhhhhk...",
    "..khWWWWWWWWk...",
    "..khhhhsssssk...",
    "..khhhssskssk...",
    "..khhhssSsssk...",
    "...khhssSssk....",
    "....krrRrrk.....",
    "..kyyyykWyyk....",
    "..kyyyykyyyk....",
    "..kyykskyyyk....",
    "...kyykyyyk.....",
    "...kyyyYYyk.....",
    "...kYYYYYYk.....",
    "...kNNNNNNk.....",
    "...kNNkkNNk.....",
    "...kNNkkNNk.....",
    "...kBBkkBBk.....",
    "..kBBBkkBBBk...."
  ];
  var P_RIGHT_B = P_RIGHT_A.slice(0, 15).concat([
    "...kNNNNNNk.....",
    "..kNNNkkNNk.....",
    "..kNNkkNNk......",
    "..kBBkkBBk......",
    ".kBBBkkBBBk....."
  ]);
  function playerSpr(dir, frame) {
    var k = 'pl:' + dir + ':' + (frame ? 1 : 0);
    if (_spr[k]) return _spr[k];
    var rows;
    if (dir === 'd') rows = frame ? P_DOWN_B : P_DOWN_A;
    else if (dir === 'u') rows = frame ? P_UP_B : P_UP_A;
    else rows = frame ? P_RIGHT_B : P_RIGHT_A;
    var c = outline(mkSprite(rows, null, 16), INK);
    if (dir === 'l') c = flipH(c);
    _spr[k] = c; return c;
  }
  function drawPlayer(c, p, t) {
    var lx = Math.round(p.x * PS), ly = Math.round(p.y * PS);
    shadowPx(c, lx, ly + 1, 8, 3, 0.26);
    var f = p.face, dist;
    var cf = Math.cos(f), sf = Math.sin(f);
    var dir = Math.abs(cf) >= Math.abs(sf) ? (cf >= 0 ? 'r' : 'l') : (sf >= 0 ? 'd' : 'u');
    var step = Math.floor(t * 9);
    var frame = p.moving ? (step % 2) : 0;
    var spr = playerSpr(dir, frame);
    var bob = (p.moving && frame) ? -1 : 0;
    c.drawImage(spr, lx - 9, ly - 20 + bob);
    // 발밑 먼지 (걷기 한 걸음마다)
    if (p.moving && frame) {
      c.fillStyle = 'rgba(255,250,235,0.55)';
      c.fillRect(lx - 5 + (step % 3), ly + 1, 2, 1);
      c.fillRect(lx + 4 - (step % 2), ly + 2, 1, 1);
    }
    // 공격 직후 검끝 반짝임
    if (p.atkCd > 0.1) {
      var wx = lx + Math.round(Math.cos(f) * 10), wy = ly - 10 + Math.round(Math.sin(f) * 6);
      c.fillStyle = '#fffbe0'; c.fillRect(wx, wy, 2, 2);
      c.fillStyle = 'rgba(255,209,102,0.8)'; c.fillRect(wx - 1, wy - 1, 1, 1); c.fillRect(wx + 2, wy + 2, 1, 1);
    }
    // 회피 잔상
    if (p.dodgeT > 0) {
      c.fillStyle = 'rgba(255,240,190,0.5)'; c.fillRect(lx - 6, ly - 14, 12, 2); c.fillRect(lx - 4, ly - 6, 8, 2);
    }
  }
  function drawGhost(c, g) {
    var lx = Math.round(g.x * PS), ly = Math.round(g.y * PS);
    c.fillStyle = 'rgba(255,225,140,' + (Math.max(0, g.life * 2.2) * 0.45).toFixed(2) + ')';
    c.fillRect(lx - 6, ly - 16, 12, 16); c.fillRect(lx - 4, ly - 19, 8, 3);
  }

  /* =========================================================== NPC 10종 */
  var NPC_DEF = {
    grandma: { w: 14, pal: null, rows: [
      "....kkkkkk....",
      "...kwwwwwwk...",
      "..kwwwwwwwwk..",
      "..kwwsssswwk..",
      "..kwsskskswk..",
      "..kwwsssswwk..",
      "...kwsssswk...",
      "....krrrrk....",
      "...kttttttk...",
      "..kttttttttk..",
      "..kttTttTttk..",
      "..kttttttttk..",
      "..kttttttttk..",
      "..kttTTTTttk..",
      ".kttttttttttk.",
      ".kttttttttttk.",
      ".kTTTTTTTTTTk.",
      ".kTTTTTTTTTTk.",
      "..kkkkkkkkkk.."
    ] },
    kid: { w: 14, pal: { o: '#ffb04a', O: '#d97f22' }, rows: [
      "....kkkkkk....",
      "...khhhhhhk...",
      "..khhhhhhhhk..",
      "..khhsssshhk..",
      "..khssksskshk.",
      "..khssssssshk.",
      "...kssssssk...",
      "....koooook...",
      "...kooooooook.",
      "..koooWooWook.",
      "..ksooooooosk.",
      "...koooooook..",
      "...kOOkkOOOk..",
      "...kOOkkOOOk..",
      "...kNNkkNNNk..",
      "..kNNNkkNNNNk."
    ] },
    bearwoman: { w: 14, pal: { b: '#8a6a52', B: '#5f4636', W: '#f6efe2', t: '#f6efe2', T: '#d6c9b4' }, rows: [
      "..kk..kk......",
      ".kbbkkbbk.....",
      ".kbbbbbbbbk...",
      "..kbbhhhbbk...",
      "..kbhsssshbk..",
      "..kbsskssksk..",
      "..kbhssssshk..",
      "...kbsssssk...",
      "....krrrrk....",
      "...kttttttk...",
      "..kttttttttk..",
      "..kttTttTttk..",
      "..kttttttttk..",
      "..kttttttttk..",
      ".kttttttttttk.",
      ".kttttttttttk.",
      ".kTTTTTTTTTTk.",
      ".kTTTTTTTTTTk.",
      "..kkkkkkkkkk.."
    ] },
    king: { w: 14, pal: { y: '#ffe3a1', Y: '#c9a25c', W: '#fff3c4' }, rows: [
      "....kkkkkk....",
      "...kyyyyyyk...",
      "..kyyyyyyyyk..",
      "..kyhsssssyk..",
      "..khsskssksk..",
      "..khsssssssk..",
      "...kssWWssk...",
      "....krrrrk....",
      "...kyyyyyyk...",
      "..kyyyWyyWyk..",
      "..kyyykyyyyk..",
      "..ksyyyyyysk..",
      "..kyyyyyyyyk..",
      ".kyyyyyyyyyyk.",
      ".kyyyyyyyyyYk.",
      ".kYYYYYYYYYYk.",
      ".kYYYYYYYYYYk.",
      "..kkkkkkkkkk.."
    ] },
    dancer: { w: 14, pal: { W: '#ffffff', w: '#e8e4f6', h: '#2b2438', H: '#4a4068' }, rows: [
      "....kkkkkk....",
      "...khhhhhhk...",
      "..khhhhhhhhk..",
      "..khhWwwWhhk..",
      "..khWwkkwwhk..",
      "..khWwwwwwHk..",
      "...kHwwwwHk...",
      "....krrrrk....",
      "...kWwwwwWk...",
      "..kWwwwwwwWk..",
      "..kWwwTwwTwk..",
      "..kWwwwwwwwk..",
      "..kWwwwwwwwk..",
      ".kWwwwwwwwwwk.",
      ".kWwwwwwwwwwk.",
      ".kWwwwwwwwwwk.",
      ".kwwwwwwwwwwk.",
      "..kkkkkkkkkk.."
    ] },
    goddess: { w: 14, pal: { c: '#9fd8ff', C: '#5f9fd8', h: '#2f4f7a', H: '#4f78a8' }, rows: [
      "....kkkkkk....",
      "...khhhhhhk...",
      "..khhhhhhhhk..",
      "..khhsssshhk..",
      "..khsksssksk..",
      "..khhsssshhk..",
      ".khhksssskhk..",
      "..khkrrrrkhk..",
      "...kcccccck...",
      "..kcccccccck..",
      "..kccTcccTck..",
      "..kcccccccck..",
      "..kcccccccck..",
      ".kcccccccccck.",
      ".kcccccccccck.",
      ".kcccccccccck.",
      ".kCCCCCCCCCCk.",
      "..kkkkkkkkkk.."
    ] },
    taoist: { w: 14, pal: { W: '#fff1d0', w: '#e6d4ae', y: '#ffd166', h: '#3a3344' }, rows: [
      "....kkkkkk....",
      "...khhhhhhk...",
      "..kkhhhhhhkk..",
      "..kwhssssshwk.",
      "..khssksskssk.",
      "..khssssssssk.",
      "...khsssssk...",
      "....krrrrk....",
      "...kWWWWWWk...",
      "..kWWWyWWWwk..",
      "..kWWwywwwWk..",
      "..kWWWyWWWWk..",
      "..kWWWWWWWWk..",
      ".kWWWWWWWWWWk.",
      ".kWWwwwwwwWWk.",
      ".kWWWWWWWWWWk.",
      ".kwwwwwwwwwwk.",
      "..kkkkkkkkkk.."
    ] },
    scholar: { w: 14, pal: { b: '#cfe3ff', B: '#7f9fd8', h: '#2b2438' }, rows: [
      "....kkkkkk....",
      "...khhhhhhk...",
      "..kkhhhhhhkk..",
      "..khsssssshk..",
      "..khsksssksk..",
      "..khsssssshk..",
      "...khsssssk...",
      "....krrrrk....",
      "...kbbbbbbk...",
      "..kbbbbbbbbk..",
      "..kbbTbbbTbk..",
      "..kbbbbbbbbk..",
      "..kbbbbbbbbk..",
      ".kbbbbbbbbbbk.",
      ".kbbbbbbbbbbk.",
      ".kBBBBBBBBBBk.",
      ".kBBBBBBBBBBk.",
      "..kkkkkkkkkk.."
    ] },
    boy: { w: 14, pal: { y: '#ffd166', Y: '#d99a2e', d: '#4a5568', b: '#5f8fe0' }, rows: [
      "....kkkkkk....",
      "...kyyyyyyk...",
      "..kyyyyyyyyk..",
      "..kkyyyyhkyk..",
      "..khsssksksk..",
      "..khsssssssk..",
      "...kssssssk...",
      "....kyyyyk....",
      "...kyyWyyyk...",
      "..kyyyyyyyyk..",
      "..ksyyyyyysk..",
      "...kyyyyyyk...",
      "...kddkkddk...",
      "...kddkkddk...",
      "...kss..ssk...",
      "..kbbb..bbbk..",
      "..kbbb..bbbk.."
    ] },
    silverfox: { w: 14, pal: { w: '#eef6ff', W: '#ffffff', c: '#b8d4f0', h: '#cfe2f5', H: '#9dbcdc', r: '#e2503f' }, rows: [
      "..kk..kk......",
      ".kwwkkwwk.....",
      ".kwwwwwwwwk...",
      "..kwwhhhwwk...",
      "..kwhsssshw k..".replace(/ /g, ''),
      "..khsskssksk..",
      "..kwhssssswk..",
      "...kwsssssk...",
      "....krrrrk....",
      "...kwwwwwwk...",
      "..kwwwwwwwwk..",
      "..kwwTwwwTwk..",
      "..kwwwwwwwwk..",
      "..kwwwwwwwwk..",
      ".kwwwwwwwwwwk.",
      ".kwwwwwwwwwwk.",
      ".kcccccccccck.",
      "..kkkkkkkkkk.."
    ] }
  };
  function npcSpr(kind) {
    var d = NPC_DEF[kind] || NPC_DEF.grandma;
    if (_spr['npc:' + kind]) return _spr['npc:' + kind];
    var c = outline(mkSprite(d.rows, d.pal, d.w), INK);
    _spr['npc:' + kind] = c; return c;
  }
  function drawNpc(c, n, t) {
    var lx = Math.round(n.x * PS), ly = Math.round(n.y * PS);
    shadowPx(c, lx, ly + 1, 8, 3, 0.24);
    var spr = npcSpr(n.kind);
    var bob = Math.round(Math.sin(t * 3 + n.seed * 4) * 1.2);
    c.drawImage(spr, lx - Math.floor(spr.width / 2), ly + 2 - spr.height + bob);
    // 손에 든 등불
    var gl = 0.5 + Math.sin(t * 3 + n.seed) * 0.4;
    c.fillStyle = 'rgba(255,224,130,' + (0.45 + gl * 0.35).toFixed(2) + ')';
    c.fillRect(lx + 10, ly - 14 + bob, 2, 3); c.fillRect(lx + 9, ly - 13 + bob, 4, 1);
  }

  /* =========================================================== 몬스터 15종 */
  var MOB_DEF = {
    wolf: { w: 20, pal: { c: '#9fd0e8', C: '#5f93b8', w: '#eaf6fc', y: '#ffd166' }, rows: [
      "................kk..",
      "..kk...........kck..",
      ".kcck..kkkkkk..kcck.",
      ".kccckkhccccckhccck.",
      "..kcccccccccccccccck",
      "..kCccccccccccccccck",
      "..kCCccccccccccCcck.",
      "...kCccccccccccCk...",
      "...kkCcckcckccCk....",
      "....kk.kk.kk.kk.....",
      "....kCk....kCk......",
      "....kk......kk......"
    ] },
    crow: { w: 16, pal: { d: '#3f4d70', D: '#2a3554', g: '#8fa0c8', y: '#ffd166' }, rows: [
      "..kkk...........",
      ".kdddkk....kkk..",
      "kddddddk..kdddk.",
      "kddgddddkkdddddk",
      ".kdddddddddddddk",
      "..kddddddddddkk.",
      "...kkddddddkk...",
      ".....kkkkkk.....",
      "......kyyk......",
      ".......kk......."
    ] },
    ice: { w: 14, pal: { c: '#9fdcf2', w: '#e6f8ff', C: '#4fa9d0' }, rows: [
      "......kk......",
      ".....kcwk.....",
      "....kcwwck....",
      "...kcwwwwck...",
      "..kcwwccwwck..",
      "..kcwckkcwck..",
      "..kcwwccwwck..",
      "..kCccwwccCk..",
      "...kCccccCk...",
      "...kCCccCCk...",
      "....kkCCkk....",
      ".....kkkk....."
    ] },
    foxfire: { w: 14, pal: { o: '#ff8a3d', y: '#ffe066', w: '#fff3c4' }, rows: [
      ".....kk.......",
      "....kyyk......",
      "....kyyk......",
      "...kyoyk......",
      "..kyooyyk.....",
      "..kyooyyk.....",
      ".kyooyoyyk....",
      ".kyoykoyyk....",
      ".kyooyoyyk....",
      "..kyooyyk.....",
      "..kooookk.....",
      "...kooook.....",
      "....kkkk......"
    ] },
    bear: { w: 20, pal: { n: '#8a7a6a', N: '#5f5446', w: '#ffd6a5', y: '#f4e6c8' }, rows: [
      "....kk......kk......",
      "...knnk....knnk.....",
      "....knnkkkknnk......",
      "...knnnnnnnnnnk.....",
      "..kNnnnnnnnnnnnk....",
      "..kNnkknnnnkknnk....",
      "..kNnnyknnkynnnk....",
      "..kNnnnnwwwnnnnk....",
      "..kNnnnwnwnnnnnk....",
      "...kNnnnnnnnnnk.....",
      "...kNnnnnnnnnnk.....",
      "....kNnnnnnnNk......",
      "....kNNk..kNNk......",
      "....kNNk..kNNk......",
      "....kNNk..kNNk......",
      "....kNk....kNk......",
      "....kkk....kkk......"
    ] },
    ghost: { w: 16, pal: { w: '#e8e6fa', W: '#ffffff', p: '#b56bd6', r: '#ff4d4d' }, rows: [
      ".....kkkkkk.....",
      "....kwwwwwwk....",
      "...kwwwwwwwwk...",
      "...kwwwwwwwwk...",
      "...kwrkwwkrwk...",
      "...kwrkwwkrwk...",
      "...kwwwwwwwwk...",
      "...kwwkwwkwwk...",
      "..kwwwwwwwwwwk..",
      "..kwpppppppwwk..",
      "..kwwwwwwwwwwk..",
      "..kwwkwwwkwwwk..",
      "...kwk.kwwk.k...",
      "...kk..kkk.kk...",
      "....k...k...k..."
    ] },
    dokkaebi: { w: 16, pal: { o: '#f08a5c', O: '#c05a34', w: '#fff6d6', y: '#ffe066', n: '#c9a25c' }, rows: [
      "..k........k....",
      "..kyk....kyk....",
      "...kykkkkyk.....",
      "..koooooooook...",
      "..kooooooook....",
      "..kookkookkook..",
      "..kooooooooook..",
      "..koorrrrro ook..".replace(/ /g, ''),
      "...kooooooook...",
      "..kooooooooook..",
      "..koWooooooWok..",
      "..kooooooooook..",
      "...kOooooooOk...",
      "...kOOk..kOOk...",
      "...kOOk..kOOk...",
      "...kNNk..kNNk...",
      "..knnnnkknnnnk.."
    ] },
    willowisp: { w: 14, pal: { c: '#9fd8ff', C: '#4f9fd8', w: '#ffffff' }, rows: [
      ".....kkkk.....",
      "....kcwwck....",
      "...kcwwwwck...",
      "...kcwkwwck...",
      "...kcwwwwck...",
      "...kCccccCk...",
      "....kCccCk....",
      "....kCccCk....",
      ".....kCCk.....",
      ".....kkkk.....",
      "......kk......"
    ] },
    ink: { w: 20, pal: { p: '#3a3344', P: '#2a2434', o: '#ff8a3d', w: '#8a7fa8' }, rows: [
      "......kkkkkk........",
      "....kkppppppkk......",
      "...kppppppppppk.....",
      "..kppPpppppppPpk....",
      "..kpPokpppokpPpk....",
      "..kppoppoppoppk.....",
      "..kppppppppppppk....",
      "..kPppppppppppPk....",
      "...kPppppppppPk.....",
      "...kPPppppppPPk.....",
      "....kPPkppkPPk......",
      "....kPk.kPk.k.......",
      "....kk..kkk........."
    ] },
    statue: { w: 18, pal: { g: '#b0a898', G: '#7f7868', w: '#d8d0be', o: '#ff8a3d', y: '#d9b06a' }, rows: [
      ".....kkkkkkkk.....",
      "....kggggggggk....",
      "...kggwggggwggk...",
      "...kggkkggkkggk...",
      "...kggokggkogggk..",
      "...kggggggggggk...",
      "....kggggggggk....",
      "..kkgggGGGGgggkk..",
      ".kgggggGGGGgggggk.",
      ".kgggggGGGGgggggk.",
      ".kggggGGGGGGggggk.",
      ".kGggggGGGGggggGk.",
      "..kGggggGGggggGk..",
      "..kGGggggggggGGk..",
      "...kGGggggggGGk...",
      "...kGGGk..kGGGk...",
      "..kGGGGk..kGGGGk..",
      "..kkkkkk..kkkkkk.."
    ] },
    robot: { w: 18, pal: { g: '#8fa3b5', G: '#5f7385', y: '#ffdd57', o: '#ff9f43', w: '#c7d6e0' }, rows: [
      "..........kk......",
      "....kkkkkkkyk.....",
      "...kgggggggkk.....",
      "...kgwgggwggk.....",
      "...kgykggkygk.....",
      "...kggggggggk.....",
      "...kGGGGGGGGk.....",
      "..kggggggggggk....",
      ".kgggGGGGGGgggk...",
      ".kgggGoyyoGgggk...",
      ".kgggGGGGGGgggk...",
      ".kGggggggggggGk...",
      "..kGkggggggkGk....",
      "...kGkggggkGk.....",
      "...kGk.kk.kGk.....",
      "...kGGk..kGGk.....",
      "..kGGGGkkGGGGk....",
      "..kkkkk..kkkkk...."
    ] },
    alley: { w: 16, pal: { p: '#7d6a8d', P: '#54446a', r: '#e8433f', w: '#fff6d6', y: '#ffe066' }, rows: [
      "....kkkkkk......",
      "...krrrrrrk.....",
      "..krrrrrrrrk....",
      "..kpppppppppk...",
      "..kppkkppkkpk...",
      "..kpppppppppk...",
      "..kpwwrrwwppk...",
      "...kpppppppk....",
      "..kppppppppppk..",
      "..kpWppppppWpk..",
      "..kppppppppppk..",
      "..kPpppppppppk..",
      "...kPPk..kPPk...",
      "...kPPk..kPPk...",
      "...kNNk..kNNk...",
      "..kNNNNkkNNNNk.."
    ] },
    shadow: { w: 18, pal: { p: '#3b3f52', P: '#252839', w: '#f2f2f2', o: '#ff7a59', r: '#ff4d4d' }, rows: [
      "......kkkkkk......",
      "....kkppppppkk....",
      "...kppppppppppk...",
      "...kppwwppwwppk...",
      "...kpprkppkrppk...",
      "...kpppppppppk....",
      "....kppppppppk....",
      "...kkppkkkkppkk...",
      "..kppppppppppppk..",
      "..kppoppppppoppk..",
      "..kppppppppppppk..",
      "..kPppppppppppPk..",
      "..kPPppppppppPPk..",
      "...kPPppppppPPk...",
      "...kPPPk..kPPPk...",
      "....kkk....kkk...."
    ] },
    rivwolf: { w: 20, pal: { c: '#7f9fd8', C: '#3f5f9f', w: '#e6f0ff', t: '#7ef9ff', y: '#ffdd57' }, rows: [
      "................kk..",
      "..kk...........kck..",
      ".kcck..kkkkkk..kcck.",
      ".kccckkhccccckhccck.",
      "..kcccccccccccccccck",
      "..kCctccccccctccCck.",
      "..kCCccctccccccCcck.",
      "...kCccccctccccCk...",
      "...kkCcckcckccCk....",
      "....kk.kk.kk.kk.....",
      "....kCk....kCk......",
      "....kk......kk......"
    ] },
    golem: { w: 20, pal: { c: '#5fb9c9', C: '#2f8fb0', w: '#d6f8fb', o: '#ff7a59', y: '#9fe8f2' }, rows: [
      ".....kkkkkkkk.......",
      "....kcccccccck......",
      "...kcwccccccwck.....",
      "...kcckkcckkcck.....",
      "...kccockkccock.....",
      "...kcccccccccck.....",
      "....kCCCCCCCCk......",
      "..kkcccccccccckk....",
      ".kcccccCCCCccccck...",
      ".kcccccCwwCcccccck..",
      ".kccccccCCcccccCk...",
      ".kCccccccccccccCk...",
      "..kCccccccccccCk....",
      "..kCCkcccccckCCk....",
      "...kCk.kkkk.kCk.....",
      "...kCk......kCk.....",
      "...kCCk....kCCk.....",
      "..kCCCCk..kCCCCk....",
      "..kkkkkk..kkkkkk...."
    ] }
  };
  function mobSpr(kind) {
    var d = MOB_DEF[kind] || MOB_DEF.wolf;
    if (_spr['mob:' + kind]) return _spr['mob:' + kind];
    var base = mkSprite(d.rows, d.pal, d.w);
    var o = outline(base, INK);
    _spr['mob:' + kind] = o;
    _spr['mobw:' + kind] = H.sil(o, '#ffffff');
    return o;
  }
  function drawMob(c, e, t) {
    var lx = Math.round(e.x * PS), ly = Math.round(e.y * PS);
    var spr = mobSpr(e.kind);
    var bob = Math.round(Math.sin(t * 6 + e.seed * 9) * 1.2);
    var hopping = (e.ai === 'fast');
    var hop = hopping ? (Math.abs(Math.sin(t * 7 + e.seed * 9)) > 0.72 ? -2 : 0) : 0;
    var fdir = Math.cos(e.face || 0) >= 0 ? 1 : -1;
    shadowPx(c, lx, ly + 1, Math.max(6, Math.round(e.r * PS * (hop ? 0.65 : 0.8))), 3, hop ? 0.16 : 0.24);
    var dx = lx - Math.floor(spr.width / 2);
    var dy = ly + 2 - spr.height + bob + hop;
    var charging = e.windT > 0 && e.windT < 0.25;
    c.save();
    if (e.hitT > 0) c.globalAlpha = 0.72;
    if (fdir < 0) { c.translate(lx + Math.floor(spr.width / 2), 0); c.scale(-1, 1); c.translate(-(lx + Math.floor(spr.width / 2)), 0); }
    c.drawImage(spr, dx, dy);
    if (e.hitT > 0) { c.globalAlpha = 0.6; c.drawImage(_spr['mobw:' + e.kind], dx, dy); }
    else if (charging) { c.globalAlpha = 0.28 + Math.sin(t * 30) * 0.14; c.drawImage(_spr['mobw:' + e.kind], dx, dy); }
    c.restore();
    // 보스급 소환수·큰 몹 접지 먼지
    if (e.ai === 'tank' && Math.floor(t * 3 + e.seed * 5) % 4 === 0) {
      c.fillStyle = 'rgba(255,250,235,0.4)'; c.fillRect(lx - Math.round(e.r * PS * 0.5), ly + 1, 3, 1);
    }
  }

  /* =========================================================== 보스 6종 (절차적 도트) */
  function bossSpr(kind, phase) {
    var key = 'boss:' + kind + ':' + (phase || 1);
    if (_spr[key]) return _spr[key];
    var W = 64, Hh = 62;
    if (kind === 'tiger') { W = 70; Hh = 48; }
    else if (kind === 'fox') { W = 68; Hh = 66; }
    else if (kind === 'giant') { W = 60; Hh = 68; }
    else if (kind === 'haetae') { W = 68; Hh = 52; }
    else if (kind === 'imoogi') { W = 74; Hh = 54; }
    else if (kind === 'shadow') { W = 64; Hh = 72; }
    var tmp = cv(W + 2, Hh + 2), x = tmp.getContext('2d'); x.translate(1, 1);
    if (kind === 'tiger') {
      var body = '#dff2fb', dark = '#4b7fae', lite = '#f8fdff', amb = '#ffb347';
      // 몸통
      pEll(x, 28, 28, 22, 12, dark); pEll(x, 28, 27, 20, 10, body);
      pEll(x, 24, 22, 14, 5, lite);
      // 줄무늬
      for (var i = 0; i < 6; i++) { var sx = 12 + i * 6; pLine(x, sx, 18, sx - 2, 26, dark, 2); pLine(x, sx + 1, 30, sx - 1, 37, dark, 2); }
      // 꼬리
      pLine(x, 8, 26, 2, 18, dark, 3); pLine(x, 2, 18, 4, 10, body, 2); pLine(x, 4, 14, 2, 12, dark, 2);
      // 다리
      px(x, 14, 36, 8, 9, body); px(x, 36, 36, 8, 9, body); px(x, 14, 44, 9, 2, dark); px(x, 35, 44, 9, 2, dark);
      px(x, 16, 38, 1, 6, dark); px(x, 38, 38, 1, 6, dark);
      // 머리
      pEll(x, 52, 22, 12, 11, dark); pEll(x, 52, 21, 10.5, 9.5, body);
      // 귀
      for (var e2 = 0; e2 < 2; e2++) { var ex = e2 ? 60 : 45; px(x, ex - 2, 8, 5, 6, dark); px(x, ex - 3, 5, 5, 4, body); px(x, ex - 1, 9, 2, 3, '#ffcf9e'); }
      // 이마 줄무늬
      pLine(x, 49, 11, 51, 16, dark, 2); pLine(x, 55, 11, 56, 16, dark, 2); pLine(x, 52, 12, 52, 15, dark, 1);
      // 주둥이 + 송곳니
      pEll(x, 58, 28, 6, 4, lite); px(x, 60, 26, 3, 2, dark); px(x, 58, 31, 2, 3, '#ffffff'); px(x, 62, 31, 2, 3, '#ffffff');
      px(x, 53, 25, 2, 2, '#fff'); px(x, 58, 25, 2, 2, '#fff');
      // 눈
      px(x, 51, 20, 3, 3, amb); px(x, 52, 21, 1, 1, INK); px(x, 57, 20, 3, 3, amb); px(x, 58, 21, 1, 1, INK);
      // 서리 김
      px(x, 64, 30, 4, 2, '#c8f0ff'); px(x, 62, 35, 5, 2, '#e6f8ff'); px(x, 66, 24, 2, 2, '#c8f0ff');
      // 발톱
      px(x, 14, 45, 2, 2, '#ffcf5c'); px(x, 19, 45, 2, 2, '#ffcf5c'); px(x, 36, 45, 2, 2, '#ffcf5c'); px(x, 41, 45, 2, 2, '#ffcf5c');
    } else if (kind === 'fox') {
      // 아홉 꼬리
      for (var t9 = 0; t9 < 9; t9++) {
        var a = -Math.PI * 0.95 + (t9 / 8) * Math.PI * 0.9;
        for (var rr = 8; rr < 34; rr++) {
          var qx = 34 + Math.cos(a) * rr + Math.sin(rr * 0.18 + t9) * 4, qy = 44 + Math.sin(a) * rr * 0.92;
          var cw = rr < 18 ? 5 : rr < 27 ? 4 : 3;
          px(x, qx - cw / 2, qy - cw / 2, cw, cw, rr > 27 ? '#fff3d6' : (rr > 20 ? '#ffb347' : '#f08a4c'));
          if (rr > 28) px(x, qx, qy, 2, 2, '#ffffff');
        }
      }
      // 몸통 (앉은 자세)
      pEll(x, 34, 48, 12, 14, '#ff8a4c'); pEll(x, 34, 50, 8, 10, '#fff1d6');
      px(x, 26, 60, 6, 3, '#ff8a4c'); px(x, 36, 60, 6, 3, '#ff8a4c');
      // 앞발
      px(x, 26, 56, 5, 6, '#ffb347'); px(x, 38, 56, 5, 6, '#ffb347');
      // 머리
      pEll(x, 34, 30, 11, 10, '#ff8a4c'); pEll(x, 34, 31, 8, 7, '#ffb347');
      // 귀
      px(x, 26, 14, 5, 9, '#ff8a4c'); px(x, 38, 14, 5, 9, '#ff8a4c'); px(x, 27, 16, 3, 4, '#ff7a59'); px(x, 39, 16, 3, 4, '#ff7a59');
      // 붉은 눈
      px(x, 28, 28, 4, 3, '#ff4d4d'); px(x, 37, 28, 4, 3, '#ff4d4d'); px(x, 29, 29, 2, 1, INK); px(x, 38, 29, 2, 1, INK);
      px(x, 31, 27, 2, 1, '#fff'); px(x, 36, 27, 2, 1, '#fff');
      // 이마 무늬
      px(x, 33, 22, 2, 3, '#ff7a59'); px(x, 32, 24, 4, 2, '#ff7a59');
      // 주둥이
      px(x, 33, 35, 3, 2, '#2a1030'); px(x, 32, 37, 5, 2, '#fff');
      // 여우불
      px(x, 10, 30, 3, 3, '#ffb347'); px(x, 58, 28, 3, 3, '#ffd166'); px(x, 14, 44, 2, 2, '#ffd166'); px(x, 54, 46, 2, 2, '#ffb347');
      if (phase >= 2) { px(x, 32, 46, 4, 4, '#ff4d4d'); px(x, 33, 47, 2, 2, '#fff'); }
    } else if (kind === 'giant') {
      var body2 = '#b56bd6', dark2 = '#6f3f9a', acc = '#ff6b6b', lite2 = '#d9a3f0';
      // 다리
      px(x, 16, 52, 11, 14, dark2); px(x, 33, 52, 11, 14, dark2); px(x, 14, 62, 14, 4, '#4a2a6a'); px(x, 32, 62, 14, 4, '#4a2a6a');
      // 몸통
      pEll(x, 30, 40, 16, 16, dark2); pEll(x, 30, 40, 13.5, 14, body2);
      pEll(x, 30, 44, 7, 8, lite2);
      px(x, 28, 36, 4, 4, '#6f3f9a'); px(x, 24, 44, 3, 3, '#6f3f9a'); px(x, 33, 46, 3, 3, '#6f3f9a');
      // 팔
      pEll(x, 12, 36, 6, 9, body2); pEll(x, 48, 36, 6, 9, body2); px(x, 8, 44, 8, 6, lite2); px(x, 44, 44, 8, 6, lite2);
      // 어깨 가시
      px(x, 8, 26, 4, 6, acc); px(x, 48, 26, 4, 6, acc);
      // 머리
      pEll(x, 30, 20, 10, 9, dark2); pEll(x, 30, 20, 8.5, 7.5, '#c98ae6');
      // 뿔
      px(x, 19, 6, 4, 10, acc); px(x, 20, 4, 3, 3, '#ff9f9f'); px(x, 37, 6, 4, 10, acc); px(x, 37, 4, 3, 3, '#ff9f9f');
      // 눈
      px(x, 25, 18, 4, 3, '#ff4d4d'); px(x, 32, 18, 4, 3, '#ff4d4d'); px(x, 26, 19, 2, 1, INK); px(x, 33, 19, 2, 1, INK);
      // 입
      px(x, 26, 24, 9, 2, '#3d1f4a'); px(x, 27, 24, 1, 2, '#fff'); px(x, 31, 24, 1, 2, '#fff'); px(x, 34, 24, 1, 2, '#fff');
      // 역병 깃발
      pLine(x, 14, 34, 6, 4, '#4a2a6a', 2); px(x, 2, 4, 10, 7, acc); px(x, 2, 4, 10, 2, '#ff9f9f'); px(x, 4, 7, 4, 2, '#3d1f4a');
      if (phase >= 2) { px(x, 27, 6, 6, 6, '#ff4d4d'); px(x, 29, 8, 2, 2, '#fff'); px(x, 20, 14, 2, 2, '#ff9f9f'); px(x, 38, 12, 2, 2, '#ff9f9f'); }
    } else if (kind === 'haetae') {
      var b3 = '#f0e3c8', d3 = '#3a3344', acc2 = '#ff8a3d', l3 = '#fff6e2';
      // 몸통
      pEll(x, 30, 32, 20, 12, d3); pEll(x, 30, 31, 18, 10, b3); pEll(x, 26, 26, 12, 4, l3);
      // 갈기 (먹빛)
      for (var m = 0; m < 9; m++) { var ma = Math.PI * 0.95 + m * 0.3; px(x, 46 + Math.cos(ma) * 12, 22 + Math.sin(ma) * 10, 5, 4, m % 2 ? d3 : '#5b4a6b'); }
      // 다리
      px(x, 14, 40, 8, 9, b3); px(x, 34, 40, 8, 9, b3); px(x, 14, 47, 9, 3, d3); px(x, 33, 47, 9, 3, d3);
      px(x, 16, 42, 1, 6, d3); px(x, 36, 42, 1, 6, d3);
      // 꼬리
      pLine(x, 10, 28, 3, 20, d3, 3); pLine(x, 3, 20, 2, 12, d3, 3); px(x, 1, 9, 4, 4, d3);
      // 머리
      pEll(x, 52, 26, 11, 10, d3); pEll(x, 52, 26, 9.5, 8.5, l3);
      // 뿔
      px(x, 49, 10, 4, 8, '#d9b06a'); px(x, 50, 7, 3, 3, '#f2d79a');
      // 눈
      px(x, 52, 24, 3, 3, '#ff5c3d'); px(x, 53, 25, 1, 1, INK); px(x, 57, 24, 3, 3, '#ff5c3d');
      // 먹빛 화염 입
      px(x, 58, 29, 5, 4, d3); px(x, 61, 26, 6, 4, d3); px(x, 63, 24, 4, 3, acc2); px(x, 60, 30, 4, 2, acc2);
      // 발톱
      px(x, 14, 48, 2, 2, acc2); px(x, 19, 48, 2, 2, acc2); px(x, 34, 48, 2, 2, acc2); px(x, 39, 48, 2, 2, acc2);
      if (phase >= 2) { px(x, 50, 18, 6, 2, acc2); px(x, 46, 34, 4, 4, acc2); }
    } else if (kind === 'imoogi') {
      var b4 = '#8fa3b5', d4 = '#3d5468', l4 = '#c7d6e0', acc3 = '#ffb347';
      // 감긴 몸통
      for (var s8 = 0; s8 < 10; s8++) {
        var sx = 8 + s8 * 5.6, sy = 44 - Math.sin(s8 * 0.85) * 12;
        pEll(x, sx, sy, 7, 7, d4); pEll(x, sx, sy, 5.5, 5.5, s8 % 2 ? b4 : '#7f93a6'); pEll(x, sx - 1, sy - 2, 2.5, 1.6, l4);
        px(x, sx - 1, sy + 3, 3, 2, acc3);
      }
      // 머리
      pEll(x, 56, 20, 12, 8, d4); pEll(x, 56, 20, 10.5, 6.5, b4); pEll(x, 60, 18, 7, 4, l4);
      // 입 아귀
      px(x, 60, 22, 10, 3, '#2c3d4e'); px(x, 64, 23, 2, 2, '#fff'); px(x, 68, 23, 2, 2, '#fff');
      px(x, 62, 20, 3, 2, '#ffdd57'); px(x, 63, 20, 1, 1, INK);
      // 뿔
      px(x, 48, 6, 4, 9, acc3); px(x, 46, 3, 4, 4, '#ffd166');
      // 수염
      px(x, 64, 26, 6, 2, acc3); px(x, 68, 28, 4, 2, '#ffd166'); px(x, 70, 30, 3, 2, acc3);
      // 전기 스파크
      px(x, 44, 14, 3, 1, '#ffdd57'); px(x, 46, 13, 1, 3, '#ffdd57'); px(x, 40, 26, 1, 3, '#ffdd57'); px(x, 39, 27, 3, 1, '#ffdd57');
      if (phase >= 2) { px(x, 54, 14, 4, 3, '#ff4d4d'); px(x, 56, 10, 2, 4, '#ff9f43'); px(x, 60, 12, 2, 3, '#ff9f43'); }
    } else { // shadow — 천년의 그림자
      var b5 = '#3b3f52', d5 = '#22253a', r5 = '#ff7a59', wh = '#f2f2f2';
      // 망토 몸통 (아래로 퍼지는 사다리꼴)
      for (var yy = 26; yy < 68; yy++) {
        var u = (yy - 26) / 42, hw = 8 + u * 16 + Math.sin(yy * 0.6) * 1.2;
        px(x, 32 - hw, yy, hw * 2, 1, yy % 7 === 0 ? d5 : b5);
        px(x, 32 - hw, yy, 2, 1, d5);
        px(x, 30 + hw, yy, 2, 1, d5);
      }
      // 가슴 균열
      pLine(x, 32, 34, 28, 44, r5, 1); pLine(x, 28, 44, 33, 50, r5, 1); pLine(x, 33, 50, 30, 58, r5, 1);
      // 어깨 망토
      pEll(x, 32, 28, 18, 7, d5); pEll(x, 32, 27, 16, 5, b5);
      // 머리 (후드)
      pEll(x, 32, 16, 10, 10, d5); pEll(x, 32, 17, 8, 8, '#2b2e44');
      // 뿔 왕관
      for (var hc = 0; hc < 5; hc++) { var hx = 22 + hc * 5; var hh = [7, 11, 14, 11, 7][hc]; px(x, hx, 16 - hh, 3, hh, '#5b4a6b'); px(x, hx, 16 - hh, 3, 2, r5); }
      // 눈
      px(x, 26, 15, 4, 3, '#ff4d4d'); px(x, 34, 15, 4, 3, '#ff4d4d'); px(x, 27, 16, 2, 1, INK); px(x, 35, 16, 2, 1, INK);
      px(x, 25, 14, 2, 1, wh); px(x, 37, 14, 2, 1, wh);
      // 떠도는 조각들
      px(x, 6, 20, 4, 4, d5); px(x, 4, 24, 2, 2, r5); px(x, 54, 18, 4, 4, d5); px(x, 58, 22, 2, 2, r5);
      px(x, 10, 48, 3, 3, d5); px(x, 52, 46, 3, 3, d5); px(x, 50, 8, 3, 3, wh); px(x, 12, 8, 2, 2, r5);
      if (phase >= 2) {
        // 붉은 핵 + 어깨 가시
        px(x, 28, 36, 9, 9, '#ff4d4d'); px(x, 30, 38, 5, 5, '#fff'); px(x, 32, 40, 1, 1, '#ff4d4d');
        px(x, 14, 22, 4, 8, r5); px(x, 46, 22, 4, 8, r5);
        px(x, 22, 6, 2, 4, r5); px(x, 40, 6, 2, 4, r5);
      }
    }
    var fin = outline(tmp, INK);
    var o = { c: fin, w: fin.width, h: fin.height, by: Hh + 1 };
    _spr[key] = o; _spr[key + ':w'] = H.sil(fin, '#ffffff'); return o;
  }
  function drawBoss(c, b, t) {
    var lx = Math.round(b.x * PS), ly = Math.round(b.y * PS);
    var sp = bossSpr(b.kind, b.phase);
    var bob = Math.round(Math.sin(t * 3) * 1.6);
    var tele = b.state === 'tele' ? ((Math.floor(t * 30) % 2) ? 1 : -1) : 0;
    shadowPx(c, lx, ly + 1, Math.round(b.r * PS * 1.25), 5, 0.26);
    var dx = lx - Math.floor(sp.w / 2) + tele, dy = ly + 3 - sp.by + bob;
    c.save();
    if ((b.face || 1) < 0) { c.translate(lx, 0); c.scale(-1, 1); c.translate(-lx, 0); }
    c.drawImage(sp.c, dx, dy);
    if (b.hitT > 0 && b.hitT > 0.08) { c.globalAlpha = 0.55; c.drawImage(_spr['boss:' + b.kind + ':' + (b.phase || 1) + ':w'], dx, dy); }
    c.restore();
  }
  function phantomSpr(kind) {
    var key = 'ph:' + kind;
    if (_spr[key]) return _spr[key];
    var sp = bossSpr(kind, 1);
    var sw = Math.round(sp.w * 0.62), sh = Math.round(sp.h * 0.62);
    var c = cv(sw, sh), x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(sp.c, 0, 0, sp.w, sp.h, 0, 0, sw, sh);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = 'rgba(150,120,235,0.42)'; x.fillRect(0, 0, sw, sh);
    var o = { c: c, w: sw, h: sh };
    _spr[key] = o; return o;
  }
  function drawPhantom(c, e, t) {
    var lx = Math.round(e.x * PS), ly = Math.round(e.y * PS);
    var sp = phantomSpr(e.kind);
    shadowPx(c, lx, ly + 1, 12, 4, 0.22);
    var bob = Math.round(Math.sin(t * 4 + e.seed) * 2);
    c.save(); c.globalAlpha = 0.94;
    c.drawImage(sp.c, lx - Math.floor(sp.w / 2), ly + 2 - sp.h + bob);
    c.restore();
  }

  /* =========================================================== 장면: 하늘 · 산 · 타이틀 · 시대 카드 · 엔딩 */
  function bandSky(x, W, Hh, cols) {
    var n = cols.length, bh = Hh / n;
    for (var i = 0; i < n; i++) {
      x.fillStyle = cols[i]; x.fillRect(0, Math.floor(i * bh), W, Math.ceil(bh) + 1);
    }
    // 경계 4줄 2×2 블록 순서 디더
    for (var i2 = 1; i2 < n; i2++) {
      var y = Math.floor(i2 * bh);
      for (var r = 0; r < 4; r++) {
        var yy = y - 4 + r;
        for (var bx = 0; bx < W; bx += 2) {
          var col4 = Math.floor(bx / 2) & 3;
          x.fillStyle = ((col4 + r) & 3) < r ? cols[i2] : cols[i2 - 1];
          x.fillRect(bx, yy, 2, 1);
        }
      }
    }
  }
  function ridge(x, W, baseY, amp, seed, col) {
    x.fillStyle = col;
    for (var xx = 0; xx < W; xx++) {
      var u = xx / W;
      var y = baseY - Math.abs(Math.sin(u * 7.3 + seed) * amp * 0.55 + Math.sin(u * 17.1 + seed * 2.1) * amp * 0.22 + Math.sin(u * 41.7 + seed * 3.3) * amp * 0.08);
      x.fillRect(xx, Math.floor(y), 1, x.canvas.height - Math.floor(y));
    }
  }
  function cloud(x, cx, cy, s, col, col2) {
    pEll(x, cx, cy, 14 * s, 5 * s, col); pEll(x, cx - 9 * s, cy + 2 * s, 8 * s, 4 * s, col); pEll(x, cx + 10 * s, cy + 2 * s, 9 * s, 4 * s, col);
    pEll(x, cx + 2 * s, cy - 3 * s, 8 * s, 4 * s, col2 || col);
  }

  function drawTitleScene(c, W, Hh, t) {
    var sky = ['#2f7fc0', '#4a9bd8', '#6fbde8', '#9ed8ef', '#cdeef2', '#ffe9b8', '#ffd28a', '#ffb86b', '#ff9e6a'];
    var horizon = Math.ceil(Hh * 0.52);
    bandSky(c, W, horizon + 2, sky);
    // 해
    var sx = Math.round(W * 0.5), sy = Math.round(Hh * 0.25), sr = Math.max(16, Math.round(Math.min(W, Hh) * 0.062));
    var pulse = 1 + Math.sin(t * 1.2) * 0.04;
    pEll(c, sx, sy, sr * 1.9 * pulse, sr * 1.9 * pulse, 'rgba(255,236,170,0.22)');
    pEll(c, sx, sy, sr * 1.4 * pulse, sr * 1.4 * pulse, 'rgba(255,225,140,0.35)');
    pEll(c, sx, sy, sr, sr, '#ffe58a'); pEll(c, sx, sy, sr * 0.78, sr * 0.78, '#fff6cc');
    // 구름
    for (var i = 0; i < 4; i++) {
      var cx = ((i * 97 + t * (4 + i)) % (W + 120)) - 60, cy = Hh * (0.10 + i * 0.06);
      cloud(c, cx, cy, 0.8 + i * 0.25, 'rgba(255,250,235,0.85)', 'rgba(255,255,255,0.95)');
    }
    // 원경 산
    ridge(c, W, Math.round(Hh * 0.46), Math.round(Hh * 0.09), 1.2, '#8fb8d8');
    ridge(c, W, Math.round(Hh * 0.52), Math.round(Hh * 0.08), 2.6, '#6f9bc4');
    ridge(c, W, Math.round(Hh * 0.57), Math.round(Hh * 0.06), 4.1, '#4f8f92');
    // 언덕 (문이 서는 곳)
    ridge(c, W, Math.round(Hh * 0.635), Math.round(Hh * 0.03), 0.6, '#5fa36a');
    // 만년의 문
    var gs = W >= 500 ? 2 : 1;
    var g = Art.gateSprite(5, true);
    var gw = g.w * gs, gh = g.h * gs;
    var gx = Math.round(W / 2 - gw / 2), gy = Math.round(Hh * 0.64 - gh + 10 * gs);
    for (var rr = 0; rr < 5; rr++) pRing(c, W / 2, Hh * 0.64 - gh * 0.45, gw * (0.45 + rr * 0.1) + Math.sin(t * 1.5 + rr) * 2, gh * (0.5 + rr * 0.08), 'rgba(255,236,170,' + (0.3 - rr * 0.05).toFixed(2) + ')');
    c.imageSmoothingEnabled = false;
    c.drawImage(g.c, gx, gy, gw, gh);
    // 문 앞 계단길
    for (var k = 0; k < 30; k++) {
      var u2 = k / 29, py = Math.round(Hh * (0.70 + u2 * 0.26)), hw = Math.round(4 + u2 * 26);
      c.fillStyle = k % 3 === 0 ? '#e8d49a' : '#d9c288';
      c.fillRect(Math.round(W / 2 - hw), py, hw * 2, 2);
    }
    // 앞 언덕 잔디
    ridge(c, W, Math.round(Hh * 0.66), Math.round(Hh * 0.022), 2.2, '#3f8a5a');
    for (var gx2 = 0; gx2 < W; gx2 += 6) {
      var gh2 = Math.round(Hh * 0.66 - Math.abs(Math.sin(gx2 / W * 19 + 2.2) * Hh * 0.012));
      px(c, gx2, gh2, 1, 3, '#6fc28a'); px(c, gx2 + 2, gh2 + 1, 1, 2, '#7fd69a');
    }
    for (var i3 = 0; i3 < 26; i3++) {
      var gx3 = (i3 * 37) % W, gy3 = Math.round(Hh * 0.68) + ((i3 * 53) % Math.max(8, Math.round(Hh * 0.3)));
      px(c, gx3, gy3, 1, 2, i3 % 2 ? '#4f9f6a' : '#2f7a4e');
    }
    // 떠도는 꽃잎/눈
    for (var p = 0; p < 26; p++) {
      var px2 = (hash(p, 1, 5) * W + t * (6 + p % 5)) % W, py2 = (hash(p, 2, 5) * Hh + t * (10 + p % 7)) % Hh;
      c.fillStyle = p % 3 === 0 ? 'rgba(255,255,255,0.9)' : 'rgba(255,200,220,0.85)';
      c.fillRect(Math.round(px2), Math.round(py2), 2, 1);
    }
  }

  var ERA_SCENES = [
    { sky: ['#2e6fa8', '#4a8fc8', '#6fb5e0', '#a7d9ee', '#dcf3f6', '#f4fbfd'], far: '#9fbfd6', near: '#7fa3bf', ground: '#e6f5f8', groundD: '#c9e6ee', sun: '#ffffff', sunY: 0.3, accent: '#ffd166' },
    { sky: ['#2f7a9a', '#4fa3b0', '#7fc9a8', '#b8e6b0', '#e6f5c8', '#fff3c8'], far: '#7fa890', near: '#4f8f72', ground: '#8fd0a4', groundD: '#6fb98a', sun: '#fff3c4', sunY: 0.28, accent: '#ffd166' },
    { sky: ['#2b2e6a', '#3f4488', '#5a5fa8', '#8a8fd0', '#c9cbf0', '#f2e8f4'], far: '#7f84c0', near: '#5a5fa8', ground: '#c9cbea', groundD: '#a9add8', sun: '#fff6d8', sunY: 0.24, accent: '#ff8f8f' },
    { sky: ['#b85f3a', '#e08a4a', '#ffb347', '#ffd166', '#fff0c2', '#fff8e6'], far: '#c9955a', near: '#9a6a3a', ground: '#f1d9a8', groundD: '#d8b67a', sun: '#fff3c4', sunY: 0.34, accent: '#f08a4b' },
    { sky: ['#7a3f5a', '#c9564a', '#f08a4a', '#ffb347', '#ffd38a', '#ffe9be'], far: '#a8604a', near: '#5b4a5a', ground: '#e3bb92', groundD: '#c49a72', sun: '#ffe066', sunY: 0.5, accent: '#ffb347' },
    { sky: ['#3f78b8', '#5fa3d8', '#8fcbe8', '#c9e8f0', '#ffe7b0', '#ffd08a'], far: '#8fb8d8', near: '#5f8fb0', ground: '#f5d79b', groundD: '#d9b470', sun: '#fff3c4', sunY: 0.3, accent: '#ff8a5c' }
  ];
  function drawEraScene(c, eraId, W, Hh, t) {
    var sc = ERA_SCENES[eraId], horizon = Math.ceil(Hh * 0.64);
    bandSky(c, W, horizon, sc.sky);
    // 해/달
    var sx = Math.round(W * (eraId % 2 ? 0.68 : 0.34)), sy = Math.round(Hh * sc.sunY), sr = Math.max(12, Math.round(Math.min(W, Hh) * 0.07));
    pEll(c, sx, sy, sr * 1.7, sr * 1.7, 'rgba(255,240,190,0.25)');
    pEll(c, sx, sy, sr, sr, sc.sun); pEll(c, sx, sy, sr * 0.75, sr * 0.75, '#ffffff');
    // 산 능선
    ridge(c, W, Math.round(Hh * 0.52), Math.round(Hh * 0.10), eraId + 1.2, sc.far);
    ridge(c, W, Math.round(Hh * 0.60), Math.round(Hh * 0.08), eraId + 3.4, sc.near);
    // 바닥
    c.fillStyle = sc.ground; c.fillRect(0, horizon, W, Hh - horizon);
    for (var i = 0; i < W; i += 3) {
      var gy = horizon + Math.round(Math.abs(Math.sin(i / W * 11 + eraId)) * Hh * 0.03);
      px(c, i, gy, 3, 1, sc.groundD);
    }
    c.fillStyle = sc.groundD; c.fillRect(0, horizon, W, 3);
    // 시대별 대표 실루엣
    var gx = 0, gy2 = horizon;
    if (eraId === 0) {
      // 고인돌 + 빙산
      px(c, W * 0.12, horizon - 28, 26, 30, '#bcd8e6'); px(c, W * 0.12 + 6, horizon - 36, 12, 10, '#d6eaf2');
      var dx = Math.round(W * 0.5);
      px(c, dx - 22, horizon - 26, 9, 28, '#93aebb'); px(c, dx + 13, horizon - 26, 9, 28, '#93aebb'); px(c, dx - 30, horizon - 34, 60, 10, '#a9c3cf');
      px(c, dx - 28, horizon - 34, 40, 3, '#d9ecf3'); px(c, dx + 4, horizon - 22, 16, 4, '#6f8896');
      px(c, W * 0.82, horizon - 14, 14, 16, '#2f7f70'); px(c, W * 0.82 + 5, horizon - 22, 4, 8, '#3b907e');
    } else if (eraId === 1) {
      // 신단수
      var tx = Math.round(W * 0.5);
      px(c, tx - 5, horizon - 34, 10, 36, '#6e4a30'); px(c, tx - 3, horizon - 34, 3, 34, '#8f6440');
      pEll(c, tx, horizon - 44, 34, 18, '#2f8a63'); pEll(c, tx - 12, horizon - 52, 16, 10, '#3fa377'); pEll(c, tx + 12, horizon - 50, 16, 10, '#3fa377'); pEll(c, tx, horizon - 60, 14, 8, '#56bb8b');
      px(c, tx - 10, horizon - 30, 5, 3, '#e2503f'); px(c, tx + 5, horizon - 30, 5, 3, '#e2503f');
    } else if (eraId === 2) {
      // 기와 누각
      var px0 = Math.round(W * 0.5);
      px(c, px0 - 44, horizon - 22, 88, 24, '#e8dcc4'); px(c, px0 - 44, horizon - 24, 88, 4, '#c9564a');
      for (var pn = -36; pn <= 36; pn += 18) px(c, px0 + pn, horizon - 22, 3, 22, '#a3443a');
      for (var r = 0; r < 16; r++) { var w2 = 12 + r * 2.6; px(c, px0 - w2, horizon - 26 - r, w2 * 2, 1, r % 4 === 0 ? '#6b79a3' : '#4f5a7a'); }
      px(c, px0 - 16, horizon - 46, 32, 3, '#f2e6c8');
      px(c, Math.round(W * 0.16), horizon - 30, 6, 32, '#9aa0b8'); px(c, Math.round(W * 0.16) - 4, horizon - 36, 14, 8, '#c7ccd8'); px(c, Math.round(W * 0.16) - 1, horizon - 33, 6, 4, '#ffe9a8');
    } else if (eraId === 3) {
      // 한옥 지붕선
      var bx = Math.round(W * 0.5);
      px(c, bx - 56, horizon - 20, 112, 22, '#f3e6cb'); px(c, bx - 56, horizon - 22, 112, 4, '#a5673f');
      px(c, bx - 14, horizon - 16, 28, 18, '#7a4a2c'); px(c, bx - 11, horizon - 13, 22, 8, '#ffe2a8');
      for (var r2 = 0; r2 < 20; r2++) { var w3 = 20 + Math.pow(r2 / 20, 0.7) * 44; px(c, bx - w3, horizon - 24 - r2, w3 * 2, 1, r2 % 5 === 0 ? '#4a3a2e' : '#5b4636'); }
      px(c, bx - 34, horizon - 46, 68, 4, '#e9d8b8');
      px(c, Math.round(W * 0.14), horizon - 18, 6, 20, '#7a5638'); pEll(c, W * 0.14, horizon - 24, 12, 9, '#2f6f4a');
      px(c, Math.round(W * 0.84), horizon - 12, 22, 14, '#b9a98a'); px(c, Math.round(W * 0.84) + 4, horizon - 16, 14, 5, '#f2e9d2');
    } else if (eraId === 4) {
      // 철교 + 공장 굴뚝
      var bw = W * 0.72, by = horizon - 26;
      px(c, 0, horizon - 4, W, 4, '#c96c4c');
      for (var q2 = 0; q2 < 3; q2++) px(c, W * (0.18 + q2 * 0.26), horizon - 26, 6, 26, '#3d5468');
      px(c, W * 0.1, by - 16, bw, 4, '#5b4a5a');
      for (var k2 = 0; k2 < 12; k2++) { var kx = W * 0.1 + k2 * bw / 12; pLine(c, kx, by - 16, kx + bw / 24, by, '#5b4a5a', 2); pLine(c, kx + bw / 12, by - 16, kx + bw / 24, by, '#5b4a5a', 2); px(c, kx, by - 14, 2, 14, '#5b4a5a'); }
      px(c, W * 0.78, horizon - 44, 9, 46, '#4f4a5a'); px(c, W * 0.78 + 1, horizon - 46, 7, 3, '#d8cfc0'); px(c, W * 0.82, horizon - 34, 7, 36, '#4f4a5a');
      px(c, W * 0.66, horizon - 18, 34, 20, '#5b7d8f'); px(c, W * 0.66 + 4, horizon - 14, 6, 5, '#ffd98a'); px(c, W * 0.66 + 14, horizon - 14, 6, 5, '#ffd98a');
      // 노을 반사
      for (var rf = 0; rf < 30; rf++) px(c, W * 0.6 + (rf * 13) % (W * 0.4), horizon + 6 + (rf % 5) * 4, 6, 1, 'rgba(255,220,160,0.6)');
    } else {
      // 한강 + 스카이라인 + 만년의 문
      var sky2 = Math.round(W * 0.78);
      for (var b2 = 0; b2 < 14; b2++) {
        var bh = 10 + hash(b2, 3, 9) * 42, bw2 = 6 + hash(b2, 4, 9) * 8, bxx = b2 * W * 0.78 / 14 + 2;
        px(c, bxx, horizon - bh, bw2, bh, b2 % 2 ? '#6f9fc8' : '#5a8ab8');
        for (var wy = 0; wy < bh; wy += 5) for (var wx = 0; wx < bw2; wx += 3) if (hash(b2, wy + wx, 4) < 0.5) px(c, bxx + wx + 1, horizon - bh + wy + 2, 1, 2, '#d6f0ff');
      }
      var g5 = Art.gateSprite(5, true), gs2 = W >= 500 ? 1.4 : 0.9, gw5 = Math.round(100 * gs2), gh5 = Math.round(110 * gs2);
      c.imageSmoothingEnabled = false;
      c.drawImage(g5.c, Math.round(W * 0.42), Math.round(horizon - gh5 + 8), gw5, gh5);
      // 강
      c.fillStyle = '#68c3e6'; c.fillRect(0, horizon + 8, W, Hh - horizon - 8);
      for (var wv = 0; wv < 40; wv++) px(c, (wv * 29 + eraId * 7) % W, horizon + 12 + (wv % 7) * 6, 12, 1, wv % 2 ? '#b8ecfa' : '#ffe7b8');
    }
  }
  function drawEndingScene(c, W, Hh, t) {
    var sky = ['#3f78b8', '#5fa3d8', '#8fcbe8', '#ffe7b0', '#ffd28a', '#ffb86b', '#ffe9b8'];
    bandSky(c, W, Math.ceil(Hh * 0.66), sky);
    var horizon = Math.ceil(Hh * 0.66);
    // 황금빛 광선
    var cx = W / 2, cy = Math.round(Hh * 0.42);
    for (var r = 0; r < 16; r++) {
      var a = r / 16 * Math.PI * 2 + t * 0.1;
      pLine(c, cx, cy, cx + Math.cos(a) * Math.max(W, Hh), cy + Math.sin(a) * Math.max(W, Hh), 'rgba(255,236,170,0.16)', 3 + (r % 3) * 2);
    }
    pEll(c, cx, cy, 54, 54, 'rgba(255,240,190,0.35)'); pEll(c, cx, cy, 30, 30, 'rgba(255,248,214,0.6)');
    ridge(c, W, Math.round(Hh * 0.66), Math.round(Hh * 0.05), 3.1, '#7f9fbc');
    ridge(c, W, Math.round(Hh * 0.74), Math.round(Hh * 0.04), 1.7, '#4f8f92');
    ridge(c, W, Math.round(Hh * 0.86), Math.round(Hh * 0.02), 0.9, '#5fa36a');
    var g = Art.gateSprite(5, true);
    var gs = W >= 500 ? 1.5 : 0.86;
    var gw = Math.round(g.w * gs), gh = Math.round(g.h * gs);
    var gx = Math.round(cx - gw / 2), gy = Math.round(Hh * 0.50 - gh);
    c.imageSmoothingEnabled = false;
    c.drawImage(g.c, gx, gy, gw, gh);
    // 빛 입자
    for (var i = 0; i < 34; i++) {
      var px2 = (hash(i, 1, 21) * W + Math.sin(t * 0.8 + i) * 12) % W, py2 = (hash(i, 2, 21) * Hh - t * (10 + i % 6)) % Hh;
      if (py2 < 0) py2 += Hh;
      c.fillStyle = i % 3 ? 'rgba(255,246,200,0.9)' : 'rgba(255,209,102,0.9)';
      c.fillRect(Math.round(px2), Math.round(py2), i % 2 ? 2 : 1, i % 2 ? 2 : 1);
    }
  }

  /* =========================================================== 작은 탄막 스프라이트 */
  function fbSprite(kind) {
    var key = 'fb:' + kind;
    if (_spr[key]) return _spr[key];
    var rows;
    if (kind === 'wind') rows = ['.k..', 'kcck', 'kcwc', 'kcck', '.k..'];
    else if (kind === 'talisman') rows = ['.kkkk.', 'kyyyyk', 'kyrrky', 'kyrkry', 'kyrrky', 'kyrkyk', 'kyyyyk', '.kkkk.'];
    else rows = ['..k..', '.kyk.', 'kyWyk', '.kyk.', '..k..'];
    var c = mkSprite(rows, { c: '#9fd8ff', w: '#ffffff', y: '#ffe08a', r: '#c0392b', W: '#fffbe6', k: INK });
    _spr[key] = c; return c;
  }

  /* Art 확장 */
  Art.drawPlayer = drawPlayer; Art.drawGhost = drawGhost;
  Art.drawNpc = drawNpc; Art.npcSpr = npcSpr;
  Art.drawMob = drawMob; Art.mobSpr = mobSpr;
  Art.drawBoss = drawBoss; Art.bossSpr = bossSpr;
  Art.drawPhantom = drawPhantom; Art.phantomSpr = phantomSpr;
  Art.drawTitleScene = drawTitleScene; Art.drawEraScene = drawEraScene; Art.drawEndingScene = drawEndingScene;
  Art.fbSprite = fbSprite;
  Art._shadowPx = shadowPx;
})();
