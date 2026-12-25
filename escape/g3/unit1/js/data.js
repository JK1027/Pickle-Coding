/* ==========================================================================
   아직 쓰이지 않은 · S3-EP01 — 값을 매길 수 없는 손님 (Ⅰ. 실수와 그 계산)
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   세계관 정본: docs/math3/world-bible.md (S3 1.0) · docs/math3/ep01.md
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 지붕 활자 띠 · 접는 자
   ========================================================================== */

/* 정답은 평문으로 두지 않는다 — 화면 소스에서 바로 읽히지 않도록 저장한다. */
const _ENC = {
  pass: "UzMtQ0gxLTY=",   /* 2단계 암호 */
  a7: "Nw==",             /* 7 */
  a05: "MC41",            /* 0.5 */
  a4: "NA==",             /* 4 */
  apm5: "wrE1",           /* ±5 */
  a5: "NQ==",             /* 5 */
  a3: "Mw==",             /* 3 */
  a3s2: "M+KImjI=",       /* 3√2 */
  a6s2: "NuKImjI=",       /* 6√2 */
  a5s3: "NeKImjM=",       /* 5√3 */
  a2s2: "MuKImjI=",       /* 2√2 */
  a6: "Ng==",             /* 6 */
  a2: "Mg==",             /* 2 */
  ar3: "4oiaMy8z",        /* √3/3 */
  a7s2: "N+KImjI=",       /* 7√2 */
  a4s2: "NOKImjI=",       /* 4√2 */
  ar2: "4oiaMg=="         /* √2 */
};
const K = {};
Object.keys(_ENC).forEach((k) => {
  try { K[k] = decodeURIComponent(escape(atob(_ENC[k]))); }
  catch (e) { K[k] = ""; }
});

