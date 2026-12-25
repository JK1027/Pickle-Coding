/* ==========================================================================
   아직 쓰이지 않은 · S3-EP02 — 1초의 부품 (Ⅱ. 다항식의 곱셈과 인수분해)
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   세계관 정본: docs/math3/world-bible.md (S3 1.0) · docs/math3/ep02.md
   1단계(기본) → 일반 엔딩 「취소선이 그어진 줄」 / 2단계(심화) → 진엔딩 「내가 쓴 마지막 줄」
   시그니처 기믹: 먹지 뜨기(겹인쇄) · 묶음 실
   ========================================================================== */

/* 정답·함정 수치는 소스에 평문으로 두지 않는다.
   Z("HA") = 70 — 각 자리에 65를 더한 글자를 숫자로 되돌린다. */
const Z = (s) => Number(String(s).split("").map((c) => (c === "K" ? "." : String(c.charCodeAt(0) - 65))).join(""));
/* 2단계 입장 암호는 base64로 감싸 두고, 일반 엔딩을 본 뒤에만 화면에 쓴다. */
const _PW = (() => { try { return decodeURIComponent(escape(atob("UzMtQ0gyLTU="))); } catch (e) { return ""; } })();

/* 인수분해 조판의 서명 — 괄호 두 개의 순서를 무시하고 비교한다 */
const B = (c, s, n) => `${c === "" ? 1 : c}x${s > 0 ? "+" : "-"}${Math.abs(n)}`;
const SIG = (oc, ox, f1, f2) => {
  const out = `${oc === "" ? 1 : oc}${ox ? "x" : ""}`;
  const br = [B(...f1), f2 ? B(...f2) : ""].filter(Boolean).sort().join("");
  return `${out}(${br})`;
};

