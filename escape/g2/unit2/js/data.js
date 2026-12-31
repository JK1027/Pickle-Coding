/* ==========================================================================
   data.js — 빈 페이지 · EP02 「이름을 세는 법」 (Ⅱ. 식의 계산)
   스토리 · 방 · 단서 · 퍼즐 · 해설 · 두 엔딩
   2027-01-01 리부트 정본: docs/story-reboot-canon.md
   · 2025년 12월 방과 후 16:30~17:30, 별관 3층 보존서고 낭독대 · 봉서 2장 「이름을 세는 법」
   · 봉서의 한 시간 60:00 → 0:00 마감 종 · 2단계는 '재검토 페이지'(기록 속 시각 23:05부터 다시 읽기)
   · 수학 퍼즐 · 정답(h:) · 방/핫스팟 ID · SAVE_KEY · 2단계 구조 · 엔딩 제목은 보존
   ========================================================================== */

const GAME = {
  meta: {
    title: "빈 페이지",
    season: "시즌 2",
    ep: "EP02",
    unit: "Ⅱ. 식의 계산",
    chapter: "2장 「이름을 세는 법」",
    /* 일반 엔딩에서 보여 주는 2단계 입장 암호 (인코딩) */
    passwordEnc: "UzItRE9PUjItMQ==",
    saveKey: "blankPage.ep02.v1",
  },

  intro: {
    beats: [
      { kicker: "2025년 12월 · 방과 후 16:30 · 새벽중학교 별관 3층 보존서고", line: "낭독대 위, 봉서의 2장이 반쯤 백지가 되어 있었다." },
      { kicker: "16:31 · 낭독대", line: "한소율, 중2. 지난해 여덟 문을 닫은 뒤, 이 책을 읽는 사람이 되었다." },
      { kicker: "16:32 · 둘째 장 「이름을 세는 법」", line: "책은 읽는 사람이 있는 동안에만 글자다. 끝까지 읽으면, 지워진 줄이 다시 적힌다." },
      { kicker: "기록 시각 21:05 · 이름의 서고 2층", line: "1장이 남긴 색인 번호 12-4. 서고 2층, 네 번째 서랍이다." },
      { kicker: "기록 시각 21:25 · 2층 색인실", line: "색인 카드가 같은 이름을 두 번 부른다. 한결, 열다섯. 방과 후 색인 봉사 도우미." },
      { kicker: "17:30 · 마감 종", line: "2장이 백지가 되기 전에, 한결의 이름을 한 번만 남겨야 한다." },
    ],
  },

  characters: {
    minjun: {
      name: "정민준", role: "서고 부관 · 20",
      img: "./assets/characters/minjun.jpg",
      bust: "./assets/characters/minjun-bust.png",
      bustScale: 1,
    },
    hangyeol: {
      name: "한결", role: "15 · 색인 봉사",
      img: "./assets/characters/hangyeol.jpg",
      bust: "./assets/characters/hangyeol-bust.png",
      bustScale: 1,
    },
    harin: {
      name: "하린", role: "18 · 책을 쓴 사람",
      img: "./assets/characters/harin.jpg",
      bust: "./assets/characters/harin-bust.png",
      bustScale: 1, bustFade: true,
    },
    yeoreum: {
      name: "여름", role: "마지막 문장을 쓰는 사람",
      img: "./assets/characters/yeoreum.jpg",
      bust: "./assets/characters/yeoreum-bust.png",
      bustScale: 1, bustFade: true,
    },
    soyul: {
      name: "한소율", role: "중2 · 읽는 사람",
      img: "../unit3/assets/characters/soyul.jpg",
      bust: "../unit3/assets/characters/soyul-bust.png",
      bustScale: 0.94, bustFade: true,
    },
  },

  stages: {
    1: {
      name: "1단계 · 이름을 세는 법",
      start: { name: "2층 계단", topic: "지수 · 이름이 겹치는 규칙" },
      rooms: [
        /* ─────────────────────────── ROOM 01 ─────────────────────────── */
        {
          id: "stair", no: "01", name: "2층 계단", topic: "지수 표기 · 이름이 겹치는 규칙",
          clock: "21:05",
          bg: "./assets/img/room-stair.jpg",
          enter: [
            { who: "narr", text: "(2025년 12월, 방과 후 네 시 반. 새벽중학교 별관 3층 보존서고. 소율은 낭독대에서 봉서의 2장을 폈다.)" },
            { who: "narr", text: "(1장의 마지막 줄이 닫히자 책장이 한 장 넘어갔다. 2장의 제목은 「이름을 세는 법」. 1장이 남긴 색인 번호는 12-4였다.)" },
            { who: "narr", text: "(쪽의 마지막 문장 자리가 비어 있다. 하얀 칸이 종이에 뚫린 것처럼 보인다.)" },
            { who: "narr", text: "(소율이 첫 줄을 소리 내어 읽자, 활자들이 살아 움직인다. 눈앞에 서고 2층 계단이 펼쳐지고, 소율도 그 안에 내려선다.)" },
            { who: "soyul", text: "책은 읽는 사람이 있는 동안에만 글자다. …끝까지 읽으면, 지워진 줄이 다시 적힌다." },
            { who: "narr", text: "(기록 속 시각 21:05. 이름의 서고 2층으로 오르는 계단. 열한 번째 디딤돌에만 먼지가 없다.)" },
            { who: "narr", text: "(낭독대 옆 모래시계가 60:00에서 0:00으로 줄고 있다.)" },
            { who: "minjun", text: "1장이 남긴 색인 번호다. 12-4. 서고 2층, 네 번째 서랍이지." },
            { who: "hangyeol", text: "저… 여기까지 올라온 건 처음이에요. 2층은 늘 저 혼자 정리했거든요." },
            { who: "hangyeol", text: "한결이에요, 열다섯. 방과 후에 2층 색인실 정리를 도와요." },
            { who: "hangyeol", text: "민준 선생님이 지도하시고, 보호자 동의도 받았어요." },
            { who: "minjun", text: "정민준이다. 서고 부관. 한재우 선생님 지도 아래 2층 색인을 맡고 있다." },
            { who: "minjun", text: "이 문의 잠금은 2021년 봉서식 때 하린 선배와 한지훈 주무관님이 걸었다." },
            { who: "minjun", text: "한재우·최윤재 선생님도 함께 만든 잠금이다." },
            { who: "minjun", text: "기록은 그 구역의 법칙으로 잠긴다. 법칙을 읽을 줄 알면 문이 열린다. 이 서고의 법칙은 지수다." },
            { who: "hangyeol", text: "이름은 불린 만큼 겹쳐요. 한 번 부르면 한 겹, 세 번 부르면 세 겹이에요." },
            { who: "minjun", text: "마감 종까지 한 시간이다. 기록 속 시계가 0:00이 되면 모두 바깥 기록실로 밀려난다." },
            { who: "minjun", text: "문이 잠긴 채 그때가 오면, 한결의 이름은 한 겹도 남기지 못한다." },
            { who: "soyul", text: "그 전에 읽어. 이 장의 마지막 문장 자리가 비어 있어. 나는 읽는 사람이야. 끝까지 읽을게." },
            { who: "minjun", text: "방명록, 난간, 이름표. 이 방에서 확인할 단서다." },
            { who: "hangyeol", text: "다 봐 주세요. 하나라도 안 보고 지나가면 문이 안 열려요." },
            { who: "soyul", text: "같이 가자, 한결 씨. 민준 씨도." },
          ],
          gate: {
            clues: ["guestbook", "railing", "nametag"],
            nudge: [
              { who: "minjun", text: "계단을 한 번 더 둘러보자. 방명록, 난간, 이름표. 세 곳이 남았다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          hotspots: [
            {
              id: "guestbook", x: 21, y: 66, icon: "▤", label: "방명록",
              found: "방명록의 마지막 줄 — 한결의 이름과 ‘3회’. 부를 때마다 한 겹씩 겹쳐 곱한다(a³).",
              lines: [
                { who: "narr", text: "계단참 선반 위의 방명록. 마지막 줄에는 오늘 날짜와 한결의 이름, 그리고 ‘3회’." },
                { who: "hangyeol", text: "제 이름이 오늘 세 번 불렸어요. 그래서 세 번이라고 적어 두었어요." },
                { who: "minjun", text: "그 셋은 더한 게 아니다. 불릴 때마다 이름이 한 겹씩 포개지는 거다." },
                { who: "minjun", text: "세 번 불렸으면 a를 세 번 곱한 a³이지, 3a가 아니다." },
                { who: "soyul", text: "부른 횟수가 지수가 되는 거구나. …방명록에 그 규칙이 적혀 있어." },
              ],
            },
            {
              id: "railing", x: 66, y: 74, icon: "✎", label: "난간",
              found: "난간에 새긴 a²",
              lines: [
                { who: "narr", text: "난간에 칼로 새긴 글자. a·a. 그 아래에 작게 a²." },
                { who: "minjun", text: "같은 이름을 두 번 곱한 걸, 지수를 붙여 a²처럼 줄여 적는다." },
              ],
            },
            {
              id: "nametag", x: 49, y: 47, icon: "◈", label: "이름표",
              found: "두 번 적힌 이름표",
              lines: [
                { who: "narr", text: "한결의 이름표에는 ‘한결’이 두 번 적혀 있다. 잉크로 한 번, 연필로 한 번." },
                { who: "hangyeol", text: "잉크는 1년 전에 찍힌 거예요. 연필 쪽은… 제 글씨가 아니에요." },
                { who: "soyul", text: "같은 이름이 두 번 적혀 있어. …글씨가 서로 다른데." },
                { who: "minjun", text: "두 번 적힌 이름은 두 사람 몫으로 친다. 한 사람 몫만 남겨야 한다." },
              ],
            },
            {
              id: "landing", x: 84, y: 40, icon: "▯", label: "2층 문",
              found: "",
              lines: [
                { who: "narr", text: "2층 문. 문틀에 종이 테이프가 붙어 있다. 문은 방명록과 난간, 이름표의 규칙을 이해해야 열린다." },
              ],
            },
          ],
          puzzle: {
            type: "fields", title: "2층 문 · 첫 자물쇠", sub: "DOOR LOCK · 1/5", icon: "▣",
            lead: "난간의 a·a와 방명록의 ‘3회’는 같은 규칙을 가리킨다 — 부를 때마다 이름이 한 겹씩 겹쳐 곱해진다. 문을 열지 못하면 2장은 오늘 백지가 되고, 한결의 이름은 한 번도 남기지 못한 채 지워진다.",
            fields: [
              {
                key: "e1", label: "a² 은 a를 몇 번 곱한 것인지 (곱한 횟수)", ans: "h:370cabd5",
                format: "숫자만", width: 3,
                traps: { "h:360caa42": { who: "hangyeol", text: "세 번 곱한 이름은 a³이에요. 지수는 그 이름을 몇 번 겹쳐 놓았는지 적어 둔 숫자예요." } },
              },
            ],
            wrong: { who: "minjun", text: "지수는 더한 횟수가 아니다. 곱한 횟수지." },
            solveLines: [
              { who: "narr", text: "(자물쇠가 작게 울리고 문이 열린다. 계단 위쪽에서 종이 냄새가 내려온다.)" },
              { who: "soyul", text: "열렸어. 이름이 겹치는 규칙… 이게 이 서고의 법칙이구나." },
            ],
            explanation:
              "<p><b>a² = a × a</b> 입니다. 지수 2는 a를 두 번 곱했다는 뜻입니다.</p>" +
              "<p>방명록의 ‘3회’도 같은 이름을 세 번 겹쳐 부른 것입니다. 한 겹에 a가 하나씩이므로 a×a×a = a³입니다. 세 번 더한 3a와는 다릅니다. 같은 이름을 여러 번 곱해 부를 때는 지수로 한 번에 적습니다.</p>" +
              "<p class='ans'>정답 · 2</p>",
          },
          hints: [
            "지수는 그 이름을 몇 번 곱했는지를 적은 숫자입니다.",
            "a² = a × a. 곱하기 기호로 풀어 쓰면 몇 개가 겹쳐 있나요?",
            "지수는 이름 오른쪽 위에 작게 적습니다. 방명록의 ‘3회’도 이름을 세 번 곱해 겹친 것이라 a³으로 적습니다. 세 번 더한 3a가 아닙니다.",
          ],
        },

        /* ─────────────────────────── ROOM 02 ─────────────────────────── */
        {
          id: "index", no: "02", name: "색인실", topic: "지수법칙 1 · 곱셈과 나눗셈",
          clock: "21:25",
          bg: "./assets/img/room-index.jpg",
          enter: [
            { who: "narr", text: "(기록 속 시각 21:25. 2층 색인실. 서랍 열두 개가 벽을 따라 이어지고, 카드가 눈앞에서 두 겹으로 갈라진다.)" },
            { who: "hangyeol", text: "카드가 스스로 이름을 불러요. a, a², 다시 a³… 같은 이름이 계속 나와요." },
            { who: "minjun", text: "부른 횟수는 더해진다. 이름을 곱했다고 횟수까지 곱해지지는 않는다." },
            { who: "minjun", text: "카드가 다 갈라지면 한결의 이름도 같이 찢겨 나간다." },
            { who: "soyul", text: "두 겹으로 갈라진 카드…. 읽는 사람이 여기서 읽어야 다시 한 겹으로 돌아와." },
            { who: "minjun", text: "네 번째 서랍이 12-4다. 순서표부터 보자." },
          ],
          gate: {
            clues: ["drawerchart", "stampmark", "memo"],
            nudge: [
              { who: "minjun", text: "서랍 순서표, 카드 여백의 도장 자국, 한결의 메모. 세 곳을 아직 안 봤다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          hotspots: [
            {
              id: "drawerchart", x: 14, y: 40, icon: "▥", label: "서랍 순서표",
              found: "서랍 순서표",
              lines: [
                { who: "narr", text: "서랍마다 지수가 적혀 있다. a², a³, a⁴… 순서는 하나씩 늘어난다." },
                { who: "minjun", text: "이름을 곱하면 지수가 늘어난다. 순서표에 그 규칙이 적혀 있다." },
                { who: "minjun", text: "네 번째 서랍, 12-4. 1장이 가리킨 자리다." },
                { who: "soyul", text: "1장의 영수증 뒷면에 있던 번호야. …여기까지 이어졌네." },
              ],
            },
            {
              id: "stampmark", x: 57, y: 72, icon: "◉", label: "카드 여백",
              found: "카드 여백의 도장 자국",
              lines: [
                { who: "narr", text: "카드 여백에 도장이 겹쳐 찍혀 있다. 같은 이름이 두 번, 그리고 세 번." },
                { who: "hangyeol", text: "제가 확인하려고 찍어 봤어요. 겹쳐 찍으면 횟수가 늘어나요." },
              ],
            },
            {
              id: "memo", x: 78, y: 56, icon: "✎", label: "연필 메모",
              found: "한결의 연필 메모",
              lines: [
                { who: "narr", text: "카드 아래에 연필로 눌러 쓴 메모. ‘부른 만큼’." },
                { who: "hangyeol", text: "이름은 불린 횟수만큼 무거워져요. 그래서 부른 만큼만 적는 거예요." },
              ],
            },
            {
              id: "window2", x: 44, y: 26, icon: "▢", label: "창문",
              found: "",
              lines: [
                { who: "narr", text: "창밖은 아직 환하다. 12월의 해가 낮게 기울어, 서고 창에 긴 그림자가 진다." },
              ],
            },
          ],
          puzzle: {
            type: "fields", title: "색인 서랍 · 세 장의 카드", sub: "INDEX LOCK · 2/5", icon: "▤",
            lead: "세 장의 카드를 정리해 서랍을 닫는다. 계수와 지수는 따로 센다. 서랍이 열린 채 마감 종이 울리면, 한결이 센 이름은 셀 수 없이 불어난다.",
            fields: [
              {
                key: "e1", label: "a² × a³ 을 a의 거듭제곱으로 나타냈을 때의 지수", ans: "h:300ca0d0",
                format: "숫자만", width: 3,
                traps: { "h:330ca589": { who: "minjun", text: "지수를 곱했다. 이름을 이어 붙이면 부른 횟수는 더해진다. 횟수끼리 어떻게 합쳐지는지 보자." } },
              },
              {
                key: "e2", label: "x⁸ ÷ x⁵ 을 x의 거듭제곱으로 나타냈을 때의 지수", ans: "h:360caa42",
                format: "숫자만", width: 3,
                traps: {
                  "h:1eeb2efd": { who: "minjun", text: "나눗셈에서 지수를 더했다. 나눌 땐 부른 횟수를 덜어 내는 거다." },
                  "h:89e388a9": { who: "minjun", text: "지수를 곱했다. 나눌 때는 지수끼리 빼야 한다." },
                },
              },
              {
                key: "c3", label: "3x × 2x 를 계산했을 때의 계수", ans: "h:330ca589",
                format: "숫자만", width: 3,
                traps: { "h:300ca0d0": { who: "hangyeol", text: "3과 2를 더한 건 아니죠? 계수는 계수끼리 곱해요." } },
              },
            ],
            wrong: { who: "minjun", text: "한 장씩. 계수는 계수끼리, 지수는 지수끼리 세면 된다." },
            solveLines: [
              { who: "narr", text: "(서랍이 순서대로 닫힌다. 카드 더미가 절반으로 줄었다.)" },
              { who: "hangyeol", text: "이름이 가벼워졌어요. 여덟 번 불린 이름이 세 번으로 줄었어요." },
              { who: "soyul", text: "서랍이 하나씩 닫혀. 이제 안쪽 문이야." },
              { who: "narr", text: "(색인실 안쪽 문이 열린다. 검붉은 잉크 냄새가 난다. 도장방이다.)" },
            ],
            explanation:
              "<p><b>① a² × a³</b> — a를 두 번 곱한 것과 세 번 곱한 것을 이어 붙입니다. 2+3=5, <b>a⁵</b>. 곱할 때 지수는 <b>더합니다</b>.</p>" +
              "<p><b>② x⁸ ÷ x⁵</b> — x를 여덟 번 곱한 것에서 다섯 번을 덜어 냅니다. <b>x³</b>. 나눌 때 지수는 <b>뺍니다</b>.</p>" +
              "<p><b>③ 3x × 2x</b> — 계수는 3×2=6, 문자는 x×x=x². <b>6x²</b>.</p>" +
              "<p class='ans'>정답 · 5 · 3 · 6</p>",
          },
          hints: [
            "같은 이름을 곱하면 부른 횟수가 늘어납니다. 횟수끼리 어떻게 합쳐질까요?",
            "a² × a³ = (a×a) × (a×a×a). a가 모두 몇 번 곱해져 있나요?",
            "서랍 순서표는 지수가 하나씩 늘어납니다. 나눗셈은 그 반대 — 덜어 냅니다. 계수는 계수끼리 따로 곱합니다.",
          ],
        },

        /* ─────────────────────────── ROOM 03 ─────────────────────────── */
        {
          id: "stamp", no: "03", name: "도장방", topic: "지수법칙 2 · 거듭제곱의 거듭제곱",
          clock: "21:50",
          bg: "./assets/img/room-stamp.jpg",
          enter: [
            { who: "narr", text: "(도장방. 이름 도장 여섯 개가 잉크판 옆에 늘어서 있다. 잉크는 검붉다.)" },
            { who: "hangyeol", text: "도장은 한 번 찍으면 한 겹이에요. 카드째 찍으면 겹이 더 늘고요." },
            { who: "minjun", text: "괄호 밖의 지수는 안쪽 지수에 곱해진다. 도장으로 직접 확인해 보자." },
            { who: "hangyeol", text: "겹이 너무 쌓이면 종이가 찢어져요. 제 이름이 든 카드도요." },
            { who: "soyul", text: "한 번 찍기와 카드째 찍기…. 어떻게 다른지 같이 읽어 보자." },
          ],
          gate: {
            clues: ["framenum", "inkscratch", "palm"],
            nudge: [
              { who: "minjun", text: "겹침틀의 숫자, 잉크판의 자국, 손바닥 도장. 아직 안 본 곳이 남았다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          hotspots: [
            {
              id: "framenum", x: 30, y: 58, icon: "№", label: "겹침틀",
              found: "겹침틀의 작은 숫자",
              lines: [
                { who: "narr", text: "도장을 겹쳐 찍는 나무틀. 옆면에 2, 3, 3… 작은 숫자가 새겨져 있다." },
                { who: "minjun", text: "안쪽 지수와 반복 횟수를 따로 적어 둔 거다." },
              ],
            },
            {
              id: "inkscratch", x: 66, y: 70, icon: "✒", label: "잉크판",
              found: "잉크판이 긁힌 횟수",
              lines: [
                { who: "narr", text: "잉크판 한쪽이 세 줄로 긁혀 있다. 같은 자리를 세 번 눌렀다는 뜻이다." },
                { who: "hangyeol", text: "제가 세 번 찍어 봤어요. 세 번 찍으면 겹이 세 배로 불어나요." },
              ],
            },
            {
              id: "palm", x: 46, y: 82, icon: "☞", label: "손바닥 자국",
              found: "손바닥 도장 자국",
              lines: [
                { who: "narr", text: "종이 귀퉁이에 손바닥 모양의 도장이 찍혀 있다. 잉크가 번져 있다." },
                { who: "hangyeol", text: "이름을 손바닥에 적어서 찍어 봤어요. 근데 지우기가 안 돼요." },
              ],
            },
            {
              id: "hanging", x: 82, y: 30, icon: "≋", label: "매달린 카드",
              found: "",
              lines: [
                { who: "narr", text: "천장에서 카드가 실에 매달려 있다. 바람이 없는데 조금씩 흔들린다." },
              ],
            },
          ],
          puzzle: {
            type: "stamp", title: "이름 도장 · 겹침틀", sub: "STAMP PRESS · 3/5", icon: "◉",
            lead: "카드째 찍으면 반복이다. 도장을 찍어 겹친 이름을 확인하고, 지수를 세자. 겹침틀을 멈추지 못하면 같은 이름이 계속 겹쳐 찍혀, 카드가 종이 뭉치가 된다.",
            stamp: {
              repeatLabel: "카드째 찍기",
              note: "카드째 찍으면 반복이다. 두 카드를 각각 세 번씩 찍어 겹을 세자.",
              cards: [
                { formula: "(a²)³", base: "a²", repeats: 3, doneText: "a² · a² · a² — 세 번 찍혔다." },
                { formula: "(2x)³", base: "2x", repeats: 3, doneText: "2x · 2x · 2x — 계수도 세 번 곱해진다." },
              ],
            },
            fields: [
              {
                key: "e1", label: "(a²)³ 을 a의 거듭제곱으로 나타냈을 때의 지수", ans: "h:330ca589",
                format: "숫자만", width: 3,
                traps: { "h:300ca0d0": { who: "minjun", text: "괄호 밖 지수를 안쪽에 더했다. 반복은 더하기가 아니라 곱하기지." } },
              },
              {
                key: "c2", label: "(2x)³ 을 계산했을 때의 계수", ans: "h:3d0cb547",
                format: "숫자만", width: 3,
                traps: {
                  "h:370cabd5": { who: "minjun", text: "2도 세 번 곱해져. 계수를 그대로 둘 수 없다." },
                  "h:330ca589": { who: "hangyeol", text: "2를 세 번 더한 거예요? 세 번 곱해야죠." },
                },
              },
            ],
            wrong: { who: "minjun", text: "안쪽 지수와 반복 횟수를 따로 세자. 계수도 같이 곱해진다." },
            solveLines: [
              { who: "narr", text: "(겹침틀이 덜컥 멈춘다. 찍힌 종이가 겹겹이 접혀 떨어진다.)" },
              { who: "hangyeol", text: "세 번 찍었더니 여섯 겹이 됐어요. 두 겹씩 세 번이니까 그렇죠." },
              { who: "soyul", text: "안쪽 지수 2에 반복 3…. 곱해서 6이구나." },
              { who: "narr", text: "(도장방 옆문이 열린다. 지우개 가루 냄새가 난다. 지우개 선반이다.)" },
            ],
            explanation:
              "<p><b>(a²)³</b> — a²를 세 번 곱합니다. a²·a²·a² = a<sup>2+2+2</sup> = <b>a⁶</b>. 괄호 밖 지수는 안쪽 지수에 <b>곱합니다</b> (2×3=6).</p>" +
              "<p><b>(2x)³</b> — 계수 2도 세 번 곱해집니다. 2×2×2=8, x는 x³. 따라서 <b>8x³</b>.</p>" +
              "<p class='ans'>정답 · 6 · 8</p>",
          },
          hints: [
            "괄호 밖의 지수는 ‘몇 번 반복하는가’를 말합니다.",
            "(a²)³ = a² × a² × a². 같은 이름을 곱하면 지수는 어떻게 되나요?",
            "겹침틀 옆의 작은 숫자는 안쪽 지수와 반복 횟수입니다. 계수도 같은 횟수만큼 함께 곱해집니다.",
          ],
        },

        /* ─────────────────────────── ROOM 04 ─────────────────────────── */
        {
          id: "eraser", no: "04", name: "지우개 선반", topic: "지수법칙 1 · 나눗셈과 a⁰",
          clock: "22:15",
          bg: "./assets/img/room-eraser.jpg",
          enter: [
            { who: "narr", text: "(지우개 선반. 선반 아래에 지운 종이 뭉치가 쌓여 있다. 아직 따뜻하다.)" },
            { who: "minjun", text: "우리가 지운 종이가 아니다. 누가 방금 지우고 나간 자리다." },
            { who: "hangyeol", text: "이름을 지우면 가벼워지는 거예요?" },
            { who: "minjun", text: "지우면 겹은 없어진다. 가벼워지는 게 아니라, 겹이 사라지는 거다." },
            { who: "minjun", text: "다 지우고 뭐가 남는지 여기서 확인하자." },
            { who: "hangyeol", text: "이름을 다 지우면… 저는 없는 사람이 되는 건가요?" },
            { who: "soyul", text: "다 지워도 뭔가 남는지, 내가 같이 읽어 볼게." },
          ],
          gate: {
            clues: ["inkgauge", "paperwad", "memozero"],
            nudge: [
              { who: "minjun", text: "남은 잉크, 지운 종이 뭉치, ‘다 지워도 0은 아니다’ 메모. 세 곳이 남았다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          hotspots: [
            {
              id: "inkgauge", x: 24, y: 44, icon: "▮", label: "잉크 단지",
              found: "남은 잉크의 양",
              lines: [
                { who: "narr", text: "잉크 단지에 눈금이 있다. 여섯 칸 중 두 칸이 비어 있다." },
                { who: "hangyeol", text: "여섯 번 찍고 두 번 지웠어요. 카드에 남은 겹은 제가 세 둘게요." },
              ],
            },
            {
              id: "paperwad", x: 62, y: 74, icon: "▨", label: "지운 종이",
              found: "지운 종이 뭉치",
              lines: [
                { who: "narr", text: "지운 종이 뭉치를 펴 보면, 지운 자리에 도장 자국이 아주 얕게 남아 있다." },
                { who: "minjun", text: "지워도 눌린 자리는 남는다. 그래서 지운 것도 셀 수 있지." },
              ],
            },
            {
              id: "memozero", x: 81, y: 52, icon: "▭", label: "벽의 메모",
              found: "‘다 지워도 0은 아니다’ 메모",
              lines: [
                { who: "narr", text: "선반에 붙은 메모. ‘다 지워도 0은 아니다. 종이가 남으니까.’" },
                { who: "hangyeol", text: "제가 쓴 거예요. 다 지우면 0이 되는 줄 알았는데, 카드는 그대로 남아 있더라고요." },
              ],
            },
          ],
          puzzle: {
            type: "eraser", title: "지수 지우개 · 남는 것", sub: "ERASER · 4/5", icon: "▭",
            lead: "겹친 도장을 지워 나눗셈을 한다. 다 지운 뒤에 무엇이 남는지 보자. 남은 것이 0인지 1인지 정하지 못하면, 이름은 지워진 채로 돌아오지 못한다.",
            eraser: {
              sheets: [
                { base: "a", count: 6, target: 2, label: "a⁶ ÷ a² — 겹 두 개를 지운다" },
                { base: "x", count: 5, target: 5, label: "x⁵ ÷ x⁵ — 겹 다섯 개를 모두 지운다" },
              ],
              note: "지운 겹만큼 이름의 횟수가 줄어든다. 다 지운 뒤에 무엇이 남는지 보자.",
              emptyText: "겹은 다 지웠다. 그래도 카드는 남아 있다.",
            },
            fields: [
              {
                key: "e1", label: "a⁶ ÷ a² 을 a의 거듭제곱으로 나타냈을 때의 지수", ans: "h:310ca263",
                format: "숫자만", width: 3,
                traps: {
                  "h:360caa42": { who: "minjun", text: "지수를 나눴다. 나눗셈에서 지수는 빼는 거다." },
                  "h:3d0cb547": { who: "minjun", text: "지우는 대신 더했다. 지우면 횟수는 줄어든다." },
                },
              },
              {
                key: "e2", label: "x⁵ ÷ x⁵ 을 계산했을 때의 값", ans: "h:340ca71c",
                format: "숫자만", width: 3,
                traps: {
                  "h:350ca8af": { who: "hangyeol", text: "다 지워도 0이 아니라 카드 한 장이 남아요. 그게 이름 하나예요." },
                  "h:300ca0d0": { who: "minjun", text: "5는 지우기 전의 횟수다. 다섯 겹을 다 지웠으니 남은 겹은 0, 카드 한 장만 남는다." },
                },
              },
            ],
            wrong: { who: "minjun", text: "지운 겹을 세고 남은 겹을 세자. 같은 걸 같은 횟수로 나누면 1이다." },
            solveLines: [
              { who: "narr", text: "(선반의 걸쇠가 풀린다. 지운 종이 뭉치가 바닥으로 흘러내린다.)" },
              { who: "hangyeol", text: "다 지워도 하나는 남네요. 제 이름도 그런 걸까요." },
              { who: "soyul", text: "다 지워도 카드 한 장은 남아. …없어진 게 아니야." },
              { who: "narr", text: "(선반 뒤로 금고 문이 드러난다. 색인 금고다.)" },
            ],
            explanation:
              "<p><b>a⁶ ÷ a²</b> — 여섯 겹에서 두 겹을 지웁니다. 6−2=4, <b>a⁴</b>. 나눗셈에서 지수는 <b>뺍니다</b>.</p>" +
              "<p><b>x⁵ ÷ x⁵</b> — 다섯 겹을 모두 지우면 겹은 0이지만, 카드 한 장은 남습니다. 같은 것을 같은 횟수로 나누면 <b>1</b>입니다. 그래서 x ≠ 0일 때 x⁰ = 1, 일반적으로 a ≠ 0일 때 a⁰ = 1입니다.</p>" +
              "<p class='ans'>정답 · 4 · 1</p>",
          },
          hints: [
            "지우개로 지운 만큼 이름의 횟수가 줄어듭니다. 나눗셈은 지수끼리 빼기입니다.",
            "a⁶ ÷ a² — 여섯 겹에서 두 겹을 지우면 몇 겹이 남나요?",
            "선반의 메모를 보세요. 다 지워도 카드는 남습니다. 남은 것이 0인지 1인지 생각해 보세요.",
          ],
        },

        /* ─────────────────────────── ROOM 05 ─────────────────────────── */
        {
          id: "vault", no: "05", name: "색인 금고", topic: "단항식과 다항식의 계산",
          clock: "22:45",
          bg: "./assets/img/room-vault.jpg",
          enter: [
            { who: "narr", text: "(색인 금고. 테두리에 괄호가 새겨져 있고, 다이얼은 네 칸이다. 문이 한 뼘 열린 채다.)" },
            { who: "hangyeol", text: "금고는 숫자만 받아요. 계수와 상수항, 이름이 아니라 숫자만요." },
            { who: "minjun", text: "괄호를 먼저 풀고, 계수는 마지막에 센다. 같은 이름이 적힌 카드 두 장도 꺼내야 한다." },
            { who: "minjun", text: "…작년에 이 서고에서 어머니 이름을 찾았다. 지운 이름도 한 장은 남더라." },
            { who: "minjun", text: "금고가 잠긴 채 남으면, 두 이름이 같은 사람인지 영영 알 수 없다." },
            { who: "soyul", text: "같은 이름 두 장…. 내가 읽어서 확인할게." },
          ],
          gate: {
            clues: ["bracket", "tone4", "hands"],
            nudge: [
              { who: "minjun", text: "금고 테두리의 괄호, 카드 뒷면의 다리 번호, 두 이름의 필체. 아직 남았다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          hotspots: [
            {
              id: "bracket", x: 33, y: 42, icon: "⟨⟩", label: "금고 테두리",
              found: "테두리의 괄호",
              lines: [
                { who: "narr", text: "금고 테두리에 괄호가 네 쌍 새겨져 있다. 닫는 괄호 자리에 작은 홈이 있다." },
                { who: "minjun", text: "괄호 앞의 수는 안쪽 모든 항에 곱해진다. 홈은 그 항의 수를 센 거다." },
              ],
            },
            {
              id: "tone4", x: 72, y: 66, icon: "▤", label: "카드 뒷면",
              found: "카드 뒷면의 다리 번호 4",
              lines: [
                { who: "narr", text: "문틈으로 금고 안 카드의 뒷면이 보인다. ‘다리 번호 4’가 찍혀 있다." },
                { who: "hangyeol", text: "다음 장으로 가는 표시예요. 3장은 다리 이야기라고 들었어요." },
              ],
            },
            {
              id: "hands", x: 52, y: 58, icon: "✍", label: "두 이름",
              found: "두 이름의 필체 차이 — 활자는 하린. 손글씨는 쓴 사람을 모른다.",
              lines: [
                { who: "narr", text: "문틈으로 카드 두 장이 보인다. 한결의 이름이다. 한 장은 활자, 한 장은 손글씨다." },
                { who: "minjun", text: "활자는 하린이 1년 전 색인을 만들 때 적은 것. 손글씨는 누가 쓴 건지 모르겠다." },
                { who: "minjun", text: "손글씨 쪽은 2층이 열릴 때 새로 들어온 카드다." },
                { who: "soyul", text: "두 장의 글씨가 달라. …한 장은 하린 선배 활자고." },
              ],
            },
          ],
          puzzle: {
            type: "fields", title: "색인 금고 · 마지막 다이얼", sub: "SAFE · 5/5", icon: "▣",
            lead: "괄호를 풀어 식을 정리하고, 네 칸에 계수와 상수항을 넣는다. 다이얼이 잠긴 채로 남으면, 두 이름이 같은 사람인지 확인할 길도 함께 사라진다.",
            fields: [
              {
                key: "k1", label: "2(x+3)의 상수항", ans: "h:330ca589",
                format: "숫자만", width: 3,
                traps: { "h:360caa42": { who: "minjun", text: "괄호 안 첫 항에만 곱했다. 상수항에도 괄호 앞의 수를 곱해야 한다." } },
              },
              {
                key: "k2", label: "3x−(x−3) 을 정리했을 때 x의 계수", ans: "h:370cabd5",
                format: "숫자만", width: 3,
                traps: {
                  "h:310ca263": { who: "minjun", text: "괄호 안 x의 부호를 +로 바꿨다. −(x−3)을 풀면 x 부호가 어떻게 되는지 보자." },
                  "h:360caa42": { who: "hangyeol", text: "x항끼리 모아야죠. 3x 하나만 남으면 안 되는데요." },
                },
              },
              {
                key: "k3", label: "3x−(x−3) 을 정리했을 때의 상수항", ans: "h:360caa42",
                format: "숫자만", width: 3,
                traps: { "h:16cd0d51": { who: "minjun", text: "−는 안쪽 모든 항의 부호를 바꾼다. 상수항 부호도 같이 바뀐다." } },
              },
              {
                key: "k4", label: "(3x²y)² ÷ 9x²y 를 계산했을 때의 계수", ans: "h:340ca71c",
                format: "숫자만", width: 3,
                traps: {
                  "h:b74e2943": { who: "minjun", text: "계수 3을 제곱하지 않아서 3÷9가 됐다. (3x²y)²의 계수는 9다." },
                  "h:3c0cb3b4": { who: "hangyeol", text: "나누기 아직 안 했어요. 계수끼리 나누는 것까지 마저 해 보세요." },
                },
              },
            ],
            wrong: { who: "minjun", text: "괄호를 풀고, 같은 항끼리 모으고, 계수는 마지막에 센다." },
            solveLines: [
              { who: "narr", text: "(다이얼이 네 번 돌아가고 금고가 활짝 열린다. 안쪽에 같은 이름이 적힌 카드 두 장.)" },
              { who: "narr", text: "(그 아래에 아무것도 적히지 않은 카드 한 장. 뒤집으면 다리 번호 4가 찍혀 있다.)" },
              { who: "hangyeol", text: "…두 장이에요. 같은 이름인데, 두 사람이에요?" },
              { who: "soyul", text: "같은 이름이 두 장…. 이 장의 마지막 문장은 아직 비어 있어." },
            ],
            explanation:
              "<p><b>① 2(x+3) = 2x+6</b> — 괄호 앞의 2를 안쪽 모든 항에 곱합니다.</p>" +
              "<p><b>② 3x−(x−3) = 3x−x+3 = 2x+3</b> — 괄호 앞의 −는 안쪽 모든 항의 부호를 바꿉니다. 상수항은 <b>+3</b>.</p>" +
              "<p><b>③ (3x²y)² ÷ 9x²y</b> — (3x²y)² = 9x⁴y². 9x⁴y² ÷ 9x²y = 1·x²·y. 계수는 <b>1</b>.</p>" +
              "<p class='ans'>정답 · 6 · 2 · 3 · 1</p>",
          },
          hints: [
            "괄호 앞의 수는 괄호 안의 모든 항에 곱해집니다. 빼기 기호도 마찬가지입니다.",
            "빼기 기호를 괄호 안 모든 항에 붙여 보세요. −(x−3)은 −x+3이 됩니다. 3x−x+3에서 x의 계수와 상수항은 각각 얼마인가요?",
            "금고 테두리의 홈은 항의 수를 센 것입니다. (3x²y)²에서 계수 3도 제곱됩니다.",
          ],
        },
      ],

      ending: {
        label: "NORMAL ENDING", title: "반쯤 읽힌 페이지",
        letterTitle: "민준의 기록",
        letter: [
          "색인이 정리됐다. 색인 목록에는 한결의 이름이 한 번만 남았다.",
          "마지막 카드 한 장은 백지로 남아 있다. 뒤집으면 다리 번호 4.",
          "그런데 금고 안에는 같은 이름의 카드가 두 장 있었다. 활자로 찍힌 한 장, 연필로 쓴 한 장. 모서리의 번호가 둘 다 12-4였다.",
          "한 사람 몫은 한 장이어야 한다. 두 장이 나온 이유는 아직 모른다. …2장의 마지막 문장은 비어 있다.",
        ],
        outro: "1단계 완료 · 마지막 문장 한 줄이 아직 비어 있다. 재검토 페이지에서 그 줄을 다시 읽습니다. 이름은 부른 만큼 겹치고, 지운 만큼 줄어든다. 그래서 다 지워도 카드는 남는다.",
        note: "색인 목록에는 한 번만 남았는데, 한결의 이름표에는 여전히 두 이름이 적혀 있다. 잉크와 연필. 같은 이름인데 필체가 다르다. 금고에서 나온 카드 두 장에도 같은 번호 12-4가 찍혀 있었다.",
      },

      recap: [
        { title: "지수법칙 1", body: "곱하면 지수는 더한다. a²×a³=a⁵. 나누면 지수는 뺀다. x⁸÷x⁵=x³." },
        { title: "지수법칙 2", body: "거듭제곱의 거듭제곱은 지수를 곱한다. (a²)³=a⁶. 계수도 함께 곱해진다. (2x)³=8x³." },
        { title: "a⁰과 나눗셈", body: "같은 것을 같은 횟수로 나누면 1. x⁵÷x⁵=1, 그래서 a⁰=1." },
        { title: "단항식과 다항식", body: "괄호 앞의 수(부호 포함)는 안쪽 모든 항에 곱한다. 3x−(x−3)=2x+3." },
      ],
    },
    2: {
      name: "2단계 · 두 번 기입된 번호",
      start: { name: "색인실", topic: "두 번 기입된 번호" },
      rooms: [
        /* ─────────────────────── 2단계 · ROOM 01 ─────────────────────── */
        {
          id: "s2-index", no: "01", name: "색인실", topic: "곱셈과 거듭제곱의 경계",
          clock: "23:05",
          bg: "./assets/img/room-index.jpg",
          enter: [
            { who: "narr", text: "(봉서의 2장이 처음으로 돌아간다. 마감 종까지 남은 시간이 다시 60분이 되었다. 이번엔 처음부터 다시 읽는다.)" },
            { who: "narr", text: "(기록 속 시각 23:05. 금고에서 꺼낸 카드 두 장을 색인실 탁자에 놓는다. 같은 이름, 다른 필체.)" },
            { who: "hangyeol", text: "제 이름이 두 번 적혔어요. 잉크로 한 번, 연필로 한 번." },
            { who: "minjun", text: "두 카드가 두 사람 몫인지, 같은 사람 몫이 두 번 기입된 건지. 번호부터 다시 보자." },
            { who: "soyul", text: "재검토 페이지야. 이번엔 처음부터 다시 읽는 거야. 두 카드의 번호부터 내가 읽을게." },
            { who: "hangyeol", text: "같은 번호가 두 번 기입된 거면… 제 이름은 한 번만 남아도 된다는 거예요?" },
            { who: "minjun", text: "1단계에서는 두 번 적힌 이름을 두 사람 몫으로 셌다. 그 셈이 맞는지 다시 읽자." },
          ],
          gate: {
            clues: ["s2card", "s2print", "s2pencil"],
            nudge: [
              { who: "minjun", text: "카드 두 장, 활자, 연필. 세 가지를 아직 다 보지 않았다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          hotspots: [
            {
              id: "s2card", x: 50, y: 74, icon: "▤", label: "카드 두 장",
              found: "겹쳐 놓은 카드 두 장",
              lines: [
                { who: "narr", text: "카드 두 장을 겹치면 이름의 윤곽이 정확히 포개진다. 그런데 모서리에 찍힌 색인 번호까지 똑같다 — 12-4." },
                { who: "hangyeol", text: "번호까지 똑같아요? 그럼 같은 자리에 카드가 두 장 들어간 거예요?" },
                { who: "minjun", text: "12-4는 한 사람 몫이다. 같은 번호가 두 번 기입됐다는 뜻이다. 색인에 오류가 난 거다." },
                { who: "soyul", text: "한 사람 몫이 두 장…. 그럼 이름이 두 번 불린 게 아니야." },
              ],
            },
            {
              id: "s2print", x: 26, y: 42, icon: "▦", label: "활자 카드",
              found: "활자로 적힌 이름",
              lines: [
                { who: "narr", text: "한 장은 활자로 찍혀 있다. 1년 전 색인을 만들 때 쓴 활자다." },
                { who: "minjun", text: "하린이 적은 이름이다. 그때는 한 장이면 충분했다." },
              ],
            },
            {
              id: "s2pencil", x: 76, y: 52, icon: "✎", label: "연필 카드",
              found: "연필로 적힌 이름",
              lines: [
                { who: "narr", text: "다른 한 장은 연필로 눌러쓴 거친 손글씨. 쓴 사람의 이름은 없다." },
                { who: "hangyeol", text: "이 글씨… 누가 썼는지 모르겠어요. 그래도 제 이름은 분명히 적혀 있어요." },
                { who: "minjun", text: "필체의 주인은 나중에 본다. 지금은 번호다. 두 장 다 12-4다." },
              ],
            },
          ],
          puzzle: {
            type: "stampmodes", title: "겹침틀 · 두 가지 찍기", sub: "STAMP · 두 번 기입된 번호", icon: "◉",
            lead: "같은 이름을 찍는 방법이 둘이다. 이름 안에 찍기와 카드째 찍기. 1단계에서 지수만 세었다면, 이번엔 두 방법이 왜 다른지 겹을 직접 세어 본다. 둘을 구별하지 못하면, 같은 카드가 두 장인지 한 장을 더 찍은 것인지 영영 알 수 없다.",
            stamp: {
              base: "a²", inner: 2, repeat: 3,
              modes: [
                { id: "into", label: "이름 안에 찍기", chip: "a", add: 1, note: "a² 카드 위에 a를 한 번 더 찍는다." },
                { id: "whole", label: "카드째 찍기", chip: "a²", add: 2, note: "a² 카드를 통째로 한 번 더 찍는다." },
              ],
              note: "이름 안에 찍기는 a를 세 번, 카드째 찍기는 a² 카드를 두 번 더 찍어 겹을 세자.",
            },
            fields: [
              {
                key: "m1", label: "a² × a³ 을 a의 거듭제곱으로 나타냈을 때의 지수", ans: "h:300ca0d0",
                format: "숫자만", width: 3,
                traps: { "h:330ca589": { who: "minjun", text: "곱셈에서 지수를 곱했다. 부른 횟수는 더해지는 거다." } },
              },
              {
                key: "m2", label: "(a²)³ 을 a의 거듭제곱으로 나타냈을 때의 지수", ans: "h:330ca589",
                format: "숫자만", width: 3,
                traps: { "h:300ca0d0": { who: "minjun", text: "거듭제곱에서 지수를 더했다. 반복은 곱셈이다." } },
              },
            ],
            wrong: { who: "hangyeol", text: "이름 안에 찍은 겹과 카드째 찍은 겹을 따로 세어 봐요." },
            solveLines: [
              { who: "narr", text: "(두 카드를 나란히 놓으면 같은 이름이 두 번. 이름 안에 찍으면 a⁵, 카드째 찍으면 a⁶ — 겹이 다르게 쌓인다.)" },
              { who: "minjun", text: "같은 번호 12-4가 두 번 찍혔다. 색인에 같은 번호가 두 번 들어간 거다." },
              { who: "minjun", text: "한 사람 몫이 두 장이 된 거다. 다 지워도 남는 게 0인지 1인지, 지우개 선반에서 다시 확인하자." },
              { who: "soyul", text: "두 번 찍은 게 아니라, 한 번 찍어야 할 카드를 두 장 넣은 거구나." },
            ],
            explanation:
              "<p><b>a² × a³</b> — a를 두 번 곱한 것과 세 번 곱한 것을 이어 붙입니다. 2+3=5, <b>a⁵</b>. 곱셈은 지수를 <b>더합니다</b>.</p>" +
              "<p><b>(a²)³</b> — a²를 세 번 반복합니다. a²·a²·a² = a<sup>2×3</sup> = <b>a⁶</b>. 거듭제곱은 지수를 <b>곱합니다</b>.</p>" +
              "<p class='ans'>정답 · 5 · 6</p>",
          },
          hints: [
            "곱셈은 겹을 이어 붙이는 것, 거듭제곱은 같은 카드를 반복하는 것입니다.",
            "a²×a³에서 a²는 위에 a를 두 개 더 얹은 것, (a²)³은 a² 카드를 통째로 세 번 겹친 것입니다. 겹의 수를 직접 세어 보세요.",
            "겹침틀에서 이름 안에는 a, 카드째는 a²가 붙습니다. 각각 찍어 겹이 몇 개인지 세어 보세요.",
          ],
        },

        /* ─────────────────────── 2단계 · ROOM 02 ─────────────────────── */
        {
          id: "s2-eraser", no: "02", name: "지우개 선반", topic: "a⁰ · 다 지워도 남는 것",
          clock: "23:20",
          bg: "./assets/img/room-eraser.jpg",
          enter: [
            { who: "narr", text: "(지우개 선반으로 돌아왔다. 아까 지운 종이가 그대로 쌓여 있다.)" },
            { who: "hangyeol", text: "이름을 다 지우면 0인 거예요? 겹은 아무것도 안 남으니까요." },
            { who: "minjun", text: "카드는 남는다. 이름을 다 지운 카드도 카드다. 그게 0인지 1인지 확인하자." },
            { who: "hangyeol", text: "0이면 제가 없는 거고, 1이면 남는 거고. 어느 쪽이에요?" },
            { who: "soyul", text: "다 지워도 남는 게 뭐야? 그걸 읽어야 다음으로 갈 수 있어." },
          ],
          gate: {
            clues: ["s2gauge", "s2wad", "s2memo"],
            nudge: [
              { who: "minjun", text: "잉크 단지, 지운 종이, 메모. 세 곳이 남았다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          hotspots: [
            {
              id: "s2gauge", x: 22, y: 46, icon: "▮", label: "잉크 단지",
              found: "비어 있는 눈금",
              lines: [
                { who: "narr", text: "잉크 단지의 눈금이 전부 비어 있다. 오늘 다섯 번 찍고 다섯 번 지웠다." },
              ],
            },
            {
              id: "s2wad", x: 60, y: 72, icon: "▨", label: "지운 종이",
              found: "겹이 지워진 종이",
              lines: [
                { who: "narr", text: "종이에는 도장이 하나도 없다. 대신 카드의 네 귀퉁이가 아직 말려 있다." },
                { who: "hangyeol", text: "겹은 0인데 종이는 있어요. 그러면 이건 0이 아니네요." },
              ],
            },
            {
              id: "s2memo", x: 80, y: 50, icon: "▭", label: "벽의 메모",
              found: "메모 뒷면의 한 줄",
              lines: [
                { who: "narr", text: "메모를 뒤집으니 뒷면에 한 줄 더 있다. ‘없는 것과 남은 것은 다르다.’ 글씨가 앞면과 다르다." },
                { who: "hangyeol", text: "그 종이, 2층에 원래 있던 거예요. 뒷면 글씨는 제 글씨가 아니고요." },
                { who: "minjun", text: "…누가 쓴 글씨인지는 모르겠다. 2층이 열릴 때 붙어 있던 말이다." },
              ],
            },
          ],
          puzzle: {
            type: "eraser", title: "지수 지우개 · 0과 1", sub: "ERASER · 다 지워도", icon: "▭",
            lead: "겹을 모두 지운 뒤에 남는 것을 세자. 0과 1은 다르다. 다 지운 카드를 사라진 것으로 세면, 한결의 이름도 사라진 것이 된다.",
            eraser: {
              sheets: [
                { base: "a", count: 5, target: 5, label: "a⁵ ÷ a⁵ — 겹 다섯 개를 모두 지운다" },
              ],
              note: "겹을 다 지우면 카드 한 장이 남는다.",
              emptyText: "겹은 0. 그래도 카드는 남아 있다.",
            },
            fields: [
              {
                key: "z1", label: "a⁰ 의 값", ans: "h:340ca71c",
                format: "숫자만", width: 3,
                traps: {
                  "h:350ca8af": { who: "hangyeol", text: "0은 없는 거예요. 이름을 다 지워도 카드는 남아요." },
                  "h:300ca0d0": { who: "minjun", text: "지운 뒤에도 처음 횟수가 그대로라고? 지운 만큼 줄어들어야 한다." },
                },
              },
              {
                key: "z2", label: "(a⁵ ÷ a⁵) + a⁰ = □", ans: "h:370cabd5",
                format: "숫자만", width: 3,
                traps: {
                  "h:340ca71c": { who: "minjun", text: "a⁰ 항을 안 더했다. 빈 카드도 한 장으로 세야 한다." },
                  "h:350ca8af": { who: "minjun", text: "두 항을 다 0으로 셌다. 다 지워도 1은 남는다." },
                },
              },
            ],
            wrong: { who: "minjun", text: "다 지운 카드도 카드다. 남은 게 0인지 1인지 구별하자." },
            solveLines: [
              { who: "narr", text: "(선반 위에 빈 카드 한 장이 남는다. 지운 자리에는 얕은 홈만 있다.)" },
              { who: "hangyeol", text: "다 지워도 하나는 남네요. 그럼 제 이름도 없어지지 않아요." },
              { who: "soyul", text: "0이 아니라 1이야. …다 지워도 없는 건 아니구나." },
              { who: "minjun", text: "금고 안으로 돌아가자. 카드 맨 아래 줄이 아직 비어 있다." },
            ],
            explanation:
              "<p><b>a⁰ = 1</b> — a를 다섯 번 곱한 것에서 다섯 겹을 모두 지우면 겹은 0이지만 카드 한 장은 남습니다. 그래서 a⁰=1입니다.</p>" +
              "<p><b>(a⁵÷a⁵)+a⁰ = 1+1 = 2</b>. 다 지운 카드도 1, 아무것도 안 찍은 빈 카드도 1입니다.</p>" +
              "<p class='ans'>정답 · 1 · 2</p>",
          },
          hints: [
            "0은 아무것도 없는 것, 1은 하나 남은 것입니다. 다 지운 카드는 어느 쪽일까요?",
            "a⁵÷a⁵는 겹이 0인 카드 한 장입니다. 그것을 a⁰이라고 씁니다.",
            "메모 뒷면의 ‘없는 것과 남은 것은 다르다’를 떠올려 보세요. 겹이 0이어도 카드 한 장은 남습니다.",
          ],
        },

        /* ─────────────────────── 2단계 · ROOM 03 ─────────────────────── */
        {
          id: "s2-vault", no: "03", name: "색인 금고", topic: "괄호 앞의 부호 · 마지막 문장",
          clock: "23:40",
          bg: "./assets/img/room-vault.jpg",
          enter: [
            { who: "narr", text: "(금고 안쪽은 좁다. 꺼냈던 카드 두 장을 다시 펼친다. 백지 카드 맨 아래 줄은 비어 있다.)" },
            { who: "hangyeol", text: "같은 번호가 두 번 기입된 이유를 알면, 마지막 줄을 채울 수 있어요?" },
            { who: "minjun", text: "두 카드가 같은 사람 몫인지 확인하는 일이다. 마지막 두 식을 풀자." },
            { who: "minjun", text: "마지막 줄이 빈 채로 남으면, 2장은 반쯤 읽힌 채로 끝난다." },
            { who: "minjun", text: "그 빈 줄은 지운 게 아니라 아직 안 읽힌 거다." },
            { who: "soyul", text: "이제 마지막 문장이야. 끝까지 읽을게." },
          ],
          gate: {
            clues: ["s2gap", "s2sign", "s2blank"],
            nudge: [
              { who: "minjun", text: "금고 안쪽의 틈, 부호가 바뀐 자리, 비어 있는 줄. 세 곳이 남았다." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          hotspots: [
            {
              id: "s2gap", x: 34, y: 44, icon: "⟨⟩", label: "금고 안쪽 틈",
              found: "안쪽 틈의 괄호 자국",
              lines: [
                { who: "narr", text: "금고 안쪽 벽에 괄호가 두 번 새겨져 있다. 여는 괄호 앞에는 −가 붙어 있다." },
              ],
            },
            {
              id: "s2sign", x: 68, y: 66, icon: "＋", label: "부호가 바뀐 자리",
              found: "−가 바꾼 부호",
              lines: [
                { who: "narr", text: "카드 아래 종이에 3x−(x−3)이 적혀 있다. 괄호 안 −3의 부호 위에 누군가 덧쓴 자국이 있다." },
                { who: "minjun", text: "누군가 고쳐 쓴 흔적이다. −는 안쪽 모든 항의 부호를 바꾼다." },
              ],
            },
            {
              id: "s2blank", x: 52, y: 54, icon: "▢", label: "비어 있는 줄",
              found: "2장의 마지막 줄",
              lines: [
                { who: "narr", text: "백지 카드 맨 아래 한 줄이 비어 있다. 종이가 아주 얕게 눌려 있다. 누군가 썼다가 지운 자리." },
                { who: "hangyeol", text: "지운 게 아니라 아직 안 읽힌 거예요. 민준 선생님이 그렇게 말했어요." },
              ],
            },
          ],
          puzzle: {
            type: "fields", title: "금고 · 마지막 두 식", sub: "SAFE · 같은 번호", icon: "▣",
            lead: "마지막 두 식을 정리하면 2장의 마지막 줄이 돌아온다. 두 식을 풀지 못하면 그 줄은 빈 채로 남고, 2장은 닫히지 않는다.",
            fields: [
              {
                key: "s1", label: "3x × 4x 를 계산했을 때의 계수", ans: "h:1deb2d6a",
                format: "숫자만", width: 3,
                traps: {
                  "h:320ca3f6": { who: "hangyeol", text: "3과 4를 더했어요? 계수는 곱하는 거예요." },
                },
              },
              {
                key: "s2", label: "−(x−3) 을 계산했을 때의 상수항", ans: "h:360caa42",
                format: "숫자만", width: 3,
                traps: { "h:16cd0d51": { who: "minjun", text: "−는 안쪽 모든 항의 부호를 바꾼다. 상수항 부호도 함께 바뀐다." } },
              },
            ],
            wrong: { who: "minjun", text: "계수는 계수끼리. 괄호 앞의 −는 안쪽 모든 항에 붙는다." },
            solveLines: [
              { who: "narr", text: "(금고 안쪽 백지 카드의 빈 줄에 글자가 천천히 올라온다. 손글씨다.)" },
              { who: "yeoreum", text: "같은 이름은 부른 만큼 겹친다. 겹친 이름을 지우면 처음 이름이 남는다." },
              { who: "soyul", text: "『같은 이름은 부른 만큼 겹친다. 겹친 이름을 지우면 처음 이름이 남는다.』" },
              { who: "narr", text: "(카드 가장자리에 손글씨가 번진다. 획이 조금씩 흔들린다. 누가 쓴 것인지는 적혀 있지 않다.)" },
              { who: "hangyeol", text: "…같은 이름이 두 번 보인 건, 오류였네요. 같은 번호가 두 번 찍혔으니까요." },
              { who: "minjun", text: "그렇다. 번호 12-4가 두 번 기입됐다. 한 사람 몫이 두 장이 된 것이다." },
              { who: "minjun", text: "한 장을 지우면 한 겹만 남는다." },
              { who: "hangyeol", text: "그럼… 제 이름을 한 번 불러 주세요." },
              { who: "minjun", text: "한결." },
              { who: "narr", text: "(한 번 불린 이름은, 한 겹으로 남는다.)" },
              { who: "soyul", text: "2장의 마지막 문장이 적혔어. …이제 이 장을 덮을 수 있어." },
              { who: "hangyeol", text: "이 글씨, 제 글씨가 아니에요. …누가 쓴 걸까요." },
              { who: "narr", text: "(손글씨의 주인은 카드에 적혀 있지 않았다.)" },
            ],
            explanation:
              "<p><b>3x × 4x</b> — 계수 3×4=12, 문자 x×x=x². <b>12x²</b>.</p>" +
              "<p><b>−(x−3) = −x+3</b> — 괄호 앞의 −는 안쪽 모든 항의 부호를 바꿉니다. 상수는 <b>+3</b>.</p>" +
              "<p class='ans'>정답 · 12 · 3</p>",
          },
          hints: [
            "계수는 계수끼리 곱합니다. 괄호 앞의 부호는 안쪽 모든 항에 붙습니다.",
            "괄호 앞의 −는 안쪽 두 항에 모두 붙습니다. x는 −x가 되고, −3은 어떻게 될까요?",
            "금고 안쪽의 덧쓴 자국을 보세요. 부호 하나가 고쳐져 있습니다. 어느 항의 부호였을까요?",
          ],
        },
      ],

      ending: {
        label: "TRUE ENDING", title: "완전히 읽힌 페이지",
        letterTitle: "여름의 마지막 문장",
        letter: [
          "같은 이름은 부른 만큼 겹친다.",
          "겹친 이름을 지우면 처음 이름이 남는다.",
          "— 2장 「이름을 세는 법」의 마지막 줄",
        ],
        outro: "2단계 완료 · 2장의 마지막 문장을 얻었습니다. 다음 장은 작도의 성 적재 부두, 다리 번호 4에서 이어집니다.",
        note: "두 카드는 두 사람 몫이 아니었다. 같은 번호 12-4가 두 번 기입된 색인 오류였다. 한 사람 몫이 두 장이 된 것이고, 한 장을 지우면 한 겹만 남는다. 활자는 하린의 것이고, 그 손글씨의 주인은 아직 밝혀지지 않았다.",
      },

      recap: [
        { title: "곱셈과 거듭제곱", body: "a²×a³은 지수를 더해 a⁵. (a²)³은 지수를 곱해 a⁶. 같은 이름이라도 방법이 다르면 결과가 다르다." },
        { title: "a⁰", body: "다 지워도 카드는 남는다. a⁵÷a⁵=1, a⁰=1." },
        { title: "괄호와 부호", body: "−(x−3)=−x+3. 빼기는 안쪽 모든 항의 부호를 바꾼다." },
        { title: "이 장의 문장", body: "같은 이름은 부른 만큼 겹친다. 겹친 이름을 지우면 처음 이름이 남는다." },
      ],
    },
  },
};
