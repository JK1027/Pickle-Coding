/* ==========================================================================
   빈 페이지 · S2-EP04 「두 사람의 해」 — data.js
   시즌 2 (중2 수학 · 2022 개정 8단원 체제) 4장 / Ⅳ. 연립일차방정식
   2026-12-31 리부트 정본: docs/story-reboot-canon.md §5.2 G2-EP04
   · 2025년 12월 방과 후 16:30~17:30, 별관 3층 보존서고 낭독대 · 봉서 4장 「두 사람의 해」
   · 봉서의 한 시간 60:00 → 0:00 마감 종 · 2단계는 '재검토 페이지'(기록 속 시각 23:40부터 다시 읽기)
   · 구역 clock(22:50~23:58)은 기록 속 시각 · 4년 전(2021년 12월 봉서식) 사고
   · 수학 퍼즐 · 정답(K) · 방/핫스팟 ID · SAVE_KEY · 2단계 구조 · 엔딩 제목은 보존
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 두 직선 교차판 · 가감 접시
   ========================================================================== */

/* 정답은 평문으로 두지 않는다 — 화면 소스에서 바로 읽히지 않도록 저장한다. (시즌 2 공통 규칙) */
const _KB = [
  "UzItRE9PUjQtNg==", /* 1 2단계 암호 */
  "NCwz",             /* 2 (4,3) */
  "Myw2",             /* 3 (3,6) */
  "Niwz",             /* 4 (6,3) */
  "NCwy",             /* 5 (4,2) */
  "NS8yLDMvMg==",     /* 6 (5/2, 3/2) */
  "Mywy",             /* 7 (3,2) */
  "NSwz",             /* 8 (5,3) */
  "Ng=="              /* 9 6 */
];
const K = {};
_KB.forEach((s, i) => {
  try { K["k" + (i + 1)] = decodeURIComponent(escape(atob(s))); }
  catch (e) { K["k" + (i + 1)] = ""; }
});

