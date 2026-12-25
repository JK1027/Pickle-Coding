/* ==========================================================================
   빈 페이지 · S2-EP03 — 얼마까지 버티는가 (일차부등식)
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   세계관 정본: docs/math2/world-bible.md (S2 1.0) · docs/math2/episodes/ep03-how-much-it-holds.md
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 적재 저울 · 뒤집힘 판 (그리고 수직선 밀대)
   ========================================================================== */

const GAME = {
  meta: {
    title: "빈 페이지",
    titleEn: "THE BLANK PAGE",
    episode: "S2-EP03",
    subtitle: "중학교 2학년 수학 · 3단원",
    unit: "일차부등식",
    tagline: "자정, 4번 다리가 휜다.",
    version: "1.0",
    password: "S2-DOOR3-4",
    endingVideo: false,
  },

  characters: {
    dogyeong: { name: "최도경", role: "서른셋 · 작도의 성 건축가", img: "./assets/characters/dogyeong.jpg",
                bust: "./assets/characters/dogyeong-bust.png", bustScale: 0.98 },
    noeul:    { name: "노을",   role: "서른넷 · 짐꾼 반장",       img: "./assets/characters/noeul.jpg",
                bust: "./assets/characters/noeul-bust.png", bustScale: 0.96 },
    soyul:    { name: "한소율", role: "중2 · 읽는 사람",          img: "./assets/characters/soyul.jpg",
                bust: "./assets/characters/soyul-bust.png", bustScale: 0.94, bustFade: true },
    harin:    { name: "하린",   role: "19 · 책을 쓴 사람",        img: "./assets/characters/harin.jpg" },
    yeoreum:  { name: "여름",   role: "18 · 책 속의 열여덟 살",   img: "./assets/characters/yeoreum.jpg", bustFade: true },
  },

  intro: {
    beats: [
      { kicker: "23:00 · 작도의 성 동쪽 부두", line: "어제 저녁, 4번 다리가 반쯤 휘었다." },
      { kicker: "23:10 · 4번 다리", line: "난간에 숫자가 하나 새겨져 있다. 6." },
      { kicker: "23:20 · 짐꾼 반장", line: "노을, 서른넷. 삼 년 전 이 다리를 내린 사람." },
      { kicker: "23:40 · 짐 목록", line: "어른 다섯, 아이 넷. 마지막 배는 자정에 온다." },
      { kicker: "23:50 · 백지", line: "자정을 넘기면 3장이 백지가 된다. 이 부두도, 노을도." },
      { kicker: "00:00 · 마지막 배", line: "얼마까지 실을 수 있는가. 숫자로." },
    ],
  },

  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 다섯 개의 자물쇠",
      shortName: "다섯 개의 자물쇠",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 23:10", name: "부두 입구", topic: "부등식과 그 해 · 부등식의 성질" },
      finale: { kicker: "FINALE · 00:00", name: "마지막 배", topic: "넘지 않았다 · 딱 맞췄다" },
      rooms: [
        /* ─────────────────────────── S1-R1 ─────────────────────────── */
        {
          id: "s1r1", no: "01", name: "부두 입구", nameEn: "THE DOCK GATE",
          topic: "부등식과 그 해", clock: "23:10", bg: "./assets/img/room-dock.jpg",
          enter: [
            { who: "narr", text: "(보존서고. 소율이 3장을 폈다. 장의 가장자리가 이미 하얗다.)" },
            { who: "soyul", text: "3장. 「얼마까지 버티는가」. 읽을게." },
            { who: "narr", text: "(글자가 소리가 되고, 소리가 물소리가 된다. 발밑이, 젖어 있다.)" },
            { who: "narr", text: "(3장이 백지가 되면, 이 부두도 노을도 사라진다.)" },
            { who: "dogyeong", text: "최도경, 서른셋. 이 성의 건축가입니다. 왼손은 놋쇠입니다." },
            { who: "narr", text: "(동쪽 부두. 어제 저녁 4번 다리가 반쯤 휘었다. 오늘 아침에 다시 고친 다리다.)" },
            { who: "dogyeong", text: "난간에 숫자가 새겨져 있습니다. 6." },
            { who: "noeul", text: "노을입니다. 짐꾼 반장이고요. 삼 년 전, 이 부두에서 다리를 내린 사람이에요." },
            { who: "noeul", text: "자정에 마지막 배가 옵니다. 어른 다섯, 아이 넷. 오늘 밤에 다 실어야 해요." },
            { who: "dogyeong", text: "얼마까지 실을 수 있는지 계산합니다. 숫자로. 기분이 아니라." },
            { who: "noeul", text: "다리 옆에 한계선이 있어요. 넘으면 휘고, 넘기 전에는 아무 일도 없습니다." },
            { who: "dogyeong", text: "어제 휜 것은 다리가 아니라, 제가 정한 한계입니다." },
            { who: "narr", text: "(접는 자를 편다. 자정까지 오십 분. 다리 위의 공기가, 자보다 차갑다.)" },
          ],
          hotspots: [
            {
              id: "rail6", x: 82, y: 60, label: "난간의 숫자 6", icon: "◈",
              lines: [
                { who: "narr", text: "난간에 숫자 6이 손바닥만 한 크기로 새겨져 있다. 선이 깊고 고르다." },
                { who: "dogyeong", text: "여섯. 사람인지, 무게인지." },
                { who: "noeul", text: "처음엔 저도 사람 수인 줄 알았어요. 여섯 명까지." },
                { who: "narr", text: "(6의 아래쪽에, 아주 얕은 홈이 두 개 더 있다. 손으로 문지르면 뭔가 나올 것 같다.)" },
                { who: "dogyeong", text: "…아직은 아닙니다. 지금은 이 숫자만 보겠습니다." },
              ],
              found: "난간에 새긴 6 — 아래에 아주 얕은 홈이 두 개 있다.",
            },
            {
              id: "loadBoard", x: 15, y: 57, label: "짐 목록판", icon: "▤",
              lines: [
                { who: "narr", text: "판에 오늘 밤 짐이 적혀 있다. 어른 다섯, 아이 넷." },
                { who: "narr", text: "맨 아래에 다른 필체로: '마지막 배 00:00 — 넘으면 안 된다.'" },
                { who: "dogyeong", text: "사람 수는 아홉. 무게는 모릅니다. 무게를 모르면 답할 수 없습니다." },
                { who: "noeul", text: "짐의 방에 자루가 있어요. 무게는 거기 적혀 있습니다." },
              ],
              found: "짐 목록 — 어른 다섯, 아이 넷 · 마지막 배 00:00.",
            },
            {
              id: "sag", x: 76, y: 82, label: "휜 판자", icon: "▭",
              lines: [
                { who: "narr", text: "어제 휘었던 판자. 물에 젖어 아직 검다. 나머지 판자는 멀쩡하다." },
                { who: "noeul", text: "어제는 이 판자만 내려앉았어요. …삼 년 전엔 제가 사람 수로 셌고요." },
                { who: "dogyeong", text: "무게가 한쪽으로 몰렸거나, 한계를 잘못 잡았습니다. 둘 중 하나입니다." },
              ],
              found: "휜 판자 — 한쪽으로 몰린 자국. 무게가 쏠렸다.",
            },
            {
              id: "noeulBook", x: 27, y: 71, label: "노을의 장부", icon: "✎",
              lines: [
                { who: "narr", text: "노을의 장부. 삼 년 치 날짜가 빼곡하다. 그날 페이지만 접혀 있다." },
                { who: "narr", text: "'1,200'에 동그라미가 쳐져 있다. 옆에 작게: '두 배.'" },
                { who: "narr", text: "접힌 페이지 옆에, 연필로 '어른 80 × 15 = 1,200'이 적혀 있다." },
                { who: "dogyeong", text: "장부엔 1,200킬로. 이 다리 한계의 두 배입니다." },
                { who: "noeul", text: "그날은 제가 셌습니다. 어른 열, 아이 다섯. 열다섯을 다 어른 무게로요." },
              ],
              found: "노을의 장부 — 삼 년 전 1,200킬로, '두 배'.",
            },
            {
              id: "lamp", x: 85, y: 42, label: "부두 등불", icon: "◉",
              lines: [
                { who: "narr", text: "등불이 물 위에서 흔들린다. 물이 오늘은 높다." },
                { who: "noeul", text: "물때가 이르면 배도 이릅니다. 자정보다 먼저 올 거예요." },
              ],
              found: "물이 높다 — 배가 자정보다 이를 수 있다.",
            },
          ],
          gate: {
            clues: ["rail6", "loadBoard", "noeulBook"],
            nudge: [
              { who: "dogyeong", text: "난간의 숫자, 짐 목록, 노을의 장부. 셋부터 봐야 합니다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "choice",
            title: "검산 카드", sub: "THE CHECK CARD", icon: "◈",
            lead: "짐 목록판 아래에 카드가 꽂혀 있다. '실을 수 있는지 확인하는 법 — x = 3은 2x − 1 < 8의 해인가?' 카드를 맞추지 못하면 마지막 배는 무게를 모른 채 떠나고, 노을은 또 사람 수로 세게 된다.",
            prompt: "x = 3은 2x − 1 < 8의 해인가?",
            options: [
              { text: "참이다. 3을 넣으면 2×3−1 = 5이고, 5 < 8이다.", ok: true },
              { text: "거짓이다. 2×3−1 = 5인데, 5가 8보다 크기 때문이다.", who: "dogyeong", feedback: "부등호의 뾰족한 쪽이 작은 수를 향합니다. 5 < 8은 '5가 8보다 작다'는 뜻입니다. 5와 8 중 어느 쪽이 큰지 다시 보세요." },
              { text: "거짓이다. 등호가 없으니 해가 될 수 없다.", who: "noeul", feedback: "부등식의 해는 값이에요. 등호가 없어도, 넣어서 참이 되면 해입니다." },
              { text: "알 수 없다. x를 아직 정하지 않았으므로.", who: "dogyeong", feedback: "x에 3을 넣어 보는 겁니다. 넣어서 참이면, 그 값은 해입니다." },
            ],
            wrong: { who: "dogyeong", text: "…카드가 맞지 않습니다. 다시 넣어 보죠." },
            solveLines: [
              { who: "dogyeong", text: "참입니다. 5는 8보다 작습니다." },
              { who: "narr", text: "(카드가 판에서 떨어진다. 뒤에 한 줄이 적혀 있다. '넣어 보면 알 수 있다.')" },
              { who: "noeul", text: "…그렇게 하는 거군요. 숫자를 넣어서, 맞는지 보는 거." },
              { who: "narr", text: "(부두 안쪽, 짐의 방으로 통하는 문이 열린다.)" },
            ],
            explanation: `
              <h4>부등식의 해</h4>
              <p>x에 어떤 값을 넣었을 때 그 부등식이 <b>참</b>이 되면, 그 값을 부등식의 <b>해</b>라고 합니다.
              x = 3을 2x − 1 &lt; 8에 넣으면 2×3 − 1 = <b>5</b>이고, 5 &lt; 8은 참입니다.</p>
              <p>그래서 3은 이 부등식의 해입니다. 방정식과 달리 <b>해가 하나가 아닐 수 있습니다.</b>
              x = 1, 2, 3, 4를 넣어도 모두 참이니까요. 해 전체를 모아 놓은 것이 <b>해의 범위</b>입니다.</p>
              <p class="answer-line">정답 — 참 (3을 넣으면 5 &lt; 8)</p>`,
          },
          hints: [
            "해인지 아닌지 확인하는 가장 확실한 방법은, 그 값을 직접 넣어 보는 거예요. x 자리에 3을 넣어 보세요.",
            "2×3−1을 계산하면 5예요. 이제 5와 8 중 어느 쪽이 큰지만 보면 됩니다.",
            "카드의 부등호는 '작다(<)'예요. x 자리에 3을 넣어 계산한 값이 8보다 작으면, 3은 해입니다.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── S1-R2 ─────────────────────────── */
        {
          id: "s1r2", no: "02", name: "짐의 방", nameEn: "THE CARGO ROOM",
          topic: "부등식의 성질 · 일차부등식의 풀이", clock: "23:28", bg: "./assets/img/room-cargo.jpg",
          enter: [
            { who: "narr", text: "(짐의 방. 자루와 상자가 벽에 붙어 있고, 밧줄에 짐표가 다섯 장 걸려 있다.)" },
            { who: "noeul", text: "짐표에 적힌 대로 실어야 합니다. 하나라도 틀리면 무게가 어긋나요." },
            { who: "dogyeong", text: "짐표에 부등식이 적혀 있습니다. 네 장은 풀 수 있고, 한 장은 비어 있습니다." },
            { who: "noeul", text: "저는 이런 걸 못 읽어요. 숫자는 읽는데, 방향은 몰라서요." },
            { who: "dogyeong", text: "방향은 숫자보다 쉽습니다. 양쪽에 같은 수를 더하거나 빼면, 방향은 그대로입니다." },
            { who: "narr", text: "(벽에 기대 선 긴 자. 눈금이 새겨지고, 두 곳에 점이 찍혀 있다. 수직선 밀대다.)" },
            { who: "noeul", text: "삼 년 전에도 그걸로 칠했어요. …제가 잘못 칠했고요." },
            { who: "dogyeong", text: "그럼 이번엔 제가 칠하겠습니다. 옆에서 보세요." },
          ],
          hotspots: [
            {
              id: "tags5", x: 50, y: 33, label: "짐표 다섯 장", icon: "▤",
              lines: [
                { who: "narr", text: "다섯 장의 짐표. 네 장에는 부등식이 하나씩, 다섯 번째는 백지다." },
                { who: "narr", text: "x + 3 > 5 · 2x < 8 · −2x > 6 · x − 1 ≤ 2" },
                { who: "dogyeong", text: "네 장은 풀 수 있습니다. 다섯 번째는 아직 아무것도 적히지 않았습니다." },
                { who: "noeul", text: "그 빈 장은… 오늘 밤에 채워질 거예요. 마지막 배가 오면." },
              ],
              found: "짐표 — x+3>5 · 2x<8 · −2x>6 · x−1≤2 · (빈 장).",
            },
            {
              id: "lineRuler", x: 83, y: 45, label: "수직선 밀대", icon: "◫",
              lines: [
                { who: "narr", text: "긴 자. 가운데가 0이고, 왼쪽으로 −, 오른쪽으로 +. 눈금 사이가 한 칸씩이다." },
                { who: "narr", text: "몇 군데에 점이 찍혀 있다. 채운 점과 빈 점." },
                { who: "noeul", text: "경계를 넣으면 채우고, 안 넣으면 비웁니다. …그렇게 배웠어요." },
                { who: "dogyeong", text: "넣는다는 말은, 그 수가 해라는 뜻입니다. 채운 점 하나가 답을 바꿉니다." },
              ],
              found: "수직선 밀대 — 경계를 포함하면 ●, 포함하지 않으면 ○.",
            },
            {
              id: "noeulNote", x: 25, y: 61, label: "노을의 계산 노트", icon: "✎",
              lines: [
                { who: "narr", text: "노트에 손글씨로 한 줄. '숫자는 기분이 아니야.'" },
                { who: "narr", text: "그 아래: '넘으면 휜다. 넘기 전에는 아무 일도 없다.'" },
                { who: "dogyeong", text: "…한계는 넘기 전에도, 넘은 뒤에도 숫자입니다." },
                { who: "noeul", text: "그걸 삼 년 걸려서 배웠습니다." },
              ],
              found: "노을의 노트 — '숫자는 기분이 아니야.'",
            },
            {
              id: "sacks", x: 48, y: 70, label: "자루 더미", icon: "▮",
              lines: [
                { who: "narr", text: "자루가 두 종류. 큰 자루와 작은 자루. 큰 것에 80, 작은 것에 50이 찍혀 있다." },
                { who: "dogyeong", text: "어른 것과 아이 것. 무게가 다릅니다. 같은 하나로 세면 안 됩니다." },
                { who: "noeul", text: "삼 년 전엔 둘 다 하나로 셌어요. …그래서 다리가 내려갔습니다." },
              ],
              found: "자루 두 종류 — 80과 50.",
            },
            {
              id: "window2", x: 9, y: 35, label: "물 위의 창", icon: "◫",
              lines: [
                { who: "narr", text: "창밖으로 물이 보인다. 오늘은 물이 높다. 배가 이를 수 있다." },
                { who: "noeul", text: "물때가 이르면, 배도 이릅니다." },
              ],
              found: "물이 높다 — 배가 이를 수 있다.",
            },
          ],
          gate: {
            clues: ["tags5", "lineRuler", "noeulNote"],
            nudge: [
              { who: "dogyeong", text: "짐표와 수직선 밀대, 그리고 노을의 노트. 셋을 다 봐야 칠할 수 있습니다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "짐표 네 장", sub: "FOUR TAGS", icon: "▤",
            lead: "짐표 네 장에 부등식이 하나씩 적혀 있습니다. 수직선에 해를 칠해 확인하세요. 경계를 포함하면 ●, 포함하지 않으면 ○입니다. 네 장을 다 칠하지 못하면 짐표가 풀리지 않고, 배는 무게를 모른 채 들어옵니다.",
            steps: [
              {
                type: "setIneq",
                lead: "짐표 1 — x + 3 > 5",
                answer: { op: ">", v: 2 },
                min: -4, max: 6,
                wrong: { who: "dogyeong", text: "경계와 방향을 같이 보세요. 3을 옮기면 경계가 나오고, 그보다 큰 수가 해입니다." },
              },
              {
                type: "setIneq",
                lead: "짐표 2 — 2x < 8",
                answer: { op: "<", v: 4 },
                min: -2, max: 6,
                wrong: { who: "dogyeong", text: "8을 2로 나눈 값이 경계입니다. 그 경계에서 해가 어느 쪽으로 뻗는지 부등호를 보세요." },
              },
              {
                type: "setIneq",
                lead: "짐표 3 — −2x > 6",
                answer: { op: "<", v: -3 },
                min: -6, max: 2,
                wrong: { who: "noeul", text: "음수로 나누면 방향이 뒤집혀요. …제가 삼 년 전에 놓친 게 그거예요." },
              },
              {
                type: "setIneq",
                lead: "짐표 4 — x − 1 ≤ 2",
                answer: { op: "≤", v: 3 },
                min: -2, max: 6,
                wrong: { who: "dogyeong", text: "3이 경계인데, '작거나 같다'입니다. 3도 해일까요?" },
              },
            ],
            wrong: { who: "dogyeong", text: "방향과 경계를 같이 봐야 합니다. 둘 중 하나만 맞으면 틀린 것입니다." },
            solveLines: [
              { who: "dogyeong", text: "네 장, 다 풀었습니다. x>2 · x<4 · x<−3 · x≤3." },
              { who: "noeul", text: "…x < 4. 이건 아이 자루네요. '작다'라서 4는 빼야 해요." },
              { who: "narr", text: "(짐표가 밧줄에서 떨어진다. 다섯 번째 빈 장이 바람에 조금 흔들린다.)" },
              { who: "narr", text: "(짐의 방 안쪽 문이 열린다. 그 너머에 낮은 저울 판과 나무 벽이 보인다.)" },
            ],
            explanation: `
              <h4>부등식의 성질</h4>
              <p>양변에 같은 수를 더하거나 빼도, 같은 <b>양수</b>를 곱하거나 나누어도 부등호의 방향은
              그대로입니다. 같은 <b>음수</b>를 곱하거나 나누면 방향이 뒤집힙니다.</p>
              <ul>
                <li>x + 3 &gt; 5 → 양변에서 3을 뺀다 → <b>x &gt; 2</b></li>
                <li>2x &lt; 8 → 양변을 2로 나눈다 → <b>x &lt; 4</b></li>
                <li>−2x &gt; 6 → 양변을 −2로 나누고 방향을 뒤집는다 → <b>x &lt; −3</b></li>
                <li>x − 1 ≤ 2 → 양변에 1을 더한다 → <b>x ≤ 3</b> (경계 3을 포함하므로 ●)</li>
              </ul>
              <p class="answer-line">정답 — x &gt; 2 · x &lt; 4 · x &lt; −3 · x ≤ 3</p>`,
          },
          hints: [
            "양쪽에 같은 수를 더하거나 빼면 방향은 그대로예요. x + 3 > 5에서 양쪽에 3을 빼 보세요.",
            "2x < 8은 양변을 2로 나누면 돼요. 양수로 나누면 방향이 그대로예요. −2x > 6은 음수로 나누니 방향이 뒤집혀요.",
            "네 식 모두 양변을 정리해 x만 남기면 됩니다. 음수로 나누면 방향이 뒤집히는 것만 잊지 마세요. 마지막 장은 '작거나 같다'라서 경계도 해예요 — 수직선에서 점을 채우는 쪽입니다.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── S1-R3 ─────────────────────────── */
        {
          id: "s1r3", no: "03", name: "적재 저울", nameEn: "THE LOAD SCALE",
          topic: "일차부등식의 활용 · 범위", clock: "23:44", bg: "./assets/img/room-scale.jpg",
          enter: [
            { who: "narr", text: "(적재 저울. 판 위에 짐이 놓이고, 옆에 낮은 나무 벽이 있다. 벽에 선이 하나 그어져 있다.)" },
            { who: "noeul", text: "한계선은 600입니다. 이 선을 넘으면 다리가 휩니다." },
            { who: "dogyeong", text: "아이 넷은 이미 판 위에 있습니다. 남은 건 어른입니다." },
            { who: "noeul", text: "어른 한 명이 80, 아이 하나가 50입니다. …이번엔 제가 세겠습니다." },
            { who: "dogyeong", text: "천천히 세세요. 넘으면 저울이 알려 줍니다." },
            { who: "narr", text: "(판이 조금 내려앉는다. 아이 넷. 200.)" },
          ],
          hotspots: [
            {
              id: "limit", x: 25, y: 59, label: "한계선 600", icon: "▭",
              lines: [
                { who: "narr", text: "나무 벽에 선이 하나 그어져 있고, 옆에 600이 새겨져 있다." },
                { who: "noeul", text: "600을 넘으면 이 선부터 젖습니다. 넘으면요." },
                { who: "dogyeong", text: "600은 넘으면 안 되고, 600은 됩니다. '이하'입니다." },
              ],
              found: "한계선 600 — 넘으면 휘고, 600까지는 괜찮다.",
            },
            {
              id: "adultWeight", x: 34, y: 43, label: "어른 추", icon: "◼",
              lines: [
                { who: "narr", text: "어른 무게를 대신하는 추. 바닥에 80이 찍혀 있다." },
                { who: "dogyeong", text: "80. 손으로 들면 무겁고, 숫자로 쓰면 짧습니다." },
              ],
              found: "어른 추 — 80.",
            },
            {
              id: "childWeight", x: 67, y: 60, label: "아이 추", icon: "◾",
              lines: [
                { who: "narr", text: "아이 무게를 대신하는 추. 50이 찍혀 있고, 네 개가 나란히 놓여 있다." },
                { who: "noeul", text: "아이 넷. 50씩이면 200입니다." },
                { who: "dogyeong", text: "그 200은 이미 판 위에 있습니다. 남은 것은 400뿐입니다." },
              ],
              found: "아이 추 50 × 4 = 200 (이미 실었다).",
            },
            {
              id: "deck", x: 52, y: 68, label: "저울 판", icon: "◱",
              lines: [
                { who: "narr", text: "판이 조금 기울어 있다. 지금은 200." },
                { who: "dogyeong", text: "넘기 전에는 아무 일도 없습니다. 넘으면 한 번에 옵니다." },
              ],
              found: "지금 판 위 — 200.",
            },
            {
              id: "water", x: 88, y: 30, label: "물때", icon: "◌",
              lines: [
                { who: "narr", text: "물이 아직 높다. 배가 이르면 짐도 이르다. 자정 전에 다 실어야 한다." },
                { who: "noeul", text: "시간이 없습니다. 계산은 한 번에 끝내야 해요." },
              ],
              found: "물이 높다 — 자정 전에 다 실어야 한다.",
            },
          ],
          gate: {
            clues: ["limit", "adultWeight", "childWeight"],
            nudge: [
              { who: "dogyeong", text: "한계선과 두 개의 추. 세 개를 다 봐야 식이 섭니다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "적재 저울", sub: "THE LOAD SCALE", icon: "◱",
            lead: "아이 넷은 이미 판 위에 있습니다. 어른을 몇 명까지 더 실을 수 있을까요. 80a + 200 ≤ 600. 한 명이라도 더 올리면 다리가 휘고, 판 위의 아이들부터 물 쪽으로 기웁니다.",
            steps: [
              {
                type: "scale",
                lead: "판 위에는 아이 넷이 있습니다. 어른을 한 명씩 올려 보세요. 한계선은 600입니다.",
                child: { w: 50, n: 4 },
                adult: { w: 80, max: 7 },
                limit: 600,
                answer: 5,
                prompt: "어른은 최대 몇 명까지 실을 수 있는가?",
                over: { who: "noeul", text: "한계를 넘었어요. …넘으면 휩니다." },
                under: { who: "dogyeong", text: "아직 넘지 않았습니다. 한 명 더 실을 수 있습니다. 최대를 묻고 있습니다." },
              },
            ],
            wrong: { who: "dogyeong", text: "무게를 다시 더해 보세요. 아이 넷이 먼저입니다." },
            solveLines: [
              { who: "dogyeong", text: "어른 다섯 명. 400. 아이 200. 합 600입니다." },
              { who: "noeul", text: "정확히 600입니다. …넘지 않았어요." },
              { who: "narr", text: "(판이 수평을 찾는다. 나무가 한 번 삐걱이고, 조용해진다.)" },
              { who: "dogyeong", text: "넘지 않았습니다. 딱 맞췄습니다." },
              { who: "narr", text: "(판 옆 사다리 아래로, 물 위에 걸린 철판이 보인다.)" },
            ],
            explanation: `
              <h4>부등식 세우기</h4>
              <p>어른을 a명이라 하면 무게는 80a + 50×4 = <b>80a + 200</b>. 한계가 600이므로</p>
              <p class="formula">80a + 200 ≤ 600 → 80a ≤ 400 → a ≤ 5</p>
              <p>어른은 <b>5명까지</b>입니다. 5명이면 80×5 + 200 = <b>600</b>으로 한계와 같습니다.
              '이하(≤)'이므로 600도 괜찮습니다. 6명이면 680이 되어 넘습니다.</p>
              <p>사람 수는 자연수이므로, 답은 부등식의 해 중에서 자연수만 골라야 합니다.</p>
              <p class="answer-line">정답 — 어른 5명까지 (a ≤ 5)</p>`,
          },
          hints: [
            "판 위에는 이미 아이 넷이 있어요. 50×4 = 200. 남은 무게는 600 − 200 = 400이에요.",
            "어른 한 명이 80이에요. 80×a ≤ 400을 풀면 됩니다. 양변을 80으로 나누세요.",
            "판에 이미 올라간 아이 무게를 먼저 빼세요. 남은 무게를 어른 한 명 무게로 나누면, 넘지 않는 최대 인원이 나옵니다.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── S1-R4 ─────────────────────────── */
        {
          id: "s1r4", no: "04", name: "뒤집힘 판", nameEn: "THE TILT PLATE",
          topic: "음수를 곱하거나 나눌 때", clock: "23:52", bg: "./assets/img/room-flip.jpg",
          enter: [
            { who: "narr", text: "(다리 밑. 물 위에 걸린 철판이 하나 있다. 한쪽이 사슬로 묶여 있다.)" },
            { who: "noeul", text: "뒤집힘 판입니다. 짐을 반대편에서 당길 때 씁니다." },
            { who: "dogyeong", text: "판이 기울면, 판에 적힌 것이 뒤집힙니다." },
            { who: "narr", text: "(판 위에 분필로 적혀 있다. −2x > 6. 그 옆에 −x ≤ 5.)" },
            { who: "noeul", text: "삼 년 전에 제가 여기서 멈췄어요. 방향을 못 뒤집어서." },
            { who: "dogyeong", text: "계산이 아닙니다. 물건이 그렇게 생겼습니다. 판이 뒤집히면 방향도 뒤집힙니다." },
          ],
          hotspots: [
            {
              id: "plate", x: 48, y: 45, label: "뒤집힘 판", icon: "▱",
              lines: [
                { who: "narr", text: "철판 위에 분필 글씨. −2x > 6. 옆에 −x ≤ 5. 글씨 아래쪽만 분필이 뭉개져 있다." },
                { who: "dogyeong", text: "판을 기울이면 글씨가 반대쪽에서 읽힙니다. 부등호도 같이 뒤집힙니다." },
                { who: "noeul", text: "그날 저는 계산만 했습니다. 판은 안 기울였고요." },
              ],
              found: "뒤집힘 판 — −2x > 6 · −x ≤ 5.",
            },
            {
              id: "axleArrow", x: 42, y: 27, label: "판 밑의 화살표", icon: "↔",
              lines: [
                { who: "narr", text: "판 축에 화살표가 새겨져 있다. 축이 돌면 화살표가 반대로 선다." },
                { who: "dogyeong", text: "축이 반대로 돌면, 방향도 반대입니다. 물건이 먼저고 계산이 나중입니다." },
              ],
              found: "축의 화살표 — 기울면 방향이 뒤집힌다.",
            },
            {
              id: "scar", x: 73, y: 57, label: "노을의 손목", icon: "◍",
              lines: [
                { who: "narr", text: "노을이 사슬을 당긴다. 손목에 오래된 흉터가 있다." },
                { who: "noeul", text: "사슬에 쓸렸습니다. 삼 년 전에." },
                { who: "dogyeong", text: "…그날, 판도 뒤집혔을까요." },
                { who: "noeul", text: "판은 뒤집혔는데, 제 계산은 안 뒤집혔어요." },
              ],
              found: "노을의 손목 흉터 — 삼 년 전 사슬.",
            },
            {
              id: "tideMark", x: 89, y: 33, label: "물때 선", icon: "◌",
              lines: [
                { who: "narr", text: "돌기둥에 물때 선. 오늘 물이 그 선에 닿았다." },
                { who: "noeul", text: "물이 이 선에 닿으면 배가 들어옵니다. 곧 옵니다." },
              ],
              found: "물때 선 — 오늘 물이 닿았다.",
            },
            {
              id: "chain", x: 12, y: 46, label: "사슬", icon: "⛓",
              lines: [
                { who: "narr", text: "사슬이 두 겹. 한 겹은 끊겨 있다." },
                { who: "dogyeong", text: "끊긴 사슬은 다시 잇습니다. 방향은 다시 잡으면 됩니다." },
              ],
              found: "끊긴 사슬 한 겹.",
            },
          ],
          gate: {
            clues: ["plate", "axleArrow", "scar"],
            nudge: [
              { who: "dogyeong", text: "판과 축, 그리고 그날의 흉터. 셋 다 봐야 합니다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "뒤집힘 판", sub: "THE TILT PLATE", icon: "▱",
            lead: "판을 기울이면 부등호의 방향이 뒤집힙니다. 나누거나 뒤집어 x의 계수를 1로 만들고, 방향을 맞추세요. 방향을 그대로 두면 짐이 틀린 쪽으로 실리고, 노을은 삼 년 전 자리에서 또 멈춥니다.",
            steps: [
              {
                type: "flip",
                lead: "−2x > 6 — 판에 적힌 식을 x만 남기는 형태로 만들어라.",
                start: { a: -2, op: ">", b: 6 },
                answer: { a: 1, op: "<", b: -3 },
                wrong: { who: "noeul", text: "…방향이 아직 그대로예요. 음수로 나눴으니 판이 뒤집혀야 합니다." },
              },
              {
                type: "flip",
                lead: "−x ≤ 5 — 계수를 1로 만들고 방향을 맞춰라.",
                start: { a: -1, op: "≤", b: 5 },
                answer: { a: 1, op: "≥", b: -5 },
                wrong: { who: "dogyeong", text: "−x는 계수 −1입니다. 방향이 한 번 뒤집혀야 합니다." },
              },
            ],
            wrong: { who: "dogyeong", text: "판의 상태를 다시 보세요. 계수와 방향, 둘 다." },
            solveLines: [
              { who: "dogyeong", text: "x < −3. 그리고 x ≥ −5." },
              { who: "noeul", text: "…뒤집었더니 방향이 바뀌었어요. 제가 못 했던 거." },
              { who: "narr", text: "(판이 수평으로 돌아온다. 사슬이 한 번 울린다.)" },
              { who: "narr", text: "(사슬이 풀리며, 난간으로 오르는 계단이 열린다.)" },
            ],
            explanation: `
              <h4>음수를 곱하거나 나누면</h4>
              <p>양변에 같은 음수를 곱하거나 나누면 부등호의 <b>방향이 뒤집힙니다</b>.
              수직선에서 보면 부호가 반대쪽으로 넘어가기 때문입니다.</p>
              <ul>
                <li>−2x &gt; 6 → 양변을 2로 나누면 −x &gt; 3 → 양변에 −1을 곱하면 <b>x &lt; −3</b></li>
                <li>−x ≤ 5 → 양변에 −1을 곱하면 <b>x ≥ −5</b></li>
              </ul>
              <p>한 번에 풀어도 됩니다. −2x &gt; 6의 양변을 −2로 나누면서 방향을 뒤집으면 바로 x &lt; −3입니다.</p>
              <p class="answer-line">정답 — x &lt; −3 · x ≥ −5</p>`,
          },
          hints: [
            "−2x > 6의 양변을 2로 나누면 −x > 3이에요. 아직 x의 계수가 −1이에요.",
            "계수를 1로 만들려면 양변에 −1을 곱해요. 이때 부등호의 방향이 뒤집혀요.",
            "계수가 −1이면 양쪽에 −1을 곱해요. 그때 부등호가 한 번 뒤집힙니다. 두 식 모두 뒤집는 건 한 번씩이에요.",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── S1-R5 ─────────────────────────── */
        {
          id: "s1r5", no: "05", name: "난간 금고", nameEn: "THE PARAPET VAULT",
          topic: "자연수 해 · 경계 포함", clock: "23:58", bg: "./assets/img/room-vault.jpg",
          enter: [
            { who: "narr", text: "(다리 난간. 나무에 식이 새겨져 있다. 옆에 낡은 쇠금고가 박혀 있다.)" },
            { who: "noeul", text: "금고는 난간에 박혀 있습니다. 열려면 숫자를 하나 넣어야 해요." },
            { who: "dogyeong", text: "3x − 5 ≤ 7. 난간에 새긴 식입니다." },
            { who: "noeul", text: "그 식의… 자연수 해의 개수를 넣으라고 적혀 있습니다." },
            { who: "dogyeong", text: "자연수. 1부터입니다. 0은 아닙니다." },
            { who: "narr", text: "(금고 다이얼에는 0부터 9까지. 옆에 작은 홈 — 나무 조각이 빠진 자리다.)" },
          ],
          hotspots: [
            {
              id: "carved", x: 18, y: 20, label: "난간의 식", icon: "▤",
              lines: [
                { who: "narr", text: "3x − 5 ≤ 7. 새긴 선이 깊고 고르다. 손으로 새긴 것이 아니다." },
                { who: "dogyeong", text: "제가 그었습니다. 이 성의 도면과 같은 선입니다." },
                { who: "noeul", text: "난간을 세운 사람이 새긴 거네요. …저는 이걸 몰랐습니다." },
              ],
              found: "난간의 식 — 3x − 5 ≤ 7.",
            },
            {
              id: "vault", x: 47, y: 44, label: "난간 금고", icon: "▣",
              lines: [
                { who: "narr", text: "쇠금고. 다이얼 0~9. 옆에 한 줄이 새겨져 있다. '자연수 해의 개수.'" },
                { who: "noeul", text: "답이 맞아야 금고가 열려요. …오늘은 넘지 않았으면 해요." },
              ],
              found: "난간 금고 — 자연수 해의 개수를 넣는다.",
            },
            {
              id: "woodChip", x: 27, y: 64, label: "나무 조각", icon: "◈",
              lines: [
                { who: "narr", text: "난간에서 빠진 나무 조각. 등대 번호 4가 새겨져 있고, 물때가 묻어 있다." },
                { who: "dogyeong", text: "4번. 등대 번호입니다. …왜 이게 여기 있죠." },
                { who: "noeul", text: "이 부두엔 등대가 없습니다. 4번 등대는, 물 건너에 있어요." },
              ],
              found: "난간에서 빠진 나무 조각 — 등대 번호 4, 물때.",
            },
            {
              id: "noeulNote2", x: 78, y: 33, label: "노을의 계산 노트", icon: "✎",
              lines: [
                { who: "narr", text: "노트 마지막 장. '3×1−5 = −2 ≤ 7 참. 3×2−5 = 1 ≤ 7 참.'" },
                { who: "noeul", text: "하나씩 넣어 봤어요. …5까지 넣어 보니, 5는 해가 아니었습니다." },
                { who: "dogyeong", text: "5를 넣으면 10이 됩니다. 7보다 큽니다. 거기서 멈춥니다." },
              ],
              found: "노을의 노트 — 하나씩 넣어 본 흔적, 5는 해가 아니다.",
            },
            {
              id: "mark4", x: 7, y: 42, label: "4번 다리 표지", icon: "◭",
              lines: [
                { who: "narr", text: "다리 입구의 표지. 4. 어제 휜 다리다." },
                { who: "dogyeong", text: "4번은 어제 휘었습니다. 오늘은 4가 금고에 있습니다." },
              ],
              found: "4번 다리 표지.",
            },
          ],
          gate: {
            clues: ["carved", "vault", "woodChip"],
            nudge: [
              { who: "dogyeong", text: "새긴 식과 금고, 그리고 빠진 나무 조각. 셋 다 봐야 합니다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "난간 금고", sub: "THE PARAPET VAULT", icon: "▣",
            lead: "난간에 새긴 3x − 5 ≤ 7. 금고는 이 식의 자연수 해의 개수를 묻습니다. 먼저 식을 풀고, 수직선에 해를 칠한 뒤 개수를 넣으세요. 개수를 틀리면 금고는 열리지 않고, 마지막 배는 자정을 넘겨 다리에 닿습니다.",
            steps: [
              {
                type: "choice",
                lead: "3x − 5 ≤ 7을 풀면?",
                prompt: "3x − 5 ≤ 7의 해는?",
                options: [
                  { text: "x ≤ 4", ok: true },
                  { text: "x ≥ 4", who: "dogyeong", feedback: "−5를 옮기면 +5가 됩니다. 3x ≤ 12. 4보다 큰 쪽이 해가 아닙니다." },
                  { text: "x ≤ 12", who: "noeul", feedback: "12는 3x의 값이에요. 3으로 한 번 더 나눠야 x가 됩니다." },
                  { text: "x < 4", who: "noeul", feedback: "'작거나 같다'예요. 4를 넣어 보세요. 7 ≤ 7은 참입니다." },
                ],
              },
              {
                type: "paintNat",
                lead: "x ≤ 4를 만족하는 자연수를 수직선에 모두 칠하세요.",
                prompt: "자연수만 칠합니다. 칠한 수를 다시 누르면 지워집니다.",
                min: -2, max: 8,
                targets: [1, 2, 3, 4],
              },
              {
                type: "fields",
                lead: "칠한 자연수의 개수를 금고에 넣으세요.",
                fields: [
                  { key: "cnt", label: "자연수 해의 개수 (숫자만)", answer: 4, width: 2, traps: {
                    5: { who: "noeul", text: "0을 넣으면 다섯 개지만, 자연수는 1부터예요. 0은 자연수가 아닙니다." },
                    3: { who: "dogyeong", text: "'작거나 같다'입니다. 경계를 넣었을 때 식이 참이 되는지 확인해 보세요." },
                    8: { who: "dogyeong", text: "경계를 넘는 첫 자연수를 하나씩 넣어 보세요. 거기서부터는 해가 아닙니다." },
                    12: { who: "noeul", text: "12는 x가 아니라 3x예요. 개수를 묻고 있습니다." },
                  } },
                ],
                wrong: { who: "dogyeong", text: "칠한 것을 다시 세세요. 경계를 포함했는지부터 보세요." },
              },
            ],
            wrong: { who: "dogyeong", text: "식을 먼저 푸세요. 3x ≤ 12." },
            solveLines: [
              { who: "dogyeong", text: "넷. 1, 2, 3, 4." },
              { who: "narr", text: "(다이얼이 네 번 돌아간다. 금고가 열린다. 안쪽엔 빈 나무 칸. 마지막 줄을 새길 자리다.)" },
              { who: "noeul", text: "…넷. 아이 넷이랑 같은 수네요." },
              { who: "dogyeong", text: "우연은 없습니다. 이 조각은 다음 장의 것입니다." },
            ],
            explanation: `
              <h4>자연수 해의 개수</h4>
              <p>3x − 5 ≤ 7 → 3x ≤ 12 → <b>x ≤ 4</b>. 해는 4 이하의 모든 수입니다.</p>
              <p>그중 <b>자연수</b>만 고르면 1, 2, 3, 4 — 모두 <b>4개</b>입니다.
              자연수는 1부터 시작하므로 0은 들어가지 않습니다. 경계인 4는 '작거나 같다'이므로 포함됩니다.</p>
              <p class="answer-line">정답 — 자연수 해 1, 2, 3, 4 · 개수 4개</p>`,
          },
          hints: [
            "3x − 5 ≤ 7에서 −5를 오른쪽으로 옮기면 3x ≤ 12예요.",
            "양변을 3으로 나누면 x의 범위가 나와요. '작거나 같다'라서 경계도 해예요.",
            "식을 풀면 경계가 나와요. 자연수는 1부터 세고, 경계가 포함되는지 확인한 뒤 0은 빼고 세어 보세요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "휜 다리, 곧은 자",
        bg: "./assets/img/ending-normal-1.jpg",
        cuts: [
          { bg: "./assets/img/ending-normal-1.jpg", caption: "넘지 않았다. 딱 맞췄다." },
          { bg: "./assets/img/ending-normal-2.jpg", caption: "난간의 마지막 칸이 비어 있다." },
        ],
        letterTitle: "노을의 쪽지",
        letter: [
          "도경 씨. 저는 삼 년 동안 그날을 다시 계산했어요.",
          "1,200을 600으로 나누면 2. …그날은 두 배를 실었습니다.",
          "제 기분이 숫자보다 컸어요.",
          "",
          "오늘은, 넘지 않았습니다.",
          "그런데 난간의 6이 아직 마음에 걸립니다.",
          "6은 사람 수가 아니었던 것 같아요.",
          "",
          "— 노을",
        ],
        note: "난간의 6이 아직 남아 있다. 그리고 난간에서 빠진 나무 조각에는 등대 번호 4가 새겨져 있다. 2단계에서 6의 정체가 드러납니다.",
        outro: "다리가 버텼다. 자정이 지나고, 배가 떠났다. 노을이 자기 손으로 마지막 짐을 내렸다. 어제 휜 판자는 무게가 한쪽으로 쏠린 탓이었다. 난간 금고의 빈 칸과 다섯 번째 짐표는 아직 백지다. 그 빈 칸에 들어갈 한 줄이, 이 장의 마지막 줄이다. 넘었는지 아닌지는 기분이 아니라 숫자로 정해진다. 양쪽에 같은 수를 더하거나 빼면 방향은 그대로고, 음수를 곱하거나 나누면 뒤집힌다.",
      },
      recap: [
        { title: "부등식의 해", body: "넣어서 참이 되는 값. 방정식과 달리 해가 여러 개일 수 있다." },
        { title: "부등식의 성질", body: "같은 수를 더하거나 빼도, 양수를 곱하거나 나누어도 방향은 그대로." },
        { title: "음수와 방향", body: "음수를 곱하거나 나누면 부등호의 방향이 뒤집힌다. −2x>6 → x<−3." },
        { title: "이상과 초과", body: "≤·≥는 경계를 포함(●), <·>는 포함하지 않는다(○). 600까지는 괜찮다." },
        { title: "자연수 해", body: "해의 범위 안에서 자연수만 고른다. 1부터 시작하고, 경계가 포함되면 경계도 센다." },
      ],
    },

    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 다시 읽는 밤",
      shortName: "다시 읽는 밤",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 23:40", name: "뒤집힘 판", topic: "음수와 방향 · 이항 · 분수 계수" },
      finale: { kicker: "TRUE · 23:59", name: "얼마까지 버티는가", topic: "한계의 정체" },
      rooms: [
        /* ─────────────────────────── S2-R1 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "뒤집힘 판", nameEn: "THE TILT PLATE",
          topic: "음수를 곱할 때의 방향", clock: "23:40", bg: "./assets/img/room-flip.jpg",
          enter: [
            { who: "narr", text: "(같은 다리. 같은 판. 그런데 분필 글씨가 다르다. −x > 5.)" },
            { who: "narr", text: "(시계가 23:40으로 돌아가 있다. 처음 읽을 때 지나온 밤이다.)" },
            { who: "dogyeong", text: "다시 읽는 밤입니다. 이 장은 아직 닫히지 않았습니다." },
            { who: "dogyeong", text: "다시 읽는 밤에는, 적힌 숫자도 다시 적힙니다." },
            { who: "noeul", text: "…이번엔 제가 먼저 계산해 볼게요." },
            { who: "narr", text: "(판이 반쯤 기울어 있다. 노을이 판을 뒤집는 단추에 손을 올린다.)" },
            { who: "dogyeong", text: "좋습니다. 대신 뒤집기 전에, 방향을 먼저 확인하세요." },
          ],
          hotspots: [
            {
              id: "plate2", x: 48, y: 45, label: "뒤집힘 판", icon: "▱",
              lines: [
                { who: "narr", text: "판 위에 −x > 5. 계수 −1이 보이지 않게 적혀 있다." },
                { who: "dogyeong", text: "−x는 −1x입니다. 계수가 없는 게 아니라, −1의 1이 생략된 것입니다." },
                { who: "noeul", text: "…그걸 몰랐어요. 그냥 x인 줄 알았습니다." },
              ],
              found: "판 위의 식 — −x > 5 (계수 −1).",
            },
            {
              id: "axleArrow2", x: 42, y: 27, label: "판 밑의 화살표", icon: "↔",
              lines: [
                { who: "narr", text: "축의 화살표. 판이 기울면 반대로 선다." },
                { who: "dogyeong", text: "방향이 뒤집히면, 해도 반대쪽으로 갑니다." },
              ],
              found: "축의 화살표 — 한 번 기울면 방향이 한 번 뒤집힌다.",
            },
            {
              id: "scar2", x: 73, y: 57, label: "노을의 손목", icon: "◍",
              lines: [
                { who: "narr", text: "흉터가 아직 있다. 노을이 사슬 대신 자기 장부를 든다." },
                { who: "noeul", text: "이번엔 장부부터 봅니다. 손이 아니라, 숫자를요." },
              ],
              found: "노을이 장부를 들었다.",
            },
            {
              id: "tideMark2", x: 89, y: 33, label: "물때 선", icon: "◌",
              lines: [
                { who: "narr", text: "물이 물때 선에 닿은 채로 멈춰 있다. 그 시각의 물이다." },
                { who: "dogyeong", text: "다시 읽는 밤이면, 시계는 그 밤으로 돌아갑니다." },
              ],
              found: "물때 선 — 그 밤의 물이 멈춰 있다.",
            },
          ],
          gate: {
            clues: ["plate2", "axleArrow2", "scar2"],
            nudge: [
              { who: "dogyeong", text: "판의 식과 축의 화살표, 그리고 노을의 손목. 셋부터 봐야 합니다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "뒤집힘 판 · 두 번째", sub: "TILT AGAIN", icon: "▱",
            lead: "−x > 5. 계수 −1을 1로 만들면서, 방향이 어디로 가는지 판에 맡기세요. 방향을 그대로 두면 해가 반대쪽으로 가고, 노을의 노트는 또 틀린 채로 남습니다.",
            steps: [
              {
                type: "flip",
                lead: "−x > 5 — 계수를 1로, 방향을 맞춰라.",
                start: { a: -1, op: ">", b: 5 },
                answer: { a: 1, op: "<", b: -5 },
                wrong: { who: "noeul", text: "…방향이 그대로예요. −1을 곱했으니 판이 뒤집혀야 합니다." },
              },
            ],
            wrong: { who: "dogyeong", text: "−x의 계수는 −1입니다. 방향을 한 번 뒤집어야 합니다." },
            solveLines: [
              { who: "noeul", text: "x < −5. …이번엔 제가 뒤집었습니다." },
              { who: "dogyeong", text: "그렇습니다. 방향은 외우는 게 아니라, 판을 보면 됩니다." },
              { who: "narr", text: "(판이 수평으로 돌아온다. 사슬이 두 번 울린다.)" },
              { who: "narr", text: "(판을 지나, 짐의 방 위쪽 다락으로 오르는 계단이 열린다.)" },
            ],
            explanation: `
              <h4>함정 — 방향을 그대로 두는 것</h4>
              <p>−x &gt; 5에서 가장 흔한 실수는 <b>x &gt; −5</b>라고 적는 것입니다. 계수 −1을 1로 만들었으니
              방향이 뒤집혀야 합니다. −x &gt; 5 → 양변에 −1을 곱하면 <b>x &lt; −5</b>.</p>
              <p>확인은 대입으로 합니다. x = −6은 해일까요? −(−6) = 6 &gt; 5, 참입니다.
              x = 0은? 0 &gt; 5, 거짓입니다. 그러니 0은 해가 아닙니다. −5보다 작은 쪽이 해입니다.</p>
              <p class="answer-line">정답 — x &lt; −5</p>`,
          },
          hints: [
            "−x는 −1×x예요. 계수가 1이 되려면 양변에 −1을 곱해야 해요.",
            "음수를 곱하면 부등호 방향이 뒤집혀요. 5의 부호도 바뀌어요.",
            "x = 0을 넣어 보세요. 0 > 5가 거짓이면 0은 해가 아니에요. 해가 어느 쪽인지 대입으로 확인할 수 있습니다.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── S2-R2 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "짐표 다락", nameEn: "THE TAG LOFT",
          topic: "이항과 부호 · 자연수 해", clock: "23:46", bg: "./assets/img/room-cargo.jpg",
          enter: [
            { who: "narr", text: "(짐의 방 위쪽 다락. 짐표가 벽에 다시 붙어 있다. 이번엔 두 장이 겹쳐 있다.)" },
            { who: "noeul", text: "두 장이 겹쳐 있으면, 두 장 모두 풀어야 한다는 뜻이에요." },
            { who: "dogyeong", text: "5x − 2 ≥ 3x + 4. 양쪽에 x가 있습니다." },
            { who: "noeul", text: "x를 한쪽으로 모으는 거죠. …부호가 바뀌는 거, 제가 자주 틀립니다." },
            { who: "dogyeong", text: "옮기면 부호가 바뀝니다. 그것만 지키면 됩니다." },
          ],
          hotspots: [
            {
              id: "tags2", x: 50, y: 33, label: "겹친 짐표", icon: "▤",
              lines: [
                { who: "narr", text: "겹친 짐표 두 장. 위에는 5x − 2 ≥ 3x + 4, 아래에는 x < 3." },
                { who: "dogyeong", text: "겹친 두 장을 다 풀라는 뜻입니다. 위는 x의 범위, 아래는 자연수 해입니다." },
                { who: "noeul", text: "…그럼 두 번 계산해야 하는 거네요." },
              ],
              found: "겹친 짐표 — 5x−2≥3x+4 그리고 x<3.",
            },
            {
              id: "bins", x: 25, y: 61, label: "빈 자루 상자", icon: "▮",
              lines: [
                { who: "narr", text: "빈 자루 상자. 안쪽에 사람 수를 적는 칸이 있다. 0부터 적혀 있다." },
                { who: "noeul", text: "사람은 0명부터 셀 수 있지만… 자연수는 1부터죠." },
                { who: "dogyeong", text: "기억하세요. 0은 세는 수가 아닙니다. 사람 수와 자연수는 다릅니다." },
              ],
              found: "사람 수 칸 — 0부터 적혀 있다. 자연수는 1부터.",
            },
            {
              id: "scaleNote", x: 78, y: 70, label: "노을의 노트", icon: "✎",
              lines: [
                { who: "narr", text: "노을의 노트. '5x − 2 ≥ 3x + 4. 3x를 왼쪽으로. −2를 오른쪽으로.'" },
                { who: "noeul", text: "적어 두고 풀어 봤습니다. 5x − 3x ≥ 4 − 2. …2x ≥ 2가 나와요. 답이 자꾸 1이에요." },
                { who: "dogyeong", text: "−2를 옮기면서 부호를 안 바꾸셨나요." },
              ],
              found: "노을의 노트 — 3x를 왼쪽으로, −2를 오른쪽으로.",
            },
            {
              id: "hook", x: 9, y: 35, label: "물 위의 창", icon: "◫",
              lines: [
                { who: "narr", text: "창밖. 물이 어제보다 더 높다. 배의 불빛이 가까워졌다." },
                { who: "noeul", text: "배가 곧 옵니다. 두 조건을 다 풀기 전에 와요." },
              ],
              found: "물이 더 높아졌다 — 배가 곧 온다.",
            },
          ],
          gate: {
            clues: ["tags2", "bins", "scaleNote"],
            nudge: [
              { who: "dogyeong", text: "겹친 짐표와 사람 수 칸, 그리고 노을의 노트. 셋 다 봐야 합니다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "겹친 짐표", sub: "TWO CONDITIONS", icon: "▤",
            lead: "두 조건을 차례로 풉니다. 이항할 때 부호가 바뀌는지, 자연수를 셀 때 0을 넣지 않는지 확인하세요. 부호를 놓치면 답이 어긋나 짐이 넘치고, 다리는 어제처럼 휩니다.",
            steps: [
              {
                type: "typeIneq",
                lead: "5x − 2 ≥ 3x + 4",
                prompt: "x의 범위를 적으세요. (예: x>1)",
                answer: { op: "≥", v: 3 },
                traps: [
                  { op: "≥", v: 1, who: "noeul", text: "−2를 오른쪽으로 옮기면 부호가 +로 바뀌어요. 4에 2를 더한 값이 오른쪽에 남습니다." },
                  { op: ">", v: 3, who: "dogyeong", text: "'크거나 같다'입니다. x = 3을 넣어 보면 13 ≥ 13으로 참입니다." },
                  { op: "≤", v: 3, who: "dogyeong", text: "3x를 왼쪽으로 옮기면 5x−3x = 2x입니다. 계수가 양수라 방향은 그대로입니다." },
                  { op: "≥", v: 6, who: "noeul", text: "그 수는 2x의 값이에요. x를 묻고 있으니 한 번 더 나눠야 합니다." },
                ],
              },
              {
                type: "choice",
                lead: "x < 3을 만족하는 자연수를 모두 고르세요.",
                prompt: "x < 3의 자연수 해는?",
                options: [
                  { text: "1, 2", ok: true },
                  { text: "0, 1, 2", who: "noeul", feedback: "0은 자연수가 아니에요. 자연수는 1부터예요." },
                  { text: "1, 2, 3", who: "dogyeong", feedback: "'작다'입니다. 3은 해가 아닙니다. 3 < 3은 거짓입니다." },
                  { text: "0, 1, 2, 3", who: "dogyeong", feedback: "0도 3도 아닙니다. 자연수는 1부터, 경계는 포함하지 않습니다." },
                ],
              },
            ],
            wrong: { who: "dogyeong", text: "이항한 부호와 경계를 다시 보세요." },
            solveLines: [
              { who: "dogyeong", text: "x ≥ 3. 그리고 x < 3의 자연수는 1, 2." },
              { who: "noeul", text: "2x ≥ 6. …제가 1이라고 적었던 거, −2를 +2로 안 바꿔서였네요." },
              { who: "narr", text: "(겹친 짐표가 두 장으로 갈라진다. 아래 장에 작은 글씨가 있다. '0은 세는 수가 아니다.')" },
              { who: "narr", text: "(다락 창 밖, 물때 선 아래로 내려가는 사다리가 보인다.)" },
            ],
            explanation: `
              <h4>함정 — 이항하며 부호를 잊는 것, 자연수에 0을 넣는 것</h4>
              <p>5x − 2 ≥ 3x + 4 → 3x를 왼쪽으로 옮기면 −3x, −2를 오른쪽으로 옮기면 +2.
              → 2x ≥ 6 → <b>x ≥ 3</b>. 옮길 때는 부호가 바뀝니다.</p>
              <p>x &lt; 3의 자연수는 <b>1, 2</b>입니다. 자연수는 1, 2, 3, …이고 <b>0은 자연수가 아닙니다.</b>
              경계 3은 '작다'에 포함되지 않습니다.</p>
              <p class="answer-line">정답 — x ≥ 3 · 자연수 해 1, 2</p>`,
          },
          hints: [
            "x를 왼쪽으로 모으면 5x − 3x = 2x예요. −2를 오른쪽으로 옮기면 +2가 되어 4 + 2 = 6.",
            "2x ≥ 6에서 양변을 2로 나누면 경계가 나와요. 옮길 때 부호가 바뀐 것도 함께 확인하세요.",
            "옮긴 항의 부호가 바뀌었는지 보세요. 자연수는 1부터고, 경계는 '작다'라서 들어가지 않아요.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── S2-R3 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "물때 선", nameEn: "THE TIDE LINE",
          topic: "분수 계수 · 이상과 초과", clock: "23:52", bg: "./assets/img/room-tideline.jpg",
          enter: [
            { who: "narr", text: "(물때 선 아래. 돌기둥에 물자국이 겹겹이 남아 있다. 난간에 식이 하나 더 있다.)" },
            { who: "noeul", text: "x/2 ≥ 3. …이번엔 분수예요." },
            { who: "dogyeong", text: "나눈 것을 되돌리려면 곱합니다. 2로 나눴으면 2를 곱합니다." },
            { who: "noeul", text: "저는 여기서 1.5를 적었습니다. 나눈 걸 또 나눠서요." },
            { who: "dogyeong", text: "그건 계산이 아니라 습관입니다. 되돌리는 연산을 기억하세요." },
          ],
          hotspots: [
            {
              id: "fracCarve", x: 64, y: 17, label: "난간의 식", icon: "▤",
              lines: [
                { who: "narr", text: "x/2 ≥ 3. 분수 칸이 따로 파여 있다. 누가 여러 번 고친 자국." },
                { who: "dogyeong", text: "고친 자리가 세 군데. 누군가 세 번 틀렸다는 뜻입니다." },
              ],
              found: "난간의 식 — x/2 ≥ 3 (고친 자국 세 군데).",
            },
            {
              id: "tidemarks", x: 28, y: 44, label: "물자국", icon: "◌",
              lines: [
                { who: "narr", text: "돌기둥에 물자국이 여섯 줄. 가장 높은 줄이 오늘 것이다." },
                { who: "noeul", text: "물이 6까지 올라왔습니다. 이 선에 닿아야 배가 들어와요." },
                { who: "dogyeong", text: "6은 되고, 6보다 낮으면 안 됩니다. '이상'입니다." },
              ],
              found: "물자국 6 — 6은 되고, 6보다 높아도 된다.",
            },
            {
              id: "ladder", x: 58, y: 50, label: "밧줄 사다리", icon: "▯",
              lines: [
                { who: "narr", text: "밧줄 사다리. 발판이 물에 잠겨 있다. 아직 쓸 수 있다." },
              ],
              found: "사다리 발판이 물에 잠겨 있다.",
            },
            {
              id: "stone", x: 30, y: 13, label: "돌기둥의 글씨", icon: "▥",
              lines: [
                { who: "narr", text: "돌에 손글씨가 새겨져 있다. '넘으면 안 되는 것과, 넘어도 되는 것은 다르다.'" },
                { who: "noeul", text: "…이건 손글씨예요. 활자가 아니에요. 누가 새긴 건지, 이름은 없어요." },
                { who: "dogyeong", text: "손으로 새긴 글씨입니다. 선을 그은 솜씨가… 어디서 본 듯한데, 누구인지는 모르겠습니다." },
              ],
              found: "돌기둥의 손글씨 — '넘으면 안 되는 것과, 넘어도 되는 것은 다르다.'",
            },
          ],
          gate: {
            clues: ["fracCarve", "tidemarks", "stone"],
            nudge: [
              { who: "dogyeong", text: "분수 식과 물자국, 그리고 돌기둥의 글씨. 셋부터 보세요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "물때의 식", sub: "THE TIDE EQUATION", icon: "◌",
            lead: "분수로 나뉜 x를 되돌리고, 경계가 포함되는지 확인하세요. 되돌리지 못하면 물이 선에 닿지 못한 채로 굳고, 배는 들어오지 못합니다.",
            steps: [
              {
                type: "typeIneq",
                lead: "x/2 ≥ 3",
                prompt: "x의 범위를 적으세요. (예: x≥2)",
                answer: { op: "≥", v: 6 },
                traps: [
                  { op: "≥", v: 1.5, who: "noeul", text: "2로 나눈 것을 되돌리려면 곱해요. 3을 2로 나누는 게 아니라 2를 곱합니다." },
                  { op: "≥", v: 3, who: "dogyeong", text: "3은 x/2가 되어야 하는 값입니다. x를 묻고 있으니 양변에 2를 곱하세요." },
                  { op: "≤", v: 6, who: "dogyeong", text: "2는 양수입니다. 양수를 곱하면 방향은 그대로입니다." },
                  { op: ">", v: 6, who: "noeul", text: "'크거나 같다'예요. 6을 넣으면 3 ≥ 3, 참입니다." },
                ],
              },
              {
                type: "choice",
                lead: "물이 6까지 올라왔다. x ≥ 6에서 6은?",
                prompt: "x ≥ 6의 경계 6은 해인가?",
                options: [
                  { text: "해다. 6을 넣으면 3 ≥ 3으로 참이다.", ok: true },
                  { text: "해가 아니다. 경계는 넘은 것으로 친다.", who: "noeul", feedback: "'이상'은 경계를 포함해요. 6은 넘은 게 아니라, 딱 맞은 거예요." },
                  { text: "모른다. 물의 높이에 따라 다르다.", who: "dogyeong", feedback: "식은 물과 상관없이 정해져 있습니다. 6은 해입니다." },
                ],
              },
            ],
            wrong: { who: "dogyeong", text: "나눈 것을 되돌리는 연산부터 확인하세요." },
            solveLines: [
              { who: "dogyeong", text: "x ≥ 6. 6도 해입니다." },
              { who: "noeul", text: "1.5가 아니라 6. …저는 나눈 걸 또 나눴습니다." },
              { who: "narr", text: "(물이 물때 선에 닿은 채 잠잠해진다. 배의 뱃고동이 멀리서 들린다.)" },
              { who: "narr", text: "(물이 잦아든 자리, 난간으로 오르는 길이 드러난다.)" },
            ],
            explanation: `
              <h4>함정 — 분수 계수, 그리고 경계</h4>
              <p>x/2 ≥ 3 → 양변에 <b>2를 곱한다</b> → <b>x ≥ 6</b>. 나눈 것을 되돌릴 때는 곱합니다.
              2는 양수라 방향은 그대로입니다.</p>
              <p>경계 6은 '이상(≥)'에 포함되므로 <b>해</b>입니다. 6을 넣으면 6/2 = 3이고 3 ≥ 3은 참입니다.
              '넘으면 안 되는 것'과 '넘어도 되는 것'은 다릅니다.</p>
              <p class="answer-line">정답 — x ≥ 6, 경계 6도 해</p>`,
          },
          hints: [
            "x를 2로 나눈 상태예요. 되돌리려면 양변에 2를 곱하세요.",
            "나눈 것을 되돌리는 연산은 곱셈이에요. 3에 2를 곱하면 경계가 나옵니다. 2는 양수라 방향은 그대로예요.",
            "나눈 것을 되돌리는 건 곱셈이에요. 경계를 넣었을 때 식이 참이 되는지 대입해 보세요.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── S2-R4 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "변형 방", nameEn: "THE SECOND LOAD",
          topic: "범위의 재계산 · 마지막 문장", clock: "23:59", bg: "./assets/img/room-vault.jpg",
          enter: [
            { who: "narr", text: "(다시 난간 앞. 저울은 난간 옆에 그대로 있다. 짐이 바뀌어 있다.)" },
            { who: "noeul", text: "짐이 줄었습니다. 어른은 넷, 아이는 넷. 어른 70, 아이 40이에요." },
            { who: "noeul", text: "물이 높아져서 한계선도 500으로 내려갔습니다." },
            { who: "dogyeong", text: "물이 높으면 다리가 받는 힘이 커집니다. 숫자가 바뀌면 답도 바뀝니다." },
            { who: "narr", text: "(난간의 6이 아직 보인다. 그 아래 홈이, 아까보다 조금 더 깊어 보인다.)" },
            { who: "dogyeong", text: "…저 홈을, 이번엔 문질러 봐야겠습니다." },
            { who: "narr", text: "(손바닥으로 6을 문지른다. 검은 때가 묻는다. 6 아래에서, 다른 숫자가 드러난다. 600.)" },
            { who: "dogyeong", text: "6이 아니었습니다. 600이었습니다." },
            { who: "noeul", text: "…결국 사람 수가 아니라, 무게 합이었네요." },
            { who: "noeul", text: "한계선 600을 계산하면서도, 난간의 6은 삼 년 동안 여섯 사람으로만 읽었어요." },
          ],
          hotspots: [
            {
              id: "six600", x: 18, y: 20, label: "난간의 600", icon: "◈",
              lines: [
                { who: "narr", text: "6 아래에서 600이 드러났다. 0 두 개는 얕게, 6은 깊게 새겨져 있었다." },
                { who: "dogyeong", text: "앞자리만 깊습니다. 나머지는 손때에 지워졌습니다. 사람들이 6만 읽은 이유입니다." },
                { who: "noeul", text: "그럼 삼 년 전에도… 600이었는데, 제가 6으로 읽은 거예요." },
              ],
              found: "난간의 숫자는 6이 아니라 600이었다 — 무게.",
            },
            {
              id: "newLimit", x: 78, y: 33, label: "새 한계선 500", icon: "▭",
              lines: [
                { who: "narr", text: "한계선이 500으로 내려가 있다. 선을 다시 그은 자국이 새롭다." },
                { who: "dogyeong", text: "물이 높아서 500으로 다시 그었습니다. 600보다 100 낮습니다." },
              ],
              found: "새 한계선 — 500.",
            },
            {
              id: "newWeights", x: 27, y: 64, label: "바뀐 추", icon: "◼",
              lines: [
                { who: "narr", text: "어른 추에 70, 아이 추에 40이 찍혀 있다. 아이 넷이 판 위에 있다." },
                { who: "noeul", text: "40 곱하기 4는 160입니다." },
                { who: "dogyeong", text: "남은 것은 340. 어른 한 명이 70입니다. 몇 명까지 올릴 수 있는지, 판에 직접 올려 보세요." },
              ],
              found: "바뀐 추 — 어른 70, 아이 40 × 4 = 160.",
            },
            {
              id: "ledger2", x: 47, y: 44, label: "노을의 장부", icon: "✎",
              lines: [
                { who: "narr", text: "노을이 장부를 펼친다. 마지막 장이 비어 있다." },
                { who: "noeul", text: "여기에 한 줄을 적을 겁니다. 오늘 밤에 한 일을요." },
              ],
              found: "노을의 장부 — 마지막 장이 비어 있다.",
            },
          ],
          gate: {
            clues: ["six600", "newLimit", "newWeights"],
            nudge: [
              { who: "dogyeong", text: "600과 500, 그리고 바뀐 추. 셋을 다 보세요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "다시 잰 한계", sub: "THE SECOND SCALE", icon: "◱",
            lead: "어른 70, 아이 40×4, 한계 500. 어른은 몇 명까지인가. 그리고 이 장의 마지막 줄을 읽으세요. 한 명이라도 넘기면 다리가 내려앉고, 노을의 장부 마지막 장은 빈 채로 남습니다.",
            steps: [
              {
                type: "scale",
                lead: "판 위에는 아이 넷(40씩). 한계선은 500. 어른을 한 명씩 올려 보세요.",
                child: { w: 40, n: 4 },
                adult: { w: 70, max: 7 },
                limit: 500,
                answer: 4,
                prompt: "어른은 최대 몇 명까지 실을 수 있는가?",
                over: { who: "noeul", text: "한계를 넘었어요. …넘으면 휩니다." },
                under: { who: "dogyeong", text: "아직 넘지 않았습니다. 한 명 더 실을 수 있습니다. 넘지 않는 최대를 묻고 있습니다." },
              },
              {
                type: "line",
                lead: "난간의 600 아래에, 손글씨가 한 줄 남아 있다.",
                prompt: "이 장의 마지막 줄은?",
                options: [
                  { text: "한계는 넘지 않으려고 있는 것이 아니라, 넘어도 되는 곳을 알려고 있다.", ok: true },
                  { text: "한계는 넘으면 다시 세우면 된다. 다리는 원래 그런 것이다.", who: "noeul", feedback: "다시 세우는 건 늘 제 몫이었어요. 넘은 뒤엔, 이미 다친 사람이 있습니다." },
                  { text: "한계는 기분이 아니라 숫자다. 숫자만 맞으면 아무도 다치지 않는다.", who: "dogyeong", feedback: "…저는 그렇게 믿었습니다. 그런데 숫자만 맞으면 된다는 말은, 사람을 세지 않는 말이었습니다." },
                  { text: "한계는 아예 없애는 것이 낫다. 다리는 견디게 만들면 된다.", who: "noeul", feedback: "그건 제가 삼 년 전에 한 생각이에요. 다리는, 무너졌습니다." },
                ],
                note: "이 줄은 활자가 아니다. 손글씨다. 돌기둥에서 본 필체와 같다.",
              },
            ],
            wrong: { who: "dogyeong", text: "무게를 다시 더해 보세요. 160에 70씩." },
            solveLines: [
              { who: "dogyeong", text: "넷. 70×4 = 280. 160에 280, 440. 다섯이면 510이라 넘습니다." },
              { who: "noeul", text: "넘지 않았습니다. …한계가 500이어도, 넘지 않고 맞출 수 있네요." },
              { who: "narr", text: "(난간 아래에서, 끊기는 목소리가 한 줄씩 올라온다.)" },
              { who: "yeoreum", text: "한계는… 넘지 않으려고 있는 게 아니라," },
              { who: "yeoreum", text: "넘어도 되는 곳을… 알려고 있는 거야." },
              { who: "noeul", text: "…이 목소리, 어디서 들었어요. 끊기는 목소리예요." },
              { who: "dogyeong", text: "여름입니다. 책 속에서 다음 장을 쓰는 사람입니다." },
              { who: "narr", text: "(난간의 600이 천천히, 손글씨로 바뀐다. 3장이 닫힌다. 소리가 나지 않는다.)" },
              { who: "narr", text: "(바람에 흔들리던 빈 짐표 한 장이, 이제 손글씨로 채워져 있다.)" },
              { who: "narr", text: "(보존서고. 소율이 장을 덮는다. 하얗던 가장자리가, 조금 돌아와 있다.)" },
              { who: "soyul", text: "3장, 끝까지 읽었어. 마지막 줄이 돌아왔어." },
            ],
            explanation: `
              <h4>범위를 다시 계산하기</h4>
              <p>70a + 40×4 ≤ 500 → 70a + 160 ≤ 500 → 70a ≤ 340 → a ≤ 4.857…</p>
              <p>부등식의 해는 4.857 이하의 모든 수이지만, <b>사람 수는 자연수</b>입니다.
              그래서 답은 <b>4명</b>입니다. 5명이면 70×5 + 160 = 510으로 500을 넘습니다.</p>
              <p>한계는 막는 벽이 아니라, 어디까지가 안전한지 알려 주는 숫자입니다.</p>
              <p class="answer-line">정답 — 어른 4명까지 · 마지막 줄 “넘어도 되는 곳을 알려고 있다.”</p>`,
          },
          hints: [
            "아이 넷이 40씩이니 160이에요. 남은 무게는 500 − 160 = 340.",
            "70×a ≤ 340. 340 ÷ 70 = 4.857… 이에요. 사람 수는 자연수라는 것을 잊지 마세요.",
            "아이 무게를 뺀 나머지를 어른 무게로 나누면 소수가 나와요. 사람 수는 자연수니까 그보다 작은 자연수까지예요. 마지막 줄은 난간 아래 손글씨를 읽으세요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "얼마까지 버티는가",
        bg: "./assets/img/ending-true-1.jpg",
        cuts: [
          { bg: "./assets/img/ending-true-1.jpg", caption: "6명이 아니라 600킬로였다." },
          { bg: "./assets/img/ending-true-2.jpg", caption: "노을이 자기 장부에 한 줄을 적는다." },
          { bg: "./assets/img/ending-true-3.jpg", caption: "한계는 넘지 않으려고 있는 것이 아니라, 넘어도 되는 곳을 알려고 있다." },
        ],
        letterTitle: "여름의 마지막 문장",
        letter: [
          "한계는 넘지 않으려고 있는 것이 아니라,",
          "넘어도 되는 곳을 알려고 있다.",
          "",
          "— 3장, 마지막 줄 (손글씨)",
        ],
        noteKicker: "이면 · 숫자 하나",
        note: "난간의 6은 사람 수가 아니었다. 6은 600의 앞자리였다. 어른 80킬로와 아이 50킬로를 같은 1로 셀 수 없다. 노을은 삼 년 동안 6을 사람 여섯으로 읽었다.",
        outro: "다리는 버텼다. 배는 떠났다. 노을의 장부에는 한 줄이 늘었고, 난간의 6 아래에서 600이 드러났다. 도경은 접는 자를 접었다. 한계는 막는 벽이 아니라, 어디까지가 안전한지 알려 주는 숫자였다.",
      },
      recap: [
        { title: "방향 반전", body: "음수를 곱하거나 나누면 부등호가 뒤집힌다. −x>5 → x<−5." },
        { title: "이항", body: "옮기면 부호가 바뀐다. 5x−2≥3x+4 → 2x≥6 → x≥3." },
        { title: "자연수 해", body: "해의 범위에서 자연수만 고른다. 0은 자연수가 아니다." },
        { title: "분수 계수", body: "나눈 것을 되돌릴 때는 곱한다. x/2≥3 → x≥6." },
        { title: "한계의 뜻", body: "한계는 넘지 않으려고 있는 것이 아니라, 넘어도 되는 곳을 알려고 있다." },
      ],
    },
  },
};
