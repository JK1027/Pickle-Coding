# 🧰 수학도구 (tools/)

직접 조작하며 실험하는 인터랙티브 수학 도구 모음입니다. 빌드·외부 라이브러리 없이 정적 파일만으로 동작하고, GitHub Pages(`/Pickle-Coding/tools/`)에서 바로 열립니다.

## 구조

```
tools/
├── index.html                 # 허브 — 공통 / 중1 / 중2 / 중3 분류 탭
├── css/tools.css              # 허브 + 모든 도구 페이지 공용 스타일
├── js/
│   ├── registry.js            # 도구 등록부(단일 원본) — 카테고리·카드·개수
│   ├── hub.js                 # 허브 탭 전환 + registry 기반 카드 렌더링
│   └── shell.js               # 도구 페이지 공통 껍데기(breadcrumb·같은 분류의 다른 도구)
├── assets/                    # favicon.svg · cover.svg
├── common/                    # 공통 도구 8종 — 허브에서 '학습·실험 도구' / '수업 진행 도구'로 나뉜다
│   ├── graph-lab/             # [학습·실험] 함수 그래프 실험기
│   ├── number-line/           # [학습·실험] 수직선 실험기
│   ├── base-lab/              # [학습·실험] 진법 변환 실험기
│   ├── unit-lab/              # [학습·실험] 단위 변환 실험기
│   ├── timer-lab/             # [수업 진행] 수업 타이머 · 스톱워치
│   ├── picker-lab/            # [수업 진행] 발표자 · 모둠 뽑기
│   ├── scoreboard-lab/        # [수업 진행] 모둠 점수판 · OX 퀴즈판
│   └── ladder-lab/            # [수업 진행] 사다리타기
├── g1/                        # 중1 도구 8종 — 1~8단원 순서
│   ├── sieve-lab/             # 1단원 · 에라토스테네스의 체 · 소인수분해 · 최대공약수·최소공배수
│   ├── integer-lab/           # 2단원 · 정수와 유리수 수직선 연산기
│   ├── balance-lab/           # 3단원 · 일차방정식 저울
│   ├── coord-lab/             # 4단원 · 좌표평면 · 정비례 · 반비례 수업판
│   ├── angle-lab/             # 5단원 · 각도 탐험대
│   ├── polygon-lab/           # 6단원 · 다각형 · 부채꼴 탐험기
│   ├── solid-lab/             # 7단원 · 입체도형 · 회전체 · 겉넓이/부피 실험기
│   └── stats-lab/             # 8단원 · 자료의 정리 · 도수분포 · 히스토그램 생성기
├── g2/                        # 중2 도구 8종 — 1~8단원 순서
│   ├── decimal-lab/           # 1단원 · 유리수와 순환소수 실험기
│   ├── exponent-lab/          # 2단원 · 지수법칙 · 식의 계산 실험기
│   ├── ineq-lab/              # 3단원 · 일차부등식 저울 · 수직선 실험기
│   ├── system-lab/            # 4단원 · 연립방정식 교점 실험기
│   ├── linear-lab/            # 5단원 · 일차함수 기울기·절편 실험기
│   ├── triangle-quad-lab/     # 6단원 · 삼각형 · 사각형의 성질 실험기
│   ├── similarity-lab/        # 7단원 · 닮음 · 합동 탐험실
│   └── prob-lab/              # 8단원 · 경우의 수 · 확률 실험기
└── g3/                        # 중3 도구 8종 — 1~7단원 순서 + 피타고라스 정리
    ├── sqrt-lab/              # 1단원 · 제곱근 · 실수 수직선 실험기
    ├── factor-lab/            # 2단원 · 다항식의 곱셈 · 인수분해 대수 타일 실험기
    ├── quadeq-lab/            # 3단원 · 이차방정식 판별식 · 근의 공식 실험기
    ├── parabola-lab/          # 4단원 · 이차함수 포물선 실험기
    ├── trig-lab/              # 5단원 · 삼각비 단위원 실험기
    ├── pythagoras-lab/        # 피타고라스 정리 실험기
    ├── circle-lab/            # 6단원 · 원의 성질 · 원주각 실험기
    └── stat3-lab/             # 7단원 · 대푯값 · 산포도 · 산점도 실험기
```

각 도구 폴더는 `index.html` + `app.js` 두 파일입니다. 도구 페이지는 `../../css/tools.css`, `../../js/registry.js`, `../../js/shell.js`를 상대 경로로 불러옵니다.

## 새 도구 추가하기

1. `tools/<분류>/<slug>/` 폴더를 만들고 `index.html`과 `app.js`를 작성합니다.
   - 분류 폴더는 `common`, `g1`, `g2`, `g3` 중 하나입니다.
   - `index.html`은 기존 도구 페이지를 본떠 만듭니다. `<body data-tool="<id>">`, `../../css/tools.css`, `../../js/registry.js` → `shell.js` → `app.js` 순서를 지키면 breadcrumb과 "같은 분류의 다른 도구"가 자동으로 채워집니다.
2. `tools/js/registry.js`의 `tools` 배열에 항목 하나를 추가합니다.

```js
{
  id: "new-tool",            // body[data-tool]과 같은 값 (고유)
  cat: "g1",                 // "common" | "g1" | "g2" | "g3"
  group: "lesson",           // (공통만) "lab"=학습·실험 도구 | "lesson"=수업 진행 도구
  unit: "2단원",             // (중1만) 단원 표시 — 카드 칩이 '중1 · 2단원'이 된다
  icon: "🧪",                // 카드 아이콘 (이모지)
  kicker: "중1 · 2단원 · 단원명", // 카드 상단 작은 글씨
  title: "새 도구 이름",
  desc: "허브 카드에 보여 줄 두세 문장 설명.",
  tags: ["태그1", "태그2"],   // 카드 태그 (선택)
  path: "./g1/new-tool/"     // tools/ 기준 상대 경로
}
```

허브 카드, 분류별 개수 표시, 도구 페이지의 관련 도구 목록이 모두 `registry.js`를 읽어 자동으로 갱신됩니다. 별도 목록을 다른 곳에 적을 필요가 없습니다.

## 디자인·접근성 규칙

- 팔레트는 기존 `수학의 모험` 사이트와 같습니다(`tools.css`의 CSS 변수). 분류별 강조색: 공통 `#0e9f8e` · 중1 `#2f9e6a` · 중2 `#2f7fe0` · 중3 `#7a5cf0`.
- 모든 조작은 슬라이더·버튼·입력 칸 같은 표준 폼 요소로도 할 수 있게 만들고(키보드·보조기기), 캔버스/SVG 끌기는 덧붙이는 방식으로 구현합니다.
- 캔버스는 `ResizeObserver`로 컨테이너 폭에 맞춰 다시 그리고, `devicePixelRatio`를 반영해 선명하게 그립니다.
- 390px 모바일 폭에서 가로 스크롤이 생기지 않게 합니다. 표는 `.table-wrap`(`overflow-x:auto`) 안에 넣습니다.
- 외부 요청은 Google Fonts(Jua·Noto Sans KR)뿐이며, 인터넷이 없어도 시스템 글꼴로 동작합니다.
