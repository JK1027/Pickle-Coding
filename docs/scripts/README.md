<!-- ⚠️ 자동 생성 파일 — 직접 수정하지 마세요. 재생성: python3 scripts/extract_scripts.py -->

# 방탈출 23개 단원 대사집 (자동 추출)

> ⚠️ **자동 생성 파일입니다. 직접 수정하지 마세요.**
> 모든 대사집은 각 단원의 `js/data.js`만을 원본(Single Source of Truth)으로 `scripts/extract_scripts.py`가
> 플레이 순서(인트로 → 1단계 방 → 일반 엔딩 → 2단계 방 → 진엔딩)대로 펼친 읽기 전용 문서입니다.

## 설정집과 대사집의 역할 분리

| 구분 | 문서 | 역할 | 수정 방식 |
| --- | --- | --- | --- |
| **설정집** | `docs/world-bible.md`, `docs/characters/*`, `docs/episodes/ep01~08.md` (중1) · `docs/math2/world-bible.md`, `docs/math2/episodes/ep01~08.md` (중2) · `docs/math3/world-bible.md`, `docs/math3/ep01~07.md` (중3) | 세계관 · 인물 · 핵심 규칙 · 수학 의도 · 단원 설계 청사진 | 사람이 직접 작성·수정 |
| **대사집** | `docs/scripts/g1-unit1.md` ~ `docs/scripts/g3-unit7.md` | 게임에 실제로 나오는 방 정보 · 기믹/조건 · 대사 · 선택지 · 피드백 · 엔딩 컷/편지 · 해설 | `data.js`에서 자동 추출 (직접 수정 금지) |
| **게임 원본** | `escape/g1~g3/unit*/js/data.js` | 게임이 실제로 읽는 유일한 원본 | 사람이 수정하고 커밋 |

### 변경 시 같은 커밋 동시 수정 규칙

1. 게임의 대사 · 방 · 퍼즐 · 엔딩을 바꾸면 **`data.js`**를 고친다.
2. 그 변경이 설정(시각·시간표, 인물 역할·동선, 결말·복선, 핵심 규칙)에 닿으면 **같은 커밋에서 해당 설정집(`docs/.../ep*.md`, 필요하면 `world-bible.md`·`characters/*`)도 함께 고친다.**
3. 같은 커밋에서 `python3 scripts/extract_scripts.py`를 실행해 **`docs/scripts/`를 다시 생성**한다.
4. 커밋 전에 `python3 scripts/extract_scripts.py --check`로 `data.js ↔ docs/scripts` 일치와 불변값(2단계 입장 암호, `SAVE_KEY`, 단원 수 23개, 구경로 리다이렉트)을 확인한다.
5. 설정집만 바꾸고 게임을 안 바꾸는 '선행 설계'는 허용하지만, 그 경우에도 게임 구현 커밋에서 대사집을 다시 생성한다. 대사집을 손으로 고치지 않는다.

## 생성·검사 명령

```bash
python3 scripts/extract_scripts.py                # 23개 대사집 + 이 README 재생성
python3 scripts/extract_scripts.py --check        # 동기화·불변값 검사 (PASS/FAIL)
```

- 불변값 매니페스트: `scripts/invariants.json` (2단계 입장 암호 · `SAVE_KEY` · 단원 수 · 구경로)
- 대사집은 공개 허브(`index.html`, `escape/index.html`)에서 링크하지 않는다.
- 중2 일부 단원(EP02~EP08)과 중3 단원은 `data.js`에 정답이 해시(`h:…`)로 저장되어 있어 대사집의 '정답' 칸에 해시가 보일 수 있다. 같은 퍼즐의 **해설** 절에 정답 본문이 적혀 있으니 함께 본다.
- `--check`는 `data.js ↔ docs/scripts` 일치, 2단계 입장 암호·`SAVE_KEY`·단원 수(23)·구경로 리다이렉트와 함께 **설정집(`ep*.md`)에 현재 방 이름·엔딩 제목·암호·SAVE_KEY·구현 경로가 반영됐는지**도 검사한다.

## 단원별 대사집

