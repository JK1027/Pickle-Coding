/* ==========================================================================
   해가 없는 이름 · S3-EP03 — Ⅲ. 이차방정식
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 힌트 · 해설
   2026-12-31 리부트 정본: docs/story-reboot-canon.md
   · 2026년 12월 목요일 방과 후 16:30~17:30 · 별관 1층 제책실 교정대 → 이름의 서고 색인 5번 서랍
   · 봉서의 한 시간 60:00 → 0:00 마감 종 · 2단계는 '재검토 페이지'
   · 수학 퍼즐 · 정답 · 방/핫스팟 ID · SAVE_KEY · 2단계 구조 · 엔딩 제목은 보존
   저장 키: ninthChapter.ep03.v1 · 2단계 암호는 소스에 평문으로 두지 않는다
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 서가에 두 권 꽂기 · 두레박(±)
   ========================================================================== */

/* 2단계 암호는 소스에 평문으로 두지 않는다. */
const _PW = String.fromCharCode(83, 51, 45, 67, 72, 51, 45, 49);   /* 2단계 암호 — 평문으로 두지 않는다 */

const GAME = {
  meta: {
    title: "해가 없는 이름",
    titleEn: "THE UNNAMED",
    episode: "S3-EP03",
    subtitle: "중학교 3학년 수학 · 3단원",
    unit: "이차방정식",
    tagline: "이름 하나에 해가 둘일 수 있고, 해가 없는 이름도 있다.",
    version: "2.0",
    password: _PW,
    endingVideo: false,
  },

  characters: {
    minjun: { name: "정민준", role: "21 · 이름의 서고 부관", img: "./assets/characters/minjun.jpg",
              bust: "./assets/characters/minjun-bust.png", bustScale: 0.94 },
    haneul: { name: "하늘", role: "15 · 이름의 서고 기록지기", img: "./assets/characters/haneul.jpg",
              bust: "./assets/characters/haneul-bust.png", bustScale: 0.66, bustFade: true },
  },

  intro: {
    beats: [
      { kicker: "2026년 12월, 목요일 방과 후 · 별관 1층 제책실", line: "겨울, 제책실 인쇄기가 아홉 번째 장 셋째 쪽을 물고 나왔다. 기록부 활동은 다섯 시 반까지." },
      { kicker: "16:31 · 3장 「해가 없는 이름」", line: "「민준은 하늘의 이름 카드 두 장 중 하나를 지운다. 이름 하나에는 해가 하나뿐이기 때문이다.」" },
      { kicker: "16:32 · 교정대", line: "교정지 활자가 거꾸로 서 있다. 여름이 바로 읽고, 하린이 빨간 펜을 건넨다." },
      { kicker: "기록 속 시각 23:40 · 이름의 서고", line: "색인 5번 서랍. 같은 이름 '하늘' 카드가 두 장. 기록지기 하늘이 기다린다." },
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
      start: { kicker: "STAGE 1 · 기록 시각 23:40", name: "5번 서랍", topic: "이름의 서고 · 카드 두 장" },
      finale: { kicker: "FINALE · 기록 시각 04:50", name: "색인 맨 앞장", topic: "취소선 · 두 카드" },
      rooms: [
        /* ─────────────────────────── ROOM 0 · 5번 서랍 ─────────────────────────── */
        {
          id: "s1r0", no: "01", name: "5번 서랍", nameEn: "THE FIFTH DRAWER",
          topic: "서랍 · 카드 두 장", clock: "23:40", bg: "./assets/img/room-drawer.jpg",
          enter: [
            { who: "narr", text: "(2026년 12월, 목요일 방과 후 네 시 반. 별관 1층 제책실. 기록부 활동은 다섯 시 반까지다.)" },
            { who: "narr", text: "(아침 방송에서 소율이 아홉 번째 장을 읽었다. 여름은 이제 활자를 뒤집지 않고 바로 읽는다.)" },
            { who: "narr", text: "(제책실 인쇄기가 3장 「해가 없는 이름」을 물고 나왔다. 교정대 위에 교정지와 봉투 하나가 놓여 있다.)" },
            { who: "narr", text: "(교정지 활자가 거꾸로 서 있다. 소율이 종이를 돌리려는데, 여름이 먼저 읽는다.)" },
            { who: "narr", text: "(「민준은 하늘의 이름 카드 두 장 중 하나를 지운다. 이름 하나에는 해가 하나뿐이기 때문이다.」)" },
            { who: "narr", text: "(거꾸로 읽은 그 줄을 소율이 받아 적는다. 같은 이름 카드가 두 장이라는 말이다.)" },
            { who: "narr", text: "(하린이 빨간 펜을 건넨다. 한재우 선생님이 지도한다. 교정대 규칙은 하나다.)" },
            { who: "narr", text: "(찍힌 줄은 아직 일어나지 않았어도 일어난다. 되돌리는 건 빨간 펜뿐, 마감 종 전까지.)" },
            { who: "narr", text: "(봉투 겉면에 「이름의 서고 · 색인 5번 서랍」. 어제 2장 끝에서 뜯긴 쪽지다.)" },
            { who: "narr", text: "(교정지와 빨간 펜이 책 속으로 내려간다. 안쪽 시계는 기록 속 시각 23:40.)" },
            { who: "narr", text: "(모래시계가 60:00에서 0:00으로 줄기 시작한다. 마감 종까지 한 시간이다.)" },
            { who: "narr", text: "(이름의 서고 색인실. 5번 서랍이 저절로 열려 있고, 그 앞에 하늘이 서 있다.)" },
            { who: "minjun", text: "정민준, 스물한 살. 이름의 서고 부관이야." },
            { who: "haneul", text: "하늘, 열다섯. 이 서고 기록지기예요. 아저씨가 준 이름으로 여기 남았어요." },
            { who: "narr", text: "(서랍 안에 카드가 두 장. 둘 다 같은 이름 '하늘'이다.)" },
            { who: "minjun", text: "한 장은 내가 하늘한테 준 이름이고, 한 장은 하늘이 직접 쓴 이름이야." },
            { who: "narr", text: "(그 틈에 교정지가 끼워져 있다. 활자가 거꾸로 박혀 있다. 민준이 종이를 돌려 읽는다.)" },
            { who: "minjun", text: "「민준은 하늘의 이름 카드 두 장 중 하나를 지운다. 이름 하나에는 해가 하나뿐이기 때문이다.」" },
            { who: "haneul", text: "…제 이름이 두 개인 거예요?" },
            { who: "minjun", text: "아니. 이름은 하나야. 같은 이름의 카드가 두 장인 거지." },
            { who: "haneul", text: "그럼 이 찍힌 줄이… 제 교정지예요?" },
            { who: "minjun", text: "하늘 이름 카드에 대한 줄이야. 지운다는 건 내 이름으로 찍혔으니, 내가 고쳐야 해." },
            { who: "haneul", text: "하나는 아저씨가 주신 이름, 하나는 제가 쓴 이름인데요. 하나는 가짜니까 지워도 되죠?" },
            { who: "minjun", text: "(빨간 펜을 귀에 꽂으며) 오늘은 아무것도 지우지 않아. 마감 종까지 저 줄을 고치자." },
            { who: "haneul", text: "색인은 이름마다 카드 한 장이라며요." },
            { who: "minjun", text: "그래서 두 장이 한 이름을 가리키면 색인이 접히지. 그 전에 저 줄부터 고쳐야 해." },
            { who: "narr", text: "(색인실 벽에는 방정식이 걸려 있다. 해가 두 개인 식, 하나인 식, 없는 식.)" },
            { who: "narr", text: "(색인실 안쪽, 해 확인대로 가는 문이 반쯤 벌어져 있다.)" },
          ],
          hotspots: [
            {
              id: "drawer", x: 52, y: 38, label: "5번 서랍", icon: "▤",
              lines: [
                { who: "narr", text: "낡은 나무 서랍. 손잡이가 아직 온기를 품고 있다." },
                { who: "haneul", text: "제 이름을 확인하러 여기까지 왔어요." },
                { who: "minjun", text: "색인은 이름마다 카드 한 장이야." },
                { who: "minjun", text: "찍힌 줄이 살아 있으면 두 장이 한 이름을 가리킬 때 저절로 접히지." },
                { who: "haneul", text: "접히면 어떻게 되는데요?" },
                { who: "minjun", text: "이름 하나가 사라져. 그게 저 줄에 찍힌 결말이고." },
              ],
              found: "5번 서랍 — 찍힌 줄이 살아 있으면 두 장이 한 이름을 가리킬 때 색인이 접힌다.",
            },
            {
              id: "cards", x: 58, y: 55, label: "카드 두 장", icon: "▭",
              lines: [
                { who: "narr", text: "카드 두 장이 포개져 있다. 이름은 둘 다 '하늘', 필체는 다르다." },
                { who: "haneul", text: "하나는 아저씨가 주신 거예요. 하나는 제가 쓴 거고요." },
                { who: "minjun", text: "같은 이름인데 필체가 다르네. 같은 사람이 쓴 게 아니야." },
                { who: "haneul", text: "…그래서 제가 둘인 건가요?" },
                { who: "minjun", text: "아니. 이름은 하나고, 카드가 두 장이야. 내가 준 이름도 네 이름이야." },
                { who: "narr", text: "하늘이 카드 두 장을 챙겨 품 안에 넣는다." },
              ],
              found: "카드 두 장 — 둘 다 '하늘'. 한 장은 활자(검정), 한 장은 연필(회색).",
            },
            {
              id: "slip", x: 38, y: 55, label: "교정지", icon: "▤",
              lines: [
                { who: "narr", text: "A4 한 장. 활자로 한 줄이 찍혀 있고, 아래는 비어 있다. 활자는 거꾸로 서 있다." },
                { who: "haneul", text: "여백에 「하나만」이라고 적혀 있네요." },
                { who: "minjun", text: "유담의 활자야. 문예부 편집장이지. 책을 교정하는 사람이야." },
                { who: "minjun", text: "유담은 계산마다 꼭 그 단어를 끼워 넣어." },
                { who: "haneul", text: "그런데 나머지 여백은 왜 비어 있는 거예요?" },
                { who: "minjun", text: "비어 있는 게 아니라 아직 안 쓴 자리야. 빨간 펜으로 고치라고 남겨 둔 거지." },
                { who: "haneul", text: "뒤쪽에는 아무것도 없어요?" },
                { who: "minjun", text: "뒤쪽은 아직 안 봤어. 일단 앞의 이 줄부터 고쳐야 해." },
                { who: "narr", text: "민준이 교정지를 돌려 접어 넣는다." },
              ],
              found: "교정지 — 찍힌 한 줄과 빈 여백. 여백에 「하나만」. 활자는 거꾸로.",
            },
            {
              id: "pressed", x: 40, y: 72, label: "서랍 밑 눌린 자국", icon: "▥",
              lines: [
                { who: "narr", text: "서랍 밑바닥에 카드 두 장 두께만큼 눌린 자국이 있다." },
                { who: "minjun", text: "두 장이 오랫동안 여기 있었나 봐. 서랍이 두 장을 다 품고 있었어." },
                { who: "haneul", text: "색인은 한 장만 받잖아요?" },
                { who: "minjun", text: "그래. 그래서 서랍이 살짝 벌어져 있지. 칸이 하나 모자란 거야." },
              ],
              found: "눌린 자국 — 카드 두 장 두께. 서랍이 두 장을 다 받아 뒀다.",
            },
            {
              id: "pen", x: 66, y: 74, label: "빨간 펜", icon: "✎",
              lines: [
                { who: "narr", text: "서랍 한쪽, 빨간 펜이 놓여 있던 홈이 비어 있다. 그 펜은 지금 민준의 귀에 꽂혀 있다." },
                { who: "haneul", text: "지우개는 어디 있어요?" },
                { who: "minjun", text: "이 장엔 지우개 자리가 없어. 지우면 종이가 찢어진다고." },
                { who: "minjun", text: "고칠 땐 위에 덮어쓰는 거야. 취소선도 그렇게 긋고." },
              ],
              found: "빨간 펜 — 지우개는 없다. 고칠 때는 덮어쓴다.",
            },
          ],
          puzzle: null,
          hints: [],
          next: "s1r1",
        },

        /* ─────────────────────────── ROOM 1 · 해 확인대 ─────────────────────────── */
        {
          id: "s1r1", no: "02", name: "해 확인대", nameEn: "THE SCALE",
          topic: "이차방정식과 그 해 · 대입", clock: "00:15", bg: "./assets/img/room-scale.jpg",
          enter: [
            { who: "narr", text: "(해 확인대. 큼직한 황동 저울이 놓여 있다. 접시 한쪽엔 후보 카드가 얹혀 있다.)" },
            { who: "narr", text: "(하늘은 5번 서랍에서 챙긴 카드 두 장을 품에 안은 채다.)" },
            { who: "haneul", text: "이름이 맞는지 어떻게 알죠?" },
            { who: "minjun", text: "대입해 봐. 해인지 아닌지는 넣어 보면 바로 알아." },
            { who: "haneul", text: "…안 넣어 봐도 알 것 같은데요." },
            { who: "minjun", text: "하늘, 그게 오늘 우리가 제일 조심해야 하는 말이야." },
            { who: "narr", text: "(문제판에 식이 걸려 있다. 맨 앞의 것은 x²−3x+2=0.)" },
            { who: "haneul", text: "2를 대입하면요?" },
            { who: "minjun", text: "한번 계산해 봐. 4−6+2." },
            { who: "haneul", text: "…0이 나와요." },
            { who: "minjun", text: "그러면 2는 이 식의 해야. 저울이 0에서 멈추는 값이 해고." },
            { who: "narr", text: "(저울 바늘이 0을 가리키며 멈춘다. 후보 카드가 바람에 넘어간다.)" },
          ],
          hotspots: [
            {
              id: "zeroMark", x: 50, y: 23, label: "저울의 0 표시", icon: "◉",
              lines: [
                { who: "narr", text: "저울 한가운데 0이 새겨져 있다. 바늘이 바로 그 자리에서 멈춘다." },
                { who: "minjun", text: "왼쪽 계산을 0으로 만드는 값만 해야 해." },
                { who: "haneul", text: "0에 아주 가까우면요?" },
                { who: "minjun", text: "0에 가까운 건 해가 아니야. 딱 0이어야 해." },
              ],
              found: "저울의 0 표시 — 왼쪽이 정확히 0이 되는 값이 해다.",
            },
            {
              id: "candidate", x: 22, y: 60, label: "후보 카드", icon: "▭",
              lines: [
                { who: "narr", text: "접시 위 후보 카드 네 장. 카드엔 2, 1, 5, −1이 적혀 있다." },
                { who: "haneul", text: "부호를 바꿔서 넣어 봤어요, 제가." },
                { who: "minjun", text: "부호를 왜 바꿨어?" },
                { who: "haneul", text: "…괄호를 0으로 만드는 수는 부호를 바꾼 수라서요." },
                { who: "minjun", text: "그건 괄호가 0이 되는 값을 찾을 때 얘기야. 식에 넣어 확인할 땐 그대로 넣어." },
              ],
              found: "후보 카드 — 2, 1, 5, −1. 하늘은 부호를 바꿔 넣어 봤다.",
            },
            {
              id: "memo", x: 79, y: 57, label: "하늘의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "메모 한 장. 연필로 꾹꾹 눌러 적혀 있다. 「부호를 바꿔서 넣어 봤어」." },
                { who: "haneul", text: "이거 틀린 건가요?" },
                { who: "minjun", text: "그게 틀린 자리야. 괄호가 0이 되는 값은 부호를 바꾼 수. 식에 넣을 땐 부호를 그대로 두고." },
                { who: "haneul", text: "…둘 다 똑같은 수인 줄 알았어요." },
              ],
              found: "하늘의 메모 — 「부호를 바꿔서 넣어 봤어」. 그게 틀린 자리다.",
            },
            {
              id: "pan", x: 63, y: 45, label: "저울 접시", icon: "◍",
              lines: [
                { who: "narr", text: "접시에 수를 얹으면 왼쪽 계산이 그 무게만큼 내려앉는다." },
                { who: "haneul", text: "0이 되면 접시가 멈추는 거예요?" },
                { who: "minjun", text: "응. 해는 저울이 멈추는 값이야. 눈으로 고르는 게 아니고." },
              ],
              found: "저울 접시 — 계산이 0이 되는 자리에서 멈춘다.",
            },
            {
              id: "board", x: 16, y: 33, label: "문제판", icon: "▣",
              lines: [
                { who: "narr", text: "문제판 한쪽에 식 세 개가 걸려 있다. x²=4x, 2x=4, x−1=0." },
                { who: "haneul", text: "이차방정식은 뭐가 다른 거예요?" },
                { who: "minjun", text: "x² 항이 있어야 해. 2x=4나 x−1=0은 일차방정식이고." },
                { who: "haneul", text: "x²=4x는 이차방정식인 거예요?" },
                { who: "minjun", text: "정리하면 x²−4x=0. x² 항이 남으니까 이차야." },
              ],
              found: "문제판 — x² 항이 있는 식만 이차방정식이다.",
            },
          ],
          gate: {
            clues: ["zeroMark", "candidate", "memo"],
            nudge: [
              { who: "minjun", text: "저울의 0 표시, 후보 카드, 하늘의 메모. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "해 확인대", sub: "THE SCALE", icon: "◉",
            lead: "해는 대입해서 확인합니다. 저울이 0에서 멈추는지 보세요. 대입해 보지 않으면 그 카드는 이름 하나가 지워진 채로 색인에 꽂힙니다.",
            steps: [
              {
                type: "choice",
                lead: "후보 카드 2를 식에 넣어 봅니다.",
                prompt: "x=2는 x²−3x+2=0의 해인가?",
                options: [
                  { text: "참 — 넣으면 0이 된다", ok: true },
                  { text: "거짓 — 해가 아니다", who: "minjun", feedback: "대입해서 0이 되는지 봐. 4−6+2=0이니까 해야." },
                ],
              },
              {
                type: "choice",
                lead: "문제판의 식을 봅니다.",
                prompt: "다음 중 이차방정식인 것은?",
                options: [
                  { text: "x²=4x", ok: true },
                  { text: "2x=4", who: "minjun", feedback: "x² 항이 있어야 이차방정식이야. 2x=4는 일차고." },
                  { text: "x−1=0", who: "minjun", feedback: "그것도 일차야. x² 항이 없잖아." },
                  { text: "3x+2=5x", who: "minjun", feedback: "이항하면 2x−2=0이야. x² 항이 없으니 일차방정식이지." },
                ],
              },
              {
                type: "roots",
                formula: "x²−3x+2=0",
                prompt: "이 식의 해를 모두 구하세요.",
                label: "두 해",
                answers: ["1", "2"],
                traps: [
                  { v: "−1, −2", who: "minjun", text: "괄호가 0이 되는 값은 부호를 바꾼 수야. −1, −2를 식에 넣으면 6하고 12가 나와." },
                ],
                wrong: { who: "minjun", text: "인수분해해서 괄호마다 0이 되는 값을 찾아 보라고." },
              },
            ],
            wrong: { who: "minjun", text: "먼저 대입해 봐. 넣어서 0이 되는 값이 해니까." },
            solveLines: [
              { who: "minjun", text: "참, x²=4x, 그리고 1하고 2." },
              { who: "haneul", text: "2를 넣으면 0이 되고, 1을 넣으면 1−3+2… 이것도 0이에요." },
              { who: "minjun", text: "맞아. 해는 눈으로 고르는 게 아니잖아. 넣어서 0이 되는지 확인하는 거지." },
              { who: "narr", text: "(저울이 두 번 멈춘다. 접시 위 후보 카드 두 장이 같은 자리에 놓인다.)" },
              { who: "narr", text: "(저울 옆 문이 열린다. 안쪽에서 책등이 부딪히는 소리가 새어 나온다.)" },
            ],
            explanation: `
              <h4>이차방정식과 그 해</h4>
              <p><b>이차방정식</b>은 x² 항이 있는 방정식입니다. x²−3x+2=0, x²=4x, (x−1)²=3 모두 이차방정식입니다.
              2x=4나 x−1=0은 일차방정식입니다.</p>
              <p><b>해</b>는 식에 넣었을 때 왼쪽이 0이 되는 x의 값입니다. x=2를 넣으면 4−6+2=0이므로 2는 해입니다.</p>
              <ul>
                <li>x²−3x+2=0 → (x−1)(x−2)=0 → x=1 또는 x=2</li>
                <li>괄호가 0이 되는 값은 괄호 안 부호를 바꾼 수입니다. 식에 넣을 때는 그대로 넣습니다.</li>
              </ul>
              <p class="answer-line">정답 — 참 · x²=4x · 1, 2</p>`,
          },
          hints: [
            "해는 대입해서 확인해. 후보를 식에 넣고 왼쪽이 0이 되는지 봐.",
            "x² 항이 있는 식만 이차방정식이야. 그리고 x²−3x+2는 인수분해하면 두 괄호의 곱이 돼.",
            "하늘의 메모에 「부호를 바꿔서 넣어 봤어」라고 적혀 있어. 그게 틀린 자리야. 저울의 0 표시를 다시 봐.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── ROOM 2 · 인수분해 서가 ─────────────────────────── */
        {
          id: "s1r2", no: "03", name: "인수분해 서가", nameEn: "THE SHELF",
          topic: "인수분해를 이용한 풀이", clock: "01:15", bg: "./assets/img/room-shelf.jpg",
          enter: [
            { who: "narr", text: "(인수분해 서가. 책등에 수가 새겨진 책이 줄지어 서 있다. 가운데에 빈 칸이 두 군데 있다.)" },
            { who: "haneul", text: "해가 두 개면 책도 두 권인 거예요?" },
            { who: "minjun", text: "응. 해 하나에 책 한 권. 색인은 원래 그렇게 생겼어." },
            { who: "haneul", text: "제 카드도 두 장인데, 책도 두 권 꽂아야 하나요?" },
            { who: "minjun", text: "카드가 두 장인 건 이름이 둘인 게 아니야. 해가 둘인 식이면 책이 두 권이지." },
            { who: "haneul", text: "해가 하나뿐이면요?" },
            { who: "minjun", text: "한 권. 같은 해 두 개는 한 권으로 세니까." },
            { who: "narr", text: "(서가 밑에 책 한 권이 떨어져 있다. 등이 바닥을 향하고 있다.)" },
            { who: "haneul", text: "이건 왜 여기 있는 거예요?" },
            { who: "minjun", text: "아직은 모르겠어. 꽂을 때 다시 보자." },
            { who: "haneul", text: "…책이 떨어져 있으면, 해가 하나 없어진 건가요?" },
            { who: "minjun", text: "없어진 건지, 나누다가 놓친 건지는 풀어 봐야 알지." },
          ],
          hotspots: [
            {
              id: "spines", x: 80, y: 52, label: "책등의 두 수", icon: "▥",
              lines: [
                { who: "narr", text: "등잔 옆 책 두 권에 1하고 4가 새겨져 있다." },
                { who: "haneul", text: "저게 해인 거예요?" },
                { who: "minjun", text: "괄호가 0이 되는 값이야. (x−1)(x−4)에서 1하고 4." },
                { who: "haneul", text: "부호는 왜 바뀌는 거예요?" },
                { who: "minjun", text: "x−1=0을 풀면 x=1이야. 1을 넣으면 0이 되잖아." },
              ],
              found: "책등의 두 수 — 1과 4. 괄호를 0으로 만드는 값.",
            },
            {
              id: "gap", x: 25, y: 48, label: "빈 칸의 폭", icon: "▢",
              lines: [
                { who: "narr", text: "빈 칸이 두 군데. 하나는 두 권 폭, 다른 하나는 한 권 폭이다." },
                { who: "minjun", text: "해가 둘이면 두 권, 하나면 한 권. 칸이 그걸 알려 주고 있어." },
                { who: "haneul", text: "해가 하나도 없으면요?" },
                { who: "minjun", text: "빈 칸으로 두라고. 해가 0개인 식도 있으니까." },
              ],
              found: "빈 칸의 폭 — 두 권 폭과 한 권 폭. 해의 개수만큼 책.",
            },
            {
              id: "bookmark", x: 36, y: 68, label: "하늘의 책갈피", icon: "❖",
              lines: [
                { who: "narr", text: "가죽 책갈피에 연필 글씨가 한 줄 적혀 있다. 「해가 둘이면 두 권」." },
                { who: "haneul", text: "이거 제가 적어 둔 거예요." },
                { who: "minjun", text: "왜 적어 둔 거야?" },
                { who: "haneul", text: "…한 권만 꽂으면 제가 없어질까 봐서요." },
              ],
              found: "하늘의 책갈피 — 「해가 둘이면 두 권」.",
            },
            {
              id: "shelfDown", x: 52, y: 88, label: "서가 밑 책", icon: "▤",
              lines: [
                { who: "narr", text: "서가 밑 책 한 권. 등에 수가 새겨져 있지만 바닥 쪽이라 안 보인다." },
                { who: "haneul", text: "이거 집어 들어요?" },
                { who: "minjun", text: "지금은 놔둬. 꽂을 책이 모자랄 때 다시 보자." },
              ],
              found: "서가 밑 책 — 수가 바닥을 향해 있다. 아직 읽히지 않는다.",
            },
            {
              id: "bracket", x: 18, y: 30, label: "괄호 활자", icon: "▧",
              lines: [
                { who: "narr", text: "활자로 (x−1)(x−4)가 짜여 있다. 괄호 두 개다." },
                { who: "haneul", text: "괄호가 두 개면 해도 두 개인 거예요?" },
                { who: "minjun", text: "괄호마다 0이 되는 값이 하나씩. 그래서 둘이야." },
              ],
              found: "괄호 활자 — (x−1)(x−4). 괄호마다 해가 하나.",
            },
          ],
          gate: {
            clues: ["spines", "gap", "bookmark"],
            nudge: [
              { who: "minjun", text: "책등의 두 수, 빈 칸의 폭, 하늘의 책갈피. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "서가에 두 권 꽂기", sub: "TWO BOOKS", icon: "▥",
            lead: "해의 개수만큼 책을 꽂습니다. 괄호를 0으로 만드는 수를 골라 서가에 넣으세요. 해만큼 꽂지 못하면 서가에 빈 칸이 남고, 그 빈 칸은 마감 종에 색인 맨 앞장으로 옮겨집니다.",
            steps: [
              {
                type: "bookshelf",
                formula: "(x−1)(x−4)=0",
                prompt: "이 식의 해를 책 두 권으로 꽂으세요.",
                slots: 2,
                answers: ["1", "4"],
                books: [{ v: "1" }, { v: "−1" }, { v: "4" }, { v: "−4" }],
                traps: [
                  { v: "−1", who: "minjun", text: "괄호가 0이 되는 값은 부호를 바꾼 1, 4야. −1은 (x−1)을 −2로 만들 뿐, 식은 10이야." },
                  { v: "−4", who: "minjun", text: "−4는 (x−4)를 −8로 만들 뿐이고, 식 전체는 40이야. 식 전체가 0이 되는 값이 해라고." },
                ],
                wrong: { who: "minjun", text: "그 수는 괄호를 0으로 만들지 않아. 다시 넣어 봐." },
              },
              {
                type: "bookshelf",
                formula: "x²−5x+6=0",
                prompt: "인수분해해서 두 해를 꽂으세요.",
                slots: 2,
                answers: ["2", "3"],
                books: [{ v: "2" }, { v: "3" }, { v: "−2" }, { v: "−3" }],
                traps: [
                  { v: "−2", who: "minjun", text: "곱 6, 합 5인 두 수는 2하고 3. (x−2)(x−3)=0이야." },
                  { v: "−3", who: "minjun", text: "곱 6, 합 5인 두 수는 2하고 3. 부호를 바꿔 넣지 말고." },
                ],
                wrong: { who: "minjun", text: "곱해서 6, 더해서 5가 되는 두 수를 찾으라고." },
              },
              {
                type: "bookshelf",
                formula: "x²=3x",
                prompt: "이 식의 해를 모두 꽂으세요. 서가 밑에 떨어진 책도 확인하세요.",
                slots: 2,
                answers: ["0", "3"],
                books: [{ v: "3" }, { v: "5" }],
                fallen: { v: "0", label: "서가 밑에 떨어진 책" },
                missing: { who: "haneul", text: "x로 나누면 0이라는 해가 사라져요. x(x−3)=0 꼴로 풀어야 해요." },
                traps: [
                  { v: "5", who: "minjun", text: "5는 괄호를 0으로 만들지 않아. 서가 밑 책에 적힌 수를 봐." },
                ],
                wrong: { who: "minjun", text: "양변을 x로 나누기 전에 x(x−3)=0으로 묶어 봐." },
              },
              {
                type: "bookshelf",
                formula: "x²+4x+4=0",
                prompt: "이 식의 해를 꽂으세요. 칸이 하나뿐인 서가입니다.",
                slots: 1,
                answers: ["−2"],
                books: [{ v: "−2", label: "−2" }, { v: "2", label: "2" }, { v: "±2", label: "±2" }],
                traps: [
                  { v: "±2", who: "minjun", text: "(x+2)²=0이니 해는 −2 하나야. 같은 해 두 개는 중근 하나로 세고." },
                  { v: "2", who: "minjun", text: "(x+2)²에 2를 넣으면 16이야. 0이 되는 값은 −2고." },
                ],
                wrong: { who: "minjun", text: "(x+2)²=0 꼴이야. 괄호가 0이 되는 값은 하나뿐이야." },
              },
            ],
            wrong: { who: "minjun", text: "인수분해해서 괄호마다 0이 되는 값을 찾아." },
            solveLines: [
              { who: "minjun", text: "1하고 4, 2하고 3, 0하고 3, 그리고 −2 하나." },
              { who: "haneul", text: "0은 나눠서 사라지는 거였네요." },
              { who: "minjun", text: "응. x로 나누면 0이 사라져. 그래서 인수분해로 푸는 거야." },
              { who: "narr", text: "(책이 네 번 꽂힌다. 마지막 한 권은 한 칸짜리 서가에 혼자 들어간다. 중근이다.)" },
              { who: "narr", text: "(서가 안쪽 문이 열린다. 아래층에서 젖은 흙 냄새하고 물소리가 올라온다.)" },
            ],
            explanation: `
              <h4>인수분해를 이용한 풀이</h4>
              <p>(x−a)(x−b)=0이면 <b>x=a 또는 x=b</b>입니다. 두 수의 곱이 0이면 둘 중 하나는 0이기 때문입니다.</p>
              <ul>
                <li>(x−1)(x−4)=0 → x=1 또는 x=4</li>
                <li>x²−5x+6=0 → (x−2)(x−3)=0 → x=2 또는 x=3</li>
                <li>x²=3x → x²−3x=0 → x(x−3)=0 → x=0 또는 x=3. <b>양변을 x로 나누면 0이라는 해가 사라집니다.</b></li>
                <li>x²+4x+4=0 → (x+2)²=0 → x=−2 (중근). 같은 해 두 개는 하나로 셉니다.</li>
              </ul>
              <p class="answer-line">정답 — 1, 4 · 2, 3 · 0, 3 · −2(중근)</p>`,
          },
          hints: [
            "서가에 책이 두 권 들어갈 칸도, 한 권만 들어갈 칸도 있어. 해의 개수만큼 책이야.",
            "식을 인수분해해서 괄호마다 0이 되는 값을 찾아. 괄호 안 부호를 바꾼 수가 해야.",
            "3번 문제에서 나눈 x가 어디로 갔는지 봐. 서가 밑에 책 한 권이 떨어져 있어.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── ROOM 3 · 제곱근 우물 ─────────────────────────── */
        {
          id: "s1r3", no: "04", name: "제곱근 우물", nameEn: "THE WELL",
          topic: "제곱근을 이용한 풀이", clock: "02:20", bg: "./assets/img/room-well.jpg",
          enter: [
            { who: "narr", text: "(서고 안쪽 우물. 두레박 두 개가 나란히 매달려 있다. 무게는 같아 보인다.)" },
            { who: "minjun", text: "제곱을 벗기면 값이 둘씩 나올 때가 있어." },
            { who: "haneul", text: "제곱을 하면 하나인 거 아니에요?" },
            { who: "minjun", text: "(−3)²도 9고 3²도 9잖아. 그래서 두레박이 두 개야." },
            { who: "haneul", text: "하나만 올려 보면요?" },
            { who: "minjun", text: "반쪽만 올라와. 물은 안 나오지." },
            { who: "narr", text: "(손잡이에 ±가 새겨져 있다. 우물 안쪽엔 눈금이 있다.)" },
            { who: "haneul", text: "그러면 두 개를 다 올려야 하는 거네요." },
            { who: "minjun", text: "둘 다 해야 해. 하나를 버리면 반쪽짜리 답이야." },
            { who: "haneul", text: "…제 카드 두 장도 둘 다 올려야 하는 걸까요?" },
            { who: "minjun", text: "그건 아직 모르지. 마지막 색인 금고에서 확인해." },
          ],
          hotspots: [
            {
              id: "buckets", x: 69, y: 45, label: "두레박 두 개", icon: "◍",
              lines: [
                { who: "narr", text: "두레박 두 개. 줄 길이도 같고 무게도 같다." },
                { who: "haneul", text: "왜 두 개나 있는 거예요?" },
                { who: "minjun", text: "제곱해서 같은 값이 되는 수가 둘일 때가 있거든. +도 있고 −도 있고." },
                { who: "haneul", text: "…그럼 둘 다 이름인 거예요?" },
                { who: "minjun", text: "둘 다 해지. 제곱해서 같은 값이 되는 수는 둘 다 해야." },
              ],
              found: "두레박 두 개 — 무게가 같다. 제곱해서 같은 값이 되는 수가 둘일 때가 있다.",
            },
            {
              id: "crank", x: 50, y: 26, label: "손잡이의 ±", icon: "±",
              lines: [
                { who: "narr", text: "손잡이에 ±가 새겨져 있다. 한 번 돌리면 두레박이 같이 움직인다." },
                { who: "minjun", text: "±는 두 값을 한꺼번에 적는 기호야." },
                { who: "haneul", text: "하나를 고르라는 표시가 아니고요?" },
                { who: "minjun", text: "그게 아니야. 둘 다라는 뜻이야." },
              ],
              found: "손잡이의 ± — 하나를 고르는 것이 아니라 둘 다라는 표시.",
            },
            {
              id: "gauge", x: 50, y: 66, label: "우물 안쪽 눈금", icon: "▤",
              lines: [
                { who: "narr", text: "우물 안쪽에 눈금이 있다. 0에서 위로도, 아래로도 같은 간격." },
                { who: "haneul", text: "위쪽이 +, 아래쪽이 −인 거예요?" },
                { who: "minjun", text: "응. 똑같은 거리만큼 올라가고 내려가. 그래서 두레박이 두 개야." },
              ],
              found: "우물 안쪽 눈금 — 0에서 위아래로 같은 거리. ±의 두 값.",
            },
            {
              id: "rope", x: 66, y: 33, label: "두레박 줄", icon: "▧",
              lines: [
                { who: "narr", text: "두레박마다 줄이 하나씩 팽팽하게 걸려 있다." },
                { who: "minjun", text: "한 줄만 당기면 반쪽이야. 두 줄을 다 당겨야 두레박이 같이 올라와." },
                { who: "haneul", text: "하나만 올리면 다른 하나는 바닥에 남아요. 둘 다 올려야 하는 거네요." },
              ],
              found: "두레박 줄 — 하나만 올리면 반쪽. 둘 다 올려야 한다.",
            },
            {
              id: "lantern", x: 20, y: 32, label: "우물 등잔", icon: "◍",
              lines: [
                { who: "narr", text: "기름 등잔이 걸려 있다. 물 위에서 빛이 흔들린다." },
                { who: "haneul", text: "물에 비친 값도 해인 거예요?" },
                { who: "minjun", text: "비친 건 그림자야. 해는 눈금으로 읽어야지." },
              ],
              found: "우물 등잔 — 물에 비친 것은 그림자. 해는 눈금으로 읽는다.",
            },
          ],
          gate: {
            clues: ["buckets", "crank", "gauge"],
            nudge: [
              { who: "minjun", text: "두레박 두 개, 손잡이의 ±, 우물 안쪽 눈금. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "두레박", sub: "THE BUCKETS", icon: "±",
            lead: "제곱을 벗기면 두레박이 둘입니다. 두 값을 모두 올려야 물이 나옵니다. 하나만 올리면 반쪽만 올라와서, 하늘은 자기 이름의 절반만 갖게 됩니다.",
            steps: [
              {
                type: "well",
                formula: "x²=5",
                prompt: "이 식의 해를 두레박 두 개에 담으세요.",
                answers: ["√5", "−√5"],
                half: { who: "minjun", text: "하나만 올리면 반쪽이야. 두레박이 두 개니까." },
                wrong: { who: "minjun", text: "제곱해서 5가 되는 수는 하나가 아니야. ±를 붙여 보라고." },
              },
              {
                type: "well",
                formula: "(x−1)²=3",
                prompt: "괄호를 한 덩어리로 보고 두 값을 담으세요.",
                answers: ["1+√3", "1−√3"],
                half: { who: "minjun", text: "x−1이 ±√3이잖아. 1을 더한 값이 두 개 나와야 하는 거야." },
                wrong: { who: "minjun", text: "x−1=±√3에서 1을 더하라고. 빼면 안 돼." },
              },
              {
                type: "well",
                formula: "x²+2x=8",
                prompt: "완전제곱식으로 만들어 두 값을 담으세요.",
                answers: ["2", "−4"],
                traps: [
                  { v: "4, −2", who: "minjun", text: "x+1=±3에서 1을 더하면 4하고 −2가 나와. 1을 빼야 2하고 −4고." },
                ],
                half: { who: "minjun", text: "두 값이 나와야 해. 양수 하나, 음수 하나." },
                wrong: { who: "minjun", text: "양변에 1을 더해서 (x+1)²=9 꼴로 만들어 봐." },
              },
            ],
            wrong: { who: "minjun", text: "제곱을 벗길 때 ±를 붙여. 두 값을 다 적으라고." },
            solveLines: [
              { who: "minjun", text: "±√5, 1±√3, 그리고 2하고 −4." },
              { who: "haneul", text: "두 개를 다 올리니까 물이 나오네요." },
              { who: "minjun", text: "맞아. 두레박 두 개를 다 올려야 물이 나와." },
              { who: "narr", text: "(두레박 두 개가 나란히 올라온다. 물이 넘쳐흐른다.)" },
              { who: "narr", text: "(우물 옆 계단이 드러난다. 위층 활자대에서 활자가 부딪히는 소리가 들린다.)" },
            ],
            explanation: `
              <h4>제곱근을 이용한 풀이</h4>
              <p>x²=k (k≥0)이면 <b>x=±√k</b>입니다. 제곱해서 k가 되는 수는 양수와 음수 두 개이기 때문입니다.</p>
              <ul>
                <li>x²=5 → x=±√5</li>
                <li>(x−1)²=3 → x−1=±√3 → x=1±√3</li>
                <li>x²+2x=8 → 양변에 1을 더해 (x+1)²=9 → x+1=±3 → x=2 또는 x=−4</li>
              </ul>
              <p>완전제곱식으로 만들 때는 <b>x의 계수의 절반을 제곱</b>해서 양변에 더합니다. 2x라면 1²=1입니다.</p>
              <p class="answer-line">정답 — ±√5 · 1±√3 · 2, −4</p>`,
          },
          hints: [
            "우물 손잡이에 ±가 새겨져 있어. 왜 두 개인지 생각해 봐.",
            "제곱 안에 있는 것을 먼저 한 덩어리로 봐. 그 덩어리가 ±가 돼.",
            "3번은 완전제곱식으로 만들어야 해. 양변에 무엇을 더하면 왼쪽이 정사각형이 될지 눈금을 봐.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── ROOM 4 · 근의 공식 활자대 ─────────────────────────── */
        {
          id: "s1r4", no: "05", name: "근의 공식 활자대", nameEn: "THE TYPE CASE",
          topic: "근의 공식 · 분모 2a", clock: "03:25", bg: "./assets/img/room-type.jpg",
          enter: [
            { who: "narr", text: "(활자대. 벽을 따라 활자함이 늘어서 있고, 조판된 공식이 걸려 있다.)" },
            { who: "minjun", text: "근의 공식이야. 분모에 2a가 있고." },
            { who: "haneul", text: "왜 2a인 거예요?" },
            { who: "minjun", text: "a가 x²의 계수야. a=1이면 2a는 2고." },
            { who: "haneul", text: "활자대에 2가 없는데요." },
            { who: "minjun", text: "맞아. a 옆의 2가 빠져 있잖아. 그래서 지금 걸린 공식이 반쪽이야." },
            { who: "narr", text: "(활자면 위에 거꾸로 선 2가 하나 놓여 있다. 분모의 a 옆자리가 비어 있다.)" },
            { who: "haneul", text: "저 2를 끼우면 되는 거예요?" },
            { who: "minjun", text: "넣고 나눠. 분모를 빠뜨리면 답이 두 배가 돼." },
          ],
          hotspots: [
            {
              id: "denomSlot", x: 50, y: 52, label: "분모 칸의 빈 홈", icon: "▢",
              lines: [
                { who: "narr", text: "조판된 공식의 분모. a 옆이 비어 있다. 2 하나 폭의 홈이다." },
                { who: "minjun", text: "여기가 2a 자리야. a는 있는데 2가 빠졌어. a=1이면 2고." },
                { who: "haneul", text: "지금은 a만 있는 셈인 거죠?" },
                { who: "minjun", text: "그래. 이 식들은 a=1이라 분모가 1인 셈이야. 답이 두 배로 나오고." },
              ],
              found: "분모의 빈 홈 — a 옆의 2가 빠져 있다. a=1이면 2a=2.",
            },
            {
              id: "roofStrip", x: 68, y: 44, label: "근호 띠", icon: "⌒",
              lines: [
                { who: "narr", text: "근호 윗줄이 b²−4ac 전체를 덮고 있다." },
                { who: "haneul", text: "어디까지 덮고 있는 거예요?" },
                { who: "minjun", text: "b²−4ac 전부야. 4ac만 덮으면 값이 달라져." },
              ],
              found: "근호 띠 — b²−4ac 전체를 덮는다.",
            },
            {
              id: "flippedTwo", x: 33, y: 50, label: "거꾸로 선 2", icon: "Ƨ",
              lines: [
                { who: "narr", text: "활자면의 2는 거꾸로 서 있다. 인쇄하면 제대로 서고." },
                { who: "haneul", text: "거꾸로 서 있어도 2는 2네요." },
                { who: "minjun", text: "활자면은 원래 거꾸로야. 여름이는 이걸 뒤집지 않고 바로 읽지." },
                { who: "haneul", text: "…여름이가요?" },
                { who: "minjun", text: "교정대에서 이 줄을 거꾸로 읽어 준 애야. 나는 종이를 돌려야 읽히지." },
              ],
              found: "거꾸로 선 2 — 분모 자리로 가야 하는 활자. 민준은 종이를 돌려 읽는다.",
            },
            {
              id: "typeCase", x: 20, y: 66, label: "활자함", icon: "▦",
              lines: [
                { who: "narr", text: "활자함 칸마다 낱자가 하나씩. 2, 4, a, √가 있다." },
                { who: "haneul", text: "활자를 골라서 공식에 끼우는 거죠?" },
                { who: "minjun", text: "응. 자리를 틀리면 거울 글자가 찍힌다고." },
              ],
              found: "활자함 — 낱자 2, 4, a, √. 자리에 맞게 끼운다.",
            },
            {
              id: "proof", x: 77, y: 70, label: "조판 견본", icon: "▤",
              lines: [
                { who: "narr", text: "견본 한 장. x=(−b±√(b²−4ac))/2a가 찍혀 있다. 분모의 2만 흐릿하다." },
                { who: "haneul", text: "나머지는 다 맞는 것 같은데요." },
                { who: "minjun", text: "2가 빠지면 분모가 a만 남아. 전부 틀린 공식이 돼. 지금 걸린 것처럼." },
              ],
              found: "조판 견본 — 공식은 맞지만 분모의 2가 흐리다.",
            },
          ],
          gate: {
            clues: ["denomSlot", "roofStrip", "flippedTwo"],
            nudge: [
              { who: "minjun", text: "분모 칸의 빈 홈, 근호 띠, 거꾸로 선 2. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "분모 활자", sub: "THE DENOMINATOR", icon: "⌒",
            lead: "근의 공식으로 풉니다. 분모 2a를 빠뜨리지 마세요. 분모를 빠뜨리면 답이 두 배가 되고, 그 이름은 색인에 두 번 찍힙니다.",
            steps: [
              {
                type: "roots",
                formula: "x²−4x+1=0",
                prompt: "근의 공식으로 두 해를 구하세요.",
                label: "두 해",
                answers: ["2+√3", "2−√3"],
                traps: [
                  { v: "4±2√3", who: "haneul", text: "4±2√3은 분모 2로 나누기 전 값이에요. 분모로 나누고 약분해야 해요." },
                ],
                wrong: { who: "minjun", text: "√12=2√3이야. 분모 2로 나눠서 끝내라고." },
              },
              {
                type: "roots",
                formula: "x²+3x+1=0",
                prompt: "분모를 넣어 두 해를 구하세요.",
                label: "두 해",
                answers: ["(−3+√5)/2", "(−3−√5)/2"],
                traps: [
                  { v: "−3±√5", who: "haneul", text: "분모 2a=2를 꼭 써야 해요. 활자대에 2 활자가 빠졌어요." },
                ],
                wrong: { who: "minjun", text: "a=1, b=3, c=1이야. 분모 2a를 넣어 봐." },
              },
              {
                type: "roots",
                formula: "x²−2x−2=0",
                prompt: "부호를 확인하며 두 해를 구하세요.",
                label: "두 해",
                answers: ["1+√3", "1−√3"],
                traps: [
                  { v: "2±√3", who: "minjun", text: "b=−2라서 −b=2야. 분모 2로 나누면 1±√3." },
                ],
                wrong: { who: "minjun", text: "b가 음수잖아. −b가 몇인지 다시 보라고." },
              },
            ],
            wrong: { who: "minjun", text: "공식에 a, b, c를 대입하고, 분모까지 계산해." },
            solveLines: [
              { who: "minjun", text: "답은 2±√3, (−3±√5)/2, 1±√3." },
              { who: "haneul", text: "분모 2로 나누니까 답이 반이 되었어요." },
              { who: "minjun", text: "그게 분모야. 빠뜨리면 두 배가 되고." },
              { who: "narr", text: "(거꾸로 선 2가 a 옆 홈으로 들어간다. 분모가 2a로 바로 섰다.)" },
              { who: "narr", text: "(활자대 뒤 철문이 열린다. 안쪽으로 색인 금고가 보인다.)" },
            ],
            explanation: `
              <h4>근의 공식</h4>
              <p>ax²+bx+c=0 (a≠0)의 해는 <b>x = (−b ± √(b²−4ac)) / 2a</b>입니다.</p>
              <ul>
                <li>x²−4x+1=0: a=1, b=−4, c=1 → (4±√12)/2 = (4±2√3)/2 = <b>2±√3</b></li>
                <li>x²+3x+1=0: (−3±√5)/2</li>
                <li>x²−2x−2=0: (2±√12)/2 = (2±2√3)/2 = <b>1±√3</b></li>
              </ul>
              <p>분모 2a를 빠뜨리면 답이 두 배가 됩니다. √12는 2√3으로 고쳐서 약분합니다.</p>
              <p class="answer-line">정답 — 2±√3 · (−3±√5)/2 · 1±√3</p>`,
          },
          hints: [
            "활자대 분모 칸에 빈 홈이 있어. 무엇이 빠졌는지 봐.",
            "근의 공식에서 a는 x²의 계수야. a=1이면 분모는?",
            "활자면에 거꾸로 선 2가 있어. 그게 분모 자리로 가야 해. 분모 2로 나누면 답이 반이 돼.",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── ROOM 5 · 색인 금고 ─────────────────────────── */
        {
          id: "s1r5", no: "06", name: "색인 금고", nameEn: "THE INDEX SAFE",
          topic: "근의 개수 · 판별식", clock: "04:20", bg: "./assets/img/room-vault.jpg",
          enter: [
            { who: "narr", text: "(색인 금고. 철제 문이 반쯤 열려 있고, 안에 색인 카드가 층층이 쌓여 있다. 안쪽 카드함에는 다이얼이 달려 있다.)" },
            { who: "minjun", text: "근의 개수는 판별식으로 정해지지." },
            { who: "haneul", text: "해가 없는 것도 답인 거예요?" },
            { who: "minjun", text: "0개도 근의 개수야. 없는 게 아니라 0개라고 세는 거지." },
            { who: "narr", text: "(금고 옆 책상 위에 하얀 카드 한 장. 이름도 수(해)도 없다. 민준의 어머니 카드다.)" },
            { who: "haneul", text: "…그럼 아저씨 어머니 카드도 0개인 거예요?" },
            { who: "minjun", text: "어머니 이름은 정서연이야. 5년 전 그날까지 이 학교 기록실 사서였어." },
            { who: "minjun", text: "(잠깐 말을 멈추고) 그 카드는 나중에 이야기하자. 지금은 근의 개수부터 세자." },
            { who: "narr", text: "(금고 옆 판별판엔 칸이 세 개 있다. 2·1·0.)" },
            { who: "haneul", text: "세 칸은 뭐예요?" },
            { who: "minjun", text: "근의 개수지. 둘, 하나, 없음." },
          ],
          hotspots: [
            {
              id: "panel", x: 68, y: 53, label: "판별판", icon: "▦",
              lines: [
                { who: "narr", text: "판별판에 세 칸이 있다. 2·1·0이 새겨져 있다." },
                { who: "haneul", text: "2는 해가 둘, 1은 하나, 0은 없음인 거죠?" },
                { who: "minjun", text: "응. 판별식 D=b²−4ac의 부호가 그걸 결정해." },
                { who: "haneul", text: "D가 0이면 해가 없어지는 건가요?" },
                { who: "minjun", text: "아니. 0이면 하나야. 없어지는 게 아니고." },
              ],
              found: "판별판 — 세 칸 2·1·0. D의 부호가 근의 개수를 정한다.",
            },
            {
              id: "blankCard", x: 24, y: 62, label: "어머니의 빈 카드", icon: "▭",
              lines: [
                { who: "narr", text: "책상 위 하얀 카드 한 장. 이름도 수(해)도 없다. 민준의 어머니 카드다." },
                { who: "haneul", text: "이건 해가 없는 건가요?" },
                { who: "minjun", text: "어머니 이름은 정서연이야. 5년 전 그날까지 기록실 사서였지." },
                { who: "minjun", text: "이 카드는 해가 없는 것과 달라. …그건 나중에 이야기하자." },
                { who: "haneul", text: "…빈 칸이랑 없는 건 다른 거네요." },
                { who: "minjun", text: "빈 칸은 아직 안 쓴 자리야. 지금은 이 카드를 건드리지 않아." },
              ],
              found: "어머니의 빈 카드 — 이름은 정서연. 이름도 수(해)도 없다. 아직 아무것도 적히지 않았다.",
            },
            {
              id: "calcMemo", x: 30, y: 40, label: "하늘의 계산 메모", icon: "▤",
              lines: [
                { who: "narr", text: "메모에는 「중근이면 해가 없는 거 아닌가」라고 적혀 있다." },
                { who: "haneul", text: "중근이면 같은 해가 두 번 나오는 거잖아요." },
                { who: "minjun", text: "같은 해 두 개는 하나로 셈해. 그래서 중근은 해가 하나야." },
                { who: "haneul", text: "…없는 게 아니라 하나였군요." },
              ],
              found: "하늘의 계산 메모 — 「중근이면 해가 없는 거 아닌가」. 그게 틀린 자리.",
            },
            {
              id: "dial", x: 57, y: 53, label: "금고 다이얼", icon: "◉",
              lines: [
                { who: "narr", text: "안쪽 카드함에 다이얼이 있다. 0부터 9까지, 한 자리만 돌릴 수 있다." },
                { who: "minjun", text: "색인 번호를 넣어. 근의 개수가 아니라 중근을 만드는 k 값이야." },
                { who: "haneul", text: "한 자리네요. 두 자리는 못 넣어요." },
              ],
              found: "금고 다이얼 — 한 자리. 중근을 만드는 k 값을 넣는다.",
            },
            {
              id: "scratch", x: 50, y: 30, label: "긁힌 자국", icon: "▪",
              lines: [
                { who: "narr", text: "카드함 문에 뾰족한 걸로 그은 자국이 있다. 아직 흐릿하다." },
                { who: "haneul", text: "숫자 같아 보여요." },
                { who: "minjun", text: "판별판 계산이 맞아야 비로소 읽힐 거야. 지금은 흐릿해." },
              ],
              linesAfter: [
                { who: "narr", text: "카드함 문의 긁힌 자국이 이제 읽힌다. 숫자 1." },
                { who: "haneul", text: "1이요." },
                { who: "minjun", text: "중근을 만드는 k 값이야. 검산이 맞았다는 뜻이지." },
              ],
              found: "긁힌 자국 — 카드함 문. 계산이 맞기 전에는 읽히지 않는다.",
            },
          ],
          gate: {
            clues: ["panel", "blankCard", "calcMemo"],
            nudge: [
              { who: "minjun", text: "판별판, 어머니의 빈 카드, 하늘의 메모. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "색인 금고", sub: "THE SAFE", icon: "◉",
            lead: "판별식으로 근의 개수를 세고, 중근을 만드는 값을 금고에 넣습니다. 판별식으로 세지 않으면 해가 없는 이름은 버려지고, 색인 번호 1 칸이 열리지 않습니다.",
            steps: [
              {
                type: "count",
                formula: "x²−6x+9=0",
                prompt: "이 방정식의 근의 개수를 구하세요.",
                label: "근의 개수",
                answer: 1,
                traps: [
                  { v: 0, who: "minjun", text: "D=36−36=0이면 중근 하나야. 해가 없는 게 아니고." },
                  { v: 2, who: "minjun", text: "중근은 같은 해 두 개를 하나로 셈해. 그래서 한 개야." },
                ],
                wrong: { who: "minjun", text: "D=b²−4ac를 구해서 0과 비교해 보라고." },
              },
              {
                type: "count",
                formula: "x²−2x+5=0",
                prompt: "이 방정식의 근의 개수를 구하세요.",
                label: "근의 개수",
                answer: 0,
                traps: [
                  { v: 2, who: "minjun", text: "D=4−20=−16이야. 0보다 작으면 실수 해가 없지." },
                  { v: 1, who: "minjun", text: "D가 0보다 작으면 해가 없어. 하나가 아니고." },
                ],
                wrong: { who: "minjun", text: "D의 부호부터 봐. 0보다 작으면 실수 해가 없어." },
              },
              {
                type: "count",
                formula: "x²−2x+k=0",
                prompt: "이 방정식이 중근을 가질 때, k의 값은?",
                label: "k의 값",
                answer: 1,
                traps: [
                  { v: 2, who: "minjun", text: "k=2면 D=4−8=−4야. 중근이 아니지." },
                  { v: 0, who: "minjun", text: "k=0이면 D=4라서 근이 둘이야." },
                ],
                wrong: { who: "minjun", text: "중근이면 D=0이야. 4−4k=0을 풀면 돼." },
              },
              {
                type: "dial",
                prompt: "색인 번호 — 중근을 만드는 k 값",
                digits: 1,
                answer: 1,
                traps: [
                  { v: 0, who: "minjun", text: "금고는 k를 받아. 근의 개수가 아니라 중근을 만드는 값이지." },
                ],
                wrong: { who: "minjun", text: "방금 구한 k를 넣으라고." },
              },
            ],
            wrong: { who: "minjun", text: "판별식을 먼저 계산하라고. D의 부호가 근의 개수를 정하니까." },
            solveLines: [
              { who: "minjun", text: "1개, 0개, 그리고 k=1이야." },
              { who: "haneul", text: "해가 없는 식도 있군요." },
              { who: "minjun", text: "그래. 0개도 근의 개수야. 어머니 카드는… 그건 나중에 이야기하자." },
              { who: "narr", text: "(다이얼이 1에서 멈춘다. 카드함이 열리고, 안에 색인 번호 1이 찍힌 카드가 있다.)" },
              { who: "narr", text: "(민준이 색인 번호 1 카드와 어머니의 빈 카드를 챙겨 맨 앞장으로 간다. 하늘이 이름 카드 두 장을 들고 뒤따른다.)" },
            ],
            explanation: `
              <h4>근의 개수와 판별식</h4>
              <p>이차방정식 ax²+bx+c=0의 근의 개수는 <b>D=b²−4ac</b>의 부호로 정해집니다.</p>
              <ul>
                <li>D&gt;0 → 서로 다른 두 근 (2개)</li>
                <li>D=0 → 중근 (1개). 같은 해 두 개를 하나로 셉니다.</li>
                <li>D&lt;0 → 실수 근이 없음 (0개)</li>
              </ul>
              <ul>
                <li>x²−6x+9=0: D=36−36=0 → 1개</li>
                <li>x²−2x+5=0: D=4−20=−16 → 0개</li>
                <li>x²−2x+k=0이 중근: D=4−4k=0 → k=1</li>
              </ul>
              <p>해가 0개인 것도 정상입니다. 0개라는 것도 근의 개수입니다.</p>
              <p class="answer-line">정답 — 1개 · 0개 · k=1 · 색인 번호 1</p>`,
          },
          hints: [
            "판별판에 세 칸이 있어. 2·1·0은 무엇을 세는 칸일까?",
            "D=b²−4ac를 계산해. 0보다 크면 둘, 0이면 하나, 작으면 없어.",
            "금고 다이얼을 다시 봐. 색인 번호는 근의 개수가 아니라 중근을 만드는 k 값이야.",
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
          { bg: "./assets/img/ending-normal-1.jpg", caption: "칸이 하나 모자라. 그래도 카드 두 장은 여기 있다." },
          { bg: "./assets/img/ending-normal-2.jpg", caption: "이름은 같은데 필체가 다르다. 둘 다 제 이름이에요." },
        ],
        letterTitle: "취소선이 그어진 줄",
        letter: [
          "민준은 하늘의 이름 카드 두 장 중 하나를 지운다.",
          "이름 하나에는 해가 하나뿐이기 때문이다.",
          "",
          "— 찍힌 줄. 빨간 펜으로 취소선이 그어져 있다.",
        ],
        note: "기록 속 시각 04:50. 민준이 빨간 펜으로 찍힌 줄에 취소선을 그었다. 취소선은 지운 것이 아니라 덮은 것이다. 고친 줄은 아직 없다. 색인 번호 1의 칸은 열렸지만, 하늘의 카드 두 장은 아직 꽂히지 않았다. 교정지 뒷면에는 유담의 활자 계산이 남아 있다. 그 계산의 화살표 하나가 어긋나 있다.",
        outro: "기록 속 시각 04:50. 마감 종까지 십 분. 민준이 빨간 펜으로 찍힌 줄에 취소선을 긋자, 색인 번호 1의 칸이 열렸다. 이차방정식의 근은 0개, 1개, 2개다. 셋 다 근의 개수로 셀 수 있다. 그러나 취소선은 시간을 번 것뿐, 그 줄은 아직 남의 활자다. 교정지 뒷면의 활자 계산은 아직 읽히지 않았다. 어머니의 빈 카드 뒤에서 떨어진 해도 조각의 1이, 다음 기록의 1번 도면을 가리킨다.",
      },
      recap: [
        { title: "이차방정식", body: "x² 항이 있는 방정식. 2x=4나 x−1=0은 일차방정식이다." },
        { title: "해의 확인", body: "해는 대입해서 왼쪽이 0이 되는 값. 눈으로 고르지 않는다." },
        { title: "인수분해", body: "(x−a)(x−b)=0 → x=a 또는 x=b. 괄호마다 0이 되는 값." },
        { title: "나누면 잃는다", body: "x²=3x에서 양변을 x로 나누면 x=0이라는 해가 사라진다. x(x−3)=0." },
        { title: "제곱근 풀이", body: "x²=k → x=±√k. (x−p)²=q → x=p±√q." },
        { title: "근의 공식", body: "x=(−b±√(b²−4ac))/2a. 분모 2a를 빠뜨리지 않는다." },
        { title: "근의 개수", body: "D>0이면 2개, D=0이면 1개(중근), D<0이면 0개." },
      ],
    },

    /* ═══════════════════════════════ 2단계 ═══════════════════════════════ */
    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 재검토 페이지",
      shortName: "재검토 페이지",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 재검토 페이지 03:10", name: "사라진 책", topic: "교정지 뒷면 · 유담의 계산" },
      finale: { kicker: "TRUE · 기록 시각 05:00", name: "색인 맨 앞장", topic: "두 장 · 내가 쓴 마지막 줄" },
      rooms: [
        /* ─────────────────────────── 2-A · 사라진 책 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "사라진 책", nameEn: "THE LOST BOOK",
          topic: "x로 나눈 자리 · 0", clock: "03:10", bg: "./assets/img/room-shelf.jpg",
          enter: [
            { who: "narr", text: "(교정지를 뒤집는다. 마감 종까지 남은 시간이 다시 60분이 되었다. 이번엔 처음부터 다시 읽는다.)" },
            { who: "narr", text: "(모래시계가 60:00으로 돌아앉았다. 기록 속 시각은 03:10. 교정지 뒷면이 앞면이 된다.)" },
            { who: "minjun", text: "재검토 페이지야. 아까 받아들인 걸 뒤집어서 처음부터 다시 읽는 거야." },
            { who: "minjun", text: "취소선은 그어 뒀다. 고친 줄은 아직 없어." },
            { who: "narr", text: "(교정지 뒷면에 유담의 활자 계산이 찍혀 있다. 화살표가 네 개, 끝에 한 줄.)" },
            { who: "minjun", text: "「첫째, x로 나누면 해가 하나로 준다. 둘째, 해가 둘은 답이 정해지지 않는다.」" },
            { who: "minjun", text: "「셋째, 분모는 빼고 적는다. 넷째, 근의 개수는 눈으로 센다.」 …끝에 「하나를 지운다」." },
            { who: "haneul", text: "…둘째가 좀 이상한데요. 해가 둘이면 답이 정해지지 않는다고요?" },
            { who: "minjun", text: "유담의 계산이야. 문예부 편집장이 한 해 동안 여덟 장을 교정하고 내린 결론." },
            { who: "minjun", text: "해가 둘이면 정말 답이 안 정해지는 걸까? 첫째 화살표부터 다시 따라가 보자." },
            { who: "narr", text: "(서가 밑에 책 한 권이 떨어져 있다. 이번엔 책등이 보인다.)" },
            { who: "haneul", text: "이 책은 왜 자꾸 여기 있는 거예요?" },
            { who: "minjun", text: "유담이 x로 나누면서 놓친 거야. 0이라는 해지." },
          ],
          hotspots: [
            {
              id: "ledgerBack", x: 18, y: 30, label: "교정지 뒷면", icon: "▤",
              lines: [
                { who: "narr", text: "교정지 뒷면에 유담의 계산이 활자로 찍혀 있다. 화살표가 네 개, 끝에 한 줄." },
                { who: "minjun", text: "첫째는 x로 나누기, 둘째는 「해가 둘은 답이 정해지지 않는다」." },
                { who: "minjun", text: "셋째는 분모 빼기, 넷째는 눈으로 세기. 끝에 「하나를 지운다」." },
                { who: "haneul", text: "여기 적힌 대로면 마지막에 하나를 지우게 되는데요." },
                { who: "minjun", text: "그 전에 먼저 봐야 할 게 있어. 해가 둘인 건 정말 안 정해진 걸까?" },
              ],
              found: "교정지 뒷면 — 유담의 화살표 네 개. 둘째가 「해 둘 → 답이 정해지지 않는다」.",
            },
            {
              id: "fallenBook", x: 52, y: 88, label: "떨어진 책", icon: "▤",
              lines: [
                { who: "narr", text: "책등에 숫자가 새겨져 있다. 0." },
                { who: "haneul", text: "0이요." },
                { who: "minjun", text: "x로 나누면 이 책이 사라져. 그래서 서가 밑에 떨어져 있지." },
              ],
              found: "떨어진 책 — 등에 0. x로 나누면 사라지는 해.",
            },
            {
              id: "shelfGap", x: 25, y: 48, label: "빈 칸", icon: "▢",
              lines: [
                { who: "narr", text: "두 권 폭으로 비워진 칸. 한 권만 꽂혀 있다." },
                { who: "haneul", text: "한 권이 빠져 있네요." },
                { who: "minjun", text: "나누다가 놓친 거야. 다시 꽂으면 돼." },
              ],
              found: "빈 칸 — 한 권이 모자란다. 나누면서 놓친 해가 있다.",
            },
            {
              id: "note", x: 80, y: 52, label: "계산의 화살표", icon: "→",
              lines: [
                { who: "narr", text: "화살표 옆에 작은 활자가 있다. 「답이 여럿이면 하나를 고른다」." },
                { who: "haneul", text: "고르는 게 아닌 거예요?" },
                { who: "minjun", text: "이차방정식은 해가 여럿인 게 정상이야. 고르는 게 아니고." },
              ],
              found: "계산의 화살표 — 「답이 여럿이면 하나를 고른다」. 그 전제가 틀렸다.",
            },
            {
              id: "card", x: 36, y: 68, label: "하늘의 카드", icon: "▭",
              lines: [
                { who: "narr", text: "겹쳐 들면 카드 두 장이 한 장처럼 보인다." },
                { who: "haneul", text: "겹치면 하나로 보이네요." },
                { who: "minjun", text: "겹쳐도 두 장이야. 칸이 벌어질 뿐이고." },
              ],
              found: "하늘의 카드 — 겹쳐도 두 장. 색인 칸이 벌어진다.",
            },
          ],
          gate: {
            clues: ["ledgerBack", "fallenBook", "note"],
            nudge: [
              { who: "minjun", text: "교정지 뒷면, 떨어진 책, 화살표 옆 글씨. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "사라진 책", sub: "THE LOST BOOK", icon: "▤",
            lead: "x로 나누면 사라지는 해를 다시 꽂습니다. 서가 밑 책을 확인하세요. 0을 또 놓치면 그 책은 영영 서지 못하고, 유담의 계산처럼 답 하나가 사라집니다.",
            steps: [
              {
                type: "bookshelf",
                formula: "x²=5x",
                prompt: "이 식의 해를 모두 꽂으세요.",
                slots: 2,
                answers: ["0", "5"],
                books: [{ v: "5" }],
                fallen: { v: "0", label: "서가 밑에 떨어진 책" },
                missing: { who: "haneul", text: "x로 나누면 0이 사라져요. 그 사라진 책 한 권이 서가 밑에 있고요." },
                wrong: { who: "minjun", text: "양변을 x로 나누기 전에 x(x−5)=0으로 묶어 보라고." },
              },
              {
                type: "bookshelf",
                formula: "x(x−4)=0",
                prompt: "이 식의 해를 모두 꽂으세요.",
                slots: 2,
                answers: ["0", "4"],
                books: [{ v: "4" }],
                fallen: { v: "0", label: "서가 밑에 떨어진 책" },
                missing: { who: "minjun", text: "괄호마다 0이 되는 값을 찾아. x=0도 해야 해." },
                wrong: { who: "minjun", text: "x=0일 때도 식이 0이 되는지 넣어 보라고." },
              },
            ],
            wrong: { who: "minjun", text: "0도 해야. 서가 밑 책을 집어서 꽂으라고." },
            solveLines: [
              { who: "minjun", text: "0하고 5, 0하고 4. 두 번 다 0이 살아났어." },
              { who: "haneul", text: "나누면 없어지는 거였군요. 지운 게 아니라 없어진 거고요." },
              { who: "minjun", text: "맞아. 유담의 계산도 여기서 0을 놓친 거야." },
              { who: "narr", text: "(떨어진 책이 두 번 꽂힌다. 서가가 조금 더 단단해진다.)" },
              { who: "narr", text: "(서가 옆 문이 열린다. 물이 고인 세탁대가 드러난다.)" },
            ],
            explanation: `
              <h4>문자로 나누면 해를 잃는다</h4>
              <p>x²=5x의 양변을 x로 나누면 x=5만 남습니다. 그러나 x=0일 때도 0=0이므로 0은 해입니다.</p>
              <p>양변을 문자로 나누면 <b>그 문자가 0인 경우</b>를 잃습니다. 그래서 이항해서 인수분해합니다.</p>
              <ul>
                <li>x²=5x → x²−5x=0 → x(x−5)=0 → x=0 또는 x=5</li>
                <li>x(x−4)=0 → x=0 또는 x=4</li>
              </ul>
              <p>유담의 계산에서 빠진 것도 이 0입니다. 해가 둘인 이름에서 하나를 지우면, 그 답이 없어집니다.</p>
              <p class="answer-line">정답 — 0, 5 · 0, 4</p>`,
          },
          hints: [
            "유담의 계산에서 「정해지지 않음」이 무엇을 뜻하는지 봐. 해가 둘이면 정말 안 정해진 걸까?",
            "이차방정식의 해는 0개·1개·2개야. 셋 다 정상이야.",
            "서가 밑에 떨어진 책 한 권을 다시 꽂아 봐. 등에 새겨진 수를 읽어.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── 2-B · 부호 세탁 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "부호 세탁", nameEn: "THE SIGN WASH",
          topic: "부호 · 괄호가 0이 되는 값", clock: "03:35", bg: "./assets/img/room-scale.jpg",
          enter: [
            { who: "narr", text: "(세탁대. 부호가 찍힌 카드가 물에 담겨 있다. +하고 −가 뒤섞여 있다.)" },
            { who: "haneul", text: "유담은 부호를 자주 바꾸네요." },
            { who: "minjun", text: "교정 기호 중에 「바꿈」이 있어. 유담이 그걸 즐겨 써." },
            { who: "haneul", text: "바꾸는 게 틀린 건가요?" },
            { who: "minjun", text: "아니. 어디를 바꾸느냐가 문제지. 유담의 계산 둘째 줄이 여기야." },
            { who: "narr", text: "(카드 두 장이 물에서 떠오른다. (x−2)(x−5)=0.)" },
            { who: "haneul", text: "2하고 5인 거예요?" },
            { who: "minjun", text: "괄호를 0으로 만드는 값은 2하고 5야. −2하고 −5가 아니고." },
          ],
          hotspots: [
            {
              id: "ledger2", x: 16, y: 33, label: "계산의 두 번째 화살표", icon: "→",
              lines: [
                { who: "narr", text: "둘째 화살표 위에 「답이 정해지지 않음」이라고 찍혀 있다." },
                { who: "minjun", text: "해가 둘이면 답은 정해진 거야. 둘 다 답이니까." },
                { who: "haneul", text: "그럼 유담은 왜 그렇게 쓴 거예요?" },
                { who: "minjun", text: "하나를 고르는 게 자기 일이라고 생각했나 봐." },
              ],
              found: "두 번째 화살표 — 「답이 정해지지 않음」. 해 둘은 정해진 답이다.",
            },
            {
              id: "signCards", x: 22, y: 60, label: "부호 카드", icon: "±",
              lines: [
                { who: "narr", text: "물 위에 부호 카드가 떠 있다. +, −, +, −." },
                { who: "haneul", text: "부호를 바꾸면 값도 바뀌잖아요." },
                { who: "minjun", text: "맞아. 괄호 안 부호를 뒤집은 수가 괄호를 0으로 만드는 값이야." },
              ],
              found: "부호 카드 — 괄호가 0이 되는 값은 부호를 뒤집은 수.",
            },
            {
              id: "wash", x: 79, y: 57, label: "세탁대", icon: "◍",
              lines: [
                { who: "narr", text: "물 위에 부호가 비친다. 비친 부호는 반대로 보인다." },
                { who: "haneul", text: "물에 비치니까 −가 +로 보여요." },
                { who: "minjun", text: "응. 비친 걸 답으로 쓰면 부호가 뒤집히지." },
              ],
              found: "세탁대 — 물에 비친 부호는 반대. 비친 값을 답으로 쓰면 틀린다.",
            },
            {
              id: "cardPair", x: 63, y: 45, label: "카드 두 장", icon: "▭",
              lines: [
                { who: "narr", text: "카드에 (x−2)(x−5)=0이 적혀 있다. 괄호가 두 개다." },
                { who: "haneul", text: "2를 넣으면 0이 나와요." },
                { who: "minjun", text: "−2를 넣으면 (−4)(−7)=28이야. 0이 아니지." },
              ],
              found: "카드 두 장 — (x−2)(x−5)=0. 2와 5에서 0이 된다.",
            },
            {
              id: "memo", x: 50, y: 23, label: "유담의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "「부호를 바꾸면 답이 하나로 정리된다」. …이렇게 적혀 있다." },
                { who: "haneul", text: "정리되는 게 아닌 거예요?" },
                { who: "minjun", text: "정리한답시고 하나를 지우면 답이 없어져." },
              ],
              found: "유담의 메모 — 「부호를 바꾸면 답이 하나로 정리된다」. 그 정리가 틀렸다.",
            },
          ],
          gate: {
            clues: ["ledger2", "signCards", "wash"],
            nudge: [
              { who: "minjun", text: "두 번째 화살표, 부호 카드, 세탁대. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "부호 세탁", sub: "THE SIGN", icon: "±",
            lead: "괄호가 0이 되는 값을 정확히 고릅니다. 물에 비친 부호에 속지 마세요. 부호를 물 쪽으로 두면 두 해가 모두 반대가 되어, 어느 것도 식을 0으로 만들지 못합니다.",
            steps: [
              {
                type: "roots",
                formula: "(x−2)(x−5)=0",
                prompt: "이 식의 두 해를 구하세요.",
                label: "두 해",
                answers: ["2", "5"],
                traps: [
                  { v: "−2, −5", who: "minjun", text: "괄호가 0이 되는 값은 2하고 5야. 괄호 안의 −2, −5를 그대로 쓰면 안 돼." },
                ],
                wrong: { who: "minjun", text: "괄호마다 0이 되는 값을 찾으라고. x−2=0, x−5=0." },
              },
              {
                type: "roots",
                formula: "x²+6x=7",
                prompt: "이항해서 인수분해한 뒤 두 해를 구하세요.",
                label: "두 해",
                answers: ["1", "−7"],
                traps: [
                  { v: "7, −1", who: "minjun", text: "x+3=±4야. 3을 더하는 게 아니라 빼야 해." },
                ],
                wrong: { who: "minjun", text: "x²+6x−7=0으로 이항해서 인수분해해 봐." },
              },
            ],
            wrong: { who: "minjun", text: "이항하고 인수분해해서 두 값을 다 적으라고." },
            solveLines: [
              { who: "minjun", text: "2하고 5, 그리고 1하고 −7." },
              { who: "haneul", text: "괄호 안 부호를 그대로 쓰면 안 되는 거였군요." },
              { who: "minjun", text: "응. 괄호 안 부호를 그대로 쓰지 않아. 뒤집은 수가 해니까." },
              { who: "narr", text: "(물이 빠진다. 부호 카드가 제자리에 바로 선다.)" },
              { who: "narr", text: "(세탁대 뒤 문이 열린다. 활자 냄새가 밀려온다.)" },
            ],
            explanation: `
              <h4>괄호가 0이 되는 값</h4>
              <p>(x−a)(x−b)=0에서 해는 <b>a, b</b>입니다. 괄호 안의 부호를 그대로 쓰지 않습니다.</p>
              <ul>
                <li>(x−2)(x−5)=0 → 서로 다른 두 근 → 2, 5</li>
                <li>x²+6x=7 → x²+6x−7=0 → (x+7)(x−1)=0 → x=−7 또는 x=1</li>
              </ul>
              <p>완전제곱식으로 풀어도 됩니다. x²+6x=7 → (x+3)²=16 → x+3=±4 → x=1 또는 x=−7.</p>
              <p class="answer-line">정답 — 2, 5 · 1, −7</p>`,
          },
          hints: [
            "괄호가 0이 되는 값은 괄호 안 부호를 뒤집은 수야. 물에 비친 부호에 속지 마.",
            "x²+6x=7은 먼저 이항해서 한쪽을 0으로 만들어. 곱이 −7, 합이 6인 두 수를 찾아.",
            "세탁대에 비친 부호는 반대야. 카드 두 장에 찍힌 식을 그대로 봐.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── 2-C · 분모 활자 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "분모 활자", nameEn: "THE DENOMINATOR",
          topic: "근의 공식 · 약분", clock: "04:05", bg: "./assets/img/room-type.jpg",
          enter: [
            { who: "narr", text: "(활자대. 이번엔 분모 활자가 둘 다 빠져 있다. 2하고 a.)" },
            { who: "haneul", text: "분모를 넣으면 답이 작아지는 거네요." },
            { who: "minjun", text: "절반이 되지. 유담의 계산 셋째 줄은 여기서 두 배가 됐고." },
            { who: "haneul", text: "두 배라면… 이름도 두 개라는 거죠?" },
            { who: "minjun", text: "카드가 두 장인 건 맞아. 잘못한 건 그걸 하나로 줄여 버린 일이야." },
            { who: "narr", text: "(활자함에서 2하고 a를 꺼낸다. 홈에 맞춰 끼워 넣는다.)" },
            { who: "haneul", text: "이제 공식이 바로 섰네요." },
            { who: "minjun", text: "이제 계산해. 약분까지 해야 해." },
          ],
          hotspots: [
            {
              id: "denomHole", x: 50, y: 52, label: "분모 홈", icon: "▢",
              lines: [
                { who: "narr", text: "분모 자리에 홈이 두 개. 2하고 a가 들어갈 자리다." },
                { who: "minjun", text: "a는 x²의 계수야. 이 식들은 a=1이라 분모가 2고." },
                { who: "haneul", text: "1이면 2a도 1이 되는 줄 알았어요." },
                { who: "minjun", text: "2 곱하기 1은 2지." },
              ],
              found: "분모 홈 — 2와 a. a=1이면 분모는 2.",
            },
            {
              id: "typeTwo", x: 33, y: 50, label: "거꾸로 선 2", icon: "Ƨ",
              lines: [
                { who: "narr", text: "활자함 안의 2는 거꾸로 서 있다. 인쇄하면 바로 선다." },
                { who: "haneul", text: "거꾸로 선 채로 넣으면 어떻게 돼요?" },
                { who: "minjun", text: "거울 글자가 찍혀. 공식이 뒤집히지." },
              ],
              found: "거꾸로 선 2 — 바르게 끼워야 공식이 선다.",
            },
            {
              id: "proof", x: 77, y: 70, label: "조판 견본", icon: "▤",
              lines: [
                { who: "narr", text: "견본에 x=(−b±√(b²−4ac))/2a. 이번엔 분모가 선명하다." },
                { who: "haneul", text: "이제 반쪽이 아니네요." },
                { who: "minjun", text: "이 방의 식은 전부 a=1이야. 분모가 2인 이유가 거기 있어." },
              ],
              found: "조판 견본 — 분모 2a가 또렷한 공식.",
            },
            {
              id: "strip", x: 68, y: 44, label: "근호 띠", icon: "⌒",
              lines: [
                { who: "narr", text: "근호가 b²−4ac 전체를 덮고 있다." },
                { who: "minjun", text: "√32는 4√2야. 약분하기 전에 고쳐야 해." },
                { who: "minjun", text: "근호 안의 수를 분모로 나누면 안 돼. 먼저 밖으로 빼내." },
              ],
              found: "근호 띠 — √32=4√2. 약분 전에 근호를 고친다.",
            },
            {
              id: "dust", x: 20, y: 66, label: "활자 가루", icon: "▪",
              lines: [
                { who: "narr", text: "활자 가루가 쌓여 있다. 누가 오래 조판한 자국이다." },
                { who: "haneul", text: "유담이 여기서 공식을 짠 거예요?" },
                { who: "minjun", text: "아마. 분모를 빼놓고." },
              ],
              found: "활자 가루 — 유담이 여기서 공식을 조판했다. 분모를 빼고.",
            },
          ],
          gate: {
            clues: ["denomHole", "typeTwo", "proof"],
            nudge: [
              { who: "minjun", text: "분모 홈, 거꾸로 선 2, 조판 견본. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "분모 활자", sub: "REDUCE", icon: "⌒",
            lead: "근의 공식으로 풀고 약분합니다. 답을 두 배로 두지 마세요. 약분을 건너뛰면 그 두 배가 마감 종에 이름을 두 번 찍습니다.",
            steps: [
              {
                type: "roots",
                formula: "x²+4x+2=0",
                prompt: "근의 공식으로 두 해를 구하세요.",
                label: "두 해",
                answers: ["−2+√2", "−2−√2"],
                traps: [
                  { v: "−4±√2", who: "minjun", text: "√8=2√2이고, 분모 2로 나누면 −2±√2야. 분모를 빠뜨리지 마." },
                ],
                wrong: { who: "minjun", text: "√8을 2√2로 고친 다음 분모 2로 나눠." },
              },
              {
                type: "roots",
                formula: "x²−6x+1=0",
                prompt: "√32를 고친 뒤 약분해서 두 해를 구하세요.",
                label: "두 해",
                answers: ["3+2√2", "3−2√2"],
                traps: [
                  { v: "6±2√2", who: "minjun", text: "분모 2a=2로 나눠. √32=4√2니까 4√2÷2=2√2지." },
                ],
                wrong: { who: "minjun", text: "√32=4√2. 분모 2로 나눠서 끝내라고." },
              },
            ],
            wrong: { who: "minjun", text: "분모 2a를 넣고, 근호를 고친 다음 약분해." },
            solveLines: [
              { who: "minjun", text: "답은 −2±√2, 그리고 3±2√2." },
              { who: "haneul", text: "두 배가 아니네요." },
              { who: "minjun", text: "분모로 나누면 값이 반이 돼. 유담의 계산은 여기서 두 배였고." },
              { who: "narr", text: "(분모 활자가 두 번 딸깍. 공식이 두 줄로 바로 선다.)" },
              { who: "narr", text: "(활자대 옆 문이 열린다. 판별판이 놓인 금고 앞이다.)" },
            ],
            explanation: `
              <h4>근의 공식과 약분</h4>
              <p>x²+4x+2=0: a=1, b=4, c=2 → (−4±√8)/2 = (−4±2√2)/2 = <b>−2±√2</b></p>
              <p>x²−6x+1=0: a=1, b=−6, c=1 → (6±√32)/2 = (6±4√2)/2 = <b>3±2√2</b></p>
              <p>√8=2√2, √32=4√2로 고친 뒤 <b>분모 2로 나누어 약분</b>합니다. 분모를 빠뜨리면 답이 두 배가 됩니다.</p>
              <p class="answer-line">정답 — −2±√2 · 3±2√2</p>`,
          },
          hints: [
            "근호 안의 수를 먼저 고쳐. √8과 √32는 그대로 두면 약분이 안 돼.",
            "분모 2a로 나누면 값이 반이 돼. 근호 안의 수를 먼저 정리한 뒤에 약분이 되는지 봐.",
            "조판 견본의 분모를 다시 봐. 2a가 또렷하게 찍혀 있어.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── 2-D · 변형 방 · 판별판 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "변형 방 · 판별판", nameEn: "THE DISCRIMINANT",
          topic: "근의 개수 · D의 부호", clock: "04:30", bg: "./assets/img/room-vault.jpg",
          enter: [
            { who: "narr", text: "(금고 앞 판별판. 카드 두 장이 뒤집혀 있다. 민준이 어머니의 빈 카드를 판별판 옆에 내려놓는다.)" },
            { who: "minjun", text: "같은 판별판인데 수가 바뀌었네." },
            { who: "haneul", text: "이번엔 해가 없는 카드도 있나요?" },
            { who: "minjun", text: "있지. 그게 정상이라는 걸 확인하러 온 거야." },
            { who: "narr", text: "(민준이 카드 두 장을 뒤집어 보인다. x²−4x+4=0, x²−2x+3=0.)" },
            { who: "haneul", text: "둘 다 해가 두 개인 줄 알았는데요." },
            { who: "minjun", text: "판별식부터 봐. 눈으로 세지 말고. 유담의 계산 넷째 줄이 여기서 틀렸어." },
          ],
          hotspots: [
            {
              id: "panel", x: 68, y: 53, label: "판별판", icon: "▦",
              lines: [
                { who: "narr", text: "세 칸 2·1·0. 이번엔 카드 두 장이 꽂혀 있다." },
                { who: "minjun", text: "D=0이면 1, D<0이면 0. 판별판이 그걸 말해 주지." },
                { who: "haneul", text: "0개여도 답이 없는 건 아니죠?" },
                { who: "minjun", text: "응. 0개도 하나의 답이야." },
              ],
              found: "판별판 — 2·1·0. D=0은 1개, D<0은 0개.",
            },
            {
              id: "cards", x: 24, y: 62, label: "카드 두 장", icon: "▭",
              lines: [
                { who: "narr", text: "카드에 x²−4x+4=0하고 x²−2x+3=0." },
                { who: "haneul", text: "앞의 건 (x−2)² 같아 보여요." },
                { who: "minjun", text: "맞아. 그러면 근이 하나야." },
              ],
              found: "카드 두 장 — x²−4x+4=0, x²−2x+3=0.",
            },
            {
              id: "motherCard", x: 50, y: 30, label: "어머니의 빈 카드", icon: "▭",
              lines: [
                { who: "narr", text: "빈 카드가 판별판 옆에 놓여 있다. 아직도 하얗다." },
                { who: "haneul", text: "이 카드가 0개인 거예요?" },
                { who: "minjun", text: "아니. 0개는 해가 없는 이름이야. 이 카드는 달라." },
                { who: "minjun", text: "이름은 정서연. 아직 안 정해진 거지." },
              ],
              found: "어머니의 빈 카드 — 정서연. 0개가 아니라 아직 정해지지 않음.",
            },
          ],
          gate: {
            clues: ["panel", "cards", "motherCard"],
            nudge: [
              { who: "minjun", text: "판별판, 카드 두 장, 빈 카드. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "판별판", sub: "DISCRIMINANT", icon: "▦",
            lead: "유담의 계산 넷째 줄 — 근의 개수를 눈으로 세던 자리입니다. 판별식 D의 부호로 다시 셉니다. 부호를 눈으로 넘기면 해가 없는 카드가 해 둘인 카드로 꽂힙니다.",
            steps: [
              {
                type: "count",
                formula: "x²−4x+4=0",
                prompt: "이 방정식의 근의 개수를 구하세요.",
                label: "근의 개수",
                answer: 1,
                traps: [
                  { v: 2, who: "minjun", text: "D=16−16=0이야. 같은 해 두 개는 하나로 세고." },
                  { v: 0, who: "minjun", text: "D=0이면 중근 하나야. 없는 게 아니지." },
                ],
                wrong: { who: "minjun", text: "D=16−16을 한번 계산해 봐." },
              },
              {
                type: "count",
                formula: "x²−2x+3=0",
                prompt: "이 방정식의 근의 개수를 구하세요.",
                label: "근의 개수",
                answer: 0,
                traps: [
                  { v: 2, who: "minjun", text: "D=4−12=−8이야. 0보다 작으면 실수 해가 없지." },
                  { v: 1, who: "minjun", text: "D가 음수면 해가 없어. 하나가 아니고." },
                ],
                wrong: { who: "minjun", text: "D=4−12야. 부호를 확인해." },
              },
            ],
            wrong: { who: "minjun", text: "D의 부호를 봐. 양수, 0, 음수." },
            solveLines: [
              { who: "minjun", text: "하나, 그리고 없음." },
              { who: "haneul", text: "없음도 답이군요." },
              { who: "minjun", text: "0개라는 답이야. 어머니의 빈 카드는 아직이라는 답이고." },
              { who: "narr", text: "(판별판의 세 칸에 차례로 불이 들어온다.)" },
              { who: "narr", text: "(판별판 뒤 문이 열린다. 원형 벽하고 받침이 보인다.)" },
            ],
            explanation: `
              <h4>판별식의 세 경우</h4>
              <p>D=b²−4ac</p>
              <ul>
                <li>x²−4x+4=0: D=16−16=0 → 중근 1개</li>
                <li>x²−2x+3=0: D=4−12=−8 → 실수 근 0개</li>
              </ul>
              <p>근이 0개인 것은 실패가 아니라 <b>0개라는 답</b>입니다. 아직 정해지지 않은 이름과도 다릅니다.</p>
              <p class="answer-line">정답 — 1개 · 0개</p>`,
          },
          hints: [
            "앞의 식은 완전제곱식이야. (x−2)²=0이면 근이 몇 개일까?",
            "뒤의 식도 같은 판별판에 놓아 봐. D의 부호가 세 칸 중 어디를 가리키는지 보면 돼.",
            "판별판의 세 칸을 봐. 0은 「없음」이 아니라 「0개」라는 답이야.",
          ],
          next: "s2r5",
        },

        /* ─────────────────────────── 2-E · 색인 맨 앞장 ─────────────────────────── */
        {
          id: "s2r5", no: "05", name: "색인 맨 앞장", nameEn: "THE FRONT PAGE",
          topic: "이름 두 장 · 진엔딩", clock: "04:45", bg: "./assets/img/room-name.jpg",
          enter: [
            { who: "narr", text: "(색인 맨 앞장. 원형 벽에 이름판이 빙 둘러 있고, 가운데에 빈 받침이 있다.)" },
            { who: "narr", text: "(민준이 어머니의 빈 카드를 받침에 놓고, 빨간 펜을 옆에 내려놓는다.)" },
            { who: "narr", text: "(하늘이 카드 두 장을 그 옆에 나란히 놓는다. 검정 활자하고 회색 연필.)" },
            { who: "minjun", text: "유담의 계산이 틀린 자리를 다 찾았어. 이제 마지막 줄만 남았지." },
            { who: "haneul", text: "제 이름은 몇 장으로 꽂는 거예요?" },
            { who: "minjun", text: "하늘, 그건 내가 정할 일이 아니야. 하늘이 정할 일이지." },
            { who: "haneul", text: "…저는 하나인 줄 알았는데요." },
            { who: "minjun", text: "이름 하나에 해가 둘일 수 있어. 틀린 게 아니야." },
            { who: "narr", text: "(기록 속 시각이 04:45를 가리킨다. 인쇄기 바늘이 마감 종을 향한다.)" },
            { who: "haneul", text: "두 장 다 꽂아도 되는 거죠?" },
            { who: "minjun", text: "응. 둘 다 하늘 이름이야. 하나는 내가 줬고, 하나는 하늘이 썼어." },
          ],
          hotspots: [
            {
              id: "twoCards", x: 33, y: 62, label: "하늘의 카드 두 장", icon: "▭",
              lines: [
                { who: "narr", text: "카드 두 장. 검정 활자하고 회색 연필, 이번엔 나란히 놓여 있다." },
                { who: "haneul", text: "필체가 달라도 제 이름인 건 맞아요." },
                { who: "minjun", text: "맞아. 필체가 이름을 바꾸지는 않아." },
              ],
              found: "하늘의 카드 두 장 — 활자와 연필. 둘 다 같은 이름 '하늘'.",
            },
            {
              id: "blankCard", x: 67, y: 62, label: "어머니의 빈 카드", icon: "▭",
              lines: [
                { who: "narr", text: "빈 카드. 이름도 수(해)도 적혀 있지 않다." },
                { who: "minjun", text: "이건 해가 없는 게 아니야. 아직 안 정해진 거지." },
                { who: "haneul", text: "「아직」이라고 적으면 되는 거죠?" },
                { who: "minjun", text: "그 한 마디면 충분해. 어머니 카드는 내가 쓸게." },
              ],
              found: "어머니의 빈 카드 — 정서연. 0개가 아니라 아직 정해지지 않은 이름.",
            },
            {
              id: "redPen", x: 50, y: 70, label: "빨간 펜", icon: "✎",
              lines: [
                { who: "narr", text: "빨간 펜이 받침 위에 놓여 있다. 이번엔 민준의 귀에 꽂혀 있지 않다." },
                { who: "minjun", text: "찍힌 줄에 내 이름이 있어. 그러니까 내가 써야 해." },
                { who: "haneul", text: "아저씨가 쓰는 거예요?" },
                { who: "minjun", text: "응. 줄을 쓰는 건 그 사람 손이야. 대신 쓰면 힘이 없어." },
              ],
              found: "빨간 펜 — 줄을 쓰는 것은 그 사람 손. 민준이 자기 줄을 고친다.",
            },
            {
              id: "frontPage", x: 50, y: 52, label: "색인 맨 앞장", icon: "▤",
              lines: [
                { who: "narr", text: "색인 맨 앞장. 찍힌 줄 위에 취소선이 그어져 있다." },
                { who: "minjun", text: "취소선은 지운 게 아니야. 위에 그은 거지." },
                { who: "haneul", text: "그 줄은 아직 남아 있네요." },
                { who: "minjun", text: "그래. 그래서 직접 써야 하는 거야." },
              ],
              found: "색인 맨 앞장 — 취소선 아래에 찍힌 줄이 남아 있다.",
            },
            {
              id: "clock", x: 50, y: 15, label: "인쇄기의 시계", icon: "◷",
              lines: [
                { who: "narr", text: "인쇄기의 바늘이 마감 종을 향한다. 이제 십오 분." },
                { who: "minjun", text: "넘어가기 전에 써야 해." },
                { who: "haneul", text: "십오 분이면… 카드 두 장 꽂을 시간은 있겠어요." },
              ],
              found: "인쇄기의 시계 — 기록 속 시각 05:00에 마감 종이 울린다.",
            },
          ],
          gate: {
            clues: ["twoCards", "blankCard", "redPen"],
            nudge: [
              { who: "minjun", text: "하늘의 카드 두 장, 빈 카드, 빨간 펜. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "몇 장으로 꽂는가", sub: "TWO CARDS", icon: "▭",
            lead: "색인 맨 앞장에 하늘의 이름을 꽂습니다. 장 수를 정하세요. 한 장으로 줄이면 하늘의 이름 하나가 빈 채로 남고, 그 빈 칸이 내일 아침 맨 앞장에 찍힙니다.",
            steps: [
              {
                type: "count",
                formula: "하늘의 이름 카드",
                prompt: "하늘의 이름 카드는 몇 장으로 꽂는가?",
                label: "카드 장 수",
                answer: 2,
                traps: [
                  { v: 1, who: "haneul", text: "이름 하나에 해가 둘이에요. 틀린 게 아니에요. 두 장 다 꽂아야 해요." },
                ],
                wrong: { who: "minjun", text: "카드가 몇 장인지 세어 봐. 필체는 달라도 둘 다 하늘 이름이잖아." },
              },
            ],
            wrong: { who: "minjun", text: "이름이 몇이든 그 수만큼 꽂아. 지우지 말고." },
            solveLines: [
              { who: "minjun", text: "두 장이야." },
              { who: "haneul", text: "둘 다 제 이름이에요. 하나는 아저씨가 주셨고, 하나는 제가 썼어요." },
              { who: "minjun", text: "맞아. 이름은 하나, 해는 둘. 둘 다 답이야." },
              { who: "narr", text: "(카드 두 장이 색인 번호 1의 칸에 나란히 꽂힌다. 색인은 접히지 않는다.)" },
              { who: "narr", text: "(민준이 빨간 펜을 집어 들어 취소선 위에 새 줄을 쓴다.)" },
              { who: "minjun", text: "이름 하나에 해가 둘일 수 있다. 해가 없는 이름은 0개라는 답이 있는 이름이다." },
              { who: "minjun", text: "0개는 없음이 확정된 이름, 빈 카드는 아직 적히지 않은 이름 — 둘 다 지워지지 않는다." },
              { who: "narr", text: "(민준이 어머니의 빈 카드에 정서연이라는 이름을 쓰고, 그 아래에 「아직」이라고 적는다.)" },
              { who: "narr", text: "(어머니의 빈 카드 뒤에서 해도 조각 한 장이 떨어진다. 모퉁이에 작은 1이 찍혀 있다.)" },
              { who: "minjun", text: "…어머니 카드 뒤에 붙어 있던 해도 조각이야. 1번 도면이고." },
              { who: "haneul", text: "다음 기록은 좌표의 바다인 모양이에요." },
              { who: "narr", text: "(색인은 접히지 않는다. 인쇄기 바늘이 기록 속 시각 05:00에서 멈춘다.)" },
            ],
            explanation: `
              <h4>이름 하나, 해 둘</h4>
              <p>이차방정식의 해는 0개·1개·2개일 수 있습니다. 해가 둘인 것은 답이 정해지지 않은 것이 아니라
              <b>두 개의 답이 정해진 것</b>입니다.</p>
              <ul>
                <li>해가 두 개: 이름 하나에 해가 둘일 수 있다. 둘 다 답이다.</li>
                <li>해가 하나(중근): 이름 하나에 해가 하나여도 된다.</li>
                <li>해가 0개: 실수 해가 없는 이름도 있다. 그것도 0개라는 답이다.</li>
              </ul>
              <p>유담의 계산에서 틀린 것은 「해 둘 → 답이 정해지지 않음」이라는 화살표였습니다.
              두 장의 카드는 취소할 줄이 아니라, 그대로 꽂을 카드입니다.</p>
              <p class="answer-line">정답 — 2장</p>`,
          },
          hints: [
            "이 방은 계산이 아니라 색인을 묻는 방이야. 하늘의 카드가 몇 장인지 세어 봐.",
            "이름 하나에 해가 둘일 수 있어. 해의 개수만큼 카드를 꽂아. 하나로 줄이면 한 이름이 빈 채로 남아.",
            "사라진 책 방의 서가 밑 책을 떠올려 봐. 답을 하나로 줄였을 때 무엇이 사라졌는지가 이 방의 답이야.",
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
          { bg: "./assets/img/ending-true-1.jpg", caption: "둘 다 제 이름이에요. 하나는 아저씨가 주셨고, 하나는 제가 썼어요." },
          { bg: "./assets/img/ending-true-2.jpg", caption: "이건 해가 없는 게 아니야. 아직 안 정해진 거야." },
          { bg: "./assets/img/ending-true-3.jpg", caption: "0개는 없음이 확정된 이름, 빈 카드는 아직 적히지 않은 이름 — 둘 다 지워지지 않는다." },
        ],
        letterTitle: "고친 줄",
        letter: [
          "이름 하나에 해가 둘일 수 있고, 해가 없는 이름도 있다.",
          "0개는 없음이 확정된 이름, 빈 카드는 아직 적히지 않은 이름 — 둘 다 지워지지 않는다.",
          "",
          "— 3장, 색인 맨 앞장 (빨간 펜) · 쓴 사람 정민준",
        ],
        noteKicker: "이면 · 계산의 오류",
        note: "유담의 계산에서 틀린 화살표는 「해 둘 → 답이 정해지지 않음」이었다. 해가 둘인 것은 답이 정해진 것이고, 해가 없는 것도 0개라는 답이다. 하늘은 이름 카드 두 장을 그대로 꽂고, 민준은 어머니 정서연의 빈 카드에 「아직」이라고 적는다. 3장의 고친 줄은 민준이 빨간 펜으로 직접 썼다.",
        outro: "기록 속 시각 05:00. 마감 종이 울리고, 인쇄기는 마지막 면을 물지 않았다. 이름 하나에 해가 둘일 수 있고, 해가 없는 이름은 0개라는 답이 있는 이름이다. 0개는 없음이 확정된 이름이고, 빈 카드는 아직 적히지 않은 이름이다. 둘 다 지워지지 않는다. 색인 맨 앞장에는 취소선 위에 새 줄이 하나 붙어 있다. 어머니의 빈 카드 밑에서 해도 조각 한 장이 떨어졌다. 모퉁이에 작은 1. 책등에는 아홉 번째 장 대신 4장의 제목이 찍힌다 — 「꼭짓점 항로」. 좌표의 바다, 해도 1번 도면이다.",
      },
      recap: [
        { title: "나누면 잃는다", body: "x²=5x에서 x로 나누면 0을 잃는다. x(x−5)=0으로 풀어 0과 5." },
        { title: "부호의 자리", body: "괄호가 0이 되는 값은 부호를 뒤집은 수. (x−2)(x−5)=0 → 2, 5." },
        { title: "분모 2a", body: "x²+4x+2=0 → (−4±√8)/2 = −2±√2. 약분까지." },
        { title: "판별식", body: "D>0이면 2개, D=0이면 1개, D<0이면 0개." },
        { title: "해 둘은 정해진 답", body: "이름 하나에 해가 둘일 수 있다. 하나를 지우면 그 답이 없어진다." },
        { title: "고친 줄", body: "이름 하나에 해가 둘일 수 있고, 해가 없는 이름도 있다. 0개는 없음이 확정된 이름, 빈 카드는 아직 적히지 않은 이름 — 둘 다 지워지지 않는다." },
      ],
    },
  },
};
