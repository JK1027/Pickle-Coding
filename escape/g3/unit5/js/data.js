/* ==========================================================================
   마법 아카데미 · 시간 미궁 · EP21 — 별빛의 삼각비 (삼각비)
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   2027-01-02 리부트 v2 정본: docs/reboot-v2-world.md · 시칸 21 「별빛 관측대」 (별빛의 삼각비)
   · 낮 정규 실습 수업 시간 (구체 시각·날짜 없음, 대종의 바늘은 부러져 있음)
   · 겉봉인 다섯 고리(1단계) → 일반 엔딩 / 속봉인 다섯 겹(2단계, 12년 전 베일의 계산) → 진엔딩
   · 3인 규칙: 눈(해든·읽기/검산) → 손(다온·재기/비 새기기) → 입(별하·이름 부르기) · 3학년(만 15세)
   · 수학 퍼즐 · 정답 · 함정 값 · 기믹 수치 · 방/핫스팟 ID · SAVE_KEY · 2단계 암호는 보존
   시그니처 기믹: 그림자 자 · 각도기와 수직추 · 계기판 다이얼
   ========================================================================== */

/* 2단계 암호는 소스에 평문으로 두지 않는다. */
const _PW = String.fromCharCode(83, 51, 45, 67, 72, 53, 45, 53);   /* 2단계 암호 — 평문으로 두지 않는다 */

