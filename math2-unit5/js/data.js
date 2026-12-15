/* ==========================================================================
   빈 페이지 · EP05 「기울어진 항로」 — data.js
   시즌 2 (중2 수학 · 2022 개정 8단원 체제) 5장 / Ⅴ. 일차함수
   세계관 정본: docs/math2/world-bible.md · docs/math2/episodes/ep05-tilted-route.md
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 기울기 레일 · 두 점 자
   ========================================================================== */

/* 정답은 평문으로 두지 않는다 — 화면 소스에서 바로 읽히지 않도록 저장한다. */
const _KB = [
  "UzItRE9PUjUtMg==", /* 1  암호 */
  "Nw==",             /* 2  7 */
  "MQ==",             /* 3  1 */
  "Nw==",             /* 4  7 */
  "Mg==",             /* 5  2 */
  "Mg==",             /* 6  2 */
  "Mw==",             /* 7  3 */
  "eT0yeCsx",         /* 8  y=2x+1 */
  "Mg==",             /* 9  2 */
  "Mg==",             /* 10 2 */
  "Ny80",             /* 11 7/4 */
  "eT0yeCsz",         /* 12 y=2x+3 */
  "Mw==",             /* 13 3 */
  "eT0yeC0x",         /* 14 y=2x-1 */
  "NA==",             /* 15 4 */
  "Mg=="              /* 16 2 */
];
const K = {};
_KB.forEach((s, i) => {
  try { K["k" + (i + 1)] = decodeURIComponent(escape(atob(s))); }
  catch (e) { K["k" + (i + 1)] = ""; }
});