const GAME = {
  meta: {
    title: "빈 페이지",
    titleEn: "THE BLANK PAGE",
    episode: "S2-EP04",
    subtitle: "중학교 2학년 수학 · 4단원",
    unit: "연립일차방정식",
    tagline: "방과 후 네 시 반, 보존서고 낭독대. 물 위의 한 점에서 두 불빛이 만난다.",
    version: "2.0",
    password: K.k1,
    endingVideo: false
  },
  characters: {
    soyul: {
      name: "한소율",
      role: "중2 · 읽는 사람",
      img: "./assets/characters/soyul.jpg",
      bust: "./assets/characters/soyul-bust.png",
      bustScale: 0.94,
      bustFade: true
    },
    duri: {
      name: "두리",
      role: "13 · 두 마을 배달 기록지기",
      img: "./assets/characters/duri.jpg",
      bust: "./assets/characters/duri-bust.png",
      bustScale: 1.02
    },
    yeoreum: {
      name: "여름",
      role: "마지막 문장을 쓰는 사람",
      img: "./assets/characters/yeoreum.jpg",
      bustFade: true
    }
  },
  intro: {
    beats: [
      { kicker: "2025년 12월 · 방과 후 16:30 · 새벽중학교 별관 3층 보존서고", line: "낭독대 위, 봉서의 4장이 반쯤 백지가 되어 있었다. 소율이 낭독대 마이크 앞에 섰다." },
      { kicker: "16:31 · 읽는 사람", line: "한소율, 중2. 지난해 여덟 문을 닫은 뒤, 이 책을 읽는 사람이 되었다." },
      { kicker: "16:32 · 4장 「두 사람의 해」", line: "책은 읽는 사람이 있는 동안에만 글자다. 끝까지 읽으면, 지워진 줄이 다시 적힌다." },
      { kicker: "기록 시각 22:50 · 좌표의 바다 4번 등대", line: "3장의 나무 조각이 가리킨 4번 등대다. 두 등대의 불빛이 물 위 한 점에서 만난다." },
      { kicker: "기록 시각 22:50 · 등대 아래", line: "두리, 열세 살. 두 마을에 짐을 나르는 이 구역의 기록지기다." },
      { kicker: "기록 시각 23:40 · 두 집", line: "두 집에 다 돌아가는 길. 두 규칙을 동시에 지켜야 한다." },
      { kicker: "17:30 · 마감 종", line: "모래시계가 0:00이 되면 모두 바깥 보존서고로. 한 시간뿐이다." }
    ]
  },
  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 다섯 개의 자물쇠",
      shortName: "다섯 개의 자물쇠",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 기록 시각 22:50", name: "등대 아래", topic: "연립일차방정식과 그 해" },
      finale: { kicker: "FINALE · 기록 시각 23:58", name: "두 불빛이 만나는 자리", topic: "두 식 · 하나의 점" },
      rooms: [
        /* ────────────────────── S1 R1 · 등대 아래 ────────────────────── */
        {
          id: "s1r1",
          no: "01",
          name: "등대 아래",
          nameEn: "BELOW THE LIGHTHOUSE",
          topic: "연립일차방정식과 그 해",
          clock: "22:50",
          bg: "./assets/img/room-base.jpg",
          enter: [
            { who: "narr", text: "(2025년 12월, 방과 후 16:30. 새벽중학교 별관 3층 보존서고. 소율이 낭독대 마이크 앞에서 봉서 4장을 폈다.)" },
            { who: "narr", text: "(쪽 제목은 「두 사람의 해」. 마지막 문장 자리가 비어 있다. 모래시계가 60:00에서 0:00으로 준다.)" },
            { who: "soyul", text: "4장, 「두 사람의 해」. …끝까지 읽으면, 지워진 줄이 다시 적힌다." },
            { who: "narr", text: "(소율이 첫 줄을 소리 내어 읽자, 활자들이 살아 움직인다. 눈앞에 등대가 펼쳐지고, 발밑이 젖어 있다.)" },
            { who: "narr", text: "(기록 시각 22:50. 좌표의 바다 4번 등대 아래. 3장의 나무 조각이 가리킨 등대다.)" },
            { who: "narr", text: "(두리, 열세 살. 좌표의 바다 두 마을 사이를 오가는 이 구역의 기록지기다.)" },
            { who: "duri", text: "두리예요. 열세 살이에요. 두 마을에 짐을 날라요." },
            { who: "soyul", text: "두 마을?" },
            { who: "duri", text: "여기도 제 집인데, 저기도 제 집이에요. 배는 한 번에 한 군데만 가요." },
            { who: "soyul", text: "나는 소율. 이 장을 읽는 사람이야." },
            { who: "duri", text: "읽는 사람… 그럼 오늘 이 바다의 규칙을 읽어 주는 거예요?" },
            { who: "soyul", text: "응. 마감 종까지, 이 장을 끝까지." },
            { who: "narr", text: "(두리의 배낭이 젖어 있다. 오늘 마지막 배가 떠나고, 이 배는 돌아오지 않는다.)" },
            { who: "duri", text: "마감 종이 울리면, 이 바다도 백지가 된다면서요." },
            { who: "soyul", text: "응. 4장이 넘어가면 백지가 돼." },
            { who: "duri", text: "그럼 저는 어느 집에도 못 가요. 배가 없으면 두 집 다 멀어요." },
            { who: "narr", text: "(바닥에 지워진 글씨가 있다. 손바닥만 한 홈. 등대 벽에는 규칙판이 하나 걸려 있다.)" },
            { who: "soyul", text: "…아니. 저 규칙판 봐. 두 규칙을 같이 지키면 돼." },
            { who: "soyul", text: "이 문의 잠금은 2021년 봉서식 때 하린 선배와 아빠, 한재우·최윤재 선생님이 걸었어." },
            { who: "duri", text: "기록은 그 구역의 법칙으로 잠긴다… 저는 그 말만 알고 있어요." },
            { who: "soyul", text: "법칙을 읽을 줄 알면 문이 열린다. 아빠가 만든 잠금이야. 내가 읽어서 열게." }
          ],
          hotspots: [
            {
              id: "erased",
              x: 31,
              y: 74,
              label: "지워진 글씨",
              icon: "◈",
              lines: [
                { who: "narr", text: "돌바닥에 손바닥만 한 홈이 파여 있다. 글자였다가, 지워졌다." },
                { who: "soyul", text: "…조금은 읽을 수 있어." },
                { who: "duri", text: "저건 매번 그래요. 누가 급하게 손으로 지워요." },
                { who: "narr", text: "홈의 가장자리가 둥글다. 활자가 아니라, 손으로 쓴 것이다." }
              ],
              found: "지워진 글씨 — 손으로 쓴 홈. 활자가 아니다."
            },
            {
              id: "ruleBoard",
              x: 72,
              y: 36,
              label: "규칙판",
              icon: "▤",
              lines: [
                { who: "narr", text: "등대 벽의 낡은 판. 두 줄이 새겨져 있다. 'x + y = 7', 'x − y = 1'." },
                { who: "soyul", text: "두 식이잖아. 같이 지켜야 하는 거야." },
                { who: "duri", text: "배는 원래 규칙이 하나예요. 하나만 지키면 맴돌기만 해요." },
                { who: "narr", text: "판 아래에 작은 못 자국. 카드가 하나 걸려 있다." }
              ],
              found: "규칙판 — x + y = 7 과 x − y = 1, 두 줄."
            },
            {
              id: "lamp",
              x: 86,
              y: 22,
              label: "걸린 등불",
              icon: "◉",
              lines: [
                { who: "narr", text: "계단 난간에 걸린 등불. 불빛이 물 위에서 두 갈래로 갈라진다." },
                { who: "duri", text: "저 불빛, 하나인데 물에 비치면 두 개로 보여요." },
                { who: "soyul", text: "…하나는 물에 비친 거잖아." },
                { who: "duri", text: "그런 것까지 세면 두 개예요?" }
              ],
              found: "등불 하나가 물에 비쳐 두 갈래로 보인다."
            },
            {
              id: "bag",
              x: 17,
              y: 62,
              label: "두리의 배낭",
              icon: "▮",
              lines: [
                { who: "narr", text: "배낭에 물이 배어 있다. 안쪽에 마을 이름표 두 장." },
                { who: "narr", text: "'서쪽 마을 · 두리', '동쪽 마을 · 두리'. 같은 이름이 두 번." },
                { who: "duri", text: "두 집 다 제 집이에요. 이름은 하나인데, 집은 두 개예요." },
                { who: "soyul", text: "…이름 하나로 집 둘을 오간다는 거네." }
              ],
              found: "두리의 배낭 — 같은 이름표 두 장."
            }
          ],
          gate: {
            clues: ["erased", "ruleBoard", "bag"],
            nudge: [
              { who: "soyul", text: "바닥 글씨, 규칙판, 그리고 네 배낭. 셋 다 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" }
            ]
          },
          puzzle: {
            type: "choice",
            title: "규칙 확인 카드",
            sub: "THE CHECK CARD",
            icon: "◈",
            lead: "규칙판 아래에 카드가 걸려 있습니다. '두 규칙을 동시에 지키는 순서쌍은 무엇인가.' 카드를 채우지 못하면 등대 문이 잠긴 채로 남고, 두리는 두 집 어느 쪽에도 배를 대지 못합니다.",
            prompt: "x + y = 7 과 x − y = 1 을 동시에 만족하는 순서쌍은?",
            options: [
              {
                text: "(4, 3) — 4 + 3 = 7이고, 4 − 3 = 1이다.",
                ok: true
              },
              { text: "(3, 4) — 3 + 4 = 7이므로 두 식을 다 만족한다.", who: "duri", feedback: "3 + 4는 7이 맞아요. 그런데 3 − 4는 −1이에요. 1이 아니에요." },
              { text: "(5, 2) — 5 + 2 = 7이므로 해다.", who: "soyul", feedback: "5 + 2는 7이지만, 5 − 2는 3이야. 한 식만 맞으면 해가 아니야." },
              { text: "두 식이 있으니 해가 무수히 많다.", who: "soyul", feedback: "무수히 많으려면 두 식이 같은 직선이어야 해. 여기는 다르잖아." }
            ],
            wrong: { who: "soyul", text: "…두 식에 다 넣어 봐야 해. 하나만 보고 넘기지 말고." },
            solveLines: [
              { who: "soyul", text: "(4, 3)이야. 4 + 3은 7이고, 4 − 3은 1이고." },
              { who: "duri", text: "…보기만 해도 알아요?" },
              { who: "soyul", text: "보는 게 아니라 넣어 보는 거야." },
              { who: "narr", text: "(카드가 떨어진다. 뒤에 한 줄. '두 식을 다 만족하는 순서쌍 = 해.')" },
              { who: "narr", text: "(등대 문의 빗장이 풀린다. 안쪽으로 들어간다.)" }
            ],
            explanation: `
              <h4>연립일차방정식과 그 해</h4>
              <p>미지수가 2개인 일차방정식 두 개를 한 쌍으로 묶은 것을 <b>연립일차방정식</b>이라고 합니다.
              두 식을 <b>동시에</b> 만족하는 x, y의 값의 쌍을 그 <b>해</b>라고 하고, (x, y) 꼴로 씁니다.</p>
              <p>(4, 3)을 넣어 봅시다. x = 4, y = 3일 때</p>
              <ul>
                <li>x + y = 4 + 3 = 7 → 참</li>
                <li>x − y = 4 − 3 = 1 → 참</li>
              </ul>
              <p>두 식이 모두 참이므로 (4, 3)은 해입니다. (5, 2)는 첫 식만 참이므로 해가 아닙니다.
              해인지 확인하는 가장 확실한 방법은 <b>두 식에 모두 넣어 보는 것</b>입니다.</p>
              <p class="answer-line">정답 — (${K.k2})</p>`
          },
          hints: [
            "해는 두 식을 동시에 만족하는 순서쌍이에요. 후보를 하나씩 두 식에 넣어 보세요.",
            "후보의 앞 수를 x, 뒤 수를 y로 놓고 두 식에 넣으세요. 둘째 식은 빼기라서 순서가 바뀌면 값이 달라져요.",
            "두 식이 다 참이 되는 후보는 하나뿐이에요. 첫째 식만 맞는 후보에서 멈추지 마세요."
          ],
          next: "s1r2"
        },
        /* ────────────────────── S1 R2 · 규칙판 ────────────────────── */
        {
          id: "s1r2",
          no: "02",
          name: "규칙판",
          nameEn: "THE RULE BOARD",
          topic: "해가 무수히 많을 때 · 해가 없을 때",
          clock: "23:05",
          bg: "./assets/img/room-rules.jpg",
          enter: [
            { who: "narr", text: "(등대 안쪽. 청동 판이 벽에 박혀 있고, 카드가 못에 걸려 있다.)" },
            { who: "narr", text: "(판 옆의 작은 활자. '기록은 그 구역의 법칙으로 잠긴다.')" },
            { who: "soyul", text: "카드가 두 장. 둘 다 못에 걸려 있고." },
            { who: "duri", text: "규칙이 두 개면 배가 두 번 움직여요." },
            { who: "soyul", text: "…아니. 한 번에 두 규칙을 지켜야 움직인다고." },
            { who: "duri", text: "그게 돼요?" },
            { who: "soyul", text: "돼. 대신 안 되는 경우도 있어." },
            { who: "narr", text: "(첫 카드에 x + y = 3, 그 아래 2x + 2y = 6. 둘째 카드에 x + y = 1, x + y = 3.)" },
            { who: "duri", text: "…두 번째 카드는 이상해요. 왼쪽이 둘 다 똑같아요." },
            { who: "soyul", text: "그래서 물어보는 거잖아." },
            { who: "duri", text: "이 판이 잠기면… 먼 집부터 순서가 지워져요. 두 집 다 못 가요." }
          ],
          hotspots: [
            {
              id: "twoLines",
              x: 52,
              y: 33,
              label: "겹친 두 식",
              icon: "▤",
              lines: [
                { who: "narr", text: "첫 카드. x + y = 3, 그리고 2x + 2y = 6." },
                { who: "soyul", text: "둘째 식은 첫째 식의 두 배야." },
                { who: "duri", text: "그럼 같은 규칙이에요?" },
                { who: "soyul", text: "…같은 직선이야. 규칙이 하나인 것과 같다고." }
              ],
              found: "첫 카드 — x + y = 3 과 2x + 2y = 6. 둘째가 첫째의 두 배."
            },
            {
              id: "cardBack",
              x: 26,
              y: 57,
              label: "카드 뒷면",
              icon: "◫",
              lines: [
                { who: "narr", text: "카드 뒷면에 손으로 적은 한 줄. '겹치면 한 줄, 만나면 하나, 안 만나면 없음.'" },
                { who: "duri", text: "겹쳐요? 만나요? 아니면 안 만나요?" },
                { who: "soyul", text: "직선이 겹치는지 만나는지 보면 돼." },
                { who: "narr", text: "못 자국이 세 개. 카드가 하나 더 있었던 것 같다." }
              ],
              found: "카드 뒷면 — '겹치면 한 줄, 만나면 하나, 안 만나면 없음.'"
            },
            {
              id: "duriNote",
              x: 76,
              y: 66,
              label: "두리의 쪽지",
              icon: "✎",
              lines: [
                { who: "narr", text: "두리의 쪽지. 배 시간표가 적혀 있다. 맨 아래 한 줄." },
                { who: "narr", text: "'두 규칙이 같은 말이면, 배는 두 번 갈 수 있다.'" },
                { who: "duri", text: "제가 쓴 거예요. 맞는지 몰라서요." },
                { who: "soyul", text: "…절반은 맞았어." },
                { who: "soyul", text: "같은 직선이면, 두 번이 아니라 한 줄 전부가 해야." }
              ],
              found: "두리의 쪽지 — '두 규칙이 같은 말이면, 배는 두 번 갈 수 있다.'"
            },
            {
              id: "boltMarks",
              x: 88,
              y: 30,
              label: "못 자국",
              icon: "◈",
              lines: [
                { who: "narr", text: "판 가장자리의 못 자국. 카드를 걸었던 자리다." },
                { who: "soyul", text: "세 개. 하나가 빠졌어." },
                { who: "duri", text: "…그 카드, 제가 옮겼어요." },
                { who: "soyul", text: "어디에?" },
                { who: "duri", text: "접시대 쪽이에요. 규칙이 셋이면 더 잘 지킬 수 있을 줄 알고요." },
                { who: "soyul", text: "…나중에 그 자리에서 다시 보자." }
              ],
              found: "못 자국 세 개 — 빠진 카드 하나는 두리가 접시대 쪽으로 옮겼다."
            }
          ],
          gate: {
            clues: ["twoLines", "cardBack", "boltMarks"],
            nudge: [
              { who: "soyul", text: "겹친 두 식, 카드 뒷면, 그리고 못 자국. 셋 다 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "규칙판 · 두 장",
            sub: "TWO CARDS",
            icon: "▤",
            lead: "카드는 두 장입니다. 두 식이 겹치는지, 만나지 않는지 보고 고르세요. 한 장이라도 잘못 고르면 규칙판이 스스로 잠기고, 두 집의 순서가 함께 지워집니다.",
            steps: [
              {
                type: "choice",
                lead: "카드 1 — x + y = 3 과 2x + 2y = 6",
                prompt: "두 식을 함께 만족하는 순서쌍은 몇 개인가?",
                options: [
                  {
                    text: "해가 무수히 많다. 두 식이 같은 직선이므로",
                    ok: true
                  },
                  { text: "해가 없다. 두 식이 서로 다르므로", who: "duri", feedback: "다르게 생겼어도 같은 직선일 수 있어요. 2x + 2y = 6은 양변을 2로 나누면 x + y = 3이거든요." },
                  { text: "(1, 2) 하나뿐이다. x + y = 3을 만족하므로", who: "soyul", feedback: "(1, 2)는 둘째 식도 만족해. (2, 1)도 (0, 3)도 그래. 하나가 아니야." },
                  { text: "해가 두 개다. 식이 두 개이므로", who: "soyul", feedback: "식의 개수랑 해의 개수는 달라. 두 식이 같은 직선이면 해는 한 줄 전부야." }
                ]
              },
              {
                type: "choice",
                lead: "카드 2 — x + y = 1 과 x + y = 3",
                prompt: "두 식을 함께 만족하는 순서쌍은?",
                options: [
                  {
                    text: "해가 없다. 두 직선이 평행하므로",
                    ok: true
                  },
                  { text: "해가 무수히 많다. 좌변이 같으므로", who: "duri", feedback: "좌변이 같아도 우변이 달라요. x + y가 1이면서 3일 수는 없잖아요." },
                  { text: "(2, −1)이다. 2 + (−1) = 1이므로", who: "soyul", feedback: "그 점은 첫째 식에서 2 + (−1) = 1이야. 둘째 식은 3이어야 하고." },
                  { text: "(3, 0)이다. 3 + 0 = 3이므로", who: "soyul", feedback: "첫째 식에서 3 + 0 = 3이야. 1이 아니잖아. 둘 다 만족해야 해." }
                ]
              }
            ],
            wrong: { who: "soyul", text: "…두 식을 겹쳐 봐. 같은 직선인지, 나란한지." },
            solveLines: [
              { who: "soyul", text: "첫째는 무수히 많고, 둘째는 없는 거야." },
              { who: "duri", text: "없으면… 저는 어디로 가요?" },
              { who: "soyul", text: "없는 건 이 카드뿐이야. 다른 길을 찾으면 되잖아." },
              { who: "narr", text: "(카드 두 장이 판에서 떨어진다. 빈 못 자리 하나가 그대로 남는다.)" },
              { who: "narr", text: "(판 옆의 문이 열린다. 밖에서 물소리가 들린다.)" }
            ],
            explanation: `
              <h4>해가 무수히 많을 때 · 해가 없을 때</h4>
              <p>두 일차방정식의 해는 <b>두 직선이 만나는 점</b>입니다. 그래서 경우가 세 가지입니다.</p>
              <ul>
                <li><b>한 점에서 만난다</b> → 해가 하나 (보통의 경우)</li>
                <li><b>같은 직선이다</b> → 해가 무수히 많다. 2x + 2y = 6은 양변을 2로 나누면 x + y = 3이므로 첫째 식과 같은 직선입니다.</li>
                <li><b>평행하다</b> → 해가 없다. x + y = 1과 x + y = 3은 기울기가 같고 y절편이 달라, 만나지 않습니다.</li>
              </ul>
              <p>기울기가 같고 y절편이 다르면 평행합니다. 기울기도 y절편도 같으면 같은 직선입니다.</p>
              <p class="answer-line">정답 — 카드 1: 해가 무수히 많다 · 카드 2: 해가 없다</p>`
          },
          hints: [
            "두 식의 해는 두 직선이 만나는 점이에요. 겹치면 어떻게 되는지, 나란하면 어떻게 되는지 생각해 보세요.",
            "2x + 2y = 6의 양변을 2로 나눠 보세요. 첫째 식과 같은 직선이 되는지, 기울기가 같고 높이만 다른지가 보여요.",
            "해의 개수는 두 직선이 만나는 점의 수예요. 겹치면 한 줄 전부, 나란하면 하나도 만나지 않아요."
          ],
          next: "s1r3"
        },
        /* ────────────────────── S1 R3 · 교차판 ────────────────────── */
        {
          id: "s1r3",
          no: "03",
          name: "교차판",
          nameEn: "THE CROSSING BOARD",
          topic: "교차점이 곧 해",
          clock: "23:20",
          bg: "./assets/img/room-cross.jpg",
          enter: [
            { who: "narr", text: "(등대 밖. 물 위에 나무 레일 두 개가 떠 있다. 격자처럼 보인다.)" },
            { who: "duri", text: "교차판이에요. 배는 여기서만 방향을 바꾸고요." },
            { who: "soyul", text: "레일이 두 개야. 하나는 y = 2x, 하나는 x + y = 9." },
            { who: "duri", text: "두 규칙을 다 지키는 자리가 하나 있어요. 거기서만 물이 잔잔해요." },
            { who: "soyul", text: "그 자리를 찾으면 되는 거야." },
            { who: "narr", text: "(물 위에 격자가 떠오른다. 0부터 9까지. 손을 대면 점이 따라온다.)" },
            { who: "duri", text: "물이 잔잔하지 않으면 배를 댈 수 없어요. 마감 종까지 물 위에 떠 있어야 하고요." },
            { who: "soyul", text: "지금은 두 규칙을 같이 보자는 거야." }
          ],
          hotspots: [
            {
              id: "railMarks",
              x: 44,
              y: 58,
              label: "레일 눈금",
              icon: "◫",
              lines: [
                { who: "narr", text: "나무 레일에 눈금이 새겨져 있다. 0부터 9까지, 한 칸씩." },
                { who: "soyul", text: "한 칸씩이야. 반 칸은 없고." },
                { who: "duri", text: "배는 칸에만 설 수 있어요. 칸 사이엔 못 서고요." }
              ],
              found: "레일 눈금 — 0부터 9까지 한 칸씩."
            },
            {
              id: "parallelRails",
              x: 21,
              y: 72,
              label: "나란한 레일",
              icon: "▭",
              lines: [
                { who: "narr", text: "저 아래에 나란한 레일 두 개가 있다. 끝까지 만나지 않는다." },
                { who: "duri", text: "저기엔 배가 못 가요. 만나는 데가 없어서요." },
                { who: "soyul", text: "…해가 없는 자리야. 평행하면 안 만나는 거지." },
                { who: "narr", text: "나란한 레일 위에, 아무것도 없다. 물만 지나간다." }
              ],
              found: "나란한 레일 — 끝까지 만나지 않는다. 해가 없는 자리."
            },
            {
              id: "turnTable",
              x: 79,
              y: 33,
              label: "등대 회전표",
              icon: "◉",
              lines: [
                { who: "narr", text: "등대 옆의 회전표. 불빛이 도는 각도가 적혀 있다." },
                { who: "narr", text: "'한 바퀴에 한 점. 그 점에서만 물이 잔잔하다.'" },
                { who: "soyul", text: "한 점." },
                { who: "duri", text: "두 규칙이 만나는 데요?" },
                { who: "soyul", text: "응. 두 규칙이 만나는 데." }
              ],
              found: "등대 회전표 — '한 바퀴에 한 점.'"
            },
            {
              id: "duriBoat",
              x: 12,
              y: 43,
              label: "두리의 배",
              icon: "▯",
              lines: [
                { who: "narr", text: "작은 배가 레일 옆에 매여 있다. 노가 하나뿐이다." },
                { who: "duri", text: "노가 하나면 한쪽으로만 가요. 돌아오려면 두 번 저어야 해요." },
                { who: "soyul", text: "…두 번. 그럼 두 집 다 갈 수 있겠네." },
                { who: "duri", text: "네? 한 번에 한 곳인데요." }
              ],
              found: "두리의 배 — 노가 하나. 두 번 저으면 두 집."
            }
          ],
          gate: {
            clues: ["railMarks", "parallelRails", "turnTable"],
            nudge: [
              { who: "soyul", text: "레일 눈금과 나란한 레일, 그리고 회전표. 셋 다 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "두 직선 교차판",
            sub: "THE CROSSING BOARD",
            icon: "▫",
            lead: "물 위의 격자를 눌러, 두 레일이 동시에 지나가는 자리에 배를 세우세요. 자리를 찾지 못하면 물이 잔잔해지지 않고, 두리는 배를 대지 못한 채 마감 종까지 물 위에 떠 있어야 합니다.",
            steps: [
              {
                type: "intersect",
                lead: "y = 2x 와 x + y = 9. 두 레일이 함께 지나가는 칸을 누르세요.",
                l1: {
                  a: 2,
                  b: -1,
                  c: 0,
                  label: "y = 2x"
                },
                l2: {
                  a: 1,
                  b: 1,
                  c: 9,
                  label: "x + y = 9"
                },
                minX: 0,
                maxX: 9,
                minY: 0,
                maxY: 9,
                prompt: "두 레일이 만나는 칸을 눌러 배를 세우세요.",
                soft: { who: "duri", text: "…한 규칙만 지켰어요. 배가 맴돌고 있어요." },
                done: { who: "soyul", text: "(3, 6). 둘 다 지킨다." }
              },
              {
                type: "fields",
                lead: "물이 잔잔해진 자리를 순서쌍으로 적으세요.",
                fields: [
                  {
                    key: "xy",
                    kind: "pair",
                    label: "두 레일이 만나는 점",
                    example: "예: (2, 1)",
                    width: 12,
                    answer: K.k3,
                    traps: {
                      "6,3": { who: "duri", text: "저는 6이 먼저인 줄 알았어요. 순서쌍은 (x, y)예요. 앞이 x, 뒤가 y고요." },
                      "9,0": { who: "soyul", text: "9 + 0 = 9는 맞지만, 0 = 2×9는 아니야. 첫째 식 보라고." },
                      "0,9": { who: "soyul", text: "0 + 9 = 9는 맞지만, 9 = 2×0은 아니야." }
                    }
                  }
                ],
                wrong: { who: "soyul", text: "…두 식에 넣어 봐. 둘 다 참이어야 하잖아." }
              }
            ],
            wrong: { who: "soyul", text: "두 규칙을 동시에 지켜야 해. 하나만 지키면 맴돌고." },
            solveLines: [
              { who: "soyul", text: "(3, 6)이야. 6 = 2×3, 3 + 6 = 9." },
              { who: "duri", text: "물이 잔잔해요. …여기서만요." },
              { who: "soyul", text: "여기서만. 그게 해고." },
              { who: "narr", text: "(격자가 한 번 밝아졌다가, 다시 물이 된다. 레일 끝에서 물가 돌턱으로 다리가 놓인다.)" }
            ],
            explanation: `
              <h4>교차점이 곧 해</h4>
              <p>y = 2x는 기울기 2, y절편 0인 직선입니다. x + y = 9는 y = −x + 9, 기울기 −1인 직선입니다.
              두 직선은 한 점에서 만나고, 그 점이 연립방정식의 해입니다.</p>
              <p>y = 2x를 x + y = 9에 대입하면 x + 2x = 9 → 3x = 9 → <b>x = 3</b>, <b>y = 6</b>.</p>
              <p>검산: 6 = 2×3 (참), 3 + 6 = 9 (참). 순서쌍은 <b>(3, 6)</b>입니다.
              순서를 바꾼 (6, 3)은 3 = 2×6이 거짓이므로 해가 아닙니다.</p>
              <p class="answer-line">정답 — (${K.k3})</p>`
          },
          hints: [
            "두 식을 모두 만족하는 칸을 찾아요. y = 2x는 x가 1이면 y가 2, x가 2면 y가 4인 식이에요.",
            "x + y = 9에 y = 2x를 넣으면 x + 2x = 9, 3x = 9가 돼요. 격자에서는 두 식의 값이 모두 맞는 칸을 누르면 돼요.",
            "한 식만 맞는 칸을 누르면 배가 맴돌아요. 두 식의 값이 모두 맞는 칸은 하나뿐이에요. 순서쌍은 앞이 x, 뒤가 y예요."
          ],
          next: "s1r4"
        },
        /* ────────────────────── S1 R4 · 가감 접시대 ────────────────────── */
        {
          id: "s1r4",
          no: "04",
          name: "가감 접시대",
          nameEn: "THE BALANCE TABLE",
          topic: "가감법",
          clock: "23:38",
          bg: "./assets/img/room-plates.jpg",
          enter: [
            { who: "narr", text: "(물가의 돌턱. 놋쇠 접시 두 개가 마주 보고 걸려 있다.)" },
            { who: "duri", text: "접시대예요. 짐을 겹쳐서 무게를 맞출 때 쓰는 곳이에요." },
            { who: "soyul", text: "2x + y = 10. 그리고 x − y = 2." },
            { who: "duri", text: "두 장을 겹쳐 놓으면 한 글자가 없어진다고 했어요." },
            { who: "soyul", text: "…y가 없어지겠네. 하나는 +y, 하나는 −y니까." },
            { who: "duri", text: "없어지면 뭐가 남아요?" },
            { who: "soyul", text: "하나만 남아. 그럼 풀 수 있지." },
            { who: "duri", text: "접시가 안 맞으면… 두 집 이름표가 다 지워져요. 없는 집이 두 개가 되고요." },
            { who: "narr", text: "(접시 한가운데에 카드를 얹는 홈. 부호를 뒤집는 손잡이도 하나 있다.)" }
          ],
          hotspots: [
            {
              id: "plateSign",
              x: 24,
              y: 68,
              label: "접시 밑 부호",
              icon: "◈",
              lines: [
                { who: "narr", text: "접시 밑에 부호가 새겨져 있다. 위는 +, 아래는 −." },
                { who: "soyul", text: "더하는 접시랑 빼는 접시." },
                { who: "duri", text: "빼는 접시는 부호를 뒤집어서 얹는대요." },
                { who: "soyul", text: "…그럼 둘 다 더하는 거네. 하나는 뒤집어서." }
              ],
              found: "접시 밑 부호 — 빼기는 부호를 뒤집어 더하는 것."
            },
            {
              id: "clearMark",
              x: 55,
              y: 46,
              label: "소거대 자국",
              icon: "▭",
              lines: [
                { who: "narr", text: "접시가 닿는 곳에 자국이 있다. 오래 눌린 자리가 두 줄." },
                { who: "soyul", text: "여기서 y가 지워졌어. 자국이 그 모양이고." },
                { who: "duri", text: "지워진 자리만 남아요?" },
                { who: "soyul", text: "응. 지워진 게 증거지." }
              ],
              found: "소거대 자국 — y가 지워진 자리."
            },
            {
              id: "addressNote",
              x: 78,
              y: 24,
              label: "두 집 주소",
              icon: "✎",
              lines: [
                { who: "narr", text: "쪽지에 두 집 주소가 적혀 있다. 서쪽 마을 □번지, 동쪽 마을 □번지." },
                { who: "soyul", text: "번호가 지워졌어. 두 자리 다." },
                { who: "duri", text: "…번호를 모르면 집을 찾을 수 없어요." },
                { who: "soyul", text: "접시가 맞물리면 드러나겠지. 순서만 기억해. 앞이 서쪽." }
              ],
              found: "두 집 주소 — 번지 숫자는 지워져 있다. 앞이 서쪽, 뒤가 동쪽."
            },
            {
              id: "otherCard",
              x: 41,
              y: 20,
              label: "세 번째 카드",
              icon: "▫",
              lines: [
                { who: "narr", text: "못에 카드 하나가 더 걸려 있다. 3x − y = 5." },
                { who: "soyul", text: "규칙판에서 빠진 카드야. 네가 옮겨 걸었지." },
                { who: "duri", text: "네… 규칙이 하나 더 있으면 다 지킬 수 있을 줄 알았어요." },
                { who: "soyul", text: "규칙이 셋이면 어느 둘을 같이 지킬지부터 정해야 해. 이 자물쇠는 둘씩이야." },
                { who: "duri", text: "그럼… 이 카드는요?" },
                { who: "soyul", text: "규칙판 빈 못에 다시 걸어 두자. 순서가 바뀌면 안 되니까." },
                { who: "narr", text: "(카드를 규칙판의 빈 못에 걸어 둔다. 판의 세 자리가 다시 맞는다.)" }
              ],
              found: "세 번째 카드 — 규칙판에서 빠진 3x − y = 5. 두리가 옮겼고, 규칙판에 다시 걸었다."
            }
          ],
          gate: {
            clues: ["plateSign", "clearMark", "addressNote"],
            nudge: [
              { who: "soyul", text: "접시 밑 부호랑 소거대 자국, 주소 쪽지. 셋 다 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "가감 접시",
            sub: "THE BALANCE TABLE",
            icon: "◱",
            lead: "카드 두 장을 접시에 겹쳐 더하세요. 부호를 뒤집어 얹으면 빼는 것과 같습니다. 접시가 맞물리지 않으면 두 집 주소가 함께 지워집니다.",
            steps: [
              {
                type: "elim",
                lead: "2x + y = 10 과 x − y = 2. 겹쳐서 한 문자를 없애세요.",
                eqs: [
                  {
                    a: 2,
                    b: 1,
                    c: 10,
                    label: "2x + y = 10"
                  },
                  {
                    a: 1,
                    b: -1,
                    c: 2,
                    label: "x − y = 2"
                  }
                ],
                answer: K.k5,
                traps: {
                  "2,4": { who: "duri", text: "…저는 작은 수를 먼저 썼어요. 순서쌍은 (x, y)니까 앞이 x예요." },
                  "5,0": { who: "soyul", text: "2×5 + 0 = 10은 맞아. 그런데 5 − 0 = 5야. 둘째 식은 2여야 하잖아." },
                  "4,0": { who: "soyul", text: "(4, 0)은 첫째 식 2×4 + 0 = 8부터 10이 아니야. 두 식에 다 넣어 봐." }
                },
                prompt: "남은 문자를 풀고, 해를 순서쌍으로 적으세요.",
                combineWrong: { who: "soyul", text: "x도 y도 남았어. 하나를 없애야 풀 수 있어." }
              },
              {
                type: "choice",
                lead: "가감법 — 한 문자를 없애는 이유",
                prompt: "가감법의 목적은?",
                options: [
                  {
                    text: "한 문자의 계수 절댓값을 맞춰 없애고, 문자 하나만 남기기 위해",
                    ok: true
                  },
                  { text: "두 식의 값을 서로 비교하기 위해", who: "duri", feedback: "비교하는 게 아니라 하나를 없애요. 그러면 남은 하나를 풀 수 있고요." },
                  { text: "해를 두 배로 만들기 위해", who: "soyul", feedback: "해는 그대로야. 없애는 건 문자지 해가 아니야." },
                  { text: "부등호의 방향을 바꾸기 위해", who: "soyul", feedback: "여기는 등식이야. 방향이 없어. 없애는 건 문자고." }
                ]
              }
            ],
            wrong: { who: "soyul", text: "…계수의 부호를 봐. 여기선 y가 +1과 −1이야." },
            solveLines: [
              { who: "soyul", text: "더하면 3x = 12. x는 4, y는 2네." },
              { who: "duri", text: "4랑 2…요." },
              { who: "soyul", text: "접시가 맞으면 주소 두 자리도 드러나겠지." },
              { who: "narr", text: "(접시가 맞물리며 '철커덕' 소리를 낸다. 물가 바위의 쇠금고가 눈에 들어온다.)" }
            ],
            explanation: `
              <h4>가감법 — 더하거나 빼서 한 문자 없애기</h4>
              <p>2x + y = 10과 x − y = 2를 그대로 더하면 y와 −y가 0이 됩니다.</p>
              <p class="formula">(2x + y) + (x − y) = 10 + 2 → 3x = 12 → x = 4</p>
              <p>x = 4를 x − y = 2에 넣으면 4 − y = 2 → <b>y = 2</b>. 검산하면 2×4 + 2 = 10, 4 − 2 = 2로 둘 다 참입니다.</p>
              <p>없애려는 문자의 계수의 절댓값이 같을 때, 부호가 다르면 <b>더하고</b>, 같으면 <b>빼서</b> 없앱니다.
              빼기는 부호를 바꾸어 더하는 것과 같으므로, 접시에서는 카드를 뒤집어 얹습니다.</p>
              <p class="answer-line">정답 — (${K.k5})</p>`
          },
          hints: [
            "두 식의 y 계수를 보세요. +1과 −1이에요. 그대로 더하면 어떻게 될까요?",
            "(2x + y) + (x − y) = 3x이고, 10 + 2 = 12예요. 3x = 12에서 한 번 더 나누면 x가 나와요.",
            "x를 구했으면 원래 식 하나에 넣어 y를 확인하세요. 서쪽 주소가 x, 동쪽 주소가 y예요."
          ],
          next: "s1r5"
        },
        /* ────────────────────── S1 R5 · 물 위의 점 ────────────────────── */
        {
          id: "s1r5",
          no: "05",
          name: "물 위의 점",
          nameEn: "THE POINT ON THE WATER",
          topic: "자물쇠 · x의 값",
          clock: "23:52",
          bg: "./assets/img/room-point.jpg",
          enter: [
            { who: "narr", text: "(물가. 바위에 쇠금고가 사슬로 묶여 있다. 다이얼은 하나.)" },
            { who: "duri", text: "금고는 두 규칙이 만나는 자리를 묻고 있어요." },
            { who: "soyul", text: "x + y = 9, x − y = 3." },
            { who: "duri", text: "이번엔 y가 없어질까요?" },
            { who: "soyul", text: "더하면. y가 +1, −1이니까." },
            { who: "narr", text: "(금고 옆 물 위에 점 하나가 떠 있다. 잔잔한 자리다.)" },
            { who: "soyul", text: "…아까 잔잔한 자리랑 다르네. 규칙이 바뀌었으니까." },
            { who: "duri", text: "규칙이 바뀌면 잔잔한 자리도 옮겨 가요?" },
            { who: "soyul", text: "응. 두 규칙이 만나는 자리가 곧 해야." },
            { who: "duri", text: "저 점이요. 두 불빛이 만나는 자리요." },
            { who: "soyul", text: "응. 두 규칙이 같이 맞는 자리." },
            { who: "duri", text: "마감 종이 울리면 그 점도 사라져요. 길도 같이요." },
            { who: "duri", text: "읽는 사람은 어디로 가요?" },
            { who: "soyul", text: "…둘 다. 아직은 둘 다 가야 돼." },
            { who: "duri", text: "그럼 읽는 사람도 해가 두 개네요." },
            { who: "soyul", text: "그래. 그래서 아직 못 정했어." }
          ],
          hotspots: [
            {
              id: "pointCoord",
              x: 63,
              y: 55,
              label: "물 위의 점",
              icon: "◉",
              lines: [
                { who: "narr", text: "물 위에 뜬 점. 그 자리만 물이 잔잔하다. 파문이 없다." },
                { who: "soyul", text: "…여기만 조용하네." },
                { who: "duri", text: "두 불빛이 만나는 자리예요. 저기로 배가 가면…" },
                { who: "soyul", text: "배 얘기는 잠깐 접어 두자. 지금은 두 규칙이 만나는 자리를 찾는 거야." }
              ],
              found: "물 위의 점 — 두 불빛이 만나는 자리. 그곳만 물이 잔잔하다."
            },
            {
              id: "vaultDial",
              x: 46,
              y: 42,
              label: "금고 다이얼",
              icon: "▣",
              lines: [
                { who: "narr", text: "쇠금고. 다이얼에 0부터 9까지. 옆에 한 줄. 'x의 값.'" },
                { who: "soyul", text: "해 전체가 아니라, x만." },
                { who: "duri", text: "y는 안 물어봐요?" },
                { who: "soyul", text: "문 하나는 한 가지만 물어. 나머지는 다음 문." }
              ],
              found: "금고 다이얼 — 'x의 값'을 넣는다."
            },
            {
              id: "glassShard",
              x: 78,
              y: 66,
              label: "등대 유리",
              icon: "◈",
              lines: [
                { who: "narr", text: "물가에 유리 조각이 떨어져 있다. 두껍고, 가장자리에 눈금이 새겨져 있다." },
                { who: "soyul", text: "…기울기 눈금이야. 옆에 점도 세 개 찍혀 있어." },
                { who: "duri", text: "그게 뭐예요?" },
                { who: "soyul", text: "직선이 얼마나 비스듬한지 재는 눈금. …이 점 셋은 아직 모르겠어." },
                { who: "narr", text: "유리를 주머니에 넣는다. 차갑다. 아직 물기가 있다." }
              ],
              found: "등대 유리 조각 — 기울기 눈금과 점 세 개가 새겨져 있다."
            },
            {
              id: "turnFour",
              x: 20,
              y: 30,
              label: "회전표의 4",
              icon: "◫",
              lines: [
                { who: "narr", text: "회전표에 4가 찍혀 있다. 손때가 묻은 숫자다." },
                { who: "duri", text: "4번 등대요. 여기요." },
                { who: "soyul", text: "…3장의 나무 조각에 새겨져 있던 번호." },
                { who: "soyul", text: "4번 등대가 여기였어." },
                { who: "duri", text: "4장이랑 4번이랑, 같은 거예요?" },
                { who: "soyul", text: "같은지는 아직 몰라." }
              ],
              found: "회전표의 4 — 3장의 나무 조각이 가리킨 4번 등대."
            }
          ],
          gate: {
            clues: ["pointCoord", "vaultDial", "glassShard"],
            nudge: [
              { who: "soyul", text: "물 위의 점, 다이얼, 유리 조각. 셋 다 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "물 위의 금고",
            sub: "THE VAULT ON THE WATER",
            icon: "▣",
            lead: "x + y = 9 와 x − y = 3. 두 식을 겹쳐 x의 값을 구하고, 금고에 넣으세요. 금고가 열리지 않으면 두 마을을 잇는 길의 표지판도 백지가 됩니다.",
            steps: [
              {
                type: "choice",
                lead: "x + y = 9 와 x − y = 3 을 그대로 더하면?",
                prompt: "두 식을 더한 결과는?",
                options: [
                  {
                    text: "2x = 12 — y가 사라진다",
                    ok: true
                  },
                  { text: "2y = 6 — x가 사라진다", who: "duri", feedback: "더하면 x가 2x가 돼요. x는 안 사라져요. y가 +1과 −1이라 사라지고요." },
                  { text: "2x = 6", who: "soyul", feedback: "9 + 3 = 12야. 9 − 3이 아니고. 더했으니까." },
                  { text: "x = 12", who: "soyul", feedback: "2x = 12까지 왔으면 2로 한 번 더 나눠야 x야." }
                ]
              },
              {
                type: "fields",
                lead: "금고에 넣을 값을 적으세요. 다이얼은 0부터 9까지입니다.",
                fields: [
                  {
                    key: "x",
                    label: "x의 값 (숫자만)",
                    answer: K.k9,
                    width: 3,
                    traps: {
                      3: { who: "duri", text: "3은 y예요. 금고는 x만 묻고 있어요. x를 구해서 넣어 보세요." },
                      9: { who: "soyul", text: "9는 x + y의 값이야. x만 묻고 있잖아." },
                      12: { who: "soyul", text: "12는 2x의 값이야. 아직 x가 아니고. 한 번 더 나눠." }
                    }
                  }
                ],
                wrong: { who: "soyul", text: "2x = 12에서 한 번 더 나눠. 그리고 넣어 봐." }
              }
            ],
            wrong: { who: "soyul", text: "…y를 먼저 없애. 계수가 +1과 −1이니까." },
            solveLines: [
              { who: "soyul", text: "2x = 12. x는 6이야." },
              { who: "narr", text: "(다이얼이 여섯 번 돌아간다. 금고 문이 열리고, 안에서 표지판 하나가 나온다.)" },
              { who: "duri", text: "…표지판이에요. 한 칸이 비어 있어요." },
              { who: "soyul", text: "마지막 칸만 하얗다. 길의 끝이고." },
              { who: "duri", text: "저는 여기로 가면 돼요?" },
              { who: "soyul", text: "응. 두 번 걸으면 두 집 다." },
              { who: "narr", text: "(표지판을 세우자, 물 위의 점에서 두 마을 쪽으로 길이 한 줄 뻗는다.)" }
            ],
            explanation: `
              <h4>가감법으로 x만 구하기</h4>
              <p>x + y = 9와 x − y = 3을 더하면</p>
              <p class="formula">(x + y) + (x − y) = 9 + 3 → 2x = 12 → x = 6</p>
              <p>x = 6을 x + y = 9에 넣으면 6 + y = 9 → y = 3. 해는 (6, 3)입니다.
              금고는 그중 x의 값만 묻습니다. 정답은 <b>6</b>.</p>
              <p>해 전체를 구하지 않아도, 한 문자를 없애면 나머지 하나는 바로 나옵니다.</p>
              <p class="answer-line">정답 — x = ${K.k9}</p>`
          },
          hints: [
            "두 식의 y 계수가 +1과 −1이에요. 그대로 더하면 y가 사라져요.",
            "(x + y) + (x − y) = 2x이고, 9 + 3 = 12예요. 2x = 12에서 한 번 더 나눠요.",
            "금고는 해 전체가 아니라 x만 물어요. y는 넣지 마세요. 12는 2x의 값이에요."
          ],
          next: null
        }
      ],
      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "두 불빛이 만나는 자리",
        bg: "./assets/img/ending-normal-1.jpg",
        cuts: [
          {
            bg: "./assets/img/ending-normal-1.jpg",
            caption: "두 불빛이 물 위 한 점에서 만난다."
          },
          {
            bg: "./assets/img/ending-normal-2.jpg",
            caption: "두 마을 사이에 길이 한 줄 생긴다."
          }
        ],
        letterTitle: "두리의 쪽지",
        letter: [
          "읽는 사람.",
          "오늘 처음으로 두 집을 다 갔어요.",
          "배는 한 번에 한 곳만 가는데, 길은 두 집을 다 이어 줬어요.",
          "그런데 그 길이 어디서 시작하는지, 저는 아직 모르겠어요.",
          "",
          "읽는 사람은요?",
          "읽는 사람도 해가 두 개죠.",
          "",
          "— 두리"
        ],
        note: "길의 마지막 표지판은 아직 하얗다. 물가에서 주운 등대 유리에는 기울기 눈금과 점 세 개가 새겨져 있다. 재검토 페이지에서 그 눈금이 무엇을 가리키는지 확인합니다.",
        outro: "불빛이 만났다. 두리는 두 집 사이를 걸었다. 오늘의 자물쇠는 모두 두 식을 함께 읽어 열렸다. 길의 마지막 표지판과 4장의 마지막 줄만 아직 비어 있다."
      },
      recap: [
        {
          title: "연립일차방정식",
          body: "일차방정식 두 개를 한 쌍으로 묶은 것. 해는 두 식을 동시에 만족하는 순서쌍 (x, y)."
        },
        {
          title: "검산",
          body: "순서쌍을 두 식에 넣어 둘 다 참인지 확인한다. (4,3)은 4+3=7, 4−3=1."
        },
        {
          title: "가감법",
          body: "계수의 절댓값이 같을 때, 부호가 다르면 더하고 같으면 빼서 문자 하나를 없앤다. 빼기는 부호를 바꾸어 더하기."
        },
        {
          title: "해가 무수히 많을 때",
          body: "두 식이 같은 직선. 2x+2y=6은 x+y=3과 같다."
        },
        {
          title: "해가 없을 때",
          body: "두 직선이 평행. x+y=1과 x+y=3은 만나지 않는다."
        },
        {
          title: "교차점",
          body: "두 직선이 만나는 점이 곧 연립방정식의 해다."
        }
      ],
    },
    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 재검토 페이지",
      shortName: "재검토 페이지",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 재검토 페이지 23:40", name: "등대 아래", topic: "순서쌍의 순서 · 한 식만 만족" },
      finale: { kicker: "TRUE · 기록 시각 23:59", name: "두 사람의 해", topic: "길은 여럿" },
      rooms: [
        /* ────────────────────── S2 R1 · 등대 아래 ────────────────────── */
        {
          id: "s2r1",
          no: "01",
          name: "등대 아래",
          nameEn: "BELOW THE LIGHTHOUSE",
          topic: "순서쌍의 순서",
          clock: "23:40",
          bg: "./assets/img/room-base.jpg",
          enter: [
            { who: "narr", text: "(봉서의 4장이 처음으로 돌아간다. 마감 종까지 남은 시간이 다시 60분이 되었다. 이번엔 처음부터 다시 읽는다.)" },
            { who: "narr", text: "(재검토 페이지는 이 장의 마지막 1분을 다시 읽는 것이다. 모래시계는 60:00부터 새로 흐른다.)" },
            { who: "narr", text: "(같은 등대. 같은 바닥. 그런데 규칙판의 두 줄이 다르다.)" },
            { who: "narr", text: "(기록 속 시각 23:40. 처음 읽을 때 지나온 자리다.)" },
            { who: "soyul", text: "재검토 페이지야. 이 장은 아직 닫히지 않았어." },
            { who: "soyul", text: "처음에 받아들인 걸 하나 뒤집어서 다시 읽자." },
            { who: "duri", text: "…이번엔 제가 먼저 찾아볼게요." },
            { who: "narr", text: "(두리가 배낭에서 연필을 꺼낸다. 손이 조금 떨린다.)" },
            { who: "soyul", text: "좋아. 대신 순서를 먼저 확인해." },
            { who: "duri", text: "순서요?" },
            { who: "soyul", text: "순서쌍은 (x, y)야. 그리고 이 장엔 아직 안 본 것이 하나 있어." },
            { who: "duri", text: "…틀리면, 이번엔 어떻게 돼요?" },
            { who: "soyul", text: "마지막 줄이 빈 채로 남아. 손글씨로 적힌 줄이야." }
          ],
          hotspots: [
            {
              id: "board2",
              x: 72,
              y: 36,
              label: "규칙판의 두 줄",
              icon: "▤",
              lines: [
                { who: "narr", text: "규칙판. 이번엔 x + y = 9, x − y = 3." },
                { who: "soyul", text: "아까 봤던 식이야." },
                { who: "duri", text: "답도 아까 그거예요?" },
                { who: "soyul", text: "같은 해야. 다만 적는 순서를 묻는 거야." }
              ],
              found: "규칙판 — x + y = 9, x − y = 3."
            },
            {
              id: "orderMark",
              x: 33,
              y: 76,
              label: "바닥의 순서 표시",
              icon: "◈",
              lines: [
                { who: "narr", text: "지워진 글씨 옆에 작은 표시가 있다. 괄호 한 쌍, 그 안에 빈 자리 두 개." },
                { who: "soyul", text: "( , ). 앞이 x, 뒤가 y." },
                { who: "duri", text: "…저는 늘 큰 수를 앞에 썼어요." },
                { who: "soyul", text: "그게 함정이야. 큰 수가 먼저가 아니야." }
              ],
              found: "바닥의 순서 표시 — ( , ) 앞이 x, 뒤가 y."
            },
            {
              id: "duriPencil",
              x: 19,
              y: 63,
              label: "두리의 연필",
              icon: "✎",
              lines: [
                { who: "narr", text: "연필 끝이 뭉툭하다. 쪽지에 6과 3이 여러 번 적혀 있다." },
                { who: "narr", text: "'(6, 3)', '(3, 6)', '(6, 3)' — 지우고 다시 적은 자국." },
                { who: "duri", text: "어느 쪽이 맞는지 몰라서요." },
                { who: "soyul", text: "둘 다 넣어 보면 알게 돼." }
              ],
              found: "두리의 연필 — (6, 3)과 (3, 6)을 지우고 다시 적었다."
            },
            {
              id: "lamp2",
              x: 86,
              y: 22,
              label: "걸린 등불",
              icon: "◉",
              lines: [
                { who: "narr", text: "등불이 흔들린다. 물 위의 두 갈래 불빛이 겹쳐 있다." },
                { who: "soyul", text: "이번엔 두 갈래가 한 자리에 있어." },
                { who: "duri", text: "…저 자리에, 배를 대면 되는 거예요?" },
                { who: "soyul", text: "그게 이번에 다시 읽을 질문이야." }
              ],
              found: "등불의 두 갈래가 한 자리에 겹쳐 있다. 그 자리에 배를 댈 수 있는지는 아직 모른다."
            }
          ],
          gate: {
            clues: ["board2", "orderMark", "duriPencil"],
            nudge: [
              { who: "soyul", text: "규칙판, 바닥의 순서 표시, 그리고 네 연필. 셋 다 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "순서쌍 · 다시",
            sub: "ORDER AGAIN",
            icon: "◈",
            lead: "이번 장의 첫 함정입니다. 순서쌍은 (x, y) 순서입니다. 넣어서 확인하세요. 순서를 틀리면 4장의 마지막 줄은 빈 채로 남고, 여름이 쓴 문장은 아무도 읽지 못합니다.",
            steps: [
              {
                type: "choice",
                lead: "(6, 3)을 두 식에 넣어 확인하면?",
                prompt: "(6, 3)은 x + y = 9, x − y = 3의 해인가?",
                options: [
                  {
                    text: "해다 — 6 + 3 = 9, 6 − 3 = 3으로 둘 다 참",
                    ok: true
                  },
                  { text: "해다 — 6 + 3 = 9이므로 첫째 식만 맞으면 두 식을 다 만족", who: "duri", feedback: "한 식만 맞아서는 안 돼요. 6 − 3 = 3인지 둘째 식도 꼭 확인해야 해요." },
                  { text: "해가 아니다 — 6 − 3 = 3이므로 둘째 식이 거짓", who: "soyul", feedback: "6 − 3은 3이야. 참이고. 둘째 식을 다시 봐." },
                  { text: "알 수 없다 — y의 값을 모르므로", who: "soyul", feedback: "순서쌍이 두 수의 자리를 정해 줘. 뒤에 온 수가 y야. 넣어서 확인해." }
                ]
              },
              {
                type: "fields",
                lead: "두 식의 해를 순서쌍으로 적으세요.",
                fields: [
                  {
                    key: "xy",
                    kind: "pair",
                    label: "해 (x, y)",
                    example: "예: (2, 1)",
                    width: 12,
                    answer: K.k4,
                    traps: {
                      "3,6": { who: "duri", text: "…저는 큰 수를 먼저 썼어요. 순서쌍은 (x, y)예요. 큰 수가 먼저가 아니고요." },
                      "9,3": { who: "soyul", text: "9는 x + y의 값이야. x 하나가 아니야." },
                      "6,9": { who: "soyul", text: "두 수를 더하면 첫째 식의 9가 안 나와. 어느 수가 x인지 넣어서 확인해." }
                    }
                  }
                ],
                wrong: { who: "soyul", text: "…앞이 x, 뒤가 y야. 넣어서 확인해." }
              }
            ],
            wrong: { who: "soyul", text: "…순서를 먼저 봐. (x, y)." },
            solveLines: [
              { who: "soyul", text: "(6, 3)이야. 6 + 3 = 9, 6 − 3 = 3." },
              { who: "duri", text: "(6, 3). …이번엔 안 틀렸어요." },
              { who: "soyul", text: "응. 안 틀렸어." },
              { who: "narr", text: "(연필이 바닥에 떨어진다. 두리가 그것을 다시 주워 들고, 규칙판 쪽으로 먼저 간다.)" }
            ],
            explanation: `
              <h4>함정 — 순서쌍의 순서를 바꾸는 것</h4>
              <p>순서쌍은 <b>(x, y)</b> 순서입니다. 앞이 x, 뒤가 y입니다.</p>
              <p>(6, 3): 6 + 3 = 9 (참), 6 − 3 = 3 (참) → 해입니다.<br>
              (3, 6): 3 + 6 = 9 (참), 3 − 6 = −3 (거짓) → 해가 아닙니다.</p>
              <p>두 식 중 하나라도 거짓이면 해가 아닙니다. 특히 <b>x − y</b>처럼 빼기가 들어 있으면
              순서를 바꾸었을 때 값이 달라지므로, 반드시 두 식에 넣어 확인해야 합니다.</p>
              <p class="answer-line">정답 — (${K.k4})</p>`
          },
          hints: [
            "순서쌍은 (x, y)예요. 앞의 수가 x, 뒤의 수가 y예요.",
            "빼기가 있는 식이 판정을 갈라요. 앞 수에서 뒤 수를 뺀 값이 둘째 식과 같아야 해요.",
            "두 수 중 하나를 먼저 x에 넣고, 남은 수가 y가 돼요. 검산은 두 식에다 해요."
          ],
          next: "s2r2"
        },
        /* ────────────────────── S2 R2 · 규칙판 ────────────────────── */
        {
          id: "s2r2",
          no: "02",
          name: "규칙판",
          nameEn: "THE RULE BOARD",
          topic: "한 식만 만족하는 순서쌍 · 분수 해",
          clock: "23:46",
          bg: "./assets/img/room-rules.jpg",
          enter: [
            { who: "narr", text: "(규칙판 앞. 카드 두 장이 다시 걸려 있다. 이번엔 겹쳐 있다.)" },
            { who: "duri", text: "x + y = 4, x − y = 1." },
            { who: "soyul", text: "…해가 정수가 아닐 수도 있어." },
            { who: "duri", text: "정수요?" },
            { who: "soyul", text: "1, 2, 3 같은 수. 꼭 그런 수만 있는 건 아니야." },
            { who: "duri", text: "그럼 어떻게 적어요?" },
            { who: "soyul", text: "분수로. 아니면 소수로." },
            { who: "narr", text: "(규칙판 아래에 연필 자국이 여럿 남아 있다. 누가 같은 자리를 여러 번 틀렸다.)" },
            { who: "duri", text: "틀린 답도 자국으로 남는다고요. …그 자국이 마지막 줄을 가리켜요?" },
            { who: "soyul", text: "응. 맞히면 자국이 가리키고, 틀리면 줄이 빈 채로 남아." }
          ],
          hotspots: [
            {
              id: "card31",
              x: 50,
              y: 30,
              label: "겹친 카드",
              icon: "▤",
              lines: [
                { who: "narr", text: "카드에 x + y = 4, x − y = 1. 그 아래 누군가 (3, 1)이라고 적어 두었다." },
                { who: "duri", text: "누가 적어 놨어요." },
                { who: "soyul", text: "확인해 보자. 맞는지." },
                { who: "narr", text: "3 + 1 = 4는 맞다. 3 − 1은 2다. 1이 아니다." }
              ],
              found: "겹친 카드 — (3, 1)이라는 답이 적혀 있다."
            },
            {
              id: "halfMark",
              x: 27,
              y: 58,
              label: "반 칸 표시",
              icon: "◫",
              lines: [
                { who: "narr", text: "판 아래에 반 칸 표시가 있다. 눈금 사이를 반으로 나눈 자국." },
                { who: "soyul", text: "여기선 반 칸도 써." },
                { who: "duri", text: "배는 칸에만 서는데요." },
                { who: "soyul", text: "배가 아니라 사람이 갈 거니까." }
              ],
              found: "반 칸 표시 — 정수가 아닌 해도 있다."
            },
            {
              id: "fracNote",
              x: 76,
              y: 66,
              label: "분수 쪽지",
              icon: "✎",
              lines: [
                { who: "narr", text: "쪽지에 분수 두 개가 적혀 있다. 분모는 둘 다 2, 분자는 지워졌다." },
                { who: "soyul", text: "…분모가 2야. 정수가 아닌 해도 있다는 거지." },
                { who: "duri", text: "…그런 수도 있어요?" },
                { who: "soyul", text: "응. 사람 수가 아니면 얼마든." }
              ],
              found: "분수 쪽지 — 분모가 둘 다 2. 분자는 지워졌다."
            },
            {
              id: "bolt3",
              x: 88,
              y: 32,
              label: "못 자국",
              icon: "◈",
              lines: [
                { who: "narr", text: "못 자국이 이번엔 두 개. 빠진 카드는 아직 없다." },
                { who: "soyul", text: "이번엔 다 있어." },
                { who: "duri", text: "다 있으면 좋은 거예요?" },
                { who: "soyul", text: "확인할 게 줄어. 그 정도." }
              ],
              found: "못 자국 두 개 — 카드는 다 있다."
            }
          ],
          gate: {
            clues: ["card31", "halfMark", "fracNote"],
            nudge: [
              { who: "soyul", text: "겹친 카드, 반 칸 표시, 분수 쪽지. 셋 다 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "한 식만 만족",
            sub: "ONE EQUATION ONLY",
            icon: "▤",
            lead: "카드에 적힌 (3, 1)이 정말 해인지 확인하고, 실제 해를 구하세요. 정수가 아닐 수 있습니다. 한 식만 맞는 답을 그대로 두면, 마지막 줄은 앞 절반만 읽히고 나머지는 빈 채로 남습니다.",
            steps: [
              {
                type: "choice",
                lead: "(3, 1)은 x + y = 4, x − y = 1의 해인가?",
                prompt: "(3, 1)에 대한 판정은?",
                options: [
                  {
                    text: "아니다 — 3 + 1 = 4는 참이지만 3 − 1 = 2라서 둘째 식이 거짓",
                    ok: true
                  },
                  { text: "맞다 — 3 + 1 = 4이므로 해다", who: "duri", feedback: "첫째 식만 봤어요. 둘째 식에 넣으면 3 − 1 = 2예요. 1이 아니고요." },
                  { text: "맞다 — 두 식의 값이 모두 4이므로", who: "soyul", feedback: "둘째 식의 값은 4가 아니라 1이야. 3 − 1 = 2잖아." },
                  { text: "알 수 없다 — 두 식을 더해야 하므로", who: "soyul", feedback: "판정은 넣어 보면 돼. 더할 필요 없어." }
                ]
              },
              {
                type: "fields",
                lead: "두 식의 해를 순서쌍으로 적으세요. 정수가 아니면 분수나 소수로 적어도 됩니다.",
                fields: [
                  {
                    key: "xy",
                    kind: "pair",
                    label: "해 (x, y) · 분수 가능",
                    example: "예: (1, 2) 또는 (2/3, 1/3)",
                    width: 16,
                    answer: K.k6,
                    traps: {
                      "1.5,2.5": { who: "duri", text: "순서가 바뀌었어요. (x, y)에서 앞이 x예요. 어느 쪽이 x인지 두 식에 넣어 확인해 보세요." },
                      "3,1": { who: "soyul", text: "그건 카드에 적힌 값이야. 둘째 식에 넣으면 2가 나와. 1이 아니고." },
                      "2,2": { who: "soyul", text: "2 + 2 = 4는 맞지만, 2 − 2 = 0이야. 1이 아니야." },
                      "4,1": { who: "duri", text: "4 + 1 = 5예요. 첫째 식이 4여야 해요." }
                    }
                  }
                ],
                wrong: { who: "soyul", text: "…더해서 2x를 만든 다음 반으로 나눠." }
              }
            ],
            wrong: { who: "soyul", text: "…한 식만 맞으면 해가 아니야. 둘 다 봐." },
            solveLines: [
              { who: "soyul", text: "더하면 2x = 5. x는 5/2야." },
              { who: "duri", text: "2.5…요." },
              { who: "soyul", text: "그리고 y는 3/2. 1.5고." },
              { who: "narr", text: "(카드가 두 장으로 갈라진다. 반 칸 자리에 물이 고인다. 물 너머로 접시대가 보인다.)" }
            ],
            explanation: `
              <h4>함정 — 한 식만 만족하는 순서쌍</h4>
              <p>(3, 1)은 첫째 식 3 + 1 = 4를 만족하지만, 둘째 식 3 − 1 = 2 ≠ 1을 만족하지 않습니다.
              <b>두 식을 모두</b> 만족해야 해입니다.</p>
              <p>실제 해: 두 식을 더하면 (x + y) + (x − y) = 4 + 1 → 2x = 5 → <b>x = 5/2 = 2.5</b>.
              x + y = 4에 넣으면 5/2 + y = 4 → <b>y = 3/2 = 1.5</b>.</p>
              <p>해가 반드시 정수일 필요는 없습니다. 분수나 소수로 적어도 됩니다.</p>
              <p class="answer-line">정답 — (3, 1)은 해가 아니다 · 해는 (${K.k6})</p>`
          },
          hints: [
            "(3, 1)을 둘째 식에 넣어 보세요. 3 − 1은 1이 아니에요.",
            "두 식을 더하면 y가 사라져요. (x + y) + (x − y) = 2x, 4 + 1 = 5.",
            "2x = 5라서 x는 5를 2로 나눈 값이에요. 정수가 아니어도 분수 그대로 적으면 돼요. y도 같은 방법으로 확인하세요."
          ],
          next: "s2r3"
        },
        /* ────────────────────── S2 R3 · 가감 접시대 ────────────────────── */
        {
          id: "s2r3",
          no: "03",
          name: "가감 접시대",
          nameEn: "THE BALANCE TABLE",
          topic: "가감할 때의 부호",
          clock: "23:52",
          bg: "./assets/img/room-plates.jpg",
          enter: [
            { who: "narr", text: "(접시대. 이번엔 카드에 x의 계수가 둘 다 2다.)" },
            { who: "duri", text: "2x + 3y = 12, 2x − y = 4." },
            { who: "soyul", text: "x 계수가 같아. 그대로 더하면 안 없어져." },
            { who: "duri", text: "그럼 어떻게 해요?" },
            { who: "soyul", text: "빼. 빼는 건 부호를 뒤집어 더하는 거야." },
            { who: "duri", text: "…뒤집어서, 더한다." },
            { who: "soyul", text: "응. 접시 손잡이가 그거야." },
            { who: "duri", text: "이번에 틀리면, 마지막 줄은요?" },
            { who: "soyul", text: "빈 채로 남아. 이번엔 비워 둘 수 없어." }
          ],
          hotspots: [
            {
              id: "bothTwo",
              x: 33,
              y: 26,
              label: "두 카드의 x",
              icon: "▤",
              lines: [
                { who: "narr", text: "두 카드 모두 x의 계수가 2다. 2x + 3y = 12, 2x − y = 4." },
                { who: "soyul", text: "더하면 4x가 돼. x가 안 없어져." },
                { who: "duri", text: "그럼 y를 없애요?" },
                { who: "soyul", text: "y 계수는 3과 −1이야. 그것도 안 없어져. 그래서 빼." }
              ],
              found: "두 카드 — x의 계수가 둘 다 2. 그대로 더하면 4x."
            },
            {
              id: "flipHandle",
              x: 62,
              y: 47,
              label: "뒤집개 손잡이",
              icon: "◫",
              lines: [
                { who: "narr", text: "접시 옆 손잡이. 돌리면 카드의 부호가 전부 뒤집힌다." },
                { who: "soyul", text: "2x − y = 4가 −2x + y = −4가 돼." },
                { who: "duri", text: "그럼 더하면… x가 없어져요." },
                { who: "soyul", text: "맞아. 그리고 4y = 8이 남고." }
              ],
              found: "뒤집개 손잡이 — 카드의 부호를 전부 뒤집는다."
            },
            {
              id: "signScar",
              x: 22,
              y: 66,
              label: "부호 자국",
              icon: "✎",
              lines: [
                { who: "narr", text: "접시 밑에 손톱으로 긁은 자국. '빼기 = 부호 바꿔 더하기.'" },
                { who: "soyul", text: "누가 여러 번 긁었어." },
                { who: "duri", text: "…저처럼요." },
                { who: "soyul", text: "그럼 이번엔 안 긁어도 되겠네." }
              ],
              found: "부호 자국 — '빼기는 부호를 바꿔 더하기'."
            },
            {
              id: "twoHomes2",
              x: 80,
              y: 24,
              label: "두 집 주소",
              icon: "◈",
              lines: [
                { who: "narr", text: "쪽지의 주소가 바뀌어 있다. 물이 번져 숫자는 읽히지 않는다. 아래에 한 줄 — '앞이 서쪽, 뒤가 동쪽.'" },
                { who: "duri", text: "숫자가 안 보여요." },
                { who: "soyul", text: "접시가 맞물리면 드러나. 순서만 기억해. 앞이 서쪽." }
              ],
              found: "두 집 주소 — 숫자는 번졌다. '앞이 서쪽, 뒤가 동쪽.'"
            }
          ],
          gate: {
            clues: ["bothTwo", "flipHandle", "signScar"],
            nudge: [
              { who: "soyul", text: "두 카드의 x, 뒤집개 손잡이, 부호 자국. 셋 다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "가감 접시 · 부호",
            sub: "SIGNS IN THE PLATES",
            icon: "◱",
            lead: "x의 계수가 같습니다. 카드 하나의 부호를 뒤집어 더하면 x가 사라집니다. 부호를 한 항만 바꾸면 접시가 기울어, 마지막 줄이 통째로 빈 채로 남습니다.",
            steps: [
              {
                type: "elim",
                lead: "2x + 3y = 12 와 2x − y = 4. 부호를 뒤집어 겹쳐 보세요.",
                eqs: [
                  {
                    a: 2,
                    b: 3,
                    c: 12,
                    label: "2x + 3y = 12"
                  },
                  {
                    a: 2,
                    b: -1,
                    c: 4,
                    label: "2x − y = 4"
                  }
                ],
                answer: K.k7,
                traps: {
                  "2,3": { who: "duri", text: "…또 앞뒤가 바뀌었어요. (x, y) 순서를 다시 보세요." },
                  "4,1": { who: "soyul", text: "2×4 + 3×1 = 11이야. 12가 아니잖아. 다시 넣어 봐." },
                  "3,0": { who: "soyul", text: "(3, 0)은 첫째 식 2×3 + 3×0 = 6부터 12가 아니야. y도 넣어서 확인해." }
                },
                prompt: "남은 문자를 풀고, 해를 순서쌍으로 적으세요.",
                combineWrong: { who: "soyul", text: "x도 y도 남았어. 카드 하나의 부호를 뒤집어 봐." }
              },
              {
                type: "choice",
                lead: "2x − y = 4의 부호를 뒤집으면?",
                prompt: "부호를 뒤집은 식은?",
                options: [
                  {
                    text: "−2x + y = −4",
                    ok: true
                  },
                  { text: "2x + y = 4", who: "duri", feedback: "한 항만 바꾸면 안 돼요. 양변 전부의 부호를 바꿔요. 우변 4도 −4가 돼요." },
                  { text: "−2x + y = 4", who: "soyul", feedback: "우변도 바꿔야 해. 4가 −4가 돼야 등식이 유지돼." },
                  { text: "−2x − y = −4", who: "soyul", feedback: "−y의 부호를 바꾸면 +y야. 전부 바꾸라고." }
                ]
              }
            ],
            wrong: { who: "soyul", text: "…x 계수가 같으면 빼. 빼기는 부호를 바꿔 더하는 거야." },
            solveLines: [
              { who: "soyul", text: "뒤집어 더하면 4y = 8. y는 2, x는 3이고." },
              { who: "duri", text: "…이번엔 제가 뒤집었어요." },
              { who: "soyul", text: "응. 이번엔 네가." },
              { who: "soyul", text: "더해서 풀든, 뒤집어 빼든, 대입하든 — 닿는 자리는 하나야." },
              { who: "duri", text: "…길은 여럿이에요?" },
              { who: "soyul", text: "도착지는 하나인데, 가는 길은 여럿이지." },
              { who: "narr", text: "(접시가 두 번 울린다. 물 위의 점 앞에 표지판이 하나 더 뜬다.)" }
            ],
            explanation: `
              <h4>함정 — 가감할 때 부호를 틀리는 것</h4>
              <p>2x + 3y = 12와 2x − y = 4는 x의 계수가 같습니다. 그대로 더하면 4x + 2y = 16이 되어
              문자가 둘 다 남습니다. 이때는 <b>빼야</b> 합니다.</p>
              <p>빼기는 둘째 식의 부호를 모두 바꾸어 더하는 것과 같습니다.<br>
              2x − y = 4 → <b>−2x + y = −4</b> (양변 전부의 부호를 바꿉니다)</p>
              <p class="formula">(2x + 3y) + (−2x + y) = 12 + (−4) → 4y = 8 → y = 2</p>
              <p>y = 2를 2x − y = 4에 넣으면 2x − 2 = 4 → 2x = 6 → <b>x = 3</b>. 해는 (3, 2)이고,
              2×3 + 3×2 = 12, 2×3 − 2 = 4로 둘 다 참입니다.</p>
              <p class="answer-line">정답 — (${K.k7})</p>`
          },
          hints: [
            "x의 계수가 둘 다 2예요. 더하면 4x가 되어 없어지지 않아요. 빼야 해요.",
            "빼기는 둘째 식의 부호를 모두 바꿔 더하는 거예요. 우변까지 함께 바꿔야 등식이 유지돼요.",
            "부호를 바꾼 두 식을 더하면 x가 사라지고 y만 남아요. 남은 식에서 y를 구하고, 원래 식에 넣어 x를 확인하세요."
          ],
          next: "s2r4"
        },
        /* ────────────────────── S2 R4 · 물 위의 점 ────────────────────── */
        {
          id: "s2r4",
          no: "04",
          name: "물 위의 점",
          nameEn: "THE POINT ON THE WATER",
          topic: "해가 없는 경우 · 마지막 문장",
          clock: "23:58",
          bg: "./assets/img/room-point.jpg",
          enter: [
            { who: "narr", text: "(물 위의 점 앞. 표지판이 두 개로 늘어 있다. 하나는 글씨가 없다.)" },
            { who: "duri", text: "이번엔 3x + y = 7, 6x + 2y = 15." },
            { who: "soyul", text: "…이상해. 둘째 식이 첫째 식의 두 배쯤인데." },
            { who: "duri", text: "두 배면 같아요?" },
            { who: "soyul", text: "두 배면 같아. 근데 우변은 14가 아니라 15야." },
            { who: "narr", text: "(두리가 표지판을 든다. 아직 글씨가 없다.)" },
            { who: "duri", text: "…이건 뭐예요?" },
            { who: "soyul", text: "마지막 줄. 이 장이 닫히면 적힐 거야." },
            { who: "duri", text: "닫히면 적히는데, 못 닫으면요?" },
            { who: "soyul", text: "못 닫으면 빈 채로 멈춰. 여름의 줄이 영영 안 읽혀." }
          ],
          hotspots: [
            {
              id: "parallel2",
              x: 58,
              y: 36,
              label: "평행한 두 식",
              icon: "▤",
              lines: [
                { who: "narr", text: "3x + y = 7, 6x + 2y = 15. 둘째 식은 첫째의 두 배, 우변만 14가 아니라 15다." },
                { who: "soyul", text: "만나지 않아. 기울기가 같아." },
                { who: "duri", text: "그럼 배는요?" },
                { who: "soyul", text: "못 가. 갈 자리가 없어." }
              ],
              found: "평행한 두 식 — 3x + y = 7 과 6x + 2y = 15."
            },
            {
              id: "blankSign",
              x: 34,
              y: 68,
              label: "빈 표지판",
              icon: "▭",
              lines: [
                { who: "narr", text: "글씨 없는 표지판. 손으로 만지면 아직 물기가 있다." },
                { who: "duri", text: "여기 뭐라고 적혀요?" },
                { who: "soyul", text: "아직 안 적혔어. 4장이 닫혀야 적혀." },
                { who: "duri", text: "그럼 제가 적어도 돼요?" },
                { who: "soyul", text: "…아니. 이건 누가 쓴 거야." }
              ],
              found: "빈 표지판 — 아직 글씨가 없다."
            },
            {
              id: "shard2",
              x: 74,
              y: 62,
              label: "유리 조각",
              icon: "◈",
              lines: [
                { who: "narr", text: "주머니의 유리 조각. 눈금과 점 세 개가 빛을 받아 반짝인다." },
                { who: "soyul", text: "…이 눈금, 기울기야." },
                { who: "duri", text: "기울기가 뭐예요?" },
                { who: "soyul", text: "직선이 얼마나 비스듬한지. 그걸 재는 눈금이야." }
              ],
              found: "유리 조각의 눈금 — 기울기. 옆에 점 세 개."
            },
            {
              id: "twoSigns",
              x: 14,
              y: 40,
              label: "두 번째 표지판",
              icon: "◫",
              lines: [
                { who: "narr", text: "표지판이 하나 더 있다. 이쪽엔 길이 그려져 있다. 갈래가 셋." },
                { who: "duri", text: "길이 세 개예요." },
                { who: "soyul", text: "…도착지는 하나인데, 길은 여럿이야." },
                { who: "duri", text: "읽는 사람. 그 도착지… 바다 위예요. 배는 못 닿아요." },
                { who: "soyul", text: "응. 배가 지나갈 수 없는 자리야." },
                { who: "duri", text: "그럼 저는 어떻게 가요?" },
                { who: "soyul", text: "걸어서. 네게 필요했던 건 배가 아니라 길이었어." },
                { who: "duri", text: "…길은 이미 있어요. 두 집 사이에." },
                { who: "soyul", text: "그래. 그 길의 끝이 저 점이야." }
              ],
              found: "두 번째 표지판 — 도착지는 바다 위, 길은 셋. 배가 아니라 걸어서 가는 길."
            }
          ],
          gate: {
            clues: ["parallel2", "blankSign", "shard2"],
            nudge: [
              { who: "soyul", text: "평행한 두 식, 빈 표지판, 유리 조각. 셋 다 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "만나지 않는 두 식",
            sub: "NEVER MEET",
            icon: "▣",
            lead: "먼저 해가 있는지 확인하고, 마지막으로 이 장의 마지막 줄을 고르세요. 줄을 잘못 고르면 4장은 닫히지 않고, 마지막 줄은 돌아오지 않습니다.",
            steps: [
              {
                type: "choice",
                lead: "3x + y = 7 과 6x + 2y = 15",
                prompt: "두 식을 함께 만족하는 순서쌍은?",
                options: [
                  {
                    text: "해가 없다 — 두 직선이 평행하다",
                    ok: true
                  },
                  { text: "(1, 4)다 — 3×1 + 4 = 7이므로", who: "duri", feedback: "둘째 식에 넣으면 6 + 8 = 14예요. 15가 아니고요." },
                  { text: "해가 무수히 많다 — 둘째가 첫째의 두 배이므로", who: "soyul", feedback: "우변만 1이 커. 6x + 2y = 14여야 같은 직선이야. 15면 나란하고." },
                  { text: "(3, −2)다 — 9 − 2 = 7이므로", who: "soyul", feedback: "둘째 식에서 18 − 4 = 14야. 15가 아니잖아." }
                ]
              },
              {
                type: "elim",
                lead: "이번엔 표지판에 그려진 길이다. x + y = 8 과 x − y = 2.",
                eqs: [
                  {
                    a: 1,
                    b: 1,
                    c: 8,
                    label: "x + y = 8"
                  },
                  {
                    a: 1,
                    b: -1,
                    c: 2,
                    label: "x − y = 2"
                  }
                ],
                answer: K.k8,
                traps: {
                  "3,5": { who: "duri", text: "순서가 바뀌었어요. 앞이 x예요." },
                  "5,0": { who: "soyul", text: "5 + 0 = 5야. 첫째 식은 8이야. 다시 넣어 봐." },
                  "10,0": { who: "soyul", text: "10은 2x의 값이야. 2로 나누면 x가 나와." }
                },
                prompt: "표지판의 길이 만나는 자리를 순서쌍으로 적으세요.",
                combineWrong: { who: "soyul", text: "y가 +1과 −1이야. 그대로 더하면 사라져." }
              },
              {
                type: "line",
                lead: "4장의 마지막 줄. 빈 표지판에 손글씨가 드러난다.",
                prompt: "이 장의 마지막 줄은?",
                options: [
                  {
                    text: "두 사람을 동시에 만족하는 자리는 하나뿐이어도, 그 자리를 찾는 길은 여럿이다.",
                    ok: true
                  },
                  { text: "두 사람이 한자리에 서려면, 한 사람이 자리를 비켜야 한다.", who: "duri", feedback: "…저는 그렇게 생각했어요. 근데 읽는 사람이 두 번 걸으면 된다고 했어요." },
                  { text: "두 식이 만나지 않으면, 두 사람도 만나지 않는다.", who: "soyul", feedback: "만나지 않는 건 두 직선이야. 사람은 아니고." },
                  { text: "해는 언제나 하나다. 둘이면 그것은 해가 아니다.", who: "soyul", feedback: "해가 무수히 많을 때도, 없을 때도 있어. 하나뿐인 건 '만나는 경우'야." }
                ],
                note: "이 줄은 활자가 아니다. 손글씨다. 소율은 그 필체를 어디서 봤는지 말하지 않는다."
              }
            ],
            wrong: { who: "soyul", text: "…기울기부터 봐. 둘이 같은지." },
            solveLines: [
              { who: "soyul", text: "해가 없어. 두 직선이 나란하잖아." },
              { who: "duri", text: "그럼 저기엔 못 가요?" },
              { who: "soyul", text: "여기엔. 근데 다른 길이 있어." },
              { who: "soyul", text: "두 불빛이 만나는 자리는 바다 위야. 배가 지나갈 수 없는 자리." },
              { who: "duri", text: "…그럼 제가 거기 가려면요?" },
              { who: "soyul", text: "걸어서. 네게 필요했던 건 배가 아니라 길이었어." },
              { who: "yeoreum", text: "두 사람을 동시에 만족하는 자리는… 하나뿐이어도," },
              { who: "yeoreum", text: "그 자리를 찾는 길은… 여럿이다." },
              { who: "narr", text: "(표지판에 손글씨가 드러난다. 4장이 닫히자, 바다 위의 점이 길이 된다.)" },
              { who: "narr", text: "(보존서고. 소율이 4장을 덮는다. 하얗던 위쪽 가장자리가, 조금 돌아와 있다.)" },
              { who: "soyul", text: "4장, 끝까지 읽었어. 마지막 줄이 돌아왔어." }
            ],
            explanation: `
              <h4>함정 — 해가 없음을 모르는 것</h4>
              <p>6x + 2y = 15의 양변을 2로 나누면 3x + y = 7.5입니다. 첫째 식은 3x + y = 7.
              기울기는 같고 y절편만 다르므로 <b>두 직선은 평행</b>하고, 만나는 점이 없습니다.
              따라서 <b>해가 없습니다</b>.</p>
              <p>해가 무수히 많으려면 두 식이 같은 직선이어야 합니다. 둘째 식의 우변이 14였다면 3x + y = 7과 같아져
              해가 무수히 많았을 것입니다. 우변이 1 크므로 나란합니다.</p>
              <p>표지판의 길: x + y = 8, x − y = 2 → 더하면 2x = 10 → x = 5, y = 3. 해는 <b>(5, 3)</b>.</p>
              <p class="answer-line">정답 — 해가 없다 · (${K.k8}) · “두 사람을 동시에 만족하는 자리는 하나뿐이어도, 그 자리를 찾는 길은 여럿이다.”</p>`
          },
          hints: [
            "먼저 두 식의 계수를 나란히 놓고 보세요. 한 식의 양변을 같은 수로 나누면 무엇이 같아지고 무엇이 남는지 보여요.",
            "둘째 식의 양변을 2로 나누면 첫째 식과 높이만 달라요. 기울기가 같고 높이가 다르면 만나지 않아요.",
            "표지판의 길은 두 식을 더해 y를 없애면 풀려요. 마지막 줄은 소율이 외운 문장이 아니라, 손글씨로 드러난 문장이에요."
          ],
          next: null
        }
      ],
      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "두 사람의 해",
        bg: "./assets/img/ending-true-1.jpg",
        cuts: [
          {
            bg: "./assets/img/ending-true-1.jpg",
            caption: "바다 위의 점이 길이 된다."
          },
          {
            bg: "./assets/img/ending-true-2.jpg",
            caption: "등대 유리에 비친 손글씨. 활자가 아니다."
          },
          {
            bg: "./assets/img/ending-true-3.jpg",
            caption: "소율이 처음으로, 그 필체를 알아본다."
          }
        ],
        letterTitle: "여름의 마지막 문장",
        letter: ["두 사람을 동시에 만족하는 자리는 하나뿐이어도,", "그 자리를 찾는 길은 여럿이다.", "", "— 4장, 마지막 줄 (손글씨)"],
        noteKicker: "이면 · 필체",
        note: "지워진 글씨는 활자가 아니라 손글씨였다. 소율은 그 필체를 어디서 봤는지 말하지 않는다. 6장에서 확인된다.",
        outro: "두리에게 길이 생겼다. 두 불빛이 만나는 자리는 바다 위, 배가 지날 수 없는 곳이었다. 두리에게 필요했던 것은 배가 아니라 걸어가는 길이었고, 그 한 자리에 닿는 길은 여럿이었다. 더하기도, 대입도, 부호를 뒤집어 빼기도 같은 점에 닿았다. 4장이 닫혔다. 보존서고 낭독대에서 소율은 4장을 덮고, 주머니 속 등대 유리 조각을 한 번 만지고, 등대 아래를 한 번 더 보았다."
      },
      recap: [
        {
          title: "순서쌍의 순서",
          body: "(x, y). (6,3)과 (3,6)은 다르다. 빼기가 있으면 특히 확인한다."
        },
        {
          title: "한 식만 만족",
          body: "두 식을 모두 만족해야 해다. (3,1)은 x+y=4만 만족한다."
        },
        {
          title: "분수 해",
          body: "해가 정수일 필요는 없다. 2x=5 → x=5/2=2.5."
        },
        {
          title: "가감법의 부호",
          body: "계수가 같으면 빼고, 부호가 다르면 더한다. 빼기는 부호를 바꿔 더하기."
        },
        {
          title: "해가 없는 판별",
          body: "평행하면 해가 없다. 3x+y=7과 6x+2y=15 → 3x+y=7.5."
        }
      ],
    },
  },
};