const GAME = {
  meta: {
    title: "아직 쓰이지 않은",
    titleEn: "THE UNWRITTEN",
    episode: "S3-EP01",
    subtitle: "중학교 3학년 수학 · 1단원",
    unit: "Ⅰ. 실수와 그 계산",
    tagline: "새벽 다섯 시, 배본 전에. 장부의 마지막 칸은 아직 비어 있다.",
    version: "1.0",
    password: K.pass,
    endingVideo: false,
  },

  characters: {
    chaewon: { name: "윤채원", role: "19 · 부호의 시장 장부소장", img: "./assets/characters/chaewon.jpg",
               bust: "./assets/characters/chaewon-bust.png", bustScale: 0.98 },
    yuna:    { name: "유나",   role: "10 · 장부소 심부름",       img: "./assets/characters/yuna.jpg",
               bust: "./assets/characters/yuna-bust.png", bustScale: 0.94 },
  },

  intro: {
    beats: [
      { kicker: "04:02 · 부호의 시장", line: "시장이 아직 어둡다. 골목 끝 장부소에만 등이 켜져 있다." },
      { kicker: "04:04 · 장부소", line: "윤채원, 열아홉. 장부소장. 오늘 새벽, 마지막 장이 검게 찍혀 있었다." },
      { kicker: "04:05 · 활자", line: "검은 줄이 글자가 되었다. 「채원은 값을 매기지 못한 것을 장부에 남기지 못한다.」" },
      { kicker: "04:06 · 문 앞", line: "문 앞에 보따리 하나, 신발 한 켤레. 유나의 것이다." },
      { kicker: "04:07 · 유나", line: "유나는 열 살. 장부의 '자리' 칸은 아직 비어 있다." },
      { kicker: "04:08 · 규칙", line: "저울은 값을 재고, 장부는 자리를 적는다. 오늘은 자리를 적어야 한다." },
      { kicker: "04:09 · 금고", line: "장부소 안에는 다섯 개의 방이 이어져 있다. 마지막 방 금고에 내 교정지가 있다." },
      { kicker: "04:10 · 마감", line: "새벽 다섯 시 배본. 그때까지 고치지 못하면 이 줄은 오늘 시장에 붙는다." },
    ],
  },

  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 다섯 개의 자물쇠",
      shortName: "다섯 개의 자물쇠",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 04:10", name: "장부소 문", topic: "제곱근의 뜻" },
      finale: { kicker: "FINALE · 04:58", name: "장부 금고", topic: "√72의 계수" },
      rooms: [
        /* ─────────────────────────── S1-R0 ─────────────────────────── */
        {
          id: "s1r0", no: "00", name: "장부소 문", nameEn: "THE LEDGER OFFICE DOOR",
          topic: "제곱근의 뜻", clock: "04:10", bg: "./assets/img/room-entry.jpg", open: true,
          enter: [
            { who: "narr", text: "(새벽 네 시. 골목 끝 장부소 문에만 등이 하나 켜져 있다. 다섯 시 배본 전이라 시장은 아직 까맣다.)" },
            { who: "chaewon", text: "나는 윤채원. 열아홉이고, 이 장부소 소장이야." },
            { who: "chaewon", text: "어제부터 장부 마지막 장이 검게 찍혀 있었어. 아무 일도 없었는데." },
            { who: "chaewon", text: "그런데 오늘 새벽, 그 검은 줄이 글자가 됐어. 「채원은 값을 매기지 못한 것을 장부에 남기지 못한다.」" },
            { who: "narr", text: "(문 앞에 보따리 하나. 끈에 동전 한 닢이 묶여 있고, 신발 한 켤레가 가지런히 놓여 있다.)" },
            { who: "yuna", text: "언니. 저… 오늘 떠나요." },
            { who: "chaewon", text: "유나, 열 살. 장부소에서 심부름을 하는 애야." },
            { who: "yuna", text: "장부에 제 자리가 없어요. 자리가 없는 사람은 없는 거잖아요." },
            { who: "chaewon", text: "빈칸과 없는 건 달라. 빈칸은 채울 자리가 있어." },
            { who: "narr", text: "(벽에 저울이 걸려 있다. 접시 위에 종이 뭉치가 놓여 있고, 그 옆에 주문서가 붙어 있다.)" },
            { who: "chaewon", text: "다섯 시에 배본이 시작돼. 그때까지 마지막 줄을 고쳐야 해." },
            { who: "yuna", text: "고칠 수 있어요?" },
            { who: "chaewon", text: "고칠 자리는 안에 있어. 문 옆에 붙은 것부터 확인하자." },
          ],
          hotspots: [
            {
              id: "order", x: 62, y: 34, label: "주문서", icon: "▤",
              lines: [
                { who: "narr", text: "문 옆에 주문서 한 장. 활자로 찍은 줄이 세 줄이다." },
                { who: "chaewon", text: "「값을 매기지 못한 것은 오르지 않는다.」" },
                { who: "chaewon", text: "시장의 규칙이야. 저울이 재지 못하면 장부에 못 올리거든." },
                { who: "yuna", text: "…그럼 저도 못 올라가요?" },
                { who: "chaewon", text: "저울이 재지 못하는 거랑 자리가 없는 건 달라. 그걸 오늘 확인하는 거야." },
              ],
              found: "주문서 — 「값을 매기지 못한 것은 오르지 않는다.」",
            },
            {
              id: "doodle", x: 33, y: 62, label: "유나의 낙서", icon: "✎",
              lines: [
                { who: "narr", text: "문턱에 분필로 끄적거린 자국이 있다. 같은 줄을 두 번 쓴 흔적." },
                { who: "yuna", text: "「9의 제곱근은 3? −3?」 …제가 썼어요." },
                { who: "chaewon", text: "둘 다 맞아. 제곱해서 9가 되는 수는 3하고 −3, 두 개야." },
                { who: "yuna", text: "두 개면 장부에는 뭐라고 적어요?" },
                { who: "chaewon", text: "둘 다 적어. ±로 묶어서. 9는 하나인데 제곱근은 둘이니까." },
              ],
              found: "유나의 낙서 — 「9의 제곱근은 3? −3?」 둘 다 제곱근이다.",
            },
            {
              id: "bundle", x: 16, y: 74, label: "유나의 보따리", icon: "◫",
              lines: [
                { who: "narr", text: "보따리 끈에 동전 한 닢이 매달려 있다. 표면에 값이 새겨져 있다." },
                { who: "chaewon", text: "시장 동전이야. 심부름 삯으로 받은 거고." },
                { who: "yuna", text: "오늘 아침에 받았어요. 마지막 삯이요." },
                { who: "chaewon", text: "마지막은 아직 안 정해졌어. 끈은 풀지 마." },
              ],
              found: "유나의 보따리 — 끈에 시장 동전 한 닢. 아직 풀지 않았다.",
            },
            {
              id: "shelf", x: 82, y: 58, label: "소지품 선반", icon: "◈",
              lines: [
                { who: "narr", text: "문 안쪽 선반. 오늘 쓸 물건 네 개가 가지런히 놓여 있다." },
                { who: "chaewon", text: "빨간 펜, 활자집게, 돋보기, 접는 자. 오늘은 이걸로 해." },
                { who: "narr", text: "(채원이 빨간 펜을 집어 들어 귀 뒤에 걸친다.)" },
                { who: "yuna", text: "지우개는 없어요?" },
                { who: "chaewon", text: "없어. 지우면 그 줄이 있던 자리가 찢어져. 고칠 땐 위에 그어." },
              ],
              found: "소지품 선반 — 빨간 펜 · 활자집게 · 돋보기 · 접는 자. 지우개는 없다.",
            },
          ],
          gate: {
            clues: ["order", "doodle", "bundle"],
            nudge: [
              { who: "chaewon", text: "주문서, 유나의 낙서, 보따리. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          hints: [
            "문 옆에 붙은 것부터 봐요. 오늘 무엇을 재야 하는지 적혀 있어요.",
            "유나가 문턱에 남긴 낙서를 읽어 봐요. 같은 수의 제곱근이 몇 개인지 물었어요.",
            "보따리 끈에 묶인 동전을 봐요. 오늘 풀지 않아도 되는 이유가 거기 있어요.",
          ],
          next: "s1r1",
        },

        /* ─────────────────────────── S1-R1 ─────────────────────────── */
        {
          id: "s1r1", no: "01", name: "넓이 저울", nameEn: "THE AREA BALANCE",
          topic: "제곱근의 뜻과 개수", clock: "04:22", bg: "./assets/img/room-scale.jpg",
          enter: [
            { who: "narr", text: "(장부소 안 첫 방. 황동 접시 두 개가 매달린 저울이 가운데 서 있다.)" },
            { who: "chaewon", text: "넓이 저울이라고. 판을 올리면 한 변의 길이가 눈금에 찍혀." },
            { who: "yuna", text: "판이 네 장이나 있어. 다 크기가 달라." },
            { who: "chaewon", text: "넓이가 49, 0.25, 16, 25인 판이야. 저울이 한 변을 재 주지." },
            { who: "yuna", text: "한 변? 넓이가 아니라?" },
            { who: "chaewon", text: "넓이에서 한 변을 끄집어내는 일. 그게 바로 제곱근이야." },
            { who: "narr", text: "(접시 밑면에 글씨가 작게 새겨져 있다. 옆의 눈금자는 0.5 칸마다 금이 가 있다.)" },
            { who: "yuna", text: "언니, 0.25 판은 제가 만졌어요. 손때가 묻어 있어요." },
            { who: "chaewon", text: "그럼 그 판부터 재. 손때는 거짓말 안 해." },
          ],
          hotspots: [
            {
              id: "pan", x: 50, y: 52, label: "저울 접시", icon: "▣",
              lines: [
                { who: "narr", text: "황동 접시 두 개. 왼쪽에 판을 올리면 오른쪽 눈금이 기울어 올라간다." },
                { who: "chaewon", text: "눈금이 수평이 되는 자리가 바로 한 변의 길이야." },
                { who: "yuna", text: "어? 왜 수평이야?" },
                { who: "chaewon", text: "같은 수를 두 번 곱해서 그 넓이가 되는 수를 찾는 거야. 그게 한 변이고." },
              ],
              found: "저울 접시 — 판의 넓이와 같은 수를 두 번 곱한 값이 눈금에 선다.",
            },
            {
              id: "boards", x: 24, y: 66, label: "판 네 장", icon: "▭",
              lines: [
                { who: "narr", text: "나무 판 네 장. 하나씩 뒤집어 보면 밑에 글씨가 새겨져 있다." },
                { who: "chaewon", text: "「한 변 × 한 변」. 판마다 똑같은 말이 새겨져 있어." },
                { who: "yuna", text: "넓이는… 한 변 곱하기 한 변이고." },
                { who: "chaewon", text: "그래서 넓이에서 한 변을 꺼낼 땐 두 번 곱해서 그 넓이가 되는 수를 찾아." },
              ],
              found: "판 네 장 — 밑에 「한 변×한 변」이 새겨져 있다.",
            },
            {
              id: "ruler", x: 72, y: 76, label: "눈금자", icon: "▤",
              lines: [
                { who: "narr", text: "저울 옆 눈금자. 0.5 칸마다 굵은 금이 있고, 사이사이에 작은 눈금이 있다." },
                { who: "chaewon", text: "0.5 칸 보여? 0.25 판의 한 변은 바로 이 0.5 칸 자리에 있어." },
                { who: "yuna", text: "소수점이 두 칸 움직여요?" },
                { who: "chaewon", text: "제곱하면 소수 자릿수가 두 배가 되잖아. 그러니까 한 변은 그 절반, 한 자리지." },
              ],
              found: "눈금자 — 0.5 칸마다 금. 0.25 판의 한 변은 0.5 칸 자리에 있다.",
            },
            {
              id: "plate025", x: 84, y: 52, label: "손때 묻은 0.25 판", icon: "◉",
              lines: [
                { who: "narr", text: "가장 작은 판. 손때가 잔뜩 번져 있다. 유나가 매일 만지는 자리다." },
                { who: "yuna", text: "이 판, 자꾸 손에 붙어요." },
                { who: "chaewon", text: "넓이가 0.25야. 한 변은 0.5고." },
                { who: "yuna", text: "0.05 아니라?" },
                { who: "chaewon", text: "0.05를 두 번 곱하면 0.0025야. 0.5를 두 번 곱해야 0.25가 나와." },
              ],
              found: "손때 묻은 0.25 판 — 한 변은 0.5. 자릿수는 절반이 된다.",
            },
          ],
          gate: {
            clues: ["pan", "boards", "ruler"],
            nudge: [
              { who: "chaewon", text: "저울 접시, 판 네 장, 눈금자. 이 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "넓이 저울", sub: "THE AREA BALANCE", icon: "▣",
            lead: "판을 저울에 올려 한 변을 재세요. 넓이에서 한 변을 꺼내는 일이 제곱근입니다. 판을 다 재지 못하면 오늘 장부는 첫 칸부터 비고, 유나의 보따리는 문 앞에 그대로 남아요.",
            steps: [
              {
                type: "fields",
                lead: "넓이가 49인 판. 한 변의 길이는 몇인가요? (숫자만)",
                fields: [
                  { key: "a", label: "넓이 49인 판의 한 변", example: "예: 6", width: 4, answer: K.a7,
                    traps: {
                      24.5: { who: "chaewon", text: "넓이를 반으로 나눈 게 아니거든. 같은 수를 두 번 곱해서 49가 되는 수를 찾아." },
                      98: { who: "chaewon", text: "98은 49의 두 배야. 두 번 곱해서 49가 되는 수를 찾으라고." }
                    } }
                ],
                wrong: { who: "yuna", text: "…두 번 곱해서 49가 되는 수요?" },
              },
              {
                type: "fields",
                lead: "넓이가 0.25인 판. 눈금자에서 0.5 칸을 봐요.",
                fields: [
                  { key: "b", label: "넓이 0.25인 판의 한 변", example: "예: 0.3", width: 6, answer: K.a05,
                    traps: {
                      "0.05": { who: "chaewon", text: "0.5×0.5=0.25잖아. 0.05를 두 번 곱하면 0.0025가 돼. 한 변은 자릿수가 절반이야." },
                      "2.5": { who: "yuna", text: "2.5를 두 번 곱하면 6.25야. 판보다 훨씬 커지는데?" }
                    } }
                ],
                wrong: { who: "chaewon", text: "한 변의 소수 자릿수는 넓이의 절반이고. 눈금자에서 0.5 칸 자리를 한 번 더 봐." },
              },
              {
                type: "fields",
                lead: "넓이가 16인 판. (−4)²도 16이에요. 그런데 판의 한 변은 길이예요.",
                fields: [
                  { key: "c", label: "넓이 16인 판의 한 변", example: "예: 5", width: 4, answer: K.a4,
                    traps: {
                      "-4": { who: "chaewon", text: "판의 한 변은 길이야. 길이에 −는 없어. 제곱해서 16이 되는 양수만 남는다고." },
                      "±4": { who: "chaewon", text: "제곱근은 둘이지만 판의 한 변은 하나야. 길이는 양수 하나로 정해지거든." },
                      "8": { who: "yuna", text: "8은 16의 반이잖아. 근데 8을 두 번 곱하면 64가 돼." }
                    } }
                ],
                wrong: { who: "chaewon", text: "길이는 양수야. 두 번 곱해서 16이 되는 수 중에 양의 것 하나." },
              },
              {
                type: "pm",
                lead: "넓이가 25인 판. 이번에는 한 변이 아니라, 판의 넓이 25의 제곱근을 모두 적어요.",
                prompt: "25의 제곱근 (넓이 25인 판)",
                answer: K.apm5,
                traps: {
                  "5": { who: "chaewon", text: "제곱해서 25가 되는 수는 5하고 −5, 두 개야. 판은 하나지만 제곱근은 둘이고." },
                  "-5": { who: "yuna", text: "−5만 적으면 하나가 빠져. 둘 다 제곱근인데." },
                  "±25": { who: "chaewon", text: "제곱근은 제곱해서 25가 되는 수야. 25 자체가 아니고." }
                },
                done: { who: "chaewon", text: "25의 제곱근은 ±5야. 하나가 아니야." },
              },
            ],
            wrong: { who: "chaewon", text: "제곱근은 두 번 곱해서 그 수가 되는 수잖아. 개수까지 확인해." },
            solveLines: [
              { who: "chaewon", text: "49의 한 변은 7, 0.25의 한 변은 0.5, 16의 한 변은 4." },
              { who: "yuna", text: "그럼 25의 제곱근도 두 개구나. 5랑 −5." },
              { who: "chaewon", text: "응. 판은 하나, 제곱근은 둘. 둘 다 장부에 적어." },
              { who: "narr", text: "(저울이 네 번 수평을 맞춘다. 접시 밑의 「한 변×한 변」이 한 번 반짝인다.)" },
              { who: "narr", text: "(계단 위 다락으로 통하는 문이 열린다. 활자 냄새가 슬며시 내려온다.)" },
            ],
            explanation: `
              <h4>제곱근의 뜻</h4>
              <p>어떤 수 x를 제곱해서 a가 될 때, x를 a의 <b>제곱근</b>이라고 합니다.</p>
              <p class="formula">7 × 7 = 49 → 49의 제곱근은 7과 −7</p>
              <p>양수 a의 제곱근은 <b>양수 하나와 음수 하나, 모두 두 개</b>입니다. 기호 ±를 써서 ±7처럼 적습니다.
              넓이에서 한 변을 꺼낼 때는 길이라서 양의 값 하나만 씁니다.</p>
              <ul>
                <li>넓이 49인 정사각형의 한 변 — 49의 양의 제곱근 <b>7</b></li>
                <li>넓이 0.25인 정사각형의 한 변 — 0.5×0.5=0.25이므로 <b>0.5</b></li>
                <li>넓이 16인 정사각형의 한 변 — (−4)²도 16이지만 길이는 <b>4</b></li>
                <li>25의 제곱근 — <b>±5</b> (5와 −5, 두 개)</li>
              </ul>
              <p class="answer-line">정답 — 7 · 0.5 · 4 · ±5</p>`,
          },
          hints: [
            "넓이에서 한 변을 꺼내는 일이에요. 같은 수를 두 번 곱해서 그 넓이가 되는 수를 찾아요.",
            "제곱해서 그 넓이가 되는 수를 찾아요. 소수는 눈금자의 0.5 칸을 보고, 마지막 문제는 두 개인지 한 개인지 확인해요.",
            "판 밑에 새겨진 「한 변×한 변」을 다시 봐요. 마지막 문제는 한 변이 아니라 25의 제곱근이에요.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── S1-R2 ─────────────────────────── */
        {
          id: "s1r2", no: "02", name: "지붕 활자실", nameEn: "THE ROOF-TYPE ROOM",
          topic: "근호의 윗줄이 덮는 범위", clock: "04:35", bg: "./assets/img/room-roof.jpg",
          enter: [
            { who: "narr", text: "(다락. 활자함이 벽을 따라 늘어서 있고, 긴 나무 띠 세 개가 벽에 기대어 있다.)" },
            { who: "chaewon", text: "지붕 활자실이야. 근호 윗줄을 여기선 띠로 만들어 놨어." },
            { who: "yuna", text: "지붕이라고?" },
            { who: "chaewon", text: "√ 옆에 있는 가로줄. 저 줄이 어디까지 덮느냐가 값이 돼." },
            { who: "narr", text: "(활자면에 줄이 짜여 있다. √, 16, +, 9. 띠 끝에는 홈이 파여 있다.)" },
            { who: "yuna", text: "띠를 밀면 덮는 자리가 바뀌어요?" },
            { who: "chaewon", text: "응. 그래서 이 방에선 사람마다 답이 달라져. 띠를 어디에 두느냐에 따라." },
            { who: "yuna", text: "언니는 어디까지 덮인 거야?" },
            { who: "chaewon", text: "지금은 16까지만 덮여 있어. 내가 틀린 자리가 거기야." },
          ],
          hotspots: [
            {
              id: "typeCase", x: 20, y: 40, label: "활자함", icon: "▦",
              lines: [
                { who: "narr", text: "활자집게로 낱자를 하나 집어 든다. 거꾸로 꽂혀 있고, 손끝에 올록볼록한 면이 닿는다." },
                { who: "chaewon", text: "거꾸로 선 √ 활자야. 인쇄할 땐 이렇게 꽂아야 바르게 찍혀." },
                { who: "yuna", text: "거꾸로 보면 √가 어떻게 보여?" },
                { who: "chaewon", text: "똑같아 보여. 그래서 √가 어디까지 덮는지 꼭 확인해야 하는 거야." },
              ],
              found: "활자함 — 거꾸로 선 √ 활자. 덮는 범위를 눈으로 확인해야 한다.",
            },
            {
              id: "strips", x: 40, y: 44, label: "지붕 띠 세 개", icon: "▤",
              lines: [
                { who: "narr", text: "나무 띠 세 개. 길이가 다 다르고, 끝에 홈이 패여 있다." },
                { who: "chaewon", text: "띠 끝에 파인 홈이 마지막으로 덮은 자리를 표시해." },
                { who: "yuna", text: "띠가 세 개씩이나 있어?" },
                { who: "chaewon", text: "16만 덮는 띠, +까지 덮는 띠, 16하고 9를 다 덮는 띠. 셋 다 누가 써 본 거야." },
              ],
              found: "지붕 띠 세 개 — 끝의 홈이 덮은 자리를 표시한다. 16만 · +까지 · 전체.",
            },
            {
              id: "proof", x: 74, y: 36, label: "활자면", icon: "▫",
              lines: [
                { who: "narr", text: "활자면. 줄이 짜여 있고, 그 위에 연필 교정 기호가 하나 얹혀 있다. 「∧」" },
                { who: "chaewon", text: "유담이가 남긴 교정 기호야. 삽입 기호. 9 위에 있어." },
                { who: "yuna", text: "유담이? 누구야?" },
                { who: "chaewon", text: "문예부 편집장. 이 장부를 매일 교정해 온 사람이야." },
                { who: "chaewon", text: "9 위에 삽입 기호가 있으면, 9도 지붕 안에 들어와야 한다는 거야." },
              ],
              found: "활자면 — 유담이 남긴 삽입 기호 「∧」가 9 위에 있다.",
            },
            {
              id: "scaleBar", x: 82, y: 74, label: "눈금 막대", icon: "◫",
              lines: [
                { who: "narr", text: "작업대 옆에 눈금 막대가 놓여 있다. 띠의 길이를 재는 데 쓰는 것." },
                { who: "chaewon", text: "띠를 밀고 나서, 덮인 부분의 값을 막대로 재 봐. 그러면 계산이 보여." },
                { who: "yuna", text: "재는 것도 계산이라고?" },
                { who: "chaewon", text: "재는 게 계산이야. 눈으로 정하는 거 아니고." },
              ],
              found: "눈금 막대 — 덮인 부분의 값을 잰다.",
            },
          ],
          gate: {
            clues: ["typeCase", "strips", "proof"],
            nudge: [
              { who: "chaewon", text: "활자함, 지붕 띠, 교정 기호. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "지붕 활자 띠", sub: "THE ROOF STRIP", icon: "▤",
            lead: "지붕 띠를 밀어 √가 어디까지 덮는지 정하세요. 덮인 부분이 먼저 계산됩니다. 띠를 잘못 밀면 이 줄은 13으로 찍혀서, 내 교정지 세 자리가 다 틀린 채로 배본돼요.",
            steps: [
              {
                type: "roof",
                lead: "활자면의 줄 — √ 16 + 9. 지붕을 어디까지 밀까요?",
                tokens: ["16", "+", "9"],
                message: "지붕이 16만 덮으면 4+9=13이 돼요. 이 줄은 √25, 5가 되어야 해요. 띠를 끝까지 밀어요.",
                prompt: "띠를 밀어 지붕의 범위를 정하고, 덮은 식을 확인하세요.",
                done: { who: "chaewon", text: "지붕이 16하고 9를 다 덮었어. 안쪽이 먼저 더해지지. 25." },
              },
              {
                type: "fields",
                lead: "그러면 이 줄의 값은? 25의 제곱근 전체가 아니라, √ 기호가 가리키는 값이에요.",
                fields: [
                  { key: "a", label: "√(16+9)의 값", example: "예: 6", width: 4, answer: K.a5,
                    traps: {
                      13: { who: "chaewon", text: "13은 지붕이 16만 덮었을 때 나와. 지금은 16하고 9를 다 덮고 있어." },
                      "±5": { who: "chaewon", text: "근호는 양의 제곱근 하나만 가리켜. ±는 '25의 제곱근'을 물을 때만 쓰는 거고." },
                      25: { who: "yuna", text: "25는 안쪽 값이야. 근호를 벗긴 값이 아니지." }
                    } }
                ],
                wrong: { who: "chaewon", text: "지붕이 덮은 부분을 먼저 계산해. 16+9=25, 그다음에 근호." },
              },
              {
                type: "fields",
                lead: "이번 줄은 활자 하나가 √ 안에 들어 있어요. (√7)² — √7을 두 번 곱하는 것과 같아요.",
                fields: [
                  { key: "b", label: "(√7)²의 값", example: "예: 8", width: 4, answer: K.a7,
                    traps: {
                      49: { who: "chaewon", text: "√7을 두 번 곱하면 근호 안 7이 그대로 나와. 7을 또 제곱하는 게 아니야." },
                      14: { who: "yuna", text: "14는 7의 두 배야. 제곱이 아니고." }
                    } }
                ],
                wrong: { who: "chaewon", text: "√7×√7은 근호 안의 7이야. 근호하고 제곱이 서로 지워지는 거야." },
              },
              {
                type: "fields",
                lead: "이번엔 제곱이 먼저예요. √((−3)²) — 괄호 안을 먼저 계산해요.",
                fields: [
                  { key: "c", label: "√((−3)²)의 값", example: "예: 5", width: 4, answer: K.a3,
                    traps: {
                      "-3": { who: "chaewon", text: "제곱한 뒤에 근호를 벗기면, 남는 건 부호가 아니라 크기야. 결과는 늘 0 이상이고." },
                      9: { who: "yuna", text: "9는 안쪽 값이잖아. 근호를 아직 안 벗겼어." }
                    } }
                ],
                wrong: { who: "chaewon", text: "(−3)²=9. 그다음에 9의 양의 제곱근을 구해." },
              },
              {
                type: "fields",
                lead: "마지막. √16 — 16의 제곱근 전체가 아니라 √16의 값이에요.",
                fields: [
                  { key: "d", label: "√16의 값", example: "예: 6", width: 4, answer: K.a4,
                    traps: {
                      "±4": { who: "chaewon", text: "근호는 양의 제곱근 하나만 가리켜. 16의 제곱근은 ±4지만 √16은 4야." },
                      "-4": { who: "chaewon", text: "근호 앞에 −가 없어. 결과는 4." }
                    } }
                ],
                done: { who: "chaewon", text: "√16은 4. 제곱근 두 개 중에 양의 것 하나." },
              },
            ],
            wrong: { who: "chaewon", text: "지붕이 어디까지 덮는지, 근호가 몇 개를 가리키는지 확인해." },
            solveLines: [
              { who: "chaewon", text: "지붕이 16하고 9를 다 덮으면 25. √25는 5." },
              { who: "yuna", text: "지붕 하나 때문에 답이 5도 되고 13도 되네." },
              { who: "chaewon", text: "그래서 지붕을 눈으로 확인해야 해. 나는 그걸 안 해서 틀린 거야." },
              { who: "narr", text: "(띠가 끝까지 밀린다. 띠 끝의 홈이 딸깍, 한 번 울린다.)" },
              { who: "narr", text: "(아래층 수직선 벽으로 이어지는 문이 스르륵 열린다.)" },
            ],
            explanation: `
              <h4>근호의 윗줄이 덮는 범위</h4>
              <p>√ 기호의 가로줄이 어디까지 덮는지에 따라 계산 순서가 달라집니다.</p>
              <ul>
                <li>√(16+9) — 줄이 16+9를 다 덮으면 <b>25의 양의 제곱근 = 5</b></li>
                <li>√16 + 9 — 줄이 16만 덮으면 <b>4 + 9 = 13</b> (다른 식입니다)</li>
              </ul>
              <p>제곱과 근호가 만나면 서로 지웁니다. (√7)² = 7, √(7²) = 7입니다.
              √((−3)²) = √9 = <b>3</b>이고, −3이 아닙니다. 근호를 벗긴 값은 항상 0 이상입니다.</p>
              <p>√16은 <b>4</b>입니다. 16의 제곱근은 ±4지만, 근호 기호는 그중 양의 것 하나만 가리킵니다.
              ±를 쓰는 것은 "16의 제곱근"을 물을 때입니다.</p>
              <p class="answer-line">정답 — 5 · 7 · 3 · 4</p>`,
          },
          hints: [
            "√ 옆의 가로줄이 어디까지 덮고 있는지 손으로 짚어 봐요.",
            "지붕이 덮은 부분이 먼저 계산돼요. 덮이지 않은 수는 밖에서 더해져요.",
            "띠 끝의 홈을 봐요. 유담이 ∧로 고친 자리가 9 위예요. 그리고 근호가 몇 개를 가리키는지도 확인해요.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── S1-R3 ─────────────────────────── */
        {
          id: "s1r3", no: "03", name: "무리수의 수직선", nameEn: "THE IRRATIONAL LINE",
          topic: "무리수와 수직선 위의 자리", clock: "04:47", bg: "./assets/img/room-line.jpg",
          enter: [
            { who: "narr", text: "(벽 하나가 통째로 수직선이다. 1과 2 사이에 자국이 눌려 있다.)" },
            { who: "chaewon", text: "무리수의 수직선이야. 값이 아니라 자리를 보는 방." },
            { who: "yuna", text: "자리…?" },
            { who: "chaewon", text: "수는 수직선 위에 자리가 있어. √2처럼 딱 안 떨어져도 자리는 있어." },
            { who: "narr", text: "(선반에 1×1 정사각형 종이와 접는 자가 놓여 있다. 1.4 자리에 연필 점이 하나.)" },
            { who: "yuna", text: "1.4에 점이 찍혀 있어요. 누가 찍었어?" },
            { who: "chaewon", text: "글쎄. 근삿값이면 충분하다고 생각한 사람이 찍었겠지." },
            { who: "yuna", text: "언니, 저 자리에 제가 있는 거야?" },
            { who: "chaewon", text: "이제 확인해. 접는 자로 정확한 자리를 찍어 보자." },
          ],
          hotspots: [
            {
              id: "lineWall", x: 50, y: 30, label: "수직선 벽", icon: "▤",
              lines: [
                { who: "narr", text: "벽의 수직선. 1과 2 사이가 유독 닳아 있다. 누가 지나간 자리." },
                { who: "chaewon", text: "1과 2 사이, 눌린 자국이 있어. 무리수가 지나간 자리야." },
                { who: "yuna", text: "무리수도 수직선 위에 자리가 있는 거야?" },
                { who: "chaewon", text: "응. 1.4로 적으면 근삿값이고, 정확한 자리는 그보다 조금 오른쪽이야." },
              ],
              found: "수직선 벽 — 1과 2 사이에 눌린 자국. 무리수의 자리.",
            },
            {
              id: "pencilDot", x: 40, y: 46, label: "1.4의 연필 점", icon: "◉",
              lines: [
                { who: "narr", text: "돋보기로 1.4 자리의 연필 점을 본다. 흑연이 번져 있다. 누가 미리 찍어 둔 것." },
                { who: "chaewon", text: "1.4²을 계산하면 1.96이야. 2보다 작지." },
                { who: "yuna", text: "그럼 1.4는 √2가 아닌 거네?" },
                { who: "chaewon", text: "1.4는 근삿값. 가까울 뿐, 같은 수가 아니야." },
              ],
              found: "1.4의 연필 점 — 1.4²=1.96. 2보다 작다. 근삿값일 뿐.",
            },
            {
              id: "square", x: 74, y: 60, label: "1×1 정사각형 종이", icon: "▭",
              lines: [
                { who: "narr", text: "한 변이 1인 정사각형 종이 한 장. 대각선이 연필로 옅게 그어져 있다." },
                { who: "chaewon", text: "한 변이 1이면 넓이는 1. 대각선은 한 변보다 길어. 1하고 2 사이." },
                { who: "yuna", text: "딱 떨어지는 수는 아니야?" },
                { who: "chaewon", text: "안 떨어져. 대각선을 옮겨 보면 정확히 어딘지 보여." },
              ],
              found: "1×1 정사각형 종이 — 대각선의 길이는 1과 2 사이.",
            },
            {
              id: "foldRuler", x: 22, y: 66, label: "접는 자", icon: "◫",
              lines: [
                { who: "narr", text: "종이를 접어 만든 자. 끝자리가 접힌 선으로 표시되어 있고, 눈금은 없다." },
                { who: "chaewon", text: "접는 자에는 눈금이 없어. 대신 접힌 선이 길이를 기억하고 있어." },
                { who: "yuna", text: "눈금도 없는데 어떻게 재는 거야?" },
                { who: "chaewon", text: "수직선에 대 봐. 자 끝이 어디에 닿는지가 답이야." },
              ],
              found: "접는 자 — 눈금 대신 접은 선. 수직선에 대면 자리가 나온다.",
            },
          ],
          gate: {
            clues: ["lineWall", "pencilDot", "foldRuler"],
            nudge: [
              { who: "chaewon", text: "수직선 벽, 1.4의 연필 점, 접는 자. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "접는 자", sub: "THE FOLDING RULER", icon: "◫",
            lead: "1×1 정사각형을 접어 대각선을 만들고, 그 자를 수직선에 대어 정확한 자리에 점을 찍으세요. 정확한 점을 못 찍으면 유나의 자리는 1.4로 남고, 장부의 마지막 칸이 빈 채로 다섯 시를 맞아요.",
            steps: [
              {
                type: "fold",
                lead: "먼저 종이를 대각선으로 접어 자를 만들고, 수직선에 대요.",
                prompt: "접은 자를 수직선에 대고, 자 끝에 점을 찍으세요.",
                wrongFar: "자를 수직선에 대지 않았어요. 자 끝이 어디에 닿는지 먼저 봐요.",
                done: { who: "chaewon", text: "1하고 2 사이, 1.4보다 조금 오른쪽. 바로 거기가 √2의 자리야." },
              },
              {
                type: "choice",
                lead: "1.4와 √2. 어느 쪽이 큰가요?",
                prompt: "√2와 1.4 중 큰 수",
                options: [
                  { text: "√2 — 1.4²=1.96이라 2보다 작기 때문", ok: true },
                  { text: "1.4 — 소수로 적을 수 있으니 더 정확하다", who: "chaewon", feedback: "1.4를 제곱하면 1.96이야. 2보다 작으니까 1.4가 더 작지." },
                  { text: "같다 — 1.4는 √2를 반올림한 값이다", who: "yuna", feedback: "반올림한 값이랑 같은 수는 아니야. 자리가 조금 달라." }
                ],
              },
              {
                type: "choice",
                lead: "무리수 하나를 고르세요. 근호가 있다고 다 무리수는 아니에요.",
                prompt: "√5, √9, 22/7, 3.14 중 무리수",
                options: [
                  { text: "√5", ok: true },
                  { text: "√9", who: "chaewon", feedback: "√9=3이야. 근호를 벗겨서 정수가 되는지 먼저 봐." },
                  { text: "22/7", who: "yuna", feedback: "22/7은 분수잖아. 분수로 나타낼 수 있는 수는 유리수야." },
                  { text: "3.14", who: "chaewon", feedback: "3.14는 소수로 끝나는 수야. 유리수고." }
                ],
              },
              {
                type: "fields",
                lead: "마지막. √9의 값이에요. 9의 제곱근 전체가 아니라 √9.",
                fields: [
                  { key: "a", label: "√9의 값", example: "예: 5", width: 4, answer: K.a3,
                    traps: {
                      9: { who: "chaewon", text: "√9는 3이야. 9의 제곱근 두 개 중에 양의 것." },
                      "±3": { who: "chaewon", text: "근호는 양의 제곱근 하나만 가리켜. 9의 제곱근은 ±3이지만 √9는 3이고." }
                    } }
                ],
                done: { who: "chaewon", text: "√9는 3이잖아. 정수가 되니까 유리수고." },
              },
            ],
            wrong: { who: "chaewon", text: "근삿값과 정확한 값을 구별해. 1.4가 어디까지 맞는 수인지 확인해." },
            solveLines: [
              { who: "chaewon", text: "√2의 자리는 1.4보다 조금 오른쪽. 바로 여기." },
              { who: "yuna", text: "딱 안 떨어지네…" },
              { who: "chaewon", text: "안 떨어져도 자리는 있어. 그게 무리수고." },
              { who: "narr", text: "(수직선 위에 금빛 점이 하나 찍힌다. 아까 그 연필 점은 그 왼쪽에 그대로 있다.)" },
              { who: "narr", text: "(옆문이 열린다. 시장 쪽으로 난 창이 드러난다.)" },
            ],
            explanation: `
              <h4>무리수와 수직선</h4>
              <p>1×1 정사각형의 대각선의 길이를 x라고 하면 피타고라스 정리에서 x² = 1² + 1² = 2입니다.
              그러므로 x = √2이고, √2는 1과 2 사이에 있습니다.</p>
              <p class="formula">1.4² = 1.96 &lt; 2 &lt; 2.25 = 1.5²</p>
              <p>따라서 1.4 &lt; √2 &lt; 1.5입니다. 1.4는 √2의 근삿값일 뿐, 같은 수가 아닙니다.
              무리수는 분수로 나타낼 수 없지만 <b>수직선 위에 정확한 자리</b>가 있습니다.</p>
              <ul>
                <li>무리수 — √5, √2, π … (분수로 나타낼 수 없다)</li>
                <li>유리수 — √9=3, 22/7, 3.14 … (근호가 있어도 정수가 되면 유리수)</li>
              </ul>
              <p class="answer-line">정답 — 접은 자의 끝(√2) · √2가 크다 · √5 · 3</p>`,
          },
          hints: [
            "눈금이 아니라 자리예요. 접는 자의 끝이 수직선의 어디에 닿는지 봐요.",
            "1×1 정사각형의 대각선은 1.4보다 조금 길어요. 1.4를 제곱하면 2보다 작아요.",
            "1.4에 찍힌 연필 점은 근삿값이에요. 자를 댄 끝은 그보다 조금 오른쪽, 1과 2 사이에 있어요.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── S1-R4 ─────────────────────────── */
        {
          id: "s1r4", no: "04", name: "값의 접시", nameEn: "THE PLATES OF VALUE",
          topic: "근호의 곱셈과 나눗셈", clock: "04:53", bg: "./assets/img/room-plate.jpg",
          enter: [
            { who: "narr", text: "(시장 쪽으로 난 창가. 저울대에 접시 세 장이 겹쳐 놓여 있다.)" },
            { who: "chaewon", text: "값의 접시야. 근호 달린 활자를 여기 올리면 값이 되거든." },
            { who: "yuna", text: "접시를 포개면 어떻게 돼?" },
            { who: "chaewon", text: "접시 두 장을 겹치면 근호 안 수끼리 만나. 곱하면 곱해지고, 나누면 나눠지지." },
            { who: "narr", text: "(접시 밑면에 곱셈 각인이 찍혀 있다. √ 달린 활자는 하나같이 무게가 다르다.)" },
            { who: "yuna", text: "언니, 저는 접시를 이렇게 쌓아요. 큰 거부터." },
            { who: "chaewon", text: "그 쌓는 순서가 오늘의 순서야. 근호 안도 큰 것부터 차례로 정리하는 거야." },
            { who: "yuna", text: "정리…? 그게 뭐야?" },
            { who: "chaewon", text: "근호 안에 제곱수가 아직 남아 있으면 덜 끝난 거야. 그건 꺼내야 돼." },
          ],
          hotspots: [
            {
              id: "plates", x: 46, y: 52, label: "접시 세 장", icon: "▣",
              lines: [
                { who: "narr", text: "놋쇠 접시가 세 장. 밑면에 각인이 하나씩 있다. ×, ÷, =." },
                { who: "chaewon", text: "곱하면 √(a×b), 나누면 √(a÷b). 안쪽에서 계산하는 거야." },
                { who: "yuna", text: "밖으로 나와 있는 수는?" },
                { who: "chaewon", text: "밖에 있는 계수는 밖에서 따로 계산해. 안하고 밖은 섞지 않아." },
              ],
              found: "접시 세 장 — 밑에 ×, ÷, = 각인. 곱셈·나눗셈은 근호 안에서.",
            },
            {
              id: "typeSqrt", x: 64, y: 66, label: "√ 탄 활자", icon: "▫",
              lines: [
                { who: "narr", text: "√를 쓴 활자. 손에 얹으면 묵직하다. 근호 안에 제곱수가 남아 있으면 더 무겁다." },
                { who: "chaewon", text: "이 무게가 곧 힌트야. 근호 안에 4·9·16이 남아 있으면 아직 무거우니까." },
                { who: "yuna", text: "무거우면 안 되는 건가?" },
                { who: "chaewon", text: "같은 값이라도 정리하면 가벼워져. √18이 3√2잖아." },
              ],
              found: "√ 탄 활자 — 근호 안에 제곱수가 남으면 무겁다. 정리하면 가벼워진다.",
            },
            {
              id: "yunaStack", x: 30, y: 70, label: "유나의 접시 쌓기", icon: "◫",
              lines: [
                { who: "narr", text: "유나가 접시를 큰 것부터 쌓아 뒀다. 맨 위에 작은 접시." },
                { who: "yuna", text: "이렇게 쌓으면 안 무너져요." },
                { who: "chaewon", text: "식을 정리하는 순서도 똑같아. 근호 안을 큰 제곱수부터 쪼개는 거야." },
                { who: "yuna", text: "36, 25, 16 차례대로?" },
                { who: "chaewon", text: "응. 그 순서로 꺼내면 남는 게 작아져." },
              ],
              found: "유나의 접시 쌓기 — 큰 것부터. 근호도 큰 제곱수부터 꺼낸다.",
            },
            {
              id: "scaleBar", x: 78, y: 46, label: "저울 눈금", icon: "◤",
              lines: [
                { who: "narr", text: "저울 눈금이 0에 멈춰 있다. 뭔가 올려야 움직인다." },
                { who: "chaewon", text: "값이 딱 맞으면 눈금이 다시 0으로 돌아오지. 시장 저울은 속이지 않아." },
                { who: "yuna", text: "사람도 안 속여?" },
                { who: "chaewon", text: "사람은 가끔 속지. 대신 장부가 다 받아 적으니까." },
              ],
              found: "저울 눈금 — 값이 맞으면 0으로 돌아온다.",
            },
          ],
          gate: {
            clues: ["plates", "typeSqrt", "yunaStack"],
            nudge: [
              { who: "chaewon", text: "접시 세 장, √ 탄 활자, 유나의 쌓기. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "값의 접시", sub: "THE PLATES OF VALUE", icon: "▣",
            lead: "곱하면 근호 안끼리 곱하고, 나누면 근호 안끼리 나눕니다. 근호 안에 제곱수가 남으면 정리하세요. 정리가 덜 된 접시를 올리면 저울이 0으로 돌아오지 않고, 시장 값이 한 칸 어긋나요.",
            steps: [
              {
                type: "fields",
                lead: "√2 × √8 — 계수와 근호 안을 나눠 적으세요. 근호가 없으면 근호 안을 비워요.",
                fields: [
                  { key: "a", kind: "rad", label: "√2 × √8", answer: K.a4,
                    traps: {
                      "√10": { who: "chaewon", text: "근호끼리 곱할 땐 안쪽 수끼리 곱하는 거야. √2×√8=√16=4고." },
                      "√16": { who: "yuna", text: "√16까지 왔어. 16은 제곱수라서 근호를 벗길 수 있어." },
                      "16": { who: "chaewon", text: "16은 근호 안 값이야. 근호를 벗기면 4고." }
                    } }
                ],
                wrong: { who: "chaewon", text: "근호 안끼리 곱하라고. 2×8=16인데, √16은 얼마게?" },
              },
              {
                type: "fields",
                lead: "√12 ÷ √3 — 나눗셈도 근호 안에서 해요.",
                fields: [
                  { key: "b", kind: "rad", label: "√12 ÷ √3", answer: K.a2,
                    traps: {
                      4: { who: "chaewon", text: "나눗셈도 근호 안에서 해. √12÷√3=√4=2. 나눈 뒤에 근호를 벗겨." },
                      "√4": { who: "yuna", text: "√4까지 왔네. 4도 제곱수야. 한 걸음만 더 가." },
                      "2√3": { who: "chaewon", text: "12÷3=4. 근호 안에 3은 안 남아." }
                    } }
                ],
                wrong: { who: "chaewon", text: "12÷3부터 해. 근호 안이 4가 되면 그때 근호를 벗기면 돼." },
              },
              {
                type: "fields",
                lead: "√3 × √6 — 곱한 뒤 가장 간단히 정리해요. 근호 안에 제곱수가 남으면 안 돼요.",
                fields: [
                  { key: "c", kind: "rad", label: "√3 × √6 (가장 간단히)", answer: K.a3s2,
                    traps: {
                      "√18": { who: "chaewon", text: "18을 제곱수하고 나머지로 나눠야 해. 근호 안에 제곱수가 남아 있으면 아직 정리가 끝난 게 아니야." },
                      "3√6": { who: "chaewon", text: "3은 9에서 나온 수야. 근호 안은 2가 남고." },
                      "√9": { who: "yuna", text: "√9는 3인데, 근호 안에 2가 아직 남아 있잖아." }
                    } }
                ],
                done: { who: "chaewon", text: "3√2. 근호 안에 2만 남았네. 이제 가볍다." },
              },
            ],
            wrong: { who: "chaewon", text: "근호 안끼리 계산하고, 남는 제곱수는 밖으로 빼내." },
            solveLines: [
              { who: "chaewon", text: "세 개 다 맞았어. √2×√8=4, √12÷√3=2, √3×√6=3√2." },
              { who: "yuna", text: "근데 마지막 건 3이 왜 밖으로 튀어나와?" },
              { who: "chaewon", text: "√18 안에 9가 있어서. 9의 제곱근 3이 밖으로 나오는 거야." },
              { who: "narr", text: "(접시 세 장이 잇달아 수평을 잡는다. √ 달린 활자가 가볍게 들린다.)" },
              { who: "narr", text: "(복도 끝. 금고로 가는 문이 열린다.)" },
            ],
            explanation: `
              <h4>근호를 포함한 식의 곱셈과 나눗셈</h4>
              <p>a&gt;0, b&gt;0일 때</p>
              <p class="formula">√a × √b = √(ab) &nbsp;&nbsp; √a ÷ √b = √(a/b)</p>
              <ul>
                <li>√2 × √8 = √16 = <b>4</b></li>
                <li>√12 ÷ √3 = √4 = <b>2</b></li>
                <li>√3 × √6 = √18 = √(9×2) = <b>3√2</b></li>
              </ul>
              <p>√2×√8을 √10으로 적는 것은 안쪽끼리 더한 것입니다. 곱할 때는 곱합니다.
              또 나눈 뒤 √4처럼 제곱수가 남으면 반드시 근호를 벗깁니다.
              근호 안에 4·9·16 같은 제곱수가 남아 있으면 아직 정리가 끝난 것이 아닙니다.</p>
              <p class="answer-line">정답 — 4 · 2 · 3√2</p>`,
          },
          hints: [
            "접시 두 장을 겹치면 근호 안 수끼리 만나요. 곱하면 곱하고, 나누면 나눠요.",
            "곱하면 √(a×b), 나누면 √(a÷b)예요. 계산한 뒤 근호를 벗길 수 있는지 봐요.",
            "√ 탄의 무게를 봐요. 근호 안에 4·9·16이 남으면 접시가 아직 무거워요.",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── S1-R5 ─────────────────────────── */
        {
          id: "s1r5", no: "05", name: "장부 금고", nameEn: "THE LEDGER VAULT",
          topic: "a√b 정리 · 분모의 유리화", clock: "04:57", bg: "./assets/img/room-vault.jpg",
          enter: [
            { who: "narr", text: "(금고 앞. 철제 문이 반쯤 벌어져 있고, 어둠 속에 다이얼 하나가 보인다.)" },
            { who: "chaewon", text: "여기가 마지막 방. 내 교정지가 안에 있어." },
            { who: "yuna", text: "다이얼이 하나뿐이야. 숫자 하나만 넣으면 돼?" },
            { who: "chaewon", text: "응. 금고는 계수만 받아. 근호 안 수는 장부에 남겨 둘게." },
            { who: "narr", text: "(금고 앞 바닥에 무언가 긁힌 자국. 숫자처럼 보인다. 절단기 옆에도 같은 번호가 찍혀 있다.)" },
            { who: "yuna", text: "언니, 바닥에 글씨가 긁혀 있어요. 숫자 같아요." },
            { who: "chaewon", text: "계산이 맞기 전엔 안 읽혀. 순서대로 해." },
            { who: "yuna", text: "언니, 장부 마지막 칸은 아직 비어 있는 거야?" },
            { who: "chaewon", text: "비어 있어. 비어 있는 건 아직 안 쓴 거야. 없어진 게 아니고." },
          ],
          hotspots: [
            {
              id: "vault", x: 50, y: 44, label: "금고", icon: "▣",
              lines: [
                { who: "narr", text: "철제 금고. 다이얼은 0부터 9까지 있고, 계수 하나만 받는다." },
                { who: "chaewon", text: "a√b 꼴로 고친 다음 a를 넣는 거야. b가 가장 작은 자연수가 되게 정리한 뒤에." },
                { who: "yuna", text: "b가 작아야 하는 이유가 있어?" },
                { who: "chaewon", text: "정리는 b가 더 이상 안 작아질 때까지 해. 못 꺼내면 그게 끝이고." },
              ],
              found: "금고 — 다이얼 0~9. a√b에서 a만 넣는다.",
            },
            {
              id: "scratches", x: 34, y: 78, label: "긁힌 자국", icon: "✎",
              lines: [
                { who: "narr", text: "바닥의 긁힌 자국. 숫자 하나가 새겨져 있다. 누가 발로 문질러 지운 흔적." },
                { who: "chaewon", text: "계산이 맞아야 이 자국이 읽혀. 검산할 때만 보여." },
                { who: "yuna", text: "먼저 보면 안 되는 거야?" },
                { who: "chaewon", text: "먼저 보면 계산을 안 하게 돼. 순서대로 해." },
              ],
              found: "긁힌 자국 — 계산이 맞은 뒤에만 읽힌다. 검산용.",
            },
            {
              id: "cutter", x: 72, y: 66, label: "절단기", icon: "▭",
              lines: [
                { who: "narr", text: "종이 절단기. 옆면에 장부 번호가 찍혀 있다. 번져서 안 읽힌다." },
                { who: "chaewon", text: "장부 번호가 금고 번호랑 같은 수야. 두 자리가 같은 수를 가리키면 그게 답이야." },
                { who: "yuna", text: "같은 수를 두 군데로 확인하는 건가?" },
                { who: "chaewon", text: "검산. 한 번은 계산으로, 한 번은 물건으로 확인하는 거야." },
              ],
              found: "절단기 — 옆면의 장부 번호가 금고 번호와 같은 수.",
            },
            {
              id: "proofMargin", x: 22, y: 52, label: "교정지 여백", icon: "◫",
              lines: [
                { who: "narr", text: "금고 안에 교정지가 세워져 있다. 마지막 장, 여백에 빨간 동그라미가 세 개." },
                { who: "chaewon", text: "이 줄이 틀린 자리야. 세 군데. 빨간 동그라미가 거길 가리켜." },
                { who: "yuna", text: "언니가 표시한 거야?" },
                { who: "chaewon", text: "아니. 누가 미리 그려 뒀어. 나보다 정확하게." },
              ],
              found: "교정지 여백 — 빨간 동그라미 세 개. 누군가 미리 표시한 틀린 자리.",
            },
          ],
          gate: {
            clues: ["vault", "scratches", "cutter"],
            nudge: [
              { who: "chaewon", text: "금고, 바닥의 긁힌 자국, 절단기. 셋을 봐." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "장부 금고", sub: "THE LEDGER VAULT", icon: "▣",
            lead: "근호를 정리해 a√b 꼴로 만들고, 마지막에 금고 다이얼에 계수를 넣으세요. 다이얼이 틀리면 금고는 열리지 않고, 안쪽 교정지는 다섯 시까지 이 방에 갇혀요.",
            steps: [
              {
                type: "fields",
                lead: "√72를 a√b 꼴로. b는 가장 작은 자연수예요.",
                fields: [
                  { key: "a", kind: "rad", label: "√72", answer: K.a6s2,
                    traps: {
                      "2√18": { who: "chaewon", text: "근호 안에서 제일 큰 제곱수 36을 빼내. √72=√(36×2)=6√2." },
                      "3√8": { who: "chaewon", text: "8 안에 4가 아직 있어. 4를 꺼내면 2가 하나 더 나와서 6√2야." },
                      "6√3": { who: "yuna", text: "36×2지. 36×3 아니야." }
                    } }
                ],
                wrong: { who: "chaewon", text: "72를 가장 큰 제곱수하고 나머지의 곱으로 쪼개. 36×2." },
              },
              {
                type: "fields",
                lead: "√12 + √27 — 근호 안 수를 더하는 게 아니에요.",
                fields: [
                  { key: "b", kind: "rad", label: "√12 + √27", answer: K.a5s3,
                    traps: {
                      "√39": { who: "chaewon", text: "근호 안 숫자를 더하는 게 아니야. 2√3+3√3=5√3." },
                      "5√5": { who: "yuna", text: "근호가 다른 것 같지만, 12는 4×3, 27은 9×3이라 근호 안이 둘 다 3이 돼." },
                      "√15": { who: "chaewon", text: "안쪽 수끼리 더하는 거 아니지. 하나씩 정리하고, 근호가 같아진 것끼리 더하는 거야." }
                    } }
                ],
                wrong: { who: "chaewon", text: "우선 둘 다 a√b 꼴로 고쳐. 근호 안이 같아지면 그다음에 더하라고." },
              },
              {
                type: "fields",
                lead: "√50 − √18 — 이번엔 뺄셈이에요.",
                fields: [
                  { key: "c", kind: "rad", label: "√50 − √18", answer: K.a2s2,
                    traps: {
                      "√32": { who: "chaewon", text: "5√2−3√2=2√2. 근호 안끼리 빼는 게 아니야." },
                      "8√2": { who: "yuna", text: "5−3은 2야. 더하지 말고 빼." },
                      "2√32": { who: "chaewon", text: "근호 안은 그대로 2야. 안쪽 수를 계산한 게 아니거든." }
                    } }
                ],
                wrong: { who: "chaewon", text: "√50=5√2, √18=3√2. 근호가 같으니 계수끼리 빼면 돼." },
              },
              {
                type: "fields",
                lead: "4/√2 — 분모의 근호를 없애요. 분자와 분모에 같은 수를 곱해요.",
                fields: [
                  { key: "d", kind: "rat", label: "4/√2 (분모의 유리화)", answer: K.a2s2,
                    traps: {
                      "4√2": { who: "chaewon", text: "분모·분자에 √2를 곱하면 분모가 2, 분자가 4√2야. 약분하면 2√2고." },
                      "2/√2": { who: "chaewon", text: "분자만 반으로 줄였어. 분모·분자에 √2를 곱한 뒤에 약분해." },
                      "2√2/2": { who: "yuna", text: "분모가 2인데 약분을 안 했어. 4√2÷2=2√2잖아." }
                    } }
                ],
                wrong: { who: "chaewon", text: "분모에 √2를 곱하면 분자에도 √2를 곱해. 그다음에 약분하고." },
              },
              {
                type: "dial",
                lead: "마지막. 금고 다이얼에 넣을 수는 √72의 계수 a예요. 근호 안 수는 장부에 남겨 두고, 다이얼에는 계수만 넣어요.",
                prompt: "금고 손잡이 번호 = √72의 계수",
                answer: K.a6,
                traps: {
                  "2": { who: "chaewon", text: "금고는 √72의 계수만 받아. 근호 안 2는 계수가 아니야. 안쪽 숫자는 문이 열린 다음에 읽어." },
                  "7": { who: "yuna", text: "7은 72의 앞자리잖아. 계수는 정리하고 나서 나와." },
                  "9": { who: "chaewon", text: "9는 72의 약수지만 가장 큰 제곱수가 아니야. 72=36×2이니까 36을 써야 계수가 6이 돼." }
                },
                done: { who: "chaewon", text: "6이야. 36의 양의 제곱근." },
              },
            ],
            wrong: { who: "chaewon", text: "근호 안은 제일 큰 제곱수부터 쪼개. 36, 25, 16 순으로." },
            solveLines: [
              { who: "chaewon", text: "√72=6√2고, √12+√27=5√3, √50−√18=2√2, 4/√2=2√2야." },
              { who: "yuna", text: "다이얼에 넣을 거는 6이야." },
              { who: "chaewon", text: "√72의 계수는 6." },
              { who: "narr", text: "(다이얼이 여섯 칸 돌아간다. 금고 안에서 교정지가 툭 떨어진다.)" },
              { who: "narr", text: "(금고 안쪽 벽에 6이 새겨져 있다. 교정지 바로 옆이다.)" },
              { who: "yuna", text: "언니. 마지막 칸이… 하얗게 비어 있어." },
              { who: "chaewon", text: "응, 비어 있어. 아직 안 쓴 거지." },
              { who: "narr", text: "(채원이 교정지를 들어 올린다. 빨간 펜 끝이 검은 줄 위로 내려간다.)" },
            ],
            explanation: `
              <h4>a√b 꼴로 정리하기 · 분모의 유리화</h4>
              <p>근호 안에 제곱수가 있으면 그 제곱근을 근호 밖으로 꺼냅니다.</p>
              <ul>
                <li>√72 = √(36×2) = <b>6√2</b> — 36은 72 안의 가장 큰 제곱수입니다.</li>
                <li>√12 + √27 = 2√3 + 3√3 = <b>5√3</b> — 근호 안이 같아진 뒤 계수끼리 더합니다.</li>
                <li>√50 − √18 = 5√2 − 3√2 = <b>2√2</b></li>
                <li>4/√2 = (4×√2)/(√2×√2) = 4√2/2 = <b>2√2</b></li>
              </ul>
              <p>√12+√27을 √39로 적는 것은 근호 안 수를 그대로 더한 것입니다. 근호 안 수가 다르면 먼저
              a√b 꼴로 정리해서 근호 안을 같게 만듭니다.</p>
              <p>분모의 유리화는 분모의 근호를 없애는 일입니다. 분모에 √2를 곱했으면 분자에도 √2를 곱하고,
              끝에서 약분합니다. 4/√2를 4√2로 두면 분모가 사라진 것이 아니라 분모를 1로 만든 셈이라 틀립니다.</p>
              <p class="answer-line">정답 — 6√2 · 5√3 · 2√2 · 2√2 · 금고 6</p>`,
          },
          hints: [
            "금고는 계수 하나만 받아요. 네 칸을 차례로 정리하고, 마지막에 다이얼을 돌려요.",
            "근호 안을 가장 큰 제곱수와 나머지의 곱으로 쪼개요. 큰 제곱수부터 보면 안에 남는 게 작아져요.",
            "긁힌 자국과 절단기 번호는 계산이 맞은 뒤 검산에만 써요. 넷째 칸 4/√2의 분모를 다시 봐요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "취소선이 그어진 줄",
        bg: "./assets/img/ending-normal-1.jpg",
        cuts: [
          { bg: "./assets/img/ending-normal-1.jpg", caption: "검게 찍힌 줄 위로 빨간 가로줄이 그어진다. 손이 조금 떨린다." },
          { bg: "./assets/img/ending-normal-2.jpg", caption: "유나가 신발을 신지 않고 놓인 자리에 그대로 둔다. 보따리 끈은 아직 묶여 있다. 장부의 자리 칸은 하얗다." },
        ],
        letterTitle: "유나의 쪽지",
        letter: [
          "언니.",
          "보따리는 아직 안 풀었어. 신발도 아직 안 신었어.",
          "장부 자리 칸이 하얘서, 오늘은 안 가도 되나 봐.",
          "",
          "내일은 또 검게 찍혀?",
          "",
          "— 유나",
        ],
        note: "교정지의 활자는 거꾸로 서 있었고, 뒷면에는 유담의 연필 계산이 있었다. 취소선은 줄을 지운 것이 아니라 덮은 것이다. 장부소의 활자판에는 그 줄이 그대로 남아 있다.",
        outro: "채원은 교정지를 접어 봉투에 넣는다. 겉면에 「수리실」, 안쪽에 금고 벽에 새겨진 숫자 6을 옮겨 적는다. 6번 부품함. 제곱근은 둘일 수 있고, 근호는 그중 양의 것 하나만 가리킨다. 근호의 윗줄이 어디까지 덮는지가 값을 정한다. 새벽 다섯 시, 배본 종이 울린다.",
      },
      recap: [
        { title: "제곱근의 뜻과 개수", body: "x²=a일 때 x는 a의 제곱근. 양수 a의 제곱근은 ± 두 개. 넓이의 한 변은 양의 것 하나." },
        { title: "근호의 윗줄", body: "√가 덮는 범위가 계산 순서를 정한다. √(16+9)=5, √16+9=13." },
        { title: "제곱과 근호", body: "(√7)²=7, √((−3)²)=3. 근호를 벗긴 값은 0 이상. √16=4." },
        { title: "무리수", body: "분수로 나타낼 수 없는 수. √2는 1.4와 다르고, 수직선 위에 정확한 자리가 있다." },
        { title: "근호의 계산", body: "√a×√b=√(ab), √a÷√b=√(a/b). √18=3√2, √72=6√2, 4/√2=2√2." },
      ],
    },

    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 유담의 계산",
      shortName: "유담의 계산",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 04:41", name: "뒤집힌 지붕", topic: "근호가 가리키는 것" },
      finale: { kicker: "TRUE · 04:59", name: "장부 마지막 칸", topic: "1.4가 아니라 √2" },
      rooms: [
        /* ─────────────────────────── S2-R1 (2-A) ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "뒤집힌 지붕", nameEn: "THE INVERTED ROOF",
          topic: "√((−a)²)와 ±", clock: "04:41", bg: "./assets/img/room-roof.jpg",
          enter: [
            { who: "narr", text: "(교정지를 다시 펼친다. 시계가 04:41로 되돌아간다. 유담의 계산을 첫 줄부터 다시 읽어야 한다.)" },
            { who: "narr", text: "(또 그 다락. 그런데 활자면이 벽에서 떨어져 나가 뒤집힌 채 서 있다.)" },
            { who: "chaewon", text: "교정지 뒷면에 유담의 계산이 적혀 있었어. 그 계산부터 다시 보자." },
            { who: "yuna", text: "유담이가 틀렸어?" },
            { who: "chaewon", text: "거의 맞아 보여. 그래서 더 무서워. 틀린 게 거의 없는 계산이거든." },
            { who: "narr", text: "(활자면에 짜인 줄이 거꾸로다. √, (−7)², 그리고 옆줄에 √25.)" },
            { who: "chaewon", text: "지붕이 뒤집히면 부호도 같이 뒤집힌다고 착각하기 쉬워. 그게 함정이고." },
            { who: "yuna", text: "저는 −7이 맞는 것 같아요. 제곱했으니까." },
            { who: "chaewon", text: "제곱하고 나서 근호를 벗기면 남는 건 부호가 아니라 크기야." },
          ],
          hotspots: [
            {
              id: "flipped", x: 46, y: 38, label: "뒤집힌 활자면", icon: "▫",
              lines: [
                { who: "narr", text: "뒤집힌 활자면. 글자가 거울에 비친 것처럼 보인다." },
                { who: "chaewon", text: "여름이가 보면 이걸 바로 읽어. 나는 손으로 뒤집어야 해." },
                { who: "yuna", text: "여름이는 누구야?" },
                { who: "chaewon", text: "활자를 거꾸로 읽는 애. 오늘은 여기 없어." },
              ],
              found: "뒤집힌 활자면 — 글자가 거울처럼 보인다. 부호가 뒤집혀 보인다.",
            },
            {
              id: "pencil2", x: 70, y: 60, label: "유담의 연필 계산", icon: "✎",
              lines: [
                { who: "narr", text: "교정지 뒷면에 연필 글씨로 세 줄이 적혀 있다. 「무리수 = 값 없음 → 자리 없음 → 빈칸.」" },
                { who: "narr", text: "그 옆엔 첫 번째 빨간 동그라미. 이 방의 계산이 틀린 자리다." },
                { who: "chaewon", text: "첫 번째 동그라미. 유담이가 표시한 자리야." },
                { who: "chaewon", text: "첫 줄부터 틀렸어. 값이 없는 게 아니라 값을 매기지 못한 거지." },
                { who: "yuna", text: "그럼 자리는 있는 거야?" },
                { who: "chaewon", text: "있어. 수직선 위에. 우리가 아까 찍었잖아." },
              ],
              found: "유담의 연필 계산 — 첫 번째 빨간 동그라미 자리. 첫 줄부터 틀렸다.",
            },
            {
              id: "roofMark2", x: 28, y: 58, label: "지붕의 홈", icon: "▤",
              lines: [
                { who: "narr", text: "지붕 띠에 홈이 세 개 파여 있다. 어디에서 멈췄는지가 그대로 남아 있다." },
                { who: "chaewon", text: "16만 덮은 자리, +까지 덮은 자리, 전체를 덮은 자리. 유담이는 16에서 멈췄어." },
                { who: "yuna", text: "그래서 13이 나온 거구나." },
                { who: "chaewon", text: "그래. 띠 하나가 계산 하나를 통째로 바꾼 거야." },
              ],
              found: "지붕의 홈 — 유담은 16에서 멈췄다. 그래서 13.",
            },
            {
              id: "inkSmell", x: 82, y: 40, label: "먹 냄새", icon: "◉",
              lines: [
                { who: "narr", text: "방 안에 먹 냄새가 짙다. 금방 누가 다녀간 것 같다." },
                { who: "chaewon", text: "유담이지. 이 시간에 여기 있을 사람은 그 애밖에 없어." },
                { who: "chaewon", text: "뒤집힌 활자면도 유담이가 손댄 거야." },
                { who: "yuna", text: "우릴 도와주려는 걸까?" },
                { who: "chaewon", text: "끝내 버리려는 거야. 매일 이 장부를 교정해 온 애니까." },
                { who: "chaewon", text: "끝이 나야 다들 편해진다고 굳게 믿는 애야." },
              ],
              found: "먹 냄새 — 방금 누가 있었다. 유담.",
            },
          ],
          gate: {
            clues: ["flipped", "pencil2", "roofMark2"],
            nudge: [
              { who: "chaewon", text: "뒤집힌 활자면, 유담의 연필 계산, 지붕의 홈. 셋부터 봐." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "뒤집힌 지붕", sub: "THE INVERTED ROOF", icon: "▫",
            lead: "제곱한 뒤 근호를 벗기면 무엇이 남는지 확인하세요. 부호가 아니라 크기가 남습니다. 부호를 다시 뒤집으면 오늘 밤은 취소선으로 끝나요. 내일 아침, 그 줄이 또 찍혀요.",
            steps: [
              {
                type: "fields",
                lead: "√((−7)²) — 괄호 안을 먼저 계산해요.",
                fields: [
                  { key: "a", label: "√((−7)²)의 값", example: "예: 6", width: 4, answer: K.a7,
                    traps: {
                      "-7": { who: "chaewon", text: "부호가 아니라 크기가 남지. 근호를 벗긴 값은 0 이상이야." },
                      49: { who: "yuna", text: "49는 (−7)²잖아. 근호를 아직 안 벗긴 거야." }
                    } }
                ],
                wrong: { who: "chaewon", text: "(−7)²=49. √49는 양의 제곱근 하나지." },
              },
              {
                type: "fields",
                lead: "√25의 값 — 근호 기호가 가리키는 것 하나예요.",
                fields: [
                  { key: "b", label: "√25의 값", example: "예: 6", width: 4, answer: K.a5,
                    traps: {
                      "±5": { who: "chaewon", text: "근호는 양의 제곱근 하나야. ±는 '25의 제곱근'을 물을 때만 쓰고." },
                      25: { who: "yuna", text: "25는 안쪽 수야. 근호를 벗긴 값이 아니지." }
                    } }
                ],
                wrong: { who: "chaewon", text: "근호가 가리키는 건 양의 제곱근 하나야." },
              },
              {
                type: "pm",
                lead: "이번에는 근호가 없어요. √25가 아니라 '25의 제곱근'을 물어요. 물음이 다르면 답도 달라져요.",
                prompt: "25의 제곱근 (근호 없이)",
                answer: K.apm5,
                traps: {
                  "5": { who: "chaewon", text: "제곱해서 25가 되는 수는 두 개야. 근호가 없으니까 둘 다 적어." },
                  "-5": { who: "yuna", text: "−5만 적으면 반쪽이야. 둘 다 제곱근인데." }
                },
                done: { who: "chaewon", text: "25의 제곱근은 ±5고, √25는 5. 같은 수를 다르게 묻고 있는 거야." },
              },
            ],
            wrong: { who: "chaewon", text: "근호가 있는지 없는지부터 봐. 물음이 다르면 답도 달라." },
            solveLines: [
              { who: "chaewon", text: "√((−7)²)=7이고 √25=5, 25의 제곱근은 ±5." },
              { who: "yuna", text: "똑같이 5인데 하나는 두 개네." },
              { who: "chaewon", text: "근호가 하나만 가리키기 때문이야. 유담이는 그 하나를 둘로 셌어." },
              { who: "narr", text: "(뒤집힌 활자면이 제자리로 돌아간다. 띠의 홈들이 철컥철컥 맞물린다.)" },
              { who: "narr", text: "(계단 아래쪽, 값의 접시로 가는 문이 열린다.)" },
            ],
            explanation: `
              <h4>함정 — 근호가 가리키는 것</h4>
              <p><b>√25</b>는 25의 양의 제곱근 하나, 즉 <b>5</b>입니다. 근호 기호 앞에 부호가 없으면 양수입니다.</p>
              <p><b>25의 제곱근</b>은 제곱해서 25가 되는 수 모두, 즉 <b>±5</b>입니다.</p>
              <p>√((−7)²)은 (−7)²=49를 먼저 계산하고 √49=7입니다. 제곱이 안쪽의 부호를 지우고,
              근호는 양의 값만 남깁니다. 결과가 −7이 되는 경우는 −√49처럼 근호 앞에 부호가 붙은 때뿐입니다.</p>
              <p>유담의 계산은 이 두 물음을 섞었습니다. "무리수는 값이 없다"는 말도, "근호는 둘 다 가리킨다"는
              말도 같은 자리에서 틀렸습니다.</p>
              <p class="answer-line">정답 — 7 · 5 · ±5</p>`,
          },
          hints: [
            "제곱을 먼저 하고, 그다음 근호를 벗겨요. 근호를 벗긴 값의 부호를 봐요.",
            "근호가 있는 식과 '~의 제곱근'은 다른 물음이에요. 몇 개를 묻는지 확인해요.",
            "지붕의 홈을 봐요. 유담이 어디서 멈췄는지 남아 있어요. 같은 실수가 이 방의 함정이에요.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── S2-R2 (2-B) ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "겹친 활자", nameEn: "THE OVERLAID TYPE",
          topic: "근호의 곱셈·나눗셈 함정", clock: "04:46", bg: "./assets/img/room-plate.jpg",
          enter: [
            { who: "narr", text: "(값의 접시. 접시 위에 활자가 두 겹으로 찍혀 있다. 두 번 찍힌 자리다.)" },
            { who: "chaewon", text: "겹쳐 찍힌 활자야. 유담이가 두 번 계산한 자리야." },
            { who: "yuna", text: "두 번 찍으면 어떻게 되는데?" },
            { who: "chaewon", text: "번져 버려. 어느 쪽이 맞는지 종이가 말해 주질 않아." },
            { who: "narr", text: "(접시 밑면에 √2×√18과 √20이 나란히 찍혀 있다.)" },
            { who: "yuna", text: "√20? 안쪽 숫자끼리 더한 것 같은데." },
            { who: "chaewon", text: "곱할 때는 안쪽끼리 곱해. √20은 안쪽끼리 더한 값이야. 유담이도 같은 자리에서 멈췄어." },
            { who: "chaewon", text: "그리고 나눗셈은 한 번 더 벗겨야 돼. √4에서 멈추면 안 되고." },
          ],
          hotspots: [
            {
              id: "overprint", x: 48, y: 40, label: "겹쳐 찍힌 자리", icon: "▫",
              lines: [
                { who: "narr", text: "같은 자리에 두 번 찍혀 글씨가 번졌다. √2×√18과 √20." },
                { who: "chaewon", text: "곱하면 √36이지. 36의 양의 제곱근은 6이고." },
                { who: "yuna", text: "근데 √20은 뭐야?" },
                { who: "chaewon", text: "안쪽을 더한 값이야. 곱셈으로는 나올 수 없는 수거든." },
              ],
              found: "겹쳐 찍힌 자리 — √2×√18과 √20. 곱하면 √36=6.",
            },
            {
              id: "divided", x: 70, y: 64, label: "나눗셈 활자", icon: "◫",
              lines: [
                { who: "narr", text: "√24÷√6. 옆에 연필로 4라고 적혀 있다. 누가 여기서 멈췄다." },
                { who: "chaewon", text: "24÷6=4. 근데 이 4는 근호 안 값이야. 근호를 벗겨야 돼." },
                { who: "yuna", text: "4에서 멈추면 안 되는 거야?" },
                { who: "chaewon", text: "√4=2야. 멈춘 자리가 답이 아니지." },
              ],
              found: "나눗셈 활자 — √24÷√6=√4. 4에서 멈추면 안 된다.",
            },
            {
              id: "weight2", x: 26, y: 66, label: "활자의 무게", icon: "◉",
              lines: [
                { who: "narr", text: "겹친 활자를 손에 올려 본다. 무겁다. 아직 정리가 덜 된 무게다." },
                { who: "chaewon", text: "6은 가볍고 √36은 무거워. 같은 값인데 손이 먼저 알아채." },
                { who: "yuna", text: "손이 알아?" },
                { who: "chaewon", text: "계산이 손에 익으면 손이 먼저 느껴. 오늘은 아직 눈으로 봐." },
              ],
              found: "활자의 무게 — √36은 무겁고 6은 가볍다. 정리 전과 후.",
            },
            {
              id: "redCircle", x: 84, y: 44, label: "빨간 동그라미", icon: "✎",
              lines: [
                { who: "narr", text: "교정지 여백에 빨간 동그라미가 하나. 이 방의 계산 자리다." },
                { who: "chaewon", text: "유담이가 표시한 자리야. 세 개 중 두 번째." },
                { who: "yuna", text: "틀린 자리를 왜 표시해 둔 거야?" },
                { who: "chaewon", text: "고치고 싶었겠지. 그 마음은 나도 알아." },
              ],
              found: "빨간 동그라미 — 유담이 표시한 두 번째 틀린 자리.",
            },
          ],
          gate: {
            clues: ["overprint", "divided", "weight2"],
            nudge: [
              { who: "chaewon", text: "겹쳐 찍힌 자리, 나눗셈 활자, 그리고 활자의 무게. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "겹친 활자", sub: "THE OVERLAID TYPE", icon: "▫",
            lead: "곱하면 근호 안끼리 곱하고, 나누면 근호 안끼리 나눕니다. 끝까지 벗기세요. 한 걸음 일찍 멈추면 유담의 계산이 그대로 남고, 취소선 위에 또 한 줄이 겹쳐 찍혀요.",
            steps: [
              {
                type: "fields",
                lead: "√2 × √18",
                fields: [
                  { key: "a", kind: "rad", label: "√2 × √18", answer: K.a6,
                    traps: {
                      "√20": { who: "chaewon", text: "안쪽끼리 곱하면 √36이야. 36의 양의 제곱근은 6이고." },
                      "√36": { who: "yuna", text: "√36까지 오긴 했네. 36은 6의 제곱이잖아." },
                      "2√9": { who: "chaewon", text: "2√9는 아직 근호 안에 제곱수가 남아 있어. 근호를 다 벗기기 전 꼴은 정리된 게 아니야." }
                    } }
                ],
                wrong: { who: "chaewon", text: "근호 안끼리 곱하라고. 2×18=36." },
              },
              {
                type: "fields",
                lead: "√24 ÷ √6",
                fields: [
                  { key: "b", kind: "rad", label: "√24 ÷ √6", answer: K.a2,
                    traps: {
                      4: { who: "chaewon", text: "√(24÷6)=√4=2야. 나눈 값에서 근호를 한 번 더 벗기는 거야." },
                      "√4": { who: "yuna", text: "√4는 아직 근호 안에 제곱수가 남아 있잖아." },
                      "2√6": { who: "chaewon", text: "24÷6=4. 근호 안에 6은 안 남아." }
                    } }
                ],
                wrong: { who: "chaewon", text: "24÷6=4. 이제 4의 양의 제곱근을 구하면 돼." },
              },
            ],
            wrong: { who: "chaewon", text: "곱셈·나눗셈은 근호 안에서 하고, 마지막에 근호를 벗겨." },
            solveLines: [
              { who: "chaewon", text: "√2×√18=6, √24÷√6=2. 이렇게 되는 거야." },
              { who: "yuna", text: "√20도 4도, 다 안쪽에서 멈춰 버린 수네." },
              { who: "chaewon", text: "그래. 유담이는 두 번 다 한 걸음 일찍 멈췄어." },
              { who: "narr", text: "(겹친 활자가 한 장으로 겹쳐지며 떨어진다. 번져 있던 자리가 깨끗해진다.)" },
              { who: "narr", text: "(금고 옆, 절단기 방으로 가는 문이 열린다.)" },
            ],
            explanation: `
              <h4>함정 — 안쪽끼리 더하기, 근호 벗기기를 잊기</h4>
              <p>√2 × √18 = √(2×18) = √36 = <b>6</b>입니다. √20은 2+18을 계산한 값으로,
              곱셈의 결과가 아닙니다.</p>
              <p>√24 ÷ √6 = √(24÷6) = √4 = <b>2</b>입니다. 4는 근호 안의 값이므로
              여기서 멈추면 정리가 끝나지 않은 것입니다.</p>
              <p>두 함정 모두 <b>한 걸음 일찍 멈추는</b> 실수입니다. 곱셈·나눗셈을 한 뒤에는
              반드시 근호를 벗길 수 있는지 확인합니다.</p>
              <p class="answer-line">정답 — 6 · 2</p>`,
          },
          hints: [
            "곱할 때는 근호 안끼리 곱해요. 더하지 않아요. 2×18을 계산해 보세요.",
            "36은 어떤 수의 제곱이에요? 나눗셈도 √(24÷6)으로 놓고 봐요.",
            "활자의 무게를 봐요. √36은 무겁고 6은 가벼워요. 같은 값이면 가벼운 쪽으로 적어요.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── S2-R3 (2-C) ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "남은 분모", nameEn: "THE REMAINING DENOMINATOR",
          topic: "분모의 유리화", clock: "04:51", bg: "./assets/img/room-vault.jpg",
          enter: [
            { who: "narr", text: "(금고 옆방. 절단기 위에 식이 인쇄된 종이가 놓여 있다. 1/√3.)" },
            { who: "chaewon", text: "분모에 근호가 남아 있네. 장부는 이런 수를 값으로 안 받아." },
            { who: "yuna", text: "왜요?" },
            { who: "chaewon", text: "분모에 근호가 있으면 값을 재기가 어려워. 분모를 정수로 만드는 거야." },
            { who: "narr", text: "(1/√3 옆에 √3이라고 적혀 있다. 누가 한 번에 지나간 자리.)" },
            { who: "yuna", text: "√3은 분모가 아예 없잖아." },
            { who: "chaewon", text: "분모를 없앤 게 아니라 분모를 1로 만든 거야. 그건 유리화가 아니고." },
          ],
          hotspots: [
            {
              id: "oneOverRoot3", x: 46, y: 40, label: "1/√3", icon: "▫",
              lines: [
                { who: "narr", text: "종이에 적힌 1/√3. 분모에 근호가 있다. 오른쪽 여백에 연필로 √3." },
                { who: "chaewon", text: "분모와 분자에 √3을 곱하면 분모가 3이 돼. √3×√3=3이니까." },
                { who: "yuna", text: "그럼 분자는 √3이 되는 거고." },
                { who: "chaewon", text: "그래서 √3/3. 분모에 근호가 사라졌지." },
              ],
              found: "1/√3 — 분모·분자에 √3을 곱하면 √3/3. 분모의 근호가 사라진다.",
            },
            {
              id: "sixOverRoot2", x: 66, y: 62, label: "6/√2", icon: "◫",
              lines: [
                { who: "narr", text: "절단기 옆면에 6/√2. 그 옆에 6√2라고 큼직하게 적혀 있다." },
                { who: "chaewon", text: "분모·분자에 √2를 곱하면 분모가 2, 분자가 6√2가 돼. 약분하면 3√2고." },
                { who: "yuna", text: "근데 6√2는 뭐야?" },
                { who: "chaewon", text: "분모를 1로 만든 값이야. 약분을 안 했거든." },
              ],
              found: "6/√2 — 분모 2, 분자 6√2. 약분하면 3√2.",
            },
            {
              id: "cutMarks", x: 26, y: 70, label: "절단 자국", icon: "▤",
              lines: [
                { who: "narr", text: "절단기 날에 종이가 걸려 있다. 잘린 면이 반듯하다." },
                { who: "chaewon", text: "유리화는 곱한 뒤에 잘라내는 일이야. 위아래에 같은 수를 곱해." },
                { who: "yuna", text: "곱하고 나서 자르는 거야?" },
                { who: "chaewon", text: "응. 같은 것만 잘라내. 그래서 값이 안 변해." },
              ],
              found: "절단 자국 — 유리화는 곱한 뒤 같은 것을 잘라낸다. 값은 변하지 않는다.",
            },
            {
              id: "margin3", x: 82, y: 46, label: "여백의 세 번째 동그라미", icon: "✎",
              lines: [
                { who: "narr", text: "교정지 여백, 세 번째 빨간 동그라미. 이 방의 계산이 틀린 자리다." },
                { who: "chaewon", text: "6/√2를 6√2로 적은 자리야. 유담이도 여기서 멈췄어." },
                { who: "yuna", text: "그냥 분모를 없애면 되는 거 아니야?" },
                { who: "chaewon", text: "없애는 게 아니라 정수로 만드는 거야. 분모 2하고 6을 약분해." },
              ],
              found: "세 번째 동그라미 — 6/√2를 6√2로 적은 자리.",
            },
          ],
          gate: {
            clues: ["oneOverRoot3", "sixOverRoot2", "cutMarks"],
            nudge: [
              { who: "chaewon", text: "1/√3, 6/√2, 절단 자국. 셋부터 봐." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "남은 분모", sub: "THE REMAINING DENOMINATOR", icon: "◫",
            lead: "분모의 근호를 없애세요. 분자와 분모에 같은 수를 곱하고, 끝에서 약분합니다. 분모를 지운 채로 두면 장부가 이 값을 받지 않아요. 마지막 칸은 다시 빈칸이 돼요.",
            steps: [
              {
                type: "fields",
                lead: "1/√3의 분모를 유리화하세요. 분자·근호 안·분모를 차례로 적어요.",
                fields: [
                  { key: "a", kind: "rat", label: "1/√3", answer: K.ar3,
                    traps: {
                      "√3": { who: "chaewon", text: "분모 √3×√3=3을 빠뜨렸어. 분모가 1이 되면 원래 수의 3배가 돼." },
                      "1/3": { who: "yuna", text: "분자에도 √3을 곱해야 돼. 분자만 그대로 두면 값이 달라지니까." },
                      "3/√3": { who: "chaewon", text: "분모에 근호가 아직 있잖아. 유리화가 안 끝난 거야." }
                    } }
                ],
                wrong: { who: "chaewon", text: "분모에 √3을 곱했으면 분자에도 똑같이 √3을 곱해." },
              },
              {
                type: "fields",
                lead: "6/√2의 분모를 유리화하고, 끝까지 약분하세요.",
                fields: [
                  { key: "b", kind: "rat", label: "6/√2", answer: K.a3s2,
                    traps: {
                      "6√2": { who: "chaewon", text: "분모가 2, 분자가 6√2. 약분하면 3√2지." },
                      "6√2/2": { who: "yuna", text: "분모 2랑 분자 6을 약분해야 해. 3√2야." },
                      "3": { who: "chaewon", text: "√2가 사라지지 않아. 약분되는 건 6하고 2뿐이야." }
                    } }
                ],
                wrong: { who: "chaewon", text: "분모·분자에 √2를 곱한 뒤에, 정수끼리 약분해." },
              },
              {
                type: "choice",
                lead: "유리화가 무엇인지 한 번 더 확인해요.",
                prompt: "분모의 유리화란?",
                options: [
                  { text: "분모의 근호를 없애 분모를 유리수로 만드는 것", ok: true },
                  { text: "분자의 근호를 없애는 것", who: "yuna", feedback: "분자에 근호가 남아도 돼. 없앨 건 분모뿐이야." },
                  { text: "근호를 전부 없애는 것", who: "chaewon", feedback: "분자에 근호가 남는 건 괜찮아. 정수로 만들면 되는 건 분모뿐이고." },
                  { text: "분모와 분자를 더하는 것", who: "chaewon", feedback: "더하면 값이 달라져. 같은 수를 곱해야 값이 안 변해." }
                ],
              },
            ],
            wrong: { who: "chaewon", text: "분모의 근호를 없애는 게 유리화야. 곱하고, 약분해." },
            solveLines: [
              { who: "chaewon", text: "1/√3=√3/3, 6/√2=3√2. 이제 분모에 근호가 없지." },
              { who: "yuna", text: "√3은 분모가 3이 됐고, 6은 3이 됐네." },
              { who: "chaewon", text: "약분이지. 위아래에서 같은 걸 잘라낸 거야." },
              { who: "narr", text: "(절단기 날이 한 번 내려온다. 종이가 반듯하게 두 동강 난다.)" },
              { who: "narr", text: "(수직선 벽으로 가는 문이 열린다.)" },
            ],
            explanation: `
              <h4>함정 — 분모에 근호를 남기기</h4>
              <p>분모의 유리화는 <b>분모의 근호를 없애서 분모를 유리수로 만드는</b> 일입니다.</p>
              <p class="formula">1/√3 = (1×√3)/(√3×√3) = √3/3</p>
              <p class="formula">6/√2 = (6×√2)/(√2×√2) = 6√2/2 = 3√2</p>
              <p>1/√3을 √3으로 적으면 분모가 사라진 것이 아니라 분모가 1이 된 것이라 값이 3배로 커집니다.
              6/√2를 6√2로 적는 것도 같은 실수입니다. 분모에 √2를 곱한 만큼 분자에도 곱하고,
              마지막에 정수끼리 약분해야 합니다.</p>
              <p class="answer-line">정답 — √3/3 · 3√2</p>`,
          },
          hints: [
            "분모에 √3을 곱하면 √3×√3=3이에요. 분자에도 같은 수를 곱해요.",
            "분모에 같은 근호를 곱하면 분모가 정수가 돼요. 6/√2는 곱한 뒤 정수끼리 약분까지 해요.",
            "절단 자국을 봐요. 유리화는 곱한 뒤 같은 것을 잘라내요. 분모에 근호가 남으면 안 끝났어요.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── S2-R4 (2-D) ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "변형 방 · 다른 장부", nameEn: "THE VARIANT LEDGER",
          topic: "같은 기믹, 다른 수", clock: "04:55", bg: "./assets/img/room-line.jpg",
          enter: [
            { who: "narr", text: "(수직선 벽. 벽에 다른 장부가 한 장 더 붙어 있다. 숫자만 다르다.)" },
            { who: "chaewon", text: "변형 방이야. 같은 장치에 다른 수. 손이 기억하는지 확인하는 방이지." },
            { who: "yuna", text: "이번 수는 98, 32, 그리고 2/√2야." },
            { who: "chaewon", text: "셋 다 아까 했던 계산이야. 숫자만 바뀌었지." },
            { who: "narr", text: "(벽의 금빛 점이 그대로 남아 있다. √2의 자리다.)" },
            { who: "yuna", text: "언니, 이 점은 안 지워지네." },
            { who: "chaewon", text: "안 지워져. 자리는 한 번 찍히면 그대로 남거든." },
            { who: "yuna", text: "그럼 제 자리도 남아 있는 거야?" },
            { who: "chaewon", text: "응. 오늘 마지막 칸에 함께 적을 거야." },
          ],
          hotspots: [
            {
              id: "ledger98", x: 40, y: 36, label: "98의 장부", icon: "▤",
              lines: [
                { who: "narr", text: "장부가 한 장. √98이 큼직하게 적혀 있고, 옆에 연필로 2√49." },
                { who: "chaewon", text: "2√49는 아니지. 49는 98에서 꺼낼 수 있는 제곱수야." },
                { who: "yuna", text: "49를 꺼내면 7√2잖아." },
                { who: "chaewon", text: "맞아. 7√2에서 더 꺼낼 건 없어." },
              ],
              found: "98의 장부 — 2√49가 아니다. 98=49×2, 7√2가 끝.",
            },
            {
              id: "ledger32", x: 64, y: 58, label: "32의 장부", icon: "◫",
              lines: [
                { who: "narr", text: "√32. 옆에 2√8. 아직 한 걸음 남았네." },
                { who: "chaewon", text: "32=16×2. 16을 꺼내면 4√2야." },
                { who: "yuna", text: "2√8에서 멈추면 안 되는 거야?" },
                { who: "chaewon", text: "8 안에 4가 아직 있어. 그럼 아직 끝이 아니지." },
              ],
              found: "32의 장부 — 32=16×2. 4√2가 끝.",
            },
            {
              id: "ledger22", x: 26, y: 62, label: "2/√2의 장부", icon: "▫",
              lines: [
                { who: "narr", text: "2/√2. 옆에 2라고 적혀 있다. 분모를 지워 버린 자리다." },
                { who: "chaewon", text: "분모·분자에 √2를 곱하면 분모 2, 분자 2√2. 약분하면 √2고." },
                { who: "yuna", text: "2는 아니네." },
                { who: "chaewon", text: "아니지. 2√2÷2=√2야." },
              ],
              found: "2/√2 — 유리화하면 √2. 2가 아니다.",
            },
            {
              id: "goldDot", x: 52, y: 30, label: "금빛 점", icon: "◉",
              lines: [
                { who: "narr", text: "수직선 위의 금빛 점. 아까 찍어 둔 √2의 자리." },
                { who: "chaewon", text: "이 점이 오늘의 기준이야. 모든 계산이 결국 이 점으로 모여." },
                { who: "yuna", text: "모여?" },
                { who: "chaewon", text: "정리하고 나면 √2 꼴이 남아. 그래서 이 방 수들이 다 √2로 모이는 거야." },
              ],
              found: "금빛 점 — √2의 자리. 정리하면 모두 √2 꼴로 모인다.",
            },
          ],
          gate: {
            clues: ["ledger98", "ledger32", "ledger22"],
            nudge: [
              { who: "chaewon", text: "98, 32, 2/√2. 장부 세 장을 다 봐." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "변형 방", sub: "THE VARIANT ROOM", icon: "▤",
            lead: "같은 계산, 다른 수. 세 장부를 끝까지 정리하세요. 여기서 손이 멈추면 세 식이 모두 √2가 아닌 수로 남고, 수직선의 금빛 점이 다시 흐려져요.",
            steps: [
              {
                type: "fields",
                lead: "√98을 a√b 꼴로. b는 가장 작은 자연수예요.",
                fields: [
                  { key: "a", kind: "rad", label: "√98", answer: K.a7s2,
                    traps: {
                      "2√49": { who: "chaewon", text: "98=49×2. 49의 제곱근 7이 밖으로 나와서 7√2고." },
                      "7√7": { who: "yuna", text: "98은 49×2야. 7×7이 아니고." }
                    } }
                ],
                wrong: { who: "chaewon", text: "98=49×2. 49의 제곱근을 밖으로 빼내." },
              },
              {
                type: "fields",
                lead: "√32를 a√b 꼴로.",
                fields: [
                  { key: "b", kind: "rad", label: "√32", answer: K.a4s2,
                    traps: {
                      "2√8": { who: "chaewon", text: "8 안에 4가 남아 있잖아. 4를 꺼내야 4√2가 돼." },
                      "4√8": { who: "yuna", text: "32는 16×2야. 16을 꺼내면 4√2야. 4√8이 아니고." },
                      "8√2": { who: "chaewon", text: "64×2야. 32가 아니고." }
                    } }
                ],
                wrong: { who: "chaewon", text: "32=16×2. 16의 제곱근은 4지." },
              },
              {
                type: "fields",
                lead: "2/√2의 분모를 유리화하세요.",
                fields: [
                  { key: "c", kind: "rat", label: "2/√2", answer: K.ar2,
                    traps: {
                      "2": { who: "chaewon", text: "분모를 없앤 게 아니라 1로 만든 거야. 분모 2가 남아 있지." },
                      "2√2": { who: "chaewon", text: "분모 2랑 분자 2를 약분해야 해. √2만 남아." },
                      "√2/2": { who: "yuna", text: "분자 2√2를 분모 2로 나누면 √2지." }
                    } }
                ],
                done: { who: "chaewon", text: "7√2, 4√2, √2. 셋 다 √2로 모였네." },
              },
            ],
            wrong: { who: "chaewon", text: "제일 큰 제곱수부터 꺼내고, 분모는 정수로 만들라고." },
            solveLines: [
              { who: "chaewon", text: "√98=7√2, √32=4√2, 2/√2=√2. 다 맞았어." },
              { who: "yuna", text: "전부 √2가 남네." },
              { who: "chaewon", text: "그래서 이 방 수들이 같은 점으로 모이는 거야. 무리수도 자리는 하나니까." },
              { who: "narr", text: "(금빛 점이 한 번 번쩍인다. 수직선 위의 자국이 한층 또렷해진다.)" },
              { who: "narr", text: "(금고 안쪽으로 들어가는 문이 열린다.)" },
            ],
            explanation: `
              <h4>정리와 유리화, 한 번 더</h4>
              <ul>
                <li>√98 = √(49×2) = <b>7√2</b></li>
                <li>√32 = √(16×2) = <b>4√2</b></li>
                <li>2/√2 = 2√2/2 = <b>√2</b></li>
              </ul>
              <p>2√49는 √(49×2)에서 7 대신 2가 밖으로 나온 것이고, 2√8처럼 제곱수가 근호 안에 남아 있으면 정리가 끝난 것이 아닙니다.
              또 2/√2를 2로 적는 것은 분모를 1로 만든 것이라 값이 달라집니다.</p>
              <p>세 식을 정리하면 모두 √2가 남습니다. 무리수는 근삿값이 아니라
              수직선 위의 한 점으로 모입니다.</p>
              <p class="answer-line">정답 — 7√2 · 4√2 · √2</p>`,
          },
          hints: [
            "a√b에서 b는 가장 작은 자연수예요. 근호 안에 제곱수가 남아 있으면 아직 끝이 아니에요.",
            "98은 49×2, 32는 16×2예요. 밖으로 꺼낸 수가 계수가 되고, 2/√2는 분모·분자에 √2를 곱해요.",
            "금빛 점을 봐요. 세 식이 모두 √2 꼴로 모여요.",
          ],
          next: "s2r5",
        },

        /* ─────────────────────────── S2-R5 (2-E) ─────────────────────────── */
        {
          id: "s2r5", no: "05", name: "장부 마지막 칸", nameEn: "THE LAST BOX",
          topic: "1.4가 아니라 √2", clock: "04:58", bg: "./assets/img/room-vault.jpg",
          enter: [
            { who: "narr", text: "(금고 안쪽. 마지막 장이 펼쳐져 있다. 나이 칸엔 열 살, 그 옆 자리 칸은 텅 비어 있다.)" },
            { who: "chaewon", text: "여기가 마지막 칸이야. 유나의 자리를 적는 자리." },
            { who: "yuna", text: "1.4라고 적으면 안 되는 거야?" },
            { who: "chaewon", text: "1.4는 누가 미리 찍어 둔 근삿값이야. 장부는 정확한 수만 받거든." },
            { who: "narr", text: "(빨간 펜이 놓여 있다. 채원이 귀에서 내려 놓은 것. 뚜껑은 아직 닫혀 있다.)" },
            { who: "yuna", text: "언니가 대신 써 줘." },
            { who: "chaewon", text: "값은 내가 적을게. 대신 네 자리는 네가 찍어야 해." },
            { who: "yuna", text: "어째서?" },
            { who: "chaewon", text: "내가 대신 찍어 주면 또 내 계산이 돼 버려. 나는 펜만 들고 있을게." },
            { who: "narr", text: "(채원이 빨간 펜 뚜껑을 딸깍 연다. 유나가 연필을 쥔다.)" },
          ],
          hotspots: [
            {
              id: "lastPage", x: 48, y: 38, label: "장부 마지막 장", icon: "▤",
              lines: [
                { who: "narr", text: "(마지막 장. 나이 칸에 「열 살」이라고 적혀 있고, 옆의 자리 칸은 비어 있다.)" },
                { who: "chaewon", text: "나이 칸은 어젯밤에 적었어. 열 살. 근데 자리 칸이 비어 있지." },
                { who: "yuna", text: "자리가 비어 있으면 없는 거야?" },
                { who: "chaewon", text: "빈칸이야. 채울 자리가 있어. 자리는 수직선 위에 있고." },
              ],
              found: "마지막 장 — 나이 칸은 열 살. 자리 칸이 비어 있다. 빈칸은 채울 자리다.",
            },
            {
              id: "pencilNumber", x: 30, y: 58, label: "연필로 적힌 1.4", icon: "✎",
              lines: [
                { who: "narr", text: "칸 위에 연필로 1.4가 적혀 있다. 누가 미리 적어 둔 수." },
                { who: "chaewon", text: "유담의 글씨야. 근삿값이면 충분하다고 생각한 애." },
                { who: "yuna", text: "왜 충분하지 않은데?" },
                { who: "chaewon", text: "장부에서는 충분하지 않아. 1.4²=1.96이라 2가 안 되잖아." },
              ],
              found: "연필로 적힌 1.4 — 1.4²=1.96. 2가 되지 않는다.",
            },
            {
              id: "redPen", x: 70, y: 66, label: "빨간 펜", icon: "◈",
              lines: [
                { who: "narr", text: "빨간 펜. 뚜껑이 닫혀 있다. 채원이 귀에 꽂고 다니던 펜." },
                { who: "chaewon", text: "지우개는 없어. 이 펜으로 덮어쓰는 거야." },
                { who: "yuna", text: "덮어쓰면 지워지는 거야?" },
                { who: "chaewon", text: "지워지진 않아. 대신 내 글씨가 되는 거지." },
              ],
              found: "빨간 펜 — 지우지 않고 덮어쓴다. 고친 줄은 쓴 사람의 글씨가 된다.",
            },
            {
              id: "goldPin", x: 84, y: 44, label: "금빛 점", icon: "◉",
              lines: [
                { who: "narr", text: "수직선 벽의 금빛 점이 여기까지 보인다. 1과 2 사이, 1.4보다 살짝 오른쪽." },
                { who: "chaewon", text: "저 점이 유나의 자리야. 1.4가 아니라 √2." },
                { who: "yuna", text: "제 자리, 저기 있네요." },
                { who: "chaewon", text: "있지. 처음부터 거기 있었어." },
              ],
              found: "금빛 점 — 유나의 자리는 √2. 처음부터 있었다.",
            },
          ],
          gate: {
            clues: ["lastPage", "pencilNumber", "redPen"],
            nudge: [
              { who: "chaewon", text: "마지막 장, 연필 1.4, 빨간 펜. 셋부터 봐." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "마지막 칸", sub: "THE LAST BOX", icon: "▣",
            lead: "마지막 칸에 들어갈 수를 정하고, 이 장의 고친 줄을 고르세요. 고르지 못하면 그 줄은 내일 다시 찍혀요. 오늘 밤 벌어 둔 것은 취소선 하나뿐이에요.",
            steps: [
              {
                type: "fields",
                lead: "장부 마지막 칸. 1.4가 아니라 정확한 자리를 적어요.",
                fields: [
                  { key: "a", kind: "rad", label: "유나의 자리 (정확한 수)", answer: K.ar2,
                    traps: {
                      "1.4": { who: "chaewon", text: "근삿값은 값이 아니야. 장부는 정확한 수만 받아. 제곱해서 2가 되는 수를 근호로 적으라고." },
                      "1.41": { who: "chaewon", text: "1.41도 근삿값이야. 아무리 더 적어도 제곱해서 2가 되진 않아. 근호로 된 수를 적어." },
                      "2": { who: "yuna", text: "2는 제곱한 값이야. 자리는 1하고 2 사이에 있어." }
                    } }
                ],
                wrong: { who: "chaewon", text: "제곱해서 2가 되는 수를 적어. 근삿값 말고 정확한 수로." },
              },
              {
                type: "line",
                lead: "교정지 여백. 이 장의 고친 줄은 하나예요.",
                prompt: "이 장의 마지막 줄은?",
                options: [
                  { text: "값을 매길 수 없는 것은 없는 것이 아니다. 자리는 수직선 위에 그대로 있다.", ok: true },
                  { text: "값을 매길 수 없는 것은 장부에 오르지 않는다. 자리도 없다.", who: "chaewon", feedback: "그건 유담의 계산이지. 첫 줄부터 틀렸어." },
                  { text: "빈칸은 없는 것과 같다. 채우지 못하면 지운다.", who: "yuna", feedback: "…나도 그렇게 생각했어. 하지만 빈칸은 채울 자리가 있는 거야." },
                  { text: "무리수는 근삿값으로 적으면 충분하다.", who: "chaewon", feedback: "1.4로는 2가 안 돼. 충분하지 않았어." }
                ],
                note: "이 줄은 활자가 아니다. 빨간 펜 글씨다. 획이 남아 있다.",
              },
            ],
            wrong: { who: "chaewon", text: "정확한 수를 적은 다음, 유담의 계산에서 틀린 줄을 골라." },
            solveLines: [
              { who: "chaewon", text: "√2. 1.4 위에는 취소선을 그어." },
              { who: "yuna", text: "제 자리, 바로 여기야." },
              { who: "chaewon", text: "응. 여기 있었어." },
              { who: "narr", text: "(유나가 연필로 그 옆에 점을 찍는다. 수직선 위에 두 점이 나란히 섰다.)" },
            ],
            explanation: `
              <h4>근삿값과 정확한 값</h4>
              <p>1.4² = 1.96이고 1.5² = 2.25입니다. 그러므로 1.4 &lt; √2 &lt; 1.5입니다.</p>
              <p>1.4, 1.41, 1.414는 모두 √2의 <b>근삿값</b>입니다. 어느 것도 제곱해서 정확히 2가 되지 않습니다.
              장부에 적어야 하는 것은 근삿값이 아니라 <b>√2</b>라는 정확한 수입니다.</p>
              <p>무리수는 분수로 나타낼 수 없지만 수직선 위에 정확한 자리가 있습니다.
              "값을 매길 수 없다"와 "자리가 없다"는 다른 말입니다.</p>
              <p class="answer-line">정답 — √2 · “값을 매길 수 없는 것은 없는 것이 아니다. 자리는 수직선 위에 그대로 있다.”</p>`,
          },
          hints: [
            "제곱해서 2가 되는 수예요. 1.4를 제곱하면 2가 되지 않아요.",
            "근삿값과 정확한 값을 구별해요. 1.4는 어디까지 맞는 수인가요?",
            "수직선 벽에 찍은 점을 다시 봐요. 유나의 자리는 그 점 위에 있어요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "내가 쓴 마지막 줄",
        bg: "./assets/img/ending-true-1.jpg",
        cuts: [
          { bg: "./assets/img/ending-true-1.jpg", caption: "채원이 빨간 펜으로 마지막 칸에 √2를 쓴다. 1.4 위에는 취소선이 그어진다." },
          { bg: "./assets/img/ending-true-2.jpg", caption: "유나가 연필로 그 옆에 자기 점을 찍는다. 두 점이 수직선 위에 나란히." },
          { bg: "./assets/img/ending-true-3.jpg", caption: "교정지 여백에 손글씨 한 줄이 나타난다. 획이 남아 있다." },
        ],
        letterTitle: "고친 줄 — 1장",
        letter: [
          "값을 매길 수 없는 것은 없는 것이 아니다.",
          "자리는 수직선 위에 그대로 있다.",
          "",
          "— 1장, 마지막 줄 (빨간 펜) · 쓴 사람 윤채원",
        ],
        noteKicker: "이면 · 빨간 펜",
        note: "유담의 계산은 첫 줄에서 틀렸다. 무리수는 값이 없는 것이 아니라 값을 매기지 못한 것이고, 자리는 수직선 위에 있다. 취소선은 지운 것이 아니라 덮은 것이다. 그래서 이 줄은 이제 채원의 글씨다.",
        outro: "새벽 다섯 시. 배본 종이 울리고, 시장의 저울이 하나씩 값을 잰다. 무리수는 값이 없는 것이 아니라 분수로 적지 못할 뿐이고, 그 자리는 수직선 위에 정확히 하나 있다. 문 앞에서 유나가 보따리 끈을 푼다. 신발은 가지런히 놓인 채다. 자리 칸에는 √2가 적혔다. 나이 칸의 「열 살」 옆에 자리 칸이 채워졌다. 빈칸은 채울 자리가 있는 칸이다. 채원은 금고 안쪽에 새겨진 숫자 6을 한 번 더 본다. 1시의 교실 수리실, 6번 부품함.",
      },
      recap: [
        { title: "√((−a)²)와 ±", body: "√((−7)²)=7. 근호를 벗긴 값은 0 이상. √25=5, 25의 제곱근은 ±5." },
        { title: "겹친 활자", body: "√2×√18=√36=6. √24÷√6=√4=2. 안쪽끼리 더하지 않는다." },
        { title: "남은 분모", body: "1/√3=√3/3, 6/√2=3√2. 분모의 근호만 없앤다." },
        { title: "변형", body: "√98=7√2, √32=4√2, 2/√2=√2. 제곱수가 남으면 정리가 덜 된 것." },
        { title: "근삿값과 정확한 값", body: "1.4²=1.96. 장부에는 √2를 적는다. 자리는 정확히 한 점." },
      ],
    },
  },
};