| 단원 | 시리즈 · 화 | 제목 | 단원명 | 방 (1/2단계) | 2단계 암호 | SAVE_KEY | 대사집 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 중1 1단원 | 마법 아카데미 · 시간 미궁 · EP01 | 소수 씨앗 항아리 | 소인수분해 | 5/3 | `DOOR1-12` | `seventhDoor.ep01.v2` | [g1-unit1.md](./g1-unit1.md) |
| 중1 2단원 | 마법 아카데미 · 시간 미궁 · EP02 | 얼음과 불의 수직선 | 정수와 유리수 | 6/4 | `DOOR2-0` | `seventhDoor.ep02.v1` | [g1-unit2.md](./g1-unit2.md) |
| 중1 3단원 | 마법 아카데미 · 시간 미궁 · EP03 | 이름 잃은 룬 조각 | 문자와 식 | 6/4 | `DOOR3-4` | `eighthDoor.ep03.v1` | [g1-unit3.md](./g1-unit3.md) |
| 중1 4단원 | 마법 아카데미 · 시간 미궁 · EP04 | 별자리 좌표 지도 | 좌표평면과 그래프 | 7/4 | `DOOR4-12` | `eighthDoor.ep04.v1` | [g1-unit4.md](./g1-unit4.md) |
| 중1 5단원 | 마법 아카데미 · 시간 미궁 · EP05 | 각의 문, 평행의 복도 | 기본 도형과 작도 | 7/4 | `DOOR5-70` | `eighthDoor.ep05.v1` | [g1-unit5.md](./g1-unit5.md) |
| 중1 6단원 | 마법 아카데미 · 시간 미궁 · EP06 | 부채꼴 마법진 | 평면도형 | 5/4 | `DOOR6-108` | `eighthDoor.ep06.v1` | [g1-unit6.md](./g1-unit6.md) |
| 중1 7단원 | 마법 아카데미 · 시간 미궁 · EP07 | 유리 회전체의 오르골 | 입체도형 | 5/5 | `DOOR7-20` | `eighthDoor.ep07.v1` | [g1-unit7.md](./g1-unit7.md) |
| 중1 8단원 | 마법 아카데미 · 시간 미궁 · EP08 | 얼음 두께 관측 일지 | 자료의 정리와 해석 | 6/4 | `DOOR8-05` | `eighthDoor.ep08.v1` | [g1-unit8.md](./g1-unit8.md) |
| 중2 1단원 | 마법 아카데미 · 시간 미궁 · EP09 | 끝나지 않는 복도 | 유리수와 순환소수 | 5/3 | `S2-DOOR1-33` | `blankPage.ep01.v1` | [g2-unit1.md](./g2-unit1.md) |
| 중2 2단원 | 마법 아카데미 · 시간 미궁 · EP10 | 겹쳐 새긴 룬 | 식의 계산 | 5/3 | `S2-DOOR2-1` | `blankPage.ep02.v1` | [g2-unit2.md](./g2-unit2.md) |
| 중2 3단원 | 마법 아카데미 · 시간 미궁 · EP11 | 한계의 다리 | 일차부등식 | 5/4 | `S2-DOOR3-4` | `blankPage.ep03.v1` | [g2-unit3.md](./g2-unit3.md) |
| 중2 4단원 | 마법 아카데미 · 시간 미궁 · EP12 | 두 룬의 약속 | 연립일차방정식 | 5/4 | `S2-DOOR4-6` | `blankPage.ep04.v1` | [g2-unit4.md](./g2-unit4.md) |
| 중2 5단원 | 마법 아카데미 · 시간 미궁 · EP13 | 움직이는 발판 | 일차함수 | 5/3 | `S2-DOOR5-2` | `blankPage.ep05.v1` | [g2-unit5.md](./g2-unit5.md) |
| 중2 6단원 | 마법 아카데미 · 시간 미궁 · EP14 | 세 탑의 중심 | 도형의 성질 | 5/4 | `S2-DOOR6-65` | `blankPage.ep06.v1` | [g2-unit6.md](./g2-unit6.md) |
| 중2 7단원 | 마법 아카데미 · 시간 미궁 · EP15 | 거울 속의 탑 | 도형의 닮음과 피타고라스 정리 | 6/5 | `S2-DOOR7-13` | `blankPage.ep07.v1` | [g2-unit7.md](./g2-unit7.md) |
| 중2 8단원 | 마법 아카데미 · 시간 미궁 · EP16 | 운명의 주사위 | 경우의 수와 확률 | 5/4 | `S2-DOOR8-6` | `blankPage.ep08.v1` | [g2-unit8.md](./g2-unit8.md) |
| 중3 1단원 | 마법 아카데미 · 시간 미궁 · EP17 | 제곱근의 관문 | 제곱근과 실수 | 6/5 | `S3-CH1-6` | `ninthChapter.ep01.v1` | [g3-unit1.md](./g3-unit1.md) |
| 중3 2단원 | 마법 아카데미 · 시간 미궁 · EP18 | 인수분해의 열쇠 | 다항식의 곱셈과 인수분해 | 6/5 | `S3-CH2-5` | `ninthChapter.ep02.v1` | [g3-unit2.md](./g3-unit2.md) |
| 중3 3단원 | 마법 아카데미 · 시간 미궁 · EP19 | 균형의 이차 방정식 | 이차방정식 | 6/5 | `S3-CH3-1` | `ninthChapter.ep03.v1` | [g3-unit3.md](./g3-unit3.md) |
| 중3 4단원 | 마법 아카데미 · 시간 미궁 · EP20 | 포물선의 도약 | 이차함수 | 6/5 | `S3-CH4-4` | `ninthChapter.ep04.v1` | [g3-unit4.md](./g3-unit4.md) |
| 중3 5단원 | 마법 아카데미 · 시간 미궁 · EP21 | 별빛의 삼각비 | 삼각비 | 6/5 | `S3-CH5-5` | `ninthChapter.ep05.v1` | [g3-unit5.md](./g3-unit5.md) |
| 중3 6단원 | 마법 아카데미 · 시간 미궁 · EP22 | 원주각의 시계탑 | 원의 성질 | 6/5 | `S3-CH6-40` | `ninthChapter.ep06.v1` | [g3-unit6.md](./g3-unit6.md) |
| 중3 7단원 | 마법 아카데미 · 시간 미궁 · EP23 | 대종의 마지막 시험 | 통계 | 6/5 | `S3-CH7-2` | `ninthChapter.ep07.v1` | [g3-unit7.md](./g3-unit7.md) |

- 총 **23개 단원** (중1 8 · 중2 8 · 중3 7)
