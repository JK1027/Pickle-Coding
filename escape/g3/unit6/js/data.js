/* ==========================================================================
   중심을 잃은 도시 · S3-EP06 — Ⅵ. 원의 성질
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 힌트 · 해설
   세계관 정본: docs/math3/world-bible.md (S3 1.0) · docs/math3/ep06.md
   저장 키: ninthChapter.ep06.v1 · 2단계 암호는 아래에서 디코딩한다
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 실과 말뚝 · 실 두 가닥
   ========================================================================== */

/* 2단계 암호는 소스에 평문으로 두지 않는다. */
const _PW = String.fromCharCode(83, 51, 45, 67, 72, 54, 45, 52, 48);   /* 평문은 두지 않는다 */

const GAME = {
  meta: {
    title: "중심을 잃은 도시",
    titleEn: "THE CITY WITHOUT A CENTER",
    episode: "S3-EP06",
    subtitle: "중학교 3학년 수학 · 6단원",
    unit: "원의 성질",
    tagline: "중심은 둘레가 가리킨다.",
    version: "1.0",
    password: _PW,
    endingVideo: false,
  },

  characters: {
    dogyeong: { name: "최도경", role: "34 · 건축가", img: "./assets/characters/dogyeong.jpg",
                bust: "./assets/characters/dogyeong-bust.png", bustScale: 0.94 },
    bom: { name: "봄", role: "13 · 둥근 광장지기", img: "./assets/characters/bom.jpg",
            bust: "./assets/characters/bom-bust.png", bustScale: 0.92, bustFade: true },
  },

  intro: {
    beats: [
      { kicker: "04:02 · 펼침의 방", line: "도시가 종이처럼 바닥에 펼쳐져 있다. 한가운데 둥근 광장이 있다." },
      { kicker: "04:04 · 교정지", line: "\"도경은 중심을 잃은 도시를 다시 세우지 못한다.\"" },
      { kicker: "04:05 · 사라진 표석", line: "광장의 중심 표석만 없다. 표석이 없으니 모든 길이 조금씩 어긋난다." },
      { kicker: "04:07 · 광장지기", line: "봄은 열셋. 세 집에 똑같이 가까운 자리를 찾던 아이가 여기서도 같은 일을 한다." },
      { kicker: "04:08 · 배본", line: "새벽 다섯 시까지. 그때까지 세우지 못하면 이 줄은 광장 바닥에 새겨진다." },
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
      start: { kicker: "STAGE 1 · 04:10", name: "둥근 광장", topic: "펼침의 방 · 사라진 표석" },
      finale: { kicker: "FINALE · 04:50", name: "광장 한가운데", topic: "중심 40 · 취소선" },
      rooms: [
        /* ─────────────────────────── ROOM 0 · 둥근 광장 ─────────────────────────── */
        {
          id: "s1r0", no: "01", name: "둥근 광장", nameEn: "THE ROUND PLAZA",
          topic: "펼침의 방 · 사라진 표석", clock: "04:10", bg: "./assets/img/room-plaza.jpg",
          enter: [
            { who: "narr", text: "(펼침의 방. 도시가 종이처럼 바닥에 펼쳐져 있다.)" },
            { who: "dogyeong", text: "최도경, 서른넷. 건축가." },
            { who: "narr", text: "(한가운데 둥근 광장. 중심 표석만 없다.)" },
            { who: "narr", text: "(광장 위에 교정지 한 장이 떠 있다. 활자가 거꾸로 서 있다.)" },
            { who: "narr", text: "\"도경은 중심을 잃은 도시를 다시 세우지 못한다.\"" },
            { who: "narr", text: "\"원은 중심 없이는 원이 아니기 때문이다.\"" },
            { who: "dogyeong", text: "…중심이 없으면 원이 아니라." },
            { who: "narr", text: "(도경이 떠 있던 교정지를 받아 든다.)" },
            { who: "narr", text: "(바닥에 말뚝 세 개와 실타래가 놓여 있다.)" },
            { who: "dogyeong", text: "새벽 다섯 시까지. 못 세우면 이 줄이 광장 바닥에 새겨져." },
            { who: "bom", text: "봄이에요. 열셋, 광장지기요." },
            { who: "narr", text: "(광장 가장자리에 봄의 짐 보따리가 놓여 있다.)" },
            { who: "bom", text: "제 교정지도 받았어요. 「광장을 버리고 떠난다」고요." },
            { who: "bom", text: "첫차에 갈 거예요." },
            { who: "bom", text: "중심이 없으면 다들 똑같이 멀어져요." },
            { who: "dogyeong", text: "중심이 없어진 게 아니야. 안 보이는 거야." },
            { who: "bom", text: "안 보이면 없는 거랑 같잖아요." },
            { who: "narr", text: "(도경이 빨간 펜을 귀에 꽂고 실타래를 집는다. 실 끝이 광장 밖으로 이어져 있다.)" },
          ],
          hotspots: [
            {
              id: "hollow", x: 50, y: 56, label: "사라진 표석 자리", icon: "◎",
              lines: [
                { who: "narr", text: "(바닥 가운데 둥근 홈. 손 두 뼘쯤. 흙이 눌린 자국이 있다.)" },
                { who: "dogyeong", text: "여기 있었어. 표석이." },
                { who: "bom", text: "밤에 사라졌어요. 소리도 없이." },
                { who: "bom", text: "파 보면 안 나와요?" },
                { who: "dogyeong", text: "파서 나오는 건 표석이지 중심이 아니야." },
                { who: "dogyeong", text: "가운데를 파도 안 나와. 흙이 눌린 방향부터 봐." },
              ],
              found: "사라진 표석 자리 — 바닥 가운데 둥근 홈. 흙이 눌려 있다.",
            },
            {
              id: "stakes", x: 30, y: 68, label: "말뚝 세 개", icon: "⌇",
              lines: [
                { who: "narr", text: "(말뚝 셋. 실을 걸었던 자리가 패여 있다.)" },
                { who: "bom", text: "세 집에서 똑같이 먼 자리를 찾을 때 썼어요." },
                { who: "bom", text: "광장 둘레 세 집이에요. 제가 그 집 우물을 길어 줬어요." },
                { who: "bom", text: "세 집에서 똑같이 먼 자리면, 어느 집에도 미안하지 않아요." },
                { who: "dogyeong", text: "중심을 찾는 도구야. 세 점에서 같은 거리." },
                { who: "bom", text: "그 자리가 표석이 있던 자리예요?" },
                { who: "dogyeong", text: "표석이 없어도 그 자리는 다시 찾을 수 있어." },
              ],
              found: "말뚝 세 개 — 세 점에서 같은 거리를 찾던 도구.",
            },
            {
              id: "s1r0_memo", x: 70, y: 60, label: "봄의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "(연필로 눌러 쓴 종이. 「중심이 없으면 똑같이 멀어져요」.)" },
                { who: "bom", text: "제가 썼어요. 두 해 전에요." },
                { who: "dogyeong", text: "멀어지는 건 중심이 없어서가 아니야." },
                { who: "bom", text: "그럼 왜요?" },
                { who: "dogyeong", text: "중심을 가운데서만 찾았기 때문이야." },
              ],
              found: "봄의 메모 — 「중심이 없으면 똑같이 멀어져요」.",
            },
            {
              id: "thread", x: 22, y: 80, label: "실타래", icon: "◍",
              lines: [
                { who: "narr", text: "(흰 실타래. 실이 팽팽하게 감겨 있다. 손끝이 조인다.)" },
                { who: "dogyeong", text: "실은 늘어나지 않아. 그래서 길이를 잰다." },
                { who: "bom", text: "실로 중심을 찾아요?" },
                { who: "dogyeong", text: "응. 실이 팽팽해지는 자리가 답을 가리켜." },
              ],
              found: "실타래 — 늘어나지 않는 흰 실. 길이를 재는 도구.",
            },
            {
              id: "proof", x: 78, y: 36, label: "교정지", icon: "▤",
              lines: [
                { who: "narr", text: "(손에 든 교정지. 찍혀 나갈 두 줄이 검다.)" },
                { who: "bom", text: "저건 뭐예요?" },
                { who: "dogyeong", text: "누가 써 둔 내일. 아직 배본 전이야." },
                { who: "bom", text: "누가 썼어요?" },
                { who: "dogyeong", text: "유담. 문예부 편집장. 이 책을 매일 교정하는 사람이야." },
                { who: "bom", text: "바꿀 수 있어요?" },
                { who: "dogyeong", text: "계산이 맞으면 취소선을 그을 수 있어." },
              ],
              found: "교정지 — 「도경은 중심을 잃은 도시를 다시 세우지 못한다」.",
            },
          ],
          puzzle: null,
          hints: [],
          next: "s1r1",
        },

        /* ─────────────────────────── ROOM 1 · 실과 말뚝 ─────────────────────────── */
        {
          id: "s1r1", no: "02", name: "실과 말뚝", nameEn: "STRING AND STAKES",
          topic: "원의 현 · 수선의 발", clock: "04:18", bg: "./assets/img/room-string.jpg",
          enter: [
            { who: "narr", text: "(실을 따라 걷자, 실과 말뚝. 바닥에 원이 하나 그어져 있다. 반지름 5cm.)" },
            { who: "narr", text: "(원 옆에 말뚝 두 개. 도시가 찍힌 그대로다.)" },
            { who: "dogyeong", text: "말뚝 두 개에 실을 걸어 봐." },
            { who: "bom", text: "어디에 걸어야 해요?" },
            { who: "dogyeong", text: "가장 팽팽해지는 자리. 그 자리가 중심을 가리켜." },
            { who: "bom", text: "중심은 가운데에 있는 거 아니에요?" },
            { who: "dogyeong", text: "가운데를 몰라도 찾을 수 있어." },
            { who: "narr", text: "(현 위에 흰 분필 눈금이 하나. 봄의 필체다.)" },
            { who: "bom", text: "여기, 제가 해 봤어요." },
            { who: "dogyeong", text: "여기까지 왔구나. …이번엔 끝까지 가." },
            { who: "bom", text: "여기서 멈추면 광장도 여기서 멈춰요." },
          ],
          hotspots: [
            {
              id: "taut", x: 30, y: 44, label: "팽팽해지는 자리", icon: "⌇",
              lines: [
                { who: "narr", text: "(말뚝 사이에 실을 걸면 한 자리에서만 소리가 죽는다.)" },
                { who: "bom", text: "여기서만 소리가 안 나요." },
                { who: "dogyeong", text: "팽팽한 자리는 하나뿐이야. 나머지는 다 처져." },
              ],
              found: "팽팽해지는 자리 — 실을 걸면 소리가 죽는 한 자리.",
            },
            {
              id: "midpoint", x: 52, y: 62, label: "현의 중점 표시", icon: "⌇",
              lines: [
                { who: "narr", text: "(현 위에 작은 분필 눈금. 가운데를 표시한 자국.)" },
                { who: "bom", text: "제가 찍어 둔 거예요. 지난번에." },
                { who: "dogyeong", text: "중점은 찾았어. 그다음이 문제지." },
                { who: "bom", text: "그다음엔 왜 안 됐어요?" },
                { who: "dogyeong", text: "반쪽만 찾고 전체를 못 세면 자물쇠는 안 열려. 네가 거기서 멈췄지." },
              ],
              found: "현의 중점 표시 — 봄이 지난번에 찍어 둔 가운데 자국.",
            },
            {
              id: "blueprint", x: 74, y: 38, label: "도경의 옛 청사진", icon: "▤",
              lines: [
                { who: "narr", text: "(낡은 청사진. 어젯밤 제5탑 도면과 같은 필체로 3-4-5가 적혀 있다.)" },
                { who: "dogyeong", text: "내 글씨야. 어젯밤 탑에서도 이 비를 썼어." },
                { who: "bom", text: "그게 중심을 찾아요?" },
                { who: "dogyeong", text: "이 방의 세 길이야. 반지름, 거리, 반쪽 현이 이 비를 이뤄." },
              ],
              found: "도경의 옛 청사진 — 구석에 3-4-5. 반지름·거리·반쪽 현.",
            },
            {
              id: "s1r1_ruler", x: 20, y: 66, label: "반지름 자", icon: "◷",
              lines: [
                { who: "narr", text: "(황동 자. 한 끝을 원 위에 대면 눈금이 5cm에 걸린다.)" },
                { who: "dogyeong", text: "반지름 5. 원의 크기는 알아도 중심의 자리는 아직 몰라." },
                { who: "bom", text: "반지름을 알아도 몰라요?" },
                { who: "dogyeong", text: "반지름은 중심에서 잰 거리야. 중심이 어디 있는지는 따로 찾아야 해." },
              ],
              found: "반지름 자 — 5cm. 원의 크기는 정해져 있다.",
            },
            {
              id: "chord", x: 44, y: 76, label: "바닥의 현", icon: "▭",
              lines: [
                { who: "narr", text: "(바닥에 직선 하나. 원 위의 두 점을 잇는다. 지름과 나란하다.)" },
                { who: "bom", text: "이 선은 뭐예요?" },
                { who: "dogyeong", text: "현. 원 위의 두 점을 잇는 선이야." },
                { who: "dogyeong", text: "중심에서 이 현에 수선을 내리면 현이 정확히 반으로 갈려." },
              ],
              found: "바닥의 현 — 원 위의 두 점을 잇는 직선. 지름과 나란하다.",
            },
          ],
          gate: {
            clues: ["taut", "midpoint", "blueprint"],
            nudge: [
              { who: "dogyeong", text: "팽팽해지는 자리, 현의 중점, 그리고 옛 청사진. 셋부터 보자." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "중심 잠금", sub: "THE CENTER LOCK", icon: "◎",
            lead: "반지름 5cm, 중심에서 현까지 3cm. 현의 길이를 못 내면 말뚝에 건 실이 처지고, 광장으로 난 길이 어긋난 채 굳습니다.",
            steps: [
              {
                type: "stake",
                prompt: "말뚝 두 개에 실을 걸고, 실이 가장 팽팽해지는 자리를 찾으세요.",
                question: "반지름 5cm, 중심에서 이 현까지 거리가 3cm일 때, 현의 길이는?",
                radius: 5, distance: 3,
                answer: 8, answerText: "8cm", unit: "cm",
                traps: [{ v: 4, who: "bom", text: "4는 반쪽이에요. 현은 반쪽 두 개를 합친 길이예요." }],
                wrong: { who: "dogyeong", text: "수선이 현을 이등분해. 반쪽을 재고 두 번 세." },
              },
              {
                type: "num",
                formula: "지름 10cm · 현 8cm",
                question: "지름이 10cm인 원에서 현이 8cm일 때, 중심에서 현까지의 거리는?",
                label: "거리", unit: "cm",
                answer: 3, answerText: "3cm",
                traps: [{ v: 4, who: "bom", text: "4는 현의 반쪽이에요. 중심에서 잰 거리는 그게 아니에요." }],
                wrong: { who: "dogyeong", text: "반지름 5, 현의 반쪽 4. 나머지 한 변을 봐." },
              },
              {
                type: "choice",
                prompt: "중심에서 현에 내린 수선은 그 현을 어떻게 합니까?",
                options: [
                  { text: "이등분한다", ok: true },
                  { text: "이등분하지 않는다", who: "bom", feedback: "수선의 발이 한쪽으로 치우치면 중심에서 잰 거리가 달라져요. 다시 재 봐요." },
                ],
              },
            ],
            wrong: { who: "dogyeong", text: "수선의 발이 현의 중점이야. 반쪽부터 구해." },
            solveLines: [
              { who: "dogyeong", text: "반쪽 4. 현 전체는 8." },
              { who: "bom", text: "반쪽을 두 번 세는 거예요?" },
              { who: "dogyeong", text: "그래. 3-4-5는 반지름·거리·반쪽이야." },
              { who: "narr", text: "(말뚝에 걸린 실이 한 줄로 곧게 선다. 중심 잠금이 풀린다.)" },
              { who: "narr", text: "(풀린 실이 바닥을 따라 다음 길로 이어진다. 실을 감으며 접선의 문 앞에 선다.)" },
            ],
            explanation: `
              <h4>중심에서 현에 내린 수선은 현을 이등분한다</h4>
              <p>원의 중심 O에서 현 AB에 수선을 내리면 그 발 M은 현의 중점이 됩니다.
              그래서 OM은 현의 반쪽 두 개를 나누는 선이 됩니다.</p>
              <ul>
                <li>반지름 5cm, 중심에서 현까지 3cm → 반쪽 현 = √(5² − 3²) = 4cm</li>
                <li>현의 길이 = 4 × 2 = <b>8cm</b></li>
                <li>지름 10cm(반지름 5cm), 현 8cm → 반쪽 4cm, 거리 = √(5² − 4²) = <b>3cm</b></li>
              </ul>
              <p>반쪽 현은 현의 절반입니다. 문제에서 묻는 것이 반쪽인지 전체인지 늘 확인해야 합니다.</p>
              <p class="answer-line">정답 — 8cm · 3cm · 이등분한다</p>`,
          },
          hints: [
            "말뚝 두 개에 실을 걸어 봐. 실이 가장 팽팽해지는 자리가 어디지?",
            "중심에서 현에 수선을 내리면 직각삼각형 두 개가 생겨. 세 변의 길이를 적어 봐.",
            "청사진의 3-4-5에서 반지름이 어느 변인지 봐. 남는 변이 반쪽 현이야.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── ROOM 2 · 접선의 문 ─────────────────────────── */
        {
          id: "s1r2", no: "03", name: "접선의 문", nameEn: "THE GATE OF TANGENTS",
          topic: "접선과 반지름 · 두 접선", clock: "04:26", bg: "./assets/img/room-tangent.jpg",
          enter: [
            { who: "narr", text: "(접선의 문. 원판에 황동 레일이 한 줄로 붙어 있다.)" },
            { who: "bom", text: "이 문은 원을 스치면서 지나가요." },
            { who: "dogyeong", text: "접선이야. 원과 한 점에서만 만나." },
            { who: "bom", text: "스치면 각이 안 생기잖아요." },
            { who: "dogyeong", text: "생겨. 접점에서 반지름을 그으면 딱 서." },
            { who: "narr", text: "(문 옆에 각도기와 반지름 자가 걸려 있다.)" },
            { who: "bom", text: "문 옆에 실 두 개가 걸려 있어요." },
            { who: "dogyeong", text: "한 점에서 그은 두 접선. 길이가 같아." },
            { who: "bom", text: "문이 안 열리면 광장으로 못 돌아가요." },
          ],
          hotspots: [
            {
              id: "rightAngle", x: 48, y: 46, label: "접점의 90° 표시", icon: "⊥",
              lines: [
                { who: "narr", text: "(접점에 각도기를 대면 90도. 홈이 패어 있다.)" },
                { who: "bom", text: "딱 90도예요." },
                { who: "dogyeong", text: "접선은 접점에서 반지름과 수직이야. 늘." },
              ],
              found: "접점의 90° 표시 — 접선과 반지름은 수직.",
            },
            {
              id: "twoTapes", x: 70, y: 36, label: "두 접선의 길이 눈금", icon: "◷",
              lines: [
                { who: "narr", text: "(문 옆 한 점 P에서 원으로 실 두 개. 눈금이 6과 6.)" },
                { who: "bom", text: "두 개가 같은데요." },
                { who: "dogyeong", text: "한 점에서 그은 두 접선의 길이는 같아. 삼각형이 합동이야." },
              ],
              found: "두 접선의 길이 눈금 — PA 6, PB 6. 같다.",
            },
            {
              id: "s1r2_memo", x: 26, y: 64, label: "봄의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "(문에 붙은 메모. 「한 번에 두 개」.)" },
                { who: "bom", text: "저번에 문이 안 열려서 적어 뒀어요." },
                { who: "dogyeong", text: "한 번에 두 개. 접선은 늘 짝으로 와." },
              ],
              found: "봄의 메모 — 「한 번에 두 개」. 접선은 짝으로 온다.",
            },
            {
              id: "rail", x: 30, y: 44, label: "접선 레일", icon: "▭",
              lines: [
                { who: "narr", text: "(황동 레일. 원판에 닿는 자리만 광이 난다.)" },
                { who: "dogyeong", text: "레일을 원에 붙이면 한 점만 닿아. 그게 접점." },
              ],
              found: "접선 레일 — 원에 닿는 한 점이 접점.",
            },
            {
              id: "door", x: 58, y: 66, label: "문의 홈", icon: "◫",
              lines: [
                { who: "narr", text: "(문짝 홈에 각이 새겨져 있다. 60도.)" },
                { who: "bom", text: "문짝 홈이 60도로 벌어져 있어요." },
                { who: "dogyeong", text: "두 접선이 이루는 각. 중심의 각은 다른 수야." },
              ],
              found: "문의 홈 — 두 접선이 60°를 이룬다.",
            },
          ],
          gate: {
            clues: ["rightAngle", "twoTapes", "s1r2_memo"],
            nudge: [
              { who: "dogyeong", text: "접점의 90도, 두 접선의 눈금, 그리고 봄의 메모. 셋부터 보자." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "접선 잠금", sub: "THE TANGENT LOCK", icon: "⊥",
            lead: "접점의 90°, 두 접선의 길이, 두 접선이 이루는 각을 검산합니다. 각을 못 맞추면 이 문이 열리지 않고 광장으로 돌아갈 길이 사라집니다.",
            steps: [
              {
                type: "num",
                question: "접선과 접점을 지나는 반지름이 이루는 각은?",
                figure: "tangent",
                label: "각", unit: "°",
                answer: 90, answerText: "90°",
                traps: [{ v: 180, who: "bom", text: "180도면 반지름이 접선과 한 줄이 돼요. 접선은 스치기만 해요." }],
                wrong: { who: "dogyeong", text: "접선은 접점에서 반지름과 수직이야." },
              },
              {
                type: "num",
                formula: "외부점 P · PA = 6cm",
                question: "P에서 원에 그은 두 접선 PA, PB가 있습니다. PA = 6cm일 때 PB는?",
                label: "PB", unit: "cm",
                answer: 6, answerText: "6cm",
                traps: [{ v: 12, who: "bom", text: "두 접선은 길이가 같아요. 두 배가 아니에요." }],
                wrong: { who: "dogyeong", text: "한 점에서 그은 두 접선은 길이가 같아." },
              },
              {
                type: "num",
                formula: "두 접선 PA, PB가 60°를 이룬다",
                question: "두 접선 PA, PB가 60°를 이룰 때, ∠AOB는?",
                label: "∠AOB", unit: "°",
                answer: 120, answerText: "120°",
                traps: [{ v: 60, who: "bom", text: "사각형 PAOB에서 접점의 두 각이 90도씩이에요. 60도가 아니에요." }],
                wrong: { who: "dogyeong", text: "사각형 PAOB의 각을 다 더해 봐. 90, 90, 60, 그리고 O." },
              },
            ],
            wrong: { who: "dogyeong", text: "접점의 직각부터 다시 봐. 접선은 반지름과 수직이야." },
            solveLines: [
              { who: "dogyeong", text: "90도, 6cm, 그리고 120도." },
              { who: "bom", text: "문이 60도인데 중심은 120도예요?" },
              { who: "dogyeong", text: "접점의 두 각이 90씩 먹어. 남는 건 120이야." },
              { who: "narr", text: "(레일이 물러나고 문이 열린다. 접선 잠금이 풀린다.)" },
              { who: "narr", text: "(문 안쪽으로 들어서자, 바닥에 두른 원판이 보인다. 각의 마당이다.)" },
            ],
            explanation: `
              <h4>접선의 두 성질</h4>
              <p><b>① 접선은 접점을 지나는 반지름과 수직입니다.</b> 그래서 접점의 각은 90°입니다.</p>
              <p><b>② 한 점에서 그은 두 접선의 길이는 같습니다.</b> PA = PB이고,
              삼각형 POA와 POB는 빗변 PO가 공통이고 OA = OB인 직각삼각형이라 합동입니다.</p>
              <p>두 접선이 이루는 각이 60°일 때, 사각형 PAOB의 각의 합은 360°이므로
              90 + 90 + 60 + ∠AOB = 360, ∠AOB = <b>120°</b>입니다.
              두 접선의 각과 중심의 각은 서로 다릅니다.</p>
              <p class="answer-line">정답 — 90° · 6cm · 120°</p>`,
          },
          hints: [
            "접점에 반지름 자를 대 봐. 각도기가 몇 도를 가리키지?",
            "P와 두 접점, 중심이 만드는 사각형의 각 네 개를 적어 봐.",
            "문의 홈이 60도야. 접점의 두 각이 사각형에서 얼마를 먼저 가져가는지 봐.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── ROOM 3 · 각의 마당 ─────────────────────────── */
        {
          id: "s1r3", no: "04", name: "각의 마당", nameEn: "THE YARD OF ANGLES",
          topic: "원주각과 중심각", clock: "04:34", bg: "./assets/img/room-angle.jpg",
          enter: [
            { who: "narr", text: "(각의 마당. 원판 한가운데 황동 링이 놓여 있다.)" },
            { who: "bom", text: "여기서는 실을 두 가닥 걸어요." },
            { who: "dogyeong", text: "그래. 하나는 중심에서, 하나는 둘레에서 재는 거야." },
            { who: "bom", text: "각이 두 개 생기네요." },
            { who: "dogyeong", text: "그래. 둘레의 각과 중심의 각. 크기가 달라." },
            { who: "bom", text: "어느 쪽이 커요?" },
            { who: "dogyeong", text: "실을 걸어 봐. 눈이 아니라 실이 알려 줘." },
            { who: "narr", text: "(원판 옆 돌에 빨간 펜 글씨가 있다. 어제는 없던 글씨다.)" },
            { who: "bom", text: "각을 못 맞추면 길은 그대로 어긋나 있어요." },
          ],
          hotspots: [
            {
              id: "ring", x: 52, y: 58, label: "중심 링의 각도 눈금", icon: "◎",
              lines: [
                { who: "narr", text: "(황동 링. 안쪽에 각도 눈금이 있고 80에 홈이 파여 있다.)" },
                { who: "bom", text: "80도예요." },
                { who: "dogyeong", text: "중심에서 잰 각. 이게 중심각이야." },
              ],
              found: "중심 링의 각도 눈금 — 중심각 80°.",
            },
            {
              id: "cross", x: 32, y: 44, label: "실 두 가닥의 교차점", icon: "✕",
              lines: [
                { who: "narr", text: "(원 위의 두 점에서 실이 나와 한 점에서 만난다.)" },
                { who: "bom", text: "둘레에서 만나는 점이 있어요." },
                { who: "dogyeong", text: "그 점의 각이 원주각이야. 호를 마주 보지." },
              ],
              found: "실 두 가닥의 교차점 — 원 위의 점에서 만나는 원주각.",
            },
            {
              id: "s1r3_memo", x: 76, y: 34, label: "빨간 펜 메모", icon: "▤",
              lines: [
                { who: "narr", text: "(원판 옆 돌. 빨간 펜으로 「절반」. 그 아래 수는 긁혀서 읽히지 않는다.)" },
                { who: "bom", text: "빨간 펜 글씨예요." },
                { who: "dogyeong", text: "유담의 계산이 여기에도 찍혔어. 수는 계산이 맞아야 읽혀." },
                { who: "dogyeong", text: "먼저 관계부터 봐." },
              ],
              found: "빨간 펜 메모 — 「절반」. 중심각과 원주각의 관계.",
            },
            {
              id: "board", x: 40, y: 70, label: "원판의 호", icon: "◠",
              lines: [
                { who: "narr", text: "(원판에 호 하나가 금으로 칠해져 있다. 두 점 사이.)" },
                { who: "bom", text: "이 호를 마주 보는 각이 두 개예요." },
                { who: "dogyeong", text: "같은 호를 보면 원주각은 어디서 재도 같아." },
              ],
              found: "원판의 호 — 같은 호를 마주 보는 각이 둘.",
            },
            {
              id: "s1r3_chalk", x: 20, y: 58, label: "바닥의 분필 각", icon: "✎",
              lines: [
                { who: "narr", text: "(바닥에 분필로 각 두 개. 하나는 중심에서, 하나는 둘레에서 그어져 있다.)" },
                { who: "dogyeong", text: "같은 호를 봐도 중심에서 잰 각이 둘레에서 잰 각의 두 배야." },
              ],
              found: "바닥의 분필 각 — 중심각은 원주각의 두 배.",
            },
          ],
          gate: {
            clues: ["ring", "cross", "s1r3_memo"],
            nudge: [
              { who: "dogyeong", text: "중심 링의 눈금, 실이 만나는 점, 그리고 메모. 셋부터 보자." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "각 잠금", sub: "THE ANGLE LOCK", icon: "∠",
            lead: "실 두 가닥으로 원주각을 만들고 중심각과의 관계를 검산합니다. 관계를 못 세우면 그 각대로 광장의 모든 길이 비뚤어집니다.",
            steps: [
              {
                type: "string",
                prompt: "원 위의 점 C에서 실 두 가닥을 걸고, 점을 옮겨 각이 어떻게 변하는지 보세요.",
                question: "중심각 ∠AOB = 80°일 때, 호 AB에 대한 원주각 ∠ACB는?",
                centralAngle: 80, given: "central",
                answer: 40, answerText: "40°", unit: "°",
                traps: [{ v: 80, who: "bom", text: "중심각을 그대로 쓰면 안 돼요. 원주각은 그 절반이에요." }],
                wrong: { who: "dogyeong", text: "원주각은 중심각의 절반이야. 실 두 가닥을 겹쳐 봐." },
              },
              {
                type: "num",
                formula: "원주각 35°",
                question: "원주각이 35°일 때, 같은 호의 중심각은?",
                label: "중심각", unit: "°",
                answer: 70, answerText: "70°",
                traps: [{ v: 17.5, who: "bom", text: "중심각은 원주각의 두 배예요. 반으로 나누면 반대예요." }],
                wrong: { who: "dogyeong", text: "중심각은 원주각의 두 배야. 반대로 나누지 마." },
              },
              {
                type: "num",
                formula: "같은 호 · 두 원주각 40°와 x",
                question: "같은 호에 대한 두 원주각이 40°와 x°일 때, x는?",
                label: "x", unit: "°",
                answer: 40, answerText: "40°",
                traps: [{ v: 80, who: "bom", text: "같은 호의 원주각은 자리를 옮겨도 크기가 같아요." }],
                wrong: { who: "dogyeong", text: "같은 호의 원주각은 크기가 모두 같아." },
              },
            ],
            wrong: { who: "dogyeong", text: "원주각과 중심각, 어느 쪽이 절반인지 확인해." },
            solveLines: [
              { who: "dogyeong", text: "40도, 70도, 그리고 다시 40도." },
              { who: "bom", text: "실을 옮겨도 각이 안 변해요." },
              { who: "dogyeong", text: "같은 호를 보면 변하지 않아. 그게 원주각이야." },
              { who: "narr", text: "(중심 링이 돌아가며 각 잠금이 풀린다. 원판이 반원 벽 쪽으로 길을 낸다.)" },
            ],
            explanation: `
              <h4>원주각은 중심각의 절반, 같은 호의 원주각은 모두 같다</h4>
              <p>한 호 AB에 대해, 중심 O에서 잰 각 ∠AOB를 <b>중심각</b>,
              원 위의 점 C에서 잰 각 ∠ACB를 <b>원주각</b>이라 합니다.</p>
              <ul>
                <li>원주각 = 중심각 × 1/2 → 중심각 80°이면 원주각 <b>40°</b></li>
                <li>중심각 = 원주각 × 2 → 원주각 35°이면 중심각 <b>70°</b></li>
                <li>같은 호에 대한 원주각은 점 C를 어디로 옮겨도 <b>40°</b>로 같습니다.</li>
              </ul>
              <p>중심각과 원주각의 배수를 바꾸어 계산하는 것이 이 단원에서 가장 잦은 실수입니다.
              각의 꼭짓점이 중심에 있는지 원 위에 있는지부터 확인하세요.</p>
              <p class="answer-line">정답 — 40° · 70° · 40°</p>`,
          },
          hints: [
            "중심 링에서 실 두 가닥을 걸어 봐. 꼭짓점을 옮기면 각이 어떻게 되는지 봐.",
            "중심에서 잰 각과 둘레에서 잰 각을 나란히 놓고 봐. 어느 쪽이 큰가.",
            "원판 옆 돌에 「절반」이라고 적혀 있어. 절반이 되는 쪽이 어느 쪽인지 봐.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── ROOM 4 · 반원의 벽 ─────────────────────────── */
        {
          id: "s1r4", no: "05", name: "반원의 벽", nameEn: "THE SEMICIRCLE WALL",
          topic: "반원의 원주각 · 내접사각형", clock: "04:41", bg: "./assets/img/room-semicircle.jpg",
          enter: [
            { who: "narr", text: "(반원의 벽. 반으로 자른 원이 벽에 서 있다.)" },
            { who: "bom", text: "반원이면 각이 180도예요?" },
            { who: "dogyeong", text: "아니. 반원 위의 각은 어디서 재도 90도야." },
            { who: "bom", text: "180도가 아니라 90도요?" },
            { who: "dogyeong", text: "지름이 만드는 중심각이 180도야. 그 절반이 90." },
            { who: "narr", text: "(벽 옆에 내접사각형 판이 세워져 있다.)" },
            { who: "bom", text: "이 판은 마주 보는 각이 달라요." },
            { who: "dogyeong", text: "더하면 180이 돼. 같아지는 게 아니야." },
            { who: "bom", text: "이 벽이 안 열리면 표석 자리도 못 봐요." },
          ],
          hotspots: [
            {
              id: "diameter", x: 50, y: 44, label: "스크린의 지름 표시", icon: "▭",
              lines: [
                { who: "narr", text: "(반원의 밑변에 황동 띠. 가운데에 중심 표시.)" },
                { who: "bom", text: "이게 지름이에요?" },
                { who: "dogyeong", text: "응. 지름이 만드는 중심각은 180도야." },
              ],
              found: "스크린의 지름 표시 — 지름의 중심각은 180°.",
            },
            {
              id: "cyclic", x: 72, y: 52, label: "내접사각형 판", icon: "▱",
              lines: [
                { who: "narr", text: "(네 꼭짓점이 모두 원 위에 있는 사각형 판. 각이 적혀 있다.)" },
                { who: "bom", text: "한 각이 110도예요. 마주 보는 각은요?" },
                { who: "dogyeong", text: "두 각을 더해서 180이 되게 맞춰." },
              ],
              found: "내접사각형 판 — 마주 보는 두 각의 합은 180°.",
            },
            {
              id: "s1r4_memo", x: 78, y: 30, label: "봄의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "(벽에 붙은 메모. 「반은 반이에요」.)" },
                { who: "bom", text: "저번엔 180도라고 적었다가 문이 안 열렸어요. 반으로 고쳐 적어 뒀어요." },
                { who: "dogyeong", text: "그 반을 잊고 180도를 그대로 쓰면 함정이야. 반원의 원주각은 늘 90도야." },
              ],
              found: "봄의 메모 — 「반은 반이에요」. 반원의 원주각은 90°.",
            },
            {
              id: "screen", x: 30, y: 60, label: "반원 스크린", icon: "◠",
              lines: [
                { who: "narr", text: "(반원 스크린 뒤에서 빛이 샌다. 반원 위에 점이 하나 찍혀 있다.)" },
                { who: "dogyeong", text: "반원 위 어디에 점을 찍어도 각은 같아." },
              ],
              found: "반원 스크린 — 반원 위 어디서 재도 원주각은 같다.",
            },
            {
              id: "s1r4_ruler", x: 22, y: 74, label: "지름 자", icon: "◷",
              lines: [
                { who: "narr", text: "(지름 자. 원 위의 두 점을 잇는 데 쓴다.)" },
                { who: "dogyeong", text: "한 각이 90도인 삼각형의 빗변은 지름이야." },
              ],
              found: "지름 자 — 90°인 원주각의 반대편 변은 지름.",
            },
          ],
          gate: {
            clues: ["diameter", "cyclic", "s1r4_memo"],
            nudge: [
              { who: "dogyeong", text: "지름 표시, 내접사각형 판, 그리고 봄의 메모. 셋부터 보자." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "반원 잠금", sub: "THE SEMICIRCLE LOCK", icon: "◠",
            lead: "반원의 원주각과 내접사각형의 마주 보는 각을 검산합니다. 벽이 열리지 않으면 표석이 있던 자리까지 가지 못합니다.",
            steps: [
              {
                type: "num",
                formula: "지름 AB · 반원 위의 점 C",
                question: "지름 AB에 대한 반원 위의 점 C에서 잰 원주각 ∠ACB는?",
                figure: "semicircle",
                label: "∠ACB", unit: "°",
                answer: 90, answerText: "90°",
                traps: [{ v: 180, who: "bom", text: "180도는 지름의 중심각이에요. 원주각은 그 절반이에요." }],
                wrong: { who: "dogyeong", text: "지름이 만드는 중심각은 180도. 그 절반을 봐." },
              },
              {
                type: "num",
                formula: "원에 내접한 사각형 ABCD · ∠A = 110°",
                question: "원에 내접한 사각형에서 ∠A = 110°일 때, 마주 보는 ∠C는?",
                figure: "cyclic",
                label: "∠C", unit: "°",
                answer: 70, answerText: "70°",
                traps: [{ v: 110, who: "bom", text: "마주 보는 각은 같지 않아요. 더해서 180도가 돼요." }],
                wrong: { who: "dogyeong", text: "마주 보는 두 각의 합은 180도야. 같지 않아." },
              },
              {
                type: "choice",
                prompt: "∠BAC = 90°인 삼각형 ABC가 원에 내접할 때, 변 BC는 무엇입니까?",
                options: [
                  { text: "지름", ok: true },
                  { text: "반지름", who: "bom", feedback: "반지름은 중심에서 원 위까지예요. 변 BC는 원 위의 두 점을 잇는 변이에요. 다시 봐요." },
                  { text: "현이지만 지름은 아니다", who: "dogyeong", feedback: "각이 90도면 그 변이 원의 중심을 지나. 다시 봐." },
                ],
              },
            ],
            wrong: { who: "dogyeong", text: "반원의 원주각부터 다시 봐. 지름이 만드는 중심각과 헷갈리지 마." },
            solveLines: [
              { who: "dogyeong", text: "90도, 70도, 그리고 지름." },
              { who: "bom", text: "반원의 각이 늘 90도예요?" },
              { who: "dogyeong", text: "그래. 그래서 90도를 보면 지름을 찾아." },
              { who: "narr", text: "(반원 스크린이 갈라지며 반원 잠금이 풀린다.)" },
              { who: "narr", text: "(갈라진 스크린 뒤로 다섯 기둥이 줄지어 선다.)" },
            ],
            explanation: `
              <h4>반원의 원주각은 90°, 내접사각형의 마주 보는 각은 180°</h4>
              <p>지름 AB가 만드는 중심각은 180°입니다. 그 호에 대한 원주각은 그 절반이므로
              반원 위의 어느 점 C에서 재도 ∠ACB = <b>90°</b>입니다.</p>
              <p>거꾸로, 삼각형 ABC가 원에 내접하고 ∠BAC = 90°이면 변 BC는 원의 중심을 지나므로 <b>지름</b>입니다.</p>
              <p>원에 내접한 사각형에서는 마주 보는 두 각의 합이 180°입니다.
              ∠A = 110°이면 ∠C = 180 − 110 = <b>70°</b>입니다. 두 각이 같아지는 것이 아닙니다.</p>
              <p class="answer-line">정답 — 90° · 70° · 지름</p>`,
          },
          hints: [
            "반원 스크린의 지름 표시를 봐. 그 위의 각은 늘 같아.",
            "내접사각형의 마주 보는 각을 더해 봐. 얼마가 되지?",
            "세 점이 원 위에 있고 한 각이 90°면, 그 각의 반대편 변이 원의 어디를 지나는지 봐.",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── ROOM 5 · 다섯 기둥 ─────────────────────────── */
        {
          id: "s1r5", no: "06", name: "다섯 기둥", nameEn: "THE FIVE PILLARS",
          topic: "접현각 · 두 접선 · 계기판", clock: "04:48", bg: "./assets/img/room-pillars.jpg",
          enter: [
            { who: "narr", text: "(다섯 기둥. 기둥 사이로 실이 팽팽하게 걸려 있다.)" },
            { who: "bom", text: "여기서부터 광장이 보여요." },
            { who: "bom", text: "기둥이 왜 다섯 개예요?" },
            { who: "dogyeong", text: "어젯밤 탑에서 잰 수야. 사다리 10미터와 30도가 만든 5." },
            { who: "dogyeong", text: "마지막 자물쇠야. 계기판이 가운데 있어." },
            { who: "bom", text: "계기판에 수가 안 보여요." },
            { who: "dogyeong", text: "계산이 맞아야 읽혀. 먼저 기둥 사이 각부터." },
            { who: "bom", text: "기둥 사이가 80도예요." },
            { who: "dogyeong", text: "그 각이 중심각이야. 계기판은 원주각만 받아." },
            { who: "bom", text: "중심각을 그대로 넣으면 안 되는 거예요?" },
            { who: "dogyeong", text: "안 돼. 그게 마지막 함정이야." },
            { who: "bom", text: "못 넣으면요?" },
            { who: "dogyeong", text: "다섯 시에 중심 없는 광장이 그대로 찍혀. 되돌릴 수 없어." },
          ],
          hotspots: [
            {
              id: "pillarGap", x: 30, y: 40, label: "기둥 사이 각 80°", icon: "◠",
              lines: [
                { who: "narr", text: "(기둥 두 개 사이에 각도판이 걸려 있다. 80도.)" },
                { who: "bom", text: "80도예요." },
                { who: "dogyeong", text: "중심에서 잰 각. 중심각 80도야." },
              ],
              found: "기둥 사이 각 — 중심각 80°.",
            },
            {
              id: "tangentChord", x: 68, y: 44, label: "접현각 50°", icon: "✕",
              lines: [
                { who: "narr", text: "(기둥에 실이 스치며 현을 만든다. 그 사이 각이 50도.)" },
                { who: "bom", text: "접선과 현 사이의 각이에요." },
                { who: "dogyeong", text: "접현각. 그 현이 만드는 원주각과 같아." },
              ],
              found: "접현각 50° — 그 현이 만드는 원주각과 같다.",
            },
            {
              id: "gauge", x: 50, y: 62, label: "계기판", icon: "◉",
              lines: [
                { who: "narr", text: "(황동 계기판. 가운데 두 자리가 긁혀 있다. 계산 전에는 읽히지 않는다.)" },
                { who: "dogyeong", text: "유담이 미리 새겨 둔 수야." },
                { who: "bom", text: "유담이요?" },
                { who: "dogyeong", text: "교정지를 쓴 사람. 이 도시도 그 계산대로 찍혔어." },
                { who: "bom", text: "계산이 맞으면 보여요?" },
                { who: "dogyeong", text: "그때 검산용으로 읽어." },
              ],
              linesAfter: [
                { who: "narr", text: "(긁힌 자리가 지워지고 두 자리 수가 드러난다. 40.)" },
                { who: "dogyeong", text: "계기판은 원주각만 받아. 40." },
              ],
              found: "계기판 — 두 자리가 긁혀 있다. 이 방의 계산이 맞으면 드러난다.",
            },
            {
              id: "lanes", x: 22, y: 68, label: "접선 레일", icon: "▭",
              lines: [
                { who: "narr", text: "(기둥 옆으로 레일이 놓여 있다. 원에 스치는 자리가 광이 난다.)" },
                { who: "dogyeong", text: "다섯 기둥이 원을 만든다. 레일이 그 원의 접선이야." },
                { who: "bom", text: "레일 두 개가 만나는 각이 80도예요?" },
                { who: "dogyeong", text: "응. 다른 두 기둥의 접선이야. 기둥 사이 80도와는 다른 자리지." },
              ],
              found: "접선 레일 — 다섯 기둥이 만드는 원의 접선.",
            },
            {
              id: "dawn", x: 76, y: 18, label: "동쪽 하늘", icon: "◫",
              lines: [
                { who: "narr", text: "(동쪽이 옅다. 배본까지 십여 분.)" },
                { who: "bom", text: "곧 다섯 시예요." },
                { who: "dogyeong", text: "마지막 수를 넣으면 끝나." },
              ],
              found: "동쪽 하늘 — 배본까지 십 분 남짓.",
            },
          ],
          gate: {
            clues: ["pillarGap", "tangentChord", "gauge"],
            nudge: [
              { who: "dogyeong", text: "기둥 사이 각, 접현각, 그리고 계기판. 셋부터 보자." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "계기판 잠금", sub: "THE GAUGE LOCK", icon: "◉",
            lead: "접현각과 두 접선의 각을 검산한 뒤 계기판에 원주각만 넣습니다. 못 넣으면 긁힌 계기판 그대로 다섯 시 배본에 찍힙니다.",
            steps: [
              {
                type: "num",
                formula: "접선 AT · 현 AB · 접현각 50°",
                question: "접선 AT와 현 AB가 이루는 각 ∠BAT가 50°일 때, 그 각 안쪽 호 AB에 대한 원주각 ∠ACB는?",
                label: "∠ACB", unit: "°",
                answer: 50, answerText: "50°",
                traps: [{ v: 25, who: "bom", text: "접현각은 그 현이 만드는 원주각과 같아요. 절반이 아니에요." }],
                wrong: { who: "dogyeong", text: "접현각은 그 현이 만드는 원주각과 같아. 절반이 아니야." },
              },
              {
                type: "num",
                formula: "다른 두 기둥의 접선이 80°를 이룬다",
                question: "다른 두 기둥의 접선이 80°를 이룰 때, ∠AOB는?",
                label: "∠AOB", unit: "°",
                answer: 100, answerText: "100°",
                traps: [{ v: 80, who: "bom", text: "접점의 두 각이 90도씩이에요. 80도를 그대로 쓰면 안 돼요." }],
                wrong: { who: "dogyeong", text: "사각형의 네 각을 다 더해 봐. 접점에서 두 각이 먼저 빠져." },
              },
              {
                type: "dial",
                prompt: "계기판 — 기둥 사이 중심각 80°가 만드는 원주각(도)",
                guide: "다이얼 두 자리에 <b>숫자만</b> 넣으세요 — 각도 기호(°)는 넣지 않습니다.",
                digits: 2, answer: 40,
                traps: [
                  { v: 80, who: "bom", text: "계기판은 원주각만 받아요. 중심각을 그대로 넣으면 안 돼요." },
                  { v: 100, who: "dogyeong", text: "100은 두 접선의 각에서 나온 수야. 계기판의 수가 아니야." },
                ],
                wrong: { who: "dogyeong", text: "기둥 사이 눈금 80도를 다시 봐. 그 각은 중심각이야." },
              },
            ],
            wrong: { who: "dogyeong", text: "중심각과 원주각, 어느 쪽이 절반인지 확인해." },
            solveLines: [
              { who: "dogyeong", text: "50도, 100도. 그리고 계기판은 40." },
              { who: "bom", text: "80의 절반이 40이네요." },
              { who: "dogyeong", text: "그래. 계기판은 원주각만 받아." },
              { who: "narr", text: "(계기판의 긁힌 자리가 지워지고 40이 드러난다.)" },
              { who: "narr", text: "(다섯 기둥이 모두 선다. 광장 한가운데로 난 길이 열린다.)" },
              { who: "narr", text: "(표석이 홈에 내려앉는다. 어긋나 있던 길들이 조금씩 제자리로 돌아온다.)" },
              { who: "narr", text: "(도경이 교정지에 빨간 펜을 댄다. 찍힌 두 줄 위로 취소선이 그어진다.)" },
              { who: "bom", text: "중심이 돌아왔어요." },
              { who: "bom", text: "……아직 안 갈게요." },
            ],
            explanation: `
              <h4>접현각과 두 접선의 각</h4>
              <p><b>접현각</b>은 접선과 그 접점을 지나는 현이 이루는 각입니다.
              접현각은 그 현이 만드는 원주각과 크기가 같습니다. 50°이면 원주각도 <b>50°</b>입니다.</p>
              <p>두 접선이 80°를 이루면 사각형 PAOB에서
              90 + 90 + 80 + ∠AOB = 360, ∠AOB = <b>100°</b>입니다.</p>
              <p>계기판은 <b>원주각</b>만 받습니다. 기둥 사이의 중심각이 80°이므로
              원주각은 그 절반인 <b>40</b>입니다. 중심각 80을 그대로 넣으면 계기판은 열리지 않습니다.</p>
              <p class="answer-line">정답 — 50° · 100° · 40</p>`,
          },
          hints: [
            "계기판의 긁힌 두 자리에 들어갈 수가 이 방의 어느 계산에서 나오는지 봐.",
            "접현각은 그 현의 원주각과 같고, 두 접선의 각은 사각형의 각 합에서 나와.",
            "기둥 사이 80°가 중심각이야. 계기판이 받는 것은 중심각이 아니야.",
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
          { bg: "./assets/img/ending-normal-1.jpg", caption: "중심이 돌아왔어요." },
          { bg: "./assets/img/ending-normal-2.jpg", caption: "……아직 안 갈게요." },
        ],
        letterTitle: "취소선이 그어진 줄",
        letter: [
          "도경은 중심을 잃은 도시를 다시 세우지 못한다.",
          "원은 중심 없이는 원이 아니기 때문이다.",
          "",
          "— 찍힌 줄. 빨간 펜으로 취소선이 그어져 있다.",
        ],
        note: "중심 표석이 다시 섰다. 광장의 길이 조금씩 제자리로 돌아왔다. 봄은 짐 보따리를 발치에 두었지만 아직 풀지 않았다. 원주각은 중심각의 절반, 반원의 원주각은 90도 — 오늘 밤 광장을 다시 원으로 만든 것은 그 두 줄이었다. 2단계에서는 유담의 계산 「중심은 한 점 → 그 점이 없으면 원이 아니다 → 도시는 무너진다」의 틀린 줄을 찾는다.",
        outro: "새벽 네 시 오십 분. 배본까지 십 분. 취소선은 그어졌지만, 그 줄은 아직 남의 글씨다.",
      },
      recap: [
        { title: "현의 성질", body: "중심에서 현에 내린 수선은 현을 이등분한다. 반쪽 = √(r² − d²)." },
        { title: "접선의 성질", body: "접선은 접점의 반지름과 수직. 한 점에서 그은 두 접선의 길이는 같다." },
        { title: "원주각", body: "원주각 = 중심각 × 1/2. 같은 호의 원주각은 모두 같다." },
        { title: "반원과 지름", body: "반원의 원주각은 90°. 90°인 원주각의 반대편 변은 지름." },
        { title: "내접사각형", body: "마주 보는 두 각의 합은 180°." },
        { title: "접현각", body: "접선과 현이 이루는 각은 그 현이 만드는 원주각과 같다." },
      ],
    },

    /* ═══════════════════════════════ 2단계 ═══════════════════════════════ */
    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 유담의 계산",
      shortName: "유담의 계산",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 04:50", name: "반쪽과 전체", topic: "교정지 뒷면 · 첫 줄" },
      finale: { kicker: "TRUE · 04:59", name: "남은 각 하나", topic: "중심각 80 · 내가 쓴 마지막 줄" },
      rooms: [
        /* ─────────────────────────── 2-A · 반쪽과 전체 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "반쪽과 전체", nameEn: "HALF AND WHOLE",
          topic: "현의 반쪽과 전체", clock: "04:50", bg: "./assets/img/room-string.jpg",
          enter: [
            { who: "narr", text: "(실과 말뚝. 손에 든 교정지가 뒤집혀 있다. 뒷면에 유담의 계산이 있다.)" },
            { who: "dogyeong", text: "중심은 한 점 → 그 점이 없으면 원이 아니다 → 도시는 무너진다." },
            { who: "bom", text: "첫 번째 화살표가 이상해요." },
            { who: "dogyeong", text: "중심이 없어도 원은 남아 있어." },
            { who: "bom", text: "원이 남아 있으면요?" },
            { who: "dogyeong", text: "중심을 다시 찾을 수 있어. 원 위의 점들이 가리켜." },
            { who: "narr", text: "(뒷면의 계산이 도시 위에 겹쳐 찍힌다. 원판의 반지름이 5에서 13으로 바뀌어 있다.)" },
            { who: "bom", text: "방이 다시 찍혔어요. 수가 달라요." },
            { who: "dogyeong", text: "취소선은 그 줄 하나만 막아. 계산이 살아 있으면 도시는 그 계산대로 서." },
            { who: "bom", text: "표석도요?" },
            { who: "dogyeong", text: "표석 자리도 다시 빈 홈으로 찍혔어." },
            { who: "narr", text: "(원판에 반지름 13과 중심에서 현까지의 거리 5가 새겨져 있다.)" },
            { who: "dogyeong", text: "반쪽과 전체를 바꾸지 마. 그게 이 사람의 계산이야." },
            { who: "bom", text: "또 틀리면 표석은요?" },
            { who: "dogyeong", text: "안 돌아와. 이 계산이 마지막이야." },
          ],
          hotspots: [
            {
              id: "arc13", x: 30, y: 46, label: "반지름 13", icon: "◷",
              lines: [
                { who: "narr", text: "(원판에 반지름 눈금 13. 중심 자리에서 원까지.)" },
                { who: "dogyeong", text: "반지름 13. 이번엔 5-12-13이야." },
              ],
              found: "반지름 13 — 5-12-13의 직각삼각형이 나온다.",
            },
            {
              id: "halfMark", x: 52, y: 62, label: "현의 반쪽 표시", icon: "⌇",
              lines: [
                { who: "narr", text: "(현 위에 반쪽 표시. 한쪽에만 12가 적혀 있다.)" },
                { who: "bom", text: "12는 반쪽이에요?" },
                { who: "dogyeong", text: "그래. 유담은 이 12를 현 전체로 읽었어." },
              ],
              found: "현의 반쪽 표시 — 12는 반쪽. 전체는 그 두 배.",
            },
            {
              id: "redCircle", x: 74, y: 40, label: "빨간 동그라미", icon: "◎",
              lines: [
                { who: "narr", text: "(교정지 옆에 빨간 동그라미. 유담이 틀린 자리에 찍혀 있다.)" },
                { who: "dogyeong", text: "여기서 계산이 갈렸어. 반쪽을 전체로 썼어." },
              ],
              found: "빨간 동그라미 — 반쪽을 전체로 쓴 자리.",
            },
            {
              id: "s2r1_chalk", x: 22, y: 70, label: "분필 계산", icon: "✎",
              lines: [
                { who: "narr", text: "(바닥에 5 : 12 : 13이 적혀 있다. 12에 동그라미.)" },
                { who: "dogyeong", text: "빗변이 반지름 13, 한 변이 현의 반쪽 12. 나머지 변이 중심에서 현까지의 거리야." },
              ],
              found: "분필 계산 — 5 : 12 : 13. 12가 반쪽 현.",
            },
            {
              id: "proofBack", x: 64, y: 74, label: "교정지 뒷면", icon: "▤",
              lines: [
                { who: "narr", text: "(교정지 뒷면. 유담의 필체로 쓴 세 문장이 화살표로 이어져 있다.)" },
                { who: "bom", text: "「중심은 한 점」… 그럼 그 점을 찾으면 돼요?" },
                { who: "dogyeong", text: "가운데를 파서는 못 찾아. 둘레가 알려 줘." },
              ],
              found: "교정지 뒷면 — 「중심은 한 점 → 그 점이 없으면 원이 아니다 → 무너진다」.",
            },
          ],
          gate: {
            clues: ["arc13", "halfMark", "redCircle"],
            nudge: [
              { who: "dogyeong", text: "반지름 13, 반쪽 표시, 그리고 빨간 동그라미. 셋부터 보자." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "반쪽과 전체", sub: "HALF OR WHOLE", icon: "◎",
            lead: "반지름 13, 중심에서 현까지 5. 반쪽과 전체를 구분하지 못하면 유담의 계산이 그대로 남고 도시는 중심을 얻지 못합니다.",
            steps: [
              {
                type: "num",
                formula: "반지름 13 · 중심에서 현까지 5",
                question: "반지름 13cm, 중심에서 현까지 거리 5cm일 때, 현의 길이는?",
                label: "현", unit: "cm",
                answer: 24, answerText: "24cm",
                traps: [
                  { v: 12, who: "bom", text: "12는 반쪽이에요. 현 전체는 반쪽 두 개예요." },
                  { v: 26, who: "dogyeong", text: "26은 지름이야. 현의 길이가 아니야." },
                  { v: 13, who: "bom", text: "13은 반지름이에요. 원 위의 두 점을 잇는 선이 현이에요." },
                ],
                wrong: { who: "dogyeong", text: "5 : 12 : 13이야. 12가 반쪽인지 전체인지 봐." },
              },
              {
                type: "num",
                formula: "지름 26 · 현 24",
                question: "지름 26cm, 현 24cm일 때, 중심에서 현까지의 거리는?",
                label: "거리", unit: "cm",
                answer: 5, answerText: "5cm",
                traps: [{ v: 12, who: "bom", text: "12는 현의 반쪽이에요. 중심에서 잰 거리가 아니에요." }],
                wrong: { who: "dogyeong", text: "반지름 13, 현의 반쪽 12. 나머지 한 변이 거리야." },
              },
            ],
            wrong: { who: "dogyeong", text: "반쪽을 전체로 쓰지 마. 그게 유담의 계산이야." },
            solveLines: [
              { who: "dogyeong", text: "반쪽 12, 현 전체 24, 거리 5." },
              { who: "bom", text: "유담은 12에서 멈췄어요." },
              { who: "dogyeong", text: "그래. 반쪽을 전체로 읽으면 계산이 틀어져." },
              { who: "narr", text: "(교정지의 빨간 동그라미가 하나 지워진다.)" },
              { who: "narr", text: "(실을 풀어 각의 마당 쪽으로 간다. 원판의 눈금이 반대로 끼워져 있다.)" },
            ],
            explanation: `
              <h4>반쪽과 전체를 구분하기</h4>
              <p>반지름 13cm, 중심에서 현까지 5cm이면 직각삼각형의 세 변이 5 : 12 : 13입니다.
              여기서 12는 <b>현의 반쪽</b>입니다.</p>
              <ul>
                <li>현의 길이 = 12 × 2 = <b>24cm</b></li>
                <li>지름 26cm(반지름 13cm), 현 24cm → 반쪽 12cm, 거리 = √(13² − 12²) = <b>5cm</b></li>
              </ul>
              <p>반쪽 현을 그대로 답으로 쓰면 전체가 반으로 줄어듭니다. 문제가 반쪽을 묻는지 전체를 묻는지 확인하세요.</p>
              <p class="answer-line">정답 — 24cm · 5cm</p>`,
          },
          hints: [
            "반지름 13, 반쪽 12. 5-12-13에서 12가 어느 쪽인지 봐.",
            "유담은 반쪽을 전체로 읽었어. 문제가 묻는 것이 반쪽인지 전체인지 봐.",
            "빨간 동그라미가 찍힌 자리를 봐. 거기서 계산이 갈렸어.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── 2-B · 배수 반대 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "배수 반대", nameEn: "THE FLIPPED MULTIPLE",
          topic: "중심각과 원주각의 배수", clock: "04:52", bg: "./assets/img/room-angle.jpg",
          enter: [
            { who: "narr", text: "(각의 마당. 원판의 눈금이 반대로 새겨져 있다.)" },
            { who: "bom", text: "수가 뒤집혀 있어요." },
            { who: "dogyeong", text: "유담의 계산이야. 원주각을 중심각의 두 배로 했어." },
            { who: "bom", text: "두 배로 하면 안 돼요?" },
            { who: "dogyeong", text: "원주각이 25도면 중심각이 그 두 배지." },
            { who: "bom", text: "25를 반으로 나누면 12.5인데요." },
            { who: "dogyeong", text: "그게 반대야. 중심이 더 커." },
            { who: "bom", text: "여기서 틀리면 광장은요?" },
            { who: "dogyeong", text: "각이 반으로 줄어. 길도 같이 줄어." },
            { who: "narr", text: "(원판에 25도와 130도가 새겨져 있다.)" },
          ],
          hotspots: [
            {
              id: "arc25", x: 30, y: 46, label: "원주각 25°", icon: "◠",
              lines: [
                { who: "narr", text: "(둘레 쪽 눈금 25. 원주각.)" },
                { who: "dogyeong", text: "둘레에서 잰 각. 이걸 두 배 해." },
              ],
              found: "원주각 25° — 중심각은 그 두 배.",
            },
            {
              id: "arc130", x: 70, y: 46, label: "중심각 130°", icon: "◎",
              lines: [
                { who: "narr", text: "(중심 쪽 눈금 130. 중심각.)" },
                { who: "bom", text: "이건 반으로 나누는 거예요?" },
                { who: "dogyeong", text: "그래. 중심에서 잰 각이 더 커." },
              ],
              found: "중심각 130° — 원주각은 그 절반.",
            },
            {
              id: "reverse", x: 52, y: 64, label: "반대로 새긴 눈금", icon: "⇄",
              lines: [
                { who: "narr", text: "(눈금판의 두 눈금 사이. 둘레에서 중심으로 가는 화살표에 ÷2가 새겨져 있다.)" },
                { who: "dogyeong", text: "유담은 배수를 반대로 걸었어. 그래서 답이 반으로 줄었지." },
              ],
              found: "반대로 새긴 눈금 — 배수를 반대로 걸어 둔 자리.",
            },
            {
              id: "s2r2_penCircle", x: 76, y: 66, label: "빨간 동그라미", icon: "◎",
              lines: [
                { who: "narr", text: "(교정지에 빨간 동그라미. 12.5에 표시가 되어 있다.)" },
                { who: "dogyeong", text: "12.5. 반으로 나눈 흔적이야." },
              ],
              found: "빨간 동그라미 — 12.5. 반으로 나눈 흔적.",
            },
            {
              id: "s2r2_chalk", x: 20, y: 66, label: "분필 계산", icon: "✎",
              lines: [
                { who: "narr", text: "(바닥에 25 × 2와 130 ÷ 2가 나란히 적혀 있다.)" },
                { who: "dogyeong", text: "중심각은 곱하고, 원주각은 나눠. 반대로 하지 마." },
              ],
              found: "분필 계산 — 25 × 2, 130 ÷ 2. 배수 방향이 반대다.",
            },
          ],
          gate: {
            clues: ["arc25", "arc130", "reverse"],
            nudge: [
              { who: "dogyeong", text: "원주각 25도, 중심각 130도, 그리고 뒤집힌 눈금판. 셋부터 보자." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "배수 반대", sub: "THE FLIPPED MULTIPLE", icon: "⇄",
            lead: "원주각에서 중심각으로, 중심각에서 원주각으로 배수를 옮겨 검산합니다. 반대로 옮기면 광장의 각이 전부 반으로 줄어 찍힙니다.",
            steps: [
              {
                type: "num",
                formula: "원주각 25°",
                question: "원주각이 25°일 때, 같은 호의 중심각은?",
                label: "중심각", unit: "°",
                answer: 50, answerText: "50°",
                traps: [
                  { v: 12.5, who: "bom", text: "중심각은 원주각의 두 배예요. 반으로 나누면 반대예요." },
                  { v: 25, who: "dogyeong", text: "25는 원주각 그대로야. 중심각은 그 두 배." },
                ],
                wrong: { who: "dogyeong", text: "중심각은 원주각의 두 배야. 반으로 나누지 마." },
              },
              {
                type: "num",
                formula: "중심각 130°",
                question: "중심각이 130°일 때, 같은 호의 원주각은?",
                label: "원주각", unit: "°",
                answer: 65, answerText: "65°",
                traps: [{ v: 260, who: "bom", text: "원주각은 중심각의 절반이에요. 두 배가 아니에요." }],
                wrong: { who: "dogyeong", text: "원주각은 중심각의 절반. 두 배로 늘리면 반대야." },
              },
            ],
            wrong: { who: "dogyeong", text: "중심과 둘레, 어느 쪽이 큰 각인지 확인해." },
            solveLines: [
              { who: "dogyeong", text: "25의 두 배는 50. 130의 절반은 65." },
              { who: "bom", text: "중심이 늘 두 배예요." },
              { who: "dogyeong", text: "그래. 그 한 줄만 뒤집히지 않으면 돼." },
              { who: "narr", text: "(눈금판이 제자리로 돌아간다. 반원의 벽 쪽으로 간다.)" },
            ],
            explanation: `
              <h4>중심각은 원주각의 두 배</h4>
              <p>같은 호에 대해 중심각은 원주각의 정확히 두 배입니다.</p>
              <ul>
                <li>원주각 25° → 중심각 = 25 × 2 = <b>50°</b></li>
                <li>중심각 130° → 원주각 = 130 ÷ 2 = <b>65°</b></li>
              </ul>
              <p>원주각을 반으로 나누거나 중심각을 두 배로 늘리면 배수가 반대가 됩니다.
              어느 각이 중심에 있는지 먼저 확인하세요.</p>
              <p class="answer-line">정답 — 50° · 65°</p>`,
          },
          hints: [
            "원판의 눈금이 어느 쪽에 붙어 있는지 봐. 중심 쪽이 더 커.",
            "어느 쪽에 2를 곱하고 어느 쪽을 2로 나누는지 종이에 적어 봐.",
            "25와 130 중 어느 쪽이 중심각인지 다시 확인해.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── 2-C · 같은 각? ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "같은 각?", nameEn: "THE SAME ANGLE?",
          topic: "내접사각형 · 반원의 원주각", clock: "04:55", bg: "./assets/img/room-semicircle.jpg",
          enter: [
            { who: "narr", text: "(반원의 벽. 내접사각형 판이 비스듬히 기울어 있다.)" },
            { who: "bom", text: "마주 보는 각이 같다고 적혀 있어요." },
            { who: "dogyeong", text: "유담의 계산이야. 더하면 180이 돼." },
            { who: "bom", text: "같은 게 아니에요?" },
            { who: "dogyeong", text: "같으면 90도씩이 돼. 180을 둘로 나눈 거니까." },
            { who: "narr", text: "(판 옆에 지름 AB와 두 점 C, D가 새겨져 있다.)" },
            { who: "bom", text: "여기 각이 두 개예요. 둘 다 90도 같아요." },
            { who: "dogyeong", text: "그건 같아. 반원의 원주각이니까." },
            { who: "bom", text: "판이 다시 기울면요?" },
            { who: "dogyeong", text: "반원의 벽이 닫혀. 표석 자리로 가는 길이야." },
          ],
          hotspots: [
            {
              id: "ratio", x: 30, y: 44, label: "∠A : ∠C = 1 : 2", icon: "▱",
              lines: [
                { who: "narr", text: "(내접사각형 판에 비가 적혀 있다. 1 대 2.)" },
                { who: "bom", text: "1 대 2면 반씩 나눠 90도와 90도예요?" },
                { who: "dogyeong", text: "합이 180이야. 3으로 나눠 봐." },
              ],
              found: "∠A : ∠C = 1 : 2 — 마주 보는 각의 합은 180°.",
            },
            {
              id: "diameterAB", x: 64, y: 40, label: "지름 AB", icon: "▭",
              lines: [
                { who: "narr", text: "(지름 AB. 그 위에 두 점 C, D가 찍혀 있다.)" },
                { who: "dogyeong", text: "지름 위의 두 원주각은 각각 90도야." },
              ],
              found: "지름 AB — 그 위의 원주각은 각각 90°.",
            },
            {
              id: "sameArc", x: 52, y: 62, label: "두 원주각", icon: "◠",
              lines: [
                { who: "narr", text: "(같은 호를 보는 두 각. 눈금이 둘 다 90.)" },
                { who: "bom", text: "둘 다 같아요." },
                { who: "dogyeong", text: "반원의 원주각은 늘 90. 이건 같아지는 게 맞아." },
                { who: "dogyeong", text: "내접사각형의 마주 보는 각은 달라. 헷갈리지 마." },
              ],
              found: "두 원주각 — 반원 위에서는 둘 다 90°로 같다.",
            },
            {
              id: "s2r3_penCircle", x: 76, y: 66, label: "빨간 동그라미", icon: "◎",
              lines: [
                { who: "narr", text: "(교정지에 빨간 동그라미. 90과 90이 나란히.)" },
                { who: "dogyeong", text: "유담은 두 자리를 같은 수로 채웠어." },
              ],
              found: "빨간 동그라미 — 마주 보는 각을 같은 수로 채운 자리.",
            },
            {
              id: "s2r3_chalk", x: 20, y: 66, label: "분필 계산", icon: "✎",
              lines: [
                { who: "narr", text: "(바닥에 180 ÷ 3이라고 적혀 있다. 나눈 몫은 지워져 있다.)" },
                { who: "bom", text: "3으로 나누는 게 어디서 나와요?" },
                { who: "dogyeong", text: "1 대 2니까 전체가 3이야. 합이 180이지." },
              ],
              found: "분필 계산 — 180 ÷ 3. 비 1 : 2의 몫.",
            },
          ],
          gate: {
            clues: ["ratio", "diameterAB", "sameArc"],
            nudge: [
              { who: "dogyeong", text: "비 1 대 2, 지름 AB, 그리고 두 원주각. 셋부터 보자." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "같은 각?", sub: "THE SAME ANGLE?", icon: "▱",
            lead: "마주 보는 각과 같은 호의 각을 구분해 검산합니다. 구분하지 못하면 판이 다시 기울고 반원의 벽이 닫힙니다.",
            steps: [
              {
                type: "num",
                formula: "내접사각형 · ∠A : ∠C = 1 : 2",
                question: "원에 내접한 사각형 ABCD에서 ∠A : ∠C = 1 : 2일 때, ∠A는?",
                figure: "cyclic",
                label: "∠A", unit: "°",
                answer: 60, answerText: "60°",
                traps: [
                  { v: 90, who: "bom", text: "1 대 2를 반으로 나누면 1 대 1이 돼요. 비를 지켜야 해요." },
                  { v: 120, who: "dogyeong", text: "∠C가 두 배인 쪽이야. ∠A는 작은 쪽이야." },
                ],
                wrong: { who: "dogyeong", text: "마주 보는 각의 합이 180도야. 비를 지켜서 나눠." },
              },
              {
                type: "num",
                formula: "지름 AB · 두 원주각 ∠ACB, ∠ADB",
                question: "지름 AB에 대한 두 원주각 ∠ACB와 ∠ADB의 합은?",
                figure: "semicircle",
                label: "합", unit: "°",
                answer: 180, answerText: "180°",
                traps: [{ v: 90, who: "bom", text: "각각이 90도예요. 둘을 더해야 해요." }],
                wrong: { who: "dogyeong", text: "반원의 원주각이 각각 90도야. 둘을 더해." },
              },
            ],
            wrong: { who: "dogyeong", text: "마주 보는 각의 합과 같은 호의 각을 구분해." },
            solveLines: [
              { who: "dogyeong", text: "60도, 그리고 180도." },
              { who: "bom", text: "같은 호의 각은 같고, 마주 보는 각은 더해야 하네요." },
              { who: "dogyeong", text: "그 두 개를 섞으면 유담처럼 계산해." },
              { who: "narr", text: "(내접사각형 판이 반듯하게 선다. 다섯 기둥으로 난 길이 열린다.)" },
            ],
            explanation: `
              <h4>같은 각과 더해서 180인 각</h4>
              <p><b>같은 호</b>에 대한 원주각은 크기가 모두 같습니다. 반원 위의 두 원주각은 각각 90°이므로
              합은 90 + 90 = <b>180°</b>입니다.</p>
              <p><b>내접사각형</b>에서 마주 보는 두 각은 크기가 같지 않고, 합이 180°입니다.
              ∠A : ∠C = 1 : 2이면 180°를 3등분하여 ∠A = <b>60°</b>, ∠C = 120°입니다.</p>
              <p>같은 호의 각(같아짐)과 내접사각형의 각(더해서 180)을 섞으면 계산이 어긋납니다.</p>
              <p class="answer-line">정답 — 60° · 180°</p>`,
          },
          hints: [
            "마주 보는 각의 합은 180°야. 그 합을 비 1 대 2로 나눠 봐.",
            "지름 위의 두 원주각이 각각 몇 도인지 먼저 구해.",
            "같은 호의 각은 같고, 마주 보는 각은 더해야 해. 이 방의 두 답이 어느 쪽인지 봐.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── 2-D · 변형 방 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "변형 방 · 다섯 기둥", nameEn: "THE VARIED PILLARS",
          topic: "접현각 · 두 접선", clock: "04:57", bg: "./assets/img/room-pillars.jpg",
          enter: [
            { who: "narr", text: "(다섯 기둥. 접선 레일의 각이 바뀌어 있다.)" },
            { who: "dogyeong", text: "같은 기믹, 다른 수. 접현각이 40도야." },
            { who: "bom", text: "그럼 원주각도 40도예요?" },
            { who: "dogyeong", text: "맞아. 접현각은 원주각과 같아." },
            { who: "bom", text: "두 접선이 이루는 각은 50도예요." },
            { who: "dogyeong", text: "그건 중심의 각을 물을 거야. 사각형을 그려." },
            { who: "bom", text: "기둥이 하나 어긋나면요?" },
            { who: "dogyeong", text: "광장이 다시 원이 아니게 돼. 다섯 기둥이 다 서야 해." },
            { who: "narr", text: "(계기판은 아직 긁혀 있다. 이 방의 차례가 아니다.)" },
          ],
          hotspots: [
            {
              id: "tc40", x: 30, y: 46, label: "접현각 40°", icon: "✕",
              lines: [
                { who: "narr", text: "(접선과 현 사이의 각. 40도.)" },
                { who: "dogyeong", text: "접현각 40. 그 현의 원주각도 40이야." },
              ],
              found: "접현각 40° — 그 현이 만드는 원주각도 40°.",
            },
            {
              id: "tan50", x: 68, y: 44, label: "두 접선 50°", icon: "⊥",
              lines: [
                { who: "narr", text: "(두 기둥의 접선이 50도에서 만난다.)" },
                { who: "bom", text: "50도를 그대로 쓰면 안 되나요?" },
                { who: "dogyeong", text: "접점의 두 각이 90씩 있어. 남는 걸 봐." },
              ],
              found: "두 접선 50° — 중심의 각은 360 − 90 − 90 − 50.",
            },
            {
              id: "gap", x: 50, y: 64, label: "기둥 사이 눈금", icon: "◠",
              lines: [
                { who: "narr", text: "(기둥 사이 눈금은 지워져 있다. 이번엔 쓰지 않는다.)" },
                { who: "dogyeong", text: "여기 숫자는 지워. 접선의 각만 쓰면 돼." },
              ],
              found: "기둥 사이 눈금 — 지워져 있다. 접선의 각만 쓴다.",
            },
            {
              id: "rail", x: 22, y: 68, label: "접선 레일", icon: "▭",
              lines: [
                { who: "narr", text: "(레일이 두 기둥에 걸려 있다. 접점이 둘.)" },
                { who: "dogyeong", text: "접점이 둘이면 직각이 둘. 그것부터 빼." },
              ],
              found: "접선 레일 — 접점이 둘, 직각이 둘.",
            },
            {
              id: "pillars5", x: 82, y: 64, label: "서지 못한 기둥", icon: "▮",
              lines: [
                { who: "narr", text: "(다섯 기둥 중 하나가 조금 비뚤어 서 있다.)" },
                { who: "bom", text: "이 기둥만 다시 세우면 돼요?" },
                { who: "dogyeong", text: "다섯이 다 서야 광장이 원이 돼. 하나만 남겨 두지 마." },
              ],
              found: "서지 못한 기둥 — 다섯이 모두 서야 광장이 원이 된다.",
            },
          ],
          gate: {
            clues: ["tc40", "tan50", "rail"],
            nudge: [
              { who: "dogyeong", text: "접현각 40도, 두 접선 50도, 그리고 레일. 셋부터 보자." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "변형 · 다섯 기둥", sub: "THE VARIED PILLARS", icon: "◭",
            lead: "같은 기믹, 다른 수. 접현각과 두 접선의 각을 검산합니다. 두 자리를 섞으면 기둥 사이가 다시 닫힙니다.",
            steps: [
              {
                type: "num",
                formula: "접현각 40°",
                question: "접선과 현이 이루는 각이 40°일 때, 그 현이 만드는 원주각은?",
                label: "원주각", unit: "°",
                answer: 40, answerText: "40°",
                traps: [{ v: 20, who: "bom", text: "접현각은 원주각과 같아요. 반으로 나누지 마세요." }],
                wrong: { who: "dogyeong", text: "접현각은 그 현의 원주각과 같아." },
              },
              {
                type: "num",
                formula: "두 접선이 50°를 이룬다",
                question: "두 접선이 50°를 이룰 때, ∠AOB는?",
                label: "∠AOB", unit: "°",
                answer: 130, answerText: "130°",
                traps: [
                  { v: 50, who: "bom", text: "접점의 두 각이 90도씩이에요. 50도를 그대로 쓰면 안 돼요." },
                  { v: 65, who: "dogyeong", text: "65는 중심의 각을 반으로 나눈 수야. 묻는 건 중심의 각이야." },
                ],
                wrong: { who: "dogyeong", text: "사각형의 각 네 개를 더하면 360이야. 남는 각을 구해." },
              },
            ],
            wrong: { who: "dogyeong", text: "접현각과 두 접선의 각은 다른 자리야. 다시 봐." },
            solveLines: [
              { who: "dogyeong", text: "40도, 그리고 130도." },
              { who: "bom", text: "접현각은 그대로, 두 접선은 360에서 빼는 거네요." },
              { who: "dogyeong", text: "그래. 두 자리를 섞지 마." },
              { who: "narr", text: "(레일이 물러나고 기둥 사이가 열린다. 기둥 사이로 광장이 보인다.)" },
            ],
            explanation: `
              <h4>같은 기믹, 다른 수</h4>
              <p>접현각 40°이면 그 현이 만드는 원주각도 <b>40°</b>입니다. 절반이 아닙니다.</p>
              <p>두 접선이 50°를 이루면 사각형 PAOB에서
              90 + 90 + 50 + ∠AOB = 360, ∠AOB = <b>130°</b>입니다.</p>
              <p>접현각은 그대로 옮기고, 두 접선의 각은 사각형의 각 합에서 구합니다.
              두 성질을 섞으면 20이나 65 같은 값이 나옵니다.</p>
              <p class="answer-line">정답 — 40° · 130°</p>`,
          },
          hints: [
            "접현각은 그 현의 원주각과 같아. 수를 그대로 옮겨.",
            "접점의 두 각과 50도를 사각형 PAOB의 각 합에서 빼 봐.",
            "남는 각이 중심의 각이야. 접현각 40과 섞지 마.",
          ],
          next: "s2r5",
        },

        /* ─────────────────────────── 2-E · 남은 각 하나 ─────────────────────────── */
        {
          id: "s2r5", no: "05", name: "남은 각 하나", nameEn: "THE ONE REMAINING ANGLE",
          topic: "중심 복원 · 80", clock: "04:58", bg: "./assets/img/room-plaza.jpg",
          enter: [
            { who: "narr", text: "(광장 한가운데. 다시 빈 홈이 된 표석 자리 위에 실 두 가닥이 놓여 있다.)" },
            { who: "bom", text: "표석이 또 없어졌어요." },
            { who: "dogyeong", text: "계산이 아직 살아 있어. 각을 맞추면 다시 들어와." },
            { who: "bom", text: "중심이 여기 있었어요?" },
            { who: "dogyeong", text: "가운데가 아니라, 둘레에서 찾을 거야." },
            { who: "bom", text: "둘레에 각이 하나 남아 있어요. 40도." },
            { who: "dogyeong", text: "그 각이 중심을 가리켜. 두 배 하면 중심의 각이야." },
            { who: "bom", text: "그럼 중심이 돌아와요?" },
            { who: "dogyeong", text: "중심은 사라진 게 아니야. 안 보였을 뿐이야." },
            { who: "narr", text: "(봄이 실 끝을 잡는다. 손이 떨린다.)" },
            { who: "bom", text: "제 자리도 둘레에 있어요?" },
            { who: "dogyeong", text: "그래. 네 자리는 네가 찍어." },
          ],
          hotspots: [
            {
              id: "arc40", x: 50, y: 44, label: "남은 원주각 40°", icon: "◠",
              lines: [
                { who: "narr", text: "(원 위의 세 점. 둘레의 각 하나만 남아 있다. 40도.)" },
                { who: "bom", text: "이 각만 남았어요." },
                { who: "dogyeong", text: "그 각이 중심을 가리켜." },
              ],
              found: "남은 원주각 40° — 중심각은 그 두 배.",
            },
            {
              id: "threePoints", x: 30, y: 56, label: "원 위의 세 점", icon: "◎",
              lines: [
                { who: "narr", text: "(원 위에 점 셋. 두 점은 실의 끝, 하나는 각의 꼭짓점.)" },
                { who: "dogyeong", text: "원 위의 두 점과 그 사이의 각. 그거면 중심이 나와." },
              ],
              found: "원 위의 세 점 — 두 점과 각 하나로 중심이 계산된다.",
            },
            {
              id: "oldGauge", x: 70, y: 60, label: "빈 표석 자리", icon: "◎",
              lines: [
                { who: "narr", text: "(표석 자리. 홈만 남아 있다. 아직 비어 있다.)" },
                { who: "bom", text: "여기 다시 들어와요?" },
                { who: "dogyeong", text: "각이 맞으면 들어와." },
              ],
              found: "빈 표석 자리 — 각이 맞으면 표석이 돌아온다.",
            },
            {
              id: "s2r5_chalk", x: 22, y: 70, label: "봄의 분필", icon: "✎",
              lines: [
                { who: "narr", text: "(바닥에 분필 자국. 세 집 쪽으로 짧은 선이 그어져 있다.)" },
                { who: "bom", text: "세 집이 다 같은 거리였으면 좋겠어요." },
                { who: "dogyeong", text: "이번엔 같은 거리여도 돼. 그걸 네가 먼저 받아들여." },
              ],
              found: "봄의 분필 — 세 집 쪽으로 그은 짧은 선.",
            },
            {
              id: "stringPair", x: 78, y: 76, label: "바닥의 실 두 가닥", icon: "∞",
              lines: [
                { who: "narr", text: "(바닥에 실 두 가닥. 한 끝은 원 위의 두 점에 묶여 있다.)" },
                { who: "dogyeong", text: "가운데를 파지 않아도 돼. 이 두 가닥이 각을 만들면 중심이 나와." },
              ],
              found: "바닥의 실 두 가닥 — 원 위의 두 점과 각 하나면 중심이 나온다.",
            },
          ],
          gate: {
            clues: ["arc40", "threePoints", "oldGauge"],
            nudge: [
              { who: "dogyeong", text: "남은 각 40도, 원 위의 세 점, 그리고 빈 표석 자리. 셋부터 보자." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "남은 각 하나", sub: "THE LAST ANGLE", icon: "◎",
            lead: "원 위의 두 점과 남은 원주각 40°. 중심각을 복원합니다. 못 세우면 표석은 빈 홈으로 남고 봄은 자기 자리를 찍지 못합니다.",
            steps: [
              {
                type: "string",
                prompt: "실 두 가닥을 원 위의 두 점에 걸고, 각의 꼭짓점을 옮겨 보세요.",
                question: "원 위의 세 점에서 ∠ACB = 40°일 때, 중심각 ∠AOB는?",
                centralAngle: 80, given: "inscribed",
                answer: 80, answerText: "80°", unit: "°",
                traps: [{ v: 20, who: "bom", text: "중심각은 원주각의 두 배예요. 반으로 나누면 반대예요." }],
                wrong: { who: "dogyeong", text: "중심각은 원주각의 두 배야. 40을 두 번 더해." },
              },
            ],
            wrong: { who: "dogyeong", text: "둘레의 각과 중심의 각, 어느 쪽이 두 배인지 확인해." },
            solveLines: [
              { who: "dogyeong", text: "40의 두 배. 80." },
              { who: "bom", text: "중심이 여기 있었어요." },
              { who: "dogyeong", text: "가운데가 아니라, 둘레에서 찾았어." },
              { who: "narr", text: "(실 두 가닥이 80도에서 만난다. 빈 홈에 표석이 내려앉는다.)" },
              { who: "bom", text: "여기요. 여기면 세 집이 다 같아요. 중심 자리예요." },
              { who: "narr", text: "(봄이 분필로 광장 한가운데, 빈 표석 자리에 점을 찍는다. 세 집에서 같은 거리인 중심이다.)" },
              { who: "dogyeong", text: "맞아. 세 집에서 같은 거리인 점은 그 한 곳뿐이야. 그게 중심이야." },
              { who: "narr", text: "(봄이 이번엔 광장 둘레에 작은 점을 따로 찍는다.)" },
              { who: "bom", text: "그리고 여기가 제 자리예요. 중심이 서면, 저는 둘레에 남을게요." },
              { who: "dogyeong", text: "그래. 네 자리는 네가 찍는 거야." },
              { who: "narr", text: "(도경이 교정지 뒷면의 틀린 줄에 빨간 펜을 긋는다. 그 아래에 새 두 줄을 쓴다.)" },
              { who: "dogyeong", text: "중심을 잃어도 원은 남는다. 원 위의 두 점이 중심을 다시 가리킨다." },
              { who: "narr", text: "(봄이 보따리를 광장지기 자리 옆에 내려놓는다. 첫차가 지나간다.)" },
            ],
            explanation: `
              <h4>중심을 잃어도 원은 남는다</h4>
              <p>중심 표석이 사라져도 원 위의 점들은 그대로 남아 있습니다.
              원 위의 두 점 A, B와 그 사이의 각 ∠ACB를 알면 중심각을 계산할 수 있습니다.</p>
              <ul>
                <li>원주각 ∠ACB = 40°</li>
                <li>중심각 ∠AOB = 40 × 2 = <b>80°</b></li>
              </ul>
              <p>중심은 가운데를 파서 찾는 것이 아니라, 둘레의 각이 가리키는 자리로 다시 세울 수 있습니다.</p>
              <p class="answer-line">정답 — 80°</p>`,
          },
          hints: [
            "남은 각이 하나야. 그 각이 어느 쪽을 마주 보고 있는지 봐.",
            "원주각과 중심각 중 어느 쪽을 두 배로 하는지 적어 봐.",
            "각의 마당에서 실 두 가닥이 만든 40°가 중심을 가리켰어. 같은 관계를 여기서 써.",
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
          { bg: "./assets/img/ending-true-1.jpg", caption: "중심은 여기 있었어. 가운데가 아니라, 둘레에서." },
          { bg: "./assets/img/ending-true-2.jpg", caption: "여기요. 여기면 세 집이 다 같아요." },
          { bg: "./assets/img/ending-true-3.jpg", caption: "중심을 잃어도 원은 남는다. 원 위의 두 점이 중심을 다시 가리킨다." },
        ],
        letterTitle: "고친 줄",
        letter: [
          "중심을 잃어도 원은 남는다.",
          "원 위의 두 점이 중심을 다시 가리킨다.",
          "",
          "— 6장, 광장 (빨간 펜) · 쓴 사람 최도경",
        ],
        noteKicker: "이면 · 계산의 오류",
        note: "유담의 계산에서 틀린 줄은 「그 점이 없으면 원이 아니다」였다. 중심 표석이 없어도 원 위의 점들은 남아 있고, 두 점과 그 사이의 각 하나면 중심의 자리가 계산으로 나온다. 도경은 중심을 가운데에서 찾지 않고 둘레에서 찾았다. 세 집에서 같은 거리인 중심은 표석 자리 한 곳이고, 봄은 그 중심과 별개로 광장 둘레의 자기 자리를 직접 표시했다. 보따리는 광장지기 자리에 세워 두었다.",
        outro: "새벽 다섯 시. 인쇄기는 마지막 면을 물지 않았다. 광장 바닥의 줄에는 빨간 펜으로 새 문장이 남았다. 다음 날, 책등에는 아홉 번째 장 대신 6장의 제목이 찍힌다 — 「중심을 잃은 도시」.",
      },
      recap: [
        { title: "반쪽과 전체", body: "반쪽 현 = √(r² − d²). 현 전체는 그 두 배. 5 : 12 : 13." },
        { title: "배수 방향", body: "중심각 = 원주각 × 2, 원주각 = 중심각 ÷ 2. 반대로 걸지 않는다." },
        { title: "같은 호", body: "같은 호의 원주각은 모두 같다. 반원이면 각각 90°." },
        { title: "내접사각형", body: "마주 보는 두 각의 합은 180°. 비가 주어지면 180°를 나눠 구한다." },
        { title: "접현각", body: "접선과 현의 각 = 그 현이 만드는 원주각. 절반이 아니다." },
        { title: "고친 줄", body: "중심을 잃어도 원은 남는다. 원 위의 두 점이 중심을 다시 가리킨다." },
      ],
    },
  },
};
