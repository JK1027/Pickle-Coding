/* ==========================================================================
   표본에 없는 사람 · S3-EP07 — Ⅶ. 통계
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 힌트 · 해설
   세계관 정본: docs/math3/world-bible.md (S3 1.0) · docs/math3/ep07.md
   저장 키: ninthChapter.ep07.v1 · 2단계 암호는 아래에서 디코딩한다
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 기록 저울 · 접어 나누기 · 쪽맞춤 서가
   ========================================================================== */

/* 2단계 암호는 소스에 평문으로 두지 않는다. */
const _PW = String.fromCharCode(83, 51, 45, 67, 72, 55, 45, 50);   /* 평문은 두지 않는다 */

const GAME = {
  meta: {
    title: "표본에 없는 사람",
    titleEn: "THE ONE NOT IN THE SAMPLE",
    episode: "S3-EP07",
    subtitle: "중학교 3학년 수학 · 7단원",
    unit: "통계",
    tagline: "평균은 여럿의 것이고, 마지막 줄은 한 사람의 것이다.",
    version: "1.0",
    password: _PW,
    endingVideo: false,
  },

  characters: {
    harin: { name: "하린", role: "20 · 시립도서관 사서", img: "./assets/characters/harin.jpg",
             bust: "./assets/characters/harin-bust.png", bustScale: 0.94 },
    soyul: { name: "한소율", role: "16 · 고치는 사람", img: "./assets/characters/soyul.jpg",
             bust: "./assets/characters/soyul-bust.png", bustScale: 0.9 },
    yudam: { name: "유담", role: "16 · 문예부 편집장 · 이 책의 교정자", img: "./assets/characters/yudam.jpg",
             bust: "./assets/characters/yudam-bust.png", bustScale: 0.88, bustFade: true },
  },

  intro: {
    beats: [
      { kicker: "22:05 · 별관 지하 제책실", line: "기록의 방에는 학교의 모든 기록이 있다. 출석, 성적, 방송, 그리고 책." },
      { kicker: "22:07 · 교정지", line: "\"일곱 사람의 결말은 이미 계산되었다. 같은 이야기는 같은 결말로 끝나기 때문이다.\"" },
      { kicker: "22:09 · 마지막 면", line: "여섯 줄이 이미 찍혀 있고, 일곱째 줄이 비어 있다." },
      { kicker: "22:11 · 인쇄대 맞은편", line: "유담이 자기 교정지를 들고 앉아 있다. 그녀의 줄은 아직 찍히지 않았다." },
      { kicker: "04:55 · 마지막 면", line: "새벽 다섯 시. 인쇄기가 마지막 면을 물면 책은 완결되고, 다시 읽히지 않는다." },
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
      start: { kicker: "STAGE 1 · 22:05", name: "기록의 방", topic: "마지막 면 · 일곱째 줄" },
      finale: { kicker: "FINALE · 04:40", name: "인쇄대", topic: "일곱째 줄 · 취소선" },
      rooms: [
        /* ─────────────────────────── ROOM 0 · 기록의 방 ─────────────────────────── */
        {
          id: "s1r0", no: "01", name: "기록의 방", nameEn: "THE RECORD ROOM",
          topic: "별관 지하 제책실 · 모든 기록", clock: "22:05", bg: "./assets/img/room-record.jpg",
          enter: [
            { who: "narr", text: "(별관 지하 제책실. 벽마다 기록이 꽂혀 있고, 가운데에 인쇄대가 있다.)" },
            { who: "harin", text: "하린, 스무 살. 시립도서관 사서예요. 마지막 줄을 같이 고치러 왔어요." },
            { who: "narr", text: "(하린이 빨간 펜을 소율에게 건넨다. 소율은 받지 않는다. 하린이 펜을 인쇄대 위에 내려놓는다.)" },
            { who: "soyul", text: "한소율, 열여섯. 고치는 사람이지." },
            { who: "narr", text: "(문가에 여름이 서 있다. 거울 조각을 들고 활자면을 거꾸로 읽는다. 「…일곱째 줄은 아직 아무것도 안 찍혔어.」)" },
            { who: "narr", text: "(소율의 가방에 여섯 장의 고친 줄이 접혀 있다. 그녀가 그것을 꺼내 놓는다.)" },
            { who: "soyul", text: "여섯 줄이야. 일곱째가 비었고." },
            { who: "narr", text: "(인쇄대 맞은편에 유담이 앉아 있다. 문예부 편집장, 이 책의 교정자다.)" },
            { who: "yudam", text: "일곱 줄이 다 계산됐네요. 이제 덮죠." },
            { who: "harin", text: "유담 학생. 일곱째 줄은 아직 누구의 글씨도 아닙니다." },
            { who: "soyul", text: "새벽 다섯 시까지 아니면 인쇄기가 마지막 면을 물어." },
            { who: "narr", text: "(첫 장부터 세어 보기로 한다. 기록은 고칠 수 있지만, 먼저 세야 한다.)" },
          ],
          hotspots: [
            {
              id: "sixLines", x: 30, y: 44, label: "여섯 장의 고친 줄", icon: "▤",
              lines: [
                { who: "narr", text: "(여섯 장. 필체가 다 다르다. 채원의 가는 펜글씨, 소율의 연필, 하늘의 볼펜, 태오의 붓, 도경의 만년필, 예린의 크레용.)" },
                { who: "harin", text: "여섯 사람, 윤채원·한소율·하늘·강태오·최도경·예린이 각자 자기 손으로 썼습니다." },
                { who: "harin", text: "대신 써 준 줄은 힘이 없어요." },
                { who: "soyul", text: "일곱째는 아무도 안 썼지." },
                { who: "yudam", text: "일곱째는 내가 계산했어. 여섯 사람 다음 줄이니까, 내 몫인 건 당연하지." },
              ],
              found: "여섯 장의 고친 줄 — 윤채원·한소율·하늘·강태오·최도경·예린 여섯 사람, 필체가 여섯 가지다. 일곱째가 없다.",
            },
            {
              id: "blankLine", x: 54, y: 36, label: "마지막 면의 빈 줄", icon: "▢",
              lines: [
                { who: "narr", text: "(마지막 면. 여섯 줄 아래에 한 줄이 비어 있다. 종이가 그 자리만 더 하얗다.)" },
                { who: "harin", text: "빈 줄이 아니라 아직 안 쓴 줄입니다. 여백은 고치라고 남긴 자리예요." },
                { who: "soyul", text: "그 자리에 뭐가 들어가?" },
                { who: "yudam", text: "이미 정해져 있어요. 아직 찍히지 않았을 뿐이죠." },
              ],
              found: "마지막 면의 빈 줄 — 일곱째 줄. 아직 아무도 쓰지 않았다.",
            },
            {
              id: "pens", x: 74, y: 58, label: "유담의 펜 세 자루", icon: "✎",
              lines: [
                { who: "narr", text: "(유담의 앞치마 주머니에 빨간 펜이 세 자루. 셋 다 똑같이 닳아 있다.)" },
                { who: "harin", text: "세 자루를 쓰면 한 자루가 마르기 전에 다음 줄을 씁니다." },
                { who: "yudam", text: "일곱 줄을 한 밤에 쓰니까요." },
                { who: "soyul", text: "너는 안 쓰잖아. 계산만 하지." },
              ],
              found: "유담의 펜 세 자루 — 일곱 줄을 대신 쓰려고 준비해 두었다. 자기 손으로 쓴 줄은 없다.",
            },
            {
              id: "press", x: 48, y: 70, label: "손 인쇄기", icon: "◫",
              lines: [
                { who: "narr", text: "(손 인쇄기. 활자판이 물려 있고, 옆에 탁상시계가 놓여 있다.)" },
                { who: "harin", text: "이 시계는 새벽 다섯 시에 멈춥니다. 배본이 시작되는 시각이에요." },
                { who: "soyul", text: "그때까지 고치면 돼." },
              ],
              found: "손 인쇄기 — 탁상시계가 새벽 다섯 시에 멈춘다. 배본.",
            },
            {
              id: "clock", x: 84, y: 26, label: "인쇄기의 시계", icon: "◷",
              lines: [
                { who: "narr", text: "(탁상시계. 열 시를 조금 넘겼다. 일곱 시간이 남았다.)" },
                { who: "harin", text: "일곱 시간 안에 일곱 줄을 세고, 한 줄을 고칩니다." },
              ],
              found: "인쇄기의 시계 — 새벽 다섯 시에 멈춘다. 일곱 시간.",
            },
          ],
          puzzle: null,
          hints: [],
          next: "s1r1",
        },

        /* ─────────────────────────── ROOM 1 · 기록 저울대 ─────────────────────────── */
        {
          id: "s1r1", no: "02", name: "기록 저울대", nameEn: "THE RECORD SCALE",
          topic: "평균과 편차 · 편차의 합", clock: "22:40", bg: "./assets/img/room-scale.jpg",
          enter: [
            { who: "narr", text: "(기록의 방 안쪽, 기록 저울대. 황동 저울에 기록 카드가 다섯 장 걸려 있다. 2, 4, 6, 8, 10.)" },
            { who: "harin", text: "유담 학생의 표는 여기서 시작합니다. 평균부터요." },
            { who: "soyul", text: "다섯 장을 저울에 거는 이유가 있어?" },
            { who: "harin", text: "평균이 어디인지 눈으로 보려고요. 저울이 수평이 되는 자리가 평균입니다." },
            { who: "narr", text: "(평균선이 아래에 있다. 아직 어디에도 맞춰지지 않았다.)" },
            { who: "yudam", text: "평균은 다섯 장을 더해서 다섯으로 나눈 값이에요." },
            { who: "soyul", text: "그건 네 계산이야. 저울에 걸어 봐." },
            { who: "harin", text: "평균이 맞으면, 평균에서 뺀 값들의 합이 0이 됩니다. 그게 수평이에요." },
          ],
          hotspots: [
            {
              id: "scaleMarks", x: 30, y: 40, label: "저울의 눈금", icon: "⚖",
              lines: [
                { who: "narr", text: "(저울 눈금이 1부터 10까지. 가운데에 굵은 선이 하나 있다.)" },
                { who: "harin", text: "굵은 선은 수평 자리입니다. 카드를 걸면 여기가 어디인지 보여요." },
                { who: "soyul", text: "지금은 안 맞아." },
              ],
              found: "저울의 눈금 — 1부터 10. 굵은 선이 수평 자리다.",
            },
            {
              id: "cardFlips", x: 62, y: 56, label: "카드 뒷면의 편차", icon: "▭",
              lines: [
                { who: "narr", text: "(카드 다섯 장을 뒤집으면 뒷면에 수가 적혀 있다. −4, −2, 0, 2, 4.)" },
                { who: "harin", text: "편차입니다. 값에서 평균을 뺀 수예요. 부호가 있어요." },
                { who: "soyul", text: "다 더하면 0이네." },
                { who: "harin", text: "언제나 0입니다. 큰 만큼과 작은 만큼이 서로 상쇄돼요." },
              ],
              found: "카드 뒷면의 편차 — −4, −2, 0, +2, +4. 합은 0.",
            },
            {
              id: "harinMemo", x: 26, y: 66, label: "하린의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "(저울대에 붙은 메모. 「편차의 합은 늘 0」. 활자처럼 반듯한 글씨.)" },
                { who: "harin", text: "제가 썼습니다. 지우개를 쓰지 않기로 한 뒤로는 메모도 펜으로만 씁니다." },
                { who: "soyul", text: "지우면 없어지고, 고치면 남아." },
                { who: "harin", text: "그래서 이 줄도 남겨 둡니다." },
              ],
              found: "하린의 메모 — 「편차의 합은 늘 0」.",
            },
            {
              id: "cardNames", x: 78, y: 32, label: "기록 카드의 이름", icon: "▭",
              lines: [
                { who: "narr", text: "(카드마다 이름이 있다. 채원, 소율, 민준, 태오, 도경.)" },
                { who: "soyul", text: "우리 이름이 왜 거기 있어?" },
                { who: "harin", text: "유담 학생이 일곱 사람을 표로 만들었어요. 이건 그중 다섯입니다." },
                { who: "yudam", text: "이름은 상관없어요. 수만 보면 돼요." },
              ],
              found: "기록 카드의 이름 — 채원·소율·민준·태오·도경. 유담의 표 다섯 줄.",
            },
            {
              id: "brassHook", x: 48, y: 74, label: "황동 고리", icon: "◍",
              lines: [
                { who: "narr", text: "(카드를 거는 고리 다섯 개. 다섯 번째 고리만 조금 길다.)" },
                { who: "harin", text: "가장 큰 값이 거기 걸립니다. 10이요." },
              ],
              found: "황동 고리 — 카드 다섯 장을 거는 자리. 다섯 번째가 가장 길다.",
            },
          ],
          gate: {
            clues: ["scaleMarks", "cardFlips", "harinMemo"],
            nudge: [
              { who: "harin", text: "저울의 눈금, 카드 뒷면의 편차, 제 메모. 셋부터 봅시다." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "저울 잠금", sub: "THE SCALE LOCK", icon: "⚖",
            lead: "기록 카드 다섯 장이 걸린 저울에서 평균선을 맞추고 편차를 읽습니다. 못 맞추면 저울은 기운 채 남고 표를 세는 첫 줄부터 틀립니다.",
            steps: [
              {
                type: "scale",
                prompt: "평균선을 움직여 저울을 수평으로 만드세요.",
                values: [2, 4, 6, 8, 10],
                target: 6,
                start: 3,
                unit: "점",
                balancedText: "저울이 수평이다. 평균선 6 — 카드의 편차가 −4, −2, 0, +2, +4로 보인다.",
                wrong: { who: "harin", text: "아직 기울어 있습니다. 저울이 수평이 되는 자리를 다시 찾아보세요." },
                notMoved: { who: "harin", text: "평균선을 먼저 움직여 보세요. 저울이 수평이 되는 자리가 평균입니다." },
              },
              {
                type: "stat",
                formula: "2, 4, 6, 8, 10 (평균 6)",
                prompt: "이 자료에서 편차의 합은?",
                fields: [
                  { key: "s", label: "편차의 합", answer: 0, example: "0",
                    traps: [{ v: 6, who: "harin", text: "6은 평균입니다. 편차를 다 더하면 늘 0이에요." },
                            { v: 30, who: "harin", text: "30은 값의 합입니다. 평균을 뺀 뒤에 더해야 편차의 합이에요." }] },
                ],
                wrong: { who: "soyul", text: "부호를 붙여서 다 더해 봐. 큰 만큼과 작은 만큼이 서로 지워져." },
              },
              {
                type: "stat",
                formula: "3, 7, 8",
                prompt: "3, 7, 8의 평균은?",
                fields: [
                  { key: "m", label: "평균", answer: 6, example: "6",
                    traps: [{ v: 18, who: "harin", text: "18은 합입니다. 자료 수 3으로 나눠야 평균이에요." }] },
                ],
                wrong: { who: "harin", text: "세 값을 더한 뒤, 자료 수로 나눕니다. 자료 수는 3입니다." },
              },
              {
                type: "stat",
                formula: "2, 4, 6, 8, 10 (평균 6)",
                prompt: "이 자료에서 10의 편차는?",
                fields: [
                  { key: "d", label: "10의 편차", mode: "signed", answer: 4, answerText: "+4",
                    example: "+4",
                    traps: [{ v: -4, who: "harin", text: "10은 평균보다 큽니다. 편차는 +예요." },
                            { v: 10, who: "harin", text: "편차는 값이 아니라 값에서 평균을 뺀 수입니다." }],
                    signMissing: { who: "harin", text: "편차에는 부호가 필요합니다. 평균보다 크면 +, 작으면 −예요." } },
                ],
                wrong: { who: "soyul", text: "10에서 평균 6을 빼 봐. 방향도 적어." },
              },
            ],
            wrong: { who: "harin", text: "먼저 저울을 수평으로 맞춰 보세요. 평균이 어디인지부터." },
            solveLines: [
              { who: "harin", text: "평균 6. 편차의 합 0. 그리고 3, 7, 8의 평균도 6." },
              { who: "soyul", text: "편차는 +4야. 부호가 있어." },
              { who: "harin", text: "부호가 있어야 방향이 남습니다. 지우면 방향도 사라져요." },
              { who: "narr", text: "(저울이 수평에서 멈춘다. 황동 고리가 조용히 걸린다.)" },
              { who: "narr", text: "(저울대 옆, 접는 판으로 간다.)" },
            ],
            explanation: `
              <h4>평균과 편차</h4>
              <p>평균 = (자료의 합) ÷ (자료 수)입니다. 2, 4, 6, 8, 10은 합이 30이고 자료가 5개이므로 평균은 6입니다.</p>
              <p><b>편차 = 값 − 평균</b>입니다. 편차에는 부호가 있습니다.</p>
              <ul>
                <li>2 − 6 = −4, 4 − 6 = −2, 6 − 6 = 0, 8 − 6 = +2, 10 − 6 = +4</li>
                <li>편차의 합 = (−4) + (−2) + 0 + (+2) + (+4) = 0 — 언제나 0</li>
              </ul>
              <p>3, 7, 8은 합이 18, 자료가 3개이므로 평균은 6입니다. 10의 편차는 10 − 6 = +4입니다.
              저울이 수평이 되는 자리가 평균이고, 그 자리에서 잰 거리가 편차입니다.</p>
              <p class="answer-line">정답 — 평균 6 · 편차의 합 0 · 평균 6 · 편차 +4</p>`,
          },
          hints: [
            "평균선을 하나씩 움직여 봐. 어디서 수평이 되지?",
            "평균에서 각 값을 뺀 것이 편차야. 다 더하면 얼마가 되지?",
            "하린의 메모에 「편차의 합은 늘 0」이라고 적혀 있어. 그래서 저울이 수평이야.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── ROOM 2 · 접어 나누기 ─────────────────────────── */
        {
          id: "s1r2", no: "03", name: "접어 나누기", nameEn: "THE FOLDING TABLE",
          topic: "분산과 표준편차", clock: "23:30", bg: "./assets/img/room-fold.jpg",
          enter: [
            { who: "narr", text: "(접는 판. 편차를 제곱해 적은 종이가 네 장 놓여 있다. 9, 1, 1, 9.)" },
            { who: "narr", text: "(옆에 기록 카드 네 장이 놓여 있다. 2, 4, 6, 8이다.)" },
            { who: "soyul", text: "제곱은 왜 해?" },
            { who: "harin", text: "부호를 없애려고요. 편차를 그냥 더하면 0이 되어 흩어짐이 보이지 않습니다." },
            { who: "narr", text: "(종이 위에 합 20이 찍혀 있다. 아직 나누지 않은 수다.)" },
            { who: "soyul", text: "20은 뭐야?" },
            { who: "harin", text: "편차 제곱의 합입니다. 이걸 자료 수만큼 접어 나눕니다." },
            { who: "yudam", text: "나누면 한 칸 값이 나와요. 종이 네 장이니까요." },
            { who: "soyul", text: "네가 나누면 계산이야. 종이를 접어 봐." },
            { who: "harin", text: "접으면 한 칸이 한 사람 몫이 됩니다. 그게 분산이에요." },
          ],
          hotspots: [
            {
              id: "foldCount", x: 30, y: 40, label: "접힌 종이의 겹 수", icon: "▤",
              lines: [
                { who: "narr", text: "(종이에 접힌 자국이 세 개. 네 칸으로 접힌다.)" },
                { who: "harin", text: "자료가 네 개면 네 칸입니다. 접는 칸 수가 자료 수예요." },
                { who: "soyul", text: "다섯 개면 다섯 칸." },
                { who: "harin", text: "그래서 분산은 「편차 제곱의 평균」입니다." },
              ],
              found: "접힌 종이의 겹 수 — 네 칸. 자료 수만큼 접는다.",
            },
            {
              id: "squareBox", x: 62, y: 52, label: "제곱 상자의 눈금", icon: "▦",
              lines: [
                { who: "narr", text: "(제곱 상자. 1, 4, 9, 16이 눈금으로 새겨져 있다. 제곱수만 있다.)" },
                { who: "harin", text: "편차를 제곱하면 음수가 없어요. 그래서 흩어짐을 더할 수 있습니다." },
                { who: "soyul", text: "9, 1, 1, 9. 합이 20." },
              ],
              found: "제곱 상자의 눈금 — 제곱수만 있다. 편차 제곱의 합 20.",
            },
            {
              id: "soyulMemo", x: 24, y: 64, label: "소율의 「나누기」 메모", icon: "▤",
              lines: [
                { who: "narr", text: "(종이 가장자리에 연필로 「나누기」라고 적혀 있다. 소율의 글씨다.)" },
                { who: "soyul", text: "아까 저울대에서 알았어. 합만 보면 다 틀려." },
                { who: "harin", text: "합과 평균은 다릅니다. 나누는 자리가 빠지면 그건 아직 합이에요." },
              ],
              found: "소율의 메모 — 「나누기」. 합과 평균은 다르다.",
            },
            {
              id: "corner", x: 76, y: 30, label: "접는 판의 모서리", icon: "◫",
              lines: [
                { who: "narr", text: "(판 모서리에 「한 변」이라고 적혀 있다. 그 옆에 작은 정사각형.)" },
                { who: "harin", text: "분산은 넓이, 표준편차는 한 변입니다. 단위가 값과 같아지는 쪽이 표준편차예요." },
              ],
              found: "접는 판의 모서리 — 분산은 넓이, 표준편차는 한 변.",
            },
            {
              id: "pressSound", x: 50, y: 78, label: "인쇄기 소리", icon: "◷",
              lines: [
                { who: "narr", text: "(벽 너머에서 인쇄기가 세 박자로 덜컹인다. 아직 마지막 면을 물지 않았다.)" },
                { who: "soyul", text: "저 소리가 멈추면 끝이야." },
              ],
              found: "인쇄기 소리 — 세 박자로 덜컹인다. 아직 마지막 면을 물지 않았다.",
            },
          ],
          gate: {
            clues: ["foldCount", "squareBox", "soyulMemo"],
            nudge: [
              { who: "harin", text: "접힌 종이의 겹 수, 제곱 상자의 눈금, 소율 학생의 메모. 셋부터 봅시다." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "제곱 잠금", sub: "THE SQUARE LOCK", icon: "◫",
            lead: "편차 제곱을 자료 수만큼 접어 분산을 만들고 표준편차를 구합니다. 나누는 자리를 놓치면 흩어짐이 네 배로 커진 채 찍힙니다.",
            steps: [
              {
                type: "fold",
                prompt: "종이를 몇 칸으로 접어야 하나요? 접는 칸 수를 골라 20을 나누세요.",
                squares: [9, 1, 1, 9],
                total: 20,
                target: 4,
                labels: ["−3의 제곱", "−1의 제곱", "+1의 제곱", "+3의 제곱"],
                unit: "칸",
                doneText: "네 칸으로 접혔다. 한 칸에 5 — 편차 제곱의 평균, 분산 5.",
                wrong: { who: "harin", text: "자료가 몇 개였는지 세어 보세요. 2, 4, 6, 8을 하나씩 짚으면 됩니다." },
                notMoved: { who: "harin", text: "먼저 종이를 접어 보세요. 칸 수를 고르면 20이 나뉩니다." },
              },
              {
                type: "stat",
                formula: "2, 4, 6, 8 (분산 5)",
                prompt: "2, 4, 6, 8의 표준편차는? (√는 ‘√5’ 또는 ‘루트5’로 적어도 됩니다)",
                fields: [
                  { key: "sd", label: "표준편차", mode: "surd", answer: { k: 1, r: 5 }, answerText: "√5",
                    example: "√5",
                    traps: [{ v: 5, who: "harin", text: "5는 분산입니다. 표준편차는 분산의 양의 제곱근이에요." },
                            { v: 2, who: "harin", text: "2는 편차의 절반이지 표준편차가 아닙니다. 분산에 뿌리를 씌워 보세요." }] },
                ],
                wrong: { who: "soyul", text: "분산에 뿌리를 한 번 씌워. 나누기 전의 합과 헷갈리지 마." },
              },
              {
                type: "stat",
                formula: "5, 5, 5, 5, 5",
                prompt: "5, 5, 5, 5, 5의 표준편차는?",
                fields: [
                  { key: "sd0", label: "표준편차", answer: 0, example: "0",
                    traps: [{ v: 5, who: "harin", text: "값이 5인 것과 흩어진 것은 다릅니다. 편차가 모두 0이에요." }] },
                ],
                wrong: { who: "harin", text: "값에서 평균을 빼 보세요. 평균도 5입니다." },
              },
            ],
            wrong: { who: "harin", text: "편차를 제곱해 더한 뒤, 자료 수로 나눕니다. 나누는 자리를 보세요." },
            solveLines: [
              { who: "harin", text: "분산 5, 표준편차 √5. 그리고 흩어짐이 없으면 0." },
              { who: "soyul", text: "같은 값만 있으면 흩어짐도 없네." },
              { who: "harin", text: "흩어짐이 0이면 표준편차도 0입니다. 값이 0인 게 아니라요." },
              { who: "narr", text: "(접힌 종이가 펴지며 한 변이 드러난다. 길이가 √5다.)" },
              { who: "narr", text: "(접는 판을 지나 쪽맞춤 서가로 간다.)" },
            ],
            explanation: `
              <h4>분산과 표준편차</h4>
              <p><b>분산</b> = (편차 제곱의 합) ÷ (자료 수)입니다. 편차 제곱의 <b>평균</b>이지 합이 아닙니다.</p>
              <ul>
                <li>2, 4, 6, 8 → 평균 5, 편차 −3, −1, +1, +3 → 제곱 9, 1, 1, 9 → 합 20</li>
                <li>분산 = 20 ÷ 4 = 5 (20은 나누기 전의 합)</li>
                <li><b>표준편차</b> = 분산의 양의 제곱근 = √5 (≒ 2.236)</li>
                <li>5, 5, 5, 5, 5 → 편차가 모두 0 → 분산 0, 표준편차 0</li>
              </ul>
              <p>표준편차는 분산과 같은 수가 아닙니다. 분산이 넓이라면 표준편차는 그 넓이를 가진 정사각형의 한 변입니다.
              그래서 값과 단위를 맞출 수 있습니다.</p>
              <p class="answer-line">정답 — 분산 5 · 표준편차 √5 · 표준편차 0</p>`,
          },
          hints: [
            "편차 종이를 제곱 상자에 넣어 봐. 왜 제곱할까?",
            "제곱한 것들을 다 더한 뒤, 몇 개로 나눠야 평균이 되지?",
            "접힌 종이를 펴면 한 변이 나와. 그 한 변이 표준편차야.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── ROOM 3 · 쪽맞춤 서가 ─────────────────────────── */
        {
          id: "s1r3", no: "04", name: "쪽맞춤 서가", nameEn: "THE BINDING SHELF",
          topic: "중앙값과 사분위수 · 상자그림", clock: "00:30", bg: "./assets/img/room-shelf.jpg",
          enter: [
            { who: "narr", text: "(쪽맞춤 서가. 실이 걸려 있고, 기록 카드 여덟 장이 흩어져 있다. 1부터 8.)" },
            { who: "harin", text: "이번에는 순서가 중요합니다. 카드를 실에 꿰어야 해요." },
            { who: "soyul", text: "순서를 틀리면?" },
            { who: "harin", text: "책이 뒤집혀 묶입니다. 그러면 가운데를 찾을 수 없어요." },
            { who: "narr", text: "(카드가 흩어져 있다. 5, 2, 8, 1, 7, 3, 6, 4. 작은 것부터 꿰어야 한다.)" },
            { who: "soyul", text: "가운데가 왜 필요해?" },
            { who: "harin", text: "평균은 큰 값 하나에 끌려갑니다. 가운데 값은 순서만 봅니다." },
            { who: "yudam", text: "그래서 표에 중앙값도 넣었어요. 가운데 값 하나로 계산했죠." },
            { who: "harin", text: "유담 학생, 짝수 개면 가운데가 두 개입니다. 두 값의 평균을 씁니다." },
          ],
          hotspots: [
            {
              id: "order", x: 30, y: 42, label: "카드의 크기 순서", icon: "▭",
              lines: [
                { who: "narr", text: "(카드 여덟 장. 1, 2, 3, 4, 5, 6, 7, 8. 크기가 조금씩 다르다.)" },
                { who: "harin", text: "작은 것부터 꿰면 넷째와 다섯째가 가운데에 옵니다." },
                { who: "soyul", text: "4, 5." },
              ],
              found: "카드의 크기 순서 — 1부터 8. 넷째와 다섯째가 가운데.",
            },
            {
              id: "knots", x: 62, y: 50, label: "실의 매듭 위치", icon: "⌇",
              lines: [
                { who: "narr", text: "(실에 매듭이 다섯 개. 처음, 2.5, 4.5, 6.5, 끝.)" },
                { who: "harin", text: "매듭이 다섯 수의 자리입니다. 최솟값, Q1, 중앙값, Q3, 최댓값." },
                { who: "soyul", text: "2.5는 뭐야?" },
                { who: "harin", text: "아래쪽 절반의 가운데, 제1사분위수입니다." },
              ],
              found: "실의 매듭 위치 — 최솟값 · Q1 2.5 · 중앙값 4.5 · Q3 6.5 · 최댓값.",
            },
            {
              id: "middleMemo", x: 24, y: 64, label: "하린의 「가운데 두 개」 메모", icon: "▤",
              lines: [
                { who: "narr", text: "(메모. 「짝수 개면 가운데 두 개의 평균」. 그 아래 (4+5)÷2.)" },
                { who: "harin", text: "4와 5 사이에는 아무도 없습니다. 그래서 두 값의 한가운데를 씁니다." },
                { who: "soyul", text: "4.5. 사람이 없는데 값은 있어." },
                { who: "harin", text: "중앙값은 사람이 아니라 자리입니다." },
              ],
              found: "하린의 메모 — 「짝수 개면 가운데 두 개의 평균」 (4+5)÷2 = 4.5.",
            },
            {
              id: "boxBoard", x: 78, y: 32, label: "상자그림 판", icon: "▦",
              lines: [
                { who: "narr", text: "(벽에 상자그림이 걸려 있다. 상자 양 끝에 2.5와 6.5, 안에 세로선 하나.)" },
                { who: "harin", text: "상자는 Q1부터 Q3까지입니다. 수염이 최솟값과 최댓값이에요." },
                { who: "yudam", text: "상자 안의 선은 평균이라고 배웠는데요." },
                { who: "harin", text: "그건 틀린 기억입니다. 상자그림의 선은 중앙값이에요." },
              ],
              found: "상자그림 판 — 상자의 끝은 Q1·Q3, 안의 세로선은 중앙값.",
            },
            {
              id: "threadSpool", x: 48, y: 76, label: "실타래", icon: "◎",
              lines: [
                { who: "narr", text: "(실타래. 실이 팽팽하다. 순서를 틀리면 매듭이 풀린다.)" },
                { who: "harin", text: "한 번 풀리면 처음부터 다시 꿰어야 합니다. 그래서 천천히 꿰어요." },
              ],
              found: "실타래 — 순서를 틀리면 매듭이 풀려 처음부터 다시 꿴다.",
            },
          ],
          gate: {
            clues: ["order", "knots", "middleMemo"],
            nudge: [
              { who: "harin", text: "카드의 순서, 실의 매듭, 제 메모. 셋부터 봅시다." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "서가 잠금", sub: "THE SHELF LOCK", icon: "⌇",
            lead: "카드 1~8을 작은 것부터 꿰어 중앙값과 사분위수를 구합니다. 순서를 틀리면 책이 뒤집혀 묶이고 가운데를 잃습니다.",
            steps: [
              {
                type: "stitch",
                prompt: "카드를 작은 것부터 눌러 실에 꿰세요.",
                cards: [5, 2, 8, 1, 7, 3, 6, 4],
                order: [1, 2, 3, 4, 5, 6, 7, 8],
                wrong: { who: "harin", text: "순서가 틀리면 책이 뒤집혀 묶입니다. 가장 작은 카드부터 다시 골라 보세요." },
                doneText: "여덟 장이 순서대로 꿰였다. 넷째 4, 다섯째 5 — 가운데가 두 개다.",
              },
              {
                type: "stat",
                formula: "1, 2, 3, 4, 5, 6, 7, 8",
                prompt: "1부터 8까지의 중앙값은?",
                fields: [
                  { key: "med", label: "중앙값", answer: 4.5, example: "4.5",
                    traps: [{ v: 4, who: "harin", text: "4는 넷째 값입니다. 짝수 개면 가운데 두 수의 평균을 씁니다." }] },
                ],
                wrong: { who: "soyul", text: "가운데 두 값을 찾아. 둘이면 그 둘의 평균이 중앙값이야." },
              },
              {
                type: "stat",
                formula: "1 ~ 8 (Q1 2.5 · Q3 6.5)",
                prompt: "1부터 8까지의 사분위범위(Q3 − Q1)는?",
                fields: [
                  { key: "iqr", label: "사분위범위", answer: 4, example: "4",
                    traps: [{ v: 7, who: "harin", text: "7은 최댓값에서 최솟값을 뺀 값입니다. 사분위범위는 Q3 − Q1이에요." },
                            { v: 6.5, who: "harin", text: "6.5는 Q3입니다. Q1을 빼야 범위가 됩니다." }] },
                ],
                wrong: { who: "harin", text: "실의 두 매듭 사이를 재 보세요. 위쪽 사분위에서 아래쪽 사분위를 빼는 겁니다." },
              },
              {
                type: "choice",
                formula: "상자그림의 구조",
                prompt: "상자그림에서 상자의 왼쪽 끝이 나타내는 값은?",
                options: [
                  { text: "제1사분위수(Q1)", ok: true },
                  { text: "최솟값", who: "harin", feedback: "상자는 Q1부터 Q3까지입니다. 수염이 최솟값·최댓값이에요." },
                  { text: "평균", who: "harin", feedback: "상자그림에는 평균을 표시하지 않습니다. 상자의 끝은 사분위수예요." },
                  { text: "중앙값", who: "harin", feedback: "중앙값은 상자 안의 세로선입니다. 왼쪽 끝이 아니에요." },
                ],
              },
              {
                type: "choice",
                formula: "상자그림의 구조",
                prompt: "상자그림에서 상자 안의 세로선이 나타내는 값은?",
                options: [
                  { text: "중앙값", ok: true },
                  { text: "평균", who: "harin", feedback: "상자그림이 보여 주는 것은 중앙값입니다. 평균은 표시하지 않아요." },
                  { text: "제3사분위수(Q3)", who: "harin", feedback: "Q3는 상자의 오른쪽 끝입니다. 세로선이 아니에요." },
                  { text: "최빈값", who: "soyul", feedback: "최빈값은 상자그림에 안 나와. 가장 많이 나온 값이지 상자의 선이 아니야." },
                ],
              },
            ],
            wrong: { who: "harin", text: "먼저 카드를 순서대로 꿰어 보세요. 가운데가 어디인지 보여야 합니다." },
            solveLines: [
              { who: "harin", text: "중앙값 4.5. 사분위범위 4. 그리고 상자의 끝은 Q1, 선은 중앙값." },
              { who: "soyul", text: "상자그림이 다 보여 주네. 평균은 안 보여 주고." },
              { who: "harin", text: "그래서 순서를 지키는 그림입니다. 지우면 자리가 사라져요." },
              { who: "narr", text: "(여덟 장이 실에 가지런히 걸린다. 상자그림의 선이 중앙값 자리에 선다.)" },
              { who: "narr", text: "(서가 안쪽, 점 구름 판 앞으로 간다.)" },
            ],
            explanation: `
              <h4>중앙값 · 사분위수 · 상자그림</h4>
              <p>자료를 작은 것부터 늘어놓았을 때 가운데 값을 <b>중앙값</b>이라고 합니다.
              자료가 짝수 개면 가운데 두 값의 평균입니다.</p>
              <ul>
                <li>1, 2, 3, 4, 5, 6, 7, 8 → 가운데는 4와 5 → 중앙값 (4+5)÷2 = 4.5</li>
                <li>아래쪽 절반 1, 2, 3, 4의 가운데 → Q1 = 2.5</li>
                <li>위쪽 절반 5, 6, 7, 8의 가운데 → Q3 = 6.5</li>
                <li>사분위범위 = Q3 − Q1 = 6.5 − 2.5 = 4 (최댓값 − 최솟값 = 7이 아님)</li>
              </ul>
              <p><b>상자그림</b>에서 상자의 왼쪽 끝은 Q1, 오른쪽 끝은 Q3, 상자 안의 세로선은 중앙값입니다.
              수염의 끝이 최솟값과 최댓값이고, 평균은 표시하지 않습니다.</p>
              <p class="answer-line">정답 — 중앙값 4.5 · 사분위범위 4 · Q1 · 중앙값</p>`,
          },
          hints: [
            "카드를 작은 것부터 실에 꿰 봐. 순서가 틀리면 책이 뒤집혀 묶여.",
            "가운데를 찾아. 짝수 개면 가운데가 두 개야.",
            "실의 매듭이 다섯 군데야. 그게 최솟값·Q1·중앙값·Q3·최댓값의 자리야.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── ROOM 4 · 점 구름 판 ─────────────────────────── */
        {
          id: "s1r4", no: "05", name: "점 구름 판", nameEn: "THE SCATTER BOARD",
          topic: "산점도와 상관관계 · 인과", clock: "01:40", bg: "./assets/img/room-scatter.jpg",
          enter: [
            { who: "narr", text: "(점 구름 판. 벽에 점이 흩어진 판 두 장이 걸려 있다. 오른쪽 위로 향한다.)" },
            { who: "soyul", text: "이건 뭐야?" },
            { who: "harin", text: "산점도입니다. 두 가지를 함께 잰 값을 점으로 찍은 그림이에요." },
            { who: "yudam", text: "여덟 장을 읽으면 같은 모양이 보여요. 그래서 결말도 같은 거예요." },
            { who: "soyul", text: "같은 모양이라고 같은 원인은 아니야." },
            { who: "harin", text: "맞습니다. 상관관계는 함께 변한다는 것뿐입니다." },
            { who: "narr", text: "(판 옆에 두 반의 표가 있다. A반 평균 70·표준편차 3, B반 평균 70·표준편차 8.)" },
            { who: "soyul", text: "평균이 같으면 뭐가 달라?" },
            { who: "harin", text: "흩어진 정도가 다릅니다. 그걸 표준편차로 비교해요." },
          ],
          hotspots: [
            {
              id: "slope", x: 28, y: 38, label: "점 구름의 기울기", icon: "◮",
              lines: [
                { who: "narr", text: "(점들이 왼쪽 아래에서 오른쪽 위로 올라간다. 한 점씩 흔들리지만 방향은 하나다.)" },
                { who: "harin", text: "x가 커지면 y도 커지는 모양입니다. 양의 상관관계예요." },
                { who: "soyul", text: "반대면?" },
                { who: "harin", text: "오른쪽 아래로 내려가면 음의 상관관계입니다." },
              ],
              found: "점 구름의 기울기 — 오른쪽 위로 향한다. 양의 상관관계.",
            },
            {
              id: "sdTable", x: 66, y: 52, label: "두 반의 표준편차 표", icon: "▦",
              lines: [
                { who: "narr", text: "(표. A반 평균 70, 표준편차 3. B반 평균 70, 표준편차 8.)" },
                { who: "harin", text: "평균이 같으니 흩어짐만 비교하면 됩니다. 표준편차가 큰 쪽이 넓게 퍼져 있어요." },
                { who: "soyul", text: "B반." },
              ],
              found: "두 반의 표준편차 표 — A반 3, B반 8. B반이 더 넓게 퍼졌다.",
            },
            {
              id: "sameShape", x: 22, y: 62, label: "유담의 「같은 모양」 메모", icon: "▤",
              lines: [
                { who: "narr", text: "(메모. 「같은 모양은 같은 결말」. 유담의 활자처럼 반듯한 글씨.)" },
                { who: "yudam", text: "여덟 장의 인물이 같은 모양이었어요. 그래서 일곱 사람도 같은 모양이에요." },
                { who: "soyul", text: "모양이 같다고 사람이 같은 건 아니야." },
                { who: "harin", text: "상관관계와 인과관계는 다릅니다. 함께 변한다고 원인과 결과는 아니에요." },
              ],
              found: "유담의 메모 — 「같은 모양은 같은 결말」. 상관을 인과로 바꾼 계산.",
            },
            {
              id: "dotsTwo", x: 44, y: 72, label: "점 구름 두 벌", icon: "◌",
              lines: [
                { who: "narr", text: "(판 아래에 점 구름이 두 벌 겹쳐 있다. 하나는 좁고 하나는 넓다.)" },
                { who: "harin", text: "겹쳐 보면 흩어짐이 한눈에 보입니다. 평균은 같은데 폭이 달라요." },
              ],
              found: "점 구름 두 벌 — 평균은 같고 폭이 다르다. 겹쳐 보면 흩어짐이 보인다.",
            },
            {
              id: "stamp", x: 80, y: 30, label: "상관 도장", icon: "◉",
              lines: [
                { who: "narr", text: "(도장 세 개. 양, 음, 없음. 유담이 결말을 찍던 도장과 같은 활자다.)" },
                { who: "yudam", text: "모양을 찍으면 끝나요. 읽는 사람이 이해하니까요." },
                { who: "soyul", text: "이해하는 것과 정하는 건 달라." },
              ],
              found: "상관 도장 — 양·음·없음. 모양을 찍는 도장.",
            },
          ],
          gate: {
            clues: ["slope", "sdTable", "sameShape"],
            nudge: [
              { who: "harin", text: "점 구름의 기울기, 두 반의 표, 유담 학생의 메모. 셋부터 봅시다." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "판 잠금", sub: "THE BOARD LOCK", icon: "◮",
            lead: "점 구름을 겹쳐 상관과 흩어짐을 판정합니다. 모양을 원인으로 바꾸면 유담의 계산이 그대로 맞는 말이 됩니다.",
            steps: [
              {
                type: "scatter",
                prompt: "점 구름이 오른쪽 위로 향할 때, 두 값의 관계는?",
                shape: "up",
                points: [[8, 14], [16, 22], [24, 30], [30, 26], [38, 42], [46, 50], [54, 57], [62, 64], [70, 72], [78, 80]],
                options: [
                  { text: "양의 상관관계", ok: true },
                  { text: "음의 상관관계", who: "soyul", feedback: "오른쪽 위로 가면 둘 다 커지는 거야. 음은 오른쪽 아래로 내려갈 때고." },
                  { text: "상관관계가 없다", who: "harin", feedback: "방향이 한쪽으로 모여 있습니다. 흩어져 있기만 한 모양은 아니에요." },
                ],
              },
              {
                type: "choice",
                prompt: "\"상관관계가 있으면 원인과 결과도 있다.\" 이 문장은?",
                options: [
                  { text: "거짓", ok: true },
                  { text: "참", who: "harin", feedback: "상관관계는 함께 변한다는 것뿐입니다. 인과관계는 아니에요." },
                ],
              },
              {
                type: "scatter",
                prompt: "A반 평균 70·표준편차 3, B반 평균 70·표준편차 8. 더 흩어진 반은?",
                shape: "compare",
                sets: [
                  { name: "A반", mean: 70, sd: 3, seeds: [-1.5, -0.9, -0.4, -0.1, 0.2, 0.6, 1.0, 1.4] },
                  { name: "B반", mean: 70, sd: 8, seeds: [-1.6, -1.1, -0.5, -0.2, 0.3, 0.7, 1.2, 1.7] },
                ],
                options: [
                  { text: "B반", ok: true },
                  { text: "A반", who: "harin", feedback: "표준편차가 클수록 흩어져 있습니다. 8이 3보다 커요." },
                  { text: "두 반이 같다", who: "harin", feedback: "평균은 같지만 표준편차가 다릅니다. 흩어짐이 다르지 않을까요?" },
                ],
              },
            ],
            wrong: { who: "harin", text: "점 구름을 겹쳐 보고, 평균이 아니라 폭을 비교해 보세요." },
            solveLines: [
              { who: "harin", text: "양의 상관관계. 하지만 상관은 인과가 아닙니다. 그리고 B반이 더 흩어졌습니다." },
              { who: "soyul", text: "유담, 네 표는 모양만 봤어. 사람은 안 봤고." },
              { who: "yudam", text: "모양을 보면 충분해요. 여덟 장이 늘 그랬어요." },
              { who: "narr", text: "(점 구름 두 벌이 겹쳐지고, 넓은 쪽에 표시가 찍힌다. 판 잠금이 풀린다.)" },
              { who: "narr", text: "(점 구름 판을 지나 인쇄대 앞으로 돌아간다.)" },
            ],
            explanation: `
              <h4>산점도와 상관관계</h4>
              <p>두 값의 짝을 점으로 찍은 그림이 <b>산점도</b>입니다.</p>
              <ul>
                <li>오른쪽 위로 향하면 <b>양의 상관관계</b> — 한 값이 커지면 다른 값도 커진다</li>
                <li>오른쪽 아래로 향하면 <b>음의 상관관계</b></li>
                <li>방향이 없으면 상관관계가 없다</li>
              </ul>
              <p><b>상관관계는 인과관계가 아닙니다.</b> 두 값이 함께 변한다는 것뿐이고, 한쪽이 다른 쪽의 원인이라는 뜻은 아닙니다.
              점 구름의 모양을 보고 「같은 모양이니 같은 결말」이라고 계산하면, 관찰을 원인으로 바꾸는 실수가 됩니다.</p>
              <p>평균이 같을 때 흩어짐은 <b>표준편차</b>로 비교합니다. 표준편차가 클수록 넓게 퍼져 있습니다.
              A반 3, B반 8이면 B반이 더 흩어져 있습니다.</p>
              <p class="answer-line">정답 — 양의 상관관계 · 거짓 · B반</p>`,
          },
          hints: [
            "점 구름 두 벌을 겹쳐 봐. 어느 쪽이 더 넓게 퍼져 있지?",
            "평균이 같으면 흩어짐만 비교하면 돼. 흩어짐을 나타내는 수가 뭐지?",
            "유담의 메모 「같은 모양」을 봐. 같은 모양이라고 같은 원인은 아니야.",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── ROOM 5 · 인쇄대 ─────────────────────────── */
        {
          id: "s1r5", no: "06", name: "인쇄대", nameEn: "THE PRESS",
          topic: "마지막 면 · 계기판", clock: "03:30", bg: "./assets/img/room-press.jpg",
          enter: [
            { who: "narr", text: "(인쇄대. 마지막 면이 올라와 있다. 옆에 황동 계기판이 박혀 있다.)" },
            { who: "harin", text: "이제 일곱째 줄입니다. 그 줄이 찍히면 책은 완결됩니다." },
            { who: "soyul", text: "계기판은 왜 있어?" },
            { who: "harin", text: "유담 학생이 미리 새겨 둔 수가 있습니다. 계산이 맞아야 읽힙니다." },
            { who: "narr", text: "(계기판의 수가 긁혀 있다. 아직 읽히지 않는다.)" },
            { who: "yudam", text: "숫자 하나예요. 분산. 1부터 5까지의." },
            { who: "soyul", text: "그건 네가 계산한 거야. 우리가 확인해." },
            { who: "harin", text: "표준편차와 분산을 헷갈리면 계기판이 받지 않습니다. 나누는 자리를 보세요." },
          ],
          hotspots: [
            {
              id: "gauge2", x: 74, y: 62, label: "계기판", icon: "◉",
              lines: [
                { who: "narr", text: "(황동 계기판. 가운데 수가 긁혀 있다. 계산이 맞기 전에는 읽히지 않는다.)" },
                { who: "yudam", text: "분산만 받아요. 숫자 하나예요." },
                { who: "harin", text: "맞으면 검산용으로 읽습니다. 먼저 계산하세요." },
              ],
              linesAfter: [
                { who: "narr", text: "(긁힌 자리가 지워지고 수가 드러난다. 2.)" },
                { who: "harin", text: "계기판은 2를 받았습니다. 1부터 5까지의 분산입니다." },
              ],
              found: "계기판 — 수가 긁혀 있다. 이 방의 계산이 맞으면 드러난다.",
            },
            {
              id: "sixPrinted", x: 30, y: 40, label: "여섯 줄의 수", icon: "▤",
              lines: [
                { who: "narr", text: "(마지막 면에 여섯 줄. 한 줄에 한 사람. 일곱째 자리는 비어 있다.)" },
                { who: "soyul", text: "여섯. 일곱째가 없어." },
                { who: "harin", text: "여섯 줄은 이미 계산된 사람들입니다. 일곱째는 아직 표에 없어요." },
              ],
              found: "여섯 줄의 수 — 여섯 사람. 일곱째 자리가 비어 있다.",
            },
            {
              id: "seventhBlank", x: 52, y: 34, label: "일곱째 줄의 빈 자리", icon: "▢",
              lines: [
                { who: "narr", text: "(일곱째 줄 자리. 종이가 그 자리만 더 하얗다. 눌린 자국도 없다.)" },
                { who: "yudam", text: "찍힐 자리예요. 아직 안 찍혔을 뿐이죠." },
                { who: "soyul", text: "안 찍히면?" },
                { who: "yudam", text: "……찍혀야 해." },
              ],
              found: "일곱째 줄의 빈 자리 — 눌린 자국이 없다. 아직 아무것도 찍히지 않았다.",
            },
            {
              id: "chase", x: 44, y: 70, label: "활자 조판 쇠틀", icon: "▦",
              lines: [
                { who: "narr", text: "(쇠틀에 활자가 꽂혀 있다. 1부터 5까지의 수가 한 줄로.)" },
                { who: "harin", text: "1, 2, 3, 4, 5. 계기판의 계산과 같은 자료입니다." },
              ],
              found: "활자 조판 쇠틀 — 1, 2, 3, 4, 5. 계기판의 자료.",
            },
            {
              id: "dawnDawn", x: 86, y: 24, label: "동쪽 창", icon: "◫",
              lines: [
                { who: "narr", text: "(창밖이 옅어진다. 세 시 반. 배본까지 한 시간 반.)" },
                { who: "harin", text: "여기서 멈추면 내일 아침 이 줄이 학교에 붙습니다." },
              ],
              found: "동쪽 창 — 세 시 반. 배본까지 한 시간 반.",
            },
          ],
          gate: {
            clues: ["gauge2", "sixPrinted", "seventhBlank"],
            nudge: [
              { who: "harin", text: "계기판, 여섯 줄의 수, 일곱째 줄의 빈 자리. 셋부터 봅시다." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "계기판 잠금", sub: "THE GAUGE LOCK", icon: "◉",
            lead: "1, 2, 3, 4, 5의 표준편차와 다음 자료의 평균을 구해 계기판에 분산을 넣습니다. 못 넣으면 인쇄기가 마지막 면을 물어 갑니다.",
            steps: [
              {
                type: "stat",
                formula: "1, 2, 3, 4, 5",
                prompt: "1, 2, 3, 4, 5의 표준편차는? (√는 ‘√2’ 또는 ‘루트2’로 적어도 됩니다)",
                fields: [
                  { key: "sd", label: "표준편차", mode: "surd", answer: { k: 1, r: 2 }, answerText: "√2",
                    example: "√2",
                    traps: [{ v: 2, who: "harin", text: "2는 분산입니다. 표준편차는 분산의 양의 제곱근이에요." },
                            { v: 1.41, who: "harin", text: "1.41은 소수 둘째 자리에서 자른 값입니다. 셋째 자리까지 반올림해 적어 보세요." }] },
                ],
                wrong: { who: "soyul", text: "먼저 분산을 만들어. 편차를 제곱해 더하고 다섯으로 나눠." },
              },
              {
                type: "stat",
                formula: "1, 3, 5, 7, 9",
                prompt: "1, 3, 5, 7, 9의 평균은?",
                fields: [
                  { key: "m", label: "평균", answer: 5, example: "5",
                    traps: [{ v: 9, who: "harin", text: "9는 최댓값입니다. 합을 자료 수로 나눠야 평균이에요." },
                            { v: 25, who: "harin", text: "25는 합입니다. 자료 수 5로 나누세요." }] },
                ],
                wrong: { who: "harin", text: "다섯 값을 더한 뒤 5로 나눕니다." },
              },
              {
                type: "dial",
                prompt: "계기판 — 1, 2, 3, 4, 5의 분산",
                digits: 1, answer: 2,
                traps: [
                  { v: 5, who: "harin", text: "5는 평균입니다. 계기판은 분산만 받아요." },
                  { v: 0, who: "soyul", text: "0은 편차의 합이야. 분산은 제곱해서 더한 다음 나눠." },
                  { v: 4, who: "harin", text: "4는 가장 큰 편차의 제곱입니다. 제곱을 다 더해야 해요." },
                ],
                wrong: { who: "harin", text: "분산은 편차 제곱의 평균입니다. 합이 아니라 평균이에요. 계기판은 분산만 받습니다." },
              },
            ],
            wrong: { who: "harin", text: "분산부터 만들고, 표준편차는 그 제곱근입니다." },
            solveLines: [
              { who: "harin", text: "표준편차 √2. 평균 5. 그리고 계기판은 2." },
              { who: "soyul", text: "계기판이 2를 받았어." },
              { who: "harin", text: "분산입니다. 10을 나누지 않으면 계기판이 받지 않아요." },
              { who: "narr", text: "(계기판의 긁힌 자리가 지워지고 2가 드러난다. 인쇄대가 마지막 면을 물어 올린다.)" },
            ],
            explanation: `
              <h4>1~5의 분산과 표준편차</h4>
              <p>1, 2, 3, 4, 5는 평균이 3입니다. 편차는 −2, −1, 0, +1, +2이고 제곱하면 4, 1, 0, 1, 4입니다.</p>
              <ul>
                <li>편차 제곱의 합 = 10</li>
                <li>분산 = 10 ÷ 5 = <b>2</b> (나누지 않은 10은 합)</li>
                <li>표준편차 = √2 (≒ 1.414)</li>
              </ul>
              <p>1, 3, 5, 7, 9는 합이 25, 자료가 5개이므로 평균은 5입니다.
              계기판은 <b>분산</b>만 받습니다. 표준편차 1.414나 합 10이 아니라, 나눈 값 2입니다.</p>
              <p class="answer-line">정답 — 표준편차 √2 · 평균 5 · 계기판 2</p>`,
          },
          hints: [
            "계기판의 수는 긁혀 있어. 활자 쇠틀에 꽂힌 1부터 5까지가 어느 계산인지 찾아 봐.",
            "분산은 편차 제곱의 평균이야. 합이 아니라 평균.",
            "활자 쇠틀에 1부터 5까지 꽂혀 있어. 계기판은 그 자료의 분산만 받아.",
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
          { bg: "./assets/img/ending-normal-1.jpg", caption: "멈췄어. 아직 안 끝났어." },
          { bg: "./assets/img/ending-normal-2.jpg", caption: "제 줄은 왜 없죠?" },
        ],
        letterTitle: "취소선이 그어진 줄",
        letter: [
          "일곱 사람의 결말은 이미 계산되었다.",
          "같은 이야기는 같은 결말로 끝나기 때문이다.",
          "",
          "— 찍힌 줄. 빨간 펜으로 취소선이 그어져 있다.",
        ],
        note: "인쇄대가 물어 올린 마지막 면에 일곱째 줄이 찍혔다. 소율이 인쇄대 위의 빨간 펜으로 그 줄에 가로줄을 그어, 인쇄기가 멈췄다. 종이는 찢어지지 않았다. 하린은 그 선을 손끝으로 짚었다. 유담의 교정지 아래 여백은 아직 비어 있다. 평균은 편차의 합이 0이 되는 자리, 분산은 편차 제곱을 자료 수로 나눈 값 — 마지막 면을 멈춘 것은 그 두 줄이었다. 2단계에서 유담의 계산 — 유형이 같으면 결말도 같다 — 의 틀린 첫 줄을 찾는다.",
        outro: "새벽 네 시 사십 분. 배본까지 이십 분. 취소선은 그어졌지만, 그 줄은 아직 아무의 글씨도 아니다. 유담은 자기 교정지의 하얀 여백을 내려다본다.",
      },
      recap: [
        { title: "평균", body: "평균 = 자료의 합 ÷ 자료 수. 2, 4, 6, 8, 10 → 30 ÷ 5 = 6." },
        { title: "편차", body: "편차 = 값 − 평균. 부호가 있고, 편차의 합은 언제나 0." },
        { title: "분산", body: "분산 = 편차 제곱의 합 ÷ 자료 수. 2, 4, 6, 8 → 20 ÷ 4 = 5." },
        { title: "표준편차", body: "표준편차 = 분산의 양의 제곱근. 분산 5 → √5, 분산 2 → √2." },
        { title: "중앙값·사분위수", body: "짝수 개면 가운데 두 수의 평균. 1~8 → 중앙값 4.5, Q1 2.5, Q3 6.5, IQR 4." },
        { title: "상자그림", body: "상자의 끝은 Q1·Q3, 안의 세로선은 중앙값. 수염은 최솟값·최댓값." },
        { title: "상관과 인과", body: "오른쪽 위로 향하면 양의 상관. 상관관계가 있어도 인과관계는 아니다." },
      ],
    },

    /* ═══════════════════════════════ 2단계 ═══════════════════════════════ */
    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 유담의 계산",
      shortName: "유담의 계산",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 03:45", name: "교정지 뒷면", topic: "유담의 표 · 일곱째 줄" },
      finale: { kicker: "TRUE · 04:55", name: "마지막 면", topic: "일곱 줄 · 내가 쓴 마지막 줄" },
      rooms: [
        /* ─────────────────────────── 2-A · 나누지 않은 사람 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "나누지 않은 사람", nameEn: "THE UNDIVIDED",
          topic: "분산에서 나누기를 빠뜨리다", clock: "03:45", bg: "./assets/img/room-reverse.jpg",
          enter: [
            { who: "narr", text: "(교정지를 다시 펼친다. 시계가 03:45로 돌아간다.)" },
            { who: "narr", text: "(마지막 면의 취소선은 그대로 남아 있다. 유담의 계산을 처음부터 다시 따라가는 밤이다.)" },
            { who: "narr", text: "(교정지가 뒤집혀 있다. 뒷면에 유담의 표가 있다. 일곱 줄, 여섯 줄만 채워져 있다.)" },
            { who: "harin", text: "유담 학생의 계산입니다. 유형이 같으면 결말도 같다 — 여기서 시작해요." },
            { who: "soyul", text: "표에 일곱째 줄이 비어 있어." },
            { who: "yudam", text: "내 줄은 나중에 넣을게. 여섯 분이 먼저야." },
            { who: "soyul", text: "일곱째 줄은 네 줄이라며. 그런데 표에는 이름도 유형도 없어." },
            { who: "yudam", text: "…여섯 분을 다 계산하면 내 줄은 따라 나와. 계산은 끝났어." },
            { who: "harin", text: "따라 나온 줄은 표에 없습니다, 유담 학생. 표에 없으면 계산된 게 아닙니다." },
            { who: "harin", text: "나누기를 빠뜨린 자리가 있습니다. 합을 그대로 분산이라고 적었어요." },
            { who: "soyul", text: "합과 평균은 달라. 아까도 그랬어." },
            { who: "narr", text: "(교정지에 빨간 동그라미가 여럿. 유담이 스스로 표시한 자리다.)" },
            { who: "yudam", text: "동그라미는 내가 쳤어. 고치지는 않았지만." },
            { who: "soyul", text: "나누는 자리를 못 찾으면?" },
            { who: "harin", text: "합이 분산으로 찍힙니다. 흩어짐이 다섯 배가 돼요." },
          ],
          hotspots: [
            {
              id: "tableSeven", x: 30, y: 40, label: "유담의 표", icon: "▦",
              lines: [
                { who: "narr", text: "(일곱 줄짜리 표. 여섯 줄에 유형이 적혀 있고, 일곱째 줄은 비어 있다.)" },
                { who: "soyul", text: "이름이 없어." },
                { who: "yudam", text: "표에 없는 사람은 계산할 필요가 없어." },
                { who: "harin", text: "표에 없는 사람이 결말을 씁니다. 그게 이 장의 답이에요." },
                { who: "soyul", text: "유담. 일곱째 줄 칸이 비어 있어. 네 계산에 네 몫이 빠진 거야." },
                { who: "yudam", text: "…내 몫은 여섯 분 다음 줄로 정해져 있어." },
                { who: "harin", text: "표에 적히지 않은 줄은 계산되지 않은 줄입니다. 이 표에는 여섯 줄뿐이에요." },
              ],
              found: "유담의 표 — 일곱 줄 중 여섯 줄만 채워져 있다. 일곱째는 이름도 없다.",
            },
            {
              id: "sumCircle", x: 62, y: 52, label: "합에 그어진 동그라미", icon: "◯",
              lines: [
                { who: "narr", text: "(「40」에 빨간 동그라미. 옆에 「분산」이라고 적혀 있다.)" },
                { who: "harin", text: "40은 편차 제곱의 합입니다. 자료 수로 나눠야 분산이에요." },
                { who: "yudam", text: "나누면 달라지나요?" },
                { who: "harin", text: "달라집니다. 40과 나눈 값은 다른 수예요." },
              ],
              found: "합에 그어진 동그라미 — 40을 분산이라고 적었다. 나누지 않았다.",
            },
            {
              id: "countFive", x: 24, y: 64, label: "자료 수 표시", icon: "▭",
              lines: [
                { who: "narr", text: "(표 옆에 「다섯」이라고 적혀 있다. 자료의 수다.)" },
                { who: "harin", text: "나누는 수가 여기 적혀 있습니다. 자료가 다섯이면 다섯으로 나눠요." },
                { who: "soyul", text: "적어 놓고 안 나눴어." },
              ],
              found: "자료 수 표시 — 다섯. 나누는 수가 적혀 있는데 나누지 않았다.",
            },
            {
              id: "foldBack", x: 48, y: 72, label: "접힌 교정지", icon: "▤",
              lines: [
                { who: "narr", text: "(교정지가 네 번 접혀 있다. 접힌 자리에 0, 2, 4, 6, 8이 보인다.)" },
                { who: "harin", text: "이 자료로 다시 계산해 봅시다. 접는 자리가 곧 나누는 자리예요." },
              ],
              found: "접힌 교정지 — 0, 2, 4, 6, 8. 접는 자리가 나누는 자리.",
            },
            {
              id: "redLamp", x: 82, y: 30, label: "빨간 등", icon: "◉",
              lines: [
                { who: "narr", text: "(인쇄기 위의 빨간 등이 켜져 있다. 아직 면을 물지 않았다.)" },
                { who: "soyul", text: "시간이 없어." },
              ],
              found: "빨간 등 — 인쇄기가 아직 면을 물지 않았다.",
            },
          ],
          gate: {
            clues: ["tableSeven", "sumCircle", "countFive"],
            nudge: [
              { who: "harin", text: "유담 학생의 표, 합에 그어진 동그라미, 자료 수 표시. 셋부터 봅시다." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "나누지 않은 사람", sub: "THE UNDIVIDED", icon: "▦",
            lead: "유담의 계산에서 빠진 나누기를 되돌립니다. 접는 칸 수가 나누는 수입니다. 못 되돌리면 일곱 줄이 합계인 채로 찍힙니다.",
            steps: [
              {
                type: "fold",
                prompt: "0, 2, 4, 6, 8의 편차 제곱합 40을 몇 칸으로 접어야 하나요?",
                squares: [16, 4, 0, 4, 16],
                total: 40,
                target: 5,
                labels: ["−4의 제곱", "−2의 제곱", "0의 제곱", "+2의 제곱", "+4의 제곱"],
                unit: "칸",
                doneText: "다섯 칸으로 접혔다. 한 칸에 8 — 분산 8.",
                wrong: { who: "harin", text: "자료가 몇 개였는지 세어 보세요. 0, 2, 4, 6, 8을 하나씩 짚으면 됩니다." },
                notMoved: { who: "harin", text: "먼저 종이를 접어 보세요. 유담 학생이 빠뜨린 자리입니다." },
              },
              {
                type: "stat",
                formula: "0, 2, 4, 6, 8 (합 40)",
                prompt: "0, 2, 4, 6, 8의 분산은?",
                fields: [
                  { key: "v", label: "분산", answer: 8, example: "8",
                    traps: [{ v: 40, who: "harin", text: "40은 편차 제곱의 합입니다. 자료 수로 나눠야 분산이 돼요." }] },
                ],
                wrong: { who: "soyul", text: "40은 아직 합이야. 접는 칸 수만큼 나눠." },
              },
              {
                type: "stat",
                formula: "3, 4, 5, 6, 7 (합 10)",
                prompt: "3, 4, 5, 6, 7의 분산은?",
                fields: [
                  { key: "v2", label: "분산", answer: 2, example: "2",
                    traps: [{ v: 10, who: "harin", text: "10은 편차 제곱의 합입니다. 다섯으로 나눈 값이 분산이에요." }] },
                ],
                wrong: { who: "harin", text: "평균 5에서 뺀 편차를 제곱해 더하고, 자료 수 5로 나눕니다." },
              },
            ],
            wrong: { who: "harin", text: "나누는 자리를 보세요. 접는 칸 수가 나누는 수입니다." },
            solveLines: [
              { who: "harin", text: "분산 8, 그리고 2. 나누면 달라집니다." },
              { who: "soyul", text: "40과 8은 다른 수야. 유담, 네 표는 40이었어." },
              { who: "yudam", text: "……나누는 자리를 빠뜨렸네." },
              { who: "narr", text: "(교정지의 40에 빨간 사선이 그어지고, 그 옆에 8이 적힌다.)" },
              { who: "narr", text: "(교정지 뒷면을 덮고 작업대로 간다.)" },
            ],
            explanation: `
              <h4>나누기를 빠뜨린 분산</h4>
              <p>분산은 <b>편차 제곱의 합을 자료 수로 나눈 값</b>입니다.</p>
              <ul>
                <li>0, 2, 4, 6, 8 → 평균 4, 편차 −4, −2, 0, +2, +4 → 제곱 16, 4, 0, 4, 16 → 합 40</li>
                <li>분산 = 40 ÷ 5 = <b>8</b> (40은 합)</li>
                <li>3, 4, 5, 6, 7 → 평균 5, 편차 −2, −1, 0, +1, +2 → 제곱 합 10 → 분산 = 10 ÷ 5 = 2</li>
              </ul>
              <p>합을 분산이라고 부르면 흩어짐이 다섯 배로 커집니다. 유담의 표에서 결말이 커진 것도
              나누기를 빠뜨린 자리에서 시작합니다.</p>
              <p class="answer-line">정답 — 분산 8 · 분산 2</p>`,
          },
          hints: [
            "접힌 교정지의 수 0, 2, 4, 6, 8을 세어 봐. 칸이 몇 개지?",
            "합 40을 칸 수로 나눈 값과 그대로 둔 값이 어떻게 다른지 봐.",
            "유담이 표 옆에 적어 둔 나누는 수를 봐. 적어 놓고 나누지 않았어.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── 2-B · 같은 이름의 두 수 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "같은 이름의 두 수", nameEn: "THE TWO NUMBERS WITH ONE NAME",
          topic: "분산과 표준편차를 같은 수로 쓰다", clock: "04:00", bg: "./assets/img/room-twins.jpg",
          enter: [
            { who: "narr", text: "(작업대. 같은 이름표 두 장이 나란히 붙어 있다. 둘 다 「흩어짐」.)" },
            { who: "soyul", text: "이름이 같아." },
            { who: "harin", text: "분산과 표준편차는 다른 수입니다. 이름표만 같아요." },
            { who: "yudam", text: "둘 다 흩어짐이잖아요." },
            { who: "harin", text: "넓이와 한 변은 다릅니다. 넓이가 8이어도 한 변은 8이 아니에요." },
            { who: "soyul", text: "분산 8에 뿌리를 씌우면 8보다 작아져." },
            { who: "narr", text: "(작업대 위에 √ 모양 각인이 있다. 누군가 뿌리만 새겨 두었다.)" },
            { who: "yudam", text: "내 계산에는 뿌리가 없어. 그냥 8이었어." },
            { who: "soyul", text: "뿌리를 두 번 씌우면?" },
            { who: "harin", text: "한 번이면 한 변이지만, 두 번이면 다른 수가 됩니다. 단위도 맞지 않아요." },
          ],
          hotspots: [
            {
              id: "twinTags", x: 30, y: 42, label: "같은 이름표 두 장", icon: "▭",
              lines: [
                { who: "narr", text: "(「흩어짐」이라는 이름표가 두 장. 한 장은 넓이, 한 장은 한 변.)" },
                { who: "harin", text: "같은 이름으로 부르면 계산이 섞입니다. 단위가 다르니까요." },
              ],
              found: "같은 이름표 두 장 — 분산은 넓이, 표준편차는 한 변.",
            },
            {
              id: "sqrtStamp", x: 62, y: 50, label: "√ 각인", icon: "√",
              lines: [
                { who: "narr", text: "(작업대에 √ 모양 각인이 찍혀 있다. 옆에 「한 번만」.)" },
                { who: "harin", text: "표준편차를 만들 때 뿌리는 한 번만 씌웁니다. 두 번 씌우면 다른 수가 돼요." },
              ],
              found: "√ 각인 — 뿌리는 한 번만. 표준편차는 분산의 양의 제곱근.",
            },
            {
              id: "eightSlip", x: 24, y: 62, label: "8이 적힌 종이", icon: "▤",
              lines: [
                { who: "narr", text: "(종이에 8. 그 옆에 작게 「분산」. 표준편차 칸에도 같은 8이 적혀 있다.)" },
                { who: "soyul", text: "같은 수를 두 칸에 썼어." },
                { who: "harin", text: "표준편차가 분산과 같아지려면 흩어짐이 0이거나 1일 때뿐입니다." },
              ],
              found: "8이 적힌 종이 — 분산과 표준편차 칸에 같은 수를 적었다.",
            },
            {
              id: "zeroCase", x: 46, y: 74, label: "0의 경우", icon: "◌",
              lines: [
                { who: "narr", text: "(작업대 아래에 0이 크게 적혀 있다. 「흩어짐이 없을 때」.)" },
                { who: "harin", text: "편차가 모두 0이면 분산도 0, 표준편차도 0입니다. 흩어짐이 없을 때의 경우예요." },
              ],
              found: "0의 경우 — 흩어짐이 없으면 분산도 표준편차도 0이다.",
            },
            {
              id: "clockTwo", x: 84, y: 26, label: "인쇄기의 시계", icon: "◷",
              lines: [
                { who: "narr", text: "(네 시. 배본까지 한 시간.)" },
                { who: "soyul", text: "한 시간 안에 고쳐." },
              ],
              found: "인쇄기의 시계 — 네 시. 배본까지 한 시간.",
            },
          ],
          gate: {
            clues: ["twinTags", "sqrtStamp", "eightSlip"],
            nudge: [
              { who: "harin", text: "같은 이름표 두 장, √ 각인, 8이 적힌 종이. 셋부터 봅시다." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "같은 이름의 두 수", sub: "THE TWO NUMBERS", icon: "√",
            lead: "분산에서 표준편차를 만듭니다. 뿌리는 한 번만. 두 수를 같은 이름으로 두면 결말의 크기가 부풀어 찍힙니다.",
            steps: [
              {
                type: "stat",
                formula: "0, 2, 4, 6, 8 (분산 8)",
                prompt: "0, 2, 4, 6, 8의 표준편차는? (√는 ‘2√2’ 또는 ‘2루트2’로 적어도 됩니다)",
                fields: [
                  { key: "sd", label: "표준편차", mode: "surd", answer: { k: 2, r: 2 }, answerText: "2√2",
                    example: "2√2",
                    traps: [{ v: 8, who: "harin", text: "8은 분산입니다. 표준편차는 그 제곱근이에요. 뿌리를 한 번 씌워 보세요." },
                            { v: Math.SQRT2, who: "harin", text: "√2는 √8과 다른 수입니다. 8을 4 × 2로 나눠 뿌리를 풀어 보세요." }] },
                ],
                wrong: { who: "soyul", text: "분산 8에 뿌리를 한 번만 씌워. 8은 4 곱하기 2야." },
              },
              {
                type: "stat",
                formula: "3, 4, 5, 6, 7 (분산 2)",
                prompt: "3, 4, 5, 6, 7의 표준편차는?",
                fields: [
                  { key: "sd2", label: "표준편차", mode: "surd", answer: { k: 1, r: 2 }, answerText: "√2",
                    example: "√2",
                    traps: [{ v: 2, who: "harin", text: "분산 2의 제곱근입니다. 분산과 같은 수가 아니에요." }] },
                ],
                wrong: { who: "harin", text: "분산 2에 뿌리를 한 번만 씌웁니다." },
              },
            ],
            wrong: { who: "harin", text: "분산과 표준편차는 다른 수입니다. 뿌리를 한 번 씌우세요." },
            solveLines: [
              { who: "harin", text: "2√2, 그리고 √2." },
              { who: "soyul", text: "유담, 네 8은 분산이야. 표준편차는 2√2." },
              { who: "yudam", text: "같은 이름으로 부르니까 같은 수인 줄 알았어." },
              { who: "narr", text: "(이름표 두 장이 갈라진다. 한 장에 √가 찍힌다.)" },
              { who: "narr", text: "(작업대를 지나 쪽맞춤 서가로 간다.)" },
            ],
            explanation: `
              <h4>분산과 표준편차는 다른 수</h4>
              <p>표준편차는 <b>분산의 양의 제곱근</b>입니다.</p>
              <ul>
                <li>분산 8 → 표준편차 √8 = 2√2 (≒ 2.828)</li>
                <li>분산 2 → 표준편차 √2 (≒ 1.414)</li>
                <li>분산이 0 또는 1일 때만 분산과 표준편차가 같습니다(0=√0, 1=√1).</li>
              </ul>
              <p>8 = 4 × 2이므로 √8 = 2√2입니다. 뿌리를 두 번 씌우거나 생략하면 다른 수가 됩니다.
              분산은 넓이, 표준편차는 한 변이라서 값의 단위가 같아집니다.</p>
              <p class="answer-line">정답 — 2√2 · √2</p>`,
          },
          hints: [
            "작업대의 이름표 두 장을 봐. 둘 다 「흩어짐」인데 단위가 달라.",
            "분산에 뿌리를 한 번 씌운 값이 표준편차야. 두 번 씌우면 어떻게 되지?",
            "√ 각인 옆에 「한 번만」이라고 적혀 있어.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── 2-C · 가운데 두 개 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "가운데 두 개", nameEn: "THE MIDDLE TWO",
          topic: "짝수 개의 중앙값 · 사분위수", clock: "04:15", bg: "./assets/img/room-shelf.jpg",
          enter: [
            { who: "narr", text: "(쪽맞춤 서가. 카드가 열 장으로 늘었다. 1부터 10.)" },
            { who: "harin", text: "유담 학생의 표에는 중앙값이 5로 적혀 있습니다. 1부터 10인데요." },
            { who: "yudam", text: "가운데가 5예요. 다섯 번째니까." },
            { who: "soyul", text: "다섯 번째는 가운데가 아니야. 열 개니까." },
            { who: "harin", text: "짝수 개면 가운데가 두 개입니다. 그 둘의 평균을 씁니다." },
            { who: "yudam", text: "그럼 5.5… 반올림하면 5 아니에요?" },
            { who: "soyul", text: "반올림은 네 계산이야. 값은 5.5." },
            { who: "yudam", text: "반올림하면… 안 되나요?" },
            { who: "harin", text: "중앙값이 자리를 잃습니다. 상자의 선이 엉뚱한 값을 가리켜요." },
            { who: "narr", text: "(카드가 실에 걸려 있다. 다섯째와 여섯째 사이가 벌어져 있다.)" },
          ],
          hotspots: [
            {
              id: "tenCards", x: 30, y: 42, label: "열 장의 카드", icon: "▭",
              lines: [
                { who: "narr", text: "(카드 열 장. 1부터 10. 다섯째 5와 여섯째 6 사이가 조금 벌어져 있다.)" },
                { who: "harin", text: "짝수 개면 그 사이가 가운데입니다. 한 장을 고르면 가운데가 아니에요." },
              ],
              found: "열 장의 카드 — 다섯째 5와 여섯째 6 사이가 가운데.",
            },
            {
              id: "halfGap", x: 62, y: 52, label: "벌어진 틈", icon: "◌",
              lines: [
                { who: "narr", text: "(5와 6 사이의 틈. 그 아래 ( + )÷2 라는 식이 연필로 적혀 있고, 답 자리는 비어 있다.)" },
                { who: "soyul", text: "누가 적었어?" },
                { who: "harin", text: "제가 적었습니다. 가운데 두 값을 넣는 자리예요. 아직 비워 두었어요." },
              ],
              found: "벌어진 틈 — 가운데 두 수를 더해 둘로 나누는 식. 답은 비어 있다.",
            },
            {
              id: "q3Note", x: 24, y: 64, label: "제3사분위수 메모", icon: "▤",
              lines: [
                { who: "narr", text: "(메모. 「위쪽 절반 5, 6, 7, 8의 가운데」.)" },
                { who: "harin", text: "1부터 8의 위쪽 절반은 5, 6, 7, 8입니다. 그 가운데를 다시 재 봅시다." },
                { who: "harin", text: "7로 적으면 한 칸 밀린 값이에요." },
                { who: "yudam", text: "7이 더 자연스러운데요." },
                { who: "harin", text: "자연스러운 것과 가운데인 것은 다릅니다." },
              ],
              found: "제3사분위수 메모 — 위쪽 절반 5, 6, 7, 8의 가운데. 7은 한 칸 밀린 값.",
            },
            {
              id: "roundedSlip", x: 46, y: 74, label: "반올림한 종이", icon: "▤",
              lines: [
                { who: "narr", text: "(종이에 5라고 적고 옆에 작게 「반올림」. 유담의 글씨다.)" },
                { who: "yudam", text: "읽기 좋으라고." },
                { who: "soyul", text: "읽기 좋은 것과 맞는 건 달라." },
              ],
              found: "반올림한 종이 — 5.5를 5로 반올림했다.",
            },
            {
              id: "threadEnd", x: 82, y: 28, label: "실의 끝", icon: "⌇",
              lines: [
                { who: "narr", text: "(실 끝이 아직 매지 않았다. 마지막 매듭이 풀려 있다.)" },
                { who: "harin", text: "값을 정확히 쓰면 매듭을 맬 수 있습니다." },
              ],
              found: "실의 끝 — 마지막 매듭이 풀려 있다.",
            },
          ],
          gate: {
            clues: ["tenCards", "halfGap", "q3Note"],
            nudge: [
              { who: "harin", text: "열 장의 카드, 벌어진 틈, 제3사분위수 메모. 셋부터 봅시다." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "가운데 두 개", sub: "THE MIDDLE TWO", icon: "▭",
            lead: "짝수 개의 중앙값과 사분위수를 정확한 값으로 적습니다. 반올림하면 중앙값이 자리를 잃고 상자의 선이 사람을 가리키지 못합니다.",
            steps: [
              {
                type: "stat",
                formula: "1, 2, 3, 4, 5, 6, 7, 8, 9, 10",
                prompt: "1부터 10까지의 중앙값은?",
                fields: [
                  { key: "med", label: "중앙값", answer: 5.5, example: "5.5",
                    traps: [{ v: 5, who: "harin", text: "5는 다섯째 값입니다. 짝수 개면 가운데 두 수의 평균이고, 반올림하지 않아요." },
                            { v: 6, who: "harin", text: "6은 여섯째 값입니다. 다섯째와 여섯째 사이가 가운데예요." }] },
                ],
                wrong: { who: "soyul", text: "다섯째와 여섯째 사이를 봐. 두 수의 평균이야." },
              },
              {
                type: "stat",
                formula: "1 ~ 8 (위쪽 절반 5, 6, 7, 8)",
                prompt: "1부터 8까지의 제3사분위수(Q3)는?",
                fields: [
                  { key: "q3", label: "제3사분위수", answer: 6.5, example: "6.5",
                    traps: [{ v: 7, who: "harin", text: "7은 일곱째 값입니다. 위쪽 절반 5, 6, 7, 8의 가운데를 다시 찾아보세요." }] },
                ],
                wrong: { who: "harin", text: "위쪽 절반의 가운데가 Q3입니다. 1부터 8의 위쪽 절반을 적어 보세요." },
              },
            ],
            wrong: { who: "harin", text: "가운데를 찾을 때는 개수를 먼저 세세요. 짝수면 두 개입니다." },
            solveLines: [
              { who: "harin", text: "중앙값 5.5, Q3 6.5." },
              { who: "soyul", text: "반올림하면 값이 사라져. 자리가 없어져." },
              { who: "yudam", text: "반올림해도 결말은 같을 거라고 생각했어." },
              { who: "narr", text: "(실의 마지막 매듭이 5.5와 6.5 자리에 묶인다.)" },
              { who: "narr", text: "(서가 안쪽, 점 구름 판으로 간다.)" },
            ],
            explanation: `
              <h4>짝수 개의 중앙값과 사분위수</h4>
              <p>자료가 짝수 개면 가운데가 두 개입니다. 그 두 값의 평균이 중앙값입니다.</p>
              <ul>
                <li>1~10 → 다섯째 5, 여섯째 6 → 중앙값 (5+6)÷2 = 5.5</li>
                <li>1~8 → 아래쪽 절반 1, 2, 3, 4 → Q1 = 2.5</li>
                <li>1~8 → 위쪽 절반 5, 6, 7, 8 → Q3 = (6+7)÷2 = 6.5</li>
              </ul>
              <p>5.5를 5로 반올림하면 중앙값이 아니라 다섯째 값이 됩니다. 중앙값은 자리이고, 자리는 반올림하지 않습니다.</p>
              <p class="answer-line">정답 — 중앙값 5.5 · Q3 6.5</p>`,
          },
          hints: [
            "카드가 열 장이야. 가운데가 몇 번째와 몇 번째 사이인지 세어 봐.",
            "가운데 두 값의 평균이 중앙값이야. 반올림은 하지 않아.",
            "위쪽 절반 5, 6, 7, 8을 적어 봐. 그 가운데가 Q3야.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── 2-D · 변형 방 · 상자와 두 반 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "변형 방 · 상자와 두 반", nameEn: "THE VARIED ROOM",
          topic: "상자그림의 끝 · 같은 표준편차", clock: "04:30", bg: "./assets/img/room-scatter.jpg",
          enter: [
            { who: "narr", text: "(점 구름 판. 이번에는 상자그림 하나와 두 반의 표가 나란히 있다.)" },
            { who: "harin", text: "같은 기믹, 다른 수입니다. 상자와 두 반." },
            { who: "yudam", text: "A반이 평균이 높으니까 A반이 더 흩어졌겠죠." },
            { who: "soyul", text: "평균이 높은 것과 흩어진 건 달라." },
            { who: "harin", text: "표준편차를 보세요. 두 반 다 3입니다." },
            { who: "yudam", text: "그럼… 같은가요?" },
            { who: "soyul", text: "평균은 자리를 옮기고, 흩어짐은 폭이야." },
            { who: "yudam", text: "폭이 같으면 결말도 같아요?" },
            { who: "harin", text: "폭이 같으면 흩어짐만 같습니다. 결말은 아직 표에 없어요." },
            { who: "narr", text: "(상자 하나가 벽에 걸려 있다. 오른쪽 끝에 이름표 자리가 비어 있다.)" },
          ],
          hotspots: [
            {
              id: "boxRight", x: 30, y: 42, label: "상자의 오른쪽 끝", icon: "▦",
              lines: [
                { who: "narr", text: "(상자의 오른쪽 끝에 이름표 자리가 비어 있다. 최댓값과 Q3 중 하나를 골라야 한다.)" },
                { who: "harin", text: "상자는 Q1부터 Q3까지입니다. 수염이 최댓값이에요." },
              ],
              found: "상자의 오른쪽 끝 — Q3 자리. 수염 끝이 최댓값.",
            },
            {
              id: "twoClasses", x: 62, y: 52, label: "두 반의 표", icon: "▭",
              lines: [
                { who: "narr", text: "(A반 평균 70·표준편차 3. B반 평균 65·표준편차 3.)" },
                { who: "harin", text: "평균이 달라도 표준편차가 같으면 흩어짐은 같습니다." },
                { who: "yudam", text: "평균이 높으면 더 퍼진 것처럼 보여요." },
                { who: "harin", text: "자리를 옮긴 것과 폭이 넓어진 것은 다릅니다." },
              ],
              found: "두 반의 표 — A반 70·3, B반 65·3. 표준편차가 같다.",
            },
            {
              id: "shiftedRows", x: 24, y: 62, label: "옮겨진 줄", icon: "◫",
              lines: [
                { who: "narr", text: "(두 반의 점을 겹쳐 놓으면 한쪽이 옆으로 옮겨진 모양이다. 폭은 같다.)" },
                { who: "soyul", text: "옆으로 옮긴 거네." },
              ],
              found: "옮겨진 줄 — 한쪽이 옆으로 옮겨졌다. 폭은 같다.",
            },
            {
              id: "boxWhisker", x: 46, y: 74, label: "수염의 길이", icon: "⌇",
              lines: [
                { who: "narr", text: "(수염이 양쪽으로 길게 뻗어 있다. 최솟값과 최댓값까지.)" },
                { who: "harin", text: "수염은 상자 밖의 값을 보여 줍니다. 상자의 끝과 다릅니다." },
              ],
              found: "수염의 길이 — 최솟값과 최댓값까지. 상자의 끝과 다르다.",
            },
            {
              id: "dawnFive", x: 84, y: 26, label: "동쪽 창", icon: "◫",
              lines: [
                { who: "narr", text: "(네 시 반. 창이 옅다. 배본까지 삼십 분.)" },
                { who: "soyul", text: "마지막 줄만 남았어." },
              ],
              found: "동쪽 창 — 네 시 반. 배본까지 삼십 분.",
            },
          ],
          gate: {
            clues: ["boxRight", "twoClasses", "shiftedRows"],
            nudge: [
              { who: "harin", text: "상자의 오른쪽 끝, 두 반의 표, 옮겨진 줄. 셋부터 봅시다." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "변형 방", sub: "THE VARIED ROOM", icon: "▦",
            lead: "같은 기믹, 다른 수. 상자의 끝과 사분위범위, 두 반의 흩어짐을 판정합니다. 상자 끝과 수염을 섞으면 사분위범위가 뒤집혀 찍힙니다.",
            steps: [
              {
                type: "choice",
                formula: "상자그림의 구조",
                prompt: "상자그림에서 상자의 오른쪽 끝이 나타내는 값은?",
                options: [
                  { text: "제3사분위수(Q3)", ok: true },
                  { text: "최댓값", who: "harin", feedback: "최댓값은 수염의 오른쪽 끝입니다. 상자의 끝은 Q3예요." },
                  { text: "평균", who: "harin", feedback: "상자그림에는 평균을 표시하지 않습니다." },
                  { text: "중앙값", who: "harin", feedback: "중앙값은 상자 안의 세로선입니다." },
                ],
              },
              {
                type: "scatter",
                prompt: "평균 70·표준편차 3인 A반과 평균 65·표준편차 3인 B반. 더 흩어진 반은?",
                shape: "compare",
                sets: [
                  { name: "A반", mean: 70, sd: 3, seeds: [-1.4, -0.9, -0.3, 0.0, 0.4, 0.8, 1.2, 1.5] },
                  { name: "B반", mean: 65, sd: 3, seeds: [-1.5, -1.0, -0.4, 0.1, 0.3, 0.7, 1.1, 1.6] },
                ],
                options: [
                  { text: "두 반이 같다", ok: true },
                  { text: "A반", who: "soyul", feedback: "평균이 높을 뿐이야. 폭은 표준편차가 정해. 둘 다 3이야." },
                  { text: "B반", who: "soyul", feedback: "B반은 평균이 낮을 뿐이야. 흩어짐은 표준편차를 봐." },
                ],
              },
              {
                type: "stat",
                formula: "최솟값 55 · Q1 62 · 중앙값 68 · Q3 74 · 최댓값 90",
                prompt: "이 상자그림의 사분위범위는?",
                fields: [
                  { key: "iqr", label: "사분위범위", answer: 12, example: "12",
                    traps: [{ v: 35, who: "harin", text: "35는 최댓값에서 최솟값을 뺀 값입니다. 수염 전체를 잰 거예요." },
                            { v: 74, who: "harin", text: "74는 Q3입니다. 상자 오른쪽 끝 하나만으로는 범위가 되지 않아요." },
                            { v: 6, who: "harin", text: "6은 중앙값에서 Q1을 뺀 값입니다. 사분위범위는 상자의 양 끝을 뺍니다." }] },
                ],
                wrong: { who: "harin", text: "상자의 두 끝을 찾아 빼세요. 수염 끝이 아니라 상자 끝입니다." },
              },
            ],
            wrong: { who: "harin", text: "상자의 끝과 수염의 끝을 구별하고, 흩어짐은 표준편차로 비교하세요." },
            solveLines: [
              { who: "harin", text: "상자의 오른쪽 끝은 Q3. 두 반의 흩어짐은 같습니다. 그리고 사분위범위는 12." },
              { who: "soyul", text: "평균은 자리를 옮긴 거야. 폭은 그대로." },
              { who: "yudam", text: "난 평균이 높으면 더 넓다고 생각했어." },
              { who: "narr", text: "(상자의 오른쪽 끝에 Q3 이름표가 꽂힌다. 두 점 구름의 폭이 같다.)" },
              { who: "narr", text: "(점 구름 판을 지나 마지막 면 앞으로 간다.)" },
            ],
            explanation: `
              <h4>상자의 끝과 흩어짐의 비교</h4>
              <p>상자그림에서 상자의 오른쪽 끝은 <b>제3사분위수(Q3)</b>입니다. 수염의 오른쪽 끝이 최댓값입니다.</p>
              <p>두 집단을 비교할 때 평균이 다르면 자리가 다른 것이고, 흩어짐은 <b>표준편차</b>로 비교합니다.</p>
              <ul>
                <li>A반 평균 70·표준편차 3, B반 평균 65·표준편차 3 → 흩어짐은 같다</li>
                <li>A반 평균 70·표준편차 3, B반 평균 70·표준편차 8 → B반이 더 흩어졌다</li>
              </ul>
              <p>사분위범위는 상자의 양 끝, 곧 Q3 − Q1입니다. 최솟값 55 · Q1 62 · 중앙값 68 · Q3 74 · 최댓값 90이면
              사분위범위 = 74 − 62 = <b>12</b>입니다. 수염 전체(90 − 55 = 35)를 빼면 범위가 아니라 극단값 사이의 거리가 됩니다.</p>
              <p class="answer-line">정답 — 제3사분위수 · 두 반이 같다 · 12</p>`,
          },
          hints: [
            "상자의 오른쪽 끝과 수염 끝이 각각 무엇인지 봐.",
            "두 반의 표준편차를 나란히 놓고 봐. 평균이 다른 것과 폭이 다른 것은 별개야.",
            "사분위범위는 상자의 두 끝을 빼. 수염 끝까지 재면 다른 수가 돼.",
          ],
          next: "s2r5",
        },

        /* ─────────────────────────── 2-E · 마지막 면 ─────────────────────────── */
        {
          id: "s2r5", no: "05", name: "마지막 면", nameEn: "THE LAST PAGE",
          topic: "표본에 없는 사람 · 진엔딩", clock: "04:50", bg: "./assets/img/room-lastpage.jpg",
          enter: [
            { who: "narr", text: "(마지막 면. 옆에 유담의 표가 있다. 일곱 줄 중 여섯 줄에 이름이 있고, 일곱째 줄은 비어 있다.)" },
            { who: "harin", text: "유담 학생. 표를 다시 봅시다. 줄이 몇 개입니까?" },
            { who: "yudam", text: "일곱… 이에요." },
            { who: "harin", text: "채워진 줄은 몇 개입니까?" },
            { who: "yudam", text: "여섯 개요." },
            { who: "soyul", text: "그럼 한 명이 표에 없어." },
            { who: "yudam", text: "……내 줄이, 정말 비어 있어요?" },
            { who: "soyul", text: "응. 네 줄이 비어 있어. 그래서 네 결말은 계산되지 않았어." },
            { who: "yudam", text: "…내가 빠졌어. 일곱째 줄은 내가 계산했다고 생각했는데, 표에는 여섯 사람 줄밖에 없어." },
            { who: "harin", text: "여섯 줄의 평균은 일곱째 줄을 대신하지 못합니다. 그 줄은 본인이 씁니다." },
          ],
          hotspots: [
            {
              id: "sevenRows", x: 30, y: 40, label: "일곱 줄짜리 표", icon: "▦",
              lines: [
                { who: "narr", text: "(표. 일곱 줄. 여섯 줄에는 유형이 적혀 있고, 일곱째 줄은 이름도 없다.)" },
                { who: "harin", text: "일곱 줄 중 여섯 줄만 채워져 있습니다. 채워지지 않은 줄이 몇인지 세어 보세요." },
              ],
              found: "일곱 줄짜리 표 — 일곱 줄 중 여섯 줄만 채워져 있다.",
            },
            {
              id: "ownSheet", x: 62, y: 52, label: "유담의 교정지", icon: "▤",
              lines: [
                { who: "narr", text: "(유담의 교정지. 한 줄이 찍혀 있고, 아래 여백이 하얗다.)" },
                { who: "harin", text: "여백은 아직 안 쓴 자리입니다. 유담 학생이 쓸 자리예요." },
                { who: "yudam", text: "난 교정하는 사람이야. 쓰는 사람이 아니고." },
              ],
              found: "유담의 교정지 — 여백이 하얗다. 아직 안 쓴 자리.",
            },
            {
              id: "redPenHere", x: 24, y: 64, label: "놓인 빨간 펜", icon: "✎",
              lines: [
                { who: "narr", text: "(빨간 펜이 인쇄대 위에 놓여 있다. 누구도 들고 있지 않다.)" },
                { who: "soyul", text: "내가 대신 써 줄 수도 있어. 근데 그러면 네 줄이 아니야." },
                { who: "harin", text: "고친 줄은 고친 사람의 글씨가 됩니다." },
              ],
              found: "놓인 빨간 펜 — 아무도 들고 있지 않다. 줄을 쓸 사람의 손을 기다린다.",
            },
            {
              id: "sevenHands", x: 46, y: 74, label: "일곱 가지 필체", icon: "✍",
              lines: [
                { who: "narr", text: "(여섯 줄의 필체가 다 다르다. 채원, 소율, 하늘, 태오, 도경, 예린. 같은 필체로 쓴 줄은 하나도 없다.)" },
                { who: "harin", text: "사람마다 손이 다릅니다. 그래서 대신 쓴 줄은 힘이 없어요." },
              ],
              found: "일곱 가지 필체 — 채원·소율·하늘·태오·도경·예린 여섯 손. 일곱째는 유담의 손이어야 한다.",
            },
            {
              id: "clockFive", x: 84, y: 26, label: "인쇄기의 시계", icon: "◷",
              lines: [
                { who: "narr", text: "(네 시 오십 분. 인쇄기가 마지막 면을 물 준비를 한다.)" },
                { who: "soyul", text: "십 분 남았어." },
              ],
              found: "인쇄기의 시계 — 네 시 오십 분. 십 분 남았다.",
            },
          ],
          gate: {
            clues: ["sevenRows", "ownSheet", "redPenHere"],
            nudge: [
              { who: "harin", text: "일곱 줄짜리 표, 유담 학생의 교정지, 놓인 빨간 펜. 셋부터 봅시다." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "표본에 없는 사람", sub: "THE ONE NOT IN THE SAMPLE", icon: "▤",
            lead: "유담의 표에서 계산되지 않은 사람의 수와, 그 줄을 미리 알 수 있는지를 따집니다. 못 따지면 마지막 줄은 남의 계산으로 찍히고 유담은 자기 줄을 잃습니다.",
            steps: [
              {
                type: "stat",
                formula: "일곱 줄 중 여섯 줄에 유형이 계산됨",
                prompt: "계산되지 않은 사람은 몇 명입니까?",
                fields: [
                  { key: "left", label: "계산되지 않은 사람 (명)", answer: 1, example: "1",
                    traps: [{ v: 0, who: "soyul", text: "0은 계산된 사람이 다 있다는 뜻이야. 이름이 없는 줄을 세어 봐." },
                            { v: 6, who: "harin", text: "6은 계산된 사람의 수입니다. 남은 사람을 세어 보세요." }] },
                ],
                wrong: { who: "harin", text: "줄 수와 채워진 줄 수를 세어 보세요. 그 차이가 답입니다." },
              },
              {
                type: "choice",
                formula: "표본과 결말",
                prompt: "일곱 줄 중 여섯 줄의 평균으로 일곱째 줄의 값을 미리 알 수 있다.",
                options: [
                  { text: "거짓", ok: true },
                  { text: "참", who: "yudam", feedback: "표본의 평균은 여섯 줄을 요약한 값이에요. 계산되지 않은 그 줄은 거기서 나오지 않아요." },
                ],
              },
            ],
            wrong: { who: "harin", text: "표에서 이름이 없는 줄을 보세요. 그 사람이 계산되지 않았습니다." },
            solveLines: [
              { who: "soyul", text: "한 명. 그 한 명이 표본에 없어." },
              { who: "yudam", text: "그 한 명이… 나야." },
              { who: "soyul", text: "평균으로는 네 줄을 못 써. 네 줄은 네가 써." },
              { who: "narr", text: "(소율이 인쇄대 위의 빨간 펜을 집어 유담에게 건넨다. 유담이 그것을 받는다.)" },
              { who: "narr", text: "(인쇄기의 시계가 십 분을 가리킨다. 유담이 펜 끝을 일곱째 줄 위에 댄다.)" },
              { who: "narr", text: "(유담이 일곱째 줄을 쓴다. 「평균은 여럿의 것이고, 마지막 줄은 한 사람의 것이다. 아직 찍히지 않았다.」)" },
              { who: "narr", text: "(문이 열린다. 한재우가 인쇄기 곁에 서서 톱니 사이에 제동 막대를 밀어 넣는다.)" },
              { who: "narr", text: "(한재우가 말한다. 「문은 열어서가 아니라, 끝까지 읽어서 남는 거였어.」)" },
              { who: "narr", text: "(인쇄기가 덜컹거리다 멈춘다. 활자면 너머로 여름이 거꾸로 읽는다. 「…일곱째 줄, 찍혔어. 거꾸로가 아니야.」)" },
              { who: "narr", text: "(마지막 면에 다섯 문지기의 이름이 한 줄씩 떠오른다.)" },
              { who: "narr", text: "(윤채원 — 값을, 정민준 — 이름을, 강태오 — 항로를, 최도경 — 중심을, 한소율 — 이 줄을 고쳤다.)" },
              { who: "soyul", text: "다섯 문지기가 고친 줄이, 여기 다 모였어." },
            ],
            explanation: `
              <h4>표본에 없는 사람</h4>
              <p>평균·분산·상관관계는 <b>여럿을 요약한 값</b>입니다. 요약에는 언제나 빠진 사람이 있을 수 있습니다.</p>
              <ul>
                <li>유담의 표: 일곱 줄 중 여섯 줄에만 유형이 계산됨</li>
                <li>계산되지 않은 사람 = 7 − 6 = <b>1명</b></li>
              </ul>
              <p>그 한 명의 결말은 표본에서 예측되지 않습니다. 여섯 줄의 평균을 내도 일곱째 줄의 값은 나오지 않습니다.
              평균은 여럿의 것이고, 마지막 줄은 한 사람의 것입니다. 그래서 그 줄은 그 사람이 직접 씁니다.</p>
              <p class="answer-line">정답 — 1명 · 거짓</p>`,
          },
          hints: [
            "표의 줄 수와 이름이 있는 줄 수를 세어 봐. 차이가 무엇인지 봐.",
            "일곱에서 채워진 줄을 빼면 계산되지 않은 사람이 나와.",
            "일곱째 줄이 누구 줄인지 봐. 그 사람이 표본에 없어.",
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
          { bg: "./assets/img/ending-true-1.jpg", caption: "네 줄은 네가 써." },
          { bg: "./assets/img/ending-true-2.jpg", caption: "끝난 게 아니야. 넘어간 거야." },
          { bg: "./assets/img/ending-true-3.jpg", caption: "아직 쓰이지 않은" },
        ],
        letterTitle: "고친 줄",
        letter: [
          "평균은 여럿의 것이고,",
          "마지막 줄은 한 사람의 것이다.",
          "아직 찍히지 않았다.",
          "",
          "— 7장, 마지막 면 (빨간 펜) · 쓴 사람 유담",
        ],
        noteKicker: "이면 · 계산의 오류",
        note: "유담의 계산에서 틀린 첫 줄은 「유형이 같으면 결말도 같다」였다. 유형은 표본의 것이고 결말은 한 사람의 것이다. 그녀는 분모에 당사자를 넣지 않았다. 표의 일곱째 줄이 비어 있었기 때문에, 그녀의 결말만은 계산되지 않았고, 그래서 그녀가 직접 썼다. 소율은 펜을 건넸고 대신 쓰지 않았다. 한재우가 인쇄기에 제동을 걸었고, 여름이 거꾸로 읽어 일곱째 줄이 바르게 찍혔는지 확인했다. 채원·민준·태오·도경, 다섯 문지기의 고친 줄이 모두 마지막 면에 모였다.",
        outro: "새벽 다섯 시. 한재우가 누른 제동 막대 때문에 인쇄기는 마지막 면을 물었지만 찍지 않았다. 여름이 거꾸로 읽어 확인한 일곱 줄이 새 책의 첫 쪽이 되고, 그 쪽의 첫 줄은 「아직 쓰이지 않은」이다. 다음 날 아침 방송에서 소율이 일곱 줄을 읽는다. 유담은 옆자리에서 듣는다. 채원·민준·태오·도경은 각자의 자리에서 그 방송을 듣고, 방송이 끝나자 제책실로 모여 왔다. 하린은 빈 주머니를 쓸어 보았다. 빨간 펜은 유담의 손에 있고, 지우개는 이미 버렸다. 아침 햇빛이 별관 지하 계단을 타고 내려왔다. 유담은 새 책 첫 쪽의 마지막 줄 옆에 자기 이름을 적고 빨간 펜을 내려놓았고, 여름은 거울에 비친 일곱 줄을 한 번 더 거꾸로 읽고 고개를 끄덕였다. 윤채원은 값을, 정민준은 이름을, 강태오는 항로를, 최도경은 중심을, 한소율은 이 줄을 — 다섯 문지기는 각자 미완이던 줄을 자기 손으로 닫았다. 일곱 사람은 열린 문 밖으로 나란히 걸어 나왔다. 문 밖에는 아침 햇빛이 가득했고, 내일은 아직 아무것도 쓰이지 않은 채 열려 있었다.",
      },
      recap: [
        { title: "나누기", body: "분산은 편차 제곱의 합을 자료 수로 나눈 값. 40 ÷ 5 = 8." },
        { title: "분산과 표준편차", body: "표준편차는 분산의 양의 제곱근. 분산 8 → 2√2, 분산 2 → √2." },
        { title: "짝수 개 중앙값", body: "1~10의 중앙값은 (5+6)÷2 = 5.5. 반올림하지 않는다." },
        { title: "사분위수", body: "1~8의 Q3는 위쪽 절반 5,6,7,8의 가운데 6.5." },
        { title: "상자의 끝", body: "상자의 오른쪽 끝은 Q3, 수염 끝은 최댓값." },
        { title: "흩어짐 비교", body: "평균이 달라도 표준편차가 같으면 흩어짐은 같다." },
        { title: "표본에 없는 사람", body: "일곱 줄 중 여섯 줄만 계산되면, 계산되지 않은 사람은 1명." },
        { title: "고친 줄", body: "평균은 여럿의 것이고, 마지막 줄은 한 사람의 것이다." },
      ],
    },
  },
};
