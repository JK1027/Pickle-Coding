/* ==========================================================================
   여덟 번째 문 · EP08 — 자료의 정리와 해석
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   세계관 정본: docs/world-bible.md v4.0 · docs/episodes/ep08-eighth-door.md
   ========================================================================== */

const GAME = {
  meta: {
    title: "여덟 번째 문",
    titleEn: "THE EIGHTH DOOR",
    episode: "EP08",
    subtitle: "중학교 1학년 수학 · 8단원",
    unit: "자료의 정리와 해석",
    tagline: "새벽 4시, 기록되지 않은 1분.",
    version: "1.0",
    password: "DOOR8-05",
    endingVideo: true,
  },

  characters: {
    harin:    { name: "하린",   role: "방송실의 목소리 · 증인",      img: "./assets/characters/harin.jpg",
                bust: "./assets/characters/harin-bust.png", bustScale: 1, bustFade: true },
    soyul:    { name: "한소율", role: "첫 번째 문지기 · 탐정",        img: "./assets/characters/soyul.jpg",
                bust: "./assets/characters/soyul-bust.png", bustScale: 0.94 },
    chaewon:  { name: "윤채원", role: "두 번째 문지기 · 시장",        img: "./assets/characters/chaewon.jpg",
                bust: "./assets/characters/chaewon-bust.png", bustScale: 0.94 },
    minjun:   { name: "정민준", role: "세 번째 문지기 · 서기관",      img: "./assets/characters/minjun.jpg",
                bust: "./assets/characters/minjun-bust.png", bustScale: 0.96 },
    taeo:     { name: "강태오", role: "네 번째 문지기 · 항해사",      img: "./assets/characters/taeo.jpg",
                bust: "./assets/characters/taeo-bust.png", bustScale: 0.96 },
    dogyeong: { name: "최도경", role: "다섯 번째 문지기 · 건축가",    img: "./assets/characters/dogyeong.jpg",
                bust: "./assets/characters/dogyeong-bust.png", bustScale: 0.96 },
    yeoreum:  { name: "한여름", role: "여덟 번째 문지기",             img: "./assets/characters/yeoreum.jpg",
                bust: "./assets/characters/yeoreum-bust.png", bustScale: 0.98, bustFade: true },
    jaeu:     { name: "한재우", role: "문을 여는 사람",               img: "./assets/characters/jaeu.jpg",
                bust: "./assets/characters/jaeu-bust.png", bustScale: 0.98 },
  },

  intro: {
    beats: [
      { kicker: "07:00 · 새벽중학교 별관", line: "원래 없던 문이, 여덟 개 있었다." },
      { kicker: "07:02 · 문 앞", line: "표 다섯 개가, 한꺼번에 울렸다." },
      { kicker: "07:04 · 하린", line: "3년치 테이프, 1,095개." },
      { kicker: "07:06 · 문 안쪽", line: "3년 만에, 목소리가 들렸다." },
      { kicker: "07:08 · 한여름", line: "…아빠?" },
    ],
  },

  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 기록의 문",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 07:00", name: "기록의 문", topic: "도수 · 상대도수 · 계급 · 평균" },
      rooms: [
        /* ─────────────────────────── R1 ─────────────────────────── */
        {
          id: "s1r1", no: "01", name: "기록의 방", nameEn: "THE RECORDS ROOM",
          topic: "자료의 부재 · 결측값", clock: "07:08", bg: "./assets/img/room-records.jpg",
          enter: [
            { who: "narr", text: "(별관 복도 끝. 문틀에는 손자국이 다섯 개 겹쳐 있다. 문은 닫혀 있지도, 열려 있지도 않다.)" },
            { who: "narr", text: "(복도의 시계는 7시를 가리킨다. 문 안쪽 벽시계는 4시에서 멈춰 있다. 이 방에서는, 그 1분이 아직 끝나지 않았다.)" },
            { who: "soyul", text: "다들, 왔네요." },
            { who: "chaewon", text: "빚 갚으러 왔어. …이번엔 진짜로." },
            { who: "minjun", text: "이름을 붙이러. …마지막 문의 이름을." },
            { who: "taeo", text: "3분 12초 늦었어. 미안." },
            { who: "dogyeong", text: "두 번 쟀어. 이번엔, 틀리지 않아." },
            { who: "harin", text: "…다섯 명이네요. 제가 기록한 것보다, 훨씬 많아요." },
            { who: "soyul", text: "선배는, 여섯 번째예요." },
            { who: "narr", text: "(하린이 처음으로 웃는다. 방송실 밖에서는 처음.)" },
            { who: "jaeu", text: "하린아. 비켜." },
            { who: "harin", text: "선생님. 여름이는, 돌아오지 않아요." },
            { who: "jaeu", text: "문을 열면 돌아와." },
            { who: "harin", text: "문을 열면, 여름이가 잡고 있던 게 풀려요. 그럼 다 무너져." },
            { who: "narr", text: "(문 안쪽에서, 아주 작은 소리.)" },
            { who: "yeoreum", text: "…아빠?" },
            { who: "narr", text: "(재우의 손에서 열쇠 꾸러미가 조용히 흔들린다. 문이, 안쪽에서 한 번 두드려진다.)" },
            { who: "harin", text: "이 문은, 법칙으로 잠겨 있어요. 3년치 기록이 열쇠예요." },
            { who: "soyul", text: "그럼, 세어 보자. 하나씩." },
          ],
          hotspots: [
            {
              id: "shelf", x: 52, y: 36, label: "테이프 선반", icon: "▤",
              lines: [
                { who: "narr", text: "1,095개의 테이프가 시간대별로 여섯 칸에 나뉘어 꽂혀 있다. 00:00부터 05:00까지." },
                { who: "narr", text: "04:00 칸만, 라벨이 백지다. 테이프는 꽂혀 있는데, 이름표가 없다." },
                { who: "harin", text: "그 칸은, 제가 한 번도 쓰지 않았어요. …쓸 수가 없었어요." },
              ],
              found: "04:00 칸의 라벨만 백지 — 테이프는 있다.",
            },
            {
              id: "frame", x: 22, y: 44, label: "문틀의 손자국", icon: "✋",
              lines: [
                { who: "narr", text: "문틀 안쪽에 손바닥 모양이 눌려 있다. 오른손. 아주 작은 손." },
                { who: "narr", text: "바깥쪽이 아니라, 안쪽에서 잡은 자국이다." },
                { who: "jaeu", text: "…여름이 손이야. 14살 때." },
              ],
              found: "문틀 안쪽의 작은 오른손 자국.",
            },
            {
              id: "clock", x: 85, y: 19, label: "멈춘 벽시계", icon: "◷",
              lines: [
                { who: "narr", text: "벽시계는 4시에서 멈춰 있다. 초침만 아주 조금 떨린다." },
                { who: "taeo", text: "4시 00분. …정확히 1초가 비어 있어." },
              ],
              found: "시계는 04:00에서 멈춰 있다. 1초가 비어 있다.",
            },
            {
              id: "photo", x: 62, y: 73, label: "떨어진 사진", icon: "▧",
              lines: [
                { who: "narr", text: "재우의 주머니에서 사진이 반쯤 나와 있다. 뒤집힌 채다." },
                { who: "narr", text: "뒷면에 볼펜으로: ‘여름, 14세. 12월.’" },
                { who: "jaeu", text: "…네 방 열쇠까지, 아직 들고 있어." },
              ],
              found: "재우의 사진 — 여름, 14세.",
            },
            {
              id: "headphone", x: 38, y: 78, label: "하린의 헤드폰", icon: "◉",
              lines: [
                { who: "narr", text: "하린의 목에 걸린 헤드폰. 한쪽이 콘솔에 꽂힌 채다." },
                { who: "harin", text: "이걸 끼고 있으면, 적어도 제 목소리는 남아요." },
              ],
              found: "하린의 헤드폰 — 한쪽이 콘솔에.",
            },
          ],
          gate: {
            clues: ["shelf", "clock"],
            nudge: [
              { who: "soyul", text: "04:00 칸부터 봐. 라벨이 왜 비어 있는지가 단서야." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "choice",
            title: "04:00의 빈 라벨",
            sub: "THE BLANK LABEL",
            icon: "▤",
            lead: "04:00 칸에만 라벨이 없다. 이 빈칸은 무엇을 뜻할까?",
            prompt: "04:00의 라벨이 백지인 이유는?",
            options: [
              { text: "04:00에 아무 일도 없었다", who: "harin", feedback: "기록이 없는 것과, 일이 없는 것은 달라요. …제가 3년 동안 배운 건 그거예요." },
              { text: "04:00은 기록되지 않았다", ok: true },
              { text: "04:00은 존재하지 않는다", who: "harin", feedback: "없었다면, 이 문도 없었겠죠. 04:00은 여기 있어요. 다만, 적히지 않았을 뿐." },
              { text: "04:00은 다른 시간이다", who: "soyul", feedback: "다른 시간이면 05:00 칸에 있어야 해. …없어. 이 칸은 비어 있어." },
            ],
            wrong: { who: "soyul", text: "…잠깐. 그건 기록의 문제가 아니야. 다시 봐." },
            solveLines: [
              { who: "harin", text: "…응. 기록되지 않은 거예요. 없던 게 아니에요." },
              { who: "harin", text: "기록되지 않은 1분이, 유일하게 진짜였어요." },
              { who: "narr", text: "(문틀의 손자국이 아주 조금, 따뜻해진 것 같았다. 첫 번째 자물쇠가 풀린다.)" },
            ],
            explanation: `
              <h4>기록이 없다는 것</h4>
              <p>자료에 칸이 비어 있는 것과, 그 일이 없었던 것은 다릅니다. 04:00 칸이 백지인 이유는
              <b>아무 일도 없어서</b>가 아니라, <b>그 1분이 기록되지 않았기</b> 때문입니다.</p>
              <p>이렇게 값이 빠진 자료를 <b>결측값</b>이라고 합니다. 결측값을 0으로 채우면 평균도,
              상대도수도, 그래프도 전부 틀어집니다. 자료의 부재는 부재의 증거가 아닙니다.</p>
              <p class="answer-line">정답 — 04:00은 기록되지 않았다</p>`,
          },
          hints: [
            "테이프는 꽂혀 있는데 라벨만 없다. '없다'는 말을 두 가지로 나눠 생각해 보세요. 테이프가 없는 것과, 이름표가 없는 것.",
            "하린은 04:00 칸을 한 번도 쓰지 못했다고 했어요. 그렇다면 그 1분은 없던 걸까요, 아니면 적히지 못한 걸까요?",
            "‘기록이 없다’와 ‘일이 없었다’를 나눠 보세요. 테이프는 꽂혀 있고, 이름표만 비어 있죠. 기록이 없는 것과 일이 없는 것은 다릅니다.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── R2 ─────────────────────────── */
        {
          id: "s1r2", no: "02", name: "방송 기록고", nameEn: "THE BROADCAST ARCHIVE",
          topic: "도수 · 상대도수 · 표 검산", clock: "07:11", bg: "./assets/img/room-archive.jpg",
          enter: [
            { who: "narr", text: "(기록고. 3년치 테이프가 시간대별 상자에 꽂혀 있고, 낡은 릴테이프 기계가 천천히 돌고 있다.)" },
            { who: "harin", text: "제가 매일 새벽 4시에 녹음했어요. 3년, 1,095일. …그런데 04:00만, 한 번도 적히지 않았어요." },
            { who: "harin", text: "이 장부는 04:00을 뺀 다섯 시간대만 1,000일로 맞춰 둔 요약본이에요. …04:00은 아예 칸이 비어 있고요." },
            { who: "soyul", text: "이 장부, 숫자가 하나 안 맞아요. …잠깐. 다들 멈춰." },
            { who: "narr", text: "(소율이 검지로 허공에 숫자를 쓴다. 장부의 05:00 줄에 붉은 펜 자국이 있다.)" },
            { who: "harin", text: "누가 고친 것 같아요. …저는, 이 줄을 쓰지 않았어요." },
            { who: "jaeu", text: "…내가 고쳤다. 문이 열리면, 04:00이 없어져야 하니까." },
            { who: "taeo", text: "3분. 찾아." },
          ],
          hotspots: [
            {
              id: "ledger", x: 63, y: 76, label: "붉은 펜 장부", icon: "✎",
              lines: [
                { who: "narr", text: "장부에는 시간대별 도수와 상대도수가 적혀 있다. 05:00 줄만 잉크가 다르다." },
                { who: "narr", text: "도수 190, 상대도수 0.09. 옆 칸의 숫자와 눈이 마주친다." },
                { who: "soyul", text: "190을 1,000으로 나누면 0.19야. …0.09가 나올 수가 없어." },
              ],
              found: "05:00 줄의 잉크가 다르다. 190과 0.09가 맞지 않는다.",
            },
            {
              id: "reel", x: 16, y: 48, label: "릴테이프 기계", icon: "◉",
              lines: [
                { who: "narr", text: "릴이 천천히 돈다. 테이프가 감기는 소리가 방 안을 채운다." },
                { who: "harin", text: "이 기계는 3년 동안 한 번도 멈추지 않았어요. …전원이 없는데도." },
              ],
              found: "릴테이프 기계가 3년째 돌고 있다.",
            },
            {
              id: "onair", x: 13, y: 13, label: "ON AIR 램프", icon: "◍",
              lines: [
                { who: "narr", text: "붉은 램프가 숨 쉬듯 깜빡인다. 지금 이 방송을, 누가 듣고 있을까." },
                { who: "harin", text: "지금 이 방송을 듣는 사람은, 이 방에 있는 사람들이에요. …처음이네요." },
              ],
              found: "ON AIR — 이 방송의 청취자는 이 방 안에 있다.",
            },
            {
              id: "shelves2", x: 57, y: 33, label: "테이프 상자", icon: "▮",
              lines: [
                { who: "narr", text: "시간대별 상자. 00:00, 01:00, 02:00, 03:00, 05:00. 04:00 상자만 비어 있다." },
                { who: "taeo", text: "상자는 여섯. …칸은 다섯. 하나는, 이름을 잃었어." },
              ],
              found: "04:00 상자만 비어 있다.",
            },
            {
              id: "window2", x: 84, y: 25, label: "창문", icon: "◫",
              lines: [
                { who: "narr", text: "창밖은 아직 어둡다. 동쪽 하늘에만, 아주 얇은 주황색 선이 있다." },
              ],
              found: "동쪽 하늘에 얇은 새벽빛.",
            },
          ],
          gate: {
            clues: ["ledger", "shelves2"],
            nudge: [
              { who: "harin", text: "장부부터 봐 주세요. 05:00 줄에 누가 손을 댔어요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "table",
            title: "위조된 장부",
            sub: "FALSIFIED LEDGER",
            icon: "▤",
            lead: "이 요약본은 04:00 칸을 뺀 다섯 시간대만 1,000일로 맞춰져 있습니다. 표의 칸을 눌러 검산하세요. 다섯 줄의 도수 합은 1,000, 상대도수의 합은 1이어야 합니다. 05:00 줄(도수 190, 상대도수 0.09)이 서로 맞지 않습니다. 합이 어긋나는 줄을 찾고, 05:00의 실제 도수를 입력하세요.",
            total: 1000,
            unitLabel: "일",
            rows: [
              { label: "00:00–00:59", freq: 120, rel: "0.12" },
              { label: "01:00–01:59", freq: 240, rel: "0.24" },
              { label: "02:00–02:59", freq: 300, rel: "0.30" },
              { label: "03:00–03:59", freq: 250, rel: "0.25" },
              { label: "04:00–04:59", blank: true },
              { label: "05:00–05:59", freq: 190, rel: "0.09", tamper: true, trueFreq: 90, trueRel: "0.09" },
            ],
            findPrompt: "합이 맞지 않는 칸은 어디일까? 칸을 눌러 검산하거나, 아래에 칸 번호를 입력하세요.",
            repairPrompt: "05:00의 실제 도수를 입력하세요.",
            repairAnswer: 90,
            repairTraps: {
              190: { who: "harin", text: "그건, 누가 고친 숫자예요. 상대도수 0.09와 맞으려면 도수가 달라야 해요." },
              185: { who: "soyul", text: "185는 1,095일 장부의 숫자야. 이 표는 1,000일 요약본이야." },
              19: { who: "soyul", text: "19는 190을 10으로 나눈 값이야. 190 ÷ 1,000을 다시 해 봐." },
            },
            after: {
              prompt: "표가 맞았다. 그런데 04:00 칸은 여전히 비어 있다. 이 칸의 상대도수는?",
              options: [
                { text: "0", who: "harin", feedback: "0이라고 적으면, 그 1분이 없던 일이 돼요. …아직은, 적을 수 없어요." },
                { text: "기록이 없어 알 수 없다", ok: true },
                { text: "1", who: "soyul", feedback: "1은 상대도수의 합이야. 한 칸의 상대도수가 1이면, 나머지가 전부 0이라는 뜻이 돼." },
              ],
            },
            wrong: { who: "soyul", text: "합부터 다시 세. 도수의 합은 1,000, 상대도수의 합은 1이어야 해." },
            solveLines: [
              { who: "soyul", text: "찾았어. 05:00의 도수는 190이 아니라 90이야. …합이 1,000이 됐어." },
              { who: "harin", text: "상대도수의 합도 1.000이에요. …3년 만에, 표가 맞았어요." },
              { who: "narr", text: "(장부 아래에서 테이프 한 개가 떨어진다. 라벨은 비어 있다. 04:00 칸 앞에, 조용히 놓인다.)" },
            ],
            explanation: `
              <h4>도수와 상대도수</h4>
              <p><b>도수</b>는 각 계급에 속하는 자료의 개수, <b>상대도수</b>는 전체에 대한 그 계급의 비율입니다.</p>
              <p>상대도수 = 도수 ÷ 전체 도수. 02:00은 300 ÷ 1,000 = <b>0.30</b>.</p>
              <p>표를 검산할 때는 두 가지를 봅니다. ① 도수의 합 = 전체 ② 상대도수의 합 = <b>1</b>.
              05:00에 190이 적혀 있었다면 합은 1,100이 되어 전체와 맞지 않고, 190÷1,000 = 0.19이므로
              옆의 0.09와도 맞지 않습니다. 실제 도수는 <b>90</b>입니다.</p>
              <p>04:00처럼 값이 아예 적히지 않은 칸은 0이 아니라 <b>모름</b>입니다. 0/1,000 = 0이라고 채워 넣는 순간,
              기록되지 않은 1분이 '없던 일'이 됩니다.</p>
              <p class="answer-line">정답 — 05:00의 실제 도수 90 · 상대도수의 합 1</p>`,
          },
          hints: [
            "상대도수는 도수÷전체예요. 02:00은 300÷1,000=0.30. 05:00의 190은 0.09가 될 수 있을까요?",
            "도수의 합을 세어 보세요. 120+240+300+250+190 = 1,100. 전체 1,000보다 100이 많아요. 05:00이 100만큼 부풀려졌어요.",
            "05:00의 실제 도수는 90이에요. 190−100=90. 그러면 합 1,000, 상대도수의 합 1.000이 맞아요.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── R3 ─────────────────────────── */
        {
          id: "s1r3", no: "03", name: "히스토그램 홀", nameEn: "THE HISTOGRAM HALL",
          topic: "계급 · 계급의 크기 · 히스토그램", clock: "07:14", bg: "./assets/img/room-histogram.jpg",
          enter: [
            { who: "narr", text: "(복도 양쪽 벽이 거대한 막대처럼 솟아 있다. 발밑에는 이상 지속 시간이 적힌 종이들이 흩어져 있다.)" },
            { who: "dogyeong", text: "재자. 0에서 50까지. 10씩." },
            { who: "soyul", text: "계급의 크기와 개수를 세면, 홀이 열려." },
            { who: "narr", text: "(막대 하나를 짚으면, 그 계급의 도수가 바닥에 새겨진다.)" },
          ],
          hotspots: [
            {
              id: "bars", x: 30, y: 46, label: "막대 벽", icon: "▥",
              lines: [
                { who: "narr", text: "막대마다 아래에 구간이 새겨져 있다. 0~10, 10~20, 20~30, 30~40, 40~50." },
                { who: "narr", text: "가장 높은 막대에는 14, 가장 낮은 막대에는 3이 새겨져 있다." },
                { who: "dogyeong", text: "높이는 도수. 폭은 계급의 크기. 둘을 섞지 마." },
              ],
              found: "다섯 개의 막대. 폭은 모두 10초.",
            },
            {
              id: "gap", x: 76, y: 52, label: "막대 없는 자리", icon: "◫",
              lines: [
                { who: "narr", text: "오른쪽 벽에 막대 하나가 빠진 자리가 있다. 바닥에 움푹한 홈만 남아 있다." },
                { who: "taeo", text: "여기, 원래 기둥이 있었어. …04:00 거." },
                { who: "harin", text: "지속 시간 표에는, 그 계급이 없어요." },
              ],
              found: "막대 하나가 빠진 홈 — 04:00.",
            },
            {
              id: "papers3", x: 50, y: 84, label: "바닥의 기록지", icon: "✎",
              lines: [
                { who: "narr", text: "지속 시간 40개의 기록지. 0초부터 50초 사이의 값들이다." },
                { who: "narr", text: "누군가 붉은 펜으로 구간을 그어 놓았다. 10초마다 한 줄." },
              ],
              found: "지속 시간 40개 · 0~50초 · 10초 간격.",
            },
            {
              id: "far3", x: 50, y: 30, label: "홀 끝의 문", icon: "▣",
              lines: [
                { who: "narr", text: "홀 끝에 낮은 문이 있다. 아직 잠겨 있다." },
                { who: "dogyeong", text: "계급을 세면 열려. 두 번 세." },
              ],
              found: "홀 끝의 낮은 문 — 계급을 세면 열린다.",
            },
          ],
          gate: {
            clues: ["bars", "papers3"],
            nudge: [
              { who: "dogyeong", text: "막대를 봐. 폭부터. 바닥의 기록지도 같이." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "histogram",
            title: "막대의 법칙",
            sub: "THE LAW OF BARS",
            icon: "▥",
            lead: "0초 이상 50초 미만의 이상 지속 시간 40개를 10초씩 나눈 자료입니다. 막대를 눌러 계급과 도수를 확인하고, ① 계급의 크기 ② 계급의 개수 ③ 도수가 가장 큰 계급을 답하세요.",
            dataNote: "이상 지속 시간 40개 (단위: 초)",
            classes: [
              { label: "0초 이상 10초 미만", short: "0~10", freq: 6 },
              { label: "10초 이상 20초 미만", short: "10~20", freq: 11 },
              { label: "20초 이상 30초 미만", short: "20~30", freq: 14 },
              { label: "30초 이상 40초 미만", short: "30~40", freq: 6 },
              { label: "40초 이상 50초 미만", short: "40~50", freq: 3 },
            ],
            fields: [
              { key: "w", label: "계급의 크기 (초)", answer: 10, width: 2, traps: {
                50: { who: "taeo", text: "범위 전체가 아니라, 한 칸의 폭을 물었어. 0에서 10까지가 한 칸이야." },
                60: { who: "taeo", text: "여긴 초 단위야. 0에서 50까지를 10씩 끊었어. 60분이 아니야." },
                5: { who: "dogyeong", text: "칸의 수와 폭을 바꿔 봤어. 폭은 10초. 다섯 개는 칸의 수야." },
              } },
              { key: "n", label: "계급의 개수 (개)", answer: 5, width: 2, traps: {
                50: { who: "taeo", text: "범위를 계급의 크기로 나눠. 50÷10. 50은 범위야." },
                6: { who: "dogyeong", text: "칸은 다섯이야. 0~10, 10~20, 20~30, 30~40, 40~50." },
                10: { who: "soyul", text: "10은 계급의 크기야. 칸의 수는 몇 개인지 세어 봐." },
              } },
            ],
            choice: {
              prompt: "도수가 가장 큰 계급은?",
              options: [
                { text: "0초 이상 10초 미만", who: "dogyeong", feedback: "그 칸의 도수는 6이야. 가장 높은 막대를 봐." },
                { text: "10초 이상 20초 미만", who: "dogyeong", feedback: "그 칸은 11이야. 14보다 낮아." },
                { text: "20초 이상 30초 미만", ok: true },
                { text: "30초 이상 40초 미만", who: "dogyeong", feedback: "그 칸은 6이야. 14가 새겨진 칸을 찾아." },
                { text: "40초 이상 50초 미만", who: "dogyeong", feedback: "그 칸은 3이야. 가장 낮은 막대지." },
              ],
            },
            wrong: { who: "taeo", text: "숫자 하나가 아니라, 계급의 폭과 칸 수를 다시 세." },
            solveLines: [
              { who: "dogyeong", text: "폭 10. 칸 5. 가장 높은 칸 20~30. …충분해." },
              { who: "narr", text: "(막대들이 낮은 소리로 울리고, 홀 끝의 문이 안쪽으로 열린다.)" },
              { who: "soyul", text: "공식은 하나야. 칸의 수 = 범위 ÷ 폭. …외우지 말고, 세면 돼." },
            ],
            explanation: `
              <h4>계급과 히스토그램</h4>
              <p>자료를 일정한 폭으로 나눈 구간이 <b>계급</b>, 그 폭이 <b>계급의 크기</b>, 구간의 수가
              <b>계급의 개수</b>입니다.</p>
              <p>0초 이상 50초 미만을 10초씩 나누면 0~10, 10~20, 20~30, 30~40, 40~50 → <b>5개</b>.
              개수는 (범위) ÷ (계급의 크기) = 50 ÷ 10 = 5.</p>
              <p>도수가 가장 큰 계급은 20초 이상 30초 미만(도수 14)입니다. 히스토그램은 계급의 폭이 같아야
              막대의 넓이가 도수를 정확히 나타냅니다.</p>
              <p class="answer-line">정답 — 계급의 크기 10초 · 계급의 개수 5개 · 가장 높은 계급 20초 이상 30초 미만</p>`,
          },
          hints: [
            "계급의 크기는 한 칸의 폭이에요. 0부터 10까지가 한 칸이면 10초예요.",
            "범위는 0~50, 폭은 10. 칸의 수 = 범위÷폭 = 50÷10 = 5개예요.",
            "폭 10초, 칸 5개. 가장 높은 막대는 도수 14가 새겨진 '20초 이상 30초 미만'이에요.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── R4 ─────────────────────────── */
        {
          id: "s1r4", no: "04", name: "평균의 방", nameEn: "THE ROOM OF MEANS",
          topic: "평균 · 중앙값 · 최빈값", clock: "07:16", bg: "./assets/img/room-mean.jpg",
          enter: [
            { who: "narr", text: "(둥근 방. 세 개의 문이 나란히 서 있고, 문마다 놋쇠판에 숫자 하나가 새겨져 있다.)" },
            { who: "soyul", text: "평균은 전체를 말하고, 중앙값은 가운데 사람을 말해. …둘 다 필요해." },
            { who: "chaewon", text: "가운데 두 개를 반으로 나눈 거야. 전체를 나누는 게 아니고." },
            { who: "minjun", text: "가장 큰 게 아니라, 가장 많이 불린 이름입니다." },
            { who: "narr", text: "(가운데 문과 오른쪽 문의 놋쇠판이 동시에 빛난다. 왼쪽 문은 아직 잠겨 있다.)" },
          ],
          hotspots: [
            {
              id: "leftdoor", x: 20, y: 40, label: "왼쪽 문 · 평균", icon: "◐",
              lines: [
                { who: "narr", text: "왼쪽 문에는 '평균'이라고 새겨져 있다. 놋쇠판에는 2, 4, 6, 8만 적혀 있다." },
                { who: "soyul", text: "이 문은 마지막에 열려. …숫자는 네 개. 전부 더해서 개수로 나누면 돼." },
              ],
              found: "왼쪽 문 — 2, 4, 6, 8. 마지막 자물쇠.",
            },
            {
              id: "middoor", x: 50, y: 38, label: "가운데 문 · 중앙값", icon: "◑",
              lines: [
                { who: "narr", text: "가운데 문의 놋쇠판: 3, 5, 7, 9. 네 개다." },
                { who: "chaewon", text: "가운데 두 개를 반으로 나눠. …전체를 나누는 게 아니고." },
              ],
              found: "가운데 문 — 3, 5, 7, 9의 중앙값.",
            },
            {
              id: "rightdoor", x: 81, y: 40, label: "오른쪽 문 · 최빈값", icon: "◒",
              lines: [
                { who: "narr", text: "오른쪽 문의 놋쇠판: 3, 3, 5, 7." },
                { who: "minjun", text: "가장 많이 불린 이름을 찾으십시오. 가장 큰 이름이 아니라." },
              ],
              found: "오른쪽 문 — 3, 3, 5, 7의 최빈값.",
            },
            {
              id: "scroll4", x: 52, y: 84, label: "바닥의 두루마리", icon: "▤",
              lines: [
                { who: "narr", text: "바닥에 긴 두루마리가 펼쳐져 있다. 세 개의 열: 평균, 중앙값, 최빈값." },
                { who: "narr", text: "맨 아래에 하린의 글씨로: '세 값은 서로 다른 진실을 말한다.'" },
              ],
              found: "세 값은 서로 다른 진실을 말한다.",
            },
            {
              id: "dials", x: 50, y: 58, label: "놋쇠 계기", icon: "◉",
              lines: [
                { who: "narr", text: "세 개의 놋쇠 계기. 바늘은 모두 0을 가리키고 있다." },
                { who: "taeo", text: "답을 넣으면 바늘이 움직여. …정확히 넣어." },
              ],
              found: "세 개의 놋쇠 계기 — 문의 답을 기다린다.",
            },
          ],
          gate: {
            clues: ["middoor", "rightdoor"],
            nudge: [
              { who: "chaewon", text: "가운데 문과 오른쪽 문. 놋쇠판의 숫자부터 확인해." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "doors",
            title: "세 개의 문",
            sub: "THREE DOORS",
            icon: "◑",
            lead: "가운데 문(3, 5, 7, 9의 중앙값)과 오른쪽 문(3, 3, 5, 7의 최빈값)의 놋쇠판에 답을 넣으세요. 왼쪽 문은 마지막 문에서 열립니다.",
            doors: [
              { key: "left", name: "평균", tone: "amber", locked: true, note: "마지막 문에서", answer: null },
              { key: "median", name: "중앙값", tone: "teal", question: "3, 5, 7, 9의 중앙값", answer: 6, width: 2, traps: {
                5: { who: "chaewon", text: "가운데 두 개는 5와 7이야. 그 둘을 반으로 나눈 거지, 작은 쪽을 고르는 게 아니야." },
                7: { who: "chaewon", text: "가운데 두 개는 5와 7이야. 그 둘을 반으로 나눠. …전체를 나누는 게 아니고." },
                24: { who: "chaewon", text: "24는 전부 더한 값이야. 중앙값은 크기 순서의 가운데야." },
              } },
              { key: "mode", name: "최빈값", tone: "rust", question: "3, 3, 5, 7의 최빈값", answer: 3, width: 2, traps: {
                7: { who: "minjun", text: "가장 큰 게 아니라, 가장 많이 불린 이름입니다. 3은 두 번 불렸습니다." },
                18: { who: "minjun", text: "18은 전부 더한 값입니다. 최빈값은 '가장 자주'를 셉니다." },
                5: { who: "minjun", text: "5는 한 번뿐입니다. 두 번 불린 이름을 찾으십시오." },
              } },
            ],
            wrong: { who: "soyul", text: "…잠깐. 문마다 묻는 게 달라. 평균·중앙값·최빈값을 섞지 마." },
            solveLines: [
              { who: "chaewon", text: "맞아. 중앙값은 6. 5와 7의 한가운데." },
              { who: "minjun", text: "최빈값은 3. …가장 많이 불린 이름입니다." },
              { who: "narr", text: "(두 문이 열린다. 안쪽에서 종이 한 장이 떨어져 나와 발밑에 내려앉는다. 2, 4, 6, 8.)" },
              { who: "soyul", text: "왼쪽 문의 숫자야. …마지막 문에서 쓰자." },
            ],
            explanation: `
              <h4>평균 · 중앙값 · 최빈값</h4>
              <p><b>평균</b>은 모든 값을 더해 개수로 나눈 값, <b>중앙값</b>은 크기 순으로 늘어놓았을 때 가운데 값,
              <b>최빈값</b>은 가장 자주 나오는 값입니다.</p>
              <p>3, 5, 7, 9는 네 개이므로 가운데 두 수 5와 7의 평균 → (5+7)÷2 = <b>6</b>.
              짝수 개일 때는 가운데 두 수를 반으로 나눕니다.</p>
              <p>3, 3, 5, 7에서 가장 많이 나온 값은 <b>3</b>입니다. 가장 큰 값 7이 아닙니다.</p>
              <p class="answer-line">정답 — 중앙값 6 · 최빈값 3</p>`,
          },
          hints: [
            "중앙값은 크기 순으로 늘어놓고 가운데를 봐요. 3, 5, 7, 9는 네 개라서 가운데가 두 개예요.",
            "가운데 두 수 5와 7을 더해 2로 나눠요. (5+7)÷2=6. 최빈값은 가장 자주 나온 값이에요.",
            "중앙값 6, 최빈값 3이에요. 최빈값은 가장 큰 7이 아니라, 두 번 나온 3이에요.",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── R5 ─────────────────────────── */
        {
          id: "s1r5", no: "05", name: "왜곡의 거울", nameEn: "THE MIRROR OF DISTORTION",
          topic: "그래프 해석 · 잘린 축", clock: "07:18", bg: "./assets/img/room-mirror.jpg",
          enter: [
            { who: "narr", text: "(복도 끝, 거대한 거울. 거울 속 막대그래프가 기이하게 솟아 있다.)" },
            { who: "narr", text: "02:00과 03:00의 차이는 두 배도 안 되는데, 거울 속에서는 여섯 배로 보인다." },
            { who: "dogyeong", text: "축을 봐. 그래프는 축부터 읽는다." },
            { who: "soyul", text: "세로축의 0점을 끌어내려. …정확히 0이어야 해." },
          ],
          hotspots: [
            {
              id: "mirror5", x: 62, y: 46, label: "왜곡된 거울", icon: "▣",
              lines: [
                { who: "narr", text: "거울 속 그래프. 02:00은 하늘까지 뻗고, 03:00은 겨우 발치만 닿는다." },
                { who: "narr", text: "거울 아래 작게: '세로축 240부터'." },
                { who: "dogyeong", text: "240에서 시작했어. 0이 아니라. …그래서 과장됐어." },
              ],
              found: "거울 속 그래프의 세로축은 240에서 시작한다.",
            },
            {
              id: "shards", x: 42, y: 86, label: "거울 조각", icon: "◈",
              lines: [
                { who: "narr", text: "바닥에 떨어진 거울 조각들. 조각마다 그래프의 일부가 비친다." },
                { who: "narr", text: "한 조각에는 250과 300이, 다른 조각에는 10과 60이 비친다." },
              ],
              found: "같은 막대가 250·300으로도, 10·60으로도 보인다.",
            },
            {
              id: "photo5", x: 76, y: 20, label: "거울에 꽂힌 사진", icon: "▧",
              lines: [
                { who: "narr", text: "거울 틀에 낡은 사진이 꽂혀 있다. 교무실 앞에서 찍은, 웃는 두 사람." },
                { who: "narr", text: "뒷면: '여름이 방 열쇠. 12월 24일.'" },
                { who: "jaeu", text: "…그날, 열쇠를 건네줬어. 문을 열지 말라고 하면서." },
              ],
              found: "재우와 여름의 사진. 여름이 방 열쇠.",
            },
            {
              id: "window5", x: 12, y: 42, label: "새벽 창", icon: "◫",
              lines: [
                { who: "narr", text: "창밖이 조금 밝아졌다. 아직 해는 뜨지 않았지만, 하늘의 색이 바뀌고 있다." },
              ],
              found: "새벽이 가까워지고 있다.",
            },
          ],
          gate: {
            clues: ["mirror5", "shards"],
            nudge: [
              { who: "dogyeong", text: "거울부터. 세로축이 어디서 시작하는지 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "axis",
            title: "잘린 축 복원",
            sub: "RESTORE THE AXIS",
            icon: "◈",
            lead: "거울 속 그래프는 세로축이 240에서 시작해, 300과 250의 차이를 여섯 배로 보이게 합니다. 세로축의 시작값을 정확히 0으로 내려 원래 차이(1.2배)가 보이게 하세요. 슬라이더·화살표·숫자 입력 모두 됩니다.",
            bars: [
              { label: "02:00", value: 300 },
              { label: "03:00", value: 250 },
            ],
            axisLabel: "이상 발생 도수 (일)",
            start: 240,
            target: 0,
            step: 10,
            max: 240,
            after: {
              prompt: "거울이 깨졌다. 원래 그래프에서 무엇이 왜곡되어 있었을까?",
              options: [
                { text: "세로축이 0에서 시작하지 않는다", ok: true },
                { text: "색이 너무 진하다", who: "chaewon", feedback: "색은 눈을 속일 수 있지만, 숫자의 차이를 여섯 배로 만든 건 색이 아니야." },
                { text: "항목 순서가 바뀌었다", who: "taeo", feedback: "02:00 다음 03:00. 순서는 맞아. 세로축을 봐." },
                { text: "숫자가 반올림되었다", who: "minjun", feedback: "300과 250은 반올림된 값이 아닙니다. 축의 시작을 확인하십시오." },
              ],
            },
            wrong: { who: "dogyeong", text: "축이 아직 0이 아니야. 그래프는 축부터." },
            solveLines: [
              { who: "dogyeong", text: "0. …원래 차이가 보여. 300과 250, 1.2배." },
              { who: "narr", text: "(거울이 금이 가며 갈라진다. 조각 사이로 사진 한 장이 떨어진다.)" },
              { who: "harin", text: "…선생님 사진이에요. 여름이랑, 같이 찍은." },
              { who: "narr", text: "(재우가 사진을 집어 든다. 오래, 아무 말도 하지 않는다.)" },
            ],
            explanation: `
              <h4>잘린 축</h4>
              <p>세로축이 0에서 시작하지 않으면 막대의 높이 차이가 실제보다 과장됩니다. 250과 300은 1.2배 차이인데,
              축을 240에서 시작하면 10과 60이 되어 <b>6배</b> 차이로 보입니다.</p>
              <p>그래프를 읽을 때는 먼저 <b>가로축·세로축이 무엇이고 어디서 시작하는지</b>를 확인합니다.
              축을 0에 두면 원래 차이가 보입니다.</p>
              <p class="answer-line">정답 — 세로축이 0에서 시작하지 않는다</p>`,
          },
          hints: [
            "거울 아래에 '세로축 240부터'라고 적혀 있어요. 축이 0이 아니면 차이가 과장돼요.",
            "슬라이더를 왼쪽 끝까지 내려 보세요. 0이 되면 막대의 높이가 250과 300으로 돌아와요.",
            "축을 0에 두면 250과 300은 1.2배 차이로 보여요. 원래 왜곡은 '세로축이 0에서 시작하지 않는다'였어요.",
          ],
          next: "s1r6",
        },

        /* ─────────────────────────── R6 ─────────────────────────── */
        {
          id: "s1r6", no: "06", name: "마지막 문", nameEn: "THE LAST DOOR",
          topic: "평균 · 마지막 한 줄", clock: "07:20", bg: "./assets/img/room-door.jpg",
          enter: [
            { who: "narr", text: "(마지막 문. 여덟 조각이 놋쇠 원판 위에서 시계 문자판을 이룬다. 4:00.)" },
            { who: "harin", text: "마지막 자물쇠는, 평균이에요. 2, 4, 6, 8." },
            { who: "soyul", text: "평균은 전부 더해서 개수로 나눠. 20÷4." },
            { who: "jaeu", text: "…문을 열면, 여름이가 돌아와." },
            { who: "harin", text: "문을 닫으면, 여름이가 잡고 있던 게 풀려요. …그리고 여름이도." },
            { who: "yeoreum", text: "(문 안쪽에서) 아빠. 문은, 열지 마." },
          ],
          hotspots: [
            {
              id: "keys6", x: 38, y: 84, label: "여덟 조각", icon: "✦",
              lines: [
                { who: "narr", text: "바닥의 여덟 조각. 1부터 8까지 새겨져 있다. 마지막 조각만 아직 자리가 비어 있다." },
                { who: "minjun", text: "여덟 번째 조각은, 문을 닫는 사람에게 돌아갑니다." },
              ],
              found: "여덟 조각 — 마지막 조각만 비어 있다.",
            },
            {
              id: "book6", x: 49, y: 73, label: "문 앞의 책", icon: "▤",
              lines: [
                { who: "narr", text: "문턱에 두꺼운 손글씨 책이 놓여 있다. 표지: '우리 학교의 이상한 이야기'." },
                { who: "narr", text: "첫 페이지는 백지다. 마지막 페이지에는 여름의 글씨가 반쯤 적혀 있다." },
                { who: "harin", text: "이 책에, 3년치를 적으면 돼요. …닫아도, 남게." },
              ],
              found: "문턱의 책 — 첫 페이지는 백지, 마지막 줄은 미완성.",
            },
            {
              id: "seals6", x: 61, y: 44, label: "문의 봉인", icon: "▧",
              lines: [
                { who: "narr", text: "문에는 크림색 종이와 붉은 잉크의 봉인이 겹겹이 붙어 있다." },
                { who: "narr", text: "봉인마다 숫자가 하나씩. 0.3, 1, 5, 21, 22.7 …" },
                { who: "soyul", text: "우리가 푼 답들이야. …문이, 우리 기록을 읽고 있어." },
              ],
              found: "봉인에 적힌 숫자들 — 지금까지의 답.",
            },
            {
              id: "dawn6", x: 50, y: 32, label: "문틈의 빛", icon: "◉",
              lines: [
                { who: "narr", text: "문틈으로 주황색 빛이 새어 나온다. 3년 만의 새벽." },
                { who: "yeoreum", text: "(문 안쪽에서) …회장님. 이제, 내가 적을게." },
              ],
              found: "문틈의 새벽빛.",
            },
          ],
          gate: {
            clues: ["book6", "keys6"],
            nudge: [
              { who: "harin", text: "책이에요. 마지막 줄이 아직 비어 있어요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "final",
            title: "마지막 자물쇠",
            sub: "THE LAST LOCK",
            icon: "✦",
            lead: "2, 4, 6, 8의 평균을 구해 넣고, 책의 마지막 줄을 고르세요.",
            fields: [
              { key: "mean", label: "① 2, 4, 6, 8의 평균", answer: 5, width: 2, traps: {
                20: { who: "soyul", text: "20은 전부 더한 값이야. 개수로 나눠. 20÷4." },
                4: { who: "soyul", text: "평균은 가운데 수가 아니야. 네 개를 다 더해서 네 개로 나눠." },
                10: { who: "soyul", text: "2+8=10이야. 4와 6도 더해야 해. 20÷4." },
              } },
            ],
            line: {
              prompt: "책의 마지막 줄은?",
              options: [
                { text: "“그래서, 우리는 문을 열어 두었다.”", who: "yeoreum", feedback: "문을 열어 두면, 일곱 세계가 겹쳐. …내가 3년 동안 막고 있던 거야." },
                { text: "“그래서, 우리는 문을 닫았다.”", who: "harin", feedback: "닫기만 하면, 3년이 없던 일이 돼요. …이야기가 끝나요." },
                { text: "“그래서, 우리는 문을 닫았다. 대신, 이야기를 열어 두었다.”", ok: true },
              ],
            },
            wrong: { who: "soyul", text: "숫자부터. 평균은 전부 더해서 개수로 나눈 값이야." },
            solveLines: [
              { who: "soyul", text: "5. …문이 열린다." },
              { who: "narr", text: "(여덟 번째 조각이 제자리에 들어간다. 문자판이 4:00을 가리킨다.)" },
              { who: "yeoreum", text: "그래서, 우리는 문을 닫았다. 대신, 이야기를 열어 두었다." },
              { who: "narr", text: "(문이 닫힌다. 소리가 나지 않는다. 벽에 여덟 개의 책등이 꽂힌다.)" },
            ],
            explanation: `
              <h4>평균의 마지막 자물쇠</h4>
              <p>2, 4, 6, 8의 평균 = (2+4+6+8) ÷ 4 = 20 ÷ 4 = <b>5</b>.</p>
              <p>문을 닫는 것만으로는 3년이 없던 일이 됩니다. 닫되, 적어 두어야 합니다.
              <b>“그래서, 우리는 문을 닫았다. 대신, 이야기를 열어 두었다.”</b></p>
              <p class="answer-line">정답 — 평균 5 · 마지막 줄 “닫았다. 대신, 열어 두었다.”</p>`,
          },
          hints: [
            "평균은 모든 값을 더한 뒤 개수로 나눠요. 2+4+6+8은 20, 개수는 4개예요.",
            "20÷4=5예요. 마지막 줄은 문을 닫되 이야기를 남기는 쪽이에요.",
            "평균 5. 마지막 줄은 “그래서, 우리는 문을 닫았다. 대신, 이야기를 열어 두었다.”예요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "닫힌 문, 남은 책",
        bg: "./assets/img/ending.jpg",
        letterTitle: "하린의 쪽지",
        letter: [
          "이 책은, 읽는 사람이 없어도 남습니다.",
          "…그게, 기록이니까요.",
          "",
          "3년 동안 매일 4시에 녹음했어요.",
          "1,095일. 그중 04:00만, 한 번도 적히지 않았어요.",
          "",
          "닫아 주셔서 고맙습니다.",
          "그리고, 미안합니다. 아직 다 말하지 못했어요.",
          "",
          "— 새벽 4시, 하린",
        ],
        note: "책의 첫 페이지가 백지다. 그리고 04:00 테이프 자리만, 빈 채로 꽂혀 있다. 2단계에서 이 빈칸의 정체가 드러납니다.",
        outro: "문이 사라진 자리에 여덟 개의 책등이 남았다. 해가 떴다. 그런데 책의 첫 페이지는, 아직 백지였다.",
      },
      recap: [
        { title: "자료의 부재", body: "기록이 없는 것과 일이 없는 것은 다르다. 결측값을 0으로 채우면 평균도 비율도 틀어진다." },
        { title: "도수와 상대도수", body: "상대도수 = 도수÷전체. 300/1,000 = 0.30. 상대도수의 합은 항상 1." },
        { title: "계급", body: "계급의 개수 = 범위÷계급의 크기. 0~50을 10씩 나누면 5개. 경계값은 위쪽 계급에." },
        { title: "평균·중앙값·최빈값", body: "평균은 전부 더해 개수로 나누기, 중앙값은 가운데(짝수면 두 수의 평균), 최빈값은 가장 자주." },
        { title: "잘린 축", body: "세로축이 0에서 시작하지 않으면 작은 차이가 과장된다. 그래프는 축부터 읽는다." },
      ],
    },

    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 기록되지 않은 방",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 04:00", name: "기록되지 않은 방", topic: "기록 오류 · 상대도수 · 극단값" },
      rooms: [
        /* ─────────────────────────── S2-R1 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "기록되지 않은 방", nameEn: "THE UNRECORDED ROOM",
          topic: "기록 오류 · 1,095분의 1", clock: "04:00", bg: "./assets/img/room-unrecorded.jpg",
          enter: [
            { who: "narr", text: "(문은 사라졌는데, 벽에 문이 하나 더 있다. 아무도 세지 못한 문.)" },
            { who: "narr", text: "(손잡이를 돌리자, 테이프가 하나도 없는 방. 벽에 숫자만 새겨져 있다. 04:00:01.)" },
            { who: "yeoreum", text: "…들어왔어? 여긴, 이야기가 쌓이는 방이야." },
            { who: "harin", text: "여름아. 미안해. 내가 읽지 않았으면—" },
            { who: "yeoreum", text: "아니. 회장님이 읽어서, 문이 열렸어. …그건, 좋은 일이었어." },
            { who: "yeoreum", text: "내가 손을 놓으면, 문이 닫혀. 문이 닫히면, 일곱 세계가 접혀." },
            { who: "harin", text: "이제, 다른 일도 할 수 있어. 네 이야기를, 내가 적을게." },
            { who: "narr", text: "(여름이 잠시, 벽의 숫자를 본다.)" },
            { who: "yeoreum", text: "…회장님. 하나만 물어봐도 돼?" },
            { who: "yeoreum", text: "내가 잡은 게 아니라면, 왜 3년 동안 아무도 못 들어왔어?" },
            { who: "narr", text: "(선반 위에, 여름이 3년간 혼자 쓴 일기가 놓여 있다. 첫 장: '문이 나를 잡았다.')" },
          ],
          hotspots: [
            {
              id: "wall", x: 52, y: 25, label: "벽의 숫자", icon: "◷",
              lines: [
                { who: "narr", text: "벽에 새겨진 04:00:01. 초 단위의 1이 유난히 깊다." },
                { who: "taeo", text: "04:00:00이 아니야. 1초 늦었어. …3년 전 그 밤, 시계가 1초 늦었어." },
              ],
              found: "벽의 04:00:01 — 1초 늦은 기록.",
            },
            {
              id: "diary", x: 81, y: 72, label: "여름의 일기", icon: "▤",
              lines: [
                { who: "narr", text: "두꺼운 일기. 3년치 손글씨. 1,095일의 날짜가 빼곡하다." },
                { who: "narr", text: "첫 장: '문이 나를 잡았다. 내가 문을 잡은 게 아니었다.'" },
                { who: "yeoreum", text: "…그거, 아직 아무한테도 보여 준 적 없어." },
                { who: "yeoreum", text: "내가 손을 놓으면 무너진다고 생각했어. 그런데, 놓을 수가 없었어. 문이, 놓지 않았어." },
              ],
              found: "여름의 일기 — '문이 나를 잡았다.'",
            },
            {
              id: "tape", x: 49, y: 66, label: "바닥의 테이프", icon: "◉",
              lines: [
                { who: "narr", text: "방 가운데, 테이프 한 개. 라벨에 04:00:01." },
                { who: "harin", text: "이건… 제가 녹음한 게 아니에요. 제 테이프가 아니에요." },
                { who: "yeoreum", text: "내가, 문 안에서 녹음했어. …들어볼래?" },
              ],
              found: "04:00:01 테이프 — 여름이 문 안에서 녹음했다.",
            },
            {
              id: "shelf2", x: 20, y: 44, label: "빈 선반", icon: "▯",
              lines: [
                { who: "narr", text: "선반은 전부 비어 있다. 먼지만 쌓여 있다. 테이프를 하나도 두지 않은 방." },
                { who: "minjun", text: "기록되지 않은 방에는, 기록이 없습니다. …그래서, 이 방이 가장 정확합니다." },
              ],
              found: "텅 빈 선반 — 기록되지 않은 방.",
            },
            {
              id: "frame2", x: 8, y: 55, label: "문틀", icon: "▯",
              lines: [
                { who: "narr", text: "방으로 들어온 문틀. 안쪽에 작은 손자국이 있다. 3년 동안, 같은 자리." },
                { who: "jaeu", text: "…여름아. 아빠가, 대신 잡으면 안 돼?" },
              ],
              found: "문틀의 손자국 — 3년 동안 같은 자리.",
            },
          ],
          gate: {
            clues: ["wall", "tape"],
            nudge: [
              { who: "taeo", text: "벽의 숫자부터. 04:00:00이 아니야." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "tape",
            title: "05:00 상자의 테이프",
            sub: "THE MISFILED TAPE",
            icon: "◉",
            lead: "05:00 상자의 테이프 10개를 눌러 시각을 확인하세요. 상자 라벨과 다른 테이프가 하나 섞여 있습니다. 그 테이프가 04:00의 기록입니다. 04:00과 05:00의 실제 도수, 04:00의 상대도수(1,095일 기준, 소수 셋째 자리)를 구하세요.",
            total: 1095,
            rows: [
              { label: "00:00–00:59", freq: 120, rel: "0.110" },
              { label: "01:00–01:59", freq: 240, rel: "0.219" },
              { label: "02:00–02:59", freq: 300, rel: "0.274" },
              { label: "03:00–03:59", freq: 250, rel: "0.228" },
              { label: "04:00–04:59", freq: 0, rel: "0.000", suspect: true },
              { label: "05:00–05:59", freq: 185, rel: "0.169", box: true },
            ],
            boxLabel: "05:00 상자 · 대표 테이프 10개",
            tapes: [
              { no: 1, stamp: "05:02:14" }, { no: 2, stamp: "05:11:08" }, { no: 3, stamp: "05:19:40" },
              { no: 4, stamp: "05:27:03" }, { no: 5, stamp: "05:33:51" }, { no: 6, stamp: "05:41:22" },
              { no: 7, stamp: "04:00:01", odd: true }, { no: 8, stamp: "05:48:09" }, { no: 9, stamp: "05:52:37" },
              { no: 10, stamp: "05:58:55" },
            ],
            fields: [
              { key: "c4", label: "04:00 계급의 실제 도수", answer: 1, width: 3, traps: {
                0: { who: "harin", text: "기록이 없는 것과, 일이 없는 것은 달라요. …제가 3년 동안 믿었던 거예요." },
                185: { who: "taeo", text: "185는 상자에 든 개수야. 그중 하나는 04:00 거야." },
              } },
              { key: "c5", label: "05:00 계급의 실제 도수", answer: 184, width: 3, traps: {
                185: { who: "taeo", text: "하나는 04:00 거야. 상자 라벨은 상자의 것이지, 테이프의 것이 아니야." },
                1: { who: "soyul", text: "1은 04:00의 도수야. 05:00 상자에서 하나를 빼야 해." },
              } },
              { key: "rel4", label: "04:00의 상대도수 (소수 셋째 자리)", answer: 0.001, width: 5, decimal: true, ph: "예: 0.001", traps: {
                0: { who: "harin", text: "0이라고 적는 순간, 그 1분이 사라져요." },
                0.01: { who: "soyul", text: "1÷1,095는 0.01보다 작아. 소수 셋째 자리에서 반올림해 봐." },
                0.1: { who: "soyul", text: "0.1은 1/10이야. 전체가 1,095명이면 훨씬 작아져." },
              } },
            ],
            wrong: { who: "taeo", text: "상자의 라벨과 테이프의 시각은 달라. 하나씩 확인해." },
            solveLines: [
              { who: "taeo", text: "찾았어. 7번. 04:00:01." },
              { who: "harin", text: "…그 테이프, 제 상자에 있었어요. 제가, 05:00로 적었어요." },
              { who: "yeoreum", text: "그날, 문이 닫히기 전에 녹음했어. …들려줄게." },
              { who: "narr", text: "(테이프가 돌아간다. 3년 전, 여름의 목소리.)" },
              { who: "yeoreum", tag: "테이프 속 목소리", text: "문이, 나를 잡았어. 내가 잡은 게 아니야. …아빠, 문은 열지 마." },
              { who: "narr", text: "(재우가 문틀을 짚는다. 손이 떨린다.)" },
            ],
            explanation: `
              <h4>1,095분의 1</h4>
              <p>표의 04:00 칸은 0으로 적혀 있지만, 05:00 상자 안의 테이프 하나에는 <b>04:00:01</b>이 찍혀 있었습니다.
              상자 라벨은 보관한 사람의 것이고, 테이프에 찍힌 시각이 그 기록의 것입니다.</p>
              <p>따라서 실제 도수는 04:00 = <b>1</b>, 05:00 = <b>184</b>.
              합은 120+240+300+250+1+184 = <b>1,095</b>로 그대로입니다.</p>
              <p>상대도수는 1 ÷ 1,095 ≈ <b>0.001</b>. 0이라고 적으면 그 1분이 사라집니다.</p>
              <p class="answer-line">정답 — 04:00 1 · 05:00 184 · 04:00의 상대도수 0.001</p>`,
          },
          hints: [
            "04:00 칸이 0인데, 방바닥에 04:00:01 테이프가 하나 있어요. 그 테이프는 어느 상자에 들어 있었을까요?",
            "05:00 상자의 테이프 10개를 하나씩 눌러 보세요. 7번 테이프의 시각이 다릅니다. 04:00의 실제 도수는 1, 05:00은 185−1=184예요.",
            "04:00=1, 05:00=184. 합은 그대로 1,095. 상대도수는 1÷1,095≈0.001이에요.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── S2-R2 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "뒤집힌 기록고", nameEn: "THE REVERSED ARCHIVE",
          topic: "상대도수의 합 · 비율 비교 · 계급 경계", clock: "03:50", bg: "./assets/img/room-archive.jpg",
          enter: [
            { who: "narr", text: "(기록고가 거꾸로 매달려 있다. 상자들이 천장에 붙어 있고, 장부는 바닥에서 위로 펼쳐진다.)" },
            { who: "harin", text: "여긴, 기록의 이면이에요. 겉장은 맞았는데, 안쪽은 한 번도 검산하지 않았죠." },
            { who: "soyul", text: "이번엔 세 가지야. 합, 비교, 경계." },
            { who: "chaewon", text: "값을 매길 수 없으면, 매기지 않으면 돼. …대신, 비율로 말하지." },
            { who: "taeo", text: "경계의 수는 위쪽으로. …시간은 늘 앞으로 가." },
          ],
          hotspots: [
            {
              id: "ledger2", x: 63, y: 76, label: "거꾸로 된 장부", icon: "✎",
              lines: [
                { who: "narr", text: "1,095일 장부. 04:00 칸에 1이, 05:00 칸에 184가 적혀 있다." },
                { who: "narr", text: "상대도수 여섯 개: 0.110, 0.219, 0.274, 0.228, 0.001, 0.168." },
                { who: "soyul", text: "다 더하면 1.000. …이번엔 맞아." },
              ],
              found: "수정된 장부 — 상대도수의 합 1.000.",
            },
            {
              id: "compare", x: 30, y: 42, label: "두 학교의 기록", icon: "▥",
              lines: [
                { who: "narr", text: "벽에 두 장부가 나란히 붙어 있다. 별관 1,095일 중 300일, 본관 800일 중 260일." },
                { who: "chaewon", text: "어느 쪽이 더 자주 이상이 생겼을까? …숫자만 보면, 별관이 커 보이지." },
              ],
              found: "별관 300/1,095 · 본관 260/800.",
            },
            {
              id: "boundary", x: 74, y: 42, label: "계급의 벽", icon: "▥",
              lines: [
                { who: "narr", text: "계급의 벽. 0~10, 10~20, 20~30… 경계마다 금이 그어져 있다." },
                { who: "narr", text: "10초 기록 하나가 경계 위에 놓여 있다. 어디로 굴러갈까." },
                { who: "taeo", text: "경계의 수는 위쪽 계급에 들어가. …10은, 10 이상 20 미만." },
              ],
              found: "10초는 경계 위 — 위쪽 계급에 들어간다.",
            },
            {
              id: "mirror2", x: 88, y: 24, label: "거울 조각", icon: "◈",
              lines: [
                { who: "narr", text: "벽에 박힌 거울 조각. 안쪽에 하린의 얼굴이 비친다. 처음 보는 표정." },
                { who: "harin", text: "…제가, 3년 동안 숫자를 잘못 읽고 있었어요." },
              ],
              found: "거울 속 하린 — 3년 동안의 오독.",
            },
          ],
          gate: {
            clues: ["ledger2", "compare", "boundary"],
            nudge: [
              { who: "soyul", text: "장부, 두 학교의 기록, 계급의 벽. 셋 다 봐야 해." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "multi",
            title: "이면의 검산",
            sub: "AUDIT THE REVERSE",
            icon: "▥",
            lead: "세 가지를 차례로 검산하세요. 하나를 맞히면 다음 검산이 열립니다.",
            steps: [
              {
                type: "fields",
                lead: "수정된 장부의 상대도수를 모두 더하면?",
                fields: [
                  { key: "sum", label: "상대도수의 합", answer: 1, width: 3, decimal: true, ph: "예: 1", traps: {
                    100: { who: "soyul", text: "상대도수는 비율이야. 다 더하면 1. 100을 곱해야 백분율." },
                    1095: { who: "soyul", text: "1,095는 도수의 합이야. 상대도수의 합은 1이야." },
                    6: { who: "soyul", text: "6은 칸의 수야. 값이 아니라, 비율을 더해야 해." },
                    "1.001": { who: "minjun", text: "표에 적힌 0.110, 0.219 같은 값은 소수 셋째 자리로 반올림한 것입니다. 반올림하기 전 값으로 더하면 정확히 1입니다." },
                  } },
                ],
              },
              {
                type: "choice",
                lead: "전체가 다르면, 도수를 그대로 비교할 수 없습니다. 어느 쪽이 더 자주 이상이 생겼을까?",
                table: [
                  { label: "별관", freq: 300, total: 1095 },
                  { label: "본관", freq: 260, total: 800 },
                ],
                prompt: "이상이 생긴 비율이 더 높은 쪽은?",
                options: [
                  { text: "별관 (1,095일 중 300일)", who: "chaewon", feedback: "300이 260보다 크지. 그런데 전체도 커. 300/1,095는 0.274, 260/800은 0.325야." },
                  { text: "본관 (800일 중 260일)", ok: true },
                  { text: "같다", who: "chaewon", feedback: "1,095와 800이 달라. 비율로 바꿔서 다시 봐." },
                ],
              },
              {
                type: "histogram-choice",
                lead: "0초 이상 10초 미만, 10초 이상 20초 미만으로 나눌 때, 10초는 어느 계급에 들어갈까?",
                classes: [
                  { label: "0초 이상 10초 미만", short: "0~10" },
                  { label: "10초 이상 20초 미만", short: "10~20" },
                  { label: "20초 이상 30초 미만", short: "20~30" },
                ],
                prompt: "10초가 들어가는 계급은?",
                options: [
                  { text: "0초 이상 10초 미만", who: "taeo", feedback: "0 이상 10 '미만'이야. 10은 그 안에 안 들어가." },
                  { text: "10초 이상 20초 미만", ok: true },
                  { text: "둘 다에 넣는다", who: "taeo", feedback: "그러면 10초 기록을 두 번 세게 돼. 경계의 수는 위쪽 계급에만." },
                ],
              },
            ],
            wrong: { who: "soyul", text: "천천히. 합은 1, 비교는 비율, 경계는 위쪽." },
            solveLines: [
              { who: "soyul", text: "합 1. 본관이 더 높아. 0.325. 그리고 10은 위쪽 계급." },
              { who: "chaewon", text: "좋아. 이제 숫자가 아니라 비율로 말할 수 있겠네." },
              { who: "taeo", text: "경계가 맞았어. …문이 열려." },
              { who: "narr", text: "(거꾸로 매달린 기록고가 바로 선다. 천장에서 상자 하나가 떨어진다. 04:00 상자다. 안에는 테이프 한 개.)" },
            ],
            explanation: `
              <h4>비율로 비교하기</h4>
              <p>상대도수는 전체에 대한 비율이므로, 모든 계급의 상대도수를 더하면 항상 <b>1</b>입니다.
              100을 곱한 값이 백분율(%)입니다.</p>
              <p>전체가 다르면 도수를 그대로 비교할 수 없습니다. 별관 300/1,095 ≈ 0.274, 본관 260/800 = 0.325 →
              <b>본관</b>이 더 높습니다. 300이 260보다 크다는 것만으로는 알 수 없습니다.</p>
              <p>계급의 경계가 되는 값은 <b>위쪽 계급</b>에 들어갑니다. 10은 ‘10 이상 20 미만’에 속하고,
              ‘0 이상 10 미만’에는 들어가지 않습니다. 그래야 한 값이 두 번 세어지지 않습니다.</p>
              <p class="answer-line">정답 — 상대도수의 합 1 · 본관 · 10 이상 20 미만</p>`,
          },
          hints: [
            "상대도수는 비율이에요. 여섯 칸을 다 더하면 1이 되어야 해요. 100은 백분율이에요.",
            "전체가 다르면 도수 대신 비율을 봐요. 300÷1,095≈0.274, 260÷800=0.325예요.",
            "합은 1, 더 높은 쪽은 본관(0.325), 10초는 '10 이상 20 미만'에 들어가요.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── S2-R3 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "평균의 방 · 이면", nameEn: "THE ROOM OF MEANS · REVERSE",
          topic: "평균의 민감함 · 중앙값의 강건함", clock: "03:40", bg: "./assets/img/room-mean.jpg",
          enter: [
            { who: "narr", text: "(같은 방. 그런데 세 문이 모두 반대쪽을 향해 서 있다. 놋쇠판의 숫자가 바뀌었다.)" },
            { who: "narr", text: "기록된 이상 지속 시간 10개: 12, 12, 15, 18, 20, 22, 25, 30, 33, 40." },
            { who: "soyul", text: "같은 자료인데, 세 값이 서로 다른 말을 해. …어느 하나도 거짓은 아니야." },
            { who: "yeoreum", text: "이거, 적어도 돼? …내 이야기도, 이렇게 세 가지로 있을 수 있겠네." },
          ],
          hotspots: [
            {
              id: "data3", x: 50, y: 84, label: "지속 시간 기록", icon: "▤",
              lines: [
                { who: "narr", text: "두루마리에 10개의 수가 적혀 있다. 12, 12, 15, 18, 20, 22, 25, 30, 33, 40." },
                { who: "narr", text: "맨 끝의 40에만 붉은 동그라미가 있다." },
                { who: "soyul", text: "이 하나가, 평균을 끌어올려." },
              ],
              found: "10개의 지속 시간. 마지막 40에 붉은 동그라미.",
            },
            {
              id: "three3", x: 50, y: 56, label: "세 개의 계기", icon: "◉",
              lines: [
                { who: "narr", text: "세 계기의 바늘이 서로 다른 곳을 가리킨다. 22.7, 21, 12." },
                { who: "chaewon", text: "셋 다 맞아. …무엇을 말하고 싶은지가 달라." },
              ],
              found: "세 계기 — 22.7 · 21 · 12.",
            },
            {
              id: "left3", x: 20, y: 40, label: "평균의 문", icon: "◐",
              lines: [
                { who: "narr", text: "평균의 문. 놋쇠판에 '전부 더하고, 개수로 나눈다'고 새겨져 있다." },
                { who: "soyul", text: "40 하나가 들어오면, 평균은 20.8에서 22.7로 1.9초 올라가. …중앙값은 20에서 21로, 1초밖에 안 움직여." },
              ],
              found: "평균은 극단값에 민감하다.",
            },
            {
              id: "right3", x: 81, y: 40, label: "최빈값의 문", icon: "◒",
              lines: [
                { who: "narr", text: "최빈값의 문. 12가 두 번 나온다는 표시가 있다." },
                { who: "minjun", text: "가장 자주 불린 이름은, 가장 큰 이름과 다릅니다." },
              ],
              found: "최빈값 12 — 두 번 나온 값.",
            },
          ],
          gate: {
            clues: ["data3", "left3", "right3"],
            nudge: [
              { who: "chaewon", text: "두루마리의 숫자부터. 그리고 세 문의 놋쇠판." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "doors",
            title: "세 가지 진실",
            sub: "THREE TRUTHS",
            icon: "◑",
            lead: "같은 자료에서 평균·중앙값·최빈값을 모두 구하세요. 그다음, 왜 평균이 중앙값보다 큰지 고르세요.",
            dataNote: "12, 12, 15, 18, 20, 22, 25, 30, 33, 40 (10개)",
            doors: [
              { key: "mean", name: "평균", tone: "amber", question: "10개의 평균 (소수 첫째 자리)", answer: 22.7, width: 4, decimal: true, ph: "예: 22.7", traps: {
                21: { who: "chaewon", text: "21은 중앙값이야. 평균은 전부 더해서 개수로 나눠." },
                22: { who: "soyul", text: "227÷10이야. 소수 첫째 자리까지 와." },
                23: { who: "soyul", text: "227÷10=22.7. 반올림하지 말고 그대로 적어." },
                227: { who: "soyul", text: "227은 전부 더한 값이야. 개수 10으로 나눠야 해." },
              } },
              { key: "median", name: "중앙값", tone: "teal", question: "10개의 중앙값", answer: 21, width: 4, traps: {
                22.7: { who: "chaewon", text: "22.7은 평균이야. 중앙값은 크기 순서의 가운데, 5번째와 6번째의 평균." },
                20: { who: "chaewon", text: "5번째는 20, 6번째는 22야. 두 수의 한가운데를 봐." },
                22: { who: "chaewon", text: "가운데 두 개는 20과 22야. 그 둘을 반으로 나눠. …전체를 나누는 게 아니고." },
              } },
              { key: "mode", name: "최빈값", tone: "rust", question: "10개의 최빈값", answer: 12, width: 3, traps: {
                40: { who: "minjun", text: "가장 큰 게 아니라, 가장 많이 불린 이름입니다." },
                10: { who: "minjun", text: "10은 개수입니다. 가장 자주 나온 값을 세십시오." },
                33: { who: "minjun", text: "33은 한 번뿐입니다. 두 번 나온 값을 찾으십시오." },
              } },
            ],
            followUp: {
              prompt: "평균(22.7)이 중앙값(21)보다 큰 이유는?",
              options: [
                { text: "큰 값 40의 영향", ok: true },
                { text: "자료가 10개라서", who: "soyul", feedback: "개수 때문이 아니야. 40 하나가 평균을 끌어올린 거야." },
                { text: "중앙값을 잘못 계산해서", who: "chaewon", feedback: "중앙값은 맞아. 20과 22의 한가운데, 21. 평균이 극단값에 민감한 거야." },
                { text: "최빈값이 12라서", who: "minjun", feedback: "최빈값은 평균을 끌어올리지 않습니다. 큰 값 40을 보십시오." },
              ],
            },
            wrong: { who: "soyul", text: "…잠깐. 세 값을 각각 따로 세. 섞으면 안 돼." },
            solveLines: [
              { who: "soyul", text: "평균 22.7, 중앙값 21, 최빈값 12. …셋 다 맞아." },
              { who: "soyul", text: "평균은 전체를 말하고, 중앙값은 가운데 사람을 말해. …둘 다 필요해." },
              { who: "yeoreum", text: "…그거, 적어도 돼?" },
              { who: "harin", text: "응. 네 이야기도, 세 가지로 적을 수 있어." },
              { who: "narr", text: "(세 문이 동시에 열린다. 안쪽은 모두 같은 복도로 이어진다. 거울이 있는 복도.)" },
            ],
            explanation: `
              <h4>같은 자료, 세 가지 진실</h4>
              <p>12, 12, 15, 18, 20, 22, 25, 30, 33, 40 (10개)</p>
              <p>평균 = 227 ÷ 10 = <b>22.7</b>. 중앙값 = (20+22) ÷ 2 = <b>21</b>. 최빈값 = <b>12</b>.</p>
              <p>평균이 중앙값보다 큰 이유는 큰 값 <b>40</b>이 평균을 끌어올리기 때문입니다. 평균은 극단값에
              민감하고, 중앙값은 가운데 사람을 지키므로 극단값에 흔들리지 않습니다. 어느 하나가 정답은 아닙니다.</p>
              <p class="answer-line">정답 — 평균 22.7 · 중앙값 21 · 최빈값 12 · 이유: 큰 값 40의 영향</p>`,
          },
          hints: [
            "평균은 10개를 전부 더해 10으로 나눠요. 합은 227이에요.",
            "10개면 5번째와 6번째가 가운데예요. 20과 22의 평균이 중앙값. 최빈값은 두 번 나온 12예요.",
            "평균 22.7, 중앙값 21, 최빈값 12. 평균이 큰 이유는 끝의 40이 평균을 끌어올리기 때문이에요.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── S2-R4 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "왜곡의 거울 · 이면", nameEn: "THE MIRROR · REVERSE",
          topic: "축의 시작 · 진엔딩", clock: "04:00", bg: "./assets/img/room-mirror.jpg",
          enter: [
            { who: "narr", text: "(거울 앞. 이번에는 거울이 두 겹이다. 바깥 거울은 축이 1에서 시작하고, 안쪽 거울은 0에서 시작한다.)" },
            { who: "dogyeong", text: "0과 0에 가까운 수는 달라. 축의 시작은 0이어야 해." },
            { who: "harin", text: "그리고, 마지막 문이에요. …이번엔, 제가 아니라 여름이가 씁니다." },
            { who: "yeoreum", text: "내 이름으로, 내가 쓸게." },
          ],
          hotspots: [
            {
              id: "mirror4", x: 62, y: 45, label: "두 겹의 거울", icon: "▣",
              lines: [
                { who: "narr", text: "바깥 거울의 축은 1, 안쪽 거울의 축은 0. 같은 막대가 다르게 보인다." },
                { who: "dogyeong", text: "1은 0이 아니야. 작은 차이가 아직 과장돼." },
              ],
              found: "바깥 거울 축 1 · 안쪽 거울 축 0.",
            },
            {
              id: "diary4", x: 40, y: 84, label: "여름의 일기", icon: "▤",
              lines: [
                { who: "narr", text: "바닥에 여름의 일기가 펼쳐져 있다. 마지막 장은 비어 있다." },
                { who: "yeoreum", text: "여기, 내가 마지막 줄을 쓸 거야. …내 손으로." },
              ],
              found: "여름의 일기 — 마지막 장이 비어 있다.",
            },
            {
              id: "jaeu4", x: 84, y: 60, label: "열쇠 꾸러미", icon: "✦",
              lines: [
                { who: "narr", text: "재우의 손에 열쇠 꾸러미가 들려 있다. 이번에는, 내려놓지 않았다." },
                { who: "jaeu", text: "…여름아. 아빠가, 대신 잡으면 안 돼?" },
                { who: "yeoreum", text: "아빠는, 손이 하나 더 있잖아. 그걸로, 다른 문을 잡아 줘." },
              ],
              found: "재우의 열쇠 꾸러미 — 아직 손에.",
            },
            {
              id: "book4", x: 49, y: 72, label: "책", icon: "▤",
              lines: [
                { who: "narr", text: "문턱의 책. 첫 페이지는 백지, 마지막 장은 여름의 글씨로 반쯤 차 있다." },
                { who: "harin", text: "이번엔, 여름이의 일기를 넣어요. …그러면, 첫 페이지가 다음 사람의 것이 돼요." },
              ],
              found: "책의 첫 페이지 — 다음 사람의 빈 페이지.",
            },
          ],
          gate: {
            clues: ["mirror4", "book4"],
            nudge: [
              { who: "dogyeong", text: "거울 두 겹이야. 바깥 거울의 축부터 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "axis",
            title: "0과 0에 가까운 수",
            sub: "ZERO, EXACTLY",
            icon: "◈",
            lead: "세로축을 정확히 0에 두세요. 1이나 2는 0이 아닙니다.",
            bars: [
              { label: "02:00", value: 300 },
              { label: "03:00", value: 250 },
            ],
            axisLabel: "이상 발생 도수 (일)",
            start: 240,
            target: 0,
            step: 1,
            max: 240,
            nearTrap: 2,
            wrong: { who: "dogyeong", text: "0과 0에 가까운 수는 달라. 축의 시작은 0이어야 해." },
            after: {
              prompt: "거울이 완전히 깨졌다. 이제, 책의 마지막 줄을 고르세요.",
              type: "final-line",
              lineOptions: [
                { text: "“그래서, 우리는 문을 열어 두었다.”", who: "yeoreum", feedback: "문을 열어 두면, 일곱 세계가 겹쳐. …내가 3년 동안 막고 있던 거야." },
                { text: "“기록이 없으면, 일도 없었다.”", who: "harin", feedback: "그건, 제가 3년 동안 믿었던 문장이에요. …이제는 아니에요." },
                { text: "“기록되지 않은 1분도, 있었다.”", ok: true },
                { text: "“상대도수의 합은 100이다.”", who: "soyul", feedback: "합은 1이야. 100은 백분율." },
              ],
            },
            solveLines: [
              { who: "dogyeong", text: "0. …정확해. 이제 원래 차이가 보여." },
              { who: "narr", text: "(거울이 산산조각 난다. 조각마다 새벽빛이 반사된다.)" },
              { who: "yeoreum", text: "이제, 내가 적을게." },
              { who: "narr", text: "(여름이 일기를 펼쳐 책 사이에 끼운다. 책의 첫 페이지가, 다음 사람의 빈 페이지로 넘어간다.)" },
            ],
            explanation: `
              <h4>축의 시작은 0</h4>
              <p>세로축을 1이나 2에서 시작하면 ‘0에 가까운 수’일 뿐 0이 아닙니다. 축을 위로 올리는 만큼 두 막대의 차이는 실제보다 크게 부풀려지므로, 막대그래프의 세로축은 <b>0</b>에서 시작해야 합니다.</p>
              <p>문을 닫는 것과 기록을 남기는 것은 다릅니다. 기록되지 않은 1분도 있었다는 사실을 적는 순간,
              문은 붙잡을 이유를 잃습니다.</p>
              <p class="answer-line">정답 — 축 0 · “기록되지 않은 1분도, 있었다.” · 기록자 한여름</p>`,
          },
          hints: [
            "축을 1에 두면 0이 아니에요. 0이 아닌 곳에서 시작한 축은 차이를 실제보다 크게 보이게 해요. 슬라이더를 정확히 0까지 내려 보세요.",
            "거울이 깨진 뒤에는 마지막 줄을 골라요. '없었다'가 아니라 '있었다'를 적는 문장이에요.",
            "축 0, 마지막 줄은 “기록되지 않은 1분도, 있었다.”, 기록자는 한여름이에요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "기록되지 않은 1분",
        bg: "./assets/img/room-door.jpg",
        letterTitle: "여름이 쓴 마지막 줄",
        letter: [
          "기록되지 않은 1분도, 있었다.",
          "",
          "— 한여름",
          "",
          "문은 나를 붙잡고 있었다.",
          "내가 문을 붙잡은 게 아니었다.",
          "3년 동안 내가 쓴 이야기가 문을 붙잡고 있었고,",
          "문은 나를 놓아주지 않았다.",
          "",
          "이제는, 책이 붙잡고 있다.",
        ],
        note: "이면 — 04:00 계급은 0이 아니라 1,095 중 1이었다. 문이 여름을 붙잡은 것이지, 여름이 문을 붙잡은 게 아니었다. 여름의 일기를 책에 넣자, 문은 붙잡을 이유를 잃고 사라졌다. 책의 첫 페이지는 다음 학년의 빈 페이지로 남았다. 3년 전 04:00:01에 빠진 1초가, 그 1분을 채우고 시계를 제자리에 돌려놓았다.",
        outro: "새벽 4시, 학교의 시계가 3년 만에 제 시간을 가리켰다. 여덟 개의 책등 위로, 해가 떴다.",
      },
      recap: [
        { title: "기록 오류", body: "상자 라벨이 아니라 테이프의 시각을 믿어야 한다. 04:00은 1,095 중 1." },
        { title: "상대도수의 합", body: "모든 상대도수를 더하면 1. 100은 백분율. 전체가 다르면 도수 대신 비율." },
        { title: "계급 경계", body: "경계값은 위쪽 계급에. 10은 10 이상 20 미만. 두 번 세지 않는다." },
        { title: "극단값", body: "평균은 40 하나에 끌려간다. 중앙값은 흔들리지 않는다. 세 값은 다른 진실." },
        { title: "축", body: "세로축은 정확히 0에서. 1은 0이 아니다." },
      ],
    },
  },
};

if (typeof window !== "undefined") window.GAME = GAME;
