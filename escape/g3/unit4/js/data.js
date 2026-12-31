/* ==========================================================================
   꼭짓점 항로 · S3-EP04 — Ⅳ. 이차함수
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 힌트 · 해설
   2027-01-01 리부트 정본: docs/story-reboot-canon.md · docs/math3/ep04.md
   · 2026년 12월 화요일 방과 후 16:30~17:30 · 별관 1층 제책실 교정대 → 좌표의 바다 해도실
   · 봉서의 한 시간 60:00 → 0:00 마감 종 · 2단계는 '재검토 페이지'
   저장 키: ninthChapter.ep04.v1 · 2단계 암호: S3-CH4-4
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 해도 접기(대칭축) · 수면 거울(a의 부호)
   ========================================================================== */

/* 2단계 암호는 소스에 평문으로 두지 않는다. */
const _PW = String.fromCharCode(83, 51, 45, 67, 72, 52, 45, 52);   /* S3-CH4-4 */

const GAME = {
  meta: {
    title: "꼭짓점 항로",
    titleEn: "THE VERTEX ROUTE",
    episode: "S3-EP04",
    subtitle: "중학교 3학년 수학 · 4단원",
    unit: "이차함수",
    tagline: "꼭짓점은 끝이 아니야.",
    version: "2.0",
    password: _PW,
    endingVideo: false,
  },

  characters: {
    taeo: { name: "강태오", role: "24 · 항로사", img: "./assets/characters/taeo.jpg",
            bust: "./assets/characters/taeo-bust.png", bustScale: 0.96 },
    sion: { name: "시온", role: "21 · 항로사 수습", img: "./assets/characters/sion.jpg",
            bust: "./assets/characters/sion-cut.png", bustScale: 0.72, bustFade: true },
  },

  intro: {
    beats: [
      { kicker: "2026년 12월, 화요일 방과 후 · 별관 1층 제책실", line: "겨울, 제책실 인쇄기가 아홉 번째 장 넷째 쪽을 물고 나왔다. 기록부 활동은 다섯 시 반까지." },
      { kicker: "16:31 · 4장 「꼭짓점 항로」", line: "「태오는 누나의 마지막 항로에 닿지 못한다. 그 항로는 꼭짓점에서 끝나기 때문이다.」" },
      { kicker: "16:32 · 교정대", line: "교정지 활자가 거꾸로 서 있다. 여름이 바로 읽고, 하린이 빨간 펜을 건넨다." },
      { kicker: "기록 속 시각 03:10 · 좌표의 바다", line: "해도실 1번 도면. 5년 전 누나 하늬의 항로가 꼭짓점에서 끊겨 있다. 항로사 태오와 수습 시온이 기다린다." },
      { kicker: "17:30 · 마감 종", line: "모래시계가 0:00이 되면 모두 바깥 제책실로 밀려난다. 한 시간뿐이다." },
    ],
  },

  stages: {
    /* ═══════════════════════════════ 1단계 ═══════════════════════════════ */
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 다섯 개의 자물쇠",
      shortName: "다섯 개의 자물쇠",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 기록 시각 03:10", name: "해도실", topic: "1번 도면 · 끊긴 항로" },
      finale: { kicker: "FINALE · 기록 시각 04:50", name: "부두", topic: "취소선 · 내려오는 구간" },
      rooms: [
        /* ─────────────────────────── ROOM 0 · 해도실 ─────────────────────────── */
        {
          id: "s1r0", no: "00", name: "해도실", nameEn: "THE CHART ROOM",
          topic: "1번 도면 · 끊긴 항로", clock: "03:10", bg: "./assets/img/room-chartroom.jpg",
          enter: [
            { who: "narr", text: "(2026년 12월, 화요일 방과 후 네 시 반. 별관 1층 제책실. 기록부 활동은 다섯 시 반까지다.)" },
            { who: "narr", text: "(아침 방송에서 소율이 아홉 번째 장을 읽었다. 여름은 이제 활자를 뒤집지 않고 바로 읽는다.)" },
            { who: "narr", text: "(제책실 인쇄기가 4장 「꼭짓점 항로」를 물고 나왔다. 교정대 위에 교정지와 해도 조각 한 장이 놓여 있다.)" },
            { who: "narr", text: "(교정지 활자가 거꾸로 서 있다. 소율이 종이를 돌리려는데, 여름이 먼저 읽는다.)" },
            { who: "narr", text: "(「태오는 누나의 마지막 항로에 닿지 못한다. 그 항로는 꼭짓점에서 끝나기 때문이다.」)" },
            { who: "narr", text: "(거꾸로 읽은 그 줄을 소율이 받아 적는다. 해도 조각 모퉁이에는 작은 1이 찍혀 있다. 3장 끝에서 떨어진 조각이다.)" },
            { who: "narr", text: "(하린이 빨간 펜을 건넨다. 한재우 선생님이 지도한다. 교정대 규칙은 하나다.)" },
            { who: "narr", text: "(찍힌 줄은 아직 일어나지 않았어도 일어난다. 되돌리는 건 빨간 펜뿐, 마감 종 전까지.)" },
            { who: "narr", text: "(해도 조각의 1이 좌표의 바다 1번 도면을 가리킨다. 교정지와 빨간 펜이 책 속으로 내려간다.)" },
            { who: "narr", text: "(안쪽 시계는 기록 속 시각 03:10. 모래시계가 60:00에서 0:00으로 줄기 시작한다. 마감 종까지 한 시간이다.)" },
            { who: "narr", text: "(좌표의 바다, 해도실. 창밖 수평선 위로 항로가 한 줄 휘어 오른다. 꼭짓점에서 끊겨 있다.)" },
            { who: "taeo", text: "강태오, 스물네 살. 항로사야. 이 바다의 문지기지." },
            { who: "narr", text: "(5년 전 봉서식 그날, 이 바다가 기울었다. 그 뒤로 항로는 곧게 가지 않고 이차함수처럼 휜다.)" },
            { who: "taeo", text: "오늘 아침, 1번 도면으로 교정지가 내려왔어." },
            { who: "taeo", text: "「태오는 누나의 마지막 항로에 닿지 못한다. 그 항로는 꼭짓점에서 끝나기 때문이다.」" },
            { who: "sion", text: "선배님, 저 시온이에요. 스물한 살, 항로사 수습이에요. 작년 기운 항로에서부터 따라다녔죠." },
            { who: "narr", text: "(시온, 스물한 살. 태오의 다섯 번째 수습이다. 좌표의 바다 기록에서 태어난 항로사다.)" },
            { who: "taeo", text: "누나 하늬의 마지막 항로는 5년 전 그날이야. 1번 도면엔 아직 꼭짓점에서 끊겨 있어." },
            { who: "sion", text: "누나는 2년 전에 돌아오셨잖아요. 그런데 왜 이 해도에는 그 길이 없어요?" },
            { who: "taeo", text: "그게 오늘 그어야 할 구간이야. 내려오는 구간. 꼭짓점 너머 말이야." },
            { who: "taeo", text: "이 바다의 자물쇠는 기록의 문법으로 걸려 있어. 계산이 맞아야 다음 쪽이 열리지." },
            { who: "sion", text: "찍힌 줄이 살아 있으면요?" },
            { who: "taeo", text: "그 줄이 길을 좁혀. 장치도 그 계산에 맞춰 서고. 계산이 맞아야 풀려. 찍은 사람은 유담이야." },
            { who: "taeo", text: "도착을 세는 사람 말고, 도착한 뒤를 세는 사람으로. 1번 도면부터 펼쳐 보자." },
            { who: "narr", text: "(빨간 펜을 귀에 꽂는다. 도면함 위에 1번 도면이 펼쳐져 있다.)" },
          ],
          hotspots: [
            {
              id: "chartBox", x: 24, y: 58, label: "도면함", icon: "▤",
              lines: [
                { who: "narr", text: "도면함에 1번부터 9번까지 도면이 꽂혀 있다. 그중 1번만 뽑아 놓았다." },
                { who: "taeo", text: "1번 도면. 모눈이 깔려 있고, 한 칸이 1해리야." },
                { who: "sion", text: "9번 도면은 비어 있네요." },
                { who: "taeo", text: "9번은 아직 안 그렸어. 아홉 번째 장이 그렇지." },
                { who: "taeo", text: "이 바다의 잠금은 수학으로 걸려 있어. 기록을 읽는 문법이지." },
              ],
              found: "1번 도면 — 모눈 한 칸이 1해리. 곡선이 꼭짓점에서 끊겨 있다.",
            },
            {
              id: "proof", x: 58, y: 74, label: "교정지", icon: "▥",
              lines: [
                { who: "narr", text: "A4 한 장. 활자로 한 줄이 찍혀 있고, 아래는 비어 있다. 활자는 거꾸로 서 있다." },
                { who: "sion", text: "여백에 「꼭짓점」이라고 적혀 있어요. 유담 씨 활자고요." },
                { who: "taeo", text: "문예부 편집장 유담. 이 장을 교정하는 사람이야. 항로사들은 꼭짓점을 정점이라고도 불러." },
                { who: "taeo", text: "그 사람 계산에는 늘 그 단어가 들어 있어. 꼭짓점에서 멈춘다고 믿는 거지." },
                { who: "sion", text: "여백은 왜 비어 있는 거예요?" },
                { who: "taeo", text: "비어 있는 게 아니라 아직 안 쓴 자리야. 빨간 펜으로 고치라고 남겨 둔 거지." },
              ],
              found: "교정지 — 찍힌 한 줄과 빈 여백. 여백에 「꼭짓점」. 활자는 거꾸로.",
            },
            {
              id: "log", x: 74, y: 32, label: "누나의 항로 기록", icon: "▭",
              lines: [
                { who: "narr", text: "벽에 붙은 항로 기록. 5년 전 누나 하늬의 마지막 배가 지나간 자리다." },
                { who: "taeo", text: "출항 03:00, 꼭짓점 통과 04:20. 그 뒤로 기록이 없어." },
                { who: "sion", text: "돌아온 기록은 어디 있어요?" },
                { who: "taeo", text: "없어. 꼭짓점에서 끊겼으니까. 2년 전 누나는 다른 길로 돌아왔고." },
                { who: "sion", text: "…그럼 이 해도에는 그 길이 아직 없는 거네요." },
                { who: "taeo", text: "응. 오늘 그 구간을 다시 그리려는 거야." },
              ],
              found: "하늬의 항로 기록 — 출항 03:00, 꼭짓점 04:20. 내려온 기록이 없다.",
            },
            {
              id: "shelf", x: 40, y: 84, label: "소지품 선반", icon: "▧",
              lines: [
                { who: "narr", text: "선반 위에 빨간 펜, 활자집게, 돋보기, 접는 자가 놓여 있다." },
                { who: "taeo", text: "접는 자는 해도를 접을 때 쓰는 거야. 모눈이 보이는 자고." },
                { who: "sion", text: "접으면 뭐가 보이는 거예요?" },
                { who: "taeo", text: "두 점이 겹쳐. 겹치는 자리에 접는 선이 생기지." },
              ],
              found: "소지품 — 빨간 펜 · 활자집게 · 돋보기 · 접는 자.",
            },
            {
              id: "window", x: 88, y: 30, label: "창밖의 배", icon: "◉",
              lines: [
                { who: "narr", text: "창밖의 기운 항로. 배가 꼭짓점에 걸려 있고, 돛이 수평선과 나란하다." },
                { who: "sion", text: "저 배는요. 올라가기만 하네요." },
                { who: "taeo", text: "내려오는 구간이 비어 있어. 선이 없으면 배도 못 가지." },
                { who: "sion", text: "선을 그리면 가는 건가요?" },
                { who: "taeo", text: "응. 정의역이 실수 전체잖아. 꼭짓점 너머에도 선은 이어져." },
              ],
              found: "창밖의 배 — 꼭짓점에서 멈춰 있다. 내려오는 선이 비어 있다.",
            },
          ],
          puzzle: null,
          hints: [],
          next: "s1r1",
        },

        /* ─────────────────────────── ROOM 1 · 폭 손잡이 ─────────────────────────── */
        {
          id: "s1r1", no: "01", name: "폭 손잡이", nameEn: "THE WIDTH DIAL",
          topic: "y=ax² · 폭과 방향", clock: "03:25", bg: "./assets/img/room-dial.jpg",
          enter: [
            { who: "narr", text: "(해도실을 나와 갑판으로 나간다. 황동 다이얼이 놓여 있다.)" },
            { who: "narr", text: "(표적판 위에 금빛 곡선이 한 줄 그어져 있다.)" },
            { who: "sion", text: "이 손잡이로 항로의 폭을 정해요. 좁으면 빠르다던데요." },
            { who: "taeo", text: "좁으면 빠른 게 아니야. 좁으면 가파른 거지." },
            { who: "sion", text: "같은 말 아니에요?" },
            { who: "taeo", text: "달라. 폭은 a가 정하고, 빠르기는 배가 정하니까." },
            { who: "narr", text: "(표적판에 y=2x²의 곡선이 지나간다. 3해리 지점 높이만 비어 있다.)" },
            { who: "sion", text: "3해리면 6인가요? 2 곱하기 3." },
            { who: "taeo", text: "시온, x를 먼저 제곱하라고. 3²은 9야." },
            { who: "sion", text: "…그럼 18이네요." },
            { who: "taeo", text: "그래. 다이얼 눈금을 읽어. 계산이 맞아야 이 항로의 다음 쪽이 열려." },
            { who: "sion", text: "이걸 못 맞추면 어떻게 되는데요?" },
            { who: "taeo", text: "항로가 안 열려. 배는 꼭짓점에 걸린 채로 마감 종을 맞아." },
          ],
          hotspots: [
            {
              id: "target", x: 58, y: 46, label: "표적판의 눈금", icon: "◎",
              lines: [
                { who: "narr", text: "표적판에 동심원이 세 개. 안쪽부터 1, 2, 3해리다." },
                { who: "taeo", text: "가로가 x, 세로가 y야. 곡선이 어느 고리를 지나가는지 보라고." },
                { who: "sion", text: "3해리에서 곡선이 제일 위에 있네요." },
                { who: "taeo", text: "y가 커지는 자리야. 높이가 함숫값이지." },
              ],
              found: "표적판의 눈금 — 가로 x, 세로 y. 곡선이 지나는 높이가 함숫값.",
            },
            {
              id: "curveRuler", x: 30, y: 66, label: "곡선자", icon: "◠",
              lines: [
                { who: "narr", text: "곡선자가 세 자루 걸려 있다. 휘어진 정도가 다르다." },
                { who: "taeo", text: "3배로 휜 자, 1/3만큼 휜 자. 이 둘의 폭을 비교해 봐." },
                { who: "sion", text: "3배로 휜 쪽이 더 좁아 보여요." },
                { who: "taeo", text: "맞아. a의 절댓값이 클수록 폭이 좁아. 크다고 넓어지는 게 아니고." },
              ],
              found: "곡선자 — a의 절댓값이 클수록 폭이 좁다. 3배로 휜 쪽이 좁다.",
            },
            {
              id: "memo", x: 76, y: 66, label: "시온의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "다이얼 옆에 접힌 메모가 있다. 「좁으면 빠르다」." },
                { who: "sion", text: "이거 제가 적어 둔 건데요." },
                { who: "taeo", text: "왜 그렇게 적어 둔 거야?" },
                { who: "sion", text: "좁은 길이 먼저 도착할 것 같아서요." },
                { who: "taeo", text: "폭과 속도는 다른 거야. 폭은 a의 절댓값이 정해." },
              ],
              found: "시온의 메모 — 「좁으면 빠르다」. 폭과 속도를 섞은 말이다.",
            },
            {
              id: "wheel", x: 20, y: 34, label: "황동 다이얼", icon: "◍",
              lines: [
                { who: "narr", text: "다이얼에 −3부터 3까지 눈금이 있고, 0도 있다." },
                { who: "taeo", text: "a에 0을 넣으면 곡선이 안 생기고 직선이 돼." },
                { who: "sion", text: "그럼 이차함수가 아니네요?" },
                { who: "taeo", text: "응. a≠0이어야 이차함수지." },
              ],
              found: "황동 다이얼 — a에 0을 넣으면 이차함수가 아니다.",
            },
            {
              id: "deckMark", x: 46, y: 84, label: "갑판의 홈", icon: "▥",
              lines: [
                { who: "narr", text: "갑판에 곡선을 따라 홈이 파여 있다. 위로 볼록한 홈하고 아래로 볼록한 홈." },
                { who: "taeo", text: "부호가 방향을 정해. 음수면 꼭짓점이 위에 있고." },
                { who: "sion", text: "그럼 위로 볼록인 거예요?" },
                { who: "taeo", text: "응. y=−x²은 위로 볼록하고." },
              ],
              found: "갑판의 홈 — a<0이면 위로 볼록, 꼭짓점이 가장 높다.",
            },
          ],
          gate: {
            clues: ["target", "curveRuler", "memo"],
            nudge: [
              { who: "taeo", text: "표적판 눈금, 곡선자, 시온의 메모. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "폭 손잡이", sub: "THE WIDTH DIAL", icon: "◍",
            lead: "a는 폭과 방향을 함께 정합니다. 폭을 못 정하면 항로가 열리지 않고, 내려오는 구간도 빈 채로 남습니다.",
            steps: [
              {
                type: "fields",
                lead: "표적판에 y=2x²의 곡선이 지나갑니다. 3해리 지점의 높이를 읽습니다.",
                prompt: "y=2x²에서 x=3일 때 y의 값은?",
                fields: [
                  { key: "y", label: "y의 값", answer: "18", example: "숫자", width: 4,
                    traps: [
                      { v: "6", who: "sion", text: "x를 먼저 제곱해요. 2 곱하기 3이 아니고요. 제곱한 값에 a를 곱해요." },
                      { v: "9", who: "taeo", text: "9는 3²이야. a를 아직 안 곱했고." },
                    ] },
                ],
                wrong: { who: "taeo", text: "x를 제곱한 다음 a를 곱해. 두 단계야." },
              },
              {
                type: "choice",
                lead: "곡선자 두 자루를 나란히 봅니다.",
                prompt: "y=3x²과 y=(1/3)x² 중 폭이 좁은 것은?",
                options: [
                  { text: "y=3x²", ok: true },
                  { text: "y=(1/3)x²", who: "sion", feedback: "a의 절댓값이 클수록 폭이 좁아요. 크다고 넓어지는 게 아니고요." },
                ],
              },
              {
                type: "choice",
                lead: "갑판의 홈을 손으로 훑습니다.",
                prompt: "y=−x²의 그래프 모양은?",
                options: [
                  { text: "위로 볼록", ok: true },
                  { text: "아래로 볼록", who: "sion", feedback: "a가 음수면 꼭짓점이 위에 있고, 위로 볼록해요." },
                ],
              },
              {
                type: "choice",
                lead: "다이얼을 −2에 맞추자 표적판에 점이 하나 찍힙니다.",
                prompt: "y=−2x²이 지나는 점은?",
                options: [
                  { text: "(1, −2)", ok: true },
                  { text: "(1, 2)", who: "sion", feedback: "a가 음수면 x를 넣은 값에 −가 붙어요. 1²×(−2)=−2고요." },
                  { text: "(−1, 2)", who: "taeo", feedback: "x가 −1이어도 제곱하면 1이야. 부호는 a에서 온다고." },
                ],
              },
              {
                type: "choice",
                lead: "도면 여백에 식 네 개가 적혀 있습니다.",
                prompt: "다음 중 이차함수인 것은?",
                options: [
                  { text: "y=x²+2x", ok: true },
                  { text: "y=2x+1", who: "sion", feedback: "x² 항이 있어야 이차함수예요. 2x+1은 일차함수고요." },
                  { text: "y=x+2", who: "taeo", feedback: "그것도 일차야. x² 항이 없잖아." },
                  { text: "y=3x−5", who: "sion", feedback: "일차예요. 기울기만 있는 식이잖아요." },
                ],
              },
            ],
            wrong: { who: "taeo", text: "a는 폭과 방향을 함께 정해. x는 먼저 제곱하고." },
            solveLines: [
              { who: "taeo", text: "18, y=3x², 위로 볼록, (1, −2), y=x²+2x." },
              { who: "sion", text: "다이얼이 저절로 돌아가요." },
              { who: "taeo", text: "폭이 정해졌어. 이제 접는 선을 찾아야지." },
              { who: "narr", text: "(황동 다이얼이 두 번 딸깍. 표적판 곡선이 제 폭을 찾아간다.)" },
            ],
            explanation: `
              <h4>y=ax²의 폭과 방향</h4>
              <p><b>이차함수</b>는 y=ax²+bx+c (a≠0) 꼴의 함수입니다. x² 항이 없으면 일차함수입니다.</p>
              <ul>
                <li>y=2x²에 x=3을 넣으면 y=2×9=<b>18</b>입니다. x를 먼저 제곱합니다.</li>
                <li><b>a의 절댓값</b>이 클수록 폭이 좁습니다. y=3x²이 y=(1/3)x²보다 좁습니다.</li>
                <li><b>a의 부호</b>가 방향을 정합니다. a&gt;0이면 아래로 볼록, a&lt;0이면 위로 볼록.</li>
                <li>a=0이면 x² 항이 사라져 이차함수가 아닙니다.</li>
              </ul>
              <p class="answer-line">정답 — 18 · y=3x² · 위로 볼록 · (1, −2) · y=x²+2x</p>`,
          },
          hints: [
            "표적판에 3해리 지점을 찍어 봐. 곡선이 그 자리에서 어느 높이에 있지?",
            "a는 폭과 방향을 같이 정해. 부호는 방향, 절댓값은 폭이야.",
            "곡선자의 휘어진 정도를 봐. 계수가 큰 쪽과 작은 쪽, 어느 쪽이 먼저 올라가지?",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── ROOM 2 · 접는 해도 ─────────────────────────── */
        {
          id: "s1r2", no: "02", name: "접는 해도", nameEn: "THE FOLDED CHART",
          topic: "평행이동 · 대칭축", clock: "03:55", bg: "./assets/img/room-fold.jpg",
          enter: [
            { who: "narr", text: "(해도대에 1번 도면이 펼쳐져 있고, 그 위에 접는 자가 놓여 있다.)" },
            { who: "narr", text: "(인쇄기로 찍어 낸 장이라 선이 위아래로 뒤집혀 보인다.)" },
            { who: "taeo", text: "뒤집어 읽으면 누나 항로야. 꼭짓점이 제일 높은 자리고." },
            { who: "sion", text: "여기요. 접으면 두 점이 겹치는 자리가 나와요." },
            { who: "taeo", text: "접는 선이 대칭축이야. 포물선은 그 선을 기준으로 좌우가 똑같아." },
            { who: "sion", text: "그럼 식에도 그 선이 있는 건가요?" },
            { who: "taeo", text: "있어. (x−p)²의 p가 그 선의 자리지." },
            { who: "narr", text: "(해도 위에 두 점이 금빛으로 찍혀 있다. 높이는 같고 자리는 다르다.)" },
            { who: "sion", text: "이 두 점이 겹치게 하면 되는 거죠?" },
            { who: "taeo", text: "응. 다만 부호를 조심해. 접는 선은 움직인 방향 그대로지." },
            { who: "sion", text: "식은 반대라고 배웠는데요." },
            { who: "taeo", text: "그래서 사람들이 자주 틀리지. 접는 선 +2면 식은 (x−2)²." },
            { who: "sion", text: "부호를 반대로 쓰면 어떻게 돼요?" },
            { who: "taeo", text: "두 점이 안 겹쳐. 축을 못 찾으면 이 항로는 끊긴 채로 남아." },
          ],
          hotspots: [
            {
              id: "twoPoints", x: 52, y: 38, label: "겹쳐지는 두 점", icon: "◉",
              lines: [
                { who: "narr", text: "해도 위의 두 점. 왼쪽 0해리, 오른쪽 4해리. 높이는 같다." },
                { who: "taeo", text: "같은 높이의 두 점을 잡으면 대칭축이 하나로 정해진다." },
                { who: "sion", text: "0하고 4 사이면 2인가요?" },
                { who: "taeo", text: "응. 한가운데지. 접으면 딱 겹쳐." },
              ],
              found: "겹쳐지는 두 점 — 0해리와 4해리, 같은 높이. 가운데가 접는 선.",
            },
            {
              id: "crease", x: 64, y: 56, label: "접는 선의 눈금", icon: "▥",
              lines: [
                { who: "narr", text: "해도 한가운데에 희미하게 접힌 자국이 있다. 돋보기로 보니 눈금 2." },
                { who: "taeo", text: "5년 전에도 여기를 접었어. 누나 하늬가 접은 거지." },
                { who: "sion", text: "왜 접으셨어요?" },
                { who: "taeo", text: "축을 찾으려고. 누나는 그때도 이 접는 법을 알고 있었어." },
              ],
              found: "접는 선의 눈금 — 2. 5년 전에도 하늬가 같은 자리를 접었다.",
            },
            {
              id: "erased", x: 38, y: 70, label: "지워진 내려오는 구간", icon: "◌",
              lines: [
                { who: "narr", text: "오른쪽 아래 구간이 비어 있다. 종이를 지우개로 문지른 자국은 없다." },
                { who: "taeo", text: "뒤집어 보면, 비어 있는 곳은 꼭짓점 너머로 내려오는 구간이야." },
                { who: "sion", text: "누가 지운 게 아니에요?" },
                { who: "taeo", text: "지우개로 지운 게 아니야. 5년 전 이 항로에 「꼭짓점에서 끝난다」는 줄이 찍혔어." },
                { who: "taeo", text: "찍힌 줄이 살아 있으면 길이 그쪽으로 좁아져. 그래서 이 구간이 비었어." },
                { who: "sion", text: "누나가 지운 게 아니라, 그 줄이 지운 거네요." },
                { who: "taeo", text: "그래. 유담의 손도 아니야. 유담이 찍은 그 줄이야." },
              ],
              found: "지워진 내려오는 구간 — 지우개 자국이 없다. 찍힌 줄이 길을 좁혀 비었다.",
            },
            {
              id: "ruler", x: 22, y: 48, label: "접는 자", icon: "▭",
              lines: [
                { who: "narr", text: "접는 자에 모눈이 새겨져 있다. 한 칸이 1해리." },
                { who: "taeo", text: "자를 세우고 반대쪽을 접어. 종이를 대칭으로 옮겨 주는 거야." },
                { who: "sion", text: "한 번만 접어도 되는 거예요?" },
                { who: "taeo", text: "두 점이 겹칠 거면 한 번이면 돼." },
              ],
              found: "접는 자 — 모눈 한 칸이 1해리. 세우고 반대쪽을 접는다.",
            },
            {
              id: "note", x: 80, y: 76, label: "해도 밑의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "해도 밑에 눌려 있던 메모. 「위로 3, 오른쪽 2」." },
                { who: "sion", text: "누나가 쓴 글씨인가요?" },
                { who: "taeo", text: "응. 5년 전에 이 항로를 옮겨 그리며 적어 둔 거야." },
                { who: "sion", text: "위로 3이면 x²+3이고, 오른쪽 2면 (x−2)²이잖아요." },
                { who: "taeo", text: "부호가 다르지. 그게 평행이동이고." },
              ],
              found: "해도 밑의 메모 — 「위로 3, 오른쪽 2」. 이동의 방향과 수.",
            },
          ],
          gate: {
            clues: ["twoPoints", "crease", "erased"],
            nudge: [
              { who: "taeo", text: "겹치는 두 점, 접는 선의 눈금, 비어 있는 구간. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "접는 해도", sub: "FOLD THE CHART", icon: "▥",
            lead: "해도를 접어 대칭축을 찾습니다. 접는 선을 놓치면 두 점이 겹치지 않고, 항로는 끊긴 채로 남습니다.",
            steps: [
              {
                type: "choice",
                lead: "해도 밑의 메모에 「위로 3」이라고 적혀 있습니다.",
                prompt: "y=x²을 y축 방향으로 3만큼 평행이동한 식은?",
                options: [
                  { text: "y=x²+3", ok: true },
                  { text: "y=x²−3", who: "sion", feedback: "위로 3이면 +3을 붙여요. 아래로 갈 때 −고요." },
                  { text: "y=(x−3)²", who: "taeo", feedback: "그건 오른쪽으로 옮긴 식이야. 위로는 괄호 밖이고." },
                ],
              },
              {
                type: "choice",
                lead: "메모에는 「위로 3」에 이어 「오른쪽 2」도 적혀 있습니다.",
                prompt: "y=x²을 x축 방향으로 2만큼 평행이동한 식은?",
                options: [
                  { text: "y=(x−2)²", ok: true },
                  { text: "y=(x+2)²", who: "sion", feedback: "오른쪽으로 2면 괄호 안이 (x−2)예요. 부호가 반대고요." },
                  { text: "y=x²+2", who: "taeo", feedback: "그건 위로 2만큼 옮긴 식이지." },
                ],
              },
              {
                type: "foldAxis",
                lead: "해도 위의 두 점을 겹치게 접습니다. 접는 선을 옮기고 「접기」를 누릅니다.",
                prompt: "두 점이 겹치도록 접는 선을 옮기세요.",
                graph: { a: 1, p: 2, q: 0, xMin: -1.5, xMax: 5.5, points: [[0, 4], [4, 4]] },
                answer: 2,
                step: 0.25,
                wrong: { who: "taeo", text: "아직 안 겹쳤어. 두 점에서 똑같은 거리에 있는 선을 찾아." },
              },
              {
                type: "fields",
                lead: "접힌 자리를 식으로 적습니다.",
                prompt: "이 해도의 접는 선(대칭축)을 x의 값으로 적으세요.",
                fields: [
                  { key: "x", label: "축 x =", answer: "2", example: "숫자", width: 3, decimal: true,
                    traps: [
                      { v: "-2", who: "sion", text: "접는 선은 움직인 방향 그대로예요. 식의 부호와 반대인 이유를 생각해 보세요." },
                      { v: "4", who: "taeo", text: "4는 점의 자리야. 두 점의 한가운데를 좀 봐." },
                    ] },
                ],
                wrong: { who: "taeo", text: "두 점의 한가운데를 구해 봐. 두 x좌표의 평균이야." },
              },
            ],
            wrong: { who: "taeo", text: "위로는 괄호 밖, 오른쪽은 괄호 안이야. 접는 선은 눈금으로 읽고." },
            solveLines: [
              { who: "taeo", text: "x²+3, (x−2)², 그리고 접는 선은 2." },
              { who: "sion", text: "접었더니 진짜 겹치네요." },
              { who: "taeo", text: "두 점이 겹치면 축이 정해져. 그 축이 꼭짓점 자리고." },
              { who: "narr", text: "(해도의 절반이 접혀 올라가고, 금빛 두 점이 한 점으로 합쳐진다.)" },
            ],
            explanation: `
              <h4>평행이동과 대칭축</h4>
              <p>그래프를 옮겨도 모양은 그대로입니다. 옮긴 자리만 식에 적힙니다.</p>
              <ul>
                <li><b>위로 3</b> → y=x²<b>+3</b> (괄호 밖, 부호 그대로)</li>
                <li><b>아래로 3</b> → y=x²−3</li>
                <li><b>오른쪽 2</b> → y=<b>(x−2)</b>² (괄호 안, 부호 반대)</li>
                <li><b>왼쪽 2</b> → y=(x+2)²</li>
              </ul>
              <p>y=(x−2)²의 꼭짓점은 (2, 0)이고, 대칭축은 <b>x=2</b>입니다. 접는 선은 움직인 방향 그대로 +2인데,
              식의 괄호 안은 −2가 됩니다. 괄호를 0으로 만드는 값이 꼭짓점의 x이기 때문입니다.</p>
              <p class="answer-line">정답 — y=x²+3 · y=(x−2)² · 축 x=2</p>`,
          },
          hints: [
            "모눈을 접어 두 점이 겹치게 해 봐. 접는 선이 어디에 생기지?",
            "포물선은 접는 선을 기준으로 좌우가 같아. 그 선이 대칭축이야.",
            "접는 선의 눈금과 식의 괄호 부호를 나란히 놓고 봐. 둘이 반대지?",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── ROOM 3 · 꼭짓점 등대 ─────────────────────────── */
        {
          id: "s1r3", no: "03", name: "꼭짓점 등대", nameEn: "THE VERTEX BEACON",
          topic: "y=a(x−p)²+q · 꼭짓점·축·최댓값·최솟값", clock: "04:10", bg: "./assets/img/room-beacon.jpg",
          enter: [
            { who: "narr", text: "(해도대에서 등대 계단을 올라 렌즈실에 선다. 거대한 렌즈가 돌고 있다.)" },
            { who: "narr", text: "(바닥에 황동 좌표판이 깔려 있다.)" },
            { who: "sion", text: "렌즈에 금빛 점이 하나 비쳐요. 곡선이 방향을 바꾸는 자리고요." },
            { who: "taeo", text: "그게 꼭짓점이야. 식에서 바로 읽어." },
            { who: "sion", text: "어디를 보면 돼요?" },
            { who: "taeo", text: "세 자리야. a, 괄호 안, 괄호 밖. q가 꼭짓점의 높이지." },
            { who: "narr", text: "(좌표판에 y=(x+3)²의 곡선이 새겨져 있다. 꼭짓점 자리엔 금빛 점이 없다.)" },
            { who: "sion", text: "괄호가 0이 되는 x가 −3이니까… 꼭짓점은 (−3, 0)이네요." },
            { who: "taeo", text: "맞아. 부호를 그대로 옮기면 (3, 0)이 돼. 제일 흔한 실수가 그거야." },
            { who: "sion", text: "저도 그렇게 틀렸어요. 처음에." },
            { who: "taeo", text: "다들 그렇게 틀리지. 축 자를 다시 봐." },
            { who: "sion", text: "축을 못 읽으면 어떻게 돼요?" },
            { who: "taeo", text: "등대가 방향을 잃어. 배는 꼭짓점을 넘지 못하지." },
          ],
          hotspots: [
            {
              id: "lens", x: 50, y: 28, label: "등대 렌즈", icon: "◉",
              lines: [
                { who: "narr", text: "렌즈가 한 바퀴 돌 때마다 곡선이 한 번씩 비친다. 방향이 바뀌는 점만 밝다." },
                { who: "taeo", text: "제일 밝은 점이 꼭짓점이야. 거기서 곡선이 방향을 바꿔." },
                { who: "sion", text: "멈추는 자리인 거예요?" },
                { who: "taeo", text: "잠깐 멈추는 자리지. 끝나는 자리는 아니야." },
              ],
              found: "등대 렌즈 — 가장 밝은 점이 꼭짓점. 방향이 바뀌는 자리.",
            },
            {
              id: "axisRuler", x: 24, y: 60, label: "축 자", icon: "▥",
              lines: [
                { who: "narr", text: "축 자에 눈금이 새겨져 있다. 축은 꼭짓점의 x좌표를 지나는 세로선이다." },
                { who: "taeo", text: "축의 식은 x=p야. 꼭짓점의 x를 그대로 쓰면 돼." },
                { who: "sion", text: "괄호가 (x−4)면 p는 4인 거죠?" },
                { who: "taeo", text: "응. 괄호를 0으로 만드는 x가 꼭짓점의 x지." },
              ],
              found: "축 자 — 축의 식은 x=p. 꼭짓점의 x좌표를 지난다.",
            },
            {
              id: "plate", x: 68, y: 56, label: "황동 좌표판", icon: "▦",
              lines: [
                { who: "narr", text: "좌표판에 식이 다섯 개 새겨져 있다. (x+3)², 2(x−2)²+1, −(x+1)²+4, (1/2)(x−3)²−2, −2(x−1)²+5." },
                { who: "taeo", text: "전부 y=a(x−p)²+q 꼴이야. p는 괄호 안, q는 괄호 밖." },
                { who: "sion", text: "a가 크면 폭이 좁고, 음수면 위로 볼록이잖아요." },
                { who: "taeo", text: "그래. 그리고 a의 부호가 최댓값인지 최솟값인지를 정하지." },
              ],
              found: "황동 좌표판 — 다섯 식 모두 표준형. p는 괄호 안, q는 괄호 밖.",
            },
            {
              id: "topMemo", x: 80, y: 30, label: "시온의 「꼭대기」 메모", icon: "▤",
              lines: [
                { who: "narr", text: "렌즈 틀에 메모가 끼워져 있다. 「꼭대기에서 돌면 못 내려온다」." },
                { who: "sion", text: "제가 적었어요. 두 번이나요." },
                { who: "taeo", text: "두 번이나?" },
                { who: "sion", text: "한 번은 처음 배를 띄웠을 때요. 한 번은 누나가 돌아온 항로를 듣고요." },
                { who: "taeo", text: "누나 하늬는 2년 전에 돌아왔어. 그런데 꼭대기 위의 길은 아직 이 도면에 없어." },
                { who: "sion", text: "…꼭대기 위에는 길이 없는데요. 어떻게요?" },
                { who: "taeo", text: "그게 아직 못 그린 구간이야. 오늘 그걸 긋는 거야." },
              ],
              found: "시온의 「꼭대기」 메모 — 「꼭대기에서 돌면 못 내려온다」. 하늬는 돌아왔지만 그 길은 아직 도면에 없다.",
            },
            {
              id: "logbook", x: 44, y: 82, label: "등대 일지", icon: "▭",
              lines: [
                { who: "narr", text: "등대 일지. 5년 전 그날의 기록이 남아 있다. 「꼭짓점 통과 04:20. 하강 기록 없음.」" },
                { who: "taeo", text: "하강 기록이 없어. 5년 전 그날, 이 자리에서 기록이 끊겼지." },
                { who: "sion", text: "누가 지운 거예요?" },
                { who: "taeo", text: "아무도 손으로 지운 게 아니야. 찍힌 줄이 살아 있으면 길이 좁아져. 그 줄이 지운 거지." },
                { who: "sion", text: "그 줄을 고치면 하강 기록이 돌아오나요?" },
                { who: "taeo", text: "계산이 맞으면. 빨간 펜이 그 일을 해." },
              ],
              found: "등대 일지 — 5년 전 꼭짓점 통과 04:20. 하강 기록 없음. 기록이 끊긴 자리.",
            },
          ],
          gate: {
            clues: ["lens", "axisRuler", "topMemo"],
            nudge: [
              { who: "taeo", text: "렌즈의 금빛 점, 축 자의 눈금, 시온의 메모. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "꼭짓점 등대", sub: "THE VERTEX BEACON", icon: "◉",
            lead: "표준형 y=a(x−p)²+q 에서 꼭짓점·축·최댓값·최솟값을 그대로 읽습니다. 여기서 틀리면 등대가 꺼지고 배는 꼭짓점을 넘지 못합니다.",
            steps: [
              {
                type: "fields",
                lead: "좌표판의 첫 식입니다.",
                prompt: "y=(x+3)²의 꼭짓점은?",
                fields: [
                  { key: "p", label: "꼭짓점 x", answer: "-3", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "3", who: "sion", text: "괄호를 0으로 만드는 x를 다시 찾아봐요. 괄호 안 부호를 그대로 쓰면 안 돼요." }] },
                  { key: "q", label: "꼭짓점 y", answer: "0", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "3", who: "taeo", text: "괄호 밖엔 아무것도 없어. q는 괄호 밖의 수야." }] },
                ],
                wrong: { who: "taeo", text: "괄호를 0으로 만드는 x를 찾고, 괄호 밖도 봐." },
              },
              {
                type: "fields",
                lead: "두 번째 식입니다. 2(x−2)²+1.",
                prompt: "y=2(x−2)²+1의 꼭짓점은?",
                fields: [
                  { key: "p", label: "꼭짓점 x", answer: "2", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "-2", who: "sion", text: "괄호를 0으로 만드는 x를 다시 찾아봐요. 괄호 안 부호를 그대로 옮기면 −2가 돼요." }] },
                  { key: "q", label: "꼭짓점 y", answer: "1", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "2", who: "taeo", text: "2는 a야. 꼭짓점의 높이는 괄호 밖의 수지." }] },
                ],
                wrong: { who: "taeo", text: "괄호 안이 0이 되는 x, 그때 남는 수가 q지." },
              },
              {
                type: "fields",
                lead: "세 번째 식의 축을 읽습니다.",
                prompt: "y=−(x+1)²+4의 축은?",
                fields: [
                  { key: "x", label: "축 x =", answer: "-1", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "1", who: "sion", text: "축은 꼭짓점의 x좌표예요. 괄호가 0이 되는 x를 다시 찾아보세요." }] },
                ],
                wrong: { who: "taeo", text: "축은 꼭짓점을 지나는 세로선이야. 꼭짓점의 x를 쓰라고." },
              },
              {
                type: "fields",
                lead: "네 번째 식의 최솟값을 읽습니다. a가 양수입니다.",
                prompt: "y=(1/2)(x−3)²−2의 최솟값은?",
                fields: [
                  { key: "m", label: "최솟값", answer: "-2", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "3", who: "sion", text: "a가 양수면 꼭짓점의 y가 최솟값이에요. 3은 꼭짓점의 x고요." }] },
                ],
                wrong: { who: "taeo", text: "a가 양수면 아래로 볼록해. 제일 낮은 자리의 y를 읽고." },
              },
              {
                type: "fields",
                lead: "다섯 번째 식의 최댓값을 읽습니다. a가 음수입니다.",
                prompt: "y=−2(x−1)²+5의 최댓값은?",
                fields: [
                  { key: "m", label: "최댓값", answer: "5", example: "숫자", width: 4, decimal: true,
                    traps: [
                      { v: "-2", who: "sion", text: "a가 음수면 꼭짓점의 y가 최댓값이에요. −2는 a고요." },
                      { v: "1", who: "taeo", text: "1은 꼭짓점의 x야. 높이를 묻고 있잖아." },
                    ] },
                ],
                wrong: { who: "taeo", text: "a가 음수면 위로 볼록해. 제일 높은 자리의 y를 읽으라고." },
              },
            ],
            wrong: { who: "taeo", text: "세 자리를 짚어 봐. a, 괄호 안, 괄호 밖." },
            solveLines: [
              { who: "taeo", text: "(−3, 0), (2, 1), 축 x=−1, 최솟값 −2, 최댓값 5." },
              { who: "sion", text: "렌즈에 금빛 점이 다섯 개나 비쳐요." },
              { who: "taeo", text: "꼭짓점은 끝이 아니라 곡선이 방향을 바꾸는 곳이야. 렌즈가 그걸 비추지." },
              { who: "narr", text: "(렌즈가 한 바퀴 돌자, 좌표판의 빈자리에 금빛 점이 박힌다.)" },
            ],
            explanation: `
              <h4>y=a(x−p)²+q 의 꼭짓점</h4>
              <p>표준형에서 <b>꼭짓점은 (p, q)</b>, <b>축은 x=p</b>입니다. 세 자리를 순서대로 읽습니다.</p>
              <ul>
                <li>y=(x+3)² → 괄호가 0이 되는 x는 −3 → 꼭짓점 <b>(−3, 0)</b></li>
                <li>y=2(x−2)²+1 → 꼭짓점 <b>(2, 1)</b> (2는 a, 1은 q)</li>
                <li>y=−(x+1)²+4 → 꼭짓점 (−1, 4), 축 <b>x=−1</b></li>
              </ul>
              <p><b>최댓값·최솟값은 꼭짓점의 y</b>입니다. a&gt;0이면 아래로 볼록하므로 q가 최솟값,
              a&lt;0이면 위로 볼록하므로 q가 최댓값입니다.</p>
              <svg class="p-graph" viewBox="0 0 360 170" role="img" aria-label="y=(x+3)²의 그래프. 축 x=−3 위에 꼭짓점 (−3, 0)이 있다">
                <line x1="20" y1="120" x2="350" y2="120" class="pg-axis"/>
                <line x1="300" y1="12" x2="300" y2="160" class="pg-axis"/>
                <line x1="180" y1="12" x2="180" y2="160" class="pg-surface"/>
                <path d="M116 79 Q180 161 244 79" class="pg-curve"/>
                <circle cx="180" cy="120" r="4.5" class="pg-dot"/>
                <text x="180" y="142" class="pg-lab" text-anchor="middle">(−3, 0)</text>
                <text x="180" y="26" class="pg-lab2" text-anchor="middle">축 x=−3</text>
                <text x="300" y="134" class="pg-lab2" text-anchor="middle">O</text>
                <text x="340" y="112" class="pg-lab2">x</text>
                <text x="306" y="30" class="pg-lab2">y</text>
              </svg>
              <p class="answer-line">정답 — (−3, 0) · (2, 1) · 축 x=−1 · 최솟값 −2 · 최댓값 5</p>`,
          },
          hints: [
            "등대 렌즈에 금빛 점이 비쳐. 그 점의 좌표를 읽어.",
            "괄호 안이 0이 되는 x를 찾으면 그게 꼭짓점의 x야.",
            "식의 세 자리(a·괄호 안·괄호 밖)를 손가락으로 짚어 봐. q가 어디 있지?",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── ROOM 4 · 수면 거울 ─────────────────────────── */
        {
          id: "s1r4", no: "04", name: "수면 거울", nameEn: "THE WATER MIRROR",
          topic: "a의 부호 · 최댓값과 최솟값", clock: "04:25", bg: "./assets/img/room-mirror.jpg?v=2",
          enter: [
            { who: "narr", text: "(등대를 내려와 해도실 아래 물마당으로 간다. 수면이 거울처럼 멈춰 있다.)" },
            { who: "sion", text: "물에 비친 곡선이 위로 볼록한데요. 원래 곡선은 어떤 모양이에요?" },
            { who: "taeo", text: "거울은 위아래를 뒤집어. 비친 게 위로 볼록이면 원래는 아래로 볼록이지." },
            { who: "sion", text: "그럼 a가 양수인 거네요?" },
            { who: "taeo", text: "응. a가 양수면 아래로 볼록이야." },
            { who: "narr", text: "(물 위에 부표 두 개. 하나엔 높이 눈금, 하나엔 누나의 배 그림이 새겨져 있다.)" },
            { who: "sion", text: "저 부표에 「−3」이라고 적혀 있어요. y=−3x²이죠." },
            { who: "taeo", text: "부표의 −3x², 꼭짓점은 제일 높은 자리야. 최고점." },
            { who: "sion", text: "꼭대기고요." },
            { who: "taeo", text: "그래. 꼭대기에서도 내려오는 길이 있어. 그게 내가 오늘 그릴 선이야." },
            { who: "sion", text: "부호를 잘못 읽으면 어떻게 돼요?" },
            { who: "taeo", text: "최고점이 최저점이 돼. 배는 가장 낮은 자리에서 멈추지." },
          ],
          hotspots: [
            {
              id: "reflection", x: 52, y: 44, label: "물에 비친 곡선", icon: "◠",
              lines: [
                { who: "narr", text: "수면에 곡선이 비친다. 물 위로 볼록한 모양." },
                { who: "taeo", text: "비친 모양은 원래의 반대야. 위아래가 뒤집혀 보이는 거고." },
                { who: "sion", text: "그럼 원래는 아래로 볼록인 거네요." },
                { who: "taeo", text: "아래로 볼록은 a>0이야. 부호를 이렇게 읽어." },
              ],
              found: "물에 비친 곡선 — 위로 볼록. 원래는 아래로 볼록, a>0.",
            },
            {
              id: "buoy", x: 26, y: 62, label: "부표의 높이 눈금", icon: "◍",
              lines: [
                { who: "narr", text: "부표에 높이 눈금이 새겨져 있다. 0부터 9까지." },
                { who: "taeo", text: "거울에 비친 곡선의 최고점 높이를 읽어. y=a(x−p)²+q의 q고." },
                { who: "sion", text: "9까지 올라가 있네요." },
                { who: "taeo", text: "그건 거울이 뒤집어 보여 준 꼭대기야. 진짜 곡선은 아래로 볼록이라 꼭짓점이 제일 낮아." },
              ],
              found: "부표의 높이 눈금 — 0부터 9. 최고점의 높이가 최댓값.",
            },
            {
              id: "boatPic", x: 76, y: 60, label: "누나의 배 그림", icon: "▭",
              lines: [
                { who: "narr", text: "부표에 새겨진 작은 배. 꼭짓점에 걸려 있고, 아래로 향하는 선이 없다." },
                { who: "sion", text: "이 그림, 아까 창밖에서 본 배네요." },
                { who: "taeo", text: "응. 5년 전 하늬 배야. 이 그림은 그 자리에 멈춰 있어." },
                { who: "sion", text: "물에 비친 건데도 꼼짝을 안 하네요." },
                { who: "taeo", text: "그림이라서 꼼짝을 안 해. 대신 우리가 선을 그리면 움직여." },
              ],
              found: "하늬의 배 그림 — 꼭짓점에 멈춘 배. 아래로 선이 없다.",
            },
            {
              id: "surfaceGauge", x: 38, y: 80, label: "수면 눈금판", icon: "▦",
              lines: [
                { who: "narr", text: "수면 옆에 좌표 눈금판이 있다. 물 위가 +, 물 아래가 −." },
                { who: "taeo", text: "비친 곡선은 부호가 뒤집혀 보이는 거야. 실제 식은 하나고." },
                { who: "sion", text: "둘 다 진짜인 건가요?" },
                { who: "taeo", text: "아니. 진짜는 물 위에 있고, 물 아래는 그림자야." },
              ],
              found: "수면 눈금판 — 물 위가 +, 물 아래가 −. 진짜 곡선은 하나.",
            },
            {
              id: "chartEdge", x: 86, y: 78, label: "해도 끝자락", icon: "▥",
              lines: [
                { who: "narr", text: "물마당 옆, 젖은 해도 끝자락에 x²−6x+5가 희미하게 보인다." },
                { who: "taeo", text: "이 식은 표준형이 아니야. 완전제곱으로 고쳐야 최솟값이 보이고." },
                { who: "sion", text: "x²−6x에 뭘 더하고 빼야 해요?" },
                { who: "taeo", text: "6의 절반, 3의 제곱. 9를 더했다가 9를 빼라고." },
              ],
              found: "해도 끝자락 — x²−6x+5. 완전제곱으로 고쳐야 최솟값이 보인다.",
            },
          ],
          gate: {
            clues: ["reflection", "buoy", "boatPic"],
            nudge: [
              { who: "taeo", text: "물에 비친 곡선, 부표의 눈금, 누나의 배 그림. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "수면 거울", sub: "THE WATER MIRROR", icon: "◠",
            lead: "물에 비친 곡선은 위아래가 뒤집혀 보입니다. 부호를 잘못 읽으면 최고점과 최저점이 뒤바뀐 채 기록됩니다.",
            steps: [
              {
                type: "mirror",
                lead: "수면 가운데 곡선이 위로 볼록으로 비칩니다. 수면을 눌러 거울을 걷어 보세요.",
                prompt: "수면 가운데 비친 곡선의 원래 식 y=ax²에서 a의 부호는?",
                options: [
                  { text: "양수 (a > 0)", ok: true },
                  { text: "음수 (a < 0)", who: "sion", feedback: "거울은 모양을 위아래로 뒤집어요. 비친 게 위로 볼록이면 원래는 아래로 볼록, a는 양수예요." },
                ],
                hint: "수면을 누르면 곡선이 물 위로 올라온다.",
              },
              {
                type: "choice",
                lead: "부표에 새겨진 식은 y=−3x²입니다.",
                prompt: "y=−3x²의 꼭짓점은 최고점인가, 최저점인가?",
                options: [
                  { text: "최고점", ok: true },
                  { text: "최저점", who: "sion", feedback: "a가 음수면 위로 볼록이라 꼭짓점이 제일 높아요." },
                ],
              },
              {
                type: "fields",
                lead: "해도 끝자락의 식을 완전제곱으로 고칩니다. x²−6x+5.",
                prompt: "y=x²−6x+5의 최솟값은?",
                fields: [
                  { key: "m", label: "최솟값", answer: "-4", example: "숫자", width: 4, decimal: true,
                    traps: [
                      { v: "5", who: "sion", text: "5는 y절편이에요. 표준형으로 고쳐서 꼭짓점의 y를 읽어야 하죠." },
                      { v: "3", who: "taeo", text: "3은 꼭짓점의 x야. 높이를 묻잖아." },
                    ] },
                ],
                wrong: { who: "taeo", text: "−6x의 절반은 −3. 그 제곱 9를 더하고 빼면, 남는 상수항이 꼭짓점의 y야." },
              },
            ],
            wrong: { who: "taeo", text: "거울은 모양을 뒤집어. 부호를 먼저 확인하고, 일반형은 완전제곱으로 고쳐." },
            solveLines: [
              { who: "taeo", text: "a는 양수, y=−3x²의 꼭짓점은 최고점, 최솟값은 −4." },
              { who: "sion", text: "물 위로 올라오니 모양이 뒤집혀 보이네요." },
              { who: "taeo", text: "비친 것과 진짜를 구별해야 해. 부호는 진짜 쪽에 붙어 있어." },
              { who: "narr", text: "(물결이 한 번 잔잔해지고, 곡선이 제 모양을 찾아간다.)" },
            ],
            explanation: `
              <h4>a의 부호와 최댓값·최솟값</h4>
              <p>거울에 비친 그래프는 위아래가 뒤집힙니다. 비친 모양으로 부호를 읽을 때는 한 번 더 뒤집어야 합니다.</p>
              <ul>
                <li>a&gt;0 → 아래로 볼록(∪). 꼭짓점이 <b>가장 낮다</b> → 최솟값 q</li>
                <li>a&lt;0 → 위로 볼록(∩). 꼭짓점이 <b>가장 높다</b> → 최댓값 q</li>
              </ul>
              <p>y=−3x²은 a&lt;0이므로 위로 볼록이고, 꼭짓점 (0, 0)이 최고점입니다.</p>
              <p>일반형은 표준형으로 고쳐야 최댓값·최솟값이 보입니다. x²−6x+5 = (x−3)²−4 → 최솟값 <b>−4</b>.</p>
              <svg class="p-graph" viewBox="0 0 360 180" role="img" aria-label="수면 위의 진짜 곡선은 아래로 볼록하고, 물에 비친 곡선은 위로 볼록하다">
                <rect x="0" y="90" width="360" height="90" class="pg-water"/>
                <line x1="0" y1="90" x2="360" y2="90" class="pg-surface"/>
                <path d="M40 34 Q180 92 320 34" class="pg-curve2"/>
                <path d="M40 146 Q180 88 320 146" class="pg-mirror"/>
                <text x="8" y="84" class="pg-lab2">수면</text>
                <text x="186" y="24" class="pg-lab">진짜 곡선 ∪ (a&gt;0)</text>
                <text x="186" y="172" class="pg-lab">물에 비친 곡선 ∩</text>
              </svg>
              <p class="answer-line">정답 — 양수(+) · 최고점 · −4</p>`,
          },
          hints: [
            "부표의 높이 눈금을 봐. 물 위와 물 아래가 뒤집혀 보이지?",
            "거울에 비친 모양과 식은 다를 수 있어. 식의 a 부호를 먼저 확인해.",
            "3번은 완전제곱으로 고쳐야 해. x²−6x에 무엇을 더하고 빼지?",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── ROOM 5 · 완전제곱 접기 ─────────────────────────── */
        {
          id: "s1r5", no: "05", name: "완전제곱 접기", nameEn: "THE PRESS",
          topic: "일반형 → 표준형 · 인쇄기", clock: "04:40", bg: "./assets/img/room-press.jpg",
          enter: [
            { who: "narr", text: "(물마당 끝 문을 지나 인쇄실로 올라간다. 손 인쇄기 옆에 접힌 종이가 쌓여 있다.)" },
            { who: "sion", text: "이 종이, 접힌 자국이 네모 모양이에요." },
            { who: "taeo", text: "완전제곱은 종이를 접어 네모를 만드는 일이야. 한 변이 p고." },
            { who: "sion", text: "일반형은 어떻게 접는데요?" },
            { who: "taeo", text: "a를 먼저 묶어. 그다음 가운데 항의 절반을 제곱해서 더하고 빼." },
            { who: "narr", text: "(인쇄기 계기판이 어둡다. 눈금이 가려져 있다.)" },
            { who: "sion", text: "계기판이 안 읽히네요." },
            { who: "taeo", text: "계산이 맞아야 열리는 거야. 숫자는 마지막에 읽고." },
            { who: "sion", text: "1번 도면, 누나 항로의 최고점을 식으로 확인하는 거죠?" },
            { who: "taeo", text: "응. −x²+4x의 최댓값을 구해. 그게 계기판에 찍힐 거고." },
            { who: "sion", text: "계산이 틀리면 어쩌죠?" },
            { who: "taeo", text: "계기판이 안 열려. 1번 도면의 최고점은 영영 못 읽어." },
          ],
          hotspots: [
            {
              id: "paperSquare", x: 30, y: 58, label: "접힌 자국의 네모", icon: "▢",
              lines: [
                { who: "narr", text: "종이 조각마다 네모 자국이 있다. 한 변의 길이가 다 다르다." },
                { who: "taeo", text: "x²+2px+p²=(x+p)². 접어서 만든 네모의 한 변이 p야." },
                { who: "sion", text: "가운데 항의 절반이 p로군요." },
                { who: "taeo", text: "응. 그 절반을 제곱한 게 더하는 수야." },
              ],
              found: "접힌 자국의 네모 — 한 변이 p. 가운데 항의 절반이 p다.",
            },
            {
              id: "gauge", x: 66, y: 40, label: "인쇄기 계기판", icon: "◎",
              lines: [
                { who: "narr", text: "계기판에 유리 덮개가 덮여 있다. 눈금이 흐릿하게 보인다." },
                { who: "sion", text: "숫자 하나가 보이는 것 같은데요." },
                { who: "taeo", text: "계산이 맞아야 읽혀. 지금 읽으면 답을 먼저 엿보는 거야." },
                { who: "sion", text: "그럼 나중에 읽을게요." },
              ],
              found: "인쇄기 계기판 — 계산이 맞아야 눈금이 읽힌다. 아직 흐릿하다.",
            },
            {
              id: "sionMemo", x: 80, y: 66, label: "시온의 「돌아올 수 없다」 메모", icon: "▤",
              lines: [
                { who: "narr", text: "인쇄기 손잡이에 메모와 교정지 한 장이 붙어 있다. 「돌아올 수 없다」." },
                { who: "sion", text: "제 교정지예요. 「시온은 꼭짓점에서 배를 돌려 돌아오지 않는다」." },
                { who: "taeo", text: "시온." },
                { who: "sion", text: "이 줄이 살아 있는 동안 저는 꼭짓점 너머로 키를 못 돌려요. 손이 멈춰요." },
                { who: "taeo", text: "그건 네 손이 아니라 그 줄이 막는 거야." },
                { who: "sion", text: "그게 맞는 줄 알았어요. 꼭짓점이 끝이니까요." },
                { who: "taeo", text: "끝이 아니야. 그리고 네 배는 아직 꼭짓점에 안 갔잖아. 마감 종까지 고칠 시간은 있어." },
              ],
              found: "시온의 교정지 — 「꼭짓점에서 배를 돌려 돌아오지 않는다」. 줄이 살아 있는 동안 키가 안 돌아간다.",
            },
            {
              id: "typeCase", x: 20, y: 40, label: "활자함", icon: "▥",
              lines: [
                { who: "narr", text: "활자집게로 활자함을 열자, 칸마다 수가 꽂혀 있다. 4, 9, 16." },
                { who: "taeo", text: "완전제곱에 쓰는 수들이야. 절반의 제곱이고." },
                { who: "sion", text: "4x면 절반이 2, 6x면 3, 8x면 4고요." },
                { who: "taeo", text: "그 2, 3, 4를 제곱한 게 4, 9, 16이지." },
              ],
              found: "활자함 — 4, 9, 16. 완전제곱에 쓰는 절반의 제곱.",
            },
            {
              id: "pressBed", x: 48, y: 82, label: "인쇄기 판", icon: "▬",
              lines: [
                { who: "narr", text: "인쇄기 판에 해도 조각이 놓여 있다. 네모 접힌 자국이 그대로 찍혀 있다." },
                { who: "taeo", text: "접힌 자리를 그대로 찍으면 표준형이 돼." },
                { who: "sion", text: "찍으면 지워지지 않는 거예요?" },
                { who: "taeo", text: "응. 그래서 마지막에 찍어. 계산이 맞은 다음에." },
              ],
              found: "인쇄기 판 — 접힌 자리를 그대로 찍으면 표준형이 된다.",
            },
          ],
          gate: {
            clues: ["paperSquare", "gauge", "sionMemo"],
            nudge: [
              { who: "taeo", text: "접힌 네모, 계기판, 시온의 교정지. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "완전제곱 접기", sub: "COMPLETE THE SQUARE", icon: "▢",
            lead: "일반형을 표준형으로 접습니다. a를 먼저 묶고, 가운데 항의 절반을 제곱해 더하고 뺍니다. 계기판이 열리지 않으면 해도의 최고점을 읽을 수 없습니다.",
            steps: [
              {
                type: "compose",
                lead: "x²−4x+1을 (x−p)²+q 꼴로 접습니다.",
                prompt: "p와 q를 채우세요.",
                p: { label: "p", answer: "2",
                  traps: [{ v: "-2", who: "sion", text: "가운데 항 −4x의 절반은 −2예요. 괄호 안 부호는 그 절반의 부호와 반대고요." }] },
                q: { label: "q", answer: "-3",
                  traps: [{ v: "1", who: "taeo", text: "x²−4x에 4를 더하고 빼. 상수항 1에서 4를 뺀 결과가 q야." },
                          { v: "4", who: "taeo", text: "4는 더한 수야. 빼기도 해야 돼. 상수항에서 그 수를 빼." }] },
                wrong: { who: "taeo", text: "가운데 항의 절반을 제곱해 더하고, 같은 수를 빼 주라고." },
              },
              {
                type: "fields",
                lead: "계수가 있는 식입니다. a를 먼저 묶습니다. 2x²+4x+1.",
                prompt: "y=2x²+4x+1의 꼭짓점은?",
                fields: [
                  { key: "p", label: "꼭짓점 x", answer: "-1", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "1", who: "sion", text: "2로 묶으면 안이 x²+2x가 돼요. 가운데 항의 절반은 1, 괄호 안엔 부호를 반대로 넣어요." }] },
                  { key: "q", label: "꼭짓점 y", answer: "-1", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "1", who: "taeo", text: "1에서 2를 빼. 괄호 밖의 수가 q지." }] },
                ],
                wrong: { who: "taeo", text: "2로 묶으면 x²+2x가 남지. 절반은 1, 그 제곱은 1." },
              },
              {
                type: "fields",
                lead: "해도의 최고점을 식으로 확인합니다.",
                prompt: "y=−x²+4x의 최댓값은?",
                fields: [
                  { key: "m", label: "최댓값", answer: "4", example: "숫자", width: 4, decimal: true,
                    traps: [
                      { v: "0", who: "sion", text: "0은 y절편이에요. −(x²−4x)를 완전제곱으로 고쳐서 꼭짓점의 y를 읽어요." },
                      { v: "2", who: "taeo", text: "2는 꼭짓점의 x야. 높이를 묻고 있잖아." },
                    ] },
                ],
                wrong: { who: "taeo", text: "−(x²−4x)로 묶고, 안에서 4를 더하고 빼." },
              },
              {
                type: "fields",
                lead: "표준형으로 고쳐 최솟값을 읽습니다. y=x²−2x+3.",
                prompt: "y=x²−2x+3의 최솟값은?",
                fields: [
                  { key: "m", label: "최솟값", answer: "2", example: "숫자", width: 4, decimal: true,
                    traps: [
                      { v: "3", who: "sion", text: "상수항 3을 그대로 쓰면 안 돼요. −2x의 절반을 제곱해서 더하고 빼요." },
                      { v: "1", who: "taeo", text: "1은 꼭짓점의 x야. 높이를 물었어." },
                    ] },
                ],
                wrong: { who: "taeo", text: "−2x의 절반은 −1. 제곱은 1. 상수항에서 그 수를 빼 봐." },
              },
              {
                type: "dial",
                lead: "계기판의 유리가 열렸습니다. 해도에 찍힌 최고점의 y좌표를 넣으세요.",
                prompt: "인쇄기 계기판 — 해도의 최고점",
                label: "계기판",
                digits: 1,
                answer: "4",
                note: "최고점의 y좌표야. 숫자 하나.",
                wrong: { who: "taeo", text: "계기판은 최고점만 받아. y절편 0이 아니고." },
              },
            ],
            wrong: { who: "taeo", text: "a를 묶고, 절반을 제곱해 더하고 빼. 상수항은 최댓값·최솟값이 아니야." },
            solveLines: [
              { who: "taeo", text: "(x−2)²−3, (−1, −1), 최댓값 4, 최솟값 2. 계기판은 4." },
              { who: "sion", text: "계기판에 4가 찍혔어요. 유리가 열렸어요." },
              { who: "taeo", text: "해도의 최고점이야. 이제 배를 내려보내자." },
              { who: "narr", text: "(인쇄기가 크게 한 번 덜컹인다. 계기판의 4에 금빛이 든다.)" },
              { who: "narr", text: "(인쇄기를 나와 부두로 간다. 기운 항로의 배가 아직 꼭짓점에 걸려 있다.)" },
            ],
            explanation: `
              <h4>일반형을 표준형으로 — 완전제곱</h4>
              <p>y=ax²+bx+c를 y=a(x−p)²+q 꼴로 고치면 꼭짓점과 최댓값·최솟값이 바로 보입니다.</p>
              <ul>
                <li>x²−4x+1 = (x²−4x+4)−4+1 = <b>(x−2)²−3</b></li>
                <li>2x²+4x+1 = 2(x²+2x)+1 = 2(x²+2x+1)−2+1 = 2(x+1)²−1 → 꼭짓점 <b>(−1, −1)</b></li>
                <li>−x²+4x = −(x²−4x) = −(x²−4x+4)+4 = −(x−2)²+4 → 최댓값 <b>4</b></li>
                <li>x²−2x+3 = (x−1)²+2 → 최솟값 <b>2</b></li>
              </ul>
              <p><b>a를 묶지 않으면</b> 완전제곱이 되지 않습니다. 그리고 <b>상수항은 최솟값이 아닙니다.</b>
              상수항은 x=0일 때의 값(y절편)입니다.</p>
              <p class="answer-line">정답 — (x−2)²−3 · (−1, −1) · 4 · 2 · 계기판 4</p>`,
          },
          hints: [
            "계기판의 유리는 계산이 다 맞아야 열려. 어느 문제의 답이 계기판에 새겨지는지 찾아.",
            "일반형은 계수로 먼저 묶고 완전제곱해. 계수가 있는 식부터 봐.",
            "접힌 자국의 네모를 봐. 접어서 만든 정사각형의 한 변이 p야.",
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
          { bg: "./assets/img/ending-normal-1.jpg", caption: "취소선은 그었어. 고친 줄은 아직 없어." },
          { bg: "./assets/img/ending-normal-2.jpg", caption: "꼭짓점에 걸린 배는 아직 내려오지 못했어요." },
        ],
        letterTitle: "취소선이 그어진 줄",
        letter: [
          "태오는 누나의 마지막 항로에 닿지 못한다.",
          "그 항로는 꼭짓점에서 끝나기 때문이다.",
          "",
          "— 찍힌 줄. 빨간 펜으로 취소선이 그어져 있다.",
        ],
        note: "기록 속 시각 04:50. 태오가 빨간 펜으로 찍힌 줄에 취소선을 그었다. 취소선은 지운 것이 아니라 덮은 것이다. 고친 줄은 아직 없다. 꼭짓점 너머 내려오는 구간은 아직 비어 있고, 계기판에 찍힌 최고점 4만 해도 위에 남아 있다. 교정지 뒷면에는 유담의 활자 계산이 다섯 줄로 남아 있다. 그중 한 줄이 어긋나 있다.",
        outro: "기록 속 시각 04:50. 마감 종까지 십 분. 태오가 취소선을 그었지만 하강 구간은 아직 비어 있고, 누나 하늬가 돌아온 길도 이 해도에는 아직 없다. 이차함수의 그래프는 꼭짓점에서 끝나지 않는다. 정의역이 실수 전체라서 가장 높은 곳을 지나면 반대쪽으로 계속 내려간다. 그러나 취소선은 시간을 번 것뿐, 그 줄은 아직 남의 활자다. 교정지 뒷면에는 유담의 다섯 줄이 그대로 남아 있다. 계기판의 4가 작도의 성 4번 측량대를 가리킨다.",
      },
      recap: [
        { title: "이차함수", body: "y=ax²+bx+c (a≠0). x² 항이 없으면 일차함수다. a=0이면 이차함수가 아니다." },
        { title: "폭과 방향", body: "|a|가 클수록 폭이 좁고, a의 부호가 위로 볼록·아래로 볼록을 정한다." },
        { title: "평행이동", body: "위로 3 → x²+3(괄호 밖), 오른쪽 2 → (x−2)²(괄호 안, 부호 반대)." },
        { title: "꼭짓점과 축", body: "y=a(x−p)²+q의 꼭짓점은 (p, q), 축은 x=p. 부호를 그대로 옮기지 않는다." },
        { title: "최댓값·최솟값", body: "a>0이면 q가 최솟값, a<0이면 q가 최댓값. 꼭짓점의 y를 읽는다." },
        { title: "완전제곱", body: "a를 묶고 가운데 항의 절반을 제곱해 더하고 뺀다. 상수항은 최댓값·최솟값이 아니다." },
        { title: "꼭짓점은 끝이 아니다", body: "이차함수의 정의역은 실수 전체. 그래프는 꼭짓점을 지나 반대쪽으로 계속 간다." },
      ],
    },

    /* ═══════════════════════════════ 2단계 ═══════════════════════════════ */
    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 재검토 페이지",
      shortName: "재검토 페이지",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 재검토 페이지 03:20", name: "교정지 뒷면", topic: "유담의 계산 · 다섯 줄" },
      finale: { kicker: "TRUE · 기록 시각 04:55", name: "부두", topic: "두 점 · 내가 쓴 마지막 줄" },
      rooms: [
        /* ─────────────────────────── 2-A · 반대 부호 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "반대 부호", nameEn: "THE OPPOSITE SIGN",
          topic: "평행이동의 부호 · 꼭짓점", clock: "03:20", bg: "./assets/img/room-fold.jpg",
          enter: [
            { who: "narr", text: "(교정지를 뒤집는다. 마감 종까지 남은 시간이 다시 60분이 되었다. 이번엔 처음부터 다시 읽는다.)" },
            { who: "narr", text: "(모래시계가 60:00으로 돌아앉았다. 기록 속 시각은 03:20. 교정지 뒷면이 앞면이 된다.)" },
            { who: "taeo", text: "재검토 페이지야. 아까 받아들인 걸 뒤집어서 처음부터 다시 읽는 거야." },
            { who: "taeo", text: "취소선은 그어 뒀다. 고친 줄은 아직 없어." },
            { who: "narr", text: "(교정지 뒷면에 유담의 활자 계산이 다섯 줄로 찍혀 있다. 맨 끝에 결론이 한 줄.)" },
            { who: "taeo", text: "「첫째, y=(x−5)²의 꼭짓점은 (−5, 0). 오른쪽 3 옮기면 y=(x+3)².」" },
            { who: "sion", text: "…첫 줄부터 이상해요. 접는 선이 +5면 식은 (x−5)²이잖아요." },
            { who: "taeo", text: "유담의 계산이야. 문예부 편집장이 한 해 동안 여덟 장을 교정하고 내린 결론." },
            { who: "taeo", text: "다섯 줄을 다 따라가면 「꼭짓점에서 멈춘다 → 배는 내려오지 못한다」가 나와." },
            { who: "sion", text: "그래서 「태오는 누나의 마지막 항로에 닿지 못한다」가 된 거네요." },
            { who: "taeo", text: "첫 줄부터 다시 계산해 보자. 부호를 반대로 옮긴 자리부터." },
          ],
          hotspots: [
            {
              id: "backPage", x: 50, y: 40, label: "교정지 뒷면", icon: "▤",
              lines: [
                { who: "narr", text: "뒷면에 유담의 활자 계산이 다섯 줄. 맨 끝에 결론이 한 줄 더 찍혀 있다." },
                { who: "taeo", text: "「꼭짓점에서 멈춘다. 그러므로 배는 내려오지 못한다.」" },
                { who: "sion", text: "꼭짓점이 끝이라는 계산이에요?" },
                { who: "taeo", text: "그 계산이 이 항로의 하강 구간을 비웠어. 한 줄씩 반대로 읽어 보자." },
              ],
              found: "교정지 뒷면 — 유담의 계산 다섯 줄. 결론은 「꼭짓점에서 멈춘다」.",
            },
            {
              id: "redCircle", x: 26, y: 58, label: "빨간 동그라미", icon: "◯",
              lines: [
                { who: "narr", text: "부호 옆에 빨간 동그라미. 수습 시절 시온의 교정지에 있던 모양과 같다." },
                { who: "taeo", text: "다른 장에서도 누가 부호를 반대로 옮겼어." },
                { who: "sion", text: "그게 저예요. 처음 배를 띄웠을 때요." },
                { who: "taeo", text: "시온, 그때 틀린 자리를 지금 고치면 돼. 같은 실수는 자리를 옮겨 다녀." },
              ],
              found: "빨간 동그라미 — 부호를 반대로 옮긴 자리. 시온의 옛 교정지와 같은 자리.",
            },
            {
              id: "creaseLine", x: 70, y: 56, label: "접는 선 +5", icon: "▥",
              lines: [
                { who: "narr", text: "해도에 접는 선이 하나 그어져 있다. 눈금은 +5." },
                { who: "taeo", text: "접는 선이 +5면 식은 (x−5)²이야. 괄호 안이 반대." },
                { who: "sion", text: "이번엔 안 헷갈려요." },
                { who: "taeo", text: "그 말을 믿을게." },
              ],
              found: "접는 선 +5 — 식은 (x−5)². 접는 선과 식의 부호는 반대.",
            },
          ],
          gate: {
            clues: ["backPage", "redCircle", "creaseLine"],
            nudge: [
              { who: "taeo", text: "교정지 뒷면, 빨간 동그라미, 접는 선. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "반대 부호", sub: "THE OPPOSITE SIGN", icon: "▥",
            lead: "유담의 계산 첫째 줄을 고칩니다. 부호를 반대로 옮기면 취소선이 다시 찍히고, 배는 꼭짓점에서 멈춥니다.",
            steps: [
              {
                type: "fields",
                lead: "접는 선이 +5인 해도입니다.",
                prompt: "y=(x−5)²의 꼭짓점은?",
                fields: [
                  { key: "p", label: "꼭짓점 x", answer: "5", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "-5", who: "sion", text: "괄호를 0으로 만드는 x를 다시 찾아봐요. 식의 부호를 그대로 옮기면 안 돼요." }] },
                  { key: "q", label: "꼭짓점 y", answer: "0", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "5", who: "taeo", text: "괄호 밖은 비어 있어. q는 괄호 밖의 수야." }] },
                ],
                wrong: { who: "taeo", text: "괄호를 0으로 만드는 값을 찾아. 괄호 밖도 보고." },
              },
              {
                type: "choice",
                lead: "해도를 오른쪽으로 3해리 옮깁니다.",
                prompt: "y=x²을 오른쪽 3만큼 이동한 식은?",
                options: [
                  { text: "y=(x−3)²", ok: true },
                  { text: "y=(x+3)²", who: "sion", feedback: "오른쪽 이동은 괄호 안이 −예요. 접는 선은 +3인데 식은 −3인 이유예요." },
                  { text: "y=x²+3", who: "taeo", feedback: "그건 위로 옮긴 식이야. 가로 이동은 괄호 안이야." },
                ],
              },
            ],
            wrong: { who: "taeo", text: "접는 선은 +, 식은 −. 두 자리를 나란히 놓고 봐." },
            solveLines: [
              { who: "taeo", text: "(5, 0), 그리고 (x−3)²." },
              { who: "sion", text: "이번엔 안 틀렸어요." },
              { who: "taeo", text: "부호가 바로 서면 꼭짓점도 바로 서. 이제 유담의 줄을 지울 수 있어." },
              { who: "taeo", text: "첫째 줄을 지웠어. 「꼭짓점은 (−5, 0)」이 없어졌어." },
              { who: "narr", text: "(교정지 첫째 줄 위에 빨간 가로줄이 그어진다.)" },
            ],
            explanation: `
              <h4>평행이동의 부호 — 유담의 첫째 줄</h4>
              <p>유담의 계산 첫째 줄은 「y=(x−5)²의 꼭짓점은 (−5, 0)」이었습니다. 괄호 안의 부호를 그대로 옮긴 것입니다.
              이차함수의 정의역은 실수 전체이므로 그래프는 꼭짓점을 지나 반대쪽으로 계속 내려갑니다.</p>
              <ul>
              <li>y=(x−5)² → 괄호가 0이 되는 x=5 → 꼭짓점 <b>(5, 0)</b></li>
              <li>오른쪽 3 → y=<b>(x−3)²</b> (괄호 안 부호가 반대)</li>
              </ul>
              <p class="answer-line">정답 — (5, 0) · (x−3)²</p>
`,
          },
          hints: [
            "y=(x−p)²의 꼭짓점은 괄호 안을 0으로 만드는 x값, 즉 (p, 0)이야.",
            "오른쪽(+)으로 p만큼 평행이동할 때는 x 대신 (x−p)를 넣어. 부호가 반대야.",
            "해도의 접는 선 눈금과 식의 괄호 안 부호를 나란히 놓고 봐. 둘이 반대지? 오른쪽으로 옮긴 해도도 같아.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── 2-B · 폭의 반대 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "폭의 반대", nameEn: "THE WIDTH REVERSED",
          topic: "a의 절댓값과 폭", clock: "03:35", bg: "./assets/img/room-dial.jpg",
          enter: [
            { who: "narr", text: "(갑판으로 올라가 다이얼 앞에 선다. 표적판에 두 곡선이 겹쳐 있다.)" },
            { who: "taeo", text: "유담의 계산 둘째 줄은 「4x²은 (1/2)x²보다 넓다. 폭이 좁으면 먼저 닿는다」야." },
            { who: "taeo", text: "그리고 「y=−3x²은 (1, 3)을 지난다」고 적어 뒀어." },
            { who: "sion", text: "폭이 좁으면 먼저 닿는다… 그건 제가 옛날에 적은 메모예요." },
            { who: "taeo", text: "유담도 같은 데서 멈췄어. 같은 실수는 자리를 옮겨 다녀." },
            { who: "taeo", text: "폭과 속도를 섞었어. 계수를 반대로 읽으면 폭도 반대가 돼." },
            { who: "narr", text: "(표적판에 y=(1/2)x²과 y=4x²이 나란히 있다. 하나는 넓고 하나는 좁다.)" },
            { who: "sion", text: "4가 더 커 보이는데, 폭은 4가 넓은 거예요?" },
            { who: "taeo", text: "아니. 4x²이 더 좁아. 계수가 클수록 빨리 올라가니까." },
            { who: "sion", text: "…제 옛 메모가 거꾸로였네요." },
            { who: "taeo", text: "메모를 고치자. 대신 지우개는 안 써. 위에 써." },
            { who: "sion", text: "폭을 반대로 읽으면요?" },
            { who: "taeo", text: "곡선이 뒤집혀. 항로의 폭이 거꾸로 남아." },
          ],
          hotspots: [
            {
              id: "twoCurves", x: 52, y: 46, label: "겹친 두 곡선", icon: "◠",
              lines: [
                { who: "narr", text: "가운데가 좁은 곡선, 바깥이 넓은 곡선. 좁은 쪽이 4x²." },
                { who: "taeo", text: "같은 높이에서 x가 작은 쪽이 좁아." },
                { who: "sion", text: "4x²이 x가 작아도 높아지네요." },
                { who: "taeo", text: "그래서 좁아. 계수가 크면 빨리 올라가니까." },
              ],
              found: "겹친 두 곡선 — 4x²이 더 좁다. 계수가 클수록 빨리 올라간다.",
            },
            {
              id: "memoFix", x: 30, y: 68, label: "고친 메모", icon: "▤",
              lines: [
                { who: "narr", text: "시온의 옛 메모 위에 빨간 펜으로 줄이 그어져 있다." },
                { who: "sion", text: "제가 그었어요. 「좁으면 빠르다」." },
                { who: "taeo", text: "대신 뭐라고 썼어?" },
                { who: "sion", text: "「좁으면 가파르다」라고 썼어요." },
              ],
              found: "고친 메모 — 「좁으면 빠르다」 위에 「좁으면 가파르다」.",
            },
            {
              id: "negPoint", x: 72, y: 40, label: "음수 눈금", icon: "◍",
              lines: [
                { who: "narr", text: "다이얼의 음수 쪽에 점이 하나 찍혀 있다. (1, −3)." },
                { who: "taeo", text: "y=−3x²이 지나는 점이야. x를 넣으면 부호가 붙어." },
                { who: "sion", text: "1을 넣으면 3인데, −3이에요?" },
                { who: "taeo", text: "응. a가 음수니까." },
              ],
              found: "음수 눈금 — y=−3x²이 (1, −3)을 지난다.",
            },
          ],
          gate: {
            clues: ["twoCurves", "memoFix", "negPoint"],
            nudge: [
              { who: "taeo", text: "겹친 두 곡선, 고친 메모, 음수 눈금. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "폭의 반대", sub: "THE WIDTH REVERSED", icon: "◍",
            lead: "유담의 계산 둘째 줄을 고칩니다. 절댓값이 클수록 폭이 좁습니다. 폭과 계수를 반대로 읽으면 둘째 줄이 뒤집힌 채 남습니다.",
            steps: [
              {
                type: "choice",
                lead: "표적판의 두 곡선을 비교합니다.",
                prompt: "y=(1/2)x²과 y=4x² 중 폭이 좁은 것은?",
                options: [
                  { text: "y=4x²", ok: true },
                  { text: "y=(1/2)x²", who: "sion", feedback: "절댓값이 클수록 좁아요. 폭과 계수를 반대로 읽었어요." },
                ],
              },
              {
                type: "choice",
                lead: "다이얼을 −3에 맞춥니다.",
                prompt: "y=−3x²이 지나는 점은?",
                options: [
                  { text: "(1, −3)", ok: true },
                  { text: "(1, 3)", who: "sion", feedback: "a가 음수면 함숫값에 −가 붙어요." },
                  { text: "(−1, 3)", who: "taeo", feedback: "x=−1이어도 제곱하면 1이고 a=−3을 곱하면 −3이야." },
                ],
              },
            ],
            wrong: { who: "taeo", text: "계수의 절댓값을 봐. 부호는 방향, 크기는 폭이야." },
            solveLines: [
              { who: "taeo", text: "4x², 그리고 (1, −3)." },
              { who: "sion", text: "메모를 고쳤어요. 이제 안 헷갈려요." },
              { who: "taeo", text: "둘째 줄도 지웠어. 「4x²이 넓다」와 「(1, 3)을 지난다」." },
              { who: "narr", text: "(표적판에서 두 곡선이 제자리로 돌아간다. 좁은 쪽이 안쪽에 선다.)" },
            ],
            explanation: `
              <h4>a의 절댓값과 폭</h4>
              <p>y=ax²에서 |a|가 클수록 그래프가 빨리 올라가므로 폭이 <b>좁습니다</b>.</p>
              <ul>
                <li>y=4x²은 y=(1/2)x²보다 좁다.</li>
                <li>y=−3x²은 (1, −3)을 지난다. a가 음수면 함숫값의 부호가 바뀐다.</li>
              </ul>
              <p class="answer-line">정답 — y=4x² · (1, −3)</p>`,
          },
          hints: [
            "폭이 좁은 쪽은 같은 높이에 더 빨리 오르는 쪽이야.",
            "계수의 절댓값이 폭을 정해. 부호는 방향이야.",
            "고친 메모를 다시 봐. 시온이 뭐라고 고쳐 썼지?",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── 2-C · 상수항은 최솟값이 아니다 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "상수항은 최솟값이 아니다", nameEn: "THE CONSTANT TRAP",
          topic: "일반형 · 완전제곱", clock: "03:52", bg: "./assets/img/room-press.jpg",
          enter: [
            { who: "narr", text: "(인쇄실로 올라간다. 인쇄기 판에 일반형 두 개가 조판되어 있다.)" },
            { who: "taeo", text: "유담의 계산 셋째 줄은 「x²−4x+3의 최솟값은 3」이야. 상수항을 그대로 썼어." },
            { who: "sion", text: "x²−4x+3이면 최솟값이 3인 거예요?" },
            { who: "taeo", text: "그게 틀린 자리야. 3은 x가 0일 때의 값이야." },
            { who: "sion", text: "그럼 최솟값은요?" },
            { who: "taeo", text: "접어서 봐. (x−2)²−1. 제일 낮은 자리는 −1이야." },
            { who: "narr", text: "(인쇄기 판 아래에 누군가의 계산이 연필로 적혀 있다. 「2x²−8x+5 → 꼭짓점 (−2, −3)」.)" },
            { who: "sion", text: "이건 a를 안 묶은 계산이에요." },
            { who: "taeo", text: "그래. 2로 묶어야 해. 유담의 계산에도 그대로 적혀 있어." },
            { who: "sion", text: "상수항을 그대로 쓰면요?" },
            { who: "taeo", text: "최솟값이 틀려. 셋째 줄이 그대로 남아." },
          ],
          hotspots: [
            {
              id: "plate1", x: 32, y: 50, label: "조판된 일반형", icon: "▥",
              lines: [
                { who: "narr", text: "인쇄기 판에 x²−4x+3, 2x²−8x+5가 조판되어 있다." },
                { who: "taeo", text: "일반형은 상수항이 최댓값·최솟값이 아니야. 접어야 보여." },
                { who: "sion", text: "x²−4x+3은 (x−2)²−1이에요." },
                { who: "taeo", text: "응. 그러면 최솟값이 −1." },
              ],
              found: "조판된 일반형 — x²−4x+3=(x−2)²−1. 최솟값은 상수항이 아니다.",
            },
            {
              id: "pencilNote", x: 62, y: 70, label: "연필 계산", icon: "▤",
              lines: [
                { who: "narr", text: "판 아래 연필 글씨. 「2x²−8x+5 → (−2, −3)」. a를 묶지 않은 계산." },
                { who: "sion", text: "누구 계산이에요?" },
                { who: "taeo", text: "유담 거야. a를 안 묶으면 괄호 안 부호가 뒤집혀." },
                { who: "sion", text: "2로 묶으면 2(x−2)²−3이에요." },
                { who: "taeo", text: "꼭짓점은 (2, −3). 부호가 반대야." },
              ],
              found: "연필 계산 — a를 안 묶어 꼭짓점을 (−2, −3)으로 적었다.",
            },
            {
              id: "inkWell", x: 82, y: 46, label: "잉크 단지", icon: "◍",
              lines: [
                { who: "narr", text: "잉크 단지가 반쯤 비어 있다. 오래 조판한 흔적." },
                { who: "taeo", text: "유담은 여기서 다섯 줄을 다 짰어. 다섯 줄 다 틀린 자리가 하나씩 있어." },
                { who: "sion", text: "다섯 줄 다요?" },
                { who: "taeo", text: "응. 하나는 부호, 하나는 폭, 하나는 상수항, 하나는 거울, 하나는 꼭짓점에서 멈춘다." },
              ],
              found: "잉크 단지 — 유담이 여기서 다섯 줄을 짰다. 다섯 줄 다 틀린 자리가 있다.",
            },
          ],
          gate: {
            clues: ["plate1", "pencilNote", "inkWell"],
            nudge: [
              { who: "taeo", text: "조판된 일반형, 연필 계산, 잉크 단지. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "상수항은 최솟값이 아니다", sub: "THE CONSTANT TRAP", icon: "▢",
            lead: "유담의 계산 셋째 줄을 고칩니다. 일반형을 표준형으로 접어 최댓값·최솟값을 읽습니다. 상수항을 그대로 쓰면 셋째 줄이 지워지지 않습니다.",
            steps: [
              {
                type: "fields",
                lead: "조판된 첫 식입니다.",
                prompt: "y=x²−4x+3의 최솟값은?",
                fields: [
                  { key: "m", label: "최솟값", answer: "-1", example: "숫자", width: 4, decimal: true,
                    traps: [
                      { v: "3", who: "sion", text: "상수항 3은 y절편이에요. −4x의 절반을 제곱해 더하고 빼요." },
                      { v: "2", who: "taeo", text: "2는 꼭짓점의 x야. 높이를 묻고 있잖아." },
                    ] },
                ],
                wrong: { who: "taeo", text: "−4x의 절반은 −2. 제곱은 4. 상수항에서 그 수를 빼 봐." },
              },
              {
                type: "fields",
                lead: "두 번째 식은 계수가 있습니다. 먼저 2로 묶습니다.",
                prompt: "y=2x²−8x+5의 꼭짓점은?",
                fields: [
                  { key: "p", label: "꼭짓점 x", answer: "2", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "-2", who: "sion", text: "2로 묶으면 안이 x²−4x가 돼요. 가운데 항의 절반은 −2, 괄호 안엔 부호를 반대로 넣어요." }] },
                  { key: "q", label: "꼭짓점 y", answer: "-3", example: "숫자", width: 4, decimal: true,
                    traps: [{ v: "5", who: "taeo", text: "5는 상수항이야. 묶은 뒤에 더하고 뺀 수까지 계산해." },
                            { v: "3", who: "taeo", text: "부호를 확인해. 괄호 밖에서 더하고 뺀 수를 다시 세." }] },
                ],
                wrong: { who: "taeo", text: "2(x²−4x)+5. 안에서 4를 더하고 빼." },
              },
            ],
            wrong: { who: "taeo", text: "a를 묶고 완전제곱해. 상수항은 최댓값·최솟값이 아니야." },
            solveLines: [
              { who: "taeo", text: "최솟값 −1, 꼭짓점 (2, −3)." },
              { who: "sion", text: "셋째 줄도 지웠어요." },
              { who: "taeo", text: "이제 유담의 계산에 남은 줄이 둘뿐이야." },
              { who: "narr", text: "(인쇄기 판의 연필 글씨 위로 빨간 줄이 그어진다.)" },
            ],
            explanation: `
              <h4>일반형의 최댓값·최솟값 — 상수항의 함정</h4>
              <p>y=x²−4x+3 = (x−2)²−1 → 최솟값 <b>−1</b>입니다. 상수항 3은 x=0일 때의 값(y절편)입니다.</p>
              <p>y=2x²−8x+5 = 2(x²−4x)+5 = 2(x−2)²−8+5 = <b>2(x−2)²−3</b> → 꼭짓점 <b>(2, −3)</b>.
              a를 묶지 않으면 괄호 안 부호가 뒤집혀 (−2, −3)으로 적게 됩니다.</p>
              <p class="answer-line">정답 — −1 · (2, −3)</p>`,
          },
          hints: [
            "상수항은 x가 0일 때의 값이야. 가장 낮은 자리인지 확인해 봐.",
            "계수가 있으면 그 계수로 먼저 묶어. 그러면 안이 x²−4x가 돼.",
            "연필 계산의 괄호 부호를 봐. a를 안 묶어서 반대가 됐어.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── 2-D · 변형 방 · 거울 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "변형 방 · 거울", nameEn: "THE MIRROR VARIANT",
          topic: "a의 부호 · a=0의 경계", clock: "04:10", bg: "./assets/img/room-mirror.jpg?v=2",
          enter: [
            { who: "narr", text: "(물마당으로 내려온다. 수면에 이번엔 다른 곡선이 비쳐 있다.)" },
            { who: "taeo", text: "유담의 계산 넷째 줄은 「(1/2)(x−3)²−2는 위로 볼록하다. 최솟값은 −3. a=0이어도 이차함수다」야." },
            { who: "sion", text: "a가 0이면 이차함수가 아니잖아요." },
            { who: "taeo", text: "그래. 그게 이차함수의 경계야. 거울부터 다시 보자." },
            { who: "narr", text: "(물 위에 (1/2)(x−3)²−2의 곡선이 흔들린다. 비친 모양은 위로 볼록하다.)" },
            { who: "sion", text: "이번에도 뒤집혀 보이네요." },
            { who: "taeo", text: "거울이 한 번, 부호가 한 번. 두 번 뒤집으면 원래대로야." },
            { who: "sion", text: "…그럼 이번엔 제가 먼저 읽어 볼게요." },
            { who: "taeo", text: "그래. 다만 a=0인 경계는 잊지 마." },
          ],
          hotspots: [
            {
              id: "surface2", x: 50, y: 44, label: "수면의 곡선", icon: "◠",
              lines: [
                { who: "narr", text: "수면에 비친 곡선이 위로 볼록. 원래는 아래로 볼록한 (1/2)(x−3)²−2." },
                { who: "sion", text: "a가 1/2이라 양수예요. 그래서 아래로 볼록하고요." },
                { who: "taeo", text: "맞아. 이번엔 안 헷갈렸어." },
              ],
              found: "수면의 곡선 — (1/2)(x−3)²−2. a>0이라 아래로 볼록.",
            },
            {
              id: "zeroDial", x: 26, y: 62, label: "0 눈금", icon: "◍",
              lines: [
                { who: "narr", text: "다이얼에 0이 새겨져 있다. 0에 맞추면 곡선이 사라지고 직선이 남는다." },
                { who: "taeo", text: "a=0이면 x² 항이 없어져. 이차함수가 아니야." },
                { who: "sion", text: "이차함수의 경계네요." },
                { who: "taeo", text: "그래. 경계는 답이 아니야. 넘어가면 다른 함수야." },
              ],
              found: "0 눈금 — a=0이면 이차함수가 아니라 일차함수.",
            },
            {
              id: "twoCircles", x: 74, y: 60, label: "두 개의 동그라미", icon: "◯",
              lines: [
                { who: "narr", text: "유담의 계산 넷째 줄에 빨간 동그라미가 두 개. 이 장의 것과 다른 장의 것." },
                { who: "taeo", text: "같은 실수를 두 번 하면 동그라미가 두 개야." },
                { who: "sion", text: "저는 한 번만 했어요." },
                { who: "taeo", text: "그 한 번을 지금 지우는 거야. 위에 고쳐서." },
              ],
              found: "두 개의 동그라미 — 같은 실수의 흔적. 지우지 않고 덮어쓴다.",
            },
          ],
          gate: {
            clues: ["surface2", "zeroDial", "twoCircles"],
            nudge: [
              { who: "taeo", text: "수면의 곡선, 0 눈금, 두 동그라미. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "변형 방 · 거울", sub: "MIRROR VARIANT", icon: "◠",
            lead: "유담의 계산 넷째 줄을 뒤집습니다. 수면을 눌러 확인하고 최솟값을 읽습니다. a=0의 경계를 놓치면 이차함수가 아닌 식을 이차함수로 기록합니다.",
            steps: [
              {
                type: "mirror",
                lead: "물에 비친 곡선이 위로 볼록입니다. 수면을 눌러 거울을 걷어 보세요.",
                prompt: "원래 곡선 (1/2)(x−3)²−2의 a의 부호는?",
                options: [
                  { text: "양수 (a > 0)", ok: true },
                  { text: "음수 (a < 0)", who: "sion", feedback: "비친 게 위로 볼록이면 원래는 아래로 볼록이에요. a=1/2은 양수고요." },
                ],
                hint: "수면을 누르면 곡선이 물 위로 올라온다.",
              },
              {
                type: "fields",
                lead: "곡선이 물 위로 올라왔습니다. 꼭짓점의 높이를 읽습니다.",
                prompt: "y=(1/2)(x−3)²−2의 최솟값은?",
                fields: [
                  { key: "m", label: "최솟값", answer: "-2", example: "숫자", width: 4, decimal: true,
                    traps: [
                      { v: "-3", who: "sion", text: "−3은 꼭짓점의 x예요. 높이는 괄호 밖의 수를 읽어요." },
                      { v: "3", who: "taeo", text: "3은 꼭짓점의 x야. 최솟값은 q지." },
                    ] },
                ],
                wrong: { who: "taeo", text: "a가 양수면 꼭짓점의 y가 최솟값이야. 괄호 밖을 읽어." },
              },
              {
                type: "choice",
                lead: "다이얼을 0에 맞춥니다.",
                prompt: "y=ax²에서 a=0이면?",
                options: [
                  { text: "이차함수가 아니다 (y = 0, 상수함수)", ok: true },
                  { text: "이차함수다", who: "sion", feedback: "a=0이면 x² 항이 사라져 y=0이 돼요. 이차함수가 아니에요." },
                ],
              },
            ],
            wrong: { who: "taeo", text: "거울과 부호, a=0의 경계를 확인해." },
            solveLines: [
              { who: "taeo", text: "a는 양수, 최솟값 −2, 그리고 a=0이면 이차함수가 아니야." },
              { who: "sion", text: "제가 먼저 읽었어요. 이번엔 맞았어요." },
              { who: "taeo", text: "넷째 줄도 지웠어. 이제 마지막 줄만 남았어. 꼭짓점 너머를 그리자." },
              { who: "narr", text: "(수면이 잔잔해지고, 곡선이 해도 위로 옮겨진다.)" },
            ],
            explanation: `
              <h4>경계의 확인 — a=0</h4>
              <p>y=(1/2)(x−3)²−2는 a&gt;0이므로 아래로 볼록하고, 꼭짓점 (3, −2)의 y좌표인 −2가 최솟값입니다.</p>
              <p><b>a=0</b>이면 x² 항이 사라져 y=ax²은 y=0(상수함수), y=ax²+bx+c도 이차항이 없는 식이 됩니다. 이차함수의 정의가 a≠0인 이유입니다.</p>
              <p class="answer-line">정답 — 양수(+) · −2 · 이차함수가 아니다</p>`,
          },
          hints: [
            "거울은 한 번, 부호는 한 번. 두 번 뒤집으면 원래대로야.",
            "a=1/2은 양수야. 아래로 볼록이 원래 모양이야.",
            "a=0이면 곡선이 사라져. 다이얼 0 눈금에서 무엇이 남는지 봐.",
          ],
          next: "s2r5",
        },

        /* ─────────────────────────── 2-E · 정점 너머 ─────────────────────────── */
        {
          id: "s2r5", no: "05", name: "정점 너머", nameEn: "BEYOND THE VERTEX",
          topic: "같은 높이 두 번 · 진엔딩", clock: "04:30", bg: "./assets/img/room-dock.jpg?v=2",
          enter: [
            { who: "narr", text: "(물마당을 나와 부두로 간다. 기록 속 시각은 네 시 반, 마감 종까지 스무다섯 분이다.)" },
            { who: "narr", text: "(기운 항로의 배가 꼭짓점에 걸려 있다. 내려오는 구간은 아직 비어 있다.)" },
            { who: "taeo", text: "유담의 계산이 틀린 자리를 다 찾았어. 이제 마지막 줄만 남았어." },
            { who: "sion", text: "「y=−x²+4x는 꼭짓점 (2, 4)에서 멈춘다. 높이 3을 지나는 자리는 x=2 하나뿐이다.」" },
            { who: "taeo", text: "꼭짓점은 멈추는 자리가 아니야. 높이 3을 지나는 자리를 둘 다 찾아." },
            { who: "sion", text: "누나 항로는 어떻게 긋는 거예요?" },
            { who: "taeo", text: "높이 3을 지나는 자리를 두 개 찾아. 하나는 올라가면서, 하나는 내려오면서." },
            { who: "sion", text: "두 번이나 지나요?" },
            { who: "taeo", text: "응. −x²+4x=3을 풀면 두 자리가 나와. 꼭짓점은 그 사이야." },
            { who: "narr", text: "(시온의 교정지가 바람에 뒤집힌다. 「시온은 꼭짓점에서 배를 돌려 돌아오지 않는다」.)" },
            { who: "sion", text: "선배님, 저도 이 줄 고쳐도 돼요? 키를 돌리면 손이 멈춰요." },
            { who: "taeo", text: "그건 네 손이 아니라 그 줄이 막는 거야. 네 손으로 써. 나는 펜을 여기 둘게." },
            { who: "narr", text: "(종이 인형 같던 시온의 그림자가, 처음으로 뱃사람 실루엣이 된다.)" },
            { who: "sion", text: "…두 번 지나면, 돌아올 수 있네요." },
            { who: "sion", text: "하나만 찾으면요?" },
            { who: "taeo", text: "하나만 찾으면 항로는 한 번 지나간 길로 남아. 두 번째 자리는 영영 안 찍혀." },
          ],
          hotspots: [
            {
              id: "routeChart", x: 50, y: 46, label: "기운 항로 해도", icon: "▤",
              lines: [
                { who: "narr", text: "해도 위에 하늬의 항로가 그려져 있다. 높이 3에 점 두 개를 찍을 자리가 비어 있다." },
                { who: "taeo", text: "올라가는 자리와 내려오는 자리. 같은 높이의 두 점이야." },
                { who: "sion", text: "꼭짓점은 어디예요?" },
                { who: "taeo", text: "두 점 사이, x는 2. 그때 높이는 4." },
              ],
              found: "기운 항로 해도 — 높이 3에 두 점. 꼭짓점은 그 사이, x=2와 높이 4.",
            },
            {
              id: "twoMarks", x: 30, y: 64, label: "두 번 지나간 자국", icon: "◉",
              lines: [
                { who: "narr", text: "해도에 같은 항로를 두 번 그은 흔적이 있다. 높이 3을 지나는 자리 두 곳." },
                { who: "taeo", text: "하늬가 두 번 그었어. 한 번은 올라가면서, 한 번은 내려오면서." },
                { who: "sion", text: "그럼 처음부터 두 번이었네요." },
                { who: "taeo", text: "응. 꼭짓점만 세면 한 번인데, 길은 두 번이야." },
              ],
              found: "두 번 지나간 자국 — 높이 3을 지나는 두 자리. 같은 항로를 두 번.",
            },
            {
              id: "sionProof", x: 74, y: 58, label: "시온의 교정지", icon: "▭",
              lines: [
                { who: "narr", text: "시온의 교정지. 「시온은 꼭짓점에서 배를 돌려 돌아오지 않는다」." },
                { who: "sion", text: "제 결말이에요. 저는 이걸 받아들였어요." },
                { who: "taeo", text: "받아들인 것과 맞는 것은 달라. 선을 그으면 바뀌어." },
                { who: "sion", text: "…제가 써도 돼요?" },
                { who: "taeo", text: "네 손이어야 해. 대신 써 주면 힘이 없어." },
              ],
              found: "시온의 교정지 — 「꼭짓점에서 배를 돌려 돌아오지 않는다」. 시온이 직접 고친다.",
            },
            {
              id: "redPen", x: 44, y: 76, label: "빨간 펜", icon: "✎",
              lines: [
                { who: "narr", text: "빨간 펜이 해도 위에 놓여 있다. 태오가 들고 있지 않다." },
                { who: "taeo", text: "펜은 여기 둘게. 쓰는 건 그 사람 손이야." },
                { who: "sion", text: "선배님은 안 쓰세요?" },
                { who: "taeo", text: "내 줄은 마지막에 쓸 거야. 네 줄부터 써." },
              ],
              found: "빨간 펜 — 해도 위에 놓여 있다. 쓰는 것은 그 사람 손.",
            },
            {
              id: "clock5", x: 86, y: 24, label: "부두의 시계", icon: "◷",
              lines: [
                { who: "narr", text: "부두의 시계가 네 시 삼십 분을 가리킨다. 마감 종까지 스무다섯 분." },
                { who: "taeo", text: "스무다섯 분이면 충분해. 한 줄이면 되니까." },
              ],
              found: "부두의 시계 — 네 시 삼십 분. 마감 종까지 스무다섯 분.",
            },
          ],
          gate: {
            clues: ["routeChart", "twoMarks", "sionProof"],
            nudge: [
              { who: "taeo", text: "기운 항로 해도, 두 번 지나간 자국, 시온의 교정지. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "정점 너머", sub: "BEYOND THE VERTEX", icon: "◉",
            lead: "누나의 항로가 높이 3을 지나는 자리를 모두 찾습니다. 하나만 찾으면 누나의 항로는 한 번만 지나간 길로 남습니다.",
            steps: [
              {
                type: "roots",
                formula: "−x²+4x = 3",
                prompt: "높이 3을 지나는 x를 모두 구하세요.",
                label: "두 자리",
                example: "예: 2, 4",
                answers: ["1", "3"],
                traps: [
                  { v: "2", who: "sion", text: "2는 꼭짓점의 x예요. 높이 3을 두 번 지나는 자리는 −x²+4x=3이에요. 꼭짓점 높이는 4고요." },
                  { v: "−1, −3", who: "taeo", text: "x²−4x+3=0을 다시 인수분해해 봐. 곱해서 3, 더해서 −4가 되는 두 수야." },
                ],
                wrong: { who: "taeo", text: "이항해서 x²−4x+3=0으로 만들어. 인수분해하면 두 해가 나와." },
              },
            ],
            wrong: { who: "taeo", text: "같은 높이를 두 번 지나. 식을 정리해서 풀어." },
            solveLines: [
              { who: "taeo", text: "1과 3. 같은 높이, 서로 다른 x." },
              { who: "sion", text: "누나는 여기서 한 번, 여기서 또 한 번 지나갔어요." },
              { who: "taeo", text: "꼭짓점만 세면 한 번인데, 길은 두 번이야." },
              { who: "narr", text: "(해도 위 두 점에 빨간 표시가 찍힌다. 꼭짓점에 걸려 있던 배가 천천히 내려오기 시작한다.)" },
              { who: "narr", text: "(시온이 자기 교정지에 빨간 줄을 긋고, 그 옆에 자기 손으로 새 줄을 쓴다.)" },
              { who: "sion", text: "…시온은 꼭짓점에서 배를 돌려 내려온다." },
              { who: "taeo", text: "잘 썼어. 이제 네 손이 키를 돌릴 수 있겠다." },
              { who: "narr", text: "(태오가 빨간 펜을 들어 부두의 해도 위에 새 줄을 쓴다.)" },
              { who: "taeo", text: "꼭짓점은 끝이 아니다. 가장 높은 곳을 지나면 다시 내려오는 길이 있다." },
              { who: "narr", text: "(하강 구간이 금빛으로 이어지고, 해도 구석의 빈 자리에 새 글씨가 찍힌다. 「도착」.)" },
              { who: "narr", text: "(하늬의 항로 일지 마지막 면. 2년 전 그녀가 돌아온 날의 기록이 드러난다.)" },
              { who: "taeo", text: "누나는 이 길로 돌아왔어. 2년 전에." },
            ],
            explanation: `
              <h4>꼭짓점 너머 — 같은 높이 두 번</h4>
              <p>−x²+4x=3 → x²−4x+3=0 → (x−1)(x−3)=0 → x=1 또는 x=3.</p>
              <p>꼭짓점은 x=2, 높이 4입니다. 항로는 높이 3을 <b>올라가면서 한 번, 내려오면서 한 번</b> 지납니다.
              꼭짓점만 세면 한 번이지만, 길은 두 번입니다.</p>
              <p>그래서 유담의 다섯째 줄 「꼭짓점 (2, 4)에서 멈춘다」에는 내려오는 구간이 빠져 있습니다. 꼭짓점은 끝이 아니라 가장 높은 곳입니다.</p>
              <p class="answer-line">정답 — x=1, x=3</p>
`,
          },
          hints: [
            "높이 3을 지나는 자리를 찾아. 올라갈 때와 내려올 때, 두 번이야.",
            "−x²+4x=3을 정리해서 이차방정식으로 만들어. 한 쪽으로 모으면 인수분해가 보여.",
            "꼭짓점의 x는 2야. 그 옆으로 같은 높이가 어디서 다시 생기는지 해도를 봐.",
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
          { bg: "./assets/img/ending-true-1.jpg", caption: "누나는 여기서 한 번, 여기서 또 한 번 지나갔어요." },
          { bg: "./assets/img/ending-true-2.jpg", caption: "꼭짓점은 끝이 아니다. 가장 높은 곳을 지나면 다시 내려오는 길이 있다." },
          { bg: "./assets/img/ending-true-3.jpg", caption: "인쇄기는 마지막 면을 물지 않았다. 해도 위에 「도착」이 남았다." },
        ],
        letterTitle: "고친 줄",
        letter: [
          "꼭짓점은 끝이 아니다.",
          "가장 높은 곳을 지나면 다시 내려오는 길이 있다.",
          "",
          "— 4장, 부두 (빨간 펜) · 쓴 사람 강태오",
        ],
        noteKicker: "이면 · 계산의 오류",
        note: "유담의 계산에서 틀린 줄은 다섯째 줄 「꼭짓점에서 멈춘다」였다. 이차함수의 정의역은 실수 전체이므로 그래프는 꼭짓점을 지나 반대쪽으로 계속 간다. 5년 전 하강 구간을 비운 것은 누나도 유담도 아니었다. 「꼭짓점에서 끝난다」는 찍힌 줄이 길을 좁힌 것이다. 태오가 빨간 펜으로 그 줄을 덮어 고친 줄을 쓰자 하강 구간이 돌아왔고, 하늬의 항로 일지 마지막 면에는 2년 전 그녀가 남긴 「도착」이 찍혀 있었다. 시온은 자기 교정지의 줄을 자기 손으로 고쳤다.",
        outro: "기록 속 시각 04:55. 마감 종까지 다섯 분. 인쇄기는 마지막 면을 물지 않았다. 부두 게시판에는 아무것도 붙지 않았고, 해도 위에는 두 점이 나란히 남아 있다. 하강 구간이 다시 그려졌다. 하늬는 2년 전 그 길로 돌아왔다. 책등에는 아홉 번째 장 대신 5장의 제목이 찍힌다 — 「닿을 수 없는 높이」. 계기판의 4는 작도의 성 4번 측량대로 이어진다.",
      },
      recap: [
        { title: "꼭짓점은 끝이 아니다", body: "정의역이 실수 전체이므로 그래프는 꼭짓점을 지나 반대쪽으로 계속 내려간다." },
        { title: "평행이동의 부호", body: "접는 선 +5 → 식은 (x−5)². 가로 이동은 괄호 안 부호가 반대다." },
        { title: "폭과 계수", body: "|a|가 클수록 폭이 좁다. 폭과 계수를 반대로 읽지 않는다." },
        { title: "상수항은 최댓값·최솟값이 아니다", body: "x²−4x+3=(x−2)²−1. 최솟값은 −1이고 상수항 3은 y절편이다." },
        { title: "a를 묶어라", body: "2x²−8x+5=2(x−2)²−3. a를 안 묶으면 괄호 안 부호가 뒤집힌다." },
        { title: "같은 높이 두 번", body: "−x²+4x=3 → x=1, 3. 항로는 올라가면서 한 번, 내려오면서 한 번 지난다." },
        { title: "고친 줄", body: "꼭짓점은 끝이 아니다. 가장 높은 곳을 지나면 다시 내려오는 길이 있다." },
      ],    },
  },
};
