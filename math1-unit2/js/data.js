/* ==========================================================================
   여덟 번째 문 · EP02 — 정수와 유리수
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   세계관 정본: docs/world-bible.md v3.1 · docs/episodes/ep02-market-of-signs.md
   ========================================================================== */

const GAME = {
  meta: {
    title: "여덟 번째 문",
    titleEn: "THE EIGHTH DOOR",
    episode: "EP02",
    subtitle: "중학교 1학년 수학 · 2단원",
    unit: "정수와 유리수",
    tagline: "빚이 무게가 되는 시장.",
    version: "3.1",
    password: "DOOR2-0",
  },

  characters: {
    chaewon: { name: "윤채원", role: "두 번째 문지기 · 장부 수선공", img: "./assets/characters/chaewon.jpg", bust: "./assets/characters/chaewon-bust.png" },
    yuna:    { name: "윤유나", role: "채원의 동생 · 기록 없는 아이", img: "./assets/characters/yuna.jpg", bust: "./assets/characters/yuna-bust.png", bustScale: 0.62, bustFade: true },
    taesik:  { name: "윤태식", role: "채원의 스승 · 가장 오래된 장부의 관리인", img: "./assets/characters/taesik.jpg", bust: "./assets/characters/taesik-bust.png", bustScale: 0.7, bustFade: true },
    dohyeon: { name: "최도현", role: "채원의 선배 · 열쇠를 찾는 사람들", img: "./assets/characters/dohyeon.jpg", bust: "./assets/characters/dohyeon-bust.png" },
    taeo:    { name: "강태오", role: "네 번째 문지기 · 항해사", img: "./assets/characters/taeo.jpg", bust: "./assets/characters/taeo-bust.png" },
    soyul:   { name: "한소율", role: "첫 번째 문지기 · 탐정", img: "./assets/characters/soyul.jpg", bust: "./assets/characters/soyul-bust.png" },
  },

  /* 손에 쥐는 물건들 — 구역에서 찾아 소지품에 넣고, 장면에 직접 쓴다 */
  items: {
    signCoin:   { name: "부호 동전",   short: "동전",  icon: "◉", desc: "앞면에 +, 뒷면에 −, 가장자리에 작은 저울이 새겨진 동전. 시장의 나침반 홈에 맞을 것 같다." },
    inkBundle:  { name: "잉크 꾸러미", short: "잉크",  icon: "◍", desc: "태오가 던져 준 붉은 병 둘, 푸른 병 둘. 그릇에 부으면 부호가 드러난다." },
    spareRope:  { name: "여분의 로프", short: "로프",  icon: "⌇", desc: "한 칸이 1씩 새겨진 짧은 로프. 0에서 얼마나 떨어졌는지 재거나, 높이 걸린 줄을 끌어내리는 데 쓴다." },
  },

  intro: {
    beats: [
      { kicker: "04:04 · 새벽중학교 2층 계단참", line: "첫 번째 문을 나온 지 4분. 계단참 바닥에서 시장 동전이 굴러와 멈췄다." },
      { kicker: "04:05 · 문틀", line: "동전이 멈춘 자리에, 어제까지 없던 문이 섰다. 문틀에는 +와 −가 새겨져 있다." },
      { kicker: "04:06 · 문 너머", line: "문을 밀자 물 냄새가 났다. 문 너머는 물 위에 선 밤 시장이었다." },
      { kicker: "04:07 · 장부", line: "장부를 팔에 끼고 선 여자가 있었다. 첫 장의 빚 180이, +180으로 뒤집혀 있었다." },
      { kicker: "04:08 · 윤유나", line: "그 옆에서 여덟 살쯤 된 아이가 물었다. ‘언니, 나 몇 살이야?’" },
    ],
  },

  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 부호의 시장",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 04:04", name: "0의 다리", topic: "정수 · 부호 · 수직선" },
      rooms: [
        /* ─────────────────────────── R1 · 0의 다리 ─────────────────────────── */
        {
          id: "s1r1", no: "01", name: "0의 다리", nameEn: "THE BRIDGE OF ZERO",
          topic: "정수의 덧셈 · 0의 항등원", clock: "04:04", bg: "./assets/img/room-bridge.jpg",
          enter: [
            { who: "narr", text: "(문 안으로 들어서자, 뒤에서 벽이 덮인다. 손으로 밀어 보지만 유리처럼 미끄럽다.)" },
            { who: "you", text: "문이 없어졌어. 진짜로." },
            { who: "narr", text: "(발밑은 나무판자다. 아래로 바닷물이 흐르고, 판자마다 수가 하나씩 새겨져 있다.)" },
            { who: "you", text: "여기가 어디지." },
            { who: "chaewon", text: "부호의 시장이야. 밤에만 열리는, 빚이 무게가 되는 곳." },
            { who: "narr", text: "(난간 너머로 여자가 걸어온다. 두꺼운 장부를 팔에 끼고, 소매 끝이 잉크로 얼룩져 있다.)" },
            { who: "chaewon", text: "판자 젖어 있어. 거기 서 있어." },
            { who: "chaewon", text: "나는 윤채원. 이 시장 장부를 고치는 사람이고, 이 문의 문지기야." },
            { who: "you", text: "저는 문 밖에서 왔어요. 학교 2층 계단참 문을 지나서." },
            { who: "chaewon", text: "알아. 그 문은 밖에서 온 사람만 통과시켜. 나는 못 나가." },
            { who: "you", text: "왜요?" },
            { who: "chaewon", text: "장부에 내 몸이 담보로 적혀 있어. −19. 빚을 정리하기 전엔 시장이 나를 안 보내." },
            { who: "you", text: "그래서 제가 뭘 해야 하죠?" },
            { who: "chaewon", text: "부호를 되돌려야 해. 3년 전 그 밤에 장부의 부호가 뒤집혔어." },
            { who: "chaewon", text: "아버지가 진 빚 180이 +180으로 적혔고, 그날부터 이 시장 값이 전부 거꾸로야." },
            { who: "you", text: "3년 전에 무슨 일이 있었는데요." },
            { who: "chaewon", text: "여덟 번째 문이 열린 밤이야. 문이 열리면 시장 기록이 한 번 뒤집혀. 유나 기록도 그때 지워졌어." },
            { who: "narr", text: "(채원 뒤에서 여덟 살쯤 된 여자아이가 고개를 내민다. 손에 초를 들고 있다.)" },
            { who: "yuna", text: "언니, 나도 갈래." },
            { who: "chaewon", text: "유나는 여기 있어. 물 차가워." },
            { who: "you", text: "…기록이 지워졌다고요?" },
            { who: "chaewon", text: "장부엔 유나가 0이라고 적혀 있어. 오늘 새벽 4시에 여덟이 됐는데도." },
            { who: "chaewon", text: "그걸 여덟으로 적으려고 3년을 기다렸어. 오늘 밤 안에 적어야 해." },
            { who: "chaewon", text: "그런데 이 시장의 문은 큰 저울 위에 있어. 두 접시 합이 0이 되면 열려. 나가려면 거기까지 가야 해." },
            { who: "you", text: "거기까지 가면 되나요?" },
            { who: "chaewon", text: "자물쇠가 여섯 개야. 순서대로 풀어야 다음으로 넘어가." },
            { who: "chaewon", text: "0의 다리, 조수 시장, 절댓값 부두, 잉크 상점, 가격표 골목, 그리고 큰 저울. 마지막 저울이 여섯 번째야." },
            { who: "you", text: "시간은 얼마나 있어요?" },
            { who: "chaewon", text: "새벽 5시 10분에 조수가 돌아와. 그때 시장이 닫히고, 문도 같이 닫혀." },
            { who: "chaewon", text: "닫히면 다음 새벽까지 여기야. 나는 상관없지만, 너는 아니지." },
            { who: "chaewon", text: "첫 번째는 이 다리야. 판자는 여섯 장, 그중 네 장만 밟아. 다 밟으면 물에 빠져." },
            { who: "chaewon", text: "지금 값은 −7이야. 밟은 수가 차례로 더해져. 정확히 0에 서면 다리가 이어져." },
            { who: "you", text: "알겠어요. 순서대로, 0부터." },
            { who: "chaewon", text: "그래. 판자에 적힌 수만 보지 말고, 왜 0이어야 하는지도 봐." },
          ],
          hotspots: [
            {
              id: "planks", x: 50, y: 58, label: "판자 여섯 장", icon: "▤",
              lines: [
                { who: "narr", text: "판자 여섯 장. +3, −3, 0, +4, 0, +4가 하나씩 새겨져 있다." },
                { who: "narr", text: "밟은 수는 지금 값에 더해진다. 한 장을 밟을 때마다 다리가 한 번 가라앉고, 네 번을 넘으면 남은 판자가 물에 잠긴다." },
                { who: "chaewon", text: "지금 값은 −7이야. 네 장을 밟아 정확히 0에 서. 0이 이 다리의 잠금이야." },
                { who: "you", text: "왜 0이에요?" },
                { who: "chaewon", text: "0은 아무것도 더하지 않아. 값이 0이어야 판자가 이어져. 조금이라도 남으면 다리가 버티지 못해." },
              ],
              found: "판자 여섯 장 — 네 장을 밟아 −7에서 0으로. 0에서만 다리가 이어진다.",
            },
            {
              id: "lantern", x: 20, y: 34, label: "난간의 등", icon: "◍",
              lines: [
                { who: "narr", text: "난간마다 등이 하나씩 걸려 있다. 불꽃이 한쪽으로 눕는다. 바람이 아니라, 물이 끌어당기는 것처럼." },
                { who: "chaewon", text: "여기선 방향이 값이야. +는 오른쪽, −는 왼쪽. 외우지 않아도 보여." },
                { who: "narr", text: "등불이 전부 −쪽, 왼쪽으로 눕는다." },
              ],
              found: "등불이 −쪽으로 눕는다. 이 시장에서 부호는 방향이다.",
            },
            {
              id: "reflection", x: 74, y: 74, label: "물에 비친 0", icon: "◎",
              lines: [
                { who: "narr", text: "수면 아래로 0이 비친다. 파도가 쳐도 0은 흔들리지 않는다." },
                { who: "yuna", text: "0은 아무것도 아니야?" },
                { who: "chaewon", text: "아니. 0은 시작이야. 0이 없으면 1도 없어. 장부도, 값도, 다 0 다음에 와." },
              ],
              found: "물에 비친 0 — 파도가 쳐도 흔들리지 않는다.",
            },
            {
              id: "ledger", x: 86, y: 42, label: "뒤집힌 장부", icon: "▣",
              lines: [
                { who: "narr", text: "장부 첫 장. 붉은 잉크로 +180. 그 위에 누군가 굵게 덧그렸다. ‘빚은 +가 아니야.’" },
                { who: "chaewon", text: "내가 고친 거야. 고치면 유나 나이가 0으로 돌아가서, 아직 끝을 못 냈어." },
                { who: "you", text: "고치면 왜 나이가 0이 돼요?" },
                { who: "chaewon", text: "부호를 고치는 순간 장부가 한 번 닫혀. 닫힌 장부엔 아무것도 못 써. 그래서 마지막 줄까지 한 번에 가야 해." },
              ],
              found: "뒤집힌 장부 — 빚 180이 +180으로 적혀 있다. 채원이 덧그려 고치던 중이다.",
            },
            {
              id: "coin", x: 34, y: 82, label: "계단의 동전", icon: "◉",
              lines: [
                { who: "narr", text: "계단에 동전 하나가 떨어져 있다. 앞면에 +, 뒷면에 −. 가장자리에 작은 저울이 새겨져 있다." },
                { who: "you", text: "이거, 학교 문틀에서 굴러간 동전이에요." },
                { who: "chaewon", text: "그 동전이 이 문을 열었어. 주워. 시장의 나침반은 그 동전으로 움직여." },
                { who: "narr", text: "(동전을 집자 손바닥에서 무게가 느껴진다. 생각보다 묵직하다.)" },
                { who: "chaewon", text: "잘 챙겨. 다음 구역 조수 시장에 나침반이 있어. 동전을 넣어야 배의 값이 보여." },
              ],
              found: "부호 동전 — 앞면 +, 뒷면 −. 조수 시장 나침반에 끼운다.",
              give: "signCoin",
            },
          ],
          gate: {
            clues: ["planks", "lantern"],
            nudge: [
              { who: "chaewon", text: "판자부터 봐. 무슨 수가 적혀 있는지 모르고 밟으면 물에 빠져." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "planks",
            title: "0의 다리",
            sub: "THE BRIDGE OF ZERO",
            icon: "▤",
            lead: "지금 값은 −7입니다. 판자를 네 장 밟아 값을 정확히 0으로 만드세요. 판자에 적힌 수가 차례로 더해지고, 한 번 밟은 판자는 물에 잠깁니다.",
            start: -7,
            target: 0,
            need: 4,
            planks: [
              { id: "A", value: 3 },
              { id: "B", value: -3 },
              { id: "C", value: 0 },
              { id: "D", value: 4 },
              { id: "E", value: 0 },
              { id: "F", value: 4 },
            ],
            short: { who: "chaewon", text: "0은 맞았어. 그런데 다리는 네 장을 받아. 남은 판자도 밟아 봐. 0은 값을 안 바꿔." },
            over: { who: "chaewon", text: "네 장이야. 더 밟으면 판자가 가라앉아." },
            wrong: { who: "chaewon", text: "0이 아니야. −7에서 출발한 걸 잊지 마. 지금 값부터 다시 봐." },
            solveLines: [
              { who: "chaewon", text: "0. 다리가 이어졌어. 첫 번째 자물쇠야." },
              { who: "yuna", text: "0을 두 번 밟았는데, 하나도 안 움직였어." },
              { who: "chaewon", text: "0은 아무것도 더하지 않아. 대신 아무것도 지우지도 않아." },
              { who: "narr", text: "(마지막 판자가 물 위로 떠오르고, 다리 끝의 벽이 열린다.)" },
            ],
            explanation: `
              <h4>0을 더해도 값은 그대로</h4>
              <p>정수의 덧셈은 <b>방향이 있는 이동</b>입니다. +는 오른쪽, −는 왼쪽으로 옮겨 가는 것입니다.</p>
              <p>−7에서 0이 되려면 모두 <b>+7</b>만큼 움직여야 합니다. 판자 여섯 장 중에서 +3과 +4를 고르면
              +7이 되는데, 네 장을 밟아야 하므로 남은 두 장은 반드시 <b>0</b>이어야 합니다.</p>
              <p>(−7) + (+3) + 0 + (+4) + 0 = 0. 0을 더해도 값은 변하지 않습니다. 0은 덧셈에서
              <b>아무것도 바꾸지 않는 수</b>입니다.</p>
              <p class="answer-line">정답 — −7 → +3 → 0 → +4 → 0 = 0</p>`,
          },
          hints: [
            "판자를 밟으면 그 수가 더해져요. −7에서 출발해 0이 되려면, 모두 +7만큼 움직여야 해요.",
            "+3과 +4를 밟으면 −7+7=0이에요. 그런데 네 장을 밟아야 하죠. 남은 두 장은 무엇이어야 할까요?",
            "A(+3) → C(0) → D(+4) → E(0). 0을 밟아도 값은 그대로예요.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── R2 · 조수 시장 ─────────────────────────── */
        {
          id: "s1r2", no: "02", name: "조수 시장", nameEn: "THE TIDE MARKET",
          topic: "정수의 덧셈 · 뺄셈", clock: "04:16", bg: "./assets/img/room-market.jpg",
          enter: [
            { who: "narr", text: "(다리 끝에 시장이 있다. 좌판은 전부 덮여 있고, 물이 타일 위로 오르내린다.)" },
            { who: "chaewon", text: "조수 시장이야. 물이 밀면 +, 빠지면 −. 타일을 밟으면 그만큼 배가 움직여." },
            { who: "you", text: "배를 타고 가야 해요?" },
            { who: "chaewon", text: "절댓값 부두까지 물길이 하나뿐이야. 배는 지금 −7에 있어." },
            { who: "chaewon", text: "타일 다섯 장을 밟아 +5까지 올려. 5에 닿아야 물길 잠금이 풀려." },
            { who: "narr", text: "(하늘에서 작은 배가 내려앉는다. 뱃머리의 나침반이 힘없이 돌고 있다.)" },
            { who: "taeo", text: "채원! 잉크 가져왔어. 3분 늦었네." },
            { who: "chaewon", text: "3분이면 이자 붙어야지." },
            { who: "taeo", text: "다음에. 근데 너, 아직도 장부 고치러 다니는 거야?" },
            { who: "chaewon", text: "응. 오늘이 유나 생일이야." },
            { who: "taeo", text: "빚을 갚으면 장부가 닫혀. 닫힌 장부엔 아무것도 못 써. 유나 나이도 0에서 굳어." },
            { who: "chaewon", text: "알아. 그래서 아직 안 갚았어." },
            { who: "taeo", text: "그럼 오늘은 뭐가 달라?" },
            { who: "chaewon", text: "갚는 게 아니라 고치는 거야. 나이를 여덟으로 적고, 그다음에 닫아." },
            { who: "taeo", text: "…그게 되면 좋겠네. 잉크는 여기 둘게. 값은 다음에 받을게." },
            { who: "narr", text: "(배가 다시 떠오른다. 나침반 바늘이 4와 12를 오가다 사라진다.)" },
            { who: "you", text: "저 사람도 여기 갇힌 거예요?" },
            { who: "chaewon", text: "아니. 태오는 자기 문이 있어. 나만 담보로 묶여 있어." },
            { who: "chaewon", text: "자, 배부터. −7에서 +5까지, 타일 다섯 장. 한 장도 건너뛰면 안 돼." },
          ],
          hotspots: [
            {
              id: "tiles", x: 50, y: 62, label: "조수 타일", icon: "▥",
              lines: [
                { who: "narr", text: "물 위에 타일 아홉 장이 떠 있다. 밟으면 그 수만큼 배가 옮겨 간다." },
                { who: "narr", text: "+4, −2, +6, −1, +5, 그리고 물밑에 가라앉은 +2, −3, +1, +7." },
                { who: "chaewon", text: "다섯 장이야. 물길 잠금이 다섯 장으로 맞춰져 있어. 네 장이면 모자라고, 여섯 장이면 지나쳐." },
                { who: "chaewon", text: "한 번에 5가 아니라, 오르내리면서 5가 돼." },
              ],
              found: "조수 타일 아홉 장 — 다섯 장을 밟아 −7에서 +5로.",
            },
            {
              id: "boat", x: 26, y: 50, label: "물에 뜬 배", icon: "◈",
              need: "signCoin",
              needLines: [
                { who: "narr", text: "빈 배가 수직선 위에 떠 있다. 뱃머리에 동전 모양 홈이 파여 있고, 나침반 바늘이 힘없이 돌고 있다." },
                { who: "chaewon", text: "나침반에 동전을 넣어야 배의 값이 보여. 0의 다리에서 주운 그 동전." },
              ],
              lines: [
                { who: "narr", text: "(동전을 홈에 끼우자 나침반이 멈춘다. 배 밑으로 −10부터 +10까지 눈금이 드러난다.)" },
                { who: "chaewon", text: "바늘이 가리키는 자리가 지금 값이야. −7. 여기서 다섯 장을 밟아 +5까지." },
              ],
              found: "수직선 위의 배 — 출발 −7, 도착 +5.",
            },
            {
              id: "pack", x: 74, y: 44, label: "떨어진 잉크 꾸러미", icon: "▣",
              lines: [
                { who: "narr", text: "태오가 던진 꾸러미. 붉은 병 둘, 푸른 병 둘. 깨지지 않았다." },
                { who: "taeo", text: "(하늘에서) 3분 늦은 값은, 다음에 받아 줄게!" },
                { who: "chaewon", text: "주워. 잉크 상점 그릇에 이 병을 부어야 부호 규칙을 확인할 수 있어." },
              ],
              found: "잉크 꾸러미 — 붉은 병 둘, 푸른 병 둘. 잉크 상점 그릇에 쓴다.",
              give: "inkBundle",
            },
            {
              id: "gauge", x: 88, y: 30, label: "수위 표시", icon: "▤",
              lines: [
                { who: "narr", text: "기둥에 수위 눈금이 새겨져 있다. 0의 눈금만 유난히 닳아 있다." },
                { who: "chaewon", text: "누가 0을 오래 만지작거린 자국이야. 이 시장에서 0은 자주 쓰여." },
              ],
              found: "수위 눈금 — 0만 닳아 있다.",
            },
            {
              id: "stall", x: 14, y: 70, label: "닫힌 좌판", icon: "◫",
              lines: [
                { who: "narr", text: "좌판은 전부 덮여 있다. 새벽이라 손님이 없고, 값도 없다." },
                { who: "chaewon", text: "장부가 뒤집히면 값을 매기는 일도 뒤집혀. 사는 사람이 빚을 지고, 파는 사람이 갚아." },
              ],
              found: "닫힌 좌판 — 뒤집힌 장부에서는 사는 사람이 빚을 진다.",
            },
          ],
          gate: {
            clues: ["tiles", "boat"],
            nudge: [
              { who: "chaewon", text: "타일이랑 배를 먼저 봐. 어디서 출발하는지도 모르잖아." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "tide",
            title: "조수 시장",
            sub: "THE TIDE MARKET",
            icon: "◈",
            lead: "지금 배는 −7에 있습니다. 타일 아홉 장 중 다섯 장을 골라 밟아 배를 정확히 +5에 닿게 하세요. 밟은 수가 차례로 더해지고, 한 번 밟은 타일은 다시 쓸 수 없습니다.",
            start: -7,
            target: 5,
            need: 5,
            tiles: [
              { value: 4 }, { value: -2 }, { value: 6 }, { value: -1 }, { value: 5 },
              { value: 2 }, { value: -3 }, { value: 1 }, { value: 7 },
            ],
            short: { who: "chaewon", text: "5는 맞았어. 그런데 물길 잠금은 다섯 장이야. 남은 장도 세어 봐." },
            over: { who: "chaewon", text: "다섯 장이야. 더 밟으면 물길을 지나쳐." },
            wrong: { who: "chaewon", text: "5가 아니야. 밟은 수를 한 장씩 다시 더해 봐." },
            solveLines: [
              { who: "chaewon", text: "5. 물길 잠금이 풀렸어. 두 번째 자물쇠야." },
              { who: "narr", text: "(수면에 +5가 비치고, 물길이 열린다.)" },
            ],
            explanation: `
              <h4>정수의 덧셈은 방향이 있는 이동</h4>
              <p>밀물(+)은 오른쪽으로, 썰물(−)은 왼쪽으로 배를 옮깁니다. 밟은 수를 차례로 더하면
              최종 위치가 나옵니다.</p>
              <p>한 가지 길 — (−7) + (+4) = −3 → +(−2) = −5 → +(+6) = +1 → +(−1) = 0 → +(+5) = <b>+5</b>.
              밟은 수의 합은 4 − 2 + 6 − 1 + 5 = <b>12</b>이고, −7 + 12 = +5입니다.</p>
              <p>중간에 0을 지나도 괜찮습니다. 덧셈은 순서를 바꾸어도 결과가 같으므로,
              합이 +12가 되게 다섯 장을 고르면 어느 순서든 +5에 닿습니다.</p>
              <p class="answer-line">정답 — 예: +4 → −2 → +6 → −1 → +5 = +5</p>`,
          },
          hints: [
            "밀물은 +, 썰물은 −에요. 밟은 수를 차례로 더해 −7에서 +5까지 가야 해요.",
            "다섯 장의 합이 +12가 되어야 해요. −7+12=+5니까요. 밀물 타일 세 장이 썰물보다 커야 해요.",
            "한 가지 길: +4 → −2 → +6 → −1 → +5. 합은 12, 도착은 +5에요.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── R3 · 절댓값 부두 ─────────────────────────── */
        {
          id: "s1r3", no: "03", name: "절댓값 부두", nameEn: "THE ABSOLUTE PIER",
          topic: "절댓값 · 0에서의 거리", clock: "04:28", bg: "./assets/img/room-dock.jpg",
          enter: [
            { who: "narr", text: "(부두. 배 한 척이 −8에 매여 있는데, 로프가 짧아 부두까지 닿지 않는다.)" },
            { who: "chaewon", text: "로프 길이는 0에서 배까지의 거리야. 방향은 빼고." },
            { who: "you", text: "거리요? 마이너스는 어떻게 하고요?" },
            { who: "chaewon", text: "거리엔 마이너스가 없어. 0에서 8칸 떨어져 있으면 길이는 8이야." },
            { who: "narr", text: "(회색 코트 남자가 부두로 걸어온다. 목에 낡은 장부 접시가 걸려 있다.)" },
            { who: "dohyeon", text: "채원. 그 장부 나 줘." },
            { who: "chaewon", text: "선배. 왜요." },
            { who: "dohyeon", text: "장부 한 줄이 다음 문 열쇠야. 열쇠를 찾는 사람들이 3년째 찾고 있어." },
            { who: "chaewon", text: "그 줄을 뜯으면 이 시장이 무너져요. 유나 기록도 같이." },
            { who: "dohyeon", text: "알아. 그래도 문 하나 열려고 세계 하나를 거는 거야. 나는 여동생을 문에서 잃었어." },
            { who: "chaewon", text: "유나는 기록이 없어요. 그건 잃은 거예요, 아닌 거예요?" },
            { who: "narr", text: "(도현이 대답하지 못한다. 장부 접시를 만지작거리다 돌아선다.)" },
            { who: "you", text: "저 사람, 계속 따라올 것 같은데요." },
            { who: "chaewon", text: "쫓아오면 장부부터 챙겨. 지금은 로프가 급해." },
            { who: "chaewon", text: "0에서 배까지 몇 칸인지 세면 돼. 부호는 세지 마." },
          ],
          hotspots: [
            {
              id: "rope", x: 44, y: 66, label: "여분의 로프", icon: "◉",
              lines: [
                { who: "narr", text: "난간에 짧은 로프가 코일 채로 걸려 있다. 눈금이 있다. 0에서 배까지, 한 칸이 1씩." },
                { who: "narr", text: "부호는 없다. 방향이 아니라 길이를 재는 줄이다." },
                { who: "chaewon", text: "길이에는 마이너스가 없어. 0에서 얼마나 멀었는지, 그것만 남아." },
                { who: "chaewon", text: "이 로프 챙겨. 길이도 재고, 높이 걸린 줄도 끌어내릴 수 있어." },
              ],
              found: "로프 눈금 — 0에서 배까지의 거리. 부호는 세지 않는다.",
              give: "spareRope",
            },
            {
              id: "boat8", x: 18, y: 52, label: "−8의 배", icon: "◈",
              lines: [
                { who: "narr", text: "배는 −8에 매어 있다. 물이 배를 왼쪽으로 끈다." },
                { who: "chaewon", text: "0에서 몇 칸 떨어졌어? 마이너스는 잊어." },
              ],
              found: "−8에 매인 배 — 0에서 왼쪽으로 8칸.",
            },
            {
              id: "refzero", x: 60, y: 76, label: "물에 비친 0", icon: "◎",
              lines: [
                { who: "narr", text: "물에 비친 0이 흔들린다. 0을 중심으로 왼쪽과 오른쪽이 똑같이 접혀 있다." },
                { who: "chaewon", text: "방향은 잊어도 크기는 남아. 0에서 같은 거리면 길이도 같아." },
              ],
              found: "0을 중심으로 접힌 수면 — 양쪽 거리가 같다.",
            },
            {
              id: "tray", x: 78, y: 40, label: "장부 접시", icon: "▣",
              lines: [
                { who: "narr", text: "도현의 목에 걸린 작은 접시. 0이 새겨져 있다. 접시는 늘 수평이다." },
                { who: "dohyeon", text: "그 접시, 원래 하나였어. 여동생 것이랑 한 쌍." },
                { who: "chaewon", text: "선배는 그 접시로 값을 재. 잃어버린 것까지 값으로 재려고." },
              ],
              found: "장부 접시 — 0이 새겨져 있다. 여동생 것과 한 쌍.",
            },
            {
              id: "yuna-candle", x: 30, y: 84, label: "유나의 초", icon: "◍",
              lines: [
                { who: "narr", text: "부두 난간에 초 한 자루가 놓여 있다. 아직 불이 없다." },
                { who: "yuna", text: "언니가 켜 주기로 했어. 오늘." },
              ],
              found: "유나의 초 — 오늘 켜기로 했다.",
            },
          ],
          gate: {
            clues: ["rope", "boat8"],
            nudge: [
              { who: "chaewon", text: "로프부터. 배가 어디에 매여 있는지 봐야 길이를 잴 수 있어." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "multi",
            title: "절댓값 부두",
            sub: "THE ABSOLUTE PIER",
            icon: "◉",
            lead: "로프를 묶으려면 세 가지를 차례로 확인해야 합니다. ① 배는 −8에 매여 있을 때 0에서 몇 칸 떨어져 있는가 ② −8과 +8 중 0에서 더 먼 쪽 ③ −3과 −7 중 0에서 더 가까운 쪽.",
            steps: [
              {
                type: "fields",
                lead: "배는 −8에 매여 있습니다. 0에서 배까지의 거리는 몇 칸인가요? 방향(부호)은 세지 않습니다.",
                fields: [
                  { key: "abs", label: "0에서 −8까지의 거리 (칸)", answer: 8, width: 3,
                    traps: {
                      "-8": { who: "chaewon", text: "거리에는 부호가 없어. −8은 방향까지 말한 값이고, 거리는 8이야." },
                      "16": { who: "chaewon", text: "16은 −8과 +8 사이의 거리야. 로프는 0에서 배까지, 한쪽만 재." },
                      "7": { who: "chaewon", text: "0에서 −1이 첫 칸이야. −8까지 세면 8칸." },
                    } },
                ],
              },
              {
                type: "choice",
                lead: "−8과 +8, 0에서 더 먼 쪽은?",
                prompt: "0에서 더 먼 쪽은?",
                options: [
                  { text: "−8", who: "chaewon", feedback: "부호는 방향이야. 거리는 같아. 0에서 8칸, 양쪽 모두." },
                  { text: "+8", who: "chaewon", feedback: "부호는 방향이야. 거리는 같아. 0에서 8칸, 양쪽 모두." },
                  { text: "같다", ok: true },
                ],
              },
              {
                type: "choice",
                lead: "−3과 −7 중 0에서 가까운 쪽은?",
                prompt: "0에서 더 가까운 쪽은?",
                options: [
                  { text: "−3", ok: true },
                  { text: "−7", who: "chaewon", feedback: "0에서 먼 쪽을 골랐어. 가까운 쪽이야. |−3|=3, |−7|=7." },
                  { text: "같다", who: "chaewon", feedback: "3과 7은 달라. 눈금을 세어 봐." },
                ],
              },
            ],
            wrong: { who: "chaewon", text: "방향과 거리를 섞지 마. 거리는 0에서 몇 칸인지만 봐." },
            solveLines: [
              { who: "chaewon", text: "8칸. 로프가 딱 맞아. 세 번째 자물쇠야." },
              { who: "narr", text: "(로프가 팽팽하게 당겨지고, 배가 부두에 붙는다.)" },
              { who: "yuna", text: "언니, 부호는 어디 갔어?" },
              { who: "chaewon", text: "길이 잴 때는 안 써. 0에서 얼마나 멀었는지만 봐." },
            ],
            explanation: `
              <h4>절댓값은 0에서의 거리</h4>
              <p>절댓값 |a|는 수직선에서 <b>0과 a 사이의 거리</b>입니다. 거리는 음수가 될 수 없으므로
              절댓값은 언제나 0 이상입니다.</p>
              <p>|−8| = <b>8</b>, |+8| = <b>8</b>. 부호가 달라도 0에서 같은 거리에 있으면 절댓값이 같습니다.</p>
              <p>|−3| = 3, |−7| = 7이므로 0에서 가까운 쪽은 <b>−3</b>입니다. 절댓값이 작다고 수가 작은 것은
              아니라는 점은 2단계에서 다시 다룹니다.</p>
              <p class="answer-line">정답 — |−8| = 8 · −8과 +8은 0에서 같은 거리 · 0에서 가까운 쪽 −3</p>`,
          },
          hints: [
            "절댓값은 0에서 그 수까지의 거리예요. 방향(부호)은 세지 않아요.",
            "−8은 0에서 왼쪽으로 8칸이에요. 거리는 8. +8도 0에서 오른쪽으로 8칸이라 거리가 같아요.",
            "|−8|=8, −8과 +8은 0에서 같은 거리, −3과 −7 중 가까운 쪽은 −3이에요.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── R4 · 잉크 상점 ─────────────────────────── */
        {
          id: "s1r4", no: "04", name: "잉크 상점", nameEn: "THE INK SHOP",
          topic: "부호의 곱셈 · 나눗셈", clock: "04:40", bg: "./assets/img/room-ink.jpg",
          enter: [
            { who: "narr", text: "(골목 안쪽 가게. 천장까지 잉크 병이 꽂혀 있고, 가운데에 놋쇠 그릇이 있다.)" },
            { who: "chaewon", text: "잉크 상점이야. 장부의 부호를 지우는 잉크를 여기서 만들어." },
            { who: "chaewon", text: "붉은 잉크는 +, 푸른 잉크는 −. 두 병을 부으면 결과 색이 정해져." },
            { who: "you", text: "색이 부호예요?" },
            { who: "chaewon", text: "응. 같은 색끼리면 붉게 남고, 다른 색끼리면 푸르게 남아." },
            { who: "yuna", text: "언니, 이거 왜 섞어?" },
            { who: "chaewon", text: "장부 첫 장의 +180을 지우려면 부호 규칙부터 맞춰야 해. 주문서 네 장이 그 검산이야." },
            { who: "you", text: "네 장을 맞히면요?" },
            { who: "chaewon", text: "상점 안쪽 문이 열려. 이 상점이 네 번째 자물쇠야." },
            { who: "narr", text: "(그릇 바닥에 묻은 잉크가 스르륵 지워진다.)" },
          ],
          hotspots: [
            {
              id: "reds", x: 82, y: 26, label: "붉은 잉크", icon: "◐",
              lines: [
                { who: "narr", text: "붉은 병. 뚜껑에 +가 새겨져 있다. 병을 흔들면 소리가 밝다." },
                { who: "chaewon", text: "붉은 건 플러스. 빌려준 것, 남은 것, 받을 것." },
              ],
              found: "붉은 잉크 = +",
            },
            {
              id: "blues", x: 16, y: 24, label: "푸른 잉크", icon: "◑",
              lines: [
                { who: "narr", text: "푸른 병. 뚜껑에 −가 새겨져 있다. 병이 무겁다." },
                { who: "chaewon", text: "푸른 건 마이너스. 빚진 것, 빠진 것, 잃은 것." },
              ],
              found: "푸른 잉크 = −",
            },
            {
              id: "basin", x: 50, y: 62, label: "놋쇠 그릇", icon: "◉",
              need: "inkBundle",
              needLines: [
                { who: "narr", text: "커다란 놋쇠 그릇. 바닥이 매끈해서 아무것도 남지 않는다." },
                { who: "chaewon", text: "여기엔 먼저 잉크를 부어야 해. 조수 시장에서 태오가 던져 준 꾸러미, 아직 갖고 있지?" },
              ],
              lines: [
                { who: "narr", text: "(꾸러미를 풀어 붉은 병과 푸른 병을 그릇에 부어 본다. 섞인 잉크가 곧바로 투명해진다.)" },
                { who: "chaewon", text: "봤지? 같은 색끼리는 붉게, 다른 색끼리는 푸르게 남아. 섞은 뒤에는 흔적만 남고 값은 사라져." },
                { who: "chaewon", text: "이제 주문서 네 장을 그 방식으로 풀면 돼." },
              ],
              found: "놋쇠 그릇 — 같은 색은 붉게, 다른 색은 푸르게 남는다.",
            },
            {
              id: "orders", x: 60, y: 84, label: "주문서", icon: "▤",
              lines: [
                { who: "narr", text: "주문서 네 장. 식과 답이 한 칸씩 비어 있다." },
                { who: "narr", text: "(+2)×(+4) · (+3)×(−4) · (−2)×(+3) · (−12)÷(+3)" },
                { who: "chaewon", text: "색은 부호, 수는 크기야. 따로 계산해." },
              ],
              found: "주문서 네 장 — (+2)×(+4) · (+3)×(−4) · (−2)×(+3) · (−12)÷(+3)",
            },
            {
              id: "yuna-hand", x: 34, y: 84, label: "유나의 손", icon: "◍",
              lines: [
                { who: "narr", text: "유나가 그릇 가장자리에 손을 얹는다. 손끝이 잉크로 푸르다." },
                { who: "yuna", text: "언니, 나도 값이 있어?" },
                { who: "chaewon", text: "있어. 내가 아직 못 매기고 있을 뿐이야." },
              ],
              found: "유나의 푸른 손끝 — 아직 값이 매겨지지 않은 손.",
            },
          ],
          gate: {
            clues: ["reds", "blues", "orders", "basin"],
            nudge: [
              { who: "chaewon", text: "병부터 봐. 무슨 색이 무슨 부호인지 모르면 섞어도 몰라. 그다음 그릇에 부어 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "ink",
            title: "부호 잉크 믹서",
            sub: "THE SIGN INK MIXER",
            icon: "◐",
            lead: "주문서 네 장의 식을 차례로 계산하세요. 같은 색(부호)끼리 곱하거나 나누면 붉게(+), 다른 색끼리는 푸르게(−) 남습니다. 병을 눌러 붓고, 결과의 부호와 크기를 고르세요.",
            orders: [
              {
                expr: "(+2) × (+4)", op: "×",
                factors: [{ sign: "+", mag: 2 }, { sign: "+", mag: 4 }],
                sign: "+", mag: 8, unit: "수",
                signTraps: {
                  "-": { who: "chaewon", text: "같은 색끼리는 붉게 남아. 다른 색끼리일 때만 푸르지." },
                },
                magTraps: {
                  "6": { who: "chaewon", text: "2와 4를 더했어. 곱하는 거야. 2×4." },
                  "2": { who: "chaewon", text: "크기는 병에 적힌 2와 4를 곱해서 구해. 2×4=8이야." },
                },
              },
              {
                expr: "(+3) × (−4)", op: "×",
                factors: [{ sign: "+", mag: 3 }, { sign: "−", mag: 4 }],
                sign: "-", mag: 12, unit: "수",
                signTraps: {
                  "+": { who: "chaewon", text: "다른 부호끼리는 플러스가 아니야. 붉은 병과 푸른 병을 섞으면, 푸르게 남아." },
                },
                magTraps: {
                  "1": { who: "chaewon", text: "1은 3과 4의 차이야. 곱하는 거니까 3×4." },
                  "7": { who: "chaewon", text: "7은 3과 4를 더한 값이야. 곱셈이야." },
                },
              },
              {
                expr: "(−2) × (+3)", op: "×",
                factors: [{ sign: "−", mag: 2 }, { sign: "+", mag: 3 }],
                sign: "-", mag: 6, unit: "수",
                signTraps: {
                  "+": { who: "chaewon", text: "다른 부호끼리는 결과가 −야. 빚을 세 번 더 지면 남는 게 아니지." },
                },
                magTraps: {
                  "5": { who: "chaewon", text: "5는 2+3이야. 곱하면 6." },
                  "-6": { who: "chaewon", text: "수 칸에는 크기만 적어. 부호는 색으로 골랐잖아." },
                },
              },
              {
                expr: "(−12) ÷ (+3)", op: "÷",
                factors: [{ sign: "−", mag: 12 }, { sign: "+", mag: 3 }],
                sign: "-", mag: 4, unit: "수",
                signTraps: {
                  "+": { who: "chaewon", text: "나눗셈도 부호의 규칙은 같아. 다른 부호면 −." },
                },
                magTraps: {
                  "36": { who: "chaewon", text: "36은 12×3이야. 여긴 나눗셈. 12를 3으로 나눠." },
                  "15": { who: "chaewon", text: "15는 12+3이야. 나누기는 12÷3." },
                  "9": { who: "chaewon", text: "9는 12−3이야. 12를 3으로 나눠." },
                },
              },
            ],
            wrong: { who: "chaewon", text: "색과 수를 따로 봐. 색은 부호, 수는 크기야." },
            solveLines: [
              { who: "chaewon", text: "네 장 다 맞았어. 같은 색은 붉게, 다른 색은 푸르게." },
              { who: "narr", text: "(그릇의 잉크가 투명해지고, 상점 안쪽 문이 열린다. 네 번째 자물쇠가 풀린다.)" },
              { who: "yuna", text: "언니, 투명해졌어." },
              { who: "chaewon", text: "0이 된 거야. 색이 사라진 게 아니라, +와 −가 서로 지운 거야." },
            ],
            explanation: `
              <h4>부호의 곱셈과 나눗셈</h4>
              <p>곱셈과 나눗셈은 <b>부호를 먼저</b> 정하고, 크기는 절댓값끼리 계산합니다.</p>
              <p>· 같은 부호끼리 → <b>+</b> : (+2)×(+4) = +8, (−2)×(−5) = +10<br>
              · 다른 부호끼리 → <b>−</b> : (+3)×(−4) = −12, (−2)×(+3) = −6<br>
              · 나눗셈도 같습니다 : (−12)÷(+3) = −4, (−18)÷(−6) = +3</p>
              <p>(−2)×(+3)은 2와 3을 곱해 6, 부호가 다르므로 −6입니다.
              ‘빚을 두 번 탕감하면 남는다’처럼, 음수를 음수로 곱하면 양수가 됩니다.</p>
              <p class="answer-line">정답 — +8 · −12 · −6 · −4</p>`,
          },
          hints: [
            "부호는 색으로 정해져요. 같은 색끼리는 붉게(+), 다른 색끼리는 푸르게(−) 남아요.",
            "크기는 두 수를 곱해서 구해요. 색과 수를 따로 생각하면 쉬워요.",
            "(+2)×(+4)=+8, (+3)×(−4)=−12, (−2)×(+3)=−6, (−12)÷(+3)=−4예요.",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── R5 · 가격표 골목 ─────────────────────────── */
        {
          id: "s1r5", no: "05", name: "가격표 골목", nameEn: "THE PRICE TAG ALLEY",
          topic: "유리수의 크기 비교", clock: "04:52", bg: "./assets/img/room-price.jpg",
          enter: [
            { who: "narr", text: "(골목. 실에 매달린 가격표가 바람에 부딪힌다. 표에는 수만 적혀 있고 값은 없다.)" },
            { who: "chaewon", text: "시장이 값을 되찾으려면 가격표가 작은 수부터 걸려 있어야 해. 순서가 틀리면 큰 저울이 안 서." },
            { who: "yuna", text: "언니, −1/3이 −1/2보다 작아?" },
            { who: "chaewon", text: "아니. 0에서 먼 쪽이 작아. −1/2이 더 작아." },
            { who: "yuna", text: "분모는 2가 더 작은데." },
            { who: "chaewon", text: "분모는 조각 수야. 크기는 0에서 얼마나 떨어졌는지로 봐." },
            { who: "you", text: "소수로 바꿔 보면 되겠네요. −0.5, −0.33." },
            { who: "chaewon", text: "그게 제일 빨라. 여섯 장을 작은 것부터 왼쪽 고리에 걸어." },
            { who: "chaewon", text: "다 걸면 큰 저울로 가는 길이 열려. 다섯 번째 자물쇠야." },
          ],
          hotspots: [
            {
              id: "tags", x: 50, y: 40, label: "가격표 줄", icon: "▤",
              need: "spareRope",
              needLines: [
                { who: "narr", text: "가격표 여섯 장이 높이 매달려 있다. 바람에 돌아가서 숫자가 잘 보이지 않는다." },
                { who: "chaewon", text: "줄이 높아. 절댓값 부두에서 챙긴 로프로 끌어내리자." },
              ],
              lines: [
                { who: "narr", text: "(로프를 걸어 줄을 끌어내리자 가격표가 눈높이로 내려온다.)" },
                { who: "narr", text: "가격표 여섯 장. −3/2, −1/2, −1/3, 0, +1/4, +0.7." },
                { who: "narr", text: "표마다 매다는 고리가 있다. 작은 수일수록 왼쪽 고리에 건다." },
              ],
              found: "가격표 여섯 장 — 작은 수부터 왼쪽 고리에 건다.",
            },
            {
              id: "flipped", x: 78, y: 62, label: "뒤집힌 표", icon: "◫",
              lines: [
                { who: "narr", text: "한 장이 뒤집혀 있다. 뒷면에 누군가 계산해 둔 흔적." },
                { who: "narr", text: "−1/2 = −0.5, −1/3 = −0.333…, −3/2 = −1.5" },
                { who: "chaewon", text: "분수는 소수로 바꾸면 순서가 보여. 분모가 아니라 0에서의 거리야." },
              ],
              found: "뒤집힌 표 — −1/2 = −0.5, −1/3 ≈ −0.333.",
            },
            {
              id: "yuna-candle5", x: 26, y: 78, label: "유나의 초", icon: "◍",
              lines: [
                { who: "narr", text: "초는 아직 꺼져 있다. 골목의 바람이 초를 왼쪽으로 민다." },
                { who: "yuna", text: "언니, 나 몇 살이야?" },
                { who: "chaewon", text: "여덟. 장부에는 0이라고 적혀 있지만." },
              ],
              found: "유나의 초 — 아직 꺼져 있다.",
            },
            {
              id: "scaleSound", x: 60, y: 84, label: "저울 소리", icon: "◉",
              lines: [
                { who: "narr", text: "골목 끝에서 놋쇠가 부딪는 소리. 큰 저울이 기다리고 있다." },
                { who: "chaewon", text: "저게 마지막이야. 저울이 수평이 되면 장부의 부호가 돌아와." },
              ],
              found: "골목 끝의 큰 저울 — 여섯 번째 자물쇠.",
            },
            {
              id: "priceZero", x: 40, y: 66, label: "0의 가격표", icon: "◎",
              lines: [
                { who: "narr", text: "0이 적힌 표. 다른 표와 달리 고리가 하나뿐이다." },
                { who: "chaewon", text: "0은 어느 쪽에도 안 붙어. 음수와 양수 사이에, 딱 하나." },
              ],
              found: "0의 가격표 — 어느 쪽에도 붙지 않는다.",
            },
          ],
          gate: {
            clues: ["tags", "flipped"],
            nudge: [
              { who: "chaewon", text: "표부터 봐. 뒤집힌 표도 있고. 순서는 그다음이야." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "sort",
            title: "가격표 걸기",
            sub: "HANG THE PRICE TAGS",
            icon: "▤",
            lead: "가격표 여섯 장(−3/2, −1/2, −1/3, 0, +1/4, +0.7)을 작은 수부터 차례로 거세요. 여섯 장을 모두 걸면 검산합니다. 음수는 0에서 멀수록 작습니다.",
            cards: [
              { id: "a", label: "−3/2", value: -1.5, note: "−1.5" },
              { id: "b", label: "−1/2", value: -0.5, note: "−0.5" },
              { id: "c", label: "−1/3", value: -0.3333, note: "≈−0.333" },
              { id: "d", label: "0", value: 0, note: "0" },
              { id: "e", label: "+1/4", value: 0.25, note: "+0.25" },
              { id: "f", label: "+0.7", value: 0.7, note: "+0.7" },
            ],
            wrong: { who: "chaewon", text: "순서가 하나 틀렸어. 음수는 0에서 멀수록 작아. 소수로 바꿔서 다시 봐." },
            wrongPairs: {
              "c-b": { who: "yuna", text: "분모 말고, 0에서 얼마나 떨어진지 봐요. −1/3은 −0.33, −1/2은 −0.5예요. −1/2이 더 작아요." },
              "b-c": { who: "yuna", text: "분모가 아니라, 0에서 얼마나 먼지예요. −1/2은 −0.5, −1/3은 −0.333…이에요." },
              "d-a": { who: "chaewon", text: "음수는 0보다 작아. −1.5는 0보다 왼쪽에 있어." },
              "e-f": { who: "chaewon", text: "+1/4은 0.25, +0.7은 0.7. 0.25가 더 작아." },
            },
            solveLines: [
              { who: "chaewon", text: "−1.5, −0.5, −0.33, 0, 0.25, 0.7. 순서 맞아. 다섯 번째 자물쇠야." },
              { who: "yuna", text: "그럼 −1/2이 제일 작은 거야?" },
              { who: "chaewon", text: "아니, −3/2이 제일 작아. 0에서 1.5칸 떨어져 있으니까." },
              { who: "narr", text: "(가격표가 왼쪽부터 차례로 걸리고, 큰 저울로 가는 길이 열린다.)" },
            ],
            explanation: `
              <h4>유리수의 크기 비교</h4>
              <p>수를 수직선에 놓았을 때 <b>오른쪽에 있는 수가 더 큽니다</b>.</p>
              <p>음수는 0보다 왼쪽에 있고, <b>0에서 멀수록 더 작습니다</b>.
              −3/2 = −1.5, −1/2 = −0.5, −1/3 = −0.333…이므로 −1.5 &lt; −0.5 &lt; −0.333… &lt; 0 &lt; 0.25 &lt; 0.7.</p>
              <p>분수는 분모를 비교하는 것이 아니라, 소수로 바꾸거나 통분해서 크기를 비교합니다.
              분모가 큰 −1/3이 −1/2보다 <b>크다</b>는 점이 함정입니다.</p>
              <p class="answer-line">정답 — −3/2 &lt; −1/2 &lt; −1/3 &lt; 0 &lt; +1/4 &lt; +0.7</p>`,
          },
          hints: [
            "수직선을 떠올려 보세요. 오른쪽에 있을수록 큰 수예요. 음수는 0의 왼쪽에 있어요.",
            "음수는 0에서 멀수록 작아요. −3/2=−1.5, −1/2=−0.5, −1/3≈−0.333이에요.",
            "작은 순서: −3/2 → −1/2 → −1/3 → 0 → +1/4 → +0.7",
          ],
          next: "s1r6",
        },

        /* ─────────────────────────── R6 · 큰 저울 ─────────────────────────── */
        {
          id: "s1r6", no: "06", name: "큰 저울", nameEn: "THE GREAT BALANCE",
          topic: "반수 · 합이 0", clock: "05:04", bg: "./assets/img/room-scale.jpg",
          enter: [
            { who: "narr", text: "(시장 한복판. 커다란 저울이 물 위에 서 있고, −쪽 물이 빠져나가고 있다.)" },
            { who: "chaewon", text: "저울 위가 이 시장의 문이야. 두 접시 합이 0이 되면 열려." },
            { who: "chaewon", text: "−쪽엔 내가 설게. 내 몸이 담보로 −19야." },
            { who: "you", text: "사람이 접시에 올라가도 돼요?" },
            { who: "chaewon", text: "여기선 돼. 무게가 숫자로 적히니까." },
            { who: "yuna", text: "언니, 무거워?" },
            { who: "chaewon", text: "조금. 금방 끝나." },
            { who: "chaewon", text: "네가 +쪽에 추를 올려 줘. +쪽 합이 19가 되면 저울이 서." },
            { who: "narr", text: "(바닥에 추 여덟 개가 흩어져 있다. +9, −4, +3, −7, +1, −2, −6, +6.)" },
            { who: "chaewon", text: "모두 올릴 필요 없어. 19가 되는 조합만 골라." },
            { who: "you", text: "저울이 서면 문이 열려요?" },
            { who: "chaewon", text: "부호는 돌아와. 그런데 그 순간 장부가 한 번 닫혀. 닫히면 안에 아무것도 못 써." },
            { who: "you", text: "그럼 유나 나이는요?" },
            { who: "chaewon", text: "아직 0이야. …오늘은 일단 저울부터 세우자." },
            { who: "you", text: "알겠어요." },
          ],
          hotspots: [
            {
              id: "weights", x: 50, y: 82, label: "추 여덟 개", icon: "◈",
              lines: [
                { who: "narr", text: "+9, −4, +3, −7, +1, −2, −6, +6. 여덟 개를 다 합치면 0이 된다." },
                { who: "narr", text: "추를 하나 올리면 저울이 그만큼 기운다. 다 올리지 않아도 된다." },
                { who: "chaewon", text: "+쪽이 −19를 이겨야 해. 합이 19가 되면 저울이 수평이 돼." },
              ],
              found: "추 여덟 개 — +쪽 합을 19로.",
            },
            {
              id: "minusSea", x: 14, y: 62, label: "−쪽 바다", icon: "◫",
              lines: [
                { who: "narr", text: "−쪽 바다가 마르고 있다. 물이 빠진 자리마다 빚의 숫자가 새겨져 있다." },
                { who: "narr", text: "180, 180, 180… 전부 같은 수다." },
                { who: "chaewon", text: "3년 동안 같은 자리만 파였어. 내가 갚으려던 빚." },
              ],
              found: "−쪽 바다가 마른다. 바닥엔 180만.",
            },
            {
              id: "plusSea", x: 84, y: 62, label: "+쪽 바다", icon: "◫",
              lines: [
                { who: "narr", text: "+쪽 물이 넘친다. 넘친 물이 등잔을 적신다." },
                { who: "chaewon", text: "+가 넘치면 시장 값이 전부 부풀어. 아무것도 살 수 없어." },
              ],
              found: "+쪽 바다가 넘친다 — 값이 부풀어 있다.",
            },
            {
              id: "ledger6", x: 60, y: 34, label: "펼쳐진 장부", icon: "▣",
              lines: [
                { who: "narr", text: "장부가 바람에 펼쳐진다. 첫 장 +180, 마지막 장은 빈 줄." },
                { who: "narr", text: "빈 줄 아래에 채원의 글씨가 아닌 −1이 아주 작게 적혀 있다." },
                { who: "chaewon", text: "이건 내 글씨가 아니야. 누가 마지막에 남긴 거야." },
              ],
              found: "장부 마지막 줄 — 채원의 글씨가 아닌 −1.",
            },
            {
              id: "candle6", x: 34, y: 88, label: "유나의 초", icon: "◍",
              lines: [
                { who: "narr", text: "유나가 초를 두 손으로 감싸고 있다. 불을 붙일 자리를 찾는 것처럼." },
                { who: "yuna", text: "저울이 서면, 켜도 돼?" },
                { who: "chaewon", text: "응. 저울이 서면, 켜자." },
              ],
              found: "유나의 초 — 저울이 서면 켠다.",
            },
          ],
          gate: {
            clues: ["weights"],
            nudge: [
              { who: "chaewon", text: "추부터 세 봐. 접시에 뭘 올릴지도 모르고 저울을 세우겠어." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "balance",
            title: "큰 저울",
            sub: "THE GREAT BALANCE",
            icon: "◈",
            lead: "−쪽 접시에는 채원이 서 있고, 그 무게는 −19로 적혀 있습니다. +쪽 접시에 추를 골라 올려 +쪽 합을 19로 만드세요. 모든 추를 올릴 필요는 없습니다.",
            weights: [
              { id: "A", value: 9 }, { id: "B", value: -4 }, { id: "C", value: 3 }, { id: "D", value: -7 },
              { id: "E", value: 1 }, { id: "F", value: -2 }, { id: "G", value: -6 }, { id: "H", value: 6 },
            ],
            fixedLabel: "채원",
            fixedValue: -19,
            target: 19,
            under: { who: "chaewon", text: "아직 모자라. +쪽이 −19를 이겨야 해. 합이 19가 되는 조합을 찾아." },
            over: { who: "chaewon", text: "이번엔 넘쳤어. +쪽이 19보다 커지면 저울이 반대로 기울어." },
            after: {
              prompt: "저울이 수평이다. 마지막 자물쇠에 넣을 수 — (−19)와 (+19)를 더한 값은?",
              fields: [
                { key: "sum", label: "(−19) + (+19)의 값 (수)", answer: 0, width: 3,
                  traps: {
                    "19": { who: "chaewon", text: "한쪽만 봤어. 두 접시를 합쳐야 해. 19와 −19." },
                    "38": { who: "chaewon", text: "38은 크기만 더한 값이야. 부호가 반대인 두 수를 더하면 0." },
                    "-38": { who: "chaewon", text: "부호를 두 번 붙였어. (−19)+(+19)." },
                  } },
              ],
            },
            solveLines: [
              { who: "chaewon", text: "19. 저울이 섰어." },
              { who: "narr", text: "(저울이 천천히 수평이 된다. −쪽 바다가 물러나고, 장부의 +180이 −180으로 돌아온다.)" },
              { who: "yuna", text: "언니, 이제 켜도 돼?" },
              { who: "chaewon", text: "응." },
              { who: "narr", text: "(유나가 초에 불을 붙인다. 작은 불빛이 두 접시를 비춘다.)" },
              { who: "soyul", tag: "잡힌 전파", text: "…첫 번째 문은 닫혔어. 두 번째 문은 시장에 있어. 규칙은 하나, 답보다 이유야." },
              { who: "you", text: "라디오에서 누가 말했어요." },
              { who: "chaewon", text: "나도 처음 듣는 목소리야. …근데 왜 반갑지." },
            ],
            explanation: `
              <h4>부호가 반대인 두 수의 합은 0</h4>
              <p>절댓값이 같고 부호가 반대인 두 수를 <b>서로 반수(반대수)</b>라고 합니다.</p>
              <p>(−19) + (+19) = <b>0</b>. +19는 −19를 정확히 상쇄합니다.
              추를 골라 +9 + 3 + 1 + 6 = <b>19</b>를 만들면, −19와 합쳐져 저울이 수평이 됩니다.</p>
              <p>음수와 양수를 더할 때는 <b>절댓값의 차이</b>를 구하고, 절댓값이 큰 쪽의 부호를 붙입니다.
              (−19 + 9 = −10, −10 + 3 = −7 … 처럼 하나씩 더해 확인할 수도 있습니다.)</p>
              <p class="answer-line">정답 — +9 +3 +1 +6 = 19 · (−19)+(+19) = 0</p>`,
          },
          hints: [
            "−쪽 접시에는 −19가 있어요. +쪽 접시도 19가 되면, 두 접시를 합쳐 0이 돼요.",
            "+쪽에 올릴 추를 골라 합이 19가 되게 해요. 모든 추를 올릴 필요는 없어요.",
            "+9 +3 +1 +6 = 19. 마지막 자물쇠의 답은 (−19)+(+19) = 0이에요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "장부가 0이 되다",
        bg: "./assets/img/ending.jpg",
        letterTitle: "채원의 장부",
        letter: [
          "빚 180. 오늘부로 0.",
          "",
          "부호는 돌아왔어. 이제 이 180은 빚으로 읽혀.",
          "이 줄을 지우면 빚이 없던 일이 돼. 그래서 지우지 않았어.",
          "대신 옆에 적었어. ‘갚음. 3년. 언니가 혼자.’",
          "",
          "유나야, 나이는 아직 못 적었어.",
          "저울을 세우는 순간 장부가 한 번 닫혀. 그때 0을 쓰면, 네가 없던 일이 돼.",
          "그래서 오늘은 여기까지야. 내일, 꼭 적을게.",
          "",
          "— 새벽 5시 4분, 채원",
        ],
        note: "장부 첫 장의 +180은 −180으로 돌아왔다. 그런데 맨 아래에 채원의 글씨가 아닌 −1이 남아 있고, 유나의 나이 칸은 아직 0이다. 장부가 닫힌 자리 아래에서 0번 창고가 열린다. 저울 접시 위에 놋쇠 원판 2가 떨어졌다. 장부에서 찢긴 쪽지에 이름 한 줄이 남아 있다. ‘미상.’",
        outro: "저울이 수평이 되자 −쪽 바다가 조용히 물러났다. 유나가 초를 켰다. 시장의 새벽이, 그 불빛보다 먼저 밝아졌다. …그런데 문은 아직 열리지 않았다. 마지막 줄이 비어 있었기 때문이다. 쪽지의 이름을 따라가면, 3층 서고의 문이 나온다.",
      },
      recap: [
        { title: "0의 항등원", body: "어떤 수에 0을 더해도 값은 그대로. (−7)+3+0+4+0 = 0." },
        { title: "부호는 방향", body: "정수의 덧셈은 방향이 있는 이동. +는 오른쪽, −는 왼쪽. −7+4−2+6−1+5 = 5." },
        { title: "절댓값", body: "|a|는 0에서 a까지의 거리. 거리에는 부호가 없다. |−8| = 8." },
        { title: "부호의 곱셈·나눗셈", body: "같은 부호끼리는 +, 다른 부호끼리는 −. 크기는 절댓값끼리 계산." },
        { title: "유리수 비교", body: "수직선에서 오른쪽이 크다. 음수는 0에서 멀수록 작다. −3/2 < −1/2 < −1/3 < 0." },
        { title: "반수", body: "절댓값이 같고 부호가 반대인 두 수의 합은 0. (−19)+(+19) = 0." },
      ],
    },

    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 0번 창고",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 05:06", name: "0번 창고", topic: "부호 함정 · 거듭제곱 · 0으로 나누기" },
      rooms: [
        /* ─────────────────────────── S2-R1 · 0번 창고 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "0번 창고", nameEn: "THE ZERO WAREHOUSE",
          topic: "거듭제곱의 부호 · 음수 대소 · 0으로 나누기", clock: "05:06", bg: "./assets/img/room-vault.jpg",
          enter: [
            { who: "narr", text: "(저울이 선 자리 아래로 계단이 내려간다. 벽에 0이 하나 새겨져 있다.)" },
            { who: "narr", text: "(창고. 값이 0이 된 물건들이 백지 라벨을 달고 늘어서 있다. 맨 앞에 유나의 출생 신고서가 놓여 있다.)" },
            { who: "you", text: "여긴 뭐 하는 데예요?" },
            { who: "chaewon", text: "0번 창고. 값이 0이 된 물건이 모이는 곳이야. 없어지진 않고, 여기 남아." },
            { who: "yuna", text: "여긴 내 방이야. 아무것도 없는데 나는 있어." },
            { who: "chaewon", text: "그게 이상한 거지. 기록은 없는데 사람은 있어." },
            { who: "yuna", text: "언니, 나 몇 살이야?" },
            { who: "chaewon", text: "여덟." },
            { who: "yuna", text: "장부엔?" },
            { who: "chaewon", text: "0." },
            { who: "yuna", text: "0은 아무것도 아니야?" },
            { who: "chaewon", text: "아니. 0은 시작이야. 0이 없으면 1도 없어." },
            { who: "narr", text: "(벽에 04:00:01이 새겨져 있다. 1초만 유난히 깊다.)" },
            { who: "you", text: "1초가 파여 있어요. 다른 숫자보다 깊어요." },
            { who: "chaewon", text: "시장 시계는 04:00:00에서 멈췄어. 1초가 어디로 갔는지는 아무도 몰라." },
            { who: "chaewon", text: "창고지기의 검산판이 벽에 걸려 있어. 네 칸이 비어 있고, 채우면 안쪽 문이 열려." },
            { who: "taesik", text: "(어둠 저편에서) 채우기만 하면 안 열린다. 왜 그런 답인지 같이 적어야 한다." },
          ],
          hotspots: [
            {
              id: "birthpaper", x: 48, y: 44, label: "백지 신고서", icon: "▤",
              lines: [
                { who: "narr", text: "출생 신고서. 이름 칸에 윤유나. 나이 칸은 백지다. 0도 아니다. 아무것도 안 적혀 있다." },
                { who: "chaewon", text: "3년 전 그 밤에 지워졌어. 지워진 게 아니라, 처음부터 없었던 것처럼." },
                { who: "yuna", text: "그럼 나는, 태어난 적이 없어?" },
              ],
              found: "유나의 신고서 — 나이 칸이 백지.",
            },
            {
              id: "zeroShelf", x: 16, y: 40, label: "0 라벨 선반", icon: "▯",
              lines: [
                { who: "narr", text: "선반마다 백지 라벨. 값이 0이 된 물건들 — 쓰지 못한 지폐, 팔리지 않은 물건, 불지 못한 초." },
                { who: "narr", text: "맨 아래 칸의 라벨 하나에 180÷0이 찍혀 있다. 나눗셈 자리가 비어 있다." },
                { who: "chaewon", text: "값이 0이 되면 여기로 와. 근데 없어지진 않아." },
              ],
              found: "0 라벨 선반 — 180÷0이 찍힌 라벨. 답 칸이 비어 있다.",
            },
            {
              id: "candle2", x: 30, y: 82, label: "유나의 초", icon: "◍",
              lines: [
                { who: "narr", text: "초는 아직 꺼져 있다. 심지가 검다. 여러 번 붙였다 껐던 것처럼." },
                { who: "yuna", text: "언니가 바쁘면, 나 혼자 켜도 돼." },
              ],
              found: "유나의 초 — 심지가 검다.",
            },
            {
              id: "wall1", x: 84, y: 26, label: "벽의 04:00:01", icon: "◷",
              lines: [
                { who: "narr", text: "벽에 새겨진 04:00:01. 1초가 유난히 깊게 파여 있다." },
                { who: "narr", text: "옆에 창고지기의 검산판이 걸려 있다. (−2)² · −2² · −7과 −3 · 180÷0, 네 칸이 비어 있다." },
                { who: "chaewon", text: "우리 시장 시계는 04:00:00에서 멈췄어. 1초가 어디로 갔지?" },
              ],
              found: "벽의 04:00:01 — 1초가 깊다. 옆에 검산판 네 칸.",
            },
            {
              id: "blankFrames", x: 66, y: 62, label: "빈 액자", icon: "▧",
              lines: [
                { who: "narr", text: "액자들이 벽에 걸려 있다. 안의 사진은 전부 백지다." },
                { who: "narr", text: "한 액자만 유리 뒤에 손자국이 있다. 작은 손." },
              ],
              found: "빈 액자들 — 하나에 작은 손자국.",
            },
          ],
          gate: {
            clues: ["wall1", "zeroShelf"],
            nudge: [
              { who: "chaewon", text: "창고부터 봐. 검산판이 어디 붙어 있는지도 안 보고 자물쇠부터 만지지 마." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "multi",
            title: "0번 창고의 검산",
            sub: "AUDIT THE ZERO",
            icon: "▤",
            lead: "검산판의 네 칸을 차례로 채우세요. ① (−2)² ② −2² ③ −7과 −3 중 더 큰 수 ④ 180 ÷ 0의 값(나눌 수 있는지).",
            steps: [
              {
                type: "fields",
                lead: "(−2)²을 계산하면?",
                fields: [
                  { key: "sq", label: "(−2)²의 값 (수)", answer: 4, width: 4,
                    traps: {
                      "-4": { who: "chaewon", text: "괄호 안에 마이너스가 있으면 두 번 곱해져. (−2)×(−2)=4야." },
                      "-2": { who: "chaewon", text: "제곱은 자기 자신을 두 번 곱하는 거야. (−2)×(−2)." },
                      "2": { who: "chaewon", text: "크기는 2×2야. 부호는 따로 봐." },
                    } },
                ],
              },
              {
                type: "fields",
                lead: "그럼 −2²은?",
                fields: [
                  { key: "sq2", label: "−2²의 값 (수)", answer: -4, width: 4,
                    traps: {
                      "4": { who: "chaewon", text: "제곱이 붙는 건 2야. 마이너스는 괄호 밖에 있어. 2²을 먼저 계산하고, 부호를 붙여." },
                      "-2": { who: "chaewon", text: "2²은 4야. 앞의 −는 그대로 남아." },
                    } },
                ],
              },
              {
                type: "choice",
                lead: "−7과 −3 중 더 큰 수는?",
                prompt: "더 큰 수는?",
                options: [
                  { text: "−7", who: "chaewon", feedback: "0에서 멀수록 작아. 수직선에서 −7이 −3보다 왼쪽이야." },
                  { text: "−3", ok: true },
                  { text: "같다", who: "chaewon", feedback: "7과 3은 달라. 수직선에서 위치를 봐." },
                ],
              },
              {
                type: "choice",
                lead: "장부에서 180 ÷ 0은 얼마일까?",
                prompt: "180 ÷ 0 = ?",
                options: [
                  { text: "0", who: "taesik", feedback: "0으로 나눌 수는 없어. 답은 0도 180도 아니야." },
                  { text: "180", who: "taesik", feedback: "0으로 나누는 것은, 나누는 게 아니야. 아무 일도 일어나지 않는 게 아니라 — 일어날 수가 없어." },
                  { text: "나눌 수 없다", ok: true },
                ],
              },
            ],
            wrong: { who: "chaewon", text: "부호와 괄호를 따로 봐. 하나씩, 천천히." },
            solveLines: [
              { who: "chaewon", text: "(−2)²은 4, −2²은 −4. 답도 다르고, 이유도 달라." },
              { who: "yuna", text: "언니, 왜 다르게 나와?" },
              { who: "chaewon", text: "괄호 안에 마이너스가 있으면 마이너스도 두 번 곱해져. 괄호 밖에 있으면 마지막에 한 번만 붙어." },
              { who: "narr", text: "(검산판 네 칸이 채워지고, 선반의 백지 라벨 하나에 −4가 나타난다.)" },
            ],
            explanation: `
              <h4>괄호가 부호를 바꾼다</h4>
              <p><b>(−2)²</b>은 (−2)를 두 번 곱합니다. (−2)×(−2) = <b>+4</b> — 음수끼리의 곱은 양수입니다.</p>
              <p><b>−2²</b>은 2²을 먼저 계산하고 부호를 붙입니다. −(2×2) = <b>−4</b>. 마이너스는 제곱 밖에 있습니다.</p>
              <p>음수는 <b>0에서 멀수록 작습니다</b>. −7 &lt; −3. 절댓값이 크다고 수가 큰 것이 아닙니다.</p>
              <p><b>0으로 나누는 것은 정의되지 않습니다.</b> 180÷0은 0도, 180도 아닙니다. 나눗셈은 ‘0이 아닌 수를
              곱해서 되돌리는’ 계산이므로, 0으로는 되돌릴 수가 없습니다.</p>
              <p class="answer-line">정답 — (−2)² = 4 · −2² = −4 · −3 &gt; −7 · 180÷0은 나눌 수 없다</p>`,
          },
          hints: [
            "(−2)²은 −2를 두 번 곱하는 거예요. −2²은 2²을 계산한 뒤 부호를 붙이는 거고요.",
            "음수끼리 곱하면 양수예요. (−2)×(−2)=4. 그리고 −2²=−4. 괄호의 위치가 답을 바꿔요.",
            "(−2)²=4, −2²=−4, −7보다 −3이 크고, 180÷0은 나눌 수 없어요.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── S2-R2 · 잉크 상점 이면 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "잉크 상점 · 이면", nameEn: "THE INK SHOP · REVERSE",
          topic: "부호의 곱셈 함정 · 세 수의 곱", clock: "05:08", bg: "./assets/img/room-ink.jpg",
          enter: [
            { who: "narr", text: "(같은 가게인데 병이 전부 거꾸로 꽂혀 있다. 그릇만 붉고 푸르게 빛난다.)" },
            { who: "yuna", text: "언니, 여기선 내가 안 보여. 거울에." },
            { who: "chaewon", text: "나도 안 보여." },
            { who: "you", text: "거울이 사람을 못 보는 거예요?" },
            { who: "chaewon", text: "이 거울은 장부에 적힌 것만 비춰. 사람은 기록이 있어야 비쳐." },
            { who: "yuna", text: "나는 장부에 없어서 안 보이는 거야?" },
            { who: "chaewon", text: "그래. 이 거울이 사람을 안 비추는 거야. 네 잘못이 아니야." },
            { who: "chaewon", text: "이번엔 반대로 부어. 결과 색을 네가 먼저 말해 봐." },
            { who: "narr", text: "(안개가 낀다. 그릇이 투명해졌다가 다시 흐려진다.)" },
          ],
          hotspots: [
            {
              id: "mirrorInk", x: 50, y: 40, label: "거울 그릇", icon: "◉",
              lines: [
                { who: "narr", text: "그릇에 비친 병들이 좌우가 바뀌어 있다. +가 −로, −가 +로." },
                { who: "chaewon", text: "이 거울은 부호를 좌우로 뒤집어. 주문서도 거꾸로 인쇄돼 있어." },
              ],
              found: "거울 그릇 — 부호의 좌우가 뒤집힌다.",
            },
            {
              id: "updown", x: 80, y: 30, label: "거꾸로 꽂힌 병", icon: "◑",
              lines: [
                { who: "narr", text: "병이 전부 뚜껑을 아래로 꽂혀 있다. 잉크가 흐르지 않는다." },
                { who: "chaewon", text: "흐르지 않으면 섞이지 않아. 섞이지 않으면 0이 되지 않아." },
              ],
              found: "거꾸로 꽂힌 병 — 잉크가 흐르지 않는다.",
            },
            {
              id: "yunaReflect", x: 24, y: 62, label: "거울 속 빈자리", icon: "▫",
              lines: [
                { who: "narr", text: "거울 속 상점에는 손님도, 점원도, 아이도 없다. 물건만 있다." },
                { who: "yuna", text: "언니, 나는 거기 없어. 근데 여기 있어. 이상하다." },
                { who: "chaewon", text: "이상한 게 아니야. 그 거울은 기록만 비추니까." },
              ],
              found: "거울은 물건만 비춘다. 사람은 기록이 있어야 비친다.",
            },
            {
              id: "orders2", x: 64, y: 84, label: "거꾸로 된 주문서", icon: "▤",
              lines: [
                { who: "narr", text: "주문서 세 장. 식이 거꾸로 인쇄되어 있다. 손으로 돌려 읽어야 한다." },
                { who: "narr", text: "(−2)×(−3) · (−1)×(−1)×(−1) · (−6)÷(−2)" },
                { who: "chaewon", text: "식은 그대로 읽어. 뒤집힌 건 부호야. 음수가 몇 개인지 세면 돼." },
              ],
              found: "주문서 세 장 — (−2)×(−3) · (−1)×(−1)×(−1) · (−6)÷(−2)",
            },
            {
              id: "fogJar", x: 36, y: 44, label: "안개 병", icon: "◫",
              lines: [
                { who: "narr", text: "뚜껑이 닫힌 병 하나. 안에 안개가 절반쯤 차 있다." },
                { who: "chaewon", text: "이건 함정이야. 답이 틀리면 안개가 안 걷혀. 맞히면 걷혀." },
              ],
              found: "안개 병 — 틀린 답에서만 안개가 남는다.",
            },
          ],
          gate: {
            clues: ["orders2", "mirrorInk"],
            nudge: [
              { who: "chaewon", text: "거울이랑 주문서부터. 거꾸로 된 걸 모르면 답도 거꾸로 나와." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "ink",
            title: "거꾸로 된 잉크 주문",
            sub: "THE REVERSED INK ORDER",
            icon: "◐",
            lead: "주문서 세 장의 식을 차례로 계산하세요. 음수가 짝수 개면 붉게(+), 홀수 개면 푸르게(−) 남습니다. 병을 눌러 붓고, 결과의 부호와 크기를 고르세요.",
            orders: [
              {
                expr: "(−2) × (−3)", op: "×",
                factors: [{ sign: "−", mag: 2 }, { sign: "−", mag: 3 }],
                sign: "+", mag: 6, unit: "수",
                signTraps: {
                  "-": { who: "chaewon", text: "마이너스 곱하기 마이너스는 플러스야. 빚을 두 번 탕감하면 남는 거지." },
                },
                magTraps: {
                  "5": { who: "chaewon", text: "5는 2+3이야. 곱셈이야." },
                  "1": { who: "chaewon", text: "1은 3−2야. 곱해서 6." },
                },
              },
              {
                expr: "(−1) × (−1) × (−1)", op: "×",
                factors: [{ sign: "−", mag: 1 }, { sign: "−", mag: 1 }, { sign: "−", mag: 1 }],
                sign: "-", mag: 1, unit: "수",
                signTraps: {
                  "+": { who: "chaewon", text: "두 번 뒤집으면 플러스, 세 번 뒤집으면 다시 마이너스야. 병의 수를 세어 봐." },
                },
                magTraps: {
                  "3": { who: "chaewon", text: "3은 병의 수야. 값은 1×1×1." },
                  "-3": { who: "chaewon", text: "수 칸에는 크기만. 부호는 색으로 골랐잖아." },
                },
              },
              {
                expr: "(−6) ÷ (−2)", op: "÷",
                factors: [{ sign: "−", mag: 6 }, { sign: "−", mag: 2 }],
                sign: "+", mag: 3, unit: "수",
                signTraps: {
                  "-": { who: "chaewon", text: "나눗셈도 같은 규칙이야. 같은 부호끼리는 플러스." },
                },
                magTraps: {
                  "8": { who: "chaewon", text: "8은 6+2야. 나눗셈이야." },
                  "12": { who: "chaewon", text: "12는 6×2야. 6을 2로 나눠." },
                },
              },
            ],
            wrong: { who: "chaewon", text: "거울이 뒤집은 건 부호뿐이야. 식은 그대로 읽어." },
            solveLines: [
              { who: "chaewon", text: "(−2)×(−3)은 +6, (−1)³은 −1, (−6)÷(−2)은 +3. 안개가 걷혔어." },
              { who: "narr", text: "(안개가 사라지고, 거울에 두 사람의 그림자가 희미하게 잡힌다.)" },
              { who: "yuna", text: "언니! 나 보여." },
              { who: "chaewon", text: "…희미해도, 보여." },
            ],
            explanation: `
              <h4>음수의 곱은 부호를 뒤집는다</h4>
              <p>곱할 때마다 <b>−가 하나 붙으면 부호가 한 번 뒤집힙니다</b>.</p>
              <p>(−2)×(−3) = <b>+6</b> — 음수가 두 개이므로 두 번 뒤집혀 플러스.<br>
              (−1)×(−1)×(−1) = <b>−1</b> — 음수가 세 개이므로 한 번 뒤집힌 채 마이너스.<br>
              (−6)÷(−2) = <b>+3</b> — 나눗셈도 규칙은 같습니다.</p>
              <p>음수가 <b>짝수 개</b>면 결과는 +, <b>홀수 개</b>면 −입니다.</p>
              <p class="answer-line">정답 — +6 · −1 · +3</p>`,
          },
          hints: [
            "음수가 두 개인지 세 개인지 세어 보세요. 두 개면 부호가 두 번 뒤집혀요.",
            "(−2)×(−3)은 −가 두 개라 플러스예요. (−1)×(−1)×(−1)은 −가 세 개라 마이너스예요.",
            "(−2)×(−3)=+6, (−1)×(−1)×(−1)=−1, (−6)÷(−2)=+3이에요.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── S2-R3 · 마른 바다 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "마른 바다", nameEn: "THE DRIED SEA",
          topic: "−0 · 절댓값과 수의 순서 · 빚 180의 진실", clock: "05:09", bg: "./assets/img/room-dry.jpg",
          enter: [
            { who: "narr", text: "(물이 빠진 시장. 배가 진흙에 박혀 있다. 바닥에 −0이라고 적힌 타일이 하나 놓여 있다.)" },
            { who: "taesik", text: "여기까지 내려온 사람은, 오랜만이야." },
            { who: "chaewon", text: "선생님. 빚 180, 오늘 0 됐어요." },
            { who: "taesik", text: "0이라. 네가 갚은 게 아니야." },
            { who: "chaewon", text: "네?" },
            { who: "taesik", text: "180은 네 아버지가 진 빚이 아니야. 아버지가 한재우에게 빌려준 돈이었어. 3년 전, 문을 열 자금으로." },
            { who: "taesik", text: "그런데 문이 열린 밤에 장부가 뒤집혔어. 빌려준 돈이 빚으로 적히고, 서명은 내가 했지. 네 아버지 대신에." },
            { who: "chaewon", text: "왜요." },
            { who: "taesik", text: "서명이 내 이름이면 빚도 내 몫이야. 네 아버지는 문 밖으로 나갈 수 있었어. 그날 밤 내가 먼저 빼냈어." },
            { who: "you", text: "한재우는요? 문을 연 사람이요?" },
            { who: "taesik", text: "돈을 받아 간 사람이다. 어디로 갔는지는 나도 몰라." },
            { who: "chaewon", text: "아버지는 어디 있어요." },
            { who: "taesik", text: "시장 밖으로는 나갔어. 그 뒤로 어디 있는지는 모른다. 3년째." },
            { who: "narr", text: "(태식이 장부를 덮는다. 손가락이 떨린다.)" },
            { who: "taesik", text: "네가 3년 동안 혼자 이고 있었다고 생각했지. 그 빚은 처음부터 네 것이 아니었어." },
            { who: "chaewon", text: "…알겠어요. 지금은 문부터." },
            { who: "chaewon", text: "배를 −1까지 끌어내면 물길이 돌아와. 바닥 타일 다섯 장, 한 장도 건너뛰지 마." },
          ],
          hotspots: [
            {
              id: "minusZero", x: 50, y: 64, label: "−0 타일", icon: "◎",
              lines: [
                { who: "narr", text: "−0. 마이너스가 붙어 있지만 0은 0이다. 물이 없는 자리에는 방향도 없다." },
                { who: "chaewon", text: "−0은 0이야. 부호는 0에서 아무것도 바꾸지 못해." },
              ],
              found: "−0은 0과 같은 수다.",
            },
            {
              id: "dryBoat", x: 20, y: 52, label: "진흙에 걸린 배", icon: "◈",
              lines: [
                { who: "narr", text: "배가 뱃머리부터 진흙에 박혀 있다. 물이 빠지면서 그대로 굳었다." },
                { who: "chaewon", text: "−1까지 끌어내면 다시 떠. 바닥 타일은 다섯 장, 한 장도 건너뛸 수 없어." },
                { who: "chaewon", text: "조수가 멈추면 배는 갈 곳을 잃어. 우리도 그랬지." },
              ],
              found: "진흙에 박힌 배 — −1까지, 타일 다섯 장.",
            },
            {
              id: "clerk", x: 78, y: 40, label: "장부고", icon: "▣",
              lines: [
                { who: "narr", text: "진흙 위에 낡은 장부고가 서 있다. 180이 적힌 장이 유독 두껍다." },
                { who: "taesik", text: "180. 그 숫자를 나는 3년 동안 손가락으로 짚었어." },
              ],
              found: "장부고의 180 — 3년 동안 짚은 숫자.",
            },
            {
              id: "watermark", x: 84, y: 70, label: "수면 자국", icon: "◫",
              lines: [
                { who: "narr", text: "벽에 수면 자국이 선명하다. 어제까지 물이 여기까지 차 있었다." },
                { who: "narr", text: "자국 아래에 아이의 키 표시가 있다. 이름 칸은 비어 있다." },
              ],
              found: "수면 자국 아래, 이름 없는 키 표시.",
            },
            {
              id: "dryCandle", x: 32, y: 82, label: "젖은 초", icon: "◍",
              lines: [
                { who: "narr", text: "유나의 초. 심지가 젖어 있다. 불이 붙지 않을 것 같다." },
                { who: "yuna", text: "언니, 이거 안 켜져. 말라야 켜져." },
              ],
              found: "젖은 초 — 말라야 켜진다.",
            },
          ],
          gate: {
            clues: ["minusZero", "dryBoat"],
            nudge: [
              { who: "chaewon", text: "바닥부터 봐. −0이 뭔지 정하기 전엔 배도 못 띄워." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "tide",
            title: "−0의 바닥",
            sub: "THE BOTTOM OF MINUS ZERO",
            icon: "◎",
            lead: "배는 −5에 있습니다. 바닥 타일 다섯 장을 한 장도 건너뛰지 않고 밟아 −1에 닿게 하세요. 먼저 −0 타일의 값을 판정합니다.",
            preQuestion: {
              prompt: "타일 하나에 −0이라고 적혀 있습니다. 이 타일의 값은?",
              options: [
                { text: "0", ok: true },
                { text: "−1", who: "chaewon", feedback: "−1이 아니야. 마이너스가 붙어도 0은 0이야." },
                { text: "0보다 작은 수", who: "chaewon", feedback: "0보다 작은 수는 음수인데, 0은 양수도 음수도 아니야. −0은 0." },
                { text: "값이 없다", who: "chaewon", feedback: "값은 있어. 0이라는 값이. 방향만 붙었을 뿐이야." },
              ],
            },
            start: -5,
            target: -1,
            need: 5,
            tiles: [
              { value: 6 }, { value: -0, label: "−0" }, { value: -3 }, { value: 2 }, { value: -1 },
            ],
            short: { who: "chaewon", text: "−1에 닿았어. 그런데 바닥 타일은 다섯 장이야. 남은 장을 밟아도 값은 그대로야. −0처럼." },
            over: { who: "chaewon", text: "다섯 장이야. 바닥의 타일은 다섯 장뿐이야." },
            wrong: { who: "chaewon", text: "−1이 아니야. 마른 바닥은 오르내릴 곳이 없어. 한 장씩 정확히." },
            solveLines: [
              { who: "chaewon", text: "−1. −0을 밟았는데 한 칸도 안 움직였어." },
              { who: "yuna", text: "0이랑 똑같아." },
              { who: "chaewon", text: "응. −0은 0이야. 부호를 붙여도 다른 수가 되지는 않아." },
              { who: "narr", text: "(바닥의 −0이 지워지고, 그 자리에 0이 남는다. 물이 돌아온다.)" },
            ],
            explanation: `
              <h4>−0은 0이다</h4>
              <p>0은 양수도 음수도 아닙니다. 0에 마이너스를 붙여 −0이라고 써도 <b>0과 같은 수</b>입니다.
              부호는 0에서 방향을 정하지 못합니다.</p>
              <p>이동을 더해 보면 (−5) + 6 = 1, + (−0) = 1, + (−3) = −2, + 2 = 0, + (−1) = <b>−1</b>.
              −0을 밟은 순간 값이 변하지 않은 것을 확인할 수 있습니다.</p>
              <p class="answer-line">정답 — −0 = 0 · (−5)+6+(−0)+(−3)+2+(−1) = −1</p>`,
          },
          hints: [
            "0은 양수도 음수도 아니에요. −0은 0과 같은 수예요.",
            "타일 다섯 장의 합은 6+0−3+2−1 = 4예요. −5에서 4만큼 가면 −1이에요.",
            "−0 = 0. 다섯 장을 다 밟으면 (−5)+6+0−3+2−1 = −1이에요.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── S2-R4 · 반대쪽 접시 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "큰 저울 · 반대쪽", nameEn: "THE GREAT BALANCE · THE OTHER SIDE",
          topic: "0으로 나누기 · 반수 · 진엔딩", clock: "05:10", bg: "./assets/img/room-scale.jpg",
          enter: [
            { who: "narr", text: "(다시 저울 앞. 채원이 −쪽 접시 위에 서 있다. 그림자가 없다.)" },
            { who: "chaewon", text: "내 몸이 −19로 잡혀 있어. 이번엔 처음부터 내가 이쪽에 설게." },
            { who: "yuna", text: "언니, 무거워?" },
            { who: "chaewon", text: "응. 대신 안 무서워." },
            { who: "narr", text: "(장부가 저절로 펼쳐진다. 맨 아래 줄에 채원 글씨가 아닌 −1이 적혀 있다.)" },
            { who: "chaewon", text: "이거 아버지 글씨야." },
            { who: "taesik", text: "그래. 마지막에 남긴 거야. 1초가 빠졌다는 뜻이야." },
            { who: "chaewon", text: "1초가 더해진 게 아니라, 빠진 거." },
            { who: "you", text: "그럼 0번 창고의 04:00:01이 그 1초예요?" },
            { who: "taesik", text: "그래. 문이 열린 밤에 시장 시계에서 1초가 빠졌어. 그 1초가 창고에 남았어." },
            { who: "yuna", text: "언니, 이제 초 켜도 돼?" },
            { who: "chaewon", text: "잠깐만. 마지막 줄 적고." },
            { who: "chaewon", text: "마지막 줄엔 값이 아니라 유나를 적을 거야. 이름, 나이, 태어난 날." },
            { who: "you", text: "부호는요?" },
            { who: "chaewon", text: "부호는 이미 0이야. 남은 건 0이 아니라, 사람이야." },
          ],
          hotspots: [
            {
              id: "lastLine", x: 58, y: 36, label: "장부의 마지막 줄", icon: "▣",
              lines: [
                { who: "narr", text: "빈 줄. 위에는 +180, 아래에는 −1. 가운데가 비어 있다." },
                { who: "chaewon", text: "유나는 여덟 살이야. 장부엔 0이라고 적혀 있지만." },
                { who: "chaewon", text: "여기에 뭘 적어야 이 장부가 끝날까." },
              ],
              found: "장부의 마지막 줄 — 위 +180, 아래 −1. 유나는 여덟 살, 장부엔 0.",
            },
            {
              id: "minusPan", x: 30, y: 56, label: "−쪽 접시", icon: "◐",
              lines: [
                { who: "narr", text: "−쪽 접시 위에 채원이 서 있다. 접시가 그녀의 무게를 −19로 적는다." },
                { who: "chaewon", text: "내 절댓값은 19야. 스스로 잰 건 처음이야." },
              ],
              found: "−쪽 접시 위의 채원 — 절댓값 19.",
            },
            {
              id: "plusPan", x: 74, y: 56, label: "+쪽 접시", icon: "◑",
              lines: [
                { who: "narr", text: "+쪽 접시에는 아직 아무것도 없다. 접시가 비어 있다." },
                { who: "yuna", text: "내가 올라가면 안 돼?" },
                { who: "chaewon", text: "안 돼. 유나는 무게가 아니야." },
              ],
              found: "+쪽 접시 — 비어 있다.",
            },
            {
              id: "zeroStore", x: 84, y: 40, label: "0번 창고의 불빛", icon: "◉",
              lines: [
                { who: "narr", text: "물밑에서 불빛이 새어 나온다. 04:00:01이 거기 있다." },
                { who: "taesik", text: "1초는 더해진 게 아니야. 빠진 거야. 문이 열린 그 밤에." },
              ],
              found: "0번 창고의 불빛 — 04:00:01.",
            },
            {
              id: "candle4", x: 44, y: 86, label: "유나의 초", icon: "◍",
              lines: [
                { who: "narr", text: "유나가 초를 들고 저울 옆에 서 있다. 이번엔 심지가 말랐다." },
                { who: "yuna", text: "말랐어. 이제 켜도 돼?" },
              ],
              found: "유나의 초 — 심지가 말랐다.",
            },
          ],
          gate: {
            clues: ["lastLine", "minusPan"],
            nudge: [
              { who: "chaewon", text: "장부 마지막 줄부터. 접시 위에 누가 서 있는지도 보고." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "final",
            title: "마지막 줄",
            sub: "THE LAST LINE",
            icon: "✦",
            lead: "장부에 적을 두 값을 구하고, 채원이 마지막 줄에 남길 문장과 그 줄을 쓴 사람을 고르세요. ① 장부 첫 줄의 (+180)과 그 반수 (−180)를 더한 값 ② 유나의 나이(8)에서 장부의 기록(0)을 뺀 값.",
            fields: [
              { key: "repay", label: "① (+180) + (−180)의 값 (수)", answer: 0, width: 4,
                traps: {
                  "360": { who: "chaewon", text: "360은 크기만 더한 거야. 부호가 반대면 서로 지워져." },
                  "180": { who: "chaewon", text: "한쪽만 남았어. 180과 −180을 함께 더해야 해." },
                  "-180": { who: "chaewon", text: "−180 하나만 본 거야. 180이 있잖아." },
                } },
              { key: "age", label: "② 8 − 0의 값 (유나의 나이)", answer: 8, width: 3,
                traps: {
                  "0": { who: "yuna", text: "0은 장부에 적힌 거예요. 나이는 여덟이에요." },
                  "-8": { who: "chaewon", text: "0을 빼도 값은 그대로야. 8에서 0을 빼면 8." },
                  "80": { who: "chaewon", text: "빼기가 아니야. 8 − 0. 자릿수를 붙이지 마." },
                } },
            ],
            line: {
              prompt: "채원이 장부의 빈 줄에 적은 것은?",
              options: [
                { text: "“빚 180 = 0”", who: "chaewon", feedback: "그건 이미 적었어. 빚만 지우면 아무것도 안 남아." },
                { text: "“0”", who: "yuna", feedback: "0을 적으면, 없던 일이 돼. 언니, 나는 있었어." },
                { text: "“8살. 태어난 날, 새벽 4시. 이름, 윤유나.”", ok: true },
                { text: "“미상”", who: "chaewon", feedback: "미상은 다음 문의 것이야. 여기엔 이름을 적어." },
              ],
            },
            writer: {
              prompt: "이 줄을 쓴 사람은?",
              options: [
                { text: "채원", ok: true },
                { text: "유나", who: "chaewon", feedback: "그건 유나 몫이야. 오늘은 내가 적을게." },
                { text: "윤태식", who: "taesik", feedback: "나는 3년을 기다렸어. 이제 네가 적을 차례야." },
              ],
            },
            wrong: { who: "chaewon", text: "부호부터. 0이 되는 것과, 남는 것은 달라." },
            solveLines: [
              { who: "chaewon", text: "0. 그리고 여기, ‘8살. 태어난 날, 새벽 4시. 이름, 윤유나.’" },
              { who: "narr", text: "(펜이 종이를 긁는다. 3년 만에 장부에 새 이름이 적힌다.)" },
              { who: "yuna", text: "언니, 나 여기 있어?" },
              { who: "chaewon", text: "응. 이제 여기 있어." },
              { who: "narr", text: "(유나가 초를 켠다. 저울의 두 접시가 같은 높이에서 빛난다.)" },
            ],
            explanation: `
              <h4>0은 없음이 아니라 시작</h4>
              <p>(+180) + (−180) = <b>0</b>. 빚을 갚으면 장부의 부호는 사라지지만, 기록은 남습니다.
              그래서 채원은 0을 적고, 옆에 나이와 이름을 적었습니다.</p>
              <p>8 − 0 = <b>8</b>. 0을 빼도 값은 변하지 않습니다. 장부에 0이라고 적혀 있어도 나이는 여덟입니다.</p>
              <p>−0과 0은 같은 수이고, 0으로 나눌 수는 없습니다. 0은 ‘아무것도 아님’이 아니라
              다른 수가 시작되는 자리입니다.</p>
              <p class="answer-line">정답 — 180+(−180) = 0 · 8−0 = 8 · “8살. 태어난 날, 새벽 4시. 이름, 윤유나.” · 채원</p>`,
          },
          hints: [
            "부호가 반대인 두 수를 더하면 0이 돼요. 8에서 0을 빼도 8이고요.",
            "장부에 남길 것은 값이 아니라 이름과 나이예요. 0을 적으면 없던 일이 돼요.",
            "180+(−180)=0, 8−0=8. 마지막 줄은 “8살. 태어난 날, 새벽 4시. 이름, 윤유나.”, 쓴 사람은 채원이에요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "0은 시작이다",
        bg: "./assets/img/ending.jpg",
        letterTitle: "유나에게",
        letter: [
          "8살. 태어난 날, 새벽 4시. 이름, 윤유나.",
          "",
          "장부에는 0이라고 적혀 있어도, 나이는 여덟이야.",
          "0은 아무것도 아니야? 아니. 0은 시작이야.",
          "",
          "빚 180은 아버지가 한재우에게 빌려준 돈이었어.",
          "문을 연 건 아버지가 아니라 한재우고,",
          "아버지를 문 밖으로 빼낸 건 선생님이야.",
          "",
          "아무도 혼자 지지 않았어. 그래서 아무도 혼자 남지 않았어.",
          "",
          "— 새벽 5시 10분, 채원",
        ],
        note: "이면 — 장부의 180은 아버지가 진 빚이 아니라, 한재우에게 빌려준 돈이었다. 0번 창고에서 04:00:01을 찾아냈다. 1초는 더해진 것이 아니라 빠진 것. 채원이 유나의 이름과 생일을 자기 손으로 적었다. 0은 ‘없음’이 아니라 ‘시작’이었다.",
        outro: "저울이 수평이 되자 0번 창고의 물이 조용히 차올랐다. 채원이 장부를 덮었다. 유나가 초를 켰다. 새벽 5시 10분, 시장의 하늘이 열렸다.",
      },
      recap: [
        { title: "거듭제곱의 부호", body: "(−2)² = 4, −2² = −4. 괄호 안의 음수는 두 번 곱해진다." },
        { title: "음수의 대소", body: "0에서 멀수록 작다. −7 < −3. 절댓값이 크다고 수가 크지 않다." },
        { title: "부호의 곱", body: "음수가 짝수 개면 +, 홀수 개면 −. (−2)×(−3)=+6, (−1)³=−1." },
        { title: "−0", body: "0은 양수도 음수도 아니다. −0 = 0." },
        { title: "0으로 나누기", body: "180÷0은 정의되지 않는다. 0도 180도 아니다." },
        { title: "0의 의미", body: "0은 없음이 아니라 시작. 180+(−180)=0, 8−0=8." },
      ],
    },
  },
};

if (typeof window !== "undefined") window.GAME = GAME;
