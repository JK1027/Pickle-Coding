/* ==========================================================================
   빈 페이지 · S2-EP08 — 마지막 문장 (경우의 수와 확률)
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   세계관 정본: docs/math2/world-bible.md (S2 1.0) · docs/math2/episodes/ep08-last-sentence.md
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 6×6 표 채우기 · 주머니 시뮬레이터
   ========================================================================== */

/* 정답·함정 수치는 소스에 평문으로 두지 않는다.
   Z("HA") = 70 — 각 자리에 65를 더한 글자를 숫자로 되돌린다.
   F(a, b) = a/b — 분수 정답도 같은 방식으로 감춘다. */
const Z = (s) => Number(String(s).split("").map((c) => (c === "K" ? "." : String(c.charCodeAt(0) - 65))).join(""));
const F = (a, b) => a / b;
const _PW = (() => { try { return decodeURIComponent(escape(atob("UzItRE9PUjgtNg=="))); } catch (e) { return ""; } })();

const GAME = {
  meta: {
    title: "빈 페이지",
    titleEn: "THE BLANK PAGE",
    episode: "S2-EP08",
    subtitle: "중학교 2학년 수학 · 8단원",
    unit: "경우의 수와 확률",
    tagline: "읽는 사람이 있으면, 지워진 것은 다시 적힌다.",
    version: "1.0",
    password: _PW,
    endingVideo: false,
  },

  characters: {
    harin:    { name: "하린",   role: "19 · 책을 쓴 사람",        img: "./assets/characters/harin.jpg" },
    soyul:    { name: "한소율", role: "중2 · 읽는 사람",          img: "./assets/characters/soyul.jpg",
                bust: "./assets/characters/soyul-bust.png", bustScale: 0.94, bustFade: true },
    yeoreum:  { name: "여름",   role: "18 · 책 속의 열여덟 살",   img: "./assets/characters/yeoreum.jpg", bustFade: true },
  },

  intro: {
    beats: [
      { kicker: "23:00 · 보존서고", line: "여덟 장이 다 하얘졌다. 낭독대만 남았다." },
      { kicker: "23:10 · 마지막 장", line: "하린이 지우개를 들고 앉아 있다." },
      { kicker: "23:20 · 여덟 구슬", line: "책상 위에 구슬이 여덟 개. 여름의 문장 수와 같다." },
      { kicker: "23:40 · 규칙", line: "읽는 사람이 있는 동안, 지워진 것은 다시 적힌다." },
      { kicker: "00:00 · 자정", line: "오늘 밤을 넘기면, 책이 통째로 하얘진다." },
    ],
  },

  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 다섯 개의 자물쇠",
      shortName: "다섯 개의 자물쇠",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 23:00", name: "기록의 방", topic: "규칙 · 분모와 분자" },
      finale: { kicker: "FINALE · 00:00", name: "마지막 문장", topic: "머리말 · 빈 줄 하나" },
      rooms: [
        /* ─────────────────────────── S1-R1 — 기록의 방 ─────────────────────────── */
        {
          id: "s1r0", no: "01", name: "기록의 방", nameEn: "THE RECORD ROOM",
          topic: "규칙 · 분모와 분자", clock: "23:00", bg: "./assets/img/room-record.jpg",
          enter: [
            { who: "narr", text: "(보존서고. 마지막 장이 백지가 되었다. 여덟 장이 다 하얗고, 낭독대만 남았다.)" },
            { who: "harin", text: "하린, 열아홉. 이 책을 쓴 사람이에요. 오늘 밤 이 책을 지우는 사람이고요." },
            { who: "narr", text: "(책상 위에 종이 여덟 장이 놓여 있다. 글자가 없다. 문장이 있던 자리만 아주 얕게 눌렸다.)" },
            { who: "soyul", text: "한소율. 중2. …읽으러 왔어요." },
            { who: "harin", text: "…어떻게 여기까지 왔어요?" },
            { who: "soyul", text: "8장이 백지가 됐다고 해서요. 어제 7장을 읽었어요." },
            { who: "harin", text: "읽으러요? 여덟 장을 다 지우면 여름이 나와요. 확률은 1이에요. 제가 계산했어요." },
            { who: "soyul", text: "그 계산, 잠깐만 보여 주실 수 있어요?" },
            { who: "harin", text: "자정까지 한 시간 남았어요. 봐도 달라지는 건 없어요." },
            { who: "narr", text: "(마이크 앞에 책이 펴져 있다. 여덟 장의 마지막 문장이 모이면 머리말이 된다고 적혀 있다.)" },
            { who: "soyul", text: "달라져요. 세어 보면." },
            { who: "harin", text: "…세어 봐요. 여덟 장이에요." },
            { who: "narr", text: "(책의 시계가 열한 시를 가리킨다. 자정을 넘기면 책 전체가 하얘진다.)" },
            { who: "soyul", text: "누나, 한 시간뿐이에요." },
            { who: "harin", text: "넘기면 여덟 장이 한꺼번에 하얘져요. 저도, 여름도." },
          ],
          hotspots: [
            {
              id: "mic", x: 47, y: 30, label: "낭독대", icon: "◉",
              lines: [
                { who: "narr", text: "낡은 마이크. 받침대에 책을 펴 놓는 홈이 패어 있다." },
                { who: "harin", text: "여기서 읽어야 장이 닫혀요. 1년 동안 방송부가 매주 읽었고요." },
                { who: "soyul", text: "지금은 안 읽히고 있어요?" },
                { who: "harin", text: "방송부가 없어졌어요. 읽는 사람이 없으면, 글자는 남아도 장은 잊혀요." },
              ],
              found: "낭독대 — 여기서 읽어야 장이 닫힌다. 지금은 읽는 사람이 없다.",
            },
            {
              id: "beads", x: 27, y: 84, label: "여덟 구슬", icon: "◍",
              lines: [
                { who: "narr", text: "접시에 구슬이 여덟 개 담겨 있다. 크기가 다 같다." },
                { who: "soyul", text: "여덟 개요. 문장 수랑 같아요." },
                { who: "harin", text: "제가 주머니에서 꺼내 접시에 담아 뒀어요. 하나에 문장 하나." },
                { who: "soyul", text: "…구슬은 그냥 구슬인데요." },
                { who: "harin", text: "그래서 세기 좋아요." },
              ],
              found: "여덟 구슬 — 여름의 문장 수와 같다. 하린이 세어서 담았다.",
            },
            {
              id: "ledger", x: 26, y: 60, label: "펼친 장부", icon: "▤",
              lines: [
                { who: "narr", text: "장부에 여덟 줄이 적혀 있다. 1장부터 8장까지, 장 제목만 남아 있다." },
                { who: "harin", text: "1장 끝나지 않는 영수증. 8장 마지막 문장. 제목은 지워지지 않았어요." },
                { who: "soyul", text: "내용이 지워진 거예요?" },
                { who: "harin", text: "읽히지 않은 거예요. 같은 말이에요. …제 계산으로는." },
              ],
              found: "펼친 장부 — 여덟 장의 제목 목록. 내용은 백지.",
            },
            {
              id: "note", x: 74, y: 85, label: "계산 노트", icon: "▭",
              lines: [
                { who: "narr", text: "접힌 종이. 활자로 정확히 적혀 있다. '8분의 8 = 1'." },
                { who: "harin", text: "여덟 장을 다 지우면 여름이 나와요. 확률 1." },
                { who: "soyul", text: "분모가 여덟이에요." },
                { who: "harin", text: "여덟 장이니까요." },
                { who: "soyul", text: "(…분모부터 다시 볼게요.)" },
              ],
              found: "계산 노트 — '8분의 8 = 1'. 활자. 분모는 여덟 장.",
            },
            {
              id: "pencil", x: 66, y: 92, label: "눌린 자리", icon: "✎",
              lines: [
                { who: "narr", text: "백지 위에 아주 얕은 홈이 있다. 손끝으로 만지면 걸린다." },
                { who: "soyul", text: "지워진 게 아니라, 눌린 거예요." },
                { who: "harin", text: "지우개로 지우면 홈이 남아요. 종이가 기억하니까요." },
                { who: "soyul", text: "그럼 하나도 안 지워진 거네요." },
              ],
              found: "눌린 자리 — 지워진 문장의 홈. 종이가 아직 기억하고 있다.",
            },
          ],
          gate: {
            clues: ["mic", "beads", "note"],
            nudge: [
              { who: "soyul", text: "낭독대와, 구슬, 그리고 누나 계산 노트. 셋부터 볼게요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "choice",
            title: "분모부터", sub: "THE DENOMINATOR", icon: "▭",
            lead: "하린의 노트를 펼쳤습니다. 확률을 세기 전에, 무엇을 분모에 놓는지 확인합니다. 분모를 잘못 잡으면 다음 방의 서른여섯 칸이 접히고, 읽는 사람은 끝까지 세지 못합니다.",
            prompt: "확률을 구할 때, 분모에 놓는 수는?",
            options: [
              { text: "일어날 수 있는 모든 경우의 수 — 표본공간 전체", ok: true },
              { text: "내가 원하는 경우의 수 — 나오면 좋은 것", who: "soyul", feedback: "그건 분자예요. 위에 놓는 수예요." },
              { text: "지운 장의 수 — 지금까지 지운 것", who: "harin", feedback: "…그건 제가 센 수예요. 확률은 아니에요." },
              { text: "읽은 사람의 수 — 지금까지 읽은 사람", who: "yeoreum", feedback: "…그건, 사람 수야. 일어날 수 있는 경우가 아니야." },
            ],
            wrong: { who: "soyul", text: "분모는 전체예요. 일어날 수 있는 모든 경우의 수요." },
            solveLines: [
              { who: "soyul", text: "분모는 전체예요. 여덟 장이 아니라, 일어날 수 있는 모든 경우." },
              { who: "harin", text: "…여덟 장이 전체인데요." },
              { who: "soyul", text: "그건 주사위 두 개로 확인할 수 있어요. 이쪽으로 와요." },
              { who: "narr", text: "(방의 종이가 한 번 접힌다. 다음 방의 바닥에 서른여섯 칸이 그려진다.)" },
            ],
            explanation: `
              <h4>확률의 분모와 분자</h4>
              <p>확률은 <b>(사건 A가 일어나는 경우의 수) ÷ (일어날 수 있는 모든 경우의 수)</b>입니다.
              아래에 놓는 수가 <b>표본공간</b>, 위에 놓는 수가 <b>사건</b>입니다.</p>
              <ul>
                <li>주사위 하나: 모든 경우 6가지 → 짝수가 나올 확률 3/6 = 1/2</li>
                <li>주사위 두 개: 모든 경우 6 × 6 = 36가지 → 합이 7일 확률 6/36 = 1/6</li>
              </ul>
              <p>하린의 노트는 분모에 <b>여덟 장</b>을 놓았습니다. 그 여덟이 정말 '모든 경우'인지는
              다음 방에서 세어 보게 됩니다.</p>
              <p class="answer-line">정답 — 일어날 수 있는 모든 경우의 수</p>`,
          },
          hints: [
            "확률은 경우의 수를 나눈 값이에요. 나누는 쪽(분모)이 무엇인지부터 정해요.",
            "분모는 '일어날 수 있는 모든 경우'예요. 내가 바라는 경우는 분자고요.",
            "분모에는 내가 바라는 경우가 아니라, 일어날 수 있는 것 전부가 들어갑니다. 그 전체를 표본공간이라고 불러요.",
          ],
          next: "s1r1",
        },

        /* ─────────────────────────── S1-R2 — 6×6 표의 방 ─────────────────────────── */
        {
          id: "s1r1", no: "02", name: "6×6 표의 방", nameEn: "THE THIRTY-SIX TABLE",
          topic: "표본공간 · 두 주사위의 합", clock: "23:12", bg: "./assets/img/room-table.jpg",
          enter: [
            { who: "narr", text: "(6×6 표의 방. 바닥에 큰 종이가 펴져 있고, 손으로 그은 줄이 서른여섯 칸을 만든다.)" },
            { who: "soyul", text: "주사위 두 개예요." },
            { who: "harin", text: "여덟 장을 세는 것보다 이게 먼저예요?" },
            { who: "soyul", text: "누나 계산이 여덟에서 멈췄어요. 저는 서른여섯부터 세요." },
            { who: "narr", text: "(주사위 두 개가 표 위에 놓여 있다. 하나는 6, 하나는 2가 위로 와 있다.)" },
            { who: "harin", text: "표를 다 채우면 뭐가 보여요?" },
            { who: "soyul", text: "같은 합이 몇 번 나오는지요. 그게 분자예요." },
            { who: "harin", text: "…서른여섯이 분모고요." },
            { who: "narr", text: "(종이 귀퉁이에 하린의 여백 계산이 있다. 8분의 8, 확률 1.)" },
            { who: "soyul", text: "그 1은 잠깐 두고, 이 표부터 채울게요." },
            { who: "harin", text: "표가 접히면요?" },
            { who: "soyul", text: "자물쇠 번호가 흐려져요. 마지막 줄까지 못 가요." },
          ],
          hotspots: [
            {
              id: "grid", x: 36, y: 45, label: "서른여섯 칸", icon: "▦",
              lines: [
                { who: "narr", text: "가로로 여섯 칸, 세로로 여섯 칸. 모두 서른여섯 칸이다." },
                { who: "harin", text: "왜 서른여섯이에요?" },
                { who: "soyul", text: "한 주사위가 1일 때 여섯 가지, 2일 때 여섯 가지… 여섯 번 반복이에요." },
                { who: "harin", text: "6 곱하기 6." },
                { who: "soyul", text: "네. 그래서 서른여섯이에요." },
              ],
              found: "서른여섯 칸 — 가로 6 × 세로 6. 두 주사위의 모든 경우.",
            },
            {
              id: "dice", x: 63, y: 55, label: "주사위 두 개", icon: "⚄",
              lines: [
                { who: "narr", text: "주사위 두 개를 가까이서 본다. 하나는 6, 하나는 2다." },
                { who: "soyul", text: "합이 8이에요." },
                { who: "harin", text: "8이 나오는 경우는 한 가지예요?" },
                { who: "soyul", text: "아니요. (6,2)도 있고 (2,6)도 있어요. 순서가 다르면 다른 경우예요." },
                { who: "harin", text: "…같은 8인데요." },
              ],
              found: "주사위 두 개 — (6,2)와 (2,6)은 다른 경우다. 순서를 센다.",
            },
            {
              id: "margin", x: 16, y: 80, label: "여백 계산", icon: "▭",
              lines: [
                { who: "narr", text: "종이 귀퉁이에 활자로 적혀 있다. '8 / 8 = 1'." },
                { who: "harin", text: "제 계산이에요. 여덟 장 중 여덟 장을 지우니까요." },
                { who: "soyul", text: "지우는 건 확실해요. 나오는 건 확실하지 않아요." },
                { who: "harin", text: "…그게 무슨." },
              ],
              found: "여백 계산 — 활자로 '8 / 8 = 1'. 하린의 계산.",
            },
            {
              id: "border", x: 80, y: 27, label: "표의 테두리", icon: "▥",
              lines: [
                { who: "narr", text: "표의 위쪽과 왼쪽에 1부터 6까지 눈금이 있다." },
                { who: "soyul", text: "위에는 첫째 주사위, 왼쪽에는 둘째 주사위예요." },
                { who: "harin", text: "그럼 한 칸이 한 경우예요." },
                { who: "soyul", text: "네. 칸마다 합을 적으면 표가 돼요." },
              ],
              found: "표의 테두리 — 위·왼쪽에 1~6 눈금. 한 칸이 한 경우.",
            },
            {
              id: "shavings", x: 8, y: 62, label: "연필 부스러기", icon: "✎",
              lines: [
                { who: "narr", text: "바닥에 연필 부스러기가 쌓여 있다. 누가 오래 썼다." },
                { who: "soyul", text: "여기서 표를 채운 사람이 있어요?" },
                { who: "harin", text: "여름이요. 다음 장을 쓸 때, 늘 경우의 수부터 셌어요." },
                { who: "soyul", text: "…그럼 여름도 이 표를 알았네요." },
              ],
              found: "연필 부스러기 — 여름이 표를 채운 자국. 다음 장을 쓸 때 늘 셌다.",
            },
          ],
          gate: {
            clues: ["grid", "dice", "margin"],
            nudge: [
              { who: "soyul", text: "표의 칸 수와 주사위, 그리고 하린의 여백 계산. 셋부터요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "서른여섯 칸", sub: "THE THIRTY-SIX", icon: "▦",
            lead: "표의 칸을 직접 채웁니다. 칸을 누르면 두 눈의 합이 적히고, 합이 7인 칸은 표시됩니다. 합이 7인 칸을 다 찾지 못하면 표가 접히고, 마지막 자물쇠의 번호가 흐려집니다.",
            steps: [
              {
                type: "diceTable",
                lead: "가로가 첫째 주사위, 세로가 둘째 주사위입니다. 합이 7이 되는 칸을 모두 누르세요. 몇 개인지 세면 분자가 됩니다.",
                prompt: "두 주사위의 눈의 합이 7인 칸을 모두 누르세요.",
                sums: [Z("H")],
                found: { who: "soyul", text: "합이 7인 칸이 여섯 개예요. (1,6) (2,5) (3,4) (4,3) (5,2) (6,1)." },
                limit: { who: "harin", text: "…여섯 개예요? 저는 합이 7이 되는 방법이 하나인 줄 알았어요." },
                done: { who: "soyul", text: "여섯 칸이에요. 이제 분모와 분자가 다 나왔어요." },
              },
              {
                type: "fields",
                lead: "표에서 읽은 수를 적으세요. 경우의 수는 숫자만, 확률은 기약분수로 적으면 됩니다.",
                fields: [
                  { key: "all", label: "일어날 수 있는 모든 경우의 수 (가지)", answer: Z("DG"), width: 3, example: "숫자만",
                    traps: [
                      { v: Z("BB"), who: "harin", text: "…열한 가지요? 합이 2부터 12까지 세면 열한 가지예요. 그런데 나오는 방법은 더 많아요." },
                      { v: Z("BC"), who: "soyul", text: "주사위 하나가 여섯이에요. 두 개면 여섯 번 반복이에요." },
                    ] },
                  { key: "hit", label: "합이 7인 경우의 수 (가지)", answer: Z("G"), width: 3, example: "숫자만",
                    traps: [
                      { v: Z("B"), who: "harin", text: "합이 7이 되는 수는 하나지만, 그 수가 나오는 방법은 여럿이에요." },
                      { v: Z("BB"), who: "harin", text: "…또 열한이요. 이번엔 표를 봐요." },
                    ] },
                  { key: "p", label: "합이 7일 확률 (기약분수)", answer: F(Z("B"), Z("G")), fraction: true, width: 5, example: "예: 1/2",
                    traps: [
                      { v: Z("G"), who: "soyul", text: "분모가 빠졌어요. 확률은 나눈 값이에요." },
                      { v: F(Z("G"), Z("BB")), who: "harin", text: "…열하나로 나눴어요. 분모는 합의 가짓수가 아니에요." },
                      { v: F(Z("F"), Z("DG")), who: "soyul", text: "그건 합이 8일 때예요. 7은 여섯 칸이에요." },
                    ] },
                ],
                wrong: { who: "soyul", text: "표를 다시 봐요. 분모는 서른여섯, 분자는 합이 7인 칸 수예요." },
              },
            ],
            wrong: { who: "soyul", text: "표의 칸을 하나씩 세요. 서른여섯 칸이 전부예요." },
            solveLines: [
              { who: "soyul", text: "서른여섯 중에 여섯. 6/36은 1/6이에요." },
              { who: "harin", text: "1/6…" },
              { who: "soyul", text: "그리고 8/8은 1이에요. 그 1은 '다 지웠다'는 뜻이고요." },
              { who: "narr", text: "(표의 서른여섯 칸이 전부 켜진다. 합이 7인 여섯 칸만 호박색으로 남는다.)" },
              { who: "narr", text: "(표가 접히고, 방 끝의 문이 열린다. 구슬 굴러가는 소리가 들린다.)" },
            ],
            explanation: `
              <h4>표본공간과 경우의 수</h4>
              <p>주사위 두 개를 던지면 <b>6 × 6 = 36</b>가지가 일어날 수 있습니다. 이것이 표본공간입니다.
              합이 7인 경우는 <b>(1,6) (2,5) (3,4) (4,3) (5,2) (6,1)</b>의 6가지입니다.
              순서가 다르면 다른 경우이기 때문입니다.</p>
              <p>따라서 합이 7일 확률은 6/36 = <b>1/6</b>입니다.</p>
              <p>흔한 실수 두 가지 — 합이 2부터 12까지라서 <b>11가지</b>라고 세는 것(나오는 방법은 36가지입니다),
              그리고 6/11처럼 <b>분모를 줄여</b> 세는 것입니다.</p>
              <p class="answer-line">정답 — 모든 경우 36 · 합이 7인 경우 6 · 확률 1/6</p>`,
          },
          hints: [
            "한 주사위의 눈은 6가지예요. 두 개를 던지면 그 6가지가 여섯 번 반복돼요.",
            "표의 한 칸이 한 경우예요. 합이 7인 칸을 찾아 세면 분자가 나와요.",
            "표의 칸을 다 세면 분모가 나오고, 합이 7인 칸만 세면 분자가 나옵니다. 두 수를 나누고 약분하세요.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── S1-R3 — 주머니의 방 ─────────────────────────── */
        {
          id: "s1r2", no: "03", name: "주머니의 방", nameEn: "THE POUCH",
          topic: "확률 · 뽑기", clock: "23:26", bg: "./assets/img/room-pouch.jpg",
          enter: [
            { who: "narr", text: "(주머니의 방. 빨간 구슬과 파란 구슬이 접시에 흩어져 있다. 저울이 옆에 서 있다.)" },
            { who: "narr", text: "(기록의 방에서 본 여덟 구슬이다.)" },
            { who: "harin", text: "여덟 구슬이에요. 여름의 문장 수와 같아요." },
            { who: "soyul", text: "여기서 하나를 뽑으면, 여덟 중 하나예요." },
            { who: "harin", text: "그래서 확률이 8분의 1이에요. 여덟 번 뽑으면 한 번은 나와요." },
            { who: "soyul", text: "…그건 아니에요. 여덟 번 뽑아도 안 나올 수 있어요." },
            { who: "harin", text: "그럼 몇 번 뽑아야 나와요?" },
            { who: "soyul", text: "정해져 있지 않아요. 대신 많이 뽑으면 가까워져요." },
            { who: "narr", text: "(접시 위의 구슬은 빨강이 셋, 파랑이 다섯. 무게는 다 같다.)" },
            { who: "harin", text: "…많이 뽑으면 가까워진다." },
            { who: "soyul", text: "직접 뽑아 볼래요? 구슬을 넣는 건 누나가 해요." },
            { who: "harin", text: "제가 잘못 넣으면요?" },
            { who: "soyul", text: "주머니가 스스로 닫혀요. 확률을 못 세면 이 방은 기록을 놓아 주지 않아요." },
          ],
          hotspots: [
            {
              id: "pouchBag", x: 26, y: 30, label: "구슬 주머니", icon: "◍",
              lines: [
                { who: "narr", text: "보랏빛 천 주머니. 끈을 풀면 입이 벌어진다." },
                { who: "harin", text: "여름이 쓰던 주머니예요. 문장을 담아 두던…" },
                { who: "soyul", text: "지금은 비었어요." },
                { who: "harin", text: "네. 아까 다 꺼내서 접시에 담아 뒀어요." },
              ],
              found: "구슬 주머니 — 여름이 문장을 담아 두던 주머니. 지금은 비었다.",
            },
            {
              id: "marbles", x: 52, y: 63, label: "구슬의 색", icon: "●",
              lines: [
                { who: "narr", text: "빨간 구슬과 파란 구슬이 섞여 있다. 세어 보니 빨강 3, 파랑 5." },
                { who: "soyul", text: "여덟 중 빨강이 셋이에요." },
                { who: "harin", text: "그럼 빨강이 나올 확률은 3분의 3이에요?" },
                { who: "soyul", text: "3분의 3이 아니라, 8분의 3이에요. 전체가 여덟이에요." },
              ],
              found: "구슬의 색 — 빨강 3, 파랑 5. 전체는 8.",
            },
            {
              id: "tray", x: 62, y: 78, label: "뽑기 접시", icon: "◯",
              lines: [
                { who: "narr", text: "놋쇠 접시. 가운데에 홈이 하나 패어 있다. 뽑은 구슬을 굴려 두는 자리다." },
                { who: "soyul", text: "한 번 뽑고, 홈에 굴리고, 다시 넣고요." },
                { who: "harin", text: "넣어야 해요?" },
                { who: "soyul", text: "넣어야 확률이 안 바뀌어요." },
              ],
              found: "뽑기 접시 — 뽑은 구슬을 굴려 두는 홈. 다시 넣어야 확률이 그대로다.",
            },
            {
              id: "scale", x: 82, y: 32, label: "작은 저울", icon: "⚖",
              lines: [
                { who: "narr", text: "작은 저울. 양쪽 접시에 구슬이 하나씩 놓여 있다." },
                { who: "soyul", text: "무게가 같네요." },
                { who: "harin", text: "같아야 해요. 하나만 무거우면, 손이 먼저 찾아요." },
                { who: "soyul", text: "…손이 찾으면 확률이 아니죠." },
              ],
              found: "작은 저울 — 구슬 무게가 같다. 손이 먼저 찾으면 확률이 아니다.",
            },
            {
              id: "cord", x: 12, y: 62, label: "주머니 끈", icon: "≈",
              lines: [
                { who: "narr", text: "끈 끝에 매듭이 여덟 개 있다. 하나씩 세어 묶은 것 같다." },
                { who: "soyul", text: "이것도 여덟이에요." },
                { who: "harin", text: "여름은 세는 걸 좋아했어요. 세면 없어지지 않는다고 믿었고요." },
              ],
              found: "주머니 끈 — 매듭 여덟 개. 여름은 세면 없어지지 않는다고 믿었다.",
            },
          ],
          gate: {
            clues: ["marbles", "tray", "scale"],
            nudge: [
              { who: "soyul", text: "구슬 색과 접시, 그리고 저울. 셋부터 볼게요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "주머니 흔들기", sub: "THE DRAW", icon: "◍",
            lead: "구슬을 주머니에 넣고 직접 뽑아 봅니다. 뽑은 구슬은 다시 넣습니다 — 확률이 바뀌지 않게. 구슬 수를 틀리게 넣으면 주머니가 스스로 오므라들고, 뽑기는 처음부터 다시입니다.",
            steps: [
              {
                type: "pouch",
                lead: "빨간 구슬 3개, 파란 구슬 5개를 넣으세요. 다 넣으면 주머니를 흔들어 40번 뽑습니다.",
                prompt: "주머니에 넣을 구슬",
                bag: [
                  { key: "red", label: "빨강", color: "#b8443a", need: Z("D") },
                  { key: "blue", label: "파랑", color: "#4f7fa8", need: Z("F") },
                ],
                draws: 40,
                hint: { who: "soyul", text: "구슬 수가 아직 안 맞아요. 빨강 3, 파랑 5예요." },
                empty: { who: "soyul", text: "먼저 구슬을 넣어요." },
                spin: { who: "harin", text: "…뽑을 때마다 비율이 흔들려요." },
                done: { who: "soyul", text: "40번 뽑았어요. 3/8에 가까워졌죠? 많이 뽑을수록 가까워져요." },
                wrong: { who: "soyul", text: "빨강 3, 파랑 5를 넣고 흔들어 봐요." },
              },
              {
                type: "fields",
                lead: "뽑은 결과가 아니라, 경우의 수로 계산합니다. 기약분수로 적으세요.",
                fields: [
                  { key: "pr", label: "한 번 뽑아 빨강일 확률", answer: F(Z("D"), Z("I")), fraction: true, width: 5, example: "예: 1/2",
                    traps: [
                      { v: F(Z("D"), Z("F")), who: "soyul", text: "분모를 파랑 개수로 놓았어요. 전체는 여덟이에요." },
                      { v: F(Z("F"), Z("D")), who: "harin", text: "…1보다 커요. 확률은 1을 넘을 수 없어요." },
                      { v: F(Z("F"), Z("I")), who: "soyul", text: "그건 빨강이 아닐 확률이에요." },
                    ] },
                  { key: "pn", label: "한 번 뽑아 빨강이 아닐 확률", answer: F(Z("F"), Z("I")), fraction: true, width: 5, example: "예: 1/2",
                    traps: [
                      { v: F(Z("D"), Z("I")), who: "soyul", text: "그건 빨강일 확률이에요. 빨강이 아닌 건 파랑 다섯이에요." },
                      { v: F(Z("B"), Z("F")), who: "harin", text: "…다섯 분의 하나요. 전체는 여덟이에요." },
                    ] },
                ],
                wrong: { who: "soyul", text: "전체 여덟 중에서 세요. 빨강 3, 빨강이 아닌 것 5." },
              },
            ],
            wrong: { who: "soyul", text: "구슬을 넣고, 뽑아 보고, 경우의 수로 다시 세요." },
            solveLines: [
              { who: "soyul", text: "3/8이에요. 40번 뽑아도 딱 15번은 아니었죠." },
              { who: "harin", text: "…그런데 3/8에 가까웠어요." },
              { who: "soyul", text: "많이 뽑으면 가까워져요. 확률은 경우의 수로 정해져 있고요." },
              { who: "narr", text: "(주머니가 스스로 오므라든다. 구슬 여덟 개가 홈에 한 줄로 놓인다.)" },
              { who: "narr", text: "(등 뒤의 장이 넘어간다. 칠판이 걸린 방이 드러난다.)" },
            ],
            explanation: `
              <h4>확률과 뽑기</h4>
              <p>주머니에 빨강 3개, 파랑 5개가 있으면 전체는 8개입니다.</p>
              <ul>
                <li>빨강이 나올 확률 = 3/8</li>
                <li>빨강이 아닐 확률 = 5/8</li>
                <li>3/8 + 5/8 = 1 (반드시 빨강이거나 빨강이 아니다)</li>
              </ul>
              <p>실제로 40번 뽑으면 3/8 = 0.375에 가까운 값이 나오지만, 딱 맞지는 않습니다.
              <b>확률은 경우의 수로 정해지고, 뽑기는 그 값에 가까워질 뿐</b>입니다.</p>
              <p class="answer-line">정답 — 빨강 3/8 · 빨강이 아닐 것 5/8</p>`,
          },
          hints: [
            "확률은 (내가 원하는 경우) / (전체 경우)예요. 전체는 구슬 여덟 개예요.",
            "빨강이 아닌 것은 파랑 전부예요. 분모는 두 확률 다 구슬 전체 수예요.",
            "빨강과 빨강이 아닌 것을 더하면 전체가 됩니다. 두 확률을 더해 1이 되는지로 검산하세요.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── S1-R4 — 하린의 칠판 ─────────────────────────── */
        {
          id: "s1r3", no: "04", name: "하린의 칠판", nameEn: "HARIN'S BOARD",
          topic: "확률의 기본 성질 · 여사건", clock: "23:42", bg: "./assets/img/room-board.jpg",
          enter: [
            { who: "narr", text: "(칠판. 여덟 장이 못으로 박혀 있고, 그 아래에 큰 숫자가 지워지다 만 채로 남아 있다.)" },
            { who: "harin", text: "제 계산이에요. 여덟 장을 다 지우면 여름이 나와요. 확률 1." },
            { who: "soyul", text: "분모가 여덟이에요." },
            { who: "harin", text: "네. 여덟 장." },
            { who: "soyul", text: "분자는요?" },
            { who: "harin", text: "여덟. 다 지우니까요." },
            { who: "soyul", text: "…8분의 8은 1이에요. 맞아요. 그런데 그 1은, 여름이 나온다는 뜻이 아니에요." },
            { who: "harin", text: "그럼 뭐예요?" },
            { who: "soyul", text: "다 지웠다는 뜻이에요. 지운 다음에 누가 읽는지는 안 세셨어요." },
            { who: "narr", text: "(칠판 아래에 지우개가 놓여 있다. 손때가 묻어 있다.)" },
            { who: "harin", text: "…그럼 확률이 1보다 클 수도 있어요?" },
            { who: "soyul", text: "아니요. 0에서 1 사이예요. 그것부터 확인해요." },
            { who: "harin", text: "제 계산이 틀리면, 여름은요?" },
            { who: "soyul", text: "여름은 책 속에 남아요. 칠판엔 영원히 1이라고 적힌 채로요." },
          ],
          hotspots: [
            {
              id: "sheets8", x: 50, y: 22, label: "못으로 박힌 여덟 장", icon: "▤",
              lines: [
                { who: "narr", text: "칠판 위쪽에 종이 여덟 장이 가지런히 박혀 있다. 다 백지다." },
                { who: "harin", text: "제가 박았어요. 하나 지울 때마다 하나씩요." },
                { who: "soyul", text: "지금은 여덟 장 다 백지예요." },
                { who: "harin", text: "네. 그래서 계산이 끝나요." },
                { who: "narr", text: "여덟 장 옆, 못 하나가 빠진 자리가 비어 있다." },
                { who: "soyul", text: "…여기에도 종이가 하나 있었어요?" },
                { who: "harin", text: "…네. 뗐어요." },
              ],
              found: "못으로 박힌 여덟 장 — 다 백지. 하린이 하나씩 지웠다. 옆에 빈 못 구멍 하나.",
            },
            {
              id: "denom", x: 42, y: 52, label: "분모 8", icon: "⑧",
              lines: [
                { who: "narr", text: "칠판 가운데에 8이 크게 적혀 있다. 그 아래 8, 그리고 등호와 1." },
                { who: "harin", text: "8분의 8은 1이에요. 여덟 장 중 여덟 장이니까요." },
                { who: "soyul", text: "지우는 건 여덟 장 전부예요. 그건 확실해요." },
                { who: "soyul", text: "그런데 여름이 나오는 경우는, 지운 수로 세는 게 아니에요." },
              ],
              found: "분모 8 — 여덟 장. 분자도 8. 하린의 계산.",
            },
            {
              id: "erased", x: 74, y: 64, label: "지운 자리", icon: "▨",
              lines: [
                { who: "narr", text: "분필로 썼다 지운 자리가 여럿 있다. 글자의 윤곽만 남아 있다." },
                { who: "soyul", text: "여기 뭐라고 썼었어요?" },
                { who: "harin", text: "…'읽는 사람'." },
                { who: "soyul", text: "지우셨어요?" },
                { who: "harin", text: "답이 안 나와서요. 읽는 사람은 여덟 장에 없으니까요." },
              ],
              found: "지운 자리 — '읽는 사람'. 답이 안 나와서 지웠다.",
            },
            {
              id: "desknote", x: 15, y: 86, label: "책상 위 노트", icon: "▭",
              lines: [
                { who: "narr", text: "책상 위에 노트가 놓여 있다. 한 줄만 적혀 있다. '지우면 0, 읽으면 1.'" },
                { who: "soyul", text: "누나 글씨예요?" },
                { who: "harin", text: "아니요. …여름 글씨예요. 손으로 쓴 거예요." },
                { who: "soyul", text: "여름이 이미 답을 적어 뒀네요." },
              ],
              found: "책상 위 노트 — 여름의 손글씨. '지우면 0, 읽으면 1.'",
            },
            {
              id: "lamp", x: 22, y: 78, label: "램프", icon: "◉",
              lines: [
                { who: "narr", text: "램프가 칠판 한쪽만 비춘다. 나머지는 어둡다." },
                { who: "harin", text: "이 램프로 1년 동안 계산했어요." },
                { who: "soyul", text: "어두운 쪽은 안 보셨어요?" },
                { who: "harin", text: "…안 보이는 게 아니라, 안 봤어요." },
              ],
              found: "램프 — 칠판 한쪽만 비춘다. 나머지는 안 봤다.",
            },
          ],
          gate: {
            clues: ["denom", "erased", "desknote"],
            nudge: [
              { who: "soyul", text: "분모 8과, 지운 자리, 그리고 책상 위 노트. 셋부터요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "확률의 성질", sub: "THE PROPERTIES", icon: "⑧",
            lead: "하린의 계산을 검산합니다. 확률이 될 수 있는 값과, 되지 않는 값을 가릅니다. 검산을 틀리면 칠판의 8이 지워지고, 여덟 장의 자리가 빈 채로 남습니다.",
            steps: [
              {
                type: "choice",
                lead: "먼저 확률의 범위부터 확인합니다.",
                prompt: "확률이 될 수 없는 값은?",
                options: [
                  { text: "6/5 — 1보다 큰 값", ok: true },
                  { text: "0 — 절대 일어나지 않는 사건", who: "soyul", feedback: "0은 될 수 있어요. 절대 안 일어나는 사건의 확률이에요." },
                  { text: "1 — 반드시 일어나는 사건", who: "harin", feedback: "1은 될 수 있어요. 반드시 일어나는 사건이에요." },
                  { text: "7/8 — 1보다 조금 작은 값", who: "soyul", feedback: "0과 1 사이면 다 돼요." },
                ],
              },
              {
                type: "fields",
                lead: "어떤 사건의 확률이 1/3입니다. 그 사건이 일어나지 않을 확률은? (기약분수)",
                fields: [
                  { key: "q", label: "일어나지 않을 확률", answer: F(Z("C"), Z("D")), fraction: true, width: 5, example: "예: 1/2",
                    traps: [
                      { v: F(Z("B"), Z("D")), who: "soyul", text: "그건 일어날 확률이에요. 묻는 건 일어나지 않을 쪽이에요." },
                      { v: F(Z("D"), Z("C")), who: "harin", text: "…1보다 커요. 뒤집은 게 아니라, 뒤집어 쓴 거예요." },
                      { v: Z("C"), who: "soyul", text: "1에서 빼야 해요. 전체는 1이에요." },
                    ] },
                ],
                wrong: { who: "soyul", text: "전체 확률은 1이에요. 일어날 확률을 빼면 나머지가 나와요." },
              },
              {
                type: "choice",
                lead: "마지막 하나. 여덟 장을 다 지웠을 때, 하린의 계산에 남는 값입니다.",
                prompt: "반드시 일어나는 사건의 확률은?",
                options: [
                  { text: "1 — 전체를 전체로 나눈 값", ok: true },
                  { text: "0 — 아직 안 일어났으니까", who: "harin", feedback: "…안 일어난 게 아니라, 반드시 일어나는 거예요." },
                  { text: "1/2 — 일어나거나 안 일어나거나", who: "soyul", feedback: "두 가지라고 해서 반반은 아니에요. 경우의 수가 달라요." },
                  { text: "100 — 퍼센트로 쓰면", who: "harin", feedback: "…100은 확률이 아니라 퍼센트예요. 확률로는 1이에요." },
                ],
              },
            ],
            wrong: { who: "soyul", text: "확률은 0과 1 사이예요. 그 밖으로 나가면 경우를 잘못 센 거예요." },
            solveLines: [
              { who: "soyul", text: "확률은 0에서 1 사이예요. 6/5는 될 수 없어요." },
              { who: "soyul", text: "1/3이 일어나지 않을 확률은 2/3이고요." },
              { who: "harin", text: "…그럼 제 8분의 8은 1이에요. 맞는 값이에요." },
              { who: "soyul", text: "값은 맞아요. 뜻이 달라요. 그 1은 '다 지웠다'예요." },
              { who: "narr", text: "(칠판의 8 아래에 작은 글씨가 나타난다. '읽는 사람 — 0명'.)" },
              { who: "narr", text: "(칠판 옆의 장이 넘어간다. 마지막 페이지가 드러난다.)" },
            ],
            explanation: `
              <h4>확률의 기본 성질</h4>
              <ul>
                <li>모든 사건의 확률은 <b>0 ≤ P(A) ≤ 1</b>입니다. 6/5처럼 1보다 큰 값은 확률이 될 수 없습니다.</li>
                <li>반드시 일어나는 사건의 확률은 <b>1</b>, 절대 일어나지 않는 사건의 확률은 <b>0</b>입니다.</li>
                <li>사건 A가 일어나지 않을 확률(여사건)은 <b>1 − P(A)</b>입니다. P(A) = 1/3이면 1 − 1/3 = <b>2/3</b>.</li>
              </ul>
              <p>하린의 8/8 = 1은 계산 자체는 맞습니다. 다만 그것은 <b>'여덟 장을 다 지웠다'</b>는 확률입니다.
              여름이 나오는 사건은 그 계산에 들어 있지 않습니다.</p>
              <p class="answer-line">정답 — 6/5 · 2/3 · 1</p>`,
          },
          hints: [
            "확률은 0부터 1까지예요. 그 밖의 값은 확률이 될 수 없어요.",
            "일어나지 않을 확률은 1에서 일어날 확률을 빼요. 전체가 1이니까요.",
            "1보다 큰 값은 확률이 될 수 없어요. 여사건은 1에서 빼고, 반드시 일어나는 사건은 전체를 전체로 나눈 값이에요.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── S1-R5 — 마지막 페이지 ─────────────────────────── */
        {
          id: "s1r4", no: "05", name: "마지막 페이지", nameEn: "THE LAST PAGE",
          topic: "경우의 수 세기 · 마지막 자물쇠", clock: "23:56", bg: "./assets/img/room-last.jpg",
          enter: [
            { who: "narr", text: "(마지막 페이지. 종이 한 장이 놓여 있고, 맨 아래 한 줄만 비어 있다.)" },
            { who: "harin", text: "여기까지 왔어요. 여덟 문장이 모였고, 마지막 줄만 남았어요." },
            { who: "soyul", text: "쓴 사람 자리예요." },
            { who: "harin", text: "지우면 돼요. 그 한 줄만." },
            { who: "soyul", text: "읽으면 돼요. 그 한 줄만." },
            { who: "narr", text: "(펜과 지우개가 나란히 놓여 있다. 소율이 펜을, 하린이 지우개를 집는다.)" },
            { who: "harin", text: "자물쇠가 하나 남았어요. 다섯 사람 중 둘을 뽑는 경우의 수로 잠겨 있어요." },
            { who: "soyul", text: "순서는 안 세요. 뽑는 거니까." },
            { who: "harin", text: "…그리고 마지막 번호는 주사위예요. 두 개의 합이 7인 경우의 수." },
            { who: "soyul", text: "그건 아까 표에서 셌어요." },
            { who: "narr", text: "(책의 시계가 열한 시 오십 분을 넘긴다. 종이 가장자리가 노랗게 타기 시작한다.)" },
            { who: "harin", text: "번호를 틀리면요?" },
            { who: "soyul", text: "빈 줄이 닫혀요. 쓴 사람이 없는 책이 돼요." },
          ],
          hotspots: [
            {
              id: "blankline", x: 48, y: 60, label: "빈 줄", icon: "▁",
              lines: [
                { who: "narr", text: "마지막 줄이 비어 있다. 아주 얕게 눌린 홈이 있다. 무언가 있었다." },
                { who: "soyul", text: "여기 뭐라고 적혀 있었어요?" },
                { who: "harin", text: "'쓴 사람 —'까지예요. 그 뒤는 지웠어요." },
                { who: "soyul", text: "이름이 지워진 거네요." },
                { who: "harin", text: "…책은 제가 썼어요. 그런데 여덟 문장은 여름이 쓴 거예요." },
                { who: "harin", text: "'쓴 사람 —' 뒤엔, 여름 이름이 있었어요." },
                { who: "soyul", text: "그럼 그 줄의 쓴 사람은, 여름이네요." },
              ],
              found: "빈 줄 — '쓴 사람 —'까지. 여덟 문장을 쓴 여름의 이름이 지워졌다.",
            },
            {
              id: "pen", x: 78, y: 62, label: "펜", icon: "✒",
              lines: [
                { who: "narr", text: "검은 만년필. 뚜껑이 열려 있다. 잉크가 마르지 않았다." },
                { who: "soyul", text: "이걸로 쓰면 돼요?" },
                { who: "harin", text: "쓰면 지워요. 제가 지울 거예요." },
                { who: "soyul", text: "…그럼 빨리 써야겠네요." },
              ],
              found: "펜 — 잉크가 마르지 않았다. 쓰면 지워진다.",
            },
            {
              id: "eraser", x: 88, y: 65, label: "지우개", icon: "▭",
              lines: [
                { who: "narr", text: "낡은 지우개. 한쪽이 닳아서 비스듬하다." },
                { who: "harin", text: "하루에 한 장씩, 이거 하나로 지웠어요." },
                { who: "soyul", text: "문장을요?" },
                { who: "harin", text: "문장을요. …사람은 안 지웠어요." },
              ],
              found: "지우개 — 하루에 한 장씩 이것으로 문장을 지웠다. 하린은 사람을 지웠다고 생각하지 않는다.",
            },
            {
              id: "candle", x: 85, y: 25, label: "촛불", icon: "◉",
              lines: [
                { who: "narr", text: "촛불이 종이 가장자리를 비춘다. 자정이 가까우면 종이가 탄다." },
                { who: "harin", text: "자정이 지나면 책이 통째로 하얘져요." },
                { who: "soyul", text: "그때까지 읽으면 돼요." },
              ],
              found: "촛불 — 자정이 지나면 책 전체가 하얘진다.",
            },
            {
              id: "books", x: 8, y: 48, label: "쌓인 책", icon: "▥",
              lines: [
                { who: "narr", text: "책상 옆에 책이 쌓여 있다. 다 『여덟 번째 문』이다." },
                { who: "soyul", text: "같은 책이 여러 권이에요." },
                { who: "harin", text: "읽힌 만큼 두꺼워져요. 읽히지 않으면 얇아지고요." },
                { who: "soyul", text: "이건 얇아졌네요." },
                { who: "harin", text: "…네. 오늘 밤에." },
              ],
              found: "쌓인 책 — 같은 책이 여러 권. 읽히지 않으면 얇아진다.",
            },
          ],
          gate: {
            clues: ["blankline", "pen", "eraser"],
            nudge: [
              { who: "soyul", text: "빈 줄과 펜, 그리고 지우개. 셋부터 볼게요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "마지막 자물쇠", sub: "THE LAST LOCK", icon: "◎",
            lead: "마지막 줄을 열 자물쇠입니다. 경우의 수를 세고, 마지막 번호를 맞춥니다. 번호가 어긋나면 빈 줄이 닫히고, 쓴 사람의 이름은 끝내 적히지 않습니다.",
            steps: [
              {
                type: "fields",
                lead: "다섯 사람 중 둘을 뽑습니다. 순서는 세지 않습니다. (짝을 짓는 거니까, 누가 먼저 뽑히든 상관없습니다.)",
                fields: [
                  { key: "c", label: "뽑는 경우의 수 (가지)", answer: Z("BA"), width: 3, example: "숫자만",
                    traps: [
                      { v: Z("CA"), who: "soyul", text: "순서를 세면 스무 가지예요. 5 × 4. 그런데 (가,나)와 (나,가)는 같은 거예요." },
                      { v: Z("F"), who: "harin", text: "…다섯이요? 한 사람당 하나씩인가요." },
                      { v: Z("CF"), who: "soyul", text: "5 × 5는 같은 사람을 두 번 뽑는 거예요." },
                    ] },
                ],
                wrong: { who: "soyul", text: "순서를 세지 않아요. 짝을 세는 거예요." },
              },
              {
                type: "dial",
                lead: "마지막 번호입니다. 두 주사위의 눈의 합이 7이 되는 경우의 수를 다이얼에 넣으세요.",
                prompt: "합이 7인 경우의 수",
                digits: 1,
                answer: Z("G"),
                traps: [
                  { v: Z("F"), who: "harin", text: "…다섯이요? 표에서 여섯 칸을 봤는데요." },
                  { v: Z("H"), who: "soyul", text: "일곱은 '합'이에요. 묻는 건 경우의 수예요." },
                  { v: Z("I"), who: "soyul", text: "여덟은 다른 방에서 나온 수예요." },
                ],
                wrong: { who: "soyul", text: "표에서 센 칸 수를 넣어요. 합이 7이 되는 칸이에요." },
              },
            ],
            wrong: { who: "soyul", text: "경우의 수를 다시 세요. 순서를 세는지 안 세는지부터요." },
            solveLines: [
              { who: "soyul", text: "열 가지, 그리고 여섯." },
              { who: "narr", text: "(다이얼이 돌아간다. 마지막 페이지의 빈 줄이 조금 밝아진다. 여전히 비어 있다.)" },
              { who: "harin", text: "…열렸어요. 여덟 문장이 머리말이 됐어요." },
              { who: "narr", text: "(문장 여덟 개가 종이 위로 올라와 한 줄씩 자리를 잡는다. 마지막 줄만 비어 있다.)" },
              { who: "harin", text: "한 줄이 남았어요. 쓴 사람." },
            ],
            explanation: `
              <h4>순서를 세지 않는 경우의 수</h4>
              <p>5명 중 2명을 뽑을 때, 순서를 세면 5 × 4 = 20가지입니다. 하지만 (가, 나)와 (나, 가)는
              같은 짝이므로 두 번씩 세어진 것입니다. 그래서 20 ÷ 2 = <b>10가지</b>입니다.</p>
              <p>두 주사위의 합이 7인 경우는 (1,6) (2,5) (3,4) (4,3) (5,2) (6,1)의 <b>6가지</b>입니다.
              순서를 세는 문제이기 때문에 6가지입니다. 뽑기라면 3가지가 됩니다.</p>
              <p class="answer-line">정답 — 10가지 · 6가지</p>`,
          },
          hints: [
            "순서를 세는지 안 세는지가 먼저예요. 뽑기는 순서를 세지 않아요.",
            "5명 중 2명을 순서대로 세면 20가지예요. (가,나)와 (나,가)가 같은 짝이라 두 번씩 세어졌어요.",
            "뽑기는 순서를 세지 않으니 두 번씩 센 것을 반으로 나눠요. 마지막 번호는 아까 표에서 센 칸 수예요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "반쯤 읽힌 페이지",
        bg: "./assets/img/ending-normal-1.jpg",
        cuts: [
          { bg: "./assets/img/ending-normal-1.jpg", caption: "여덟 문장이 모여 머리말이 되었다." },
          { bg: "./assets/img/ending-normal-2.jpg", caption: "마지막 줄은 비어 있다. 쓴 사람." },
        ],
        letterTitle: "머리말 (여덟 문장)",
        letter: [
          "끝나지 않는 수는 끝나지 않아서 끝난 것이 아니다. 접으면 한 자리에 담긴다.",
          "같은 이름은 부른 만큼 겹친다. 겹친 이름을 지우면 처음 이름이 남는다.",
          "한계는 넘지 않으려고 있는 것이 아니라, 넘어도 되는 곳을 알려고 있다.",
          "두 사람을 동시에 만족하는 자리는 하나뿐이어도, 그 자리를 찾는 길은 여럿이다.",
          "빠른 길은 기울기가 큰 길이 아니라, 끝까지 이어진 길이다.",
          "세 집에 똑같이 가까운 자리는 하나다. 그래서 누구도 뒤에 남지 않는다.",
          "닮은 것은 같은 것이 아니다. 크기가 달라도 같은 이름으로 불린다.",
          "읽는 사람이 있으면, 지워진 것은 다시 적힌다.",
          "— 쓴 사람 :　　　　　",
        ],
        note: "여덟 문장이 모여 머리말이 되었지만, 마지막 '쓴 사람' 줄이 비어 있다. 하린은 지우개를 아직 들고 있고, 여덟 문장은 아직 소리 내어 읽히지 않았다. 확률의 분모는 일어날 수 있는 모든 경우였다 — 두 주사위는 36칸, 여덟 장은 그 전체가 아니었다. 2단계에서 하린의 분모에 빠진 것이 드러납니다.",
        outro: "자정이 지났다. 여덟 문장이 머리말이 되었기에 책은 하얘지지 않았다. 그러나 8장의 '쓴 사람' 줄이 비어 있어 여름은 아직 나오지 못했다. 그 한 줄이 다음 밤을 연다.",
      },
      recap: [
        { title: "확률의 뜻", body: "P(A) = (사건 A가 일어나는 경우의 수) / (모든 경우의 수)." },
        { title: "표본공간", body: "주사위 두 개는 6 × 6 = 36가지. 합이 2~12라서 11가지라고 세면 틀린다." },
        { title: "합이 7인 경우", body: "(1,6) (2,5) (3,4) (4,3) (5,2) (6,1) — 6가지. 확률 1/6." },
        { title: "확률의 기본 성질", body: "0 ≤ P(A) ≤ 1. 반드시 일어나면 1, 절대 안 일어나면 0." },
        { title: "여사건", body: "일어나지 않을 확률 = 1 − P(A). P(A)=1/3이면 2/3." },
        { title: "순서를 세지 않는 경우", body: "5명 중 2명 뽑기 = 20 ÷ 2 = 10가지." },
      ],
    },

    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 다시 읽는 밤",
      shortName: "다시 읽는 밤",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 23:50", name: "다시 세는 표", topic: "표본공간 · 36과 11" },
      finale: { kicker: "TRUE · 00:00", name: "마지막 문장", topic: "읽는 사람 · 쓴 사람" },
      rooms: [
        /* ─────────────────────────── S2-R1 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "다시 세는 표", nameEn: "COUNT AGAIN",
          topic: "표본공간 축소 · 또는", clock: "23:50", bg: "./assets/img/room-table.jpg",
          enter: [
            { who: "narr", text: "(시계가 23:50으로 돌아가 있다. 처음 읽던 6×6 표의 방이다.)" },
            { who: "narr", text: "(같은 표인데, 칸이 스물다섯 개나 지워졌다. 합이 2부터 12까지, 열한 칸만 남았다.)" },
            { who: "soyul", text: "다시 읽는 밤이에요. 누가 표를 줄여 놨어요." },
            { who: "harin", text: "…제가요. 합이 열한 가지니까, 표도 열한 칸이면 된다고 생각했어요." },
            { who: "soyul", text: "합은 열한 가지예요. 그런데 나오는 방법은 서른여섯 가지예요." },
            { who: "harin", text: "같은 7인데, 방법이 여럿이에요?" },
            { who: "soyul", text: "네. (1,6)도 7이고 (6,1)도 7이에요. 다른 칸이에요." },
            { who: "narr", text: "(지워진 칸들이 천천히 희미하게 떠오른다. 서른여섯 칸의 윤곽이 보인다.)" },
            { who: "harin", text: "…그럼 제 확률은, 분모가 틀린 거예요." },
            { who: "soyul", text: "분모만요. 분자는 다시 세면 돼요." },
            { who: "harin", text: "되돌리지 못하면요?" },
            { who: "soyul", text: "표가 열한 칸으로 굳어요. 누나 계산이 그대로 정답이 되고요." },
          ],
          hotspots: [
            {
              id: "shrunk", x: 36, y: 45, label: "줄어든 표", icon: "▦",
              lines: [
                { who: "narr", text: "표에 열한 칸만 남아 있다. 2, 3, 4 … 12." },
                { who: "harin", text: "합이 나오는 가짓수로 표를 만들었어요." },
                { who: "soyul", text: "가짓수와 방법 수는 달라요. 합 7은 한 가지지만, 나오는 방법은 여섯이에요." },
                { who: "harin", text: "…하나인데, 여섯이에요." },
              ],
              found: "줄어든 표 — 합의 가짓수 11칸. 방법 수는 36가지.",
            },
            {
              id: "eleven", x: 27, y: 86, label: "여백의 11", icon: "⑪",
              lines: [
                { who: "narr", text: "표 여백에 11이 적혀 있다. 그 옆에 6/11." },
                { who: "harin", text: "합이 7일 확률을 6/11로 적었어요." },
                { who: "soyul", text: "분모가 열한이에요. 그건 합의 가짓수예요." },
                { who: "harin", text: "…틀렸네요." },
              ],
              found: "여백의 11 — 6/11. 분모를 합의 가짓수로 놓았다.",
            },
            {
              id: "dice2", x: 66, y: 55, label: "두 주사위", icon: "⚄",
              lines: [
                { who: "narr", text: "주사위 두 개. 이번에는 하나가 6, 하나가 1이다." },
                { who: "soyul", text: "합이 7이에요." },
                { who: "harin", text: "아까는 (6,2)였어요. 합이 8이었고요." },
                { who: "soyul", text: "같은 눈이라도 짝이 달라요. 그게 칸이에요." },
              ],
              found: "두 주사위 — 같은 눈이라도 짝이 다르면 다른 칸.",
            },
            {
              id: "sixeight", x: 80, y: 24, label: "여섯과 여덟", icon: "◈",
              lines: [
                { who: "narr", text: "표 위쪽에 6과 8이 크게 적혀 있다. 동그라미가 쳐져 있다." },
                { who: "soyul", text: "합이 6이거나 8인 칸을 세 보라는 거예요?" },
                { who: "harin", text: "…'또는'은 어떻게 세요?" },
                { who: "soyul", text: "둘 중 하나라는 뜻이에요. 두 경우를 합치는 거예요." },
              ],
              found: "여섯과 여덟 — 합이 6 또는 8. 두 경우를 합쳐 센다.",
            },
            {
              id: "eraseDust", x: 12, y: 68, label: "지운 부스러기", icon: "▨",
              lines: [
                { who: "narr", text: "지운 부스러기가 표 가장자리에 쌓여 있다. 스물다섯 칸만큼." },
                { who: "harin", text: "서른여섯에서 열한을 빼면 스물다섯이에요." },
                { who: "soyul", text: "그 스물다섯이 없어서 확률이 커졌어요." },
              ],
              found: "지운 부스러기 — 스물다섯 칸. 지운 만큼 확률이 커졌다.",
            },
          ],
          gate: {
            clues: ["shrunk", "eleven", "sixeight"],
            nudge: [
              { who: "soyul", text: "줄어든 표와 여백의 11, 그리고 6과 8. 셋부터요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "서른여섯으로 돌려놓기", sub: "RESTORE 36", icon: "▦",
            lead: "줄어든 표를 원래대로 돌려놓습니다. 표본공간을 먼저 되돌립니다. 되돌리지 못하면 표는 열한 칸으로 굳고, 하린의 계산이 그대로 정답이 됩니다.",
            steps: [
              {
                type: "choice",
                lead: "표본공간부터 확인합니다.",
                prompt: "주사위 두 개를 던질 때, 일어나는 모든 경우의 수는?",
                options: [
                  { text: "36 — 6 × 6", ok: true },
                  { text: "11 — 합이 2부터 12까지", who: "harin", feedback: "…합의 가짓수예요. 제가 그렇게 셌어요." },
                  { text: "12 — 주사위 두 개에 6씩", who: "soyul", feedback: "6 + 6이 아니라 6 × 6이에요. 한쪽 눈마다 다른 쪽이 여섯 가지예요." },
                  { text: "21 — 6 + 5 + 4 + 3 + 2 + 1", who: "soyul", feedback: "그건 순서를 세지 않은 경우예요. 주사위 두 개는 어느 쪽 눈인지까지 세야 해요." },
                ],
              },
              {
                type: "diceTable",
                lead: "이번에는 합이 6 또는 8인 칸을 모두 누르세요. '또는'은 두 경우를 합치는 것입니다.",
                prompt: "두 주사위의 합이 6 또는 8인 칸을 모두 누르세요.",
                sums: [Z("G"), Z("I")],
                found: { who: "soyul", text: "합이 6인 칸이 다섯, 8인 칸이 다섯. 모두 열 칸이에요." },
                limit: { who: "harin", text: "…6도 8도, 한 가지가 아니에요." },
                done: { who: "soyul", text: "열 칸이에요. 서른여섯 중 열이에요." },
              },
              {
                type: "fields",
                lead: "합이 6 또는 8일 확률을 기약분수로 적으세요.",
                fields: [
                  { key: "p", label: "합이 6 또는 8일 확률", answer: F(Z("F"), Z("BI")), fraction: true, width: 6, example: "예: 1/2",
                    traps: [
                      { v: F(Z("BA"), Z("BB")), who: "harin", text: "…분모가 열한이에요. 또 그렇게 셌어요." },
                      { v: F(Z("F"), Z("DG")), who: "soyul", text: "한쪽만 셌어요. 6도 8도 들어가요." },
                    ] },
                ],
                wrong: { who: "soyul", text: "분모는 36, 분자는 합이 6 또는 8인 칸 열 개예요." },
              },
            ],
            wrong: { who: "soyul", text: "표본공간은 서른여섯이에요. 그 위에서 다시 세요." },
            solveLines: [
              { who: "soyul", text: "36분의 10. 5/18이에요." },
              { who: "harin", text: "6/11이 아니라 10/36." },
              { who: "soyul", text: "네. 누나가 지운 스물다섯 칸이 확률을 부풀렸어요." },
              { who: "narr", text: "(표의 서른여섯 칸이 전부 돌아온다. 지운 부스러기가 바닥으로 떨어진다.)" },
              { who: "narr", text: "(옆문이 열리고, 접시 위에서 구슬 소리가 난다.)" },
            ],
            explanation: `
              <h4>표본공간 축소 — 36과 11</h4>
              <p>주사위 두 개의 표본공간은 <b>36가지</b>입니다. 합의 <b>가짓수</b>는 2~12의 11가지이지만,
              각 합이 나오는 <b>방법의 수</b>는 다릅니다. 그래서 분모를 11로 놓으면 확률이 틀립니다.</p>
              <ul>
                <li>합이 6인 경우: (1,5) (2,4) (3,3) (4,2) (5,1) — 5가지</li>
                <li>합이 8인 경우: (2,6) (3,5) (4,4) (5,3) (6,2) — 5가지</li>
                <li>합이 6 또는 8: 5 + 5 = 10가지 → 확률 10/36 = <b>5/18</b></li>
              </ul>
              <p>'또는'은 두 경우를 더합니다. 단, 두 사건이 동시에 일어나지 않을 때(배반사건)입니다.
              합이 6이면서 8일 수는 없으니 그대로 더합니다.</p>
              <p class="answer-line">정답 — 36 · 10가지 · 5/18</p>`,
          },
          hints: [
            "표본공간은 6 × 6 = 36이에요. 합의 가짓수 11과 헷갈리지 마세요.",
            "'또는'은 두 경우를 더하는 거예요. 합이 6인 칸과 8인 칸을 각각 세어 보세요.",
            "분모는 서른여섯 그대로 두고, 합이 6인 칸과 8인 칸을 더해 분자를 만드세요. 마지막에 약분해요.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── S2-R2 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "여사건의 방", nameEn: "THE COMPLEMENT",
          topic: "여사건 · 적어도 하나", clock: "23:54", bg: "./assets/img/room-pouch.jpg",
          enter: [
            { who: "narr", text: "(주머니의 방. 구슬이 접시에 다시 담겨 있다. 이번엔 빨강이 둘, 파랑이 여섯.)" },
            { who: "harin", text: "빨강이 둘로 줄었어요. 파랑은 여섯이고요." },
            { who: "soyul", text: "여덟은 그대로예요." },
            { who: "harin", text: "여덟 구슬 중 하나에는 마지막 장의 문장이 들어 있어요." },
            { who: "soyul", text: "네. 그리고 빨강은 둘이니까 2/8, 1/4이에요." },
            { who: "harin", text: "…마지막 장의 문장이 나올 확률은 1/8이고요?" },
            { who: "soyul", text: "네. 그런데 한 번 뽑아서 안 나올 수도 있어요." },
            { who: "harin", text: "안 나올 확률은요?" },
            { who: "soyul", text: "1에서 빼면 돼요. 그게 여사건이에요." },
            { who: "narr", text: "(하린이 주머니에서 동전 두 개를 꺼내 접시 옆에 던져 둔다.)" },
            { who: "harin", text: "…동전 두 개는요? 적어도 하나가 앞이면 되는 거예요?" },
            { who: "soyul", text: "그것도 안 나오는 쪽부터 세면 빨라요." },
            { who: "harin", text: "이번엔 동전이 자꾸 뒤로만 떨어져요." },
            { who: "soyul", text: "여사건을 놓치면 '적어도 하나'를 못 세요. 여름이 나올 자리도 그만큼 줄고요." },
          ],
          hotspots: [
            {
              id: "pair", x: 40, y: 60, label: "빨강 둘", icon: "●●",
              lines: [
                { who: "narr", text: "빨간 구슬이 둘, 파란 구슬이 여섯. 무게는 같다." },
                { who: "harin", text: "빨강이 나올 확률은 2/8이에요." },
                { who: "soyul", text: "1/4로 줄여요." },
                { who: "harin", text: "…줄이는 게 왜 필요해요?" },
                { who: "soyul", text: "비교하기 좋아요. 1/4이 1/8보다 크다는 게 한눈에 보여요." },
              ],
              found: "빨강 둘 — 전체 8 중 빨강 2. 확률 1/4.",
            },
            {
              id: "notRed", x: 66, y: 80, label: "빨강이 아닌 것", icon: "○",
              lines: [
                { who: "narr", text: "접시 홈에 파란 구슬이 여섯 개 놓여 있다." },
                { who: "soyul", text: "빨강이 아닐 확률은 6/8, 3/4이에요." },
                { who: "harin", text: "1/4 더하기 3/4은 1이에요." },
                { who: "soyul", text: "네. 빨강이거나 빨강이 아니거나, 둘 중 하나예요." },
              ],
              found: "빨강이 아닌 것 — 6개, 3/4. 1/4 + 3/4 = 1.",
            },
            {
              id: "coins", x: 85, y: 22, label: "동전 두 개", icon: "◎",
              lines: [
                { who: "narr", text: "동전 두 개. 하나는 앞, 하나는 뒤로 떨어져 있다." },
                { who: "harin", text: "적어도 하나가 앞이면 되는 거예요?" },
                { who: "soyul", text: "네. 그런데 '적어도'는 세기 어려워요." },
                { who: "soyul", text: "둘 다 뒤인 경우를 세고, 1에서 빼요." },
              ],
              found: "동전 두 개 — '적어도 하나'는 안 나오는 쪽을 세고 1에서 뺀다.",
            },
            {
              id: "scaleTwo", x: 82, y: 40, label: "저울의 접시", icon: "⚖",
              lines: [
                { who: "narr", text: "저울 한쪽에 빨강 하나, 다른 쪽에 파랑 하나. 수평이다." },
                { who: "harin", text: "무게가 같아요. 색만 달라요." },
                { who: "soyul", text: "그래서 색으로만 세요. 무게는 확률에 안 들어가요." },
              ],
              found: "저울의 접시 — 빨강과 파랑의 무게가 같다. 색으로만 센다.",
            },
            {
              id: "knot", x: 12, y: 62, label: "매듭 둘", icon: "≈",
              lines: [
                { who: "narr", text: "주머니 끈의 매듭이 둘로 줄었다. 아까는 여덟이었다." },
                { who: "harin", text: "매듭도 둘이에요. 빨강 구슬과 같은 수예요." },
                { who: "soyul", text: "그 둘 중 하나가 나올 확률이 1/4이고요." },
              ],
              found: "매듭 둘 — 빨강 구슬과 같은 수. 둘 중 하나가 나올 확률 1/4.",
            },
          ],
          gate: {
            clues: ["pair", "notRed", "coins"],
            nudge: [
              { who: "soyul", text: "빨강 둘과 빨강이 아닌 것, 그리고 동전. 셋부터요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "적어도 하나", sub: "AT LEAST ONE", icon: "◎",
            lead: "뽑기로 확인하고, 여사건으로 계산합니다. 여사건을 놓치면 '적어도 하나'를 못 세고, 동전은 계속 뒤로만 떨어집니다.",
            steps: [
              {
                type: "pouch",
                lead: "빨간 구슬 2개, 파란 구슬 6개를 넣고 40번 뽑으세요. 빨강이 나오는 비율이 1/4에 가까워지는지 봅니다.",
                prompt: "주머니에 넣을 구슬",
                bag: [
                  { key: "red", label: "빨강", color: "#b8443a", need: Z("C") },
                  { key: "blue", label: "파랑", color: "#4f7fa8", need: Z("G") },
                ],
                draws: 40,
                hint: { who: "soyul", text: "구슬 수가 아직 안 맞아요. 빨강 2, 파랑 6이에요." },
                empty: { who: "soyul", text: "먼저 구슬을 넣어요." },
                spin: { who: "harin", text: "…빨강이 거의 안 나와요." },
                done: { who: "soyul", text: "40번에 열 번쯤 나왔죠? 1/4에 가까워요." },
                wrong: { who: "soyul", text: "빨강 2, 파랑 6을 넣고 흔들어 봐요." },
              },
              {
                type: "fields",
                lead: "뽑은 결과가 아니라 경우의 수로 계산합니다. 기약분수로 적으세요.",
                fields: [
                  { key: "pr", label: "한 번 뽑아 빨강일 확률", answer: F(Z("B"), Z("E")), fraction: true, width: 5, example: "예: 1/2",
                    traps: [
                      { v: F(Z("C"), Z("G")), who: "soyul", text: "분모를 파랑 개수로 놓았어요. 전체는 여덟이에요." },
                      { v: F(Z("B"), Z("G")), who: "harin", text: "…빨강이 둘인데요." },
                      { v: F(Z("D"), Z("E")), who: "soyul", text: "그건 빨강이 아닐 확률이에요." },
                    ] },
                ],
                wrong: { who: "soyul", text: "전체는 여덟, 빨강은 둘이에요." },
              },
              {
                type: "fields",
                lead: "이번엔 동전 두 개입니다. 둘 다 뒤일 확률은 1/4이에요. 적어도 하나가 앞면일 확률은?",
                fields: [
                  { key: "coin", label: "적어도 하나가 앞면일 확률", answer: F(Z("D"), Z("E")), fraction: true, width: 5, example: "예: 1/2",
                    traps: [
                      { v: F(Z("B"), Z("C")), who: "soyul", text: "한 개만 생각했어요. 동전은 두 개예요." },
                      { v: F(Z("B"), Z("E")), who: "soyul", text: "그건 둘 다 뒤일 확률이에요. 구하는 건 그 여사건이에요." },
                      { v: F(Z("D"), Z("C")), who: "harin", text: "…1보다 커요." },
                    ] },
                ],
                wrong: { who: "soyul", text: "안 나오는 쪽부터 세요. 둘 다 뒤일 확률을 1에서 빼요." },
              },
            ],
            wrong: { who: "soyul", text: "여사건부터 봐요. 일어나지 않는 쪽이 더 세기 쉬울 때가 있어요." },
            solveLines: [
              { who: "soyul", text: "1/4, 그리고 1 빼기 1/4은 3/4이에요." },
              { who: "harin", text: "둘 다 뒤일 확률을 빼면, 적어도 하나는 앞이에요." },
              { who: "soyul", text: "네. 그게 여사건이에요." },
              { who: "narr", text: "(동전 두 개가 동시에 앞면으로 떨어진다. 접시 홈의 빨간 구슬이 한 번 반짝인다.)" },
              { who: "narr", text: "(주머니 방 옆의 문이 열린다. 칠판 냄새가 스며든다.)" },
            ],
            explanation: `
              <h4>여사건과 '적어도 하나'</h4>
              <p>사건 A가 일어나지 않을 확률은 <b>1 − P(A)</b>입니다. 이것을 여사건이라고 합니다.</p>
              <ul>
                <li>빨강 2개, 파랑 6개: 빨강일 확률 2/8 = <b>1/4</b>, 빨강이 아닐 확률 6/8 = 3/4</li>
                <li>동전 두 개에서 둘 다 뒤일 확률 = 1/4 → 적어도 하나가 앞면일 확률 = 1 − 1/4 = <b>3/4</b></li>
              </ul>
              <p>'적어도 하나'는 직접 세면 빠뜨리기 쉽습니다. <b>하나도 안 일어나는 경우</b>를 세고 1에서 빼면 됩니다.</p>
              <p>1/2로 답하는 실수가 많은데, 그것은 '한 개만 던졌을 때'의 확률입니다.</p>
              <p class="answer-line">정답 — 1/4 · 3/4</p>`,
          },
          hints: [
            "확률은 (원하는 경우)/(전체 경우)예요. 빨강이 몇 개인지, 전체가 몇 개인지부터 세세요.",
            "'적어도 하나'는 반대쪽을 세요. 둘 다 뒤일 확률이 1/4이에요.",
            "'적어도 하나'는 하나도 안 나오는 경우를 1에서 빼면 나와요. 빨강은 전체에서 몇 개인지부터 세세요.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── S2-R3 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "빠진 항", nameEn: "THE MISSING TERM",
          topic: "표본공간에 독자가 없다", clock: "23:57", bg: "./assets/img/room-board.jpg",
          enter: [
            { who: "narr", text: "(칠판. 여덟 장이 그대로 박혀 있다. 그 옆에 빈자리가 하나 더 있다.)" },
            { who: "harin", text: "제 계산에는 빠진 게 하나 있어요. 소율아, 네가 말한 거요." },
            { who: "soyul", text: "읽는 사람이요." },
            { who: "harin", text: "네. 분모에 넣어야 하는데, 여덟 장에는 없어요." },
            { who: "soyul", text: "분모는 '일어날 수 있는 모든 경우'예요. 여름이 나오는 경우도 거기 들어가야 해요." },
            { who: "harin", text: "…그럼 여덟 장은 전체가 아니에요?" },
            { who: "soyul", text: "지우는 쪽에서는 전체예요. 읽는 쪽에서는 아니에요." },
            { who: "narr", text: "(칠판의 빈자리에 분필이 스스로 한 줄을 긋는다. '읽는 사람 — ?'.)" },
            { who: "harin", text: "그 자리에 뭐가 들어가요?" },
            { who: "soyul", text: "한 명이면 1이고, 아무도 없으면 0이에요." },
            { who: "harin", text: "…제 계산에는 그게 0이었어요." },
            { who: "soyul", text: "그 0을 1로 바꾸는 게 이 방이에요." },
            { who: "harin", text: "못 바꾸면요?" },
            { who: "soyul", text: "여덟 문장은 머리말이 못 돼요. 읽는 사람이 없는 책으로 남아요." },
          ],
          hotspots: [
            {
              id: "blankSlot", x: 62, y: 38, label: "빈자리", icon: "▢",
              lines: [
                { who: "narr", text: "여덟 장 옆에 아무것도 없는 자리가 하나 있다. 못을 박았던 구멍만 남아 있다." },
                { who: "harin", text: "여기에 '읽는 사람'이라고 적은 종이를 박았다가 뗐어요." },
                { who: "soyul", text: "왜 뗐어요?" },
                { who: "harin", text: "숫자가 안 나왔어요. 사람은 세는 게 아니라고 생각했어요." },
              ],
              found: "빈자리 — 못 구멍만 남았다. '읽는 사람'을 적은 종이를 뗐다.",
            },
            {
              id: "eightList", x: 48, y: 22, label: "여덟 장 목록", icon: "▤",
              lines: [
                { who: "narr", text: "여덟 장 아래에 장 제목이 적혀 있다. 1장부터 8장까지." },
                { who: "soyul", text: "이 여덟이 표본공간이에요?" },
                { who: "harin", text: "지울 때는요." },
                { who: "soyul", text: "읽을 때는 여기에 하나가 더 붙어요." },
              ],
              found: "여덟 장 목록 — 지울 때의 표본공간. 읽을 때는 하나가 더 붙는다.",
            },
            {
              id: "erasedReader", x: 74, y: 66, label: "지운 '읽는 사람'", icon: "▨",
              lines: [
                { who: "narr", text: "지운 자리에 분필 가루가 남아 있다. 네 글자의 윤곽이 보인다." },
                { who: "harin", text: "'읽는 사람'. 제가 지웠어요." },
                { who: "soyul", text: "지우개로 지우면 홈이 남아요. 종이가 기억한다고 하셨죠." },
                { who: "harin", text: "…네. 칠판도 기억해요." },
              ],
              found: "지운 '읽는 사람' — 네 글자의 윤곽. 칠판이 기억한다.",
            },
            {
              id: "chalk8", x: 30, y: 52, label: "분모 8", icon: "⑧",
              lines: [
                { who: "narr", text: "8이 아직 칠판에 있다. 이번엔 옆에 물음표가 붙어 있다." },
                { who: "soyul", text: "8은 지운 장의 수예요. 확률의 분모가 되려면 전체여야 해요." },
                { who: "harin", text: "전체가 아니면, 8분의 8도 1이 아니에요?" },
                { who: "soyul", text: "1인 건 맞아요. 다만 그 1은 다른 사건의 확률이에요." },
              ],
              found: "분모 8 — 옆에 물음표. 8은 전체가 아닐 수 있다.",
            },
            {
              id: "eraserDown", x: 28, y: 80, label: "내려놓은 지우개", icon: "▭",
              lines: [
                { who: "narr", text: "지우개가 칠판 아래에 놓여 있다. 이번엔 집어 들지 않았다." },
                { who: "harin", text: "잠깐 내려놨어요." },
                { who: "soyul", text: "…고마워요." },
                { who: "harin", text: "아직 결정한 건 아니에요. 계산이 틀린 것 같아서요." },
              ],
              found: "내려놓은 지우개 — 하린이 잠깐 내려놓았다. 아직 결정은 아니다.",
            },
          ],
          gate: {
            clues: ["blankSlot", "eightList", "erasedReader"],
            nudge: [
              { who: "soyul", text: "빈자리와 여덟 장 목록, 그리고 지운 글씨. 셋부터요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "빠진 항", sub: "THE MISSING TERM", icon: "▢",
            lead: "하린의 계산에서 빠진 것을 찾습니다. 분모에 들어가야 하는데 없던 것. 찾지 못하면 칠판의 빈자리가 메워지지 않고, 여덟 문장은 머리말이 되지 못합니다.",
            steps: [
              {
                type: "choice",
                lead: "하린의 '확률 1'이 틀린 까닭입니다.",
                prompt: "하린의 계산에서 빠진 것은?",
                options: [
                  { text: "읽는 사람 — 표본공간에 독자가 없다", ok: true },
                  { text: "여덟 번째 장 — 8장이 하나 모자란다", who: "harin", feedback: "여덟 장은 다 있어요. 모자란 건 장이 아니에요." },
                  { text: "여름의 나이 — 열여덟을 세지 않았다", who: "soyul", feedback: "나이는 확률에 안 들어가요. 세는 건 사람 수예요." },
                  { text: "자정까지 남은 시간 — 시간이 분모다", who: "harin", feedback: "…시간이 아니라 경우를 세요." },
                ],
              },
              {
                type: "fields",
                lead: "여덟 장 중 오늘 밤 읽히는 장은 한 장뿐입니다. 그 장이 읽힐 확률은? (기약분수)",
                fields: [
                  { key: "one", label: "한 장이 읽힐 확률", answer: F(Z("B"), Z("I")), fraction: true, width: 5, example: "예: 1/2",
                    traps: [
                      { v: F(Z("B"), Z("H")), who: "harin", text: "…일곱이요? 여덟 장인데요." },
                      { v: F(Z("I"), Z("I")), who: "soyul", text: "그건 여덟 장을 다 읽었을 때예요. 한 장만 읽어요." },
                      { v: Z("I"), who: "soyul", text: "확률은 나눈 값이에요. 장 수만 적으면 안 됩니다." },
                    ] },
                ],
                wrong: { who: "soyul", text: "분모는 여덟 장, 분자는 읽히는 한 장이에요." },
              },
              {
                type: "choice",
                lead: "하린이 지우개를 내려놓았습니다. 이제 계산을 다시 씁니다.",
                prompt: "여름이 이 밤에 나올 확률은, 무엇으로 정해지나?",
                options: [
                  { text: "읽는 사람이 있으면 1, 없으면 0", ok: true },
                  { text: "여덟 장을 다 지우면 1", who: "harin", feedback: "…그게 제 계산이에요. 지운 다음이 없어요." },
                  { text: "여덟 장 중 한 장이므로 1/8", who: "soyul", feedback: "한 장이 읽히는 확률과, 여름이 나오는 사건은 달라요." },
                  { text: "누가 읽든 0 — 여름은 책 속에 있으니까", who: "harin", feedback: "…그렇게 생각했어요. 1년 동안." },
                ],
              },
            ],
            wrong: { who: "soyul", text: "분모에서 빠진 사람을 다시 넣어요. 지우면 0, 읽으면 1이에요." },
            solveLines: [
              { who: "soyul", text: "읽는 사람이 분모에 없었어요. 그게 빠진 항이에요." },
              { who: "harin", text: "…저는 사람을 글자로 셌어요." },
              { who: "soyul", text: "이제 사람으로 세면 돼요." },
              { who: "narr", text: "(칠판의 빈자리에 '읽는 사람 — 1'이 적힌다. 분필 소리가 방 안에 오래 남는다.)" },
              { who: "narr", text: "(칠판 옆의 문이 열린다. 마지막 페이지 책상 위에 여덟 구슬이 놓여 있다.)" },
            ],
            explanation: `
              <h4>표본공간에서 빠진 것</h4>
              <p>하린은 표본공간을 <b>여덟 장</b>으로 잡고, 여덟 장을 다 지우는 경우를 세어 8/8 = 1이라고 했습니다.
              그러나 '여름이 나온다'는 사건의 표본공간에는 <b>읽는 사람</b>이 들어 있어야 합니다.</p>
              <ul>
                <li>지우는 쪽에서 전체는 8장이 맞습니다. 그래서 8/8 = 1은 '다 지웠다'는 확률입니다.</li>
                <li>읽히는 사건에는 <b>읽는 사람</b>이 조건으로 들어갑니다. 사람이 0명이면 그 사건은 일어날 수 없고(0), 한 명이라도 있으면 일어납니다(1).</li>
                <li>여덟 장 중 한 장이 읽힐 확률은 1/8입니다. 그 한 장에 여름이 있으면, 읽히는 순간 여름이 나옵니다.</li>
              </ul>
              <p>확률의 분모에는 <b>사건이 일어날 수 있는 모든 경우</b>가 들어갑니다. 하린의 분모에는 독자가 없었습니다.</p>
              <p class="answer-line">정답 — 읽는 사람 · 1/8 · 읽으면 1, 지우면 0</p>`,
          },
          hints: [
            "확률의 분모에는 '일어날 수 있는 모든 경우'가 들어가요. 여덟 장이 전부인지 다시 봐요.",
            "여덟 장 중 한 장이 읽힐 확률은 장 수로 셉니다. 나머지 일곱은 읽히지 않아요.",
            "분모에 사람이 몇 명인지가 빠져 있었어요. 그 수가 0이면 사건이 일어날 수 없고, 1 이상이면 일어납니다.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── S2-R4 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "마지막 페이지", nameEn: "THE LAST PAGE",
          topic: "쓴 사람 · 마지막 문장", clock: "23:59", bg: "./assets/img/room-last.jpg",
          enter: [
            { who: "narr", text: "(마지막 페이지. 자정까지 일 분. 종이 가장자리가 노랗게 탄다.)" },
            { who: "harin", text: "소율아, 여덟 문장이 머리말이 됐어요. 마지막 줄만 남았어요." },
            { who: "soyul", text: "쓴 사람 자리요." },
            { who: "harin", text: "제가 지우려고 했어요. 그 한 줄을 지우면 계산이 끝나니까요." },
            { who: "soyul", text: "계산이 끝나면, 여름도 끝나요." },
            { who: "harin", text: "…그건 계산에 없었어요." },
            { who: "narr", text: "(책상 맞은편에 여름이 앉아 있다. 여덟 문장을 다시 읽는 동안 모습이 맺혔다.)" },
            { who: "narr", text: "(조금 비친다. 손끝부터 흐려진다.)" },
            { who: "yeoreum", text: "누나. 나는 내 이야기를 못 읽어." },
            { who: "harin", text: "…여름." },
            { who: "yeoreum", text: "끝까지 읽어 줘. 그럼 내가 여기 있을 수 있어." },
            { who: "soyul", text: "읽을게요. 대신 누나가 들어요. 앉아서." },
            { who: "narr", text: "(하린이 책상 옆 의자에 앉는다. 손에 든 지우개가 책상 위로 떨어진다.)" },
            { who: "yeoreum", text: "이름을 못 넣으면, 나는 여기 남아." },
            { who: "soyul", text: "넣을게요. 여덟 문장을 다 읽었으니까요." },
            { who: "yeoreum", text: "…밖으로 나가면, 세 해는 잊어." },
            { who: "soyul", text: "세 해요?" },
            { who: "yeoreum", text: "응. 괜찮아. 지금 읽어 주잖아." },
            { who: "yeoreum", text: "한 번에 안 나오면, 한 번 더 뽑아. 나는 기다릴 수 있어." },
            { who: "harin", text: "뽑은 구슬은 다시 넣어야 해요. 그래야 확률이 안 바뀌죠." },
            { who: "soyul", text: "1에서 두 번 다 안 나올 확률을 빼면 돼요. 그게 여사건이에요." },
          ],
          hotspots: [
            {
              id: "finalLine", x: 48, y: 60, label: "마지막 줄", icon: "▁",
              lines: [
                { who: "narr", text: "마지막 줄. '쓴 사람 —' 뒤가 비어 있다. 홈이 아주 얕다." },
                { who: "soyul", text: "여기에 이름이 들어가요." },
                { who: "harin", text: "누구 이름이요?" },
                { who: "yeoreum", text: "…내가 쓴 거니까," },
                { who: "yeoreum", text: "내 이름이야." },
              ],
              found: "마지막 줄 — '쓴 사람 —' 뒤가 비었다. 여름이 쓴 것이니 여름의 이름이다.",
            },
            {
              id: "handwriting", x: 20, y: 70, label: "여름의 손글씨", icon: "✎",
              lines: [
                { who: "narr", text: "페이지 옆에 손글씨가 있다. 획이 조금씩 흔들린다. 활자가 아니다." },
                { who: "soyul", text: "여름 글씨예요." },
                { who: "harin", text: "1년 동안 봤어요. 여덟 장의 마지막 줄이 다 이 글씨예요." },
              ],
              found: "여름의 손글씨 — 여덟 장의 마지막 줄과 같은 필체.",
            },
            {
              id: "eightSentences", x: 70, y: 40, label: "여덟 문장", icon: "▤",
              lines: [
                { who: "narr", text: "여덟 문장이 페이지 위에 떠 있다. 한 줄씩 자리를 잡고 있다." },
                { who: "soyul", text: "다 읽었어요. 하나씩." },
                { who: "harin", text: "…저는 한 번도 소리 내어 읽어 본 적이 없어요." },
                { who: "soyul", text: "그럼 지금 들어요." },
              ],
              found: "여덟 문장 — 다 모였다. 하린은 한 번도 소리 내어 읽어 본 적이 없다.",
            },
            {
              id: "clockMidnight", x: 86, y: 22, label: "자정", icon: "◷",
              lines: [
                { who: "narr", text: "책의 시계가 자정을 향한다. 초침 소리가 방 안에서 가장 크다." },
                { who: "harin", text: "넘기면 책이 하얘져요." },
                { who: "soyul", text: "넘기기 전에 읽으면 돼요." },
              ],
              found: "자정 — 넘기면 책 전체가 하얘진다. 넘기기 전에 읽으면 된다.",
            },
            {
              id: "eraserRest", x: 88, y: 66, label: "지우개", icon: "▭",
              lines: [
                { who: "narr", text: "지우개가 책상 위에 놓여 있다. 이번엔 하린의 손에서 떨어져 있다." },
                { who: "harin", text: "지우개는 사람을 지우지 않아요. 문장만 지워요." },
                { who: "soyul", text: "문장은 다시 읽으면 적혀요." },
                { who: "harin", text: "…그래서 읽는 사람이 필요해요." },
              ],
              found: "지우개 — 책상에 놓여 있다. 이번엔 들지 않았다.",
            },
          ],
          gate: {
            clues: ["finalLine", "handwriting", "eightSentences"],
            nudge: [
              { who: "soyul", text: "마지막 줄과 여름 글씨, 그리고 여덟 문장. 셋부터요." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "쓴 사람", sub: "THE AUTHOR", icon: "✒",
            lead: "마지막 줄을 채웁니다. 구슬을 두 번 뽑아 확률을 세고, 문장과 이름을 넣습니다. 이름을 넣지 못하면 빈 줄이 닫히고, 여름은 책 속에 남습니다.",
            steps: [
              {
                type: "fields",
                lead: "여덟 구슬 중 하나에 마지막 장의 문장이 있습니다. 뽑은 구슬은 다시 넣고, 두 번 뽑습니다. 적어도 한 번 그 구슬이 나올 확률은? (기약분수)",
                fields: [
                  { key: "bead", label: "적어도 한 번 그 구슬이 나올 확률", answer: F(Z("BF"), Z("GE")), fraction: true, width: 6, example: "예: 1/2",
                    traps: [
                      { v: F(Z("B"), Z("E")), who: "harin", text: "…여덟 중 하나를 두 번이니까, 하나 더하기 하나요." },
                      { v: F(Z("EJ"), Z("GE")), who: "soyul", text: "그건 두 번 다 안 나올 확률이에요. 묻는 건 적어도 한 번이에요." },
                      { v: F(Z("B"), Z("GE")), who: "harin", text: "…두 번 다 나올 확률이에요? 저는 한 번만 나오면 되는 줄 알았어요." },
                    ] },
                ],
                wrong: { who: "soyul", text: "한 번 뽑아 안 나올 확률부터 세요. 그게 두 번 겹치는 경우를 1에서 빼면 돼요." },
              },
              {
                type: "choice",
                lead: "하린이 칠판에 적었던 8분의 8 = 1을 다시 봅니다.",
                prompt: "그 1이 실제로 센 것은?",
                options: [
                  { text: "여덟 장을 다 지웠다는 것 — 읽는 사람은 빠져 있다", ok: true },
                  { text: "여름이 반드시 나온다는 것", who: "harin", feedback: "…그렇게 믿었어요. 지운 다음이 계산에 없었어요." },
                  { text: "여덟 구슬을 다 뽑았다는 것", who: "soyul", feedback: "구슬은 뽑은 게 아니에요. 장을 지운 거예요." },
                  { text: "자정까지 남은 시간이 1이라는 것", who: "harin", feedback: "…시간은 확률의 분모가 아니에요." },
                ],
              },
              {
                type: "line",
                lead: "8장의 마지막 문장입니다. 여름이 쓴 문장을 고르세요.",
                prompt: "이 장의 마지막 문장은?",
                options: [
                  { text: "읽는 사람이 있으면, 지워진 것은 다시 적힌다.", ok: true },
                  { text: "지우는 사람이 있으면, 적힌 것은 다시 지워진다.", who: "harin", feedback: "…그건 제가 하던 일이에요. 문장이 아니에요." },
                  { text: "읽는 사람이 없으면, 책은 저절로 닫힌다.", who: "soyul", feedback: "닫히지 않아요. 읽는 사람이 있으면 계속 열려 있어요." },
                  { text: "쓴 사람이 있으면, 책은 다시 쓰인다.", who: "yeoreum", feedback: "…쓴 사람은 나야. 근데 나는 내 이야기를 못 읽어." },
                ],
                note: "이 줄은 손글씨다. 여덟 장의 마지막 문장과 같은 필체 — 여름의 글씨.",
              },
            ],
            wrong: { who: "soyul", text: "확률을 먼저 세고, 마지막 줄을 읽어요." },
            solveLines: [
              { who: "soyul", text: "두 번 다 안 나올 확률이 49/64예요. 1에서 빼면 15/64." },
              { who: "soyul", text: "읽는 사람이 있으면, 지워진 것은 다시 적힌다." },
              { who: "yeoreum", text: "…그 한 줄이," },
              { who: "yeoreum", text: "나였어." },
              { who: "narr", text: "(여름이 펜을 든다. '쓴 사람 —' 뒤 빈자리에 자기 이름을 쓴다.)" },
            ],
            explanation: `
              <h4>마지막 문장</h4>
              <p>여덟 구슬 중 하나를 두 번 뽑습니다. 한 번 뽑아 그 구슬이 나올 확률은 <b>1/8</b>, 나오지 않을 확률은 <b>7/8</b>입니다.</p>
              <ul>
                <li>두 번 다 나오지 않을 확률 = 7/8 × 7/8 = <b>49/64</b></li>
                <li>적어도 한 번 나올 확률 = 1 − 49/64 = <b>15/64</b></li>
              </ul>
              <p>'적어도 한 번'은 여사건으로 셉니다. 1/8 + 1/8 = 2/8로 더하면 두 번 다 나오는 경우를 두 번 세게 됩니다.</p>
              <p>하린의 8/8 = 1은 <b>'여덟 장을 다 지웠다'</b>는 확률이었습니다. 여름이 나오는 사건의 표본공간에는
              독자가 있어야 하고, 독자가 0명이면 0, 있으면 1입니다.</p>
              <p><b>읽는 사람이 있으면, 지워진 것은 다시 적힌다.</b> — 8장, 마지막 줄 (손글씨)</p>
              <p class="answer-line">정답 — 15/64 · 다 지운 것 · 마지막 문장 확인</p>`,
          },
          hints: [
            "'적어도 한 번'은 두 번 다 안 나오는 경우부터 세요. 한 번 뽑아 안 나올 확률이 출발점이에요.",
            "한 번 뽑아 그 구슬이 나오지 않을 확률은 7/8이에요. 그 경우가 두 번 겹치는 확률을 1에서 빼면 돼요.",
            "하린의 8/8은 '다 지웠다'는 확률이에요. 마지막 줄은 여름의 손글씨이니, 지우는 쪽이 아니라 읽는 쪽을 택한 문장을 고르세요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "완전히 읽힌 페이지",
        bg: "./assets/img/ending-true-1.jpg",
        cuts: [
          { bg: "./assets/img/ending-true-1.jpg", caption: "읽는 사람이 있으면, 지워진 것은 다시 적힌다." },
          { bg: "./assets/img/ending-true-2.jpg", caption: "여름이 마지막 페이지에 자기 이름을 썼다. '쓴 사람 — 한여름'." },
          { bg: "./assets/img/ending-true-3.jpg", caption: "아침. 방송실. 소율이 1장을 읽는다." },
        ],
        letterTitle: "여름의 마지막 문장",
        letter: [
          "읽는 사람이 있으면, 지워진 것은 다시 적힌다.",
          "",
          "— 8장, 마지막 줄 (손글씨) · 쓴 사람 한여름",
        ],
        noteKicker: "이면 · 독자",
        note: "하린의 분모에는 여덟 장만 있었고, 독자가 없었다. 지우면 0, 읽으면 1. 여덟 구슬 중 하나를 뽑을 확률이 1/8이어도, 읽는 사람이 있으면 그 한 장은 다시 읽힌다 — 확률을 0과 1로 가른 것은 사람 수였다. 여름이 마지막 페이지의 '쓴 사람'이 되면서 책은 닫히지 않는다. 여름은 밖으로 나오지만 3년을 잊는다. 하린은 지우개를 내려놓고, 처음으로 자기 책을 소리 내어 읽는다.",
        outro: "책은 닫히지 않았다. 여름은 3년을 잊은 채 아침 교실에 앉아 있고, 소율은 방송에서 1장을 읽는다. 하린은 여름 옆에 앉아 처음으로 자기 책을 소리 내어 읽는다. 책등에는 아홉 번째 장 「아직 쓰이지 않은」이 인쇄되어 있다.",
      },
      recap: [
        { title: "표본공간", body: "주사위 두 개는 36. 합의 가짓수 11로 분모를 줄이면 확률이 커진다." },
        { title: "또는", body: "합이 6 또는 8: 5 + 5 = 10가지 → 10/36 = 5/18." },
        { title: "여사건", body: "'적어도 하나'는 하나도 안 일어나는 경우를 세고 1에서 뺀다. 1 − 1/4 = 3/4." },
        { title: "연속하여 일어나는 두 사건", body: "뽑은 것을 다시 넣으면 두 번의 확률이 같다. 두 번 다 안 나올 확률 7/8 × 7/8 = 49/64 → 적어도 한 번은 1 − 49/64 = 15/64." },
        { title: "순서를 세지 않는 경우", body: "5명 중 2명 = 20 ÷ 2 = 10가지." },
        { title: "표본공간에 독자", body: "확률의 분모에는 사건이 일어날 모든 경우가 들어간다. 하린에게는 읽는 사람이 빠져 있었다." },
        { title: "마지막 문장", body: "읽는 사람이 있으면, 지워진 것은 다시 적힌다." },
      ],
    },
  },
};
