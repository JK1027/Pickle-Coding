/* ==========================================================================
   빈 페이지 · S2-EP06 — 세 집에 똑같이 가까운 자리 (삼각형과 사각형의 성질)
   data.js — 스토리 · 방 · 퍼즐 · 단서 · 해설
   세계관 정본: docs/math2/world-bible.md (S2 1.0) · docs/math2/episodes/ep06-closest-to-three.md
   1단계(암산 핵심 개념) → 일반 엔딩 / 2단계(오개념 함정) → 진엔딩
   시그니처 기믹: 접어서 만드는 수직이등분선 · 쟁반 밀어 넣기(각의 이등분선)
   ========================================================================== */

/* 정답·함정 수치는 소스에 평문으로 두지 않는다.
   Z("HA") = 70 — 각 자리에 65를 더한 글자를 숫자로 되돌린다. */
const Z = (s) => Number(String(s).split("").map((c) => (c === "K" ? "." : String(c.charCodeAt(0) - 65))).join(""));
const _PW = (() => { try { return decodeURIComponent(escape(atob("UzItRE9PUjYtNjU="))); } catch (e) { return ""; } })();

const GAME = {
  meta: {
    title: "빈 페이지",
    titleEn: "THE BLANK PAGE",
    episode: "S2-EP06",
    subtitle: "중학교 2학년 수학 · 6단원",
    unit: "삼각형과 사각형의 성질",
    tagline: "세 집에 똑같이 가까운 자리는 하나다.",
    version: "1.0",
    password: _PW,
    endingVideo: false,
  },

  characters: {
    dogyeong: { name: "최도경", role: "서른셋 · 작도의 성 건축가", img: "./assets/characters/dogyeong.jpg",
                bust: "./assets/characters/dogyeong-bust.png", bustScale: 0.98 },
    bom:      { name: "봄",     role: "열두 살 · 세 마을 우물지기", img: "./assets/characters/bom.jpg",
                bust: "./assets/characters/bom-bust.png", bustScale: 0.92 },
    soyul:    { name: "한소율", role: "중2 · 읽는 사람",          img: "./assets/characters/soyul.jpg",
                bust: "./assets/characters/soyul-bust.png", bustScale: 0.94, bustFade: true },
    harin:    { name: "하린",   role: "19 · 책을 쓴 사람",        img: "./assets/characters/harin.jpg" },
    yeoreum:  { name: "여름",   role: "18 · 책 속의 열여덟 살",   img: "./assets/characters/yeoreum.jpg", bustFade: true },
  },

  intro: {
    beats: [
      { kicker: "23:00 · 보존서고", line: "여섯째 장의 네 귀퉁이가 접혀 있다." },
      { kicker: "23:10 · 세 마을", line: "집은 셋인데, 우물은 하나뿐이다." },
      { kicker: "23:20 · 우물지기", line: "봄, 열두 살. 이 마을에서 우물을 지킬 수 있는 사람은 봄뿐이다." },
      { kicker: "23:40 · 규칙", line: "종이는 접힌 자리에만 선이 생긴다." },
      { kicker: "00:00 · 자정", line: "6장이 넘어가면, 세 마을이 백지가 된다." },
    ],
  },

  stages: {
    1: {
      key: 1,
      label: "STAGE 1",
      name: "기본 · 다섯 개의 자물쇠",
      shortName: "다섯 개의 자물쇠",
      tagline: "암산으로 푸는 핵심 개념 → 일반 엔딩",
      start: { kicker: "STAGE 1 · 23:00", name: "펼침의 방", topic: "규칙 · 접힌 자리" },
      finale: { kicker: "FINALE · 00:00", name: "세 집에 물이 흐른다", topic: "같은 거리 · 세 집" },
      rooms: [
        /* ─────────────────────────── S1-R1 — 펼침의 방 ─────────────────────────── */
        {
          id: "s1r0", no: "01", name: "펼침의 방", nameEn: "THE UNFOLDED ROOM",
          topic: "규칙 · 접힌 자리", clock: "23:00", bg: "./assets/img/room-open.jpg",
          enter: [
            { who: "narr", text: "(보존서고. 소율이 6장을 폈다. 장의 네 귀퉁이가 접힌 채로 남아 있다.)" },
            { who: "soyul", text: "6장. 「세 집에 똑같이 가까운 자리」. 읽을게." },
            { who: "narr", text: "(글자가 소리가 되고, 소리가 종이 냄새가 된다. 발밑이, 종이 위다.)" },
            { who: "dogyeong", text: "최도경, 서른셋. 이 성의 건축가다. 사흘 전 부두에서 돌아왔다." },
            { who: "narr", text: "(펼침의 방. 바닥에 세 마을이 접힌 채 떠 있다. 종이를 펴면 마을이 서고, 접으면 사라진다.)" },
            { who: "bom", text: "봄이에요. 열두 살이고, 이 세 마을 우물지기예요." },
            { who: "bom", text: "세 집이 다 만족하는 자리를 찾아야 해요. 한 군데만 가까우면, 나머지는 화내잖아요." },
            { who: "dogyeong", text: "자와 컴퍼스는 없다. 이 방에는 종이뿐이다." },
            { who: "bom", text: "종이로 어떻게 우물을 파요?" },
            { who: "dogyeong", text: "판다기보다, 정한다. 종이가 접히는 자리를 보면 된다." },
            { who: "narr", text: "(벽에 두 줄이 적혀 있다. '종이는 접힌 자리에만 선이 생긴다.' '접힌 선이 만나는 곳에 못을 박으면 우물이 선다.')" },
            { who: "dogyeong", text: "규칙부터 확인한다. 자정까지 세 시간이다." },
          ],
          hotspots: [
            {
              id: "rule", x: 47, y: 17, label: "벽의 규칙", icon: "▤",
              lines: [
                { who: "narr", text: "벽에 두 줄이 새겨져 있다. '종이는 접힌 자리에만 선이 생긴다.' '접힌 선이 만나는 곳에 못을 박으면 우물이 선다.'" },
                { who: "dogyeong", text: "규칙은 둘이다. 선은 접어서 만들고, 우물은 선이 만나는 자리에 세운다." },
                { who: "bom", text: "그럼 선이 세 개는 있어야 해요? 집이 셋이니까." },
                { who: "dogyeong", text: "맞다. 세 변, 세 선. 그리고 한 점." },
              ],
              found: "벽의 규칙 — 접힌 자리에만 선이 생긴다 · 접힌 선이 만나는 곳에 못을 박는다.",
            },
            {
              id: "crease", x: 21, y: 62, label: "접힌 자국", icon: "◈",
              lines: [
                { who: "narr", text: "종이 바닥에 자국이 남아 있다. 여러 번 접었다 편 자리다. 손때로 반들반들하다." },
                { who: "dogyeong", text: "세 번 접었다 편 흔적이다. 각도가 아직 남아 있다." },
                { who: "bom", text: "지난 우물지기가 접었대요. …그 사람은, 없어졌지만요." },
                { who: "dogyeong", text: "없어진 사람이 남긴 각도다. 버리지 않는다." },
              ],
              found: "접힌 자국 — 세 번 접었다 편 흔적. 각도가 남아 있다.",
            },
            {
              id: "map", x: 52, y: 42, label: "마을 지도", icon: "▦",
              lines: [
                { who: "narr", text: "세 집의 자리가 점으로 찍혀 있다. 점 사이에는 아무것도 적혀 있지 않다." },
                { who: "bom", text: "집 사이가 얼마나 먼지는, 아무도 안 쟀어요." },
                { who: "dogyeong", text: "재지 않아도 된다. 접으면 겹친다. 겹치면 같은 거리다." },
                { who: "narr", text: "(지도 귀퉁이에 아주 작게 적혀 있다. '우물은 셋 다 똑같이.')" },
              ],
              found: "마을 지도 — 세 집의 자리, 거리는 적혀 있지 않다. '우물은 셋 다 똑같이.'",
            },
            {
              id: "bucket", x: 79, y: 68, label: "봄의 두레박", icon: "◍",
              lines: [
                { who: "narr", text: "낡은 나무 두레박. 옆면에 거울 조각이 하나 붙어 있다." },
                { who: "bom", text: "물이 없어서 아직 못 내렸어요. 우물이 서야 물이 생기니까요." },
                { who: "dogyeong", text: "거울에 뭔가 비친다. …글자 같은데, 흐릿하다." },
                { who: "bom", text: "지금은 보지 마세요. 자정이 가까워요." },
              ],
              found: "봄의 두레박 — 물이 없다. 거울 조각에 흐릿한 글씨가 비친다.",
            },
            {
              id: "sheets", x: 12, y: 79, label: "종이 상자", icon: "▭",
              lines: [
                { who: "narr", text: "상자 안에 접힌 종이가 쌓여 있다. 크기가 다 다르다." },
                { who: "dogyeong", text: "종이가 세 장뿐인 건 아니다. 펼 수 있는 것이 세 장이다." },
                { who: "bom", text: "접힌 건 펼 수 없어요?" },
                { who: "dogyeong", text: "펼 수는 있다. 다만 접힌 자국이 남아서, 다시 접으면 같은 자리에 접힌다." },
              ],
              found: "종이 상자 — 접힌 종이 더미. 펼 수 있는 것은 세 장, 접힌 자국은 되돌아온다.",
            },
          ],
          gate: {
            clues: ["crease", "map", "rule"],
            nudge: [
              { who: "dogyeong", text: "벽의 규칙과, 접힌 자국, 마을 지도. 셋부터 봐라." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "choice",
            title: "규칙 확인", sub: "THE RULE", icon: "◈",
            lead: "벽의 두 줄을 확인했습니다. 이 방에서 종이에 선을 만드는 방법을 고르세요.",
            prompt: "이 방의 종이에 선이 생기는 곳은?",
            options: [
              { text: "겹쳐서 접은 자리 — 두 꼭짓점을 마주 붙인 자국", ok: true },
              { text: "연필로 그은 자리 — 자를 대고 곧게 그으면", who: "dogyeong", feedback: "연필은 이 방의 종이에 남지 않는다. 벽의 첫 줄을 다시 읽어라." },
              { text: "물에 젖은 자리 — 물이 마르면 선이 남는다", who: "bom", feedback: "물은 아직 없어요. 우물이 서야 물이 생겨요." },
              { text: "못으로 찍은 자리 — 못을 박으면 그 자리가 선이 된다", who: "dogyeong", feedback: "못은 점이다. 점 하나로는 세 집의 거리를 맞출 수 없다." },
            ],
            wrong: { who: "dogyeong", text: "벽의 두 줄을 다시 읽어라. 선은 어디에 생기고, 우물은 어디에 서는가." },
            solveLines: [
              { who: "bom", text: "접는 거예요? 종이를 접어서, 선을 만든다고요?" },
              { who: "dogyeong", text: "접는다. 꼭짓점을 겹치면 그 사이가 접힌다. 종이가 스스로 자를 대는 셈이다." },
              { who: "narr", text: "(종이 귀퉁이가 스스로 접힌다. 방의 공기가 한 번 접히고, 다시 펴진다.)" },
            ],
            explanation: `
              <h4>이 방의 규칙</h4>
              <p>이 장의 종이는 <b>접힌 자리에만</b> 선이 생깁니다. 연필로는 그을 수 없고, 물이나 못으로도 선이 되지 않습니다.
              종이를 접으면, 접힌 선을 경계로 양쪽이 정확히 겹칩니다. 그래서 그 선 위의 점은 <b>겹친 두 점에서 같은 거리</b>에 있습니다.</p>
              <p>규칙 두 줄을 합치면 이렇습니다. 선은 접어서 만들고, 우물은 <b>선이 만나는 자리</b>에 세운다.
              세 집이 똑같이 가까우려면, 세 집에서 같은 거리에 있는 점을 찾아야 합니다.</p>
              <p class="answer-line">정답 — 겹쳐서 접은 자리에만 선이 생긴다</p>`,
          },
          hints: [
            "벽의 두 줄을 다시 읽어 보세요. 선은 어디에 생기고, 우물은 어디에 서는지가 적혀 있어요.",
            "이 방에는 자도 컴퍼스도 없어요. 대신 종이가 있어요. 종이를 접으면 무엇이 겹칠까요?",
            "접힌 선을 경계로 종이의 양쪽이 정확히 겹쳐요. 그 선 위의 점은 겹친 두 점에서 같은 거리에 있어요.",
          ],
          next: "s1r1",
        },

        /* ─────────────────────────── S1-R2 — 마을 광장 ─────────────────────────── */
        {
          id: "s1r1", no: "02", name: "마을 광장", nameEn: "THE VILLAGE SQUARE",
          topic: "삼각형·사각형의 내각 · 이등변삼각형", clock: "23:12", bg: "./assets/img/room-square.jpg",
          enter: [
            { who: "narr", text: "(광장. 세 집이 등불을 켜고 있다. 한 집만 더 밝다. 물이 가장 먼 집이다.)" },
            { who: "bom", text: "못이 세 개 놓여 있어요. 우물은 그중 한 곳에만 세워요." },
            { who: "dogyeong", text: "각부터 읽는다. 각도기는 없다." },
            { who: "narr", text: "(바닥에 종이 삼각형이 놓여 있다. 세 각이 표시되어 있고, 두 변에 같은 표시가 있다.)" },
            { who: "bom", text: "저 삼각형이 세 집의 자리예요. 제가 종이로 만들었어요." },
            { who: "dogyeong", text: "이등변삼각형이다. 두 변의 길이가 같다. 그럼 각 두 개가 같다." },
            { who: "bom", text: "그걸 어떻게 알아요? 자도 없는데." },
            { who: "dogyeong", text: "접어 보면 된다. 같은지 보는 건, 겹쳐 보는 일이다." },
            { who: "bom", text: "…그럼 여기서 각을 다 알아내야 해요?" },
            { who: "dogyeong", text: "하나씩. 삼각형의 합은 180도다. 그것부터 쓴다." },
          ],
          hotspots: [
            {
              id: "tri", x: 29, y: 60, label: "종이 삼각형", icon: "△",
              lines: [
                { who: "narr", text: "종이 삼각형. 두 변에 짧은 선 두 개가 나란히 그어져 있다. 길이가 같다는 표시다." },
                { who: "dogyeong", text: "꼭지각은 40도. 두 밑각은 같다." },
                { who: "bom", text: "40도는 어디서 봐요?" },
                { who: "dogyeong", text: "여기. 두 같은 변이 만나는 꼭짓점이다. 마주 보는 변이 밑변이다." },
              ],
              found: "종이 삼각형 — 꼭지각 40°, 두 변의 길이가 같다.",
            },
            {
              id: "marks", x: 64, y: 30, label: "광장의 각 표시", icon: "◹",
              lines: [
                { who: "narr", text: "세 집 앞에 각이 하나씩 표시되어 있다. 집집마다 다르다." },
                { who: "bom", text: "이건 지난 우물지기가 재서 적은 거예요. 맞는지는 몰라요." },
                { who: "dogyeong", text: "맞는지 확인하는 게 내 일이다. 100도, 80도, 70도. 그리고 한 칸이 비어 있다." },
                { who: "narr", text: "(비어 있는 칸의 가장자리는 접혀 있다. 사각형의 네 번째 각이다.)" },
              ],
              found: "광장의 각 표시 — 100°, 80°, 70°, 그리고 빈 칸 하나(사각형).",
            },
            {
              id: "song", x: 16, y: 74, label: "봄의 노래", icon: "♪",
              lines: [
                { who: "narr", text: "봄이 낮게 흥얼거린다. '셋이 같으면, 하나도 안 서운해.'" },
                { who: "bom", text: "우물지기들이 부르던 노래예요. 물을 길을 때 불렀대요." },
                { who: "dogyeong", text: "셋이 같으면 하나도 안 서운하다. …계산으로도 그렇게 된다." },
              ],
              found: "봄의 노래 — '셋이 같으면, 하나도 안 서운해.'",
            },
            {
              id: "stakes", x: 53, y: 81, label: "세 개의 못", icon: "◈",
              lines: [
                { who: "narr", text: "못 세 개가 땅에 꽂혀 있다. 하나는 조금 굵고, 둘은 가늘다." },
                { who: "bom", text: "굵은 못은 우물 자리, 가는 못은 표시용이에요." },
                { who: "dogyeong", text: "우물 자리는 하나다. 잘못 박으면 세 집이 다 멀어진다." },
              ],
              found: "세 개의 못 — 굵은 못 하나가 우물 자리, 가는 못 둘은 표시용.",
            },
            {
              id: "lamps", x: 87, y: 45, label: "세 집의 등불", icon: "◉",
              lines: [
                { who: "narr", text: "세 집이 모두 등불을 켜 두었다. 물을 기다리는 불이다." },
                { who: "bom", text: "한 집도 불을 끄지 않았어요. 새벽까지 기다릴 거예요." },
                { who: "dogyeong", text: "기다리는 집이 셋이면, 답도 셋에게 같아야 한다." },
              ],
              found: "세 집의 등불 — 셋 다 켜져 있다. 새벽까지 기다린다.",
            },
          ],
          gate: {
            clues: ["tri", "marks", "song"],
            nudge: [
              { who: "dogyeong", text: "삼각형과 광장의 각 표시, 그리고 봄의 노래. 셋을 봐라." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "각의 검산", sub: "THE ANGLES", icon: "△",
            lead: "종이 삼각형과 광장의 각 표시를 검산합니다. 숫자만 적으세요. 180도와 360도, 두 개의 합만 씁니다.",
            steps: [
              {
                type: "fields",
                lead: "종이 삼각형 — 꼭지각이 40°다. 한 밑각은?",
                fields: [
                  { key: "a", label: "한 밑각 (°) — 숫자만", answer: Z("HA"), width: 3, example: "숫자만",
                    traps: {
                      [Z("EA")]: { who: "bom", text: "꼭지각 40을 밑각 자리에 그대로 넣었어요. 두 밑각은 180에서 40을 뺀 나머지를 나눠 가져요." },
                      [Z("BEA")]: { who: "dogyeong", text: "180에서 40을 뺀 데서 멈췄다. 140은 두 밑각을 합친 값이다. 하나는 그 반이다." },
                    } },
                ],
                wrong: { who: "dogyeong", text: "삼각형의 세 각을 다 더하면 180이다. 두 밑각은 같다." },
              },
              {
                type: "fields",
                lead: "이번엔 다른 종이 — 한 밑각이 65°인 이등변삼각형이다. 꼭지각은?",
                fields: [
                  { key: "b", label: "꼭지각 (°) — 숫자만", answer: Z("FA"), width: 3, example: "숫자만",
                    traps: {
                      [Z("GF")]: { who: "bom", text: "밑각 65를 그대로 꼭지각 자리에 넣으면 안 돼요. 꼭지각은 180에서 밑각 두 개를 뺀 나머지예요." },
                      [Z("BBF")]: { who: "dogyeong", text: "180에서 65를 한 번만 뺐다. 밑각은 두 개다." },
                    } },
                ],
                wrong: { who: "dogyeong", text: "밑각 두 개가 65씩이다. 130을 빼라." },
              },
              {
                type: "fields",
                lead: "광장의 네 번째 각 — 사각형의 세 각이 100°, 80°, 70°다. 나머지 한 각은?",
                fields: [
                  { key: "c", label: "나머지 한 각 (°) — 숫자만", answer: Z("BBA"), width: 3, example: "숫자만",
                    traps: {
                      [Z("CGA")]: { who: "dogyeong", text: "360에서 100도만 뺐다. 80도와 70도도 함께 빼야 나머지가 남는다." },
                      [Z("JA")]: { who: "bom", text: "90도를 답으로 적으면, 네 각이 다 90도인 사각형이 돼요. 여기는 100·80·70이 이미 있어요. 셋을 360에서 빼요." },
                    } },
                ],
                wrong: { who: "dogyeong", text: "사각형의 네 각을 다 더하면 360이다." },
              },
            ],
            wrong: { who: "dogyeong", text: "각의 합부터 확인해라. 삼각형은 180, 사각형은 360." },
            solveLines: [
              { who: "dogyeong", text: "70, 50, 110. 세 각이 맞는다." },
              { who: "bom", text: "빈 칸이 110도였어요. …지난 우물지기는 여기를 못 채웠네요." },
              { who: "narr", text: "(종이 삼각형의 두 밑각이 같은 크기로 빛난다. 두 집이 같은 거리에 있다는 뜻이다.)" },
            ],
            explanation: `
              <h4>삼각형과 사각형의 내각</h4>
              <p>삼각형의 세 내각의 합은 <b>180°</b>, 사각형의 네 내각의 합은 <b>360°</b>입니다.
              사각형은 대각선 하나로 삼각형 두 개로 나뉘기 때문에 180×2 = 360이 됩니다.</p>
              <ul>
                <li>이등변삼각형: 꼭지각 40° → (180 − 40) ÷ 2 = <b>70°</b> (두 밑각이 같다)</li>
                <li>한 밑각 65° → 180 − 65×2 = <b>50°</b> (밑각이 두 개)</li>
                <li>사각형 100° + 80° + 70° = 250° → 360 − 250 = <b>110°</b></li>
              </ul>
              <p>이등변삼각형에서 <b>두 변의 길이가 같으면 마주 보는 두 각도 같습니다.</b> 이 성질이 이 장 전체의 바탕입니다.</p>
              <p class="answer-line">정답 — 70° · 50° · 110°</p>`,
          },
          hints: [
            "삼각형 세 각의 합은 180도예요. 이등변삼각형은 두 밑각의 크기가 같고요.",
            "꼭지각 40도를 빼면 140도가 남아요. 그 140도는 두 밑각을 합친 값이에요.",
            "70, 50, 110이에요. 사각형은 삼각형 두 개로 나뉘니 합이 360도예요.",
          ],
          next: "s1r2",
        },

        /* ─────────────────────────── S1-R3 — 접는 방 ─────────────────────────── */
        {
          id: "s1r2", no: "03", name: "접는 방", nameEn: "THE FOLDING ROOM",
          topic: "수직이등분선 · 외심", clock: "23:26", bg: "./assets/img/room-fold.jpg",
          enter: [
            { who: "narr", text: "(접는 방. 벽마다 흰 종이가 걸려 있다. 바닥에 큰 종이 한 장이 펴져 있고, 세 귀퉁이에 표시가 있다.)" },
            { who: "dogyeong", text: "여기서 접는다. 꼭짓점을 겹치면, 그 사이가 접힌다." },
            { who: "bom", text: "접으면 선이 생겨요?" },
            { who: "dogyeong", text: "접힌 자리에만. 이 방의 규칙이다." },
            { who: "narr", text: "(종이 위에 A, B, C 세 표시가 있다. 세 집의 자리다.)" },
            { who: "bom", text: "세 집에서 똑같이 먼 자리를, 종이로 찾는다고요?" },
            { who: "dogyeong", text: "세 변을 접으면 접힌 선 세 개가 생긴다. 그 셋이 만나는 자리가 답이다." },
            { who: "bom", text: "왜요?" },
            { who: "dogyeong", text: "겹쳐서 접었으니, 그 선 위의 점은 양쪽 끝에서 같은 거리다. 세 번 접으면 셋 다 같아진다." },
            { who: "narr", text: "(봄이 종이를 두 손으로 누른다. 종이가 조금 눌린다.)" },
          ],
          hotspots: [
            {
              id: "sheets", x: 17, y: 30, label: "종이 세 장", icon: "▭",
              lines: [
                { who: "narr", text: "벽에 걸린 종이 세 장. 두 장은 이미 반쯤 접혀 있다." },
                { who: "dogyeong", text: "두 장은 지난번 우물지기가 접다 만 것이다. 한 장은 아직 아무 자국도 없다." },
                { who: "bom", text: "새 종이로 접어야 해요?" },
                { who: "dogyeong", text: "아니다. 자국이 있는 게 낫다. 어디서 틀렸는지 보인다." },
              ],
              found: "종이 세 장 — 두 장은 접다 만 자국, 한 장은 새것.",
            },
            {
              id: "corners", x: 55, y: 50, label: "꼭짓점 표시", icon: "▲",
              lines: [
                { who: "narr", text: "A, B, C. 세 표시가 종이 위에 있다. 세 집의 자리다." },
                { who: "dogyeong", text: "두 표시를 겹쳐 접으면 두 집 사이가 접힌다. 그 접힌 선은 두 집 한가운데를 지난다." },
                { who: "bom", text: "한가운데요?" },
                { who: "dogyeong", text: "정확히 한가운데다. 그리고 그 선은 두 집을 잇는 선과 수직이다." },
              ],
              found: "꼭짓점 표시 A·B·C — 두 개를 겹쳐 접으면, 그 사이의 수직이등분선이 접힌다.",
            },
            {
              id: "thickness", x: 31, y: 74, label: "종이 두께", icon: "◫",
              lines: [
                { who: "narr", text: "종이가 아주 두껍다. 접으면 자리가 살짝 올라온다." },
                { who: "bom", text: "두꺼워서 잘 안 접혀요." },
                { who: "dogyeong", text: "두꺼우면 자리가 남는다. 손으로 눌러야 정확해진다." },
              ],
              found: "종이 두께 — 접은 자리가 살짝 올라온다.",
            },
            {
              id: "nailmarks", x: 75, y: 64, label: "봄의 손톱 자국", icon: "❋",
              lines: [
                { who: "narr", text: "종이 가장자리에 손톱 자국이 여럿 있다. 같은 자리를 여러 번 눌렀다." },
                { who: "bom", text: "제가 눌러 봤어요. 어디에 박아야 할지 모르겠어서요." },
                { who: "dogyeong", text: "눌러 본 자리는 다 흩어져 있다. …찾는 방법이 없었으니까." },
              ],
              found: "봄의 손톱 자국 — 여러 번 눌러 봤지만 자리는 못 찾았다.",
            },
            {
              id: "ruler", x: 87, y: 82, label: "접는 자", icon: "▱",
              lines: [
                { who: "narr", text: "놋쇠 접는 자. 펴면 곧고, 접으면 짧아진다." },
                { who: "dogyeong", text: "자로는 선을 못 긋는다. 여기서 자는 접는 데만 쓴다." },
              ],
              found: "접는 자 — 이 방에서는 접는 데만 쓴다.",
            },
          ],
          gate: {
            clues: ["sheets", "corners", "nailmarks"],
            nudge: [
              { who: "dogyeong", text: "종이와 꼭짓점 표시, 그리고 봄이 눌러 본 자국. 셋을 봐라." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "꼭짓점을 겹쳐", sub: "THE FOLD", icon: "▲",
            lead: "꼭짓점 두 개를 차례로 눌러 겹쳐 접으세요. 세 변을 다 접으면 접힌 선 세 개가 만나는 자리에 못을 박습니다.",
            steps: [
              {
                type: "foldBisect",
                lead: "종이 위 A·B·C. 접을 꼭짓점 두 개를 골라 겹치세요. 세 변을 접하면 선 세 개가 만납니다.",
                tri: [[22, 26], [78, 20], [52, 82]],
                labels: ["A", "B", "C"],
                folds: 3,
                stake: true,
                foldPrompt: "접을 꼭짓점 두 개를 누르세요.",
                stakePrompt: "이제 세 접힌 선이 만나는 자리에 못을 박으세요. 종이를 누르면 그 자리에 못이 박힙니다.",
                sameV: { who: "bom", text: "같은 꼭짓점끼리는 겹칠 수 없어요. 두 집을 마주 붙여야 접혀요." },
                again: { who: "dogyeong", text: "그 변은 이미 접었다. 남은 변을 접어라." },
                stakeMiss: { who: "dogyeong", text: "세 선이 만나는 자리가 아니다. 세 꼭짓점까지의 거리가 다르다." },
                wrong: { who: "dogyeong", text: "겹쳐 접은 자리에서 다시 봐라." },
              },
              {
                type: "fields",
                lead: "세 접힌 선이 만난 자리를 O라 한다. O에서 A까지가 5라면, O에서 B까지는?",
                fields: [
                  { key: "ob", label: "O에서 B까지 — 숫자만", answer: Z("F"), width: 3, example: "숫자만",
                    traps: {
                      [Z("BA")]: { who: "dogyeong", text: "세 접힌 선이 만나는 자리는 세 꼭짓점에서 같은 거리다. 두 배가 아니다." },
                      [Z("CKF")]: { who: "bom", text: "반이 아니라 똑같은 거리예요. 세 집이 서운하지 않아야 하니까요." },
                    } },
                ],
                wrong: { who: "dogyeong", text: "수직이등분선 위의 점은 양쪽 끝에서 같은 거리다." },
              },
            ],
            wrong: { who: "dogyeong", text: "겹쳐 접은 선이 무엇을 같은 것으로 만드는지 다시 봐라." },
            solveLines: [
              { who: "dogyeong", text: "A도, B도, C도 5다. 세 집에서 같은 거리." },
              { who: "bom", text: "종이를 접었을 뿐인데… 정말 똑같아요." },
              { who: "narr", text: "(접힌 선 세 개가 한 점에서 만난다. 그 위로 희미한 원이 그려진다. 세 꼭짓점을 지나는 원이다.)" },
              { who: "dogyeong", text: "이 점을 외심이라 한다. 세 꼭짓점에서 같은 거리인 점이다." },
            ],
            explanation: `
              <h4>수직이등분선과 외심</h4>
              <p>두 점 A, B를 겹쳐 접으면, 접힌 선은 두 점을 잇는 선분의 <b>수직이등분선</b>이 됩니다.
              수직이등분선 위의 점은 <b>A에서도 B에서도 같은 거리</b>에 있습니다.</p>
              <p>세 변의 수직이등분선 세 개는 <b>한 점에서 만납니다.</b> 그 점은 세 꼭짓점에서 같은 거리에 있고,
              이 점을 <b>외심</b>이라고 합니다. 외심을 중심으로 세 꼭짓점을 지나는 원을 그릴 수 있습니다(외접원).</p>
              <p>OA = 5이면 OB = OC = <b>5</b>입니다. 거리가 하나면 셋이 다 정해집니다.</p>
              <p class="answer-line">정답 — 세 변의 수직이등분선의 교점 = 외심 · OB = 5</p>`,
          },
          hints: [
            "두 꼭짓점을 겹쳐 접으면, 접힌 선은 두 점의 한가운데를 지나고 두 점을 잇는 선과 수직이에요.",
            "그 선 위의 점은 두 점에서 같은 거리에 있어요. 세 변을 다 접하면 세 선이 한 점에서 만나요.",
            "그 점이 외심이에요. 세 꼭짓점에서 같은 거리이므로 OA가 5면 OB도 5예요.",
          ],
          next: "s1r3",
        },

        /* ─────────────────────────── S1-R4 — 각 접기 ─────────────────────────── */
        {
          id: "s1r3", no: "04", name: "각 접기", nameEn: "THE ANGLE FOLD",
          topic: "각의 이등분선 · 내심", clock: "23:42", bg: "./assets/img/room-angle.jpg",
          enter: [
            { who: "narr", text: "(각 접기. 같은 종이의 반대쪽 면이다. 세 각이 크게 그려져 있고, 옆에 납작한 쟁반이 놓여 있다.)" },
            { who: "bom", text: "이번엔 각이에요?" },
            { who: "dogyeong", text: "집에서가 아니라, 길에서 같은 거리다." },
            { who: "bom", text: "…길이요?" },
            { who: "dogyeong", text: "봄이 찾는 자리는 집들의 한가운데가 아니라, 길들이 만나는 모퉁이다." },
            { who: "dogyeong", text: "각을 반으로 접으면, 그 선 위의 점은 두 길에서 같은 거리다. 세 각을 접으면 셋 다 같아진다." },
            { who: "bom", text: "그 자리에 뭘 놓아요?" },
            { who: "dogyeong", text: "쟁반을 밀어 넣는다. 세 변에 다 닿는 자리가 그 자리다." },
            { who: "bom", text: "…집에 안 붙어 있으면, 물은 어디로 가요?" },
            { who: "dogyeong", text: "길로 간다. 길이 물을 나른다." },
          ],
          hotspots: [
            {
              id: "angles", x: 47, y: 45, label: "세 각이 그려진 종이", icon: "◺",
              lines: [
                { who: "narr", text: "큰 종이에 세 각이 그려져 있다. 각마다 두 변이 뻗어 있고, 사이가 벌어져 있다." },
                { who: "dogyeong", text: "세 각의 크기는 서로 다르다. 반으로 접는 자리는 각마다 하나씩이다." },
                { who: "bom", text: "각마다요?" },
                { who: "dogyeong", text: "각이 다르면 반도 다르다. 접는 자리는 각이 정한다." },
              ],
              found: "세 각이 그려진 종이 — 각마다 반으로 접는 자리가 하나씩 있다.",
            },
            {
              id: "tray", x: 79, y: 68, label: "쟁반", icon: "◯",
              lines: [
                { who: "narr", text: "납작한 놋쇠 쟁반. 뒤집으면 원이 된다. 지름이 적혀 있다." },
                { who: "bom", text: "이걸 우물 자리에 놓아요?" },
                { who: "dogyeong", text: "놓는다. 세 변에 다 닿아야 한다. 한 변이라도 뜨면 자리가 틀린 것이다." },
              ],
              found: "쟁반 — 뒤집으면 원. 세 변에 다 닿아야 한다.",
            },
            {
              id: "bomsWord", x: 19, y: 74, label: "봄의 말", icon: "❝",
              lines: [
                { who: "narr", text: "봄이 종이 가장자리에 손가락으로 글씨를 쓴다. '길에서 같은 거리.'" },
                { who: "bom", text: "우물지기는 길을 지켜요. 집이 아니라, 길이 물을 나르니까요." },
                { who: "dogyeong", text: "…그 말이 방금 이 방의 규칙과 같아졌다. 각의 이등분선이 그 뜻이다." },
              ],
              found: "봄의 말 — '길에서 같은 거리.' 길이 물을 나른다.",
            },
            {
              id: "creases", x: 31, y: 33, label: "접힌 각", icon: "◹",
              lines: [
                { who: "narr", text: "가장 큰 각에 접힌 자국이 하나 있다. 살짝 비껴가 있다." },
                { who: "dogyeong", text: "지난번 우물지기가 접은 자리다. 반이 아니다. 한쪽이 3도쯤 크다." },
                { who: "bom", text: "3도만 틀려도 안 되나요?" },
                { who: "dogyeong", text: "3도면 세 걸음 어긋난다. 우물은 정확해야 한다." },
              ],
              found: "접힌 각 — 지난번 자국은 반이 아니다. 한쪽이 3도쯤 크다.",
            },
            {
              id: "stake3", x: 62, y: 18, label: "못 세 개", icon: "◈",
              lines: [
                { who: "narr", text: "광장에서 가져온 못 세 개. 아직 하나도 박히지 않았다." },
                { who: "dogyeong", text: "이번엔 굵은 못 하나만 박는다. 나머지 둘은 표시다." },
              ],
              found: "못 세 개 — 굵은 못 하나만 박는다.",
            },
          ],
          gate: {
            clues: ["angles", "tray", "bomsWord"],
            nudge: [
              { who: "dogyeong", text: "세 각과 쟁반, 그리고 봄의 말. 셋을 봐라." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "쟁반을 밀어 넣는다", sub: "THE TRAY", icon: "◯",
            lead: "세 각을 반으로 접어 이등분선을 만들고, 쟁반을 밀어 넣어 세 변에 다 닿게 하세요.",
            steps: [
              {
                type: "foldAngle",
                lead: "각마다 종이의 한 변을 접어 다른 변과 겹치게 하세요. 두 반쪽 각이 같아지는 자리가 접힌 선입니다.",
                tri: [[16, 22], [84, 26], [56, 84]],
                labels: ["A", "B", "C"],
                foldPrompt: "접는 양을 끌어 두 반쪽 각을 같게 만드세요.",
              },
              {
                type: "tray",
                lead: "접힌 선 세 개가 만난 자리에 쟁반을 밀어 넣으세요. 쟁반이 세 변에 모두 닿아야 합니다.",
                tri: [[16, 22], [84, 26], [56, 84]],
                labels: ["A", "B", "C"],
                tol: 3,
                miss: { who: "dogyeong", text: "세 변까지의 거리가 같지 않다. 쟁반이 한 변에서 뜨거나 파고들었다." },
                wrong: { who: "bom", text: "…아직 한 변이 안 닿았어요." },
              },
              {
                type: "fields",
                lead: "쟁반이 세 변에 다 닿았다. 쟁반(내접원)의 반지름이 3이라면, 내심에서 세 변까지의 거리는?",
                fields: [
                  { key: "d", label: "내심에서 변까지의 거리 — 숫자만", answer: Z("D"), width: 3, example: "숫자만",
                    traps: {
                      [Z("G")]: { who: "bom", text: "반지름은 중심에서 원 위까지예요. 그게 변까지의 거리예요." },
                      [Z("BKF")]: { who: "dogyeong", text: "반지름의 반이 아니다. 중심에서 변까지가 반지름이다. 원이 변에 닿으니까." },
                    } },
                ],
                wrong: { who: "dogyeong", text: "원이 변에 닿으면, 중심에서 변까지가 반지름이다." },
              },
            ],
            wrong: { who: "dogyeong", text: "접힌 선이 무엇을 같은 것으로 만드는지 다시 봐라. 두 변까지의 거리다." },
            solveLines: [
              { who: "dogyeong", text: "세 변까지 3, 3, 3. 쟁반이 다 닿았다." },
              { who: "bom", text: "세 길에서 다 똑같이… 3이에요." },
              { who: "narr", text: "(쟁반이 세 변에 동시에 닿는다. 접힌 선 세 개가 한 점에서 만나고, 그 점에서 세 변으로 수선이 내려간다.)" },
              { who: "dogyeong", text: "이 점을 내심이라 한다. 세 변에서 같은 거리인 점이다." },
            ],
            explanation: `
              <h4>각의 이등분선과 내심</h4>
              <p>각의 두 변이 겹치도록 접으면, 접힌 선은 그 각의 <b>이등분선</b>이 됩니다.
              각의 이등분선 위의 점은 <b>두 변에서 같은 거리</b>에 있습니다.</p>
              <p>세 각의 이등분선도 <b>한 점에서 만납니다.</b> 그 점은 세 변에서 같은 거리에 있고, <b>내심</b>이라고 합니다.
              내심을 중심으로 세 변에 닿는 원을 그릴 수 있습니다(내접원).</p>
              <p>반지름이 3이면 내심에서 세 변까지의 거리도 모두 <b>3</b>입니다. 외심은 꼭짓점까지, 내심은 변까지 같은 거리입니다.</p>
              <p class="answer-line">정답 — 세 각의 이등분선의 교점 = 내심 · 거리 3</p>`,
          },
          hints: [
            "각의 두 변을 겹치게 접으면, 접힌 선이 그 각을 반으로 나눠요. 그 선이 각의 이등분선이에요.",
            "각의 이등분선 위의 점은 두 변에서 같은 거리에 있어요. 세 각을 다 접으면 세 선이 한 점에서 만나요.",
            "그 점이 내심이고, 세 변에서 같은 거리예요. 원이 변에 닿으면 중심에서 변까지가 반지름이에요.",
          ],
          next: "s1r4",
        },

        /* ─────────────────────────── S1-R5 — 우물 금고 ─────────────────────────── */
        {
          id: "s1r4", no: "05", name: "우물 금고", nameEn: "THE WELL VAULT",
          topic: "평행사변형의 성질 · 삼각형의 내각", clock: "23:54", bg: "./assets/img/room-wellvault.jpg",
          enter: [
            { who: "narr", text: "(우물. 뚜껑이 무겁게 덮여 있다. 뚜껑에는 각 두 개가 새겨져 있고, 가운데 다이얼이 있다.)" },
            { who: "bom", text: "여기예요. 이 뚜껑이 마지막이에요." },
            { who: "dogyeong", text: "65도, 50도. 나머지 한 각을 넣으라고 적혀 있다." },
            { who: "bom", text: "그게 뚜껑 번호예요?" },
            { who: "dogyeong", text: "그렇다. 세 각의 합은 180이다. 하나가 남았다." },
            { who: "narr", text: "(뚜껑 옆에 사각형 표시가 새겨져 있다. 평행한 변 두 쌍, 그리고 한 각 70도.)" },
            { who: "dogyeong", text: "이건 금고가 아니라 확인 문제다. 옆에 적힌 각부터 맞춘다." },
            { who: "narr", text: "(두레박이 뚜껑 옆에 걸려 있다. 두레박에 붙은 거울 조각이 등불을 받는다.)" },
            { who: "bom", text: "거울은 지금 보지 마세요. …자정이 코앞이에요." },
          ],
          hotspots: [
            {
              id: "lid", x: 49, y: 50, label: "뚜껑의 두 각", icon: "▲",
              lines: [
                { who: "narr", text: "쇠 뚜껑에 삼각형이 새겨져 있고, 두 각에 65와 50이 적혀 있다. 세 번째 자리는 비어 있다." },
                { who: "dogyeong", text: "비어 있는 자리에 다이얼 번호를 맞춘다." },
                { who: "bom", text: "65랑 50이면… 남는 게 하나예요." },
              ],
              found: "뚜껑의 두 각 — 65°와 50°, 세 번째 자리가 비어 있다.",
            },
            {
              id: "mirror", x: 77, y: 36, label: "두레박 거울", icon: "◍",
              lines: [
                { who: "narr", text: "두레박 옆면의 거울 조각. 등불을 받아 뚜껑 위에 반점을 만든다." },
                { who: "dogyeong", text: "글씨가 비친다. …활자가 아니다. 손으로 쓴 것이다." },
                { who: "bom", text: "지금은 안 돼요. 뚜껑부터 열어야 해요. 물이 있어야 비쳐요." },
              ],
              found: "두레박 거울 — 손글씨가 흐릿하게 비친다. 활자가 아니다.",
            },
            {
              id: "paths", x: 17, y: 63, label: "세 길", icon: "⑂",
              lines: [
                { who: "narr", text: "우물에서 세 갈래 길이 뻗어 있다. 길 끝에 집이 하나씩 있다." },
                { who: "bom", text: "길이 셋이에요. 집도 셋이고요." },
                { who: "dogyeong", text: "우물은 길 위에 있다. 집에 붙어 있지 않다." },
              ],
              found: "세 길 — 우물에서 세 갈래. 우물은 집이 아니라 길 위에 있다.",
            },
            {
              id: "dial", x: 41, y: 66, label: "뚜껑 다이얼", icon: "◎",
              lines: [
                { who: "narr", text: "다이얼에는 0부터 9까지. 두 자리를 맞출 수 있다." },
                { who: "dogyeong", text: "두 자리다. 나머지 각이 두 자리라는 뜻이다." },
              ],
              found: "뚜껑 다이얼 — 두 자리.",
            },
            {
              id: "bomsLast", x: 66, y: 76, label: "봄의 마지막 말", icon: "❝",
              lines: [
                { who: "narr", text: "봄이 두레박 줄을 감는다. 손이 조금 떨린다." },
                { who: "bom", text: "우물이 서면, 세 집이 다 물을 길어요. 한 집만 길면 안 돼요." },
                { who: "dogyeong", text: "안다. 그게 이 방의 전부다." },
              ],
              found: "봄의 마지막 말 — 한 집만 길면 안 된다. 셋이 다 같아야 한다.",
            },
          ],
          gate: {
            clues: ["lid", "mirror", "paths"],
            nudge: [
              { who: "dogyeong", text: "뚜껑의 두 각과 거울, 그리고 세 길. 셋을 봐라." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "우물 금고", sub: "THE WELL VAULT", icon: "◎",
            lead: "뚜껑 옆의 사각형 표시부터 맞추고, 마지막으로 삼각형의 나머지 각을 다이얼에 넣으세요.",
            steps: [
              {
                type: "choice",
                lead: "뚜껑 옆의 사각형 — 두 쌍의 대변이 평행한 평행사변형이고, 한 각이 70°다. 이웃한 각은?",
                prompt: "평행사변형에서 한 각이 70°일 때, 이웃한 각의 크기는?",
                options: [
                  { text: "110° — 이웃한 두 각을 더하면 180°다", ok: true },
                  { text: "70° — 평행사변형은 이웃한 각도 같다", who: "bom", feedback: "마주 보는 각이 같아요. 옆에 붙은 각은 달라야 해요." },
                  { text: "140° — 두 배로 늘어난다", who: "dogyeong", feedback: "이웃한 각과 더하면 180이어야 한다. 140이면 210이 된다." },
                  { text: "20° — 90도에서 70도를 뺀다", who: "dogyeong", feedback: "여기는 직사각형이 아니다. 이웃한 각의 합이 180이다." },
                ],
              },
              {
                type: "dial",
                lead: "뚜껑의 삼각형 — 두 각이 65°와 50°다. 나머지 한 각을 다이얼에 넣으세요.",
                prompt: "나머지 각을 두 자리로 맞추세요.",
                digits: 2,
                answer: Z("GF"),
                traps: [
                  { v: Z("BBF"), who: "dogyeong", text: "둘을 더했다. 65와 50을 더한 값이다. 180에서 빼야 한다." },
                  { v: Z("BDA"), who: "dogyeong", text: "50만 뺐다. 65도 빼야 나머지가 남는다." },
                ],
                wrong: { who: "dogyeong", text: "삼각형의 세 각을 다 더하면 180이다. 두 개를 빼라." },
              },
            ],
            wrong: { who: "dogyeong", text: "각의 합을 다시 확인해라. 사각형은 360, 삼각형은 180." },
            solveLines: [
              { who: "dogyeong", text: "110, 그리고 65." },
              { who: "narr", text: "(다이얼이 두 번 돌아간다. 뚜껑이 무겁게 열리고, 아래에서 물소리가 올라온다.)" },
              { who: "bom", text: "…열렸어요. 물이, 있어요." },
              { who: "narr", text: "(세 갈래 길로 물이 번진다. 집집마다 등불이 한 번씩 흔들린다.)" },
            ],
            explanation: `
              <h4>평행사변형과 삼각형의 내각</h4>
              <p>평행사변형은 두 쌍의 대변이 평행한 사각형입니다. 마주 보는 각은 같고, <b>이웃한 두 각의 합은 180°</b>입니다.
              한 각이 70°이면 이웃한 각은 180 − 70 = <b>110°</b>입니다.</p>
              <p>삼각형의 세 각의 합은 180°이므로, 65°와 50°가 주어지면 180 − (65 + 50) = <b>65°</b>입니다.</p>
              <p>두 각이 65°로 같으니, 이 삼각형은 이등변삼각형입니다. 마주 보는 두 변의 길이가 같습니다.</p>
              <p class="answer-line">정답 — 110° · 나머지 각 65°</p>`,
          },
          hints: [
            "평행사변형에서 이웃한 두 각은 한 직선 위에 나란히 있어요. 그래서 합이 180도예요.",
            "한 각이 70도면 이웃한 각은 180에서 70을 뺀 값이에요. 그다음은 삼각형이에요. 두 각의 합을 180에서 빼세요.",
            "이웃한 각은 110도예요. 뚜껑의 삼각형은 65 + 50 = 115를 180에서 빼면 나머지가 65도예요. 두 각이 같으니 이등변삼각형이에요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "normal",
        label: "NORMAL ENDING · 일반 엔딩",
        title: "세 집에 물이 흐른다",
        bg: "./assets/img/ending-normal-1.jpg",
        cuts: [
          { bg: "./assets/img/ending-normal-1.jpg", caption: "우물이 열렸다. 세 갈래 길로 물이 번진다." },
          { bg: "./assets/img/ending-normal-2.jpg", caption: "세 집이 다 물을 길었다. 마지막 줄은 비어 있다." },
        ],
        letterTitle: "봄의 쪽지",
        letter: [
          "도경 씨. 저는 열두 해 동안 우물 하나를 지켰어요.",
          "집에서 가까운 자리만 찾았어요. 그래서 한 집은 늘 서운했어요.",
          "",
          "오늘은 셋이 다 똑같이 멀어요.",
          "그런데 아무도 화내지 않았어요.",
          "",
          "— 봄",
        ],
        note: "뚜껑의 각은 맞췄다. 그런데 봄은 마지막에 '길에서'라고 말했다. 그리고 거울 조각의 글씨는 활자가 아니었다. 2단계에서 그 두 가지가 뒤집힙니다.",
        outro: "우물이 섰다. 자정이 지나고, 세 집이 물을 길었다. 6장에는 한 줄이 비어 있다.",
      },
      recap: [
        { title: "삼각형의 내각", body: "세 각의 합은 180°. 두 각을 알면 나머지 하나가 정해진다." },
        { title: "이등변삼각형", body: "두 변이 같으면 두 밑각이 같다. 꼭지각 40° → 밑각 70°." },
        { title: "사각형의 내각", body: "네 각의 합은 360°. 삼각형 두 개로 나뉘기 때문이다." },
        { title: "수직이등분선 · 외심", body: "두 점을 겹쳐 접으면 수직이등분선. 세 변의 것이 만나면 외심, 세 꼭짓점에서 같은 거리." },
        { title: "각의 이등분선 · 내심", body: "각을 반으로 접으면 이등분선. 세 각의 것이 만나면 내심, 세 변에서 같은 거리." },
      ],
    },

    2: {
      key: 2,
      label: "STAGE 2",
      name: "심화 · 다시 읽는 밤",
      shortName: "다시 읽는 밤",
      tagline: "오개념·실수 함정 → 진엔딩",
      start: { kicker: "STAGE 2 · 23:44", name: "우물 둘레", topic: "외심과 내심 · 무엇이 같은가" },
      finale: { kicker: "TRUE · 00:00", name: "세 집에 똑같이 가까운 자리", topic: "길이 물을 나른다" },
      rooms: [
        /* ─────────────────────────── S2-R1 ─────────────────────────── */
        {
          id: "s2r1", no: "01", name: "우물 둘레", nameEn: "AROUND THE WELL",
          topic: "외심과 내심의 구별", clock: "23:44", bg: "./assets/img/room-square.jpg",
          enter: [
            { who: "narr", text: "(같은 광장. 물은 흐르는데, 길이 하나만 젖어 있다. 나머지 두 길은 마른 채다.)" },
            { who: "dogyeong", text: "다시 읽는 밤이다. 이 장은 아직 닫히지 않았다." },
            { who: "bom", text: "…한 집만 물이 와요. 왜요?" },
            { who: "dogyeong", text: "외심은 세 꼭짓점에서 같은 거리였다. 집에서 같은 거리다." },
            { who: "bom", text: "그럼 다 좋은 거 아니에요?" },
            { who: "dogyeong", text: "물은 집으로 가지 않는다. 길로 간다. 길이 물을 나른다." },
            { who: "narr", text: "(마른 두 길을 따라가 보니, 길과 우물 사이가 조금씩 다르다.)" },
            { who: "dogyeong", text: "같아야 하는 것은, 꼭짓점까지가 아니라 변까지다." },
          ],
          hotspots: [
            {
              id: "wetPath", x: 24, y: 66, label: "젖은 길", icon: "⑂",
              lines: [
                { who: "narr", text: "세 길 중 하나만 젖어 있다. 나머지 둘은 발자국도 없다." },
                { who: "bom", text: "물이 한 길로만 갔어요." },
                { who: "dogyeong", text: "우물이 길에서 같은 거리에 있지 않다는 뜻이다." },
              ],
              found: "젖은 길 — 세 길 중 하나만 젖었다. 우물이 길에서 같은 거리가 아니다.",
            },
            {
              id: "homeDots", x: 52, y: 40, label: "세 집 자리", icon: "●",
              lines: [
                { who: "narr", text: "세 집이 점으로 찍혀 있다. 우물에서 셋까지의 거리는 같다." },
                { who: "dogyeong", text: "여기까지는 맞게 했다. 외심은 세 점에서 같은 거리다." },
                { who: "bom", text: "그런데 왜 물이 안 가요?" },
                { who: "dogyeong", text: "집은 점이 아니다. 길은 선이다. 점과 선은 다른 문제다." },
              ],
              found: "세 집 자리 — 우물에서 세 점까지는 같은 거리. 하지만 길은 선이다.",
            },
            {
              id: "reread", x: 76, y: 58, label: "다시 읽은 줄", icon: "▤",
              lines: [
                { who: "narr", text: "종이 귀퉁이에 손글씨가 있다. '세 길에서 같은 거리.'" },
                { who: "dogyeong", text: "…1단계에서 나는 이 줄을 '세 집에서'로 읽었다." },
                { who: "bom", text: "글씨가 달라요? 이건 손으로 쓴 거예요." },
                { who: "dogyeong", text: "활자가 아니다. 누가 손으로 썼다." },
              ],
              found: "다시 읽은 줄 — '세 길에서 같은 거리.' 활자가 아닌 손글씨.",
            },
            {
              id: "trayHit", x: 41, y: 74, label: "쟁반 자국", icon: "◯",
              lines: [
                { who: "narr", text: "쟁반을 눌렀던 자국이 남아 있다. 한 변에서 살짝 떠 있다." },
                { who: "dogyeong", text: "쟁반이 한 변에서 떴다. 그러면 그 길로는 물이 안 간다." },
              ],
              found: "쟁반 자국 — 한 변에서 살짝 떠 있다.",
            },
            {
              id: "bucket2", x: 87, y: 36, label: "두레박의 거울", icon: "◍",
              lines: [
                { who: "narr", text: "물이 생기자 거울 조각이 달라졌다. 글씨가 조금 더 보인다." },
                { who: "dogyeong", text: "…'누구도 뒤에 남지 않는다.' 그 뒤가 지워져 있다." },
                { who: "bom", text: "그 문장, 어디서 봤어요?" },
              ],
              found: "두레박의 거울 — '누구도 뒤에 남지 않는다.' 뒤가 지워져 있다.",
            },
          ],
          gate: {
            clues: ["wetPath", "homeDots", "reread"],
            nudge: [
              { who: "dogyeong", text: "젖은 길과 세 집 자리, 그리고 다시 읽은 줄. 셋을 봐라." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "무엇이 같은가", sub: "WHAT IS EQUAL", icon: "◯",
            lead: "1단계에서 맞춘 자리를 다시 봅니다. 같은 거리의 대상이 꼭짓점인지 변인지가 이 방의 전부입니다.",
            steps: [
              {
                type: "choice",
                lead: "세 변에서 같은 거리에 있는 점은 무엇인가?",
                prompt: "세 변에 이르는 거리가 모두 같은 점은?",
                options: [
                  { text: "내심 — 세 각의 이등분선이 만나는 점", ok: true },
                  { text: "외심 — 세 변의 수직이등분선이 만나는 점", who: "bom", feedback: "외심은 꼭짓점에서 같은 거리예요. 변까지는 아니에요." },
                  { text: "무게중심 — 세 중선이 만나는 점", who: "dogyeong", feedback: "무게중심은 세 변까지 같은 거리가 아니다. 중선의 교점일 뿐이다." },
                  { text: "꼭짓점 — 세 변이 만나는 점", who: "dogyeong", feedback: "꼭짓점은 한 변에서는 거리가 0이고, 다른 변에서는 아니다." },
                ],
              },
              {
                type: "choice",
                lead: "길이 모퉁이를 만든다. 직각삼각형의 외심은 어디에 있는가?",
                prompt: "직각삼각형에서 외심의 위치는?",
                options: [
                  { text: "빗변의 중점 — 빗변 위에 있다", ok: true },
                  { text: "직각인 꼭짓점 — 직각이 가장 크니까", who: "bom", feedback: "직각 꼭짓점에서 세 꼭짓점까지는 거리가 다 달라요." },
                  { text: "삼각형 안쪽 깊은 곳", who: "dogyeong", feedback: "예각삼각형은 안쪽이다. 직각삼각형은 빗변 위, 둔각삼각형은 밖이다." },
                  { text: "삼각형 바깥", who: "dogyeong", feedback: "바깥에 있는 것은 둔각삼각형의 외심이다. 직각은 경계, 빗변의 중점이다." },
                ],
              },
            ],
            wrong: { who: "dogyeong", text: "같은 거리의 대상이 무엇인지부터 확인해라. 점인가, 선인가." },
            solveLines: [
              { who: "dogyeong", text: "변에서 같은 거리는 내심. 꼭짓점에서 같은 거리는 외심." },
              { who: "bom", text: "그럼 우물은… 길에서 같은 거리니까, 내심 자리였네요." },
              { who: "narr", text: "(쟁반 자국이 종이 위에서 미끄러진다. 마른 두 길 쪽으로 조금씩 움직인다.)" },
            ],
            explanation: `
              <h4>외심과 내심은 무엇이 같은가</h4>
              <ul>
                <li><b>외심</b> — 세 변의 수직이등분선의 교점. 세 <b>꼭짓점</b>에서 같은 거리. 외접원의 중심.</li>
                <li><b>내심</b> — 세 각의 이등분선의 교점. 세 <b>변</b>에서 같은 거리. 내접원의 중심.</li>
              </ul>
              <p>직각삼각형의 외심은 항상 <b>빗변의 중점</b>입니다. 빗변을 지름으로 하는 원이 세 꼭짓점을 지나기 때문입니다.
              둔각삼각형이면 외심은 삼각형 <b>바깥</b>에 있습니다.</p>
              <p>집(점)에서 같은 거리면 외심, 길(선)에서 같은 거리면 내심입니다. 문제가 무엇을 같은 거리로 두는지가 답을 바꿉니다.</p>
              <p class="answer-line">정답 — 내심 · 빗변의 중점</p>`,
          },
          hints: [
            "외심은 꼭짓점에서, 내심은 변에서 같은 거리예요. 무엇이 같은 거리인지 먼저 보세요.",
            "직각삼각형을 그리고 빗변을 지름으로 하는 원을 떠올려 보세요. 세 꼭짓점이 그 원 위에 있어요.",
            "그래서 직각삼각형의 외심은 빗변의 중점이에요. 세 변에서 같은 거리인 점은 내심이고요.",
          ],
          next: "s2r2",
        },

        /* ─────────────────────────── S2-R2 ─────────────────────────── */
        {
          id: "s2r2", no: "02", name: "길 모퉁이", nameEn: "THE CORNER",
          topic: "평행사변형의 조건 · 사각형의 포함관계", clock: "23:52", bg: "./assets/img/room-crossroad.jpg",
          enter: [
            { who: "narr", text: "(길 모퉁이. 세 길이 한 점에서 만난다. 바닥에 사각형이 크게 그어져 있다.)" },
            { who: "dogyeong", text: "쟁반을 이 자리로 옮겼다. 그런데 이 자리를 지키는 표시가 사각형이다." },
            { who: "bom", text: "사각형이요?" },
            { who: "dogyeong", text: "길 네 개가 만드는 사각형이다. 이게 평행사변형이어야 자리가 안 흔들린다." },
            { who: "bom", text: "평행사변형이 뭐예요?" },
            { who: "dogyeong", text: "두 쌍의 대변이 서로 평행한 사각형이다. …조건을 하나라도 빼면 다른 도형이 된다." },
            { who: "narr", text: "(바닥의 사각형 중 하나가 조금 비뚤어져 있다. 한 쌍만 평행하다.)" },
          ],
          hotspots: [
            {
              id: "skew", x: 35, y: 68, label: "비뚤어진 사각형", icon: "▱",
              lines: [
                { who: "narr", text: "한 쌍의 대변만 평행한 사각형. 반대쪽 두 변은 벌어져 있다." },
                { who: "dogyeong", text: "이건 사다리꼴이다. 평행사변형이 아니다." },
                { who: "bom", text: "한 쌍만 평행해도 안 돼요?" },
                { who: "dogyeong", text: "안 된다. 그럼 마주 보는 각이 같아지지 않는다." },
              ],
              found: "비뚤어진 사각형 — 한 쌍만 평행. 사다리꼴이지 평행사변형이 아니다.",
            },
            {
              id: "diagonals", x: 58, y: 48, label: "두 대각선", icon: "╳",
              lines: [
                { who: "narr", text: "사각형의 두 대각선이 그어져 있다. 한가운데서 서로를 반으로 나눈다." },
                { who: "dogyeong", text: "두 대각선이 서로를 이등분한다. 이건 평행사변형이 되는 조건이다." },
              ],
              found: "두 대각선 — 서로를 이등분한다. 평행사변형이 되는 조건.",
            },
            {
              id: "diamondMark", x: 74, y: 70, label: "마름모 표시", icon: "◇",
              lines: [
                { who: "narr", text: "네 변의 길이가 같은 사각형이 그려져 있다. 각은 직각이 아니다." },
                { who: "bom", text: "이건 정사각형이에요?" },
                { who: "dogyeong", text: "네 변이 같으면 마름모다. 정사각형이 되려면 각이 직각이라는 조건이 하나 더 붙는다." },
              ],
              found: "마름모 표시 — 네 변이 같다. 각은 직각이 아니다.",
            },
            {
              id: "signpost", x: 21, y: 34, label: "길 표지", icon: "▤",
              lines: [
                { who: "narr", text: "표지에 세 길의 이름이 적혀 있다. 맨 아래 줄이 긁혀 있다." },
                { who: "dogyeong", text: "긁힌 줄은 '길이 셋이면, 자리도 하나'다. 이 장의 문장이다." },
              ],
              found: "길 표지 — '길이 셋이면, 자리도 하나.' 아래 줄이 긁혀 있다.",
            },
            {
              id: "wetBoth", x: 47, y: 22, label: "젖은 두 길", icon: "⑂",
              lines: [
                { who: "narr", text: "아까 마르던 두 길이 조금씩 젖기 시작했다." },
                { who: "bom", text: "물이 오고 있어요. 아직 한 길은 말라요." },
                { who: "dogyeong", text: "사각형을 바로잡으면 셋이 다 젖는다." },
              ],
              found: "젖은 두 길 — 사각형을 바로잡으면 셋이 다 젖는다.",
            },
          ],
          gate: {
            clues: ["skew", "diagonals", "diamondMark"],
            nudge: [
              { who: "dogyeong", text: "비뚤어진 사각형과 두 대각선, 마름모 표시. 셋을 봐라." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "사각형 세 조건", sub: "THREE CONDITIONS", icon: "▱",
            lead: "평행사변형이 되는 조건과, 사각형 사이의 포함관계를 확인합니다.",
            steps: [
              {
                type: "choice",
                lead: "한 쌍의 대변이 평행하고, 그 길이가 같다. 이 사각형은?",
                prompt: "한 쌍의 대변이 평행하고 길이가 같으면?",
                options: [
                  { text: "평행사변형이다 — 나머지 한 쌍도 평행해진다", ok: true },
                  { text: "사다리꼴일 뿐이다 — 한 쌍만 평행하니까", who: "bom", feedback: "길이까지 같으면 반대쪽도 평행해져요. 사다리꼴에서 한 걸음 더 간 거예요." },
                  { text: "직사각형이다 — 평행하면 각이 직각이 된다", who: "dogyeong", feedback: "평행하다고 각이 직각이 되지는 않는다. 직각은 따로 붙는 조건이다." },
                  { text: "알 수 없다 — 각을 알아야 한다", who: "dogyeong", feedback: "각을 몰라도 된다. 평행과 길이만으로 정해진다." },
                ],
              },
              {
                type: "choice",
                lead: "두 대각선이 서로를 이등분한다. 이 사각형은?",
                prompt: "두 대각선이 서로를 이등분하면?",
                options: [
                  { text: "평행사변형이다", ok: true },
                  { text: "마름모다 — 대각선이 반으로 나뉘니까", who: "dogyeong", feedback: "서로를 이등분하는 것만으로는 마름모가 아니다. 마름모는 네 변이 같아야 한다." },
                  { text: "직사각형이다 — 대각선이 같으니까", who: "bom", feedback: "대각선이 서로를 이등분하는 것과 두 대각선의 길이가 같은 것은 다른 조건이에요." },
                  { text: "아무것도 정해지지 않는다", who: "dogyeong", feedback: "정해진다. 그게 평행사변형이 되는 조건 중 하나다." },
                ],
              },
              {
                type: "choice",
                lead: "바닥의 마름모. 네 변의 길이가 같다. 이 도형은 정사각형인가?",
                prompt: "마름모는 정사각형인가?",
                options: [
                  { text: "아니다 — 각이 직각이라는 조건이 더 있어야 한다", ok: true },
                  { text: "그렇다 — 네 변이 같으면 정사각형이다", who: "bom", feedback: "네 변이 같아도 각이 비뚤면 마름모예요. 정사각형은 거기에 직각이 붙어요." },
                  { text: "그렇다 — 마름모는 정사각형의 다른 이름이다", who: "dogyeong", feedback: "이름이 다르면 조건이 다르다. 정사각형이 마름모에 조건 하나를 더한 것이다." },
                  { text: "알 수 없다 — 그림을 봐야 한다", who: "dogyeong", feedback: "그림 없이도 안다. 각이 직각이라는 조건이 있는지가 답을 정한다." },
                ],
              },
            ],
            wrong: { who: "dogyeong", text: "조건을 하나씩 세어라. 평행, 길이, 이등분, 직각." },
            solveLines: [
              { who: "dogyeong", text: "평행사변형이 되는 조건은 여럿이다. 하나만 보고 단정하면 사다리꼴이 된다." },
              { who: "bom", text: "마름모는 정사각형이 아니에요. …비슷하게 생겼는데요." },
              { who: "narr", text: "(바닥의 사각형이 반듯해진다. 세 번째 길에 물이 닿는다. 물소리가 조금 커진다.)" },
            ],
            explanation: `
              <h4>평행사변형이 되는 조건</h4>
              <p>다음 중 하나만 성립해도 평행사변형입니다.</p>
              <ul>
                <li>두 쌍의 대변이 각각 평행하다</li>
                <li>두 쌍의 대변의 길이가 각각 같다</li>
                <li><b>한 쌍의 대변이 평행하고 그 길이가 같다</b></li>
                <li>두 대각선이 서로를 이등분한다</li>
              </ul>
              <p>주의 — <b>한 쌍만 평행하면 사다리꼴</b>이고, 대각선이 서로를 이등분해도 마름모가 되지는 않습니다.
              마름모는 ‛네 변의 길이가 같은’ 조건이 따로 필요합니다.</p>
              <p>정사각형은 <b>마름모 + 직각</b>입니다. 그래서 정사각형은 마름모이지만, 마름모가 모두 정사각형은 아닙니다.</p>
              <p class="answer-line">정답 — 평행사변형 · 평행사변형 · 아니다</p>`,
          },
          hints: [
            "평행사변형이 되는 조건은 네 가지예요. 한 쌍의 대변이 '평행하고 길이도 같으면' 그중 하나예요.",
            "두 대각선이 서로를 이등분해도 평행사변형이에요. 하지만 그것만으로 마름모가 되지는 않아요.",
            "마름모에 '각이 직각'이라는 조건이 더 붙어야 정사각형이에요. 그래서 마름모가 모두 정사각형은 아니에요.",
          ],
          next: "s2r3",
        },

        /* ─────────────────────────── S2-R3 — 변형 방 ─────────────────────────── */
        {
          id: "s2r3", no: "03", name: "변형 방", nameEn: "THE SECOND FOLD",
          topic: "이등변삼각형의 각 · 다시 접기", clock: "23:56", bg: "./assets/img/room-fold.jpg",
          enter: [
            { who: "narr", text: "(접는 방. 종이가 새것으로 바뀌어 있다. 꼭짓점 표시도 자리가 달라졌다.)" },
            { who: "dogyeong", text: "같은 방인데 종이가 다르다. 꼭지각이 30도다." },
            { who: "bom", text: "아까는 40도였는데요." },
            { who: "dogyeong", text: "숫자가 바뀌면 답도 바뀐다. 접는 방법은 그대로다." },
            { who: "bom", text: "…방법은 안 바뀌어요?" },
            { who: "dogyeong", text: "안 바뀐다. 꼭짓점을 겹치고, 선이 만나는 자리에 못을 박는다. 그게 전부다." },
          ],
          hotspots: [
            {
              id: "newTri", x: 27, y: 56, label: "새 종이", icon: "△",
              lines: [
                { who: "narr", text: "새 종이. 꼭지각이 30도로 적혀 있고, 두 변에 같은 표시가 있다." },
                { who: "dogyeong", text: "이등변삼각형이다. 두 밑각은 같다." },
                { who: "bom", text: "각이 작아졌어요. 밑각은 커지나요?" },
                { who: "dogyeong", text: "커진다. 180에서 뺀 나머지를 둘로 나누니까." },
              ],
              found: "새 종이 — 꼭지각 30°, 두 변의 길이가 같다.",
            },
            {
              id: "oldCrease", x: 72, y: 40, label: "지난 종이의 자국", icon: "◈",
              lines: [
                { who: "narr", text: "구겨진 종이 한 장이 구석에 있다. 아까 접었던 종이다." },
                { who: "dogyeong", text: "지난번엔 꼭지각이 40이었다. 자국이 남아 있다." },
                { who: "bom", text: "지난 자국을 그대로 쓰면 안 돼요?" },
                { who: "dogyeong", text: "각이 다르니 안 된다. 자국은 답이 아니라, 답을 찾은 방법이다." },
              ],
              found: "지난 종이의 자국 — 꼭지각 40일 때의 자국. 이번엔 쓸 수 없다.",
            },
            {
              id: "stakeAgain", x: 44, y: 78, label: "다시 놓인 못", icon: "◈",
              lines: [
                { who: "narr", text: "못이 다시 놓여 있다. 이번엔 굵은 못 하나뿐이다." },
                { who: "dogyeong", text: "박는 자리는 하나다. 찾는 방법이 셋이다." },
              ],
              found: "다시 놓인 못 — 굵은 못 하나. 찾는 방법은 셋.",
            },
            {
              id: "bomHands", x: 85, y: 68, label: "봄의 손", icon: "❋",
              lines: [
                { who: "narr", text: "봄이 종이 귀퉁이를 잡고 있다. 손톱에 종이 가루가 묻었다." },
                { who: "bom", text: "이번엔 제가 접어 볼게요. 어디를 겹쳐야 하는지 알 것 같아요." },
                { who: "dogyeong", text: "좋다. 대신, 접은 뒤에 확인해라. 세 선이 한 점에서 만나는지." },
              ],
              found: "봄이 직접 접겠다고 했다. 접은 뒤 세 선이 한 점에서 만나는지 확인.",
            },
          ],
          gate: {
            clues: ["newTri", "oldCrease", "bomHands"],
            nudge: [
              { who: "dogyeong", text: "새 종이와 지난 자국, 그리고 봄의 손. 셋을 봐라." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "다시 접는 종이", sub: "FOLD AGAIN", icon: "▲",
            lead: "같은 방법, 다른 숫자입니다. 세 변을 겹쳐 접어 못을 박고, 새 꼭지각으로 밑각을 구하세요.",
            steps: [
              {
                type: "foldBisect",
                lead: "새 종이 위 A·B·C. 접을 꼭짓점 두 개를 골라 겹치고, 세 선이 만나는 자리에 못을 박으세요.",
                tri: [[20, 30], [80, 26], [50, 80]],
                labels: ["A", "B", "C"],
                folds: 3,
                stake: true,
                foldPrompt: "접을 꼭짓점 두 개를 누르세요.",
                stakePrompt: "세 접힌 선이 만나는 자리에 못을 박으세요.",
                sameV: { who: "bom", text: "같은 꼭짓점은 겹칠 수 없어요." },
                again: { who: "dogyeong", text: "그 변은 이미 접었다." },
                stakeMiss: { who: "dogyeong", text: "세 선이 만나는 자리가 아니다. 세 꼭짓점까지의 거리가 다르다." },
                wrong: { who: "dogyeong", text: "겹쳐 접은 자리에서 다시 봐라." },
              },
              {
                type: "fields",
                lead: "꼭지각이 30°인 이등변삼각형이다. 한 밑각은?",
                fields: [
                  { key: "b", label: "한 밑각 (°) — 숫자만", answer: Z("HF"), width: 3, example: "숫자만",
                    traps: {
                      [Z("GA")]: { who: "bom", text: "꼭지각이랑 밑각이 같으면 세 각이 다 60이 돼요. 그건 정삼각형이에요." },
                      [Z("BFA")]: { who: "dogyeong", text: "180에서 30을 뺀 데서 멈췄다. 150은 두 밑각을 합친 값이다." },
                      [Z("DA")]: { who: "bom", text: "꼭지각을 그대로 옮기면 안 돼요. 밑각은 두 개예요." },
                    } },
                ],
                wrong: { who: "dogyeong", text: "180에서 꼭지각을 빼고, 둘로 나눠라. 두 밑각은 같다." },
              },
            ],
            wrong: { who: "dogyeong", text: "방법은 그대로다. 숫자만 다르다." },
            solveLines: [
              { who: "bom", text: "75도예요. …제가 접고, 제가 계산했어요." },
              { who: "dogyeong", text: "맞다. 180 − 30 = 150, 그 반이 75." },
              { who: "narr", text: "(못이 박히고, 접힌 선 세 개가 다시 한 점에서 만난다. 이번엔 봄의 손으로 접은 선이다.)" },
            ],
            explanation: `
              <h4>숫자가 바뀌어도 방법은 그대로</h4>
              <p>이등변삼각형의 두 밑각은 같습니다. 꼭지각이 30°이면 180 − 30 = 150°, 두 밑각이 나눠 가지므로 한 밑각은 <b>75°</b>입니다.</p>
              <p>꼭지각이 작아지면 밑각은 커집니다. 꼭지각 40°일 때 70°, 30°일 때 75°입니다.
              두 밑각의 합은 언제나 180 − 꼭지각입니다.</p>
              <p>접는 방법(겹쳐 접기 → 수직이등분선 → 만나는 점)은 숫자와 상관없이 같습니다. 그래서 이 방법을 <b>작도</b>라고 부릅니다.</p>
              <p class="answer-line">정답 — 밑각 75°</p>`,
          },
          hints: [
            "아까와 같은 방법이에요. 꼭짓점 두 개를 겹쳐 접고, 세 선이 만나는 자리에 못을 박아요.",
            "이등변삼각형의 두 밑각은 같아요. 180에서 꼭지각 30도를 빼면 150도가 남아요.",
            "150도를 둘로 나누면 75도예요. 꼭지각이 작아지면 밑각은 커져요.",
          ],
          next: "s2r4",
        },

        /* ─────────────────────────── S2-R4 ─────────────────────────── */
        {
          id: "s2r4", no: "04", name: "우물 금고 다시", nameEn: "THE WELL AGAIN",
          topic: "이등변삼각형의 역 · 마지막 문장", clock: "23:59", bg: "./assets/img/room-wellvault.jpg",
          enter: [
            { who: "narr", text: "(우물 앞. 세 길이 다 젖어 있다. 뚜껑은 열린 채로 있다.)" },
            { who: "bom", text: "물이 셋 다 와요. …그런데 한 가지 물어봐도 돼요?" },
            { who: "dogyeong", text: "물어라." },
            { who: "bom", text: "각 두 개가 같으면, 변도 같아져요? 반대로도요?" },
            { who: "dogyeong", text: "그렇다. 각이 같으면 마주 보는 변이 같다. 역도 성립한다." },
            { who: "bom", text: "그럼… 저는 왜 여기 있어요? 세 집이 다 같으면, 우물지기는 필요 없잖아요." },
            { who: "dogyeong", text: "…필요 없어지는 게 아니라, 뒤에 남지 않는 거다." },
            { who: "narr", text: "(두레박이 물 위로 내려간다. 물에 손글씨가 비친다. 이번엔 다 읽힌다.)" },
          ],
          hotspots: [
            {
              id: "writing", x: 47, y: 58, label: "물 위의 글씨", icon: "❝",
              lines: [
                { who: "narr", text: "물 위에 손글씨가 떠 있다. 활자가 아니다. 획이 조금씩 흔들린다." },
                { who: "dogyeong", text: "…'세 집에 똑같이 가까운 자리는 하나다.'" },
                { who: "bom", text: "뒤에 뭐라고 적혀 있어요?" },
                { who: "narr", text: "(글씨가 3초만 보이고 흐려진다. 도경이 눈을 감고 그 줄을 외운다.)" },
              ],
              found: "물 위의 글씨 — 손글씨. '세 집에 똑같이 가까운 자리는 하나다.' 뒤가 흐려진다.",
            },
            {
              id: "isosceles", x: 22, y: 40, label: "같은 각 표시", icon: "◹",
              lines: [
                { who: "narr", text: "뚜껑에 두 각이 같다는 표시가 새로 생겼다. 마주 보는 두 변에도 표시가 있다." },
                { who: "dogyeong", text: "각이 같으면 마주 보는 변이 같다. 이건 이등변삼각형의 성질의 역이다." },
                { who: "bom", text: "역도 성립해요?" },
                { who: "dogyeong", text: "성립한다. 그래서 각만 봐도 변을 안다." },
              ],
              found: "같은 각 표시 — 각이 같으면 마주 보는 변이 같다. 역도 성립한다.",
            },
            {
              id: "threeLights", x: 78, y: 30, label: "세 집의 등불", icon: "◉",
              lines: [
                { who: "narr", text: "세 집이 다 등불을 켜고 물을 길었다. 불빛의 높이가 같다." },
                { who: "bom", text: "셋 다 같은 높이예요. 처음이에요." },
              ],
              found: "세 집의 등불 — 셋 다 같은 높이. 처음 있는 일이다.",
            },
            {
              id: "bomStanding", x: 66, y: 76, label: "봄의 자리", icon: "❋",
              lines: [
                { who: "narr", text: "봄이 우물 옆에 서 있다. 세 집 어디에도 붙어 있지 않다." },
                { who: "bom", text: "저는 여기 있을게요. 셋 다 똑같이 멀으니까, 아무도 서운하지 않아요." },
                { who: "dogyeong", text: "…그게 공평이라는 거다. 아무도 가깝지 않은 것." },
              ],
              found: "봄의 자리 — 세 집 어디에도 붙어 있지 않다. 셋 다 똑같이 멀다.",
            },
          ],
          gate: {
            clues: ["writing", "isosceles", "threeLights"],
            nudge: [
              { who: "dogyeong", text: "물 위의 글씨와 같은 각 표시, 그리고 세 집의 등불. 셋을 봐라." },
              { who: "narr", text: "(아직 살펴보지 않은 곳이 있다.)" },
            ],
          },
          puzzle: {
            type: "gadget",
            title: "마지막 줄", sub: "THE LAST LINE", icon: "❝",
            lead: "이등변삼각형의 성질을 한 번 더 확인하고, 물 위에서 읽은 마지막 줄을 고르세요.",
            steps: [
              {
                type: "choice",
                lead: "이등변삼각형에서 두 각의 크기가 같다면, 그 두 각에 마주 보는 두 변은?",
                prompt: "두 각이 같으면 마주 보는 두 변은?",
                options: [
                  { text: "두 변의 길이가 같다 — 역도 성립한다", ok: true },
                  { text: "아무것도 정해지지 않는다 — 각과 변은 상관없다", who: "bom", feedback: "각이 같으면 마주 보는 변이 같아요. 그리고 그 역도 성립해요." },
                  { text: "세 변이 모두 같아진다", who: "dogyeong", feedback: "세 변이 같으려면 세 각이 같아야 한다. 두 각만으로는 두 변이다." },
                  { text: "한 변이 두 배가 된다", who: "dogyeong", feedback: "두 배가 아니라 같아진다. 두 각이 같으면 마주 보는 두 변의 길이가 같아진다." },
                ],
              },
              {
                type: "line",
                lead: "물 위에서 읽은 줄. 흐려지기 전에 외운 그 문장입니다.",
                prompt: "이 장의 마지막 줄은?",
                options: [
                  { text: "세 집에 똑같이 가까운 자리는 하나다. 그래서 누구도 뒤에 남지 않는다.", ok: true },
                  { text: "세 집에 똑같이 가까운 자리는 없다. 그래서 아무도 만족하지 않는다.", who: "dogyeong", feedback: "…그건 내가 1단계에서 믿던 말이다. 자리는 있었다. 길 위에." },
                  { text: "세 집에 가까운 자리는 집마다 하나씩이다. 그래서 셋이 나눠 쓴다.", who: "bom", feedback: "우물은 하나예요. 셋이 나눠 쓸 수 없어요." },
                  { text: "가까운 자리는 사람이 정한다. 그래서 정한 사람이 책임진다.", who: "harin", feedback: "정하는 사람은 없어요. 접힌 자리가 정할 뿐이에요." },
                ],
                note: "이 줄은 손글씨다. 8장에서 하린이 지우려는 줄이 바로 이 줄이다.",
              },
            ],
            wrong: { who: "dogyeong", text: "각과 변의 관계부터 확인해라." },
            solveLines: [
              { who: "dogyeong", text: "세 집에 똑같이 가까운 자리는 하나다. 그래서 누구도 뒤에 남지 않는다." },
              { who: "yeoreum", text: "그 자리는… 집이 아니라," },
              { who: "yeoreum", text: "길 사이에 있었어." },
              { who: "narr", text: "(물 위의 글씨가 손글씨 그대로 남는다. 접힌 종이가 혼자 펴지고, 6장이 닫힌다. 소리가 나지 않는다.)" },
            ],
            explanation: `
              <h4>각과 변, 그리고 마지막 줄</h4>
              <p>이등변삼각형에서는 두 변의 길이가 같으면 두 밑각이 같고, <b>두 각이 같으면 마주 보는 두 변의 길이가 같습니다.</b>
              성질과 그 역이 모두 성립하는 드문 경우입니다.</p>
              <p>이 장에서 우물이 선 자리는 세 <b>꼭짓점</b>에서 같은 거리인 외심이 아니라, 세 <b>변</b>에서 같은 거리인 내심이었습니다.
              집이 아니라 길에서 같은 거리 — 그래서 세 길로 물이 갔습니다.</p>
              <p>마지막 줄 — <b>세 집에 똑같이 가까운 자리는 하나다. 그래서 누구도 뒤에 남지 않는다.</b></p>
              <p class="answer-line">정답 — 두 변의 길이가 같다 · 마지막 줄 확인</p>`,
          },
          hints: [
            "이등변삼각형에서는 두 변이 같으면 두 각이 같고, 두 각이 같으면 마주 보는 두 변이 같아요. 역도 성립해요.",
            "우물이 선 자리는 집(점)이 아니라 길(선)에서 같은 거리였어요. 그 점은 내심이에요.",
            "마지막 줄은 '세 집에 똑같이 가까운 자리는 하나다. 그래서 누구도 뒤에 남지 않는다.'예요.",
          ],
          next: null,
        },
      ],
      ending: {
        id: "true",
        label: "TRUE ENDING · 진엔딩",
        title: "세 집에 똑같이 가까운 자리",
        bg: "./assets/img/ending-true-1.jpg",
        cuts: [
          { bg: "./assets/img/ending-true-1.jpg", caption: "집이 아니라 길이었다." },
          { bg: "./assets/img/ending-true-2.jpg", caption: "물 위의 손글씨. 누가 쓴 글씨예요? 활자가 아니에요." },
          { bg: "./assets/img/ending-true-3.jpg", caption: "도경이 접힌 종이를 펴서 품에 넣는다." },
        ],
        letterTitle: "여름의 마지막 문장",
        letter: [
          "세 집에 똑같이 가까운 자리는 하나다.",
          "그래서 누구도 뒤에 남지 않는다.",
          "",
          "— 6장, 마지막 줄 (손글씨)",
        ],
        noteKicker: "이면 · 길",
        note: "우물은 집들의 한가운데가 아니라 길들이 만나는 모퉁이에 있었다. 외심은 집(점)에서 같은 거리, 내심은 길(선)에서 같은 거리다. 봄이 1단계에서 말한 '길에서 같은 거리'가 처음부터 답이었다.",
        outro: "세 길이 다 젖었다. 봄은 우물 옆에 섰고, 어느 집에도 붙어 있지 않았다. 6장이 닫히고, 거울 조각이 다음 장의 위치를 비춘다.",
      },
      recap: [
        { title: "외심", body: "세 변의 수직이등분선의 교점. 세 꼭짓점에서 같은 거리. 직각삼각형은 빗변의 중점." },
        { title: "내심", body: "세 각의 이등분선의 교점. 세 변에서 같은 거리. 내접원의 중심." },
        { title: "평행사변형의 조건", body: "두 쌍 평행 · 두 쌍 길이 같음 · 한 쌍 평행+길이 같음 · 대각선이 서로를 이등분." },
        { title: "사각형의 포함관계", body: "정사각형 ⊂ 마름모. 마름모에 직각이 붙어야 정사각형이 된다." },
        { title: "이등변삼각형의 역", body: "두 각이 같으면 마주 보는 두 변이 같다. 성질과 역이 모두 성립한다." },
      ],
    },
  },
};