const GAME = {
  "meta": {
    "title": "마법 아카데미 · 시간 미궁",
    "titleEn": "ARCANA ACADEMY · THE HOUR MAZE",
    "episode": "EP21",
    "subtitle": "중학교 3학년 수학 · 5단원",
    "unit": "삼각비",
    "tagline": "시계탑 심층, 얼어붙은 별빛 관측대. 각 하나와 거리 하나로 닿지 않는 별의 높이를 재어 스물한 번째 톱니를 돌린다.",
    "version": "3.0",
    "password": _PW,
    "endingVideo": false,
    "series": "마법 아카데미 · 시간 미궁 · 시즌 3 『부러진 바늘의 진실』",
    "saveKey": "ninthChapter.ep05.v1",
    "hero": "soyul",
    "heroName": "다온",
    "playerRole": "3학년 견습생"
  },
  "characters": {
    "soyul": {
      "name": "다온",
      "role": "3학년 견습생 · 손(재기·비 새기기)",
      "img": "../unit2/assets/characters/soyul.jpg",
      "bust": "../unit2/assets/characters/soyul-bust.png",
      "bustScale": 0.94,
      "bustFade": true
    },
    "hangyeol": {
      "name": "해든",
      "role": "3학년 견습생 · 눈(읽기·검산)",
      "img": "../../g2/unit2/assets/characters/hangyeol.jpg",
      "bust": "../../g2/unit2/assets/characters/hangyeol-bust.png",
      "bustScale": 1
    },
    "harin": {
      "name": "별하",
      "role": "3학년 견습생 · 입(이름 부르기)",
      "img": "../unit7/assets/characters/harin.jpg",
      "bust": "../unit7/assets/characters/harin-bust.png",
      "bustScale": 1
    },
    "maru": {
      "name": "마루 교수",
      "role": "담임 · 룬 문법과 실기",
      "img": "",
      "bust": "",
      "noStand": true
    },
    "muk": {
      "name": "묵 할아버지",
      "role": "시계탑 지기",
      "img": "",
      "bust": "",
      "noStand": true
    },
    "veil": {
      "name": "베일",
      "role": "가면의 선배 · 12년 전 최우수 졸업생",
      "img": "",
      "bust": "",
      "noStand": true
    }
  },
  "intro": {
    "beats": [
      {
        "kicker": "아르카나 아카데미 · 시계탑 심층 시칸 21 입구",
        "line": "낮 정규 실습 시간. 지난 시칸 20 「포물선의 도약」에서 스무 번째 톱니가 제자리를 찾았다. 오늘은 스물한 번째, 시칸 21 「별빛의 삼각비」다."
      },
      {
        "kicker": "시칸 21 · 별빛 관측대",
        "line": "12년 전 대정지로 그날 밤하늘의 빛만 얼어붙은 별빛 관측대. 돔 틈으로 얼어붙은 별빛이 비스듬히 들어와 멈춰 있고, 황동 관측의가 그 빛을 겨눈 채 서 있다."
      },
      {
        "kicker": "담임 마루 교수",
        "line": "마루 교수가 겉봉인 다섯 고리를 풀어 별빛의 각을 비로 바꾸라고 이른다. 각 하나와 거리 하나면 닿지 않는 별의 높이도 잰다."
      },
      {
        "kicker": "3인 1조 · 눈 → 손 → 입",
        "line": "해든이 각을 읽고, 다온이 비를 새기고, 별하가 이름을 부른다. 셋이 함께 재야 스물한 번째 톱니가 돈다."
      },
      {
        "kicker": "이음새의 흔적",
        "line": "시칸 20 「포물선의 도약」에서 스무 번째 톱니가 돌았다. 그 꼭짓점에서 떨어진 바늘 조각이 다음 시칸으로 이어졌다."
      }
    ]
  },
  "stages": {
    "1": {
      "key": 1,
      "label": "STAGE 1",
      "name": "기본 · 겉봉인 다섯 고리",
      "shortName": "겉봉인 다섯 고리",
      "tagline": "겉봉인 다섯 고리 → 일반 엔딩",
      "start": {
        "kicker": "STAGE 1 · 겉봉인 다섯 고리",
        "name": "관측대 문턱",
        "topic": "별빛 관측대 규칙 · 빈 관측 일지"
      },
      "finale": {
        "kicker": "FINALE · 겉봉인 다섯 고리",
        "name": "반쯤 열린 돔",
        "topic": "일반 엔딩 · 속봉인"
      },
      "rooms": [
        {
          "id": "s1r0",
          "no": "01",
          "name": "관측대 문턱",
          "nameEn": "THE THRESHOLD OF THE OBSERVATORY",
          "topic": "별빛 관측대 규칙 · 빈 관측 일지",
          "clock": "문턱",
          "bg": "./assets/img/room-entry.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(낮 정규 실습 시간. 시계탑 심층, 시칸 21 「별빛의 삼각비」 문턱이다.)"
            },
            {
              "who": "narr",
              "text": "(돔 틈으로 별빛이 비스듬히 들어와, 어귀 한가운데서 멈춰 있다.)"
            },
            {
              "who": "narr",
              "text": "(12년 전 대정지로 그날 밤하늘의 빛만 얼어붙었다. 낮인데도 별빛만 차갑다.)"
            },
            {
              "who": "maru",
              "text": "오늘은 시칸 21, 별빛의 삼각비다. 심층의 다섯 번째 실습이지."
            },
            {
              "who": "maru",
              "text": "지난 시칸 20 「포물선의 도약」에서 톱니 스무 개가 돌았다. 오늘 스물한 번째다."
            },
            {
              "who": "maru",
              "text": "이 방은 별빛 관측대. 12년 전 그날 밤의 별빛이 틈마다 얼어붙어 있다."
            },
            {
              "who": "maru",
              "text": "별은 손이 닿지 않는다. 그래서 별을 재는 룬은 각과 거리로만 쓴다."
            },
            {
              "who": "maru",
              "text": "각 하나가 빛의 비로 바뀌고, 그 비가 높이와 거리를 내준다. 그게 삼각비다."
            },
            {
              "who": "harin",
              "text": "손이 안 닿는 걸 어떻게 잰대? 어림잡아도 반은 맞겠네!"
            },
            {
              "who": "hangyeol",
              "text": "…어림이 아니라 비야. 각이 정해지면 변의 비도 하나로 정해져."
            },
            {
              "who": "maru",
              "text": "겉봉인은 다섯 고리. 어귀를 지나 계기판까지, 고리 하나에 방 하나다."
            },
            {
              "who": "maru",
              "text": "겉봉인 다섯 고리를 풀면 속봉인이 드러난다. 초대 교장이 심어 둔 함정 각인이다."
            },
            {
              "who": "maru",
              "text": "3인 1조. 해든, 눈. 다온, 손. 별하, 입."
            },
            {
              "who": "maru",
              "text": "눈이 먼저 각을 읽고, 손이 비를 새기고, 입이 이름을 부른다. 순서를 지켜라."
            },
            {
              "who": "maru",
              "text": "오늘 스물한 번째 톱니가 돌면 심층의 다섯 번째 봉인이 풀린다."
            },
            {
              "who": "maru",
              "text": "다음 교시 종이 울리기 전에 돌아온다."
            },
            {
              "who": "soyul",
              "text": "에이, 일단 재 보자! …재기 전에 각부터 읽어야지. 해든아, 봐 줘."
            },
            {
              "who": "hangyeol",
              "text": "…잠깐. 저 별빛, 들어오는 각이 30도야. 틈에 맞춰 멈춰 있어."
            },
            {
              "who": "muk",
              "text": "얼음은 시간이 지나야 녹는 게 아니라, 맞는 수가 쓰일 때까지 기다리는 거란다."
            },
            {
              "who": "muk",
              "text": "이 관측대도 12년 전 그날, 마지막 높이 칸을 못 채운 채 멈췄지."
            },
            {
              "who": "narr",
              "text": "(마루 교수와 묵 할아버지가 문 밖에서 손을 흔들고 발길을 돌린다. 세 사람은 어귀를 지나 안으로 걸어 들어간다.)"
            },
            {
              "who": "narr",
              "text": "(관측대 안쪽 그늘. 흰 가면을 쓴 베일이 팔짱을 끼고 서 있다.)"
            },
            {
              "who": "narr",
              "text": "(놋쇠 빛 옷깃에 부러진 바늘 조각이 하나 걸려 있다.)"
            },
            {
              "who": "veil",
              "text": "왔나. 시칸 21. 나도 12년 전 이 관측대에서 별빛을 쟀다."
            },
            {
              "who": "harin",
              "text": "베일 선배가 여기서도 실습했어요?"
            },
            {
              "who": "veil",
              "text": "했지. 그리고 여기서 네 번 틀렸다. 그 계산이 속봉인에 얼어붙어 있다."
            },
            {
              "who": "veil",
              "text": "겉봉인은 내가 손대지 않는다. 속봉인에서 막히면 그때 내가 답하지."
            },
            {
              "who": "soyul",
              "text": "…선배가 왜 그렇게까지 알려 주는데요?"
            },
            {
              "who": "veil",
              "text": "12년 전 내가 못 잰 별이 아직 이 돔에 떠 있다. …가 봐라."
            },
            {
              "who": "narr",
              "text": "(관측대 한가운데, 황동 관측의 하나가 돔을 향해 멈춰 서 있다.)"
            },
            {
              "who": "narr",
              "text": "(그 밑 받침 위에 관측 일지 한 권이 펼쳐져 있다. 높이 칸이 비어 있다.)"
            }
          ],
          "hotspots": [
            {
              "id": "blueprint",
              "x": 52,
              "y": 38,
              "label": "관측 일지 받침",
              "icon": "▤",
              "lines": [
                {
                  "who": "narr",
                  "text": "받침 위의 낡은 별빛 도면. 별과 관측의가 그려져 있고 높이 칸이 비어 있다."
                },
                {
                  "who": "narr",
                  "text": "모퉁이에 3-4-5라는 작은 숫자가 적혀 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "3-4-5. 직각삼각형의 세 변의 비야. 오늘 쓸 별빛 룬의 첫 이름이고."
                },
                {
                  "who": "soyul",
                  "text": "3하고 4하고 5? 이게 뭐야?"
                },
                {
                  "who": "hangyeol",
                  "text": "가장 긴 변이 빗변. 3, 4, 5 중에 5가 빗변이야."
                }
              ],
              "found": "관측 일지 받침 — 12년 전 별빛 도면. 높이 칸은 비고 구석에 3-4-5."
            },
            {
              "id": "protractor",
              "x": 30,
              "y": 56,
              "label": "반원 각도기",
              "icon": "◠",
              "lines": [
                {
                  "who": "narr",
                  "text": "황동 반원 각도기. 5도 눈금이고, 30·45·60에 홈이 파여 있다."
                },
                {
                  "who": "soyul",
                  "text": "30, 45, 60만 홈이 깊어. 별빛을 잴 때 많이 쓴 각인가 봐."
                },
                {
                  "who": "hangyeol",
                  "text": "그 셋은 특수각이야. 값이 딱 정해져. 외우지 않아도 변의 비에서 나와."
                }
              ],
              "found": "반원 각도기 — 5도 눈금. 30·45·60에 홈이 파여 있다."
            },
            {
              "id": "memo",
              "x": 74,
              "y": 60,
              "label": "별하의 메모",
              "icon": "▤",
              "lines": [
                {
                  "who": "narr",
                  "text": "못에 꽂힌 메모. 연필로 눌러 쓴 글씨. 「어림으로 재면 또 틀려」."
                },
                {
                  "who": "harin",
                  "text": "내가 썼어. 지난 실습에서 어림했다가 2미터나 틀렸거든."
                },
                {
                  "who": "hangyeol",
                  "text": "그래서 네 눈은 안 믿는 거야?"
                },
                {
                  "who": "harin",
                  "text": "…잰 값만 믿을래."
                }
              ],
              "found": "별하의 메모 — 「어림으로 재면 또 틀려」. 지난 실습에서 2m 틀렸다."
            },
            {
              "id": "tape",
              "x": 20,
              "y": 72,
              "label": "줄자",
              "icon": "◷",
              "lines": [
                {
                  "who": "narr",
                  "text": "황동 줄자. 20미터까지 나온다. 끝에 매듭이 하나 묶여 있다."
                },
                {
                  "who": "soyul",
                  "text": "바닥은 이걸로 재면 되겠네."
                },
                {
                  "who": "hangyeol",
                  "text": "바닥은 이걸로 재. 별까지는 못 재. 그건 각으로 재야 해."
                }
              ],
              "found": "줄자 — 20m까지. 바닥의 거리는 잴 수 있다."
            },
            {
              "id": "plumb",
              "x": 64,
              "y": 74,
              "label": "쇠추",
              "label2": "수직추",
              "icon": "◍",
              "lines": [
                {
                  "who": "narr",
                  "text": "실 끝에 매단 쇠추. 손을 놓으면 아래로 곧게 선다."
                },
                {
                  "who": "hangyeol",
                  "text": "이게 수직을 잡아 줘. 각도기를 세울 때 쓰는 거야."
                },
                {
                  "who": "soyul",
                  "text": "별까지 안 닿는데, 이걸로 뭘 재?"
                },
                {
                  "who": "hangyeol",
                  "text": "각을 세우는 거야. 그 각과 거리로 별의 높이를 계산하지."
                }
              ],
              "found": "쇠추 — 실에 매단 수직추. 각도기를 세우는 데 쓴다."
            }
          ],
          "puzzle": null,
          "hints": [],
          "next": "s1r1"
        },
        {
          "id": "s1r1",
          "no": "02",
          "name": "별빛 비의 방",
          "nameEn": "THE ROOM OF STARLIGHT RATIOS",
          "topic": "삼각비의 뜻 · 변의 이름",
          "clock": "겉봉인 ①",
          "bg": "./assets/img/room-ratio.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(별빛 비의 방. 얼어붙은 별빛이 바닥에 직각삼각형을 그려 놓고 멈춰 있다.)"
            },
            {
              "who": "narr",
              "text": "(삼각형의 세 변에 이름표 홈이 나 있다.)"
            },
            {
              "who": "soyul",
              "text": "별빛이 삼각형을 그린 거야?"
            },
            {
              "who": "hangyeol",
              "text": "응. 돔 틈에서 들어온 별빛이 바닥에 닿기까지가 삼각형이야."
            },
            {
              "who": "soyul",
              "text": "삼각비는 각인 거야?"
            },
            {
              "who": "hangyeol",
              "text": "아니, 비야. 각이 변의 비로 바뀌는 거지."
            },
            {
              "who": "soyul",
              "text": "각 하나가 비가 된다고?"
            },
            {
              "who": "hangyeol",
              "text": "응. 빗변, 높이, 밑변. 셋 중 둘의 비. 각이 정해지면 비도 정해져."
            },
            {
              "who": "narr",
              "text": "(저울 세 칸이 천천히 기울어 균형을 잡는다.)"
            },
            {
              "who": "soyul",
              "text": "이름표를 잘못 끼우면?"
            },
            {
              "who": "hangyeol",
              "text": "비가 뒤집혀. 그러면 높이도 거리도 다 뒤집히지."
            },
            {
              "who": "harin",
              "text": "어림잡아도 반은 맞겠네!"
            },
            {
              "who": "hangyeol",
              "text": "그 반이 틀리는 자리가 이 방에 있어. 이름표부터 봐."
            }
          ],
          "hotspots": [
            {
              "id": "nameTags",
              "x": 30,
              "y": 40,
              "label": "변의 이름표",
              "icon": "▭",
              "lines": [
                {
                  "who": "narr",
                  "text": "세 장의 황동 이름표. 빗변, 높이, 밑변."
                },
                {
                  "who": "hangyeol",
                  "text": "직각의 맞은편이 빗변이야. 가장 길어."
                },
                {
                  "who": "soyul",
                  "text": "각 A의 맞은편은?"
                },
                {
                  "who": "hangyeol",
                  "text": "높이. A 맞은편이 높이고, 남은 변이 밑변."
                }
              ],
              "found": "변의 이름표 — 빗변은 직각의 맞은편. A의 맞은편이 높이."
            },
            {
              "id": "scale",
              "x": 68,
              "y": 52,
              "label": "비 저울 세 칸",
              "icon": "⚖",
              "lines": [
                {
                  "who": "narr",
                  "text": "저울에 세 칸이 있다. 높이/빗변, 밑변/빗변, 높이/밑변."
                },
                {
                  "who": "hangyeol",
                  "text": "sin은 높이, cos은 밑변, 둘 다 빗변으로 나눠. tan만 밑변으로 나눠."
                },
                {
                  "who": "soyul",
                  "text": "tan만 빗변을 안 쓰네."
                },
                {
                  "who": "hangyeol",
                  "text": "그래. 그래서 tan만 1보다 클 수 있어."
                }
              ],
              "found": "비 저울 세 칸 — sin 높이/빗변 · cos 밑변/빗변 · tan 높이/밑변."
            },
            {
              "id": "oldBlueprint",
              "x": 78,
              "y": 30,
              "label": "베일의 옛 도면",
              "icon": "▤",
              "lines": [
                {
                  "who": "narr",
                  "text": "손때 묻은 학습 도면. 3, 4, 5에 동그라미가 있고 sin·cos·tan이 적혀 있다."
                },
                {
                  "who": "soyul",
                  "text": "베일 선배가 처음 배울 때 적은 건가?"
                },
                {
                  "who": "hangyeol",
                  "text": "그래. 12년 전 글씨야. 3-4-5 하나면 셋 다 나와."
                },
                {
                  "who": "soyul",
                  "text": "지금은 안 봐?"
                },
                {
                  "who": "hangyeol",
                  "text": "지금도 봐. 매번 봐. 잊어버리니까."
                }
              ],
              "found": "베일의 옛 도면 — 3, 4, 5에 sin·cos·tan을 적어 두었다."
            },
            {
              "id": "cards",
              "x": 18,
              "y": 62,
              "label": "변 카드 세 장",
              "icon": "▭",
              "lines": [
                {
                  "who": "narr",
                  "text": "변 카드 세 장. 3, 4, 5가 새겨져 있다."
                },
                {
                  "who": "soyul",
                  "text": "5가 제일 길어. 빗변이네."
                },
                {
                  "who": "hangyeol",
                  "text": "그래. 3하고 4 중에 어느 쪽이 높이인지는 각 A가 정하지."
                }
              ],
              "found": "변 카드 — 3, 4, 5. 가장 긴 5가 빗변."
            },
            {
              "id": "chalk",
              "x": 50,
              "y": 78,
              "label": "바닥의 분필 자국",
              "icon": "✎",
              "lines": [
                {
                  "who": "narr",
                  "text": "바닥에 분필로 「분자·분모를 바꾸면 다른 비」라고 적혀 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "sin하고 cos은 분자만 달라. 둘 다 빗변으로 나눠."
                },
                {
                  "who": "soyul",
                  "text": "바꿔 쓰면 완전히 다른 값이 되네."
                }
              ],
              "found": "분필 자국 — 분자·분모를 바꾸면 다른 비가 된다."
            }
          ],
          "gate": {
            "clues": [
              "nameTags",
              "scale",
              "oldBlueprint"
            ],
            "nudge": [
              {
                "who": "soyul",
                "text": "변의 이름표, 비 저울 세 칸, 베일 선배의 옛 도면. 셋부터 보자."
              },
              {
                "who": "narr",
                "text": "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          "puzzle": {
            "type": "gadget",
            "title": "비 잠금",
            "sub": "THE RATIO LOCK",
            "icon": "⚖",
            "lead": "빗변 5, 높이 3, 밑변 4인 별빛 삼각형입니다. 각 A는 밑변과 빗변 사이의 각입니다. 변의 이름을 바꾸면 비가 뒤집혀 별빛의 높이가 틀립니다.",
            "steps": [
              {
                "type": "trig",
                "formula": "빗변 5 · 높이 3 · 밑변 4",
                "prompt": "sin A의 값은?",
                "label": "sin A",
                "answer": 0.6,
                "answerText": "3/5",
                "traps": [
                  {
                    "v": 0.8,
                    "who": "hangyeol",
                    "text": "sin은 빗변 분의 높이야. 밑변을 쓰는 건 cos고."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "sin은 높이를 빗변으로 나눠. 분모에 빗변을 놨는지 봐."
                }
              },
              {
                "type": "trig",
                "formula": "빗변 5 · 높이 3 · 밑변 4",
                "prompt": "cos A의 값은?",
                "label": "cos A",
                "answer": 0.8,
                "answerText": "4/5",
                "traps": [
                  {
                    "v": 0.6,
                    "who": "hangyeol",
                    "text": "cos은 빗변 분의 밑변이야. 이름표를 다시 봐."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "cos은 밑변을 빗변으로 나눠. 분자에 밑변을 놨는지 봐."
                }
              },
              {
                "type": "trig",
                "formula": "빗변 5 · 높이 3 · 밑변 4",
                "prompt": "tan A의 값은?",
                "label": "tan A",
                "answer": 0.75,
                "answerText": "3/4",
                "traps": [
                  {
                    "v": 1.3333333333333333,
                    "who": "hangyeol",
                    "text": "tan은 밑변 분의 높이야. 위아래를 뒤집지 마."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "tan은 높이를 밑변으로 나눠. 빗변은 안 써."
                }
              },
              {
                "type": "trig",
                "formula": "sin A = 3/5인 예각 A",
                "prompt": "sin A = 3/5일 때 cos A의 값은?",
                "label": "cos A",
                "answer": 0.8,
                "answerText": "4/5",
                "diagram": {
                  "base": "4",
                  "height": "3",
                  "hyp": "5",
                  "angle": "A"
                },
                "traps": [
                  {
                    "v": 1.25,
                    "who": "hangyeol",
                    "text": "3 : 4 : 5 삼각형이야. 밑변 4, 빗변 5. 뒤집으면 안 돼."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "세 변의 비가 3 : 4 : 5야. cos은 그중 어느 변을 빗변으로 나누지?"
                }
              }
            ],
            "wrong": {
              "who": "hangyeol",
              "text": "이름표부터 다시 봐. 빗변이 어디 있지?"
            },
            "solveLines": [
              {
                "who": "soyul",
                "text": "3/5, 4/5, 3/4. 그리고 다시 4/5야."
              },
              {
                "who": "hangyeol",
                "text": "sin A가 3/5이면 cos A는 4/5… 같은 삼각형이지."
              },
              {
                "who": "soyul",
                "text": "각이 하나면 비가 셋. 그 셋이 서로를 알아."
              },
              {
                "who": "narr",
                "text": "(저울 세 칸이 같은 높이에서 멈춘다. 비 잠금이 풀린다.)"
              },
              {
                "who": "narr",
                "text": "(안쪽 문이 열린다. 별각자 세 장이 걸린 방이 보인다.)"
              }
            ],
            "explanation": "\n              <h4>삼각비는 각이 아니라 비</h4>\n              <p>직각삼각형에서 한 예각 A를 정하면, 세 변의 비가 하나로 정해집니다.</p>\n              <ul>\n                <li><b>sin A</b> = 높이 / 빗변</li>\n                <li><b>cos A</b> = 밑변 / 빗변</li>\n                <li><b>tan A</b> = 높이 / 밑변</li>\n              </ul>\n              <p>높이 3, 밑변 4, 빗변 5인 별빛 삼각형에서 sin A = 3/5, cos A = 4/5, tan A = 3/4입니다.\n              sin A = 3/5이면 세 변의 비가 3 : 4 : 5이므로 cos A = 4/5입니다. 분자와 분모를 바꾸면 다른 비가 됩니다.</p>\n              <p class=\"answer-line\">정답 — 3/5 · 4/5 · 3/4 · 4/5</p>"
          },
          "hints": [
            "바닥의 별빛 삼각형, 세 변에 이름표를 다시 달아 보세요. 빗변이 어디일까요?",
            "sin은 높이, cos은 밑변, 둘 다 빗변으로 나눠요. tan만 빗변을 안 써요.",
            "저울의 세 칸이 비를 보여 줘요. 어느 두 변이 짝인지 보세요."
          ],
          "next": "s1r2"
        },
        {
          "id": "s1r2",
          "no": "03",
          "name": "별각자 세 장",
          "nameEn": "THE THREE STAR SQUARES",
          "topic": "30°·45°·60°의 삼각비",
          "clock": "겉봉인 ②",
          "bg": "./assets/img/room-triangle.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(별각자 세 장. 얼어붙은 벽에 30도, 45도, 60도 별각자가 걸려 있다.)"
            },
            {
              "who": "soyul",
              "text": "특수각은 외워야 하는 건가?"
            },
            {
              "who": "hangyeol",
              "text": "외우지 마. 삼각형을 그려."
            },
            {
              "who": "soyul",
              "text": "그리면 값이 나와?"
            },
            {
              "who": "hangyeol",
              "text": "30과 60은 정삼각형 반쪽, 45는 정사각형 반쪽이야."
            },
            {
              "who": "narr",
              "text": "(표에 세 줄이 비어 있다. 30도, 45도, 60도.)"
            },
            {
              "who": "soyul",
              "text": "표가 비어 있네."
            },
            {
              "who": "hangyeol",
              "text": "네가 채워. 손으로 채운 표는 안 잊어."
            },
            {
              "who": "harin",
              "text": "어림으로 채우면? …30이랑 60이 자꾸 헷갈려."
            },
            {
              "who": "hangyeol",
              "text": "그러니까 비로 그려. 표를 틀리게 채우면 별그늘 마당이 통째로 틀려."
            }
          ],
          "hotspots": [
            {
              "id": "marks",
              "x": 30,
              "y": 30,
              "label": "별각자의 각인",
              "icon": "△",
              "lines": [
                {
                  "who": "narr",
                  "text": "세 별각자에 각이 새겨져 있다. 30, 45, 60."
                },
                {
                  "who": "soyul",
                  "text": "30도는 제일 짧은 변이 빗변의 반이야."
                },
                {
                  "who": "hangyeol",
                  "text": "정삼각형을 반으로 자르면 30·60·90이야. 변의 비는 1 : √3 : 2야."
                }
              ],
              "found": "별각자의 각인 — 30°는 1 : √3 : 2, 45°는 1 : 1 : √2."
            },
            {
              "id": "tableGap",
              "x": 62,
              "y": 46,
              "label": "표의 빈칸",
              "icon": "▦",
              "lines": [
                {
                  "who": "narr",
                  "text": "값 표. 30도, 45도, 60도 세 줄이 나란하다. 세 줄 다 비어 있다."
                },
                {
                  "who": "soyul",
                  "text": "45도 줄은 어떻게 채워?"
                },
                {
                  "who": "hangyeol",
                  "text": "45도는 두 변이 같아. 비가 1 : 1 : √2야."
                }
              ],
              "found": "표의 빈칸 — 세 줄이 다 비어 있다. 45도 줄은 1 : 1 : √2."
            },
            {
              "id": "wornSquare",
              "x": 76,
              "y": 62,
              "label": "손때 묻은 45° 별각자",
              "icon": "△",
              "lines": [
                {
                  "who": "narr",
                  "text": "45도 별각자만 모서리가 닳아 있다. 오래 만진 자국이다."
                },
                {
                  "who": "soyul",
                  "text": "45도는 높이랑 거리가 같아서 좋아. 나도 45도 자를 제일 많이 써."
                },
                {
                  "who": "hangyeol",
                  "text": "그래. tan 45도가 1이라서 그래. 별그늘 마당에서 쓸 거야."
                }
              ],
              "found": "손때 묻은 45° 별각자 — 45도에서 높이와 거리가 같아진다."
            },
            {
              "id": "pencil",
              "x": 18,
              "y": 60,
              "label": "다온의 연필",
              "icon": "✎",
              "lines": [
                {
                  "who": "narr",
                  "text": "연필 끝이 뾰족하다. 표 옆 여백에 √3/2이라고 작게 적혀 있다."
                },
                {
                  "who": "soyul",
                  "text": "60도 줄에 적어 둔 거야. 30도랑 헷갈려서."
                },
                {
                  "who": "hangyeol",
                  "text": "30도와 60도의 sin은 자리가 달라. 삼각자의 변의 비를 다시 봐."
                }
              ],
              "found": "다온의 연필 — 여백에 √3/2. 60도의 sin 값이다."
            },
            {
              "id": "window",
              "x": 50,
              "y": 16,
              "label": "돔 북쪽 창",
              "icon": "◫",
              "lines": [
                {
                  "who": "narr",
                  "text": "돔 틈 너머로 별빛이 얼어붙어 있다. 낮인데도 그 별빛만 밤이다."
                },
                {
                  "who": "hangyeol",
                  "text": "다음 교시 종 전에 끝내야 해."
                },
                {
                  "who": "hangyeol",
                  "text": "저 별빛은 12년 전 그날 밤 마지막으로 들어온 빛이야."
                }
              ],
              "found": "돔 북쪽 창 — 틈으로 별빛이 얼어붙어 있다. 다음 교시 종 전까지."
            }
          ],
          "gate": {
            "clues": [
              "marks",
              "tableGap",
              "wornSquare"
            ],
            "nudge": [
              {
                "who": "soyul",
                "text": "별각자의 각인, 표의 빈칸, 손때 묻은 45° 별각자. 셋부터 보자."
              },
              {
                "who": "narr",
                "text": "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          "puzzle": {
            "type": "gadget",
            "title": "삼각자 잠금",
            "sub": "THE SET SQUARE LOCK",
            "icon": "△",
            "lead": "특수각의 삼각비는 삼각형의 변의 비에서 나옵니다. 근호는 ‘√2’, ‘√3’이나 ‘루트2’, ‘루트3’으로 적어도 됩니다. 표를 잘못 채우면 별그늘 마당의 계산이 통째로 틀립니다.",
            "steps": [
              {
                "type": "trig",
                "formula": "30° · 60° · 90° 삼각형 (1 : √3 : 2)",
                "prompt": "sin 30°의 값은?",
                "label": "sin 30°",
                "answer": 0.5,
                "answerText": "1/2",
                "traps": [
                  {
                    "v": 0.8660254037844386,
                    "who": "hangyeol",
                    "text": "30°는 가장 짧은 변이 빗변의 절반이야. 1/2이야."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "30도 삼각형의 변의 비를 그려 봐. 높이를 빗변으로 나눠 봐."
                }
              },
              {
                "type": "trig",
                "formula": "30° · 60° · 90° 삼각형 (1 : √3 : 2)",
                "prompt": "cos 60°의 값은?",
                "label": "cos 60°",
                "answer": 0.5,
                "answerText": "1/2",
                "traps": [
                  {
                    "v": 0.8660254037844386,
                    "who": "hangyeol",
                    "text": "60°에서는 밑변이 빗변의 절반이 돼. cos은 밑변 나누기 빗변이고."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "60도 삼각형에서 밑변이 어느 변인지 그려 봐. 밑변을 빗변으로 나눠."
                }
              },
              {
                "type": "trig",
                "formula": "45° · 45° · 90° 삼각형 (1 : 1 : √2)",
                "prompt": "tan 45°의 값은?",
                "label": "tan 45°",
                "answer": 1,
                "answerText": "1",
                "traps": [
                  {
                    "v": 1.7320508075688772,
                    "who": "hangyeol",
                    "text": "45°는 두 변이 같아서 비가 1이야. √3은 60°의 tan고."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "45도에서는 높이와 밑변이 같아. 같은 수끼리 나누면 얼마가 되지?"
                }
              },
              {
                "type": "trig",
                "formula": "45° · 45° · 90° 삼각형 (1 : 1 : √2)",
                "prompt": "sin 45°의 값은?",
                "label": "sin 45°",
                "answer": 0.7071067811865476,
                "answerText": "√2/2",
                "traps": [
                  {
                    "v": 0.5,
                    "who": "hangyeol",
                    "text": "45°는 1 : 1 : √2의 비야. 빗변이 √2니까 sin은 1/√2 = √2/2야."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "1 : 1 : √2 삼각형이야. 분모에 근호가 있으면 분자·분모에 √2를 곱해 봐."
                }
              }
            ],
            "wrong": {
              "who": "hangyeol",
              "text": "삼각형부터 그려. 어느 변이 빗변이고, 어느 변이 높이지?"
            },
            "solveLines": [
              {
                "who": "soyul",
                "text": "1/2, 1/2, 1, 그리고 √2/2야."
              },
              {
                "who": "hangyeol",
                "text": "30도와 60도가 1/2로 같아. 자리만 달라."
              },
              {
                "who": "soyul",
                "text": "그게 여각이네. 다음 방에서 그걸 쓴다던데."
              },
              {
                "who": "narr",
                "text": "(빈 표의 세 줄이 채워진다. 별각자들이 제자리에 걸린다.)"
              },
              {
                "who": "narr",
                "text": "(표가 다 채워지자 벽이 돌아가고, 짝별 다이얼 방이 드러난다.)"
              }
            ],
            "explanation": "\n              <h4>30°·45°·60°의 삼각비</h4>\n              <p>정삼각형을 반으로 자르면 30·60·90 삼각형이 나오고, 변의 비는 <b>1 : √3 : 2</b>입니다.\n              정사각형을 반으로 자르면 45·45·90 삼각형이 나오고, 변의 비는 <b>1 : 1 : √2</b>입니다.</p>\n              <ul>\n                <li>sin 30° = 1/2, cos 30° = √3/2, tan 30° = 1/√3 = √3/3</li>\n                <li>sin 45° = √2/2, cos 45° = √2/2, tan 45° = 1</li>\n                <li>sin 60° = √3/2, cos 60° = 1/2, tan 60° = √3</li>\n              </ul>\n              <p>1/√2은 분모의 유리화를 하면 √2/2입니다. 두 표기는 같은 값입니다.</p>\n              <p class=\"answer-line\">정답 — 1/2 · 1/2 · 1 · √2/2</p>"
          },
          "hints": [
            "별각자 세 장을 각 변에 맞춰 보세요. 어느 변이 가장 길까요?",
            "45° 삼각형은 정사각형을 반으로 자른 거예요. 변의 비가 1 : 1 : √2예요.",
            "표의 빈칸 옆에 다온이 연필로 √3/2이라고 써 놨어요. 그게 60° 줄인지 30° 줄인지 보세요."
          ],
          "next": "s1r3"
        },
        {
          "id": "s1r3",
          "no": "04",
          "name": "짝별 다이얼",
          "nameEn": "THE COMPANION-STAR DIAL",
          "topic": "여각의 관계 · 예각의 삼각비",
          "clock": "겉봉인 ③",
          "bg": "./assets/img/room-dial.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(짝별 다이얼. 벽에 황동 원판과 비스듬한 거울이 있다.)"
            },
            {
              "who": "narr",
              "text": "(원판에 두 별이 90도 간격으로 새겨져 있다.)"
            },
            {
              "who": "soyul",
              "text": "여각이 뭐야?"
            },
            {
              "who": "hangyeol",
              "text": "두 각을 더해서 90도가 되는 짝. 30과 60, 40과 50."
            },
            {
              "who": "soyul",
              "text": "짝이면 뭐가 같아?"
            },
            {
              "who": "hangyeol",
              "text": "한쪽의 sin이 다른 쪽의 cos이야. 이름만 바뀌어."
            },
            {
              "who": "narr",
              "text": "(다이얼의 90도 표시에 금이 가 있다. 그 금이 기준선이다.)"
            },
            {
              "who": "soyul",
              "text": "예각이면 sin이 0보다 크고, 1보다 작거나 같을 수도 있지?"
            },
            {
              "who": "hangyeol",
              "text": "…1은 아니야. 높이와 빗변이 같아지려면 90도여야 해."
            },
            {
              "who": "hangyeol",
              "text": "예각은 0도와 90도 사이지."
            },
            {
              "who": "harin",
              "text": "여각을 반으로 나누면 돼?"
            },
            {
              "who": "hangyeol",
              "text": "각이 틀려. 다이얼은 안 열리고, 오늘도 높이 칸이 빈 채로 남아."
            }
          ],
          "hotspots": [
            {
              "id": "ninety",
              "x": 52,
              "y": 26,
              "label": "다이얼의 90° 표시",
              "icon": "◉",
              "lines": [
                {
                  "who": "narr",
                  "text": "원판 위쪽에 90도 눈금. 그 아래로 두 별의 각이 내려간다."
                },
                {
                  "who": "hangyeol",
                  "text": "여각은 이 90도에서 한 각을 뺀 나머지야."
                },
                {
                  "who": "soyul",
                  "text": "절반이 아니라 나머지…"
                }
              ],
              "found": "다이얼의 90° 표시 — 여각은 90도에서 뺀 나머지."
            },
            {
              "id": "mirror",
              "x": 78,
              "y": 48,
              "label": "짝별 거울",
              "icon": "▭",
              "lines": [
                {
                  "who": "narr",
                  "text": "거울에 다이얼이 비친다. 30도 눈금이 60도 자리에 겹쳐 보인다."
                },
                {
                  "who": "soyul",
                  "text": "30이 60으로 보여."
                },
                {
                  "who": "hangyeol",
                  "text": "거울이 여각을 보여 주는 거야. 예를 들어 20도의 sin은 70도의 cos이야."
                }
              ],
              "found": "짝별 거울 — 30도가 60도 자리에 비친다. sin 30° = cos 60°."
            },
            {
              "id": "dMemo",
              "x": 26,
              "y": 58,
              "label": "다온의 메모",
              "icon": "▤",
              "lines": [
                {
                  "who": "narr",
                  "text": "「절반이 아니라 나머지」. 다온의 글씨다."
                },
                {
                  "who": "soyul",
                  "text": "내가 적어 둔 거야. 여각을 반으로 나누는 줄 알았어."
                },
                {
                  "who": "hangyeol",
                  "text": "여각은 반이 아니야. 90에서 빼는 거야. 예를 들어 20의 여각은 70이고."
                }
              ],
              "found": "다온의 메모 — 「절반이 아니라 나머지」."
            },
            {
              "id": "angleBoard",
              "x": 22,
              "y": 34,
              "label": "각도판",
              "icon": "◫",
              "lines": [
                {
                  "who": "narr",
                  "text": "각도판에 30, 45, 60, 90이 찍혀 있다. 90 옆에 작은 점이 있다."
                },
                {
                  "who": "soyul",
                  "text": "90도에는 tan가 없어?"
                },
                {
                  "who": "hangyeol",
                  "text": "없어. 밑변이 0이 되니까. 예각만 다뤄."
                }
              ],
              "found": "각도판 — 90도에는 tan가 없다. 예각만 다룬다."
            },
            {
              "id": "edge",
              "x": 60,
              "y": 72,
              "label": "예각의 경계",
              "icon": "◌",
              "lines": [
                {
                  "who": "narr",
                  "text": "다이얼 아래에 0과 90이 붉게 칠해져 있다. 경계 표시다."
                },
                {
                  "who": "hangyeol",
                  "text": "예각은 0보다 크고 90보다 작아. 경계는 예각이 아니야."
                },
                {
                  "who": "soyul",
                  "text": "그럼 sin은 0과 1 사이… 둘 다 아니야?"
                },
                {
                  "who": "hangyeol",
                  "text": "그래. 0과 1은 빼고, 그 사이야."
                }
              ],
              "found": "예각의 경계 — 0과 90은 예각이 아니다. sin은 0과 1 사이. 0과 1은 포함하지 않는다."
            }
          ],
          "gate": {
            "clues": [
              "ninety",
              "mirror",
              "dMemo"
            ],
            "nudge": [
              {
                "who": "soyul",
                "text": "다이얼의 90도, 짝별 거울, 다온의 메모. 셋부터 보자."
              },
              {
                "who": "narr",
                "text": "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          "puzzle": {
            "type": "gadget",
            "title": "여각 잠금",
            "sub": "THE COMPLEMENT LOCK",
            "icon": "◑",
            "lead": "여각의 합은 90°입니다. 각도는 숫자만 적어도 되고(30, 30°, 30도), 범위는 보기에서 고릅니다. 여각을 반으로 나누면 다이얼이 열리지 않습니다.",
            "steps": [
              {
                "type": "angle",
                "formula": "sin A = cos 60°",
                "prompt": "sin A = cos 60°일 때, 예각 A의 크기는?",
                "label": "각 A",
                "answer": 30,
                "traps": [
                  {
                    "v": 60,
                    "who": "hangyeol",
                    "text": "cos 60° = 1/2이고 sin 30° = 1/2이야. 여각이고."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "여각의 합은 90이야. A하고 60을 더해서 90이 되게 해."
                }
              },
              {
                "type": "angle",
                "formula": "tan A = 1",
                "prompt": "tan A = 1일 때, 예각 A의 크기는?",
                "label": "각 A",
                "answer": 45,
                "traps": [
                  {
                    "v": 90,
                    "who": "hangyeol",
                    "text": "45°에서 높이와 밑변이 같아. 90°는 tan가 없고."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "높이와 밑변이 같아지는 각을 생각해. 특수각 중에 있어."
                }
              },
              {
                "type": "angle",
                "formula": "sin 40° = cos A",
                "prompt": "sin 40° = cos A일 때, 예각 A의 크기는?",
                "label": "각 A",
                "answer": 50,
                "traps": [
                  {
                    "v": 40,
                    "who": "hangyeol",
                    "text": "여각의 합은 90°야. 90 − 40 = 50이야."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "40하고 A를 더해서 90이 되게 해."
                }
              },
              {
                "type": "choice",
                "formula": "예각 A (0° < A < 90°)",
                "prompt": "예각 A에서 sin A의 값의 범위는?",
                "options": [
                  {
                    "text": "0 < sin A < 1",
                    "ok": true
                  },
                  {
                    "text": "0 ≤ sin A ≤ 1",
                    "who": "hangyeol",
                    "feedback": "예각이면 높이가 빗변보다 짧아서 1보다 작고, 0보다는 커. 0과 1은 안 돼."
                  },
                  {
                    "text": "sin A ≥ 1",
                    "who": "hangyeol",
                    "feedback": "빗변이 가장 긴 변이야. 높이가 빗변보다 길 수 없어."
                  },
                  {
                    "text": "0 < sin A ≤ 1",
                    "who": "hangyeol",
                    "feedback": "1이 되려면 높이와 빗변이 같아야 해. 그건 90도야. 예각은 90도가 아니야."
                  }
                ]
              }
            ],
            "wrong": {
              "who": "hangyeol",
              "text": "두 각을 더해 90이 되는지 먼저 봐."
            },
            "solveLines": [
              {
                "who": "soyul",
                "text": "30, 45, 50. 그리고 0과 1 사이야."
              },
              {
                "who": "hangyeol",
                "text": "여각은 반이 아니라 나머지. 이제 안 헷갈리지?"
              },
              {
                "who": "soyul",
                "text": "응! 그리고 예각의 sin은 0과 1 사이. 경계는 예각이 아니고."
              },
              {
                "who": "narr",
                "text": "(다이얼이 0과 1 사이의 눈금을 가리키며 멈춘다. 여각 잠금이 풀린다.)"
              },
              {
                "who": "narr",
                "text": "(복도 끝 문이 열린다. 바깥 별그늘 마당으로 내려가는 계단이다.)"
              }
            ],
            "explanation": "\n              <h4>여각의 관계와 예각의 삼각비</h4>\n              <p>두 예각 A, B에 대해 A + B = 90°이면 두 각은 <b>여각</b>입니다.\n              이때 <b>sin A = cos B</b>, <b>cos A = sin B</b>, <b>tan A × tan B = 1</b>입니다.</p>\n              <ul>\n                <li>sin A = cos 60° → A = 30° (sin 30° = cos 60° = 1/2)</li>\n                <li>tan A = 1 → A = 45° (45°에서 높이와 밑변이 같다)</li>\n                <li>sin 40° = cos A → A = 50° (40 + 50 = 90)</li>\n                <li>예각 A(0° &lt; A &lt; 90°)에서 0 &lt; sin A &lt; 1, 0 &lt; cos A &lt; 1</li>\n              </ul>\n              <p>90°는 예각이 아니므로 sin A = 1, sin A = 0은 예각에서 나오지 않습니다.\n              범위를 0 ≤ sin A ≤ 1로 쓰면 경계를 포함해 틀립니다.</p>\n              <p class=\"answer-line\">정답 — 30° · 45° · 50° · 0 &lt; sin A &lt; 1</p>"
          },
          "hints": [
            "짝별 거울에 각을 비춰 보세요. 두 각을 더하면 몇 도가 될까요?",
            "sin과 cos은 짝이에요. 한쪽 각의 sin은 남은 각의 cos이에요.",
            "다이얼의 90° 표시를 기준으로 반대편을 보세요."
          ],
          "next": "s1r4"
        },
        {
          "id": "s1r4",
          "no": "05",
          "name": "별그늘 마당",
          "nameEn": "THE STAR-SHADOW YARD",
          "topic": "삼각비의 활용 · 별빛 그림자의 비",
          "clock": "겉봉인 ④",
          "bg": "./assets/img/room-shadow.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(별그늘 마당. 돔 아래 열린 마당에 막대와 45도로 그어진 첨탑 그림자가 길게 남아 있다.)"
            },
            {
              "who": "soyul",
              "text": "첨탑에 안 올라가고 어떻게 재?"
            },
            {
              "who": "hangyeol",
              "text": "그림자를 읽어. 이 마당의 별빛은 12년 전 그날 밤, 45도에서 멈춰 있어."
            },
            {
              "who": "soyul",
              "text": "별빛이 멈춰 있어?"
            },
            {
              "who": "hangyeol",
              "text": "얼어붙은 별빛이야. 오늘도 45도. 막대와 첨탑이 같은 별빛을 받아."
            },
            {
              "who": "soyul",
              "text": "같은 별빛을 받으면 비가 같아?"
            },
            {
              "who": "hangyeol",
              "text": "그래. 같은 각이면 높이와 그림자의 비가 같아. 자국은 그대로야."
            },
            {
              "who": "narr",
              "text": "(막대는 2미터. 막대 그림자도 2미터. 별빛이 45도에서 멈춘 자리다.)"
            },
            {
              "who": "soyul",
              "text": "막대 그림자가 막대랑 똑같네."
            },
            {
              "who": "hangyeol",
              "text": "그럼 첨탑도 그래. 그림자가 높이야."
            },
            {
              "who": "soyul",
              "text": "각도기로 올려본 각을 재면 안 돼?"
            },
            {
              "who": "hangyeol",
              "text": "그것도 재는 거야. 마당에서는 그림자부터 읽자."
            },
            {
              "who": "harin",
              "text": "비를 못 옮기면?"
            },
            {
              "who": "hangyeol",
              "text": "첨탑은 오늘도 빈칸이야. 12년 전 도면 그대로."
            }
          ],
          "hotspots": [
            {
              "id": "rodRatio",
              "x": 24,
              "y": 62,
              "label": "막대와 그림자의 비",
              "icon": "▮",
              "lines": [
                {
                  "who": "narr",
                  "text": "막대 2미터, 막대 그림자 2미터. 비가 1 : 1이다."
                },
                {
                  "who": "hangyeol",
                  "text": "높이와 그림자가 같아. 이 마당의 별빛이 45도야."
                },
                {
                  "who": "soyul",
                  "text": "45도면 tan가 1이라서?"
                },
                {
                  "who": "hangyeol",
                  "text": "그래. tan 45° = 1. 높이 = 거리 × 1."
                }
              ],
              "found": "막대와 그림자의 비 — 2 : 2 = 1 : 1. 별빛이 45도에서 멈춘 자리."
            },
            {
              "id": "shadowEnd",
              "x": 70,
              "y": 78,
              "label": "첨탑 그림자 끝의 표시",
              "icon": "⌖",
              "lines": [
                {
                  "who": "narr",
                  "text": "첨탑 그림자 끝에 분필 표시가 있다. 여기까지 20미터."
                },
                {
                  "who": "soyul",
                  "text": "누가 표시해 둔 거야?"
                },
                {
                  "who": "hangyeol",
                  "text": "12년 전 베일 선배가 해 둔 자국이야. 이 20미터가 삼각형의 밑변이야."
                },
                {
                  "who": "soyul",
                  "text": "거리는 잴 수 있네."
                }
              ],
              "found": "첨탑 그림자 끝의 표시 — 첨탑 밑동에서 20m."
            },
            {
              "id": "lowSunMemo",
              "x": 80,
              "y": 44,
              "label": "별하의 메모",
              "icon": "▤",
              "lines": [
                {
                  "who": "narr",
                  "text": "「별빛이 낮을 때 재야 해요. 그림자가 길어져요」. 별하의 글씨다."
                },
                {
                  "who": "harin",
                  "text": "내가 쓴 거야. 별이 높으면 그림자가 짧아서."
                },
                {
                  "who": "harin",
                  "text": "…그런데 이 마당 별빛은 멈춰 있네."
                },
                {
                  "who": "hangyeol",
                  "text": "얼어붙은 별빛은 45도야. 자국은 늘 같은 자리에 남지."
                }
              ],
              "found": "별하의 메모 — 별빛이 낮을 때 그림자가 길어 재기 좋다."
            },
            {
              "id": "stake",
              "x": 44,
              "y": 70,
              "label": "말뚝",
              "icon": "⌇",
              "lines": [
                {
                  "who": "narr",
                  "text": "첨탑 밑동에 말뚝이 박혀 있다. 줄자를 걸 자리."
                },
                {
                  "who": "hangyeol",
                  "text": "거리는 여기서부터 재. 그림자 끝까지."
                }
              ],
              "found": "말뚝 — 거리를 재는 기준점."
            },
            {
              "id": "angleMarks",
              "x": 58,
              "y": 60,
              "label": "각도 자국",
              "icon": "◠",
              "lines": [
                {
                  "who": "narr",
                  "text": "땅에 30도, 45도, 60도 자국이 그어져 있다. 45도 자국에만 오래된 발자국."
                },
                {
                  "who": "hangyeol",
                  "text": "45도는 높이와 거리가 같아지는 각이야."
                },
                {
                  "who": "soyul",
                  "text": "20미터 떨어져서 올려본 각으로도 재 볼까?"
                },
                {
                  "who": "hangyeol",
                  "text": "45도면 높이와 거리가 같아. 그림자든 각이든 같은 수가 나와."
                }
              ],
              "found": "각도 자국 — 45도에서 높이와 거리가 같아진다."
            }
          ],
          "gate": {
            "clues": [
              "rodRatio",
              "shadowEnd",
              "lowSunMemo"
            ],
            "nudge": [
              {
                "who": "soyul",
                "text": "막대와 그림자의 비, 첨탑 그림자 끝의 표시, 별하의 메모. 셋부터 보자."
              },
              {
                "who": "narr",
                "text": "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          "puzzle": {
            "type": "gadget",
            "title": "그림자 잠금",
            "sub": "THE SHADOW LOCK",
            "icon": "◭",
            "lead": "그림자 자를 첨탑 그림자 끝에 맞춘 뒤, 첨탑의 높이를 구하세요. 비를 못 옮기면 별빛 첨탑은 오늘도 빈칸으로 남습니다.",
            "steps": [
              {
                "type": "shadow",
                "prompt": "첨탑 그림자를 자로 재고, 첨탑의 높이를 구하세요.",
                "shadowTarget": 20,
                "poleHeight": 2,
                "poleShadow": 2,
                "question": "20m 떨어진 곳에서 첨탑 꼭대기를 올려본 각이 45°일 때, 첨탑의 높이는?",
                "answer": 20,
                "answerText": "20m",
                "diagram": {
                  "base": "20m",
                  "height": "?",
                  "angle": "45°"
                },
                "traps": [
                  {
                    "v": 34.64101615137754,
                    "who": "hangyeol",
                    "text": "높이 = 거리 × tan 45°. tan 45°는 1이야. √3을 곱하지 마."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "45도에서 높이와 거리는 같아. 그림자 길이를 그대로 봐."
                }
              },
              {
                "type": "length",
                "formula": "관측 사다리 10m · 지면과의 각 60°",
                "prompt": "관측 사다리 10m가 지면과 60°를 이룰 때, 벽까지의 높이는?",
                "label": "높이",
                "answer": 8.660254037844386,
                "answerText": "5√3m",
                "diagram": {
                  "hyp": "10m",
                  "base": "5m",
                  "height": "?",
                  "angle": "60°"
                },
                "traps": [
                  {
                    "v": 5,
                    "who": "hangyeol",
                    "text": "10 × sin 60° = 10 × √3/2 = 5√3이야."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "빗변과 각을 알아. 높이는 빗변 × sin 60°야."
                }
              },
              {
                "type": "length",
                "formula": "막대 2m · 그림자 2m · 첨탑 그림자 20m",
                "prompt": "막대 2m의 그림자가 2m일 때, 같은 별빛에 첨탑 그림자가 20m이면 첨탑의 높이는?",
                "label": "첨탑의 높이",
                "answer": 20,
                "answerText": "20m",
                "diagram": {
                  "base": "20m",
                  "height": "?",
                  "angle": "45°"
                },
                "traps": [
                  {
                    "v": 10,
                    "who": "hangyeol",
                    "text": "그림자와 높이의 비가 같아. 2 : 2 = 1 : 1이니 첨탑도 같은 비야."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "막대와 첨탑의 비가 같아. 2 : 2를 첨탑 그림자에 그대로 옮겨."
                }
              }
            ],
            "wrong": {
              "who": "hangyeol",
              "text": "먼저 그림자를 재. 그 비가 첨탑에도 그대로야."
            },
            "solveLines": [
              {
                "who": "soyul",
                "text": "20미터. 그리고 5√3, 다시 20이야."
              },
              {
                "who": "hangyeol",
                "text": "막대는 첨탑이 아닌데 첨탑 높이가 나왔어."
              },
              {
                "who": "soyul",
                "text": "비는 어디에나 옮길 수 있어. 그게 삼각비네."
              },
              {
                "who": "narr",
                "text": "(첨탑 그림자 끝에 자가 맞춰진다. 그림자 잠금이 풀린다.)"
              },
              {
                "who": "narr",
                "text": "(마당 끝, 관측탑 꼭대기로 오르는 사다리가 열린다.)"
              }
            ],
            "explanation": "\n              <h4>삼각비의 활용 — 높이 구하기</h4>\n              <p>같은 별빛 아래 세워 둔 막대와 첨탑은 같은 각도의 별빛을 받습니다. 그래서 <b>높이 : 그림자</b>의 비가 같습니다.</p>\n              <ul>\n                <li>막대 2m, 그림자 2m → 비 1 : 1. 첨탑 그림자 20m이면 첨탑 높이도 20m</li>\n                <li>거리 20m, 올려본 각 45° → 높이 = 20 × tan 45° = 20 × 1 = 20m</li>\n                <li>관측 사다리 10m, 지면과의 각 60° → 높이 = 10 × sin 60° = 10 × √3/2 = 5√3m</li>\n              </ul>\n              <p>높이를 구할 때는 <b>주어진 변이 빗변인지, 밑변인지</b>를 봅니다.\n              빗변과 각을 알면 높이는 sin, 밑변과 각을 알면 높이는 tan를 씁니다.</p>\n              <p class=\"answer-line\">정답 — 20m · 5√3m · 20m</p>"
          },
          "hints": [
            "막대와 그림자 길이를 재 보세요. 그 비가 첨탑에도 그대로예요.",
            "45°는 높이와 거리가 같아지는 각이에요. tan 45°가 1이에요.",
            "별하의 메모 「별빛이 낮을 때」를 보세요. 이 마당의 별빛은 45도에 멈춰 있어요. 그림자가 막대와 같은 길이예요."
          ],
          "next": "s1r5"
        },
        {
          "id": "s1r5",
          "no": "06",
          "name": "관측탑 꼭대기",
          "nameEn": "THE TOP OF THE OBSERVATORY",
          "topic": "관측 사다리 10m · 30° · 계기판",
          "clock": "겉봉인 ⑤",
          "bg": "./assets/img/room-summit.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(관측탑 꼭대기. 관측 사다리가 돔 벽에 기대어 있고, 계기판이 난간에 박혀 있다.)"
            },
            {
              "who": "narr",
              "text": "(사다리 끝은 돔의 2층 틈에 걸려 있다.)"
            },
            {
              "who": "soyul",
              "text": "여기서는 뭘 재?"
            },
            {
              "who": "hangyeol",
              "text": "사다리. 10미터짜리야. 지면과 이루는 각이 30도야."
            },
            {
              "who": "soyul",
              "text": "벽까지의 높이를 구하면 되네."
            },
            {
              "who": "hangyeol",
              "text": "그 높이가 계기판의 수와 맞아야 해. 계기판은 그 수를 받아."
            },
            {
              "who": "soyul",
              "text": "첨탑 높이 말고, 사다리를 왜 재?"
            },
            {
              "who": "hangyeol",
              "text": "닿는 것부터 맞히는 거야. 손이 닿는 수가 맞아야 안 닿는 수를 믿어."
            },
            {
              "who": "narr",
              "text": "(다온이 사다리를 올려다본다. 돔 꼭대기까지는 사다리가 닿지 않는다.)"
            },
            {
              "who": "soyul",
              "text": "사다리로도 돔 끝에는 못 닿네."
            },
            {
              "who": "hangyeol",
              "text": "돔 꼭대기는 사다리로도 닿지 않아."
            },
            {
              "who": "hangyeol",
              "text": "손이 닿는 데까지 올라가서, 위에서 별빛을 겨누게 되겠지."
            },
            {
              "who": "harin",
              "text": "…그 전에 여기서 재자고. 계기판이 열려야 다음 문도 열려."
            },
            {
              "who": "narr",
              "text": "(계기판에 수가 새겨져 있지만 긁혀 있다. 계산이 맞아야 읽힌다.)"
            },
            {
              "who": "soyul",
              "text": "긁혀 있어서 안 보여."
            },
            {
              "who": "hangyeol",
              "text": "먼저 계산해. 수는 그다음에 읽어."
            },
            {
              "who": "soyul",
              "text": "계산이 틀리면?"
            },
            {
              "who": "hangyeol",
              "text": "계기판이 안 열려. 높이는 오늘도 기록되지 않아."
            }
          ],
          "hotspots": [
            {
              "id": "ladderMark",
              "x": 30,
              "y": 40,
              "label": "관측 사다리 길이 각인",
              "icon": "⌇",
              "lines": [
                {
                  "who": "narr",
                  "text": "사다리 한 칸마다 눈금이 있다. 끝에 10m가 새겨져 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "빗변이 10미터야. 사다리가 그 빗변이지."
                },
                {
                  "who": "soyul",
                  "text": "빗변이 사다리야?"
                },
                {
                  "who": "hangyeol",
                  "text": "그래. 벽은 높이, 바닥은 밑변. 사다리가 빗변."
                }
              ],
              "found": "관측 사다리 길이 각인 — 10m. 사다리가 빗변."
            },
            {
              "id": "plumbAngle",
              "x": 56,
              "y": 58,
              "label": "수직추가 가리키는 각",
              "icon": "◍",
              "lines": [
                {
                  "who": "narr",
                  "text": "수직추를 늘어뜨린 각도기. 실이 30도 눈금에 걸려 있다."
                },
                {
                  "who": "soyul",
                  "text": "30도야."
                },
                {
                  "who": "hangyeol",
                  "text": "사다리와 지면이 이루는 각. 이 각을 식에 넣어."
                }
              ],
              "found": "수직추가 가리키는 각 — 30°. 사다리와 지면의 각."
            },
            {
              "id": "gauge",
              "x": 76,
              "y": 66,
              "label": "계기판",
              "icon": "◉",
              "lines": [
                {
                  "who": "narr",
                  "text": "황동 계기판. 가운데 수가 긁혀 있다. 계산이 맞기 전에는 읽히지 않는다."
                },
                {
                  "who": "soyul",
                  "text": "수가 새겨져 있는데 왜 안 보여?"
                },
                {
                  "who": "hangyeol",
                  "text": "계산 잠금이 살아 있으면 장치도 그 계산에 맞춰 서. 계산이 맞아야 풀려."
                },
                {
                  "who": "soyul",
                  "text": "누가 만들었어?"
                },
                {
                  "who": "hangyeol",
                  "text": "잠금은 초대 교장이 걸었어. 관측대의 규칙으로."
                }
              ],
              "linesAfter": [
                {
                  "who": "narr",
                  "text": "긁힌 자리가 지워지고 수가 드러난다. 5."
                },
                {
                  "who": "hangyeol",
                  "text": "계기판은 5를 받아. 사다리 10미터, 30도의 벽 높이."
                }
              ],
              "found": "계기판 — 수가 긁혀 있다. 이 방의 계산이 맞으면 드러난다."
            },
            {
              "id": "railing",
              "x": 40,
              "y": 74,
              "label": "난간의 자국",
              "icon": "▤",
              "lines": [
                {
                  "who": "narr",
                  "text": "난간에 사다리를 세웠다 뗀 자국이 한 번 있다. 오래된 흔적이다."
                },
                {
                  "who": "hangyeol",
                  "text": "12년 전 누군가 여기서 사다리 끝까지 올라가 봤나 봐. 돔 꼭대기는 손이 닿지 않았겠지."
                },
                {
                  "who": "soyul",
                  "text": "그래서 여기서 멈춘 건가?"
                },
                {
                  "who": "hangyeol",
                  "text": "…손이 안 닿아도 각으로 재면 되잖아. 속봉인을 열면 알 수 있을 거야."
                }
              ],
              "found": "난간의 자국 — 12년 전 베일이 사다리를 세웠던 자국. 그 뒤로 사다리는 다시 세우지 않았다."
            },
            {
              "id": "dawn",
              "x": 66,
              "y": 18,
              "label": "돔 동쪽 틈",
              "icon": "◫",
              "lines": [
                {
                  "who": "narr",
                  "text": "돔 동쪽 틈에 12년 전 그날 밤의 별빛이 남아 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "다음 교시 종 전에 일지에 적어야 해. 서둘러."
                }
              ],
              "found": "돔 동쪽 틈 — 별빛이 남아 있는 하늘. 다음 교시 종 전까지."
            }
          ],
          "gate": {
            "clues": [
              "ladderMark",
              "plumbAngle",
              "gauge"
            ],
            "nudge": [
              {
                "who": "soyul",
                "text": "관측 사다리 길이 각인, 수직추가 가리키는 각, 계기판. 셋부터 보자."
              },
              {
                "who": "narr",
                "text": "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          "puzzle": {
            "type": "gadget",
            "title": "계기판 잠금",
            "sub": "THE GAUGE LOCK",
            "icon": "◉",
            "lead": "각도기와 수직추로 각을 세운 뒤, 관측 사다리 10m와 30°로 벽까지의 높이를 구하세요. 계기판이 열리지 않으면 높이는 기록되지 않습니다.",
            "steps": [
              {
                "type": "plumb",
                "prompt": "각도기를 사다리의 각(30°)에 맞추고, 벽까지의 높이를 구하세요.",
                "targetAngle": 30,
                "question": "관측 사다리 10m가 지면과 30°를 이룰 때, 벽까지의 높이는?",
                "answer": 5,
                "answerText": "5m",
                "diagram": {
                  "hyp": "10m",
                  "base": "?",
                  "height": "?",
                  "angle": "30°"
                },
                "traps": [
                  {
                    "v": 8.660254037844386,
                    "who": "hangyeol",
                    "text": "높이는 빗변 × sin 30° = 10 × 1/2이야. 5m야."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "높이는 빗변 × sin 30°. sin 30°가 얼마인지 별각자에서 봐."
                }
              },
              {
                "type": "length",
                "formula": "관측 사다리 10m · 지면과의 각 30°",
                "prompt": "같은 사다리에서 벽 밑동과 사다리 발 사이의 거리는?",
                "label": "밑변",
                "answer": 8.660254037844386,
                "answerText": "5√3m",
                "diagram": {
                  "hyp": "10m",
                  "base": "?",
                  "height": "5m",
                  "angle": "30°"
                },
                "traps": [
                  {
                    "v": 5,
                    "who": "hangyeol",
                    "text": "밑변은 빗변 × cos 30° = 10 × √3/2야. 높이와 바꾸지 마."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "밑변은 빗변 × cos 30°. 높이와 짝이 달라."
                }
              },
              {
                "type": "dial",
                "prompt": "계기판 — 관측 사다리 10m·30°에서의 벽 높이(m)",
                "digits": 1,
                "answer": 5,
                "traps": [
                  {
                    "v": 8,
                    "who": "hangyeol",
                    "text": "8은 밑변 5√3을 어림한 값이야. 계기판은 높이를 받아."
                  },
                  {
                    "v": 6,
                    "who": "hangyeol",
                    "text": "10m는 밑변이 아니라 빗변이야. tan 30°가 아니라 sin 30° = 1/2을 써야 해."
                  }
                ],
                "wrong": {
                  "who": "hangyeol",
                  "text": "사다리 길이와 각으로 높이를 만들어. 답은 0~9 사이 한 자리야."
                }
              }
            ],
            "wrong": {
              "who": "hangyeol",
              "text": "높이는 빗변 × sin 30°. 10 × 1/2."
            },
            "solveLines": [
              {
                "who": "soyul",
                "text": "5미터, 5√3미터, 그리고 계기판은 5야."
              },
              {
                "who": "hangyeol",
                "text": "근호가 붙는 건 밑변이고, 높이는 5야."
              },
              {
                "who": "soyul",
                "text": "계기판이 5를 받았어."
              },
              {
                "who": "narr",
                "text": "(계기판의 긁힌 자리가 지워지고 5가 드러난다. 계기판 잠금이 풀린다.)"
              },
              {
                "who": "hangyeol",
                "text": "높이도 밑변도 맞았어. 이제 일지에 적자."
              },
              {
                "who": "narr",
                "text": "(사다리를 내려와 관측 일지 앞에 선다.)"
              },
              {
                "who": "narr",
                "text": "(일지의 빈 높이 칸 옆에 붉은 룬 펜이 놓여 있다.)"
              }
            ],
            "explanation": "\n              <h4>빗변과 각으로 높이·밑변 구하기</h4>\n              <p>관측 사다리 10m가 지면과 30°를 이룰 때, 사다리는 <b>빗변</b>, 벽까지의 높이는 <b>높이</b>,\n              벽 밑동에서 사다리 발까지의 거리는 <b>밑변</b>입니다.</p>\n              <ul>\n                <li>높이 = 빗변 × sin 30° = 10 × 1/2 = 5m</li>\n                <li>밑변 = 빗변 × cos 30° = 10 × √3/2 = 5√3m</li>\n              </ul>\n              <p>계기판은 높이만 받습니다. 5√3은 밑변의 값이고, 근호가 붙는 쪽입니다.\n              계기판에는 숫자 하나 5를 넣습니다.</p>\n              <p class=\"answer-line\">정답 — 5m · 5√3m · 계기판 5</p>"
          },
          "hints": [
            "각도기와 수직추로 사다리와 지면이 이루는 각을 재 보세요. 30°가 나오죠?",
            "빗변과 각을 알면 높이는 sin, 밑변은 cos이에요.",
            "사다리 각인 10m와 수직추가 가리키는 30°로 벽 높이를 식으로 만들어 보세요. 계기판은 그 답을 받을 뿐이에요."
          ],
          "next": null
        }
      ],
      "ending": {
        "id": "normal",
        "label": "NORMAL ENDING · 일반 엔딩",
        "title": "반쯤 열린 돔",
        "bg": "./assets/img/ending-normal-1.jpg",
        "cuts": [
          {
            "bg": "./assets/img/ending-normal-1.jpg",
            "caption": "관측 일지의 높이 칸에 20m가 적힌다. 돔 문이 반쯤 열린다."
          },
          {
            "bg": "./assets/img/ending-normal-2.jpg",
            "caption": "별빛은 반쯤 녹았고, 높이 칸 아래 여백은 아직 비어 있다."
          }
        ],
        "letterTitle": "마루 교수의 별빛 관측대 실습 쪽지",
        "letter": [
          "별빛 관측대 실습을 마친 세 견습생에게 — 마루",
          "",
          "겉봉인 다섯 고리를 풀었다. 눈은 각을 읽고, 손은 비를 새기고, 입은 이름을 불렀다.",
          "닿지 않는 별도 각 하나와 거리 하나로 잴 수 있다. 삼각비는 그 비의 이름이다.",
          "",
          "그러나 돔은 반만 열렸다. 관측대 아래 속봉인을 내려가 확인하여라."
        ],
        "note": "겉봉인 다섯 고리는 모두 풀렸다. 그러나 돔 문은 반쯤 열린 채 멈췄고, 별빛의 높이 칸 아래 여백은 비어 있다. 베일이 붉은 룬 펜으로 관측 일지의 새겨진 줄에 취소선을 그었다. 「닿지 않으면 못 잰다.」 — 취소선은 지운 것이 아니라 덮은 것이다. 고친 줄은 아직 없다. 겉봉인 다섯 고리는 열렸지만, 일지 뒷면의 12년 전 계산은 아직 읽히지 않았다. 그 계산의 화살표 하나가 어긋나 있다.",
        "outro": "돔 문이 반쯤 열리며 대종의 스물한 번째 톱니가 천천히 제자리를 향해 돌기 시작한다. 삼각비는 각 하나가 변의 비로 바뀌는 마법이다. sin, cos, tan 셋이면 닿지 않는 별의 높이도 잰다. 그러나 반쯤 열린 돔은 별빛을 다 받지 못한다. 취소선은 시간을 번 것뿐, 그 줄은 아직 베일의 각인이다. 일지 뒷면의 12년 전 계산은 아직 읽히지 않았다. 베일이 관측대 아래 계단을 가리키며 말했다. '속봉인은 아래에 있다. 내가 틀렸던 자리도 거기 있다.'"
      },
      "recap": [
        {
          "title": "삼각비",
          "body": "sin A = 높이/빗변, cos A = 밑변/빗변, tan A = 높이/밑변."
        },
        {
          "title": "변의 이름",
          "body": "직각의 맞은편이 빗변. 각 A의 맞은편이 높이, 남은 변이 밑변."
        },
        {
          "title": "특수각",
          "body": "30°: 1/2·√3/2·√3/3 · 45°: √2/2·√2/2·1 · 60°: √3/2·1/2·√3."
        },
        {
          "title": "여각",
          "body": "A + B = 90°이면 sin A = cos B. 40°의 여각은 50°."
        },
        {
          "title": "예각의 범위",
          "body": "0° < A < 90°에서 0 < sin A < 1. 0과 1은 포함하지 않는다."
        },
        {
          "title": "삼각비의 활용",
          "body": "높이 = 거리 × tan(올려본 각) = 빗변 × sin(각)."
        }
      ]
    },
    "2": {
      "key": 2,
      "label": "STAGE 2",
      "name": "심화 · 속봉인 다섯 겹",
      "shortName": "속봉인 다섯 겹",
      "tagline": "속봉인 함정 각인 → 진엔딩",
      "start": {
        "kicker": "STAGE 2 · 속봉인 다섯 겹",
        "name": "관측대 아래",
        "topic": "속봉인 · 12년 전 베일의 계산"
      },
      "finale": {
        "kicker": "TRUE · 속봉인 해제",
        "name": "관측 일지",
        "topic": "20과 19 · 닿지 않아도 잰다"
      },
      "rooms": [
        {
          "id": "s2r1",
          "no": "01",
          "name": "뒤바뀐 이름",
          "nameEn": "THE SWAPPED NAMES",
          "topic": "sin과 cos을 바꾸다",
          "clock": "속봉인 ①",
          "bg": "./assets/img/room-rename.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(관측 일지의 뒤쪽을 넘긴다. 관측대 바닥 아래로 내려가는 좁은 계단이 있다.)"
            },
            {
              "who": "narr",
              "text": "(관측대 아래. 별빛 받침의 밑면이 천장처럼 드리워져 있다.)"
            },
            {
              "who": "narr",
              "text": "(그 아래 별빛 삼각형 판 하나가 얼어붙어 있다.)"
            },
            {
              "who": "veil",
              "text": "여기부터가 속봉인이다. 초대 교장이 심은 함정 각인 위에,"
            },
            {
              "who": "veil",
              "text": "12년 전 내가 틀린 계산이 그대로 얼어붙어 있다."
            },
            {
              "who": "veil",
              "text": "그때 나는 네 번 틀렸다. 그 틀린 답으로 일지를 걸어 놓고, 최우수로 꼽히던 졸업 시험에서 멈췄다."
            },
            {
              "who": "soyul",
              "text": "…선배가요?"
            },
            {
              "who": "veil",
              "text": "내 각인은 반듯해 보일 것이다. 그럴수록 다시 검산해라."
            },
            {
              "who": "veil",
              "text": "내 각인에 걸리면 내가 직접 대답해 주지."
            },
            {
              "who": "narr",
              "text": "(일지 뒤쪽에 12년 전 베일의 각인 계산이 새겨져 있다. 화살표가 네 개, 끝에 한 줄.)"
            },
            {
              "who": "veil",
              "text": "「첫째, 이름을 바꿔도 비는 같다. 둘째, tan는 위아래를 바꿔도 같은 비다.」"
            },
            {
              "who": "veil",
              "text": "「셋째, 특수각은 외운 값으로 적는다. 넷째, 거리 12m·30°면 높이는 12√3.」"
            },
            {
              "who": "veil",
              "text": "…끝에 「닿지 않으면 못 잰다. 높이 칸을 비운다」."
            },
            {
              "who": "harin",
              "text": "첫째가 좀 이상한데? 이름을 바꿔도 비가 같다고?"
            },
            {
              "who": "veil",
              "text": "12년 전 내가 그렇게 썼다. 이 시칸에서 네 번 다 걸렸지."
            },
            {
              "who": "veil",
              "text": "첫째 화살표부터 다시 따라와라."
            },
            {
              "who": "narr",
              "text": "(별빛 삼각형 판에 5-12-13이 새겨져 있다. 이름표가 바뀌어 꽂혀 있다.)"
            }
          ],
          "hotspots": [
            {
              "id": "slab",
              "x": 50,
              "y": 42,
              "label": "5-12-13 별빛 삼각형 판",
              "icon": "△",
              "lines": [
                {
                  "who": "narr",
                  "text": "돌판에 직각삼각형. 변에 5, 12, 13이 박혀 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "빗변이 13. 5 : 12 : 13도 직각삼각형이야."
                },
                {
                  "who": "soyul",
                  "text": "5²+12²=13²이네."
                }
              ],
              "found": "5-12-13 삼각형 판 — 빗변 13, 높이 5, 밑변 12."
            },
            {
              "id": "swapped",
              "x": 34,
              "y": 56,
              "label": "바뀐 이름표",
              "icon": "▭",
              "lines": [
                {
                  "who": "narr",
                  "text": "높이 자리에 「밑변」 이름표가, 밑변 자리에 「높이」가 꽂혀 있다."
                },
                {
                  "who": "soyul",
                  "text": "누가 바꿔 놨어요?"
                },
                {
                  "who": "veil",
                  "text": "내 첫째 화살표다. 이름을 바꿔도 비는 같다고 썼다."
                },
                {
                  "who": "veil",
                  "text": "그 계산이 살아 있으면 방도 따라간다."
                },
                {
                  "who": "soyul",
                  "text": "그래서 이름표가 바뀐 거네요."
                }
              ],
              "found": "바뀐 이름표 — 높이와 밑변의 이름표가 서로 바뀌어 있다."
            },
            {
              "id": "redCircle",
              "x": 72,
              "y": 48,
              "label": "빨간 동그라미",
              "icon": "◯",
              "lines": [
                {
                  "who": "narr",
                  "text": "여백에 빨간 동그라미. 그 안에 「sin = 12/13」이라고 찍혀 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "sin은 높이를 빗변으로 나눠. 높이가 어느 변인지 봐."
                },
                {
                  "who": "soyul",
                  "text": "그럼 저 sin = 12/13은 틀린 거지?"
                }
              ],
              "found": "빨간 동그라미 — 베일은 sin을 12/13으로 계산했다."
            },
            {
              "id": "calcLine",
              "x": 22,
              "y": 32,
              "label": "베일의 계산 줄",
              "icon": "▤",
              "lines": [
                {
                  "who": "narr",
                  "text": "「이름을 바꿔도 비는 같다」. 베일의 각인. 첫째 화살표다."
                },
                {
                  "who": "veil",
                  "text": "틀렸어. sin과 cos은 분자가 달라. 바꾸면 다른 비야."
                },
                {
                  "who": "soyul",
                  "text": "값이 달라지네요."
                }
              ],
              "found": "베일의 계산 줄 — 「이름을 바꿔도 비는 같다」. 첫째 화살표가 틀렸다."
            },
            {
              "id": "correction",
              "x": 60,
              "y": 70,
              "label": "일지 첫 줄",
              "icon": "▤",
              "lines": [
                {
                  "who": "narr",
                  "text": "일지 맨 위 줄. 「닿지 않으면 못 잰다」. 옆에 12년 전 베일의 이름이 새겨져 있다."
                },
                {
                  "who": "veil",
                  "text": "이 줄은 마지막 방에서 다시 읽자. 먼저 화살표 넷을 바로잡아야 해."
                },
                {
                  "who": "soyul",
                  "text": "…네. 하나씩 고쳐요."
                }
              ],
              "found": "일지 첫 줄 — 「닿지 않으면 못 잰다」. 마지막에 다시 읽는다."
            }
          ],
          "gate": {
            "clues": [
              "slab",
              "swapped",
              "redCircle"
            ],
            "nudge": [
              {
                "who": "veil",
                "text": "삼각형 판, 바뀐 이름표, 빨간 동그라미. 셋부터 봐라."
              },
              {
                "who": "narr",
                "text": "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          "puzzle": {
            "type": "gadget",
            "title": "뒤바뀐 이름",
            "sub": "THE SWAPPED NAMES",
            "icon": "▭",
            "lead": "빗변 13, 높이 5, 밑변 12인 별빛 삼각형입니다. 이름표를 바로잡으세요. sin과 cos을 바꾼 채로 두면 베일의 옛 계산이 그대로 남습니다.",
            "steps": [
              {
                "type": "trig",
                "formula": "빗변 13 · 높이 5 · 밑변 12",
                "prompt": "sin A의 값은?",
                "label": "sin A",
                "answer": 0.38461538461538464,
                "answerText": "5/13",
                "diagram": {
                  "base": "12",
                  "height": "5",
                  "hyp": "13",
                  "angle": "A"
                },
                "traps": [
                  {
                    "v": 0.9230769230769231,
                    "who": "veil",
                    "text": "sin은 높이를 빗변으로 나눈다. cos과 이름을 바꿨다."
                  }
                ],
                "wrong": {
                  "who": "veil",
                  "text": "이름표를 봐라. 높이가 어느 변인지, 빗변이 어느 변인지."
                }
              },
              {
                "type": "trig",
                "formula": "빗변 13 · 높이 5 · 밑변 12",
                "prompt": "cos A의 값은?",
                "label": "cos A",
                "answer": 0.9230769230769231,
                "answerText": "12/13",
                "diagram": {
                  "base": "12",
                  "height": "5",
                  "hyp": "13",
                  "angle": "A"
                },
                "traps": [
                  {
                    "v": 0.38461538461538464,
                    "who": "veil",
                    "text": "cos은 밑변이다. sin과 바꾸지 마라."
                  }
                ],
                "wrong": {
                  "who": "veil",
                  "text": "cos은 밑변을 빗변으로 나눈다. 이름표가 바뀌어 있지?"
                }
              }
            ],
            "wrong": {
              "who": "veil",
              "text": "이름표를 먼저 바로잡아라. 어느 변이 높이지?"
            },
            "solveLines": [
              {
                "who": "veil",
                "text": "5/13, 12/13."
              },
              {
                "who": "soyul",
                "text": "이름표를 바꾸니까 값이 제자리로 왔어요."
              },
              {
                "who": "veil",
                "text": "12년 전 나는 여기서 이름을 바꿨다. 틀린 계산의 출발점이지."
              },
              {
                "who": "narr",
                "text": "(이름표 두 장이 제자리에 꽂힌다. 돌판의 빨간 동그라미가 지워진다.)"
              },
              {
                "who": "narr",
                "text": "(작업대 쪽으로 간다. 황동 비 조정 막대가 거꾸로 달려 있다.)"
              }
            ],
            "explanation": "\n              <h4>sin과 cos을 바꾸면 다른 비</h4>\n              <p>sin A는 <b>높이/빗변</b>, cos A는 <b>밑변/빗변</b>입니다. 분자가 다릅니다.</p>\n              <ul>\n                <li>높이 5, 밑변 12, 빗변 13 → sin A = 5/13, cos A = 12/13, tan A = 5/12</li>\n              </ul>\n              <p>이름표를 바꾸면 sin A = 12/13이 되어 값이 달라집니다. 베일의 「이름을 바꿔도 비는 같다」가\n              이 장에서 틀린 계산의 출발점입니다.</p>\n              <p class=\"answer-line\">정답 — 5/13 · 12/13</p>"
          },
          "hints": [
            "바뀐 이름표를 다시 보세요. 높이 자리에 무엇이 꽂혀 있었나요?",
            "sin은 빗변 분의 높이, cos은 빗변 분의 밑변이에요. 분자가 달라요.",
            "빗변 13, 높이 5, 밑변 12예요. sin은 높이를, cos는 밑변을 빗변으로 나눠요."
          ],
          "next": "s2r2"
        },
        {
          "id": "s2r2",
          "no": "02",
          "name": "뒤집힌 tan",
          "nameEn": "THE FLIPPED TAN",
          "topic": "tan의 위아래",
          "clock": "속봉인 ②",
          "bg": "./assets/img/room-tanflip.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(관측대 아래 작업대. 황동 비 조정 막대가 거꾸로 달려 있다. 위아래가 바뀌어 있다.)"
            },
            {
              "who": "soyul",
              "text": "조정 막대가 거꾸로예요."
            },
            {
              "who": "veil",
              "text": "둘째 화살표다. 「tan는 위아래를 바꿔도 같은 비다」."
            },
            {
              "who": "veil",
              "text": "12년 전 내가 그렇게 계산했다."
            },
            {
              "who": "soyul",
              "text": "tan는 밑변 분의 높이…"
            },
            {
              "who": "veil",
              "text": "그래. 위가 높이, 아래가 밑변. 뒤집으면 밑변이 위로 간다."
            },
            {
              "who": "soyul",
              "text": "뒤집힌 채로 두면요?"
            },
            {
              "who": "veil",
              "text": "비 조정 막대가 거꾸로 남는다. 다음 계산도 뒤집히지."
            }
          ],
          "hotspots": [
            {
              "id": "lever",
              "x": 46,
              "y": 52,
              "label": "뒤집힌 비 조정 막대",
              "icon": "⚖",
              "lines": [
                {
                  "who": "narr",
                  "text": "조정 막대의 두 팔이 뒤집혀 있다. 짧은 팔이 아래, 긴 팔이 위."
                },
                {
                  "who": "veil",
                  "text": "높이 5가 아래로, 밑변 12가 위로 갔다. tan가 12/5가 된 거다."
                },
                {
                  "who": "soyul",
                  "text": "그럼 1보다 커지네요."
                }
              ],
              "found": "뒤집힌 비 조정 막대 — 높이와 밑변이 뒤바뀌어 tan가 12/5가 되었다."
            },
            {
              "id": "slate",
              "x": 26,
              "y": 40,
              "label": "삼각형 슬레이트",
              "icon": "△",
              "lines": [
                {
                  "who": "narr",
                  "text": "슬레이트에 5-12-13 삼각형. 각 A가 밑변과 빗변 사이에 표시되어 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "A의 맞은편이 높이 5, 옆이 밑변 12야."
                }
              ],
              "found": "삼각형 슬레이트 — 높이 5, 밑변 12, 빗변 13."
            },
            {
              "id": "penCircle",
              "x": 76,
              "y": 60,
              "label": "빨간 동그라미",
              "icon": "◯",
              "lines": [
                {
                  "who": "narr",
                  "text": "「tan = 12/5」에 빨간 동그라미. 옆에 「위아래」라고 적혀 있다."
                },
                {
                  "who": "soyul",
                  "text": "위아래를 뒤집었다고 적혀 있어요."
                },
                {
                  "who": "veil",
                  "text": "12년 전 내가 스스로 적어 두고도 고치지 않았다."
                }
              ],
              "found": "빨간 동그라미 — 「tan = 12/5」, 옆에 「위아래」."
            },
            {
              "id": "tape",
              "x": 60,
              "y": 74,
              "label": "줄자 조각",
              "icon": "◷",
              "lines": [
                {
                  "who": "narr",
                  "text": "줄자 조각에 5와 12가 표시되어 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "5는 높이, 12는 밑변. 순서를 기억해."
                }
              ],
              "found": "줄자 조각 — 5(높이), 12(밑변)."
            },
            {
              "id": "slip",
              "x": 18,
              "y": 68,
              "label": "일지 조각",
              "icon": "▤",
              "lines": [
                {
                  "who": "narr",
                  "text": "일지 조각. 「뒤집으면 다른 비가 된다」."
                },
                {
                  "who": "veil",
                  "text": "둘째 화살표에 그 한 줄이 빠졌다."
                }
              ],
              "found": "일지 조각 — 「뒤집으면 다른 비가 된다」."
            }
          ],
          "gate": {
            "clues": [
              "lever",
              "slate",
              "penCircle"
            ],
            "nudge": [
              {
                "who": "veil",
                "text": "뒤집힌 비 조정 막대, 삼각형 슬레이트, 빨간 동그라미. 셋부터 봐라."
              },
              {
                "who": "narr",
                "text": "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          "puzzle": {
            "type": "gadget",
            "title": "뒤집힌 tan",
            "sub": "THE FLIPPED TAN",
            "icon": "⚖",
            "lead": "같은 삼각형(빗변 13, 높이 5, 밑변 12)에서 tan A를 구합니다. 위아래를 뒤집으면 비 조정 막대가 거꾸로 남습니다.",
            "steps": [
              {
                "type": "trig",
                "formula": "빗변 13 · 높이 5 · 밑변 12",
                "prompt": "tan A의 값은?",
                "label": "tan A",
                "answer": 0.4166666666666667,
                "answerText": "5/12",
                "diagram": {
                  "base": "12",
                  "height": "5",
                  "hyp": "13",
                  "angle": "A"
                },
                "traps": [
                  {
                    "v": 2.4,
                    "who": "veil",
                    "text": "tan은 밑변 분의 높이다. 위아래를 뒤집으면 다른 비가 된다."
                  }
                ],
                "wrong": {
                  "who": "veil",
                  "text": "위가 높이, 아래가 밑변이다. 조정 막대의 두 팔을 다시 봐라."
                }
              },
              {
                "type": "trig",
                "formula": "빗변 13 · 높이 5 · 밑변 12 · B는 A의 여각",
                "prompt": "B가 A의 여각일 때, tan B의 값은?",
                "label": "tan B",
                "answer": 2.4,
                "answerText": "12/5",
                "diagram": {
                  "base": "5",
                  "height": "12",
                  "hyp": "13",
                  "angle": "B"
                },
                "traps": [
                  {
                    "v": 0.4166666666666667,
                    "who": "veil",
                    "text": "B에서는 A의 밑변이 높이로 바뀐다. 같은 5/12가 아니다."
                  }
                ],
                "wrong": {
                  "who": "veil",
                  "text": "B의 맞은편이 어느 변인지 봐라. A와 자리가 바뀐다."
                }
              }
            ],
            "wrong": {
              "who": "veil",
              "text": "tan의 위아래를 봐라. 높이가 위다."
            },
            "solveLines": [
              {
                "who": "veil",
                "text": "5/12, 그리고 12/5."
              },
              {
                "who": "hangyeol",
                "text": "뒤집으면 12/5가 됐던 거네. 여각이면 그렇게 되는 거구나."
              },
              {
                "who": "veil",
                "text": "그래. 12년 전 나는 여기서 위아래를 바꿨다."
              },
              {
                "who": "narr",
                "text": "(비 조정 막대가 제자리로 돌아간다. 짧은 팔이 위로.)"
              },
              {
                "who": "narr",
                "text": "(옆 벽의 상아판 앞으로 간다. 특수각 표다.)"
              }
            ],
            "explanation": "\n              <h4>tan의 위아래</h4>\n              <p>tan A = <b>높이 / 밑변</b>입니다. 위가 높이, 아래가 밑변입니다.</p>\n              <ul>\n                <li>높이 5, 밑변 12 → tan A = 5/12</li>\n                <li>여각 B에서는 맞은편이 12, 옆이 5 → tan B = 12/5</li>\n              </ul>\n              <p>뒤집어서 12/5로 쓰면 전혀 다른 비가 됩니다. tan A가 1보다 큰지 작은지만 봐도\n              뒤집혔는지 알 수 있습니다. 높이가 밑변보다 짧으면 tan A &lt; 1입니다.\n              여각 B의 tan는 A의 tan를 뒤집은 값입니다(tan A × tan B = 1).</p>\n              <p class=\"answer-line\">정답 — 5/12 · 12/5</p>"
          },
          "hints": [
            "tan는 밑변 분의 높이예요. 어느 변이 위로 가는지 조정 막대를 보세요.",
            "여각 B는 A와 자리가 뒤바뀌어요. B의 맞은편이 12, 옆이 5예요.",
            "1번에서 구한 tan A의 위아래를 뒤집어 여각 B의 tan도 손으로 계산해 보세요. 베일이 놓친 자리가 거기예요."
          ],
          "next": "s2r3"
        },
        {
          "id": "s2r3",
          "no": "03",
          "name": "특수각 표",
          "nameEn": "THE SPECIAL ANGLE TABLE",
          "topic": "30·45·60의 표",
          "clock": "속봉인 ③",
          "bg": "./assets/img/room-table.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(특수각 표. 상아판에 30, 45, 60의 별빛 값이 적혀 있다. 절반이 지워져 있다.)"
            },
            {
              "who": "soyul",
              "text": "표가 지워졌어요."
            },
            {
              "who": "veil",
              "text": "셋째 화살표다. 「특수각은 외운 값으로 적는다」."
            },
            {
              "who": "veil",
              "text": "12년 전 내 옛 표도 이렇게 반쪽이었다. 지운 자리부터 다시 채워라."
            },
            {
              "who": "soyul",
              "text": "…내 실습장에도 똑같이 적었다가 지웠어. 30도 줄에 √3/2을."
            },
            {
              "who": "soyul",
              "text": "sin 30도에 √3/2이 희미하게 남아 있어."
            },
            {
              "who": "hangyeol",
              "text": "그게 틀린 자리야. 30도에서 긴 변은 밑변이야."
            }
          ],
          "hotspots": [
            {
              "id": "tri30",
              "x": 30,
              "y": 40,
              "label": "1 : √3 : 2 삼각형",
              "icon": "△",
              "lines": [
                {
                  "who": "narr",
                  "text": "30-60-90 삼각형. 빗변 2, 짧은 변 1, 긴 변 √3."
                },
                {
                  "who": "hangyeol",
                  "text": "30도 맞은편이 짧은 변 1이야. 그래서 sin 30° = 1/2."
                },
                {
                  "who": "soyul",
                  "text": "√3은 60도 맞은편이네."
                }
              ],
              "found": "1 : √3 : 2 삼각형 — 30도 맞은편이 1, 60도 맞은편이 √3."
            },
            {
              "id": "tri45",
              "x": 52,
              "y": 56,
              "label": "1 : 1 : √2 삼각형",
              "icon": "△",
              "lines": [
                {
                  "who": "narr",
                  "text": "45-45-90 삼각형. 두 변이 1, 빗변이 √2."
                },
                {
                  "who": "hangyeol",
                  "text": "두 예각이 같아. sin 45°와 cos 45°가 같지."
                },
                {
                  "who": "soyul",
                  "text": "1/√2… √2/2로 고쳐 써야지."
                }
              ],
              "found": "1 : 1 : √2 삼각형 — sin 45° = cos 45° = √2/2."
            },
            {
              "id": "erased",
              "x": 70,
              "y": 34,
              "label": "표의 지운 자국",
              "icon": "▦",
              "lines": [
                {
                  "who": "narr",
                  "text": "sin 30도 칸에 √3/2이 지워진 자국. 그 옆에 1/2이 희미하게."
                },
                {
                  "who": "soyul",
                  "text": "내 실습장에도 √3/2을 적었다가 지우고, 1/2을 다시 적었어."
                },
                {
                  "who": "hangyeol",
                  "text": "표를 외우면 그렇게 돼. 변의 비로 다시 그려."
                }
              ],
              "found": "표의 지운 자국 — sin 30도에 √3/2을 적었다가 지웠다."
            },
            {
              "id": "setSquares",
              "x": 44,
              "y": 76,
              "label": "별각자 세 장",
              "icon": "△",
              "lines": [
                {
                  "who": "narr",
                  "text": "30, 45, 60 별각자. 45도 자만 손때가 묻어 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "45도는 높이와 거리가 같아서 자주 쓰는 자야. 12년 전에도 여기 있었고."
                }
              ],
              "found": "별각자 세 장 — 45도 자에 손때. 45도는 tan가 1."
            },
            {
              "id": "redMark",
              "x": 82,
              "y": 50,
              "label": "빨간 표시",
              "icon": "◯",
              "lines": [
                {
                  "who": "narr",
                  "text": "tan 60도 칸에 빨간 동그라미. 그 안에 「1」이라고 적혀 있다."
                },
                {
                  "who": "veil",
                  "text": "60도와 45도의 tan는 달라. 각자 변의 비를 떠올려 봐라."
                },
                {
                  "who": "soyul",
                  "text": "45와 60을 바꿔 외웠네요."
                }
              ],
              "found": "빨간 표시 — tan 60도에 1을 적었다. 1은 tan 45°."
            }
          ],
          "gate": {
            "clues": [
              "tri30",
              "tri45",
              "erased"
            ],
            "nudge": [
              {
                "who": "veil",
                "text": "1 : √3 : 2 삼각형, 1 : 1 : √2 삼각형, 지운 자국. 셋부터 봐라."
              },
              {
                "who": "narr",
                "text": "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          "puzzle": {
            "type": "gadget",
            "title": "특수각 표",
            "sub": "THE SPECIAL ANGLE TABLE",
            "icon": "▦",
            "lead": "표를 변의 비로 다시 그립니다. 근호는 ‘√2’, ‘√3’이나 ‘루트2’, ‘루트3’으로 적어도 됩니다. 외운 값으로 채우면 30°와 60°가 다시 뒤바뀝니다.",
            "steps": [
              {
                "type": "trig",
                "formula": "30° · 60° · 90° 삼각형 (1 : √3 : 2)",
                "prompt": "cos 30°의 값은?",
                "label": "cos 30°",
                "answer": 0.8660254037844386,
                "answerText": "√3/2",
                "traps": [
                  {
                    "v": 0.5,
                    "who": "veil",
                    "text": "30°에서 밑변은 긴 변 √3이다. 1/2는 sin 30°지."
                  }
                ],
                "wrong": {
                  "who": "veil",
                  "text": "cos은 밑변을 빗변으로 나눈다. 30도에서 밑변이 긴 변인지 짧은 변인지 봐라."
                }
              },
              {
                "type": "trig",
                "formula": "30° · 60° · 90° 삼각형 (1 : √3 : 2)",
                "prompt": "sin 60°의 값은?",
                "label": "sin 60°",
                "answer": 0.8660254037844386,
                "answerText": "√3/2",
                "traps": [
                  {
                    "v": 0.5,
                    "who": "veil",
                    "text": "60° 맞은편은 긴 변 √3이다. 빗변이 2니까 √3/2지."
                  }
                ],
                "wrong": {
                  "who": "veil",
                  "text": "60도 맞은편이 어느 변인지 봐라. 높이를 빗변으로 나눠."
                }
              },
              {
                "type": "trig",
                "formula": "30° · 60° · 90° 삼각형 (1 : √3 : 2)",
                "prompt": "tan 60°의 값은?",
                "label": "tan 60°",
                "answer": 1.7320508075688772,
                "answerText": "√3",
                "traps": [
                  {
                    "v": 1,
                    "who": "veil",
                    "text": "1은 tan 45°다. 60°에서는 높이 √3, 밑변 1이다."
                  }
                ],
                "wrong": {
                  "who": "veil",
                  "text": "60도에서 높이와 밑변이 각각 어느 변인지 봐라. 높이를 밑변으로 나눠."
                }
              }
            ],
            "wrong": {
              "who": "veil",
              "text": "표를 외우지 마라. 1 : √3 : 2를 그려."
            },
            "solveLines": [
              {
                "who": "veil",
                "text": "√3/2, √3/2, √3."
              },
              {
                "who": "hangyeol",
                "text": "30과 60이 같은 값으로 만나는구나. 자리만 다르고."
              },
              {
                "who": "veil",
                "text": "여각이다. 표를 이제 안 외워도 된다."
              },
              {
                "who": "narr",
                "text": "(지워진 칸들이 다시 채워진다. 상아판이 가지런해진다.)"
              },
              {
                "who": "narr",
                "text": "(상아판이 돌아가고, 위층 마당으로 오르는 계단이 열린다.)"
              }
            ],
            "explanation": "\n              <h4>특수각의 삼각비 표</h4>\n              <p>30·60·90 삼각형의 변의 비는 1 : √3 : 2입니다. 45·45·90 삼각형은 1 : 1 : √2입니다.</p>\n              <ul>\n                <li>cos 30° = √3/2, sin 60° = √3/2</li>\n                <li>tan 60° = √3, tan 45° = 1</li>\n              </ul>\n              <p>sin 30°에 √3/2을 적는 실수는 30도에서 긴 변이 어디인지 바꿔 본 것입니다.\n              30도 맞은편은 짧은 변 1, 60도 맞은편은 긴 변 √3입니다.</p>\n              <p class=\"answer-line\">정답 — √3/2 · √3/2 · √3</p>"
          },
          "hints": [
            "표의 지운 자국을 보세요. sin 30도 칸에 √3/2을 적었다가 지웠어요.",
            "30·60·90 삼각형은 1 : √3 : 2예요. 30도 맞은편이 1, 60도 맞은편이 √3이에요.",
            "cos 30°는 밑변 √3을 빗변 2로 나눠요. sin 60°도 같은 값이에요."
          ],
          "next": "s2r4"
        },
        {
          "id": "s2r4",
          "no": "04",
          "name": "변형 관측",
          "nameEn": "THE VARIED OBSERVATION",
          "topic": "거리 12m · 45°와 30°",
          "clock": "속봉인 ④",
          "bg": "./assets/img/room-tripod.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(다시 별그늘 마당. 삼각대 각도기가 별을 향한다. 바닥에 12미터 줄자가 펼쳐져 있다.)"
            },
            {
              "who": "soyul",
              "text": "또 재요?"
            },
            {
              "who": "veil",
              "text": "넷째 화살표다. 「거리 12m·30°면 높이는 12√3」. 12년 전 내가 그렇게 적었다."
            },
            {
              "who": "veil",
              "text": "이번엔 12미터다. 같은 도구, 다른 수로도 답이 맞아야 한다."
            },
            {
              "who": "soyul",
              "text": "12미터요."
            },
            {
              "who": "veil",
              "text": "45도와 30도는 답이 달라진다. 식을 세워라."
            },
            {
              "who": "hangyeol",
              "text": "30도는 tan가 1/√3이니까… 12를 √3으로 나누는 거네."
            },
            {
              "who": "veil",
              "text": "분모의 근호를 지워라. 유리화까지 해야 끝난다."
            },
            {
              "who": "soyul",
              "text": "식을 틀리면요?"
            },
            {
              "who": "veil",
              "text": "높이가 √3배로 부푼다. 일지는 틀린 채로 걸려 있지."
            }
          ],
          "hotspots": [
            {
              "id": "tape12",
              "x": 30,
              "y": 72,
              "label": "12m 줄자",
              "icon": "◷",
              "lines": [
                {
                  "who": "narr",
                  "text": "줄자가 12미터에서 끊겨 있다. 첨탑 밑동까지의 거리."
                },
                {
                  "who": "hangyeol",
                  "text": "거리 12미터. 이번엔 이 수로 시작해."
                }
              ],
              "found": "12m 줄자 — 첨탑까지의 거리 12m."
            },
            {
              "id": "angle45",
              "x": 48,
              "y": 46,
              "label": "45° 표시",
              "icon": "◠",
              "lines": [
                {
                  "who": "narr",
                  "text": "각도기 눈금이 45도에 걸려 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "별그늘 마당의 별빛이 45도에 멈춘 각이야. 눈금만 다시 읽으면 돼."
                },
                {
                  "who": "hangyeol",
                  "text": "45도면 tan가 1. 높이와 거리가 같아."
                }
              ],
              "found": "45° 표시 — 높이 = 거리 × tan 45°. 거리와 높이가 같아진다."
            },
            {
              "id": "angle30",
              "x": 66,
              "y": 52,
              "label": "30° 표시",
              "icon": "◠",
              "lines": [
                {
                  "who": "narr",
                  "text": "각도기를 30도로 내린 자리에 눈금이 남아 있다."
                },
                {
                  "who": "soyul",
                  "text": "12 × tan 30°… 12/√3이네."
                },
                {
                  "who": "hangyeol",
                  "text": "분모에 근호를 두지 마. 유리화해서 적어."
                }
              ],
              "found": "30° 표시 — 높이 = 12 × tan 30°. 분모의 근호를 지운다."
            },
            {
              "id": "tripod",
              "x": 76,
              "y": 66,
              "label": "삼각대 각도기",
              "icon": "◍",
              "lines": [
                {
                  "who": "narr",
                  "text": "삼각대 위의 각도기. 수직추가 흔들리지 않게 멈춰 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "각을 세우는 데 이만한 게 없어."
                }
              ],
              "found": "삼각대 각도기 — 올려본 각을 잰다."
            },
            {
              "id": "chalk",
              "x": 16,
              "y": 50,
              "label": "분필 계산",
              "icon": "✎",
              "lines": [
                {
                  "who": "narr",
                  "text": "바닥에 「12 × 1」과 「12 ÷ √3」이 나란히 적혀 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "45도와 30도. 같은 12라도 높이가 달라."
                }
              ],
              "found": "분필 계산 — 12 × tan 45°와 12 × tan 30°. 같은 12라도 높이가 달라."
            }
          ],
          "gate": {
            "clues": [
              "tape12",
              "angle45",
              "angle30"
            ],
            "nudge": [
              {
                "who": "soyul",
                "text": "12m 줄자, 45° 표시, 30° 표시. 셋부터 보자."
              },
              {
                "who": "narr",
                "text": "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          "puzzle": {
            "type": "gadget",
            "title": "변형 관측",
            "sub": "THE VARIED OBSERVATION",
            "icon": "◭",
            "lead": "거리 12m에서 올려본 각을 바꿔 봅니다. 각도기는 5° 눈금입니다. tan 값을 잘못 쓰면 높이가 √3배로 부풀어 일지가 틀립니다.",
            "steps": [
              {
                "type": "plumb",
                "prompt": "각도기를 45°에 맞추고, 거리 12m에서의 높이를 구하세요.",
                "targetAngle": 45,
                "question": "거리 12m에서 올려본 각이 45°일 때, 높이는?",
                "answer": 12,
                "answerText": "12m",
                "diagram": {
                  "base": "12m",
                  "height": "?",
                  "angle": "45°"
                },
                "traps": [
                  {
                    "v": 20.784609690826528,
                    "who": "veil",
                    "text": "tan 45° = 1이다. √3을 곱하지 마."
                  }
                ],
                "wrong": {
                  "who": "veil",
                  "text": "45도는 높이와 거리가 같아지는 각이다. tan 45°를 확인해."
                }
              },
              {
                "type": "length",
                "formula": "거리 12m · 올려본 각 30°",
                "prompt": "거리 12m에서 올려본 각이 30°일 때, 높이는?",
                "label": "높이",
                "answer": 6.928203230275509,
                "answerText": "4√3m",
                "diagram": {
                  "base": "12m",
                  "height": "?",
                  "angle": "30°"
                },
                "traps": [
                  {
                    "v": 12,
                    "who": "veil",
                    "text": "30°에서는 tan 30° = 1/√3이다. 12를 그대로 쓰지 마."
                  }
                ],
                "wrong": {
                  "who": "veil",
                  "text": "12 × tan 30°. 분모의 근호를 지워 봐라."
                }
              }
            ],
            "wrong": {
              "who": "veil",
              "text": "높이 = 거리 × tan(올려본 각). 각에 맞는 tan를 써."
            },
            "solveLines": [
              {
                "who": "veil",
                "text": "12미터, 그리고 4√3미터."
              },
              {
                "who": "soyul",
                "text": "같은 거리인데 각이 낮아지니까 높이가 줄어요."
              },
              {
                "who": "veil",
                "text": "당연하다. 각이 낮을수록 같은 거리에서 높이가 낮아진다."
              },
              {
                "who": "narr",
                "text": "(각도기가 두 번 돌아간다. 45, 그리고 30.)"
              },
              {
                "who": "narr",
                "text": "(삼각대를 접고 관측 일지 앞으로 돌아간다.)"
              }
            ],
            "explanation": "\n              <h4>거리와 각으로 높이 구하기</h4>\n              <p>거리와 올려본 각을 알면 높이 = 거리 × tan(각)입니다.</p>\n              <ul>\n                <li>12 × tan 45° = 12 × 1 = 12m</li>\n                <li>12 × tan 30° = 12 × 1/√3 = 12/√3 = 4√3m</li>\n              </ul>\n              <p>12/√3의 분모를 유리화하면 12√3/3 = 4√3입니다. 12√3과 헷갈리지 마세요.</p>\n              <p class=\"answer-line\">정답 — 12m · 4√3m</p>"
          },
          "hints": [
            "12m 줄자와 각도기 눈금을 보세요. 각이 낮아지면 높이가 어떻게 되는지 확인해 보세요.",
            "높이 = 거리 × tan(각). 45°는 tan가 1, 30°는 1/√3이에요.",
            "12 × 1/√3의 분모를 유리화해 보세요. 분모와 분자에 √3을 곱하면 돼요."
          ],
          "next": "s2r5"
        },
        {
          "id": "s2r5",
          "no": "05",
          "name": "관측 일지",
          "nameEn": "THE OBSERVATION LOG",
          "topic": "20과 19 · 별빛의 높이",
          "clock": "속봉인 ⑤",
          "bg": "./assets/img/room-blueprint.jpg",
          "enter": [
            {
              "who": "narr",
              "text": "(관측 일지. 높이 칸에 20m가 적혀 있고, 그 아래 여백이 비어 있다.)"
            },
            {
              "who": "narr",
              "text": "(여백 옆에 별하의 연필과 붉은 룬 펜이 놓여 있다.)"
            },
            {
              "who": "veil",
              "text": "내 화살표 넷이 다 틀렸다. 이제 맨 위 한 줄만 남았다."
            },
            {
              "who": "hangyeol",
              "text": "「닿지 않으면 못 잰다」…"
            },
            {
              "who": "veil",
              "text": "잰다는 건 손으로 만지는 일일까?"
            },
            {
              "who": "hangyeol",
              "text": "…아니에요. 별에 닿지 않고 쟀어요."
            },
            {
              "who": "veil",
              "text": "그래. 잴 수 있는 건 비를 옮길 수 있는 것이다. 손으로 만지는 게 아니다."
            },
            {
              "who": "veil",
              "text": "…그 한 줄은 내 것만이 아니었다. 나도 12년 전엔 그렇게 생각했다."
            },
            {
              "who": "soyul",
              "text": "선배도요?"
            },
            {
              "who": "veil",
              "text": "닿지 않으면 잰 게 아니라고. 그래서 일지를 덮었지."
            },
            {
              "who": "harin",
              "text": "높이 칸… 내 눈에는 19로 보여."
            },
            {
              "who": "hangyeol",
              "text": "그건 눈어림이야. 계산으로 확인하자."
            },
            {
              "who": "harin",
              "text": "하나는 틀린 거지?"
            },
            {
              "who": "hangyeol",
              "text": "아니. 계산과 눈은 다른 도구야. 둘 다 쓸모가 있어."
            },
            {
              "who": "narr",
              "text": "(다음 교시 종이 가까워진다. 돔 틈의 별빛이 떨린다.)"
            },
            {
              "who": "harin",
              "text": "여백을 못 채우면요?"
            },
            {
              "who": "veil",
              "text": "취소선만 그은 채로 이 줄은 관측대에 걸려 있지."
            }
          ],
          "hotspots": [
            {
              "id": "blankHeight",
              "x": 46,
              "y": 40,
              "label": "일지의 여백",
              "icon": "▢",
              "lines": [
                {
                  "who": "narr",
                  "text": "높이 칸에 20m가 적혀 있다. 그 아래가 비어 있다."
                },
                {
                  "who": "veil",
                  "text": "여기에 새 줄이 들어간다. 새겨진 줄에 이름이 있는 사람 손으로."
                }
              ],
              "found": "일지의 여백 — 높이 20m 아래, 아직 비어 있는 자리."
            },
            {
              "id": "pencil19",
              "x": 68,
              "y": 54,
              "label": "별하의 연필 19",
              "icon": "✎",
              "lines": [
                {
                  "who": "narr",
                  "text": "높이 칸 옆에 연필로 19. 별하의 글씨다."
                },
                {
                  "who": "harin",
                  "text": "눈으로 잰 값이야. 틀렸겠지."
                },
                {
                  "who": "hangyeol",
                  "text": "틀린 게 아니야. 다른 도구의 값이야."
                }
              ],
              "found": "별하의 연필 19 — 눈으로 잰 값. 다른 도구의 값."
            },
            {
              "id": "redPen",
              "x": 30,
              "y": 66,
              "label": "붉은 룬 펜",
              "icon": "✎",
              "lines": [
                {
                  "who": "narr",
                  "text": "붉은 룬 펜이 일지 위에 놓여 있다. 베일이 들고 있지 않다."
                },
                {
                  "who": "veil",
                  "text": "줄을 쓰는 건 그 사람 손이다. 대신 쓰면 힘이 없다."
                }
              ],
              "found": "붉은 룬 펜 — 줄을 쓰는 것은 그 사람 손."
            },
            {
              "id": "towerDrawing",
              "x": 58,
              "y": 30,
              "label": "별빛 첨탑 도면",
              "icon": "▤",
              "lines": [
                {
                  "who": "narr",
                  "text": "첨탑 도면. 밑변 20미터, 올려본 각 45도가 적혀 있다."
                },
                {
                  "who": "hangyeol",
                  "text": "거리에 tan 45°를 곱해. tan 45°는 1이야."
                }
              ],
              "found": "첨탑 도면 — 거리 20m, 올려본 각 45°."
            },
            {
              "id": "clock",
              "x": 82,
              "y": 20,
              "label": "관측 시계",
              "icon": "◷",
              "lines": [
                {
                  "who": "narr",
                  "text": "관측 시계가 다음 교시 종을 향한다."
                },
                {
                  "who": "veil",
                  "text": "넘기기 전에 써야 한다."
                }
              ],
              "found": "관측 시계 — 다음 교시 종이 가까워진다."
            }
          ],
          "gate": {
            "clues": [
              "blankHeight",
              "pencil19",
              "redPen"
            ],
            "nudge": [
              {
                "who": "veil",
                "text": "일지의 여백, 별하의 연필 19, 붉은 룬 펜. 셋부터 봐라."
              },
              {
                "who": "narr",
                "text": "(아직 살펴보지 않은 곳이 있다.)"
              }
            ]
          },
          "puzzle": {
            "type": "gadget",
            "title": "일지의 높이",
            "sub": "THE HEIGHT",
            "icon": "▤",
            "lead": "별빛 첨탑의 높이를 다시 검산하고, 일지에 무엇을 남길지 정합니다. 거리 20m, 올려본 각 45°. 여백이 비면 이 줄은 관측대에 걸립니다.",
            "steps": [
              {
                "type": "length",
                "formula": "거리 20m · 올려본 각 45°",
                "prompt": "20m 떨어진 곳에서 첨탑 꼭대기를 올려본 각이 45°일 때, 첨탑의 높이는?",
                "label": "첨탑의 높이",
                "answer": 20,
                "answerText": "20m",
                "diagram": {
                  "base": "20m",
                  "height": "?",
                  "angle": "45°"
                },
                "traps": [
                  {
                    "v": 34.64101615137754,
                    "who": "veil",
                    "text": "tan 45° = 1이다. 높이와 거리가 같아지는 각이지."
                  }
                ],
                "wrong": {
                  "who": "veil",
                  "text": "높이 = 거리 × tan(올려본 각). tan 45°가 얼마인지 봐."
                }
              },
              {
                "type": "choice",
                "formula": "계산 20m · 별하의 눈 19m",
                "prompt": "일지의 높이 칸과 여백에 무엇을 남기나?",
                "options": [
                  {
                    "text": "20m와 19m를 물결표로 이어 적는다",
                    "ok": true
                  },
                  {
                    "text": "계산값 20m만 적는다",
                    "who": "harin",
                    "feedback": "내 눈으로 잰 19도 남겨 줘. 틀린 값이 아니라 다른 도구의 값이야."
                  },
                  {
                    "text": "눈어림값 19m만 적는다",
                    "who": "hangyeol",
                    "feedback": "계산값이 있어. 각 하나와 거리 하나로 나온 값을 빼면 안 돼."
                  },
                  {
                    "text": "여백을 비워 둔다",
                    "who": "veil",
                    "feedback": "여백이 비면 고친 줄이 없다. 오늘은 채워라."
                  }
                ]
              }
            ],
            "wrong": {
              "who": "veil",
              "text": "거리와 각만 있으면 높이가 나온다. tan 45°를 써."
            },
            "solveLines": [
              {
                "who": "veil",
                "text": "20미터. 첨탑에 닿지 않고 나온 값이다."
              },
              {
                "who": "harin",
                "text": "내 눈은 19야. 1미터 작아."
              },
              {
                "who": "hangyeol",
                "text": "틀린 게 아니야. 계산과 눈은 다른 도구야. 둘 다 적자."
              },
              {
                "who": "narr",
                "text": "(다온이 20 옆에 물결표를 긋는다. 별하가 연필의 19를 그 옆에 나란히 놓는다.)"
              },
              {
                "who": "narr",
                "text": "(별하가 붉은 룬 펜을 들어 베일에게 건넨다.)"
              },
              {
                "who": "harin",
                "text": "새겨진 줄에 선배 이름이 있죠? 선배가 쓰세요."
              },
              {
                "who": "veil",
                "text": "…그래. 줄을 쓰는 건 그 사람 손이다."
              },
              {
                "who": "narr",
                "text": "(베일이 여백에 붉은 룬 펜으로 첫 줄을 쓰고, 둘째 줄을 이어 쓴다.)"
              },
              {
                "who": "veil",
                "text": "닿지 않아도 잰다. 각 하나와 거리 하나면 된다."
              },
              {
                "who": "soyul",
                "text": "…선배."
              },
              {
                "who": "veil",
                "text": "12년 만에 쓴다. 별에 오르지 않고, 잰 값으로 닿는 법을."
              },
              {
                "who": "narr",
                "text": "(돔이 활짝 열리고 얼어붙은 별빛이 모두 녹는다. 관측의 눈금이 60도를 가리킨다.)"
              },
              {
                "who": "hangyeol",
                "text": "…잠깐. 저 별빛, 첨탑이 아니라 돔 너머 다른 것을 겨눴어."
              },
              {
                "who": "hangyeol",
                "text": "12년 전 이 관측대가 마지막으로 겨눈 각이 60도야."
              },
              {
                "who": "veil",
                "text": "…거기까지 읽었나."
              },
              {
                "who": "soyul",
                "text": "60도면 뭐가 보이는데요?"
              },
              {
                "who": "veil",
                "text": "대종의 바늘이 잘린 면의 각이다. 그 면을 재던 관측의가 그날 멈춘 자리다."
              },
              {
                "who": "veil",
                "text": "…그 각은 아직 내가 말할 때가 아니다."
              },
              {
                "who": "narr",
                "text": "(관측의 눈금에서 둥근 놋쇠 테 하나가 떨어진다. 테에 작은 6이 새겨져 있다.)"
              },
              {
                "who": "veil",
                "text": "다음 문은 시칸 22, 원주각의 시계탑이다. 저 둥근 테가 거기서 맞물린다."
              },
              {
                "who": "narr",
                "text": "(얼어붙었던 별빛이 마저 녹으며, 대종의 스물한 번째 톱니가 제자리에 딸깍 들어간다.)"
              }
            ],
            "explanation": "\n              <h4>닿지 않아도 잰다</h4>\n              <p>거리 20m와 올려본 각 45°만으로 첨탑의 높이를 구합니다.</p>\n              <p>높이 = 거리 × tan 45° = 20 × 1 = 20m</p>\n              <p>첨탑에 닿지 않았지만 높이는 나왔습니다. 각 하나와 거리 하나면 됩니다.\n              별하의 눈어림값 19m는 틀린 값이 아니라 다른 도구의 값입니다.\n              그래서 일지에는 20m와 19m를 물결표로 이어 적습니다. 계산과 눈은 서로를 검산합니다.</p>\n              <p class=\"answer-line\">정답 — 20m · 20m와 19m를 함께</p>"
          },
          "hints": [
            "거리와 올려본 각이 일지에 적혀 있어요. 높이는 거리에 tan 45°를 곱해서 나와요.",
            "tan 45°는 1이에요. 20에 1을 곱하면 그대로 20이에요.",
            "별하의 19를 지우지 마세요. 계산값과 눈어림값은 서로를 검산하는 다른 도구예요."
          ],
          "next": null
        }
      ],
      "ending": {
        "id": "true",
        "label": "TRUE ENDING · 진엔딩",
        "title": "닿지 않아도 잰다",
        "bg": "./assets/img/ending-true-1.jpg",
        "cuts": [
          {
            "bg": "./assets/img/ending-true-1.jpg",
            "caption": "20m와 19m. 두 값은 하나로 합치지 않는다."
          },
          {
            "bg": "./assets/img/ending-true-2.jpg",
            "caption": "베일이 12년 만에 자기 줄을 고친다 — 닿지 않아도 잰다."
          },
          {
            "bg": "./assets/img/ending-true-3.jpg",
            "caption": "스물한 번째 톱니가 제자리에 든다. 돔 위로 별빛이 쏟아진다."
          }
        ],
        "letterTitle": "관측 일지에 남은 마지막 각인",
        "letter": [
          "닿지 않아도 잰다.",
          "각 하나와 거리 하나면 된다.",
          "",
          "— 별빛 관측대 관측 일지 (붉은 룬 펜) · 새긴 사람 베일"
        ],
        "noteKicker": "속봉인 너머 · 별빛 관측대 이면",
        "note": "겉봉인 다섯 고리만 풀었을 때는 돔이 반쯤 열린 채 멈춰 있었고, 별빛의 높이 칸 아래 여백은 비어 있었다. 속봉인 다섯 겹은 초대 교장이 심어 둔 함정 각인이었고, 그 위에 12년 전 베일이 걸렸던 오답이 얼어붙어 있었다. 첫째 겹은 sin과 cos을 바꾼 계산이었다. 빗변 13, 높이 5, 밑변 12인 삼각형에서 sin A = 5/13, cos A = 12/13, tan A = 5/12다. 둘째 겹은 tan의 위아래였다. tan A = 5/12이고, 여각 B에서는 높이와 밑변이 바뀌어 tan B = 12/5다. 셋째 겹은 특수각이었다. 30·60·90 삼각형의 비는 1 : √3 : 2이므로 cos 30° = sin 60° = √3/2, tan 60° = √3이고, 1은 tan 45°다. 넷째 겹은 거리와 각이었다. 12 × tan 45° = 12, 12 × tan 30° = 12/√3 = 4√3이다. 12√3이 아니다. 마지막 겹은 높이 칸을 비워 둔 한 줄이었다. 「닿지 않으면 못 잰다」가 틀렸고, 「닿지 않아도 잰다. 각 하나와 거리 하나면 된다」가 고친 줄이다. 거리 20m, 올려본 각 45°에서 높이는 20 × tan 45° = 20m다. 별하의 눈어림값 19m는 틀린 값이 아니라 다른 도구의 값이므로 20m와 19m를 물결표로 이어 적는다. 베일의 옛 계산까지 간파해 고치자 돔이 활짝 열리고 스물한 번째 톱니가 제자리에 들었다. 관측의 눈금은 마지막으로 60도를 가리켰고, 그 각은 12년 전 대종의 바늘이 잘린 면의 각과 같았다. 베일은 '아직 말할 때가 아니다'라며 말을 아꼈다.",
        "outro": "관측대의 얼음이 모두 녹고 돔이 활짝 열리자, 별빛이 스물한 번째 톱니 위로 쏟아졌다. 대종의 톱니는 스물세 개 중 스물한 개가 제자리를 찾았다. 마루 교수는 심층 다섯 번째 실습 완료를 선언했고, 묵 할아버지는 관측의를 닦으며 웃었다. 베일은 12년 만에 자기 줄을 고쳐 썼다 — '닿지 않아도 잰다. 각 하나와 거리 하나면 된다.' 그리고 '바늘의 잘린 면, 그 각은 60도였다. 무엇이 그렇게 자른 것인지는 대종 앞에서 말하지'라고 말하며 계단을 올랐다. 관측의 눈금에서 떨어진 둥근 놋쇠 테에는 작은 6이 새겨져 있었다. 계단 위로 '다음 문 — 시칸 22 「원주각의 시계탑」'이 빛났다."
      },
      "recap": [
        {
          "title": "sin·cos 바꿈",
          "body": "sin은 높이/빗변, cos은 밑변/빗변. 이름을 바꾸면 값이 달라진다."
        },
        {
          "title": "tan 뒤집기",
          "body": "tan는 높이/밑변. 뒤집으면 1/tan가 되어 다른 비가 된다."
        },
        {
          "title": "특수각",
          "body": "cos 30° = sin 60° = √3/2, tan 60° = √3, tan 45° = 1."
        },
        {
          "title": "거리와 각",
          "body": "높이 = 거리 × tan(올려본 각). 12 × tan 45° = 12, 12 × tan 30° = 4√3."
        },
        {
          "title": "닿지 않는 높이",
          "body": "닿지 않아도 잰다. 각 하나와 거리 하나면 높이가 나온다."
        },
        {
          "title": "고친 줄",
          "body": "닿지 않아도 잰다. 각 하나와 거리 하나면 된다."
        },
        {
          "title": "부러진 바늘",
          "body": "잘린 면의 각은 60도. 부러진 것이 아니라 잘린 것일지도 모른다. 다음 문은 시칸 22 「원주각의 시계탑」."
        }
      ]
    }
  }
};
