---
title: 전체 코드베이스 점검 기반 수정 계획 및 작업 지시서 (2026-12-25)
date: 2026-12-25
base_commit: 2aaedaf
scope: 전체 저장소 (피클 담당: index.html · escape/ · tools/ · docs/ · README.md / 피클2 담당: arcade/)
status: open
---

# 전체 코드베이스 점검 — 피클 수정 계획서 & 작업 지시서

> **기준 커밋**: `2aaedaf` (`main`, 2026-12-25 기준 전체 1,210개 파일 · HTML 123 · JS 203 · CSS 53 · 247.58 MB)  
> **목적**: 전체 정적 코드 감사(구문·링크·자산·오디오·상태·저장소·보안·모바일 UX·아키텍처)에서 확인된 실제 결함과 개선 과제를 **우선순위·담당 영역별**로 나누어 피클(메인)과 피클2(@p27)가 바로 실행할 수 있게 정리한 작업 지시서입니다.  
> **전체 양호 확인 항목**: 203개 `.js` + 인라인 `<script>` 구문 오류 **0건**, `eval`/`new Function`/`document.write`/시크릿/PII **0건**, `target="_blank"` `rel="noopener"` 전수 적용, `tools/` 32종 디스크↔`registry.js` 100% 일치, 아케이드 23편 허브↔게임 `localStorage` 키 100% 일치 및 `dt` 클램핑·DPR 상한 전 단원 적용.

---

## 0. 작업 전 필수 준수 규칙 (공통)

1. **담당 영역 엄격 분리 (`README.md` 준수)**
   - **피클(메인)**: 루트 `index.html`, `escape/`(허브 + 23편), `tools/`(허브 + 32종), `docs/`, `scripts/`, `README.md` → **Part A (A-1 ~ A-4)** 수행. `arcade/`는 직접 수정하지 않는다.
   - **피클2(@p27)**: `arcade/` 전체(공용 `js/save.js`·`js/report.js`·`js/hub.js`, `g1~g3` 허브 및 23게임) → **Part B (B-1 ~ B-3)** 수행.
2. **불변값 보존 (`scripts/invariants.json`)**
   - 방탈출 23편의 `SAVE_KEY`와 2단계 입장 암호, 구경로 리다이렉트(`math1-unit1/` ~ `math3-unit7/`)는 절대 변경하지 않는다.
   - 본 계획서는 **코드·링크·오디오·안정성·포털 동기화**가 대상이며, `data.js` 대사는 건드리지 않는다(대사 수정이 생기면 `data.js` → 설정집 → `docs/scripts/` 동시 갱신 + `python3 scripts/extract_scripts.py --check` PASS 필수).
3. **Git · 캐시 버스터 · 검증**
   - `main` 직접 커밋·푸시 전 반드시 `git pull --rebase origin main`을 실행한다(`--force` 푸시 금지).
   - JS/CSS를 수정한 단원은 해당 `index.html`의 캐시 버스터(`?v=...`)를 1 올린다.
   - Phase 단위로 작게 나누어 커밋·푸시하고, 각 Phase 완료 기준(Acceptance Criteria)을 통과한 뒤 다음 Phase로 넘어간다.

---

## Part A — 피클(메인) 작업 지시서

> 담당 범위: `index.html`, `escape/`, `tools/`, `docs/`, `README.md` (`arcade/` 제외)

### Phase A-1 [P0 · 즉시 수정] 404 링크 29건 및 포털·문서 개수 불일치 일괄 정정

가장 위험도가 낮고 실사용 영향이 큰 404와 표기 불일치를 먼저 정리한다.

