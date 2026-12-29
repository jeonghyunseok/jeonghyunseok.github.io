/* 재의 주파수 (ASHFALL · 129.4 MHz) v4 — story & world-lore data
 * 12 years after the White Wipe. Five "RESONANCE 129.4" relay pylons once tried
 * to erase a nation's collective nightmare; they erased language, maps and names
 * instead. What was erased clings to beasts and wreckage as "Echo-forms".
 * Dialogue card format: { w: speakerKey, t: text } or { choice: [ { t, d, e, add: [lines] } ] } */
(function () {
  'use strict';
  const CAST = {
    narrator: { name: "", portrait: "lantern", art: "" },
    roan: { name: "관리자 로안", portrait: "roan", art: "assets/portrait-roan.webp" },
    vern: { name: "정비사 베른", portrait: "vern", art: "assets/portrait-vern.webp" },
    miru: { name: "무전공학자 미루", portrait: "miru", art: "assets/portrait-miru.webp" },
    arin: { name: "아린의 잔향", portrait: "arin", art: "assets/portrait-arin.webp" },
    hero: { name: "나", portrait: "hero", art: "assets/portrait-hero.webp" },
    bas: { name: "행상 바스", portrait: "bas", art: "assets/portrait-trader.webp" },
    survivor: { name: "생존자", portrait: "survivor", art: "assets/portrait-trader.webp" }
  };

  // main scenarios ---------------------------------------------------------
  const SCRIPTS = {
    prologue: {
      title: "프롤로그 · 백색 소거 12년",
      lines: [
        { w: "narrator", t: "D-Day로부터 12년. 하늘은 아직도 회색이고, 0호 피난소의 무전기만 살아 있다." },
        { w: "narrator", t: "12년 전, 인류는 집단의 악몽을 지우려고 대기 신경망 중계기 — '공명 129.4' 다섯 기를 켰다." },
        { w: "narrator", t: "그날 낮 12시, 12초 동안 세계가 하얗게 비었다. 사람들은 이름을 잃었다. 도시는 지도를 잃었다." },
        { w: "roan", t: "깨어났군. …정확히는, 12년 만에 다시." },
        { w: "hero", t: "저는… 여기가 어디죠. 제가 누구였더라." },
        { w: "roan", t: "4번 회선 수신자. 그날 마지막까지 수신기를 끌어안고 있던 수리공. 유일하게 소거를 덜 맞은 사람이지." },
        { w: "roan", t: "밤마다 잡음 사이로 129.4가 들려온다. 다섯 중계기 — 우리가 '경계의 등불'이라 부르는 놈들이 하나씩 꺼지고 있어. 꺼진 자리에서 땅이 찢어지고." },
        { w: "roan", t: "원점에서 멀어질수록 오염이 진해. 찢어진 것들도, 길 잃은 짐승들도 강해지지." },
        { w: "roan", t: "이 오브를 가져가. 짐승을 베지 말고, 봉인해. …12년 전에도 그게 가장 어려운 일이었지." },
        { w: "hero", t: "12년 전엔 누가 했는데요?" },
        { w: "roan", t: "…먼저 중계기를 되살려 봐. 무전실의 미루가 기다리고 있다. 그녀가 129.4를 추적하고 있으니까." },
        { w: "narrator", t: "그렇게, 무명의 수리공이 잃어버린 이름을 찾으러 걷기 시작했다." }
      ]
    },
    act1: {
      title: "제1막 · 잿빛 전선",
      lines: [
        { w: "narrator", t: "중계기가 울렸다. 잡음이 한 겹 걷히고, 멀리서 희미한 라디오 음악이 흘러나왔다." },
        { w: "miru", t: "방금 그거 들었어? 중계기가 켜지면 전력망이 한 칸씩 살아나." },
        { w: "miru", t: "공명 129.4 — 원래 사람들의 악몽을 지우려고 만든 대기 신경망이야. 다섯 기의 파일런이 이 대륙을 129.4MHz로 덮고 있지." },
        { w: "miru", t: "가장 가까운 거점부터 다시 이어지고 있어. 스크랩 시장, 정수장 요새… 아직 사람들이 버티고 있다는 뜻이야." },
        { w: "miru", t: "부탁이 있어. 멀리 나가면 거점마다 무전기에 내 신호를 남겨 줘. 어디까지 살아 있는지 알고 싶어." },
        { w: "miru", t: "…그리고 혹시, '아린'이라는 이름이 들리면 꼭 알려 줘." },
        { w: "hero", t: "왜 아린인데요?" },
        { w: "miru", t: "…그건 나중에 말할게. 지금은, 내가 이 일을 시작한 이유라고만 알아 둬." }
      ]
    },
    act2: {
      title: "제2막 · 붉은 균열",
      lines: [
        { w: "narrator", t: "균열의 주인이 무너지며, 그 안쪽에서 오래된 녹음 조각이 떨어졌다." },
        { w: "miru", t: "이 목소리… 아린이야. 설계국에서 사라졌던 사람." },
        { w: "arin", t: "기록 제12호. 중계기망은 '경계의 등불'이 아니다. 오염된 것을 지평선 밖으로 밀어내는 봉인 장치다." },
        { w: "arin", t: "우리는 붕괴를 막으려고 기억을 지우는 쪽을 택했다. 틀렸다는 걸 알면서도, 그때는 그것밖에 없었다." },
        { w: "miru", t: "촌장님은 '등불이 다시 켜지면 평화가 돌아온다'고 했어. …평화가 아니라, 다른 이름의 정전이었다는 거야?" },
        { w: "miru", t: "멀리 갈수록 균열이 짙어져. 거점들도 저마다 다른 답을 찾았겠지. 하나씩 확인해 보자." }
      ]
    },
    act3: {
      title: "제3막 · 꺼지지 않은 발전기",
      lines: [
        { w: "narrator", t: "작업대 곁에 있던 베른이, 렌치로 불 꺼진 용광로를 가리켰다." },
        { w: "vern", t: "세 번째 중계기군. 손, 다쳤겠어. 이리 와 봐." },
        { w: "vern", t: "내가 왜 네 검을 녹슨 잔해로 계속 두드리는지 아나? 아린이 자기 설계도를 찢어 버려서야." },
        { w: "vern", t: "여섯 조각으로 찢어 땅에 묻었지. 한 사람이 전부를 쥐지 못하게." },
        { w: "vern", t: "내가 아낀 사람도 그날 봉인 속으로 들어갔어. 기억까지 같이. …난 망치를 멈추면, 그 사람이 정말 없어진 것 같아서 계속 두드리는 거야." },
        { w: "vern", t: "고철 연맹은 기억을 믿지 않아. 나사와 전력을 믿지. …그런데 네 얼굴을 보니까, 그 말이 조금 흔들리네." },
        { w: "vern", t: "그러니 함부로 베지 마라. 그리고 멀리 갈 거면 정비소 들러. 거점마다 만드는 게 달라." }
      ]
    },
    act4: {
      title: "제4막 · 129.4 MHz",
      lines: [
        { w: "narrator", t: "다섯 번째 중계기가 켜지자, 0호 피난소의 무전기가 스스로 주파수를 맞췄다. 하늘의 균열이 — 사람의 목소리로 말을 걸어왔다." },
        { w: "arin", t: "…여기까지 왔구나. 12년 만에 전부 이어졌어." },
        { w: "arin", t: "나는 이 세계를 지키려고 도망친 게 아니야. 중계기망을 부순 사람이니까." },
        { w: "arin", t: "우리 지역은 원래 죽어 가던 대륙의 한 조각이었어. 로안과 어른들은 아픈 기억을 전부 지평선 밖으로 밀어 넣고, 작고 따뜻한 정전을 만들었지." },
        { w: "arin", t: "그 봉인이 썩으니까 바깥의 기억들이 땅으로 토해 나와. 네가 걸어온 길 전부가, 누군가 지워 버린 이름들이야." },
        { w: "hero", t: "…그럼 균열 속 짐승들은?" },
        { w: "arin", t: "지워진 것들이야. 끝내 버릴 수 없어서, 짐승의 빛을 뒤집어쓰고 일어난 기억들 — 잔향체." },
        { w: "arin", t: "네가 오브에 담아 온 아이들도, 실은 그 아이들이었어. 나는 그게 옳았는지 아직도 몰라." },
        { w: "arin", t: "여섯 빛은 살아남은 사람들이 버티던 방식이야. 불은 분노, 물은 애도, 풀은 집착, 얼음은 멈춤, 바위는 침묵, 바람은 도피." },
        { w: "arin", t: "그래서 지금 네게 묻는 거야. 문지기는, 이제 너야. 이 신호를 어떻게 할 건데?" },
        {
          choice: [
            {
              e: "seal", t: "봉인의 밤 — 신호를 닫는다",
              d: "로안·침묵 교단의 노선. 주파수를 차단하면 모두가 다시 안전한 망각 속으로 돌아간다.",
              add: [
                { w: "arin", t: "그래. 그게 사람들이 늘 바라는 거지. 나도 그렇게 살고 싶었던 밤이 많았으니까." },
                { w: "arin", t: "중계기를 돌려 놓아. 대신 기억해 — 그 문이 다시 두드려질 때까지는, 아무도 자라지 않아." },
                { w: "narrator", t: "하늘의 균열이 닫혔다. 피난소는 따뜻했고, 아무도 오늘을 기억하지 못했다." }
              ]
            },
            {
              e: "steel", t: "강철의 침묵 — 중계기를 해체한다",
              d: "고철 연맹의 노선. 다섯 파일런을 전력으로 바꿔 문명을 다시 세운다. 대신 기억은 영구히 사라진다.",
              add: [
                { w: "vern", t: "잘 생각했어. …아니, 잘 생각했나? 이 코어로 용광로를 켜면 우리는 다시 일어서지." },
                { w: "vern", t: "근데 말야. 그 용광로 불빛에 비친 네 얼굴을, 내가 기억할 수 있을까." },
                { w: "narrator", t: "다섯 중계기가 뜯겨 나갔다. 용광로가 불을 뿜고, 잔향체는 이름을 잃은 채 영원히 걸어 다닌다." }
              ]
            },
            {
              e: "open", t: "열린 주파수 — 모든 진실을 연다",
              d: "아린·개방 노선. 지워진 모든 것을 되돌린다. 고통을 안고 함께 살아간다.",
              add: [
                { w: "arin", t: "…그래. 아무도 다치지 않은 채 유지되는 세계는 없어. 그래도 이쪽을 고르는 사람은, 매번 더 오래 걸었지." },
                { w: "arin", t: "네가 데리고 다니는 아이들은 이제 짐승이 아니야. 이름을 되찾은 기억들이야. 그건 네가 만든 게 아니지 — 네가 버텨 준 거야." },
                { w: "narrator", t: "하늘의 균열이 빛으로 풀렸다. 피난소 위로, 여섯 갈래의 새벽이 내렸다." }
              ]
            },
            {
              e: "witness", t: "129.4의 증인 — 선택할 권리를 돌려준다",
              d: "테이프 12개 이상 · 네 사람의 진실 확인 후 해금. 인간과 잔향체 모두에게 스스로 고를 권리를 돌려주는 제4의 주파수.",
              req: "witness",
              add: [
                { w: "arin", t: "…그래. 그걸 찾아냈구나. 내가 다섯 조각으로 흩어져 지켜본 건, 이 답이었어." },
                { w: "roan", t: "나는 42명의 이름을 아직 외우고 있다. 그 이름을 이제, 모두에게 돌려주겠네." },
                { w: "miru", t: "수신기야. 모두가 같은 채널에, 각자의 목소리로. …이제 끄는 건 각자 결정할 수 있어." },
                { w: "narrator", t: "129.4MHz가 다섯 갈래로 갈라졌다. 인간도, 잔향체도, 잃어버린 이름도 — 이제 스스로 켜고 끌 수 있다. 재의 주파수는 잠들지 않는다." }
              ]
            }
          ]
        }
      ]
    }
  };

  // ending cards --------------------------------------------------------------
  const ENDINGS = {
    seal: {
      kicker: "에필로그 · 봉인의 밤",
      title: "봉인의 밤",
      line: "주파수는 잠겼다. 피난소는 따뜻했고, 아무도 오늘을 기억하지 못한다. — 무전기에서 정체불명의 잡음이 새어 나온다.",
      sub: "재의 주파수 · 봉인의 밤"
    },
    steel: {
      kicker: "에필로그 · 강철의 침묵",
      title: "강철의 침묵",
      line: "다섯 파일런이 뜯겨 나가 용광로가 불을 뿜는다. 도시는 다시 돌아가지만, 잔향체는 이름을 잃은 채 영원히 걸어 다닌다.",
      sub: "재의 주파수 · 강철의 침묵"
    },
    open: {
      kicker: "에필로그 · 열린 주파수",
      title: "열린 주파수",
      line: "라디오는 꺼지지 않는다. 이제 각자의 목소리로, 모두가 같은 채널에 있다.",
      sub: "재의 주파수 · 열린 주파수"
    },
    witness: {
      kicker: "진 엔딩 · 129.4의 증인",
      title: "129.4의 증인",
      line: "주파수는 하나의 목소리가 아니라 모두의 채널이 되었다. 잔향체도, 사람도, 잃어버린 이름도 — 이제 스스로 끄고 켤 수 있다.",
      sub: "재의 주파수 · 129.4의 증인"
    }
  };

  // echo chronicle (main 5 + post-game echoes) ---------------------------------
  const ECHOES = [
    { id: "prologue", main: true, title: "프롤로그 · 백색 소거 12년", script: "prologue", condLabel: "" },
    { id: "act1", main: true, title: "제1막 · 잿빛 전선", script: "act1", condLabel: "중계기 하나를 켜면" },
    { id: "act2", main: true, title: "제2막 · 붉은 균열", script: "act2", condLabel: "첫 균열의 주인을 봉인하면" },
    { id: "act3", main: true, title: "제3막 · 꺼지지 않은 발전기", script: "act3", condLabel: "중계기 세 곳을 켜면" },
    { id: "act4", main: true, title: "제4막 · 129.4 MHz", script: "act4", condLabel: "중계기 다섯 곳을 켜면" },
    {
      id: "e_sh10", title: "열 번째 중계기", cond: { type: "shrine", n: 10 }, condLabel: "중계기 10개",
      lines: ["중계기가 열 개를 넘었다. 피난소 밖 잿빛 땅에도 라디오 음악이 닿기 시작했다.", "신호가 닿은 만큼, 오래 숨어 있던 얼굴들도 드러났다."],
      s: "…그 전파를 듣는 사람은, 이제 나뿐이다."
    },
    {
      id: "e_sh15", title: "열다섯 번째 중계기", cond: { type: "shrine", n: 15 }, condLabel: "중계기 15개",
      lines: ["중계기를 켤수록 땅은 선명해지고, 하늘의 균열은 오히려 깊어진다.", "미루는 말없이 지도를 펼쳤다. 이제는 지울 게 아니라, 다 적어야 할 분량이 늘어난 것이다."],
      s: "미루는 이제 내가 지나간 자리를 기억하지 못한다. 지도에 남는 건 잉크뿐."
    },
    {
      id: "e_sh20", title: "스무 번째 중계기", cond: { type: "shrine", n: 20 }, condLabel: "중계기 20개",
      lines: ["스무 개째 중계기가 켜진 밤, 피난소 사람들이 꿈속에서 낯선 이름을 불렀다. 아침이 되자 아무도 기억하지 못했다.", "기억은 이렇게, 조금씩 돌아온다."],
      s: "문이 닫혀 있어도, 기억은 밤마다 문틈으로 스며든다. 사람들은 아침이면 그저 눈이 붓는다고 말한다."
    },
    {
      id: "e_rift3", title: "세 번의 균열", cond: { type: "rift", n: 3 }, condLabel: "균열 보스 3회",
      lines: ["균열을 세 번 넘겼다. 매번 같은 소리가 났다 — 유리 같은 것이 안쪽에서 긁히는 소리.", "베른은 그걸 '봉인이 이를 갈는 소리'라고 불렀다."]
    },
    {
      id: "e_rift5", title: "다섯 번의 균열", cond: { type: "rift", n: 5 }, condLabel: "균열 보스 5회",
      lines: ["다섯 번의 균열 끝에, 균열이 무섭지 않게 됐다.", "더 무서운 건 균열이 없는 조용한 날이다. 아무것도 토해 내지 않는 땅은, 무언가를 삼키고 있다는 뜻이니까."]
    },
    {
      id: "e_d100", title: "백 걸음", cond: { type: "dist", n: 100 }, condLabel: "원점에서 100m",
      lines: ["피난소에서 백 걸음. 중계기도, 길도, 안내판도 없다. 그런데도 잿빛 들녘은 끝없이 이어졌다.", "누군가는 이 자리까지를 '바깥'이라 불렀다."],
      s: "닫힌 방의 벽은, 생각보다 얇다."
    },
    {
      id: "e_d250", title: "이백오십 걸음", cond: { type: "dist", n: 250 }, condLabel: "원점에서 250m",
      lines: ["이백오십 걸음 너머에서 무너진 철골과 부러진 간판을 봤다. 누군가의 이름이 반쯤 남아 있었다.", "지우면 지울수록 선명해지는 글씨가 있다."]
    },
    {
      id: "e_d500", title: "오백 걸음의 지도", cond: { type: "dist", n: 500 }, condLabel: "원점에서 500m",
      lines: ["오백 걸음. 미루가 그린 지도의 가장자리에, 그녀가 이번에는 아무것도 지우지 않고 한 줄을 적었다.", "‘여기부터는 내가 모르던 곳.’"],
      s: "잉크가 번진 자리를 보면, 미루가 그곳에 이름을 적을지 한참 망설인 것을 알 수 있다."
    },
    {
      id: "e_d950", title: "붉은 균열지대", cond: { type: "dist", n: 950 }, condLabel: "원점에서 950m (Z6)",
      lines: ["하늘이 붉게 찢어진 곳까지 왔다. 공기가 뜨겁고, 발밑에서 땅이 낮게 울었다.", "여기서부터는 거리 등급이 끝나지 않는다. 오염은 계속 진해지고, 보상도 계속 커진다."]
    },
    {
      id: "e_d1000", title: "천 걸음 너머", cond: { type: "dist", n: 1000 }, condLabel: "원점에서 1000m",
      lines: ["천 걸음을 넘겼다. 발자국이 남지 않는 땅에서, 나는 내 이름을 소리 내어 불러 봤다.", "돌아오는 건 잡음뿐이었다. 그런데 이상하게, 조금 안심이 됐다."]
    },
    {
      id: "e_r1", title: "희귀한 기억", cond: { type: "rar", n: 1 }, condLabel: "희귀 친구 포획",
      lines: ["희귀한 빛을 두른 아이를 오브에 담았다. 오브 안에서 아이는 조용했다.", "두렵지 않았는지, 아니면 이미 익숙한지 알 수 없었다."]
    },
    {
      id: "e_r2", title: "영웅의 이름", cond: { type: "rar", n: 2 }, condLabel: "영웅 친구 포획",
      lines: ["영웅이라 불리는 아이는 싸움을 먼저 걸지 않았다. 그저 오래 서 있었다.", "오래 서 있던 것들일수록, 떠나기가 무섭다."]
    },
    {
      id: "e_r3", title: "전설 곁에서", cond: { type: "rar", n: 3 }, condLabel: "전설 친구 포획",
      lines: ["전설의 아이를 데리고 걷는 밤은 발걸음이 무겁다.", "이 아이는 내가 만나지 못한 누군가의 대신, 끝까지 살아남은 기억이니까."]
    },
    {
      id: "e_r4", title: "신화의 알", cond: { type: "rar", n: 4 }, condLabel: "신화 친구 포획",
      lines: ["신화는 이름일 뿐이라고 생각했다. 그런데 그 알을 품었을 때, 손바닥 안에서 오래된 심장이 뛰었다.", "잊힌 것도, 잊지 못하는 것이다."]
    },
    {
      id: "e_fuse", title: "겹쳐진 기억", cond: { type: "fuse", n: 1 }, condLabel: "친구 합체 1회",
      lines: ["두 기억을 하나로 겹쳤다. 무거워진 만큼 아이는 자랐다.", "…이게 구원인지, 아니면 나도 모르게 봉인과 같은 짓을 반복하는 건지, 가끔 생각한다."]
    },
    {
      id: "e_town3", title: "세 번째 불빛", cond: { type: "town", n: 3 }, condLabel: "거점 3곳 발견",
      lines: ["첫 거점의 비상등이 보였다. 문을 두드리자, 안쪽에서 무전기 잡음이 새어 나왔다.", "사람들은 저마다 다른 규칙으로 살아남았다. 교환하는 곳, 지키는 곳, 감추는 곳."]
    },
    {
      id: "e_town6", title: "여섯 개의 철학", cond: { type: "town", n: 6 }, condLabel: "거점 6곳 발견",
      lines: ["멀리 갈수록 거점의 상점은 더 좋은 장비를 내놓고, 의뢰는 더 위험한 일을 요구했다.", "그런데 모든 거점의 무전기에서, 같은 주파수의 잡음이 흘러나오고 있었다."]
    },
    {
      id: "e_zone3", title: "침수 늪지 너머", cond: { type: "zone", n: 3 }, condLabel: "구역 Z3 도달",
      lines: ["물에 잠긴 땅에 발이 빠졌다. 오염된 물비린내가 났다. 여기 있는 것들은 원점 근처와 비교도 안 되게 강했다.", "그만큼 쓰러뜨리면 챙길 수 있는 것도 컸다."]
    },
    {
      id: "e_zone5", title: "방사능 협곡", cond: { type: "zone", n: 5 }, condLabel: "구역 Z5 도달",
      lines: ["라임색 먼지가 바람에 날렸다. 계측기가 소리를 질렀다.", "여기서 만난 아이들은 태생부터 다르다. 희귀한 빛이 드물지 않게 걸려 있다."]
    },
    {
      id: "e_craft5", title: "손으로 만든 것", cond: { type: "craft", n: 5 }, condLabel: "제작 5회",
      lines: ["고철과 배터리를 모아 오브를 만들고, 구급키트를 묶었다.", "남의 잔해로 만든 것이라도, 내 손에서 나오면 내 것이다."]
    },
    {
      id: "e_gear", title: "장비 한 벌", cond: { type: "gear", n: 1 }, condLabel: "장비 장착 1회",
      lines: ["녹슨 무기와 방어구를 몸에 걸치자 무게가 달라졌다.", "거점이 멀수록 좋은 물건이 나온다. 그러니 더 멀리 가야 한다."]
    },
    {
      id: "e_bunker", title: "오염 벙커", cond: { type: "bunker", n: 1 }, condLabel: "오염 벙커 1곳 정리",
      lines: ["철문 뒤에서 오염된 것이 뛰어나왔다. 벙커 안의 공기는 숨 쉴 수 없을 만큼 무거웠다.", "문을 닫고 나오자, 바닥에 남은 전리품이 발에 걸렸다."]
    },
    {
      id: "e_tower", title: "신호탑 점령", cond: { type: "tower", n: 1 }, condLabel: "신호탑 1곳 점령",
      lines: ["신호탑의 경비를 치우고 안테나를 돌렸다. 잡음이 걷히며, 미루의 목소리가 작게 들렸다.", "그녀는 그 좌표를 지도에 적었다. 지우지 않고."]
    },
    {
      id: "e_rep3", title: "거점의 신뢰", cond: { type: "rep", n: 3 }, condLabel: "거점 평판 3 달성",
      lines: ["거점의 의뢰 게시판 앞에서, 경비가 고개를 끄덕였다. 이번엔 낯선 사람을 보는 눈이 아니었다.", "평판이 쌓이면 상점의 문이 더 열린다."]
    },
    // ---- v4 echoes ---------------------------------------------------------
    {
      id: "e_tape3", title: "회수된 목소리", cond: { type: "tape", n: 3 }, condLabel: "회수 테이프 3개",
      lines: ["벙커와 신호탑에서 오래된 테이프를 모았다. 라벨에는 D-Day 이전과 이후의 날짜가 적혀 있다.", "기록은 거짓말을 하지 않는다. 다만, 읽는 사람을 고를 뿐이다."]
    },
    {
      id: "e_tape8", title: "이름을 외우는 법", cond: { type: "tape", n: 8 }, condLabel: "회수 테이프 8개",
      lines: ["테이프를 여덟 개째 듣던 밤, 잡음 속에서 누군가 내 이름을 부르는 것 같았다.", "…아니, 내 이름이 원래 뭐였더라."]
    },
    {
      id: "e_tape12", title: "열두 개의 증언", cond: { type: "tape", n: 12 }, condLabel: "회수 테이프 12개",
      lines: ["테이프가 열두 개를 넘었다. 서로 모순되는 기록이 맞물리며, D-Day의 윤곽이 보이기 시작한다.", "그날 무슨 일이 있었고, 누가 무엇을 감추었는지."]
    },
    {
      id: "e_nb1", title: "지명수배 — 첫 토벌", cond: { type: "nboss", n: 1 }, condLabel: "지명수배 보스 1종 토벌",
      lines: ["이름을 가진 오염체는 달랐다. 쓰러지기 직전, 짐승이 아니라 사람의 이름을 불렀다.", "수배서에 적힌 이름과 같은 이름이었다."]
    },
    {
      id: "e_nb6", title: "여섯 수배자의 끝", cond: { type: "nboss", n: 6 }, condLabel: "지명수배 보스 6종 토벌",
      lines: ["여섯 수배자가 모두 토벌되었다. Z1의 불도저부터 Z6의 공명체까지.", "그런데 수배서의 마지막 줄에, 아직 아무도 지우지 못한 이름이 하나 남아 있다. — 4번 회선."]
    },
    {
      id: "e_base3", title: "불 켜진 피난소", cond: { type: "base", n: 3 }, condLabel: "기지 시설 합계 Lv.3",
      lines: ["0호 피난소의 정수탑과 발전기가 다시 돌아가고 있다.", "사람들이 말한다. '요즘은 아침이 더 밝아졌다'고. …기억하지 못해도, 밝은 줄은 안다."]
    },
    {
      id: "e_disp3", title: "돌아오는 탐사대", cond: { type: "dispatch", n: 3 }, condLabel: "동료 파견 완료 3회",
      lines: ["보관소의 친구들이 스스로 바깥을 걸어 나가 물건을 물고 돌아온다.", "파티에 없어도, 이 세계에 함께 있는 것들이다."]
    },
    {
      id: "e_witness", title: "129.4의 증인", cond: { type: "choice", c: "witness" }, condLabel: "진 엔딩달성",
      lines: ["나는 아무도 대신 결정하지 않았다. 다만 잃어버린 것들에게 목소리를 돌려줬다.", "재의 주파수는 이제 모두의 주파수다."]
    }
  ];

  // story NPCs ----------------------------------------------------------------
  const NPC = {
    guard: function (st, origin) {
      if (!origin) return null;
      if (st.stage >= 5) {
        if (st.choice === "seal") return [
          { w: "roan", t: "…오늘 아침도 참 평화롭군. 어? 자네, 어디서 봤더라." },
          { w: "roan", t: "이상하게 자네 얼굴만 눈에 밟히는 걸. …쉬었다 가지." }
        ];
        if (st.choice === "steel") return [
          { w: "roan", t: "중계기가 뜯겨 나갔군. 피난소는 전기가 넘쳐나고, 밤마다 사람들이 낯선 이름을 꿈꾸지." },
          { w: "roan", t: "…그 42명의 이름도, 이제는 아무도 모르지." }
        ];
        if (st.choice === "witness") return [
          { w: "roan", t: "자네가 내 42명의 이름을 밖으로 꺼내 줬군. …차마 입 밖에 못 냈던 이름까지." },
          { w: "roan", t: "오늘 아침, 내가 처음으로 그 이름들을 떠올리면서도 무너지지 않았어. 기억이란, 그런 거였나 보지." }
        ];
        return [
          { w: "roan", t: "…자네가 알려 줬군. 우리가 무엇을 묻어 두고 살았는지." },
          { w: "roan", t: "오늘 아침, 피난소가 처음으로 어제를 기억해. 아프지만 — 이게 살아 있는 거겠지." }
        ];
      }
      if (st.lit >= 3) return [
        { w: "roan", t: "중계기가 넷을 넘어가면, 피난소가 전부 기억하게 될 걸세. …자네는 그걸 감당할 수 있나?" },
        { w: "roan", t: "감당하지 못해도, 이제 멈출 수는 없지." }
      ];
      if (st.lit >= 1) return [
        { w: "roan", t: "저 하늘의 균열은, 오래전에 우리가 낸 상처야." },
        { w: "roan", t: "중계기를 켜면 땅이 잠잠해져. …그렇게 믿고 싶네." }
      ];
      return [
        { w: "roan", t: "중계기는 피난소 밖 잿빛 들녘 곳곳에 있어. 안테나 앞에 서서 손을 얹어 봐." },
        { w: "roan", t: "…먼 곳일수록 위험하니, 거점을 찾으면 비콘을 확인해. 지도에서 바로 뛰어갈 수 있어." }
      ];
    },
    radioman: function (st, origin, town) {
      if (!origin) return townRadiolines(st, town);
      if (st.stage >= 5) {
        if (st.choice === "seal") return [
          { w: "miru", t: "지도에서 또 페이지가 사라졌어. …제가 어제 뭘 기록했더라." },
          { w: "miru", t: "당신만은 잊지 마요. 제가 여기 있었다는 거." }
        ];
        if (st.choice === "steel") return [
          { w: "miru", t: "무전기가 이제 소리를 내지 않아. …처음으로, 아침이 조용해." },
          { w: "miru", t: "당신이 고른 거야. 그러니 내가 마지막까지 받아 적을게." }
        ];
        return [
          { w: "miru", t: "지도에 찢긴 자리가 다시 그려지고 있어. 이번엔 내가 아무것도 지우지 않아." },
          { w: "miru", t: "당신이 걸어온 길이 그대로 선이 돼. 계속 걸어 줘." }
        ];
      }
      if (st.stage >= 4) return [
        { w: "miru", t: "다섯 번째 중계기가 울리면, 피난소가 전부 기억하게 될 것 같아." },
        { w: "miru", t: "무섭지? …나도 무서워." }
      ];
      if (st.stage >= 3) return [
        { w: "miru", t: "균열이 토하는 건 다 적고 있어. 기억 파편이든, 이름이든." },
        { w: "miru", t: "지우는 건 못 해도, 적는 것까지는 내 몫이니까." }
      ];
      if (st.stage >= 2) return [
        { w: "miru", t: "로안 님 지도엔 페이지가 찢긴 자리가 많아. 다른 거점들이 있던 자리야." },
        { w: "miru", t: "누가 그랬을까. …아니면, 누가 안 그리게 한 걸까." }
      ];
      return [
        { w: "miru", t: "중계기가 울리는 걸 보면, 나한테 꼭 말해 줘." },
        { w: "miru", t: "지도에 뭔가 더 떠오를지도 몰라." }
      ];
    },
    mechanic: function (st, origin) {
      if (!origin) return null;
      if (st.stage >= 5 && st.choice === "steel") return [
        { w: "vern", t: "용광로가 잘 돌아가. …근데 자꾸 손이 멈춰. 잊어버린 얼굴이, 불빛에 비치는 것 같아서." }
      ];
      return [
        { w: "vern", t: "여기 작업대에서 만드는 건 기본뿐이야. 멀리 있는 거점 정비소에 가면 더 좋은 설계도가 있어." },
        { w: "vern", t: "장비는 거리에 따라 나오는 등급이 달라. 먼 곳에서 주운 거 한 벌이 여기선 안 나와." }
      ];
    },
    medic: function (st, origin) {
      if (!origin) return null;
      return [
        { w: "survivor", t: "다쳤으면 모닥불이나 이 천막에서 쉬어 가. 구급키트도 만들 수 있어." },
        { w: "survivor", t: "멀리 나가기 전에 오브랑 키트는 넉넉히 챙겨." }
      ];
    },
    vendor: function (st, origin) {
      if (!origin) return null;
      return [
        { w: "survivor", t: "기본 보급은 여기서도 살 수 있어. 더 좋은 물건은 먼 거점 상인에게 물어 봐." }
      ];
    }
  };

  // town NPC small talk by theme ----------------------------------------------
  const THEME_LINES = {
    origin: ["하늘에 난 균열, 어젠가보다 커졌다며.", "밤에 피난소 밖을 보면, 낯선 불빛이 걸어 다녀."],
    scrap: ["여기선 고철이 곧 화폐야. 쓸 만한 잡동사니 있으면 가져와.", "톱니가 잘 돌면 오늘 장사는 성공이지."],
    ashcamp: ["모닥불 꺼뜨리지 마. 밤엔 여기 밖에 아무것도 없어.", "잿가루만 마셔도 목이 타. 물 한 모금 아껴 둬."],
    waterfort: ["깨끗한 물 한 통이 고철 열 개 값이야. 규율이 곧 생존이다.", "문은 해 질 녘에 닫는다. 안에 들어오고 싶으면 그 전에."],
    factory: ["멈춘 용광로 밑에서 부품을 바꿔. 정비사들이 가장 좋아하는 곳이지.", "녹슨 냄새? 여기선 향수 같은 거야."],
    metro: ["승강장이 제일 안전해. 위는 비가 오염이라 안 돼.", "전조등 끄지 마. 이 아래 어딘가에 아직 뭔가 살아."],
    marsh: ["발 조심해. 물 밑에 잡아당기는 게 있어.", "오염된 물도 증류하면 마실 수 있어. 정말이야."],
    power: ["예비 전력은 아껴. 발전기 한 번 돌리면 하루가 간다.", "불 꺼진 간판 너머, 예전엔 도시였다고 해."],
    frostobs: ["계측기가 오늘도 이상 수치를 찍었어. 얼음 밑에서 뭔가 움직여.", "숨을 쉴 때마다 유리처럼 부서지는 소리가 나지 않나."],
    dune: ["모래바람은 방사능을 싣고 와. 마스크 없이 나가면 반나절이 한계야.", "사구 너머에 붉은 탑이 보이면, 거긴 최전선이야."],
    lab: ["라임빛 시료는 만지지 마. 피부에 닿으면 뼈까지 간다.", "버려진 계측실을 우리가 다시 켰어. 기록은 남겨야 하니까."],
    redtower: ["여기까지만 와도 대단한 거야. 저 아래 균열은 숨 쉬는 것처럼 벌떡거려.", "전초기지 사람들은 돌아가는 길을 잊지 않아. 돌아오지 못하면 의미가 없어."],
    riftwatch: ["땅이 찢어지는 소리를 매일 들어. 이제는 자장가 같아.", "붉은 빛이 세 번 번쩍이면, 안쪽에서 큰 것이 나온다는 뜻이야."]
  };

  function townRadiolines(st, town) {
    if (!town) return null;
    const t = town.tier || 0;
    const lines = [
      { w: "survivor", t: "여긴 「" + town.name + "」. 무전실은 저기야. 주파수는 아직 살아 있어." }
    ];
    if (t >= 5) lines.push({ w: "survivor", t: "이 먼 곳까지 신호가 닿다니… 피난소 사람이야? 살아 돌아가." });
    else if (t >= 3) lines.push({ w: "survivor", t: "여기서 북쪽은 더 위험해. 장비부터 챙겨." });
    else lines.push({ w: "survivor", t: "모닥불에서 쉬고, 정비사한테 장비 얘기나 들어 봐." });
    return lines;
  }

  function townTalk(role, town, st) {
    const key = (town && town.theme) || 'origin';
    const pool = THEME_LINES[key] || THEME_LINES.origin;
    if (role === 'guard') return [
      { w: "survivor", t: "비콘 불이 켜져 있으니, 지도에서 여기로 바로 올 수 있어." },
      { w: "survivor", t: pool[(Math.abs(town.cx * 7 + town.cy * 13)) % pool.length] }
    ];
    if (role === 'radio') return [
      { w: "survivor", t: "무전기에서 잡음이 들려. 「" + town.name + "」 신호는 아직 살아 있어." },
      { w: "survivor", t: pool[(Math.abs(town.cx * 5 + town.cy * 11 + 1)) % pool.length] }
    ];
    return [{ w: "survivor", t: pool[(Math.abs(town.cx * 3 + town.cy * 5 + pool.length - 1)) % pool.length] }];
  }

  function flavorLine(town) {
    const key = (town && town.theme) || 'origin';
    const pool = THEME_LINES[key] || THEME_LINES.origin;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const VILLAGER_LINES = {
    v1: ["하늘에 난 균열, 어젠가보다 커졌다며.", "밤에 피난소 밖을 보면, 낯선 불빛이 걸어 다녀."],
    v2: ["새 땅이 자꾸 생기는데, 어디서 왔는지 아는 사람이 없어.", "잿빛 들녘에 불씨풀이 필 때면, 뭔가 돌아오는 것 같아."],
    v3: ["아린? …그 이름, 어디서 들었더라. 혀끝에 맴도는군.", "중계기를 켜면 좋은 거라며. 관리자님이 그랬어."],
    trav: ["내가 어릴 적 살던 동네가 동쪽에 있었는데… 지도엔 없어.", "기억이 가끔, 밤에 문을 두드려."]
  };

  // ======================================================================== v4 LORE
  // ---- timeline (단계별 해금: stage / tape / nboss / always) ----------------
  const TIMELINE = [
    { id: "tl_war", when: "D-09년", ko: "장기전 종식 — 그러나 돌아온 자들의 악몽", cond: { type: "always" },
      t: "9년 전쟁이 끝났다. 그러나 살아 돌아온 병사들의 41%가 기억 폭주로 제어 불능에 빠졌고, 설계국이 발족했다. '기억을 지우면 폭주도 멈춘다'는 가설이 승인된 건 그때였다." },
    { id: "tl_approve", when: "D-14", ko: "공명(RESONANCE) 129.4 최종 승인", cond: { type: "tape", n: 1 },
      t: "설계국 수석 아린이 대기 신경망 중계기 5기 — 파일런 — 건설을 승인받았다. 129.4MHz 반송파로 집단의 악몽만 끊어내겠다는 계획이었다. 반대표는 2표였다." },
    { id: "tl_metro", when: "D-06", ko: "지하철 4호선의 마지막 방송", cond: { type: "tape", n: 2 },
      t: "도시 전역에 대피 방송이 흘렀다. '막차는 운행하지 않습니다. 승강장에 남아 계십시오.' 승강장마다 배급표가 붙었고, 아무도 그것이 마지막 날이라는 걸 알지 못했다." },
    { id: "tl_sync", when: "D-01", ko: "다섯 파일런 동기화", cond: { type: "shrine", n: 1 },
      t: "다섯 기가 129.4MHz로 동기화됐다. 첫 시험에서 참가자 3만 명의 악몽이 동시에 멎었다. 기록에는 '성공'이라고 적혔다. 다음 날, 모든 것이 하얗게 비었다." },
    { id: "tl_dday", when: "D-Day", ko: "백색 소거(White Wipe)", cond: { type: "always" },
      t: "파일런 과부하. 12초 동안 세계가 하얗게 비었다. 기억만 지우려던 반송파가 언어·지도·전력망·생태의 신경 패턴까지 역소거했다. 사람들은 이름을 잃고, 도시는 좌표를 잃었다." },
    { id: "tl_d1", when: "D+01", ko: "첫 아침 — 거울만 낯설지 않았다", cond: { type: "tower", n: 1 },
      t: "깨어난 사람들은 서로의 이름을 몰랐다. 그런데 손 씻는 법, 문 닫는 법, 아이를 부르는 습관은 남아 있었다. 습관만 남았다는 것이 가장 무서웠다." },
    { id: "tl_echo1", when: "+01년", ko: "잔향체(Echo-form) 첫 관측", cond: { type: "zone", n: 1 },
      t: "지워진 감정이 짐승과 기계 잔해에 들러붙기 시작했다. 쓰러지기 직전 사람 이름을 부르는 개체가 절반이 넘었다. 변이 생물이 아니라, 기억하지 못하는 것들이었다." },
    { id: "tl_shelter", when: "+02년", ko: "0호 피난소 봉쇄 — 셔터 너머 42명", cond: { type: "tape", n: 3 },
      t: "로안은 D-Day에 셔터를 내려 밖에 있던 42명을 가뒀다. 그 기록을 스스로 지우지 못한 그는, 피난소 사람들에게 '안전한 거짓 기억'을 나눠 주고 매일 아침 어제를 잊는 생활을 시작했다." },
    { id: "tl_steel", when: "+03년", ko: "고철 연맹 결성", cond: { type: "factory", n: 1 },
      t: "폐공단의 정비사들이 모여 '기억보다 나사와 전력'을 내걸었다. 베른이 첫 용광로를 다시 켰다. 연료는 중계기에서 뜯어낸 코어였다. 그날 밤 공단 사람 전부가 같은 꿈을 꿨다." },
    { id: "tl_silence", when: "+05년", ko: "주파수 수도회(침묵 교단) 창립", cond: { type: "town", n: 2 },
      t: "'모든 아픔을 다시 연결하면 인류는 자멸한다.' 신호를 영원히 끄는 것이 자비라 믿는 무전원들이 모였다. 열아홉의 미루가 입교해 '스파이'라는 이름을 받았다. 대상은 0호 피난소." },
    { id: "tl_tower", when: "+06년", ko: "붉은 탑 — 다섯 조각의 아린", cond: { type: "tower", n: 2 },
      t: "아린은 D-Day에 중계기 안에서 의식을 다섯 조각으로 쪼개 저장했다. 1번에 기억, 2번에 소리, 3번에 슬픔, 4번에 이름, 5번에 사랑. 죽지 않았지만, 온전히 만날 수는 없게 됐다." },
    { id: "tl_relay", when: "+08년", ko: "미루, 0호 무전실에 착임", cond: { type: "town", n: 1 },
      t: "미루는 신호를 끄려는 스파이로 피난소에 들어왔지만, 로안의 지도에서 찢긴 페이지들을 발견하고 기록하기 시작했다. 그녀의 무전기는 129.4MHz를 계속 추적했다." },
    { id: "tl_now", when: "+12년", ko: "4번 회선 수신자, 깨어나다", cond: { type: "stage", n: 1 },
      t: "D-Day 마지막 순간, 4번 회선 수신기를 끌어안고 있던 무명의 수리공이 깨어났다. 유일하게 소거를 덜 맞은 사람. 주파수 129.4가 처음으로 그를 불렀다." }
  ];

  // ---- four factions ---------------------------------------------------------
  const FACTIONS = [
    {
      id: "shelter", ko: "0호 피난소", sub: "관리자 로안", creed: "잊어야 산다.", col: "#4fe0a8",
      desc: "피난소 사람들에게는 매일 아침이 첫 아침이다. 안전한 거짓 기억으로 폭동을 막았고, 그 대가로 아무도 자라지 않는다.",
      secret: "로안은 D-Day에 셔터를 내려 42명을 밖에 가둔 기록만은 지우지 못했다. 그가 매일 지키는 것은 피난소가 아니라, 그날의 문이다."
    },
    {
      id: "steel", ko: "고철 연맹", sub: "정비사 베른", creed: "기억보다 나사와 전력.", col: "#e08a4a",
      desc: "폐공단과 시장을 기반으로 중계기를 뜯어 에너지원으로 쓴다. 생존에는 실리적이지만, 감정이 마른 인간들이 하나둘 기계로 바뀐다.",
      secret: "베른은 아내의 얼굴을 잊었다. 이름은 기억나는데 얼굴이 떠오르지 않는다. 그래서 그는 망치를 멈추지 않는다 — 멈추면 정말 없어질 것 같아서."
    },
    {
      id: "silence", ko: "침묵 교단", sub: "주파수 수도회 · 무전원 미루의 과거 소속", creed: "모든 아픔을 다시 연결하면 인류는 자멸한다.", col: "#8fb0ff",
      desc: "129.4를 영원히 끄는 것이 자비라고 믿는다. 무전원들은 종지기의 서약 아래 각 거점에 스파이를 심었다.",
      secret: "미루는 교단이 보낸 스파이였다. 그러나 주인공과 걸으며, 끄는 것만이 자비가 아니라는 것을 배우고 흔들린다."
    },
    {
      id: "tower", ko: "붉은 탑 연구단", sub: "아린의 유언 기록", creed: "고통을 지우면 사랑도 같이 날아간다.", col: "#ff6a8a",
      desc: "균열 최전선의 붉은 탑에 남은 연구 기록을 지키는 사람들. 아린의 의식이 다섯 파일런에 쪼개져 저장되어 있다는 사실을 안다.",
      secret: "아린은 죽지 않았다. 다섯 기 중계기에 나뉘어 살아 있으며, 모든 테이프가 모이면 129.4MHz에서 하나의 목소리로 다시 말을 건다."
    }
  ];

  // ---- people (portrait art reused from assets/*.webp) -----------------------
  const PEOPLE = [
    {
      id: "hero", ko: "4번 회선 수신자", role: "무명의 수리공 · 나", art: "assets/portrait-hero.webp",
      unlock: { type: "always" },
      desc: "D-Day 마지막 순간 4번 회선 수신기를 끌어안고 있던 수리공. 유일하게 소거를 덜 맞아 12년 만에 깨어났다. 중계기를 쥘 수 있는 유일한 손.",
      secret: "그가 수신기를 끌어안은 것은 우연이 아니다. 설계국이 '마지막 수신자'로 남겨 둔 예비 회선이 바로 그였다.", secretCond: { type: "tape", n: 8 }
    },
    {
      id: "roan", ko: "관리자 로안", role: "0호 피난소 관리자", art: "assets/portrait-roan.webp",
      unlock: { type: "stage", n: 1 },
      desc: "피난소를 12년간 닫아 온 사람. 온화한 말투 뒤에 '잊어야 산다'는 철학을 지키고 있다.",
      secret: "D-Day, 셔터 너머 42명의 이름을 직접 불렀고 문을 닫았다. 그 기억만은 스스로 지우지 못한 죄책의 사람.", secretCond: { type: "truth", c: "roan" }
    },
    {
      id: "miru", ko: "무전공학자 미루", role: "0호 피난소 무전실 · 전 침묵 교단 스파이", art: "assets/portrait-miru.webp",
      unlock: { type: "stage", n: 1 },
      desc: "129.4MHz를 추적하는 젊은 무전원. 지도에 찢긴 페이지를 발견하고, 지우지 않고 적기 시작했다.",
      secret: "열아홉에 침묵 교단에 입교해 '신호를 끄는 스파이'로 파견됐다. 주인공과 걸으며 끄는 것만이 자비가 아니라는 것을 알게 됐다.", secretCond: { type: "truth", c: "miru" }
    },
    {
      id: "vern", ko: "정비사 베른", role: "고철 연맹 정비대장", art: "assets/portrait-vern.webp",
      unlock: { type: "stage", n: 3 },
      desc: "녹슨 잔해로 검을 두드리는 정비사. 중계기를 뜯어 전력으로 쓰자고 주장한다.",
      secret: "아내의 얼굴을 잊었고, 이름만 기억한다. 망치를 멈추면 그 사람이 정말 없어질 것 같아서 12년째 두드리고 있다.", secretCond: { type: "truth", c: "vern" }
    },
    {
      id: "arin", ko: "아린", role: "전 설계국 수석 · 붉은 탑 연구단의 유언", art: "assets/portrait-arin.webp",
      unlock: { type: "stage", n: 3 },
      desc: "중계기망을 설계하고, 그 설계도를 찢어 여섯 조각으로 묻은 사람. '아린의 잔향'이라는 이름으로 목소리만 남아 있다.",
      secret: "D-Day에 중계기 안에 갇혀 의식을 다섯 조각으로 쪼개 저장했다. 죽은 게 아니라 다섯 기 중계기에 나뉘어 존재한다. 고통을 지우면 사랑도 날아간다는 것을 그날 배웠다.", secretCond: { type: "truth", c: "arin" }
    },
    {
      id: "bas", ko: "행상 바스", role: "거점 행상", art: "assets/portrait-trader.webp",
      unlock: { type: "stage", n: 1 },
      desc: "모든 거점을 도는 행상. 이름을 팔지 않는다는 원칙 하나로 12년을 버텼다.",
      secret: "장부에 매일 '이름 0'이라고 적는다. 이름을 팔면 오늘 밤은 살 수 있어도, 밤마다 대가를 치러야 한다는 것을 누구보다 잘 안다.", secretCond: { type: "tape", n: 5 }
    }
  ];

  // ---- recovered tapes (16) --------------------------------------------------
  // src: bunker | tower | factory | town | boss | dispatch   truth: roan|miru|vern|arin
  const TAPES = [
    {
      id: "t01", tag: "[D-14 · 설계국 회의록]", ko: "공명 129.4 최종 승인", who: "설계국장", src: "bunker", hint: "오염 벙커에서 회수",
      text: "안건 제7호, 대기 신경망 중계기 '공명' 129.4MHz 운용안 — 가결. 반대 2표. 아린 수석 연구관의 발언: '기억을 지우는 것이 아닙니다. 악몽의 반송파만 끊는 겁니다.' 그녀는 그날 밤 화면 앞에서 세 번이나 같은 문장을 지웠다."
    },
    {
      id: "t02", tag: "[D-06 · 지하철 4호선 방송]", ko: "오늘의 마지막 열차는 떠나지 않습니다", who: "4호선 안내원", src: "bunker", hint: "오염 벙커에서 회수",
      text: "승객 여러분, 4호선 막차는 운행하지 않습니다. 승강장에 남아 계십시오. …잠시 후, 머릿속이 조용해질 겁니다. 소리가 사라지면, 오늘 날짜를 다시 한번 확인해 주십시오."
    },
    {
      id: "t03", tag: "[D-Day · 0호 피난소 셔터]", ko: "셔터 너머 42명", who: "로안", src: "bunker", truth: "roan", hint: "오염 벙커에서 회수",
      text: "문을 닫아라. 바깥에 사람이 남았다고? …명단은 42명이다. 내가 직접 불렀다. 셔터를 내려라. 내가 그 기억을 지우지 못하면, 이 방에서는 아무도 살아남지 못한다."
    },
    {
      id: "t04", tag: "[D+01 · 백색 소거 후 첫 아침]", ko: "어제라는 단어", who: "낯선 생존자", src: "tower", hint: "신호탑을 점령하면 회수",
      text: "눈을 떴는데 …내 침대가 어디였는지 모르겠어요. 저기 앉은 사람 이름도. 근데 손은 씻었어요. 습관은 남더군요. 무서운 건요, 습관만 남은 거예요."
    },
    {
      id: "t05", tag: "[+01년 · 잔향체 관측기록]", ko: "짐승이 아니라 잔향", who: "관측원", src: "tower", hint: "신호탑을 점령하면 회수",
      text: "오염체가 죽기 직전에 사람 이름을 불렀다. 열두 번 중 아홉 번은 그랬다. 우리는 이걸 변이 생물이라고 불러 왔지만 — 이름을 가진 것들은 짐승이 아니다. 지워진 감정이 뼈대에 남아 있는 것이다."
    },
    {
      id: "t06", tag: "[+02년 · 정수장 배급일지]", ko: "물 한 통에 이름 하나", who: "정수장 주임", src: "town", hint: "거점 무전기에 기록하면 회수",
      text: "깨끗한 물 한 통을 받으려면 자기 이름과 어제의 식사를 말해야 한다. 이름을 잊은 사람은 물을 반 통만 받는다. 오늘 시민 17명이 이름을 잊었다. 내일은 나일지도 모른다."
    },
    {
      id: "t07", tag: "[+03년 · 폐공단 용광로 연료]", ko: "파일런을 뜯다", who: "정비사", src: "factory", hint: "폐공장 보스를 처치하면 회수",
      text: "경계의 등불 하나를 해체했다. 빼낸 코어 4개로 용광로가 다시 돌아갔다. 베른은 '신이 준 석탄'이라며 웃었지만 — 그 밤, 공단 사람 전부가 같은 꿈을 꿨다. 있을 수 없는 이름을 부르는 꿈을."
    },
    {
      id: "t08", tag: "[+04년 · 고철 연맹 창립 연설]", ko: "기억보다 나사와 전력", who: "베른", src: "factory", truth: "vern", hint: "폐공장 보스를 처치하면 회수",
      text: "여러분, 나는 아내의 얼굴을 잊었다. 이름은 기억난다. 얼굴이 안 떠오른다. 그런데 이 망치를 쥐면 손이 기억한다. 그래서 우리는 기억을 신뢰하지 않는다. 나사와 전력을 신뢰한다. …아린, 미안하다. 이 말밖에는 안 나온다."
    },
    {
      id: "t09", tag: "[+05년 · 침묵 교단 입교 서약]", ko: "아픔을 다시 잇지 마라", who: "미루", src: "town", truth: "miru", hint: "거점 무전기에 기록하면 회수",
      text: "나는 미루. 열아홉. 수신기 앞에서 처음으로 사람의 목소리를 들었다. 종지기는 말했다. '그 목소리가 아픔이면, 다시 끄는 것이 자비다.' …그날 밤 나는 무전기를 껐다. 그리고 나는 스파이라는 이름을 받았다. 대상은 0호 피난소."
    },
    {
      id: "t10", tag: "[+06년 · 붉은 탑 마지막 기록]", ko: "다섯 조각의 아린", who: "아린", src: "tower", truth: "arin", hint: "신호탑을 점령하면 회수",
      text: "중계기 안에 갇히는 동안 나는 내 의식을 다섯 조각으로 쪼개 저장했다. 1번에 기억, 2번에 소리, 3번에 슬픔, 4번에 이름, 5번에 사랑. 그래서 나는 죽지 않았다. 있는 그대로는 만날 수 없을 뿐이다. 고통을 지우면, 사랑도 같이 날아간다는 걸 그날 배웠다."
    },
    {
      id: "t11", tag: "[+08년 · 신호탑 점검일지]", ko: "129.4는 아직 살아 있다", who: "무전원", src: "dispatch", hint: "탐사대 파견으로 회수",
      text: "신호탑 안테나를 돌리자 129.4MHz에서 여섯 박자의 잡음이 흘렀다. 하나. 둘. 셋. …마지막 박자에서 숨소리가 들렸다. 누군가가 아직, 그 회선을 붙잡고 있다."
    },
    {
      id: "t12", tag: "[+09년 · 행상 바스의 장부]", ko: "이름을 팔지 않는 이유", who: "행상 바스", src: "dispatch", hint: "탐사대 파견으로 회수",
      text: "오늘의 장부: 고철 40, 배터리 6, 캡 212, 이름 0. 누가 내게 '당신 이름은? 바스요?' 하고 물었다. 나는 웃었다. 이름을 판 값으로는 오늘 밤을 살 수 없어도, 이름을 잃은 대가는 밤마다 치러진다."
    },
    {
      id: "t13", tag: "[+10년 · 4번 회선 수신자 관찰기록]", ko: "끌어안고 있던 이름", who: "관리자 로안", src: "boss", hint: "지명수배 보스를 토벌하면 회수",
      text: "D-Day, 4번 회선 앞에 있던 수리공이 있었다. 셔터가 내려가기 직전, 그 청년이 마지막으로 수신기를 끌어안았다. 그래서 유일하게 소거를 덜 맞았다. 12년 만에 깨어난다면, 반드시 알아야 한다. — 네가 왜 이 세상의 유일한 미끼인지."
    },
    {
      id: "t14", tag: "[+11년 · 균열 생태 보고서]", ko: "잔향체는 죽지 않는다", who: "연구원", src: "boss", hint: "지명수배 보스를 토벌하면 회수",
      text: "백색 소거는 기억을 지운 게 아니라, 기억을 바깥으로 밀어냈다. 그래서 균열이 열릴 때마다 지워진 것들이 토해진다. 그들을 베는 것은 죽이는 게 아니다. 아무도 기억해 주지 않는 것을, 한 번 더 잊는 것이다."
    },
    {
      id: "t15", tag: "[+12년 · 129.4의 목소리]", ko: "그녀가 남긴 질문", who: "아린", src: "boss", hint: "지명수배 보스를 토벌하면 회수",
      text: "네가 이 테이프를 듣는다면, 다섯 파일런에 흩어져 있던 내가 다시 하나가 되어 가고 있다는 뜻이야. …내가 묻겠다. 기억을 돌려준 뒤, 사람들이 어떤 세상을 고를지 — 나는 끝까지 지켜볼 거야."
    },
    {
      id: "t16", tag: "[불명 · 마지막 방송]", ko: "모두에게 선택할 권리를", who: "4번 회선", src: "boss", hint: "지명수배 보스를 토벌하면 회수",
      text: "이 방송을 듣는 게 마지막이 되지 않기를 바란다. 주파수는 끄거나, 끊거나, 열거나, — 나눠 줄 수 있다. 아무도 다른 사람의 기억을 대신 결정하지 않게. 129.4MHz, 지금부터 우리가 선택한다."
    }
  ];

  // ---- named bounty bosses (6) ------------------------------------------------
  // cx/cy are target chunk coordinates (resolved at runtime to a walkable, non-town chunk).
  const BOSSES = [
    {
      id: "b1", ko: "녹슨 불도저 Mk.4", sub: "Z1 · 폐공단의 마지막 삽날", zone: 1, lvl: 8, cx: 5, cy: -1,
      elIdx: 4, rar: 2, style: "charge", scale: 2.5, hpMult: 1.15,
      pattern: "돌진 3연타 — 직선으로 밀고 들어와 3번 연속으로 덮친다.",
      lore: "D-Day 이전, 공사장에서 잔해를 치우던 자율 불도저. 지워진 조종사의 '집에 가고 싶다'는 감정이 들러붙어, 지금도 땅을 향해 집을 찾는다.",
      tape: "t13", rep: "steel", rewards: { coins: 320, core: 1, scrap: 12, batt: 3, gearRar: 3 }
    },
    {
      id: "b2", ko: "침수 기관장", sub: "Z2 · 녹조 속의 보일러", zone: 2, lvl: 15, cx: 12, cy: 2,
      elIdx: 1, rar: 2, style: "fan", scale: 2.5, hpMult: 1.15,
      pattern: "수압탄 부채꼴 — 5발의 고압 물살을 넓게 뿌린다.",
      lore: "폐공장 지하 보일러실의 기관장. 물에 잠긴 뒤로도 압력을 버텨 내려고, 지워진 기술자들의 이름을 계속 불러 댄다.",
      tape: "t14", rep: "steel", rewards: { coins: 520, core: 1, scrap: 18, batt: 5, gearRar: 3 }
    },
    {
      id: "b3", ko: "백색 방독면", sub: "Z3 · 얼굴 없는 대피 안내원", zone: 3, lvl: 23, cx: -21, cy: 4,
      elIdx: 5, rar: 3, style: "ambush", scale: 2.6, hpMult: 1.2,
      pattern: "은신 후 기습 — 사라졌다가 등 뒤에서 급습한다.",
      lore: "D-Day에 대피 방송을 끝까지 읽던 안내원의 잔향. 방독면 안은 하얗게 비어 있고, 목소리만 '승강장에 남아 계십시오'를 반복한다.",
      tape: "t15", rep: "silence", rewards: { coins: 820, core: 2, scrap: 26, batt: 8, gearRar: 3 }
    },
    {
      id: "b4", ko: "고압 송전수", sub: "Z4 · 얼어붙은 전력망의 수호자", zone: 4, lvl: 32, cx: 10, cy: -35,
      elIdx: 0, rar: 3, style: "storm", scale: 2.7, hpMult: 1.25,
      pattern: "번개 장판 — 사방으로 12발의 전류 탄을 방사한다.",
      lore: "동결 정전 구역의 송전탑에 들러붙은 잔향체. '불이 꺼지면 안 된다'는 집념만 남아, 지금도 전선을 끌어안고 있다.",
      tape: "t16", rep: "tower", rewards: { coins: 1250, core: 2, scrap: 36, batt: 12, gearRar: 4 }
    },
    {
      id: "b5", ko: "재의 사냥개 알파", sub: "Z5 · 방사능 무리의 우두머리", zone: 5, lvl: 41, cx: 51, cy: 3,
      elIdx: 2, rar: 4, style: "charge", scale: 2.8, hpMult: 1.3,
      pattern: "질주와 분열 — 빠르게 달려들어 연속으로 물어뜯는다.",
      lore: "사구 순찰초소의 사냥개들이 지워진 주인의 냄새를 쫓아 뭉친 무리. 알파의 목에 걸린 인식표에는 아직 이름이 새겨져 있다.",
      tape: null, rep: "tower", rewards: { coins: 1900, core: 3, scrap: 48, batt: 16, gearRar: 4 }
    },
    {
      id: "b6", ko: "공명체 129.4", sub: "Z6 · 다섯 조각의 그림자", zone: 6, lvl: 53, cx: 0, cy: 67,
      elIdx: 3, rar: 4, style: "resonance", scale: 3.0, hpMult: 1.35,
      pattern: "주파수 파동 — 전 방향 파동과 부채꼴 음파를 번갈아 쏜다.",
      lore: "다섯 파일런의 잡음이 한데 뭉쳐 만들어진 공명체. 아린의 목소리와 똑같은 소리로, 쓰러지기 직전 '문지기'라고 불렀다.",
      tape: null, rep: "silence", rewards: { coins: 2800, core: 4, scrap: 64, batt: 22, gearRar: 4 }
    }
  ];

  // ---- 0호 피난소 base facilities (5) -----------------------------------------
  const FACILITIES = [
    { id: "water", ko: "정수탑", ico: "el:water", col: "#4fc8e8", max: 8,
      desc: "최대 체력 +1 / Lv · 야외 자동 회복 강화", effect: "Lv.{n} → 최대 체력 +{n} · 자동 회복 {s}초" },
    { id: "generator", ko: "발전기", ico: "bolt", col: "#ffd84a", max: 8,
      desc: "동료 공격력 +5% / Lv · 치명타 +2% / Lv", effect: "Lv.{n} → 동료 공격 +{a}% · 치명 +{c}%" },
    { id: "antenna", ko: "무전 안테나", ico: "portal", col: "#8ff0c8", max: 8,
      desc: "드랍·구역 보상 +3% / Lv · 테이프 발견율 ↑", effect: "Lv.{n} → 드랍·보상 +{a}% · 테이프 +{t}%" },
    { id: "workshop", ko: "정비 공방", ico: "gear", col: "#c9cad2", max: 8,
      desc: "제작·강화 비용 -5% / Lv · 재주조 등급 보정", effect: "Lv.{n} → 비용 -{a}% · 재주조 +{b}" },
    { id: "pen", ko: "수용소", ico: "paw", col: "#ffb04a", max: 8,
      desc: "포획률 +4% / Lv · 파견 슬롯 +1 / 2Lv", effect: "Lv.{n} → 포획 +{a}% · 파견 슬롯 {s}" }
  ];

  // ---- companion dispatch missions (5) ---------------------------------------
  const MISSIONS = [
    { id: "search", ko: "폐허 수색", dur: 45, desc: "생존자 흔적을 더듬어 캡·고철 회수", rew: "캡 60~110 · 고철 3~6 · 테이프 35%", coins: [60, 110], scrap: [3, 6], batt: [0, 1], core: [0, 0], tapeChance: 0.35 },
    { id: "scrap", ko: "고철 회수", dur: 70, desc: "폐공단 잔해에서 고철·배터리 인양", rew: "고철 8~14 · 배터리 1~2", coins: [30, 60], scrap: [8, 14], batt: [1, 2], core: [0, 0], tapeChance: 0.15 },
    { id: "batt", ko: "배터리 인양", dur: 110, desc: "정전 구역의 예비 전지 회수", rew: "배터리 2~4 · 코어 0~1 · 고철 4~8", coins: [40, 80], scrap: [4, 8], batt: [2, 4], core: [0, 1], tapeChance: 0.25 },
    { id: "sample", ko: "오염 샘플", dur: 150, desc: "균열 지대의 시료와 희귀 알 확보", rew: "코어 1~2 · 희귀 알 1 · 배터리 2~4", coins: [60, 120], scrap: [4, 8], batt: [2, 4], core: [1, 2], eggRarMin: 1, tapeChance: 0.3 },
    { id: "egg", ko: "희귀 알 추적", dur: 180, desc: "전설의 흔적을 쫓아 희귀 알과 테이프 회수", rew: "희귀 알(영웅↑) 1 · 코어 2 · 테이프 확정", coins: [90, 160], scrap: [6, 12], batt: [3, 6], core: [2, 2], eggRarMin: 2, tapeChance: 1 }
  ];

  // ---- survival achievements (16) ---------------------------------------------
  const ACHIEVEMENTS = [
    { id: "a_dist200", ko: "백 걸음을 넘어 이백 걸음", desc: "원점에서 200m 돌파", cond: { type: "dist", n: 200 }, rw: { coins: 120, batt: 2 } },
    { id: "a_dist500", ko: "오백 걸음의 지도", desc: "원점에서 500m 돌파", cond: { type: "dist", n: 500 }, rw: { coins: 260, core: 1 } },
    { id: "a_dist1000", ko: "천 걸음 너머", desc: "원점에서 1000m 돌파", cond: { type: "dist", n: 1000 }, rw: { coins: 520, core: 2 } },
    { id: "a_town1", ko: "첫 번째 불빛", desc: "거점 1곳 발견", cond: { type: "town", n: 1 }, rw: { coins: 80, scrap: 6 } },
    { id: "a_town5", ko: "다섯 개의 거점", desc: "거점 5곳 발견", cond: { type: "town", n: 5 }, rw: { coins: 300, batt: 4 } },
    { id: "a_catch10", ko: "열 마리의 잔향", desc: "친구 10마리 포획", cond: { type: "catch", n: 10 }, rw: { coins: 200, orbs: 5 } },
    { id: "a_fuse1", ko: "겹쳐진 기억", desc: "친구 합체 1회", cond: { type: "fuse", n: 1 }, rw: { coins: 150, batt: 2 } },
    { id: "a_nboss1", ko: "지명수배 첫 토벌", desc: "지명수배 보스 1종 토벌", cond: { type: "nboss", n: 1 }, rw: { coins: 400, core: 1 } },
    { id: "a_nboss3", ko: "수배자 셋", desc: "지명수배 보스 3종 토벌", cond: { type: "nboss", n: 3 }, rw: { coins: 900, core: 3 } },
    { id: "a_base1", ko: "불이 켜진 피난소", desc: "기지 시설 1회 업그레이드", cond: { type: "base", n: 1 }, rw: { coins: 150, batt: 2 } },
    { id: "a_base5", ko: "다시 돌아가는 피난소", desc: "기지 시설 합계 Lv.5", cond: { type: "base", n: 5 }, rw: { coins: 450, core: 2 } },
    { id: "a_tape5", ko: "다섯 개의 목소리", desc: "회수 테이프 5개", cond: { type: "tape", n: 5 }, rw: { coins: 250, batt: 3 } },
    { id: "a_tape12", ko: "열두 개의 증언", desc: "회수 테이프 12개", cond: { type: "tape", n: 12 }, rw: { coins: 800, core: 3 } },
    { id: "a_dispatch3", ko: "돌아오는 탐사대", desc: "동료 파견 완료 3회", cond: { type: "dispatch", n: 3 }, rw: { coins: 220, scrap: 10 } },
    { id: "a_enh3", ko: "두드려 벼린 장비", desc: "장비 강화 3회", cond: { type: "enh", n: 3 }, rw: { coins: 240, batt: 4 } },
    { id: "a_ending", ko: "주파수의 문지기", desc: "엔딩 1회 달성", cond: { type: "ending", n: 1 }, rw: { coins: 1000, core: 5 } }
  ];

  // ---- environment events (3) — 어느 것도 화면을 어둡게 하지 않는다 -------------------
  const ENV_EVENTS = [
    { id: "acid", ko: "산성비", col: "#8fe07a", ico: "water", desc: "산성 빗줄기 — 야외 보상 ×1.5" },
    { id: "storm", ko: "방사능 폭풍", col: "#ffb04a", ico: "fire", desc: "라임빛 먼지 폭풍 — 야외 보상 ×1.5" },
    { id: "emp", ko: "EMP 간섭", col: "#8fb0ff", ico: "star", desc: "주파수 폭주 — 야외 보상 ×1.5" }
  ];

  window.EVSTORY = {
    CAST: CAST, SCRIPTS: SCRIPTS, ENDINGS: ENDINGS, ECHOES: ECHOES, NPC: NPC,
    VILLAGER_LINES: VILLAGER_LINES, townTalk: townTalk, flavorLine: flavorLine, townRadiolines: townRadiolines,
    LORE: {
      TIMELINE: TIMELINE, FACTIONS: FACTIONS, PEOPLE: PEOPLE, TAPES: TAPES, BOSSES: BOSSES,
      FACILITIES: FACILITIES, MISSIONS: MISSIONS, ACHIEVEMENTS: ACHIEVEMENTS, ENV_EVENTS: ENV_EVENTS
    }
  };
})();