/* 수식 표기 — 분수는 세로 분수, 기울기·증가량은 그대로 */
const F = (n, d) => `<span class="frac"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
const M = (s) => `<span class="expr">${s}</span>`;
const R = (d) => `<span class="rep">${d}</span>`;

const GAME = {
  meta: {
    title: "빈 페이지",
    titleEn: "THE BLANK PAGE",
    series: "여덟 번째 문 · 시즌 2",
    episode: "EP05",
    subtitle: "중학교 2학년 수학 · 5단원",
    unit: "일차함수",
    tagline: "자정까지, 기울어진 바다를 건너라.",
    version: "1.0",
    password: K.k1,
  },

  characters: {
    taeo:    { name: "강태오", role: "23 · 항로사", img: "./assets/characters/taeo.jpg", bust: "./assets/characters/taeo-bust.png", bustFade: true },
    sion:    { name: "시온",   role: "20 · 항로사 수습", img: "./assets/characters/sion-portrait.jpg", bust: "./assets/characters/sion-cut.png", paper: true, bustFade: true },
    harin:   { name: "하린",   role: "19 · 책을 쓴 사람", img: "./assets/characters/harin.jpg" },
    yeoreum: { name: "여름",   role: "18 · 책 속의 사람", img: "./assets/characters/yeoreum.jpg" },
  },

  items: {
    pencil:   { name: "연필",      short: "연필",    icon: "✎", desc: "끝이 뭉툭한 연필. 종이가 눌린 자리를 드러낸다. 문질러서 읽는다." },
    loupe:    { name: "돋보기",    short: "돋보기",  icon: "◎", desc: "항로도의 작은 눈금과 유리에 새긴 숫자를 읽는다." },
    ruler:    { name: "접는 자",   short: "접는 자", icon: "📏", desc: "네 번 접으면 주머니에 들어간다. 두 점을 잇고 기울기를 재는 자." },
    eraser:   { name: "지우개",    short: "지우개",  icon: "▭", desc: "덧쓴 것을 지우면 아래의 원래 것이 드러난다. 지운 만큼 종이가 얇아진다." },
    handle:   { name: "기울기 손잡이", short: "손잡이", icon: "✛", desc: "배의 항로를 기울기로 맞추는 놋쇠 손잡이. 옆면에 손자국이 남아 있다." },
    ruler2:   { name: "두 점 자",  short: "두 점 자", icon: "⟋", desc: "두 점을 찍으면 그 두 점을 지나는 직선의 기울기가 눈금으로 뜨는 자." },
    lighthouse: { name: "등대 유리", short: "등대 유리", icon: "◈", desc: "기울기가 새겨진 등대 창의 유리 조각. 옆면에 세 개의 점이 있다." },
  },

  intro: {
    beats: [
      { kicker: "23:00 · 좌표의 바다 · 기운 항로", line: "바다가 기울었다." },
      { kicker: "23:00 · 항로 입구", line: "어제까지 수평이던 물이 오른쪽으로 흐른다." },
      { kicker: "23:20 · 항로도", line: "항로도가 함수 그래프가 되었다. 배는 식을 따라서만 움직인다." },
      { kicker: "23:40 · 기울기 레일", line: "손잡이는 두 개. 기울기와 절편." },
      { kicker: "자정까지", line: "닿지 못하면, 이 장은 백지가 된다." },
    ],
  },

  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 다섯 개의 자물쇠",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 23:00", name: "항로 입구", topic: "함수 · 함숫값 · 기울기 · 절편" },
      rooms: [
        /* ─────────────────────────── S1 R0 ─────────────────────────── */
        {
          id: "s1r0", no: "00", name: "항로 입구", nameEn: "THE ROUTE GATE",
          topic: "함수 · 함숫값", clock: "23:00", bg: "./assets/img/room-gate.jpg",
          enter: [
            { who: "narr", text: "(부두 끝. 물이 오른다. 오른쪽으로 흐른다. 발밑의 널판이 한쪽으로 기울어 있다.)" },
            { who: "narr", text: "강태오, 스물셋. 항로사." },
            { who: "taeo", text: "오늘 밤 자정까지 부두에 닿아야 한다. 5장의 마지막 짐이 그 배에 실려 있다." },
            { who: "narr", text: "(어제까지 수평이던 바다가 오늘은 기울어 있다. 수평선이 여덟 도쯤 비뚤다.)" },
            { who: "taeo", text: "5장이 백지가 됐다. 항로도가 함수 그래프가 됐고, 배는 식을 따라서만 움직인다." },
            { who: "narr", text: "(시온, 스무 살. 항로사 수습. 늘 일찍 떠나서 엉뚱한 곳에 닿는다.)" },
            { who: "sion", text: "저 두 번 떠났어요. 두 번 다 다른 섬에 닿았어요. 제 시간은 맞았는데, 자리가 틀렸어요." },
            { who: "taeo", text: "손잡이는 두 개다. 기울기와 절편. 잘못 맞추면 배는 바다 밖으로 흘러간다." },
            { who: "sion", text: "바다가 기운 쪽으로 계속 미끄러져요. 노를 저어도 자리가 안 돌아와요." },
            { who: "taeo", text: "자정까지. 못 닿으면 이 장은 백지가 된다." },
            { who: "narr", text: "(태오가 손잡이를 잡는다. 손잡이에 누가 잡았던 자국이 남아 있다. 태오의 손보다 작다.)" },
            { who: "taeo", text: "방 안의 단서를 다 봐야 계기판이 열린다. 연필, 돋보기, 접는 자는 선반에 있을 거야." },
          ],
          hotspots: [
            {
              id: "handleMark", x: 72, y: 56, label: "손잡이의 손자국", icon: "✛",
              lines: [
                { who: "narr", text: "(놋쇠 손잡이를 들어 본다. 손바닥이 닿는 자리에 자국이 하나. 태오의 손이 덮어도 다 가리지 못한다.)" },
                { who: "taeo", text: "작은 손이야. 여자 손이고, 오래 잡고 있었어. 자리가 파여." },
                { who: "sion", text: "…제 손이에요. 어제 밤에 잡아 봤어요." },
                { who: "taeo", text: "왜 먼저 잡았어." },
                { who: "sion", text: "늦는 게 무서워서요. 먼저 가서 기다리면, 늦지는 않잖아요." },
                { who: "narr", text: "(손잡이 옆면에 점 세 개가 새겨져 있다. 아주 작게. 누가 표시해 둔 것처럼.)" },
              ],
              found: "손잡이의 손자국 — 태오보다 작은 손. 시온이 어제 밤 먼저 잡아 본 자국. 옆면에 점 세 개.",
            },
            {
              id: "chartMark", x: 62, y: 40, label: "항로도 눈금", icon: "▤",
              lines: [
                { who: "narr", text: "(부두 벽에 항로도가 걸려 있다. 가로선과 세로선이 촘촘하고, 오른쪽으로 갈수록 선이 위로 올라간다.)" },
                { who: "narr", text: "(가로축은 동쪽으로 간 거리, 세로축은 북쪽으로 간 거리. 눈금 하나가 1해리다.)" },
                { who: "taeo", text: "가로로 하나 갈 때 세로로 둘씩 올라가. 이 항로는 그렇게 생겼어." },
                { who: "sion", text: "가로가 늘면 세로도 늘어요? 그럼… 어디로 가도 위로만 가요?" },
                { who: "taeo", text: "이 항로에서는 그렇다. 식이 정해져 있으니까." },
              ],
              found: "항로도 눈금 — 가로축은 동쪽 거리, 세로축은 북쪽 거리. 눈금 하나가 1해리. 이 항로는 가로 1에 세로 2.",
            },
            {
              id: "logbook", x: 87, y: 84, label: "시온의 출항 일지", icon: "▤",
              lines: [
                { who: "narr", text: "(부두 말뚝에 일지가 끈으로 묶여 있다. 두 장이 찢겨 나갔다.)" },
                { who: "narr", text: "『1차 출항 — 21:10 출발. 21:48 도착. 섬 이름 없음.』" },
                { who: "narr", text: "『2차 출항 — 21:20 출발. 21:58 도착. 섬 이름 없음.』" },
                { who: "sion", text: "열 분 늦게 떠났는데, 도착은 똑같이 삼십팔 분이 걸렸어요." },
                { who: "taeo", text: "그럼 네가 늦게 떠서가 아니야. 길이 문제야." },
                { who: "sion", text: "…그럼 두 번 다 제 잘못이 아니에요?" },
              ],
              found: "시온의 출항 일지 — 두 번 다 38분이 걸렸고, 두 번 다 이름 없는 섬에 닿았다. 늦게 떠서가 아니다.",
            },
            {
              id: "shelf", x: 10, y: 80, label: "소지품 선반", icon: "✎",
              giveAll: ["pencil", "loupe", "ruler"],
              lines: [
                { who: "narr", text: "(부두 계단 옆 선반. 연필, 돋보기, 접는 자가 나란히 놓여 있다.)" },
                { who: "taeo", text: "다 챙겨. 연필은 눌린 자리를 드러내고, 돋보기는 작은 눈금을 읽고, 자는 두 점을 잇는다." },
                { who: "sion", text: "그 자… 접히는 자예요? 접으면 주머니에 들어가요." },
                { who: "taeo", text: "접어도 기울기는 안 접힌다. 필요할 때 펴." },
              ],
            },
            {
              id: "gauge", x: 40, y: 52, label: "입구 계기판", icon: "▣",
              openPuzzle: true,
              lines: [
                { who: "narr", text: "(철문 옆에 계기판이 붙어 있다. 함수 카드가 한 장 꽂혀 있고, 아래에 두 칸이 비어 있다.)" },
                { who: "sion", text: "여기 숫자를 넣어야 문이 열려요. 저번엔 여기서부터 막혔어요." },
                { who: "taeo", text: "식을 보면 되겠네. y = 2x + 1. x를 넣으면 y가 나온다." },
              ],
            },
            {
              id: "door0", x: 95, y: 44, label: "항로도 방", icon: "▯",
              ifSolved: true,
              lines: [
                { who: "narr", text: "(계기판이 풀리고, 안쪽 문의 걸쇠가 내려간다.)" },
                { who: "sion", text: "저쪽이 항로도 방이에요. 제일 어두운 방." },
                { who: "taeo", text: "가자. 항로도가 식으로 바뀌었으면, 식부터 읽어야 해." },
              ],
              goto: "s1r1",
            },
          ],
          clues: ["handleMark", "chartMark", "logbook"],
          exitHotspot: "door0",
          fabLabel: "입구 계기판",
          puzzle: {
            type: "fields",
            title: "입구 계기판", sub: "FUNCTION GAUGE", icon: "▣",
            lead: "계기판에 함수 카드가 꽂혀 있습니다. 카드의 식에 값을 넣어 두 칸을 채우세요.",
            dataNote: `${M("y = 2x + 1")}`,
            fields: [
              {
                key: "a", label: "x = 3일 때 y의 값 (숫자만)", answer: K.k2, width: 3, example: "숫자만",
                traps: {
                  "6": { who: "taeo", text: "2 곱하기 3에서 멈췄어. 뒤에 +1이 남아 있어. 2×3에 1을 더해." },
                  "5": { who: "sion", text: "2x+1이에요, 2x−1이 아니에요. 더하는 수를 빼면 안 돼요." },
                  "3": { who: "taeo", text: "3은 x야. 물어본 건 y. x를 넣어서 나온 값이 y다." },
                },
              },
              {
                key: "b", label: "x = 0일 때 y의 값 (숫자만)", answer: K.k3, width: 3, example: "숫자만",
                traps: {
                  "0": { who: "sion", text: "x가 0인 거지, y가 0인 게 아니에요. 식에 0을 넣어 보세요." },
                  "2": { who: "taeo", text: "2는 x 앞의 수야. x에 0을 넣으면 그 항은 사라져." },
                },
              },
            ],
            wrong: { who: "taeo", text: "식에 넣어 봐. x 자리에 그 숫자를 놓고, 계산은 두 번까지." },
            solveLines: [
              { who: "narr", text: "(계기판의 두 칸이 숫자로 차고, 철문 걸쇠가 내려간다.)" },
              { who: "taeo", text: "y = 2x + 1. x가 3이면 7, x가 0이면 1." },
              { who: "sion", text: "x가 0일 때 y가 1이면… 그 1은 어디서 나온 거예요?" },
              { who: "taeo", text: "식 뒤에 붙은 수야. x가 없어도 남는 수. 그게 나중에 절편이 된다." },
              { who: "sion", text: "절편… 손잡이 두 개 중에 하나요?" },
              { who: "taeo", text: "그래. 항로도 방에서 값표를 먼저 보자." },
            ],
            explanation: `
              <h4>함수와 함숫값</h4>
              <p><b>함수</b>는 x의 값 하나에 y의 값이 <b>하나로 정해지는</b> 규칙입니다. 식 ${M("y = 2x + 1")}에서
              x에 수를 넣으면 y가 하나로 정해지므로, y는 x의 함수입니다.</p>
              <p>x에 넣은 값을 식에 대입해 계산한 y의 값을 <b>함숫값</b>이라고 합니다.</p>
              <p>x = 3 → y = 2×3 + 1 = <b>7</b><br>
              x = 0 → y = 2×0 + 1 = <b>1</b></p>
              <p>x = 0일 때 남는 1은 x가 없어도 남는 수입니다. 일차함수에서 이 수가 <b>y절편</b>이 됩니다.</p>
              <p class="answer-line">정답 — x = 3일 때 y = ${K.k2}, x = 0일 때 y = ${K.k3}</p>`,
          },
          hints: [
            "x에 넣은 값을 식의 x 자리에 그대로 놓고 계산하세요. 넣은 값이 함숫값입니다.",
            "y = 2x + 1에서 2×3을 먼저 하고 뒤의 1을 마지막에 더하세요. x = 0이면 x가 붙은 항이 통째로 사라집니다.",
            "두 칸에는 7과 1을 넣습니다. x = 0일 때 남는 1이 y절편입니다.",
          ],
          next: "s1r1",
        },

        /* ─────────────────────────── S1 R1 ─────────────────────────── */
        {
          id: "s1r1", no: "01", name: "항로도", nameEn: "THE CHART",
          topic: "일차함수와 그 그래프 · 값표", clock: "23:20", bg: "./assets/img/room-chart.jpg",
          enter: [
            { who: "narr", text: "(안쪽 방. 긴 탁자 위에 항로도가 펼쳐져 있다. 종이가 젖어 물결이 지도 위로 번졌다.)" },
            { who: "narr", text: "(가로로 한 칸 갈 때마다 세로로 두 칸 올라가는 선이 지도 위에 그어져 있다.)" },
            { who: "sion", text: "이 선이 항로예요. 어제는 곧은 선이었는데, 오늘은 이렇게 기울어서 그어져 있어요." },
            { who: "taeo", text: "선이 기운 게 아니라, 지도가 기운 거야. 물이 온 쪽을 봐." },
            { who: "sion", text: "…물이 오른쪽으로 흘러요. 지도가 기울면, 배도 같이 기울어요?" },
            { who: "taeo", text: "배는 식을 따라가. 식은 안 기울어. 기운 건 우리가 보는 방향이고." },
            { who: "sion", text: "그럼 어느 쪽을 믿어야 해요." },
            { who: "taeo", text: "식을 믿어. 값표가 있으면 확인할 수 있어." },
          ],
          hotspots: [
            {
              id: "tableEdge", x: 87, y: 70, label: "값표 여백", icon: "▤",
              lines: [
                { who: "narr", text: "(항로도 옆에 값표가 붙어 있다. y = 2x − 1. 칸이 비어 있다.)" },
                { who: "narr", text: "x가 0, 1, 2, 3 … 으로 늘어나고, y 칸이 절반쯤 지워져 있다." },
                { who: "taeo", text: "x가 1 늘 때 y가 얼마나 늘어나는지. 그걸 먼저 봐." },
                { who: "sion", text: "0일 때는… −1이에요. 2×0에서 1을 빼면 −1이니까요." },
                { who: "taeo", text: "그래. 그다음부터는 규칙이 보일 거야." },
              ],
              found: "값표 여백 — y = 2x − 1. x가 0, 1, 2, 3 …으로 늘어나고 y 칸이 절반쯤 지워져 있다.",
            },
            {
              id: "cardBox", x: 63, y: 87, label: "함수 카드", icon: "▭",
              lines: [
                { who: "narr", text: "(탁자 위 카드 상자. 카드가 세 장 남아 있다.)" },
                { who: "narr", text: "『y = 2x − 1』 / 『y = 1/2x + 1』 / 『y = −x + 1』" },
                { who: "taeo", text: "셋 다 일차함수야. 차수가 1인 식. x가 하나씩 늘 때 y가 일정하게 늘어." },
                { who: "sion", text: "일정하게… 늘어나는 양이 다 섞이면 안 되는 거네요." },
                { who: "taeo", text: "맞아. 섞이면 그건 일차함수가 아니야." },
              ],
              found: "함수 카드 — y = 2x − 1 · y = 1/2x + 1 · y = −x + 1. 셋 다 차수가 1인 일차함수.",
            },
            {
              id: "earlyMemo", x: 27, y: 52, label: "『일찍 떠나면』 메모", icon: "✎",
              lines: [
                { who: "narr", text: "(지도 가장자리에 연필로 눌러쓴 메모가 있다. 흘려 쓴 손글씨.)" },
                { who: "narr", text: "『일찍 떠나면, 기다리는 동안 아무것도 못 한다.』" },
                { who: "sion", text: "…이거 제 글씨예요. 근데 저는 이걸 안 썼어요." },
                { who: "taeo", text: "또 기억이 없어?" },
                { who: "sion", text: "네. 근데 손은 기억해요. 쓰는 동안 손이 아팠어요." },
                { who: "narr", text: "(메모 아래에 손톱으로 긁은 자국이 있다. 세 번쯤 다시 쓴 흔적.)" },
              ],
              found: "『일찍 떠나면』 메모 — 시온의 필체. 본인은 쓴 기억이 없다. 세 번쯤 다시 쓴 흔적.",
            },
            {
              id: "valueTable", x: 50, y: 58, label: "값표 장치", icon: "▣",
              openPuzzle: true,
              lines: [
                { who: "narr", text: "(값표 아래에 다이얼 두 개가 있다. 하나는 y의 값, 하나는 늘어나는 양.)" },
                { who: "sion", text: "값표를 채워야 지도가 펴져요. 제가 읽어 볼게요." },
                { who: "taeo", text: "천천히. x가 1 늘 때 y가 얼마나 늘었는지, 두 칸만 보면 돼." },
              ],
            },
            {
              id: "door1", x: 95, y: 42, label: "기울기 레일", icon: "▯",
              ifSolved: true,
              lines: [
                { who: "narr", text: "(값표의 마지막 칸이 차고, 지도가 탁자 위에서 펴진다. 안쪽에서 쇠가 미끄러지는 소리.)" },
                { who: "sion", text: "레일이에요. 배를 저기 걸어요." },
                { who: "taeo", text: "기울기를 맞춰야 해. 손잡이가 레일 끝에 있어." },
              ],
              goto: "s1r2",
            },
          ],
          clues: ["tableEdge", "cardBox", "earlyMemo"],
          exitHotspot: "door1",
          fabLabel: "값표 채우기",
          puzzle: {
            type: "fields",
            title: "값표 장치", sub: "VALUE TABLE DIAL", icon: "▣",
            lead: "값표를 채워 지도를 펴세요. 식은 y = 2x − 1 입니다.",
            dataNote: `${M("y = 2x − 1")} &nbsp;·&nbsp; x : 0, 1, 2, 3, 4 …`,
            fields: [
              {
                key: "a", label: "x = 4일 때 y의 값 (숫자만)", answer: K.k4, width: 3, example: "숫자만",
                traps: {
                  "8": { who: "taeo", text: "2×4에서 멈췄어. 식 뒤의 −1을 아직 안 뺐어." },
                  "6": { who: "sion", text: "2×4는 8이에요. 거기서 1을 빼면 7이에요." },
                  "5": { who: "taeo", text: "x가 3일 때의 값이야. 물어본 건 4일 때." },
                },
              },
              {
                key: "b", label: "x가 1 늘 때 y가 늘어나는 양 (숫자만)", answer: K.k5, width: 3, example: "숫자만",
                traps: {
                  "1": { who: "taeo", text: "x가 1 늘 때야. y가 1 늘면 식이 y = x − 1이 돼. x 앞의 수를 봐." },
                  "-1": { who: "sion", text: "뒤에 붙은 −1은 y절편이에요. 늘어나는 양이 아니에요." },
                },
              },
            ],
            wrong: { who: "taeo", text: "x를 하나씩 넣어 봐. 0일 때 −1, 1일 때 1, 2일 때 3 … 같은 폭으로 늘어나." },
            solveLines: [
              { who: "narr", text: "(값표의 칸이 차례로 차고, 지도가 탁자 위에서 활짝 펴진다.)" },
              { who: "taeo", text: "x가 0일 때 −1, 1일 때 1, 2일 때 3, 3일 때 5, 4일 때 7." },
              { who: "sion", text: "한 칸마다 두 개씩 늘어요. 똑같이." },
              { who: "taeo", text: "그 똑같은 폭이 기울기야. 이 항로에서는 2." },
              { who: "sion", text: "…그럼 제가 두 번 간 섬도, 폭이 달랐던 거예요?" },
              { who: "taeo", text: "아마. 레일에서 직접 맞춰 보자." },
            ],
            explanation: `
              <h4>일차함수와 그 그래프 — 값표</h4>
              <p>${M("y = 2x − 1")}은 <b>일차함수</b>입니다. y = (일차식) 꼴, 즉 x의 차수가 1인 함수입니다.</p>
              <p>x에 0, 1, 2, 3, 4를 차례로 넣으면 y는 −1, 1, 3, 5, <b>7</b>이 됩니다.
              x가 1 늘어날 때 y는 항상 <b>2</b>씩 늘어납니다.</p>
              <p>이렇게 늘어나는 폭이 일정하기 때문에 그래프가 <b>직선</b>이 됩니다.
              식에서 x 앞에 붙은 수가 그 폭, 곧 <b>기울기</b>입니다.</p>
              <p class="answer-line">정답 — x = 4일 때 y = ${K.k4}, x가 1 늘 때 y는 ${K.k5}만큼 늘어난다</p>`,
          },
          hints: [
            "값표를 채우세요. x에 0, 1, 2, 3, 4를 차례로 넣으면 y가 일정한 폭으로 늘어납니다.",
            "x = 4일 때는 2×4를 한 뒤 1을 빼세요. x가 1 늘 때 y가 얼마나 늘었는지는 x = 0일 때와 x = 1일 때의 값을 서로 빼서 보면 됩니다.",
            "두 칸에는 7과 2를 넣습니다. 2는 식에서 x 앞에 붙은 수, 곧 기울기입니다.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── S1 R2 ─────────────────────────── */
        {
          id: "s1r2", no: "02", name: "기울기 레일", nameEn: "THE SLOPE RAIL",
          topic: "기울기", clock: "23:40", bg: "./assets/img/room-rail.jpg",
          enter: [
            { who: "narr", text: "(안쪽 방. 물 위로 쇠레일이 비스듬히 걸려 있다. 레일 끝에 배 한 척이 매여 있다.)" },
            { who: "narr", text: "(레일 아래로 눈금이 새겨져 있고, 손잡이가 하나. 손잡이를 돌리면 레일이 기운다.)" },
            { who: "sion", text: "여기서 두 번 미끄러졌어요. 손잡이를 잡았는데, 배가 반대로 갔어요." },
            { who: "taeo", text: "기울기를 반대로 넣으면 배도 반대로 가. 위아래를 뒤집으면 그렇게 돼." },
            { who: "sion", text: "위아래를 뒤집으면… 가로와 세로를 바꾼 거예요?" },
            { who: "taeo", text: "그래. 기울기는 세로의 증가를 가로의 증가로 나눈 값이야. 뒤집으면 다른 수가 돼." },
            { who: "sion", text: "제가 먼저 잡아도 돼요? 이번엔 제 손으로 맞춰 보고 싶어요." },
            { who: "taeo", text: "잡아. 대신 손을 떼지 마. 도착할 때까지." },
          ],
          hotspots: [
            {
              id: "railGauge", x: 44, y: 90, label: "레일 각도 눈금", icon: "▤",
              lines: [
                { who: "narr", text: "(레일 옆 철판에 눈금이 새겨져 있다. 가로 1, 세로 1, 2, 3…)" },
                { who: "narr", text: "『가로 1에 세로 2 — 이 항로의 기울기』" },
                { who: "taeo", text: "가로로 하나 갈 때 세로로 둘. 그러니까 기울기는 2야." },
                { who: "sion", text: "2를 뒤집으면 1/2이에요. 그게 제가 넣은 값이에요." },
                { who: "taeo", text: "그래서 네 배는 위로 조금 가고 오른쪽으로 많이 갔어. 섬이 아니라 물 위에 닿았지." },
              ],
              found: "레일 각도 눈금 — 가로 1에 세로 2. 이 항로의 기울기는 2. 뒤집으면 1/2이 되어 다른 길이 된다.",
            },
            {
              id: "handAgain", x: 24, y: 48, label: "손잡이의 자국", icon: "✛",
              lines: [
                { who: "narr", text: "(손잡이를 만지자, 자국이 손바닥에 잡힌다. 두 겹이다. 작은 것과, 더 작은 것.)" },
                { who: "sion", text: "…두 겹이에요. 제가 두 번 잡았어요." },
                { who: "taeo", text: "두 번 다 기울기를 잘못 넣었고." },
                { who: "sion", text: "네. 한 번은 1/2, 한 번은 3을 넣었어요. 3은… 절편인 줄 알았어요." },
                { who: "taeo", text: "손잡이가 두 개야. 하나는 기울기, 하나는 절편. 섞으면 배가 엉뚱한 데 닿아." },
              ],
              found: "손잡이의 자국 — 두 번 다 잘못 잡았다. 한 번은 1/2, 한 번은 3(절편과 혼동).",
            },
            {
              id: "oarPosture", x: 55, y: 30, label: "시온의 노 젓는 자세", icon: "◇",
              lines: [
                { who: "narr", text: "(레일 옆에 노가 세워져 있다. 손잡이에 시온의 손때가 묻어 있다. 노를 젓던 방향이 한쪽으로 쏠려 있다.)" },
                { who: "sion", text: "바다가 기울어서, 노를 저어도 자리가 안 돌아왔어요." },
                { who: "taeo", text: "물이 흐르는 쪽으로 계속 밀렸어. 네가 게을렀던 게 아니야." },
                { who: "sion", text: "…그럼 저는 두 번 다, 열심히 갔는데 틀린 거예요?" },
                { who: "taeo", text: "열심히 간 것과 닿은 것은 달라. 기울기가 맞아야 닿아." },
              ],
              found: "시온의 노 젓는 자세 — 노를 젓던 방향이 한쪽으로 쏠려 있다. 물이 흐르는 쪽으로 밀렸다.",
            },
            {
              id: "railHandle", x: 13, y: 86, label: "기울기 손잡이", icon: "▣",
              openPuzzle: true,
              lines: [
                { who: "narr", text: "(손잡이를 잡는다. 놋쇠가 차갑다. 레일이 손끝에서 조금씩 기운다.)" },
                { who: "sion", text: "항로도에 적힌 식은 y = 2x + 3이에요. 기울기와 절편, 둘 중에 뭘 돌려요?" },
                { who: "taeo", text: "기울기. 손잡이의 오른쪽 눈금이 기울기야." },
              ],
            },
            {
              id: "door2", x: 93, y: 42, label: "절편 부두", icon: "▯",
              ifSolved: true,
              lines: [
                { who: "narr", text: "(배가 레일 끝에 닿는다. 물이 잠깐 멈춘 것처럼 조용해진다.)" },
                { who: "sion", text: "닿았어요… 제 손으로 닿았어요." },
                { who: "taeo", text: "다음은 절편이야. 여기서 기울기를 맞췄으니, 출발점을 맞춰야 해." },
              ],
              goto: "s1r3",
            },
          ],
          clues: ["railGauge", "handAgain", "oarPosture"],
          exitHotspot: "door2",
          fabLabel: "기울기 손잡이 돌리기",
          puzzle: {
            type: "slopeRail",
            title: "기울기 레일", sub: "SLOPE HANDLE", icon: "✛",
            lead: "항로도에 적힌 식은 y = 2x + 3 입니다. 손잡이를 돌려 기울기를 맞추면 배가 부두로 흘러갑니다.",
            equation: { a: 2, b: 3 },
            detents: [-2, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3],
            target: K.k6,
            dockX: 2,
            after: {
              prompt: "부두에 닿았습니다. 가로로 2만큼 가는 동안 y는 얼마나 늘었습니까? (숫자만)",
              field: { key: "dy", label: "y의 증가량 (숫자만)", answer: K.k15, width: 3, example: "숫자만" },
              traps: {
                "2": { who: "taeo", text: "2는 기울기야. 물어본 건 그동안 y가 늘어난 양. x가 2 늘면 y는 2씩 두 번, 곧 4만큼 늘어." },
                "7": { who: "sion", text: "7은 도착한 자리의 y예요. 늘어난 양은 출발한 3에서 빼야 해요." },
              },
              wrong: { who: "taeo", text: "출발한 자리와 도착한 자리를 봐. 3에서 7까지. 차이가 늘어난 양이야." },
            },
            traps: {
              "-2": { who: "taeo", text: "부호가 반대야. 이 항로는 오른쪽으로 갈 때 위로 올라가. 물이 흐르는 쪽을 봐." },
              "-0.5": { who: "sion", text: "마이너스면 물 반대로 가요. 저번에 그렇게 갔어요." },
              "-1": { who: "taeo", text: "음수 기울기는 오른쪽으로 갈 때 내려가는 길이야. 이 항로는 올라가." },
              "0": { who: "taeo", text: "0이면 수평이야. 배가 위로 못 가. 식의 x 앞의 수를 봐." },
              "0.5": { who: "sion", text: "1/2… 제가 넣었던 값이에요. 가로와 세로를 바꾼 거예요." },
              "1": { who: "taeo", text: "1이면 가로 하나에 세로 하나야. 이 항로는 세로가 둘씩 올라가." },
              "1.5": { who: "taeo", text: "조금 모자라. 레일 눈금을 다시 봐. 가로 1에 세로 2." },
              "3": { who: "sion", text: "3은 절편이에요. 식 뒤에 붙은 수. 기울기가 아니에요." },
              "2.5": { who: "taeo", text: "조금 넘었어. 손잡이를 한 칸 되돌려." },
            },
            wrong: { who: "taeo", text: "배가 레일을 벗어났다. 식의 x 앞의 수를 다시 봐." },
            solveLines: [
              { who: "narr", text: "(손잡이가 두 칸 돌고, 레일이 물 위로 곧게 걸린다. 배가 미끄러져 내려간다.)" },
              { who: "taeo", text: "기울기 2. 가로로 2 갈 때 세로로 4 올라갔어. 3에서 7." },
              { who: "sion", text: "4를 2로 나누면 2예요. 그게 기울기고요." },
              { who: "taeo", text: "그래. 기울기는 (y의 증가) ÷ (x의 증가). 위아래를 뒤집으면 다른 수가 돼." },
              { who: "sion", text: "…두 번 다, 뒤집어서 갔어요." },
              { who: "narr", text: "(손잡이 옆에서 놋쇠 키 하나가 떨어진다. 기울기 눈금이 새겨져 있다.)" },
            ],
            reward: "handle",
            explanation: `
              <h4>기울기</h4>
              <p>일차함수 ${M("y = ax + b")}의 그래프에서 <b>기울기</b>는 a입니다.
              x가 1만큼 늘어날 때 y가 얼마나 늘어나는지를 나타냅니다.</p>
              <p>두 점을 지날 때는 <b>기울기 = (y의 증가량) ÷ (x의 증가량)</b>으로 구합니다.</p>
              <p>y = 2x + 3 에서 x가 0에서 2로 갈 때 y는 3에서 7로 갑니다.
              y의 증가량은 7 − 3 = <b>4</b>, x의 증가량은 2 − 0 = 2 이므로 기울기는 4 ÷ 2 = <b>2</b>입니다.</p>
              <p class="answer-line">정답 — 기울기 ${K.k6} · y의 증가량 ${K.k15}</p>`,
          },
          hints: [
            "식 y = 2x + 3 에서 x 앞에 붙은 수가 기울기입니다. 손잡이의 오른쪽 눈금을 그 수에 맞추세요.",
            "손잡이를 맞춘 뒤에는 레일 위 두 자리를 보세요. 가로가 0에서 2로 갈 때 y는 3에서 식에 넣은 값까지 올라가고, 늘어난 양은 도착한 y에서 출발한 y를 뺀 값입니다.",
            "기울기는 2입니다. 부두에 닿을 때 y는 3에서 7로 늘어나므로 증가량은 4입니다.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── S1 R3 ─────────────────────────── */
        {
          id: "s1r3", no: "03", name: "절편 부두", nameEn: "THE INTERCEPT PIER",
          topic: "절편 · 두 점으로 식 구하기", clock: "23:55", bg: "./assets/img/room-pier.jpg",
          enter: [
            { who: "narr", text: "(절편 부두. 말뚝이 줄지어 박혀 있고, 말뚝마다 번호가 새겨져 있다.)" },
            { who: "narr", text: "(부두 끝 탁자에 종이와 자가 놓여 있다. 자에는 눈금이 아주 촘촘하다.)" },
            { who: "sion", text: "여기가 절편 부두예요. 배가 출발하는 자리를 정하는 곳이에요." },
            { who: "taeo", text: "출발 자리가 y절편이야. x가 0일 때의 y. 물가에서 배가 서는 높이." },
            { who: "sion", text: "그럼 x절편은요?" },
            { who: "taeo", text: "y가 0일 때의 x. 배가 물에 닿는 자리야. 둘 다 절편인데, 서로 다른 자리지." },
            { who: "sion", text: "이름이 비슷해서 자꾸 섞여요." },
            { who: "taeo", text: "섞이면 배가 물 밖에 서. 자로 두 점을 찍어 보면 헷갈리지 않아." },
          ],
          hotspots: [
            {
              id: "postNo", x: 42, y: 36, label: "부두 말뚝 번호", icon: "▤",
              lines: [
                { who: "narr", text: "(말뚝마다 번호가 새겨져 있다. 0, 1, 2, 3 … 세로로도 번호가 있다.)" },
                { who: "taeo", text: "가로 말뚝이 x, 세로 말뚝이 y야. 배는 두 번호가 만나는 자리에 선다." },
                { who: "sion", text: "0번 말뚝이 물가예요. 거기서 세로로 세 칸 올라가면…" },
                { who: "taeo", text: "그게 y절편 3인 자리야." },
              ],
              found: "부두 말뚝 번호 — 가로가 x, 세로가 y. 두 번호가 만나는 자리에 배가 선다. 0번 말뚝이 물가.",
            },
            {
              id: "signBoard", x: 16, y: 30, label: "부두 표지", icon: "▭",
              lines: [
                { who: "narr", text: "(말뚝에 나무 표지가 못으로 박혀 있다. 활자로 찍혀 있다.)" },
                { who: "narr", text: "『이 부두의 항로 — y = 2x + 3』" },
                { who: "sion", text: "여기 3이 절편이에요? 아까 제가 기울기라고 넣었던 그 3이요?" },
                { who: "taeo", text: "그래. 아까는 3을 기울기 자리에 넣었고, 지금은 절편 자리에 있어. 자리가 다르면 뜻도 달라." },
              ],
              found: "부두 표지 — 『이 부두의 항로 y = 2x + 3』. 뒤의 3이 y절편.",
            },
            {
              id: "twoDots", x: 22, y: 74, label: "종이 위의 두 점", icon: "◇",
              lines: [
                { who: "narr", text: "(탁자 위 종이에 점 두 개가 찍혀 있다. (0, 1)과 (2, 5).)" },
                { who: "sion", text: "누가 점을 찍어 놨어요. 두 개만." },
                { who: "taeo", text: "두 점만 있으면 직선이 하나로 정해져. 기울기도 절편도 나와." },
                { who: "sion", text: "두 점으로… 식을 만들 수 있어요?" },
                { who: "taeo", text: "기울기부터. 가로로 2 갈 때 세로로 4 올라갔어." },
              ],
              found: "종이 위의 두 점 — (0, 1)과 (2, 5). 두 점이면 직선이 하나로 정해진다.",
            },
            {
              id: "rulerTable", x: 33, y: 84, label: "두 점 자", icon: "▣",
              openPuzzle: true,
              lines: [
                { who: "narr", text: "(자가 탁자에 놓여 있다. 끝에 바늘이 하나. 점을 찍으면 자가 그 두 점을 이어 준다.)" },
                { who: "sion", text: "제가 찍어 볼게요. 두 점을요?" },
                { who: "taeo", text: "종이에 찍힌 두 점을 그대로 찍어. 그리고 자가 어디를 지나는지 봐." },
              ],
            },
            {
              id: "door3", x: 76, y: 22, label: "등대 창", icon: "▯",
              ifSolved: true,
              lines: [
                { who: "narr", text: "(자가 마지막 눈금에서 멈춘다. 부두 끝 등대의 창에 불이 들어온다.)" },
                { who: "sion", text: "등대예요. 자정까지 십 분도 안 남았어요." },
                { who: "taeo", text: "마지막 자물쇠가 거기 있어. 기울기 하나로 잠겨 있어." },
              ],
              goto: "s1r4",
            },
          ],
          clues: ["postNo", "signBoard", "twoDots"],
          exitHotspot: "door3",
          fabLabel: "두 점 자로 재기",
          puzzle: {
            type: "twoPointRuler",
            title: "두 점 자", sub: "TWO-POINT RULER", icon: "⟋",
            lead: "종이에 찍힌 두 점을 자로 이으세요. 자가 기울기를 읽어 주지만, y절편은 직접 읽어야 합니다.",
            points: [
              { x: 0, y: 1, label: "A" },
              { x: 2, y: 5, label: "B" },
              { x: 0, y: 5, label: "C" },
              { x: 3, y: 1, label: "D" },
              { x: 4, y: 3, label: "E" },
              { x: 1, y: 4, label: "F" },
            ],
            pair: [0, 1],
            ruleTip: "두 점을 차례로 누르세요 (0/2)",
            wrongPair: { who: "sion", text: "자가 두 점을 벗어났어요. 종이에 찍힌 점은 (0, 1)과 (2, 5)예요." },
            fields: [
              {
                key: "eq", label: "두 점을 지나는 일차함수의 식 (예: y=3x+2)", answer: K.k8, width: 18, example: "예: y=3x+2", expr: true,
                trapExprs: {
                  "y=x+5": { who: "sion", text: "그건 두 점 중 하나만 지나요. 다른 점을 넣어 보면 안 맞아요." },
                  "y=2x+5": { who: "taeo", text: "5는 점의 y 좌표야. x가 0일 때 y는 1이야. 절편을 다시 읽어." },
                  "y=2x": { who: "sion", text: "절편이 0이면 원점을 지나요. 이 직선은 y축을 1에서 지나요." },
                  "y=1/2x+1": { who: "taeo", text: "가로 2에 세로 4야. 4÷2는 2지, 1/2이 아니야." },
                },
              },
              {
                key: "icpt", label: "부두 표지 y = 2x + 3 에서 y절편 (숫자만)", answer: K.k7, width: 3, example: "숫자만",
                traps: {
                  "2": { who: "taeo", text: "2는 기울기야. x 앞의 수. 절편은 뒤에 붙은 수." },
                  "-3": { who: "sion", text: "부호는 그대로예요. +3이에요." },
                  "0": { who: "sion", text: "y절편은 x가 0일 때의 y예요. 0이 아니라 3이에요." },
                },
              },
            ],
            wrong: { who: "taeo", text: "식에 두 점을 넣어 봐. 두 점 다 만족해야 그 직선이야." },
            solveLines: [
              { who: "narr", text: "(자가 두 점을 곧게 잇는다. 눈금이 기울기를 읽어 내고, y축을 지나는 자리에 표가 선다.)" },
              { who: "taeo", text: "가로로 2 갈 때 세로로 4. 기울기는 2." },
              { who: "sion", text: "y축은 1에서 지나요. 그러니까 y = 2x + 1." },
              { who: "taeo", text: "그래. 두 점이면 식이 하나로 정해져." },
              { who: "sion", text: "…이제 절편이 안 헷갈려요. 자리가 달라서요." },
              { who: "narr", text: "(자가 접히며 주머니 크기가 된다. 시온이 그것을 태오에게 건넨다.)" },
            ],
            reward: "ruler2",
            explanation: `
              <h4>절편과 두 점으로 식 구하기</h4>
              <p><b>y절편</b>은 x = 0일 때의 y, <b>x절편</b>은 y = 0일 때의 x입니다. 이름이 비슷하지만 서로 다른 자리입니다.</p>
              <p>${M("y = 2x + 3")}의 y절편은 <b>3</b>입니다. x = 0을 넣으면 y = 3이 되기 때문입니다.</p>
              <p>두 점 (0, 1)과 (2, 5)를 지나는 직선은 이렇게 구합니다.<br>
              ① 기울기 = (5 − 1) ÷ (2 − 0) = 4 ÷ 2 = 2<br>
              ② y절편은 x = 0일 때의 y이므로 1<br>
              ③ 따라서 식은 <b>y = 2x + 1</b></p>
              <p class="answer-line">정답 — y = 2x + 3의 y절편 ${K.k7} · 두 점을 지나는 식 ${K.k8}</p>`,
          },
          hints: [
            "두 점 사이에서 기울기를 먼저 구하세요. y의 증가량을 x의 증가량으로 나눕니다.",
            "(0, 1)에서 (2, 5)로 갈 때 y가 얼마나 늘었는지, x가 얼마나 늘었는지 세어 보세요. 그 둘을 나누면 기울기이고, 직선이 y축을 지나는 자리를 읽으면 절편입니다.",
            "식은 y = 2x + 1 입니다. y = 2x + 3 의 y절편은 3입니다.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── S1 R4 ─────────────────────────── */
        {
          id: "s1r4", no: "04", name: "등대 창", nameEn: "THE LIGHTHOUSE WINDOW",
          topic: "마지막 자물쇠 · 기울기", clock: "23:59", bg: "./assets/img/room-lighthouse.jpg",
          enter: [
            { who: "narr", text: "(등대 안. 계단이 나선으로 올라가고, 꼭대기 창에 유리가 끼워져 있다.)" },
            { who: "narr", text: "(창틀에 금고가 붙어 있다. 유리에 숫자가 아니라 직선 하나가 새겨져 있다.)" },
            { who: "sion", text: "자정까지 일 분이에요." },
            { who: "taeo", text: "유리에 새긴 직선이 자물쇠야. 이 직선의 기울기를 넣어야 열려." },
            { who: "sion", text: "점 두 개가 있어요. (0, −1)과 (3, 5)." },
            { who: "taeo", text: "그럼 기울기 하나만 구하면 돼. 세로의 증가를 가로의 증가로 나눠." },
            { who: "sion", text: "제가 넣을게요. 이번엔 뒤집지 않고요." },
            { who: "narr", text: "(창밖에서 등대 불빛이 한 번 돈다. 물이 아직 기울어 있다.)" },
          ],
          hotspots: [
            {
              id: "glassEtch", x: 52, y: 22, label: "유리의 각인", icon: "◈",
              lines: [
                { who: "narr", text: "(유리에 직선이 새겨져 있다. 직선 위에 점 두 개. (0, −1)과 (3, 5).)" },
                { who: "taeo", text: "가로로 3 갈 때 세로로 6 올라갔어. −1에서 5까지." },
                { who: "sion", text: "6을 3으로 나누면… 2예요." },
                { who: "narr", text: "(유리 옆면에 점 세 개가 새겨져 있다. 손잡이 옆면의 점과 같은 자리.)" },
              ],
              found: "유리의 각인 — 직선 위의 두 점 (0, −1), (3, 5). 가로 3에 세로 6. 옆면에 점 세 개.",
            },
            {
              id: "frameCrack", x: 33, y: 34, label: "창틀의 흠", icon: "◇",
              lines: [
                { who: "narr", text: "(창틀에 손톱으로 긁은 흠이 있다. 지우고 다시 긁은 자국이 겹겹이다.)" },
                { who: "narr", text: "『6 ÷ 3 = 2』 그리고 그 위에 『3 ÷ 6』 을 긁었다가 다시 지웠다." },
                { who: "sion", text: "누가 여기서 헷갈렸어요. 두 번은 넘게." },
                { who: "taeo", text: "뒤집은 계산이야. 위아래를 바꾸면 1/2이 되지." },
                { who: "sion", text: "…저 같은 사람이 또 있었어요?" },
              ],
              found: "창틀의 흠 — 『6 ÷ 3 = 2』와 지운 『3 ÷ 6』. 누가 여러 번 뒤집어 계산했다.",
            },
            {
              id: "lightLog", x: 37, y: 46, label: "등대 기록", icon: "▤",
              lines: [
                { who: "narr", text: "(등대 기록장. 오늘 새벽 기록이 한 줄 있다.)" },
                { who: "narr", text: "『05:00 — 물이 기울었다. 배는 곧게 갔다. 길이 휘었다.』" },
                { who: "taeo", text: "배는 곧게 갔고, 길이 휘었다. 그 말이 맞아." },
                { who: "sion", text: "그럼 저는 곧게 갔는데, 길이 휘어서 엉뚱한 데 닿은 거예요?" },
                { who: "taeo", text: "아직은 그렇게밖에 말 못 해. 창을 열고 나면 알 거야." },
              ],
              found: "등대 기록 — 『05:00 물이 기울었다. 배는 곧게 갔다. 길이 휘었다.』",
            },
            {
              id: "lockWin", x: 87, y: 42, label: "등대 창 금고", icon: "▣",
              openPuzzle: true,
              lines: [
                { who: "narr", text: "(금고 앞에 섰다. 유리에 새긴 직선이 등대 불빛에 반짝인다.)" },
                { who: "sion", text: "기울기를 넣는 자리예요. 한 칸뿐이에요." },
                { who: "taeo", text: "천천히. 세로의 증가, 가로의 증가. 순서를 지켜." },
              ],
            },
          ],
          clues: ["glassEtch", "frameCrack", "lightLog"],
          fabLabel: "등대 창 열기",
          puzzle: {
            type: "fields",
            title: "등대 창 금고", sub: "SLOPE LOCK", icon: "▣",
            lead: "유리에 새긴 직선의 기울기를 넣으세요. 이 값이 2단계 입장 암호의 마지막 숫자가 됩니다.",
            dataNote: `두 점 ${M("(0, −1)")} · ${M("(3, 5)")} 를 지나는 직선`,
            fields: [
              {
                key: "a", label: "이 직선의 기울기 (숫자만)", answer: K.k9, width: 3, example: "숫자만",
                traps: {
                  "6": { who: "taeo", text: "6은 y의 증가량이야. 가로의 증가량으로 나눠야 기울기야." },
                  "3": { who: "sion", text: "3은 x의 증가량이에요. 나누는 쪽이에요." },
                  "0.5": { who: "taeo", text: "뒤집었어. 위아래를 바꾸면 1/2이 되지. 세로 ÷ 가로야." },
                  "1/2": { who: "taeo", text: "뒤집었어. 위아래를 바꾸면 1/2이 되지. 세로 ÷ 가로야." },
                  "-2": { who: "sion", text: "직선이 오른쪽으로 가면서 올라가요. 부호는 양수예요." },
                },
              },
            ],
            wrong: { who: "taeo", text: "−1에서 5까지. 그다음 0에서 3까지. 두 증가량을 나눠." },
            solveLines: [
              { who: "narr", text: "(금고가 두 번 돌고, 창이 안쪽으로 열린다. 찬 바람이 들어온다.)" },
              { who: "taeo", text: "기울기 2. 6 ÷ 3." },
              { who: "sion", text: "열렸어요. 자정이에요." },
              { who: "narr", text: "(창밖. 배가 부두에 닿아 있다. 배는 곧게 갔는데, 부두가 조금 비뚤어 보인다.)" },
              { who: "taeo", text: "…닿았어. 늦지 않았어." },
              { who: "narr", text: "(항로의 마지막 구간이 하얗게 비어 있다. 오늘의 장은 아직 다 읽히지 않았다.)" },
            ],
            reward: "lighthouse",
            explanation: `
              <h4>두 점으로 기울기 구하기</h4>
              <p>기울기 = (y의 증가량) ÷ (x의 증가량) = <b>(y₂ − y₁) ÷ (x₂ − x₁)</b></p>
              <p>두 점 (0, −1), (3, 5)에서<br>
              y의 증가량 = 5 − (−1) = <b>6</b><br>
              x의 증가량 = 3 − 0 = <b>3</b><br>
              기울기 = 6 ÷ 3 = <b>${K.k9}</b></p>
              <p>순서를 뒤집어 3 ÷ 6을 하면 1/2이 되어 다른 값이 됩니다. 세로를 위, 가로를 아래에 두세요.</p>
              <p class="answer-line">정답 — 기울기 ${K.k9}</p>`,
          },
          hints: [
            "두 점의 y 차이를 x 차이로 나눕니다. (−1)에서 5까지가 y의 증가량입니다.",
            "y의 증가량은 5 − (−1) = 6, x의 증가량은 3 − 0 = 3입니다. 6 ÷ 3을 하세요.",
            "기울기는 2입니다. 이 숫자가 2단계 입장 암호의 마지막 자리입니다.",
          ],
          next: null,
        },
      ],

      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "닿은 자리",
        bg: "./assets/img/ending-normal.jpg",
        cuts: [
          { img: "./assets/img/ending-normal.jpg", cap: "배가 부두에 닿는다. 열두 분 늦지 않게." },
          { img: "./assets/cutscene/normal-2.jpg", cap: "시온이 손잡이를 놓는다. 손바닥에 자국이 남는다." },
        ],
        letterTitle: "시온의 쪽지",
        letter: [
          "닿았어요. 두 번 틀리고 세 번째에.",
          "제 시간은 맞았어요. 틀린 건 자리였어요.",
          "선생님이 말했어요. 늦는 것보다 못 닿는 게 나쁘다고.",
          "",
          "— 시온",
        ],
        note: "배는 닿았다. 그런데 항로의 마지막 구간이 하얗다. 오늘의 장은 아직 다 읽히지 않았다. 등대 창 유리에 점 세 개가 새겨져 있다.",
        outro: "태오는 배의 밧줄을 말뚝에 걸었다. 밧줄이 두 번 감겼다. 열두 분의 여유가 그 두 번을 만들었다.",
      },
      recap: [
        { title: "함수와 함숫값", body: "y = 2x + 1에서 x = 3이면 y = 7, x = 0이면 y = 1. x 하나에 y가 하나로 정해진다." },
        { title: "일차함수와 값표", body: "y = 2x − 1은 x가 1 늘 때 y가 2씩 는다. 그래서 그래프가 직선이 된다." },
        { title: "기울기", body: "기울기 = (y의 증가량) ÷ (x의 증가량). y = 2x + 3의 기울기는 2, 두 점 (0,−1)·(3,5)는 6÷3 = 2." },
        { title: "y절편·x절편", body: "y절편은 x = 0일 때의 y, x절편은 y = 0일 때의 x. y = 2x + 3의 y절편은 3." },
        { title: "두 점으로 식 구하기", body: "(0, 1)과 (2, 5) → 기울기 (5−1)÷(2−0) = 2, y절편 1 → y = 2x + 1." },
      ],
    },

    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 기운 바다",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 00:00", name: "기운 바다", topic: "기울기 뒤집기 · x절편 · 평행 · 일차함수 판별" },
      rooms: [
        /* ─────────────────────────── S2 R1 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "기운 바다", nameEn: "THE TILTED SEA",
          topic: "기울기 뒤집기 · x절편", clock: "00:00", bg: "./assets/img/room-sea.jpg",
          enter: [
            { who: "narr", text: "(창을 나서자 배가 물 위에 있다. 부두는 뒤에 있다. 그런데 물이 아직 기울어 있다.)" },
            { who: "taeo", text: "이상해. 기울기를 맞췄는데 물이 안 돌아와." },
            { who: "sion", text: "저기 봐요. 배는 곧게 가는데, 지나온 자리가 휘어 있어요." },
            { who: "narr", text: "(배의 항적이 물 위에 남아 있다. 곧은 선이 아니다. 오른쪽으로 완만하게 휘었다.)" },
            { who: "taeo", text: "기울기가 바뀐 게 아니야. 바다가 기운 거야." },
            { who: "harin", text: "읽어 줄 사람이 없으면, 지우는 게 낫지 않아요?" },
            { who: "sion", text: "…또 그 목소리예요." },
            { who: "taeo", text: "무시해. 지금은 계산이 먼저야. 물 위의 두 점을 다시 봐." },
            { who: "narr", text: "(물 위에 점 두 개가 떠 있다. (0, 2)와 (4, 10). 배가 지나간 자리다.)" },
            { who: "taeo", text: "그리고 저기… 절편 부두의 표지가 물에 비쳐 있어. y = 4x − 7." },
          ],
          hotspots: [
            {
              id: "bowAngle", x: 46, y: 38, label: "뱃머리의 각도", icon: "◇",
              lines: [
                { who: "narr", text: "(뱃머리에 각도기가 달려 있다. 배는 스스로를 기준으로 곧게 보고 있다.)" },
                { who: "taeo", text: "배는 자기가 곧다고 믿어. 기울기를 따라가니까." },
                { who: "sion", text: "그럼 틀린 건 배가 아니에요?" },
                { who: "taeo", text: "배가 따라가는 식이 곧으면, 배도 곧아. 문제는 물이야." },
              ],
              found: "뱃머리의 각도 — 배는 스스로를 곧다고 본다. 기울기를 따라가기 때문이다.",
            },
            {
              id: "wakeCurve", x: 58, y: 62, label: "휘어진 항적", icon: "▤",
              lines: [
                { who: "narr", text: "(물 위의 항적을 손으로 짚는다. 곧게 간 배가 남긴 선이 오른쪽으로 휘었다.)" },
                { who: "narr", text: "지나온 자리에 점이 찍혀 있다. (0, 2), 그리고 (4, 10)." },
                { who: "sion", text: "가로로 4 갈 때 세로로 8 올라갔어요. 8을 4로 나누면 2예요." },
                { who: "taeo", text: "그게 이 자리의 기울기야. 뒤집으면 1/2이 되고." },
                { who: "sion", text: "제가 두 번 넣은 값이에요." },
              ],
              found: "휘어진 항적 — 물 위의 두 점 (0, 2), (4, 10). 가로 4에 세로 8. 기울기는 2.",
            },
            {
              id: "secondLog", x: 22, y: 68, label: "시온의 두 번째 항로", icon: "▤",
              lines: [
                { who: "narr", text: "(시온의 일지 두 번째 장이 물에 젖어 떠 있다. 글씨가 번졌다.)" },
                { who: "narr", text: "『2차 — 기울기를 반으로 줄였다. 1/2. 도착 21:58. 섬 이름 없음.』" },
                { who: "sion", text: "반으로 줄이면 덜 휠 줄 알았어요. 근데 더 휘었어요." },
                { who: "taeo", text: "기울기를 줄이면 완만해지는 게 아니라, 가로로 길어져. 도착 자리가 달라져." },
                { who: "sion", text: "…그럼 저는 두 번 다, 다른 방식으로 틀린 거네요." },
              ],
              found: "시온의 두 번째 항로 — 기울기를 1/2로 줄여 다시 갔다. 더 휘었고, 또 이름 없는 섬이었다.",
            },
            {
              id: "seaPoints", x: 62, y: 55, label: "물 위의 두 점", icon: "▣",
              openPuzzle: true,
              lines: [
                { who: "narr", text: "(물 위에 놋쇠 표 두 개가 떠 있다. 표를 누르면 계산대가 올라온다.)" },
                { who: "taeo", text: "기울기와 x절편. 이 두 개면 물이 왜 기운 건지 알 수 있어." },
                { who: "sion", text: "x절편은… y가 0일 때의 x예요. 표지에 적힌 −7이 아니고요." },
              ],
            },
            {
              id: "door2", x: 93, y: 40, label: "절편 부두 쪽", icon: "▯",
              ifSolved: true,
              lines: [
                { who: "narr", text: "(계산대의 두 칸이 차고, 물 위에 자 하나가 떠오른다.)" },
                { who: "sion", text: "두 점 자예요. 물 위에 떠 있어요." },
                { who: "taeo", text: "같은 자로 한 번 더 재자. 이번엔 물 위의 점으로." },
              ],
              goto: "s2r2",
            },
          ],
          clues: ["bowAngle", "wakeCurve", "secondLog"],
          exitHotspot: "door2",
          fabLabel: "물 위의 계산대",
          puzzle: {
            type: "fields",
            title: "물 위의 계산대", sub: "SEA CALCULATOR", icon: "▣",
            lead: "기울기와 x절편을 다시 구하세요. 이 방의 함정은 2단계의 시작입니다.",
            dataNote: `물 위의 두 점 ${M("(0, 2)")} · ${M("(4, 10)")} &nbsp;|&nbsp; 표지의 식 ${M("y = 4x − 7")}`,
            fields: [
              {
                key: "a", label: "두 점 (0, 2), (4, 10)을 지나는 직선의 기울기 (숫자만)", answer: K.k10, width: 4, example: "숫자만",
                traps: {
                  "0.5": { who: "taeo", text: "뒤집었어. 가로의 증가가 아래로 가면 안 돼. 세로 8을 가로 4로 나눠." },
                  "1/2": { who: "taeo", text: "뒤집었어. 세로의 증가 8을 가로의 증가 4로 나눠. 8 ÷ 4야." },
                  "8": { who: "sion", text: "8은 y의 증가량이에요. 가로의 증가량으로 나눠야 해요." },
                  "4": { who: "sion", text: "4는 x의 증가량이에요. 나누는 쪽이에요." },
                },
              },
              {
                key: "b", label: "y = 4x − 7 의 x절편 (분수로, 예: 3/5)", answer: K.k11, width: 6, example: "예: 3/5",
                traps: {
                  "-7": { who: "taeo", text: "−7은 y절편이야. x가 0일 때의 y. x절편은 y가 0일 때의 x다." },
                  "7": { who: "sion", text: "부호가 반대예요. 4x − 7 = 0에서 7을 옮기면 4x = 7이에요." },
                  "4/7": { who: "taeo", text: "뒤집었어. 4x = 7이면 x는 7을 4로 나눈 값이야." },
                  "-7/4": { who: "taeo", text: "부호를 다시 봐. 4x = 7이야. 양수." },
                  "0": { who: "sion", text: "0은 y절편이 아니라… 여기선 아무것도 아니에요. y = 0을 넣어 x를 구해요." },
                },
              },
            ],
            wrong: { who: "taeo", text: "증가량과 절편을 따로 봐. 하나는 나누고, 하나는 0을 넣어 풀어." },
            solveLines: [
              { who: "narr", text: "(계산대의 두 칸이 차고, 물 위의 표가 가라앉는다.)" },
              { who: "taeo", text: "기울기 8 ÷ 4 = 2. x절편은 4x = 7, 그러니까 7/4." },
              { who: "sion", text: "7/4은 1.75예요. 물 위의 어딘가예요." },
              { who: "taeo", text: "부두보다 조금 앞. 배가 물에 닿는 자리." },
              { who: "sion", text: "그럼 선생님이 말한 자리… 거기가 어디예요?" },
              { who: "taeo", text: "물 위야. 배가 지나갈 수 없는 자리. 이번 장의 답은 그 자리에 있어." },
            ],
            explanation: `
              <h4>2단계 함정 — 뒤집기와 절편</h4>
              <p><b>기울기 뒤집기</b> — 두 점 (0, 2), (4, 10)에서 y의 증가량은 8, x의 증가량은 4입니다.
              기울기 = 8 ÷ 4 = <b>2</b>입니다. 4 ÷ 8 = 1/2로 뒤집으면 다른 직선이 됩니다.</p>
              <p><b>x절편</b> — ${M("y = 4x − 7")}에서 x절편은 y = 0일 때의 x입니다.<br>
              0 = 4x − 7 → 4x = 7 → x = <b>${K.k11}</b></p>
              <p>식 뒤에 붙은 −7은 <b>y절편</b>입니다. x절편과 y절편은 서로 다른 자리입니다.</p>
              <p class="answer-line">정답 — 기울기 ${K.k10} · x절편 ${K.k11}</p>`,
          },
          hints: [
            "기울기는 세로의 증가를 가로의 증가로 나눕니다. x절편은 y = 0을 넣어 x를 구합니다.",
            "두 점에서 y는 2에서 10까지, x는 0에서 4까지 갑니다. x절편은 4x − 7 = 0에서 −7을 옮겨 4x = 7로 만든 뒤, 양변을 4로 나누세요.",
            "두 칸은 2와 7/4입니다. −7은 y절편이지 x절편이 아닙니다.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── S2 R2 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "물 위의 자", nameEn: "THE RULER ON WATER",
          topic: "두 점으로 식 · 평행", clock: "00:06", bg: "./assets/img/room-sea.jpg",
          enter: [
            { who: "narr", text: "(물 위에 자가 떠 있다. 이번엔 점이 세 개다. 물결이 점을 밀어 옮긴다.)" },
            { who: "sion", text: "점이 움직여요. 어느 걸 찍어야 해요?" },
            { who: "taeo", text: "일지에 적힌 자리를 봐. 배가 실제로 지나간 점이야." },
            { who: "narr", text: "(일지 가장자리에 (0, 3)과 (3, 9)가 눌러쓰여 있다. 시온의 필체다.)" },
            { who: "sion", text: "제가 썼어요. 이번엔 기억나요. 두 번째 출항 전에 썼어요." },
            { who: "taeo", text: "그럼 네가 잰 자로 재. 이번엔 네가 맞춰." },
            { who: "sion", text: "…네. 뒤집지 않고요." },
            { who: "harin", text: "그 자로는 아무것도 못 재요. 물 위의 점은 자리를 안 지켜요." },
            { who: "taeo", text: "점이 움직여도 두 점이면 직선은 하나야. 계산은 그대로야." },
          ],
          hotspots: [
            {
              id: "floatDots", x: 55, y: 50, label: "물 위의 세 점", icon: "◇",
              lines: [
                { who: "narr", text: "(물 위에 점 세 개. (0, 3), (3, 9), 그리고 (1, 6).)" },
                { who: "sion", text: "세 개예요. 하나는 물결이 밀어낸 거예요." },
                { who: "taeo", text: "일지에 적힌 두 개를 찍어. 나머지 하나는 배가 지나지 않은 자리야." },
                { who: "sion", text: "(1, 6)은… 지나갔던 것 같은데요." },
                { who: "taeo", text: "지나갔는지 아닌지는 자가 알려 줄 거야." },
              ],
              found: "물 위의 세 점 — (0, 3), (3, 9), (1, 6). 일지에 적힌 두 점은 (0, 3)과 (3, 9).",
            },
            {
              id: "logEdge", x: 25, y: 66, label: "일지 가장자리", icon: "✎",
              lines: [
                { who: "narr", text: "(일지 가장자리에 연필로 눌러쓴 두 좌표. 시온의 필체, 이번엔 본인이 기억한다.)" },
                { who: "narr", text: "『(0, 3) → (3, 9). 가로 3, 세로 6.』" },
                { who: "sion", text: "세로 6을 가로 3으로 나누면 2예요. 이번엔 안 헷갈려요." },
                { who: "taeo", text: "그래. 그 2가 이 직선의 기울기야." },
              ],
              found: "일지 가장자리 — 『(0, 3) → (3, 9). 가로 3, 세로 6.』 기울기는 2.",
            },
            {
              id: "parallelGlass", x: 82, y: 46, label: "물에 비친 유리", icon: "◈",
              lines: [
                { who: "narr", text: "(물에 등대 유리가 비친다. 유리에 직선 두 개가 나란히 새겨져 있다. 한 번도 만나지 않는다.)" },
                { who: "taeo", text: "평행. 두 직선이 만나지 않으려면 기울기가 같아야 해. 절편은 달라도 돼." },
                { who: "sion", text: "절편이 다르면 높이만 다르고, 기울기는 같은 거예요?" },
                { who: "taeo", text: "그래. 같은 속도로 올라가면 안 만나. 출발점이 달라도." },
              ],
              found: "물에 비친 유리 — 직선 두 개가 나란하다. 평행하려면 기울기가 같고 절편은 달라도 된다.",
            },
            {
              id: "waterRuler", x: 66, y: 58, label: "물 위의 두 점 자", icon: "▣",
              openPuzzle: true,
              lines: [
                { who: "narr", text: "(자가 물 위에서 천천히 돌아온다. 바늘이 두 점을 기다린다.)" },
                { who: "sion", text: "제가 찍을게요. (0, 3)과 (3, 9)." },
                { who: "taeo", text: "찍고 나서 식을 써. 자가 기울기를 읽어 주지만, 절편은 네가 읽어야 해." },
              ],
            },
            {
              id: "door3", x: 93, y: 40, label: "등대 아래", icon: "▯",
              ifSolved: true,
              lines: [
                { who: "narr", text: "(자가 물 위에서 멈춘다. 등대 아래 물이 잠깐 평평해진다.)" },
                { who: "sion", text: "물이… 조금 평평해졌어요." },
                { who: "taeo", text: "마지막이야. 등대 창에서 끝내자." },
              ],
              goto: "s2r3",
            },
          ],
          clues: ["floatDots", "logEdge", "parallelGlass"],
          exitHotspot: "door3",
          fabLabel: "물 위의 자",
          puzzle: {
            type: "twoPointRuler",
            title: "물 위의 두 점 자", sub: "RULER ON WATER", icon: "⟋",
            lead: "일지에 적힌 두 점을 찍으세요. 자가 기울기를 읽고, 학생은 식을 씁니다.",
            points: [
              { x: 0, y: 3, label: "A" },
              { x: 3, y: 9, label: "B" },
              { x: 1, y: 6, label: "C" },
              { x: 2, y: 3, label: "D" },
              { x: 0, y: 6, label: "E" },
              { x: 4, y: 9, label: "F" },
            ],
            pair: [0, 1],
            ruleTip: "일지에 적힌 두 점을 차례로 누르세요 (0/2)",
            wrongPair: { who: "taeo", text: "그 두 점은 배가 지나가지 않았어. 일지에 적힌 (0, 3)과 (3, 9)를 찍어." },
            fields: [
              {
                key: "eq", label: "두 점을 지나는 일차함수의 식 (예: y=4x+1)", answer: K.k12, width: 18, example: "예: y=4x+1", expr: true,
                trapExprs: {
                  "y=2x": { who: "sion", text: "출발점이 3이에요. (0, 3)을 넣어 보면 3 = 0 + 3이잖아요." },
                  "y=2x+9": { who: "taeo", text: "9는 점의 y 좌표야. x가 0일 때의 y는 3이야. 절편을 다시 읽어." },
                  "y=3x+3": { who: "taeo", text: "가로 3에 세로 6이야. 6 ÷ 3 = 2지, 3이 아니야." },
                  "y=1/2x+3": { who: "sion", text: "뒤집었어요. 세로 6을 가로 3으로 나눠요." },
                },
              },
              {
                key: "par", label: "이 직선과 평행하고 y절편이 −1인 직선의 식 (예: y=3x-2)", answer: K.k14, width: 18, example: "예: y=3x-2", expr: true,
                trapExprs: {
                  "y=-2x-1": { who: "taeo", text: "부호가 반대야. 평행은 기울기가 같아야 해. −2는 반대로 내려가는 길이야." },
                  "y=-x-1": { who: "sion", text: "기울기가 달라요. 평행하려면 기울기가 같아야 해요." },
                  "y=2x+1": { who: "taeo", text: "기울기는 맞았어. 절편을 −1로 하래. 출발점을 다시 봐." },
                  "y=3x-1": { who: "taeo", text: "기울기가 3이면 만나. 평행은 기울기가 같을 때야." },
                },
              },
            ],
            wrong: { who: "taeo", text: "평행은 기울기가 같고 절편이 다른 직선이야. 두 조건을 다 넣어 봐." },
            solveLines: [
              { who: "narr", text: "(자가 물 위의 두 점을 잇고, 눈금이 기울기를 읽는다. 물이 그 자리에서만 평평하다.)" },
              { who: "sion", text: "기울기 2, y절편 3. 그러니까 y = 2x + 3." },
              { who: "taeo", text: "평행한 직선은 기울기가 2, 절편이 −1. y = 2x − 1." },
              { who: "sion", text: "두 직선이 안 만나요. 절편이 달라서." },
              { who: "taeo", text: "그래. 안 만나는데 같은 속도로 올라가." },
              { who: "narr", text: "(자 옆면에 세 개의 점이 새겨져 있다. 손잡이의 점과 같은 자리. 세 마을의 표시다.)" },
            ],
            explanation: `
              <h4>두 점으로 식 구하기 · 평행</h4>
              <p>(0, 3)과 (3, 9)를 지나는 직선은<br>
              ① 기울기 = (9 − 3) ÷ (3 − 0) = 6 ÷ 3 = 2<br>
              ② y절편 = x가 0일 때의 y = 3<br>
              ③ 식은 <b>y = 2x + 3</b></p>
              <p><b>평행</b>한 두 직선은 만나지 않습니다. 그러려면 <b>기울기가 같고 절편이 달라야</b> 합니다.
              기울기가 2이고 y절편이 −1인 직선은 <b>y = 2x − 1</b>입니다.</p>
              <p>절편이 같으면 두 직선은 한 직선이 되어 끝없이 만납니다(일치). 평행이 아닙니다.</p>
              <p class="answer-line">정답 — ${K.k12} · ${K.k14}</p>`,
          },
          hints: [
            "기울기는 세로의 증가를 가로의 증가로 나눈 값입니다(6 ÷ 3). y절편은 x가 0일 때의 y입니다.",
            "기울기는 (9 − 3) ÷ (3 − 0)입니다. y절편은 x가 0일 때의 y이므로, 두 점 중 x가 0인 점을 보세요. 평행하려면 기울기가 같고 절편이 달라야 합니다.",
            "두 점의 식은 y = 2x + 3, 평행한 직선은 y = 2x − 1 입니다. 기울기는 같고 절편만 다릅니다.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── S2 R3 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "마지막 자물쇠", nameEn: "THE LAST LOCK",
          topic: "평행 · 일차함수 판별 · 마지막 문장", clock: "00:12", bg: "./assets/img/room-lighthouse.jpg",
          enter: [
            { who: "narr", text: "(등대 창. 자정을 넘겼는데 창이 닫히지 않는다. 오늘의 장은 아직 백지가 되지 않았다.)" },
            { who: "harin", text: "그 줄은 읽지 마세요. 읽으면 장이 닫히지 않아요." },
            { who: "taeo", text: "닫히지 않으면 어떻게 되는데." },
            { who: "harin", text: "…제가 여름을 못 꺼내요." },
            { who: "sion", text: "저는요. 끝이 없어서 못 자는 사람이에요." },
            { who: "sion", text: "끝을 안 읽으면, 끝이 없는 거예요." },
            { who: "taeo", text: "유리에 마지막 두 줄이 남았어. 하나는 기울기, 하나는 고르는 줄." },
            { who: "narr", text: "(유리에 두 줄. 『y = 3x + 1 과 평행한 직선의 기울기』 / 『일차함수가 아닌 것 하나』)" },
            { who: "harin", text: "계산이 틀리면, 이번엔 제가 지웁니다." },
            { who: "taeo", text: "계산은 안 틀려. 순서만 안 틀리면 돼." },
          ],
          hotspots: [
            {
              id: "glassTwo", x: 46, y: 26, label: "유리의 두 줄", icon: "◈",
              lines: [
                { who: "narr", text: "(유리에 두 줄이 새겨져 있다. 활자가 아니라 손톱으로 긁은 글씨다.)" },
                { who: "narr", text: "『y = 3x + 1 과 평행한 직선 — 기울기는?』" },
                { who: "narr", text: "『일차함수가 아닌 것 하나를 고를 것.』" },
                { who: "taeo", text: "평행은 기울기. 일차함수는 차수 1. 둘 다 개념 하나야." },
                { who: "sion", text: "3이… 평행한 기울기예요? 절편이 아니라?" },
                { who: "taeo", text: "이번엔 네가 대답해. 어제 그 3을 어디에 넣었어?" },
                { who: "sion", text: "…절편에 넣었어요. 기울기 자리에 넣어야 해요." },
              ],
              found: "유리의 두 줄 — 『y = 3x + 1과 평행한 직선의 기울기』 · 『일차함수가 아닌 것 하나』",
            },
            {
              id: "frameGlow", x: 66, y: 22, label: "창틀의 빛", icon: "◇",
              lines: [
                { who: "narr", text: "(창틈으로 불빛이 샌다. 물 위로 등대 불이 길게 비친다. 그 빛이 곧은 선이다.)" },
                { who: "sion", text: "빛은 곧아요. 물만 기울었어요." },
                { who: "taeo", text: "그래. 기울어진 건 물이지, 우리가 따라가는 식이 아니야." },
                { who: "narr", text: "(빛이 지나간 자리에 마지막 문장 한 줄이 흐릿하게 떠 있다. 아직 다 읽히지 않았다.)" },
              ],
              found: "창틀의 빛 — 등대 빛은 곧다. 기운 것은 물이다. 빛이 지나간 자리에 흐린 문장 한 줄.",
            },
            {
              id: "lighthouseLog", x: 37, y: 46, label: "등대 기록 마지막 장", icon: "▤",
              lines: [
                { who: "narr", text: "(기록장 마지막 장. 오늘 새벽 기록 옆에 다른 필체로 한 줄이 덧붙어 있다.)" },
                { who: "narr", text: "『기울기가 큰 길이 빠른 길은 아니다. 끝까지 이어진 길이 빠른 길이다.』" },
                { who: "sion", text: "이건… 활자가 아니에요. 흘려 쓴 글씨예요." },
                { who: "taeo", text: "손잡이의 손자국과 같은 필체야. 여름이 쓴 거야." },
                { who: "harin", text: "…그 문장, 제 활자가 아니에요." },
              ],
              found: "등대 기록 마지막 장 — 『기울기가 큰 길이 빠른 길은 아니다. 끝까지 이어진 길이 빠른 길이다.』 활자가 아닌 손글씨.",
            },
            {
              id: "lastLock", x: 87, y: 42, label: "마지막 자물쇠", icon: "▣",
              openPuzzle: true,
              lines: [
                { who: "narr", text: "(유리 앞에 마지막 자물쇠. 칸 하나와 고르는 줄 하나가 남아 있다.)" },
                { who: "sion", text: "제가 넣을게요. 이번엔 끝까지." },
                { who: "taeo", text: "넣어. 그리고 그 줄은 읽어." },
              ],
            },
          ],
          clues: ["glassTwo", "frameGlow", "lighthouseLog"],
          fabLabel: "마지막 자물쇠 열기",
          puzzle: {
            type: "final",
            title: "마지막 자물쇠", sub: "LAST LOCK", icon: "▣",
            lead: "유리에 남은 두 줄을 채우세요. 기울기를 넣고, 일차함수가 아닌 것 하나를 고르면 창이 열립니다.",
            fields: [
              {
                key: "a", label: "y = 3x + 1 과 평행한 직선의 기울기 (숫자만)", answer: K.k13, width: 3, example: "숫자만",
                traps: {
                  "1": { who: "sion", text: "1은 절편이에요. 제가 어제 그 자리에 넣었어요. 평행은 기울기를 봐요." },
                  "-3": { who: "taeo", text: "부호가 반대야. 평행은 같은 방향으로 올라가는 두 직선이야." },
                  "0": { who: "taeo", text: "0이면 수평이야. 3x와 같은 속도로 올라가지 않아." },
                },
              },
            ],
            line: {
              prompt: "일차함수가 아닌 것은?",
              options: [
                { text: "y = 5x", who: "sion", feedback: "5x는 차수가 1이에요. 일차함수예요. 기울기가 5일 뿐이에요." },
                { text: "y = 2/x", ok: true },
                { text: "y = 3x − 1", who: "taeo", feedback: "차수가 1이야. 일차함수다. 절편이 있는 것과 없는 것만 다르지." },
                { text: "y = −x", who: "sion", feedback: "−x도 차수가 1이에요. 내려가는 길이라도 일차함수예요." },
              ],
            },
            wrong: { who: "taeo", text: "평행은 기울기, 일차함수는 차수. 두 개념을 따로 봐." },
            solveLines: [
              { who: "narr", text: "(자물쇠가 풀리고, 유리가 안쪽으로 열린다. 창밖 물이 천천히 수평으로 돌아온다.)" },
              { who: "taeo", text: "평행한 기울기는 3. 일차함수가 아닌 건 y = 2/x. 분모에 x가 있으면 일차가 아니야." },
              { who: "sion", text: "…제가 맞췄어요. 끝까지." },
              { who: "narr", text: "(물 위에 손글씨가 떠오른다. 활자가 아니다.)" },
              { who: "sion", text: "『빠른 길은 기울기가 큰 길이 아니라, 끝까지 이어진 길이다.』" },
              { who: "harin", text: "…그 문장, 제가 지운 게 아니에요. 지울 수가 없어요." },
            ],
            explanation: `
              <h4>평행과 일차함수 판별</h4>
              <p><b>평행</b> — ${M("y = 3x + 1")}과 평행한 직선은 기울기가 같아야 합니다. 기울기는 <b>3</b>입니다.
              절편이 1이든 −5든 상관없습니다. 절편은 높이만 옮깁니다.</p>
              <p><b>일차함수</b> — ${M("y = ax + b")}(a ≠ 0) 꼴, 즉 x의 차수가 1인 함수입니다.<br>
              y = 5x · y = 3x − 1 · y = −x 는 모두 일차함수입니다.<br>
              <b>y = 2/x</b> 는 분모에 x가 있어 차수가 1이 아닙니다. 일차함수가 아닙니다.</p>
              <p class="answer-line">정답 — 평행한 기울기 ${K.k13} · 일차함수가 아닌 것 y = 2/x</p>`,
          },
          hints: [
            "평행한 직선은 기울기가 같습니다. 절편은 관계없습니다.",
            "y = 3x + 1에서 x 앞의 수가 기울기입니다. 일차함수인지 아닌지는 x의 차수를 보세요. 분모에 x가 있으면 차수가 1이 아닙니다.",
            "기울기는 3이고, 일차함수가 아닌 것은 분모에 x가 있는 y = 2/x입니다.",
          ],
          next: null,
        },
      ],

      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "끝까지 이어진 길",
        bg: "./assets/img/ending-true.jpg",
        cuts: [
          { img: "./assets/img/ending-true.jpg", cap: "물 위에 손글씨 한 줄이 떠오른다." },
          { img: "./assets/cutscene/true-2.jpg", cap: "시온이 손잡이를 만진다. 자기 손자국 위에 태오의 손이 겹친다." },
          { img: "./assets/img/dock-dawn.jpg", cap: "기운 바다가 천천히 수평으로 돌아온다. 배는 이미 부두에 있다." },
        ],
        letterTitle: "여름의 마지막 문장",
        letter: [
          "— 5장의 마지막 줄",
          "",
          "필체는 활자가 아니었다. 흘려 쓴 손글씨였다.",
          "손잡이에 남은 작은 손자국은 시온의 것이었다. 그 손은 두 번 먼저 떠났고, 두 번 다 다른 섬에 닿았다.",
          "",
          "기울기 손잡이 옆면, 세 개의 점. 다음 장은 세 마을, 우물 세 개의 자리.",
        ],
        handLine: "빠른 길은 기울기가 큰 길이 아니라, 끝까지 이어진 길이다.",
        note: "기울기가 바뀐 것이 아니라 바다가 기울었다. 배는 곧게 갔는데 길이 휘었다. 태오가 열두 분 늦은 것도, 시온이 엉뚱한 섬에 닿은 것도 항로 탓이 아니었다.",
        outro: "태오는 손잡이에서 손을 뗐다. 손바닥에 두 겹의 자국이 남았다. 하나는 시온의 것, 하나는 자기 것. 두 자국이 겹친 자리에서 배가 서 있었다.",
      },
      recap: [
        { title: "기울기 뒤집기", body: "(0,2)·(4,10)의 기울기는 8÷4 = 2. 4÷8 = 1/2로 뒤집으면 다른 직선이 된다." },
        { title: "x절편", body: "y = 4x − 7의 x절편은 4x − 7 = 0 → x = 7/4. −7은 y절편이다." },
        { title: "두 점으로 식", body: "(0,3)·(3,9) → 기울기 2, y절편 3 → y = 2x + 3." },
        { title: "평행", body: "기울기가 같고 절편이 다른 두 직선. y = 3x + 1과 평행한 직선의 기울기는 3." },
        { title: "일차함수 판별", body: "x의 차수가 1이면 일차함수. y = 2/x, y = x²는 일차함수가 아니다." },
      ],
    },
  },
};

if (typeof window !== "undefined") window.GAME = GAME;