| ID | 대상 파일(위치) | 현재 문제 (2aaedaf 검증) | 수정 지시 |
| --- | --- | --- | --- |
| **A-1.1** | `tools/` 하위 **28개 도구** `index.html` 푸터<br>• 공통 4개: `ladder-lab:326`, `picker-lab:195`, `scoreboard-lab:222`, `timer-lab:182`<br>• 중1 8개: `tools/g1/*/index.html`<br>• 중2 8개: `tools/g2/*/index.html`<br>• 중3 8개: `tools/g3/*/index.html` | 푸터의 "방탈출 허브" 링크가 `../../../escape/g1/`, `../../../escape/g2/`, `../../../escape/g3/`로 연결되어 있으나 해당 폴더에는 `index.html`이 없어 **전부 404**가 발생함. (반면 `base-lab`, `graph-lab`, `number-line`, `unit-lab` 4개는 `../../../escape/`로 정상 동작) | • 공통 4개 → `../../../escape/`<br>• 중1 8개 → `../../../escape/#grade1`<br>• 중2 8개 → `../../../escape/#grade2`<br>• 중3 8개 → `../../../escape/#grade3`<br>※ 향후 누락을 막기 위해 `tools/js/shell.js`에서 푸터 링크까지 일원화하거나 32개 HTML을 일괄 검증할 것. |
| **A-1.2** | `docs/index.html:259` | 푸터 "세계관 정본 ↗" 링크가 존재하지 않는 `./world-bible.html`로 연결되어 404 발생 (`docs/world-bible.md`가 실제 파일) | `href="./world-bible.html"` → `href="./world-bible.md"`로 수정 (`260~261`행 `episodes/README.md`, `sound-direction.md`와 통일). |
| **A-1.3** | `index.html:7, 10, 317, 337, 425-448`<br>`README.md:12, 65-95, 128-131` | 실제 `tools/`에는 **32종**(공통 8 · 중1 8 · 중2 8 · 중3 8)이 배포되어 있고 `tools/index.html`도 `32종`으로 표시하지만, 루트 `index.html`과 `README.md`가 여전히 **21종**(공통 7 · 중1 8 · 중2 3 · 중3 3)으로 표기함 | `index.html` 메타/히어로 버튼/공원 안내 띠/입구 ③ 카드·태그 및 `README.md` 표·디렉토리 트리를 **32종 (공통 8[실험 4·수업 4] · 중1 8 · 중2 8 · 중3 8)**으로 갱신(사다리타기 및 중2·중3 추가 10종 반영). |
| **A-1.4** | `escape/index.html:709-716` | 하단 아케이드 입구 카드가 여전히 `Math Arcade · 중1·중2 16게임`, "두 개의 파크", `중1 8게임 / 중2 8게임`으로 표기되어 중3 7게임이 누락됨 | `Math Arcade · 중1·중2·중3 23게임`, "세 개의 파크(중1 8 · 중2 8 · 중3 7)", 태그에 `중3 7게임` 추가, 링크를 `../arcade/g1/`(또는 `../arcade/`)로 정리. 푸터에 `../tools/` 수학도구 링크도 함께 추가 권장. |

**A-1 완료 기준**
- [ ] 저장소 전체 HTML(`index.html`, `escape/`, `tools/`, `docs/`)에서 깨진 상대 경로(`MISSING` / `DIR_NO_INDEX`) **0건**.
- [ ] `index.html`, `escape/index.html`, `tools/index.html`, `README.md`의 방탈출(23편)·아케이드(23게임)·수학도구(32종) 수치가 모두 일치.

---

### Phase A-2 [P1 · 핵심 안정화] 방탈출 23편 오디오·쿨다운·중복 제출·저장 복구 일괄 보강

방탈출 23편(`escape/g1/unit1` ~ `escape/g3/unit7`)이 폴더별 복제 구조라 한 단원에서 수정된 안전장치가 다른 단원에 빠져 있습니다. 아래 7개 결함을 **23편 전수 일관 적용**합니다.

#### A-2.1 백그라운드 탭·화면 잠금 시 오디오 자동 일시정지 + `g1/unit2` 시계/저장 리스너 복구
- **대상**:
  - 오디오 백그라운드 정지: **23편 전체** (`escape/g1/unit1` ~ `escape/g3/unit7`)
  - `visibilitychange`/`pagehide` 플레이 시계·저장 누락: **`escape/g1/unit2/js/engine.js`** (1/23편)
- **문제**:
  - 23편 모두 `visibilitychange`에서 플레이 시간만 정산하고 `bgm`, `voice`, `AudioContext`/`ambient`를 일시정지하지 않아 태블릿 화면을 잠그거나 탭을 전환해도 음악·보이스·환경음이 계속 재생됨.
  - `escape/g1/unit2`는 `visibilitychange`/`pagehide` 리스너 자체가 없어 자리 비운 시간이 클리어 기록에 합산되고 창 닫기 직전 저장이 누락될 수 있음.
