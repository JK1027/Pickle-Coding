/* ==========================================================================
   마법 아카데미 · 시간 미궁 · EP11 — 한계의 다리 (일차부등식)
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   2027-01-02 리부트 v2 정본: docs/reboot-v2-world.md · 시칸 11 「균열 위 돌다리」
   · 낮 정규 실습 수업 시간 (구체 시각·날짜 없음, 대종의 바늘은 부러져 있음)
   · 겉봉인 다섯 고리(1단계) → 일반 엔딩 / 속봉인 함정 각인(2단계) → 진엔딩
   · 3인 규칙: 눈(해든·읽기/검산) → 손(다온·각인) → 입(별하·이름 부르기)
   · 수학 퍼즐 · 정답 · 함정 해시·키 · 기믹 구조 · 방/핫스팟 ID · SAVE_KEY · 2단계 암호는 보존
   시그니처 기믹: 수직선 밀대(setIneq) · 한계 저울(scale) · 기울임 판(flip) · 자연수 칠하기(paintNat) · 마지막 줄(line)
   ========================================================================== */

const GAME = {
  meta: {
    title: "마법 아카데미 · 시간 미궁",
    titleEn: "ARCANA ACADEMY · THE HOUR MAZE",
    episode: "EP11",
    subtitle: "중학교 2학년 수학 · 3단원",
    unit: "일차부등식",
    tagline: "시계탑 아래 얼어붙은 균열 위 돌다리. 한계 이하의 무게를 부등식으로 읽어 열한 번째 톱니를 돌린다.",
    version: "6.0",
    password: "S2-DOOR3-4",
    saveKey: "blankPage.ep03.v1",
    hero: "soyul",
    heroName: "다온",
    playerRole: "2학년 견습생"
  },
  characters: {
    soyul: {
      name: "다온",
      role: "2학년 견습생 · 손(각인)",
      img: "./assets/characters/soyul.jpg",
      bust: "./assets/characters/soyul-bust.png",
      bustScale: 0.94
    },
    hangyeol: {
      name: "해든",
      role: "2학년 견습생 · 눈(읽기·검산)",
      img: "../unit2/assets/characters/hangyeol.jpg",
      bust: "../unit2/assets/characters/hangyeol-bust.png",
      bustScale: 1
    },
    harin: {
      name: "별하",
      role: "2학년 견습생 · 입(이름 부르기)",
      img: "./assets/characters/harin.jpg",
      bust: "../unit2/assets/characters/harin-bust.png",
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
      role: "가면 시험관",
      img: "",
      bust: "",
      noStand: true
    }
  },
  intro: {
    beats: [
      {
        kicker: "아르카나 아카데미 · 시계탑 아래 시칸 11 입구",
        line: "낮 정규 실습 시간. 지난 열 시칸에서 대종의 톱니 열 개가 제자리를 찾았다. 오늘은 열한 번째, 시칸 11 「한계의 다리」다."
      },
      {
        kicker: "시칸 11 · 균열 위 돌다리",
        line: "12년 전 대정지로 그날의 빛과 사물만 얼어붙은 돌다리. 다리 아래 균열에서 찬 기운이 오르고, 다리 위에는 룬 짐들이 얼어붙어 있다."
      },
      {
        kicker: "담임 마루 교수",
        line: "마루 교수가 겉봉인 다섯 고리를 풀어 다리를 건너라고 이른다. 다리는 버티는 무게 '이하'일 때만 건널 수 있다."
      },
      {
        kicker: "3인 1조 · 눈 → 손 → 입",
        line: "해든이 읽고, 다온이 새기고, 별하가 이름을 부른다. 셋이 함께 읽어야 다리의 한계가 보인다."
      },
      {
        kicker: "이음새의 흔적",
        line: "앞선 실습 시칸 10 「겹쳐 새긴 룬」에서 열 번째 톱니가 돌았다. 빈 룬 카드 뒤의 '한계의 다리 · 버팀돌 4'가 오늘의 입구를 가리켰다."
      }
    ]
  },
  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "1단계 · 겉봉인 다섯 고리",
      shortName: "겉봉인 다섯 고리",
      tagline: "겉봉인 다섯 고리 → 일반 엔딩",
      start: {
        kicker: "STAGE 1 · 겉봉인 다섯 고리",
        name: "다리 어귀",
        topic: "부등식과 그 해 · 한계의 규칙"
      },
      finale: {
        kicker: "FINALE · 겉봉인 다섯 고리",
        name: "반쯤 녹은 돌다리",
        topic: "일반 엔딩 · 버팀돌 4"
      },
      rooms: [
        /* ────────────────────── S1 R1 · 다리 어귀 ────────────────────── */
        {
          id: "s1r1",
          no: "01",
          name: "다리 어귀",
          nameEn: "THE BRIDGE GATE",
          topic: "부등식과 그 해 · 한계의 규칙",
          clock: "겉봉인 ①",
          bg: "./assets/img/room-dock.jpg",
          enter: [
            {
              who: "narr",
              text: "(시계탑 아래 중층. 시칸 11 「한계의 다리」 어귀. 돌아치 위로 찬 바람이 흐른다.)"
            },
            {
              who: "narr",
              text: "(어귀 너머, 균열 위로 놓인 돌다리가 얼어붙어 있다. 다리 위에는 룬 짐들이 얼음에 갇혀 있다.)"
            },
            {
              who: "maru",
              text: "오늘은 시칸 11, 한계의 다리다. 중층의 세 번째 실습이지."
            },
            {
              who: "maru",
              text: "지난 실습에서 톱니 열 개가 제자리를 찾았다. 오늘은 열한 번째 톱니를 돌린다."
            },
            {
              who: "maru",
              text: "이 다리는 버티는 무게 '이하'일 때만 건널 수 있다. 그 한계를 읽는 규칙이 일차부등식이다."
            },
            {
              who: "maru",
              text: "12년 전 대정지 때, 마지막 짐을 나르던 돌다리가 이대로 얼어붙었다."
            },
            {
              who: "maru",
              text: "겉봉인은 다섯 고리. 어귀부터 다리 끝까지, 고리 하나에 방 하나다."
            },
            {
              who: "maru",
              text: "봉인은 두 겹. 겉봉인 다섯 고리를 풀면 속봉인이 드러난다."
            },
            {
              who: "maru",
              text: "속봉인은 초대 교장이 심어 둔 함정 각인이다. 읽지 않고 넘기면 다리가 너를 못 버틴다."
            },
            {
              who: "maru",
              text: "3인 1조. 해든, 눈. 다온, 손. 별하, 입."
            },
            {
              who: "maru",
              text: "눈이 먼저 읽고, 손이 새기고, 입이 이름을 부른다. 순서를 지켜야 한계가 보인다."
            },
            {
              who: "maru",
              text: "다음 교시 종이 울리기 전에 돌아온다."
            },
            {
              who: "soyul",
              text: "에이, 일단 건너 보죠! …아니, 건너기 전에 읽어야죠. 해든아, 먼저 봐 줘요."
            },
            {
              who: "hangyeol",
              text: "…잠깐. 어귀부터 이상해. 난간의 수와 짐 목록이 같은 규칙을 말하고 있어."
            },
            {
              who: "harin",
              text: "한계 이하라. 넘지 않으면 된다는 거잖아. 어림잡아도 반은 맞겠네!"
            },
            {
              who: "muk",
              text: "얼음은 시간이 지나야 녹는 게 아니라, 맞는 수가 쓰일 때까지 기다리는 거란다."
            },
            {
              who: "muk",
              text: "12년 전에도 이 다리는 마지막 짐 한 자루를 건너지 못해 얼어붙었지."
            },
            {
              who: "narr",
              text: "(묵 할아버지가 어귀 기둥에 기대어 손을 흔들었다. 다리 위로 룬 짐들이 낮게 울린다.)"
            },
            {
              who: "narr",
              text: "(어귀 난간에 수 하나가 새겨져 있고, 옆 벽에는 오늘 옮길 짐 목록이 붙어 있다.)"
            }
          ],
          hotspots: [
            {
              id: "rail6",
              x: 82,
              y: 60,
              label: "난간의 수 6",
              icon: "◈",
              lines: [
                {
                  who: "narr",
                  text: "어귀 난간에 수 6이 손바닥만 하게 새겨져 있다. 선이 깊고 고르다."
                },
                {
                  who: "soyul",
                  text: "6… 짐 여섯 자루까지 올릴 수 있다는 걸까요?"
                },
                {
                  who: "hangyeol",
                  text: "아니야. 이 다리 표는 무게로 새긴대. 6 아래 홈 두 개가 아직 안 보여."
                },
                {
                  who: "harin",
                  text: "여섯 걸음? 여섯 고리? 어림으로 정하긴 이르네."
                },
                {
                  who: "hangyeol",
                  text: "…지금은 수만 보자. 한계선은 저울 쪽에 따로 있을 거야."
                }
              ],
              found: "난간에 새긴 6 — 그 아래에 얕은 홈 두 개가 숨어 있다."
            },
            {
              id: "loadBoard",
              x: 15,
              y: 57,
              label: "짐 목록판",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "판에 오늘 건널 짐이 적혀 있다. 큰 짐 다섯 자루, 작은 짐 네 자루."
                },
                {
                  who: "narr",
                  text: "맨 아래에 다른 필체로: '한계를 넘으면 다리가 기운다.'"
                },
                {
                  who: "soyul",
                  text: "무게는 어디에 적혀 있죠?"
                },
                {
                  who: "hangyeol",
                  text: "짐표 창고에 짐표가 있어. 무게는 거기 적혀 있을 거야."
                },
                {
                  who: "harin",
                  text: "개수만 세면 안 되겠네. 무게를 알아야 한계인지 알지."
                }
              ],
              found: "짐 목록 — 큰 짐 다섯 자루, 작은 짐 네 자루."
            },
            {
              id: "sag",
              x: 76,
              y: 82,
              label: "기운 돌판",
              icon: "▭",
              lines: [
                {
                  who: "narr",
                  text: "어귀 판석 하나가 반쯤 내려앉아 있다. 물기가 배어 검다."
                },
                {
                  who: "hangyeol",
                  text: "판석 하나에 무게가 쏠리면, 한계 안이어도 기운다."
                },
                {
                  who: "soyul",
                  text: "그러니까 무게를 고르게 나눠야 하는 거네요!"
                },
                {
                  who: "harin",
                  text: "버팀돌 넷이 나눠 받치는데 하나만 더 누르면… 그 판이 먼저 지겠네."
                }
              ],
              found: "기운 돌판 — 무게가 한쪽으로 쏠린 자국."
            },
            {
              id: "noeulBook",
              x: 27,
              y: 71,
              label: "낡은 짐 장부",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "어귀 벽감에 낡은 짐 장부가 놓여 있다. 12년 전 대정지 날의 기록이다."
                },
                {
                  who: "narr",
                  text: "'버팀돌 4'라는 표가 찍혀 있고, 옆의 무게 칸은 얼음에 덮여 읽을 수 없다."
                },
                {
                  who: "hangyeol",
                  text: "무게 칸이 얼어서 안 보여. …난간의 6이 이 무게일지도 모르지."
                },
                {
                  who: "soyul",
                  text: "12년 전에도 이 다리를 건너던 짐이 있었군요."
                },
                {
                  who: "harin",
                  text: "장부가 여기까지 남아 있었네. 기록은 사람을 기다리지 않나 봐."
                }
              ],
              found: "낡은 짐 장부 — 12년 전 기록, '버팀돌 4' 표와 얼어붙은 무게 칸."
            },
            {
              id: "lamp",
              x: 85,
              y: 42,
              label: "어귀 등불",
              icon: "◉",
              lines: [
                {
                  who: "narr",
                  text: "등불이 바람에 낮게 흔들린다. 빛이 얼어붙은 듯 천천히 움직인다."
                },
                {
                  who: "harin",
                  text: "12년 전 그날의 빛이래. 그래서 등불이 반쯤 멈춰 있나 봐."
                },
                {
                  who: "soyul",
                  text: "빛까지 얼어 있다니… 여긴 정말 시간이 멈춘 곳이네요."
                }
              ],
              found: "어귀 등불 — 12년 전 그날의 빛이 반쯤 멈춰 있다."
            }
          ],
          gate: {
            clues: ["rail6", "loadBoard", "noeulBook"],
            nudge: [
              {
                who: "hangyeol",
                text: "난간의 수, 짐 목록, 낡은 장부. 셋부터 봐야 해."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          puzzle: {
            type: "choice",
            title: "어귀 · 첫 봉인",
            sub: "SEAL LOCK · 1/5",
            icon: "◈",
            lead: "짐 목록판 아래에 검산 카드가 꽂혀 있다 — 'x = 3은 2x − 1 < 8의 해인가?' 카드를 맞추지 못하면 어귀의 얼음이 풀리지 않아, 다리 위 짐을 한 자루도 읽을 수 없다.",
            prompt: "x = 3은 2x − 1 < 8의 해인가?",
            options: [
              {
                text: "참이다. 3을 넣으면 2×3−1 = 5, 그리고 5 < 8이다.",
                ok: true
              },
              {
                text: "거짓이다. 2×3−1은 5이고, 5는 8보다 크다.",
                who: "hangyeol",
                feedback: "부등호 뾰족한 쪽은 작은 수를 향해. 5 < 8은 5가 8보다 작다는 뜻이야."
              },
              {
                text: "거짓이다. 등호가 없는 식은 해가 될 수 없다.",
                who: "soyul",
                feedback: "부등식의 해도 값이에요. 등호가 없어도 넣어서 참이 되면 해예요."
              },
              {
                text: "알 수 없다. 아직 x를 정하지 않았으므로.",
                who: "hangyeol",
                feedback: "x 자리에 3을 넣어 보는 거야. 넣어서 참이면 그 값이 해고."
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "…카드가 맞지 않아. 다시 넣어 보자."
            },
            solveLines: [
              {
                who: "soyul",
                text: "참이에요. 5는 8보다 작으니까요!"
              },
              {
                who: "narr",
                text: "(카드가 판에서 떨어진다. 뒤에 한 줄이 적혀 있다. '값을 넣어 보라.')"
              },
              {
                who: "hangyeol",
                text: "…그렇게 하는 거구나. 값을 넣어서 참인지 보는 거야."
              },
              {
                who: "narr",
                text: "(어귀의 얼음이 갈라지고, 다리 안쪽으로 통하는 문이 열린다.)"
              }
            ],
            explanation: "<h4>부등식의 해</h4><p>x에 어떤 값을 넣었을 때 그 부등식이 <b>참</b>이 되면, 그 값을 부등식의 <b>해</b>라고 합니다. x = 3을 2x − 1 &lt; 8에 넣으면 2×3 − 1 = <b>5</b>이고, 5 &lt; 8은 참입니다.</p><p>그래서 3은 이 부등식의 해입니다. 방정식과 달리 <b>해가 하나가 아닐 수 있습니다.</b> x = 1, 2, 3, 4를 넣어도 모두 참이니까요. 해 전체를 모아 놓은 것이 <b>해의 범위</b>입니다.</p><p class=\"answer-line\">정답 — 참 (3을 넣으면 5 &lt; 8)</p>"
          },
          hints: [
            "해인지 아닌지 알려면 값을 직접 넣어 보는 게 제일 빨라요. x 자리에 3을 넣어 보세요.",
            "2×3−1은 5예요. 5와 8 중 어느 쪽이 큰지만 견주어 보면 돼요.",
            "카드의 부등호는 '작다(<)'예요. 넣어서 계산한 값이 8보다 작으면 3은 해예요."
          ],
          next: "s1r2"
        },
        /* ────────────────────── S1 R2 · 짐표 창고 ────────────────────── */
        {
          id: "s1r2",
          no: "02",
          name: "짐표 창고",
          nameEn: "THE TAG STOREHOUSE",
          topic: "부등식의 성질 · 짐표를 푸는 순서",
          clock: "겉봉인 ②",
          bg: "./assets/img/room-cargo.jpg",
          enter: [
            {
              who: "narr",
              text: "(다리 어귀 안쪽, 짐표 창고. 밧줄에 짐표 다섯 장이 나란히 걸려 있다.)"
            },
            {
              who: "narr",
              text: "(자루와 상자가 벽에 붙어 있고, 짐표마다 크고 작은 무게가 적혀 있다.)"
            },
            {
              who: "soyul",
              text: "짐표에 부등식이 적혀 있어요! 네 장은 풀 수 있고, 한 장은 비어 있어요."
            },
            {
              who: "hangyeol",
              text: "짐표에 적힌 대로 실어야 해. 하나라도 틀리면 무게가 어긋나."
            },
            {
              who: "harin",
              text: "방향만 맞으면 된다는 거지? …어림으로는 안 되겠네. 하나씩 보자."
            },
            {
              who: "hangyeol",
              text: "양쪽에 같은 수를 더하거나 빼면 방향은 그대로야. 그 규칙부터 쓰자."
            },
            {
              who: "narr",
              text: "(벽에 기댄 긴 자. 눈금이 새겨져 있고, 두 곳에 점이 찍혀 있다. 수직선 밀대다.)"
            },
            {
              who: "soyul",
              text: "이 밀대로 해를 칠하면 되는 거죠? 경계는 채우고, 아니면 비우고요."
            },
            {
              who: "hangyeol",
              text: "그래. 네 장을 다 칠해야 짐표가 풀려."
            },
            {
              who: "harin",
              text: "빈 다섯 번째 장은… 오늘 채워질 자리려나. 일단 네 장부터 보자."
            },
            {
              who: "narr",
              text: "(짐표 창고 안쪽 문 너머로 낮은 저울 판이 보인다.)"
            }
          ],
          hotspots: [
            {
              id: "tags5",
              x: 50,
              y: 33,
              label: "짐표 다섯 장",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "다섯 장의 짐표. 네 장에는 부등식이 하나씩, 다섯 번째는 빈 장이다."
                },
                {
                  who: "narr",
                  text: "x + 3 > 5 · 2x < 8 · −2x > 6 · x − 1 ≤ 2"
                },
                {
                  who: "hangyeol",
                  text: "네 장은 풀 수 있어. 다섯 번째는 아직 아무것도 안 적혀 있고."
                },
                {
                  who: "harin",
                  text: "빈 장은 오늘 우리가 채우는 건가? 이름값 좀 하겠는데."
                }
              ],
              found: "짐표 — x+3>5 · 2x<8 · −2x>6 · x−1≤2, 그리고 빈 장 하나."
            },
            {
              id: "lineRuler",
              x: 83,
              y: 45,
              label: "수직선 밀대",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "긴 자. 가운데가 0이고, 왼쪽으로 −, 오른쪽으로 +. 눈금 간격은 한 칸씩이다."
                },
                {
                  who: "narr",
                  text: "군데군데 점이 찍혀 있다. 채운 점과 빈 점이 번갈아 있다."
                },
                {
                  who: "hangyeol",
                  text: "경계를 넣으면 채우고, 안 넣으면 비워. ●와 ○."
                },
                {
                  who: "soyul",
                  text: "넣는다는 건 그 수가 해라는 뜻이죠? 점 하나가 답을 바꾸네요."
                }
              ],
              found: "수직선 밀대 — 경계가 들어가면 ●, 아니면 ○."
            },
            {
              id: "noeulNote",
              x: 25,
              y: 61,
              label: "짐꾼의 쪽지",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "벽에 손글씨 쪽지가 붙어 있다. '무게는 기분이 아니라 수다.'"
                },
                {
                  who: "narr",
                  text: "그 아래: '넘으면 기운다. 넘기 전에는 아무 일도 없다.'"
                },
                {
                  who: "hangyeol",
                  text: "한계는 넘기 전에도, 넘은 뒤에도 수야."
                },
                {
                  who: "harin",
                  text: "12년 전 짐꾼이 남긴 거려나. 문장이 꽤 단단한걸?"
                }
              ],
              found: "짐꾼의 쪽지 — '무게는 기분이 아니라 수다.'"
            },
            {
              id: "sacks",
              x: 48,
              y: 70,
              label: "자루 더미",
              icon: "▮",
              lines: [
                {
                  who: "narr",
                  text: "자루가 두 종류. 큰 자루에 80, 작은 자루에 50이 찍혀 있다."
                },
                {
                  who: "hangyeol",
                  text: "큰 짐과 작은 짐. 무게가 달라. 하나로 묶어 셀 수 없어."
                },
                {
                  who: "soyul",
                  text: "큰 자루 하나가 작은 자루보다 30 무겁네요."
                }
              ],
              found: "자루 두 종류 — 큰 자루 80, 작은 자루 50."
            },
            {
              id: "window2",
              x: 9,
              y: 35,
              label: "균열 쪽 창",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "창밖으로 균열이 보인다. 어둑한 틈에서 찬 기운이 물결처럼 오른다."
                },
                {
                  who: "harin",
                  text: "저 균열이 다리 밑까지 올라와 있네. 물때를 나중에 봐야겠다."
                }
              ],
              found: "균열 위로 찬 기운이 오른다 — 물때를 살펴야 한다."
            }
          ],
          gate: {
            clues: ["tags5", "lineRuler", "noeulNote"],
            nudge: [
              {
                who: "hangyeol",
                text: "짐표, 수직선 밀대, 짐꾼의 쪽지. 셋을 다 봐야 칠할 수 있어."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "수직선 · 짐표 네 장",
            sub: "FOUR TAGS",
            icon: "▤",
            lead: "짐표 네 장에 일차부등식이 하나씩 적혀 있다. 수직선에 해를 칠해 확인하라. 경계를 포함하면 ●, 포함하지 않으면 ○이다. 네 장을 다 칠하지 못하면 짐표가 풀리지 않고, 다리 위 짐은 무게를 모른 채 그대로 얼어붙는다.",
            steps: [
              {
                type: "setIneq",
                lead: "짐표 1 — x + 3 > 5",
                answer: {
                  op: ">",
                  v: 2
                },
                min: -4,
                max: 6,
                wrong: {
                  who: "hangyeol",
                  text: "경계랑 방향을 같이 봐. 3을 옮기면 경계가 나오고, 그보다 큰 수가 해야."
                }
              },
              {
                type: "setIneq",
                lead: "짐표 2 — 2x < 8",
                answer: {
                  op: "<",
                  v: 4
                },
                min: -2,
                max: 6,
                wrong: {
                  who: "hangyeol",
                  text: "8을 2로 나눈 값이 경계야. 그 경계에서 해가 어느 쪽으로 뻗는지 부등호를 보자."
                }
              },
              {
                type: "setIneq",
                lead: "짐표 3 — −2x > 6",
                answer: {
                  op: "<",
                  v: -3
                },
                min: -6,
                max: 2,
                wrong: {
                  who: "soyul",
                  text: "음수로 나누면 방향이 뒤집혀요. …여기서 자꾸 손이 멈춰요."
                }
              },
              {
                type: "setIneq",
                lead: "짐표 4 — x − 1 ≤ 2",
                answer: {
                  op: "≤",
                  v: 3
                },
                min: -2,
                max: 6,
                wrong: {
                  who: "hangyeol",
                  text: "3이 경계인데 '작거나 같다'야. 3도 해일까?"
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "방향과 경계를 같이 봐야 해. 둘 중 하나만 맞으면 틀린 거야."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "네 장 다 풀었어. x>2 · x<4 · x<−3 · x≤3."
              },
              {
                who: "soyul",
                text: "x < 4네요. '작다'라서 4는 빼야 하고요!"
              },
              {
                who: "narr",
                text: "(네 장이 밧줄에서 떨어진다. 남은 빈 장 하나가 바람에 흔들린다.)"
              },
              {
                who: "narr",
                text: "(창고 안쪽 문이 열린다. 그 너머에 낮은 저울 판과 나무 벽이 보인다.)"
              }
            ],
            explanation: "<h4>부등식의 성질</h4><p>양변에 같은 수를 더하거나 빼도, 같은 <b>양수</b>를 곱하거나 나누어도 부등호의 방향은 그대로입니다. 같은 <b>음수</b>를 곱하거나 나누면 방향이 뒤집힙니다.</p><ul><li>x + 3 &gt; 5 → 양변에서 3을 뺀다 → <b>x &gt; 2</b></li><li>2x &lt; 8 → 양변을 2로 나눈다 → <b>x &lt; 4</b></li><li>−2x &gt; 6 → 양변을 −2로 나누고 방향을 뒤집는다 → <b>x &lt; −3</b></li><li>x − 1 ≤ 2 → 양변에 1을 더한다 → <b>x ≤ 3</b> (경계 3을 포함하므로 ●)</li></ul><p class=\"answer-line\">정답 — x &gt; 2 · x &lt; 4 · x &lt; −3 · x ≤ 3</p>"
          },
          hints: [
            "양쪽에 같은 수를 더하거나 빼도 방향은 그대로예요. x + 3 > 5는 양쪽에서 3을 빼 보세요.",
            "2x < 8은 양변을 2로 나누면 돼요. 양수로 나누면 방향은 그대로고요. −2x > 6은 음수로 나누니 방향이 뒤집혀요.",
            "네 식 모두 x만 남기면 돼요. 음수로 나눌 때 방향이 뒤집히는 것만 기억하세요. 마지막 장은 '작거나 같다'라서 경계도 해, 점을 채워요."
          ],
          next: "s1r3"
        },
        /* ────────────────────── S1 R3 · 한계 저울 ────────────────────── */
        {
          id: "s1r3",
          no: "03",
          name: "한계 저울",
          nameEn: "THE LIMIT SCALE",
          topic: "일차부등식의 활용 · 무게의 범위",
          clock: "겉봉인 ③",
          bg: "./assets/img/room-scale.jpg",
          enter: [
            {
              who: "narr",
              text: "(한계 저울. 판 위에 작은 룬 짐 네 자루가 놓여 있고, 옆 나무 벽에 한계선이 그어져 있다.)"
            },
            {
              who: "hangyeol",
              text: "한계선은 600이야. 이 선을 넘으면 다리가 기운다."
            },
            {
              who: "soyul",
              text: "작은 짐 네 자루는 이미 판 위에 있어요. 남은 건 큰 짐이고요."
            },
            {
              who: "harin",
              text: "큰 짐 하나가 80, 작은 짐 하나가 50. …내가 세 볼게."
            },
            {
              who: "soyul",
              text: "천천히 세요. 넘으면 저울이 알려 줄 거예요."
            },
            {
              who: "narr",
              text: "(판이 조금 내려앉는다. 작은 짐 넷, 200.)"
            },
            {
              who: "hangyeol",
              text: "저울의 한계는 600이야. 어귀 난간의 6과 이어지는지는 나중에 확인하자."
            },
            {
              who: "hangyeol",
              text: "이 방의 규칙은 무게의 부등식이야. 큰 짐을 몇 자루까지 올릴 수 있는지 읽자."
            }
          ],
          hotspots: [
            {
              id: "limit",
              x: 25,
              y: 59,
              label: "한계선 600",
              icon: "▭",
              lines: [
                {
                  who: "narr",
                  text: "나무 벽에 선 하나가 그어져 있고, 그 옆에 600이 새겨져 있다."
                },
                {
                  who: "hangyeol",
                  text: "600을 넘으면 이 선부터 젖어. 넘으면 말이야."
                },
                {
                  who: "soyul",
                  text: "600을 넘으면 안 되고, 딱 600은 되는 거죠? '이하'니까요."
                },
                {
                  who: "hangyeol",
                  text: "그래. 올라간 무게를 다 합쳐서 600 이하면 돼."
                }
              ],
              found: "한계선 600 — 넘으면 기울고, 600까지는 괜찮다."
            },
            {
              id: "adultWeight",
              x: 34,
              y: 43,
              label: "큰 짐 추",
              icon: "◼",
              lines: [
                {
                  who: "narr",
                  text: "큰 짐 무게를 대신하는 추. 바닥에 80이 찍혀 있다."
                },
                {
                  who: "soyul",
                  text: "80. 손으로 들면 묵직하고, 수로 쓰면 짧네요."
                }
              ],
              found: "큰 짐 추 — 80."
            },
            {
              id: "childWeight",
              x: 67,
              y: 60,
              label: "작은 짐 추",
              icon: "◾",
              lines: [
                {
                  who: "narr",
                  text: "작은 짐 무게를 대신하는 추. 50이 찍혀 있고, 네 개가 나란히 놓여 있다."
                },
                {
                  who: "harin",
                  text: "작은 짐 넷. 50씩이면 200이지?"
                },
                {
                  who: "hangyeol",
                  text: "그 200은 이미 판 위에 있어. 남은 건 400뿐이야."
                }
              ],
              found: "작은 짐 추 50 × 4 = 200 (이미 올렸다)."
            },
            {
              id: "deck",
              x: 52,
              y: 68,
              label: "저울 판",
              icon: "◱",
              lines: [
                {
                  who: "narr",
                  text: "판이 살짝 기울어 있다. 지금 올라간 무게는 200."
                },
                {
                  who: "soyul",
                  text: "넘기 전에는 아무 일도 없어요. 넘으면 한 번에 오고요."
                }
              ],
              found: "지금 판 위 — 작은 짐 넷, 200."
            },
            {
              id: "water",
              x: 88,
              y: 30,
              label: "균열 물결",
              icon: "◌",
              lines: [
                {
                  who: "narr",
                  text: "저울 옆 틈으로 균열의 찬 기운이 오른다. 물결이 판 밑을 핥고 있다."
                },
                {
                  who: "harin",
                  text: "저 물결이 판에 닿기 전에 계산을 끝내야 해. 시간 없어!"
                }
              ],
              found: "균열의 찬 기운 — 마루가 젖기 전에 짐을 읽어야 한다."
            }
          ],
          gate: {
            clues: ["limit", "adultWeight", "childWeight"],
            nudge: [
              {
                who: "hangyeol",
                text: "한계선, 큰 짐 추, 작은 짐 추. 셋 다 봐야 식이 서."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "한계 저울 · 큰 짐 몇 자루",
            sub: "THE LIMIT SCALE",
            icon: "◱",
            lead: "작은 룬 짐 네 자루가 이미 판 위에 있습니다. 큰 짐을 몇 자루까지 더 올릴 수 있을까요. 80a + 200 ≤ 600. 한 자루라도 더 올리면 저울 판이 기울고, 그 무게가 다리를 짓누릅니다.",
            steps: [
              {
                type: "scale",
                lead: "판 위에는 작은 짐 넷이 있습니다. 큰 짐을 한 자루씩 올려 보세요. 한계선은 600입니다.",
                child: {
                  w: 50,
                  n: 4
                },
                adult: {
                  w: 80,
                  max: 7
                },
                limit: 600,
                answer: 5,
                prompt: "큰 짐은 최대 몇 자루까지 올릴 수 있는가?",
                over: {
                  who: "soyul",
                  text: "한계를 넘었어요. …넘으면 기울어요."
                },
                under: {
                  who: "hangyeol",
                  text: "아직 안 넘었어. 한 자루 더 올릴 수 있어. 최대를 묻는 거야."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "무게를 다시 더해 봐. 작은 짐 넷이 먼저야."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "큰 짐 다섯 자루, 400. 작은 짐 200. 합해서 600이야."
              },
              {
                who: "soyul",
                text: "딱 600이에요! …넘지 않았어요."
              },
              {
                who: "narr",
                text: "(판이 수평을 찾는다. 돌다리가 한 번 삐걱이고, 조용해진다.)"
              },
              {
                who: "hangyeol",
                text: "넘지 않았어. 딱 맞췄고."
              },
              {
                who: "narr",
                text: "(판 옆 사다리 아래로, 균열에 걸린 철판 하나가 보인다.)"
              }
            ],
            explanation: "<h4>부등식 세우기</h4><p>큰 짐을 a자루라 하면 무게는 80a + 50×4 = <b>80a + 200</b>. 한계가 600이므로</p><p class=\"formula\">80a + 200 ≤ 600 → 80a ≤ 400 → a ≤ 5</p><p>큰 짐은 <b>5자루까지</b>입니다. 5자루면 80×5 + 200 = <b>600</b>으로 한계와 같습니다. '이하(≤)'이므로 600도 괜찮습니다. 6자루면 680이 되어 넘습니다.</p><p>자루 수는 자연수이므로, 답은 부등식의 해 중에서 자연수만 골라야 합니다.</p><p class=\"answer-line\">정답 — 큰 짐 5자루까지 (a ≤ 5)</p>"
          },
          hints: [
            "판 위에는 이미 작은 짐 넷이 있어요. 50×4 = 200. 남은 무게는 600 − 200 = 400이에요.",
            "큰 짐 한 자루가 80이에요. 80×a ≤ 400을 풀면 돼요. 양변을 80으로 나누세요.",
            "판에 이미 올라간 작은 짐 무게를 먼저 빼세요. 남은 무게를 큰 짐 한 자루 무게로 나누면, 넘지 않는 최대 자루 수가 나와요."
          ],
          next: "s1r4"
        },
        /* ────────────────────── S1 R4 · 기울임 판 ────────────────────── */
        {
          id: "s1r4",
          no: "04",
          name: "기울임 판",
          nameEn: "THE TILT PLATE",
          topic: "음수와 방향 · 판을 기울일 때",
          clock: "겉봉인 ④",
          bg: "./assets/img/room-flip.jpg",
          enter: [
            {
              who: "narr",
              text: "(다리 밑. 균열 위에 걸린 철판이 하나 있다. 한쪽이 사슬로 묶여 있다.)"
            },
            {
              who: "hangyeol",
              text: "기울임 판이야. 짐을 반대편에서 당길 때 쓰는 장치야."
            },
            {
              who: "soyul",
              text: "판이 기울면 판에 적힌 게 뒤집혀요!"
            },
            {
              who: "narr",
              text: "(철판 위에 분필 글씨가 있다. −2x > 6. 그 옆에 −x ≤ 5.)"
            },
            {
              who: "hangyeol",
              text: "판이 뒤집히면 부등호의 방향도 같이 뒤집히는 거야."
            },
            {
              who: "harin",
              text: "방향을 못 뒤집으면 계산이 반대로 가겠네. 어림으로 버티면 안 되겠다."
            },
            {
              who: "soyul",
              text: "이 방의 규칙도 같아요. 음수로 나누면 방향이 뒤집혀요."
            }
          ],
          hotspots: [
            {
              id: "plate",
              x: 48,
              y: 45,
              label: "기울임 판",
              icon: "▱",
              lines: [
                {
                  who: "narr",
                  text: "철판 위에 분필 글씨. −2x > 6. 옆에 −x ≤ 5. 아래쪽만 분필이 뭉개져 있다."
                },
                {
                  who: "hangyeol",
                  text: "판을 기울이면 글씨가 반대쪽에서 읽혀. 부등호도 같이 뒤집히고."
                },
                {
                  who: "soyul",
                  text: "그러면 음수로 나눌 때랑 같은 일이 일어나는 거네요!"
                }
              ],
              found: "기울임 판 — −2x > 6 · −x ≤ 5."
            },
            {
              id: "axleArrow",
              x: 42,
              y: 27,
              label: "판 축의 화살표",
              icon: "↔",
              lines: [
                {
                  who: "narr",
                  text: "판 축에 화살표가 새겨져 있다. 축이 돌면 화살표가 반대로 향한다."
                },
                {
                  who: "hangyeol",
                  text: "축이 반대로 돌면 방향도 반대야. 물건이 먼저고 계산이 나중이고."
                }
              ],
              found: "축의 화살표 — 판이 기울면 해의 방향도 뒤집힌다."
            },
            {
              id: "scar",
              x: 73,
              y: 57,
              label: "끊긴 사슬",
              icon: "◍",
              lines: [
                {
                  who: "narr",
                  text: "사슬을 감은 고리에 오래된 긁힘 자국이 있다. 여러 번 기울인 흔적이다."
                },
                {
                  who: "soyul",
                  text: "사슬이 두 겹인데 한 겹은 끊겨 있어요."
                },
                {
                  who: "hangyeol",
                  text: "끊긴 사슬은 다시 이으면 돼. 방향도 다시 잡으면 되고."
                }
              ],
              found: "끊긴 사슬 — 한 번 기울면 방향이 한 번 뒤집힌다."
            },
            {
              id: "tideMark",
              x: 89,
              y: 33,
              label: "물때 기둥",
              icon: "◌",
              lines: [
                {
                  who: "narr",
                  text: "돌기둥에 물때 선이 여섯 줄. 균열 물결이 여섯째 선에 닿았다."
                },
                {
                  who: "harin",
                  text: "물이 여섯째 선까지 왔어. 다리 밑까지 차면 버팀돌이 잠기겠네."
                }
              ],
              found: "물때 기둥 — 균열 물결이 여섯째 선에 닿았다."
            },
            {
              id: "chain",
              x: 12,
              y: 46,
              label: "사슬 두 겹",
              icon: "⛓",
              lines: [
                {
                  who: "narr",
                  text: "판을 묶은 사슬이 두 겹이다. 한 겹은 끊어진 채 늘어져 있다."
                },
                {
                  who: "harin",
                  text: "끊긴 한 겹은 나중에 이을 수 있지. 지금은 판을 기울이는 게 먼저야."
                }
              ],
              found: "사슬 두 겹 — 한 겹은 끊어져 있다."
            }
          ],
          gate: {
            clues: ["plate", "axleArrow", "scar"],
            nudge: [
              {
                who: "hangyeol",
                text: "판과 축, 그리고 끊긴 사슬. 셋 다 봐야 해."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "기울임 판 · 두 식",
            sub: "THE TILT PLATE",
            icon: "▱",
            lead: "판을 기울이면 부등호의 방향이 뒤집힙니다. 나누거나 뒤집어 x의 계수를 1로 만들고 방향을 맞추세요. 방향을 그대로 두면 해가 반대쪽으로 가서, 다리 위 짐을 엉뚱한 쪽으로 싣게 됩니다.",
            steps: [
              {
                type: "flip",
                lead: "−2x > 6 — 판에 적힌 식을 x만 남기는 꼴로 만드세요.",
                start: {
                  a: -2,
                  op: ">",
                  b: 6
                },
                answer: {
                  a: 1,
                  op: "<",
                  b: -3
                },
                wrong: {
                  who: "soyul",
                  text: "…방향이 아직 그대로예요. 음수로 나눴으니 판이 뒤집혀야죠."
                }
              },
              {
                type: "flip",
                lead: "−x ≤ 5 — 계수 −1을 1로, 방향도 함께 맞추세요.",
                start: {
                  a: -1,
                  op: "≤",
                  b: 5
                },
                answer: {
                  a: 1,
                  op: "≥",
                  b: -5
                },
                wrong: {
                  who: "hangyeol",
                  text: "−x는 계수 −1이야. 방향이 한 번 뒤집혀야 하고."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "판 상태를 다시 봐. 계수와 방향, 둘 다."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "x < −3, 그리고 x ≥ −5. 이게 해야."
              },
              {
                who: "soyul",
                text: "…뒤집었더니 방향이 바뀌었어요! 이거 처음 해 봤어요."
              },
              {
                who: "narr",
                text: "(판이 수평으로 돌아온다. 사슬이 짧게 울린다.)"
              },
              {
                who: "narr",
                text: "(사슬이 풀리며, 다리 위 난간으로 오르는 계단이 열린다.)"
              }
            ],
            explanation: "<h4>음수를 곱하거나 나누면</h4><p>양변에 같은 음수를 곱하거나 나누면 부등호의 <b>방향이 뒤집힙니다</b>. 수직선에서 보면 부호가 반대쪽으로 넘어가기 때문입니다.</p><ul><li>−2x &gt; 6 → 양변을 2로 나누면 −x &gt; 3 → 양변에 −1을 곱하면 <b>x &lt; −3</b></li><li>−x ≤ 5 → 양변에 −1을 곱하면 <b>x ≥ −5</b></li></ul><p>한 번에 풀어도 됩니다. −2x &gt; 6의 양변을 −2로 나누면서 방향을 뒤집으면 바로 x &lt; −3입니다.</p><p class=\"answer-line\">정답 — x &lt; −3 · x ≥ −5</p>"
          },
          hints: [
            "−2x > 6의 양변을 2로 나누면 −x > 3이에요. 아직 x의 계수가 −1이죠.",
            "계수를 1로 만들려면 양변에 −1을 곱해요. 그때 부등호 방향이 뒤집혀요.",
            "계수가 −1이면 양쪽에 −1을 곱하세요. 부등호가 한 번 뒤집혀요. 두 식 모두 한 번씩 뒤집으면 돼요."
          ],
          next: "s1r5"
        },
        /* ────────────────────── S1 R5 · 다리 끝 봉인함 ────────────────────── */
        {
          id: "s1r5",
          no: "05",
          name: "다리 끝 봉인함",
          nameEn: "THE BRIDGE-END VAULT",
          topic: "자연수 해 · 경계는 들어가는가",
          clock: "겉봉인 ⑤",
          bg: "./assets/img/room-vault.jpg",
          enter: [
            {
              who: "narr",
              text: "(다리 끝 난간. 돌에 식이 새겨져 있고, 옆에 낡은 쇠봉인함이 박혀 있다.)"
            },
            {
              who: "hangyeol",
              text: "봉인함은 난간에 박혀 있어. 열려면 수 하나를 넣어야 해."
            },
            {
              who: "soyul",
              text: "3x − 5 ≤ 7. 난간에 새겨진 식이에요."
            },
            {
              who: "harin",
              text: "그 식의… 자연수 해의 개수를 넣으라고 적혀 있네."
            },
            {
              who: "hangyeol",
              text: "자연수는 1부터야. 0은 자연수가 아니고."
            },
            {
              who: "narr",
              text: "(봉인함 다이얼에는 0부터 9까지. 옆에 작은 홈 — 돌조각이 빠진 자리다.)"
            },
            {
              who: "soyul",
              text: "이 잠금도 초대 교장이 시칸마다 걸어 둔 거겠죠."
            }
          ],
          hotspots: [
            {
              id: "carved",
              x: 18,
              y: 20,
              label: "난간의 식",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "3x − 5 ≤ 7. 새긴 선이 깊고 고르다. 사람 손으로 판 것이 아니다."
                },
                {
                  who: "hangyeol",
                  text: "초대 교장이 시칸마다 남긴 각인과 같은 결이야."
                },
                {
                  who: "harin",
                  text: "시험 문제처럼 반듯한데? 한 번에 맞히면 이름값 하겠네."
                }
              ],
              found: "난간에 새긴 식 — 3x − 5 ≤ 7."
            },
            {
              id: "vault",
              x: 47,
              y: 44,
              label: "다리 끝 봉인함",
              icon: "▣",
              lines: [
                {
                  who: "narr",
                  text: "쇠봉인함. 다이얼 0~9. 옆에 한 줄이 새겨져 있다. '자연수 해의 개수.'"
                },
                {
                  who: "soyul",
                  text: "답이 맞아야 봉인함이 열려요. …오늘은 넘지 않았으면 좋겠어요."
                }
              ],
              found: "다리 끝 봉인함 — 자연수 해의 개수를 넣는다."
            },
            {
              id: "woodChip",
              x: 27,
              y: 64,
              label: "빠진 돌조각",
              icon: "◈",
              lines: [
                {
                  who: "narr",
                  text: "난간에서 빠진 돌조각. '버팀돌 4'라는 표시가 새겨져 있고, 물때가 묻어 있다."
                },
                {
                  who: "hangyeol",
                  text: "버팀돌 4… 시칸 10에서 본 룬 카드 뒷면의 표시와 같아."
                },
                {
                  who: "harin",
                  text: "다리를 받치는 넷째 돌이라는 건가? 왜 이게 여기 빠져 있지."
                }
              ],
              found: "빠진 돌조각 — '버팀돌 4' 표시와 물때가 묻어 있다."
            },
            {
              id: "noeulNote2",
              x: 78,
              y: 33,
              label: "봉인함 옆 계산 노트",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "노트가 봉인함 옆에 끼워져 있다. '3×1−5 = −2 ≤ 7 참. 3×2−5 = 1 ≤ 7 참.'"
                },
                {
                  who: "hangyeol",
                  text: "하나씩 넣어 본 흔적이야. …5까지 넣어 보니 5는 해가 아니래."
                },
                {
                  who: "soyul",
                  text: "5를 넣으면 10이니까 7보다 크죠. 거기서 멈추는 거네요."
                }
              ],
              found: "계산 노트 — 하나씩 넣어 본 흔적, 5는 해가 아니다."
            },
            {
              id: "mark4",
              x: 7,
              y: 42,
              label: "다리 끝 표지",
              icon: "◭",
              lines: [
                {
                  who: "narr",
                  text: "다리 끝의 표지. 4. 버팀돌 넷 중 마지막을 가리킨다."
                },
                {
                  who: "hangyeol",
                  text: "버팀돌 4가 이 난간 아래에 있다는 뜻일 거야."
                }
              ],
              found: "다리 끝 표지 — 버팀돌 4, 여기서 마무리한다."
            }
          ],
          gate: {
            clues: ["carved", "vault", "woodChip"],
            nudge: [
              {
                who: "hangyeol",
                text: "새긴 식, 봉인함, 빠진 돌조각. 셋 다 봐야 해."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "다리 끝 봉인함",
            sub: "THE BRIDGE-END VAULT",
            icon: "▣",
            lead: "난간에 새긴 3x − 5 ≤ 7. 봉인함은 이 식의 자연수 해의 개수를 묻습니다. 먼저 식을 풀고, 수직선에 해를 칠한 뒤 개수를 넣으세요. 개수를 틀리면 봉인함이 열리지 않고, 겉봉인 다섯 고리는 마지막 하나가 남습니다.",
            steps: [
              {
                type: "choice",
                lead: "난간의 3x − 5 ≤ 7을 풀면?",
                prompt: "3x − 5 ≤ 7, 해는 어디까지인가?",
                options: [
                  {
                    text: "x ≤ 4",
                    ok: true
                  },
                  {
                    text: "x ≥ 4",
                    who: "hangyeol",
                    feedback: "−5를 옮기면 +5가 돼. 3x ≤ 12. '≤'니까 4보다 작은 쪽이 해야."
                  },
                  {
                    text: "x ≤ 12",
                    who: "soyul",
                    feedback: "12는 3x의 값이에요. 3으로 한 번 더 나눠야 x가 돼요."
                  },
                  {
                    text: "x < 4",
                    who: "soyul",
                    feedback: "'작거나 같다'예요. 4를 넣어 보세요. 7 ≤ 7은 참이잖아요."
                  }
                ]
              },
              {
                type: "paintNat",
                lead: "x ≤ 4인 자연수를 수직선에 모조리 칠하세요.",
                prompt: "자연수만 칠합니다. 다시 누르면 칠이 지워집니다.",
                min: -2,
                max: 8,
                targets: [1, 2, 3, 4]
              },
              {
                type: "fields",
                lead: "칠한 자연수의 개수를 봉인함에 넣으세요.",
                fields: [
                  {
                    key: "cnt",
                    label: "자연수 해의 개수 (수만)",
                    answer: 4,
                    width: 2,
                    traps: {
                      "3": {
                        who: "hangyeol",
                        text: "'작거나 같다'야. 경계를 넣으면 참이 되는지 직접 확인해 봐."
                      },
                      "5": {
                        who: "soyul",
                        text: "0을 넣으면 다섯 개지만요. 자연수는 1부터예요. 0은 자연수가 아니에요."
                      },
                      "8": {
                        who: "hangyeol",
                        text: "경계를 넘는 첫 자연수부터 하나씩 넣어 봐. 거기서부터는 해가 아니야."
                      },
                      "12": {
                        who: "soyul",
                        text: "12는 x가 아니라 3x의 값이에요. 지금 묻는 건 개수고요."
                      }
                    }
                  }
                ],
                wrong: {
                  who: "hangyeol",
                  text: "칠한 걸 다시 세. 경계를 포함했는지부터 봐."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "식을 먼저 풀어. 3x ≤ 12."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "답은 넷. 1, 2, 3, 4야."
              },
              {
                who: "narr",
                text: "(다이얼이 네 번 돌아간다. 봉인함이 열린다. 안쪽엔 빈 돌 칸 하나.)"
              },
              {
                who: "soyul",
                text: "…넷이요. 버팀돌 넷이랑 같은 수네요!"
              },
              {
                who: "hangyeol",
                text: "우연은 없어. 이 칸은 다음 고리의 몫이야."
              },
              {
                who: "narr",
                text: "(다리 난간 너머, 균열 그늘로 흰 가면 하나가 스쳤다. 눈 깜짝할 사이에 사라졌다.)"
              },
              {
                who: "harin",
                text: "…방금, 저기 누가 있었지? 가면 쓴 사람이?"
              },
              {
                who: "soyul",
                text: "가면? 시칸 안에 다른 사람이 있는 거예요?"
              },
              {
                who: "narr",
                text: "(대답 대신, 다리 아래에서 찬 바람이 올라왔다.)"
              }
            ],
            explanation: "<h4>자연수 해의 개수</h4><p>3x − 5 ≤ 7 → 3x ≤ 12 → <b>x ≤ 4</b>. 해는 4 이하의 모든 수입니다.</p><p>그중 <b>자연수</b>만 고르면 1, 2, 3, 4 — 모두 <b>4개</b>입니다. 자연수는 1부터 시작하므로 0은 들어가지 않습니다. 경계인 4는 '작거나 같다'이므로 포함됩니다.</p><p class=\"answer-line\">정답 — 자연수 해 1, 2, 3, 4 · 개수 4개</p>"
          },
          hints: [
            "3x − 5 ≤ 7은 −5를 오른쪽으로 넘기면 3x ≤ 12가 돼요.",
            "양변을 3으로 나누면 x의 범위가 나와요. '작거나 같다'니까 경계도 해예요.",
            "풀면 경계가 나와요. 자연수는 1부터 세고, 경계가 들어가는지 확인한 뒤 0은 빼고 세어 보세요."
          ],
          next: null
        }
      ],
      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "반쯤 녹은 돌다리",
        bg: "./assets/img/ending-normal-1.jpg",
        cuts: [
          {
            bg: "./assets/img/ending-normal-1.jpg",
            caption: "다리 위 얼음이 반쯤 녹고, 룬 짐들이 제자리를 드러낸다."
          },
          {
            bg: "./assets/img/ending-normal-2.jpg",
            caption: "다리 끝 봉인함의 빈 돌 칸은 아직 비어 있다."
          }
        ],
        letterTitle: "마루 교수의 한계 실습 쪽지",
        letter: [
          "한계 실습을 마친 세 견습생에게 — 마루",
          "",
          "겉봉인 다섯 고리를 풀었다. 눈은 읽고, 손은 새기고, 입은 이름을 불렀다.",
          "한계 이하를 읽는 규칙(일차부등식)으로 다리 위 얼음이 반쯤 녹았다.",
          "",
          "그러나 다리 아래 버팀돌 4는 아직 얼어 있다. 속봉인이다.",
          "초대 교장이 '수식을 제대로 아는 자만 대종을 깨우게' 심어 둔 함정 각인은 정답처럼 보인다.",
          "거기에 최근 누군가 새 각인을 덧새겼다. 얼지 않은 각인이다. 누구인지는 아직 모른다.",
          "읽지 않고 넘기면 다리가 못 버티고, 읽고 간파하면 열한 번째 톱니가 제자리에 든다.",
          "",
          "다음 실습은 속봉인부터다. 틀린 룬은 부끄러운 게 아니야. 틀린 걸 못 보고 넘기는 게 부끄러운 거야."
        ],
        note: "겉봉인 다섯 고리는 모두 풀렸다. 그러나 다리 아래 버팀돌 4가 얼어붙어 있다. 속봉인은 초대 교장이 심어 둔 함정 각인이었고, 그 위에 최근 누군가 새 각인을 덧새겼다. 12년 전 대정지 때 이 다리는 마지막 짐 한 자루를 건너지 못한 채 얼었다. 그 한 자루가 바로 속봉인이다. 다음 실습에서 속봉인 네 겹을 읽어야 열한 번째 톱니가 제자리에 든다.",
        outro: "돌다리의 얼음이 반쯤 녹고, 대종의 열한 번째 톱니가 천천히 제자리를 향해 돌기 시작했다. 묵 할아버지는 '얼음은 맞는 수가 쓰일 때까지 기다리는 거란다'고 웃었고, 마루 교수는 다음 교시 종이 울리기 전에 돌아오라고 했다. 세 사람은 겉봉인 다섯 고리를 지나 다리 어귀로 돌아섰다. 등 뒤로 룬 짐들이 반쯤 녹아 빛났다. 다리 아래 얼어붙은 버팀돌 4와, 난간 너머 스쳤던 흰 가면이 아직 눈에 밟혔다."
      },
      recap: [
        {
          title: "부등식의 해",
          body: "값을 넣어 참이 되면 해다. 방정식처럼 해가 하나뿐인 것은 아니다."
        },
        {
          title: "부등식의 성질",
          body: "같은 수를 더하거나 빼도, 양수를 곱하거나 나누어도 방향은 변하지 않는다."
        },
        {
          title: "음수와 방향",
          body: "음수를 곱하거나 나누면 방향이 뒤집힌다. −2x>6 → x<−3."
        },
        {
          title: "이상과 초과",
          body: "≤·≥는 경계를 포함(●), <·>는 포함하지 않는다(○). 한계와 딱 맞아도 괜찮다."
        },
        {
          title: "자연수 해",
          body: "해 중에서 자연수만 고른다. 1부터 세고, 경계가 들어가면 경계도 센다."
        }
      ],
    },
    2: {
      key: 2,
      label: "STAGE 2",
      name: "2단계 · 속봉인 네 겹",
      shortName: "속봉인 네 겹",
      tagline: "속봉인 함정 각인 → 진엔딩",
      start: {
        kicker: "STAGE 2 · 속봉인 네 겹",
        name: "기울임 판 아래",
        topic: "속봉인 · 방향과 부호와 분수"
      },
      finale: {
        kicker: "TRUE · 속봉인 해제",
        name: "건너도 되는 곳",
        topic: "한계의 참뜻"
      },
      rooms: [
        /* ────────────────────── S2 R1 · 기울임 판 아래 ────────────────────── */
        {
          id: "s2r1",
          no: "01",
          name: "기울임 판 아래",
          nameEn: "UNDER THE TILT PLATE",
          topic: "계수 −1 · 방향이 뒤집히는 판",
          clock: "속봉인 ①",
          bg: "./assets/img/room-flip.jpg",
          enter: [
            {
              who: "narr",
              text: "(얼음이 반쯤 녹은 다리 아래. 기울임 판 밑으로 좁은 틈이 드러났다.)"
            },
            {
              who: "narr",
              text: "(그 틈 그늘에 낯선 그림자가 서 있다. 흰 가면을 쓴 남자다.)"
            },
            {
              who: "veil",
              text: "…거기까지 왔나. 제법 자랐군."
            },
            {
              who: "soyul",
              text: "누구세요? 가면을… 왜 쓰고 있는 거예요?"
            },
            {
              who: "veil",
              text: "베일이다. 가면 시험관이라고 불러라."
            },
            {
              who: "veil",
              text: "그 문을 열면, 네가 아는 아카데미가 얼음처럼 깨진다."
            },
            {
              who: "harin",
              text: "왜 가면을 썼지? 얼굴을 못 보여 줄 이유라도 있나?"
            },
            {
              who: "veil",
              text: "…묻지 마라. 지금 네게 필요한 건 내 얼굴이 아니다."
            },
            {
              who: "hangyeol",
              text: "…잠깐. 봉인함 옆의 새 각인, 당신이 새긴 거야?"
            },
            {
              who: "veil",
              text: "그렇다. 이 다리의 속봉인은 초대 교장이 심은 것이다. 그 위에 내가 네 겹을 더 얹었다."
            },
            {
              who: "veil",
              text: "내 각인은 반듯해 보일 것이다. 그럴수록 다시 읽어라. 내 각인에 걸리면 내가 직접 대답해 주지."
            },
            {
              who: "veil",
              text: "한계는 넘지 않는 쪽만 세면 된다고 생각하나? 음수로 나누면 방향이 뒤집힌다."
            },
            {
              who: "veil",
              text: "…그래도 열 테면 열어 보아라. 무너지는 건 네 몫이다."
            },
            {
              who: "narr",
              text: "(가면의 남자가 판 그늘로 물러섰다. 가면 너머의 눈이 아직 세 사람을 보고 있다.)"
            },
            {
              who: "soyul",
              text: "…에이, 일단 읽어 보자! 해든아, 먼저 봐 줘요."
            },
            {
              who: "harin",
              text: "가면 값 좀 나가는 사람이네. 각인을 네 겹이나 얹어 두다니."
            },
            {
              who: "hangyeol",
              text: "…좁은 길이야. 판 밑면의 −x부터 읽자. 계수가 −1인 식이야."
            }
          ],
          hotspots: [
            {
              id: "plate2",
              x: 48,
              y: 45,
              label: "기울임 판 밑면",
              icon: "▱",
              lines: [
                {
                  who: "narr",
                  text: "판 밑면에 −x > 5. 계수 −1이 보이지 않게 적혀 있다."
                },
                {
                  who: "hangyeol",
                  text: "−x는 −1x야. 계수가 없는 게 아니라, −1이 생략된 거고."
                },
                {
                  who: "soyul",
                  text: "…그걸 몰랐어요. 저는 그냥 x인 줄 알았어요."
                }
              ],
              found: "판 밑면의 식 — −x > 5 (계수 −1)."
            },
            {
              id: "axleArrow2",
              x: 42,
              y: 27,
              label: "축의 화살표",
              icon: "↔",
              lines: [
                {
                  who: "narr",
                  text: "축의 화살표. 판이 기울면 화살표가 반대로 선다."
                },
                {
                  who: "hangyeol",
                  text: "방향이 뒤집히면, 해도 반대쪽으로 가."
                }
              ],
              found: "축의 화살표 — 판을 한 번 기울이면 방향도 한 번 뒤집힌다."
            },
            {
              id: "scar2",
              x: 73,
              y: 57,
              label: "끊긴 사슬",
              icon: "◍",
              lines: [
                {
                  who: "narr",
                  text: "사슬 고리에 긁힘 자국이 깊다. 방향을 놓칠 때마다 판이 되돌아온 흔적이다."
                },
                {
                  who: "harin",
                  text: "여기서 누가 몇 번이나 틀린 걸까. …베일 씨 각인은 하나도 안 긁혔네."
                }
              ],
              found: "사슬의 긁힘 — 방향을 놓칠 때마다 판이 되돌아온 자국."
            },
            {
              id: "tideMark2",
              x: 89,
              y: 33,
              label: "물때 기둥",
              icon: "◌",
              lines: [
                {
                  who: "narr",
                  text: "균열 물결이 물때 기둥의 여섯째 선에 닿은 채 멈춰 있다."
                },
                {
                  who: "hangyeol",
                  text: "물결이 여섯째 선에 닿은 채 출렁여. 저 선이 다음 방의 열쇠겠어."
                }
              ],
              found: "물때 기둥 — 균열 물결이 여섯째 선에 멈춰 있다."
            }
          ],
          gate: {
            clues: ["plate2", "axleArrow2", "scar2"],
            nudge: [
              {
                who: "hangyeol",
                text: "판 밑면의 식, 축의 화살표, 끊긴 사슬. 셋부터 봐."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "기울임 판 · 두 번째",
            sub: "TILT AGAIN",
            icon: "▱",
            lead: "−x > 5. 계수 −1을 1로 만들면서 방향이 어디로 가는지 판에 맡기세요. 방향을 그대로 두면 해가 반대쪽으로 가서, 다리 위 짐의 한계가 통째로 뒤집힙니다.",
            steps: [
              {
                type: "flip",
                lead: "−x > 5 — 계수를 1로 만들고 방향을 고르세요.",
                start: {
                  a: -1,
                  op: ">",
                  b: 5
                },
                answer: {
                  a: 1,
                  op: "<",
                  b: -5
                },
                wrong: {
                  who: "veil",
                  text: "…아직 방향이 그대로군. −1을 곱했으니 판이 뒤집혀야지."
                }
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "−x의 계수는 −1이야. 방향을 한 번 뒤집어야 해."
            },
            solveLines: [
              {
                who: "soyul",
                text: "x < −5. …이번엔 제가 뒤집었어요!"
              },
              {
                who: "veil",
                text: "…읽긴 읽는군. 다음 겹도 그렇게 반듯하게 읽어 보아라."
              },
              {
                who: "narr",
                text: "(판이 수평으로 돌아온다. 사슬이 두 번, 짧게 울린다.)"
              },
              {
                who: "narr",
                text: "(판을 지나, 짐표 창고 위쪽 걸이방으로 오르는 계단이 열린다.)"
              }
            ],
            explanation: "<h4>함정 — 방향을 그대로 두는 것</h4><p>−x &gt; 5에서 가장 흔한 실수는 <b>x &gt; −5</b>라고 적는 것입니다. 계수 −1을 1로 만들었으니 방향이 뒤집혀야 합니다. −x &gt; 5 → 양변에 −1을 곱하면 <b>x &lt; −5</b>.</p><p>확인은 대입으로 합니다. x = −6은 해일까요? −(−6) = 6 &gt; 5, 참입니다. x = 0은? 0 &gt; 5, 거짓입니다. 그러니 0은 해가 아닙니다. −5보다 작은 쪽이 해입니다.</p><p class=\"answer-line\">정답 — x &lt; −5</p>"
          },
          hints: [
            "−x는 −1×x예요. 계수를 1로 만들려면 양변에 −1을 곱해야 해요.",
            "음수를 곱하면 부등호 방향이 뒤집혀요. 5도 부호가 바뀌고요.",
            "x = 0을 넣어 보세요. 0 > 5가 거짓이면 0은 해가 아니에요. 대입하면 해가 어느 쪽인지 보여요."
          ],
          next: "s2r2"
        },
        /* ────────────────────── S2 R2 · 짐표 걸이방 ────────────────────── */
        {
          id: "s2r2",
          no: "02",
          name: "짐표 걸이방",
          nameEn: "THE TAG HANGER",
          topic: "이항과 부호 · 0은 자연수가 아니다",
          clock: "속봉인 ②",
          bg: "./assets/img/room-cargo.jpg",
          enter: [
            {
              who: "narr",
              text: "(짐표 창고 위 걸이방. 밧줄마다 짐표가 다시 걸려 있다. 이번엔 두 장이 겹쳐 있다.)"
            },
            {
              who: "hangyeol",
              text: "…여기도 베일이 다녀간 것 같아. 짐표에 새 각인이 하나 더 찍혀 있어."
            },
            {
              who: "soyul",
              text: "두 장이 겹쳐 있으면, 두 장 다 풀어야 한다는 뜻이죠?"
            },
            {
              who: "soyul",
              text: "5x − 2 ≥ 3x + 4. 양쪽에 x가 다 있어요."
            },
            {
              who: "harin",
              text: "x를 한쪽으로 모으면 되는 거지. …근데 부호 바꾸는 거, 나도 자주 틀려."
            },
            {
              who: "hangyeol",
              text: "옮기면 부호가 바뀌어. 그것만 지키면 돼."
            },
            {
              who: "soyul",
              text: "별하야, 한 항씩 옮겨 봐요. 제가 옆에서 볼게요."
            }
          ],
          hotspots: [
            {
              id: "tags2",
              x: 50,
              y: 33,
              label: "겹친 짐표",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "겹친 짐표 두 장. 위에는 5x − 2 ≥ 3x + 4, 아래에는 x < 3이 적혀 있다."
                },
                {
                  who: "hangyeol",
                  text: "겹친 두 장을 다 풀라는 뜻이야. 위는 x의 범위, 아래는 자연수 해고."
                },
                {
                  who: "soyul",
                  text: "그러면 두 번 계산해야 하는 거네요."
                }
              ],
              found: "겹친 짐표 — 위에 5x−2≥3x+4, 아래에 x<3."
            },
            {
              id: "bins",
              x: 25,
              y: 61,
              label: "빈 자루 상자",
              icon: "▮",
              lines: [
                {
                  who: "narr",
                  text: "빈 자루 상자. 안쪽에 개수를 적는 칸이 있다. 0부터 적혀 있다."
                },
                {
                  who: "harin",
                  text: "0부터 세는 칸이라… 사람 수는 그렇다 쳐도 자연수는 1부터잖아."
                },
                {
                  who: "hangyeol",
                  text: "기억해. 0은 자연수가 아니야. 세는 수는 1부터야."
                }
              ],
              found: "개수 칸 — 0부터 적혀 있다. 자연수는 1부터."
            },
            {
              id: "scaleNote",
              x: 78,
              y: 70,
              label: "베일의 새 각인 쪽지",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "노트가 한 장 걸려 있다. '5x − 2 ≥ 3x + 4. 3x를 왼쪽으로, −2를 오른쪽으로.'"
                },
                {
                  who: "narr",
                  text: "그 아래 아직 얼지 않은 새 각인이 있다. '−2를 옮기면 −2 그대로.'"
                },
                {
                  who: "hangyeol",
                  text: "이거… 아까 그 새 각인이야. 베일이 덧붙인 함정이야."
                },
                {
                  who: "soyul",
                  text: "옮기면 부호가 바뀌는데요. −2가 그대로면 2x ≥ 2가 되네요!"
                },
                {
                  who: "harin",
                  text: "답이 1이 되는 함정이었네. 어림으로 베끼면 딱 걸리겠다."
                }
              ],
              found: "베일의 새 각인 — '−2를 옮기면 −2 그대로.' 옮기면 부호가 바뀐다."
            },
            {
              id: "hook",
              x: 9,
              y: 35,
              label: "균열 쪽 창",
              icon: "◫",
              lines: [
                {
                  who: "narr",
                  text: "창밖. 균열 물결이 아까보다 더 높다. 다리 기둥의 물때가 가까워졌다."
                },
                {
                  who: "harin",
                  text: "물이 곧 여섯째 선을 넘겠어. 두 조건을 다 풀기 전에 말이야."
                }
              ],
              found: "균열 물결이 더 높아졌다 — 물때 기둥을 살펴야 한다."
            }
          ],
          gate: {
            clues: ["tags2", "bins", "scaleNote"],
            nudge: [
              {
                who: "hangyeol",
                text: "겹친 짐표, 빈 자루 상자, 새 각인 쪽지. 셋 다 봐야 해."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "걸이방 · 겹친 짐표",
            sub: "TWO CONDITIONS",
            icon: "▤",
            lead: "두 조건을 차례로 풉니다. 이항할 때 부호가 바뀌는지, 자연수를 셀 때 0을 넣지 않는지 확인하세요. 부호를 놓치면 답이 어긋나 짐이 한계를 넘고, 다리는 그 무게를 못 견딥니다.",
            steps: [
              {
                type: "typeIneq",
                lead: "5x − 2 ≥ 3x + 4",
                prompt: "x의 범위를 적으세요. (보기: x>1)",
                answer: {
                  op: "≥",
                  v: 3
                },
                traps: [
                  {
                    op: "≥",
                    v: 1,
                    who: "veil",
                    text: "−2를 오른쪽으로 옮기면 +2가 된다. 4에 2를 더한 값이 오른쪽에 남지."
                  },
                  {
                    op: ">",
                    v: 3,
                    who: "hangyeol",
                    text: "'크거나 같다'야. x = 3을 넣어 보면 13 ≥ 13이라 참이고."
                  },
                  {
                    op: "≤",
                    v: 3,
                    who: "hangyeol",
                    text: "3x를 왼쪽으로 옮기면 5x−3x = 2x야. 계수가 양수니까 방향은 그대로고."
                  },
                  {
                    op: "≥",
                    v: 6,
                    who: "veil",
                    text: "그 수는 2x의 값이다. x를 묻고 있으니 한 번 더 나눠야지."
                  }
                ]
              },
              {
                type: "choice",
                lead: "x < 3을 참으로 만드는 자연수를 모두 고르세요.",
                prompt: "x < 3에서 자연수 해를 고르면?",
                options: [
                  {
                    text: "1, 2",
                    ok: true
                  },
                  {
                    text: "0, 1, 2",
                    who: "soyul",
                    feedback: "0은 자연수가 아니에요. 자연수는 1부터라고요."
                  },
                  {
                    text: "1, 2, 3",
                    who: "hangyeol",
                    feedback: "'작다'야. 3은 해가 아니야. 3 < 3은 거짓이고."
                  },
                  {
                    text: "0, 1, 2, 3",
                    who: "hangyeol",
                    feedback: "0도 3도 아니야. 자연수는 1부터고, 경계는 포함하지 않아."
                  }
                ]
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "이항한 부호랑 경계를 다시 봐."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "x ≥ 3. 그리고 x < 3에서 자연수는 1, 2뿐이야."
              },
              {
                who: "harin",
                text: "2x ≥ 6이지? −2를 +2로 안 바꾸면 1이 나오니까… 함정에 걸릴 뻔했어."
              },
              {
                who: "narr",
                text: "(겹친 짐표가 두 장으로 갈라진다. 아래 장에 작은 글씨. '0은 세는 수가 아니다.')"
              },
              {
                who: "narr",
                text: "(걸이방 창 밖, 물때 기둥 아래로 내려가는 사다리가 보인다.)"
              }
            ],
            explanation: "<h4>함정 — 이항하며 부호를 잊는 것, 자연수에 0을 넣는 것</h4><p>5x − 2 ≥ 3x + 4 → 3x를 왼쪽으로 옮기면 −3x, −2를 오른쪽으로 옮기면 +2. → 2x ≥ 6 → <b>x ≥ 3</b>. 옮길 때는 부호가 바뀝니다.</p><p>x &lt; 3의 자연수는 <b>1, 2</b>입니다. 자연수는 1, 2, 3, …이고 <b>0은 자연수가 아닙니다.</b> 경계 3은 '작다'에 포함되지 않습니다.</p><p class=\"answer-line\">정답 — x ≥ 3 · 자연수 해 1, 2</p>"
          },
          hints: [
            "x를 왼쪽으로 모으면 5x − 3x = 2x예요. −2는 오른쪽으로 옮기면 +2가 되어 4 + 2 = 6.",
            "2x ≥ 6에서 양변을 2로 나누면 경계가 나와요. 옮길 때 부호가 바뀐 것도 함께 보세요.",
            "옮긴 항의 부호가 바뀌었는지 확인하세요. 자연수는 1부터 세고, 경계는 '작다'라서 들어가지 않아요."
          ],
          next: "s2r3"
        },
        /* ────────────────────── S2 R3 · 물때 기둥 ────────────────────── */
        {
          id: "s2r3",
          no: "03",
          name: "물때 기둥",
          nameEn: "THE TIDE PILLAR",
          topic: "분수 계수 · 6은 들어가는가",
          clock: "속봉인 ③",
          bg: "./assets/img/room-tideline.jpg",
          enter: [
            {
              who: "narr",
              text: "(물때 기둥 아래. 돌기둥에 물자국이 겹겹이 남아 있고, 난간에 식이 하나 더 있다.)"
            },
            {
              who: "soyul",
              text: "x/2 ≥ 3. …이번엔 분수예요."
            },
            {
              who: "hangyeol",
              text: "나눈 것을 되돌리려면 곱해. 2로 나눴으면 2를 곱하고."
            },
            {
              who: "harin",
              text: "나 여기서 1.5라고 적을 뻔했어. 3을 2로 나누면 1.5니까… 아, 그게 아니구나."
            },
            {
              who: "hangyeol",
              text: "나눈 걸 되돌리는 거야. 3을 또 나누는 게 아니라."
            },
            {
              who: "soyul",
              text: "물때 기둥은 균열 물결이 어디까지 차는지 알려 주는 기둥이에요."
            },
            {
              who: "hangyeol",
              text: "이 방의 법칙도 그대로야. 나눈 것을 되돌리면 경계가 서."
            }
          ],
          hotspots: [
            {
              id: "fracCarve",
              x: 64,
              y: 17,
              label: "난간의 분수 식",
              icon: "▤",
              lines: [
                {
                  who: "narr",
                  text: "x/2 ≥ 3. 분수 칸이 따로 파여 있다. 누가 여러 번 고쳐 쓴 자국."
                },
                {
                  who: "hangyeol",
                  text: "고친 자리가 세 군데. 누군가 세 번 틀렸다는 뜻이야."
                },
                {
                  who: "soyul",
                  text: "세 번 틀리고도 다시 고쳐 놓은 걸 보니, 포기 안 한 사람이네요."
                }
              ],
              found: "분수 식 — x/2 ≥ 3 (고친 자국 세 군데)."
            },
            {
              id: "tidemarks",
              x: 28,
              y: 44,
              label: "물자국",
              icon: "◌",
              lines: [
                {
                  who: "narr",
                  text: "돌기둥에 물자국이 여섯 줄. 맨 위의 줄이 오늘 물결이 닿은 자리다."
                },
                {
                  who: "harin",
                  text: "균열 물결이 6까지 올라왔어. 이 선에 닿아야 기둥의 룬이 깨어나."
                },
                {
                  who: "hangyeol",
                  text: "6은 되고, 6보다 낮으면 안 돼. '이상'이야."
                }
              ],
              found: "물자국 6 — 6까지는 되고, 그보다 낮으면 안 된다."
            },
            {
              id: "ladder",
              x: 58,
              y: 50,
              label: "밧줄 사다리",
              icon: "▯",
              lines: [
                {
                  who: "narr",
                  text: "밧줄 사다리. 발판이 물에 잠겨 있다. 아직 오를 수 있다."
                },
                {
                  who: "soyul",
                  text: "이 사다리로 다리 위까지 올라가는 거네요."
                }
              ],
              found: "밧줄 사다리 — 발판이 물에 잠겨 있다."
            },
            {
              id: "stone",
              x: 30,
              y: 13,
              label: "돌기둥의 손글씨",
              icon: "▥",
              lines: [
                {
                  who: "narr",
                  text: "돌에 손글씨가 새겨져 있다. '넘지 말아야 할 선과, 넘어도 되는 선은 다르다.'"
                },
                {
                  who: "hangyeol",
                  text: "…이건 활자가 아니야. 손글씨야. 누가 새긴 건지 이름은 없어."
                },
                {
                  who: "harin",
                  text: "초대 교장의 글씨랑은 결이 다르네. …어디서 본 솜씨 같은데."
                }
              ],
              found: "돌기둥의 손글씨 — '넘지 말아야 할 선과, 넘어도 되는 선은 다르다.'"
            }
          ],
          gate: {
            clues: ["fracCarve", "tidemarks", "stone"],
            nudge: [
              {
                who: "hangyeol",
                text: "분수 식, 물자국, 돌기둥의 글씨. 셋부터 봐."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "물때 기둥 · 분수 식",
            sub: "THE TIDE EQUATION",
            icon: "◌",
            lead: "분수로 나뉜 x를 되돌리고 경계가 포함되는지 확인하세요. 되돌리지 못하면 물때 기둥의 룬이 깨어나지 않아, 다리 밑 버팀돌이 얼음에 갇힌 채 남습니다.",
            steps: [
              {
                type: "typeIneq",
                lead: "x/2 ≥ 3",
                prompt: "x의 범위를 적으세요. (보기: x≥2)",
                answer: {
                  op: "≥",
                  v: 6
                },
                traps: [
                  {
                    op: "≥",
                    v: 1.5,
                    who: "veil",
                    text: "2로 나눈 걸 되돌리려면 곱한다. 3을 2로 나누는 게 아니라 2를 곱하는 거다."
                  },
                  {
                    op: "≥",
                    v: 3,
                    who: "hangyeol",
                    text: "3은 x/2의 값이야. x를 묻고 있으니 양변에 2를 곱해."
                  },
                  {
                    op: "≤",
                    v: 6,
                    who: "hangyeol",
                    text: "2는 양수야. 양수를 곱하면 방향은 그대로고."
                  },
                  {
                    op: ">",
                    v: 6,
                    who: "veil",
                    text: "'크거나 같다'다. 6을 넣어 보면 3 ≥ 3이라 참이다."
                  }
                ]
              },
              {
                type: "choice",
                lead: "물결이 6까지 찼다. x ≥ 6에서 경계 6은?",
                prompt: "x ≥ 6일 때 경계 6도 해인가?",
                options: [
                  {
                    text: "해다. 6을 넣으면 3 ≥ 3으로 참이다.",
                    ok: true
                  },
                  {
                    text: "해가 아니다. 경계를 넘은 것으로 쳐야 한다.",
                    who: "soyul",
                    feedback: "'이상'은 경계를 포함해요. 6은 넘은 게 아니라 딱 맞은 거고요."
                  },
                  {
                    text: "모른다. 물의 높이에 따라 달라진다.",
                    who: "hangyeol",
                    feedback: "식은 물과 상관없이 정해져 있어. 6은 해야."
                  }
                ]
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "나눈 걸 되돌리는 연산부터 확인해."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "x ≥ 6. 6도 해야."
              },
              {
                who: "harin",
                text: "1.5가 아니라 6… 나 좀 전에 1.5라고 했으면 함정에 걸렸겠네."
              },
              {
                who: "narr",
                text: "(물때 기둥의 여섯째 선이 옅게 빛난다. 균열 물결이 잠잠해진다.)"
              },
              {
                who: "narr",
                text: "(물이 잦아든 자리, 버팀돌 봉인고로 가는 돌계단이 드러난다.)"
              }
            ],
            explanation: "<h4>함정 — 분수 계수, 그리고 경계</h4><p>x/2 ≥ 3 → 양변에 <b>2를 곱한다</b> → <b>x ≥ 6</b>. 나눈 것을 되돌릴 때는 곱합니다. 2는 양수라 방향은 그대로입니다.</p><p>경계 6은 '이상(≥)'에 포함되므로 <b>해</b>입니다. 6을 넣으면 6/2 = 3이고 3 ≥ 3은 참입니다. '넘으면 안 되는 것'과 '넘어도 되는 것'은 다릅니다.</p><p class=\"answer-line\">정답 — x ≥ 6, 경계 6도 해</p>"
          },
          hints: [
            "x를 2로 나눠 놓은 상태예요. 되돌리려면 양변에 2를 곱하세요.",
            "나눈 것을 되돌리는 건 곱셈이에요. 3에 2를 곱하면 경계가 나와요. 2는 양수라 방향은 그대로고요.",
            "나눈 것을 되돌리는 건 곱셈이에요. 경계를 넣었을 때 식이 참인지 대입해 확인해 보세요."
          ],
          next: "s2r4"
        },
        /* ────────────────────── S2 R4 · 버팀돌 봉인고 ────────────────────── */
        {
          id: "s2r4",
          no: "04",
          name: "버팀돌 봉인고",
          nameEn: "THE SUPPORT-STONE VAULT",
          topic: "범위의 재계산 · 마지막 각인",
          clock: "속봉인 ④",
          bg: "./assets/img/room-vault.jpg",
          enter: [
            {
              who: "narr",
              text: "(다리 끝 아래 버팀돌 봉인고. 저울은 봉인고 옆에 그대로 있다. 짐이 바뀌어 있다.)"
            },
            {
              who: "soyul",
              text: "짐이 변했어요! 어디선가 얼음이 녹으며 무게가 줄었어요."
            },
            {
              who: "hangyeol",
              text: "큰 짐 70, 작은 짐 40이야. 얼음 껍질이 녹아서 가벼워졌어."
            },
            {
              who: "soyul",
              text: "한계선도 500으로 내려가 있어요. 600이 아니고요?"
            },
            {
              who: "hangyeol",
              text: "얼음이 덮고 있던 버팀돌 4가 금이 간 게 이제 보여. 얼음이 버텨 주던 몫이 빠진 거야."
            },
            {
              who: "harin",
              text: "한계선을 줄인 건 사람이 아니라 얼음이었네. …이번엔 진짜 한계로 계산하자."
            },
            {
              who: "narr",
              text: "(머리 위 난간의 6이 그대로 보인다. 그 아래 홈이 아까보다 조금 더 깊어 보인다.)"
            },
            {
              who: "soyul",
              text: "…저 홈, 이번엔 문질러 봐야겠어요."
            },
            {
              who: "narr",
              text: "(손바닥으로 6을 문지른다. 얼음 가루가 떨어지고, 6 아래에서 다른 수가 드러난다. 600.)"
            },
            {
              who: "hangyeol",
              text: "6이 아니었어. 600이었어. 얼음이 00 두 개를 덮고 있었던 거야."
            },
            {
              who: "harin",
              text: "처음부터 600이었던 거네. 얼음 밑에 숨어 있던 거라고."
            },
            {
              who: "hangyeol",
              text: "그런데 지금은 버팀돌 4에 금이 갔으니, 참 한계는 500이야."
            },
            {
              who: "narr",
              text: "(600 아래에 손글씨가 한 줄, 아주 얕게 남아 있다.)"
            },
            {
              who: "hangyeol",
              text: "이 줄은 활자가 아니야. 손글씨야. 물때 기둥에서 본 필체와 같아."
            }
          ],
          hotspots: [
            {
              id: "six600",
              x: 18,
              y: 20,
              label: "난간의 600",
              icon: "◈",
              lines: [
                {
                  who: "narr",
                  text: "6 아래에서 600이 드러났다. 0 두 개는 얕게, 6은 깊게 파여 있었다."
                },
                {
                  who: "hangyeol",
                  text: "앞자리만 깊어. 나머지는 얼음에 덮여 있었고. 그래서 6만 보인 거야."
                },
                {
                  who: "soyul",
                  text: "그럼 저는 6을 짐 여섯 자루로 읽을 뻔했네요."
                }
              ],
              found: "난간의 수는 6이 아니라 600이었다 — 무게."
            },
            {
              id: "newLimit",
              x: 78,
              y: 33,
              label: "내려간 한계선 500",
              icon: "▭",
              lines: [
                {
                  who: "narr",
                  text: "한계선이 500으로 내려가 있다. 새로 그은 선의 자국이 선명하다."
                },
                {
                  who: "hangyeol",
                  text: "얼음이 덮고 있던 버팀돌 4에 금이 갔어. 얼음이 버텨 주던 몫을 뺀 한계야."
                }
              ],
              found: "새 한계선 — 500 (버팀돌 4가 금이 갔다)."
            },
            {
              id: "newWeights",
              x: 27,
              y: 64,
              label: "녹은 짐 추",
              icon: "◼",
              lines: [
                {
                  who: "narr",
                  text: "큰 짐 추에 70, 작은 짐 추에 40이 찍혀 있다. 작은 짐 넷이 판 위에 있다."
                },
                {
                  who: "harin",
                  text: "40 곱하기 4는 160이고."
                },
                {
                  who: "hangyeol",
                  text: "남은 건 340. 큰 짐 한 자루가 70이야. 몇 자루까지 올릴 수 있는지 판에 올려 봐."
                }
              ],
              found: "녹은 짐 — 큰 짐 70, 작은 짐 40 × 4 = 160."
            },
            {
              id: "ledger2",
              x: 47,
              y: 44,
              label: "마루 교수의 과제 쪽지",
              icon: "✎",
              lines: [
                {
                  who: "narr",
                  text: "봉인고 옆에 접힌 쪽지가 있다. 마지막 줄이 비어 있다."
                },
                {
                  who: "harin",
                  text: "마루 교수 글씨네. '마지막 줄은 버팀돌 4 아래에 있다.'"
                },
                {
                  who: "soyul",
                  text: "그럼 이 줄은 우리가 읽어야 하는 거네요."
                }
              ],
              found: "과제 쪽지 — 마지막 한 줄을 새길 자리가 비어 있다."
            }
          ],
          gate: {
            clues: ["six600", "newLimit", "newWeights"],
            nudge: [
              {
                who: "hangyeol",
                text: "난간의 600, 한계선 500, 녹은 짐. 셋 다 봐야 해."
              },
              {
                who: "narr",
                text: "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          puzzle: {
            type: "gadget",
            title: "버팀돌 봉인고 · 다시 잰 한계",
            sub: "THE SECOND SCALE",
            icon: "◱",
            lead: "큰 짐 70, 작은 짐 40×4, 한계 500. 큰 짐은 몇 자루까지인가. 그리고 이 장의 마지막 줄을 읽으세요. 한 자루라도 넘기면 버팀돌 4가 내려앉고, 봉인고의 마지막 줄은 빈 채로 남습니다.",
            steps: [
              {
                type: "scale",
                lead: "판 위에는 작은 짐 넷(40씩). 한계선은 500. 큰 짐을 한 자루씩 올려 보세요.",
                child: {
                  w: 40,
                  n: 4
                },
                adult: {
                  w: 70,
                  max: 7
                },
                limit: 500,
                answer: 4,
                prompt: "큰 짐은 최대 몇 자루까지 올릴 수 있는가?",
                over: {
                  who: "soyul",
                  text: "한계를 넘었어요. …넘으면 버팀돌이 못 버텨요."
                },
                under: {
                  who: "hangyeol",
                  text: "아직 안 넘었어. 한 자루 더 올릴 수 있어. 넘지 않는 최대를 묻는 거야."
                }
              },
              {
                type: "line",
                lead: "난간의 600 밑에 손글씨가 한 줄 남아 있다.",
                prompt: "버팀돌 4가 남긴 마지막 줄은?",
                options: [
                  {
                    text: "한계는 막으려고 세운 돌이 아니라, 어디까지 건너도 되는지 알려 주는 수다.",
                    ok: true
                  },
                  {
                    text: "한계는 넘어도 다시 세우면 그만이다. 돌다리는 원래 그렇다.",
                    who: "veil",
                    feedback: "다시 세우면 된다고? 넘은 뒤엔 이미 무너진 것이 있다."
                  },
                  {
                    text: "한계는 숫자일 뿐이다. 숫자만 맞으면 아무도 다치지 않는다.",
                    who: "hangyeol",
                    feedback: "숫자만 맞으면 된다는 말은, 그 숫자 뒤의 짐을 세지 않는 말이야."
                  },
                  {
                    text: "한계 따위 없애는 편이 낫다. 다리를 더 튼튼히 만들면 된다.",
                    who: "veil",
                    feedback: "그건 12년 전에도 누군가 했던 생각이다. 다리는 무너졌지."
                  }
                ],
                note: "이 줄은 활자가 아니다. 손글씨다. 물때 기둥에서 본 그 필체다."
              }
            ],
            wrong: {
              who: "hangyeol",
              text: "무게를 다시 더해 봐. 160에 70씩이야."
            },
            solveLines: [
              {
                who: "hangyeol",
                text: "넷. 70×4 = 280. 160에 280, 440. 다섯이면 510이라 넘고."
              },
              {
                who: "soyul",
                text: "넘지 않았어요! …한계가 500이어도, 넘지 않고 맞출 수 있네요."
              },
              {
                who: "narr",
                text: "(난간의 손글씨가 한 글자씩 빛난다. 누구의 목소리도 아니다. 글씨가 읽힌다.)"
              },
              {
                who: "narr",
                text: "'한계는 막으려고 세운 돌이 아니라, 어디까지 건너도 되는지 알려 주는 수다.'"
              },
              {
                who: "soyul",
                text: "…한계는 막는 게 아니라, 건너도 되는 곳을 알려 주는 거네요."
              },
              {
                who: "hangyeol",
                text: "그래. 알면 넘지 않을 수 있어."
              },
              {
                who: "veil",
                text: "…방금 그 문장, 초대 교장이 남긴 말이다."
              },
              {
                who: "veil",
                text: "아직이다. 톱니는 스물세 개다. 열한 개로는 아무것도 닫히지 않는다."
              },
              {
                who: "harin",
                text: "그래서 막는 거야?"
              },
              {
                who: "veil",
                text: "나는 깨지지 않게 막을 뿐이다."
              },
              {
                who: "narr",
                text: "(가면의 남자가 얼음 그늘 사이로 사라진다.)"
              }
            ],
            explanation: "<h4>범위를 다시 계산하기</h4><p>70a + 40×4 ≤ 500 → 70a + 160 ≤ 500 → 70a ≤ 340 → a ≤ 4.857…</p><p>부등식의 해는 4.857 이하의 모든 수이지만, <b>자루 수는 자연수</b>입니다. 그래서 답은 <b>4자루</b>입니다. 5자루면 70×5 + 160 = 510으로 500을 넘습니다.</p><p>한계는 막으려고 세운 돌이 아니라, 어디까지 건너도 되는지 알려 주는 수입니다.</p><p class=\"answer-line\">정답 — 큰 짐 4자루까지 · 마지막 줄 “건너도 되는 곳을 알려 주는 수다.”</p>"
          },
          hints: [
            "작은 짐 넷이 40씩이니 모두 160이에요. 남은 무게는 500 − 160 = 340.",
            "70×a ≤ 340. 340 ÷ 70 = 4.857… 이에요. 자루 수는 자연수라는 것을 잊지 마세요.",
            "작은 짐 무게를 뺀 나머지를 큰 짐 무게로 나누면 소수가 나와요. 자루 수는 자연수니까 그보다 작은 자연수까지예요. 마지막 줄은 난간 아래 손글씨를 읽으세요."
          ],
          next: null
        }
      ],
      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "건너도 되는 곳",
        bg: "./assets/img/ending-true-1.jpg",
        cuts: [
          {
            bg: "./assets/img/ending-true-1.jpg",
            caption: "난간의 6은 얼음에 덮인 600의 앞자리였다."
          },
          {
            bg: "./assets/img/ending-true-2.jpg",
            caption: "버팀돌 넷이 제자리에 들어가고, 열한 번째 톱니가 돌았다."
          },
          {
            bg: "./assets/img/ending-true-3.jpg",
            caption: "한계는 막으려고 세운 돌이 아니라, 어디까지 건너도 되는지 알려 주는 수다."
          }
        ],
        letterTitle: "버팀돌에 남은 마지막 각인",
        letter: [
          "수식을 제대로 아는 자만 대종을 깨우게 하라.",
          "그러니 시칸마다 정답처럼 보이는 틀린 각인을 하나씩 심어 두었다.",
          "",
          "한계는 막으려고 세운 돌이 아니라, 어디까지 건너도 되는지 알려 주는 수다.",
          "한계를 읽는 자만이 그 다리를 건넌다.",
          "",
          "— 버팀돌 4에 남은 마지막 각인 · 초대 교장"
        ],
        noteKicker: "속봉인 너머 · 버팀돌 4의 이면",
        note: "겉봉인 다섯 고리만 풀었을 때는 버팀돌 4가 얼어 있었다. 속봉인 네 겹은 초대 교장이 심어 둔 함정 각인이었고, 그 위에 베일이 자기 각인을 덧얹었다. 첫 겹은 음수와 방향이었다. −x > 5에서 양변에 −1을 곱하면 방향이 뒤집혀 x < −5다. 둘째 겹은 이항과 자연수 해였다. 5x−2 ≥ 3x+4는 2x ≥ 6이므로 x ≥ 3이고, x < 3의 자연수 해는 1, 2뿐이다. 셋째 겹은 분수 계수였다. x/2 ≥ 3은 양변에 2를 곱해 x ≥ 6이고, 경계 6도 '이상'에 들어 해다. 마지막 겹은 버팀돌 4가 금이 간 뒤의 한계였다. 70a+40×4 ≤ 500 → a ≤ 4.857…이므로 자연수인 자루 수는 4자루까지다. 베일의 함정 각인까지 간파해 고치자 버팀돌 넷이 제자리에 들어가고 다리의 얼음이 모두 녹아 열한 번째 톱니가 제자리에 들었다. 초대 교장의 마지막 각인은 '한계는 막으려고 세운 돌이 아니라, 어디까지 건너도 되는지 알려 주는 수다.'였다.",
        outro: "돌다리의 얼음이 모두 녹고, 얼어붙었던 룬 짐들이 제 몫의 자리로 내려앉았다. 대종의 톱니는 스물세 개 중 열한 개가 제자리를 찾았다. 마루 교수는 과제 완료를 선언했고, 묵 할아버지는 다음 시칸의 문을 닦으며 웃었다. 난간 아래 드러난 600과 버팀돌 넷이 아직 환하게 빛났다. 세 사람이 다리 끝에 서자, 버팀돌 봉인고 옆면의 안내판에 ‘다음 문 — 시칸 12 「두 룬의 약속」’이라는 빛이 떠올랐다. 불 룬과 물 룬이 개수의 합과 힘의 합을 동시에 맞춰야 열린다고 한다. 세 사람이 돌아서자, 다리 그늘 너머로 흰 가면 하나가 비쳤다가 눈 깜짝할 사이에 사라졌다."
      },
      recap: [
        {
          title: "방향이 뒤집히는 때",
          body: "음수를 곱하거나 나누면 방향이 뒤집힌다. −x>5 → x<−5."
        },
        {
          title: "이항과 부호",
          body: "항을 옮기면 부호가 바뀐다. 5x−2≥3x+4 → 2x≥6 → x≥3."
        },
        {
          title: "자연수 해와 0",
          body: "해 중에서 자연수만 고른다. 0은 자연수가 아니다."
        },
        {
          title: "분수 계수 되돌리기",
          body: "나눈 것은 곱해서 되돌린다. x/2≥3 → x≥6."
        },
        {
          title: "한계의 참뜻",
          body: "한계는 막으려고 세운 돌이 아니라, 어디까지 건너도 되는지 알려 주는 수다."
        }
      ],
    },
  },
};
