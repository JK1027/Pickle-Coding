/* ==========================================================================
   마법 아카데미 · 시간 미궁 · EP17 — 제곱근의 관문 (제곱근과 실수)
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   2027-01-02 리부트 v2 정본: docs/reboot-v2-world.md · 시칸 17 「제곱근의 관문」 (제곱 정원)
   · 중3 시즌 3 『부러진 바늘의 진실』 개막 — 3학년(만 15세) 다온·해든·별하 + 마루 교수·묵 할아버지·베일
   · 낮 정규 실습 수업 시간 (구체 시각·날짜 없음, 대종의 바늘은 부러져 있음, 시간 이동 없음)
   · 겉봉인 다섯 고리(1단계) → 일반 엔딩 / 속봉인 함정 각인 다섯 겹(2단계, 12년 전 베일이 걸린 자리) → 진엔딩
   · 3인 규칙: 눈(해든·읽기/검산) → 손(다온·재기/각인) → 입(별하·이름 부르기)
   · 수학 퍼즐 · 정답(K) · 함정 조건 · 기믹 수치 · 방/핫스팟 ID · SAVE_KEY · 2단계 암호는 보존
   시그니처 기믹: 근호 덮개 돌(roof) · 접는 자(fold) · 숫자 입력(fields) · ±(pm) · 관문 다이얼(dial) · 마지막 각인(line)
   ========================================================================== */

const _ENC = {
  pass: "UzMtQ0gxLTY=",   /* 2단계 암호 */
  a7: "Nw==",             /* 7 */
  a05: "MC41",            /* 0.5 */
  a4: "NA==",             /* 4 */
  apm5: "wrE1",           /* ±5 */
  a5: "NQ==",             /* 5 */
  a3: "Mw==",             /* 3 */
  a3s2: "M+KImjI=",       /* 3√2 */
  a6s2: "NuKImjI=",       /* 6√2 */
  a5s3: "NeKImjM=",       /* 5√3 */
  a2s2: "MuKImjI=",       /* 2√2 */
  a6: "Ng==",             /* 6 */
  a2: "Mg==",             /* 2 */
  ar3: "4oiaMy8z",        /* √3/3 */
  a7s2: "N+KImjI=",       /* 7√2 */
  a4s2: "NOKImjI=",       /* 4√2 */
  ar2: "4oiaMg=="         /* √2 */
};
const K = {};
Object.keys(_ENC).forEach((k) => {
  try { K[k] = decodeURIComponent(escape(atob(_ENC[k]))); }
  catch (e) { K[k] = ""; }
});