- **수정 방향**:
  - 각 `audio.js`의 `Sound`에 `pauseForBackground()` / `resumeFromBackground()` 추가:
    - `hidden`: 재생 중이던 `bgm`·`voice`를 일시정지(`bgPausedByHidden = true` 기록)하고 `ctx && ctx.state === "running"`이면 `ctx.suspend().catch(() => {})` 호출.
    - `visible`: `bgPausedByHidden`이 참이고 각 토글(`bgmOn` 등)이 켜져 있으면 `ctx.resume().catch(() => {})` 및 `bgm.play().catch(() => {})` 복원.
  - `escape/g1/unit2/js/engine.js`의 `init()`(`3466`행 부근)에 다른 단원(`escape/g3/unit7/js/engine.js` `leave` 패턴)과 동일한 `visibilitychange` + `pagehide` 핸들러 이식.

#### A-2.2 `fadeBgm` rAF 경합(10편) · `duckTimer` 미취소(20편) · `AudioContext` 예외 처리(18편) · `g1/unit1` 환경음 페이드
- **대상**:
  - `fadeBgm` rAF 가드 누락 (**10편**): `g1/unit6`, `g1/unit7`, `g2/unit4`, `g2/unit5`, `g2/unit6`, `g2/unit7`, `g3/unit4`, `g3/unit5`, `g3/unit6`, `g3/unit7`
  - `setBgm(false)` 시 `duckTimer` 미취소 (**20편**): `g1/unit3`, `g1/unit4`, `g1/unit5`를 제외한 20편 전체(`g1/unit1` 포함)
  - `new AC()` `try/catch` 및 `c.resume().catch(() => {})` 누락 (**18편**): `g1/unit2~8`, `g2/unit1~3, 5, 8`, `g3/unit2~7`
  - `escape/g1/unit1/js/audio.js:379-393` (`setAmbient` 페이드아웃 직후 `stopAmbientNodes()` 즉시 호출)
- **수정 방향**:
  - `escape/g1/unit5/js/audio.js:244-269`의 `fadeGen` 세대 번호 패턴과 `clearDuck()`을 미적용 단원 전체에 통일 적용.
  - 모든 `audio.js`의 `ensureCtx()`에 `try { ctx = new AC(); } catch (e) { ctx = null; }`, `resume()`에 `const p = c.resume(); if (p && p.catch) p.catch(() => {});`, `initBgm()`에 `bgm.addEventListener("error", () => {})` 추가.
  - `escape/g1/unit1/js/audio.js:379-393`에서 이전 환경음 노드 배열(`const oldNodes = ambient.nodes.slice()`)을 별도 변수에 담아 0.5초 페이드아웃이 끝난 뒤 `setTimeout(..., 520)`에서 정지·해제하도록 수정(새로 시작한 `ambient.nodes`를 끊지 않도록 주의).

#### A-2.3 3연속 오답 쿨다운 타이머 정리(`g1/unit8`) 및 JS 입력 잠금 누락(4편)
- **대상**:
  - `lockBriefly` 타이머 미정리: `escape/g1/unit8/js/engine.js:1473` (`const t = setInterval`, `document.body.appendChild(wrap)` — 모달 닫힘·재진입 시 `clearInterval` 및 `.locked`·`.pz-lock` 정리 누락)
  - JS 쿨다운 가드 누락 (**4편**): `escape/g1/unit2`, `escape/g2/unit1`, `escape/g2/unit2`, `escape/g2/unit5` (CSS `pointer-events: none`만 적용되어 키보드 `Enter`로 쿨다운 우회 가능)
- **수정 방향**:
  - `escape/g3/unit7/js/engine.js:2636`의 `lockTimer` + `lockFrozen`(입력/버튼 `disabled` 처리 + `openPuzzle`/`closeModal("puzzleModal")` 시 정리) 또는 `escape/g1/unit5`의 캡처 단계 `click`/`keydown` 차단 패턴으로 통일.

