/* ==========================================================================
   닿을 수 없는 높이 · S3-EP05 — Ⅴ. 삼각비
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 힌트 · 해설
   2027-01-01 리부트 정본: docs/story-reboot-canon.md · docs/math3/ep05.md
   · 2026년 12월 목요일 방과 후 16:30~17:30 · 별관 1층 제책실 교정대 → 작도의 성 4번 측량대
   · 봉서의 한 시간 60:00 → 0:00 마감 종 · 2단계는 '재검토 페이지'
   저장 키: ninthChapter.ep05.v1 · 2단계 암호는 아래에서 디코딩한다
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 그림자 자 · 각도기와 수직추
   ========================================================================== */

/* 2단계 암호는 소스에 평문으로 두지 않는다. */
const _PW = String.fromCharCode(83, 51, 45, 67, 72, 53, 45, 53);   /* 평문은 두지 않는다 */

const GAME = {
  meta: {
    title: "닿을 수 없는 높이",
    titleEn: "THE UNREACHABLE HEIGHT",
    episode: "S3-EP05",
    subtitle: "중학교 3학년 수학 · 5단원",
    unit: "삼각비",
    tagline: "닿지 않아도 잰다.",
    version: "2.0",
    password: _PW,
    endingVideo: false,
  },

  characters: {
    dogyeong: { name: "최도경", role: "34 · 건축가", img: "./assets/characters/dogyeong.jpg",
                bust: "./assets/characters/dogyeong-bust.png", bustScale: 0.94 },
    yerin: { name: "예린", role: "26 · 작도의 성 기술자", img: "./assets/characters/yerin.jpg",
             bust: "./assets/characters/yerin-bust.png", bustScale: 0.86, bustFade: true },
  },

  intro: {
    beats: [
      { kicker: "2026년 12월, 목요일 방과 후 · 별관 1층 제책실", line: "겨울, 제책실 인쇄기가 아홉 번째 장 다섯째 쪽을 물고 나왔다. 기록부 활동은 다섯 시 반까지." },
      { kicker: "16:31 · 5장 「닿을 수 없는 높이」", line: "「예린은 닿을 수 없는 높이를 재다 탑에서 내려온다. 그 탑은 아무도 잴 수 없는 높이에 있기 때문이다.」" },
      { kicker: "16:32 · 교정대", line: "교정지 활자가 거꾸로 서 있다. 여름이 바로 읽고, 하린이 빨간 펜을 건넨다." },
      { kicker: "기록 속 시각 23:40 · 작도의 성 4번 측량대", line: "제5탑이 서 있다. 5년 전 도면의 높이 칸은 비어 있다. 도경과 예린이 새 자를 들고 기다린다." },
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
      start: { kicker: "STAGE 1 · 기록 시각 23:40", name: "측량대", topic: "제5탑 · 빈 높이 칸" },
      finale: { kicker: "FINALE · 기록 시각 04:50", name: "도면", topic: "높이 20m · 취소선" },
      rooms: [
        /* ─────────────────────────── ROOM 0 · 측량대 ─────────────────────────── */
        {
          id: "s1r0", no: "01", name: "측량대", nameEn: "THE SURVEY STAND",
          topic: "작도의 성 · 제5탑", clock: "23:40", bg: "./assets/img/room-entry.jpg",
          enter: [
            { who: "narr", text: "(2026년 12월, 목요일 방과 후 네 시 반. 별관 1층 제책실. 기록부 활동은 다섯 시 반까지다.)" },
            { who: "narr", text: "(아침 방송에서 소율이 아홉 번째 장을 읽었다. 여름은 이제 활자를 뒤집지 않고 바로 읽는다.)" },
            { who: "narr", text: "(제책실 인쇄기가 5장 「닿을 수 없는 높이」를 물고 나왔다. 교정대 위에 교정지와 도면 한 장이 놓여 있다.)" },
            { who: "narr", text: "(교정지 활자가 거꾸로 서 있다. 소율이 종이를 돌리려는데, 여름이 먼저 읽는다.)" },
            { who: "narr", text: "(「예린은 닿을 수 없는 높이를 재다 탑에서 내려온다. 그 탑은 아무도 잴 수 없는 높이에 있기 때문이다.」)" },
            { who: "narr", text: "(거꾸로 읽은 그 줄을 소율이 받아 적는다. 하린이 빨간 펜을 건넨다. 한재우 선생님이 지도한다. 교정대 규칙은 하나다.)" },
            { who: "narr", text: "(찍힌 줄은 아직 일어나지 않았어도 일어난다. 되돌리는 건 빨간 펜뿐, 마감 종 전까지.)" },
            { who: "narr", text: "(도면 모퉁이에 작은 4. 4장 끝에서 이어진 4번 측량대다. 교정지와 빨간 펜이 책 속으로 내려간다.)" },
            { who: "narr", text: "(안쪽 시계는 기록 속 시각 23:40. 모래시계가 60:00에서 0:00으로 줄기 시작한다. 마감 종까지 한 시간이다.)" },
            { who: "narr", text: "(작도의 성 4번 측량대. 제5탑이 서 있다. 꼭대기가 하늘에 걸려 있는 듯하다.)" },
            { who: "dogyeong", text: "최도경, 서른네 살. 건축가야. 이 성의 문지기지." },
            { who: "narr", text: "(측량대 위에 교정지가 놓여 있다. 활자가 거꾸로 서 있다. 도경이 종이를 돌려 읽는다.)" },
            { who: "dogyeong", text: "「예린은 닿을 수 없는 높이를 재다 탑에서 내려온다.」…그리고 한 줄 더." },
            { who: "narr", text: "(도경이 왼손의 황동 손가락으로 찍힌 줄을 짚는다. 활자가 차갑다.)" },
            { who: "yerin", text: "예린입니다. 스물여섯 살, 작도의 성 기술자고요." },
            { who: "yerin", text: "2년 전 그날, 정형 설계실에서 자를 내려놓고 이 성에 남았어요." },
            { who: "yerin", text: "그 교정지, 제 줄이에요. 품에 같은 게 하나 더 있어요." },
            { who: "narr", text: "(예린이 품에서 자기 교정지를 꺼내 펼친다. 활자 두 줄이 거꾸로 찍혀 있다.)" },
            { who: "yerin", text: "「닿을 수 없는 높이를 재다 탑에서 내려온다」…재다가, 탑에서요." },
            { who: "dogyeong", text: "2년 전에 새 자를 그은 뒤로, 이 도면 앞에 서는 건 처음이지." },
            { who: "yerin", text: "네. 그날 선생님이 '다음엔 같이 재자'고 하셨죠." },
            { who: "narr", text: "(예린이 나무 직각자를 꺼내 든다. 날이 반듯하고 아직 새것이다.)" },
            { who: "dogyeong", text: "스승 박정식의 자는 50년 동안 0.5도 어긋나 있었어. 그 자를 부수고 예린이랑 새 자를 그었지." },
            { who: "dogyeong", text: "0.5도는 네가 틀린 게 아니라, 내가 다시 재지 않은 거였어." },
            { who: "narr", text: "(측량대에는 줄자, 반원 각도기, 실에 매단 쇠추가 놓여 있다.)" },
            { who: "narr", text: "(마당에는 45도로 그어 둔 탑 그림자 자국이 길게 남아 있다. 아직 안 지워졌다.)" },
            { who: "dogyeong", text: "기록 속 시각 다섯 시가 마감 종이야. 그때까지 못 재면 이 줄은 성문에 붙어." },
            { who: "narr", text: "(도경이 빨간 펜을 귀에 꽂고 줄자를 푼다. 줄자 끝 매듭이 손바닥에 자국을 남긴다.)" },
            { who: "narr", text: "(측량대 안쪽, 비의 방으로 통하는 문이 열려 있다.)" },
          ],
          hotspots: [
            {
              id: "blueprint", x: 52, y: 38, label: "도면 받침", icon: "▤",
              lines: [
                { who: "narr", text: "제5탑 도면. 높이 칸이 비어 있고, 구석에 3-4-5가 적혀 있다." },
                { who: "dogyeong", text: "5년 전 도면이야. 3-4-5는 내 글씨야. 그날 높이 칸을 못 채우고 도면을 덮었어." },
                { who: "yerin", text: "3-4-5는 뭐예요?" },
                { who: "dogyeong", text: "직각삼각형의 변의 비. 3, 4, 5. 오늘 쓸 도구의 첫 이름이야." },
              ],
              found: "도면 받침 — 5년 전 도면. 높이 칸은 비어 있고 구석에 3-4-5.",
            },
            {
              id: "protractor", x: 30, y: 56, label: "반원 각도기", icon: "◠",
              lines: [
                { who: "narr", text: "황동 반원 각도기. 5도 눈금이고 30·45·60에 홈이 파여 있다." },
                { who: "yerin", text: "30, 45, 60만 홈이 깊어요. 많이 쓴 각이네요." },
                { who: "dogyeong", text: "그 셋은 특수각이야. 값이 딱 정해져. 외우지 않아도 나와." },
              ],
              found: "반원 각도기 — 5도 눈금. 30·45·60에 홈이 파여 있다.",
            },
            {
              id: "memo", x: 74, y: 60, label: "예린의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "못에 꽂힌 메모. 연필로 눌러 쓴 글씨. 「눈으로 재면 또 틀려요」." },
                { who: "yerin", text: "제가 썼어요. 5년 전에 눈으로 어림했다가 2미터나 틀렸거든요." },
                { who: "dogyeong", text: "그래서 네 눈은 안 믿는 거야?" },
                { who: "yerin", text: "…잰 값만 믿어요." },
              ],
              found: "예린의 메모 — 「눈으로 재면 또 틀려요」. 5년 전 눈어림은 2m 틀렸다.",
            },
            {
              id: "tape", x: 20, y: 72, label: "줄자", icon: "◷",
              lines: [
                { who: "narr", text: "황동 줄자. 20미터까지 나온다. 끝에 매듭이 하나 묶여 있다." },
                { who: "dogyeong", text: "바닥은 이걸로 재. 탑까지는 이걸로 못 재." },
              ],
              found: "줄자 — 20m까지. 바닥의 거리는 잴 수 있다.",
            },
            {
              id: "plumb", x: 64, y: 74, label: "쇠추", label2: "수직추", icon: "◍",
              lines: [
                { who: "narr", text: "실 끝에 매단 쇠추. 손을 놓으면 아래로 곧게 선다." },
                { who: "dogyeong", text: "이게 수직을 잡아 줘. 각도기를 세울 때 쓰는 거야." },
                { who: "yerin", text: "닿지 않는 데를 재는 게 이거예요?" },
                { who: "dogyeong", text: "각을 세우는 거야. 그 각과 거리로 높이를 계산하지." },
              ],
              found: "쇠추 — 실에 매단 수직추. 각도기를 세우는 데 쓴다.",
            },
          ],
          puzzle: null,
          hints: [],
          next: "s1r1",
        },

        /* ─────────────────────────── ROOM 1 · 비의 방 ─────────────────────────── */
        {
          id: "s1r1", no: "02", name: "비의 방", nameEn: "THE ROOM OF RATIOS",
          topic: "삼각비의 뜻 · 변의 이름", clock: "00:20", bg: "./assets/img/room-ratio.jpg",
          enter: [
            { who: "narr", text: "(비의 방. 바닥에 직각삼각형이 박혀 있다. 세 변에 이름표 홈이 있다.)" },
            { who: "yerin", text: "삼각비는 각인 거예요?" },
            { who: "dogyeong", text: "비야. 각이 변의 비로 바뀌는 거지." },
            { who: "yerin", text: "각 하나가 비가 된다고요?" },
            { who: "dogyeong", text: "응. 빗변, 높이, 밑변. 셋 중 둘의 비. 각이 정해지면 그 비도 정해져." },
            { who: "narr", text: "(저울 세 칸이 천천히 기울어 균형을 잡는다.)" },
            { who: "yerin", text: "이름표를 잘못 끼우면요?" },
            { who: "dogyeong", text: "비가 뒤집혀. 그러면 답도 뒤집히지." },
          ],
          hotspots: [
            {
              id: "nameTags", x: 30, y: 40, label: "변의 이름표", icon: "▭",
              lines: [
                { who: "narr", text: "세 장의 황동 이름표. 빗변, 높이, 밑변." },
                { who: "dogyeong", text: "직각의 맞은편이 빗변이야. 가장 길어." },
                { who: "yerin", text: "각 A의 맞은편은요?" },
                { who: "dogyeong", text: "높이. A 맞은편이 높이고, 남은 변이 밑변." },
              ],
              found: "변의 이름표 — 빗변은 직각의 맞은편. A의 맞은편이 높이.",
            },
            {
              id: "scale", x: 68, y: 52, label: "비 저울 세 칸", icon: "⚖",
              lines: [
                { who: "narr", text: "저울에 세 칸이 있다. 높이/빗변, 밑변/빗변, 높이/밑변." },
                { who: "dogyeong", text: "sin은 높이, cos은 밑변, 둘 다 빗변으로 나눠. tan만 밑변으로 나눠." },
                { who: "yerin", text: "tan만 빗변을 안 쓰네요." },
                { who: "dogyeong", text: "그래. 그래서 tan만 1보다 클 수 있어." },
              ],
              found: "비 저울 세 칸 — sin 높이/빗변 · cos 밑변/빗변 · tan 높이/밑변.",
            },
            {
              id: "oldBlueprint", x: 78, y: 30, label: "도경의 옛 도면", icon: "▤",
              lines: [
                { who: "narr", text: "낡은 도면. 3, 4, 5에 동그라미가 있고 sin·cos·tan이 적혀 있다." },
                { who: "dogyeong", text: "처음 배울 때 내가 적은 거야. 3-4-5 하나면 셋 다 나와." },
                { who: "yerin", text: "지금은 안 보세요?" },
                { who: "dogyeong", text: "지금은 봐. 매번 봐. 잊어버리니까." },
              ],
              found: "도경의 옛 도면 — 3, 4, 5에 sin·cos·tan을 적어 두었다.",
            },
            {
              id: "cards", x: 18, y: 62, label: "변 카드 세 장", icon: "▭",
              lines: [
                { who: "narr", text: "변 카드 세 장. 3, 4, 5가 새겨져 있다." },
                { who: "yerin", text: "5가 제일 길어요. 빗변이네요." },
                { who: "dogyeong", text: "그래. 3하고 4 중에 어느 쪽이 높이인지는 각 A가 정하지." },
              ],
              found: "변 카드 — 3, 4, 5. 가장 긴 5가 빗변.",
            },
            {
              id: "chalk", x: 50, y: 78, label: "바닥의 분필 자국", icon: "✎",
              lines: [
                { who: "narr", text: "바닥에 분필로 「분자·분모를 바꾸면 다른 비」라고 적혀 있다." },
                { who: "dogyeong", text: "sin하고 cos은 분자만 달라. 둘 다 빗변으로 나눠." },
                { who: "yerin", text: "바꿔 쓰면 완전히 다른 값이 되네요." },
              ],
              found: "분필 자국 — 분자·분모를 바꾸면 다른 비가 된다.",
            },
          ],
          gate: {
            clues: ["nameTags", "scale", "oldBlueprint"],
            nudge: [
              { who: "dogyeong", text: "변의 이름표, 비 저울 세 칸, 옛 도면. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "비 잠금", sub: "THE RATIO LOCK", icon: "⚖",
            lead: "빗변 5, 높이 3, 밑변 4인 직각삼각형입니다. 각 A는 밑변과 빗변 사이의 각입니다. 변의 이름을 바꾸면 비가 뒤집혀 도면의 높이가 틀립니다.",
            steps: [
              {
                type: "trig", formula: "빗변 5 · 높이 3 · 밑변 4",
                prompt: "sin A의 값은?", label: "sin A",
                answer: 0.6, answerText: "3/5",
                traps: [{ v: 0.8, who: "yerin", text: "sin은 빗변 분의 높이예요. 밑변을 쓰는 건 cos고요." }],
                wrong: { who: "dogyeong", text: "sin은 높이를 빗변으로 나눠. 분모에 빗변을 놨는지 봐." },
              },
              {
                type: "trig", formula: "빗변 5 · 높이 3 · 밑변 4",
                prompt: "cos A의 값은?", label: "cos A",
                answer: 0.8, answerText: "4/5",
                traps: [{ v: 0.6, who: "yerin", text: "cos은 빗변 분의 밑변이에요. 이름표를 다시 봐 주세요." }],
                wrong: { who: "dogyeong", text: "cos은 밑변을 빗변으로 나눠. 분자에 밑변을 놨는지 봐." },
              },
              {
                type: "trig", formula: "빗변 5 · 높이 3 · 밑변 4",
                prompt: "tan A의 값은?", label: "tan A",
                answer: 0.75, answerText: "3/4",
                traps: [{ v: 4 / 3, who: "yerin", text: "tan은 밑변 분의 높이예요. 위아래를 뒤집지 마세요." }],
                wrong: { who: "dogyeong", text: "tan은 높이를 밑변으로 나눠. 빗변은 안 써." },
              },
              {
                type: "trig", formula: "sin A = 3/5인 예각 A",
                prompt: "sin A = 3/5일 때 cos A의 값은?", label: "cos A",
                answer: 0.8, answerText: "4/5", diagram: { base: "4", height: "3", hyp: "5", angle: "A" },
                traps: [{ v: 1.25, who: "yerin", text: "3 : 4 : 5 삼각형이에요. 밑변 4, 빗변 5. 뒤집으면 안 돼요." }],
                wrong: { who: "dogyeong", text: "세 변의 비가 3 : 4 : 5야. cos은 그중 어느 변을 빗변으로 나누지?" },
              },
            ],
            wrong: { who: "dogyeong", text: "이름표부터 다시 봐. 빗변이 어디 있지?" },
            solveLines: [
              { who: "dogyeong", text: "3/5, 4/5, 3/4. 그리고 다시 4/5." },
              { who: "yerin", text: "sin A가 3/5이면 cos A는 4/5… 같은 삼각형이네요." },
              { who: "dogyeong", text: "각이 하나면 비가 셋. 그 셋이 서로를 알아." },
              { who: "narr", text: "(저울 세 칸이 같은 높이에서 멈춘다. 비 잠금이 풀린다.)" },
              { who: "narr", text: "(안쪽 문이 열린다. 삼각자 세 장이 걸린 방이 보인다.)" },
            ],
            explanation: `
              <h4>삼각비는 각이 아니라 비</h4>
              <p>직각삼각형에서 한 예각 A를 정하면, 세 변의 비가 하나로 정해집니다.</p>
              <ul>
                <li><b>sin A</b> = 높이 / 빗변</li>
                <li><b>cos A</b> = 밑변 / 빗변</li>
                <li><b>tan A</b> = 높이 / 밑변</li>
              </ul>
              <p>높이 3, 밑변 4, 빗변 5인 직각삼각형에서 sin A = 3/5, cos A = 4/5, tan A = 3/4입니다.
              sin A = 3/5이면 세 변의 비가 3 : 4 : 5이므로 cos A = 4/5입니다. 분자와 분모를 바꾸면 다른 비가 됩니다.</p>
              <p class="answer-line">정답 — 3/5 · 4/5 · 3/4 · 4/5</p>`,
          },
          hints: [
            "바닥의 직각삼각형, 세 변에 이름표를 다시 달아 봐. 빗변이 어디지?",
            "sin은 높이, cos은 밑변, 둘 다 빗변으로 나눠. tan만 빗변을 안 써.",
            "저울의 세 칸이 비를 보여 줘. 어느 두 변이 짝인지 봐.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── ROOM 2 · 삼각자 세 장 ─────────────────────────── */
        {
          id: "s1r2", no: "03", name: "삼각자 세 장", nameEn: "THE THREE SET SQUARES",
          topic: "30°·45°·60°의 삼각비", clock: "00:55", bg: "./assets/img/room-triangle.jpg",
          enter: [
            { who: "narr", text: "(삼각자 세 장. 벽에 30도, 45도, 60도 삼각자가 걸려 있다.)" },
            { who: "yerin", text: "특수각은 외워야 하는 건가요?" },
            { who: "dogyeong", text: "외우지 마. 삼각형을 그려." },
            { who: "yerin", text: "그리면 값이 나와요?" },
            { who: "dogyeong", text: "30과 60은 정삼각형 반쪽, 45는 정사각형 반쪽이야." },
            { who: "narr", text: "(표에 세 줄이 비어 있다. 30도, 45도, 60도.)" },
            { who: "yerin", text: "표가 비어 있네요." },
            { who: "dogyeong", text: "네가 채워. 손으로 채운 표는 안 잊어." },
            { who: "yerin", text: "표를 틀리게 채우면요?" },
            { who: "dogyeong", text: "그림자 마당 계산이 통째로 틀려. 탑 높이는 틀린 채로 성문에 붙어." },
          ],
          hotspots: [
            {
              id: "marks", x: 30, y: 30, label: "삼각자의 각인", icon: "△",
              lines: [
                { who: "narr", text: "세 삼각자에 각이 새겨져 있다. 30, 45, 60." },
                { who: "yerin", text: "30도는 제일 짧은 변이 빗변의 반이에요." },
                { who: "dogyeong", text: "정삼각형을 반으로 자르면 30·60·90이야. 변의 비는 1 : √3 : 2야." },
              ],
              found: "삼각자의 각인 — 30°는 1 : √3 : 2, 45°는 1 : 1 : √2.",
            },
            {
              id: "tableGap", x: 62, y: 46, label: "표의 빈칸", icon: "▦",
              lines: [
                { who: "narr", text: "값 표. 30도, 45도, 60도 세 줄이 나란하다. 세 줄 다 비어 있다." },
                { who: "yerin", text: "45도 줄은 어떻게 채워요?" },
                { who: "dogyeong", text: "45도는 두 변이 같아. 비가 1 : 1 : √2야." },
              ],
              found: "표의 빈칸 — 세 줄이 다 비어 있다. 45도 줄은 1 : 1 : √2.",
            },
            {
              id: "wornSquare", x: 76, y: 62, label: "손때 묻은 45° 삼각자", icon: "△",
              lines: [
                { who: "narr", text: "45도 삼각자만 모서리가 닳아 있다. 예린이 매일 만진 자국." },
                { who: "yerin", text: "이건 제 거예요. 45도는 높이랑 거리가 같아져서 좋아요." },
                { who: "dogyeong", text: "그래. tan 45도가 1이라서 그래. 그림자 마당에서 쓸 거야." },
              ],
              found: "손때 묻은 45° 삼각자 — 45도에서 높이와 거리가 같아진다.",
            },
            {
              id: "pencil", x: 18, y: 60, label: "예린의 연필", icon: "✎",
              lines: [
                { who: "narr", text: "연필 끝이 뾰족하다. 표 옆 여백에 √3/2이라고 작게 적혀 있다." },
                { who: "yerin", text: "60도 줄에 적어 둔 거예요. 30도랑 헷갈려서요." },
                { who: "dogyeong", text: "√3/2는 60도의 sin이야. 30도의 sin은 1/2야." },
              ],
              found: "예린의 연필 — 여백에 √3/2. 60도의 sin 값이다.",
            },
            {
              id: "window", x: 50, y: 16, label: "북쪽 창", icon: "◫",
              lines: [
                { who: "narr", text: "창밖은 아직 어둡다. 마감 종까지 네 시간 남짓." },
                { who: "dogyeong", text: "해 뜨기 전에 끝내야 해. 마당의 자국은 45도에 멈춘 기록 속 해가 그은 거야." },
              ],
              found: "북쪽 창 — 아직 어두운 하늘. 마감 종까지 네 시간 남짓.",
            },
          ],
          gate: {
            clues: ["marks", "tableGap", "wornSquare"],
            nudge: [
              { who: "dogyeong", text: "삼각자의 각인, 표의 빈칸, 손때 묻은 45° 삼각자. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "삼각자 잠금", sub: "THE SET SQUARE LOCK", icon: "△",
            lead: "특수각의 삼각비는 삼각형의 변의 비에서 나옵니다. 근호는 ‘√2’, ‘√3’이나 ‘루트2’, ‘루트3’으로 적어도 됩니다. 표를 잘못 채우면 그림자 마당의 계산이 통째로 틀립니다.",
            steps: [
              {
                type: "trig", formula: "30° · 60° · 90° 삼각형 (1 : √3 : 2)",
                prompt: "sin 30°의 값은?", label: "sin 30°",
                answer: 0.5, answerText: "1/2",
                traps: [{ v: Math.sqrt(3) / 2, who: "yerin", text: "30°는 가장 짧은 변이 빗변의 절반이에요. 1/2이요." }],
                wrong: { who: "dogyeong", text: "30도 삼각형의 변의 비를 그려 봐. 높이를 빗변으로 나눠 봐." },
              },
              {
                type: "trig", formula: "30° · 60° · 90° 삼각형 (1 : √3 : 2)",
                prompt: "cos 60°의 값은?", label: "cos 60°",
                answer: 0.5, answerText: "1/2",
                traps: [{ v: Math.sqrt(3) / 2, who: "yerin", text: "60°에서는 밑변이 빗변의 절반이 돼요. cos은 밑변 나누기 빗변이고요." }],
                wrong: { who: "dogyeong", text: "60도 삼각형에서 밑변이 어느 변인지 그려 봐. 밑변을 빗변으로 나눠." },
              },
              {
                type: "trig", formula: "45° · 45° · 90° 삼각형 (1 : 1 : √2)",
                prompt: "tan 45°의 값은?", label: "tan 45°",
                answer: 1, answerText: "1",
                traps: [{ v: Math.sqrt(3), who: "yerin", text: "45°는 두 변이 같아서 비가 1이에요. √3은 60°의 tan고요." }],
                wrong: { who: "dogyeong", text: "45도에서는 높이와 밑변이 같아. 같은 수끼리 나누면 얼마가 되지?" },
              },
              {
                type: "trig", formula: "45° · 45° · 90° 삼각형 (1 : 1 : √2)",
                prompt: "sin 45°의 값은?", label: "sin 45°",
                answer: Math.SQRT2 / 2, answerText: "√2/2",
                traps: [{ v: 0.5, who: "yerin", text: "45°는 1 : 1 : √2의 비예요. 빗변이 √2니까 sin은 1/√2 = √2/2예요." }],
                wrong: { who: "dogyeong", text: "1 : 1 : √2 삼각형이야. 분모에 근호가 있으면 분자·분모에 √2를 곱해 봐." },
              },
            ],
            wrong: { who: "dogyeong", text: "삼각형부터 그려. 어느 변이 빗변이고, 어느 변이 높이지?" },
            solveLines: [
              { who: "dogyeong", text: "1/2, 1/2, 1, 그리고 √2/2." },
              { who: "yerin", text: "30도와 60도가 1/2로 같네요. 자리만 달라요." },
              { who: "dogyeong", text: "그게 여각이야. 다음 방에서 그걸 쓸 거야." },
              { who: "narr", text: "(빈 표의 세 줄이 채워진다. 삼각자들이 제자리에 걸린다.)" },
              { who: "narr", text: "(표가 다 채워지자 벽이 돌아가고, 여각 다이얼 방이 드러난다.)" },
            ],
            explanation: `
              <h4>30°·45°·60°의 삼각비</h4>
              <p>정삼각형을 반으로 자르면 30·60·90 삼각형이 나오고, 변의 비는 <b>1 : √3 : 2</b>입니다.
              정사각형을 반으로 자르면 45·45·90 삼각형이 나오고, 변의 비는 <b>1 : 1 : √2</b>입니다.</p>
              <ul>
                <li>sin 30° = 1/2, cos 30° = √3/2, tan 30° = 1/√3 = √3/3</li>
                <li>sin 45° = √2/2, cos 45° = √2/2, tan 45° = 1</li>
                <li>sin 60° = √3/2, cos 60° = 1/2, tan 60° = √3</li>
              </ul>
              <p>1/√2은 분모의 유리화를 하면 √2/2입니다. 두 표기는 같은 값입니다.</p>
              <p class="answer-line">정답 — 1/2 · 1/2 · 1 · √2/2</p>`,
          },
          hints: [
            "삼각자 세 장을 각 변에 맞춰 봐. 어느 변이 가장 길어?",
            "45° 삼각형은 정사각형을 반으로 자른 거야. 변의 비가 1 : 1 : √2지.",
            "표의 빈칸 옆에 예린이 연필로 √3/2이라고 써 놨어. 그게 60° 줄인지 30° 줄인지 봐.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── ROOM 3 · 여각 다이얼 ─────────────────────────── */
        {
          id: "s1r3", no: "04", name: "여각 다이얼", nameEn: "THE COMPLEMENT DIAL",
          topic: "여각의 관계 · 예각의 삼각비", clock: "01:30", bg: "./assets/img/room-dial.jpg",
          enter: [
            { who: "narr", text: "(여각 다이얼. 벽에 황동 원판과 비스듬한 거울이 있다.)" },
            { who: "yerin", text: "여각이 뭐예요?" },
            { who: "dogyeong", text: "두 각을 더해서 90도가 되는 짝. 30과 60, 40과 50." },
            { who: "yerin", text: "짝이면 뭐가 같아요?" },
            { who: "dogyeong", text: "한쪽의 sin이 다른 쪽의 cos이야. 이름만 바뀌어." },
            { who: "narr", text: "(다이얼의 90도 표시에 금이 가 있다. 그 금이 기준선이다.)" },
            { who: "yerin", text: "예각이면 sin이 0보다 크고, 1보다 작거나 같을 수도 있죠?" },
            { who: "dogyeong", text: "…1은 아니야. 높이와 빗변이 같아지려면 90도여야 해. 예각은 0도와 90도 사이지." },
            { who: "yerin", text: "여각을 반으로 나누면요?" },
            { who: "dogyeong", text: "각이 틀려. 다이얼은 안 열리고, 오늘도 빈칸이야." },
          ],
          hotspots: [
            {
              id: "ninety", x: 52, y: 26, label: "다이얼의 90° 표시", icon: "◉",
              lines: [
                { who: "narr", text: "원판 위쪽에 90도 눈금. 그 아래로 각이 내려간다." },
                { who: "dogyeong", text: "여각은 이 90도에서 한 각을 뺀 나머지야." },
                { who: "yerin", text: "절반이 아니라 나머지…" },
              ],
              found: "다이얼의 90° 표시 — 여각은 90도에서 뺀 나머지.",
            },
            {
              id: "mirror", x: 78, y: 48, label: "여각 거울", icon: "▭",
              lines: [
                { who: "narr", text: "거울에 다이얼이 비친다. 30도 눈금이 60도 자리에 겹쳐 보인다." },
                { who: "yerin", text: "30이 60으로 보여요." },
                { who: "dogyeong", text: "거울이 여각을 보여 주는 거야. 30의 sin은 60의 cos." },
              ],
              found: "여각 거울 — 30도가 60도 자리에 비친다. sin 30° = cos 60°.",
            },
            {
              id: "dMemo", x: 26, y: 58, label: "도경의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "「절반이 아니라 나머지」. 도경의 글씨다." },
                { who: "dogyeong", text: "사람들이 자꾸 반으로 나눠. 여각은 반이 아니야." },
                { who: "yerin", text: "90에서 빼는 거예요." },
                { who: "dogyeong", text: "그래. 40의 여각은 50이야." },
              ],
              found: "도경의 메모 — 「절반이 아니라 나머지」.",
            },
            {
              id: "angleBoard", x: 22, y: 34, label: "각도판", icon: "◫",
              lines: [
                { who: "narr", text: "각도판에 30, 45, 60, 90이 찍혀 있다. 90 옆에 작은 점이 있다." },
                { who: "yerin", text: "90도에는 tan가 없어요?" },
                { who: "dogyeong", text: "없어. 밑변이 0이 되니까. 예각만 다뤄." },
              ],
              found: "각도판 — 90도에는 tan가 없다. 예각만 다룬다.",
            },
            {
              id: "edge", x: 60, y: 72, label: "예각의 경계", icon: "◌",
              lines: [
                { who: "narr", text: "다이얼 아래에 0과 90이 붉게 칠해져 있다. 경계 표시." },
                { who: "dogyeong", text: "예각은 0보다 크고 90보다 작아. 경계는 예각이 아니야." },
                { who: "yerin", text: "그럼 sin은 0과 1 사이… 둘 다 아니에요?" },
                { who: "dogyeong", text: "그래. 0과 1은 빼고, 그 사이야." },
              ],
              found: "예각의 경계 — 0과 90은 예각이 아니다. sin은 0과 1 사이. 0과 1은 포함하지 않는다.",
            },
          ],
          gate: {
            clues: ["ninety", "mirror", "dMemo"],
            nudge: [
              { who: "dogyeong", text: "다이얼의 90도, 거울, 내 메모. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "여각 잠금", sub: "THE COMPLEMENT LOCK", icon: "◑",
            lead: "여각의 합은 90°입니다. 각도는 숫자만 적어도 되고(30, 30°, 30도), 범위는 보기에서 고릅니다. 여각을 반으로 나누면 다이얼이 열리지 않습니다.",
            steps: [
              {
                type: "angle", formula: "sin A = cos 60°",
                prompt: "sin A = cos 60°일 때, 예각 A의 크기는?", label: "각 A",
                answer: 30,
                traps: [{ v: 60, who: "yerin", text: "cos 60° = 1/2이고 sin 30° = 1/2이에요. 여각이고요." }],
                wrong: { who: "dogyeong", text: "여각의 합은 90이야. A하고 60을 더해서 90이 되게 해." },
              },
              {
                type: "angle", formula: "tan A = 1",
                prompt: "tan A = 1일 때, 예각 A의 크기는?", label: "각 A",
                answer: 45,
                traps: [{ v: 90, who: "yerin", text: "45°에서 높이와 밑변이 같아요. 90°는 tan가 없고요." }],
                wrong: { who: "dogyeong", text: "높이와 밑변이 같아지는 각을 생각해. 특수각 중에 있어." },
              },
              {
                type: "angle", formula: "sin 40° = cos A",
                prompt: "sin 40° = cos A일 때, 예각 A의 크기는?", label: "각 A",
                answer: 50,
                traps: [{ v: 40, who: "yerin", text: "여각의 합은 90°예요. 90 − 40 = 50이에요." }],
                wrong: { who: "dogyeong", text: "40하고 A를 더해서 90이 되게 해." },
              },
              {
                type: "choice", formula: "예각 A (0° < A < 90°)",
                prompt: "예각 A에서 sin A의 값의 범위는?",
                options: [
                  { text: "0 < sin A < 1", ok: true },
                  { text: "0 ≤ sin A ≤ 1", who: "yerin", feedback: "예각이면 높이가 빗변보다 짧아서 1보다 작고, 0보다는 커요. 0과 1은 안 돼요." },
                  { text: "sin A ≥ 1", who: "dogyeong", feedback: "빗변이 가장 긴 변이야. 높이가 빗변보다 길 수 없어." },
                  { text: "0 < sin A ≤ 1", who: "dogyeong", feedback: "1이 되려면 높이와 빗변이 같아야 해. 그건 90도야. 예각은 90도가 아니야." },
                ],
              },
            ],
            wrong: { who: "dogyeong", text: "두 각을 더해 90이 되는지 먼저 봐." },
            solveLines: [
              { who: "dogyeong", text: "30, 45, 50. 그리고 0과 1 사이." },
              { who: "yerin", text: "여각은 반이 아니라 나머지. 이제 안 헷갈려요." },
              { who: "dogyeong", text: "그리고 예각의 sin은 0과 1 사이. 경계는 예각이 아니야." },
              { who: "narr", text: "(다이얼이 0과 1 사이의 눈금을 가리키며 멈춘다. 여각 잠금이 풀린다.)" },
              { who: "narr", text: "(복도 끝 문이 열린다. 바깥 그림자 마당으로 내려가는 계단이다.)" },
            ],
            explanation: `
              <h4>여각의 관계와 예각의 삼각비</h4>
              <p>두 예각 A, B에 대해 A + B = 90°이면 두 각은 <b>여각</b>입니다.
              이때 <b>sin A = cos B</b>, <b>cos A = sin B</b>, <b>tan A × tan B = 1</b>입니다.</p>
              <ul>
                <li>sin A = cos 60° → A = 30° (sin 30° = cos 60° = 1/2)</li>
                <li>tan A = 1 → A = 45° (45°에서 높이와 밑변이 같다)</li>
                <li>sin 40° = cos A → A = 50° (40 + 50 = 90)</li>
                <li>예각 A(0° &lt; A &lt; 90°)에서 0 &lt; sin A &lt; 1, 0 &lt; cos A &lt; 1</li>
              </ul>
              <p>90°는 예각이 아니므로 sin A = 1, sin A = 0은 예각에서 나오지 않습니다.
              범위를 0 ≤ sin A ≤ 1로 쓰면 경계를 포함해 틀립니다.</p>
              <p class="answer-line">정답 — 30° · 45° · 50° · 0 &lt; sin A &lt; 1</p>`,
          },
          hints: [
            "여각 거울에 각을 비춰 봐. 두 각을 더하면 몇 도가 되지?",
            "sin과 cos은 짝이야. 한쪽 각의 sin은 남은 각의 cos이야.",
            "다이얼의 90° 표시를 기준으로 반대편을 봐.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── ROOM 4 · 그림자 마당 ─────────────────────────── */
        {
          id: "s1r4", no: "05", name: "그림자 마당", nameEn: "THE SHADOW YARD",
          topic: "삼각비의 활용 · 그림자의 비", clock: "02:10", bg: "./assets/img/room-shadow.jpg",
          enter: [
            { who: "narr", text: "(그림자 마당. 막대 하나와, 45도로 그어 둔 탑 그림자 자국이 길게 남아 있다.)" },
            { who: "yerin", text: "탑에 안 올라가고 어떻게 재요?" },
            { who: "dogyeong", text: "그림자를 읽어. 이 마당의 해는 기록 속 해야. 각도가 45도에 멈춰 있어." },
            { who: "yerin", text: "해가 멈춰 있어요?" },
            { who: "dogyeong", text: "기록에 적힌 해야. 오늘도 45도. 막대와 탑이 같은 해를 받아." },
            { who: "yerin", text: "같은 해를 받으면 비가 같아요?" },
            { who: "dogyeong", text: "그래. 같은 각이면 높이와 그림자의 비가 같아. 자국은 그대로야." },
            { who: "narr", text: "(막대는 2미터. 막대 그림자도 2미터. 해가 45도로 멈춘 시각의 자국이다.)" },
            { who: "yerin", text: "막대 그림자가 막대랑 똑같네요." },
            { who: "dogyeong", text: "그럼 탑도 그래. 그림자가 높이야." },
            { who: "yerin", text: "각도기로 올려본 각을 재면 안 돼요?" },
            { who: "dogyeong", text: "그것도 재는 거야. 마당에서는 그림자부터 읽자. 마감 종 전에 수를 내야 해." },
            { who: "yerin", text: "비를 못 옮기면요?" },
            { who: "dogyeong", text: "탑은 오늘도 빈칸이야. 5년 전 도면 그대로." },
          ],
          hotspots: [
            {
              id: "rodRatio", x: 24, y: 62, label: "막대와 그림자의 비", icon: "▮",
              lines: [
                { who: "narr", text: "막대 2미터, 막대 그림자 2미터. 비가 1 : 1이다." },
                { who: "dogyeong", text: "높이와 그림자가 같아. 이 마당의 기록 속 해가 45도야." },
                { who: "yerin", text: "45도면 tan가 1이라서요?" },
                { who: "dogyeong", text: "그래. tan 45° = 1. 높이 = 거리 × 1." },
              ],
              found: "막대와 그림자의 비 — 2 : 2 = 1 : 1. 기록 속 해가 45도인 시각의 자국.",
            },
            {
              id: "shadowEnd", x: 70, y: 78, label: "탑 그림자 끝의 표시", icon: "⌖",
              lines: [
                { who: "narr", text: "탑 그림자 끝에 분필 표시가 있다. 여기까지 20미터." },
                { who: "yerin", text: "제가 표시했어요. 오늘 쓰려고요." },
                { who: "dogyeong", text: "…네가 표시해 둔 자국이야. 이 20미터가 삼각형의 밑변이야." },
                { who: "yerin", text: "거리는 잴 수 있네요." },
              ],
              found: "탑 그림자 끝의 표시 — 탑 밑동에서 20m.",
            },
            {
              id: "lowSunMemo", x: 80, y: 44, label: "예린의 메모", icon: "▤",
              lines: [
                { who: "narr", text: "「해가 낮을 때 재야 해요. 그림자가 길어져요」. 예린의 연필 메모다." },
                { who: "yerin", text: "해가 높으면 그림자가 짧아서요. …그런데 이 마당 해는 멈춰 있네요." },
                { who: "dogyeong", text: "기록 속 해는 45도야. 자국은 매일 같은 자리에 남지." },
              ],
              found: "예린의 메모 — 해가 낮을 때 그림자가 길어 재기 좋다.",
            },
            {
              id: "stake", x: 44, y: 70, label: "말뚝", icon: "⌇",
              lines: [
                { who: "narr", text: "탑 밑동에 말뚝이 박혀 있다. 줄자를 걸 자리." },
                { who: "dogyeong", text: "거리는 여기서부터 재. 그림자 끝까지." },
              ],
              found: "말뚝 — 거리를 재는 기준점.",
            },
            {
              id: "angleMarks", x: 58, y: 60, label: "각도 자국", icon: "◠",
              lines: [
                { who: "narr", text: "땅에 30도, 45도, 60도 자국이 그어져 있다. 45도 자국에만 발자국." },
                { who: "dogyeong", text: "45도는 높이와 거리가 같아지는 각이야." },
                { who: "yerin", text: "20미터 떨어져서 올려본 각으로도 재 볼까요?" },
                { who: "dogyeong", text: "45도면 높이와 거리가 같아. 그림자든 각이든 20이야." },
              ],
              found: "각도 자국 — 45도에서 높이와 거리가 같아진다.",
            },
          ],
          gate: {
            clues: ["rodRatio", "shadowEnd", "lowSunMemo"],
            nudge: [
              { who: "dogyeong", text: "막대와 그림자의 비, 탑 그림자 끝의 표시, 예린의 메모. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "그림자 잠금", sub: "THE SHADOW LOCK", icon: "◭",
            lead: "그림자 자를 탑 그림자 끝에 맞춘 뒤, 탑의 높이를 구하세요. 비를 못 옮기면 제5탑은 오늘도 빈칸으로 남습니다.",
            steps: [
              {
                type: "shadow",
                prompt: "탑 그림자를 자로 재고, 탑의 높이를 구하세요.",
                shadowTarget: 20, poleHeight: 2, poleShadow: 2,
                question: "20m 떨어진 곳에서 탑 꼭대기를 올려본 각이 45°일 때, 탑의 높이는?",
                answer: 20, answerText: "20m",
                diagram: { base: "20m", height: "?", angle: "45°" },
                traps: [{ v: 20 * Math.sqrt(3), who: "yerin", text: "높이 = 거리 × tan 45° = 20 × 1이에요. √3을 곱하지 마세요." }],
                wrong: { who: "dogyeong", text: "45도에서 높이와 거리는 같아. 그림자 길이를 그대로 봐." },
              },
              {
                type: "length", formula: "사다리 10m · 지면과의 각 60°",
                prompt: "사다리 10m가 지면과 60°를 이룰 때, 벽까지의 높이는?", label: "높이",
                answer: 5 * Math.sqrt(3), answerText: "5√3m",
                diagram: { hyp: "10m", base: "5m", height: "?", angle: "60°" },
                traps: [{ v: 5, who: "yerin", text: "10 × sin 60° = 10 × √3/2 = 5√3이에요." }],
                wrong: { who: "dogyeong", text: "빗변과 각을 알아. 높이는 빗변 × sin 60°야." },
              },
              {
                type: "length", formula: "막대 2m · 그림자 2m · 탑 그림자 20m",
                prompt: "막대 2m의 그림자가 2m일 때, 같은 시각 탑의 그림자가 20m이면 탑의 높이는?", label: "탑의 높이",
                answer: 20, answerText: "20m",
                diagram: { base: "20m", height: "?", angle: "45°" },
                traps: [{ v: 10, who: "yerin", text: "그림자와 높이의 비가 같아요. 2 : 2 = 1 : 1이니 20 : 20이에요." }],
                wrong: { who: "dogyeong", text: "막대와 탑의 비가 같아. 2 : 2를 탑 그림자에 그대로 옮겨." },
              },
            ],
            wrong: { who: "dogyeong", text: "먼저 그림자를 재. 그 비가 탑에도 그대로야." },
            solveLines: [
              { who: "dogyeong", text: "20미터. 그리고 5√3, 다시 20." },
              { who: "yerin", text: "막대는 탑이 아닌데 탑 높이가 나왔어요." },
              { who: "dogyeong", text: "비는 어디에나 옮길 수 있어. 그게 삼각비야." },
              { who: "narr", text: "(탑 그림자 끝에 자가 맞춰진다. 그림자 잠금이 풀린다.)" },
              { who: "narr", text: "(마당 끝, 사다리 아래로 통하는 길이 열린다. 측량대 정상이다.)" },
            ],
            explanation: `
              <h4>삼각비의 활용 — 높이 구하기</h4>
              <p>같은 시각에 세워 둔 막대와 탑은 같은 각도의 햇빛을 받습니다. 그래서 <b>높이 : 그림자</b>의 비가 같습니다.</p>
              <ul>
                <li>막대 2m, 그림자 2m → 비 1 : 1. 탑 그림자 20m이면 탑 높이도 20m</li>
                <li>거리 20m, 올려본 각 45° → 높이 = 20 × tan 45° = 20 × 1 = 20m</li>
                <li>사다리 10m, 지면과의 각 60° → 높이 = 10 × sin 60° = 10 × √3/2 = 5√3m</li>
              </ul>
              <p>높이를 구할 때는 <b>주어진 변이 빗변인지, 밑변인지</b>를 봅니다.
              빗변과 각을 알면 높이는 sin, 밑변과 각을 알면 높이는 tan를 씁니다.</p>
              <p class="answer-line">정답 — 20m · 5√3m · 20m</p>`,
          },
          hints: [
            "막대와 그림자 길이를 재 봐. 그 비가 탑에도 그대로야.",
            "45°는 높이와 거리가 같아지는 각이야. tan 45°가 1이야.",
            "예린의 메모 「해가 낮을 때」를 봐. 이 마당의 해는 45도에 멈춰 있어. 그림자가 막대와 같은 길이야.",
          ],
          next: "s1r5",
        },

        /* ─────────────────────────── ROOM 5 · 측량대 정상 ─────────────────────────── */
        {
          id: "s1r5", no: "06", name: "측량대 정상", nameEn: "THE TOP OF THE STAND",
          topic: "사다리 10m · 30° · 계기판", clock: "03:05", bg: "./assets/img/room-summit.jpg",
          enter: [
            { who: "narr", text: "(측량대 정상. 사다리가 탑 벽에 기대어 있고, 계기판이 난간에 박혀 있다. 사다리 끝은 탑의 2층 틈에 걸려 있다.)" },
            { who: "yerin", text: "여기서는 뭘 재요?" },
            { who: "dogyeong", text: "사다리. 10미터짜리야. 지면과 이루는 각이 30도야." },
            { who: "yerin", text: "벽까지의 높이를 구하면 되네요." },
            { who: "dogyeong", text: "그 높이가 계기판의 수와 맞아야 해. 계기판은 그 수를 받아." },
            { who: "yerin", text: "탑 높이 말고, 사다리를 왜 재요?" },
            { who: "dogyeong", text: "닿는 것부터 맞히는 거야. 손이 닿는 수가 맞아야 안 닿는 수를 믿어." },
            { who: "narr", text: "(예린이 사다리를 올려다본다. 탑 꼭대기까지는 사다리가 닿지 않는다.)" },
            { who: "yerin", text: "찍힌 줄이 살아 있으면, 제가 이 사다리를 타고 탑에 오르게 되겠죠. 거기서 내려온대요." },
            { who: "dogyeong", text: "탑 꼭대기는 사다리로도 닿지 않아. 손이 닿는 데까지 올라가서, 위에서 내려오게 되겠지." },
            { who: "yerin", text: "…올라가지 않도록, 여기서 재야 해요." },
            { who: "narr", text: "(계기판에 수가 새겨져 있지만 긁혀 있다. 계산이 맞아야 읽힌다.)" },
            { who: "yerin", text: "긁혀 있어서 안 보여요." },
            { who: "dogyeong", text: "먼저 계산해. 수는 그다음에 읽어." },
            { who: "yerin", text: "계산이 틀리면요?" },
            { who: "dogyeong", text: "계기판이 안 열려. 높이는 오늘도 기록되지 않아." },
          ],
          hotspots: [
            {
              id: "ladderMark", x: 30, y: 40, label: "사다리 길이 각인", icon: "⌇",
              lines: [
                { who: "narr", text: "사다리 한 칸마다 눈금이 있다. 끝에 10m가 새겨져 있다." },
                { who: "dogyeong", text: "빗변이 10미터야. 사다리가 그 빗변이지." },
                { who: "yerin", text: "빗변이 사다리예요?" },
                { who: "dogyeong", text: "그래. 벽은 높이, 바닥은 밑변. 사다리가 빗변." },
              ],
              found: "사다리 길이 각인 — 10m. 사다리가 빗변.",
            },
            {
              id: "plumbAngle", x: 56, y: 58, label: "수직추가 가리키는 각", icon: "◍",
              lines: [
                { who: "narr", text: "수직추를 늘어뜨린 각도기. 실이 30도 눈금에 걸려 있다." },
                { who: "yerin", text: "30도예요." },
                { who: "dogyeong", text: "사다리와 지면이 이루는 각. 이 각을 식에 넣어." },
              ],
              found: "수직추가 가리키는 각 — 30°. 사다리와 지면의 각.",
            },
            {
              id: "gauge", x: 76, y: 66, label: "계기판", icon: "◉",
              lines: [
                { who: "narr", text: "황동 계기판. 가운데 수가 긁혀 있다. 계산이 맞기 전에는 읽히지 않는다." },
                { who: "yerin", text: "수가 새겨져 있는데 왜 안 보여요?" },
                { who: "dogyeong", text: "찍힌 줄이 살아 있으면, 장치도 그 계산에 맞춰 서. 계산이 맞아야 풀려." },
                { who: "yerin", text: "누가 만들었어요?" },
                { who: "dogyeong", text: "잠금은 하린·한지훈·한재우·최윤재가 함께 걸었어. 기록의 법칙으로. 줄을 찍는 사람은 유담이고." },
              ],
              linesAfter: [
                { who: "narr", text: "긁힌 자리가 지워지고 수가 드러난다. 5." },
                { who: "dogyeong", text: "계기판은 5를 받아. 사다리 10미터, 30도의 벽 높이." },
              ],
              found: "계기판 — 수가 긁혀 있다. 이 방의 계산이 맞으면 드러난다.",
            },
            {
              id: "railing", x: 40, y: 74, label: "난간의 자국", icon: "▤",
              lines: [
                { who: "narr", text: "난간에 사다리를 세웠다 뗀 자국이 한 번 있다. 5년 전 그날, 도경이 남긴 자국이다." },
                { who: "dogyeong", text: "5년 전 그날, 여기서 사다리 끝까지 올라가 봤어. 탑 꼭대기는 손이 닿지 않았지." },
                { who: "dogyeong", text: "그날 나는 도면을 덮었어. 닿지 않으면 잰 게 아니라고 생각했어." },
                { who: "yerin", text: "각으로 재면 되는데요. 2년 전에도 제가 그렇게 말했고요." },
                { who: "dogyeong", text: "…그래. 그때 네가 맞았어. 각으로 재면 된다는 말도." },
              ],
              found: "난간의 자국 — 5년 전 그날 도경이 사다리를 세웠던 자국. 그 뒤로 사다리는 다시 세우지 않았다.",
            },
            {
              id: "dawn", x: 66, y: 18, label: "동쪽 하늘", icon: "◫",
              lines: [
                { who: "narr", text: "동쪽 하늘에 별이 아직 남아 있다. 마감 종까지 두 시간." },
                { who: "dogyeong", text: "기록 속 시각이 다섯 시가 마감 종이야. 도면에 적기 전에 서둘러." },
              ],
              found: "동쪽 하늘 — 별이 남아 있는 하늘. 마감 종까지 두 시간.",
            },
          ],
          gate: {
            clues: ["ladderMark", "plumbAngle", "gauge"],
            nudge: [
              { who: "dogyeong", text: "사다리 길이 각인, 수직추가 가리키는 각, 계기판. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "계기판 잠금", sub: "THE GAUGE LOCK", icon: "◉",
            lead: "각도기와 수직추로 각을 세운 뒤, 사다리 10m와 30°로 벽까지의 높이를 구하세요. 계기판이 열리지 않으면 높이는 기록되지 않습니다.",
            steps: [
              {
                type: "plumb",
                prompt: "각도기를 사다리의 각(30°)에 맞추고, 벽까지의 높이를 구하세요.",
                targetAngle: 30,
                question: "사다리 10m가 지면과 30°를 이룰 때, 벽까지의 높이는?",
                answer: 5, answerText: "5m",
                diagram: { hyp: "10m", base: "?", height: "?", angle: "30°" },
                traps: [{ v: 5 * Math.sqrt(3), who: "yerin", text: "높이는 빗변 × sin 30° = 10 × 1/2이에요. 5m예요." }],
                wrong: { who: "dogyeong", text: "높이는 빗변 × sin 30°. sin 30°가 얼마인지 삼각자에서 봐." },
              },
              {
                type: "length", formula: "사다리 10m · 지면과의 각 30°",
                prompt: "같은 사다리에서 벽 밑동과 사다리 발 사이의 거리는?", label: "밑변",
                answer: 5 * Math.sqrt(3), answerText: "5√3m",
                diagram: { hyp: "10m", base: "?", height: "5m", angle: "30°" },
                traps: [{ v: 5, who: "yerin", text: "밑변은 빗변 × cos 30° = 10 × √3/2예요. 높이와 바꾸지 마세요." }],
                wrong: { who: "dogyeong", text: "밑변은 빗변 × cos 30°. 높이와 짝이 달라." },
              },
              {
                type: "dial",
                prompt: "계기판 — 사다리 10m·30°에서의 벽 높이(m)",
                digits: 1, answer: 5,
                traps: [
                  { v: 8, who: "yerin", text: "8은 밑변 5√3을 어림한 값이에요. 계기판은 높이를 받아요." },
                  { v: 6, who: "dogyeong", text: "10m는 밑변이 아니라 빗변이야. tan 30°가 아니라 sin 30° = 1/2을 써야 해." },
                ],
                wrong: { who: "dogyeong", text: "사다리 길이와 각으로 높이를 만들어. 답은 0~9 사이 한 자리야." },
              },
            ],
            wrong: { who: "dogyeong", text: "높이는 빗변 × sin 30°. 10 × 1/2." },
            solveLines: [
              { who: "dogyeong", text: "5미터, 5√3미터, 그리고 계기판은 5." },
              { who: "yerin", text: "근호가 붙는 건 밑변이고, 높이는 5네요." },
              { who: "dogyeong", text: "그래. 계기판이 5를 받아." },
              { who: "narr", text: "(계기판의 긁힌 자리가 지워지고 5가 드러난다. 계기판 잠금이 풀린다.)" },
              { who: "dogyeong", text: "높이도 밑변도 맞았어. 이제 도면에 적자." },
              { who: "narr", text: "(사다리를 내려와 도면 앞에 선다. 기록 시계가 네 시 오십 분이다.)" },
              { who: "narr", text: "(도면의 빈 높이 칸 옆에 빨간 펜이 놓여 있다.)" },
            ],
            explanation: `
              <h4>빗변과 각으로 높이·밑변 구하기</h4>
              <p>사다리 10m가 지면과 30°를 이룰 때, 사다리는 <b>빗변</b>, 벽까지의 높이는 <b>높이</b>,
              벽 밑동에서 사다리 발까지의 거리는 <b>밑변</b>입니다.</p>
              <ul>
                <li>높이 = 빗변 × sin 30° = 10 × 1/2 = 5m</li>
                <li>밑변 = 빗변 × cos 30° = 10 × √3/2 = 5√3m</li>
              </ul>
              <p>계기판은 높이만 받습니다. 5√3은 밑변의 값이고, 근호가 붙는 쪽입니다.
              계기판에는 숫자 하나 5를 넣습니다.</p>
              <p class="answer-line">정답 — 5m · 5√3m · 계기판 5</p>`,
          },
          hints: [
            "각도기와 수직추로 사다리와 지면이 이루는 각을 재 봐. 30°가 나오지?",
            "빗변과 각을 알면 높이는 sin, 밑변은 cos이야.",
            "사다리 각인 10m와 수직추가 가리키는 30°로 벽 높이를 식으로 만들어 봐. 계기판은 그 답을 받을 뿐이야.",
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
          { bg: "./assets/img/ending-normal-1.jpg", caption: "20미터. 도면의 빈 칸에 적었다." },
          { bg: "./assets/img/ending-normal-2.jpg", caption: "…탑에 오르지 않고 쟀어요. 아직 종이 위의 높이예요." },
        ],
        letterTitle: "취소선이 그어진 줄",
        letter: [
          "예린은 닿을 수 없는 높이를 재다 탑에서 내려온다.",
          "그 탑은 아무도 잴 수 없는 높이에 있기 때문이다.",
          "",
          "— 찍힌 줄. 빨간 펜으로 취소선이 그어져 있다.",
        ],
        note: "기록 속 시각 04:50. 예린이 빨간 펜으로 자기 찍힌 줄에 취소선을 그었다. 취소선은 지운 것이 아니라 덮은 것이다. 고친 줄은 아직 없다. 도경이 도면의 빈 높이 칸에 20m를 적었다. 탑에는 여전히 닿지 않았고, 높이는 종이 위에 있다. 교정지 뒷면에는 유담의 활자 계산이 남아 있다.",
        outro: "기록 속 시각 04:50. 마감 종까지 십 분. 예린이 빨간 펜으로 자기 찍힌 줄에 취소선을 그었다. 취소선은 그어졌지만, 그 줄은 아직 남의 활자다. 도면의 높이 칸에는 20m가 적혔다. 교정지 뒷면의 활자 계산은 아직 읽히지 않았다. 계기판의 5가 다음 기록의 다섯 기둥을 가리킨다.",
      },
      recap: [
        { title: "삼각비", body: "sin A = 높이/빗변, cos A = 밑변/빗변, tan A = 높이/밑변." },
        { title: "변의 이름", body: "직각의 맞은편이 빗변. 각 A의 맞은편이 높이, 남은 변이 밑변." },
        { title: "특수각", body: "30°: 1/2·√3/2·√3/3 · 45°: √2/2·√2/2·1 · 60°: √3/2·1/2·√3." },
        { title: "여각", body: "A + B = 90°이면 sin A = cos B. 40°의 여각은 50°." },
        { title: "예각의 범위", body: "0° < A < 90°에서 0 < sin A < 1. 0과 1은 포함하지 않는다." },
        { title: "삼각비의 활용", body: "높이 = 거리 × tan(올려본 각) = 빗변 × sin(각)." },
      ],
    },

    /* ═══════════════════════════════ 2단계 ═══════════════════════════════ */
    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 재검토 페이지",
      shortName: "재검토 페이지",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 재검토 페이지 03:15", name: "바뀐 이름", topic: "교정지 뒷면 · 유담의 계산" },
      finale: { kicker: "TRUE · 기록 시각 04:55", name: "도면", topic: "20과 19 · 잰 값으로 탑에 닿는다" },
      rooms: [
        /* ─────────────────────────── 2-A · 바뀐 이름 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "바뀐 이름", nameEn: "THE SWAPPED NAMES",
          topic: "sin과 cos을 바꾸다", clock: "03:15", bg: "./assets/img/room-rename.jpg",
          enter: [
            { who: "narr", text: "(교정지를 뒤집는다. 마감 종까지 남은 시간이 다시 60분이 되었다. 이번엔 처음부터 다시 읽는다.)" },
            { who: "narr", text: "(모래시계가 60:00으로 돌아앉았다. 기록 속 시각은 03:15. 교정지 뒷면이 앞면이 된다.)" },
            { who: "narr", text: "(뒷면에는 유담의 활자 계산이 찍혀 있다. 맨 위에 한 줄, 그 아래 화살표가 넷.)" },
            { who: "dogyeong", text: "「잴 수 있음 = 만질 수 있음」. 그 아래 화살표가 넷이야." },
            { who: "dogyeong", text: "첫째, 「이름을 바꿔도 비는 같다」. 둘째, 「tan는 위아래를 바꿔도 같은 비다」." },
            { who: "dogyeong", text: "셋째, 「특수각은 외운 값으로 적는다」. 넷째, 「거리 12m·30°면 높이는 12√3」." },
            { who: "dogyeong", text: "…끝에 「닿지 않으면 못 잰다. 높이 칸을 비운다」." },
            { who: "yerin", text: "맨 위 한 줄이… 잴 수 있음이 만질 수 있음이에요?" },
            { who: "dogyeong", text: "그 한 줄은 마지막에 다시 읽자. 먼저 첫째 화살표부터. 이름표가 바뀐 방이야." },
            { who: "narr", text: "(돌판에 5-12-13 삼각형이 새겨져 있다. 이름표가 바뀌어 꽂혀 있다.)" },
          ],
          hotspots: [
            {
              id: "slab", x: 50, y: 42, label: "5-12-13 삼각형 판", icon: "△",
              lines: [
                { who: "narr", text: "돌판에 직각삼각형. 변에 5, 12, 13이 박혀 있다." },
                { who: "dogyeong", text: "빗변이 13. 5 : 12 : 13도 직각삼각형이야." },
                { who: "yerin", text: "5²+12²=13²이네요." },
              ],
              found: "5-12-13 삼각형 판 — 빗변 13, 높이 5, 밑변 12.",
            },
            {
              id: "swapped", x: 34, y: 56, label: "바뀐 이름표", icon: "▭",
              lines: [
                { who: "narr", text: "높이 자리에 「밑변」 이름표가, 밑변 자리에 「높이」가 꽂혀 있다." },
                { who: "yerin", text: "누가 바꿔 놨어요?" },
                { who: "dogyeong", text: "유담의 첫째 화살표야. 이름을 바꿔도 비는 같다고 썼어. 그 계산이 살아 있으면 방도 따라가." },
                { who: "yerin", text: "그래서 이름표가 바뀐 거네요." },
              ],
              found: "바뀐 이름표 — 높이와 밑변의 이름표가 서로 바뀌어 있다.",
            },
            {
              id: "redCircle", x: 72, y: 48, label: "빨간 동그라미", icon: "◯",
              lines: [
                { who: "narr", text: "여백에 빨간 동그라미. 그 안에 「sin = 12/13」이라고 찍혀 있다." },
                { who: "dogyeong", text: "sin은 높이를 빗변으로. 높이가 5니까 5/13이야." },
                { who: "yerin", text: "12/13은 cos이죠." },
              ],
              found: "빨간 동그라미 — 유담은 sin을 12/13으로 계산했다.",
            },
            {
              id: "calcLine", x: 22, y: 32, label: "유담의 계산 줄", icon: "▤",
              lines: [
                { who: "narr", text: "「이름을 바꿔도 비는 같다」. 유담의 활자. 첫째 화살표다." },
                { who: "dogyeong", text: "틀렸어. sin과 cos은 분자가 달라. 바꾸면 다른 비야." },
                { who: "yerin", text: "값이 달라지네요." },
              ],
              found: "유담의 계산 줄 — 「이름을 바꿔도 비는 같다」. 첫째 화살표가 틀렸다.",
            },
            {
              id: "correction", x: 60, y: 70, label: "교정지 첫 줄", icon: "▤",
              lines: [
                { who: "narr", text: "교정지 맨 위 줄. 「잴 수 있음 = 만질 수 있음」." },
                { who: "dogyeong", text: "이 줄은 마지막 방에서 다시 읽어. 먼저 화살표 넷을 바로잡아야 해." },
                { who: "yerin", text: "…네. 하나씩 고쳐요." },
              ],
              found: "교정지 첫 줄 — 「잴 수 있음 = 만질 수 있음」. 마지막에 다시 읽는다.",
            },
          ],
          gate: {
            clues: ["slab", "swapped", "redCircle"],
            nudge: [
              { who: "dogyeong", text: "삼각형 판, 바뀐 이름표, 빨간 동그라미. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "바뀐 이름", sub: "THE SWAPPED NAMES", icon: "▭",
            lead: "빗변 13, 높이 5, 밑변 12인 직각삼각형입니다. 이름표를 바로잡으세요. sin과 cos을 바꾼 채로 두면 유담의 계산이 그대로 남습니다.",
            steps: [
              {
                type: "trig", formula: "빗변 13 · 높이 5 · 밑변 12",
                prompt: "sin A의 값은?", label: "sin A",
                answer: 5 / 13, answerText: "5/13", diagram: { base: "12", height: "5", hyp: "13", angle: "A" },
                traps: [{ v: 12 / 13, who: "yerin", text: "sin은 높이를 빗변으로 나눠요. cos과 이름을 바꿨어요." }],
                wrong: { who: "dogyeong", text: "이름표를 봐. 높이가 어느 변인지, 빗변이 어느 변인지." },
              },
              {
                type: "trig", formula: "빗변 13 · 높이 5 · 밑변 12",
                prompt: "cos A의 값은?", label: "cos A",
                answer: 12 / 13, answerText: "12/13", diagram: { base: "12", height: "5", hyp: "13", angle: "A" },
                traps: [{ v: 5 / 13, who: "yerin", text: "cos은 밑변이에요. sin과 바꾸지 마세요." }],
                wrong: { who: "dogyeong", text: "cos은 밑변을 빗변으로 나눠. 이름표가 바뀌어 있지?" },
              },
            ],
            wrong: { who: "dogyeong", text: "이름표를 먼저 바로잡아. 어느 변이 높이지?" },
            solveLines: [
              { who: "dogyeong", text: "5/13, 12/13." },
              { who: "yerin", text: "이름표를 바꾸니까 값이 제자리로 왔어요." },
              { who: "dogyeong", text: "유담은 여기서 이름을 바꿨어. 틀린 계산의 출발점이야." },
              { who: "narr", text: "(이름표 두 장이 제자리에 꽂힌다. 돌판의 빨간 동그라미가 지워진다.)" },
              { who: "narr", text: "(작업대 쪽으로 간다. 황동 비 조정 막대가 거꾸로 달려 있다.)" },
            ],
            explanation: `
              <h4>sin과 cos을 바꾸면 다른 비</h4>
              <p>sin A는 <b>높이/빗변</b>, cos A는 <b>밑변/빗변</b>입니다. 분자가 다릅니다.</p>
              <ul>
                <li>높이 5, 밑변 12, 빗변 13 → sin A = 5/13, cos A = 12/13, tan A = 5/12</li>
              </ul>
              <p>이름표를 바꾸면 sin A = 12/13이 되어 값이 달라집니다. 유담의 「이름을 바꿔도 비는 같다」가
              이 장에서 틀린 계산의 출발점입니다.</p>
              <p class="answer-line">정답 — 5/13 · 12/13</p>`,
          },
          hints: [
            "바뀐 이름표를 다시 봐. 높이 자리에 무엇이 꽂혀 있었지?",
            "sin은 빗변 분의 높이, cos은 빗변 분의 밑변이야. 분자가 달라.",
            "빗변 13, 높이 5, 밑변 12야. sin은 5를, cos는 12를 13으로 나눠.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── 2-B · 뒤집힌 tan ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "뒤집힌 tan", nameEn: "THE FLIPPED TAN",
          topic: "tan의 위아래", clock: "03:40", bg: "./assets/img/room-tanflip.jpg",
          enter: [
            { who: "narr", text: "(작업대. 황동 비 조정 막대가 거꾸로 달려 있다. 위아래가 바뀌어 있다.)" },
            { who: "yerin", text: "조정 막대가 거꾸로예요." },
            { who: "dogyeong", text: "둘째 화살표야. 「tan는 위아래를 바꿔도 같은 비다」. 유담이 그렇게 계산했어." },
            { who: "yerin", text: "tan는 밑변 분의 높이…" },
            { who: "dogyeong", text: "그래. 위가 높이, 아래가 밑변. 뒤집으면 밑변이 위로 가." },
            { who: "yerin", text: "뒤집힌 채로 두면요?" },
            { who: "dogyeong", text: "비 조정 막대가 거꾸로 남아. 다음 계산도 뒤집혀." },
          ],
          hotspots: [
            {
              id: "lever", x: 46, y: 52, label: "뒤집힌 비 조정 막대", icon: "⚖",
              lines: [
                { who: "narr", text: "조정 막대의 두 팔이 뒤집혀 있다. 짧은 팔이 아래, 긴 팔이 위." },
                { who: "dogyeong", text: "높이 5가 아래로, 밑변 12가 위로 갔어. tan가 12/5가 된 거야." },
                { who: "yerin", text: "그럼 1보다 커지네요." },
              ],
              found: "뒤집힌 비 조정 막대 — 높이와 밑변이 뒤바뀌어 tan가 12/5가 되었다.",
            },
            {
              id: "slate", x: 26, y: 40, label: "삼각형 슬레이트", icon: "△",
              lines: [
                { who: "narr", text: "슬레이트에 5-12-13 삼각형. 각 A가 밑변과 빗변 사이에 표시되어 있다." },
                { who: "dogyeong", text: "A의 맞은편이 높이 5, 옆이 밑변 12야." },
              ],
              found: "삼각형 슬레이트 — 높이 5, 밑변 12, 빗변 13.",
            },
            {
              id: "penCircle", x: 76, y: 60, label: "빨간 동그라미", icon: "◯",
              lines: [
                { who: "narr", text: "「tan = 12/5」에 빨간 동그라미. 옆에 「위아래」라고 적혀 있다." },
                { who: "yerin", text: "위아래를 뒤집었다고 적혀 있어요." },
                { who: "dogyeong", text: "유담이 스스로 적어 둔 거야. 그래도 고치지 않았어." },
              ],
              found: "빨간 동그라미 — 「tan = 12/5」, 옆에 「위아래」.",
            },
            {
              id: "tape", x: 60, y: 74, label: "줄자 조각", icon: "◷",
              lines: [
                { who: "narr", text: "줄자 조각에 5와 12가 표시되어 있다." },
                { who: "dogyeong", text: "5는 높이, 12는 밑변. 순서를 기억해." },
              ],
              found: "줄자 조각 — 5(높이), 12(밑변).",
            },
            {
              id: "slip", x: 18, y: 68, label: "교정지 조각", icon: "▤",
              lines: [
                { who: "narr", text: "교정지 조각. 「뒤집으면 다른 비가 된다」." },
                { who: "dogyeong", text: "둘째 화살표에 그 한 줄이 빠졌어." },
              ],
              found: "교정지 조각 — 「뒤집으면 다른 비가 된다」.",
            },
          ],
          gate: {
            clues: ["lever", "slate", "penCircle"],
            nudge: [
              { who: "dogyeong", text: "뒤집힌 비 조정 막대, 삼각형 슬레이트, 빨간 동그라미. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "뒤집힌 tan", sub: "THE FLIPPED TAN", icon: "⚖",
            lead: "같은 삼각형(빗변 13, 높이 5, 밑변 12)에서 tan A를 구합니다. 위아래를 뒤집으면 비 조정 막대가 거꾸로 남습니다.",
            steps: [
              {
                type: "trig", formula: "빗변 13 · 높이 5 · 밑변 12",
                prompt: "tan A의 값은?", label: "tan A",
                answer: 5 / 12, answerText: "5/12", diagram: { base: "12", height: "5", hyp: "13", angle: "A" },
                traps: [{ v: 12 / 5, who: "yerin", text: "tan은 밑변 분의 높이예요. 위아래를 뒤집으면 다른 비가 돼요." }],
                wrong: { who: "dogyeong", text: "위가 높이, 아래가 밑변이야. 조정 막대의 두 팔을 다시 봐." },
              },
              {
                type: "trig", formula: "빗변 13 · 높이 5 · 밑변 12 · B는 A의 여각",
                prompt: "B가 A의 여각일 때, tan B의 값은?", label: "tan B",
                answer: 12 / 5, answerText: "12/5", diagram: { base: "5", height: "12", hyp: "13", angle: "B" },
                traps: [{ v: 5 / 12, who: "yerin", text: "B에서는 A의 밑변이 높이로 바뀌어요. 같은 5/12가 아니에요." }],
                wrong: { who: "dogyeong", text: "B의 맞은편이 어느 변인지 봐. A와 자리가 바뀌어." },
              },
            ],
            wrong: { who: "dogyeong", text: "tan의 위아래를 봐. 높이가 위야." },
            solveLines: [
              { who: "dogyeong", text: "5/12, 그리고 12/5." },
              { who: "yerin", text: "뒤집으면 12/5가 됐던 거네요. 여각이면 그렇게 되는군요." },
              { who: "dogyeong", text: "그래. 유담은 여기서 위아래를 바꿨어." },
              { who: "narr", text: "(비 조정 막대가 제자리로 돌아간다. 짧은 팔이 위로.)" },
              { who: "narr", text: "(옆 벽의 상아판 앞으로 간다. 특수각 표다.)" },
            ],
            explanation: `
              <h4>tan의 위아래</h4>
              <p>tan A = <b>높이 / 밑변</b>입니다. 위가 높이, 아래가 밑변입니다.</p>
              <ul>
                <li>높이 5, 밑변 12 → tan A = 5/12</li>
                <li>여각 B에서는 맞은편이 12, 옆이 5 → tan B = 12/5</li>
              </ul>
              <p>뒤집어서 12/5로 쓰면 전혀 다른 비가 됩니다. tan A가 1보다 큰지 작은지만 봐도
              뒤집혔는지 알 수 있습니다. 높이가 밑변보다 짧으면 tan A &lt; 1입니다.
              여각 B의 tan는 A의 tan를 뒤집은 값입니다(tan A × tan B = 1).</p>
              <p class="answer-line">정답 — 5/12 · 12/5</p>`,
          },
          hints: [
            "tan는 밑변 분의 높이야. 어느 변이 위로 가는지 조정 막대를 봐.",
            "여각 B는 A와 자리가 뒤바뀌어. B의 맞은편이 12, 옆이 5야.",
            "5/12를 썼다면, 그 값을 뒤집은 12/5도 손으로 계산해 봐. 유담이 놓친 자리가 거기야.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── 2-C · 특수각 표 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "특수각 표", nameEn: "THE SPECIAL ANGLE TABLE",
          topic: "30·45·60의 표", clock: "04:00", bg: "./assets/img/room-table.jpg",
          enter: [
            { who: "narr", text: "(특수각 표. 상아판에 30, 45, 60의 값이 적혀 있다. 절반이 지워져 있다.)" },
            { who: "yerin", text: "표가 지워졌어요." },
            { who: "dogyeong", text: "유담의 셋째 화살표야. 「특수각은 외운 값으로 적는다」. 표를 지운 건 누구야?" },
            { who: "yerin", text: "…제가요. 30도 줄에 √3/2을 적었다가, 무서워서 지웠어요." },
            { who: "dogyeong", text: "유담도 이 표를 외운 값으로 읽었어. 지운 자리부터 다시 채워." },
            { who: "yerin", text: "sin 30도에 √3/2이 적혀 있었어요." },
            { who: "dogyeong", text: "그게 틀린 자리야. 30도에서 긴 변은 밑변이야." },
            { who: "narr", text: "(삼각자 세 장이 판 아래에 있다. 1 : √3 : 2와 1 : 1 : √2.)" },
          ],
          hotspots: [
            {
              id: "tri30", x: 30, y: 40, label: "1 : √3 : 2 삼각형", icon: "△",
              lines: [
                { who: "narr", text: "30-60-90 삼각형. 빗변 2, 짧은 변 1, 긴 변 √3." },
                { who: "dogyeong", text: "30도 맞은편이 짧은 변 1이야. 그래서 sin 30° = 1/2." },
                { who: "yerin", text: "√3은 60도 맞은편이네요." },
              ],
              found: "1 : √3 : 2 삼각형 — 30도 맞은편이 1, 60도 맞은편이 √3.",
            },
            {
              id: "tri45", x: 52, y: 56, label: "1 : 1 : √2 삼각형", icon: "△",
              lines: [
                { who: "narr", text: "45-45-90 삼각형. 두 변이 1, 빗변이 √2." },
                { who: "dogyeong", text: "두 예각이 같아. sin 45°와 cos 45°가 같지." },
                { who: "yerin", text: "1/√2… √2/2로 고쳐 써야죠." },
              ],
              found: "1 : 1 : √2 삼각형 — sin 45° = cos 45° = √2/2.",
            },
            {
              id: "erased", x: 70, y: 34, label: "표의 지운 자국", icon: "▦",
              lines: [
                { who: "narr", text: "sin 30도 칸에 √3/2이 지워진 자국. 그 옆에 1/2이 희미하게." },
                { who: "yerin", text: "√3/2을 적었다가 지우고, 1/2을 다시 적었어요." },
                { who: "dogyeong", text: "표를 외우면 그렇게 돼. 변의 비로 다시 그려." },
              ],
              found: "표의 지운 자국 — sin 30도에 √3/2을 적었다가 지웠다.",
            },
            {
              id: "setSquares", x: 44, y: 76, label: "삼각자 세 장", icon: "△",
              lines: [
                { who: "narr", text: "30, 45, 60 삼각자. 45도 자만 손때가 묻어 있다." },
                { who: "dogyeong", text: "예린이 쓰던 자야. 45도는 높이와 거리가 같아서 자주 썼어." },
              ],
              found: "삼각자 세 장 — 45도 자에 손때. 45도는 tan가 1.",
            },
            {
              id: "redMark", x: 82, y: 50, label: "빨간 표시", icon: "◯",
              lines: [
                { who: "narr", text: "tan 60도 칸에 빨간 동그라미. 그 안에 「1」이라고 적혀 있다." },
                { who: "dogyeong", text: "tan 60°는 √3이야. 1은 45도야." },
                { who: "yerin", text: "45와 60을 바꿔 외웠네요." },
              ],
              found: "빨간 표시 — tan 60도에 1을 적었다. 1은 tan 45°.",
            },
          ],
          gate: {
            clues: ["tri30", "tri45", "erased"],
            nudge: [
              { who: "dogyeong", text: "1 : √3 : 2 삼각형, 1 : 1 : √2 삼각형, 지운 자국. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "특수각 표", sub: "THE SPECIAL ANGLE TABLE", icon: "▦",
            lead: "표를 변의 비로 다시 그립니다. 근호는 ‘√2’, ‘√3’이나 ‘루트2’, ‘루트3’으로 적어도 됩니다. 외운 값으로 채우면 30°와 60°가 다시 뒤바뀝니다.",
            steps: [
              {
                type: "trig", formula: "30° · 60° · 90° 삼각형 (1 : √3 : 2)",
                prompt: "cos 30°의 값은?", label: "cos 30°",
                answer: Math.sqrt(3) / 2, answerText: "√3/2",
                traps: [{ v: 0.5, who: "yerin", text: "30°에서 밑변은 긴 변 √3이에요. 1/2는 sin 30°예요." }],
                wrong: { who: "dogyeong", text: "cos은 밑변을 빗변으로. 30도에서 밑변이 긴 변인지 짧은 변인지 봐." },
              },
              {
                type: "trig", formula: "30° · 60° · 90° 삼각형 (1 : √3 : 2)",
                prompt: "sin 60°의 값은?", label: "sin 60°",
                answer: Math.sqrt(3) / 2, answerText: "√3/2",
                traps: [{ v: 0.5, who: "yerin", text: "60° 맞은편은 긴 변 √3이에요. 빗변이 2니까 √3/2예요." }],
                wrong: { who: "dogyeong", text: "60도 맞은편이 어느 변인지 봐. 높이를 빗변으로 나눠." },
              },
              {
                type: "trig", formula: "30° · 60° · 90° 삼각형 (1 : √3 : 2)",
                prompt: "tan 60°의 값은?", label: "tan 60°",
                answer: Math.sqrt(3), answerText: "√3",
                traps: [{ v: 1, who: "yerin", text: "1은 tan 45°예요. 60°에서는 높이 √3, 밑변 1이에요." }],
                wrong: { who: "dogyeong", text: "60도에서 높이와 밑변이 각각 어느 변인지 봐. 높이를 밑변으로 나눠." },
              },
            ],
            wrong: { who: "dogyeong", text: "표를 외우지 마. 1 : √3 : 2를 그려." },
            solveLines: [
              { who: "dogyeong", text: "√3/2, √3/2, √3." },
              { who: "yerin", text: "30과 60이 같은 값으로 만나네요. 자리만 달라요." },
              { who: "dogyeong", text: "여각이야. 표를 이제 안 외워도 돼." },
              { who: "narr", text: "(지워진 칸들이 다시 채워진다. 상아판이 가지런해진다.)" },
              { who: "narr", text: "(상아판이 돌아가고, 바깥 마당으로 내려가는 문이 열린다.)" },
            ],
            explanation: `
              <h4>특수각의 삼각비 표</h4>
              <p>30·60·90 삼각형의 변의 비는 1 : √3 : 2입니다. 45·45·90 삼각형은 1 : 1 : √2입니다.</p>
              <ul>
                <li>cos 30° = √3/2, sin 60° = √3/2</li>
                <li>tan 60° = √3, tan 45° = 1</li>
              </ul>
              <p>sin 30°에 √3/2을 적는 실수는 30도에서 긴 변이 어디인지 바꿔 본 것입니다.
              30도 맞은편은 짧은 변 1, 60도 맞은편은 긴 변 √3입니다.</p>
              <p class="answer-line">정답 — √3/2 · √3/2 · √3</p>`,
          },
          hints: [
            "표의 지운 자국을 봐. sin 30도 칸에 √3/2을 적었다가 지웠어.",
            "30·60·90 삼각형은 1 : √3 : 2야. 30도 맞은편이 1, 60도 맞은편이 √3.",
            "cos 30°는 밑변 √3을 빗변 2로 나눠. sin 60°도 같은 값이야.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── 2-D · 변형 방 · 측량 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "변형 방 · 측량", nameEn: "THE VARIED SURVEY",
          topic: "거리 12m · 45°와 30°", clock: "04:25", bg: "./assets/img/room-tripod.jpg",
          enter: [
            { who: "narr", text: "(마당. 삼각대 각도기가 탑을 향한다. 바닥에 12미터 줄자가 펼쳐져 있다.)" },
            { who: "yerin", text: "또 재요?" },
            { who: "dogyeong", text: "넷째 화살표야. 「거리 12m·30°면 높이는 12√3」. 유담이 그렇게 적었어." },
            { who: "dogyeong", text: "이번엔 12미터야. 같은 도구, 다른 수로도 답이 맞아야 해." },
            { who: "yerin", text: "12미터요." },
            { who: "dogyeong", text: "45도와 30도는 답이 달라져. 식을 세워." },
            { who: "yerin", text: "30도는 tan가 1/√3이니까… 12를 √3으로 나누는 거네요." },
            { who: "dogyeong", text: "분모의 근호를 지워. 답은 4√3이야." },
            { who: "yerin", text: "식을 틀리면요?" },
            { who: "dogyeong", text: "높이가 √3배로 부풀어. 도면은 틀린 채로 성문에 붙어." },
          ],
          hotspots: [
            {
              id: "tape12", x: 30, y: 72, label: "12m 줄자", icon: "◷",
              lines: [
                { who: "narr", text: "줄자가 12미터에서 끊겨 있다. 탑 밑동까지의 거리." },
                { who: "dogyeong", text: "거리 12미터. 이번엔 이 수로 시작해." },
              ],
              found: "12m 줄자 — 탑까지의 거리 12m.",
            },
            {
              id: "angle45", x: 48, y: 46, label: "45° 표시", icon: "◠",
              lines: [
                { who: "narr", text: "각도기 눈금이 45도에 걸려 있다." },
                { who: "dogyeong", text: "기록 속 해가 45도에 멈춘 마당이야. 눈금만 다시 읽으면 돼." },
                { who: "dogyeong", text: "45도면 tan가 1. 높이와 거리가 같아." },
              ],
              found: "45° 표시 — 높이 = 거리 × tan 45°. 거리와 높이가 같아진다.",
            },
            {
              id: "angle30", x: 66, y: 52, label: "30° 표시", icon: "◠",
              lines: [
                { who: "narr", text: "각도기를 30도로 내린 자리에 눈금이 남아 있다." },
                { who: "yerin", text: "12 × tan 30°… 12/√3이네요." },
                { who: "dogyeong", text: "분모에 근호를 두지 마. 유리화해서 적어." },
              ],
              found: "30° 표시 — 높이 = 12 × tan 30°. 분모의 근호를 지운다.",
            },
            {
              id: "tripod", x: 76, y: 66, label: "삼각대 각도기", icon: "◍",
              lines: [
                { who: "narr", text: "삼각대 위의 각도기. 수직추가 흔들리지 않게 멈춰 있다." },
                { who: "dogyeong", text: "각을 세우는 데 이만한 게 없어." },
              ],
              found: "삼각대 각도기 — 올려본 각을 잰다.",
            },
            {
              id: "chalk", x: 16, y: 50, label: "분필 계산", icon: "✎",
              lines: [
                { who: "narr", text: "바닥에 「12 × 1」과 「12 ÷ √3」이 나란히 적혀 있다." },
                { who: "dogyeong", text: "45도와 30도. 같은 12라도 높이가 달라." },
              ],
              found: "분필 계산 — 12 × tan 45°와 12 × tan 30°. 같은 12라도 높이가 달라.",
            },
          ],
          gate: {
            clues: ["tape12", "angle45", "angle30"],
            nudge: [
              { who: "dogyeong", text: "12m 줄자, 45° 표시, 30° 표시. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "변형 측량", sub: "THE VARIED SURVEY", icon: "◭",
            lead: "거리 12m에서 올려본 각을 바꿔 봅니다. 각도기는 5° 눈금입니다. tan 값을 잘못 쓰면 높이가 √3배로 부풀어 도면이 틀립니다.",
            steps: [
              {
                type: "plumb",
                prompt: "각도기를 45°에 맞추고, 거리 12m에서의 높이를 구하세요.",
                targetAngle: 45,
                question: "거리 12m에서 올려본 각이 45°일 때, 높이는?",
                answer: 12, answerText: "12m",
                diagram: { base: "12m", height: "?", angle: "45°" },
                traps: [{ v: 12 * Math.sqrt(3), who: "yerin", text: "tan 45° = 1이에요. √3을 곱하지 마세요." }],
                wrong: { who: "dogyeong", text: "45도는 높이와 거리가 같아지는 각이야. tan 45°를 확인해." },
              },
              {
                type: "length", formula: "거리 12m · 올려본 각 30°",
                prompt: "거리 12m에서 올려본 각이 30°일 때, 높이는?", label: "높이",
                answer: 4 * Math.sqrt(3), answerText: "4√3m",
                diagram: { base: "12m", height: "?", angle: "30°" },
                traps: [{ v: 12, who: "yerin", text: "30°에서는 tan 30° = 1/√3이에요. 12를 그대로 쓰지 마세요." }],
                wrong: { who: "dogyeong", text: "12 × tan 30°. 분모의 근호를 지워 봐." },
              },
            ],
            wrong: { who: "dogyeong", text: "높이 = 거리 × tan(올려본 각). 각에 맞는 tan를 써." },
            solveLines: [
              { who: "dogyeong", text: "12미터, 그리고 4√3미터." },
              { who: "yerin", text: "같은 거리인데 각이 낮아지니까 높이가 줄어요." },
              { who: "dogyeong", text: "당연해. 각이 낮을수록 같은 거리에서 높이가 낮아져." },
              { who: "narr", text: "(각도기가 두 번 돌아간다. 45, 그리고 30.)" },
              { who: "narr", text: "(삼각대를 접고 도면 앞으로 돌아간다.)" },
            ],
            explanation: `
              <h4>거리와 각으로 높이 구하기</h4>
              <p>거리와 올려본 각을 알면 높이 = 거리 × tan(각)입니다.</p>
              <ul>
                <li>12 × tan 45° = 12 × 1 = 12m</li>
                <li>12 × tan 30° = 12 × 1/√3 = 12/√3 = 4√3m</li>
              </ul>
              <p>12/√3의 분모를 유리화하면 12√3/3 = 4√3입니다. 12√3과 헷갈리지 마세요.</p>
              <p class="answer-line">정답 — 12m · 4√3m</p>`,
          },
          hints: [
            "12m 줄자와 각도기 눈금을 봐. 각이 낮아지면 높이가 어떻게 되는지.",
            "높이 = 거리 × tan(각). 45°는 tan가 1, 30°는 1/√3이야.",
            "12 × 1/√3의 분모를 유리화해 봐. 12√3/3이야.",
          ],
          next: "s2r5",
        },

        /* ─────────────────────────── 2-E · 도면 ─────────────────────────── */
        {
          id: "s2r5", no: "05", name: "도면", nameEn: "THE BLUEPRINT",
          topic: "20과 19 · 진엔딩", clock: "04:45", bg: "./assets/img/room-blueprint.jpg",
          enter: [
            { who: "narr", text: "(도면. 높이 칸에 20m가 적혀 있고, 그 아래 여백이 비어 있다. 예린의 연필이 놓여 있다.)" },
            { who: "dogyeong", text: "유담의 화살표 넷이 다 틀렸어. 이제 맨 위 한 줄만 남았어." },
            { who: "yerin", text: "「잴 수 있음 = 만질 수 있음」…" },
            { who: "dogyeong", text: "잰다는 건 손으로 만지는 일일까?" },
            { who: "yerin", text: "…아니요. 탑에 오르지 않고 쟀어요." },
            { who: "dogyeong", text: "그래. 잴 수 있는 건 비를 옮길 수 있는 것이야. 손으로 만지는 게 아니야." },
            { who: "dogyeong", text: "…그 첫 줄은 유담만의 것이 아니었어. 나도 5년 전엔 그렇게 생각했어." },
            { who: "yerin", text: "선생님도요?" },
            { who: "dogyeong", text: "닿지 않으면 잰 게 아니라고. 그래서 도면을 덮었지." },
            { who: "yerin", text: "높이 칸… 제 눈에는 19로 보여요." },
            { who: "dogyeong", text: "내 계산은 20이야." },
            { who: "yerin", text: "하나는 틀린 거죠." },
            { who: "dogyeong", text: "아니. 계산과 눈은 다른 도구야. 둘 다 적어." },
            { who: "narr", text: "(기록 속 시각 네 시 사십오 분. 기록 시계가 다섯 시를 향한다.)" },
            { who: "yerin", text: "여백을 못 채우면요?" },
            { who: "dogyeong", text: "취소선만 그은 채로 이 줄은 성문에 붙어." },
          ],
          hotspots: [
            {
              id: "blankHeight", x: 46, y: 40, label: "도면의 여백", icon: "▢",
              lines: [
                { who: "narr", text: "높이 칸에 20m가 적혀 있다. 그 아래가 비어 있다." },
                { who: "dogyeong", text: "여기에 새 줄이 들어가. 찍힌 줄에 이름이 있는 사람 손으로." },
              ],
              found: "도면의 여백 — 높이 20m 아래, 아직 아무것도 쓰이지 않은 자리.",
            },
            {
              id: "pencil19", x: 68, y: 54, label: "예린의 연필 19", icon: "✎",
              lines: [
                { who: "narr", text: "높이 칸 옆에 연필로 19. 예린의 글씨다." },
                { who: "yerin", text: "눈으로 잰 값이에요. 틀렸겠죠." },
                { who: "dogyeong", text: "틀린 게 아니야. 다른 도구의 값이야." },
              ],
              found: "예린의 연필 19 — 눈으로 잰 값. 다른 도구의 값.",
            },
            {
              id: "redPen", x: 30, y: 66, label: "빨간 펜", icon: "✎",
              lines: [
                { who: "narr", text: "빨간 펜이 도면 위에 놓여 있다. 도경이 들고 있지 않다." },
                { who: "dogyeong", text: "줄을 쓰는 건 그 사람 손이야. 대신 쓰면 힘이 없어." },
              ],
              found: "빨간 펜 — 줄을 쓰는 것은 그 사람 손.",
            },
            {
              id: "towerDrawing", x: 58, y: 30, label: "탑 도면", icon: "▤",
              lines: [
                { who: "narr", text: "탑 도면. 밑변 20미터, 올려본 각 45도가 적혀 있다." },
                { who: "dogyeong", text: "20 × tan 45°. tan 45°는 1이야." },
              ],
              found: "탑 도면 — 거리 20m, 올려본 각 45°.",
            },
            {
              id: "clock", x: 82, y: 20, label: "기록 시계", icon: "◷",
              lines: [
                { who: "narr", text: "기록 시계가 다섯 시를 향한다. 마감 종까지 십오 분." },
                { who: "dogyeong", text: "넘기기 전에 써야 해." },
              ],
              found: "기록 시계 — 다섯 시를 향한다. 마감 종까지 십오 분.",
            },
          ],
          gate: {
            clues: ["blankHeight", "pencil19", "redPen"],
            nudge: [
              { who: "dogyeong", text: "도면의 여백, 예린의 연필 19, 빨간 펜. 셋부터 보자." },
              { who: "narr", text: "(아직 안 본 곳이 남아 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "도면의 높이", sub: "THE HEIGHT", icon: "▤",
            lead: "제5탑의 높이를 다시 검산하고, 도면에 무엇을 남길지 정합니다. 거리 20m, 올려본 각 45°. 여백이 비면 이 줄은 성문에 붙습니다.",
            steps: [
              {
                type: "length", formula: "거리 20m · 올려본 각 45°",
                prompt: "20m 떨어진 곳에서 탑 꼭대기를 올려본 각이 45°일 때, 탑의 높이는?",
                label: "탑의 높이",
                answer: 20, answerText: "20m",
                diagram: { base: "20m", height: "?", angle: "45°" },
                traps: [{ v: 20 * Math.sqrt(3), who: "yerin", text: "tan 45° = 1이에요. 높이와 거리가 같아지는 각이에요." }],
                wrong: { who: "dogyeong", text: "높이 = 거리 × tan(올려본 각). tan 45°가 얼마인지 봐." },
              },
              {
                type: "choice",
                formula: "도경 20m · 예린 19m",
                prompt: "도면의 높이 칸과 여백에 무엇을 남기나?",
                options: [
                  { text: "20m와 19m를 물결표로 이어 적는다", ok: true },
                  { text: "계산값 20m만 적는다", who: "yerin", feedback: "제 눈으로 잰 19도 남겨 주세요. 틀린 값이 아니라 다른 도구의 값이에요." },
                  { text: "눈어림값 19m만 적는다", who: "dogyeong", feedback: "계산값이 있어. 각 하나와 거리 하나로 나온 20을 빼면 안 돼." },
                  { text: "여백을 비워 둔다", who: "dogyeong", feedback: "여백이 비면 고친 줄이 없어. 오늘은 채워." },
                ],
              },
            ],
            wrong: { who: "dogyeong", text: "거리와 각만 있으면 높이가 나와. tan 45°를 써." },
            solveLines: [
              { who: "dogyeong", text: "20미터. 탑에 닿지 않고 나온 값이야." },
              { who: "yerin", text: "제 눈은 19예요. 1미터 작아요." },
              { who: "dogyeong", text: "틀린 게 아니야. 계산과 눈은 다른 도구야. 둘 다 적자." },
              { who: "narr", text: "(도경이 20 옆에 물결표를 긋는다. 예린이 빨간 펜을 들어 19를 그 옆에 적는다.)" },
              { who: "yerin", text: "찍힌 줄에 제 이름이 있어요. 제가 고칠게요." },
              { who: "narr", text: "(예린이 여백에 빨간 펜으로 첫 줄을 쓰고, 둘째 줄을 이어 쓴다. 획이 남는다.)" },
              { who: "yerin", text: "닿을 수 없는 높이도 잽니다. 각 하나와 거리 하나면 돼요." },
              { who: "dogyeong", text: "…그래. 탑에 오르지 않고, 잰 값으로 탑에 닿았어." },
            ],
            explanation: `
              <h4>닿지 않아도 잰다</h4>
              <p>거리 20m와 올려본 각 45°만으로 탑의 높이를 구합니다.</p>
              <p>높이 = 거리 × tan 45° = 20 × 1 = 20m</p>
              <p>탑에 닿지 않았지만 높이는 나왔습니다. 각 하나와 거리 하나면 됩니다.
              예린의 눈어림값 19m는 틀린 값이 아니라 다른 도구의 값입니다.
              그래서 도면에는 20m와 19m를 물결표로 이어 적습니다. 계산과 눈은 서로를 검산합니다.</p>
              <p class="answer-line">정답 — 20m · 20m와 19m를 함께</p>`,
          },
          hints: [
            "거리와 올려본 각이 도면에 적혀 있어. 높이는 거리에 tan 45°를 곱해서 나와.",
            "tan 45°는 1이야. 20에 1을 곱하면 그대로 20이지.",
            "예린의 19를 지우지 마. 계산값과 눈어림값은 서로를 검산하는 다른 도구야.",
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
          { bg: "./assets/img/ending-true-1.jpg", caption: "20m와 19예요. 하나로 합치지 않아요." },
          { bg: "./assets/img/ending-true-2.jpg", caption: "둘 다 남겨. 계산과 눈은 다른 도구야." },
          { bg: "./assets/img/ending-true-3.jpg", caption: "닿을 수 없는 높이도 잰다. 각 하나와 거리 하나면 된다." },
        ],
        letterTitle: "고친 줄",
        letter: [
          "닿을 수 없는 높이도 잰다.",
          "각 하나와 거리 하나면 된다.",
          "",
          "— 5장, 도면 (빨간 펜) · 쓴 사람 예린",
        ],
        noteKicker: "이면 · 계산의 오류",
        note: "유담의 계산에서 틀린 맨 위 한 줄은 「잴 수 있음 = 만질 수 있음」이었다. 잴 수 있는 것은 손으로 만지는 것이 아니라, 비를 옮길 수 있는 것이다. 닿지 않아도 잰다. 재다 탑에서 내려온 것이 아니라, 잰 값으로 탑에 닿았다. 도경은 계산값 20m를, 예린은 눈어림값 19m를 같은 칸 옆에 적는다. 두 값은 하나로 합치지 않는다. 예린은 오늘 탑에 오르지 않았다. 빨간 펜으로 자기 줄을 고쳐 쓴 것은 예린이다. 2년 전 스승 박정식의 0.5도 자를 부순 자리에서, 예린이 잡은 끝을 도경이 잡아 새 자를 그었다. 그 새 자로 두 사람은 5년 전 도면의 빈 칸을 오늘 채웠다.",
        outro: "기록 속 시각 04:55. 마감 종까지 다섯 분. 인쇄기는 마지막 면을 물지 않았다. 도면의 높이 칸에는 20m와 19m가 물결표로 이어져 있다. 예린이 빨간 펜으로 고친 줄을 쓰자, 찍힌 줄의 취소선 위에 새 줄이 붙었다. 닿을 수 없는 높이도 잰다. 각 하나와 거리 하나면 된다. 책등에는 아홉 번째 장 대신 6장의 제목이 찍힌다 — 「중심을 잃은 도시」. 계기판의 5가 둥근 광장의 다섯 기둥을 가리킨다. 바깥 제책실에서 여름이 고친 줄을 거꾸로 읽는다. 「닿을 수 없는 높이도 잰다.」",
      },
      recap: [
        { title: "sin·cos 바꿈", body: "sin은 높이/빗변, cos은 밑변/빗변. 이름을 바꾸면 값이 달라진다." },
        { title: "tan 뒤집기", body: "tan는 높이/밑변. 뒤집으면 1/tan가 되어 다른 비가 된다." },
        { title: "특수각", body: "cos 30° = sin 60° = √3/2, tan 60° = √3, tan 45° = 1." },
        { title: "거리와 각", body: "높이 = 거리 × tan(올려본 각). 12 × tan 45° = 12, 12 × tan 30° = 4√3." },
        { title: "닿지 않는 높이", body: "닿지 않아도 잰다. 각 하나와 거리 하나면 높이가 나온다." },
        { title: "고친 줄", body: "닿을 수 없는 높이도 잰다. 각 하나와 거리 하나면 된다." },
      ],
    },
  },
};
