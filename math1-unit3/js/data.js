/* ==========================================================================
   여덟 번째 문 · EP03 — 문자와 식
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   세계관 정본: docs/world-bible.md v4.0 · docs/episodes/ep03-archive-of-names.md
   ========================================================================== */

const GAME = {
  meta: {
    title: "여덟 번째 문",
    titleEn: "THE EIGHTH DOOR",
    episode: "EP03",
    subtitle: "중학교 1학년 수학 · 3단원",
    unit: "문자와 식",
    tagline: "이름을 부르면, 남는다.",
    version: "4.0",
    password: "DOOR3-4",
  },

  characters: {
    minjun:  { name: "정민준", role: "세 번째 문지기 · 서기관", img: "./assets/characters/minjun.jpg", bust: "./assets/characters/minjun-bust.png" },
    haneul:  { name: "하늘", role: "이름을 잃은 소녀", img: "./assets/characters/haneul.jpg", bust: "./assets/characters/haneul-bust.png", bustScale: 0.66, bustFade: true },
    seojun:  { name: "한서준", role: "서고의 정리자", img: "./assets/characters/seojun.jpg", bust: "./assets/characters/seojun-bust.png", bustScale: 0.92 },
    pilju:   { name: "장필주", role: "서고지기 · 마지막 증인", img: "./assets/characters/pilju.jpg", bust: "./assets/characters/pilju-bust.png", bustScale: 0.94, bustFade: true },
    soyul:   { name: "한소율", role: "첫 번째 문지기 · 탐정", img: "./assets/characters/soyul.jpg" },
  },

  /* 손에 쥐는 물건 — 구역에서 찾아 소지품에 넣고, 다른 구역에서 직접 쓴다 */
  items: {
    blankCard: { name: "백지 카드", short: "백지 카드", icon: "▭", desc: "서고의 색인 카드 한 장. 아무것도 적혀 있지 않다. 이름을 적는 칸이 아직 비어 있다." },
    bookmark:  { name: "책갈피", short: "책갈피", icon: "❖", desc: "낡은 가죽 책갈피. 누군가 연필로 좌표를 적어 두었다. (4, 12) — 어디를 가리키는 숫자인지는 아직 모른다." },
    lamp:      { name: "서고 등잔", short: "등잔", icon: "◍", desc: "손잡이가 달린 작은 기름 등잔. 제0서가처럼 빛이 닿지 않는 곳에서 벽을 읽으려면 필요하다." },
  },

  intro: {
    beats: [
      { kicker: "05:10 · 이름의 서고 · 색인실", line: "서고의 첫 번째 규칙 — 이름을 잃은 것은, 사라진다." },
      { kicker: "05:11 · 책등", line: "수만 권의 책등이 전부 백지였다." },
      { kicker: "05:12 · 색인 카드", line: "제7서가 — (공백). 이름 칸이 비어 있는 카드 한 장." },
      { kicker: "05:13 · 장필주", line: "\"…이름을 부르면, 남는다.\"" },
      { kicker: "05:14 · 제7서가", line: "\"나, 뭐야?\"" },
    ],
  },

  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 이름의 서고",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 05:10", name: "색인실", topic: "문자의 사용 · 문장을 식으로" },
      rooms: [
        /* ─────────────────────────── R1 · 색인실 ─────────────────────────── */
        {
          id: "s1r1", no: "01", name: "색인실", nameEn: "THE INDEX ROOM",
          topic: "문자의 사용 · 문장을 식으로", clock: "05:10", bg: "./assets/img/room-index.jpg",
          enter: [
            { who: "narr", text: "(새벽 5시 10분. 서고의 색인실. 벽면을 가득 채운 놋쇠 서랍이 하나도 열려 있지 않다.)" },
            { who: "you", text: "문이 열린 건 5시 10분. 학교 시계는 5시 10분을 가리키고 있고." },
            { who: "narr", text: "(책상 위에 촛불 하나가 타고 있다. 서고 안은 밖보다 조용하고, 먼지 냄새가 난다.)" },
            { who: "you", text: "서기관으로 3년 일했지만, 이 방은 처음이야." },
            { who: "narr", text: "(서가에서 책 한 권을 뽑아 본다. 표지도, 책등도, 속지도 전부 백지다.)" },
            { who: "you", text: "글자가 없어. 인쇄가 빠진 게 아니라… 지워진 것도 아니고." },
            { who: "narr", text: "(색인함 손잡이를 당긴다. 카드가 한 장 나온다. 겉에는 이렇게 적혀 있다.)" },
            { who: "narr", text: "(‘제7서가 — (공백)’. 이름 칸만 비어 있다. 카드가 손에서 조금 따뜻하다.)" },
            { who: "you", text: "이름을 모르면, 서고가 이 카드를 못 찾는다는 뜻인가." },
            { who: "narr", text: "(등 뒤에서 발소리. 돌을 굴리는 것처럼 낮고 느리다.)" },
            { who: "pilju", text: "…거기 있구나. 오늘은, 네 차례야." },
            { who: "you", text: "선생님. 이 방에 왜 책이 전부 백지죠?" },
            { who: "pilju", text: "이름을 잃으면, 그 책은 서고에서 사라져. …책만 그런 게 아니야." },
            { who: "you", text: "그럼 제가 할 일은 뭡니까." },
            { who: "pilju", text: "이름을 붙여. …부르면, 남는다." },
            { who: "pilju", text: "색인 카드에는 문장이 적혀 있지. 그 문장을 식으로 옮겨야 서가가 문을 열어. …문장은 한국어고, 식은 수학이야. 같은 말을 두 번 하는 거지." },
            { who: "you", text: "문장을 식으로. 알겠습니다." },
            { who: "narr", text: "(필주가 지팡이로 색인함을 가리킨다. 서랍 세 개가 조금씩 열려 있다.)" },
          ],
          hotspots: [
            {
              id: "indexDrawer", x: 18, y: 44, label: "색인함", icon: "▤",
              lines: [
                { who: "narr", text: "서랍마다 카드가 빽빽하다. 카드에는 문제 문장만 적혀 있고, 식 칸은 비어 있다." },
                { who: "narr", text: "‘사탕 x개를 4명이 똑같이 나누면, 한 명이 받는 사탕 수.’" },
                { who: "pilju", text: "모르는 것은 x로 두는 거야. 아는 것은 숫자로. …그게 전부야." },
                { who: "you", text: "x는 모르는 수. 4는 아는 수." },
                { who: "pilju", text: "그래. …문장을 한국어에서 수학으로 번역한다고 생각해." },
              ],
              found: "색인 카드 — 문장을 식으로 옮겨야 서가가 열린다.",
            },
            {
              id: "blankSpines", x: 78, y: 30, label: "백지 책등", icon: "▯",
              lines: [
                { who: "narr", text: "책등을 손끝으로 훑는다. 금박으로 이름이 들어갈 자리만 움푹 파여 있고, 글자는 없다." },
                { who: "pilju", text: "3년 전 그 밤에, 이름이 한꺼번에 빠졌어. …전부." },
                { who: "you", text: "3년 전이면, 제가 서기관이 되기 전입니다." },
                { who: "pilju", text: "…그래. 네가 오기 전." },
              ],
              found: "모든 책등이 백지 — 3년 전 그 밤에 이름이 빠졌다.",
            },
            {
              id: "cardStack", x: 46, y: 74, label: "백지 카드 더미", icon: "▭",
              lines: [
                { who: "narr", text: "책상 위에 백지 카드가 한 뭉치 놓여 있다. 맨 위 장만 유난히 깨끗하다." },
                { who: "pilju", text: "한 장 챙겨. 이름을 붙일 때, 카드가 있어야 해." },
                { who: "you", text: "이름을 붙인다는 게, 카드에 적는 일입니까?" },
                { who: "pilju", text: "적는 사람이 있어야, 남아. …그게 서고의 규칙이야." },
                { who: "narr", text: "(백지 카드를 한 장 집어 소지품에 넣는다. 종이가 생각보다 두껍다.)" },
              ],
              found: "백지 카드 한 장 — 이름을 붙이는 데 쓴다.",
              give: "blankCard",
            },
            {
              id: "motherCard", x: 30, y: 56, label: "내 카드", icon: "▫",
              lines: [
                { who: "narr", text: "품 안쪽에 늘 넣고 다니는 카드가 있다. 민준의 표다. 오늘은 뒷면이 조금 따뜻하다." },
                { who: "narr", text: "카드 아래, 낡은 카드 한 장이 같이 끼워져 있다. 이름 칸이 백지다." },
                { who: "you", text: "어머니 카드… 3년 동안 비어 있어." },
                { who: "pilju", text: "이름을 잃으면, 카드부터 비어. …그게 이 서고의 법칙이야." },
                { who: "you", text: "기억은 남아 있는데요." },
                { who: "pilju", text: "기억은 법칙 밖에 있으니까." },
              ],
              found: "어머니의 카드 — 이름 칸이 백지. 기억은 남아 있다.",
            },
            {
              id: "soyulCard", x: 88, y: 62, label: "미상 카드", icon: "▣",
              lines: [
                { who: "narr", text: "색인함 맨 뒤, 다른 카드들과 결이 다른 종이가 끼어 있다. ‘미결 — 소수회’라고 찍혀 있다." },
                { who: "narr", text: "그 아래에 누군가 손으로 ‘미상’이라고 고쳐 썼다. 잉크가 아직 마르지 않았다." },
                { who: "you", text: "미상? …누군가 방금 고쳐 썼어요." },
                { who: "seojun", text: "등록되지 않은 필체입니다. 태우겠습니다." },
                { who: "you", text: "잠깐. 잉크가 마르지 않았어요. 방금 쓴 사람이 있습니다." },
                { who: "seojun", text: "…규칙에 없는 일입니다. 확인하겠습니다." },
              ],
              found: "미상 카드 — 잉크가 마르지 않았다. EP02의 채원이 쓴 카드다.",
            },
          ],
          gate: {
            clues: ["indexDrawer", "blankSpines", "cardStack"],
            nudge: [
              { who: "pilju", text: "서랍부터 봐. …뭘 식으로 옮겨야 하는지도 모르고 자물쇠를 만지지 마." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "cards",
            title: "문장 카드 조립",
            sub: "BUILD THE EXPRESSION",
            icon: "▤",
            lead: "색인 카드의 문장을 식으로 옮기세요. 아래 타일을 눌러 빈 칸에 차례로 놓으면 됩니다. 곱셈은 수를 문자 앞에 쓰고(x의 2배 → 2×x), ‘전체에 몇 배’는 괄호로 묶습니다.",
            rounds: [
              {
                sentence: "사탕 x개를 4명이 똑같이 나누면, 한 명이 받는 사탕 수",
                phrases: ["사탕 x개를", "4명이 똑같이 나누면, 한 명의 몫"],
                tiles: ["x", "÷", "4", "+", "3"],
                answer: ["x", "÷", "4"],
                note: "나눗셈 기호 ÷는 ‘나누기’라고 읽습니다.",
                wrongAll: { who: "pilju", text: "…나누는 거야. 더하는 게 아니라. x개를 4명에게 똑같이." },
                wrongNoTimes: { who: "pilju", text: "…곱셈이 빠졌어. 문장에서 ‘나누면’을 찾아." },
              },
              {
                sentence: "어떤 수 x의 2배보다 3 큰 수",
                phrases: ["어떤 수 x의 2배", "보다 3 큰 수"],
                tiles: ["2", "×", "x", "+", "3", "(", ")"],
                answer: ["2", "×", "x", "+", "3"],
                note: "‘2배’는 곱셈, ‘보다 3 큰’은 덧셈입니다. 순서를 바꾸면 다른 식이 됩니다.",
                wrongAll: { who: "pilju", text: "…2배는 곱하고, 그다음에 3을 더해. 2×x 다음에 +3." },
                wrongOrder: { who: "pilju", text: "…3을 먼저 더했어. ‘2배보다 3 큰 수’니까 2배가 먼저야." },
              },
              {
                sentence: "x에서 5를 뺀 수의 3배",
                phrases: ["x에서 5를 뺀 수", "의 3배"],
                tiles: ["3", "×", "(", "x", "−", "5", ")", "+"],
                answer: ["3", "×", "(", "x", "−", "5", ")"],
                note: "‘뺀 수 전체’에 3을 곱합니다. 그래서 괄호가 필요합니다.",
                wrongAll: { who: "pilju", text: "…괄호를 봐. ‘뺀 수 전체’에 3을 곱하는 거야. 3x−5가 아니라 3(x−5)." },
                wrongNoParen: { who: "seojun", text: "괄호가 없습니다. 3×x−5는 ‘3배 한 뒤 5를 뺀 수’입니다. 다른 식입니다." },
              },
            ],
            wrong: { who: "pilju", text: "…천천히. 문장을 앞에서부터 읽어." },
            solveLines: [
              { who: "pilju", text: "…그래. x÷4, 2x+3, 3(x−5)." },
              { who: "you", text: "같은 문장인데, 괄호 하나로 뜻이 완전히 달라지네요." },
              { who: "pilju", text: "이름도, 수식도. …전부에 걸어야 해. 한 군데만 걸면 다른 게 돼." },
              { who: "narr", text: "(색인함 세 번째 서랍이 저절로 닫히고, 뒤쪽 서가가 돌아간다.)" },
            ],
            explanation: `
              <h4>문장을 식으로 옮기기</h4>
              <p>모르는 수는 문자로 두고, 아는 수는 숫자로 씁니다. 곱셈 기호 ×는 문자 앞에서 생략할 수 있어요.</p>
              <p>· 사탕 x개를 4명이 나누면 → <b>x ÷ 4</b> = x/4<br>
              · x의 2배보다 3 큰 수 → <b>2×x + 3</b> = 2x + 3<br>
              · x에서 5를 뺀 수의 3배 → <b>3(x − 5)</b> = 3x − 15 ≠ 3x − 5</p>
              <p>3x − 5는 ‘x의 3배에서 5를 뺀 수’이고, 3(x − 5)는 ‘x에서 5를 뺀 수의 3배’입니다.
              <b>괄호는 어디까지가 한 덩어리인지</b>를 알려 줍니다.</p>
              <p class="answer-line">정답 — x÷4 · 2x+3 · 3(x−5)</p>`,
          },
          hints: [
            "모르는 수는 x, 아는 수는 숫자로 씁니다. ‘나누면’은 ÷, ‘배’는 ×, ‘보다 큰’은 +예요.",
            "두 번째 문장은 ‘2배’가 먼저입니다. 2×x를 먼저 놓고, 그 뒤에 +3을 놓아요.",
            "세 번째 문장은 ‘x에서 5를 뺀 수’ 전체에 3을 곱해요. 그래서 3×(x−5) — 괄호가 꼭 필요합니다.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── R2 · 제1서가 ─────────────────────────── */
        {
          id: "s1r2", no: "02", name: "제1서가", nameEn: "SHELF 1",
          topic: "식의 값", clock: "05:16", bg: "./assets/img/room-shelf1.jpg",
          enter: [
            { who: "narr", text: "(서가가 돌아간 자리, 긴 책 통로가 나온다. 천장이 보이지 않을 만큼 책이 쌓여 있다.)" },
            { who: "you", text: "여기가 제1서가." },
            { who: "narr", text: "(공중에서 책 한 권이 저절로 펼쳐진다. 페이지가 바람 없이 넘어간다.)" },
            { who: "pilju", text: "제1서가는 ‘식의 값’을 묻는 곳이야. …식에 수를 넣어 보는 거지." },
            { who: "you", text: "x에 수를 넣으면 값이 나온다." },
            { who: "pilju", text: "그래. 식은 그대로인데, 값은 바뀌어. …그게 이상한 거야?" },
            { who: "you", text: "이상하지 않습니다. 사람이 달라지면 대답도 달라지는 것처럼요." },
            { who: "pilju", text: "…그렇게 말하는 사람은, 오랜만이야." },
            { who: "narr", text: "(책장 사이로 종이 몇 장이 눈처럼 흘러내린다. 그중 하나가 발등에 얹힌다.)" },
            { who: "narr", text: "(책갈피가 끼워진 책 한 권이 통로 한가운데 떠 있다. 책갈피에 연필 글씨가 있다.)" },
            { who: "you", text: "좌표가 적혀 있네요. (4, 12)." },
            { who: "pilju", text: "누가 둔 거지. …책갈피를 두는 사람은, 다시 읽을 사람이야." },
            { who: "you", text: "그건 다정한 일이죠." },
            { who: "pilju", text: "…응. 아주." },
            { who: "pilju", text: "자, 책이 다섯 권을 내려놓을 거야. 식마다 x의 값이 다르지. 하나씩 넣어 봐." },
          ],
          hotspots: [
            {
              id: "floatingBook", x: 50, y: 34, label: "떠 있는 책", icon: "◈",
              lines: [
                { who: "narr", text: "책이 공중에 떠서 저절로 펼쳐진다. 한쪽에는 식, 다른 쪽에는 x의 값이 적혀 있다." },
                { who: "narr", text: "2x+5, x=3 / 3x+7, x=4 / x²+1, x=3 / 5(x−2), x=8" },
                { who: "pilju", text: "식의 값은, 식에 수를 넣어 계산한 결과야. …x 자리에 그 수를 넣으면 돼." },
                { who: "you", text: "2x는 2 곱하기 x라는 뜻이고요." },
                { who: "pilju", text: "그래. 2x+5에 3을 넣으면 2×3+5. …곱셈부터." },
              ],
              found: "떠 있는 책 — 2x+5(x=3) · 3x+7(x=4) · x²+1(x=3) · 5(x−2)(x=8)",
            },
            {
              id: "bookmarkPage", x: 70, y: 58, label: "좌표가 적힌 책갈피", icon: "❖",
              lines: [
                { who: "narr", text: "가죽 책갈피. 연필로 아주 작게 (4, 12)라고 적혀 있다. 손때가 많이 묻었다." },
                { who: "you", text: "숫자 두 개를 이렇게 적어 두는 건… 위치를 말하는 거죠." },
                { who: "pilju", text: "좌표라고 하지. …어디에 있는지를 숫자로 남기는 일." },
                { who: "you", text: "이 책갈피, 제가 맡아 둘게요. 주인이 나타나면 돌려주죠." },
                { who: "narr", text: "(책갈피를 소지품에 넣는다. 페이지 사이에서 다른 좌표가 몇 개 더 보인다.)" },
                { who: "pilju", text: "…태오라는 아이가, 3년 전에 하룻밤 묵고 갔어. 항해사라고 했지." },
              ],
              found: "책갈피 — 연필로 적힌 좌표 (4, 12). 태오의 것이다.",
              give: "bookmark",
            },
            {
              id: "pageSnow", x: 26, y: 62, label: "떨어지는 페이지", icon: "▤",
              lines: [
                { who: "narr", text: "빈 페이지가 눈처럼 내린다. 주워서 보면 아무것도 없다. 모서리에 아주 작은 점 하나가 찍혀 있을 뿐." },
                { who: "pilju", text: "이름이 빠진 페이지들이야. 이름이 없으면, 내용도 없어." },
                { who: "you", text: "내용이 없어진 게 아니라, 애초에 못 읽는 건가요?" },
                { who: "pilju", text: "…같은 말이야. 이 서고에서는." },
              ],
              found: "빈 페이지 — 모서리에 작은 점 하나.",
            },
            {
              id: "emptyShelf", x: 84, y: 26, label: "빈 책등", icon: "▯",
              lines: [
                { who: "narr", text: "한 칸만 책이 통째로 빠져 있다. 먼지가 다른 곳보다 두껍다. 오래전에 빠진 것 같다." },
                { who: "pilju", text: "3년 전에 빠졌어. …한 권이 아니라, 한 사람이." },
                { who: "you", text: "사람이요?" },
                { who: "pilju", text: "…여기서는 책 한 권이 사람 하나야. 이름이 있으면 책이 되고, 이름이 없으면 빠져." },
              ],
              found: "빈 책등 한 칸 — 3년 전에 빠졌다.",
            },
            {
              id: "brassLadder", x: 12, y: 40, label: "놋쇠 사다리", icon: "◫",
              lines: [
                { who: "narr", text: "높은 서가까지 닿는 사다리. 발판마다 번호가 새겨져 있다." },
                { who: "narr", text: "1, 2, 3, 4… 발판마다 한 칸씩, 빠짐없이 번호가 있다. 이 서고에서 유일하게 순서가 남아 있는 물건이다." },
              ],
              found: "놋쇠 사다리 — 발판마다 번호가 남아 있다.",
            },
          ],
          gate: {
            clues: ["floatingBook", "bookmarkPage"],
            nudge: [
              { who: "pilju", text: "떠 있는 책부터 읽어. …무엇을 넣어야 하는지 봐야지." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "multi",
            title: "식의 값",
            sub: "VALUE OF AN EXPRESSION",
            icon: "◈",
            lead: "책에 적힌 식의 값을 차례로 계산하세요. x 자리에 주어진 수를 넣고, 곱셈을 먼저 계산합니다. 단위는 ‘수’입니다.",
            steps: [
              {
                type: "fields",
                lead: "2x + 5 에 x = 3 을 넣으면 얼마인가요?",
                fields: [
                  { key: "a", label: "2x + 5 의 값 (x = 3)", answer: 11, width: 4,
                    traps: {
                      "8": { who: "pilju", text: "…2+3+5를 했어. 2x는 2 곱하기 x야. 2×3+5." },
                      "16": { who: "pilju", text: "…5를 두 번 더했어. 식에는 +5가 하나야." },
                      "6": { who: "pilju", text: "…2×3까지만 했어. +5를 잊지 마." },
                    } },
                ],
              },
              {
                type: "fields",
                lead: "3x + 7 에 x = 4 를 넣으면 얼마인가요?",
                fields: [
                  { key: "b", label: "3x + 7 의 값 (x = 4)", answer: 19, width: 4,
                    traps: {
                      "14": { who: "pilju", text: "…3+4+7을 했어. 3x는 3 곱하기 x야. 3×4+7." },
                      "12": { who: "pilju", text: "…3×4까지만 했어. +7을 더해야 해." },
                    } },
                ],
              },
              {
                type: "fields",
                lead: "x² + 1 에 x = 3 을 넣으면 얼마인가요? (x²은 x를 두 번 곱한 수입니다.)",
                fields: [
                  { key: "c", label: "x² + 1 의 값 (x = 3)", answer: 10, width: 4,
                    traps: {
                      "7": { who: "seojun", text: "x²을 2x로 보셨습니다. x²은 x를 두 번 곱한 3×3=9입니다. 두 번 더한 6이 아닙니다." },
                      "6": { who: "seojun", text: "x²은 3+3이 아니라 3×3입니다. 9+1=10." },
                      "9": { who: "pilju", text: "…x²까지만 했어. +1을 더해." },
                    } },
                ],
              },
              {
                type: "fields",
                lead: "5(x − 2) 에 x = 8 을 넣으면 얼마인가요?",
                fields: [
                  { key: "d", label: "5(x − 2) 의 값 (x = 8)", answer: 30, width: 4,
                    traps: {
                      "38": { who: "pilju", text: "…괄호를 잊었어. 5×8−2가 아니라 5×(8−2)야." },
                      "6": { who: "pilju", text: "…괄호 안만 계산했어. 8−2=6에 5를 곱해." },
                      "40": { who: "pilju", text: "…8−2는 6이야. 8에서 2를 뺀 다음 곱해." },
                    } },
                ],
              },
            ],
            wrong: { who: "pilju", text: "…x 자리에 수를 넣었는지부터 봐. 곱셈이 먼저야." },
            solveLines: [
              { who: "pilju", text: "…2×3+5=11, 3×4+7=19, 9+1=10, 5×6=30." },
              { who: "you", text: "식은 그대로인데 값만 바뀌네요." },
              { who: "pilju", text: "그래. …그래서 식이 있어야 해. 값만 있으면, 누구 값인지 모르니까." },
              { who: "narr", text: "(책 네 권이 동시에 바닥에 떨어진다. 통로 끝 문이 열린다.)" },
            ],
            explanation: `
              <h4>식의 값</h4>
              <p>식의 값은 <b>문자 자리에 수를 넣어 계산한 결과</b>입니다. 2x는 2×x를 줄여 쓴 것이고,
              곱셈 기호는 문자 앞에서 생략합니다.</p>
              <p>· 2x + 5, x = 3 → 2×3 + 5 = 6 + 5 = <b>11</b><br>
              · 3x + 7, x = 4 → 3×4 + 7 = 12 + 7 = <b>19</b><br>
              · x² + 1, x = 3 → 3² + 1 = 9 + 1 = <b>10</b><br>
              · 5(x − 2), x = 8 → 5×6 = <b>30</b></p>
              <p><b>x²과 2x는 다릅니다.</b> x²은 x를 두 번 곱한 수(3×3=9), 2x는 x를 두 번 더한 수(3+3=6)입니다.
              괄호가 있으면 괄호 안을 먼저 계산합니다.</p>
              <p class="answer-line">정답 — 11 · 19 · 10 · 30</p>`,
          },
          hints: [
            "x 자리에 주어진 수를 넣고 계산해요. 2x는 2 곱하기 x, 3x는 3 곱하기 x예요.",
            "x²은 x를 두 번 곱한 수예요. x=3이면 3×3=9. 2x=6과 다릅니다.",
            "5(x−2)는 괄호 안을 먼저: 8−2=6, 그다음 5×6=30이에요.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── R3 · 교정실 ─────────────────────────── */
        {
          id: "s1r3", no: "03", name: "교정실", nameEn: "THE PROOFING ROOM",
          topic: "등식의 성질 · 양팔저울", clock: "05:22", bg: "./assets/img/room-proof.jpg",
          enter: [
            { who: "narr", text: "(통로 끝, 교정실. 방 한가운데 커다란 양팔저울이 서 있고, 양쪽 접시가 비어 있다.)" },
            { who: "you", text: "교정 도구들이 전부 놓여 있네요. 인주, 도장, 붓." },
            { who: "narr", text: "(책상 너머에서 장갑 낀 손이 카드를 집어 든다. 서준이다.)" },
            { who: "seojun", text: "정 서기관. 제7서가의 미등록 항목입니다. 제가 가져가겠습니다." },
            { who: "you", text: "그 카드는 항목이 아닙니다." },
            { who: "seojun", text: "기록에 없으면, 항목입니다. 규칙 제12조." },
            { who: "you", text: "기록에 없으면, 사람이 아닙니까?" },
            { who: "seojun", text: "…" },
            { who: "narr", text: "(서준이 카드를 태우는 그릇 위에 손을 얹는다. 그릇 안에 재가 쌓여 있다.)" },
            { who: "seojun", text: "규칙대로 하겠습니다. …다만, 한 번은 기회를 드리죠." },
            { who: "you", text: "기회요?" },
            { who: "seojun", text: "교정실의 저울을 수평으로 세우십시오. 그러면 오늘은 태우지 않겠습니다." },
            { who: "you", text: "저울을요?" },
            { who: "seojun", text: "이 방의 저울은 식을 겁니다. 왼쪽에 식, 오른쪽에 값. 양쪽이 같아야 수평입니다." },
            { who: "pilju", text: "…저울이 수평이면, 양쪽에 같은 것을 더하거나 빼도 수평이야. 그게 등식의 성질이지." },
            { who: "you", text: "양쪽에 똑같이. 알겠습니다." },
            { who: "seojun", text: "한 가지만 기억하십시오. 한쪽만 움직이면, 약속이 깨집니다." },
          ],
          hotspots: [
            {
              id: "greatPan", x: 50, y: 46, label: "양팔저울", icon: "◈",
              lines: [
                { who: "narr", text: "놋쇠 저울. 왼쪽 접시에는 x 블록 두 개와 1짜리 추가 세 개가, 오른쪽 접시에는 11짜리 추가 하나가 놓여 있다." },
                { who: "narr", text: "접시를 움직이면 저울이 기운다. 지금은 수평이다 — 양쪽이 같다는 뜻이다." },
                { who: "pilju", text: "2x+3=11이야. …양쪽에서 3을 같이 빼면 2x=8. 그다음 양쪽을 2로 나누면 x=4." },
                { who: "you", text: "한쪽에서만 빼면 어떻게 되죠?" },
                { who: "pilju", text: "저울이 기울어. …그리고 문이 닫히지." },
              ],
              found: "양팔저울 — 2x+3=11. 양쪽에 같은 조작을 해야 수평이 된다.",
            },
            {
              id: "burnBowl", x: 82, y: 66, label: "카드를 태우는 그릇", icon: "◫",
              lines: [
                { who: "narr", text: "놋쇠 그릇 안에 재가 반쯤 쌓여 있다. 재 사이로 글자가 보이는 것 같아 손을 넣어 본다." },
                { who: "narr", text: "재는 전부 검고, 아무 글자도 읽히지 않는다. 이름이 타면 재도 이름을 잃는 것 같다." },
                { who: "you", text: "여기서 몇 장이나 탔죠?" },
                { who: "seojun", text: "…규칙에 따라 처리했습니다." },
              ],
              found: "카드를 태우는 그릇 — 재가 반쯤. 글자는 읽히지 않는다.",
            },
            {
              id: "gloves", x: 26, y: 74, label: "서준의 장갑", icon: "◍",
              lines: [
                { who: "narr", text: "서준의 흰 장갑. 손끝이 조금 닳아 있다. 카드를 만질 때마다 닳았을 것이다." },
                { who: "seojun", text: "장갑은 규정입니다. 종이를 맨손으로 만지면 기름이 묻습니다." },
                { who: "you", text: "규정을 많이 아시네요." },
                { who: "seojun", text: "규정이 있어야, 서고가 무너지지 않습니다." },
              ],
              found: "서준의 장갑 — 손끝이 닳아 있다.",
            },
            {
              id: "stampDesk", x: 60, y: 78, label: "도장 책상", icon: "▤",
              lines: [
                { who: "narr", text: "책상 위에 도장이 줄지어 있다. ‘등록’, ‘정리’, ‘폐기’, 그리고 마지막에 이름이 지워진 도장 하나." },
                { who: "you", text: "이 도장은 글자가 지워졌네요." },
                { who: "seojun", text: "…더는 쓰지 않습니다." },
              ],
              found: "도장 책상 — ‘등록·정리·폐기’, 그리고 이름이 지워진 도장.",
            },
            {
              id: "haneulCard", x: 40, y: 88, label: "빈 카드", icon: "▭",
              lines: [
                { who: "narr", text: "서준이 든 카드. 백지다. 카드 뒤에서 아주 희미하게 빛이 새어 나온다." },
                { who: "narr", text: "카드가 손에서 미세하게 떨린다. 누군가 카드 안에서 숨을 쉬는 것처럼." },
                { who: "you", text: "이 카드, 안에 뭔가 있어요." },
                { who: "seojun", text: "…항목입니다. 항목은 태웁니다." },
                { who: "you", text: "항목이 스스로 숨을 쉬는데요." },
              ],
              found: "빈 카드 — 뒤에서 희미한 빛이 샌다.",
            },
          ],
          gate: {
            clues: ["greatPan", "burnBowl"],
            nudge: [
              { who: "pilju", text: "저울부터. …어느 쪽에 뭐가 놓여 있는지 봐야지." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "panbalance",
            title: "양팔저울",
            sub: "THE EQUALITY SCALE",
            icon: "◈",
            lead: "왼쪽 접시에는 2x+3, 오른쪽 접시에는 11이 있습니다. 접시에서 추를 내리면 그쪽이 가벼워져 저울이 기웁니다. 양쪽에서 같은 만큼 내려야 수평이 됩니다. ① 양쪽에서 3을 빼서 2x=8로 만들고 ② 양쪽을 2로 나눠 x=4로 만드세요.",
            left: { x: 2, num: 3 },
            right: { x: 0, num: 11 },
            divide: 2,
            target: 4,
            oneSided: { who: "minjun", text: "한쪽만 빼면, 약속이 깨집니다. 등식은 양쪽이 같다는 약속이니까요 — 양쪽에서 같은 만큼 빼야 합니다." },
            stillNum: { who: "pilju", text: "…x 옆에 숫자가 아직 붙어 있어. 2x+3에서 3을 덜어내야지." },
            notDiv: { who: "pilju", text: "…2x야. x 하나를 남기려면 양쪽을 2로 나눠." },
            wrongX: { who: "pilju", text: "…검산해 봐. 2×4+3이 11이 되나." },
            solveLines: [
              { who: "seojun", text: "저울이 수평입니다. 2x+3=11, 2x=8, x=4." },
              { who: "you", text: "양쪽에서 같은 것을 빼고, 같은 것으로 나누면 등식은 그대로 유지돼요." },
              { who: "seojun", text: "…규칙대로 하셨습니다." },
              { who: "narr", text: "(서준이 카드를 내려놓는다. 아직 태우지 않았다.)" },
            ],
            explanation: `
              <h4>등식의 성질</h4>
              <p>등식은 <b>양쪽이 같다</b>는 약속입니다. 양변에 같은 수를 더하거나, 같은 수를 빼거나,
              같은 수로 나누어도(0이 아닌 수) 등식은 그대로 성립합니다.</p>
              <p>2x + 3 = 11<br>
              → 양변에서 3을 뺀다 : 2x = 8<br>
              → 양변을 2로 나눈다 : x = <b>4</b></p>
              <p>검산 : 2×4 + 3 = 8 + 3 = 11 ✓</p>
              <p>한쪽에서만 빼면 2x = 11처럼 양쪽이 달라져 등식이 깨집니다. 저울이 기우는 이유입니다.</p>
              <p class="answer-line">정답 — 2x+3=11 → 2x=8 → x=4</p>`,
          },
          hints: [
            "저울이 수평이면 양쪽이 같다는 뜻이에요. 양쪽에서 같은 만큼 빼면 다시 수평이 돼요.",
            "먼저 양쪽에서 3을 빼서 2x=8로 만들어 보세요. 접시마다 있는 추를 하나씩 내리면 됩니다.",
            "2x=8에서 양쪽을 2로 나누면 x=4예요. 검산하면 2×4+3=11입니다.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── R4 · 제5서가 ─────────────────────────── */
        {
          id: "s1r4", no: "04", name: "제5서가", nameEn: "SHELF 5",
          topic: "일차방정식 · 이항", clock: "05:28", bg: "./assets/img/room-shelf5.jpg",
          enter: [
            { who: "narr", text: "(교정실을 나오자 서가 하나가 통째로 돌아가며 길을 낸다. 안쪽에 제5서가가 있다.)" },
            { who: "you", text: "서가가 문처럼 돌아갔어. 이런 장치는 처음 봅니다." },
            { who: "pilju", text: "제5서가는 방정식을 묻는 곳이야. …x를 혼자 남기는 일." },
            { who: "you", text: "혼자 남기면, 그게 답이 되는 거죠." },
            { who: "pilju", text: "그래. 등식의 성질을 쓰면 돼. 어렵지 않아. …다만, 넘길 때 조심하고." },
            { who: "narr", text: "(서가 안쪽에서 종이 타는 냄새가 아주 조금 난다. 교정실 쪽이다.)" },
            { who: "you", text: "서준 씨가 아직 카드를 갖고 있겠죠." },
            { who: "pilju", text: "…오늘은 안 태울 거야. 저울이 수평이었으니까." },
            { who: "you", text: "선생님은 어떻게 아세요?" },
            { who: "pilju", text: "나는 3년 동안, 이 서고에서 안 태운 것만 세고 살았어." },
            { who: "narr", text: "(서가 벽에 낡은 시계가 걸려 있다. 05:28. 시계 옆에 방정식이 세 줄 새겨져 있다.)" },
            { who: "pilju", text: "문을 열려면 세 줄을 다 풀어야 해. …하나씩." },
          ],
          hotspots: [
            {
              id: "rotatingShelf", x: 52, y: 40, label: "돌아간 서가", icon: "◫",
              lines: [
                { who: "narr", text: "서가 옆면에 톱니가 있다. 바닥의 홈과 맞물려 돌아간다. 한 번 돌면 닫히지 않는다." },
                { who: "pilju", text: "이 문은 한 번만 열려. …뒤로 가면, 다시 돌아오지 못해." },
                { who: "you", text: "그럼 앞으로만 가야 하는 거네요." },
                { who: "pilju", text: "…인생도 그렇지. 대개." },
              ],
              found: "돌아간 서가 — 한 번 열리면 닫히지 않는다.",
            },
            {
              id: "archiveClock", x: 80, y: 24, label: "서고의 시계", icon: "◷",
              lines: [
                { who: "narr", text: "서고의 시계는 05:28. 초침이 59초에서 한 번 멈칫하고 다시 간다. 매 분마다." },
                { who: "narr", text: "시계 옆에 방정식 세 줄이 새겨져 있다. x+3=7 · 3x−5=16 · x/2+4=10." },
                { who: "pilju", text: "시계는 새벽 5시에서 6시 사이만 간다. …그 뒤로는 아무도 못 봤어." },
              ],
              found: "서고의 시계 — 05:28. 방정식 세 줄이 새겨져 있다.",
            },
            {
              id: "fiveMark", x: 22, y: 34, label: "제5서가 표찰", icon: "▤",
              lines: [
                { who: "narr", text: "표찰에 ‘제5서가’라고 적혀 있다. 숫자 5만 금박이 벗겨져 있다." },
                { who: "you", text: "5만 닳았네요. 누가 만진 것처럼." },
                { who: "pilju", text: "…사람들이 자주 세는 숫자야. 서가를 찾을 때, 특히." },
              ],
              found: "제5서가 표찰 — 숫자 5만 닳아 있다.",
            },
            {
              id: "quillCase", x: 34, y: 68, label: "깃펜 통", icon: "◍",
              lines: [
                { who: "narr", text: "책상 위 깃펜 통. 펜이 여러 자루 꽂혀 있고, 그중 하나만 잉크가 마르지 않았다." },
                { who: "pilju", text: "…그 펜은, 네 어머니가 쓰던 거야." },
                { who: "you", text: "어머니가요." },
                { who: "pilju", text: "서연. …정서연. 내가 잊을까 봐, 매일 아침에 부른다." },
                { who: "you", text: "…저는, 한 번도 못 불렀어요." },
                { who: "pilju", text: "…그럼, 오늘 불러라. 카드에 안 적혀도, 부르면 남는다." },
              ],
              found: "깃펜 통 — 어머니가 쓰던 펜. 이름은 정서연.",
            },
          ],
          gate: {
            clues: ["rotatingShelf", "archiveClock"],
            nudge: [
              { who: "pilju", text: "시계 옆에 적힌 세 줄부터 봐. …무엇을 풀어야 하는지 알아야지." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "multi",
            title: "방정식 세 줄",
            sub: "LINEAR EQUATIONS",
            icon: "◷",
            lead: "서고의 시계 옆에 새겨진 세 방정식을 차례로 푸세요. x 하나만 남기면 됩니다. 양변에 같은 조작을 하면 되고, 항을 옮길 때는 부호가 바뀝니다.",
            steps: [
              {
                type: "fields",
                lead: "x + 3 = 7 에서 x의 값은?",
                fields: [
                  { key: "a", label: "x + 3 = 7 의 해 (x)", answer: 4, width: 4,
                    traps: {
                      "10": { who: "minjun", text: "넘길 때는 부호가 바뀝니다. +3을 오른쪽으로 넘기면 −3이 됩니다. 7−3=4." },
                      "3": { who: "pilju", text: "…3을 그대로 뺐어. 양변에서 3을 빼면 7−3=4." },
                    } },
                ],
              },
              {
                type: "fields",
                lead: "3x − 5 = 16 에서 x의 값은?",
                fields: [
                  { key: "b", label: "3x − 5 = 16 의 해 (x)", answer: 7, width: 4,
                    traps: {
                      "11": { who: "pilju", text: "…먼저 −5를 넘겨. 양변에 5를 더하면 3x=21, 그다음 3으로 나눠." },
                      "21": { who: "pilju", text: "…거기서 한 번 더 나눠야 해. 3x=21이면 x=7." },
                      "3": { who: "pilju", text: "…21을 7로 나눴어. 3으로 나눠야 x 하나가 남아." },
                    } },
                ],
              },
              {
                type: "fields",
                lead: "x/2 + 4 = 10 에서 x의 값은?",
                fields: [
                  { key: "c", label: "x/2 + 4 = 10 의 해 (x)", answer: 12, width: 4,
                    traps: {
                      "3": { who: "minjun", text: "먼저 4를 빼고, 그다음 2를 곱하세요. 10−4=6, 6×2=12." },
                      "6": { who: "minjun", text: "6은 x/2입니다. x는 그 두 배, 12입니다." },
                      "8": { who: "minjun", text: "4를 넘길 때 부호를 바꿔야 합니다. 10−4=6, 그리고 양변에 2를 곱해 12." },
                    } },
                ],
              },
            ],
            wrong: { who: "pilju", text: "…양변에 같은 조작. 한 번에 하나씩." },
            solveLines: [
              { who: "pilju", text: "…4, 7, 12. 맞아." },
              { who: "you", text: "x가 혼자 남으면, 그게 답이 되는군요." },
              { who: "pilju", text: "그래. …방정식은 x를 가두는 일이야. 다른 건 다 밖으로 내보내고." },
              { who: "narr", text: "(서가 벽의 세 줄에 금빛이 돈다. 통로 끝에서 문 하나가 열린다.)" },
            ],
            explanation: `
              <h4>일차방정식 풀기</h4>
              <p>등식의 성질을 써서 <b>x 하나만 남깁니다</b>. 항을 다른 쪽으로 옮길 때는 부호가 바뀝니다(이항).</p>
              <p>· x + 3 = 7 → x = 7 − 3 = <b>4</b><br>
              · 3x − 5 = 16 → 3x = 16 + 5 = 21 → x = <b>7</b><br>
              · x/2 + 4 = 10 → x/2 = 10 − 4 = 6 → x = 6 × 2 = <b>12</b></p>
              <p>나눗셈이 있는 식은 <b>덧셈·뺄셈을 먼저 정리하고, 마지막에 곱셈</b>으로 x를 꺼냅니다.
              순서를 바꾸면 x/2 + 4 = 10에서 10÷2+4 같은 계산을 하게 되어 답이 틀립니다.</p>
              <p class="answer-line">정답 — 4 · 7 · 12</p>`,
          },
          hints: [
            "양변에 같은 수를 더하거나 빼면 등식이 유지돼요. 항을 넘기면 부호가 바뀝니다.",
            "3x−5=16은 먼저 양변에 5를 더해 3x=21로 만들고, 그다음 3으로 나눠요.",
            "x/2+4=10은 먼저 4를 빼서 x/2=6, 그다음 양변에 2를 곱해 x=12예요.",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── R5 · 제7서가 ─────────────────────────── */
        {
          id: "s1r5", no: "05", name: "제7서가", nameEn: "SHELF 7",
          topic: "항등식과 방정식", clock: "05:34", bg: "./assets/img/room-shelf7.jpg",
          enter: [
            { who: "narr", text: "(문을 지나자 벽이 책으로 막혀 있다. 그 벽에 똑같이 생긴 문 세 개가 나란히 서 있다.)" },
            { who: "you", text: "문이 세 개인데, 모양이 같습니다." },
            { who: "narr", text: "(가운데 문 옆, 책 사이에 낡은 책갈피를 끼우는 홈이 하나 파여 있다.)" },
            { who: "you", text: "책갈피를 끼우는 자리… 제1서가에서 주운 책갈피가 맞을 것 같아요." },
            { who: "pilju", text: "제7서가는 항등식의 방이야. …문마다 식이 하나씩 걸려 있어." },
            { who: "you", text: "항등식이요? 방정식이랑 다른 겁니까?" },
            { who: "pilju", text: "방정식은 x에 따라 참이 되기도 하고 아니기도 해. 항등식은 x가 뭐든 항상 참이야." },
            { who: "you", text: "항상 참이면, 문이 열린다는 거군요." },
            { who: "pilju", text: "그래. …그런데 이 방에는 함정이 하나 있어. 답이 없는 식도 문으로 세워 뒀어." },
            { who: "narr", text: "(책 뒤에서 조용한 기침 소리. 하얀 셔츠 소매가 책 사이로 보인다.)" },
            { who: "haneul", text: "…거기, 아저씨가 있어." },
            { who: "you", text: "누구세요?" },
            { who: "haneul", text: "하늘. …방금 붙은 이름이야." },
            { who: "you", text: "방금 붙었다고요?" },
            { who: "haneul", text: "응. 아까, 저기서. …아저씨가 불렀어." },
            { who: "you", text: "제가 부른 적은 없는데." },
            { who: "haneul", text: "…그럼, 하늘이 잘못 들었어." },
            { who: "narr", text: "(하늘은 자기 이름을 3인칭으로 부른다. 손에는 백지 카드가 들려 있다.)" },
            { who: "pilju", text: "…이 방의 문은 세 개야. 열리는 문은 두 개. 하나는 답이 없어서 닫혀 있어." },
            { who: "you", text: "답이 없는 식도 있습니까?" },
            { who: "pilju", text: "있어. …모든 수가 답인 식도, 답이 하나도 없는 식도." },
          ],
          hotspots: [
            {
              id: "threeDoors", x: 50, y: 40, label: "문 세 개", icon: "▯",
              lines: [
                { who: "narr", text: "문 A에는 2(x+1)=2x+2, 문 B에는 x+1=x, 문 C에는 2x+3=2x+3 이 걸려 있다." },
                { who: "narr", text: "A와 C는 나무결까지 같다. B만 손잡이가 닳아 있다. 누군가 여러 번 열려고 했던 것 같다." },
                { who: "pilju", text: "식을 정리해 봐. 양쪽이 완전히 같아지면 항등식이야. …x가 뭐든 참이지." },
                { who: "pilju", text: "정리했는데 1=0처럼 말이 안 되면, 그건 답이 없는 식이야. 불능이라고 해." },
              ],
              found: "문 세 개 — A: 2(x+1)=2x+2 · B: x+1=x · C: 2x+3=2x+3",
            },
            {
              id: "bookmarkSlot", x: 72, y: 56, label: "책갈피 홈", icon: "❖",
              need: "bookmark",
              needLines: [
                { who: "narr", text: "책 사이에 가느다란 홈이 파여 있다. 책갈피 크기와 정확히 맞는다." },
                { who: "pilju", text: "…뭔가 끼워야 해. 책갈피 같은 것." },
                { who: "you", text: "제1서가에서 주운 책갈피가 있어요." },
              ],
              lines: [
                { who: "narr", text: "(책갈피를 홈에 끼운다. 딸깍. 문 세 개의 촛불이 한꺼번에 밝아진다.)" },
                { who: "narr", text: "홈 아래에 글씨가 나타난다. ‘두 번 세운 문은, 한 번 열린다.’" },
                { who: "haneul", text: "…두 번?" },
                { who: "you", text: "A와 C가 같은 문이라는 뜻인가." },
              ],
              found: "책갈피 홈 — 끼우자 문 세 개의 촛불이 켜졌다. ‘두 번 세운 문은, 한 번 열린다.’",
            },
            {
              id: "chaeWonNote", x: 24, y: 66, label: "찢긴 쪽지", icon: "▤",
              lines: [
                { who: "narr", text: "책 사이에서 종이 한 조각이 나온다. 시장 장부에서 찢긴 것이다. 합이 −1인 줄이 있다." },
                { who: "narr", text: "그 옆에 누군가 손으로 ‘미상’이라고 적었다. 색인실 카드와 같은 필체다." },
                { who: "haneul", text: "미상? …하늘이야?" },
                { who: "you", text: "아직은. 이름을 붙이면, 당신이 됩니다." },
              ],
              found: "찢긴 쪽지 — EP02 시장 장부. ‘미상’이라는 같은 필체.",
            },
            {
              id: "candleRow", x: 88, y: 36, label: "문 옆 촛불", icon: "◍",
              lines: [
                { who: "narr", text: "문 사이마다 촛불이 하나씩. A와 C의 촛불은 짧고, B의 촛불만 길다." },
                { who: "pilju", text: "B의 촛불은 3년 동안 한 번도 안 꺼졌어. …아무도 못 열었으니까." },
              ],
              found: "문 옆 촛불 — B의 촛불만 길다. 3년 동안 못 열었다.",
            },
          ],
          gate: {
            clues: ["threeDoors", "bookmarkSlot"],
            nudge: [
              { who: "pilju", text: "문에 걸린 식부터 읽어. …정리해 보면 답이 보여." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다. 책갈피 홈이 비어 있다.)" },
            ],
          },
          puzzle: {
            type: "multi",
            title: "항등식의 방",
            sub: "THE ROOM OF IDENTITIES",
            icon: "▯",
            lead: "세 문에 걸린 식을 판정하세요. ① 2(x+1)을 전개한 식 ② 2(x+1)=2x+2는 어떤 식인가 ③ x+1=x는 어떤 식인가 ④ 실제로 열리는 문은 몇 개인가.",
            steps: [
              {
                type: "choice",
                lead: "문 A의 왼쪽, 2(x+1)을 괄호를 풀어 쓰면?",
                prompt: "2(x+1) = ?",
                options: [
                  { text: "2x + 2", ok: true },
                  { text: "2x + 1", who: "minjun", text: "괄호 안 전체에 2를 곱해야 합니다. 2×x와 2×1 둘 다요." },
                  { text: "x + 2", who: "minjun", text: "2×x가 빠졌습니다. 2x+2입니다." },
                ],
              },
              {
                type: "choice",
                lead: "그래서 2(x+1) = 2x+2 는 어떤 식인가요?",
                prompt: "2(x+1) = 2x+2",
                options: [
                  { text: "항등식 — x가 어떤 수든 항상 참", ok: true },
                  { text: "방정식 — x가 특정한 수일 때만 참", who: "pilju", text: "…양쪽이 완전히 같아졌어. x가 뭐든 참이야. 그게 항등식이지." },
                  { text: "불능 — 만족하는 x가 없다", who: "pilju", text: "…답이 없는 게 아니야. 모든 수가 답이야." },
                ],
              },
              {
                type: "choice",
                lead: "문 B의 x+1 = x 는 어떤 식인가요?",
                prompt: "x + 1 = x",
                options: [
                  { text: "항등식 — 모든 수가 답", who: "minjun", text: "x를 정리하면 1=0이 됩니다. 참이 될 수 없는 식입니다." },
                  { text: "불능 — 만족하는 x가 없다", ok: true },
                  { text: "방정식 — x=1", who: "minjun", text: "x=1을 넣으면 2=1이 됩니다. 성립하지 않습니다." },
                ],
              },
              {
                type: "fields",
                lead: "A와 C는 같은 문입니다. 실제로 열리는 문은 모두 몇 개인가요?",
                fields: [
                  { key: "doors", label: "열리는 문의 수 (개)", answer: 2, width: 3,
                    traps: {
                      "3": { who: "pilju", text: "…B는 답이 없어. 열리지 않아." },
                      "1": { who: "pilju", text: "…A와 C, 둘 다 항등식이야. 두 개야." },
                    } },
                ],
              },
            ],
            wrong: { who: "pilju", text: "…정리해 봐. 양쪽이 같아지는지, 말이 안 되는지." },
            solveLines: [
              { who: "pilju", text: "…A와 C는 항등식, B는 불능. 열리는 문은 두 개." },
              { who: "you", text: "같은 문을 두 번 세운 셈이군요." },
              { who: "pilju", text: "…그래도 틀리지는 않았어. 같은 말을 두 번 한 것뿐이지." },
              { who: "narr", text: "(A문과 C문이 동시에 열린다. 두 문 뒤로 같은 방이 보인다.)" },
              { who: "haneul", text: "…두 개가, 같은 방이야." },
              { who: "you", text: "그래. 같은 방을 두 번 세워 둔 거야." },
            ],
            explanation: `
              <h4>항등식과 방정식, 그리고 불능</h4>
              <p>식을 정리했을 때 <b>양쪽이 완전히 같아지면 항등식</b>입니다. x에 어떤 수를 넣어도 참입니다.</p>
              <p>· 2(x+1) = 2x+2 → 2x+2 = 2x+2 → <b>항등식</b> (모든 수가 답)<br>
              · 2x+3 = 2x+3 → <b>항등식</b><br>
              · x+1 = x → 1 = 0 → <b>불능</b> (만족하는 x가 없음)</p>
              <p>방정식은 <b>특정한 x에서만</b> 참이 되는 식입니다. 2x+3=11은 x=4일 때만 참이므로 방정식입니다.
              항등식은 ‘답이 모든 수’이고, 불능은 ‘답이 없음’입니다.</p>
              <p class="answer-line">정답 — 2x+2 · 항등식 · 불능 · 2개</p>`,
          },
          hints: [
            "괄호를 풀면 2(x+1)=2x+2예요. 양쪽이 완전히 같아지면 항등식입니다.",
            "x+1=x를 정리하면 1=0이 돼요. 참이 될 수 없으니 답이 없습니다(불능).",
            "A와 C는 둘 다 항등식, B는 불능이에요. 열리는 문은 2개입니다.",
          ],
          next: "s1r6",
        },

        /* ─────────────────────────── R6 · 이름의 방 ─────────────────────────── */
        {
          id: "s1r6", no: "06", name: "이름의 방", nameEn: "THE ROOM OF NAMES",
          topic: "방정식의 해 · 이름을 붙이는 일", clock: "05:40", bg: "./assets/img/room-name.jpg",
          enter: [
            { who: "narr", text: "(두 문이 같은 방으로 이어진다. 둥근 천장, 벽면을 가득 채운 빈 명판, 가운데 돌 단 하나.)" },
            { who: "narr", text: "(단 위에 백지 카드가 놓여 있다. 위에서 새벽빛이 내려온다.)" },
            { who: "you", text: "여기가 이름의 방." },
            { who: "haneul", text: "…여긴, 하늘이 숨던 곳이야." },
            { who: "you", text: "3년 동안?" },
            { who: "haneul", text: "응. 이름이 없으면, 서고가 하늘을 못 찾아. 그래서 여기 있었어." },
            { who: "narr", text: "(하늘의 손이 종이처럼 얇아져 있다. 빛이 손끝을 통과한다.)" },
            { who: "you", text: "손이… 비쳐 보여요." },
            { who: "haneul", text: "응. 조금씩. …이름을 못 얻으면, 다 사라져." },
            { who: "pilju", text: "…이 방의 자물쇠는 셋이야. 이름의 글자마다 식이 하나씩." },
            { who: "you", text: "이름의 글자를 식으로 얻는다고요?" },
            { who: "pilju", text: "그래. 해가 글자가 돼. …마지막 글자는, 해가 아니라 ‘모든 수’지만." },
            { who: "you", text: "무슨 뜻이죠?" },
            { who: "pilju", text: "…풀면 알게 돼." },
            { who: "narr", text: "(단 위 카드 옆에 세 줄이 금으로 새겨진다.)" },
            { who: "narr", text: "(하 — 2x−1=7 / 늘 — 3x+2=2x+9 / 마지막 — x+x+x=3x)" },
            { who: "haneul", text: "…하늘, 이거 알아. 마지막은, 답이 하나가 아니야." },
          ],
          hotspots: [
            {
              id: "pedestal", x: 50, y: 58, label: "돌 단의 카드", icon: "▭",
              need: "blankCard",
              needLines: [
                { who: "narr", text: "백지 카드가 돌 단 위에 놓여 있다. 이름을 적을 칸이 비어 있다." },
                { who: "pilju", text: "…적을 카드가 있어야 해. 색인실에서 한 장 챙겨 왔지." },
                { who: "you", text: "백지 카드, 여기 있습니다." },
              ],
              lines: [
                { who: "narr", text: "백지 카드가 돌 단 위에 놓여 있다. 만지면 아주 따뜻하다." },
                { who: "narr", text: "카드 옆에 세 줄의 식이 금으로 새겨져 있다. 해가 글자가 된다고 한다." },
                { who: "pilju", text: "적는 사람이 있어야 남아. …네가 적어." },
                { who: "you", text: "제가요." },
                { who: "pilju", text: "이름을 붙이는 건, 서기관의 일이야." },
              ],
              found: "돌 단의 백지 카드 — 이름을 적는 칸이 비어 있다.",
            },
            {
              id: "namePlates", x: 78, y: 34, label: "빈 명판들", icon: "▧",
              lines: [
                { who: "narr", text: "벽마다 명판이 하나씩. 전부 비어 있고, 크기가 제각각이다. 이름 길이만큼 자리가 다르다." },
                { who: "haneul", text: "…저기, 하늘 자리도 있어." },
                { who: "narr", text: "(하늘이 가리킨 명판은 두 글자 크기다. 아직 비어 있다.)" },
              ],
              found: "빈 명판들 — 두 글자 크기의 빈 자리 하나.",
            },
            {
              id: "haneulHand", x: 30, y: 70, label: "하늘의 손", icon: "◍",
              lines: [
                { who: "narr", text: "하늘의 손끝이 거의 투명하다. 새벽빛이 손을 지나 바닥에 닿는다." },
                { who: "haneul", text: "…하늘, 이제 조금 무서워." },
                { who: "you", text: "조금만 기다려요. 지금 이름을 찾을게요." },
                { who: "haneul", text: "응. …하늘, 여기 있을게." },
              ],
              found: "하늘의 손 — 손끝이 투명해지고 있다. 시간이 없다.",
            },
            {
              id: "dawnHole", x: 50, y: 18, label: "위의 둥근 창", icon: "◎",
              lines: [
                { who: "narr", text: "천장의 둥근 구멍으로 새벽빛이 내려온다. 5시 40분. 서고 위의 하늘이 조금 밝아지고 있다." },
                { who: "pilju", text: "…서고는 5시 40분에 하루를 접어. 그 전에 이름을 붙여야 해." },
              ],
              found: "둥근 창 — 05:40. 서고가 하루를 접는 시각.",
            },
          ],
          gate: {
            clues: ["pedestal", "haneulHand"],
            nudge: [
              { who: "pilju", text: "…카드부터. 그리고 하늘을 봐. 시간이 없어." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "final",
            title: "이름의 세 글자",
            sub: "THE NAME",
            icon: "✦",
            lead: "이름의 글자를 식의 해로 얻으세요. ① 2x−1=7의 해가 ‘하’ ② 3x+2=2x+9의 해가 ‘늘’ ③ 마지막 글자는 식을 정리해 판정합니다. 세 칸을 채우고 마지막 글자를 고르세요.",
            fields: [
              { key: "ha", label: "2x − 1 = 7 의 해 (하)", answer: 4, width: 4,
                traps: {
                  "3": { who: "minjun", text: "−1을 넘기면 +1이 됩니다. 2x=8, x=4." },
                  "8": { who: "minjun", text: "2x=8까지만 했습니다. 양변을 2로 나눠야 x 하나가 남습니다." },
                } },
              { key: "neul", label: "3x + 2 = 2x + 9 의 해 (늘)", answer: 7, width: 4,
                traps: {
                  "11": { who: "pilju", text: "…양변에서 2x를 빼면 x+2=9야. 그러면 x=7." },
                  "2": { who: "pilju", text: "…9−2=7이야. x는 7." },
                  "9": { who: "pilju", text: "…왼쪽의 +2를 넘겨야 해. x=9−2=7." },
                } },
            ],
            line: {
              prompt: "세 번째 글자 — x + x + x = 3x 를 정리하면?",
              options: [
                { text: "x = 1", who: "pilju", text: "…정리하면 3x=3x야. 양쪽이 완전히 같아." },
                { text: "모든 수 — 항등식", ok: true },
                { text: "답이 없다 — 불능", who: "pilju", text: "…답이 없는 게 아니야. 모든 수가 답이야." },
              ],
            },
            writer: {
              prompt: "카드에 이름을 적는 사람은?",
              options: [
                { text: "민준", ok: true },
                { text: "한서준", who: "seojun", text: "…저는 이름을 지우는 일만 해 왔습니다. 적는 일은 서기관의 몫입니다." },
                { text: "장필주", who: "pilju", text: "…나는 3년 동안 이름을 불러 왔어. 적는 건 네 차례야." },
              ],
            },
            wrong: { who: "pilju", text: "…하나씩. 양변에 같은 조작을." },
            solveLines: [
              { who: "you", text: "하 — 4. 늘 — 7. 그리고 마지막은… 모든 수." },
              { who: "you", text: "이름은, 값이 아니야." },
              { who: "narr", text: "(백지 카드 위로 금빛 글씨가 천천히 올라온다. ‘하늘’.)" },
              { who: "narr", text: "(서고의 모든 책등에 이름이 한 줄씩 생긴다. 금박이 파인 자리를 채운다.)" },
              { who: "haneul", text: "…하늘, 이제 여기 있어?" },
              { who: "you", text: "응. 이제 여기 있어요." },
              { who: "pilju", text: "…이름을 부르면, 남는다. 그 말은, 내가 3년 동안 혼자 한 말이었어." },
            ],
            explanation: `
              <h4>방정식의 해, 그리고 ‘모든 수’</h4>
              <p>· 2x − 1 = 7 → 2x = 8 → x = <b>4</b> (글자 ‘하’)<br>
              · 3x + 2 = 2x + 9 → 양변에서 2x를 빼면 x + 2 = 9 → x = <b>7</b> (글자 ‘늘’)</p>
              <p>· x + x + x = 3x → 3x = 3x. 양변이 완전히 같으므로 <b>항등식</b>입니다.
              해가 하나로 정해지지 않고 <b>모든 수</b>가 답이 됩니다.</p>
              <p>그래서 세 번째 글자는 ‘값’이 아닙니다. 이름은 숫자로 정해지는 것이 아니라,
              부르는 사람이 정하는 것이라는 뜻입니다.</p>
              <p class="answer-line">정답 — 하: 4 · 늘: 7 · 마지막: 모든 수(항등식) · 적는 사람: 민준</p>`,
          },
          hints: [
            "2x−1=7은 양변에 1을 더해 2x=8, 그다음 2로 나눠 x=4예요.",
            "3x+2=2x+9는 양변에서 2x를 빼면 x+2=9. 그래서 x=7이에요.",
            "x+x+x=3x는 정리하면 3x=3x, 항등식이에요. 해가 ‘모든 수’라는 뜻입니다.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "이름을 부르면, 남는다",
        bg: "./assets/img/ending.jpg",
        letterTitle: "하늘의 카드",
        letter: [
          "이름: 하늘",
          "",
          "적은 사람: 정민준",
          "적은 시각: 새벽 5시 40분",
          "",
          "비고 — 이 이름은 값이 아니다.",
          "x가 무엇이든 참인 식에서 왔다.",
          "그러므로 x가 무엇이든, 이 이름은 남는다.",
          "",
          "— 이름의 서고, 색인 제7서가",
        ],
        note: "어머니의 카드는 여전히 백지다. 필주가 창을 열자 서고 위로 하늘이 보였다. 그리고 책갈피에 적힌 (4, 12) — 누군가의 마지막 항로가 아직 남아 있다. 2단계에서 제0서가가 열립니다.",
        outro: "책등마다 이름이 한 줄씩 생겼다. 하늘은 자기 이름을 손끝으로 읽었다. 민준은 어머니의 카드를 꺼내 보았다. 여전히 백지였다. 그는 웃고, 카드를 책 사이에 끼웠다.",
      },
      recap: [
        { title: "문자의 사용", body: "모르는 수는 x로 두고, 아는 수는 숫자로. ‘x의 2배보다 3 큰 수’ → 2x+3." },
        { title: "괄호의 뜻", body: "‘x에서 5를 뺀 수의 3배’ → 3(x−5). 괄호를 풀면 3x−15이며, 3x−5와 다르다." },
        { title: "식의 값", body: "문자 자리에 수를 넣어 계산. 2x+5(x=3)=11, 5(x−2)(x=8)=30." },
        { title: "등식의 성질", body: "양변에 같은 수를 더하거나 빼거나 나누어도 등식은 유지된다. 2x+3=11 → 2x=8 → x=4." },
        { title: "일차방정식", body: "이항하면 부호가 바뀐다. 3x−5=16 → 3x=21 → x=7." },
        { title: "항등식과 불능", body: "양변이 같아지면 항등식(모든 수), 1=0처럼 되면 불능(답 없음)." },
      ],
    },

    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 제0서가",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 05:42", name: "제0서가", topic: "지워진 이름의 지하 서고" },
      rooms: [
        /* ─────────────────────────── S2-R1 · 제0서가 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "제0서가", nameEn: "SHELF 0",
          topic: "분배법칙 · x²과 2x · 이항", clock: "05:42", bg: "./assets/img/room-zero.jpg",
          enter: [
            { who: "narr", text: "(이름의 방 바닥이 열린다. 돌계단이 지하로 이어진다. 물소리가 올라온다.)" },
            { who: "you", text: "이름의 방 아래에, 또 서고가 있었어." },
            { who: "pilju", text: "제0서가야. …지워진 이름들이 가는 곳." },
            { who: "haneul", text: "하늘, 여기 알아. …여기서 3년을, 조금씩 지나갔어." },
            { who: "you", text: "여기서 지냈다고요?" },
            { who: "haneul", text: "응. 이름이 없으면, 위로는 못 올라가. …벽에 하늘 자리가 있어." },
            { who: "narr", text: "(계단을 내려서자 벽이 보인다. 카드가 아니라, 벽에 이름이 새겨져 있다. 대부분 지워졌다.)" },
            { who: "you", text: "이름이 전부 파여 있어. 지운 게 아니라, 떼어낸 것처럼." },
            { who: "pilju", text: "…떼어낸 거야. 정리자들이." },
            { who: "haneul", text: "어두워. …하늘은 여기서, 잘 안 보여." },
            { who: "narr", text: "(벽에 등잔 하나가 걸려 있다. 심지가 말라 있다. 기름은 남아 있다.)" },
            { who: "pilju", text: "등잔을 챙겨. …이 아래에서는 빛이 있어야 벽을 읽어." },
            { who: "haneul", text: "그리고, 여기선 식이 자꾸 틀려. 하늘이 틀리는 게 아니라, 서고가 틀린 답을 보여 줘." },
            { who: "you", text: "틀린 답을 보여 준다고요?" },
            { who: "haneul", text: "응. 하늘이 제일 많이 틀리는 답. …그게 벽에 새겨져 있어." },
            { who: "pilju", text: "…제0서가는 그런 곳이야. 사람이 자주 하는 실수를 벽에 새겨 두고, 그걸 정답처럼 내밀지." },
          ],
          hotspots: [
            {
              id: "stairDown", x: 72, y: 26, label: "내려온 계단", icon: "◫",
              lines: [
                { who: "narr", text: "돌계단. 12칸. 올라가면 이름의 방이지만, 계단 위는 이미 흐릿하다." },
                { who: "pilju", text: "…올라가는 길은 곧 닫혀. 내려온 이상, 끝까지 가야 해." },
              ],
              found: "내려온 계단 — 12칸. 위로 가는 길은 곧 닫힌다.",
            },
            {
              id: "wetWall", x: 22, y: 46, label: "젖은 벽", icon: "▯",
              lines: [
                { who: "narr", text: "벽에 물이 흥건하다. 손을 대면 손자국이 남고, 손을 떼면 사라진다." },
                { who: "narr", text: "손자국 아래에 이름이 하나 걸려 있다. ‘정서연’. 아주 얕게 파여 있다." },
                { who: "you", text: "…어머니 이름이에요." },
                { who: "haneul", text: "아저씨가, 불렀어?" },
                { who: "you", text: "아니. 아직은." },
              ],
              found: "젖은 벽 — ‘정서연’이 아주 얕게 파여 있다.",
            },
            {
              id: "lampHook", x: 84, y: 62, label: "말라붙은 등잔", icon: "◍",
              lines: [
                { who: "narr", text: "벽에 걸린 등잔. 심지가 새까맣고, 기름은 절반 남아 있다." },
                { who: "pilju", text: "…불을 붙여. 여기 벽은 빛이 있어야 읽혀." },
                { who: "narr", text: "(등잔을 내려 소지품에 넣는다. 손에 기름 냄새가 남는다.)" },
              ],
              found: "서고 등잔 — 제0서가의 벽을 읽으려면 필요하다.",
              give: "lamp",
            },
            {
              id: "waterFloor", x: 44, y: 82, label: "물바닥", icon: "◎",
              lines: [
                { who: "narr", text: "바닥에 물이 얕게 고여 있다. 발소리가 두 번씩 들린다." },
                { who: "haneul", text: "…소리가 두 개야. 하나는 늘 하늘 거야." },
                { who: "you", text: "무서웠겠다." },
                { who: "haneul", text: "응. …근데 여기, 따뜻해. 조금." },
              ],
              found: "물바닥 — 발소리가 두 번씩. 하늘은 여기가 따뜻하다고 한다.",
            },
            {
              id: "chiselLedge", x: 62, y: 58, label: "끌이 놓인 턱", icon: "▤",
              lines: [
                { who: "narr", text: "벽 턱에 끌과 망치가 놓여 있다. 끌날이 무디다. 아주 여러 번 쓴 것 같다." },
                { who: "narr", text: "턱 아래로 돌가루가 쌓여 있다. 누군가 여기서 오래, 이름을 떼어냈다." },
                { who: "pilju", text: "…정리자들이 쓰던 거야. 이름을 떼는 데는, 끌이 필요하니까." },
              ],
              found: "끌이 놓인 턱 — 이름을 떼어낸 도구. 무디다.",
            },
          ],
          gate: {
            clues: ["stairDown", "wetWall", "lampHook"],
            nudge: [
              { who: "pilju", text: "…등잔부터. 그리고 벽을 봐. 뭐가 파여 있는지." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "multi",
            title: "틀린 답이 새겨진 벽",
            sub: "THE WALL OF WRONG ANSWERS",
            icon: "▤",
            lead: "벽에 새겨진 세 문제를 풀세요. 서고는 자주 틀리는 답을 정답처럼 내밀지만, 정답은 하나입니다. ① 3(x−5)를 전개하면 ② x=3일 때 x²+1의 값 ③ x+3=7의 해.",
            steps: [
              {
                type: "choice",
                lead: "3(x − 5) 를 괄호를 풀어 쓰면?",
                prompt: "3(x − 5) = ?",
                options: [
                  { text: "3x − 5", who: "minjun", text: "괄호 안 전체에 3을 곱해야 합니다. 3×x와 3×(−5) 둘 다요. 5만 그대로 두면 틀립니다." },
                  { text: "3x − 15", ok: true },
                  { text: "3x + 15", who: "minjun", text: "(−5)×3 = −15입니다. 부호가 반대가 되었습니다." },
                ],
              },
              {
                type: "fields",
                lead: "x = 3 일 때, x² + 1 의 값은? (서고는 7이라고 적어 두었습니다.)",
                fields: [
                  { key: "sq", label: "x² + 1 의 값 (x = 3)", answer: 10, width: 4,
                    traps: {
                      "7": { who: "seojun", text: "벽에 새겨진 7은 x²을 2x로 본 답입니다. x²은 3×3=9, 9+1=10." },
                      "6": { who: "seojun", text: "x²은 3+3이 아니라 3×3입니다." },
                      "9": { who: "seojun", text: "+1을 더해야 합니다. 9+1=10." },
                    } },
                ],
              },
              {
                type: "fields",
                lead: "x + 3 = 7 의 해는? (서고는 10이라고 적어 두었습니다.)",
                fields: [
                  { key: "move", label: "x + 3 = 7 의 해 (x)", answer: 4, width: 4,
                    traps: {
                      "10": { who: "minjun", text: "이항할 때 부호가 바뀝니다. +3을 넘기면 −3이 되어 7−3=4입니다. 10은 더한 값입니다." },
                      "3": { who: "minjun", text: "3을 그대로 옮겼습니다. 넘기면 −3이 됩니다." },
                    } },
                ],
              },
            ],
            wrong: { who: "pilju", text: "…벽이 시키는 대로 쓰지 마. 직접 계산해." },
            solveLines: [
              { who: "you", text: "3x−15, 10, 그리고 4." },
              { who: "haneul", text: "…벽에 새겨진 답이랑 다르네." },
              { who: "pilju", text: "그래. …서고는 네가 자주 틀리는 답을 기억해. 그게 제일 무서운 벽이야." },
              { who: "narr", text: "(벽의 세 줄이 물에 번지며 지워진다. 안쪽 통로가 열린다.)" },
            ],
            explanation: `
              <h4>자주 틀리는 세 가지</h4>
              <p><b>① 분배법칙</b> — 3(x−5) = 3×x + 3×(−5) = <b>3x − 15</b>.
              괄호 안의 <b>모든 항</b>에 3을 곱합니다. 5에만 곱하지 않으면 3x−5가 되어 틀립니다.</p>
              <p><b>② x²과 2x</b> — x²은 x를 두 번 <b>곱한</b> 수(3×3=9), 2x는 두 번 <b>더한</b> 수(3+3=6)입니다.
              x=3일 때 x²+1 = 9+1 = <b>10</b>.</p>
              <p><b>③ 이항</b> — 항을 반대쪽으로 넘길 때는 <b>부호가 바뀝니다</b>. x+3=7 → x = 7−3 = <b>4</b>.</p>
              <p class="answer-line">정답 — 3x−15 · 10 · 4</p>`,
          },
          hints: [
            "3(x−5)는 괄호 안 모든 항에 3을 곱해요. 3×x와 3×(−5) 둘 다요.",
            "x²은 곱한 수, 2x는 더한 수예요. x=3이면 x²=9, 2x=6입니다.",
            "이항하면 부호가 바뀝니다. x+3=7에서 3을 넘기면 x=7−3=4예요.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── S2-R2 · 벽의 이름 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "벽의 이름", nameEn: "THE WALL OF NAMES",
          topic: "일차식의 계산 · 나눗셈 순서 · 항등식 판별", clock: "05:46", bg: "./assets/img/room-wall.jpg",
          enter: [
            { who: "narr", text: "(안쪽 통로. 벽이 사방으로 이어지고, 명판 자리가 수백 개 파여 있다.)" },
            { who: "you", text: "여기는… 벽 전체가 색인입니다." },
            { who: "pilju", text: "제0서가의 벽이야. 이름이 떼어진 자리마다, 그 사람이 남긴 식이 하나씩 새겨져 있어." },
            { who: "haneul", text: "…어두워서 안 보여." },
            { who: "narr", text: "(등잔에 불을 붙인다. 벽이 천천히 드러난다. 파인 자리마다 식이 하나씩.)" },
            { who: "you", text: "이걸 다 읽어야 합니까?" },
            { who: "pilju", text: "아니. 네 이름이 있는 자리만. …정서연 자리 옆에, 네 자리가 있어." },
            { who: "you", text: "제 자리요?" },
            { who: "pilju", text: "서기관은 서고에 이름이 있어. …3년 전에, 네 자리도 조금 파였어." },
            { who: "haneul", text: "…아저씨 자리, 여기야." },
            { who: "narr", text: "(하늘이 벽의 한 자리를 손끝으로 짚는다. 그 옆에 ‘정서연’이 있고, 그 옆이 비어 있다.)" },
            { who: "you", text: "제 자리가 비어 있는데요." },
            { who: "pilju", text: "…네 이름은 아직 안 떼였어. 대신, 식이 걸려 있지." },
            { who: "pilju", text: "벽은 네가 자주 틀리는 식으로 너를 붙잡아. …하나씩 풀어." },
            { who: "haneul", text: "하늘, 여기서 두 번 틀렸어. …같은 자리에서." },
            { who: "you", text: "이번엔 다르게 풀게." },
          ],
          hotspots: [
            {
              id: "wallNames", x: 46, y: 42, label: "새겨진 이름들", icon: "▯",
              need: "lamp",
              needLines: [
                { who: "narr", text: "벽이 어둡다. 파인 자리만 겨우 손으로 만져진다. 글씨는 보이지 않는다." },
                { who: "haneul", text: "…빛이 있어야 읽혀. 하늘은 여기서 늘 손으로 더듬었어." },
                { who: "you", text: "제0서가에서 챙긴 등잔을 써야겠어." },
              ],
              lines: [
                { who: "narr", text: "(등잔을 벽 가까이 든다. 파인 자리마다 식이 드러난다.)" },
                { who: "narr", text: "3(x−5) · x+3=7 · x/2+4=10 · 2x+5x · x²+1 … 이름 대신 식이 새겨져 있다." },
                { who: "pilju", text: "이름을 떼고 나면, 그 사람이 남긴 셈만 남아. …그게 그 사람의 흔적이야." },
              ],
              found: "벽의 이름들 — 이름 자리에 식이 새겨져 있다. 3(x−5) · x+3=7 · x/2+4=10 · 2x+5x · x²+1",
            },
            {
              id: "chiselMarks", x: 20, y: 32, label: "끌 자국", icon: "◫",
              lines: [
                { who: "narr", text: "이름이 떼어진 자리는 네모가 아니다. 한쪽이 깊고, 한쪽이 얕다. 손이 떨렸던 것 같다." },
                { who: "you", text: "일정하게 파이지 않았어요." },
                { who: "pilju", text: "…떼는 사람도, 사람이야." },
                { who: "haneul", text: "아저씨 손이, 기억해." },
              ],
              found: "끌 자국 — 한쪽이 깊고 한쪽이 얕다. 손이 떨렸다.",
            },
            {
              id: "hollowRecess", x: 76, y: 52, label: "우묵한 자리", icon: "▧",
              lines: [
                { who: "narr", text: "벽 한가운데, 유난히 깊은 우묵한 자리가 있다. 이름 두 글자 크기다." },
                { who: "haneul", text: "…여기, 하늘 자리." },
                { who: "you", text: "이름이 떼어진 게 아니라, 애초에 안 새겨진 것 같아요." },
                { who: "pilju", text: "…기록이 없으면, 새길 수도 없어. 그게 이 서고의 법칙이야." },
              ],
              found: "우묵한 자리 — 이름 두 글자 크기. 애초에 새겨지지 않았다.",
            },
            {
              id: "seojunNotebook", x: 88, y: 70, label: "떨어진 수첩", icon: "▤",
              lines: [
                { who: "narr", text: "물 위에 수첩 한 권이 떨어져 있다. 표지에 ‘정리 — 3년’이라고 적혀 있다." },
                { who: "narr", text: "페이지마다 이름이 하나씩. 전부 태운 카드의 이름이다. 마지막 장에 ‘정서연’이 있다." },
                { who: "you", text: "서준 씨가… 지운 이름을 다 적어 두었어요." },
                { who: "pilju", text: "…그래. 저 아이는, 규칙을 지키면서 규칙 밖의 일을 해." },
                { who: "haneul", text: "…아저씨가, 하늘 이름도 적었어?" },
                { who: "pilju", text: "…찾아봐. 마지막 장." },
              ],
              found: "서준의 수첩 — 태운 카드의 이름들. 마지막 장에 ‘정서연’. 하늘의 이름은 아직 없다.",
            },
          ],
          gate: {
            clues: ["wallNames", "chiselMarks"],
            nudge: [
              { who: "haneul", text: "…불을 켜야 해. 안 보이면, 벽을 못 읽어." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "multi",
            title: "벽의 네 식",
            sub: "THE WALL'S FOUR EQUATIONS",
            icon: "▯",
            lead: "벽에 새겨진 네 식을 차례로 풀세요. ① 3(x−5)를 전개했을 때 x의 계수와 상수항 ② x/2+4=10의 해 ③ 2x+5x를 간단히 ④ x=3일 때 x²+1.",
            steps: [
              {
                type: "fields",
                lead: "3(x − 5) = 3x + □ 입니다. □에 들어갈 수는? (괄호를 풀었을 때의 상수항)",
                fields: [
                  { key: "c", label: "3(x − 5) = 3x + □ 의 □", answer: -15, width: 4,
                    traps: {
                      "-5": { who: "minjun", text: "5에만 3을 곱하지 않았습니다. (−5)×3 = −15입니다." },
                      "15": { who: "minjun", text: "(−5)×3 = −15입니다. 부호를 확인하세요." },
                      "5": { who: "minjun", text: "괄호 안 전체에 3을 곱합니다. (−5)×3 = −15." },
                    } },
                ],
              },
              {
                type: "fields",
                lead: "x/2 + 4 = 10 의 해는?",
                fields: [
                  { key: "b", label: "x/2 + 4 = 10 의 해 (x)", answer: 12, width: 4,
                    traps: {
                      "3": { who: "minjun", text: "먼저 4를 빼고, 그다음 2를 곱하세요. 10−4=6, 6×2=12." },
                      "6": { who: "minjun", text: "6은 x/2입니다. x는 그 두 배, 12." },
                      "28": { who: "minjun", text: "순서가 바뀌었습니다. 나눗셈을 먼저 풀면 안 됩니다. 4를 먼저 빼세요." },
                    } },
                ],
              },
              {
                type: "choice",
                lead: "2x + 5x 를 간단히 하면?",
                prompt: "2x + 5x = ?",
                options: [
                  { text: "7x", ok: true },
                  { text: "7x²", who: "minjun", text: "더할 때는 문자가 그대로 남습니다. 곱할 때만 x²이 됩니다." },
                  { text: "10x", who: "minjun", text: "2+5=7입니다. 계수끼리 더하세요." },
                ],
              },
              {
                type: "fields",
                lead: "x = 3 일 때, x² + 1 의 값은?",
                fields: [
                  { key: "d", label: "x² + 1 의 값 (x = 3)", answer: 10, width: 4,
                    traps: {
                      "7": { who: "seojun", text: "x²을 2x로 보셨습니다. 3×3=9, 9+1=10." },
                      "6": { who: "seojun", text: "x²은 3+3이 아니라 3×3입니다." },
                    } },
                ],
              },
            ],
            wrong: { who: "pilju", text: "…벽이 아니라, 식을 봐." },
            solveLines: [
              { who: "you", text: "3x−15, x=12, 7x, 그리고 10." },
              { who: "haneul", text: "…네 개 다, 맞았어." },
              { who: "pilju", text: "…벽의 식이 지워진다. 네 자리가 닫히는 거야." },
              { who: "narr", text: "(네 식이 사라진 자리에서 물이 흘러내린다. 벽 뒤에서 문 하나가 열린다.)" },
            ],
            explanation: `
              <h4>일차식의 계산과 순서</h4>
              <p>· 3(x−5) = 3x − 15 — 괄호 안 <b>모든 항</b>에 3을 곱합니다.<br>
              · 2x + 5x = <b>7x</b> — 같은 문자끼리는 계수끼리 더합니다. 곱할 때만 7x²이 됩니다.<br>
              · x/2 + 4 = 10 → x/2 = 6 → x = <b>12</b> — 덧셈을 먼저 정리하고 마지막에 곱합니다.<br>
              · x² + 1, x=3 → 9 + 1 = <b>10</b></p>
              <p class="answer-line">정답 — −15 · 12 · 7x · 10</p>`,
          },
          hints: [
            "분배법칙은 괄호 안 모든 항에 곱하는 거예요. 3(x−5) = 3x−15.",
            "x/2+4=10은 4를 먼저 빼서 x/2=6, 그다음 2를 곱해 x=12예요.",
            "2x+5x는 7x예요. 더할 때는 x²이 되지 않습니다.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── S2-R3 · 어머니의 신발 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "어머니의 신발", nameEn: "THE SEALED ROOM",
          topic: "활용 문제 · 식 세우기", clock: "05:50", bg: "./assets/img/room-shoes.jpg",
          enter: [
            { who: "narr", text: "(문 안쪽. 방이라기보다 벽의 끝이다. 벽에 이름 하나 크기만 한 우묵한 자리가 있다.)" },
            { who: "narr", text: "(그 앞 바닥에 신발 한 켤레가 가지런히 놓여 있다. 먼지가 두껍다. 발자국은 신발까지 이어진다.)" },
            { who: "you", text: "신발이… 벗어 둔 채로 있어요." },
            { who: "pilju", text: "…서연 거야." },
            { who: "you", text: "어머니가 여기까지 왔습니까." },
            { who: "pilju", text: "3년 전 그 밤에. …문이 열렸을 때, 서연이 먼저 내려왔어." },
            { who: "you", text: "왜요." },
            { who: "pilju", text: "서고를 만든 사람이, 서연이야. …이 벽도, 이 방도." },
            { who: "haneul", text: "…아저씨 어머니가, 하늘 이름도 지웠어?" },
            { who: "pilju", text: "아니. 서연은 이름을 지우는 사람이 아니었어. …이름을 붙이는 사람이었지." },
            { who: "pilju", text: "3년 전에, 서연이 마지막으로 붙인 이름이 있어. 그 이름이 지금 이 서고를 붙잡고 있어." },
            { who: "you", text: "누구 이름입니까." },
            { who: "pilju", text: "…내려온 이상, 끝까지 가면 알게 돼. 대신, 문제를 하나 풀어야 해." },
            { who: "narr", text: "(우묵한 자리 옆에 식이 새겨진다. 하늘의 나이를 묻는 문제다.)" },
            { who: "haneul", text: "…하늘 나이?" },
            { who: "pilju", text: "서연이 마지막으로 남긴 문제야. …문은 식이 맞아야 열려." },
            { who: "you", text: "x로 두고, 식을 세우면 되겠네요." },
          ],
          hotspots: [
            {
              id: "shoes", x: 50, y: 74, label: "놓인 신발", icon: "◫",
              lines: [
                { who: "narr", text: "낡은 가죽 신발. 오른쪽 신발 끈이 풀려 있다. 3년 동안 그대로인 것 같다." },
                { who: "you", text: "벗어 둔 채로 들어간 거예요." },
                { who: "pilju", text: "…벽 안으로 들어가면, 신발은 여기 남아. 서고의 규칙이야. 몸은 남고, 이름이 빠져." },
              ],
              found: "어머니의 신발 — 벽 안으로 들어간 사람의 신발은 여기 남는다.",
            },
            {
              id: "footprints", x: 30, y: 84, label: "발자국", icon: "◎",
              lines: [
                { who: "narr", text: "먼지 위에 발자국 한 줄. 계단에서 여기까지 곧게 이어진다. 돌아간 발자국은 없다." },
                { who: "haneul", text: "…안 돌아왔어." },
                { who: "pilju", text: "응. …3년 동안." },
              ],
              found: "발자국 — 계단에서 여기까지. 돌아간 발자국이 없다.",
            },
            {
              id: "sealedDoor", x: 76, y: 40, label: "우묵한 자리", icon: "▧",
              lines: [
                { who: "narr", text: "벽의 우묵한 자리. 이름 하나 크기다. 안쪽이 아주 매끈하다. 손이 많이 닿은 자리처럼." },
                { who: "haneul", text: "…여기, 누가 계속 만졌어." },
                { who: "pilju", text: "…서연이 만졌어. 3년 동안, 매일." },
                { who: "you", text: "왜요." },
                { who: "pilju", text: "이름을 잃으면, 자기 이름도 못 써. …그래도 자리는 만질 수 있으니까." },
              ],
              found: "우묵한 자리 — 3년 동안 매일 만진 손자국. 어머니가 자기 이름 자리를 만졌다.",
            },
            {
              id: "haneulView", x: 88, y: 66, label: "하늘이 보는 것", icon: "◍",
              lines: [
                { who: "narr", text: "하늘이 벽을 보지 않고, 벽 너머를 본다. 눈동자가 조금 흔들린다." },
                { who: "haneul", text: "…거기, 문이 있어. 하늘한테만." },
                { who: "you", text: "벽 너머에요?" },
                { who: "haneul", text: "응. 이름이 없는 사람은, 문을 하나 더 봐. …들어가면, 나올 수 없어." },
                { who: "you", text: "그럼 들어가지 마." },
                { who: "haneul", text: "…응. 안 들어갈게." },
              ],
              found: "하늘이 보는 것 — 이름 없는 사람에게만 보이는 문. 벽 너머.",
            },
            {
              id: "motherNote", x: 62, y: 30, label: "벽의 식", icon: "▤",
              lines: [
                { who: "narr", text: "우묵한 자리 옆에 문제가 새겨져 있다. ‘하늘의 나이를 x라 하자. 민준은 하늘의 2배보다 3살 많다. 5년 뒤 두 사람의 나이의 합은 40살이다.’" },
                { who: "you", text: "하늘의 나이를 x로." },
                { who: "haneul", text: "…하늘 나이, 모르는데." },
                { who: "pilju", text: "그래서 문자가 필요해. …모르는 것을 x로 두고, 아는 것만 써서 식을 만드는 거야." },
                { who: "you", text: "제 나이는 2x+3. 5년 뒤면 x+5와 2x+8." },
                { who: "pilju", text: "…그래. 두 식을 더해서 40." },
              ],
              found: "벽의 식 — 하늘 나이 x, 민준 2x+3, 5년 뒤 합이 40.",
            },
          ],
          gate: {
            clues: ["shoes", "sealedDoor"],
            nudge: [
              { who: "pilju", text: "…신발부터. 그리고 벽을 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "multi",
            title: "하늘의 나이",
            sub: "THE AGE PROBLEM",
            icon: "▣",
            lead: "하늘의 나이를 x라 할 때, 민준의 나이는 하늘의 2배보다 3살 많습니다(2x+3). 5년 뒤 두 사람 나이의 합이 40살일 때, 하늘의 나이와 5년 뒤 두 사람의 나이를 구하세요.",
            steps: [
              {
                type: "fields",
                lead: "5년 뒤 두 사람의 나이의 합을 식으로 쓰면 (x+5) + (2x+3+5) = 40 입니다. 이 식을 정리하면 3x + 13 = 40. 하늘의 나이 x는?",
                fields: [
                  { key: "age", label: "하늘의 나이 (살)", answer: 9, width: 4,
                    traps: {
                      "13": { who: "minjun", text: "3x+13=40에서 13을 넘기면 3x=27, x=9입니다. 13은 상수항입니다." },
                      "7": { who: "minjun", text: "3x=27이 아니라 3x=27입니다. 40−13=27, 27÷3=9." },
                      "27": { who: "minjun", text: "27은 3x의 값입니다. x는 그것을 3으로 나눈 9." },
                    } },
                ],
              },
              {
                type: "fields",
                lead: "그때 5년 뒤 하늘의 나이는? (x + 5)",
                fields: [
                  { key: "h5", label: "5년 뒤 하늘의 나이 (살)", answer: 14, width: 4,
                    traps: {
                      "9": { who: "minjun", text: "5년 뒤니까 5를 더합니다. 9+5=14." },
                      "4": { who: "minjun", text: "5를 빼지 않습니다. 5년 뒤는 5를 더한 값입니다." },
                    } },
                ],
              },
              {
                type: "fields",
                lead: "5년 뒤 두 사람 나이의 합이 40이 되는지 검산해 보세요. 5년 뒤 민준의 나이는? (2x+3+5)",
                fields: [
                  { key: "m5", label: "5년 뒤 민준의 나이 (살)", answer: 26, width: 4,
                    traps: {
                      "21": { who: "minjun", text: "민준은 하늘의 2배보다 3살 많습니다. 2×9+3=21이고, 5년 뒤에는 26입니다." },
                      "23": { who: "minjun", text: "2x+3에 5를 더합니다. 2×9+3+5=26." },
                      "31": { who: "minjun", text: "5를 두 번 더했습니다. 26입니다." },
                    } },
                ],
              },
            ],
            wrong: { who: "pilju", text: "…식을 다시 봐. 5년 뒤는 두 사람 모두 5를 더해." },
            solveLines: [
              { who: "you", text: "하늘은 9살. 5년 뒤에는 14살, 저는 26살. 합이 40." },
              { who: "haneul", text: "…하늘, 9살이야?" },
              { who: "pilju", text: "그래. …서연이 마지막으로 남긴 문제의 답이야." },
              { who: "narr", text: "(벽의 우묵한 자리에 금이 간다. 안쪽에서 아주 희미한 빛이 샌다.)" },
              { who: "haneul", text: "…아저씨. 하늘, 이제 나이도 있어." },
            ],
            explanation: `
              <h4>활용 문제 — 식 세우기</h4>
              <p>모르는 것을 x로 두고, 문장을 식으로 옮깁니다.</p>
              <p>하늘의 나이 = x, 민준의 나이 = 2x + 3<br>
              5년 뒤 : 하늘 x + 5, 민준 2x + 3 + 5 = 2x + 8<br>
              합이 40 : (x + 5) + (2x + 8) = 40 → <b>3x + 13 = 40</b> → 3x = 27 → x = <b>9</b></p>
              <p>검산 : 9살과 21살 → 5년 뒤 14살과 26살 → 14 + 26 = <b>40</b> ✓</p>
              <p class="answer-line">정답 — 하늘 9살 · 5년 뒤 14살과 26살</p>`,
          },
          hints: [
            "하늘을 x, 민준을 2x+3으로 두세요. 5년 뒤에는 두 사람 모두 5를 더합니다.",
            "(x+5)+(2x+8)=40을 정리하면 3x+13=40이에요. 13을 넘기면 3x=27.",
            "3x=27이므로 x=9예요. 검산하면 5년 뒤 14+26=40입니다.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── S2-R4 · 이름의 방 · 이면 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "이름의 방 · 이면", nameEn: "THE ROOM OF NAMES · REVERSE",
          topic: "이름의 세 가지 뜻 · 진엔딩", clock: "05:56", bg: "./assets/img/room-name-true.jpg",
          enter: [
            { who: "narr", text: "(벽의 금이 벌어지고, 안쪽에서 빛이 쏟아진다. 이름의 방과 똑같은 방 — 하지만 명판마다 이름이 있다.)" },
            { who: "you", text: "여기는… 이름이 다 적혀 있어." },
            { who: "pilju", text: "이름의 방의 이면이야. …서연이 만든 마지막 방." },
            { who: "haneul", text: "…하늘 자리에도, 이름이 있어." },
            { who: "narr", text: "(우묵했던 자리에 ‘하늘’이 새겨져 있다. 이 방에서는 하늘이 처음부터 있었다.)" },
            { who: "you", text: "이름이 있었는데, 위에서는 비어 있었어요." },
            { who: "pilju", text: "위의 방은 ‘기록’이고, 여기는 ‘기억’이야. …서고는 기록을 지우지만, 기억은 못 지워." },
            { who: "narr", text: "(벽 한가운데, 이름 하나 크기의 자리가 아직 비어 있다. 어머니의 자리다.)" },
            { who: "you", text: "저 자리는요." },
            { who: "pilju", text: "…서연 자리야. 3년 전에 서연이 자기 이름을 여기서 뺐어. 서고를 닫으려면, 자기 이름이 필요했으니까." },
            { who: "you", text: "서고를 닫으려고, 자기 이름을." },
            { who: "pilju", text: "그래. …그래서 이 서고가 3년 동안 열려 있었어. 닫는 사람의 이름이 없으면, 문이 닫히지 않아." },
            { who: "haneul", text: "…그럼, 하늘은 왜 이름을 잃었어?" },
            { who: "pilju", text: "그 밤에 같이 있었어. 서연이 이름을 빼는 자리에, 네가 있었어." },
            { who: "haneul", text: "…하늘, 기억나. 아저씨가 종이를 들고 있었어." },
            { who: "you", text: "제가?" },
            { who: "haneul", text: "응. 하얀 종이. …거기에 이름이 없었어. 그때부터 하늘도 없었어." },
            { who: "narr", text: "(벽의 빈자리 옆에 문장이 나타난다. 마지막 자물쇠다.)" },
            { who: "pilju", text: "…이제 알겠어? 이름은 세 번 쓰였어. 호칭으로, 정의로, 약속으로." },
            { who: "you", text: "호칭으로, 정의로, 약속으로." },
            { who: "pilju", text: "그래. …마지막 자물쇠는, 어느 쪽으로 쓰느냐를 물어." },
          ],
          hotspots: [
            {
              id: "nameWall", x: 34, y: 40, label: "이름이 남은 벽", icon: "▯",
              lines: [
                { who: "narr", text: "명판마다 이름이 있다. 만지면 조금 따뜻하다. 위층의 빈 명판과 달리, 이 방의 이름은 흔들리지 않는다." },
                { who: "narr", text: "‘정서연’이 벽 한가운데 있는데, 그 자리만 이름이 없다. 우묵하게 파여 있을 뿐이다." },
                { who: "pilju", text: "…이 방은 서연이 만든 거야. 이름을 잃은 사람들이 여기서는 이름을 갖게." },
                { who: "you", text: "어머니는 자기 자리를 비워 두고, 남의 이름을 채웠군요." },
              ],
              found: "이름이 남은 벽 — 명판마다 이름이 있다. 어머니 자리만 비어 있다.",
            },
            {
              id: "motherCardTrue", x: 58, y: 56, label: "어머니의 카드", icon: "▭",
              lines: [
                { who: "narr", text: "품에서 어머니의 카드를 꺼낸다. 이 방에서는 이름 칸에 아주 흐린 글씨가 보인다. 세 글자." },
                { who: "you", text: "…서. 연. 읽히는 것 같아요." },
                { who: "pilju", text: "…여기서는 읽혀. 위층에서는 안 읽혀도." },
                { who: "you", text: "제가 부르면 됩니까?" },
                { who: "pilju", text: "…부르는 건, 네가 정해. 나는 3년 동안 매일 불렀어." },
              ],
              found: "어머니의 카드 — 이 방에서는 ‘정서연’ 세 글자가 흐리게 읽힌다.",
            },
            {
              id: "haneulCardOwn", x: 74, y: 44, label: "하늘의 카드", icon: "▫",
              lines: [
                { who: "narr", text: "하늘이 자기 카드를 든다. 위층에서는 백지였는데, 이 방에서는 두 글자가 보인다." },
                { who: "haneul", text: "…하늘. 하늘이 쓴 거 아니야. 아저씨가 썼어." },
                { who: "you", text: "그래. 내가 썼어." },
                { who: "haneul", text: "…하늘도 써도 돼?" },
                { who: "you", text: "응. 네 이름은 네가 써." },
              ],
              found: "하늘의 카드 — 이 방에서는 ‘하늘’ 두 글자가 보인다.",
            },
            {
              id: "dawnStairs", x: 88, y: 78, label: "새벽 계단", icon: "◷",
              lines: [
                { who: "narr", text: "방 한쪽에 위로 난 계단이 있다. 밖은 05:56. 계단 위로 새벽빛이 내려온다." },
                { who: "pilju", text: "…문이 닫히면, 이 계단은 사라져. 서고도 같이." },
                { who: "haneul", text: "…그럼 하늘은, 어디로 가?" },
                { who: "pilju", text: "…네가 정해. 이름이 있으면, 갈 곳도 생겨." },
              ],
              found: "새벽 계단 — 문이 닫히면 사라진다. 이름이 있으면 갈 곳이 생긴다.",
            },
          ],
          gate: {
            clues: ["nameWall", "motherCardTrue"],
            nudge: [
              { who: "pilju", text: "…벽부터. 이름이 어디에 남아 있는지 봐." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "final",
            title: "마지막 자물쇠",
            sub: "THE LAST LOCK",
            icon: "✦",
            lead: "이름을 세 번 쓰는 자리입니다. ① 5년 뒤 두 사람의 나이의 합을 다시 검산하고 ② 어머니의 이름을 부르는 사람을 ③ 이 방의 이름이 ‘값’이 아니라 ‘약속’인 이유를 고르세요.",
            fields: [
              { key: "sum", label: "5년 뒤 두 사람 나이의 합 (살)", answer: 40, width: 4,
                traps: {
                  "14": { who: "minjun", text: "한 사람 나이만 넣었습니다. 두 사람을 더해야 합니다." },
                  "26": { who: "minjun", text: "민준의 나이만 넣었습니다. 14+26=40." },
                  "35": { who: "minjun", text: "5년 뒤 두 사람 모두 5를 더합니다. 14+26=40." },
                } },
              { key: "letters", label: "‘정서연’은 몇 글자인가요? (성 포함)", answer: 3, width: 3,
                traps: {
                  "2": { who: "pilju", text: "…성까지야. 정, 서, 연. 세 글자." },
                  "4": { who: "pilju", text: "…정서연은 세 글자야." },
                } },
            ],
            line: {
              prompt: "벽의 빈자리에 민준이 새긴 이름은?",
              options: [
                { text: "정서연", ok: true },
                { text: "미상", who: "pilju", text: "…미상은 이름이 아니야. 모른다는 뜻이지." },
                { text: "하늘", who: "haneul", text: "…하늘은, 하늘이 쓸 거야." },
              ],
            },
            writer: {
              prompt: "이름을 처음으로 부르는 사람은?",
              options: [
                { text: "민준", ok: true },
                { text: "장필주", who: "pilju", text: "…나는 3년 동안 불렀어. 이제 네가 부를 차례야." },
                { text: "한서준", who: "seojun", text: "…저는 이름을 지우는 사람입니다. 부르는 일은 제 몫이 아닙니다." },
              ],
            },
            wrong: { who: "pilju", text: "…천천히. 이름은 값이 아니야." },
            solveLines: [
              { who: "you", text: "정서연. …어머니." },
              { who: "narr", text: "(벽의 빈자리에 ‘정서연’이 새겨진다. 방 전체의 이름이 한꺼번에 밝아진다.)" },
              { who: "haneul", text: "…하늘, 이제 쓸게. 하늘." },
              { who: "narr", text: "(하늘이 자기 카드에 이름을 쓴다. 손끝이 더는 투명하지 않다.)" },
              { who: "pilju", text: "…문이 닫힌다. 서고도, 같이." },
              { who: "you", text: "선생님은 어디로 가십니까." },
              { who: "pilju", text: "…나는 여기 남아. 이름을 부르는 사람이 하나쯤은 있어야 하니까." },
              { who: "narr", text: "(계단 위에서 새벽빛이 쏟아진다. 서고가 조용히 접힌다.)" },
            ],
            explanation: `
              <h4>이름은 값이 아니라 약속</h4>
              <p>5년 뒤 두 사람의 나이의 합은 14 + 26 = <b>40</b> — 식을 세워 구한 답이 검산에서도 맞습니다.
              이것이 방정식의 힘입니다. 모르는 것을 x로 두면, 확인할 수 있는 답이 됩니다.</p>
              <p>‘정서연’은 세 글자입니다. 이름은 글자 수로 정해지지 않지만, <b>부르는 사람이 있어야</b> 남습니다.</p>
              <p>이 에피소드에서 이름은 세 번 쓰였습니다.<br>
              · <b>호칭</b> — 부르는 말 (하늘, 어머니)<br>
              · <b>정의</b> — 무엇인지 정하는 말 (서기관, 정리자)<br>
              · <b>약속</b> — 부르면 남는다는 약속</p>
              <p>그래서 마지막 자물쇠의 답은 값이 아니라 약속이었습니다.
              x가 무엇이든 참인 항등식처럼, 이름도 모든 순간에 참인 약속입니다.</p>
              <p class="answer-line">정답 — 14+26=40 · 세 글자 · 정서연 · 민준</p>`,
          },
          hints: [
            "5년 뒤 나이는 14살과 26살이에요. 합은 40입니다.",
            "‘정서연’은 성을 포함해 세 글자예요. 이름은 글자 수가 아니라 부르는 사람으로 남습니다.",
            "어머니의 이름은 정서연, 처음 부르는 사람은 민준이에요. 하늘은 자기 이름을 스스로 씁니다.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "이름은, 값이 아니야",
        bg: "./assets/img/ending-true.jpg",
        letterTitle: "어머니께",
        letter: [
          "정서연. …세 글자를, 오늘 처음 불렀습니다.",
          "",
          "3년 동안 카드에 이름이 없어서, 부를 수 없다고 생각했습니다.",
          "필주 선생님이 말했습니다. 카드에 안 적혀도, 부르면 남는다고.",
          "",
          "서고를 만든 사람이 어머니였습니다.",
          "이름을 잃은 사람들이 이름을 갖게 하려고,",
          "자기 이름을 마지막에 빼 두었습니다.",
          "",
          "이제 서고가 닫힙니다. 이름은 제가 계속 부르겠습니다.",
          "x가 무엇이든 참인 식처럼, 그 이름도 계속 참일 겁니다.",
          "",
          "— 새벽 5시 56분, 민준",
        ],
        note: "이면 — 서고를 만든 사람은 민준의 어머니 정서연이다. 3년 전 그 밤, 서고를 닫으려면 문을 지키는 사람의 이름이 필요했고, 그녀는 자기 이름을 마지막에 뺐다. 하늘은 그 자리에 함께 있었기 때문에 이름을 잃었다. 책갈피의 (4, 12)는 태오의 누나 하늬의 마지막 항로다.",
        outro: "서고가 접히자 계단 위로 새벽이 쏟아졌다. 하늘은 자기 이름을 손끝으로 썼다. 필주는 마지막 카드를 서랍에 넣고, 서랍을 닫지 않았다. 책갈피 (4, 12)가 다음 문을 가리키고 있었다.",
      },
      recap: [
        { title: "분배법칙", body: "괄호 안 모든 항에 곱한다. 3(x−5) = 3x−15 ≠ 3x−5." },
        { title: "이항", body: "넘길 때 부호가 바뀐다. x+3=7 → x=4, 3x−5=16 → x=7." },
        { title: "x²과 2x", body: "x²은 두 번 곱한 수, 2x는 두 번 더한 수. x=3에서 9와 6." },
        { title: "나눗셈 순서", body: "x/2+4=10 → x/2=6 → x=12. 덧셈을 먼저 정리한다." },
        { title: "동류항", body: "2x+5x=7x. 더할 때는 차수가 오르지 않는다." },
        { title: "활용 문제", body: "모르는 것을 x로, 5년 뒤는 두 사람 모두 +5. (x+5)+(2x+8)=40 → x=9." },
      ],
    },
  },
};

if (typeof window !== "undefined") window.GAME = GAME;