#### A-2.4 `submitPassword` 중복 제출 레이스(17편) 및 `g3/unit7` 중복 키 제거
- **대상**:
  - `submitPassword` 재진입 가드 누락 (**17편**): `g1/unit1~6, 8`, `g2/unit1, 5, 8`, `g3/unit1~7` (예: `escape/g1/unit1/js/engine.js:3463` — 620ms `setTimeout` 중 재클릭/Enter 연타 시 `startStage(2)` 중복 실행)
  - 중복 객체 키: `escape/g3/unit7/js/engine.js:2752`와 `2771`에 `scale: stepScale`이 두 번 선언됨(1건 제거).
- **수정 방향**:
  - `submitPassword()` 상단에 `if (msg.classList.contains("ok")) return;` (또는 `pwBusy` 플래그) 추가해 620ms 대기 중 중복 제출 차단. (모달을 다시 여는 함수에서 `ok` 클래스 및 `pwBusy` 초기화 확인)

#### A-2.5 손상된 `localStorage` 안전 복구(12편) 및 `saveOk` 프로브(7편)
- **대상**:
  - `hydrateState`/`Array.isArray` 미적용 (**12편**): `g2/unit1, 3, 4, 5, 6, 8`, `g3/unit1, 2, 3, 5, 6, 7`
  - `saveOk` 저장 불가 안내 누락 (**7편**): `g1/unit1~7`
- **수정 방향**:
  - `loadSave()`에서 `if (!d || typeof d !== "object" || Array.isArray(d)) return null;`로 배열 차단.
  - `escape/g1/unit5/js/engine.js`의 `hydrateState`/`normalizeProgress`처럼 `stage`(1|2), `progress[1|2]` 구조(`solved`, `clues`, `items`, `room` 범위 클램핑), `traps`(배열)를 정제해 깨진 저장값으로 `init()`이 죽지 않게 방어.
  - `g1/unit1~7`에도 `g3/unit7`의 `localStorage` 프로브(`saveOk`) 및 안내 문구를 적용.

#### A-2.6 모바일 뷰포트 `100dvh` 점진 향상(21편) 및 모달 스크롤 초기화(5편)
- **대상**:
  - `dvh`/`svh` 미사용 (**21편**): `g1/unit5`, `g1/unit7`을 제외한 21편의 `css/style.css`
  - `openModal` 시 `.modal-card` `scrollTop = 0` 미초기화 (**5편**): `g1/unit4`, `g1/unit7`, `g1/unit8`, `g2/unit2`, `g2/unit7`
- **수정 방향**:
  - 기존 `100vh`/`92vh`/`calc(100vh - ...)` 바로 아래 줄에 `100dvh`/`92dvh`/`calc(100dvh - ...)`를 덧붙여 구형 브라우저 폴백과 모바일 주소창·소프트키보드 대응을 동시에 확보.
  - `openModal()`에서 `.modal-card`의 `scrollTop = 0` 초기화.

**A-2 완료 기준**
- [ ] `node --check` 23편 `engine.js`·`audio.js` 오류 0건.
- [ ] `python3 scripts/extract_scripts.py --check` PASS (`SAVE_KEY`·2단계 암호 불변 확인).
- [ ] 대표 단원(`g1/unit1`, `g1/unit2`, `g1/unit8`, `g2/unit5`, `g3/unit7`)에서 ① 탭 숨김 시 BGM/환경음 자동 정지 및 복귀, ② BGM 빠른 토글 시 음악 유지, ③ 3연속 오답 후 모달 닫기·재진입·Enter 연타 시 고착/우회 없음, ④ 손상된 `localStorage` (`"[]"`, `{"stage":99,"progress":null}`) 주입 후 정상 부팅 확인.
- [ ] 수정된 모든 단원의 `index.html` 캐시 버스터(`?v=...`) 갱신.

---

### Phase A-3 [P2 · 품질·SEO·접근성] 메타 태그 통일, 문서 접근성, 자산 정리