const GAME = {
  meta: {
    title: "1초의 부품",
    titleEn: "THE PARTS OF A SECOND",
    episode: "S3-EP02",
    subtitle: "중학교 3학년 수학 · 2단원",
    unit: "다항식의 곱셈과 인수분해",
    tagline: "1초는 더 쪼갤 수 없어서 끝난 것이 아니다. 부품으로 나누면 누가 만들었는지 남는다.",
    series: "아직 쓰이지 않은 · 시즌 3",
    version: "1.0",
    password: _PW,
    endingVideo: false,
  },

  characters: {
    soyul:   { name: "한소율", role: "16 · 고치는 사람", img: "./assets/characters/soyul.jpg",
               bust: "./assets/characters/soyul-bust.png", bustScale: 0.94, bustFade: true },
    dodam:   { name: "도담",   role: "14 · 수리실 견습", img: "./assets/characters/dodam.jpg",
               bust: "./assets/characters/dodam-bust.png", bustScale: 0.9, bustFade: true },
    yeoreum: { name: "여름",   role: "19 · 거울로 읽는 사람 · 3학년 선배", img: "./assets/characters/yeoreum.jpg" },
  },

  intro: {
    beats: [
      { kicker: "01:00 · 1시의 교실", line: "한소율, 열여섯. 새벽중 3학년, 문예부." },
      { kicker: "01:02 · 3년 전과 같은 교실", line: "시계만 1초 늦다. 그 1초가 오늘의 전부다." },
      { kicker: "01:06 · 책상 위 교정지", line: "활자가 거꾸로 서 있어 절반만 읽힌다. 문 너머로 찾아온 여름 선배가 거꾸로 읽어 준다." },
      { kicker: "01:10 · 바닥 아래 수리실", line: "아버지가 마지막으로 손댄 방. 반쯤 조립된 1초에 부품 두 개가 빠져 있다." },
      { kicker: "05:00 · 배본", line: "그때까지 조립하지 못하면, 이 줄은 학교 게시판에 붙는다." },
    ],
  },

  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 다섯 개의 자물쇠",
      shortName: "다섯 개의 자물쇠",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 01:00", name: "수리실 문", topic: "교정지 · 거꾸로 읽기" },
      finale: { kicker: "FINALE · 05:00", name: "취소선이 그어진 줄", topic: "1초 · 다시 늦게 간다" },
      rooms: [
        /* ─────────────────────────── ROOM 0 · 수리실 문 ─────────────────────────── */
        {
          id: "s1r0", no: "00", name: "수리실 문", nameEn: "THE REPAIR ROOM DOOR",
          topic: "교정지 · 거꾸로 읽기", clock: "01:00", bg: "./assets/img/room-door.jpg",
          enter: [
            { who: "narr", text: "(1시의 교실. 3년 전과 같은 책상, 같은 창. 시계만 1초 늦다.)" },
            { who: "soyul", text: "한소율, 열여섯. 새벽중 3학년, 문예부." },
            { who: "narr", text: "(교실 문이 열린다. 옆 반 3학년 선배 여름이 문 너머로 얼굴을 내민다. 방과 후에 아직 남아 있었다.)" },
            { who: "yeoreum", text: "…문 너머로 교정지가 보여. 거꾸로 서 있어." },
            { who: "narr", text: "(책상 위에 교정지가 놓여 있다. 활자가 거꾸로 서 있어 절반만 읽힌다.)" },
            { who: "narr", text: "(그 밑에 「수리실」이라고 적힌 봉투가 깔려 있다. 안에 숫자 6이 적힌 쪽지가 들어 있다.)" },
            { who: "yeoreum", text: "…「소율은 아버지의 마지막 수리를 끝내지 못한다. 1초는 더 쪼갤 수 없기 때문이다.」" },
            { who: "soyul", text: "여름 선배. 그거, 거꾸로 읽은 거야?" },
            { who: "yeoreum", text: "응. 이 글자, 거꾸로 서 있어. 나는 이렇게 읽었어." },
            { who: "yeoreum", text: "…새벽 다섯 시까지야? 그럼 나, 위 문예부실에서 계속 읽을게." },
            { who: "soyul", text: "장부소의 채원 선배가 어젯밤 보낸 봉투야. 수리실 6번 부품함부터 보라는 거지." },
            { who: "narr", text: "(교실 바닥 아래로 계단이 열려 있다. 수리실. 아버지가 마지막으로 손댄 방이다.)" },
            { who: "yeoreum", text: "도담이 사흘째 저기 앉아 있대. 수리실 견습이야." },
            { who: "narr", text: "(계단 아래, 조립대 위에 반쯤 조립된 1초가 있다. 부품 두 개가 빠져 있다.)" },
            { who: "soyul", text: "새벽 다섯 시까지. 그때까지 조립하지 못하면, 이 줄은 학교 게시판에 붙는다." },
          ],
          hotspots: [
            {
              id: "proof", x: 30, y: 62, label: "교정지", icon: "▤",
              lines: [
                { who: "narr", text: "A4 한 장. 활자가 좌우로 뒤집혀 찍혀 있다. 인쇄기에서 막 나온 활자면을 그대로 옮긴 자국이다." },
                { who: "soyul", text: "…아버지 글씨가 아니야. 활자야." },
                { who: "yeoreum", text: "응. 거꾸로 선 활자. …아까 읽은 줄도 여기서 나왔어." },
                { who: "soyul", text: "그럼 아버지가 쓴 줄은 아니야?" },
                { who: "yeoreum", text: "활자만 있으니까. …아마." },
              ],
              found: "교정지 — 활자가 거꾸로. 아버지 글씨가 아니라 인쇄기 활자면이다.",
            },
            {
              id: "photo", x: 68, y: 34, label: "아버지의 사진", icon: "▣",
              lines: [
                { who: "narr", text: "액자에 낡은 사진. 아버지가 조립대에 앉아 있다. 손에 작은 드라이버." },
                { who: "yeoreum", text: "…뒷면에도 글씨가 있어. 이건 거꾸로가 아니야." },
                { who: "soyul", text: "(뒤집어 본다. 뒷면에 연필로 한 줄.)" },
                { who: "narr", text: "「1초는 부품의 곱」." },
                { who: "soyul", text: "…쪼개는 게 아니야. 곱해져서 1초가 되는 거야." },
              ],
              found: "사진 뒷면 — 「1초는 부품의 곱」. 아버지의 연필.",
            },
            {
              id: "gear", x: 49, y: 88, label: "계단참의 톱니", icon: "⚙",
              lines: [
                { who: "narr", text: "계단 첫 칸에 톱니 하나가 놓여 있다. 떨어져 나온 부품." },
                { who: "soyul", text: "이가 열두 개야. 빠진 부품은 이게 아니야." },
                { who: "narr", text: "(톱니 옆에 초침 하나가 나란히 놓여 있다. 아직 움직이지 않는다.)" },
                { who: "soyul", text: "1초가 멈춰 있으면, 이 방 전체가 멈춘 거야." },
              ],
              found: "계단참의 톱니 — 이가 열두 개. 빠진 부품은 아니다.",
            },
            {
              id: "shelf", x: 14, y: 40, label: "소지품 선반", icon: "▭",
              lines: [
                { who: "narr", text: "문 옆 선반. 빨간 펜, 활자집게, 돋보기, 접는 자. 넷이 나란히 놓여 있다." },
                { who: "soyul", text: "(빨간 펜을 집어 귀에 꽂는다.)" },
                { who: "narr", text: "지우개는 없다. 이 방에는 지우는 도구가 없다." },
                { who: "soyul", text: "고치면 돼. 지우지 않고." },
              ],
              found: "소지품 선반 — 빨간 펜·활자집게·돋보기·접는 자. 지우개는 없다.",
            },
            {
              id: "door", x: 84, y: 76, label: "수리실 문", icon: "▯",
              lines: [
                { who: "narr", text: "바닥에 난 네모난 문. 경첩이 녹슬었는데도 잘 열린다." },
                { who: "soyul", text: "누가 계속 여닫았어. 사흘 동안." },
                { who: "narr", text: "문틀 아래에 작은 발자국이 겹쳐 있다. 한 사람 것만." },
                { who: "soyul", text: "도담이지." },
              ],
              found: "수리실 문 — 경첩이 녹슬었는데도 잘 열린다. 한 사람이 계속 여닫았다.",
            },
          ],
          gate: {
            clues: ["proof", "photo", "gear"],
            nudge: [
              { who: "soyul", text: "교정지와 사진, 그리고 계단참. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "choice",
            title: "부품의 곱", sub: "THE PRODUCT OF PARTS", icon: "▣",
            lead: "아버지의 사진 뒷면에 한 줄이 적혀 있습니다. 「1초는 부품의 곱」. 이 줄을 읽지 못하면 새벽 다섯 시까지 1초가 조립되지 않고, 교정지는 학교 게시판에 붙습니다.",
            prompt: "이 문장의 뜻은?",
            options: [
              { text: "1초는 시간의 단위가 아니라, 몇 개의 부품을 곱해 만든 값이다", ok: true },
              { text: "1초는 더 작은 단위가 없어서 쪼갤 수 없다", who: "soyul", feedback: "그렇게 배운 사람이 사흘 동안 아무것도 못 했어. 도담이 그랬어." },
              { text: "1초는 부품을 더해서 만든다", who: "soyul", feedback: "더하는 건 조립이 아니야. 곱해져야 1초가 돼." },
              { text: "1초는 시계의 이름이다", who: "yeoreum", feedback: "…시계는 1초를 세는 거야. 1초를 만드는 게 아니고." },
            ],
            wrong: { who: "soyul", text: "부품이 곱해져서 1초가 돼. 쪼개는 게 아니야." },
            solveLines: [
              { who: "soyul", text: "1초는 부품의 곱이야. 부품을 찾으면 1초가 맞아떨어져." },
              { who: "soyul", text: "…찾는 거야. 만드는 게 아니라. 아버지가 남겨 뒀어." },
              { who: "soyul", text: "여름 선배, 교정지는 내가 들고 내려갈게. 위에서 기다려 줘." },
              { who: "yeoreum", text: "응. …거꾸로 읽을 준비, 해 둘게." },
              { who: "narr", text: "(계단 아래에서 톱니 소리가 한 번 난다. 아직 돌지 않는다.)" },
              { who: "narr", text: "(소율이 교정지를 챙겨 바닥 문을 연다. 계단을 내려간다.)" },
            ],
            explanation: `
              <h4>1초는 부품의 곱</h4>
              <p>시간의 단위 1초는 더 작은 단위로 <b>쪼갤 수 없습니다</b>. 하지만 시계 안의 1초는
              톱니·진자·태엽 같은 <b>부품이 맞물려 만들어 내는 값</b>입니다.</p>
              <p>이 장에서 부품을 찾는 일은 <b>인수분해</b>입니다. 곱해서 그 식이 되는 것들을 찾는 일이지요.
              쪼개면 부스러기가 남지만, 인수분해하면 <b>무엇이 곱해졌는지</b>가 남습니다.</p>
              <p class="answer-line">정답 — 1초는 부품의 곱, 즉 몇 개를 곱해 만든 값</p>`,
          },
          hints: [
            "사진 뒷면의 문장을 다시 봐. '곱'이라는 말이 열쇠야.",
            "쪼개기와 나누기는 달라. 곱해서 1초가 되는 것들을 찾는 거야.",
            "계단참의 톱니와 초침을 다시 봐. 아직 아무것도 돌지 않아. 부품이 빠져 있어서.",
          ],
          next: "s1r1",
        },

        /* ─────────────────────────── ROOM 1 · 부품 선반 ─────────────────────────── */
        {
          id: "s1r1", no: "01", name: "부품 선반", nameEn: "THE PARTS SHELF",
          topic: "지수법칙 · 곱한 횟수", clock: "01:24", bg: "./assets/img/room-shelf.jpg",
          enter: [
            { who: "narr", text: "(계단 아래 수리실. 벽마다 활자함이 붙어 있다. 납 활자가 작은 칸에 나뉘어 꽂혀 있다.)" },
            { who: "dodam", text: "…선배? 문예부 선배죠. 소율 선배 아버지, 우리 수리실 선생님이 마지막에 여기 계셨어요." },
            { who: "soyul", text: "알아. 도담이지. 사흘째 여기 있었다며." },
            { who: "dodam", text: "1초도 못 만들면 시계는 어떻게 만드나요." },
            { who: "soyul", text: "1초를 만드는 게 아니야. 1초가 되는 부품을 맞추는 거야." },
            { who: "dodam", text: "쪼개는 거랑 맞추는 거랑 다른가요?" },
            { who: "soyul", text: "쪼개면 부스러기가 남아. 맞추면 네가 남아." },
            { who: "narr", text: "(활자 옆마다 작은 숫자가 붙어 있다. 상자 뚜껑에는 「겹친 횟수」라고 적혀 있다.)" },
            { who: "dodam", text: "그 작은 숫자는 뭐예요?" },
            { who: "soyul", text: "몇 번 곱했는지. 지수야. 여기서부터 세자." },
          ],
          hotspots: [
            {
              id: "expSlots", x: 34, y: 36, label: "지수 칸", icon: "⁵",
              lines: [
                { who: "narr", text: "활자면에 x²·x³이 조판되어 있다. 작은 숫자가 활자 위에 얹혀 있다." },
                { who: "dodam", text: "이걸 곱하면 몇 번 겹친 거예요?" },
                { who: "soyul", text: "2번 겹친 것과 3번 겹친 것을 곱하면, 겹친 횟수가 늘어나." },
                { who: "dodam", text: "…더해지는 거예요?" },
                { who: "soyul", text: "응. 곱할 때는 더해. 나눌 때는 빼고." },
              ],
              found: "지수 칸 — 작은 숫자는 곱한 횟수. 곱하면 더하고 나누면 뺀다.",
            },
            {
              id: "partBox", x: 62, y: 70, label: "부품 상자", icon: "▤",
              lines: [
                { who: "narr", text: "납작한 나무 상자. 뚜껑에 「6번」이라고 찍혀 있고, 옆에 「겹친 횟수」라고 연필로 적혀 있다." },
                { who: "soyul", text: "채원 선배가 가리킨 6번 부품함이야. …「겹친 횟수」는 아버지 글씨고." },
                { who: "dodam", text: "횟수를 세는 게 왜 부품이에요?" },
                { who: "soyul", text: "같은 부품을 몇 번 곱했는지가 부품의 이름이 돼. x를 세 번 곱하면 x³이야." },
              ],
              found: "부품 상자 6번 — 뚜껑에 「겹친 횟수」. 같은 부품을 몇 번 곱했는지가 부품의 이름이다.",
            },
            {
              id: "notebook", x: 22, y: 76, label: "도담의 공책", icon: "▭",
              lines: [
                { who: "narr", text: "공책이 펼쳐져 있다. 같은 줄을 여러 번 지웠다 썼다." },
                { who: "narr", text: "'2³ = 2 × 3 = 6' 이라고 적혀 있다. 옆에 물음표." },
                { who: "soyul", text: "…도담아. 이건 틀린 자리야." },
                { who: "dodam", text: "2를 세 번 곱하면 2 곱하기 3인 줄 알았어요." },
                { who: "soyul", text: "2를 세 번 곱하면 2×2×2야. 8이고." },
              ],
              found: "도담의 공책 — '2³ = 2 × 3'이라고 적혀 있다. 지수가 곱한 횟수가 아니라 곱셈으로 바뀐 자리.",
            },
            {
              id: "tray", x: 48, y: 20, label: "활자 트레이", icon: "▥",
              lines: [
                { who: "narr", text: "납 활자가 줄 맞춰 꽂혀 있다. 손으로 만지면 살짝 올록볼록하다." },
                { who: "soyul", text: "활자는 거꾸로 꽂혀 있어야 제대로 찍혀." },
                { who: "dodam", text: "거꾸로요?" },
                { who: "soyul", text: "찍히면 바로 서. 거울로 보면 거꾸로고." },
              ],
              found: "활자 트레이 — 활자는 거꾸로 꽂혀 있다. 찍히면 바로 선다.",
            },
            {
              id: "empty2", x: 80, y: 46, label: "선반의 빈 칸", icon: "▢",
              lines: [
                { who: "narr", text: "선반 아래 두 칸이 비어 있다. 먼지가 앉은 자국이 네모로 남아 있다." },
                { who: "soyul", text: "여기 있던 부품 두 개가 조립대에서 빠진 거야." },
                { who: "dodam", text: "번호는 안 적혀 있어요." },
                { who: "soyul", text: "일지에 적혀 있을 거야. 마지막 줄에." },
              ],
              found: "선반의 빈 칸 — 부품 두 개가 빠져 나간 자리. 번호는 일지에 있다.",
            },
          ],
          gate: {
            clues: ["expSlots", "partBox", "notebook"],
            nudge: [
              { who: "soyul", text: "지수 칸과 부품 상자, 그리고 도담의 공책. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "겹친 횟수", sub: "THE EXPONENT", icon: "⁵",
            lead: "활자를 조판해 지수를 맞춥니다. 곱한 횟수를 세는 것이 이 방의 전부입니다. 지수를 틀리면 1초는 조립되지 않고, 계단참 시계는 내일도 1초 늦게 갑니다.",
            steps: [
              {
                type: "typeSet",
                lead: "활자함에서 숫자를 골라 지수 자리에 끼우세요. 곱하면 지수가 어떻게 되는지 봅니다.",
                plate: "x<sup>2</sup> · x<sup>3</sup> = x<sup>{slot}</sup>",
                answer: Z("F"),
                traps: [
                  { v: Z("G"), who: "dodam", text: "…2 곱하기 3으로 했어요. 곱하면 지수는 더하는 거라고 하셨는데." },
                  { v: Z("C"), who: "soyul", text: "2와 3 중에 하나만 그대로 썼어. 겹친 횟수는 둘 다 세야 해." },
                ],
                done: { who: "soyul", text: "2번 겹친 것과 3번 겹친 것. 합쳐서 5번이야." },
              },
              {
                type: "typeSet",
                lead: "이번엔 괄호 밖에 지수가 있습니다. 괄호 안의 지수를 몇 번 겹치는지 세세요.",
                plate: "(x<sup>2</sup>)<sup>3</sup> = x<sup>{slot}</sup>",
                answer: Z("G"),
                traps: [
                  { v: Z("F"), who: "dodam", text: "…2 더하기 3을 했어요. 괄호 밖은 안쪽을 몇 번 겹치는지예요." },
                ],
                done: { who: "soyul", text: "x²을 3번 곱했어. 그러면 x를 6번 곱한 거야." },
              },
              {
                type: "fields",
                lead: "나눗셈입니다. 겹친 활자를 덜어 내면 몇 번이 남을까요.",
                fields: [
                  { key: "e", label: "x⁸ ÷ x⁵ = x의 지수", answer: Z("D"), width: 3, example: "숫자만",
                    traps: [
                      { v: Z("BD"), who: "dodam", text: "…더했어요. 나눗셈은 빼는 거예요." },
                      { v: Z("EA"), who: "soyul", text: "8과 5를 곱했어. 나눗셈은 겹친 것을 덜어 내는 거야." },
                    ] },
                ],
                wrong: { who: "soyul", text: "나눗셈은 지수를 빼. 겹친 것을 덜어 내는 거야." },
              },
              {
                type: "fields",
                lead: "계수와 문자를 따로 세세요. 곱하는 순서는 상관없습니다.",
                fields: [
                  { key: "c", label: "(2x²) × (3x) 의 계수", answer: Z("G"), width: 3, example: "숫자만",
                    traps: [
                      { v: Z("F"), who: "dodam", text: "…2 더하기 3을 했어요. 계수끼리는 곱해요." },
                    ] },
                  { key: "e", label: "(2x²) × (3x) 의 x의 지수", answer: Z("D"), width: 3, example: "숫자만",
                    traps: [
                      { v: Z("C"), who: "dodam", text: "…x²만 봤어요. 뒤에 x가 한 번 더 있어요." },
                      { v: Z("F"), who: "soyul", text: "2와 3을 지수에도 썼어. 계수는 계수끼리, 문자는 문자끼리 세." },
                    ] },
                ],
                wrong: { who: "soyul", text: "계수는 2×3, 문자는 x²·x. 따로 세." },
              },
              {
                type: "typeSet",
                lead: "마지막 활자. 0번 겹치면 무엇이 남는지 확인합니다.",
                plate: "a<sup>0</sup> = {slot}",
                answer: Z("B"),
                traps: [
                  { v: Z("A"), who: "dodam", text: "…0번 겹치면 아무것도 안 남는 줄 알았어요." },
                  { v: Z("C"), who: "soyul", text: "2는 아니야. 겹친 횟수가 0이면 원래 한 개가 그대로 남아." },
                ],
                done: { who: "soyul", text: "0번 겹쳐도 한 개는 남아. a⁰=1이야." },
              },
            ],
            wrong: { who: "soyul", text: "작은 숫자가 곱한 횟수야. 곱하면 더하고 나누면 빼." },
            solveLines: [
              { who: "soyul", text: "5, 6, 3, 6x³, 그리고 1. 다섯 개 맞았어." },
              { who: "dodam", text: "…x²·x³도 2³처럼, 곱한 횟수였네요." },
              { who: "soyul", text: "응. 2를 세 번 곱한 건 2×2×2야. 공책에 그렇게 고쳐 둬." },
              { who: "narr", text: "(선반의 빈 칸 하나가 켜진다. 활자 트레이가 한 칸씩 제자리로 돌아간다.)" },
              { who: "narr", text: "(도담을 따라 전개대 쪽으로 걸어간다.)" },
            ],
            explanation: `
              <h4>지수법칙 — 곱한 횟수</h4>
              <ul>
                <li><b>x<sup>2</sup> · x<sup>3</sup> = x<sup>5</sup></b> — 곱하면 지수를 <b>더합니다</b>. (2+3=5)</li>
                <li><b>(x<sup>2</sup>)<sup>3</sup> = x<sup>6</sup></b> — 괄호 밖 지수는 안쪽 지수를 <b>몇 번 겹치는지</b>. (2×3=6)</li>
                <li><b>x<sup>8</sup> ÷ x<sup>5</sup> = x<sup>3</sup></b> — 나누면 지수를 <b>뺍니다</b>. (8−5=3)</li>
                <li><b>(2x<sup>2</sup>) × (3x) = 6x<sup>3</sup></b> — 계수는 2×3=6, 문자는 x<sup>2</sup>·x=x<sup>3</sup>. 따로 셉니다.</li>
                <li><b>a<sup>0</sup> = 1 (a ≠ 0)</b> — 0번 겹쳐도 원래 한 개가 남습니다.</li>
              </ul>
              <p>흔한 실수는 <b>x<sup>2</sup>·x<sup>3</sup> = x<sup>6</sup></b>처럼 지수를 곱해 버리는 것,
              그리고 <b>(2x<sup>2</sup>)(3x) = 6x<sup>2</sup></b>처럼 문자를 한 번만 세는 것입니다.
              도담의 공책에 있던 <b>2<sup>3</sup> = 2×3</b>도 같은 실수입니다. 2<sup>3</sup> = 2×2×2 = 8입니다.</p>
              <p class="answer-line">정답 — 5 · 6 · 3 · 6과 3 · 1</p>`,
          },
          hints: [
            "활자 옆 작은 숫자가 무엇을 세는 숫자인지 봐.",
            "곱하면 더하고 나누면 빼. 그게 겹친 횟수야. 괄호 밖 지수는 안쪽을 몇 번 겹치는지고.",
            "도담의 공책에 2³을 2×3으로 쓴 자리가 있어. 그게 틀린 자리야.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── ROOM 2 · 전개대 ─────────────────────────── */
        {
          id: "s1r2", no: "02", name: "전개대", nameEn: "THE BLOTTING TABLE",
          topic: "다항식의 곱셈 · 겹친 자리", clock: "01:58", bg: "./assets/img/room-expand.jpg",
          enter: [
            { who: "narr", text: "(전개대. 먹지가 한 장 놓여 있고, 그 위에 괄호 두 개가 활자로 조판되어 있다.)" },
            { who: "dodam", text: "여기서 선생님이 두 번 문질렀어요. 같은 자리에 두 번 찍혔고요." },
            { who: "soyul", text: "(x+2)와 (x+3)… 겹쳐 찍으면 네 조각이 나와." },
            { who: "dodam", text: "네 조각이요?" },
            { who: "soyul", text: "x끼리, x와 수가 두 번, 수끼리. 가운데가 두 번 찍혀." },
            { who: "dodam", text: "두 번 찍히면 어떻게 해요?" },
            { who: "soyul", text: "합쳐. 겹친 자리는 한 조각이 아니야." },
            { who: "narr", text: "(격자 네 칸이 종이 위에 비친다. 가운데 두 칸만 색이 진하다.)" },
            { who: "dodam", text: "…가운데가 두 칸이에요." },
            { who: "soyul", text: "그 두 칸이 이 방의 전부야." },
          ],
          hotspots: [
            {
              id: "carbon", x: 40, y: 62, label: "먹지", icon: "▨",
              lines: [
                { who: "narr", text: "검은 먹지. 한 번 쓰면 검게 번지고, 두 번 쓰면 더 진해진다." },
                { who: "soyul", text: "한 판을 다른 판 위에 대고 문지르면, 두 판이 한 장에 찍혀." },
                { who: "dodam", text: "그럼 조각이 두 배로 늘어나요?" },
                { who: "soyul", text: "네 조각이야. 칸이 넷이니까." },
              ],
              found: "먹지 — 두 판을 겹쳐 찍으면 네 조각이 한 장에 찍힌다.",
            },
            {
              id: "grid", x: 62, y: 40, label: "네 칸 격자", icon: "▦",
              lines: [
                { who: "narr", text: "가로 두 칸, 세로 두 칸. 모두 네 칸이다." },
                { who: "dodam", text: "가운데 두 칸은 왜 색이 달라요?" },
                { who: "soyul", text: "두 번 찍힌 자리야. x와 수가 만나는 칸." },
                { who: "soyul", text: "여기가 사람들이 자주 빠뜨리는 자리야." },
              ],
              found: "네 칸 격자 — 가운데 두 칸이 두 번 찍힌 자리. 합쳐야 한 조각이 된다.",
            },
            {
              id: "arrow", x: 76, y: 72, label: "연필 화살표", icon: "➤",
              lines: [
                { who: "narr", text: "종이 위에 연필로 화살표가 그어져 있다. x 칸을 가리킨다." },
                { who: "soyul", text: "아버지가 가리킨 자리야. 가운데 항." },
                { who: "dodam", text: "왜 굳이 표시를 해 뒀을까요?" },
                { who: "soyul", text: "잊지 말라고. 사람은 여기를 자꾸 빠뜨려." },
              ],
              found: "연필 화살표 — x 칸을 가리킨다. 가운데 항을 잊지 말라는 표시.",
            },
            {
              id: "brayer", x: 20, y: 38, label: "문지르개", icon: "▬",
              lines: [
                { who: "narr", text: "낡은 문지르개. 손잡이가 손때로 반들거린다." },
                { who: "dodam", text: "이거로 사흘 동안 문질렀어요." },
                { who: "soyul", text: "두 번 찍으면 네 조각인데, 두 조각만 세고 있었어?" },
                { who: "dodam", text: "…두 조각이에요. x²과 6." },
              ],
              found: "문지르개 — 사흘 동안 문질렀다. 도담은 네 조각 중 두 조각만 세고 있었다.",
            },
            {
              id: "sheet", x: 86, y: 30, label: "찍힌 종이", icon: "▤",
              lines: [
                { who: "narr", text: "종이 귀퉁이에 검은 번짐이 있다. 겹친 자리의 흔적." },
                { who: "soyul", text: "번짐이 있는 자리가 두 번 찍힌 자리야." },
                { who: "dodam", text: "번짐을 지우면 안 돼요?" },
                { who: "soyul", text: "지우면 자리가 찢어져. 위에 고쳐 써." },
              ],
              found: "찍힌 종이 — 검은 번짐이 두 번 찍힌 자리. 지우면 자리가 찢어진다.",
            },
          ],
          gate: {
            clues: ["carbon", "grid", "arrow"],
            nudge: [
              { who: "soyul", text: "먹지와 네 칸 격자, 그리고 연필 화살표. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "먹지 뜨기", sub: "THE BLOTTER", icon: "▨",
            lead: "먹지를 대고 두 번 문질러, 두 괄호를 한 장에 겹쳐 찍습니다. 겹친 자리는 합쳐야 조각이 됩니다. 가운데 두 조각을 합치지 못하면 1초의 톱니가 그 자리에서 멈춥니다.",
            steps: [
              {
                type: "blot",
                lead: "먹지를 대고 문질러 (x+2)와 (x+3)을 겹쳐 찍으세요. 네 조각이 나오면, 겹친 두 조각을 눌러 합칩니다.",
                left: "(x+2)",
                right: "(x+3)",
                pieces: [
                  { id: "xx", html: "x<sup>2</sup>" },
                  { id: "a", html: "2x", mid: true },
                  { id: "b", html: "3x", mid: true },
                  { id: "cc", html: "6" },
                ],
                merged: "5x",
                hint: { who: "soyul", text: "먼저 먹지를 문질러. 두 판이 한 장에 찍혀야 조각이 보여." },
                wrongMerge: { who: "soyul", text: "겹친 자리는 가운데 두 조각이야. x와 수가 만나는 칸." },
                notMerged: { who: "soyul", text: "가운데 두 조각이 아직 따로 있어. 합치지 않았어." },
                done: { who: "dodam", text: "…2x랑 3x가 5x가 됐어요. 조각이 셋이 됐어요." },
              },
              {
                type: "poly",
                lead: "찍힌 세 조각을 차수별 칸에 넣어 식을 세우세요. 조각은 x², 5x, 6입니다.",
                prompt: "(x+2)(x+3) 을 전개한 식",
                answer: [Z("B"), Z("F"), Z("G")],
                traps: [
                  { v: [Z("B"), Z("A"), Z("G")], who: "dodam", text: "…가운데가 비었어요. 조각이 하나 모자라요." },
                  { v: [Z("B"), Z("D"), Z("G")], who: "soyul", text: "가운데 조각을 하나만 넣었어. 2x와 3x 둘 다 들어가야 해." },
                ],
                wrong: { who: "soyul", text: "가운데 항은 2x+3x=5x야. 곱만 남기지 않아." },
              },
              {
                type: "poly",
                lead: "이번엔 괄호 하나를 2x가 감쌉니다. 두 항 모두에 곱해지도록 조판하세요.",
                prompt: "2x(x−3)을 전개한 식",
                answer: [Z("C"), -Z("G"), Z("A")],
                traps: [
                  { v: [Z("C"), Z("A"), -Z("D")], who: "dodam", text: "…뒤의 −3에 2x를 안 곱했어요. 계수도 곱해져야 해요." },
                  { v: [Z("C"), Z("A"), Z("A")], who: "soyul", text: "x 항이 아예 없어. 2x 곱하기 −3도 항이야." },
                ],
                wrong: { who: "soyul", text: "2x를 괄호 안 두 항 모두에 곱해. −3도 2x와 곱해져야 해." },
              },
              {
                type: "poly",
                lead: "같은 괄호를 두 번 찍습니다. 계수도 제곱된다는 것을 잊지 마세요.",
                prompt: "(2x+1)² 을 전개한 식",
                answer: [Z("E"), Z("E"), Z("B")],
                traps: [
                  { v: [Z("C"), Z("E"), Z("B")], who: "soyul", text: "계수도 제곱해. (2x)²=4x²이야." },
                  { v: [Z("E"), Z("A"), Z("B")], who: "dodam", text: "…가운데가 비었어요. 2×2x×1=4x가 남아요." },
                ],
                wrong: { who: "soyul", text: "첫 항은 (2x)², 가운데는 2×2x×1, 끝은 1²이야." },
              },
              {
                type: "fields",
                lead: "근호가 들어 있어도 겹친 자리는 같습니다. 값을 하나의 수로 적으세요.",
                fields: [
                  { key: "v", label: "(√3+√2)(√3−√2) 의 값", answer: Z("B"), width: 4, example: "숫자만",
                    traps: [
                      { v: Z("F"), who: "dodam", text: "…3 더하기 2를 했어요. 근호를 더한 게 아니라, 제곱의 차예요." },
                      { v: Z("G"), who: "soyul", text: "6은 3×2야. 합과 차의 곱은 제곱의 차. 3−2야." },
                    ] },
                ],
                wrong: { who: "soyul", text: "합과 차의 곱은 제곱의 차. 3−2를 세." },
              },
            ],
            wrong: { who: "soyul", text: "네 조각을 차수별 칸에 넣어 봐. 가운데 두 조각을 합쳐." },
            solveLines: [
              { who: "soyul", text: "x²+5x+6. 네 조각이 세 조각이 됐어." },
              { who: "dodam", text: "선생님이 화살표를 그려 둔 이유를 알겠어요." },
              { who: "soyul", text: "여기를 빠뜨리면 1초가 안 맞아." },
              { who: "narr", text: "(먹지가 스스로 말린다. 종이 위 네 칸이 한 줄로 정리된다.)" },
              { who: "narr", text: "(옆 작업대인 인수분해대로 간다.)" },
            ],
            explanation: `
              <h4>다항식의 곱셈 — 겹치는 자리</h4>
              <p>(x+2)(x+3)을 겹쳐 찍으면 네 조각이 나옵니다.</p>
              <p style="text-align:center"><b>(x+2)(x+3) = x·x + x·3 + 2·x + 2·3 = x<sup>2</sup> + 3x + 2x + 6</b></p>
              <p>가운데 <b>3x와 2x는 같은 자리에 두 번 찍힌 조각</b>이므로 합쳐 <b>5x</b>가 됩니다.
              그래서 결과는 <b>x<sup>2</sup> + 5x + 6</b>입니다.</p>
              <ul>
                <li><b>2x(x−3) = 2x<sup>2</sup> − 6x</b> — 2x를 두 항 모두에 곱합니다. (−3)×2x를 빠뜨리지 않습니다.</li>
                <li><b>(2x+1)<sup>2</sup> = 4x<sup>2</sup> + 4x + 1</b> — (2x)<sup>2</sup>=4x<sup>2</sup>, 2×2x×1=4x, 1<sup>2</sup>=1.</li>
                <li><b>(√3+√2)(√3−√2) = 3 − 2 = 1</b> — 합과 차의 곱은 제곱의 차입니다.</li>
              </ul>
              <p>흔한 실수는 가운데 항을 빠뜨려 <b>x<sup>2</sup>+6</b>이라고 쓰는 것,
              <b>2x<sup>2</sup>−3</b>, <b>2x<sup>2</sup>+4x+1</b>, 그리고 근호를 더해 <b>5</b>라고 쓰는 것입니다.</p>
              <p class="answer-line">정답 — x²+5x+6 · 2x²−6x · 4x²+4x+1 · 1</p>`,
          },
          hints: [
            "먹지를 대고 두 번 문질러 봐. 같은 자리에 두 번 찍히는 조각이 있어.",
            "네 조각을 차수별 칸에 넣어 봐. x 칸에 두 조각이 들어가지?",
            "아버지의 화살표가 x 칸을 가리키고 있어. 그 두 조각을 합쳐.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── ROOM 3 · 인수분해대 ─────────────────────────── */
        {
          id: "s1r3", no: "03", name: "인수분해대", nameEn: "THE FACTORING TABLE",
          topic: "공통인수 · 먼저 묶기", clock: "02:36", bg: "./assets/img/room-factor.jpg",
          enter: [
            { who: "narr", text: "(인수분해대. 실타래가 놓여 있고, 항 카드가 네 장 흩어져 있다.)" },
            { who: "soyul", text: "곱해서 식이 되는 부품을 찾는 거야. 거꾸로 가는 거지." },
            { who: "dodam", text: "거꾸로요?" },
            { who: "soyul", text: "전개는 펼치는 거고, 인수분해는 묶는 거야." },
            { who: "dodam", text: "묶으면 뭐가 보여요?" },
            { who: "soyul", text: "누가 만들었는지." },
            { who: "narr", text: "(작업대에 아버지의 연필 글씨가 남아 있다. 「먼저 묶어라」.)" },
            { who: "dodam", text: "먼저요?" },
            { who: "soyul", text: "공통인수부터. 안에 남아 있으면 끝이 아니야." },
            { who: "narr", text: "(두 장씩 짝지으면 공통으로 적힌 수가 있다. 실로 묶으면 밖으로 당겨진다.)" },
          ],
          hotspots: [
            {
              id: "spool", x: 30, y: 66, label: "실타래", icon: "◎",
              lines: [
                { who: "narr", text: "붉은 실타래. 실 끝에 매듭이 하나 묶여 있다." },
                { who: "soyul", text: "매듭이 하나면, 한 번 묶고 안을 보라는 뜻이야." },
                { who: "dodam", text: "두 번 묶으면요?" },
                { who: "soyul", text: "한 번 묶어야 안이 가벼워져. 가벼워진 안은 또 나눌 수 있어." },
              ],
              found: "실타래 — 매듭 하나. 한 번 묶고, 안에서 또 나눌 수 있어야 한다.",
            },
            {
              id: "cards", x: 56, y: 48, label: "항 카드", icon: "▤",
              lines: [
                { who: "narr", text: "카드 네 장. 3x², −6x, 2x², −8이 적혀 있다." },
                { who: "dodam", text: "네 장이 다 달라요." },
                { who: "soyul", text: "달라도 같이 들어 있는 수가 있어. 그게 공통인수야." },
                { who: "soyul", text: "3x²과 −6x에는 3과 x가 같이 들어 있어." },
              ],
              found: "항 카드 — 모양은 달라도 같이 들어 있는 수가 있다. 그것이 공통인수.",
            },
            {
              id: "note", x: 74, y: 30, label: "「먼저 묶어라」", icon: "✎",
              lines: [
                { who: "narr", text: "작업대 위 연필 글씨. 「먼저 묶어라」. 그 아래에 밑줄이 두 번." },
                { who: "soyul", text: "아버지가 두 번 밑줄을 그었어." },
                { who: "dodam", text: "그렇게 중요해요?" },
                { who: "soyul", text: "응. 공통인수를 안 빼면 끝까지 인수분해한 게 아니야." },
              ],
              found: "「먼저 묶어라」 — 두 번 밑줄. 공통인수를 빼지 않으면 끝이 아니다.",
            },
            {
              id: "nails", x: 16, y: 34, label: "묶음 못", icon: "◉",
              lines: [
                { who: "narr", text: "작은 놋쇠 못 네 개. 카드를 고정하는 데 쓴다." },
                { who: "soyul", text: "네 개면 카드 네 장을 다 고정할 수 있어." },
                { who: "dodam", text: "두 장만 고정하면요?" },
                { who: "soyul", text: "나머지 두 장이 바닥에 남아. 그러면 안 묶인 거야." },
              ],
              found: "묶음 못 — 네 개. 묶는 항은 모두 고정되어야 한다.",
            },
            {
              id: "taut", x: 84, y: 62, label: "팽팽한 실", icon: "≈",
              lines: [
                { who: "narr", text: "작업대 끝에 실이 팽팽하게 걸려 있다. 누가 당긴 자국." },
                { who: "dodam", text: "선생님이 여기서 당기셨나 봐요." },
                { who: "soyul", text: "당기면 안이 가벼워져. 그다음에 또 나눌 수 있어." },
                { who: "soyul", text: "2x²−8이면 2를 먼저 빼. 그러면 x²−4가 보여." },
              ],
              found: "팽팽한 실 — 당기면 괄호 안이 가벼워진다. 그다음에 또 나눌 수 있다.",
            },
          ],
          gate: {
            clues: ["spool", "cards", "note"],
            nudge: [
              { who: "soyul", text: "실타래와 항 카드, 그리고 「먼저 묶어라」. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "묶음 실", sub: "THE THREAD", icon: "≈",
            lead: "항 카드에 실을 걸고, 공통인수를 골라 밖으로 당깁니다. 묶은 뒤 안이 가벼워져야 끝입니다. 끝까지 묶지 못하면 1초는 반쯤 조립된 채로 남고, 아버지의 마지막 수리는 미완이 됩니다.",
            steps: [
              {
                type: "thread",
                lead: "아버지의 작업대 카드입니다. 3x²과 −6x, 두 항에 함께 들어 있는 공통인수를 실에 걸어 밖으로 당기세요.",
                terms: ["3x<sup>2</sup>", "−6x"],
                tiles: ["2", "3", "x", "3x", "6"],
                answer: "3x",
                result: "3x(x−2)",
                inner: "x − 2",
                traps: [
                  { tile: "3", who: "dodam", text: "…3으로 묶으면 안에 x가 남아요. 문자도 같이 묶여야 해요." },
                  { tile: "x", who: "soyul", text: "x로 묶으면 계수 3이 안에서 기다려. 아직 안 끝났어." },
                  { tile: "6", who: "dodam", text: "6은 −6x에는 들어가지만 3x²에는 안 들어가요." },
                  { tile: "2", who: "soyul", text: "2는 3x²에 안 들어가. 두 항에 다 들어가는 수여야 해." },
                ],
                done: { who: "soyul", text: "3x로 묶으면 3x²÷3x=x, −6x÷3x=−2. 안이 x−2가 돼." },
              },
              {
                type: "factor",
                lead: "아버지가 묶어 둔 카드를 끝까지 풉니다. 공통인수 2를 먼저 빼고, 남은 x²−4를 제곱의 차로 한 번 더 나누세요.",
                prompt: "작업대 카드 — 2x²−8을 끝까지 인수분해",
                answer: { out: [Z("C"), false], f1: [Z("B"), 1, Z("C")], f2: [Z("B"), -1, Z("C")] },
                traps: [
                  { sig: SIG("", false, [Z("C"), 1, Z("E")], [Z("B"), -1, Z("C")]), who: "soyul", text: "공통인수 2가 괄호 안에 남아 있어. 먼저 빼야 끝이야." },
                  { sig: SIG("", false, [Z("B"), 1, Z("C")], [Z("B"), -1, Z("C")]), who: "dodam", text: "…2를 안 뺐어요. 밖에 2가 있어야 해요." },
                  { sig: SIG("", false, [Z("B"), -1, Z("C")], [Z("B"), -1, Z("C")]), who: "dodam", text: "…같은 괄호를 두 번 썼어요. 제곱의 차는 합과 차로 갈라져요." },
                ],
                notDone: { who: "soyul", text: "괄호 안을 또 나눌 수 있어. 끝까지 인수분해해." },
                wrong: { who: "soyul", text: "공통인수 2를 먼저 빼면 (x+2)(x−2)가 보여." },
              },
              {
                type: "factor",
                lead: "제곱 두 개의 차입니다. 합과 차로 갈라 보세요.",
                prompt: "4x²−9 를 인수분해",
                answer: { out: ["", false], f1: [Z("C"), 1, Z("D")], f2: [Z("C"), -1, Z("D")] },
                traps: [
                  { sig: SIG("", false, [Z("C"), -1, Z("D")], [Z("C"), -1, Z("D")]), who: "soyul", text: "제곱 두 개의 차는 합과 차로 갈라져. (2x)²과 3²이야." },
                  { sig: SIG("", false, [Z("C"), 1, Z("D")], [Z("B"), -1, Z("D")]), who: "dodam", text: "…괄호마다 x의 계수가 달라요. 4x²이 되려면 양쪽 다 2x여야 해요." },
                ],
                notDone: { who: "soyul", text: "두 괄호를 다 채워야 끝이야." },
                wrong: { who: "soyul", text: "제곱 두 개의 차는 (a+b)(a−b). 같은 괄호 두 개가 아니야." },
              },
            ],
            wrong: { who: "soyul", text: "모든 항에 같은 수가 들어 있는지 먼저 봐. 묶은 뒤 각 항을 나눠." },
            solveLines: [
              { who: "soyul", text: "3x(x−2), 2(x+2)(x−2), (2x+3)(2x−3)." },
              { who: "dodam", text: "…묶으니까 안이 가벼워지네요." },
              { who: "soyul", text: "가벼워져야 또 나눌 수 있어." },
              { who: "narr", text: "(실이 팽팽해지더니 카드 두 장이 밖으로 밀려 나온다. 안에는 두 장만 남는다.)" },
              { who: "narr", text: "(벽 거울 앞으로 간다.)" },
            ],
            explanation: `
              <h4>인수분해 — 먼저 묶고, 끝까지</h4>
              <ul>
                <li><b>3x<sup>2</sup> − 6x = 3x(x − 2)</b> — 3x로 묶으면 3x<sup>2</sup>÷3x=x, −6x÷3x=−2.</li>
                <li><b>2x<sup>2</sup> − 8 = 2(x<sup>2</sup> − 4) = 2(x+2)(x−2)</b> — 공통인수 2를 먼저 빼야 괄호 안이 보입니다.</li>
                <li><b>4x<sup>2</sup> − 9 = (2x+3)(2x−3)</b> — (2x)<sup>2</sup>−3<sup>2</sup>, 제곱의 차입니다.</li>
              </ul>
              <p>흔한 실수는 <b>3x(x−6)</b>처럼 묶은 뒤 나누기를 틀리는 것,
              <b>(2x+4)(x−2)</b>처럼 공통인수를 괄호 안에 남기는 것,
              <b>(2x−3)<sup>2</sup></b>처럼 제곱의 차를 완전제곱으로 쓰는 것입니다.</p>
              <p class="answer-line">정답 — 3x(x−2) · 2(x+2)(x−2) · (2x+3)(2x−3)</p>`,
          },
          hints: [
            "실로 묶을 수 있는 항이 있는지 먼저 봐. 모든 항에 같은 수가 들어 있지?",
            "묶어서 밖으로 당기면 괄호 안이 가벼워져. 그다음에 또 나눌 수 있어.",
            "아버지가 「먼저 묶어라」라고 적었어. 2번 문제의 2를 아직 안 뺐지?",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── ROOM 4 · 거울 활자 ─────────────────────────── */
        {
          id: "s1r4", no: "04", name: "거울 활자", nameEn: "THE MIRROR TYPE",
          topic: "곱셈 공식 · 부호", clock: "03:20", bg: "./assets/img/room-mirror.jpg",
          enter: [
            { who: "narr", text: "(벽 거울. 그 앞에 활자면이 세워져 있다. 글자가 좌우로 뒤집혀 있다.)" },
            { who: "dodam", text: "이건 선생님이 뒤집어 놓은 거예요. 부호가 자꾸 반대로 보여요." },
            { who: "soyul", text: "거울에서는 −가 +로 보여. 원래 부호를 확인해야 해." },
            { who: "dodam", text: "어떻게요?" },
            { who: "soyul", text: "가운데 항이 있는지 보면 돼. 합과 차는 가운데가 사라져." },
            { who: "narr", text: "(부호 카드가 바닥에 흩어져 있다. 몇 장은 뒤집혀 있다.)" },
            { who: "dodam", text: "…선배는 왜 이걸 끝내러 왔어요?" },
            { who: "soyul", text: "아버지가 마지막에 손댄 게 여기야. 대신 끝내 주려고 온 건 아니야." },
            { who: "dodam", text: "그럼 뭐 하러요?" },
            { who: "soyul", text: "(귀에 꽂았던 빨간 펜을 내리며) 빠진 걸 채우러. 그다음은 네가 끝내." },
          ],
          hotspots: [
            {
              id: "mirror", x: 46, y: 40, label: "벽 거울", icon: "▯",
              lines: [
                { who: "narr", text: "키만 한 거울. 유리가 오래돼 가장자리가 검게 죽었다." },
                { who: "soyul", text: "활자를 거울로 읽으면 부호가 뒤집혀. 여름은 이걸 바로 읽어." },
                { who: "dodam", text: "선배는요?" },
                { who: "soyul", text: "나는 아직 절반만 읽어. 대신 계산으로 확인해." },
              ],
              found: "벽 거울 — 활자를 비추면 부호가 뒤집힌다. 여름은 바로 읽는다.",
            },
            {
              id: "plate", x: 22, y: 56, label: "활자면", icon: "▥",
              lines: [
                { who: "narr", text: "활자면에 x²−8x+16이 조판되어 있다. 거꾸로 선 글자." },
                { who: "soyul", text: "이건 완전제곱이야. 같은 괄호를 두 번 찍은 거지." },
                { who: "dodam", text: "거울로 보면 부호가 반대로 보여요." },
                { who: "soyul", text: "그래서 부호 카드를 따로 확인해야 해." },
              ],
              found: "활자면 — x²−8x+16. 같은 괄호를 두 번 찍은 완전제곱.",
            },
            {
              id: "fatherSign", x: 78, y: 66, label: "뒤집힌 부호", icon: "±",
              lines: [
                { who: "narr", text: "작업대에 부호 카드가 놓여 있다. −가 +로 뒤집혀 있다." },
                { who: "soyul", text: "아버지가 뒤집어 놓았어. 헷갈리지 말라고." },
                { who: "dodam", text: "일부러요?" },
                { who: "soyul", text: "일부러. 부호를 확인하라는 표시야." },
              ],
              found: "뒤집힌 부호 — −가 +로 보인다. 아버지가 일부러 뒤집어 두었다.",
            },
            {
              id: "cardsSign", x: 62, y: 84, label: "부호 카드", icon: "▤",
              lines: [
                { who: "narr", text: "바닥에 부호 카드가 흩어져 있다. +가 일곱 장, −가 다섯 장." },
                { who: "dodam", text: "왜 +가 더 많아요?" },
                { who: "soyul", text: "뒤집힌 게 섞여 있어. 거울 앞에서는 반대로 읽어야 해." },
              ],
              found: "부호 카드 — + 일곱, − 다섯. 뒤집힌 카드가 섞여 있다.",
            },
            {
              id: "lamp4", x: 88, y: 26, label: "등잔", icon: "◉",
              lines: [
                { who: "narr", text: "거울 위쪽에 등잔 하나. 거울이 그 빛을 방바닥에 되비춘다." },
                { who: "soyul", text: "빛도 뒤집혀. 거울은 전부 뒤집어." },
                { who: "dodam", text: "…그럼 뭘 믿어요?" },
                { who: "soyul", text: "계산. 계산은 안 뒤집혀." },
              ],
              found: "등잔 — 거울이 빛을 되비춘다. 거울은 전부 뒤집는다. 계산만 안 뒤집힌다.",
            },
          ],
          gate: {
            clues: ["mirror", "plate", "fatherSign"],
            nudge: [
              { who: "soyul", text: "거울과 활자면, 그리고 뒤집힌 부호. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "거울 활자", sub: "THE MIRROR", icon: "±",
            lead: "거울에 비친 활자를 바로 세우고, 부호가 사라지는 자리를 확인합니다. 부호를 잘못 세우면 식이 뒤집힌 채로 찍혀서, 거울 속 활자가 그대로 인쇄됩니다.",
            steps: [
              {
                type: "mirror",
                lead: "활자면을 거울에 비추면 글자가 뒤집힙니다. 한 번 비춰 보고, 바로 선 글자와 비교하세요.",
                plate: "x<sup>2</sup> − 8x + 16",
                readFirst: "거울에 비추기",
                readAgain: "바로 세우기",
                prompt: "활자면을 한 번 비추고, 가운데 항이 그대로 남아 있는지 확인하세요.",
                note: { who: "soyul", text: "가운데 항이 남아 있어. 부호는 사라지지 않아. 뒤집혀 보일 뿐이야." },
              },
              {
                type: "poly",
                lead: "같은 수의 합과 차입니다. 가운데 두 조각이 어떻게 되는지 조판하세요.",
                prompt: "(x+4)(x−4) 를 전개한 식",
                answer: [Z("B"), Z("A"), -Z("BG")],
                traps: [
                  { v: [Z("B"), -Z("I"), -Z("BG")], who: "dodam", text: "…합과 차인데 가운데 항이 남았어요. −4x와 +4x는 둘 다 있어서 0이 돼요." },
                  { v: [Z("B"), Z("A"), Z("BG")], who: "soyul", text: "부호를 확인해. (x+4)(x−4)의 끝은 −16이야." },
                ],
                wrong: { who: "soyul", text: "같은 수의 합과 차는 가운데 항이 사라져. −4x+4x=0이야." },
              },
              {
                type: "poly",
                lead: "이번엔 같은 괄호를 두 번 찍습니다. 합과 차와 헷갈리지 마세요.",
                prompt: "(x−4)² 를 전개한 식",
                answer: [Z("B"), -Z("I"), Z("BG")],
                traps: [
                  { v: [Z("B"), Z("A"), -Z("BG")], who: "soyul", text: "(x−4)²과 (x+4)(x−4)는 달라. 가운데 −8x가 남아." },
                  { v: [Z("B"), -Z("I"), -Z("BG")], who: "dodam", text: "…(−4)²=+16이에요. 끝 부호가 뒤집혔어요." },
                ],
                wrong: { who: "soyul", text: "같은 괄호 두 번은 가운데 항이 살아. −8x야." },
              },
              {
                type: "factor",
                lead: "이제 반대로 묶습니다. 곱해서 9, 더해서 6인 두 수를 찾으세요.",
                prompt: "x²+6x+9 를 인수분해",
                answer: { out: ["", false], f1: [Z("B"), 1, Z("D")], f2: [Z("B"), 1, Z("D")] },
                traps: [
                  { sig: SIG("", false, [Z("B"), 1, Z("G")], [Z("B"), 1, Z("D")]), who: "soyul", text: "곱해서 9, 더해서 6인 두 수는 3과 3뿐이야." },
                  { sig: SIG("", false, [Z("B"), 1, Z("D")], [Z("B"), -1, Z("D")]), who: "dodam", text: "…부호를 뒤집었어요. 6x가 남으려면 둘 다 +여야 해요." },
                ],
                done: { who: "dodam", text: "3과 3이에요. 같은 괄호 두 번." },
              },
              {
                type: "factor",
                lead: "제곱 두 개의 차입니다. 같은 괄호 두 개가 아니라는 것을 확인하세요.",
                prompt: "x²−25 를 인수분해",
                answer: { out: ["", false], f1: [Z("B"), 1, Z("F")], f2: [Z("B"), -1, Z("F")] },
                traps: [
                  { sig: SIG("", false, [Z("B"), -1, Z("F")], [Z("B"), -1, Z("F")]), who: "soyul", text: "제곱 두 개의 차는 (a+b)(a−b). 같은 괄호 두 개가 아니야." },
                  { sig: SIG("", false, [Z("B"), 1, Z("F")], [Z("B"), 1, Z("F")]), who: "dodam", text: "…합끼리 곱하면 x²+10x+25가 돼요. 가운데가 생겨요." },
                ],
                done: { who: "soyul", text: "합과 차. 가운데가 사라지는 짝이야." },
              },
            ],
            wrong: { who: "soyul", text: "가운데 항이 있는지 없는지가 두 공식의 차이야." },
            solveLines: [
              { who: "soyul", text: "x²−16, x²−8x+16, (x+3)², (x+5)(x−5)." },
              { who: "dodam", text: "거울에 비친 부호도 계산으로 확인해야 하는 거였네요." },
              { who: "soyul", text: "응. 확인하면 돼. 무서운 건 안 보이는 부호야." },
              { who: "narr", text: "(거울 속 활자가 한 번 뒤집히더니, 이번엔 화면과 같은 방향으로 선다.)" },
              { who: "narr", text: "(1초 조립대 앞으로 간다.)" },
            ],
            explanation: `
              <h4>곱셈 공식 — 가운데 항이 있느냐 없느냐</h4>
              <ul>
                <li><b>(x+4)(x−4) = x<sup>2</sup> − 16</b> — 같은 수의 합과 차. 가운데 −4x+4x=0.</li>
                <li><b>(x−4)<sup>2</sup> = x<sup>2</sup> − 8x + 16</b> — 같은 괄호 두 번. 가운데 −8x가 남습니다.</li>
                <li><b>x<sup>2</sup>+6x+9 = (x+3)<sup>2</sup></b> — 곱해서 9, 더해서 6인 두 수는 3과 3.</li>
                <li><b>x<sup>2</sup>−25 = (x+5)(x−5)</b> — 제곱 두 개의 차는 합과 차로 갈라집니다.</li>
              </ul>
              <p>흔한 실수는 합과 차를 <b>x<sup>2</sup>−8x−16</b>으로 쓰는 것, 완전제곱을
              <b>(x−5)<sup>2</sup></b>로 쓰는 것, 그리고 다른 두 수를 골라 <b>(x+6)(x+3)</b>로 쓰는 것입니다.</p>
              <p class="answer-line">정답 — x²−16 · x²−8x+16 · (x+3)² · (x+5)(x−5)</p>`,
          },
          hints: [
            "활자면을 거울에 비춰 봐. 어떤 부호가 사라지고 어떤 부호가 생기지?",
            "가운데 항이 있는지 없는지가 두 공식의 차이야.",
            "거울에 비친 (x−4)의 −가 원래 무엇이었는지 봐. 아버지가 뒤집어 놓은 부호야.",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── ROOM 5 · 1초 조립대 ─────────────────────────── */
        {
          id: "s1r5", no: "05", name: "1초 조립대", nameEn: "THE SECOND, ASSEMBLED",
          topic: "인수분해 · 마지막 세 자리", clock: "04:02", bg: "./assets/img/room-assembly.jpg",
          enter: [
            { who: "narr", text: "(조립대. 유리 안에서 1초가 반쯤 조립된 채 멈춰 있다. 부품 두 칸이 비어 있다.)" },
            { who: "dodam", text: "두 개만 끼우면 돌아가요. 번호는 모르겠어요." },
            { who: "soyul", text: "일지에 적혀 있어. 마지막 줄." },
            { who: "narr", text: "(일지 마지막 줄: 「부품: □, □」. 연필 자국이 아주 얕게 남아 있다.)" },
            { who: "dodam", text: "곱이 끝 항, 합이 가운데 항이라고 선생님이 적어 두셨어요." },
            { who: "soyul", text: "그럼 두 부품은 그 두 수야." },
            { who: "dodam", text: "1과 6이에요?" },
            { who: "soyul", text: "합을 봐. 1+6은 7이야. 가운데 항은 5고." },
            { who: "dodam", text: "…합이 5가 아니네요." },
            { who: "soyul", text: "다이얼은 두 번호의 합을 받아. 계산해서 넣자." },
          ],
          hotspots: [
            {
              id: "clock", x: 44, y: 44, label: "반쯤 조립된 1초", icon: "◷",
              lines: [
                { who: "narr", text: "유리 안에 톱니가 맞물려 있다. 한 칸에서 딱 멈췄다." },
                { who: "dodam", text: "제가 여기 앉은 지 사흘째인데, 한 칸도 안 움직였어요." },
                { who: "soyul", text: "부품이 두 개 빠져서야. 하나만 빠져도 안 돌아." },
                { who: "dodam", text: "…그럼 곱이라는 말도 그거예요?" },
                { who: "soyul", text: "응. 다 있어야 1초가 돼." },
              ],
              found: "반쯤 조립된 1초 — 부품 두 개가 빠져 한 칸에서 멈췄다.",
            },
            {
              id: "slots", x: 66, y: 60, label: "부품 두 칸", icon: "▢",
              lines: [
                { who: "narr", text: "놋쇠 홈 두 개. 크기가 다르다. 작은 홈과 큰 홈." },
                { who: "dodam", text: "부품 두 개는 제가 갖고 있어요. 크기가 달라서 같은 건 안 들어가요." },
                { who: "soyul", text: "다른 두 수야. 곱이 6, 합이 5." },
                { who: "soyul", text: "그런 두 수는 하나뿐이야." },
              ],
              found: "부품 두 칸 — 크기가 다른 홈 둘. 서로 다른 두 수가 들어간다.",
            },
            {
              id: "scratch", x: 26, y: 78, label: "긁힌 자국", icon: "▨",
              lines: [
                { who: "narr", text: "조립대 밑면에 날카로운 자국. 숫자 하나가 긁혀 있다." },
                { who: "dodam", text: "…5예요?" },
                { who: "soyul", text: "다이얼에 넣는 수야. 두 번호의 합." },
                { who: "narr", text: "(자국은 아주 오래됐다. 아버지가 긁은 것이 분명하다.)" },
              ],
              found: "긁힌 자국 — 조립대 밑면의 숫자 하나. 다이얼에 넣는 수.",
            },
            {
              id: "ledger", x: 82, y: 34, label: "일지 마지막 줄", icon: "▤",
              lines: [
                { who: "narr", text: "일지 마지막 줄. 「부품: □, □」. 위에 아버지의 연필로 한 줄이 적혀 있다." },
                { who: "narr", text: "「곱이 끝 항, 합이 가운데 항」." },
                { who: "narr", text: "여백에 계산이 하나 있다." },
                { who: "soyul", text: "(여백의 계산은 연필이 아니야. 활자야.)" },
                { who: "dodam", text: "선생님이 쓰신 거 아니에요?" },
                { who: "soyul", text: "…부품 번호는 아버지가, 여백은 누군가가. 지금은 부품부터." },
              ],
              found: "일지 마지막 줄 — 「부품: □, □」. 여백의 계산은 연필이 아니라 활자다.",
            },
            {
              id: "felt", x: 12, y: 52, label: "나사 접시", icon: "◍",
              lines: [
                { who: "narr", text: "펠트 접시에 나사가 크기별로 놓여 있다. 가장 작은 것이 하나 남았다." },
                { who: "dodam", text: "마지막 나사예요. 아직 안 조였어요." },
                { who: "soyul", text: "네가 조여. 나는 부품만 채울게." },
                { who: "dodam", text: "…네." },
              ],
              found: "나사 접시 — 가장 작은 나사 하나가 남았다. 마지막 나사.",
            },
          ],
          gate: {
            clues: ["scratch", "slots", "ledger"],
            nudge: [
              { who: "soyul", text: "긁힌 자국과 부품 두 칸, 그리고 일지 마지막 줄. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "조립 잠금", sub: "THE LAST LOCK", icon: "◷",
            lead: "마지막 두 부품의 번호를 찾습니다. 곱이 끝 항, 합이 가운데 항입니다. 두 번호를 맞히지 못하면 조립대는 열리지 않고, 1초는 유리 안에서 다섯 시를 맞습니다.",
            steps: [
              {
                type: "factor",
                lead: "곱이 6, 합이 5인 두 수를 찾아 괄호 두 개로 조판하세요.",
                prompt: "x²+5x+6 을 인수분해",
                answer: { out: ["", false], f1: [Z("B"), 1, Z("C")], f2: [Z("B"), 1, Z("D")] },
                traps: [
                  { sig: SIG("", false, [Z("B"), 1, Z("B")], [Z("B"), 1, Z("G")]), who: "dodam", text: "…1과 6이에요. 합이 7이라 가운데 항이 5가 안 돼요." },
                  { sig: SIG("", false, [Z("B"), -1, Z("C")], [Z("B"), -1, Z("D")]), who: "soyul", text: "부호를 확인해. 5x가 +니까 두 수는 둘 다 +야." },
                ],
                notDone: { who: "soyul", text: "괄호 두 개를 다 채워. 부품이 두 개야." },
                wrong: { who: "soyul", text: "곱이 6, 합이 5인 두 수를 찾아. 1과 6은 합이 7이야." },
              },
              {
                type: "factor",
                lead: "부호가 하나 섞여 있습니다. 곱과 합을 함께 보세요.",
                prompt: "x²−x−6 을 인수분해",
                answer: { out: ["", false], f1: [Z("B"), -1, Z("D")], f2: [Z("B"), 1, Z("C")] },
                traps: [
                  { sig: SIG("", false, [Z("B"), -1, Z("C")], [Z("B"), 1, Z("D")]), who: "dodam", text: "…부호를 반대로 붙였어요. 곱이 −6, 합이 −1이에요." },
                  { sig: SIG("", false, [Z("B"), -1, Z("G")], [Z("B"), 1, Z("B")]), who: "soyul", text: "곱이 −6인 건 맞지만 합이 −5야. 가운데는 −1이야." },
                ],
                notDone: { who: "soyul", text: "괄호 두 개를 다 채워." },
                wrong: { who: "soyul", text: "곱이 −6, 합이 −1. 큰 수에 −를 붙여." },
              },
              {
                type: "dial",
                lead: "마지막 자물쇠입니다. 두 부품 번호의 합을 다이얼에 넣으세요. 숫자 하나입니다.",
                prompt: "부품 번호 두 개의 합",
                digits: 1,
                answer: Z("F"),
                traps: [
                  { v: Z("G"), who: "dodam", text: "…2×3=6이에요. 다이얼은 합을 받는 거잖아요." },
                  { v: Z("C"), who: "soyul", text: "2는 부품 하나야. 다이얼은 둘의 합을 받아." },
                  { v: Z("D"), who: "soyul", text: "3도 부품 하나야. 2+3을 넣어야 해." },
                ],
                wrong: { who: "soyul", text: "다이얼은 합을 받아. 두 부품 번호를 더해." },
              },
            ],
            wrong: { who: "soyul", text: "부품은 두 개야. 곱이 끝 항, 합이 가운데 항이야." },
            solveLines: [
              { who: "soyul", text: "(x+2)(x+3), (x−3)(x+2), 그리고 5." },
              { who: "narr", text: "(다이얼이 돌아간다. 도담이 부품 두 개를 꺼내 빈 칸에 끼운다.)" },
              { who: "narr", text: "(유리 안의 톱니가 한 칸 맞물린다.)" },
              { who: "dodam", text: "…돌아갔어요." },
              { who: "soyul", text: "마지막 나사는 네가 조여." },
              { who: "narr", text: "(도담이 드라이버를 든다. 초침이 한 칸 움직인다. 3년 만이다.)" },
            ],
            explanation: `
              <h4>x²+bx+c의 인수분해 — 곱이 c, 합이 b</h4>
              <p>x<sup>2</sup>+5x+6 = (x+a)(x+b)에서 <b>ab = 6, a+b = 5</b>입니다.
              곱이 6이고 합이 5인 두 수는 <b>2와 3</b>뿐입니다.</p>
              <ul>
                <li><b>x<sup>2</sup>+5x+6 = (x+2)(x+3)</b> — 1과 6은 곱이 6이지만 합이 7이라 안 됩니다.</li>
                <li><b>x<sup>2</sup>−x−6 = (x−3)(x+2)</b> — 곱이 −6, 합이 −1. 큰 수 3에 −를 붙입니다.</li>
              </ul>
              <p>마지막 자물쇠는 <b>두 부품 번호의 합</b>을 받습니다. 2+3 = <b>5</b>입니다.
              곱 6은 다이얼의 답이 아닙니다. 다음 장의 숫자도 이 5입니다.</p>
              <p class="answer-line">정답 — (x+2)(x+3) · (x−3)(x+2) · 5</p>`,
          },
          hints: [
            "조립대 밑에 긁힌 자국이 있어. 그 숫자가 무엇의 합인지 봐.",
            "부품은 두 개야. 곱이 끝 항, 합이 가운데 항이야.",
            "일지 마지막 줄의 빈칸이 두 칸이야. 곱이 끝 항, 합이 가운데 항이 되는 두 수를 찾아 봐.",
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
          { bg: "./assets/img/ending-normal-1.jpg", caption: "돌아갔어. 3년 만에." },
          { bg: "./assets/img/ending-normal-2.jpg", caption: "이번엔 제가 끝냈어요." },
        ],
        letterTitle: "취소선 그은 줄",
        letter: [
          "소율은 아버지의 마지막 수리를 끝내지 못한다. 1초는 더 쪼갤 수 없기 때문이다.",
          "",
          "— 위 줄에 빨간 가로줄. 지우지 않았다. 고친 자리만 남았다.",
        ],
        note: "1초가 다시 늦게 간다. 찍힌 줄에는 취소선이 그어졌지만, 지워지지 않았으므로 인쇄소 장부에는 그대로 남아 있다. 그래서 내일 다시 찍힐 수 있다. 2단계에서는 유담의 계산에서 틀린 줄을 찾습니다.",
        outro: "새벽 다섯 시. 배본은 시작되지 않았다. 1초는 더 쪼갤 수 없는 단위가 아니라 부품의 곱이다. 곱한 횟수는 지수가 되고, 겹쳐 찍힌 가운데 자리는 한 항이 된다. 교정지 뒷면에 누군가의 계산이 화살표로 이어져 적혀 있다. 유담의 활자다. 위층 문예부실에서는 여름이 거꾸로 선 글자들을 다시 읽고 있다. 일지에서 뜯긴 한 장에는 「이름의 서고 · 색인 5번 서랍」이라고 찍혀 있다.",
      },
      recap: [
        { title: "지수법칙", body: "곱하면 지수를 더한다. x²·x³=x⁵, (x²)³=x⁶, x⁸÷x⁵=x³, a⁰=1." },
        { title: "계수와 문자", body: "(2x²)(3x) — 계수는 2×3=6, 문자는 x²·x=x³. 따로 센다." },
        { title: "전개의 네 조각", body: "(x+2)(x+3)=x²+3x+2x+6. 가운데 두 조각을 합쳐 5x." },
        { title: "곱셈 공식", body: "(x+4)(x−4)=x²−16, (x−4)²=x²−8x+16, (2x+1)²=4x²+4x+1." },
        { title: "인수분해 — 먼저 묶기", body: "3x²−6x=3x(x−2), 2x²−8=2(x+2)(x−2). 공통인수는 끝까지 뺀다." },
        { title: "x²+bx+c", body: "곱이 c, 합이 b. x²+5x+6=(x+2)(x+3), x²−x−6=(x−3)(x+2)." },
      ],
    },

    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 다시 쓰는 밤",
      shortName: "다시 쓰는 밤",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 04:10", name: "교정지 뒷면", topic: "유담의 계산 · 틀린 줄" },
      finale: { kicker: "TRUE · 05:00", name: "내가 쓴 마지막 줄", topic: "부품 2 · 3" },
      rooms: [
        /* ─────────────────────────── 2-A · 빠진 가운데 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "빠진 가운데", nameEn: "THE MISSING MIDDLE",
          topic: "완전제곱 · 상쇄", clock: "04:10", bg: "./assets/img/room-expand.jpg",
          enter: [
            { who: "narr", text: "(교정지를 다시 펼친다. 시계가 04:10으로 돌아간다.)" },
            { who: "narr", text: "(고치기 전의 줄을 처음부터 다시 쓰는 밤이다.)" },
            { who: "soyul", text: "다시 쓰는 밤이야. 1초는 돌고 있고, 그은 취소선은 남아 있어." },
            { who: "narr", text: "(전개대로 간다. 교정지가 뒤집혀 놓여 있다. 뒷면에 유담의 활자로 계산이 찍혀 있다.)" },
            { who: "narr", text: "「1초 = 더 쪼갤 수 없는 단위 → 아버지의 수리는 미완 → 소율은 멈춘다.」" },
            { who: "soyul", text: "…첫 번째 화살표가 틀렸어." },
            { who: "dodam", text: "쪼갤 수 없는 건 맞잖아요." },
            { who: "soyul", text: "쪼개는 것과 나누는 것은 달라. 곱해서 그 수가 되는 두 수를 찾는 거야." },
            { who: "dodam", text: "그럼 유담이라는 사람은 뭘 빠뜨린 거예요?" },
            { who: "soyul", text: "문예부 편집장 유담. 이 활자면을 매일 교정한 사람이야." },
            { who: "soyul", text: "가운데. 전개하면 가운데에 두 번 찍히는 자리가 있어." },
            { who: "narr", text: "(먹지가 저절로 종이 위로 올라온다. 네 칸 중 가운데 두 칸이 검게 번져 있다.)" },
            { who: "dodam", text: "…여기가 빠지면 1초가 안 맞아요." },
            { who: "soyul", text: "응. 그래서 그 계산은 멈춘 거야." },
          ],
          hotspots: [
            {
              id: "backCalc", x: 40, y: 34, label: "교정지 뒷면", icon: "▤",
              lines: [
                { who: "narr", text: "세 마디가 화살표 두 개로 이어져 있다. 첫 번째 화살표가 진하게 찍혀 있다." },
                { who: "soyul", text: "첫 마디는 맞아. 그걸 '미완'으로 잇는 첫 화살표가 틀렸어." },
                { who: "dodam", text: "첫 마디는 맞는 거예요?" },
                { who: "soyul", text: "1초를 쪼갤 수 없다는 건 맞아. 그다음이 틀렸어." },
              ],
              found: "교정지 뒷면 — 첫 화살표가 '미완'으로 이어진다. 여기가 틀린 줄이다.",
            },
            {
              id: "smudge", x: 64, y: 58, label: "가운데 번짐", icon: "▨",
              lines: [
                { who: "narr", text: "종이 가운데 두 자리가 검게 번져 있다. 두 번 찍힌 자리." },
                { who: "dodam", text: "두 번 찍히면 빠뜨리기 쉬워요?" },
                { who: "soyul", text: "응. 사람이 제일 자주 빠뜨리는 자리야." },
                { who: "soyul", text: "(x+3)²이면 가운데 2×x×3=6x를 빠뜨려." },
              ],
              found: "가운데 번짐 — 두 번 찍힌 자리. 사람이 가장 자주 빠뜨린다.",
            },
            {
              id: "film", x: 20, y: 62, label: "먹지 조각", icon: "▬",
              lines: [
                { who: "narr", text: "먹지에서 가운데 부분만 찢겨 나와 바닥에 떨어져 있다." },
                { who: "soyul", text: "누군가 가운데만 따로 뜯어 놨어." },
                { who: "dodam", text: "왜요?" },
                { who: "soyul", text: "사람이 제일 자주 빠뜨리는 자리니까. 안 보이면 잊혀." },
              ],
              found: "먹지 조각 — 가운데 부분만 찢겨 나와 있다. 안 보이면 빠진다.",
            },
            {
              id: "hatch2", x: 82, y: 70, label: "전개대 못", icon: "◉",
              lines: [
                { who: "narr", text: "전개대 모서리에 못이 네 개 박혀 있다. 하나가 비스듬하다." },
                { who: "soyul", text: "이 못이 빠지면 판이 밀려. 그러면 가운데가 두 번 찍혀." },
                { who: "dodam", text: "두 번 찍히면요?" },
                { who: "soyul", text: "그 자리가 제일 진해. 유담은 그걸 안 본 거야." },
              ],
              found: "전개대 못 — 비스듬한 못 하나. 판이 밀리면 조각이 겹쳐 찍힌다.",
            },
            {
              id: "redline", x: 50, y: 80, label: "빨간 선", icon: "✎",
              lines: [
                { who: "narr", text: "교정지 아래에 빨간 가로줄이 하나 그어져 있다. 소율이 그은 선." },
                { who: "soyul", text: "내가 그은 선이야. 지우지 않았어." },
                { who: "dodam", text: "지우면 안 되는 거예요?" },
                { who: "soyul", text: "지우면 자리가 찢어져. 위에 덮어써야 해." },
              ],
              found: "빨간 선 — 앞서 그은 취소선. 지우지 않고 위에 덮어쓴다.",
            },
          ],
          gate: {
            clues: ["backCalc", "smudge", "redline"],
            nudge: [
              { who: "soyul", text: "교정지 뒷면과 가운데 번짐, 그리고 빨간 선. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "빠진 가운데", sub: "THE MISSING TERM", icon: "▨",
            lead: "유담의 계산에서 빠진 가운데 항을 채웁니다. 두 번 찍힌 자리를 빠뜨리면 결론이 틀립니다. 여기서 또 빠뜨리면 고친 줄을 쓰지 못하고, 이 줄은 내일 다시 찍힙니다.",
            steps: [
              {
                type: "poly",
                lead: "같은 괄호를 두 번 찍으세요. 가운데에 무엇이 남는지 조판합니다.",
                prompt: "(x+3)² 을 전개한 식",
                answer: [Z("B"), Z("G"), Z("J")],
                traps: [
                  { v: [Z("B"), Z("A"), Z("J")], who: "dodam", text: "…가운데가 비었어요. 유담의 계산이랑 같아요." },
                  { v: [Z("B"), Z("D"), Z("J")], who: "soyul", text: "가운데는 2×x×3이야. 3x가 아니야." },
                ],
                wrong: { who: "soyul", text: "가운데 2×x×3=6x가 빠지면 1초가 안 맞아. 제곱은 두 번 곱하기야." },
              },
              {
                type: "poly",
                lead: "이번엔 합과 차입니다. 유담은 여기서는 가운데 항을 잘못 남겼습니다.",
                prompt: "(x+2)(x−2) 를 전개한 식",
                answer: [Z("B"), Z("A"), -Z("E")],
                traps: [
                  { v: [Z("B"), -Z("E"), -Z("E")], who: "dodam", text: "…−4x를 남겼어요. +2x와 −2x가 둘 다 있으면 0이에요." },
                  { v: [Z("B"), Z("A"), Z("E")], who: "soyul", text: "끝 부호를 확인해. 2×(−2)=−4야." },
                ],
                wrong: { who: "soyul", text: "가운데 항이 상쇄돼. +2x와 −2x가 둘 다 있으면 0이야." },
              },
            ],
            wrong: { who: "soyul", text: "가운데 자리를 먼저 봐. 두 번 찍히는 조각이 있어." },
            solveLines: [
              { who: "soyul", text: "x²+6x+9, 그리고 x²−4." },
              { who: "dodam", text: "…가운데가 있으면 결론이 달라지네요." },
              { who: "soyul", text: "응. 그래서 유담의 첫 화살표가 틀린 거야." },
              { who: "narr", text: "(교정지 뒷면의 첫 화살표에 빨간 동그라미가 그려진다.)" },
              { who: "narr", text: "(거울 활자 쪽으로 간다.)" },
            ],
            explanation: `
              <h4>빠진 가운데 항</h4>
              <p><b>(x+3)<sup>2</sup> = x<sup>2</sup> + 6x + 9</b>입니다. 가운데 <b>2×x×3 = 6x</b>를 빠뜨리면
              x<sup>2</sup>+9가 되어 1초가 맞지 않습니다.</p>
              <p><b>(x+2)(x−2) = x<sup>2</sup> − 4</b>입니다. 가운데 +2x와 −2x가 <b>상쇄</b>되어 사라집니다.
              여기에 −4x를 남기면 x<sup>2</sup>−4x−4가 됩니다.</p>
              <p>유담의 계산은 '쪼갤 수 없다'를 '미완'으로 잇는 화살표에서 <b>가운데를 세지 않았습니다.</b> 그래서 '미완'이라는 결론이 나왔습니다.
              가운데를 세면 결론이 바뀝니다.</p>
              <p class="answer-line">정답 — x²+6x+9 · x²−4</p>`,
          },
          hints: [
            "유담의 계산에서 첫 마디가 맞다면, 다음 마디도 참인지 확인해 봐.",
            "쪼갠다는 것과 나눈다는 것은 달라. 곱해서 그 수가 되는 두 수를 찾는 거야.",
            "전개대의 겹친 자리를 다시 봐. 거기 두 조각이 있었어.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── 2-B · 부호 거울 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "부호 거울", nameEn: "THE SIGN MIRROR",
          topic: "부호 · 곱과 합", clock: "04:24", bg: "./assets/img/room-mirror.jpg",
          enter: [
            { who: "narr", text: "(거울 활자. 활자면이 이번엔 반대편 벽에 서 있다.)" },
            { who: "dodam", text: "유담의 계산에도 부호가 하나 뒤집혀 있어요." },
            { who: "soyul", text: "보여 줘." },
            { who: "narr", text: "(활자면: x²+x−6. 거울에는 x²−x+6으로 보인다.)" },
            { who: "soyul", text: "거울이 부호 둘을 바꿨어. 원래는 +x, −6이야." },
            { who: "dodam", text: "어느 쪽을 믿어요?" },
            { who: "soyul", text: "계산. 곱이 −6, 합이 +1인 두 수를 찾으면 돼." },
            { who: "dodam", text: "…큰 수에 +를 붙이는 거예요?" },
            { who: "soyul", text: "응. 합이 +니까 큰 쪽이 +야." },
            { who: "narr", text: "(거울 속 활자가 한 번 흔들린다. 부호 카드 한 장이 바닥으로 떨어진다.)" },
          ],
          hotspots: [
            {
              id: "mirrorB", x: 48, y: 42, label: "거울", icon: "▯",
              lines: [
                { who: "narr", text: "거울에 비친 활자는 부호가 전부 반대로 보인다." },
                { who: "soyul", text: "거울은 두 번 뒤집으면 제자리야. 한 번만 뒤집으면 반대고." },
                { who: "dodam", text: "그럼 거울에 비친 걸 또 거울에 비추면요?" },
                { who: "soyul", text: "제자리로 돌아와. 그래서 확인이 돼." },
              ],
              found: "거울 — 부호가 반대로 보인다. 두 번 비추면 제자리.",
            },
            {
              id: "plateB", x: 72, y: 66, label: "활자면", icon: "▥",
              lines: [
                { who: "narr", text: "활자면에 x²+x−6. 가운데 부호가 +다." },
                { who: "soyul", text: "가운데가 +니까 두 수의 합은 +1이야." },
                { who: "dodam", text: "끝이 −6이니까 곱은 −6이고요." },
                { who: "soyul", text: "그래. 다른 부호를 가진 두 수야." },
              ],
              found: "활자면 — x²+x−6. 합 +1, 곱 −6.",
            },
            {
              id: "signCardB", x: 24, y: 74, label: "떨어진 부호 카드", icon: "▤",
              lines: [
                { who: "narr", text: "바닥에 부호 카드 한 장. +가 위로 와 있다." },
                { who: "dodam", text: "이건 뒤집히지 않았어요." },
                { who: "soyul", text: "그럼 이건 믿어도 돼. 뒤집힌 것만 다시 봐." },
              ],
              found: "떨어진 부호 카드 — 뒤집히지 않은 +. 이것은 믿어도 된다.",
            },
            {
              id: "crackB", x: 88, y: 30, label: "거울 금", icon: "／",
              lines: [
                { who: "narr", text: "거울 오른쪽 위에 금이 가 있다. 그 자리만 상이 두 겹으로 보인다." },
                { who: "soyul", text: "금 간 자리는 두 번 비쳐. 그러니까 두 번 뒤집혀서 제자리야." },
                { who: "dodam", text: "…그럼 그 자리는 맞게 보이는 거예요?" },
                { who: "soyul", text: "응. 대신 나머지가 틀려." },
              ],
              found: "거울 금 — 그 자리만 두 번 비친다. 두 번 뒤집히면 제자리.",
            },
            {
              id: "ledgerB", x: 12, y: 40, label: "유담의 계산", icon: "▭",
              lines: [
                { who: "narr", text: "계산지가 거울 앞에 놓여 있다. 활자로 '(x−3)(x+2)'라고 찍혀 있다." },
                { who: "soyul", text: "유담은 이렇게 계산했어." },
                { who: "dodam", text: "이걸 뒤집으면요?" },
                { who: "soyul", text: "(x+3)(x−2). 원래 식과 맞는지 확인하자." },
              ],
              found: "유담의 계산 — (x−3)(x+2). 거울로 뒤집힌 계산이다.",
            },
          ],
          gate: {
            clues: ["mirrorB", "plateB", "ledgerB"],
            nudge: [
              { who: "soyul", text: "거울과 활자면, 그리고 유담의 계산. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "부호 거울", sub: "THE SIGN", icon: "±",
            lead: "거울에 비친 부호를 바로 세우고, 합과 곱이 맞는 두 수를 찾습니다. 부호를 거울 쪽으로 되돌리면 곱과 합이 안 맞고, 활자가 제자리에 서지 않습니다.",
            steps: [
              {
                type: "mirror",
                lead: "활자면을 거울에 비춰 보세요. 부호가 어떻게 바뀌는지 확인한 뒤 바로 세웁니다.",
                plate: "x<sup>2</sup> + x − 6",
                readFirst: "거울에 비추기",
                readAgain: "바로 세우기",
                prompt: "거울에 비추면 가운데가 −x, 끝이 +6으로 보입니다. 바로 세워 원래 부호를 확인하세요.",
                note: { who: "soyul", text: "거울은 부호 둘을 한꺼번에 바꿔. 원래 식은 +x, −6이야." },
              },
              {
                type: "factor",
                lead: "곱이 −6, 합이 +1인 두 수를 찾아 조판하세요.",
                prompt: "x²+x−6 을 인수분해",
                answer: { out: ["", false], f1: [Z("B"), 1, Z("D")], f2: [Z("B"), -1, Z("C")] },
                traps: [
                  { sig: SIG("", false, [Z("B"), -1, Z("D")], [Z("B"), 1, Z("C")]), who: "dodam", text: "…거울에 비친 대로 썼어요. 그대로 전개하면 x²−x−6이 돼요." },
                  { sig: SIG("", false, [Z("B"), 1, Z("G")], [Z("B"), -1, Z("B")]), who: "soyul", text: "곱은 −6이지만 합이 5야. 가운데는 +1이야." },
                  { sig: SIG("", false, [Z("B"), 1, Z("D")], [Z("B"), 1, Z("C")]), who: "dodam", text: "…둘 다 +면 곱이 +6이에요." },
                ],
                notDone: { who: "soyul", text: "괄호 두 개를 다 채워." },
                wrong: { who: "soyul", text: "곱이 c, 합이 b. 끝이 −6이니까 부호가 다른 두 수야." },
              },
            ],
            wrong: { who: "soyul", text: "부호를 확인해. 원래 식의 +와 −를 봐." },
            solveLines: [
              { who: "soyul", text: "(x+3)(x−2). 합이 +1, 곱이 −6." },
              { who: "dodam", text: "유담은 부호를 거울 쪽으로 읽었네요." },
              { who: "soyul", text: "그래서 결론도 뒤집혔어." },
              { who: "narr", text: "(거울 속 활자가 바로 선다. 부호 카드가 제자리에 꽂힌다.)" },
              { who: "narr", text: "(인수분해대로 간다.)" },
            ],
            explanation: `
              <h4>부호가 다른 두 수</h4>
              <p><b>x<sup>2</sup> + x − 6</b>에서 곱은 <b>−6</b>, 합은 <b>+1</b>입니다.
              곱이 음수이므로 두 수는 <b>부호가 다릅니다</b>. 합이 양수이므로 <b>큰 수가 +</b>입니다.</p>
              <p>따라서 <b>x<sup>2</sup>+x−6 = (x+3)(x−2)</b>입니다.</p>
              <p>거울로 읽은 <b>(x−3)(x+2)</b>는 전개하면 x<sup>2</sup>−x−6이 되어 원래 식과 부호가 반대입니다.
              거울은 부호를 한꺼번에 바꾸므로, 거울에 비친 식을 그대로 쓰면 결론도 뒤집힙니다.</p>
              <p class="answer-line">정답 — (x+3)(x−2)</p>`,
          },
          hints: [
            "거울에 비친 식을 그대로 믿지 말고, 원래 식의 부호를 확인해.",
            "곱이 −6, 합이 +1이면 부호가 다른 두 수야. 큰 수가 +.",
            "유담의 계산을 다시 봐. 거울 쪽 부호로 찍혀 있어.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── 2-C · 먼저 빼기 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "먼저 빼기", nameEn: "TAKE OUT FIRST",
          topic: "공통인수 · 끝까지", clock: "04:38", bg: "./assets/img/room-factor.jpg",
          enter: [
            { who: "narr", text: "(인수분해대. 실타래가 풀려 있다. 누가 급하게 당긴 자국.)" },
            { who: "dodam", text: "유담은 여기서 실을 반만 당겼어요." },
            { who: "soyul", text: "반만 당기면 안이 무거워. 무거우면 또 못 나눠." },
            { who: "dodam", text: "2x²−8을 (2x+4)(x−2)라고 했어요." },
            { who: "soyul", text: "그건 공통인수 2를 괄호 안에 남긴 거야." },
            { who: "dodam", text: "틀린 건가요?" },
            { who: "soyul", text: "전개하면 맞아. 하지만 끝까지 인수분해한 건 아니야." },
            { who: "narr", text: "(카드 네 장이 작업대에 놓여 있다. 2x², −8, 3x², −6x.)" },
            { who: "soyul", text: "먼저 묶어. 그다음에 또 나눠." },
            { who: "dodam", text: "…두 번 하는 거예요?" },
            { who: "soyul", text: "안에서 더 못 나눌 때까지." },
          ],
          hotspots: [
            {
              id: "looseThread", x: 34, y: 64, label: "풀린 실", icon: "≈",
              lines: [
                { who: "narr", text: "실이 느슨하게 풀려 있다. 팽팽하지 않다." },
                { who: "soyul", text: "팽팽하지 않으면 안이 안 가벼워져." },
                { who: "dodam", text: "가볍지 않으면요?" },
                { who: "soyul", text: "또 나눌 수 있는지 안 보여." },
              ],
              found: "풀린 실 — 팽팽하지 않다. 안이 가벼워지지 않아 또 나눌 수 있는지 안 보인다.",
            },
            {
              id: "twoCards", x: 58, y: 48, label: "2x²와 −8", icon: "▤",
              lines: [
                { who: "narr", text: "카드 두 장. 2x²과 −8. 둘 다 2로 나뉜다." },
                { who: "soyul", text: "2를 먼저 빼면 x²−4가 남아." },
                { who: "dodam", text: "그럼 아직 안 끝난 거예요?" },
                { who: "soyul", text: "x²−4는 또 나눌 수 있어. 그래서 2를 먼저 빼는 거야." },
              ],
              found: "2x²와 −8 — 둘 다 2로 나뉜다. 2를 먼저 빼면 x²−4가 남는다.",
            },
            {
              id: "threeCards", x: 74, y: 72, label: "3x²와 −6x", icon: "▥",
              lines: [
                { who: "narr", text: "카드 두 장. 3x²과 −6x. 둘 다 3과 x로 나뉜다." },
                { who: "soyul", text: "3x로 묶으면 3x²÷3x=x, −6x÷3x=−2야." },
                { who: "dodam", text: "…6이 아니라 −2예요." },
                { who: "soyul", text: "응. 묶은 뒤에 각 항을 나눠." },
              ],
              found: "3x²와 −6x — 3x로 묶으면 x−2가 남는다. 6이 아니다.",
            },
            {
              id: "halfKnot", x: 16, y: 36, label: "반쯤 묶인 매듭", icon: "◉",
              lines: [
                { who: "narr", text: "매듭이 반쯤만 묶여 있다. 당기면 풀린다." },
                { who: "soyul", text: "반쯤 묶으면 안이 안 열려. 공통인수는 한 번에 다 빼야 해." },
                { who: "dodam", text: "두 번 나누면요?" },
                { who: "soyul", text: "그건 안이 가벼워진 다음이야. 밖으로 빼는 건 한 번에 끝까지." },
              ],
              found: "반쯤 묶인 매듭 — 당기면 풀린다. 공통인수는 한 번에 다 빼야 한다.",
            },
            {
              id: "noteC", x: 86, y: 32, label: "유담의 여백", icon: "✎",
              lines: [
                { who: "narr", text: "계산지 여백에 활자로 '(2x+4)(x−2)'라고 찍혀 있다." },
                { who: "soyul", text: "전개하면 2x²−8이야. 값은 맞아." },
                { who: "dodam", text: "그런데 왜 틀려요?" },
                { who: "soyul", text: "괄호 안에 2가 남아 있어. 끝까지 인수분해한 게 아니야." },
              ],
              found: "유담의 여백 — (2x+4)(x−2). 값은 맞지만 공통인수가 괄호 안에 남았다.",
            },
          ],
          gate: {
            clues: ["looseThread", "twoCards", "noteC"],
            nudge: [
              { who: "soyul", text: "풀린 실과 2x²·−8 카드, 그리고 유담의 여백. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "먼저 빼기", sub: "TAKE OUT FIRST", icon: "≈",
            lead: "공통인수를 먼저 빼고, 남은 괄호를 끝까지 나눕니다. 2를 안 빼면 괄호 안이 무거워서 더는 못 나누고, 수리는 또 미완으로 남습니다.",
            steps: [
              {
                type: "thread",
                lead: "유담이 반쯤 당긴 카드입니다. 2x²−8에서 밖으로 당길 공통인수를 고르세요.",
                terms: ["2x<sup>2</sup>", "−8"],
                tiles: ["2", "4", "x", "2x", "8"],
                answer: "2",
                result: "2(x²−4)",
                inner: "x² − 4",
                traps: [
                  { tile: "4", who: "dodam", text: "…4는 2x²에는 안 들어가요. 두 항에 다 들어가는 수예요." },
                  { tile: "x", who: "soyul", text: "x는 −8에 안 들어가. 문자는 한 항에만 있어." },
                  { tile: "2x", who: "dodam", text: "…2x는 −8에 안 들어가요." },
                  { tile: "8", who: "soyul", text: "8은 2x²에 안 들어가." },
                ],
                done: { who: "soyul", text: "2로 묶으면 x²−4가 남아. 아직 안에 괄호가 있어." },
              },
              {
                type: "factor",
                lead: "유담은 (2x+4)(x−2)에서 멈췄습니다. 괄호 안에 남은 2까지 끌어내어 끝까지 인수분해한 꼴로 고쳐 쓰세요.",
                prompt: "유담의 (2x+4)(x−2)를 끝까지 고쳐 쓰기 — 2x²−8",
                answer: { out: [Z("C"), false], f1: [Z("B"), 1, Z("C")], f2: [Z("B"), -1, Z("C")] },
                traps: [
                  { sig: SIG("", false, [Z("C"), 1, Z("E")], [Z("B"), -1, Z("C")]), who: "dodam", text: "…유담처럼 썼어요. 공통인수 2가 괄호 안에 남아 있어요." },
                  { sig: SIG("", false, [Z("B"), 1, Z("C")], [Z("B"), -1, Z("C")]), who: "soyul", text: "밖의 2를 빼먹었어. 2는 여전히 곱해져 있어." },
                ],
                notDone: { who: "soyul", text: "안쪽 괄호를 또 나눠. 끝까지 인수분해해." },
                wrong: { who: "soyul", text: "공통인수 2가 괄호 안에 남아 있어. 먼저 빼야 끝이야." },
              },
              {
                type: "factor",
                lead: "이번 카드는 계수와 문자가 모두 공통입니다. 유담처럼 3x(x−6)으로 적지 말고, 묶은 뒤 각 항을 나누세요.",
                prompt: "남은 카드 — 3x²−6x를 인수분해",
                answer: { out: [Z("D"), true], f1: [Z("B"), -1, Z("C")], f2: null },
                traps: [
                  { sig: SIG(Z("D"), true, [Z("B"), -1, Z("G")], null), who: "dodam", text: "…−6x÷3x를 −6으로 했어요. −6x÷3x=−2예요." },
                  { sig: SIG("", true, [Z("D"), -1, Z("G")], null), who: "soyul", text: "x만 묶으면 3이 안에 남아. 계수도 함께 묶여야 해." },
                  { sig: SIG(Z("D"), false, [Z("B"), -1, Z("C")], null), who: "dodam", text: "…x를 안 묶었어요. 두 항에 다 x가 있어요." },
                ],
                notDone: { who: "soyul", text: "공통인수를 밖에 세우고, 안에 남은 것만 괄호로 묶어." },
                wrong: { who: "soyul", text: "3x로 묶으면 3x²÷3x=x, −6x÷3x=−2야. 묶은 뒤 각 항을 나눠." },
              },
            ],
            wrong: { who: "soyul", text: "공통인수부터. 안에 남아 있으면 끝이 아니야." },
            solveLines: [
              { who: "soyul", text: "2(x+2)(x−2), 그리고 3x(x−2)." },
              { who: "dodam", text: "…두 번 나눠야 끝이네요." },
              { who: "soyul", text: "응. 안에서 더 못 나눌 때까지." },
              { who: "narr", text: "(실이 팽팽해진다. 카드 네 장이 두 줄로 정리된다.)" },
              { who: "narr", text: "(조립대로 간다.)" },
            ],
            explanation: `
              <h4>공통인수를 먼저 — 끝까지 인수분해</h4>
              <p><b>2x<sup>2</sup>−8 = 2(x<sup>2</sup>−4) = 2(x+2)(x−2)</b></p>
              <p>2를 먼저 빼면 괄호 안이 x<sup>2</sup>−4가 되고, 그다음 제곱의 차로 한 번 더 나뉩니다.
              <b>(2x+4)(x−2)</b>는 전개하면 같은 값이지만, 괄호 안에 공통인수 2가 남아 있어
              <b>끝까지 인수분해한 것이 아닙니다.</b></p>
              <p><b>3x<sup>2</sup>−6x = 3x(x−2)</b> — 묶은 뒤 3x<sup>2</sup>÷3x = x, −6x÷3x = −2입니다.
              <b>3x(x−6)</b>은 나누기를 잘못한 것입니다.</p>
              <p class="answer-line">정답 — 2(x+2)(x−2) · 3x(x−2)</p>`,
          },
          hints: [
            "모든 항에 같이 들어 있는 수가 있는지 먼저 봐. 2로 다 나뉘지?",
            "묶어서 밖으로 당기면 괄호 안이 가벼워져. 그다음에 또 나눌 수 있어.",
            "유담의 여백을 다시 봐. 괄호 안에 2가 남아 있어.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── 2-D · 다른 조립 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "다른 조립", nameEn: "ANOTHER ASSEMBLY",
          topic: "계수 제곱 · 근호의 차", clock: "04:50", bg: "./assets/img/room-assembly.jpg",
          enter: [
            { who: "narr", text: "(조립대. 1초가 돌고 있다. 그 옆에 작은 부품 상자가 하나 더 놓여 있다.)" },
            { who: "dodam", text: "이건 다른 조립이에요. 같은 방식인데, 수만 달라요." },
            { who: "soyul", text: "유담이 여기서도 같은 계산을 했어." },
            { who: "narr", text: "(상자 뚜껑: (3x+1)², (√5+√2)(√5−√2).)" },
            { who: "dodam", text: "계수가 2가 아니라 3이에요." },
            { who: "soyul", text: "계수도 제곱해. (3x)²=9x²." },
            { who: "dodam", text: "근호는요?" },
            { who: "soyul", text: "근호는 가운데서 상쇄돼. 5−2만 남아." },
            { who: "narr", text: "(작은 시계가 한 번 딸깍. 5초를 세고 멈춘다.)" },
            { who: "soyul", text: "이 조립이 맞으면, 일지 마지막 줄이 열려." },
          ],
          hotspots: [
            {
              id: "box2", x: 40, y: 56, label: "부품 상자", icon: "▤",
              lines: [
                { who: "narr", text: "작은 상자. 뚜껑에 두 식이 활자로 찍혀 있다." },
                { who: "soyul", text: "(3x+1)²은 계수가 3이야. 제곱하면 9x²." },
                { who: "dodam", text: "3x²로 쓰면 안 돼요?" },
                { who: "soyul", text: "그게 유담의 계산이야. 계수를 안 제곱했어." },
              ],
              found: "부품 상자 — (3x+1)², (√5+√2)(√5−√2). 계수와 근호를 확인한다.",
            },
            {
              id: "tinyClock", x: 66, y: 40, label: "작은 시계", icon: "◷",
              lines: [
                { who: "narr", text: "손바닥만 한 시계. 5초를 세고 멈춘다." },
                { who: "dodam", text: "왜 5초예요?" },
                { who: "soyul", text: "부품 두 개의 합이야. 다음 기록으로 이어지는 숫자." },
                { who: "narr", text: "(초침이 다섯 번째에서 딱 멈춘다.)" },
              ],
              found: "작은 시계 — 5초를 세고 멈춘다. 부품 두 개의 합.",
            },
            {
              id: "radicand", x: 22, y: 72, label: "근호 카드", icon: "√",
              lines: [
                { who: "narr", text: "카드에 √5와 √2가 찍혀 있다. 두 장이 짝을 이룬다." },
                { who: "soyul", text: "합과 차를 곱하면 근호가 사라져. 5−2야." },
                { who: "dodam", text: "근호를 더하면 안 돼요?" },
                { who: "soyul", text: "근호끼리는 더해지지 않아. √5+√2는 그대로야. 곱할 때만 근호가 사라져." },
              ],
              found: "근호 카드 — √5와 √2. 합과 차를 곱하면 근호가 사라진다.",
            },
            {
              id: "felt2", x: 84, y: 74, label: "나사 접시", icon: "◍",
              lines: [
                { who: "narr", text: "접시에 나사가 두 개만 남아 있다. 도담이 조인 것과는 크기가 다르다." },
                { who: "soyul", text: "네가 조인 나사와는 다른 크기야." },
                { who: "dodam", text: "제가 조인 건 가장 작은 나사였죠." },
                { who: "soyul", text: "응. 조립은 남아. 누가 조였는지도." },
              ],
              found: "나사 접시 — 도담이 조인 것과 다른 크기의 나사 두 개. 조립은 남는다.",
            },
            {
              id: "label2", x: 12, y: 34, label: "상자 안쪽", icon: "▭",
              lines: [
                { who: "narr", text: "상자 안쪽에 연필로 작은 글씨. 「계수도 같이 제곱」." },
                { who: "soyul", text: "아버지 글씨야." },
                { who: "dodam", text: "…이것도 잊지 말라는 거죠." },
                { who: "soyul", text: "응. 사람은 계수만 빼먹어." },
              ],
              found: "상자 안쪽 — 「계수도 같이 제곱」. 아버지의 연필.",
            },
          ],
          gate: {
            clues: ["box2", "radicand", "label2"],
            nudge: [
              { who: "soyul", text: "부품 상자와 근호 카드, 그리고 상자 안쪽. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "다른 조립", sub: "ANOTHER SET", icon: "◷",
            lead: "같은 방식, 다른 수입니다. 계수와 근호를 따로 확인합니다. 계수를 안 제곱하면 첫 항이 어긋나고, 일지 마지막 줄이 열리지 않습니다.",
            steps: [
              {
                type: "poly",
                lead: "계수가 3입니다. 계수도 제곱되는지 확인하세요.",
                prompt: "(3x+1)² 을 전개한 식",
                answer: [Z("J"), Z("G"), Z("B")],
                traps: [
                  { v: [Z("D"), Z("G"), Z("B")], who: "dodam", text: "…계수를 안 제곱했어요. 유담의 계산이랑 같아요." },
                  { v: [Z("J"), Z("D"), Z("B")], who: "soyul", text: "가운데는 2×3x×1=6x야. 3x가 아니야." },
                  { v: [Z("J"), Z("G"), Z("A")], who: "dodam", text: "…1²도 있어요. 상수항이 빠졌어요." },
                ],
                wrong: { who: "soyul", text: "첫 항은 (3x)²=9x², 가운데는 2×3x×1, 끝은 1." },
              },
              {
                type: "fields",
                lead: "근호끼리 곱하면 근호가 사라집니다. 값을 하나의 수로 적으세요.",
                fields: [
                  { key: "v", label: "(√5+√2)(√5−√2) 의 값", answer: Z("D"), width: 4, example: "숫자만",
                    traps: [
                      { v: Z("H"), who: "dodam", text: "…5 더하기 2를 했어요. 근호를 더한 게 아니에요." },
                      { v: Z("G"), who: "soyul", text: "6은 3×2야. 여기는 5−2." },
                      { v: Z("B"), who: "dodam", text: "…1은 √3과 √2일 때였어요. 5−2를 세요." },
                    ] },
                ],
                wrong: { who: "soyul", text: "합과 차의 곱은 제곱의 차. 5−2를 세." },
              },
            ],
            wrong: { who: "soyul", text: "계수는 계수대로, 근호는 근호대로 확인해." },
            solveLines: [
              { who: "soyul", text: "9x²+6x+1, 그리고 3." },
              { who: "dodam", text: "작은 시계가 5초에서 멈췄어요." },
              { who: "soyul", text: "일지 마지막 줄이 열렸어. 가자." },
              { who: "narr", text: "(작은 시계가 5초를 세고 멈추자, 조립대 위의 일지가 펼쳐진다.)" },
              { who: "narr", text: "(열린 일지 앞으로 돌아간다. 유리 안의 1초가 돌고 있다.)" },
            ],
            explanation: `
              <h4>계수도 제곱, 근호는 차</h4>
              <p><b>(3x+1)<sup>2</sup> = (3x)<sup>2</sup> + 2·3x·1 + 1<sup>2</sup> = 9x<sup>2</sup> + 6x + 1</b></p>
              <p>계수를 제곱하지 않고 3x<sup>2</sup>이라고 쓰는 것이 이 단원에서 가장 잦은 실수입니다.</p>
              <p><b>(√5+√2)(√5−√2) = 5 − 2 = 3</b> — 합과 차의 곱은 제곱의 차이고, 근호는 사라집니다.
              근호 안의 수를 더해 5+2=7이라고 쓰지 않습니다.</p>
              <p class="answer-line">정답 — 9x²+6x+1 · 3</p>`,
          },
          hints: [
            "계수가 3일 때 첫 항이 어떻게 되는지 먼저 확인해.",
            "가운데 항은 2×(앞 항)×(뒤 항)이야. 2×3x×1.",
            "근호 카드를 다시 봐. 합과 차를 곱하면 가운데 근호가 사라져. 남는 건 두 제곱수의 차야.",
          ],
          next: "s2r5",
        },

        /* ─────────────────────────── 2-E · 일지 마지막 줄 ─────────────────────────── */
        {
          id: "s2r5", no: "05", name: "일지 마지막 줄", nameEn: "THE LAST LINE",
          topic: "부품 2 · 3 · 내 이름", clock: "04:58", bg: "./assets/img/room-assembly.jpg",
          enter: [
            { who: "narr", text: "(일지가 펼쳐져 있다. 마지막 줄. 「부품: □, □」.)" },
            { who: "dodam", text: "번호를 넣으면 끝이에요." },
            { who: "soyul", text: "곱이 6, 합이 5. 그 두 수야." },
            { who: "narr", text: "(여백에 활자로 계산이 찍혀 있다. 연필이 아니다.)" },
            { who: "dodam", text: "이 계산, 선생님 글씨가 아니에요." },
            { who: "soyul", text: "응. 유담이 미리 계산해 둔 자리야." },
            { who: "narr", text: "(일지 마지막 줄 옆에 이름 한 칸이 비어 있다.)" },
            { who: "dodam", text: "여기 이름은 누가 써요?" },
            { who: "soyul", text: "아버지는 이름을 안 적었어. 부품만 적었어." },
            { who: "dodam", text: "그럼 선배가 선생님 성함을 쓰면 되잖아요." },
            { who: "soyul", text: "아니. 대신 쓰는 건 안 돼. 내 이름을 쓸 거야." },
          ],
          hotspots: [
            {
              id: "lastLine", x: 44, y: 56, label: "마지막 줄", icon: "▁",
              lines: [
                { who: "narr", text: "「부품: □, □」. 두 칸이 비어 있다. 연필 자국이 얕게 남아 있다." },
                { who: "dodam", text: "선생님이 두 번 지웠다 쓴 자국이에요." },
                { who: "soyul", text: "아버지도 헷갈렸던 거야." },
                { who: "soyul", text: "1과 6으로 했다가, 합이 7이라 다시 지웠어." },
              ],
              found: "마지막 줄 — 「부품: □, □」. 아버지도 1과 6으로 했다가 지웠다.",
            },
            {
              id: "marginCalc", x: 70, y: 36, label: "여백의 계산", icon: "▤",
              lines: [
                { who: "narr", text: "여백의 계산. 활자로 찍혀 있다. 연필 선 위에 얹혀 있다." },
                { who: "soyul", text: "아버지가 쓴 게 아니야. 다른 사람 활자야." },
                { who: "dodam", text: "언제 찍힌 거예요?" },
                { who: "soyul", text: "모르겠어. 다만 오늘 밤에 찍힌 건 아니야." },
              ],
              found: "여백의 계산 — 활자. 아버지 연필 위에 다른 사람 활자가 얹혀 있다.",
            },
            {
              id: "nameBlank", x: 26, y: 70, label: "이름 칸", icon: "▭",
              lines: [
                { who: "narr", text: "마지막 줄 옆에 이름 한 칸. 아무것도 없다." },
                { who: "dodam", text: "선생님 성함을 쓰면 안 돼요?" },
                { who: "soyul", text: "아버지는 이름을 안 적었어. 그 자리를 비워 뒀어." },
                { who: "soyul", text: "빈칸은 아직 안 쓴 자리야. 지워진 자리가 아니고." },
              ],
              found: "이름 칸 — 비어 있다. 아버지가 비워 둔 자리. 지워진 것이 아니라 아직 안 쓴 것.",
            },
            {
              id: "redPenE", x: 84, y: 66, label: "빨간 펜", icon: "✒",
              lines: [
                { who: "narr", text: "빨간 펜. 뚜껑이 열려 있다. 심이 조금 닳아 있다." },
                { who: "soyul", text: "(펜을 집어 든다.)" },
                { who: "dodam", text: "지워요?" },
                { who: "soyul", text: "안 지워. 옆에 써. 아버지 선 위에 얹어." },
              ],
              found: "빨간 펜 — 뚜껑이 열려 있다. 지우지 않고 옆에 쓴다.",
            },
            {
              id: "clockE", x: 60, y: 20, label: "조립대의 시계", icon: "◷",
              lines: [
                { who: "narr", text: "조립대 위 시계. 네 시 오십팔 분. 새벽 다섯 시가 두 분 남았다." },
                { who: "dodam", text: "두 분이에요." },
                { who: "soyul", text: "두 줄이면 돼." },
                { who: "narr", text: "(초침이 한 칸씩 간다. 늦지 않는다. 1초도.)" },
              ],
              found: "조립대의 시계 — 네 시 오십팔 분. 두 분 남았다.",
            },
          ],
          gate: {
            clues: ["lastLine", "marginCalc", "nameBlank"],
            nudge: [
              { who: "soyul", text: "마지막 줄과 여백의 계산, 그리고 이름 칸. 셋부터 볼게." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "일지 마지막 줄", sub: "THE LAST LINE", icon: "✒",
            lead: "마지막 두 부품을 확정하고, 이 장의 줄을 고칩니다. 이름 칸을 비워 두면 누가 끝냈는지가 일지에 남지 않습니다.",
            steps: [
              {
                type: "choice",
                lead: "아버지가 마지막에 남긴 부품 두 개입니다.",
                prompt: "부품 두 개의 번호는?",
                options: [
                  { text: "2와 3 — 곱이 6, 합이 5", ok: true },
                  { text: "1과 6 — 곱이 6이니까", who: "dodam", feedback: "…합이 7이에요. 가운데 항이 5가 안 돼요." },
                  { text: "3과 3 — 같은 수 두 개", who: "soyul", feedback: "같은 수면 합이 6이야. 홈 크기도 달랐어." },
                  { text: "5와 1 — 합이 6이고 곱이 5", who: "dodam", feedback: "…곱이 6이어야 해요. 5×1은 5예요." },
                ],
              },
              {
                type: "line",
                lead: "교정지 여백에 빨간 펜으로 쓸 줄입니다. 이 장에서 고친 줄을 고르세요.",
                prompt: "이 장의 고친 줄은?",
                options: [
                  { text: "1초는 더 쪼갤 수 없어서 끝난 것이 아니다. 부품으로 나누면 누가 만들었는지 남는다.", ok: true },
                  { text: "1초는 쪼갤 수 없으므로 아버지의 수리는 미완으로 남는다.", who: "dodam", feedback: "…그건 유담의 계산이에요. 그 줄을 고치는 거예요." },
                  { text: "1초를 만드는 사람만 1초를 남길 수 있다.", who: "soyul", feedback: "만드는 사람만 남는 게 아니야. 부품을 남긴 사람도 남아." },
                  { text: "부품이 빠진 1초는 1초가 아니다.", who: "dodam", feedback: "…빠진 채로도 1초였어요. 멈춰 있었을 뿐이고." },
                ],
                note: "빨간 펜으로 쓴다. 아버지의 연필선 위에 얹는다. 지우지 않는다.",
              },
            ],
            wrong: { who: "soyul", text: "부품은 두 개야. 곱이 6, 합이 5." },
            solveLines: [
              { who: "soyul", text: "2와 3. 그리고 이 줄." },
              { who: "narr", text: "(소율이 빨간 펜으로 고친 줄과 자기 이름을 쓴다. 아버지 글씨는 지우지 않는다.)" },
              { who: "dodam", text: "…선배 이름이에요." },
              { who: "narr", text: "(계단 위 문예부실에서 여름이 고친 줄을 거꾸로 읽는다. 「…누가 만들었는지 남는다.」)" },
              { who: "yeoreum", text: "…이제, 읽혀." },
              { who: "soyul", text: "대신 끝낸 게 아니야. 같이 끝낸 거야." },
              { who: "narr", text: "(새벽 다섯 시. 배본이 시작되지 않는다. 인쇄기가 빈 장을 물고 나오지 않는다.)" },
              { who: "narr", text: "(일지에서 뜯긴 한 장이 바닥에 떨어진다. 「이름의 서고 · 색인 5번 서랍.」)" },
            ],
            explanation: `
              <h4>부품 2와 3 — 그리고 마지막 줄</h4>
              <p>x<sup>2</sup>+5x+6 = (x+2)(x+3)이므로 부품은 <b>2와 3</b>입니다. 곱 6은 조건(합 5)을 만족하지 않습니다.</p>
              <p>1초는 더 쪼갤 수 없는 단위가 아니라 <b>부품의 곱</b>입니다. 그 부품을 남겨 둔 사람이 있었기 때문에
              오늘 밤 1초가 다시 돌아갑니다.</p>
              <p><b>1초는 더 쪼갤 수 없어서 끝난 것이 아니다. 부품으로 나누면 누가 만들었는지 남는다.</b></p>
              <p>아버지는 이름을 적지 않고 부품만 적었습니다. 이름 칸은 지워진 자리가 아니라 <b>아직 안 쓴 자리</b>입니다.
              소율은 그 옆에 자기 이름을 씁니다. 아버지 글씨는 지우지 않습니다.</p>
              <p class="answer-line">정답 — 2와 3 · 고친 줄 확인</p>`,
          },
          hints: [
            "일지 마지막 줄의 두 칸을 다시 봐. 아버지가 지웠다 쓴 자국이 있어.",
            "곱이 끝 항, 합이 가운데 항이야. 두 수를 넣었을 때 합이 가운데 항과 같은지 확인해 봐.",
            "이름 칸은 지워진 자리가 아니라 아직 안 쓴 자리야. 아버지 글씨는 지우지 않아.",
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
          { bg: "./assets/img/ending-true-1.jpg", caption: "아버지는 이름을 안 적었어. 부품만 적었어." },
          { bg: "./assets/img/ending-true-2.jpg", caption: "대신 끝내지 않았어. 같이 끝냈어." },
          { bg: "./assets/img/ending-true-3.jpg", caption: "1초는 더 쪼갤 수 없어서 끝난 것이 아니다. 부품으로 나누면 누가 만들었는지 남는다." },
        ],
        letterTitle: "고친 줄",
        letter: [
          "1초는 더 쪼갤 수 없어서 끝난 것이 아니다.",
          "부품으로 나누면 누가 만들었는지 남는다.",
          "",
          "— 2장, 일지 마지막 줄 (빨간 펜) · 쓴 사람 한소율",
        ],
        noteKicker: "이면 · 이름",
        note: "유담의 계산에는 두 가지가 빠져 있었습니다. 전개의 가운데 항, 그리고 이름 칸에 들어갈 사람. 마지막 부품 두 개는 아버지가 자기 이름 대신 남겨 둔 것이었고, 소율은 그 옆에 자기 이름을 썼습니다. 아버지 글씨는 지우지 않았습니다.",
        outro: "새벽 다섯 시. 인쇄기가 마지막 장을 물고 나오지 않는다. 1초를 나누면 부품이 남고, 부품을 곱하면 다시 1초가 된다. 만든 사람은 이름 칸이 아니라 그 곱 안에 남는다. 교정지가 아직 배본되지 않았고, 시계는 이제 늦지 않는다. 1초도. 일지 여백에는 누가 만들었는지가 남아 있다. 이름 칸 옆에 둘. 도담은 드라이버를 내려놓는다. 이번에는 손을 놓은 게 아니라, 끝냈기 때문이다. 위층 문예부실에서 여름이 고친 줄을 거꾸로 읽는다. 「누가 만들었는지 남는다.」 일지에서 뜯긴 한 장에 찍힌 5가, 다음 밤 이름의 서고 색인 5번 서랍을 가리킨다.",
      },
      recap: [
        { title: "가운데 항", body: "(x+3)²=x²+6x+9. 2×x×3을 빠뜨리면 x²+9가 된다." },
        { title: "상쇄", body: "(x+2)(x−2)=x²−4. +2x와 −2x는 0이 된다." },
        { title: "부호", body: "x²+x−6=(x+3)(x−2). 곱 −6, 합 +1이면 큰 수가 +." },
        { title: "먼저 빼기", body: "2x²−8=2(x+2)(x−2). 괄호 안에 공통인수를 남기면 끝이 아니다." },
        { title: "계수 제곱", body: "(3x+1)²=9x²+6x+1. 계수 3도 제곱한다." },
        { title: "고친 줄", body: "1초는 더 쪼갤 수 없어서 끝난 것이 아니다. 부품으로 나누면 누가 만들었는지 남는다." },
      ],
    },
  },
};
