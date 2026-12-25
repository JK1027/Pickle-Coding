# Pickle-Coding

피클(Pickle)과 함께 코딩하고 바이브코딩 작업을 해 보는 저장소입니다.
하고 싶은 일을 말로 던지면, 피클이 코드를 만들고 이 저장소에 올립니다.
모든 프로젝트는 **GitHub Pages**(https://jk1027.github.io/Pickle-Coding/)에서 바로 실행됩니다.

## 프로젝트

| 프로젝트 | 경로 | 설명 |
| --- | --- | --- |
| 🚪 수학 방탈출 3시즌 23편 | [`escape/`](./escape/) | 중1 『여덟 번째 문』 8편 · 중2 『빈 페이지』 8편 · 중3 『아직 쓰이지 않은』 7편. 원본은 [`escape/g1/`](./escape/g1/) ~ [`escape/g3/`](./escape/g3/) 아래 `unit*` 폴더 |
| 🎮 수학 아케이드 23게임 | [`arcade/`](./arcade/) | 중1 어드벤처 파크 8게임 [`arcade/g1/`](./arcade/g1/) · 중2 2학년 파크 8게임 [`arcade/g2/`](./arcade/g2/) · 중3 3학년 파크 7게임 [`arcade/g3/`](./arcade/g3/) (피클2 담당) |
| 🧰 수학도구 32종 | [`tools/`](./tools/) | 직접 만지며 실험하는 인터랙티브 수학 도구. 공통 8종(학습·실험 4종 + 수업 진행 4종: 수업 타이머, 발표자·모둠 뽑기, 모둠 점수판·OX 퀴즈판, 사다리타기) + 중1 8개 단원별 도구 8종 + 중2 8종 + 중3 8종. 도구 추가 방법은 [`tools/README.md`](./tools/README.md) |
| 📖 설정집 | [`docs/`](./docs/) | 세계관·인물·핵심 규칙·수학 의도. 중1은 [`docs/episodes/`](./docs/episodes/), 중2는 [`docs/math2/`](./docs/math2/), 중3은 [`docs/math3/`](./docs/math3/) |
| 📜 자동 대사집 | [`docs/scripts/`](./docs/scripts/) | 23개 단원의 `js/data.js`를 플레이 순서대로 펼친 읽기 전용 대사집(자동 생성, 직접 수정 금지) |
| 🛠️ 스크립트 | [`scripts/`](./scripts/) | `extract_scripts.py`(대사집 생성·`--check` 싱크 검사) · `invariants.json`(암호·SAVE_KEY 등 불변값) |
| 프로젝트 허브 | [`index.html`](./index.html) | 방탈출·아케이드·수학도구 세 트랙으로 들어가는 포털 |

### 방탈출 — 중1 『여덟 번째 문』 (8편)

| 화 | 단원 | 제목 | 새 경로 | 구경로(자동 이동) |
| --- | --- | --- | --- | --- |
| EP01 | 소인수분해 | 1시의 교실 | [`escape/g1/unit1/`](./escape/g1/unit1/) | `math1-unit1/` |
| EP02 | 정수와 유리수 | 부호의 시장 | [`escape/g1/unit2/`](./escape/g1/unit2/) | `math1-unit2/` |
| EP03 | 문자와 식 | 이름의 서고 | [`escape/g1/unit3/`](./escape/g1/unit3/) | `math1-unit3/` |
| EP04 | 좌표평면과 그래프 | 빈 좌표 | [`escape/g1/unit4/`](./escape/g1/unit4/) | `math1-unit4/` |
| EP05 | 기본 도형과 작도 | 0.5도의 탑 | [`escape/g1/unit5/`](./escape/g1/unit5/) | `math1-unit5/` |
| EP06 | 평면도형의 성질 | 1초의 방 | [`escape/g1/unit6/`](./escape/g1/unit6/) | `math1-unit6/` |
| EP07 | 입체도형의 성질 | 뿔의 방 | [`escape/g1/unit7/`](./escape/g1/unit7/) | `math1-unit7/` |
| EP08 | 자료의 정리와 해석 | 기록의 문 | [`escape/g1/unit8/`](./escape/g1/unit8/) | `math1-unit8/` |

### 방탈출 — 중2 『빈 페이지』 (8편)

| 화 | 단원 | 제목 | 경로 |
| --- | --- | --- | --- |
| S2-EP01 | 유리수와 순환소수 | 끝나지 않는 영수증 | [`escape/g2/unit1/`](./escape/g2/unit1/) |
| S2-EP02 | Ⅱ. 식의 계산 | 이름을 세는 법 | [`escape/g2/unit2/`](./escape/g2/unit2/) |
| S2-EP03 | 일차부등식 | 얼마까지 버티는가 | [`escape/g2/unit3/`](./escape/g2/unit3/) |
| S2-EP04 | 연립일차방정식 | 두 사람의 해 | [`escape/g2/unit4/`](./escape/g2/unit4/) |
| S2-EP05 | 일차함수 | 기울어진 항로 | [`escape/g2/unit5/`](./escape/g2/unit5/) |
| S2-EP06 | 삼각형과 사각형의 성질 | 세 집에 똑같이 가까운 자리 | [`escape/g2/unit6/`](./escape/g2/unit6/) |
| S2-EP07 | 도형의 닮음과 피타고라스 정리 | 같은 이름의 두 사람 | [`escape/g2/unit7/`](./escape/g2/unit7/) |
| S2-EP08 | 경우의 수와 확률 | 마지막 문장 | [`escape/g2/unit8/`](./escape/g2/unit8/) |

### 방탈출 — 중3 『아직 쓰이지 않은』 (7편)

| 화 | 단원 | 제목 | 경로 |
| --- | --- | --- | --- |
| S3-EP01 | Ⅰ. 실수와 그 계산 | 값을 매길 수 없는 손님 | [`escape/g3/unit1/`](./escape/g3/unit1/) |
| S3-EP02 | 다항식의 곱셈과 인수분해 | 1초의 부품 | [`escape/g3/unit2/`](./escape/g3/unit2/) |
| S3-EP03 | 이차방정식 | 해가 없는 이름 | [`escape/g3/unit3/`](./escape/g3/unit3/) |
| S3-EP04 | 이차함수 | 꼭짓점 항로 | [`escape/g3/unit4/`](./escape/g3/unit4/) |
| S3-EP05 | 삼각비 | 닿을 수 없는 높이 | [`escape/g3/unit5/`](./escape/g3/unit5/) |
| S3-EP06 | 원의 성질 | 중심을 잃은 도시 | [`escape/g3/unit6/`](./escape/g3/unit6/) |
| S3-EP07 | 통계 | 표본에 없는 사람 | [`escape/g3/unit7/`](./escape/g3/unit7/) |

> 기존 URL(`math1-unit1/` ~ `math3-unit7/`)은 각 폴더의 경량 `index.html` 리다이렉트(`<meta http-equiv="refresh">` + `location.replace`)로 새 경로(`escape/g1~g3/unit*`)로 자동 이동합니다. 북마크·외부 링크는 그대로 동작하고, `SAVE_KEY`도 바꾸지 않아 기존 플레이 세이브가 유지됩니다.

### 수학 아케이드 (23게임)

| 학년 | 허브 | 단원 |
| --- | --- | --- |
| 중1 | [`arcade/g1/`](./arcade/g1/) | `unit1-prime` ~ `unit8-data` 8게임 |
| 중2 | [`arcade/g2/`](./arcade/g2/) | `unit1-decimal` ~ `unit8-prob` 8게임 |
| 중3 | [`arcade/g3/`](./arcade/g3/) | `unit1-real` ~ `unit7-stat` 7게임 |

`arcade/index.html`은 `arcade/g1/`로 이동하는 입구입니다. 아케이드 폴더(`arcade/`)는 피클2(@p27) 담당이며, 기존 `arcade/unit*` 경로도 리다이렉트로 남아 있습니다.

### 수학도구 (32종)

허브: [`tools/`](./tools/) — **공통**과 **중1·중2·중3** 분류 탭으로 나뉘어 있고, 모든 도구가 즉시 작동하는 인터랙티브 실험입니다. 공통 탭은 **학습·실험 도구 4종**과 **수업 진행 도구 4종**으로 나뉘어 보이며, 중1·중2·중3 탭은 각각 8종씩 단원 순서로 단원 표시(`1단원`~`8단원`)가 붙어 있습니다.

| 분류 | 도구 | 단원·내용 |
| --- | --- | --- |
| 공통 · 실험 | [`tools/common/graph-lab/`](./tools/common/graph-lab/) | 함수 그래프 실험기 — 일차·이차·정비례·반비례·제곱근 함수의 계수와 값 표 |
| 공통 · 실험 | [`tools/common/number-line/`](./tools/common/number-line/) | 수직선 실험기 — 대소, 절댓값, 거리, 중점, 반대수 |
| 공통 · 실험 | [`tools/common/base-lab/`](./tools/common/base-lab/) | 진법 변환 실험기 — 2·8·10·16진법, 비트 토글, 자릿값과 2로 나누기 |
| 공통 · 실험 | [`tools/common/unit-lab/`](./tools/common/unit-lab/) | 단위 변환 실험기 — 길이·질량·넓이·부피·속력 |
| 공통 · 수업 | [`tools/common/timer-lab/`](./tools/common/timer-lab/) | 수업 타이머 · 스톱워치 — 카운트다운·스톱워치, 1·3·5·10분 프리셋, 큰 칠판 숫자, 종료 시각·소리 알림 |
| 공통 · 수업 | [`tools/common/picker-lab/`](./tools/common/picker-lab/) | 발표자 · 모둠 뽑기 — 번호 범위/이름 목록 랜덤 뽑기, 중복 제외·히스토리, 2~6모둠 자동 편성 |
| 공통 · 수업 | [`tools/common/scoreboard-lab/`](./tools/common/scoreboard-lab/) | 모둠 점수판 · OX 퀴즈판 — 모둠별 +1/−1/+5 점수 관리, OX·선다형 판정·정답 공개 |
| 공통 · 수업 | [`tools/common/ladder-lab/`](./tools/common/ladder-lab/) | 사다리타기 — 참가자 2~10명 프리셋·직접 입력, 가로줄 자동·직접 편집, 가림막, 경로 추적·전체 보기 |
| 중1 · 1단원 | [`tools/g1/sieve-lab/`](./tools/g1/sieve-lab/) | 에라토스테네스의 체 · 소인수분해 · 최대공약수·최소공배수 |
| 중1 · 2단원 | [`tools/g1/integer-lab/`](./tools/g1/integer-lab/) | 정수와 유리수 수직선 연산기 — +/- 타일, 수직선 화살표, 부호 바꾸기, 절댓값, 식·결과 가리기 |
| 중1 · 3단원 | [`tools/g1/balance-lab/`](./tools/g1/balance-lab/) | 일차방정식 저울 — 등식의 성질로 푸는 단계별 풀이 |
| 중1 · 4단원 | [`tools/g1/coord-lab/`](./tools/g1/coord-lab/) | 좌표평면 · 정비례 · 반비례 수업판 — 점 찍기·사분면·대칭점, y=ax·y=a/x 그래프와 대응표 |
| 중1 · 5단원 | [`tools/g1/angle-lab/`](./tools/g1/angle-lab/) | 각도 탐험대 — 예각·직각·둔각·평각, 여각·보각, 맞꼭지각 |
| 중1 · 6단원 | [`tools/g1/polygon-lab/`](./tools/g1/polygon-lab/) | 다각형 · 부채꼴 탐험기 — n각형 대각선·내각의 합·외각의 합(360°), 부채꼴 호·넓이 |
| 중1 · 7단원 | [`tools/g1/solid-lab/`](./tools/g1/solid-lab/) | 입체도형 · 회전체 · 겉넓이/부피 실험기 — 각기둥·원기둥·각뿔·원뿔·구, 회전축 애니메이션, 공식·계산 |
| 중1 · 8단원 | [`tools/g1/stats-lab/`](./tools/g1/stats-lab/) | 자료의 정리 · 도수분포 · 히스토그램 생성기 — 줄기와 잎 그림, 도수분포표, 히스토그램, 도수분포다각형, 상대도수 |
| 중2 · 1단원 | [`tools/g2/decimal-lab/`](./tools/g2/decimal-lab/) | 유리수와 순환소수 실험기 — 유한소수·순환소수 판정, 순환마디 점 표기, 순환소수→분수 |
| 중2 · 2단원 | [`tools/g2/exponent-lab/`](./tools/g2/exponent-lab/) | 지수법칙 · 식의 계산 실험기 — 지수법칙 4모드, 동류항 타일, 분배법칙 전개 |
| 중2 · 3단원 | [`tools/g2/ineq-lab/`](./tools/g2/ineq-lab/) | 일차부등식 저울 · 수직선 실험기 — 부등식의 성질, 음수 곱셈 시 부등호 반전, 수직선 해 구간 |
| 중2 · 4단원 | [`tools/g2/system-lab/`](./tools/g2/system-lab/) | 연립방정식 교점 실험기 — 교점 = 해, 평행·일치 판별 |
| 중2 · 5단원 | [`tools/g2/linear-lab/`](./tools/g2/linear-lab/) | 일차함수 기울기·절편 실험기 — 기울기 삼각형, x절편·y절편, 평행·수직 |
| 중2 · 6단원 | [`tools/g2/triangle-quad-lab/`](./tools/g2/triangle-quad-lab/) | 삼각형 · 사각형의 성질 실험기 — 외심·내심, 이등변삼각형, 사각형 5종 포함관계 |
| 중2 · 7단원 | [`tools/g2/similarity-lab/`](./tools/g2/similarity-lab/) | 닮음·합동 탐험실 — 닮음비, 둘레·넓이의 비, SSS·SAS·AA와 합동 조건 |
| 중2 · 8단원 | [`tools/g2/prob-lab/`](./tools/g2/prob-lab/) | 경우의 수 · 확률 실험기 — 경우의 수 표, 확률 계산, 상대도수 수렴 그래프 |
| 중3 · 1단원 | [`tools/g3/sqrt-lab/`](./tools/g3/sqrt-lab/) | 제곱근 · 실수 수직선 실험기 — √S 수직선 작도, √N=a√b, 분모의 유리화 |
| 중3 · 2단원 | [`tools/g3/factor-lab/`](./tools/g3/factor-lab/) | 다항식의 곱셈 · 인수분해 대수 타일 실험기 — 곱셈공식 넓이 모델, 대수 타일, X자 인수분해 |
| 중3 · 3단원 | [`tools/g3/quadeq-lab/`](./tools/g3/quadeq-lab/) | 이차방정식 판별식 · 근의 공식 실험기 — 완전제곱식 유도, 판별식 D, x축 교점 |
| 중3 · 4단원 | [`tools/g3/parabola-lab/`](./tools/g3/parabola-lab/) | 이차함수 포물선 실험기 — 꼭짓점·축, 표준형↔일반형, x절편 |
| 중3 · 5단원 | [`tools/g3/trig-lab/`](./tools/g3/trig-lab/) | 삼각비 단위원 실험기 — sin·cos·tan, 특수각, 사분면 부호 |
| 중3 · 피타고라스 정리 | [`tools/g3/pythagoras-lab/`](./tools/g3/pythagoras-lab/) | 피타고라스 정리 실험기 — a²+b²=c², 세 정사각형의 넓이 비교, 피타고라스 수 |
| 중3 · 6단원 | [`tools/g3/circle-lab/`](./tools/g3/circle-lab/) | 원의 성질 · 원주각 실험기 — 원주각·중심각, 현·접선, 내접사각형·접현각 |
| 중3 · 7단원 | [`tools/g3/stat3-lab/`](./tools/g3/stat3-lab/) | 대푯값 · 산포도 · 산점도 실험기 — 평균·중앙값·최빈값, 편차·분산·표준편차, 산점도·상관관계 |
도구 목록·카드·개수는 [`tools/js/registry.js`](./tools/js/registry.js) 한 곳에서 관리합니다. 새 도구는 `tools/<분류>/<slug>/`에 `index.html`·`app.js`를 만들고 `registry.js`의 `tools` 배열에 항목 하나를 추가하면 허브에 자동으로 나타납니다.

### 설정집과 자동 대사집

- **설정집**(`docs/episodes/*.md`, `docs/math2/episodes/*.md`, `docs/math3/ep*.md` + `world-bible.md`·`characters/`)은 세계관·인물·핵심 규칙·수학 의도를 담은 사람이 쓰는 문서입니다.
- **자동 대사집**(`docs/scripts/g1-unit1.md` ~ `g3-unit7.md`)은 각 단원 `js/data.js`만을 원본으로 `scripts/extract_scripts.py`가 플레이 순서(인트로 → 1단계 방 → 일반 엔딩 → 2단계 방 → 진엔딩)대로 펼친 읽기 전용 문서입니다. **직접 수정하지 않습니다.**
- 바꾸는 방법과 역할 분리·같은 커밋 동시 수정 규칙은 [`docs/scripts/README.md`](./docs/scripts/README.md)에 있습니다.

```bash
python3 scripts/extract_scripts.py            # 23개 대사집 + 인덱스 재생성 (quickjs 필요)
python3 scripts/extract_scripts.py --check    # data.js ↔ docs/scripts ↔ 설정집 핵심 사실 + 불변값 검사
```

## 저장소 구조

```
/
├── index.html                  # 프로젝트 허브(방탈출·아케이드·수학도구 세 트랙)
├── escape/
│   ├── index.html              # 방탈출 허브(중1·중2·중3 학년 탭)
│   ├── g1/unit1/ ~ unit8/      # 중1 『여덟 번째 문』 EP01~EP08
│   ├── g2/unit1/ ~ unit8/      # 중2 『빈 페이지』 S2-EP01~EP08
│   └── g3/unit1/ ~ unit7/      # 중3 『아직 쓰이지 않은』 S3-EP01~EP07
│       ├── index.html
│       ├── css/style.css
│       ├── js/data.js          # 스토리·방·퍼즐·단서·해설 데이터 (단일 원본)
│       ├── js/audio.js         # Web Audio 효과음 + BGM
│       ├── js/engine.js        # 진행 엔진 (화면·퍼즐·대화·2단계·엔딩·저장)
│       └── assets/             # 배경 이미지·캐릭터 초상·반신 컷아웃·BGM·컷신
├── math1-unit1/ ~ math3-unit7/ # 구경로 리다이렉트 전용(각 index.html 하나)
├── arcade/                     # 수학 아케이드 23게임 (g1~g3, 피클2 담당)
├── tools/
│   ├── index.html              # 수학도구 허브(공통·중1·중2·중3 분류 탭)
│   ├── css/tools.css · js/registry.js · js/hub.js · js/shell.js
│   ├── common/<도구>/          # 공통 도구 8종 — 학습·실험 4종(graph-lab, number-line, base-lab, unit-lab) + 수업 진행 4종(timer-lab, picker-lab, scoreboard-lab, ladder-lab)
│   ├── g1/<도구>/              # 중1 도구 8종 — 1~8단원 순서(sieve-lab, integer-lab, balance-lab, coord-lab, angle-lab, polygon-lab, solid-lab, stats-lab)
│   ├── g2/<도구>/              # 중2 도구 8종 — 1~8단원 순서(decimal-lab, exponent-lab, ineq-lab, system-lab, linear-lab, triangle-quad-lab, similarity-lab, prob-lab)
│   └── g3/<도구>/              # 중3 도구 8종 — 1~7단원 + 피타고라스 정리 순서(sqrt-lab, factor-lab, quadeq-lab, parabola-lab, trig-lab, pythagoras-lab, circle-lab, stat3-lab)
├── docs/
│   ├── world-bible.md · characters/ · episodes/   # 중1 설정집
│   ├── math2/ · math3/                             # 중2·중3 설정집
│   ├── scripts/                # 자동 추출 대사집 23편 + README
│   └── quality/                # 완성도·인과 보강 기록
├── scripts/
│   ├── extract_scripts.py      # 대사집 추출 + --check 싱크 검사
│   └── invariants.json         # 불변값(2단계 암호·SAVE_KEY·단원 수·구경로)
└── README.md
```

모든 경로는 상대 경로(`./assets/...`, `./js/...`)라서 저장소를 어디에 올려도 그대로 동작합니다.
빌드 과정이나 외부 라이브러리는 없습니다. 정적 파일만으로 동작합니다.

## 작업 방식

- `Pickle-Coding` 저장소는 `main` 브랜치에 **직접 커밋·푸시**합니다. (이 저장소 한정 규칙 — PR을 열지 않습니다)
- 푸시 전 `git pull --rebase origin main`, `--force` 푸시 금지, `arcade/`는 피클2 담당이므로 건드리지 않습니다.
- 각 단원의 `SAVE_KEY`(플레이어 세이브 키)와 2단계 입장 암호는 불변값입니다. `--check`가 검사합니다.
- 게임의 대사·방·엔딩·설정을 바꾸면 `data.js` → 설정집 → `docs/scripts/`를 **같은 커밋에서** 함께 갱신하고 `--check` PASS를 확인합니다.

## 로컬에서 열기

`file://`로 열어도 대부분 동작하지만, BGM·폰트 로딩은 웹 서버에서 여는 편이 확실합니다.

```bash
python3 -m http.server 8000
# http://localhost:8000/
```

## 라이선스

아직 정하지 않았습니다.