| ID | 대상 | 개선 내용 |
| --- | --- | --- |
| **A-3.1** | `og:image` 상대 경로 **15곳**<br>(`index.html`, `escape/index.html`, `tools/index.html`, `escape/g1/unit1~8`, `escape/g2/unit2, 3, 6`, `escape/g3/unit1`) | Open Graph 규격에 맞게 절대 URL(`https://jk1027.github.io/Pickle-Coding/...`)로 통일. 카카오톡·메신저 공유 시 썸네일 누락 방지. |
| **A-3.2** | `docs/index.html:267-282` (`#player`, `#modal`)<br>`docs/math2/index.html:208` (`#sheet`) | • `#player`가 닫혀 있을 때(`transform: translateY(150%)`) Tab 키가 숨은 버튼 4개에 들어가지 않도록 `inert` 또는 `visibility: hidden` 토글.<br>• `#modal`에 `aria-labelledby` 추가 및 닫을 때 열었던 요소로 포커스 복원.<br>• `docs/math2/index.html` `#sheet`에 `role="dialog" aria-modal="true"` 추가. |
| **A-3.3** | 대용량 정적 자산 경량화 (현재 저장소 **247.58 MB**) | • `assets/hub-park-banner.png`(**2.32 MB**, 본문은 247 KB `.webp` 사용, `.png`는 `og:image` 전용) → 1200×630 압축 JPG/PNG(200 KB 이하)로 교체.<br>• 2 MB 초과 초상·배경 `.jpg` 및 3~4 MB `.mp3` BGM(예: `escape/g3/unit6/assets/audio/bgm.mp3` 4.04 MB, `escape/g2/unit7/assets/audio/bgm.mp3` 3.93 MB, `escape/g3/unit1/assets/characters/yuna.jpg` 2.18 MB)을 화질/음질 손실 최소 선(이미지 150~300 KB, MP3 96~128 kbps)에서 단계적 압축. |

---

### Phase A-4 [P3 · 중장기 아키텍처] 방탈출 공통 코어 점진 분리 (선택·승인 후 착수)

- **배경**: 현재 방탈출 23편이 `engine.js`(4.09 MB), `style.css`(2.24 MB), `audio.js`(268 KB) 총 **~6.6 MB**를 개별 복제하고 있어, 1곳의 버그 수정이 22곳에 자동 반영되지 않는 구조적 드리프트가 반복됨.
- **권장안 (빌드 없음·상대 경로 원칙 유지)**:
  1. 1단계로 가장 안전하고 경계가 뚜렷한 `audio.js`부터 `escape/shared/escape-audio.js`로 통합(단원별 커스텀 효과음·BGM 경로·PRO 옵션만 소형 config로 주입).
  2. 2단계로 `escape/shared/escape-core.js`(저장·`hydrateState`·시계·모달·3연속 오답 쿨다운·`submitPassword`·`esc()`)를 분리하고 각 단원 `js/engine.js`는 단원 고유 기믹 렌더러만 유지.
  3. **주의**: 23편 동시 전환은 회귀 위험이 크므로, `escape/g1/unit1` 1개 단원에서 먼저 시범 전환 → 4해상도 완주 검증 → 학년별 순차 확대 순으로 진행.

---

## Part B — 피클2(@p27) 전달용 작업 지시서 (`arcade/`)

> 담당 범위: `arcade/` 전체 (피클 메인은 직접 수정하지 않고 피클2에게 전달)

### Phase B-1 [P0~P1 · 즉시 수정] 공용 모듈·허브·백그라운드 일시정지 실사용 결함