const GAME = {
  meta: {
    title: "마법 아카데미 · 시간 미궁",
    titleEn: "ARCANA ACADEMY · THE HOUR MAZE",
    episode: "EP17",
    subtitle: "중학교 3학년 수학 · 1단원",
    unit: "제곱근과 실수",
    tagline: "시계탑 심층 가장 아래, 얼어붙은 제곱 정원. 넓이 2인 얼음 마법진의 한 변 √2를 재어 제곱근의 관문을 열면 열일곱 번째 톱니가 돌아간다.",
    version: "6.0",
    password: K.pass,
    endingVideo: false,
    series: "마법 아카데미 · 시간 미궁 · 시즌 3 『부러진 바늘의 진실』",
    saveKey: "ninthChapter.ep01.v1",
    hero: "soyul",
    heroName: "다온",
    playerRole: "3학년 견습생"
  },
  characters: {
    soyul: {
      name: "다온",
      role: "3학년 견습생 · 손(재기·각인)",
      img: "./assets/characters/chaewon.jpg",
      bust: "./assets/characters/chaewon-bust.png",
      bustScale: 0.98
    },
    hangyeol: {
      name: "해든",
      role: "3학년 견습생 · 눈(읽기·검산)",
      img: "../../g2/unit2/assets/characters/hangyeol.jpg",
      bust: "../../g2/unit2/assets/characters/hangyeol-bust.png",
      bustScale: 1
    },
    harin: {
      name: "별하",
      role: "3학년 견습생 · 입(이름 부르기)",
      img: "../unit7/assets/characters/harin.jpg",
      bust: "../unit7/assets/characters/harin-bust.png",
      bustScale: 1
    },
    maru: {
      name: "마루 교수",
      role: "담임 · 룬 문법과 실기",
      img: "",
      bust: "",
      noStand: true
    },
    muk: {
      name: "묵 할아버지",
      role: "시계탑 지기",
      img: "",
      bust: "",
      noStand: true
    },
    veil: {
      name: "베일",
      role: "가면의 선배 · 12년 전 최우수 졸업생",
      img: "",
      bust: "",
      noStand: true
    }
  },
  intro: {
    beats: [
      {
        kicker: "아르카나 아카데미 · 시계탑 심층 입구",
        line: "낮 정규 실습 시간. 지난 시칸 16 「운명의 주사위」에서 열여섯 번째 톱니가 제자리에 들었다. 오늘은 심층 첫 실습, 열일곱 번째다."
      },
      {
        kicker: "시칸 17 · 제곱 정원",
        line: "12년 전 대정지로 그날의 빛과 사물만 얼어붙은 정원. 모든 화단이 정사각형이고, 그 한 변이 제곱근이다. 가운데 제곱근의 관문의 틈이 √2만큼 벌어져 있다."
      },
      {
        kicker: "담임 마루 교수",
        line: "3학년 첫 실습이다. 겉봉인 다섯 고리를 풀면 속봉인이 드러난다. 12년 전 이 정원에서 대종의 바늘이 부러졌고, 그날의 진실은 아직 얼음 아래 있다."
      },
      {
        kicker: "3인 1조 · 눈 → 손 → 입",
        line: "해든이 읽고, 다온이 재고, 별하가 이름을 부른다. 셋이 함께 재야 관문의 틈이 열린다."
      },
      {
        kicker: "이음새의 흔적",
        line: "문틈의 균열은 깔끔한 분수로 떨어지지 않는다. 한 변이 1인 정사각형의 대각선만큼, 재어도 끝이 안 보인다."
      }
    ]
  },
  stages: {
    "1": {
      key: 1,
      label: "STAGE 1",
      name: "1단계 · 겉봉인 다섯 고리",
      shortName: "겉봉인 다섯 고리",
      tagline: "겉봉인 다섯 고리 → 일반 엔딩",
      start: {
        kicker: "STAGE 1 · 겉봉인 다섯 고리",
        name: "제곱 정원 어귀",
        topic: "정원의 규칙 · 제곱과 뿌리"
      },
      finale: {
        kicker: "FINALE · 겉봉인 다섯 고리",
        name: "제곱근의 관문",
        topic: "√72의 계수 · 관문 다이얼"
      },
      rooms: [
        {
          id: "s1r0",
          no: "00",
          name: "제곱 정원 어귀",
          nameEn: "THE SQUARE GARDEN GATE",
          topic: "정원의 규칙 · 제곱과 뿌리",
          clock: "정원 어귀",
          bg: "./assets/img/room-entry.jpg",
          open: true,
          enter: [
            {
              who: "narr",
              text: "(시계탑 심층, 가장 아래 계단 끝. 얼어붙은 정원의 철문이 세 사람 앞에 서 있다.)"
            },
            {
              who: "narr",
              text: "(낮 정규 실습 시간. 3학년이 된 세 사람이 처음으로 심층에 내려왔다.)"
            },
            {
              who: "maru",
              text: "3학년 첫 실습이다. 오늘 무대는 심층 시칸 17, 제곱 정원이지."
            },
            {
              who: "maru",
              text: "지난 실습에서 톱니 열여섯 개가 제자리를 찾았다. 오늘 열일곱 번째를 돌린다."
            },
            {
              who: "maru",
              text: "이 정원의 모든 화단은 정사각형이다. 넓이에서 한 변을 꺼내는 일, 그게 제곱근이다."
            },
            {
              who: "maru",
              text: "정원 한가운데 제곱근의 관문이 있다. 그 틈은 한 변이 1인 정사각형의 대각선만큼 벌어져 있다."
            },
            {
              who: "maru",
              text: "12년 전 대정지 때, 이 정원도 문을 열지 못한 채 얼어붙었다."
            },
            {
              who: "maru",
              text: "겉봉인은 다섯 고리. 관문에 이르는 다섯 자리, 한 자리에 고리 하나다."
            },
            {
              who: "maru",
              text: "겉봉인 다섯 고리를 풀면 속봉인이 드러난다. 초대 교장이 심어 둔 함정 각인이다."
            },
            {
              who: "maru",
              text: "3인 1조. 해든, 눈. 다온, 손. 별하, 입."
            },
            {
              who: "maru",
              text: "눈이 먼저 읽고, 손이 재고, 입이 이름을 부른다. 순서를 지켜라."
            },
            {
              who: "maru",
              text: "오늘 열일곱 번째 톱니가 돌면 심층의 첫 문이 열린다. 다음 교시 종이 울리기 전에 돌아온다."
            },
            {
              who: "soyul",
              text: "에이, 3학년 첫 실습이니까 반드시 열자! …해든아, 먼저 읽어 줘."
            },
            {
              who: "hangyeol",
              text: "…잠깐. 어귀 규칙판에 세 줄이 새겨져 있다. 다 읽어 보자."
            },
            {
              who: "harin",
              text: "정원이라니. 어림잡아도 뿌리는 반은 맞힐 것 같은데?"
            },
            {
              who: "hangyeol",
              text: "…수학의 뿌리는 반으로 맞히는 게 아니다. 규칙판부터."
            },
            {
              who: "muk",
              text: "얼음은 시간이 지나야 녹는 게 아니라, 맞는 수가 쓰일 때까지 기다리는 거란다."
            },
            {
              who: "muk",
              text: "12년 전에도 이 정원은 문 하나를 열지 못해 얼어붙었지. 그날 대종의 바늘이 부러졌고."
            },
            {
              who: "hangyeol",
              text: "…부러진 바늘. 그게 12년 전 대정지의 시작인가요?"
            },
            {
              who: "muk",
              text: "아직은 얼음 아래 이야기란다. 관문을 열면 조금씩 보일 거야."
            },
            {
              who: "narr",
              text: "(묵 할아버지가 어귀 기둥에 기대어 손을 흔들었다. 철문 안쪽에서 푸른 냉기가 흘러나온다.)"
            },
            {
              who: "narr",
              text: "(어귀 벽에 규칙판이 걸려 있고, 문턱에는 분필 그림이, 옆에는 씨앗 자루가 놓여 있다.)"
            }
          ],
          hotspots: [
            {
              id: "order",
              x: 62,
              y: 34,
              label: "정원 규칙판",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "돌벽에 박힌 규칙판. 룬끝으로 새긴 세 줄이 반들반들하다."
                },
                {
                  who: "hangyeol",
                  text: "첫째 줄. 「뿌리를 내리지 못한 씨앗은 정원에 오르지 못한다.」"
                },
                {
                  who: "soyul",
                  text: "뿌리? 여기서 뿌리가 뭔데. 풀뿌리?"
                },
                {
                  who: "hangyeol",
                  text: "정사각형 화단의 뿌리다. 넓이에서 꺼낸 한 변. 그게 제곱근이고."
                },
                {
                  who: "hangyeol",
                  text: "둘째 줄. 「정원의 빈터에는 수직선 위의 수를 적는다.」"
                },
                {
                  who: "hangyeol",
                  text: "셋째 줄. 「한 변이 1인 화단의 대각선이 닿는 자리도 수직선 위의 수다.」"
                },
                {
                  who: "soyul",
                  text: "한 변이 1인 화단의 대각선? 어귀 문턱 그림에도 있던 그 대각선 말이야?"
                },
                {
                  who: "harin",
                  text: "뿌리를 못 내리면 못 오른다니. 그럼 그 씨앗은 영영 굶는 거야?"
                },
                {
                  who: "hangyeol",
                  text: "뿌리가 없는 게 아니라, 끝이 안 보일 뿐이다. 관문에서 확인하자."
                }
              ],
              found: "정원 규칙판 — 뿌리 없는 씨앗은 못 오른다 · 빈터에는 수직선 위의 수를 적는다."
            },
            {
              id: "doodle",
              x: 33,
              y: 62,
              label: "문턱의 분필 그림",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "문턱에 분필 자국이 있다. 한 변이 1인 네모와 그 대각선. 글씨가 작다."
                },
                {
                  who: "narr",
                  text: "옆에 「9의 제곱근은 3? −3?」이라고 두 번 써 놓았다."
                },
                {
                  who: "soyul",
                  text: "이거… 누가 그린 거야? 12년 전 견습생?"
                },
                {
                  who: "hangyeol",
                  text: "글씨가 작다. 우리 손보다 한 뼘 작아. 12년 전에도 3학년이 여기 왔었다."
                },
                {
                  who: "harin",
                  text: "9의 제곱근은 3 아니야? …어, −3도 있네."
                },
                {
                  who: "hangyeol",
                  text: "둘 다 맞다. 제곱해서 9가 되는 수는 3하고 −3, 두 개다."
                },
                {
                  who: "soyul",
                  text: "두 개면 뭐라고 적어?"
                },
                {
                  who: "hangyeol",
                  text: "둘 다 적어. ±로 묶어서. 9는 하나인데 제곱근은 둘이니까."
                },
                {
                  who: "hangyeol",
                  text: "그리고 이 대각선. 접는 자로 옮기면 수직선에 자리가 나온다."
                }
              ],
              found: "문턱의 분필 그림 — 9의 제곱근은 3과 −3. 한 변이 1인 네모와 그 대각선."
            },
            {
              id: "bundle",
              x: 16,
              y: 74,
              label: "씨앗 자루",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "어귀 구석에 삼베 자루 하나. 봉지 네 개와, 오래 굳은 씨앗 하나가 들어 있다."
                },
                {
                  who: "soyul",
                  text: "봉지마다 숫자가 적혀 있어. 49, 0.25, 16, 25… 이게 뭐야?"
                },
                {
                  who: "harin",
                  text: "화단 넓이겠네. 한 변이 뿌리래. 그럼 다음 자리 화단이 이 넷이야?"
                },
                {
                  who: "narr",
                  text: "맨 아래 굳은 씨앗 봉지에는 「2」라고 적혀 있다. 12년 전에 심다 말았나 보다."
                },
                {
                  who: "hangyeol",
                  text: "…2. 이 씨앗만 싹이 안 텄다. 봉지에 손때가 오래 묵었다."
                },
                {
                  who: "soyul",
                  text: "넓이가 2인 화단? 한 변이 얼마인데?"
                },
                {
                  who: "hangyeol",
                  text: "지금은 모르겠다. 관문에서 마주치게 될 것 같고."
                },
                {
                  who: "narr",
                  text: "자루 주머니에 작은 놋쇠 패가 있다. 「한 변이 뿌리다.」"
                },
                {
                  who: "hangyeol",
                  text: "한 변이 뿌리다. 넓이를 내려면 한 변을 두 번 곱해야 한다."
                }
              ],
              found: "씨앗 자루 — 봉지 넷 49·0.25·16·25, 그리고 굳은 씨앗 '2'."
            },
            {
              id: "shelf",
              x: 82,
              y: 58,
              label: "정원 도구 선반",
              icon: "◈",
              lines: [
                {
                  who: "narr",
                  text: "문 안쪽 선반. 오늘 쓸 도구 네 개가 가지런히 놓여 있다."
                },
                {
                  who: "soyul",
                  text: "접는 자, 돋보기, 분필, 룬붓. 이 넷이야?"
                },
                {
                  who: "hangyeol",
                  text: "접는 자는 대각선을 옮길 때, 돋보기는 작은 글씨를 읽을 때 쓰겠다."
                },
                {
                  who: "soyul",
                  text: "지우개는 없어?"
                },
                {
                  who: "hangyeol",
                  text: "없다. 틀린 룬은 지우는 게 아니라 덧새겨 고친다. 획이 남는다."
                },
                {
                  who: "harin",
                  text: "지우면 어쩌려고 그래. 덧쓴 글씨가 더 멋있지."
                }
              ],
              found: "정원 도구 선반 — 접는 자 · 돋보기 · 분필 · 룬붓. 지우개는 없다."
            }
          ],
          gate: {
            clues: [
              "order",
              "doodle",
              "bundle"
            ],
            nudge: [
              {
                who: "soyul",
                text: "규칙판, 문턱의 그림, 씨앗 자루. 셋부터 보자."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          hints: [
            "규칙판 세 줄부터 읽어요. 정원에서 무엇을 적고, 무엇이 수직선 위에 있는지 적혀 있어요.",
            "문턱의 분필 그림을 봐요. 9의 제곱근이 몇 개인지 물었어요.",
            "씨앗 자루의 굳은 씨앗 '2'를 기억해요. 관문에서 다시 만나요."
          ],
          next: "s1r1"
        },
        {
          id: "s1r1",
          no: "01",
          name: "넓이 연못",
          nameEn: "THE AREA POND",
          topic: "제곱근의 뜻과 개수",
          clock: "겉봉인 ①",
          bg: "./assets/img/room-scale.jpg",
          enter: [
            {
              who: "narr",
              text: "(첫 번째 자리. 얼어붙은 네모 연못 네 개와 황동 접시 저울이 가운데 서 있다.)"
            },
            {
              who: "hangyeol",
              text: "넓이 연못이다. 이 방의 법칙은 넓이와 한 변이지."
            },
            {
              who: "soyul",
              text: "연못이 네 개나 있어. 다 크기가 달라."
            },
            {
              who: "hangyeol",
              text: "얼음에 적힌 넓이는 49, 0.25, 16, 25. 저울이 한 변을 재 준다."
            },
            {
              who: "harin",
              text: "한 변? 넓이가 아니라?"
            },
            {
              who: "hangyeol",
              text: "넓이에서 한 변을 꺼내는 일. 그게 바로 제곱근이야."
            },
            {
              who: "narr",
              text: "(접시 밑면에 글씨가 작게 새겨져 있다. 옆의 눈금자는 0.5 칸마다 금이 가 있다.)"
            },
            {
              who: "soyul",
              text: "여기, 0.25 연못은 손때가 묻어 있어. 누가 자꾸 만졌나 봐."
            },
            {
              who: "hangyeol",
              text: "손때가 작다. 12년 전 견습생이 오래 만지던 자리다."
            },
            {
              who: "hangyeol",
              text: "그럼 그 연못부터 재자. 손때는 거짓말을 안 한다."
            },
            {
              who: "harin",
              text: "어림잡아도 반은 맞아! 49는 한 변이… 20쯤? …아니, 반만 맞았네."
            },
            {
              who: "soyul",
              text: "별하야, 어림은 나중에. 일단 접시에 올려 봐!"
            }
          ],
          hotspots: [
            {
              id: "pan",
              x: 50,
              y: 52,
              label: "황동 접시",
              icon: "▣",
              lines: [
                {
                  who: "narr",
                  text: "황동 접시 두 개. 왼쪽에 얼음판을 올리면 오른쪽 눈금이 기울어 올라간다."
                },
                {
                  who: "hangyeol",
                  text: "눈금이 수평이 되는 자리가 바로 한 변의 길이다."
                },
                {
                  who: "soyul",
                  text: "어? 왜 수평이야?"
                },
                {
                  who: "hangyeol",
                  text: "같은 수를 두 번 곱해서 그 넓이가 되는 수를 찾는 거다. 그게 한 변이고."
                }
              ],
              found: "황동 접시 — 판의 넓이와 같은 수를 두 번 곱한 값이 눈금에 선다."
            },
            {
              id: "boards",
              x: 24,
              y: 66,
              label: "연못 넷",
              icon: "▭",
              lines: [
                {
                  who: "narr",
                  text: "얼어붙은 연못 네 개. 밑면을 들여다보면 「한 변 × 한 변」이 새겨져 있다."
                },
                {
                  who: "hangyeol",
                  text: "「한 변 × 한 변」. 연못마다 똑같은 말이 새겨져 있어."
                },
                {
                  who: "soyul",
                  text: "넓이는… 한 변 곱하기 한 변이야."
                },
                {
                  who: "hangyeol",
                  text: "그래서 넓이에서 한 변을 꺼낼 땐 두 번 곱해서 그 넓이가 되는 수를 찾아."
                }
              ],
              found: "연못 넷 — 넓이 49 · 0.25 · 16 · 25. 밑에 「한 변×한 변」."
            },
            {
              id: "ruler",
              x: 72,
              y: 76,
              label: "정원 눈금자",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "저울 옆 눈금자. 0.5 칸마다 굵은 금이 있고, 사이사이에 작은 눈금이 있다."
                },
                {
                  who: "hangyeol",
                  text: "눈금자 굵은 금이 어디마다 있는지 봐. 0.25의 한 변은 그 굵은 금 사이 어딘가에 있어."
                },
                {
                  who: "soyul",
                  text: "소수점이 두 칸 움직여?"
                },
                {
                  who: "hangyeol",
                  text: "제곱하면 소수 자릿수가 두 배가 되잖아. 그러니까 한 변은 그 절반, 한 자리지."
                }
              ],
              found: "정원 눈금자 — 0.5 칸마다 굵은 금. 한 변은 그 굵은 금 사이에 있다."
            },
            {
              id: "plate025",
              x: 84,
              y: 52,
              label: "손때 묻은 작은 연못",
              icon: "◉",
              lines: [
                {
                  who: "narr",
                  text: "가장 작은 연못. 얼음 위에 작은 손때가 잔뜩 번져 있다."
                },
                {
                  who: "soyul",
                  text: "이 연못, 자꾸 손에 붙어. 얼음이 작아서인가?"
                },
                {
                  who: "hangyeol",
                  text: "넓이가 0.25다. 두 번 곱해서 0.25가 되는 수를 찾아야 해."
                },
                {
                  who: "soyul",
                  text: "0.05가 아니야?"
                },
                {
                  who: "hangyeol",
                  text: "0.05를 두 번 곱하면 0.0025다. 곱할수록 자릿수는 두 배가 돼."
                }
              ],
              found: "손때 묻은 작은 연못 — 한 변의 자릿수는 넓이의 절반이 된다."
            }
          ],
          gate: {
            clues: [
              "pan",
              "boards",
              "ruler"
            ],
            nudge: [
              {
                who: "hangyeol",
                text: "황동 접시, 연못 넷, 눈금자. 이 셋부터 보자."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 남아 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "넓이 연못",
            sub: "THE AREA POND",
            icon: "▣",
            lead: "연못의 넓이를 저울에 올려 한 변을 재세요. 넓이에서 한 변을 꺼내는 일이 제곱근입니다. 넷을 다 재지 못하면 첫 고리가 얼어붙고, 관문의 다이얼도 돌아가지 않아요.",
            steps: [
              {
                type: "fields",
                lead: "넓이가 49인 연못. 한 변의 길이는 몇인가요? (숫자만)",
                fields: [
                  {
                    key: "a",
                    label: "넓이 49인 연못의 한 변",
                    example: "예: 6",
                    width: 4,
                    answer: K.a7,
                    traps: {
                      "98": {
                        who: "hangyeol",
                        text: "98은 49의 두 배다. 두 번 곱해서 49가 되는 수를 찾으라고."
                      },
                      "24.5": {
                        who: "hangyeol",
                        text: "넓이를 반으로 나눈 게 아니야. 같은 수를 두 번 곱해서 49가 되는 수를 찾아."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "한 변을 두 번 곱하면 49가 나와야 한다. 다시 봐."
                }
              },
              {
                type: "fields",
                lead: "넓이가 0.25인 연못. 눈금자에서 0.5 칸을 봐요.",
                fields: [
                  {
                    key: "b",
                    label: "넓이 0.25인 연못의 한 변",
                    example: "예: 0.3",
                    width: 6,
                    answer: K.a05,
                    traps: {
                      "0.05": {
                        who: "hangyeol",
                        text: "0.05를 두 번 곱하면 0.0025가 돼. 한 변의 소수 자릿수는 넓이의 절반이야."
                      },
                      "2.5": {
                        who: "harin",
                        text: "2.5를 두 번 곱하면 6.25야. 연못보다 훨씬 커지는데?"
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "한 변의 소수 자릿수는 넓이의 절반이다. 눈금자에서 굵은 금 사이를 한 번 더 봐."
                }
              },
              {
                type: "fields",
                lead: "넓이가 16인 연못. (−4)²도 16이에요. 그런데 한 변은 길이예요.",
                fields: [
                  {
                    key: "c",
                    label: "넓이 16인 연못의 한 변",
                    example: "예: 5",
                    width: 4,
                    answer: K.a4,
                    traps: {
                      "8": {
                        who: "harin",
                        text: "8은 16의 반이잖아. 근데 8을 두 번 곱하면 64가 돼."
                      },
                      "-4": {
                        who: "hangyeol",
                        text: "연못의 한 변은 길이다. 길이에 −는 없다. 제곱해서 16이 되는 양수만 남는다."
                      },
                      "±4": {
                        who: "hangyeol",
                        text: "제곱근은 둘이지만 연못의 한 변은 하나다. 길이는 양수 하나로 정해지거든."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "길이는 양수다. 두 번 곱해서 16이 되는 수 중에 양의 것 하나."
                }
              },
              {
                type: "pm",
                lead: "넓이가 25인 연못. 이번에는 한 변이 아니라, 넓이 25의 제곱근을 모두 적어요.",
                prompt: "25의 제곱근 (넓이 25인 연못)",
                answer: K.apm5,
                traps: {
                  "5": {
                    who: "hangyeol",
                    text: "제곱해서 25가 되는 수는 5하고 −5, 두 개야. 연못은 하나지만 제곱근은 둘이고."
                  },
                  "-5": {
                    who: "harin",
                    text: "−5만 적으면 하나가 빠졌어. 둘 다 제곱근인데."
                  },
                  "±25": {
                    who: "hangyeol",
                    text: "제곱근은 제곱해서 25가 되는 수야. 25 자체가 아니고."
                  }
                },
                done: {
                  who: "hangyeol",
                  text: "25의 제곱근은 ±5다. 하나가 아니야."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "제곱근은 두 번 곱해서 그 수가 되는 수잖아. 개수까지 확인해."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "49의 한 변은 7, 0.25의 한 변은 0.5, 16의 한 변은 4."
              },
              {
                who: "soyul",
                text: "그럼 25의 제곱근도 두 개네. 5랑 −5."
              },
              {
                who: "hangyeol",
                text: "응. 연못은 하나, 제곱근은 둘. 둘 다 적어."
              },
              {
                who: "narr",
                text: "(저울이 네 번 수평을 맞춘다. 접시 밑의 「한 변×한 변」이 한 번 반짝인다.)"
              },
              {
                who: "narr",
                text: "(연못 사이로 오솔길이 드러난다. 돌 하나하나에 눈금이 새겨져 있다.)"
              }
            ],
            explanation: `              <h4>제곱근의 뜻</h4>
              <p>어떤 수 x를 제곱해서 a가 될 때, x를 a의 <b>제곱근</b>이라고 합니다.</p>
              <p class="formula">7 × 7 = 49 → 49의 제곱근은 7과 −7</p>
              <p>양수 a의 제곱근은 <b>양수 하나와 음수 하나, 모두 두 개</b>입니다. 기호 ±를 써서 ±7처럼 적습니다.
              연못의 한 변을 잴 때는 길이라서 양의 값 하나만 씁니다.</p>
              <ul>
                <li>넓이 49인 연못의 한 변 — 49의 양의 제곱근 <b>7</b></li>
                <li>넓이 0.25인 연못의 한 변 — 0.5×0.5=0.25이므로 <b>0.5</b></li>
                <li>넓이 16인 연못의 한 변 — (−4)²도 16이지만 길이는 <b>4</b></li>
                <li>25의 제곱근 — <b>±5</b> (5와 −5, 두 개)</li>
              </ul>
              <p class="answer-line">정답 — 7 · 0.5 · 4 · ±5</p>`
          },
          hints: [
            "넓이에서 한 변을 꺼내는 일이에요. 같은 수를 두 번 곱해서 그 넓이가 되는 수를 찾아요.",
            "제곱해서 그 넓이가 되는 수를 찾아요. 소수는 눈금자 굵은 금 사이를 보고, 마지막 문제는 두 개인지 한 개인지 확인해요.",
            "연못 밑에 새겨진 「한 변×한 변」을 다시 봐요. 마지막 문제는 한 변이 아니라 25의 제곱근이에요."
          ],
          next: "s1r2"
        },
        {
          id: "s1r2",
          no: "02",
          name: "덮개 돌 벽",
          nameEn: "THE COVER-STONE WALL",
          topic: "근호의 윗줄이 덮는 범위",
          clock: "겉봉인 ②",
          bg: "./assets/img/room-roof.jpg",
          enter: [
            {
              who: "narr",
              text: "(오솔길 끝, 돌벽이 가로막는다. 벽에는 √와 16, +, 9가 크게 새겨져 있다.)"
            },
            {
              who: "hangyeol",
              text: "덮개 돌 벽이야. 근호 윗줄을 여기선 돌로 만들어 놨어."
            },
            {
              who: "harin",
              text: "덮개 돌이라고? 저 긴 돌이 위에서 덮고 있는 거야?"
            },
            {
              who: "hangyeol",
              text: "응. 덮개 돌이 √의 윗줄 노릇을 해. 어디까지 덮느냐가 값이 된다."
            },
            {
              who: "narr",
              text: "(새김 줄에 돌 조각이 끼워져 있다. √, 16, +, 9. 덮개 돌 끝에는 홈이 파여 있다.)"
            },
            {
              who: "soyul",
              text: "돌을 밀면 덮는 자리가 바뀌어?"
            },
            {
              who: "hangyeol",
              text: "응. 그래서 사람마다 답이 달라져. 덮개 돌을 어디에 두느냐에 따라."
            },
            {
              who: "soyul",
              text: "해든아, 어디까지 덮인 거야?"
            },
            {
              who: "hangyeol",
              text: "지금은 16까지만 덮여 있어. …12년 전 누군가 여기서 멈춘 자리다."
            },
            {
              who: "narr",
              text: "(새김 줄의 9 위에 「∧」 표시가 돌에 새겨져 있다. 누가 나중에 덧새긴 자국이다.)"
            },
            {
              who: "hangyeol",
              text: "이 표시. 9 위에 ∧가 새겨져 있어. 9도 안에 넣으라는 표시다."
            },
            {
              who: "harin",
              text: "12년 전 견습생이 새긴 거네. 틀린 자리를 먼저 알아본 거야?"
            },
            {
              who: "hangyeol",
              text: "그랬던 것 같다. 덮개 돌을 끝까지 밀어서 확인하자."
            }
          ],
          hotspots: [
            {
              id: "typeCase",
              x: 20,
              y: 40,
              label: "뒤집힌 √ 돌",
              icon: "▦",
              lines: [
                {
                  who: "narr",
                  text: "돌 조각함에 √를 새긴 돌이 하나 들어 있다. 거꾸로 꽂혀 있고, 손끝에 올록볼록한 면이 닿는다."
                },
                {
                  who: "hangyeol",
                  text: "거꾸로 선 √ 돌이다. 새길 땐 이렇게 꽂아야 바르게 찍혀."
                },
                {
                  who: "harin",
                  text: "거꾸로 보면 √가 어떻게 보여?"
                },
                {
                  who: "hangyeol",
                  text: "똑같아 보여. 그래서 √가 어디까지 덮는지 꼭 확인해야 하는 거야."
                }
              ],
              found: "뒤집힌 √ 돌 — 거꾸로 보면 똑같다. 덮는 범위를 눈으로 확인한다."
            },
            {
              id: "strips",
              x: 40,
              y: 44,
              label: "덮개 돌 셋",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "돌벽에 기댄 덮개 돌 세 개. 길이가 다 다르고, 끝에 홈이 파여 있다."
                },
                {
                  who: "hangyeol",
                  text: "돌 끝에 파인 홈이 마지막으로 덮은 자리를 표시해."
                },
                {
                  who: "harin",
                  text: "돌이 세 개씩이나 있어?"
                },
                {
                  who: "hangyeol",
                  text: "16만 덮는 돌, +까지 덮는 돌, 16하고 9를 다 덮는 돌. 셋 다 누가 써 본 거야."
                }
              ],
              found: "덮개 돌 셋 — 끝의 홈이 덮은 자리. 16만 · +까지 · 전체."
            },
            {
              id: "proof",
              x: 74,
              y: 36,
              label: "새김 벽",
              icon: "▫",
              lines: [
                {
                  who: "narr",
                  text: "새김 벽. 줄이 짜여 있고, 9 위에 「∧」 표시가 얹혀 있다."
                },
                {
                  who: "hangyeol",
                  text: "분필이 아니라 돌에 새긴 자국이야. 12년 전 견습생이 남긴 표시지."
                },
                {
                  who: "harin",
                  text: "12년 전 견습생이 고칠 자리를 미리 표시해 둔 거야?"
                },
                {
                  who: "hangyeol",
                  text: "응. 9 위에 넣으라는 표시가 있으면, 9도 덮개 안에 들어와야 한다는 거야."
                }
              ],
              found: "새김 벽 — 9 위에 12년 전 견습생이 새긴 ∧ 표시."
            },
            {
              id: "scaleBar",
              x: 82,
              y: 74,
              label: "눈금 막대",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "작업대 옆에 눈금 막대가 놓여 있다. 덮개 돌의 길이를 재는 데 쓰는 것."
                },
                {
                  who: "hangyeol",
                  text: "덮개 돌을 밀고 나서, 덮인 부분의 값을 막대로 재 봐. 그러면 계산이 보여."
                },
                {
                  who: "soyul",
                  text: "재는 것도 계산이라고?"
                },
                {
                  who: "hangyeol",
                  text: "재는 게 계산이야. 눈으로 정하는 거 아니고."
                }
              ],
              found: "눈금 막대 — 덮인 부분의 값을 잰다."
            }
          ],
          gate: {
            clues: [
              "typeCase",
              "strips",
              "proof"
            ],
            nudge: [
              {
                who: "hangyeol",
                text: "뒤집힌 √ 돌, 덮개 돌 셋, 새김 벽. 셋부터 보자."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 남아 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "근호 덮개 돌",
            sub: "THE ROOT COVER STONE",
            icon: "▤",
            lead: "덮개 돌을 밀어 √가 어디까지 덮는지 정하세요. 덮인 부분이 먼저 계산됩니다. 덮개 돌을 잘못 밀면 이 줄은 13으로 새겨져서, 관문의 자리가 어긋난 채로 얼어붙어요.",
            steps: [
              {
                type: "roof",
                lead: "새김 벽의 줄 — √ 16 + 9. 덮개 돌을 어디까지 밀까요?",
                tokens: [
                  "16",
                  "+",
                  "9"
                ],
                message: "덮개 돌이 16만 덮으면 4+9=13이 돼. 16과 9를 모두 덮도록 덮개 돌을 끝까지 밀어.",
                prompt: "덮개 돌을 밀어 근호의 범위를 정하고, 덮인 식을 확인하세요.",
                done: {
                  who: "hangyeol",
                  text: "덮개 돌이 16하고 9를 다 덮었어. 안쪽이 먼저 더해지지. 25."
                }
              },
              {
                type: "fields",
                lead: "그러면 이 줄의 값은? 25의 제곱근 전체가 아니라, √ 기호가 가리키는 값이에요.",
                fields: [
                  {
                    key: "a",
                    label: "√(16+9)의 값",
                    example: "예: 6",
                    width: 4,
                    answer: K.a5,
                    traps: {
                      "13": {
                        who: "hangyeol",
                        text: "13은 덮개 돌이 16만 덮었을 때 나와. 지금은 16하고 9를 다 덮고 있어."
                      },
                      "25": {
                        who: "harin",
                        text: "25는 안쪽 값이야. 근호를 벗긴 값이 아니지."
                      },
                      "±5": {
                        who: "hangyeol",
                        text: "근호는 양의 제곱근 하나만 가리켜. ±는 '25의 제곱근'을 물을 때만 쓰는 거고."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "덮개 돌이 덮은 부분을 먼저 계산해. 16+9=25, 그다음에 근호."
                }
              },
              {
                type: "fields",
                lead: "이번 줄은 √ 안에 수 하나가 들어 있어요. (√7)² — √7을 두 번 곱하는 것과 같아요.",
                fields: [
                  {
                    key: "b",
                    label: "(√7)²의 값",
                    example: "예: 8",
                    width: 4,
                    answer: K.a7,
                    traps: {
                      "14": {
                        who: "harin",
                        text: "14는 7의 두 배야. 제곱이 아니고."
                      },
                      "49": {
                        who: "hangyeol",
                        text: "√7을 두 번 곱하면 근호 안 7이 그대로 나와. 7을 또 제곱하는 게 아니야."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "√7×√7은 근호 안의 7이야. 근호하고 제곱이 서로 지워지는 거야."
                }
              },
              {
                type: "fields",
                lead: "이번엔 제곱이 먼저예요. √((−3)²) — 괄호 안을 먼저 계산해요.",
                fields: [
                  {
                    key: "c",
                    label: "√((−3)²)의 값",
                    example: "예: 5",
                    width: 4,
                    answer: K.a3,
                    traps: {
                      "9": {
                        who: "harin",
                        text: "9는 안쪽 값이잖아. 근호를 아직 안 벗겼어."
                      },
                      "-3": {
                        who: "hangyeol",
                        text: "제곱한 뒤에 근호를 벗기면, 남는 건 부호가 아니라 크기야. 결과는 늘 0 이상이고."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "(−3)²=9. 그다음에 9의 양의 제곱근을 구해."
                }
              },
              {
                type: "fields",
                lead: "마지막. √16 — 16의 제곱근 전체가 아니라 √16의 값이에요.",
                fields: [
                  {
                    key: "d",
                    label: "√16의 값",
                    example: "예: 6",
                    width: 4,
                    answer: K.a4,
                    traps: {
                      "±4": {
                        who: "hangyeol",
                        text: "근호는 양의 제곱근 하나만 가리켜. 16의 제곱근은 ±4지만 √16은 4야."
                      },
                      "-4": {
                        who: "hangyeol",
                        text: "근호 앞에 −가 없어. 결과는 4."
                      }
                    }
                  }
                ],
                done: {
                  who: "hangyeol",
                  text: "√16은 4. 제곱근 두 개 중에 양의 것 하나."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "덮개 돌이 어디까지 덮는지, 근호가 몇 개를 가리키는지 확인해."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "덮개 돌이 16하고 9를 다 덮으면 25. √25는 5."
              },
              {
                who: "harin",
                text: "덮개 돌 하나 때문에 답이 5도 되고 13도 되네."
              },
              {
                who: "hangyeol",
                text: "그래서 덮개 돌을 눈으로 확인해야 해. 12년 전 견습생은 그걸 놓쳐서 틀린 줄을 남긴 거고."
              },
              {
                who: "narr",
                text: "(덮개 돌이 끝까지 밀린다. 돌 끝의 홈이 딸깍, 한 번 울린다.)"
              },
              {
                who: "narr",
                text: "(벽 옆으로 오솔길이 이어진다. 길 양옆으로 눈금이 새겨진 돌이 늘어서 있다.)"
              }
            ],
            explanation: `              <h4>근호의 윗줄이 덮는 범위</h4>
              <p>√ 기호의 가로줄이 어디까지 덮는지에 따라 계산 순서가 달라집니다.</p>
              <ul>
                <li>√(16+9) — 줄이 16+9를 다 덮으면 <b>25의 양의 제곱근 = 5</b></li>
                <li>√16 + 9 — 줄이 16만 덮으면 <b>4 + 9 = 13</b> (다른 식입니다)</li>
              </ul>
              <p>제곱과 근호가 만나면 서로 지웁니다. (√7)² = 7, √(7²) = 7입니다.
              √((−3)²) = √9 = <b>3</b>이고, −3이 아닙니다. 근호를 벗긴 값은 항상 0 이상입니다.</p>
              <p>√16은 <b>4</b>입니다. 16의 제곱근은 ±4지만, 근호 기호는 그중 양의 것 하나만 가리킵니다.
              ±를 쓰는 것은 "16의 제곱근"을 물을 때입니다.</p>
              <p class="answer-line">정답 — 5 · 7 · 3 · 4</p>`
          },
          hints: [
            "√ 옆의 가로줄이 어디까지 덮고 있는지 손으로 짚어 봐요.",
            "덮개 돌이 덮은 부분이 먼저 계산돼요. 덮이지 않은 수는 밖에서 더해져요.",
            "덮개 돌 끝의 홈을 봐요. 새김 벽 9 위에 ∧ 표시가 있어요. 근호가 몇 개를 가리키는지도 확인해요."
          ],
          next: "s1r3"
        },
        {
          id: "s1r3",
          no: "03",
          name: "수직선 오솔길",
          nameEn: "THE NUMBER-LINE WALK",
          topic: "무리수와 수직선 위의 자리",
          clock: "겉봉인 ③",
          bg: "./assets/img/room-line.jpg",
          enter: [
            {
              who: "narr",
              text: "(돌벽이 열리며 오솔길이 나온다. 길바닥이 통째로 수직선이다. 1과 2 사이가 유독 닳아 있다.)"
            },
            {
              who: "hangyeol",
              text: "수직선 오솔길이야. 값이 아니라 자리를 보는 길이지."
            },
            {
              who: "soyul",
              text: "자리…?"
            },
            {
              who: "hangyeol",
              text: "수는 수직선 위에 자리가 있어. √2처럼 딱 안 떨어져도 자리는 있어."
            },
            {
              who: "narr",
              text: "(길가 선반에 1×1 얼음판과 접는 자가 놓여 있다. 1.4 자리에 연필 점이 하나.)"
            },
            {
              who: "soyul",
              text: "1.4에 점이 찍혀 있어. 누가 찍었어?"
            },
            {
              who: "hangyeol",
              text: "글쎄. 12년 전 견습생이 찍은 자국이다. 근삿값이면 충분하다고 생각했겠지."
            },
            {
              who: "harin",
              text: "규칙판에 한 변이 1인 화단의 대각선이라고 적혀 있었잖아."
            },
            {
              who: "soyul",
              text: "저 1.4 말고, 대각선 끝 자리에 관문의 틈이 있는 거야?"
            },
            {
              who: "hangyeol",
              text: "…관문의 틈. 그렇구나. 접는 자로 정확한 자리를 찍어 보자."
            },
            {
              who: "hangyeol",
              text: "1.4는 누가 찍은 근삿값이야. 관문이 받는 건 수직선 위의 정확한 수고."
            },
            {
              who: "narr",
              text: "(오솔길 옆 돌기둥에 규칙이 새겨져 있다. 빈터에는 수직선 위의 수를 적는다.)"
            }
          ],
          hotspots: [
            {
              id: "lineWall",
              x: 50,
              y: 30,
              label: "수직선 오솔길",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "길바닥의 수직선. 1과 2 사이가 유독 닳아 있다. 누가 지나간 자리."
                },
                {
                  who: "hangyeol",
                  text: "1과 2 사이, 눌린 자국이 있어. 무리수가 지나간 자리야."
                },
                {
                  who: "soyul",
                  text: "무리수도 수직선 위에 자리가 있는 거야?"
                },
                {
                  who: "hangyeol",
                  text: "응. 1.4로 적으면 근삿값이고, 정확한 자리는 그보다 조금 오른쪽이야."
                }
              ],
              found: "수직선 오솔길 — 1과 2 사이에 눌린 자국. 무리수의 자리."
            },
            {
              id: "pencilDot",
              x: 40,
              y: 46,
              label: "1.4의 연필 점",
              icon: "◉",
              lines: [
                {
                  who: "narr",
                  text: "돋보기로 1.4 자리의 연필 점을 본다. 흑연이 번져 있다. 12년 전 누가 미리 찍어 둔 것."
                },
                {
                  who: "hangyeol",
                  text: "1.4²을 계산하면 1.96이야. 2보다 작지."
                },
                {
                  who: "soyul",
                  text: "그럼 1.4는 √2가 아닌 거네?"
                },
                {
                  who: "hangyeol",
                  text: "1.4는 근삿값. 가까울 뿐, 같은 수가 아니야."
                },
                {
                  who: "hangyeol",
                  text: "관문은 근삿값을 수로 받지 않아. 빈터에도 못 적어."
                }
              ],
              found: "1.4의 연필 점 — 1.4²=1.96. 2보다 작다. 근삿값일 뿐."
            },
            {
              id: "square",
              x: 74,
              y: 60,
              label: "1×1 얼음판",
              icon: "▭",
              lines: [
                {
                  who: "narr",
                  text: "한 변이 1인 얼음판 한 장. 대각선이 연필로 옅게 그어져 있다."
                },
                {
                  who: "hangyeol",
                  text: "한 변이 1이면 넓이는 1. 대각선은 한 변보다 길어. 1하고 2 사이."
                },
                {
                  who: "soyul",
                  text: "딱 떨어지는 수는 아니야? 문턱에 그려진 네모랑 같은 거야."
                },
                {
                  who: "hangyeol",
                  text: "안 떨어져. 대각선을 옮겨 보면 정확히 어딘지 보여."
                }
              ],
              found: "1×1 얼음판 — 대각선의 길이는 1과 2 사이. 문턱 그림과 같은 네모."
            },
            {
              id: "foldRuler",
              x: 22,
              y: 66,
              label: "접는 자",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "얼음판을 접어 만드는 자. 끝자리가 접힌 선으로 표시되어 있고, 눈금은 없다."
                },
                {
                  who: "hangyeol",
                  text: "접는 자에는 눈금이 없어. 대신 접힌 선이 길이를 기억하고 있어."
                },
                {
                  who: "soyul",
                  text: "눈금도 없는데 어떻게 재는 거야?"
                },
                {
                  who: "hangyeol",
                  text: "수직선에 대 봐. 자 끝이 어디에 닿는지가 답이야."
                }
              ],
              found: "접는 자 — 눈금 대신 접은 선. 수직선에 대면 자리가 나온다."
            }
          ],
          gate: {
            clues: [
              "lineWall",
              "pencilDot",
              "foldRuler"
            ],
            nudge: [
              {
                who: "hangyeol",
                text: "수직선 오솔길, 1.4의 연필 점, 접는 자. 셋부터 보자."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 남아 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "접는 자",
            sub: "THE FOLDING RULER",
            icon: "◫",
            lead: "1×1 얼음판을 접어 대각선을 만들고, 그 자를 수직선에 대어 정확한 자리에 점을 찍으세요. 정확한 점을 못 찍으면 오솔길에 금빛 점이 남지 않고, 관문의 틈도 재지 못해요.",
            steps: [
              {
                type: "fold",
                lead: "먼저 얼음판을 대각선으로 접어 자를 만들고, 수직선에 대요.",
                prompt: "접은 자를 수직선에 대고, 자 끝에 점을 찍으세요.",
                wrongFar: "자를 수직선에 대지 않았어. 자 끝이 어디에 닿는지 먼저 봐.",
                done: {
                  who: "hangyeol",
                  text: "1하고 2 사이, 1.4보다 조금 오른쪽. 바로 거기가 √2의 자리야."
                }
              },
              {
                type: "choice",
                lead: "1.4와 √2. 어느 쪽이 큰가요?",
                prompt: "√2와 1.4 중 큰 수",
                options: [
                  {
                    text: "√2 — 1.4²=1.96이라 2보다 작기 때문",
                    ok: true
                  },
                  {
                    text: "1.4 — 소수로 적을 수 있으니 더 정확하다",
                    who: "hangyeol",
                    feedback: "1.4를 제곱하면 1.96이야. 2보다 작으니까 1.4가 더 작지."
                  },
                  {
                    text: "같다 — 1.4는 √2를 반올림한 값이다",
                    who: "harin",
                    feedback: "반올림한 값이랑 같은 수는 아니야. 자리가 조금 달라."
                  }
                ]
              },
              {
                type: "choice",
                lead: "무리수 하나를 고르세요. 근호가 있다고 다 무리수는 아니에요.",
                prompt: "√5, √9, 22/7, 3.14 중 무리수",
                options: [
                  {
                    text: "√5",
                    ok: true
                  },
                  {
                    text: "√9",
                    who: "hangyeol",
                    feedback: "√9=3이야. 근호를 벗겨서 정수가 되는지 먼저 봐."
                  },
                  {
                    text: "22/7",
                    who: "harin",
                    feedback: "22/7은 분수잖아. 분수로 나타낼 수 있는 수는 유리수야."
                  },
                  {
                    text: "3.14",
                    who: "hangyeol",
                    feedback: "3.14는 소수로 끝나는 수야. 유리수고."
                  }
                ]
              },
              {
                type: "fields",
                lead: "마지막. √9의 값이에요. 9의 제곱근 전체가 아니라 √9.",
                fields: [
                  {
                    key: "a",
                    label: "√9의 값",
                    example: "예: 5",
                    width: 4,
                    answer: K.a3,
                    traps: {
                      "9": {
                        who: "hangyeol",
                        text: "√9는 3이야. 9의 제곱근 두 개 중에 양의 것."
                      },
                      "±3": {
                        who: "hangyeol",
                        text: "근호는 양의 제곱근 하나만 가리켜. 9의 제곱근은 ±3이지만 √9는 3이고."
                      }
                    }
                  }
                ],
                done: {
                  who: "hangyeol",
                  text: "√9는 3이잖아. 정수가 되니까 유리수고."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "근삿값과 정확한 값을 구별해. 1.4가 어디까지 맞는 수인지 확인해."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "√2의 자리는 1.4보다 조금 오른쪽. 바로 여기."
              },
              {
                who: "soyul",
                text: "딱 안 떨어지네…"
              },
              {
                who: "hangyeol",
                text: "안 떨어져도 자리는 있어. 그게 무리수고."
              },
              {
                who: "narr",
                text: "(접은 자 끝이 수직선에 닿자, 그 자리에 금빛 점이 하나 찍힌다.)"
              },
              {
                who: "narr",
                text: "(오솔길이 자리를 받아 적은 것이다. 연필 점은 그 왼쪽에 그대로 남았다.)"
              },
              {
                who: "harin",
                text: "그럼 저 금빛 점이 관문의 틈이야?"
              },
              {
                who: "hangyeol",
                text: "빈터의 규칙. 한 변이 1인 화단의 대각선. …관문에서 확인하자."
              },
              {
                who: "narr",
                text: "(오솔길 옆문이 열린다. 저 멀리 우물가가 보인다.)"
              }
            ],
            explanation: `              <h4>무리수와 수직선</h4>
              <p>1×1 정사각형의 대각선의 길이를 x라고 하면 피타고라스 정리에서 x² = 1² + 1² = 2입니다.
              그러므로 x = √2이고, √2는 1과 2 사이에 있습니다.</p>
              <p class="formula">1.4² = 1.96 &lt; 2 &lt; 2.25 = 1.5²</p>
              <p>따라서 1.4 &lt; √2 &lt; 1.5입니다. 1.4는 √2의 근삿값일 뿐, 같은 수가 아닙니다.
              무리수는 분수로 나타낼 수 없지만 <b>수직선 위에 정확한 자리</b>가 있습니다.</p>
              <ul>
                <li>무리수 — √5, √2, π … (분수로 나타낼 수 없다)</li>
                <li>유리수 — √9=3, 22/7, 3.14 … (근호가 있어도 정수가 되면 유리수)</li>
              </ul>
              <p class="answer-line">정답 — 접은 자의 끝(√2) · √2가 크다 · √5 · 3</p>`
          },
          hints: [
            "눈금이 아니라 자리예요. 접는 자의 끝이 수직선의 어디에 닿는지 봐요.",
            "1×1 얼음판의 대각선은 1.4보다 조금 길어요. 1.4를 제곱하면 2보다 작아요.",
            "1.4에 찍힌 연필 점은 근삿값이에요. 자를 댄 끝은 그보다 조금 오른쪽, 1과 2 사이에 있어요."
          ],
          next: "s1r4"
        },
        {
          id: "s1r4",
          no: "04",
          name: "값의 우물",
          nameEn: "THE WELL OF VALUES",
          topic: "근호의 곱셈과 나눗셈",
          clock: "겉봉인 ④",
          bg: "./assets/img/room-plate.jpg",
          enter: [
            {
              who: "narr",
              text: "(오솔길 끝 우물가. 접시 세 장이 우물 위에 겹쳐 있다. 둘레에 √를 새긴 돌들이 굴러다닌다.)"
            },
            {
              who: "hangyeol",
              text: "값의 우물이야. 근호 달린 돌을 여기 올리면 값이 되거든."
            },
            {
              who: "soyul",
              text: "접시를 포개면 어떻게 돼?"
            },
            {
              who: "hangyeol",
              text: "접시 두 장을 겹치면 근호 안 수끼리 만나. 곱하면 곱해지고, 나누면 나눠지지."
            },
            {
              who: "narr",
              text: "(접시 밑면에 곱셈 각인이 찍혀 있다. √ 달린 돌은 하나같이 무게가 다르다.)"
            },
            {
              who: "soyul",
              text: "나는 우물가에 돌을 쌓아 봤어. 큰 거부터."
            },
            {
              who: "hangyeol",
              text: "그 쌓는 순서가 오늘의 순서야. 근호 안도 큰 제곱수부터 차례로 정리하는 거야."
            },
            {
              who: "harin",
              text: "정리…? 그게 뭐야?"
            },
            {
              who: "hangyeol",
              text: "근호 안에 제곱수가 아직 남아 있으면 덜 끝난 거야. 그건 꺼내야 돼."
            },
            {
              who: "narr",
              text: "(우물가 돌탑 꼭대기에 작은 돌 하나가 얹혀 있다. 아이 손만 한 돌이다.)"
            }
          ],
          hotspots: [
            {
              id: "plates",
              x: 46,
              y: 52,
              label: "접시 세 장",
              icon: "▣",
              lines: [
                {
                  who: "narr",
                  text: "놋쇠 접시가 세 장. 밑면에 각인이 하나씩 있다. ×, ÷, =."
                },
                {
                  who: "hangyeol",
                  text: "곱하면 √(a×b), 나누면 √(a÷b). 안쪽에서 계산하는 거야."
                },
                {
                  who: "soyul",
                  text: "밖으로 나와 있는 수는?"
                },
                {
                  who: "hangyeol",
                  text: "밖에 있는 계수는 밖에서 따로 계산해. 안하고 밖은 섞지 않아."
                }
              ],
              found: "접시 세 장 — 밑에 ×, ÷, = 각인. 곱셈·나눗셈은 근호 안에서."
            },
            {
              id: "typeSqrt",
              x: 64,
              y: 66,
              label: "√ 새긴 돌",
              icon: "▫",
              lines: [
                {
                  who: "narr",
                  text: "√를 새긴 돌. 손에 얹으면 묵직하다. 근호 안에 제곱수가 남아 있으면 더 무겁다."
                },
                {
                  who: "hangyeol",
                  text: "이 무게가 곧 힌트야. 근호 안에 4·9·16이 남아 있으면 아직 무거우니까."
                },
                {
                  who: "harin",
                  text: "무거우면 안 되는 건가?"
                },
                {
                  who: "hangyeol",
                  text: "같은 값이라도 정리하면 가벼워져. √12가 2√3이잖아."
                }
              ],
              found: "√ 새긴 돌 — 근호 안에 제곱수가 남으면 무겁다. 정리하면 가벼워진다."
            },
            {
              id: "yunaStack",
              x: 30,
              y: 70,
              label: "다온의 돌탑",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "우물가에 돌이 큰 것부터 차례로 쌓여 있다. 맨 위에 작은 돌."
                },
                {
                  who: "soyul",
                  text: "내가 쌓은 거야. 이렇게 쌓으면 안 무너지거든."
                },
                {
                  who: "hangyeol",
                  text: "식을 정리하는 순서도 똑같아. 근호 안을 큰 제곱수부터 쪼개는 거야."
                },
                {
                  who: "soyul",
                  text: "36, 25, 16 차례대로?"
                },
                {
                  who: "hangyeol",
                  text: "응. 그 순서로 꺼내면 남는 게 작아져."
                }
              ],
              found: "다온의 돌탑 — 큰 것부터. 근호도 큰 제곱수부터 꺼낸다."
            },
            {
              id: "scaleBar",
              x: 78,
              y: 46,
              label: "우물 눈금",
              icon: "◤",
              lines: [
                {
                  who: "narr",
                  text: "우물 안쪽 눈금이 0에 멈춰 있다. 뭔가 올려야 움직인다."
                },
                {
                  who: "hangyeol",
                  text: "값이 딱 맞으면 눈금이 다시 0으로 돌아오지. 이 우물은 속이지 않아."
                },
                {
                  who: "soyul",
                  text: "우물은 사람도 안 속여?"
                },
                {
                  who: "hangyeol",
                  text: "우물은 안 속여. 사람이 가끔 속이지. 대신 마법이 다 받아 적으니까."
                }
              ],
              found: "우물 눈금 — 값이 맞으면 0으로 돌아온다."
            }
          ],
          gate: {
            clues: [
              "plates",
              "typeSqrt",
              "yunaStack"
            ],
            nudge: [
              {
                who: "hangyeol",
                text: "접시 세 장, √ 새긴 돌, 다온의 돌탑. 셋부터 보자."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 남아 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "값의 우물",
            sub: "THE WELL OF VALUES",
            icon: "▣",
            lead: "곱하면 근호 안끼리 곱하고, 나누면 근호 안끼리 나눕니다. 근호 안에 제곱수가 남으면 정리하세요. 정리가 덜 된 돌을 올리면 우물 눈금이 0으로 돌아오지 않고, 값이 한 칸 어긋나요.",
            steps: [
              {
                type: "fields",
                lead: "√2 × √8 — 계수와 근호 안을 나눠 적으세요. 근호가 없으면 근호 안을 비워요.",
                fields: [
                  {
                    key: "a",
                    kind: "rad",
                    label: "√2 × √8",
                    answer: K.a4,
                    traps: {
                      "16": {
                        who: "hangyeol",
                        text: "16은 근호 안 값이야. 근호를 벗기면 4고."
                      },
                      "√10": {
                        who: "hangyeol",
                        text: "근호끼리 곱할 땐 안쪽 수끼리 곱하는 거야. √2×√8=√16=4고."
                      },
                      "√16": {
                        who: "harin",
                        text: "√16까지 왔어. 16은 제곱수라서 근호를 벗길 수 있어."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "근호 안끼리 곱하라고. 2×8=16인데, √16은 얼마게?"
                }
              },
              {
                type: "fields",
                lead: "√12 ÷ √3 — 나눗셈도 근호 안에서 해요.",
                fields: [
                  {
                    key: "b",
                    kind: "rad",
                    label: "√12 ÷ √3",
                    answer: K.a2,
                    traps: {
                      "4": {
                        who: "hangyeol",
                        text: "나눗셈도 근호 안에서 해. √12÷√3=√4=2. 나눈 뒤에 근호를 벗겨."
                      },
                      "√4": {
                        who: "harin",
                        text: "√4까지 왔네. 4도 제곱수야. 한 걸음만 더 가면 돼."
                      },
                      "2√3": {
                        who: "hangyeol",
                        text: "12÷3=4. 근호 안에 3은 안 남아."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "12÷3부터 해. 근호 안이 4가 되면 그때 근호를 벗기면 돼."
                }
              },
              {
                type: "fields",
                lead: "√3 × √6 — 곱한 뒤 가장 간단히 정리해요. 근호 안에 제곱수가 남으면 안 돼요.",
                fields: [
                  {
                    key: "c",
                    kind: "rad",
                    label: "√3 × √6 (가장 간단히)",
                    answer: K.a3s2,
                    traps: {
                      "√18": {
                        who: "hangyeol",
                        text: "18을 제곱수하고 나머지로 나눠야 해. 근호 안에 제곱수가 남으면 아직 정리가 끝난 게 아니야."
                      },
                      "3√6": {
                        who: "hangyeol",
                        text: "3은 9에서 나온 수야. 근호 안은 2가 남고."
                      },
                      "√9": {
                        who: "harin",
                        text: "√9는 3인데, 근호 안에 2가 아직 남아 있잖아."
                      }
                    }
                  }
                ],
                done: {
                  who: "hangyeol",
                  text: "3√2. 근호 안에 2만 남았네. 이제 가볍다."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "근호 안끼리 계산하고, 남는 제곱수는 밖으로 빼내."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "세 개 다 맞았어. √2×√8=4, √12÷√3=2, √3×√6=3√2."
              },
              {
                who: "soyul",
                text: "근데 마지막 건 3이 왜 밖으로 튀어나와?"
              },
              {
                who: "hangyeol",
                text: "√18 안에 9가 있어서. 9의 제곱근 3이 밖으로 나오는 거야."
              },
              {
                who: "narr",
                text: "(접시 세 장이 잇달아 수평을 잡는다. √ 달린 돌이 가볍게 들린다.)"
              },
              {
                who: "narr",
                text: "(우물가 반대편. 관문으로 가는 돌계단이 드러난다.)"
              }
            ],
            explanation: `              <h4>근호를 포함한 식의 곱셈과 나눗셈</h4>
              <p>a&gt;0, b&gt;0일 때</p>
              <p class="formula">√a × √b = √(ab) &nbsp;&nbsp; √a ÷ √b = √(a/b)</p>
              <ul>
                <li>√2 × √8 = √16 = <b>4</b></li>
                <li>√12 ÷ √3 = √4 = <b>2</b></li>
                <li>√3 × √6 = √18 = √(9×2) = <b>3√2</b></li>
              </ul>
              <p>√2×√8을 √10으로 적는 것은 안쪽끼리 더한 것입니다. 곱할 때는 곱합니다.
              또 나눈 뒤 √4처럼 제곱수가 남으면 반드시 근호를 벗깁니다.
              근호 안에 4·9·16 같은 제곱수가 남아 있으면 아직 정리가 끝난 것이 아닙니다.</p>
              <p class="answer-line">정답 — 4 · 2 · 3√2</p>`
          },
          hints: [
            "접시 두 장을 겹치면 근호 안 수끼리 만나요. 곱하면 곱하고, 나누면 나눠요.",
            "곱하면 √(a×b), 나누면 √(a÷b)예요. 계산한 뒤 근호를 벗길 수 있는지 봐요.",
            "√ 새긴 돌의 무게를 봐요. 근호 안에 4·9·16이 남으면 접시가 아직 무거워요."
          ],
          next: "s1r5"
        },
        {
          id: "s1r5",
          no: "05",
          name: "제곱근의 관문",
          nameEn: "THE GATE OF SQUARE ROOTS",
          topic: "a√b 정리 · 분모의 유리화",
          clock: "겉봉인 ⑤",
          bg: "./assets/img/room-vault.jpg",
          enter: [
            {
              who: "narr",
              text: "(돌계단 위. 거대한 정사각형 얼음 관문이 서 있다. 반쯤 벌어진 틈에서 푸른 빛이 샌다.)"
            },
            {
              who: "hangyeol",
              text: "여기가 마지막 고리. 제곱근의 관문이다."
            },
            {
              who: "soyul",
              text: "다이얼이 하나뿐이야. 숫자 하나만 넣으면 돼?"
            },
            {
              who: "hangyeol",
              text: "응. 관문은 계수만 받아. 근호 안 수는 빈터에 남겨 둘게."
            },
            {
              who: "narr",
              text: "(관문 앞 바닥에 긁힌 자국. 숫자 같다. 돌 자르는 틀 옆에도 같은 번호가 찍혀 있다.)"
            },
            {
              who: "soyul",
              text: "바닥에 글씨가 긁혀 있어. 숫자 같아."
            },
            {
              who: "hangyeol",
              text: "계산이 맞기 전엔 안 읽혀. 순서대로 해."
            },
            {
              who: "harin",
              text: "관문 틈, 아까 오솔길에서 잰 그만큼 벌어져 있네. 한 변이 1인 화단의 대각선."
            },
            {
              who: "hangyeol",
              text: "…응. 틈은 √2만큼 벌어져 있다. 관문의 얼음 넓이가 2라는 뜻이지."
            },
            {
              who: "soyul",
              text: "틈이 아직 안 닫혀 있는데?"
            },
            {
              who: "hangyeol",
              text: "겉봉인은 관문을 여는 봉인이야. 틈이 왜 그대로인지는 속봉인에서 알게 돼."
            },
            {
              who: "hangyeol",
              text: "마루 교수가 그랬어. 겉봉인 다섯 고리를 다 풀면 관문이 반쯤 열린다고."
            },
            {
              who: "hangyeol",
              text: "서두르지 말자. 다이얼은 계수 하나만 받으니까."
            }
          ],
          hotspots: [
            {
              id: "vault",
              x: 50,
              y: 44,
              label: "관문 다이얼",
              icon: "▣",
              lines: [
                {
                  who: "narr",
                  text: "관문 한가운데 놋쇠 다이얼. 0부터 9까지 있고, 계수 하나만 받는다."
                },
                {
                  who: "hangyeol",
                  text: "a√b 꼴로 고친 다음 a를 넣는 거야. b가 가장 작은 자연수가 되게 정리한 뒤에."
                },
                {
                  who: "soyul",
                  text: "b가 작아야 하는 이유가 있어?"
                },
                {
                  who: "hangyeol",
                  text: "b가 가장 작아야 제일 간단한 꼴이야. 근호 안에서 더 꺼낼 제곱수가 없을 때까지 정리해."
                }
              ],
              found: "관문 다이얼 — 0~9. a√b에서 a만 넣는다."
            },
            {
              id: "scratches",
              x: 34,
              y: 78,
              label: "긁힌 자국",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "바닥의 긁힌 자국. 숫자 하나가 새겨져 있지만, 누가 발로 문질러 지워 읽히지 않는다."
                },
                {
                  who: "hangyeol",
                  text: "계산이 맞아야 이 자국이 읽혀. 검산할 때만 보여."
                },
                {
                  who: "soyul",
                  text: "먼저 보면 안 되는 거야?"
                },
                {
                  who: "hangyeol",
                  text: "먼저 보면 계산을 안 하게 돼. 순서대로 해."
                }
              ],
              found: "긁힌 자국 — 계산이 맞은 뒤에만 읽힌다. 검산용."
            },
            {
              id: "cutter",
              x: 72,
              y: 66,
              label: "돌 자르는 틀",
              icon: "▭",
              lines: [
                {
                  who: "narr",
                  text: "돌을 자르는 틀. 옆면에 관문 번호가 찍혀 있다. 번져서 안 읽힌다."
                },
                {
                  who: "hangyeol",
                  text: "관문 번호가 다이얼 번호와 같은 수야. 두 자리가 같은 수를 가리키면 그게 답이야."
                },
                {
                  who: "soyul",
                  text: "같은 수를 두 군데로 확인하는 건가?"
                },
                {
                  who: "hangyeol",
                  text: "검산. 한 번은 계산으로, 한 번은 물건으로 확인하는 거야."
                }
              ],
              found: "돌 자르는 틀 — 옆면의 번호가 관문 다이얼 번호와 같은 수."
            },
            {
              id: "proofMargin",
              x: 22,
              y: 52,
              label: "관문 안쪽 표시",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "관문 틈 안쪽에 붉은 표시 세 개가 보인다. 관문의 안쪽 벽에 그어진 자국이다."
                },
                {
                  who: "hangyeol",
                  text: "세 개다. 세 군데."
                },
                {
                  who: "soyul",
                  text: "네가 그린 거야?"
                },
                {
                  who: "hangyeol",
                  text: "아니. 누가 미리 그려 뒀어. 나보다 정확하게. …12년 전 견습생이 남긴 표시 같아."
                }
              ],
              found: "관문 안쪽 표시 — 붉은 자국 셋. 12년 전 누가 그려 둔 자리."
            }
          ],
          gate: {
            clues: [
              "vault",
              "scratches",
              "cutter"
            ],
            nudge: [
              {
                who: "hangyeol",
                text: "관문 다이얼, 바닥의 긁힌 자국, 돌 자르는 틀. 셋을 봐."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 남아 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "제곱근의 관문",
            sub: "THE GATE OF SQUARE ROOTS",
            icon: "▣",
            lead: "근호를 정리해 a√b 꼴로 만들고, 마지막에 관문 다이얼에 계수를 넣으세요. 다이얼이 틀리면 관문은 열리지 않고, 안쪽의 속봉인도 드러나지 않아요.",
            steps: [
              {
                type: "fields",
                lead: "√72를 a√b 꼴로. b는 가장 작은 자연수예요.",
                fields: [
                  {
                    key: "a",
                    kind: "rad",
                    label: "√72",
                    answer: K.a6s2,
                    traps: {
                      "2√18": {
                        who: "hangyeol",
                        text: "근호 안에서 제일 큰 제곱수 36을 빼내. √72=√(36×2)=6√2."
                      },
                      "3√8": {
                        who: "hangyeol",
                        text: "8 안에 4가 아직 있어. 4를 꺼내면 2가 하나 더 나와서 6√2야."
                      },
                      "6√3": {
                        who: "harin",
                        text: "36×2잖아. 36×3이 아니야."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "72를 가장 큰 제곱수하고 나머지의 곱으로 쪼개. 36×2."
                }
              },
              {
                type: "fields",
                lead: "√12 + √27 — 근호 안 수를 더하는 게 아니에요.",
                fields: [
                  {
                    key: "b",
                    kind: "rad",
                    label: "√12 + √27",
                    answer: K.a5s3,
                    traps: {
                      "√39": {
                        who: "hangyeol",
                        text: "근호 안 숫자를 더하는 게 아니야. 2√3+3√3=5√3."
                      },
                      "5√5": {
                        who: "harin",
                        text: "근호가 다른 것 같지만, 12는 4×3, 27은 9×3이라 근호 안이 둘 다 3이 돼."
                      },
                      "√15": {
                        who: "hangyeol",
                        text: "안쪽 수끼리 더하는 거 아니지. 하나씩 정리하고, 근호가 같아진 것끼리 더하는 거야."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "우선 둘 다 a√b 꼴로 고쳐. 근호 안이 같아지면 그다음에 더하라고."
                }
              },
              {
                type: "fields",
                lead: "√50 − √18 — 이번엔 뺄셈이에요.",
                fields: [
                  {
                    key: "c",
                    kind: "rad",
                    label: "√50 − √18",
                    answer: K.a2s2,
                    traps: {
                      "√32": {
                        who: "hangyeol",
                        text: "5√2−3√2=2√2. 근호 안끼리 빼는 게 아니야."
                      },
                      "8√2": {
                        who: "harin",
                        text: "5−3은 2야. 더하지 말고 빼."
                      },
                      "2√32": {
                        who: "hangyeol",
                        text: "근호 안은 그대로 2야. 안쪽 수를 계산한 게 아니거든."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "√50=5√2, √18=3√2. 근호가 같으니 계수끼리 빼면 돼."
                }
              },
              {
                type: "fields",
                lead: "4/√2 — 분모의 근호를 없애요. 분자와 분모에 같은 수를 곱해요.",
                fields: [
                  {
                    key: "d",
                    kind: "rat",
                    label: "4/√2 (분모의 유리화)",
                    answer: K.a2s2,
                    traps: {
                      "4√2": {
                        who: "hangyeol",
                        text: "분모·분자에 √2를 곱하면 분모가 2, 분자가 4√2야. 약분하면 2√2고."
                      },
                      "2/√2": {
                        who: "hangyeol",
                        text: "분자만 반으로 줄였어. 분모·분자에 √2를 곱한 뒤에 약분해."
                      },
                      "2√2/2": {
                        who: "harin",
                        text: "분모가 2인데 약분을 안 했어. 4√2÷2=2√2잖아."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "분모에 √2를 곱하면 분자에도 √2를 곱해. 그다음에 약분하고."
                }
              },
              {
                type: "dial",
                lead: "마지막. 관문 다이얼에 넣을 수는 √72의 계수 a예요. 근호 안 수는 빈터에 남겨 두고, 다이얼에는 계수만 넣어요.",
                prompt: "관문 다이얼 번호 = √72의 계수",
                answer: K.a6,
                traps: {
                  "2": {
                    who: "hangyeol",
                    text: "관문은 √72를 정리한 계수만 받아. 근호 안 2는 계수가 아니야."
                  },
                  "7": {
                    who: "harin",
                    text: "7은 72의 앞자리잖아. 계수는 정리하고 나서 나와."
                  },
                  "9": {
                    who: "hangyeol",
                    text: "9는 72의 약수지만 가장 큰 제곱수가 아니야. 72=36×2이니까 36을 써야 계수가 6이 돼."
                  }
                },
                done: {
                  who: "hangyeol",
                  text: "6이야. 36의 양의 제곱근."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "근호 안은 제일 큰 제곱수부터 쪼개. 36, 25, 16 순으로."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "√72=6√2고, √12+√27=5√3, √50−√18=2√2, 4/√2=2√2야."
              },
              {
                who: "soyul",
                text: "다이얼에 넣을 건 6이야."
              },
              {
                who: "hangyeol",
                text: "√72의 계수는 6."
              },
              {
                who: "narr",
                text: "(다이얼이 여섯 칸 돌아간다. 관문의 얼음이 반쯤 녹으며 안쪽으로 젖혀진다.)"
              },
              {
                who: "narr",
                text: "(관문 안쪽 돌벽에 6이 새겨져 있다. 다이얼 바로 옆이다.)"
              },
              {
                who: "narr",
                text: "(그런데 틈은 그대로다. 관문 안쪽 벽에 붉은 표시 세 개가 보인다.)"
              },
              {
                who: "soyul",
                text: "관문이… 반만 열렸어."
              },
              {
                who: "hangyeol",
                text: "응. 틈은 √2만큼 그대로 벌어져 있어. 속봉인이 남았다는 뜻이지."
              },
              {
                who: "narr",
                text: "(관문 안쪽에서 찬 바람이 흘러나온다. 누군가 서 있던 자리처럼 보인다.)"
              }
            ],
            explanation: `              <h4>a√b 꼴로 정리하기 · 분모의 유리화</h4>
              <p>근호 안에 제곱수가 있으면 그 제곱근을 근호 밖으로 꺼냅니다.</p>
              <ul>
                <li>√72 = √(36×2) = <b>6√2</b> — 36은 72 안의 가장 큰 제곱수입니다.</li>
                <li>√12 + √27 = 2√3 + 3√3 = <b>5√3</b> — 근호 안이 같아진 뒤 계수끼리 더합니다.</li>
                <li>√50 − √18 = 5√2 − 3√2 = <b>2√2</b></li>
                <li>4/√2 = (4×√2)/(√2×√2) = 4√2/2 = <b>2√2</b></li>
              </ul>
              <p>√12+√27을 √39로 적는 것은 근호 안 수를 그대로 더한 것입니다. 근호 안 수가 다르면 먼저
              a√b 꼴로 정리해서 근호 안을 같게 만듭니다.</p>
              <p>분모의 유리화는 분모의 근호를 없애는 일입니다. 분모에 √2를 곱했으면 분자에도 √2를 곱하고,
              끝에서 약분합니다. 4/√2를 4√2로 두면 4√2/2에서 분모 2를 떼어 낸 셈이라, 원래 값의 두 배가 됩니다.</p>
              <p class="answer-line">정답 — 6√2 · 5√3 · 2√2 · 2√2 · 관문 다이얼 6</p>`
          },
          hints: [
            "관문은 계수 하나만 받아요. 네 칸을 차례로 정리하고, 마지막에 다이얼을 돌려요.",
            "근호 안을 가장 큰 제곱수와 나머지의 곱으로 쪼개요. 큰 제곱수부터 보면 안에 남는 게 작아져요.",
            "긁힌 자국과 돌 자르는 틀 번호는 계산이 맞은 뒤 검산에만 써요. 넷째 칸 4/√2의 분모를 다시 봐요."
          ],
          next: null
        }
      ],
      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "반쯤 열린 관문",
        bg: "./assets/img/ending-normal-1.jpg",
        cuts: [
          {
            bg: "./assets/img/ending-normal-1.jpg",
            caption: "관문의 얼음이 반쯤 녹는다. 그러나 틈은 √2만큼 그대로 벌어져 있다."
          },
          {
            bg: "./assets/img/ending-normal-2.jpg",
            caption: "관문 안쪽, 12년 전 누가 적다 만 1.4가 희미하게 남아 있다."
          }
        ],
        letterTitle: "마루 교수의 제곱 정원 실습 쪽지",
        letter: [
          "제곱 정원 실습을 마친 세 견습생에게 — 마루",
          "",
          "겉봉인 다섯 고리를 풀었다. 눈은 읽고, 손은 재고, 입은 이름을 불렀다.",
          "제곱근과 무리수로 정원의 얼음이 반쯤 녹았다.",
          "그러나 제곱근의 관문은 반쯤만 열렸다. 틈은 √2만큼 그대로다. 속봉인이다.",
          "초대 교장이 '수식을 제대로 아는 자만 대종을 깨우게' 심어 둔 함정 각인은 정답처럼 보인다.",
          "관문 안쪽으로 이어 읽어라. 틀린 룬은 부끄러운 게 아니야. 틀린 걸 못 보고 넘기는 게 부끄러운 거야."
        ],
        note: "겉봉인 다섯 고리는 모두 풀렸다. 그러나 제곱근의 관문은 반쯤 열려 있고, 틈은 √2만큼 벌어진 채 남아 있다. 12년 전 누군가 연필로 1.4를 적고 멈춘 자리다. 관문 안쪽 돌벽에는 붉은 표시 세 개가 있다. 속봉인은 초대 교장이 심어 둔 함정 각인이었고, 12년 전 그 표시를 남긴 이가 이 정원의 진실을 알고 있다. 별하는 '틈을 닫아야 관문이 다 열린다고 했잖아. 그럼 이제 뭘 재야 해?'라고 물었고, 해든은 돌벽 안쪽을 가리켰다.",
        outro: "관문의 얼음이 반쯤 녹고, 대종의 열일곱 번째 톱니가 천천히 제자리를 향해 돌기 시작했다. 묵 할아버지는 '얼음은 맞는 수가 쓰일 때까지 기다리는 거란다'고 웃었고, 마루 교수는 다음 교시 종이 울리기 전에 돌아오라고 이르렀다. 세 사람이 관문 틈을 들여다본다. 틈은 √2만큼 그대로 벌어져 있고, 그 안쪽 어둠에서 흰 가면을 쓴 남자의 그림자가 다가오고 있었다. 12년 전 누가 적다 만 1.4가 관문 안쪽 돌벽에 희미하게 남아 있었다."
      },
      recap: [
        {
          title: "제곱근의 뜻과 개수",
          body: "x²=a일 때 x는 a의 제곱근. 양수 a의 제곱근은 ± 두 개. 화단의 한 변은 양의 것 하나."
        },
        {
          title: "근호의 윗줄",
          body: "덮개 돌이 어디까지 덮는지가 계산 순서를 정한다. √(16+9)=5, √16+9=13."
        },
        {
          title: "제곱과 근호",
          body: "(√7)²=7, √((−3)²)=3. 근호를 벗긴 값은 0 이상. √16=4."
        },
        {
          title: "무리수",
          body: "분수로 나타낼 수 없는 수. √2는 1.4와 다르고, 수직선 위에 정확한 자리가 있다."
        },
        {
          title: "근호의 계산",
          body: "√a×√b=√(ab), √a÷√b=√(a/b). √18=3√2, √72=6√2, 4/√2=2√2."
        }
      ]
    },
    "2": {
      key: 2,
      label: "STAGE 2",
      name: "2단계 · 속봉인 다섯 겹",
      shortName: "속봉인 다섯 겹",
      tagline: "속봉인 함정 각인 → 진엔딩",
      start: {
        kicker: "STAGE 2 · 속봉인 다섯 겹",
        name: "거꾸로 선 덮개 돌",
        topic: "근호가 가리키는 것"
      },
      finale: {
        kicker: "TRUE · 속봉인 다섯 겹",
        name: "관문의 마지막 돌",
        topic: "1.4가 아니라 √2"
      },
      rooms: [
        {
          id: "s2r1",
          no: "01",
          name: "거꾸로 선 덮개 돌",
          nameEn: "THE INVERTED COVER STONE",
          topic: "√((−a)²)와 ±",
          clock: "속봉인 ①",
          bg: "./assets/img/room-roof.jpg",
          enter: [
            {
              who: "narr",
              text: "(관문 틈을 지나 안쪽으로 들어선다. 눈앞은 또 그 돌벽. 덮개 돌이 떨어져 거꾸로 박혀 있다.)"
            },
            {
              who: "hangyeol",
              text: "속봉인이다. 아까는 겉봉인, 이번엔 관문 안쪽의 함정 각인을 읽는 거야."
            },
            {
              who: "narr",
              text: "(벽 너머 그늘에서 남자가 걸어 나온다. 흰 가면을 쓴 채다. 12년 전 실종된 선배, 베일이다.)"
            },
            {
              who: "soyul",
              text: "베일… 선배?"
            },
            {
              who: "veil",
              text: "중층의 시험관 노릇은 끝났다. 이제는 내가 막지 않는다. 가면을 벗는 건 대종이 안전하게 울릴 때다."
            },
            {
              who: "harin",
              text: "이번엔 막으러 온 거 아니죠?"
            },
            {
              who: "veil",
              text: "아니. 너희가 문을 연 이상, 나는 더 막지 않는다."
            },
            {
              who: "veil",
              text: "다만 경고는 그대로다. 대종을 다시 울리면, 아카데미가 얼음처럼 깨진다."
            },
            {
              who: "hangyeol",
              text: "…그 경고, 아직 취소 안 한 거군요."
            },
            {
              who: "veil",
              text: "취소할 근거를 아직 못 찾았다."
            },
            {
              who: "veil",
              text: "이 관문의 속봉인은 초대 교장이 심었다. 내가 덧얹지는 않았다."
            },
            {
              who: "veil",
              text: "대신 미리 표시를 해 뒀지. 붉은 표시 세 개. 12년 전 내가 걸린 자리다."
            },
            {
              who: "soyul",
              text: "선배가 그렸어요? 그럼 도와주는 거네요!"
            },
            {
              who: "veil",
              text: "도와준다고 한 적 없다. 다만 같은 곳에서 두 번 틀리긴 싫어서."
            },
            {
              who: "hangyeol",
              text: "…12년 전에도 여기 온 견습생이 선배였군요. 문턱의 분필 그림도, 1.4 점도."
            },
            {
              who: "veil",
              text: "그랬다. 나는 그때 끝까지 재지 못했다."
            },
            {
              who: "veil",
              text: "그 함정에 걸렸다고 생각하면 직접 대답해 주지. …틀린 줄은 내가 제일 잘 알 테니까."
            },
            {
              who: "narr",
              text: "(베일이 벽에 기대어 선다. 덮개 돌이 거꾸로 박힌 벽에는 함정 각인이 새겨져 있다.)"
            },
            {
              who: "narr",
              text: "(벽의 각인은 「무리수는 값을 매길 수 없으니 자리도 없다」부터 시작된다.)"
            },
            {
              who: "hangyeol",
              text: "첫 줄부터 함정이야. 덮개 돌이 거꾸로 박혀 부호도 뒤집혀 보인다."
            },
            {
              who: "soyul",
              text: "에이, 일단 거꾸로 읽어 볼게. −7이 맞는 것 같은데."
            },
            {
              who: "hangyeol",
              text: "제곱하고 나서 근호를 벗기면 남는 건 부호가 아니라 크기야. 천천히 하자."
            }
          ],
          hotspots: [
            {
              id: "flipped",
              x: 46,
              y: 38,
              label: "거꾸로 선 덮개 돌",
              icon: "▫",
              lines: [
                {
                  who: "narr",
                  text: "거꾸로 박힌 덮개 돌. 글자가 거울에 비친 것처럼 보인다."
                },
                {
                  who: "hangyeol",
                  text: "거꾸로 읽으면 −7이 맞아 보여. 하지만 제곱이 먼저야."
                },
                {
                  who: "harin",
                  text: "거꾸로 읽는 건 자신 있는데. 거울에 비춰서 뒤집어 볼까?"
                },
                {
                  who: "hangyeol",
                  text: "…거울처럼 읽으면 부호만 보인다. 순서를 봐. 제곱이 먼저고, 근호가 나중이다."
                }
              ],
              found: "거꾸로 선 덮개 돌 — 부호가 뒤집혀 보인다. 제곱이 먼저라는 걸 잊지 않는다."
            },
            {
              id: "pencil2",
              x: 70,
              y: 60,
              label: "첫째 붉은 표시",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "돌벽에 새긴 함정 각인 첫째 줄. 「무리수는 값을 매길 수 없으니 자리도 없다.」"
                },
                {
                  who: "narr",
                  text: "그 옆에 붉은 표시가 하나. 베일이 손가락으로 그 자리를 짚는다."
                },
                {
                  who: "veil",
                  text: "첫 번째 표시. 내가 12년 전에 여기서 걸렸다."
                },
                {
                  who: "veil",
                  text: "무리수는 값이 없는 게 아니다. 자리는 있다. 다만 끝이 안 보일 뿐이다."
                },
                {
                  who: "soyul",
                  text: "그럼 이 줄은 처음부터 틀린 거네."
                },
                {
                  who: "hangyeol",
                  text: "응. 무리수도 수직선 위에 자리가 있다. 아까 오솔길에서 찍었잖아."
                }
              ],
              found: "첫째 붉은 표시 — '무리수는 자리가 없다'는 함정 각인. 12년 전 베일이 걸린 자리."
            },
            {
              id: "roofMark2",
              x: 28,
              y: 58,
              label: "덮개 돌의 홈",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "함정 각인 둘째 줄. 덮개 돌의 홈이 16에서 멈춘 채 박혀 있다."
                },
                {
                  who: "veil",
                  text: "16만 덮은 자리. 12년 전 내가 여기서 멈췄다."
                },
                {
                  who: "soyul",
                  text: "그래서 13이 나온 거군요."
                },
                {
                  who: "veil",
                  text: "그래. 덮개 돌 하나가 계산 하나를 통째로 바꿨다."
                },
                {
                  who: "hangyeol",
                  text: "새김 벽의 ∧는 9를 안에 넣으라는 표시였고. 이 함정 각인은 거기서 멈춘 거야."
                }
              ],
              found: "덮개 돌의 홈 — 12년 전 베일이 16에서 멈췄다. 그래서 13."
            },
            {
              id: "inkSmell",
              x: 82,
              y: 40,
              label: "젖은 발자국",
              icon: "◉",
              lines: [
                {
                  who: "narr",
                  text: "돌바닥에 젖은 발자국이 옅게 남아 있다. 금방 누가 다녀간 것 같다."
                },
                {
                  who: "hangyeol",
                  text: "…방금 여기 선 사람 것 같아. 방금 서 있던 가면의 선배."
                },
                {
                  who: "harin",
                  text: "베일 선배? 계속 여기 있었던 거 아니에요?"
                },
                {
                  who: "veil",
                  text: "12년 전 이 정원에서 문을 닫고 나왔다. 그 뒤로는 중층에 있었다."
                },
                {
                  who: "soyul",
                  text: "그럼 아까는 왜 안 보였어요?"
                },
                {
                  who: "veil",
                  text: "너희가 이 문을 열 때까지는, 여기서 말할 이유가 없었다."
                },
                {
                  who: "veil",
                  text: "그 이야기는 관문을 다 연 다음에 해도 늦지 않는다."
                }
              ],
              found: "젖은 발자국 — 방금 누가 다녀갔다. 방금 서 있던 가면의 선배."
            }
          ],
          gate: {
            clues: [
              "flipped",
              "pencil2",
              "roofMark2"
            ],
            nudge: [
              {
                who: "hangyeol",
                text: "거꾸로 선 덮개 돌, 첫째 붉은 표시, 덮개 돌의 홈. 셋부터 보자."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 남아 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "거꾸로 선 덮개 돌",
            sub: "THE INVERTED COVER STONE",
            icon: "▫",
            lead: "제곱한 뒤 근호를 벗기면 무엇이 남는지 확인하세요. 부호가 아니라 크기가 남습니다. 부호를 다시 뒤집으면 관문의 틈이 한 겹 더 얼어붙고, 12년 전 함정 각인이 그대로 남아요.",
            steps: [
              {
                type: "fields",
                lead: "√((−7)²) — 괄호 안을 먼저 계산해요.",
                fields: [
                  {
                    key: "a",
                    label: "√((−7)²)의 값",
                    example: "예: 6",
                    width: 4,
                    answer: K.a7,
                    traps: {
                      "49": {
                        who: "harin",
                        text: "49는 (−7)²잖아. 근호를 아직 안 벗긴 거야."
                      },
                      "-7": {
                        who: "veil",
                        text: "부호가 아니라 크기가 남지. 근호를 벗긴 값은 0 이상이다."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "(−7)²=49. √49는 양의 제곱근 하나지."
                }
              },
              {
                type: "fields",
                lead: "√25의 값 — 근호 기호가 가리키는 것 하나예요.",
                fields: [
                  {
                    key: "b",
                    label: "√25의 값",
                    example: "예: 6",
                    width: 4,
                    answer: K.a5,
                    traps: {
                      "25": {
                        who: "harin",
                        text: "25는 안쪽 수잖아. 근호를 벗긴 값이 아니지."
                      },
                      "±5": {
                        who: "hangyeol",
                        text: "근호는 양의 제곱근 하나야. ±는 '25의 제곱근'을 물을 때만 쓰고."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "근호가 가리키는 건 양의 제곱근 하나야."
                }
              },
              {
                type: "pm",
                lead: "이번에는 근호가 없어요. √25가 아니라 '25의 제곱근'을 물어요. 물음이 다르면 답도 달라져요.",
                prompt: "25의 제곱근 (근호 없이)",
                answer: K.apm5,
                traps: {
                  "5": {
                    who: "veil",
                    text: "제곱해서 25가 되는 수는 두 개다. 근호가 없으니까 둘 다 적어라."
                  },
                  "-5": {
                    who: "harin",
                    text: "−5만 적으면 반쪽이야. 둘 다 제곱근인데."
                  }
                },
                done: {
                  who: "hangyeol",
                  text: "25의 제곱근은 ±5고, √25는 5. 같은 수를 다르게 묻고 있는 거야."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "근호가 있는지 없는지부터 봐. 물음이 다르면 답도 달라."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "√((−7)²)=7이고 √25=5, 25의 제곱근은 ±5."
              },
              {
                who: "harin",
                text: "둘 다 5인데, 하나는 두 개네."
              },
              {
                who: "veil",
                text: "근호가 하나만 가리키기 때문이다. 12년 전 나는 그 하나를 둘로 셌지."
              },
              {
                who: "narr",
                text: "(거꾸로 박힌 덮개 돌이 제자리로 돌아간다. 홈들이 철컥철컥 맞물린다.)"
              },
              {
                who: "narr",
                text: "(돌벽 옆, 붉은 표시가 둘 있는 방으로 가는 문이 열린다.)"
              }
            ],
            explanation: `              <h4>함정 — 근호가 가리키는 것</h4>
              <p><b>√25</b>는 25의 양의 제곱근 하나, 즉 <b>5</b>입니다. 근호 기호 앞에 부호가 없으면 양수입니다.</p>
              <p><b>25의 제곱근</b>은 제곱해서 25가 되는 수 모두, 즉 <b>±5</b>입니다.</p>
              <p>√((−7)²)은 (−7)²=49를 먼저 계산하고 √49=7입니다. 제곱이 안쪽의 부호를 지우고,
              근호는 양의 값만 남깁니다. 결과가 −7이 되는 경우는 −√49처럼 근호 앞에 부호가 붙은 때뿐입니다.</p>
              <p>초대 교장의 함정 각인은 이 두 물음을 섞었습니다. "무리수는 값이 없다"는 말도, "근호는 둘 다 가리킨다"는
              말도 같은 자리에서 틀렸습니다. 12년 전 베일이 여기서 걸렸습니다.</p>
              <p class="answer-line">정답 — 7 · 5 · ±5</p>`
          },
          hints: [
            "제곱을 먼저 하고, 그다음 근호를 벗겨요. 근호를 벗긴 값의 부호를 봐요.",
            "근호가 있는 식과 '~의 제곱근'은 다른 물음이에요. 몇 개를 묻는지 확인해요.",
            "덮개 돌의 홈을 봐요. 12년 전 베일이 어디서 멈췄는지 남아 있어요. 같은 실수가 이 방의 함정이에요."
          ],
          next: "s2r2"
        },
        {
          id: "s2r2",
          no: "02",
          name: "겹친 룬",
          nameEn: "THE OVERLAID RUNES",
          topic: "근호의 곱셈·나눗셈 함정",
          clock: "속봉인 ②",
          bg: "./assets/img/room-plate.jpg",
          enter: [
            {
              who: "narr",
              text: "(벽 너머 방. 바닥 돌에 룬이 두 겹으로 새겨져 있다. 같은 자리를 두 번 새긴 것이다.)"
            },
            {
              who: "hangyeol",
              text: "겹쳐 새긴 룬이야. 함정 각인이 두 번 덧새겨진 자리다."
            },
            {
              who: "soyul",
              text: "두 번 새기면 어떻게 되는데?"
            },
            {
              who: "hangyeol",
              text: "번져 버려. 어느 쪽이 맞는지 돌이 말해 주질 않아."
            },
            {
              who: "narr",
              text: "(바닥 돌에 √2×√18과 √20이 나란히 새겨져 있다.)"
            },
            {
              who: "harin",
              text: "√20? 안쪽 숫자끼리 더한 것 같은데?"
            },
            {
              who: "hangyeol",
              text: "곱할 때는 안쪽끼리 곱해. √20은 안쪽끼리 더한 값이야. 함정 각인도 같은 자리에서 멈췄어."
            },
            {
              who: "hangyeol",
              text: "그리고 나눗셈은 한 번 더 벗겨야 돼. √4에서 멈추면 안 되고."
            },
            {
              who: "veil",
              text: "두 번째 붉은 표시도 내가 그렸다. 나는 두 번 다 한 걸음 일찍 멈췄지."
            }
          ],
          hotspots: [
            {
              id: "overprint",
              x: 48,
              y: 40,
              label: "겹쳐 새긴 자리",
              icon: "▫",
              lines: [
                {
                  who: "narr",
                  text: "같은 자리에 두 번 새겨 글씨가 번졌다. √2×√18과 √20."
                },
                {
                  who: "hangyeol",
                  text: "곱하면 √36이지. 36의 양의 제곱근은 6이고."
                },
                {
                  who: "soyul",
                  text: "근데 √20은 뭐야?"
                },
                {
                  who: "hangyeol",
                  text: "안쪽을 더한 값이야. 곱셈으로는 나올 수 없는 수거든."
                }
              ],
              found: "겹쳐 새긴 자리 — √2×√18과 √20. 곱하면 √36=6."
            },
            {
              id: "divided",
              x: 70,
              y: 64,
              label: "나눗셈 룬",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "√24÷√6. 옆에 4라고 새겨져 있다. 누가 여기서 멈췄다."
                },
                {
                  who: "hangyeol",
                  text: "24÷6=4. 근데 이 4는 근호 안 값이야. 근호를 벗겨야 돼."
                },
                {
                  who: "soyul",
                  text: "4에서 멈추면 안 되는 거야?"
                },
                {
                  who: "hangyeol",
                  text: "√4=2야. 멈춘 자리가 답이 아니지."
                }
              ],
              found: "나눗셈 룬 — √24÷√6=√4. 4에서 멈추면 안 된다."
            },
            {
              id: "weight2",
              x: 26,
              y: 66,
              label: "룬의 무게",
              icon: "◉",
              lines: [
                {
                  who: "narr",
                  text: "겹친 룬에 손을 대 본다. 아직 정리가 덜 된 무게가 느껴진다."
                },
                {
                  who: "hangyeol",
                  text: "6은 가볍고 √36은 무거워. 같은 값인데 손이 먼저 알아채."
                },
                {
                  who: "soyul",
                  text: "손이 알아?"
                },
                {
                  who: "hangyeol",
                  text: "계산이 손에 익으면 손이 먼저 느껴. 오늘은 아직 눈으로 봐."
                }
              ],
              found: "룬의 무게 — √36은 무겁고 6은 가볍다. 정리 전과 후."
            },
            {
              id: "redCircle",
              x: 84,
              y: 44,
              label: "둘째 붉은 표시",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "돌벽에 붉은 표시가 하나 더. 이 방의 계산 자리다."
                },
                {
                  who: "veil",
                  text: "두 번째 표시. 세 개 중 둘째다."
                },
                {
                  who: "harin",
                  text: "틀린 자리를 왜 표시해 둔 거예요?"
                },
                {
                  who: "veil",
                  text: "고치고 싶었겠지. 그 마음은 나도 안다."
                }
              ],
              found: "둘째 붉은 표시 — 베일이 표시한 두 번째 틀린 자리."
            }
          ],
          gate: {
            clues: [
              "overprint",
              "divided",
              "weight2"
            ],
            nudge: [
              {
                who: "hangyeol",
                text: "겹쳐 새긴 자리, 나눗셈 룬, 룬의 무게. 셋부터 보자."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 남아 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "겹친 룬",
            sub: "THE OVERLAID RUNES",
            icon: "▫",
            lead: "곱하면 근호 안끼리 곱하고, 나누면 근호 안끼리 나눕니다. 끝까지 벗기세요. 한 걸음 일찍 멈추면 함정 각인이 그대로 남고, 관문 틈이 한 겹 더 얼어붙어요.",
            steps: [
              {
                type: "fields",
                lead: "√2 × √18",
                fields: [
                  {
                    key: "a",
                    kind: "rad",
                    label: "√2 × √18",
                    answer: K.a6,
                    traps: {
                      "√20": {
                        who: "veil",
                        text: "안쪽끼리 곱하면 √36이다. 36의 양의 제곱근은 6이고."
                      },
                      "√36": {
                        who: "harin",
                        text: "√36까지 오긴 했네. 36은 6의 제곱이잖아."
                      },
                      "2√9": {
                        who: "hangyeol",
                        text: "2√9는 아직 근호 안에 제곱수가 남아 있어. 근호를 다 벗기기 전 꼴은 정리된 게 아니야."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "근호 안끼리 곱하라고. 2×18=36."
                }
              },
              {
                type: "fields",
                lead: "√24 ÷ √6",
                fields: [
                  {
                    key: "b",
                    kind: "rad",
                    label: "√24 ÷ √6",
                    answer: K.a2,
                    traps: {
                      "4": {
                        who: "veil",
                        text: "√(24÷6)=√4=2다. 나눈 값에서 근호를 한 번 더 벗기는 거야."
                      },
                      "√4": {
                        who: "harin",
                        text: "√4는 아직 근호 안에 제곱수가 남아 있잖아."
                      },
                      "2√6": {
                        who: "hangyeol",
                        text: "24÷6=4. 근호 안에 6은 안 남아."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "24÷6=4. 이제 4의 양의 제곱근을 구하면 돼."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "곱셈·나눗셈은 근호 안에서 하고, 마지막에 근호를 벗겨."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "√2×√18=6, √24÷√6=2. 이렇게 되는 거야."
              },
              {
                who: "soyul",
                text: "√20도 4도, 다 안쪽에서 멈춰 버린 수네."
              },
              {
                who: "veil",
                text: "그래. 나는 두 번 다 한 걸음 일찍 멈췄다."
              },
              {
                who: "narr",
                text: "(겹친 룬이 한 장으로 겹쳐지며 떨어진다. 번져 있던 자리가 깨끗해진다.)"
              },
              {
                who: "narr",
                text: "(관문 안쪽, 돌 자르는 틀 옆으로 가는 문이 열린다.)"
              }
            ],
            explanation: `              <h4>함정 — 안쪽끼리 더하기, 근호 벗기기를 잊기</h4>
              <p>√2 × √18 = √(2×18) = √36 = <b>6</b>입니다. √20은 2+18을 계산한 값으로,
              곱셈의 결과가 아닙니다.</p>
              <p>√24 ÷ √6 = √(24÷6) = √4 = <b>2</b>입니다. 4는 근호 안의 값이므로
              여기서 멈추면 정리가 끝나지 않은 것입니다.</p>
              <p>두 함정 모두 <b>한 걸음 일찍 멈추는</b> 실수입니다. 곱셈·나눗셈을 한 뒤에는
              반드시 근호를 벗길 수 있는지 확인합니다. 12년 전 베일도 두 번 다 여기서 멈췄습니다.</p>
              <p class="answer-line">정답 — 6 · 2</p>`
          },
          hints: [
            "곱할 때는 근호 안끼리 곱해요. 더하지 않아요. 2×18을 계산해 보세요.",
            "36은 어떤 수의 제곱이에요? 나눗셈도 √(24÷6)으로 놓고 봐요.",
            "룬의 무게를 봐요. √36은 무겁고 6은 가벼워요. 같은 값이면 가벼운 쪽으로 적어요."
          ],
          next: "s2r3"
        },
        {
          id: "s2r3",
          no: "03",
          name: "남은 분모",
          nameEn: "THE REMAINING DENOMINATOR",
          topic: "분모의 유리화",
          clock: "속봉인 ③",
          bg: "./assets/img/room-vault.jpg",
          enter: [
            {
              who: "narr",
              text: "(돌 자르는 틀 옆방. 돌판 위에 식이 새겨져 있다. 1/√3.)"
            },
            {
              who: "hangyeol",
              text: "분모에 근호가 남아 있네. 관문은 이런 수를 값으로 안 받아."
            },
            {
              who: "soyul",
              text: "왜?"
            },
            {
              who: "hangyeol",
              text: "분모에 근호가 있으면 값을 재기가 어려워. 분모를 정수로 만드는 거야."
            },
            {
              who: "narr",
              text: "(1/√3 옆에 √3이라고 새겨져 있다. 누가 한 번에 지나간 자리.)"
            },
            {
              who: "harin",
              text: "√3은 분모가 아예 없잖아?"
            },
            {
              who: "hangyeol",
              text: "분모를 없앤 게 아니라 분모를 1로 만든 거야. 그건 유리화가 아니고."
            },
            {
              who: "veil",
              text: "세 번째 표시는 6/√2에 있다. 12년 전 내가 분모를 지워 버린 자리다."
            },
            {
              who: "soyul",
              text: "선배도 틀리시는군요…"
            },
            {
              who: "veil",
              text: "틀리는 게 부끄러운 게 아니라고, 마루가 가르치지 않았나."
            }
          ],
          hotspots: [
            {
              id: "oneOverRoot3",
              x: 46,
              y: 40,
              label: "1/√3 돌",
              icon: "▫",
              lines: [
                {
                  who: "narr",
                  text: "돌판에 새긴 1/√3. 분모에 근호가 있다. 오른쪽 여백에 √3."
                },
                {
                  who: "hangyeol",
                  text: "분모와 분자에 √3을 곱하면 분모가 3이 돼. √3×√3=3이니까."
                },
                {
                  who: "soyul",
                  text: "그럼 분자는 √3이 되는 거네."
                },
                {
                  who: "hangyeol",
                  text: "그래서 분모가 정수 3이 되고, 분자에 근호가 남은 꼴이야. 분모의 근호가 사라졌지."
                }
              ],
              found: "1/√3 — 분모·분자에 √3을 곱하면 분모가 3이 된다. 분모의 근호가 사라진다."
            },
            {
              id: "sixOverRoot2",
              x: 66,
              y: 62,
              label: "6/√2 돌",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "자르는 틀 옆면에 6/√2. 그 옆에 6√2라고 큼직하게 새겨져 있다."
                },
                {
                  who: "hangyeol",
                  text: "분모·분자에 √2를 곱하면 분모가 2, 분자가 6√2가 돼. 이제 정수끼리 약분만 남았어."
                },
                {
                  who: "soyul",
                  text: "근데 6√2는 뭐야?"
                },
                {
                  who: "hangyeol",
                  text: "분모를 1로 만든 값이야. 약분을 안 했거든."
                }
              ],
              found: "6/√2 — 분모 2, 분자 6√2. 아직 정수끼리 약분이 남았다."
            },
            {
              id: "cutMarks",
              x: 26,
              y: 70,
              label: "자른 자국",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "돌 자르는 틀 날에 돌판이 걸려 있다. 잘린 면이 반듯하다."
                },
                {
                  who: "hangyeol",
                  text: "유리화는 곱한 뒤에 잘라내는 일이야. 위아래에 같은 수를 곱해."
                },
                {
                  who: "soyul",
                  text: "곱하고 나서 자르는 거야?"
                },
                {
                  who: "hangyeol",
                  text: "응. 같은 것만 잘라내. 그래서 값이 안 변해."
                }
              ],
              found: "자른 자국 — 유리화는 곱한 뒤 같은 것을 잘라낸다. 값은 변하지 않는다."
            },
            {
              id: "margin3",
              x: 82,
              y: 46,
              label: "셋째 붉은 표시",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "돌벽의 세 번째 붉은 표시. 6/√2를 6√2로 새긴 자리다."
                },
                {
                  who: "veil",
                  text: "6/√2를 6√2로 적은 자리. 나도 여기서 멈췄다."
                },
                {
                  who: "harin",
                  text: "그냥 분모를 없애면 되는 거 아니에요?"
                },
                {
                  who: "veil",
                  text: "없애는 게 아니라 정수로 만드는 거야. 분모 2하고 6을 약분한다."
                }
              ],
              found: "셋째 붉은 표시 — 6/√2를 6√2로 적은 자리. 베일이 걸린 자리."
            }
          ],
          gate: {
            clues: [
              "oneOverRoot3",
              "sixOverRoot2",
              "cutMarks"
            ],
            nudge: [
              {
                who: "hangyeol",
                text: "1/√3 돌, 6/√2 돌, 자른 자국. 셋부터 봐."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 남아 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "남은 분모",
            sub: "THE REMAINING DENOMINATOR",
            icon: "◫",
            lead: "분모의 근호를 없애세요. 분자와 분모에 같은 수를 곱하고, 끝에서 약분합니다. 분모를 지운 채로 두면 관문이 이 값을 받지 않아요. 관문의 틈이 다시 얼어붙어요.",
            steps: [
              {
                type: "fields",
                lead: "1/√3의 분모를 유리화하세요. 분자·근호 안·분모를 차례로 적어요.",
                fields: [
                  {
                    key: "a",
                    kind: "rat",
                    label: "1/√3",
                    answer: K.ar3,
                    traps: {
                      "√3": {
                        who: "veil",
                        text: "분모 √3×√3=3을 빠뜨렸다. 분모가 1이 되면 원래 수의 3배가 돼."
                      },
                      "1/3": {
                        who: "harin",
                        text: "분자에도 √3을 곱해야 돼. 분자만 그대로 두면 값이 달라지니까."
                      },
                      "3/√3": {
                        who: "hangyeol",
                        text: "분모에 근호가 아직 있잖아. 유리화가 안 끝난 거야."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "분모에 √3을 곱했으면 분자에도 똑같이 √3을 곱해."
                }
              },
              {
                type: "fields",
                lead: "6/√2의 분모를 유리화하고, 끝까지 약분하세요.",
                fields: [
                  {
                    key: "b",
                    kind: "rat",
                    label: "6/√2",
                    answer: K.a3s2,
                    traps: {
                      "3": {
                        who: "hangyeol",
                        text: "√2가 사라지지 않아. 약분되는 건 6하고 2뿐이야."
                      },
                      "6√2": {
                        who: "veil",
                        text: "분모가 2, 분자가 6√2다. 정수끼리 약분해야 끝나지."
                      },
                      "6√2/2": {
                        who: "harin",
                        text: "분모 2랑 분자 6을 약분해야 해. 약분이 안 끝났어."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "분모·분자에 √2를 곱한 뒤에, 정수끼리 약분해."
                }
              },
              {
                type: "choice",
                lead: "유리화가 무엇인지 한 번 더 확인해요.",
                prompt: "분모의 유리화란?",
                options: [
                  {
                    text: "분모의 근호를 없애 분모를 유리수로 만드는 것",
                    ok: true
                  },
                  {
                    text: "분자의 근호를 없애는 것",
                    who: "harin",
                    feedback: "분자에 근호가 남아도 돼. 없앨 건 분모뿐이야."
                  },
                  {
                    text: "근호를 전부 없애는 것",
                    who: "hangyeol",
                    feedback: "분자에 근호가 남는 건 괜찮아. 정수로 만들면 되는 건 분모뿐이고."
                  },
                  {
                    text: "분모와 분자를 더하는 것",
                    who: "hangyeol",
                    feedback: "더하면 값이 달라져. 같은 수를 곱해야 값이 안 변해."
                  }
                ]
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "분모의 근호를 없애는 게 유리화야. 곱하고, 약분해."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "1/√3=√3/3, 6/√2=3√2. 이제 분모에 근호가 없지."
              },
              {
                who: "soyul",
                text: "√3은 분모가 3이 됐고, 6은 3이 됐네."
              },
              {
                who: "hangyeol",
                text: "약분이지. 위아래에서 같은 걸 잘라낸 거야."
              },
              {
                who: "narr",
                text: "(돌 자르는 틀 날이 한 번 내려온다. 돌판이 반듯하게 두 동강 난다.)"
              },
              {
                who: "narr",
                text: "(수직선 오솔길 안쪽, 변형 정원으로 가는 문이 열린다.)"
              }
            ],
            explanation: `              <h4>함정 — 분모에 근호를 남기기</h4>
              <p>분모의 유리화는 <b>분모의 근호를 없애서 분모를 유리수로 만드는</b> 일입니다.</p>
              <p class="formula">1/√3 = (1×√3)/(√3×√3) = √3/3</p>
              <p class="formula">6/√2 = (6×√2)/(√2×√2) = 6√2/2 = 3√2</p>
              <p>1/√3을 √3으로 적으면 분모가 사라진 것이 아니라 분모가 1이 된 것이라 값이 3배로 커집니다.
              6/√2를 6√2로 적는 것도 같은 실수입니다. 분모에 √2를 곱한 만큼 분자에도 곱하고,
              마지막에 정수끼리 약분해야 합니다. 12년 전 베일이 세 번째로 걸린 자리입니다.</p>
              <p class="answer-line">정답 — √3/3 · 3√2</p>`
          },
          hints: [
            "분모에 √3을 곱하면 √3×√3=3이에요. 분자에도 같은 수를 곱해요.",
            "분모에 같은 근호를 곱하면 분모가 정수가 돼요. 6/√2는 곱한 뒤 정수끼리 약분까지 해요.",
            "자른 자국을 봐요. 유리화는 곱한 뒤 같은 것을 잘라내요. 분모에 근호가 남으면 안 끝났어요."
          ],
          next: "s2r4"
        },
        {
          id: "s2r4",
          no: "04",
          name: "변형 정원",
          nameEn: "THE VARIANT GARDEN",
          topic: "같은 계산, 다른 수",
          clock: "속봉인 ④",
          bg: "./assets/img/room-line.jpg",
          enter: [
            {
              who: "narr",
              text: "(수직선 오솔길 안쪽. 작은 화단 세 개에 돌판이 세워져 있다. 숫자만 다르다.)"
            },
            {
              who: "hangyeol",
              text: "변형 정원이야. 같은 장치에 다른 수. 손이 기억하는지 확인하는 자리지."
            },
            {
              who: "soyul",
              text: "이번 수는 98, 32, 그리고 2/√2야."
            },
            {
              who: "hangyeol",
              text: "셋 다 아까 했던 계산이야. 숫자만 바뀌었지."
            },
            {
              who: "narr",
              text: "(오솔길의 금빛 점이 그대로 남아 있다. √2의 자리다.)"
            },
            {
              who: "soyul",
              text: "해든아, 이 점은 안 지워지네."
            },
            {
              who: "hangyeol",
              text: "안 지워져. 자리는 한 번 찍히면 그대로 남거든."
            },
            {
              who: "soyul",
              text: "그럼 관문의 틈도 그 자리에 있는 거야?"
            },
            {
              who: "hangyeol",
              text: "응. 관문의 틈은 바로 이 금빛 점 위에 있다. 오늘 마지막 돌에 함께 적을 거야."
            },
            {
              who: "veil",
              text: "…그 자리에 1.4를 적었던 게 내가 한 실수다."
            }
          ],
          hotspots: [
            {
              id: "ledger98",
              x: 40,
              y: 36,
              label: "98의 돌",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "돌판 하나. √98이 큼직하게 새겨져 있고, 옆에 2√49."
                },
                {
                  who: "hangyeol",
                  text: "2√49는 아니지. 49는 98에서 꺼낼 수 있는 제곱수야."
                },
                {
                  who: "soyul",
                  text: "49는 7의 제곱이잖아. 7이 밖으로 나오는 거지?"
                },
                {
                  who: "hangyeol",
                  text: "맞아. 근호 안에 남은 수를 봐. 제곱수가 더 있으면 아직 끝이 아니야."
                }
              ],
              found: "98의 돌 — 2√49가 아니다. 98=49×2, 가장 큰 제곱수부터 꺼낸다."
            },
            {
              id: "ledger32",
              x: 64,
              y: 58,
              label: "32의 돌",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "√32. 옆에 2√8. 아직 한 걸음 남았네."
                },
                {
                  who: "hangyeol",
                  text: "32=16×2. 가장 큰 제곱수 16이 보여? 꺼낸 수의 제곱근이 계수가 돼."
                },
                {
                  who: "soyul",
                  text: "2√8에서 멈추면 안 되는 거야?"
                },
                {
                  who: "hangyeol",
                  text: "8 안에 4가 아직 있어. 그럼 아직 끝이 아니지."
                }
              ],
              found: "32의 돌 — 32=16×2. 16의 제곱근이 계수가 된다."
            },
            {
              id: "ledger22",
              x: 26,
              y: 62,
              label: "2/√2의 돌",
              icon: "▫",
              lines: [
                {
                  who: "narr",
                  text: "2/√2. 옆에 2라고 새겨져 있다. 분모를 지워 버린 자리다."
                },
                {
                  who: "hangyeol",
                  text: "분모·분자에 √2를 곱하면 분모 2, 분자 2√2. 이제 정수끼리 약분만 남았어."
                },
                {
                  who: "soyul",
                  text: "2는 아니네."
                },
                {
                  who: "hangyeol",
                  text: "아니지. 분자 2√2를 분모 2로 나눠야 해. 계수만 반으로 줄어."
                }
              ],
              found: "2/√2 돌 — 분모·분자에 √2를 곱하고 정수끼리 약분한다. 2가 아니다."
            },
            {
              id: "goldDot",
              x: 52,
              y: 30,
              label: "금빛 점",
              icon: "◉",
              lines: [
                {
                  who: "narr",
                  text: "수직선 위의 금빛 점. 아까 찍어 둔 √2의 자리."
                },
                {
                  who: "hangyeol",
                  text: "이 점이 오늘의 기준이야. 모든 계산이 결국 이 점으로 모여."
                },
                {
                  who: "soyul",
                  text: "모여?"
                },
                {
                  who: "hangyeol",
                  text: "정리하고 나면 근호 안이 가장 작은 수로 남아. 그래서 이 방 수들이 다 같은 점으로 모여."
                }
              ],
              found: "금빛 점 — √2의 자리. 정리하면 모두 같은 꼴로 모인다."
            }
          ],
          gate: {
            clues: [
              "ledger98",
              "ledger32",
              "ledger22"
            ],
            nudge: [
              {
                who: "hangyeol",
                text: "98, 32, 2/√2. 돌판 세 장을 다 봐."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 남아 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "변형 정원",
            sub: "THE VARIANT GARDEN",
            icon: "▤",
            lead: "같은 계산, 다른 수. 돌판 세 장을 끝까지 정리하세요. 여기서 손이 멈추면 세 식이 모두 √2가 아닌 수로 남고, 수직선의 금빛 점이 다시 흐려져요.",
            steps: [
              {
                type: "fields",
                lead: "√98을 a√b 꼴로. b는 가장 작은 자연수예요.",
                fields: [
                  {
                    key: "a",
                    kind: "rad",
                    label: "√98",
                    answer: K.a7s2,
                    traps: {
                      "2√49": {
                        who: "hangyeol",
                        text: "98=49×2. 49의 제곱근이 밖으로 나와야 해. 2가 밖에 있으면 안 돼."
                      },
                      "7√7": {
                        who: "harin",
                        text: "98은 49×2야. 7×7이 아니고."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "98=49×2. 49의 제곱근을 밖으로 빼내."
                }
              },
              {
                type: "fields",
                lead: "√32를 a√b 꼴로.",
                fields: [
                  {
                    key: "b",
                    kind: "rad",
                    label: "√32",
                    answer: K.a4s2,
                    traps: {
                      "2√8": {
                        who: "hangyeol",
                        text: "8 안에 4가 남아 있잖아. 4를 꺼내야 정리가 끝나."
                      },
                      "4√8": {
                        who: "harin",
                        text: "32는 16×2야. 16을 꺼내야 해. 4√8이 아니고."
                      },
                      "8√2": {
                        who: "hangyeol",
                        text: "64×2야. 32가 아니고."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "32=16×2. 16의 제곱근은 4지."
                }
              },
              {
                type: "fields",
                lead: "2/√2의 분모를 유리화하세요.",
                fields: [
                  {
                    key: "c",
                    kind: "rat",
                    label: "2/√2",
                    answer: K.ar2,
                    traps: {
                      "2": {
                        who: "veil",
                        text: "분모의 √2를 1로 만든 셈이다. 분모·분자에 √2를 곱하면 2√2/2고, 약분해야 끝난다."
                      },
                      "2√2": {
                        who: "hangyeol",
                        text: "분모 2랑 분자 2를 약분해야 해. 아직 약분이 남았어."
                      },
                      "√2/2": {
                        who: "harin",
                        text: "분자 2√2를 분모 2로 나눠야 해. 분자에 2가 남으면 안 돼."
                      }
                    }
                  }
                ],
                done: {
                  who: "hangyeol",
                  text: "7√2, 4√2, √2. 셋 다 √2로 모였네."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "제일 큰 제곱수부터 꺼내고, 분모는 정수로 만들라고."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "√98=7√2, √32=4√2, 2/√2=√2. 다 맞았어."
              },
              {
                who: "soyul",
                text: "전부 √2가 남네."
              },
              {
                who: "hangyeol",
                text: "그래서 이 방 수들이 같은 점으로 모이는 거야. 무리수도 자리는 하나니까."
              },
              {
                who: "narr",
                text: "(금빛 점이 한 번 번쩍인다. 오솔길 위의 자국이 한층 또렷해진다.)"
              },
              {
                who: "narr",
                text: "(관문 안쪽 가장 깊은 곳으로 들어가는 문이 열린다.)"
              }
            ],
            explanation: `              <h4>정리와 유리화, 한 번 더</h4>
              <ul>
                <li>√98 = √(49×2) = <b>7√2</b></li>
                <li>√32 = √(16×2) = <b>4√2</b></li>
                <li>2/√2 = 2√2/2 = <b>√2</b></li>
              </ul>
              <p>2√49는 √(49×2)에서 7 대신 2가 밖으로 나온 것이고, 2√8처럼 제곱수가 근호 안에 남아 있으면 정리가 끝난 것이 아닙니다.
              또 2/√2를 2로 적는 것은 분모를 1로 만든 것이라 값이 달라집니다.</p>
              <p>세 식을 정리하면 모두 √2가 남습니다. 무리수는 근삿값이 아니라
              수직선 위의 한 점으로 모입니다.</p>
              <p class="answer-line">정답 — 7√2 · 4√2 · √2</p>`
          },
          hints: [
            "a√b에서 b는 가장 작은 자연수예요. 근호 안에 제곱수가 남아 있으면 아직 끝이 아니에요.",
            "98은 49×2, 32는 16×2예요. 밖으로 꺼낸 수가 계수가 되고, 2/√2는 분모·분자에 √2를 곱해요.",
            "금빛 점을 봐요. 세 식이 모두 같은 꼴로 모여요."
          ],
          next: "s2r5"
        },
        {
          id: "s2r5",
          no: "05",
          name: "관문의 마지막 돌",
          nameEn: "THE LAST STONE OF THE GATE",
          topic: "1.4가 아니라 √2",
          clock: "속봉인 ⑤",
          bg: "./assets/img/room-vault.jpg",
          enter: [
            {
              who: "narr",
              text: "(관문 안쪽 가장 깊은 곳. 정사각형 얼음 마법진 한가운데 빈터가 하나 비어 있다.)"
            },
            {
              who: "hangyeol",
              text: "여기가 마지막 돌이야. 관문의 빈터를 채우는 자리."
            },
            {
              who: "soyul",
              text: "관문의 틈… 아까 오솔길에서 잰 그 폭이지?"
            },
            {
              who: "hangyeol",
              text: "응. 넓이가 2인 얼음 마법진. 그 한 변이 관문의 틈이야."
            },
            {
              who: "harin",
              text: "1.4라고 적으면 안 되는 거야?"
            },
            {
              who: "hangyeol",
              text: "1.4는 누가 적어 둔 근삿값이야. 관문은 정확한 수만 받거든."
            },
            {
              who: "hangyeol",
              text: "규칙 첫 줄은 뿌리에 대한 거야. 빈터는 둘째 줄, 수직선 위의 수를 적는 칸이고."
            },
            {
              who: "hangyeol",
              text: "…값이 아니라 수. 나는 빈터를 값 칸으로 읽고 있었어."
            },
            {
              who: "narr",
              text: "(빈터 옆에 분필이 놓여 있다. 누가 오래 전에 세워 둔 것.)"
            },
            {
              who: "veil",
              text: "그 빈터에 1.4를 적은 게 나다."
            },
            {
              who: "veil",
              text: "제곱해서 2가 되는 수를 재지 못해서, 눈금에 제일 가까운 수를 적었다."
            },
            {
              who: "soyul",
              text: "선배가…"
            },
            {
              who: "veil",
              text: "12년 전 나는 이 빈터를 채우지 못한 채 관문을 닫았다. 틈은 그대로 두고."
            },
            {
              who: "harin",
              text: "그래서 틈이 안 닫힌 거구나. 12년째."
            },
            {
              who: "hangyeol",
              text: "이번엔 정확한 수를 적자. 근삿값 말고."
            },
            {
              who: "veil",
              text: "…빈터는 내가 적지 않겠다. 너희 손으로 채워라."
            },
            {
              who: "narr",
              text: "(다온이 분필을 집어 든다. 관문의 빈터가 조용히 기다린다.)"
            }
          ],
          hotspots: [
            {
              id: "lastPage",
              x: 48,
              y: 38,
              label: "관문의 빈터",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "관문의 마지막 빈터. 옆에 「넓이 2」라고 새겨져 있고, 자리 칸이 비어 있다."
                },
                {
                  who: "hangyeol",
                  text: "넓이가 2인 얼음 마법진. 이 마법진의 한 변이 관문의 틈이야."
                },
                {
                  who: "soyul",
                  text: "자리가 비어 있으면 관문이 안 열리는 거야?"
                },
                {
                  who: "hangyeol",
                  text: "빈터야. 채울 자리가 있어. 자리는 수직선 위에 있고."
                }
              ],
              found: "관문의 빈터 — 넓이 2인 얼음 마법진. 자리 칸이 비어 있다."
            },
            {
              id: "pencilNumber",
              x: 30,
              y: 58,
              label: "연필로 적힌 1.4",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "빈터 위에 연필로 1.4가 적혀 있다. 누가 오래 전에 적어 둔 수."
                },
                {
                  who: "veil",
                  text: "근삿값이면 충분하다고 생각한 사람이 적었겠지. …그게 나다."
                },
                {
                  who: "soyul",
                  text: "왜 충분하지 않은데요?"
                },
                {
                  who: "veil",
                  text: "관문에서는 충분하지 않다. 1.4²=1.96이라 2가 안 되잖아."
                }
              ],
              found: "연필로 적힌 1.4 — 1.4²=1.96. 2가 되지 않는다."
            },
            {
              id: "redPen",
              x: 70,
              y: 66,
              label: "빈터의 분필",
              icon: "◈",
              lines: [
                {
                  who: "narr",
                  text: "빈터 옆에 놓인 분필. 누가 세워 둔 채다."
                },
                {
                  who: "hangyeol",
                  text: "지우개는 없어. 이 분필로 덧쓰는 거야."
                },
                {
                  who: "soyul",
                  text: "덧쓰면 지워지는 거야?"
                },
                {
                  who: "hangyeol",
                  text: "지워지진 않아. 대신 우리 글씨가 되는 거지."
                }
              ],
              found: "빈터의 분필 — 지우지 않고 덧쓴다. 고친 수는 쓴 사람의 글씨가 된다."
            },
            {
              id: "goldPin",
              x: 84,
              y: 44,
              label: "금빛 점",
              icon: "◉",
              lines: [
                {
                  who: "narr",
                  text: "수직선 오솔길의 금빛 점이 여기까지 보인다. 1과 2 사이, 1.4보다 살짝 오른쪽."
                },
                {
                  who: "hangyeol",
                  text: "저 점이 관문 빈터의 자리야. 1.4에 찍힌 점 말고, 금빛 점이야."
                },
                {
                  who: "soyul",
                  text: "관문의 틈이 저기 있네."
                },
                {
                  who: "hangyeol",
                  text: "있지. 처음부터 거기 있었어. 관문이 기다린 자리야."
                }
              ],
              found: "금빛 점 — 관문 빈터의 자리는 √2. 처음부터 있었다."
            }
          ],
          gate: {
            clues: [
              "lastPage",
              "pencilNumber",
              "redPen"
            ],
            nudge: [
              {
                who: "hangyeol",
                text: "관문의 빈터, 연필 1.4, 빈터의 분필. 셋부터 봐."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 남아 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "관문의 마지막 돌",
            sub: "THE LAST STONE OF THE GATE",
            icon: "▣",
            lead: "마지막 빈터에 들어갈 수를 정하고, 관문에 남길 마지막 각인을 고르세요. 고르지 못하면 관문의 틈은 12년 전 그대로 얼어붙어 있어요. 지금까지 벌어 둔 것은 반쯤 열린 틈뿐입니다.",
            steps: [
              {
                type: "fields",
                lead: "관문의 빈터. 1.4가 아니라 정확한 자리를 적어요.",
                fields: [
                  {
                    key: "a",
                    kind: "rad",
                    label: "관문의 빈터 (정확한 수)",
                    answer: K.ar2,
                    traps: {
                      "2": {
                        who: "harin",
                        text: "2는 제곱한 값이야. 자리는 1하고 2 사이에 있어."
                      },
                      "1.4": {
                        who: "veil",
                        text: "근삿값은 값이 아니다. 관문은 정확한 수만 받아. 제곱해서 2가 되는 수를 근호로 적어라."
                      },
                      "1.41": {
                        who: "veil",
                        text: "1.41도 근삿값이다. 아무리 더 적어도 제곱해서 2가 되진 않아. 근호로 된 수를 적어라."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "제곱해서 2가 되는 수를 적어. 근삿값 말고 정확한 수로."
                }
              },
              {
                type: "line",
                lead: "관문의 마지막 돌. 이 관문에 남길 마지막 각인은 하나예요.",
                prompt: "관문에 남길 마지막 각인은?",
                options: [
                  {
                    text: "무리수도 수직선 위에 제 자리가 있다. 재어도 끝이 보이지 않을 뿐.",
                    ok: true
                  },
                  {
                    text: "무리수는 값을 매길 수 없으니 자리도 없다.",
                    who: "veil",
                    feedback: "…그건 내가 12년 전에 걸렸던 줄이다. 무리수는 값이 없는 게 아니다. 자리가 있고 끝이 안 보일 뿐이다."
                  },
                  {
                    text: "빈터는 채우지 못하면 없는 것과 같다.",
                    who: "soyul",
                    feedback: "…나도 그렇게 생각했어. 근데 빈터는 채울 자리가 있는 거잖아."
                  },
                  {
                    text: "무리수는 1.4처럼 근삿값으로 적으면 충분하다.",
                    who: "veil",
                    feedback: "1.4를 제곱하면 1.96이야. 2가 안 되지. …12년 전 내가 그렇게 적었다."
                  }
                ],
                note: "이 줄은 함정 각인이 아니다. 누가 손으로 덧새긴 글씨다. 획이 남아 있다."
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "정확한 수를 적은 다음, 관문의 함정 각인에서 틀린 줄을 골라."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "빈터는 값을 묻는 자리가 아니야. 수직선 위의 수를 적는 자리지."
              },
              {
                who: "hangyeol",
                text: "√2. 1.4 위에는 덧줄을 그어."
              },
              {
                who: "soyul",
                text: "관문의 빈터, 제 자리예요."
              },
              {
                who: "veil",
                text: "…응. 거기 있었어. 처음부터."
              },
              {
                who: "narr",
                text: "(다온이 분필로 빈터에 √2를 쓴다. 수직선 위의 금빛 점과 빈터의 수가 한 줄로 이어진다.)"
              }
            ],
            explanation: `              <h4>근삿값과 정확한 값</h4>
              <p>1.4² = 1.96이고 1.5² = 2.25입니다. 그러므로 1.4 &lt; √2 &lt; 1.5입니다.</p>
              <p>1.4, 1.41, 1.414는 모두 √2의 <b>근삿값</b>입니다. 어느 것도 제곱해서 정확히 2가 되지 않습니다.
              관문의 빈터에 적어야 하는 것은 근삿값이 아니라 <b>√2</b>라는 정확한 수입니다.</p>
              <p>무리수는 분수로 나타낼 수 없지만 수직선 위에 정확한 자리가 있습니다.
              "값을 매길 수 없다"와 "자리가 없다"는 다른 말입니다.
              관문의 빈터는 값을 묻는 칸이 아니라 <b>수직선 위의 수</b>를 적는 칸입니다.</p>
              <p class="answer-line">정답 — √2 · “무리수도 수직선 위에 제 자리가 있다. 재어도 끝이 보이지 않을 뿐.”</p>`
          },
          hints: [
            "제곱해서 2가 되는 수예요. 1.4를 제곱하면 2가 되지 않아요.",
            "근삿값과 정확한 값을 구별해요. 1.4는 어디까지 맞는 수인가요?",
            "수직선 오솔길에 찍은 금빛 점을 다시 봐요. 빈터의 자리는 그 점 위에 있어요."
          ],
          next: null
        }
      ],
      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "재어도 끝이 안 보이는 문",
        bg: "./assets/img/ending-true-1.jpg",
        cuts: [
          {
            bg: "./assets/img/ending-true-1.jpg",
            caption: "관문의 마지막 빈터에 √2가 새겨진다. 1.4 위에는 덧줄이 그어진다."
          },
          {
            bg: "./assets/img/ending-true-2.jpg",
            caption: "관문의 얼음이 모두 녹는다. 틈은 여전히 √2만큼 벌어져 있다."
          },
          {
            bg: "./assets/img/ending-true-3.jpg",
            caption: "대종의 열일곱 번째 톱니가 제자리에 든다. 관문 너머로 심층의 길이 열린다."
          }
        ],
        letterTitle: "제곱근의 관문에 남은 마지막 각인",
        letter: [
          "무리수도 수직선 위에 제 자리가 있다.",
          "재어도 끝이 보이지 않을 뿐이다.",
          "",
          "— 제곱근의 관문에 남은 마지막 각인 · 다온·해든·별하"
        ],
        noteKicker: "속봉인 너머 · 제곱근의 관문 이면",
        note: "겉봉인 다섯 고리만 풀었을 때는 관문이 반쯤 열리고 틈이 √2만큼 벌어져 있었다. 속봉인 다섯 겹은 초대 교장이 심어 둔 함정 각인이었고, 12년 전 베일이 걸렸던 자리마다 붉은 표시가 남아 있었다. 첫째 겹은 근호가 가리키는 것이었다. √((−7)²)=7이고, √25=5이지만 25의 제곱근은 ±5다. 둘째 겹은 안쪽끼리 더하기와 한 걸음 일찍 멈추기였다. √2×√18=√36=6, √24÷√6=√4=2다. 셋째 겹은 분모에 근호를 남기기였다. 1/√3=√3/3, 6/√2=3√2다. 넷째 겹은 같은 계산, 다른 수였다. √98=7√2, √32=4√2, 2/√2=√2다. 다섯째 겹은 근삿값과 정확한 값이었다. 1.4²=1.96이므로 1.4<√2<1.5이고, 관문의 빈터에는 근삿값이 아니라 √2를 적어야 한다. 빈터에 √2를 새기고 관문의 마지막 각인을 고르자 관문의 얼음이 모두 녹고 열일곱 번째 톱니가 제자리에 들었다. 베일은 흰 가면을 쓴 채 12년 전 이 빈터에 1.4를 적고 관문을 닫았음을 밝혔다. 틈은 여전히 √2만큼 벌어져 있고, 그는 '대종을 다시 울리면 아카데미가 얼음처럼 깨진다'는 경고를 거두지 않았다. 세 사람은 '그럼 더 정확하게 재자'며 심층으로 향한다.",
        outro: "제곱 정원의 얼음이 모두 녹고, 관문의 빈터에 √2가 새겨졌다. 대종의 톱니는 스물세 개 중 열일곱 개가 제자리를 찾았다. 베일은 흰 가면을 쓴 채 문가에 서서 '12년 전 바늘이 멈춘 흔적이 이 틈에도 남아 있다. …그날 대종은 스스로 멈추지 않았다.'라고 말했다. 그 이상은 다음 문 너머에 있다고 했다. 세 사람이 관문 너머 계단에 발을 들이자, 계단 끝에 '다음 문 — 시칸 18 「인수분해의 열쇠」'라는 룬이 한 줄 빛났다. 묵 할아버지가 회랑 위에서 '다음 교시 종이 울리기 전에 돌아오너라'고 불렀다. 관문의 틈은 여전히 √2만큼 벌어져 있었다. 재어도 끝이 안 보이는 폭이었다."
      },
      recap: [
        {
          title: "√((−a)²)와 ±",
          body: "√((−7)²)=7. 근호를 벗긴 값은 0 이상. √25=5, 25의 제곱근은 ±5."
        },
        {
          title: "겹친 룬",
          body: "√2×√18=√36=6. √24÷√6=√4=2. 안쪽끼리 더하지 않는다."
        },
        {
          title: "남은 분모",
          body: "1/√3=√3/3, 6/√2=3√2. 분모의 근호만 없앤다."
        },
        {
          title: "변형",
          body: "√98=7√2, √32=4√2, 2/√2=√2. 제곱수가 남으면 정리가 덜 된 것."
        },
        {
          title: "근삿값과 정확한 값",
          body: "1.4²=1.96. 관문의 빈터에는 √2를 적는다. 자리는 정확히 한 점."
        }
      ]
    }
  }
};