| ID | 대상 파일(위치) | 현재 문제 (2aaedaf 검증) | 수정 지시 |
| --- | --- | --- | --- |
| **B-1.1** | `arcade/js/save.js:21-31` | `merge()`가 `typeof [] === typeof {}` 때문에 손상된 `"[]"` JSON을 기본값 대신 배열 그대로 반환하고, `(k in out)` 검사가 `toString`/`constructor`/`__proto__` 같은 프로토타입 키에 걸려 예외·세이브 유실을 유발함 | `isPlain(base) !== isPlain(over)`이면 `clone(base)` 반환, `Object.prototype.hasOwnProperty.call(out, k)` 사용, `__proto__`/`constructor`/`prototype` 키 스킵. |
| **B-1.2** | `arcade/js/report.js:67, 85` | 공용 리포트의 기본 폴백에 옛 6단원 문구(`'6단원 · 입체도형'`, `'오늘은 단면과 부피 비를 한 번씩 다시 짚어 주세요.'`)가 하드코딩되어 있음(`unit7-solid` 등에서 빈 `teacherLine` 전달 시 노출). 또한 `x.value`·`d.teacherLine`이 무이스케이프 삽입됨 | 기본 폴백을 단원 중립 문구(`'수학 아케이드'`, `'오늘 틀린 개념을 한 번 더 확인해 보세요.'`)로 교체. `x.value`/`teacherLine`은 허용 태그(`<b>`, `<em>`, `<small>`)만 통과시키는 경량 정제 또는 호출부 전수 `esc()` 점검. |
| **B-1.3** | `arcade/js/hub.js:68, 80` vs `94-162`<br>`arcade/g1/unit1-prime/js/engine.js` | 중1 1·2단원(`state1`, `state2`)만 `stage >= 2`에서 별 2개를 주고, 중1 3~8단원과 중2·중3 전체(21개 게임)는 `stage >= 3`에서 별 2개를 줌. 또한 `hub.js`·`g2/hub.js`·`g3/hub.js`와 `unit1-prime` 도움말이 `localStorage`에서 읽은 `grade`/`misses` 키를 `esc()` 없이 `innerHTML`에 삽입 | 별 2개 기준을 `stage >= 3`으로 전 학년 통일(또는 의도 기준에 맞게 일치). 허브 3곳(`hub.js`, `g2/hub.js`, `g3/hub.js`)과 `unit1-prime` 도움말에 `esc()` 적용(또는 `textContent` 전환). |
| **B-1.4** | `arcade/g1/index.html:7, 64-71`<br>`arcade/g1~g3/index.html` | • `arcade/g1/index.html` 메타 설명에 8단원(데이터 팩트체크)이 빠져 있고, "빠른 이동" 목록이 `2, 7, 1, 6, 3, 4, 5, 8` 순서로 섞여 있음.<br>• 아케이드 허브 3곳에 루트 포털(`../../`)·방탈출(`../../escape/`)·수학도구(`../../tools/`) 복귀 링크와 `og:*` 메타 태그가 없음 | 메타 설명에 8단원 추가, 빠른 이동 `1~8` 오름차순 정렬. 허브 3곳 헤더/푸터에 포털·방탈출·수학도구 링크 및 절대 경로 `og:image` 추가. |
| **B-1.5** | `arcade/g1/unit4-coord/js/engine.js` | 23개 아케이드 게임 중 **유일하게** `visibilitychange` 자동 일시정지가 없어 탭 전환 시 60초 타임어택 타이머가 계속 흐름 | `document.addEventListener('visibilitychange', ...)`에서 숨김 시 `openPause()` + `lastTs = 0` 처리 추가. |
| **B-1.6** | `arcade/g2/*/js/audio.js` (8편)<br>`arcade/g3/*/js/audio.js` (7편)<br>`arcade/g3/{unit1-real,unit2-factor,unit4-quadfunc,unit5-trig,unit7-stat}/js/engine.js` | `g1` `audio.js`와 달리 `g2`/`g3` 15편의 `audio.js`에 `visibilitychange` 음소거/정지 가드가 없고, 중3 5개 게임(`unit1-real`, `unit2-factor`, `unit4-quadfunc`, `unit5-trig`, `unit7-stat`)은 `openPause()`에서 `SFX.stopBgm()`을 부르지 않아 일시정지·백그라운드에서도 BGM `setInterval`이 계속 재생됨 | `openPause()`에 `SFX.stopBgm()`(및 `closePause()`에 재개) 연결하고, `g2`/`g3` `audio.js`에도 `g1`과 동일한 `visibilitychange` 일시정지/복귀 가드 추가. |

### Phase B-2 [P2 · 위생·정리]

- **B-2.1 미사용 자산 정리**: 참조 0건인 `arcade/assets/cover-sign.svg`, `arcade/assets/cover-solid.svg`, `arcade/g1/unit1-prime/assets/cavern-tall.jpg`, `arcade/g1/unit1-prime/assets/cavern-wide.jpg` 삭제 검토.
- **B-2.2 `<dialog>` 구형 폴백 보완**: `arcade/js/hub.js`, `arcade/g2/hub.js`, `arcade/g3/hub.js`의 모달 닫기 시 열었던 버튼으로 포커스 복원 및 `showModal` 미지원 시 `Escape`/배경 클릭 정리.
- **B-2.3 운영 QA 파라미터 정책 결정**: `arcade/g1/unit3-expr/js/engine.js`, `arcade/g2/unit2-exponent/js/engine.js`의 `?qa=freeze`·`?qaAuto=1` 등 URL 플래그를 교실 수업용으로 유지할지 `localhost` 한정으로 제한할지 결정.

### Phase B-3 [P3 · 중장기 리팩토링]

- 초기 1학년 3종(`arcade/g1/unit2-sign/js/engine.js` 814 KB / 14,209줄, `unit1-prime` 494 KB, `unit3-expr` 464 KB)은 기능 변경이 생길 때 `g2`/`g3` 방식처럼 Canvas 드로잉을 `art.js`로 점진 분리하고, `unit2-sign/js/art.js`(119 KB)의 Base64 WebP 3장을 정적 `.webp` 파일로 분리.

---

## 부록 — 피클에게 바로 전달하는 실행 지시 프롬프트

아래 문구를 단계별로 복사해 피클(또는 피클2)에게 전달하면 됩니다.

### ① 피클(메인) — Phase A-1 (긴급 404 및 포털·문서 동기화)
> `docs/quality/code-review-action-plan-2026-12-25.md`의 **Phase A-1 (A-1.1 ~ A-1.4)**만 먼저 작업해 줘.  
> `arcade/` 폴더는 건드리지 말고, `tools/` 28개 도구의 404 방탈출 링크, `docs/index.html:259` 깨진 링크, `index.html`·`README.md`의 수학도구 32종 수치, `escape/index.html` 아케이드 23게임 표기를 모두 수정한 뒤 전체 HTML 링크 검사 0건 확인하고 `main`에 커밋·푸시해 줘.

### ② 피클(메인) — Phase A-2 (방탈출 23편 오디오·쿨다운·저장 안정화)
> `docs/quality/code-review-action-plan-2026-12-25.md`의 **Phase A-2 (A-2.1 ~ A-2.6)**을 진행해 줘.  
> `arcade/`와 `data.js` 대사는 건드리지 말고, `SAVE_KEY`·2단계 암호 불변값(`scripts/invariants.json`)을 반드시 유지해 줘. 수정한 단원은 `index.html` 캐시 버스터(`?v=...`)를 올리고, `node --check` 0건 + `python3 scripts/extract_scripts.py --check` PASS + 대표 단원 5곳(`g1/unit1`, `g1/unit2`, `g1/unit8`, `g2/unit5`, `g3/unit7`) 라이브 점검까지 마친 뒤 `main`에 커밋·푸시해 줘.

### ③ 피클(메인) — Phase A-3 (SEO · 접근성 · 자산 경량화)
> `docs/quality/code-review-action-plan-2026-12-25.md`의 **Phase A-3 (A-3.1 ~ A-3.3)**을 진행해 줘. `og:image` 15곳 절대 URL 통일, `docs/` 모달·플레이어 접근성 보강, `assets/hub-park-banner.png` 경량화부터 처리하고 대용량 이미지/BGM 압축 목록은 실행 전에 먼저 보고해 줘.

### ④ 피클2(@p27) — Phase B-1 & B-2 (`arcade/` 전담)
> `docs/quality/code-review-action-plan-2026-12-25.md`의 **Part B (Phase B-1 ~ B-2)**를 진행해 줘.  
> `arcade/js/save.js` `merge()` 방어, `arcade/js/report.js` 6단원 하드코딩 제거, 허브 별 2개 기준 통일 및 `esc()` 적용, `arcade/g1/index.html` 메타/빠른 이동 정렬, `arcade/g1/unit4-coord` `visibilitychange` 자동 일시정지, `g2`/`g3` 백그라운드 BGM 정지(중3 5편 `openPause` 포함)를 수정하고 캐시 버스터 갱신·라이브 검증 뒤 `main`에 커밋·푸시해 줘.
