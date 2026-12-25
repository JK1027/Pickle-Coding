/* ==========================================================================
   여덟 번째 문 — viewer app
   ========================================================================== */
(function () {
  const B = window.BIBLE;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------------- nav ---------------- */
  const nav = $(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------- premise ---------------- */
  const three = $("#premiseThree");
  if (three) {
    three.innerHTML = B.premise.map((t, i) =>
      `<div><b>0${i + 1}</b><span>${esc(t)}</span></div>`).join("");
  }
  const motto = $("#motto");
  if (motto) motto.textContent = B.meta.motto;

  /* ---------------- rules ---------------- */
  const rulesEl = $("#rules");
  if (rulesEl) {
    rulesEl.innerHTML = B.rules.map(r =>
      `<div class="rule"><b>${esc(r.title)}</b><p>${esc(r.body)}</p></div>`).join("");
  }

  /* ---------------- game rules ---------------- */
  const GR = B.gameRules;
  if (GR) {
    const set = (id, html) => { const el = $("#" + id); if (el) el.innerHTML = html; };
    set("grLead", esc(GR.lead));
    set("grStages", GR.stages.map(s => `
      <div class="gr-stage" style="--c:${s.color}">
        <div class="gr-k"><b>${esc(s.key)}</b><span>${esc(s.label)}</span></div>
        <div class="gr-ending">${esc(s.ending)}</div>
        <div class="gr-goal">${esc(s.goal)}</div>
        <div class="gr-meta"><span>${esc(s.who)}</span><span>해금 — ${esc(s.unlock)}</span></div>
        <p>${esc(s.note)}</p>
      </div>`).join(""));
    set("grS1", GR.s1.map(t => `<li>${esc(t)}</li>`).join(""));
    set("grS2", GR.s2.map(t => `<li>${esc(t)}</li>`).join(""));
    set("grSave", GR.save.map(r => `<div><b>${esc(r.k)}</b><p>${esc(r.v)}</p></div>`).join(""));
    if (GR.gimmick) {
      set("grGLead", esc(GR.gimmick.lead));
      set("grGPrin", GR.gimmick.principles.map(t => `<li>${esc(t)}</li>`).join(""));
      set("grGBase", GR.gimmick.base.map(b => `<span><b>${esc(b.n)}</b>${esc(b.w)}</span>`).join(""));
      set("grGForbidden", "금지 — " + esc(GR.gimmick.forbidden));
    }
    const tbl = (cols, rows) => `<thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody>`;
    set("grMatrix", tbl(["화", "단원", "시그니처 기믹", "두는 곳", "1단계 → 2단계"],
      GR.matrix.map(m => `<tr><td class="ep">${esc(m.ep)}</td><td>${esc(m.unit)}</td><td><b>${esc(m.gimmick)}</b></td><td>${esc(m.room)}</td><td>${esc(m.ex)}</td></tr>`).join("")));
    set("grStageMatrix", tbl(["화", "1단계 핵심 개념 (암산)", "암호", "2단계에서 달라지는 것", "대표 함정"],
      GR.stageMatrix.map(m => `<tr><td class="ep">${esc(m.ep)}</td><td>${esc(m.s1)}</td><td><code>${esc(m.code)}</code></td><td>${esc(m.s2)}</td><td>${esc(m.trap)}</td></tr>`).join("")));
  }

  /* ---------------- doors ---------------- */
  const doorsEl = $("#doorsGrid");
  if (doorsEl) {
    doorsEl.innerHTML = B.doors.map(d => `
      <a class="door" href="#episodes" style="--c:${d.color}">
        <div class="n">${String(d.n).padStart(2, "0")}</div>
        <div>
          <div class="nm">${esc(d.name)}</div>
          <div class="un">${esc(d.unit)}</div>
        </div>
        <div class="kp">${esc(d.keeper)}</div>
      </a>`).join("");
  }

  /* ---------------- characters ---------------- */
  const charsEl = $("#chars");
  if (charsEl) {
    charsEl.innerHTML = B.characters.map((c, i) => `
      <button class="char" data-char="${c.id}" style="--c:${c.color}">
        <div class="ph">
          <img src="${c.portrait}" alt="${esc(c.name)} 초상" loading="lazy">
          <span class="no">${String(i + 1).padStart(2, "0")}</span>
        </div>
        <div class="body">
          <div class="ep">${esc(c.role.split(" · ")[0])}</div>
          <h3>${esc(c.name)}</h3>
          <div class="en">${esc(c.en)}</div>
          <div class="et">${esc(c.epithet)} · ${esc(c.unit)}</div>
          <div class="q">“${esc(c.quote)}”</div>
          <span class="open">열기 →</span>
        </div>
      </button>`).join("");
  }

  /* ---------------- key supporting ---------------- */
  const ksupEl = $("#ksup");
  if (ksupEl) {
    ksupEl.innerHTML = B.keySupporting.map(k => `
      <button class="ks" data-key="${k.id}">
        <img src="${k.portrait}" alt="${esc(k.name)}" loading="lazy">
        <div class="t">
          <small>${esc(k.role)}</small>
          <b>${esc(k.name)}</b>
          <p>“${esc(k.line)}”</p>
        </div>
      </button>`).join("");
  }

  /* ---------------- supporting groups ---------------- */
  const groupsEl = $("#groups");
  if (groupsEl) {
    groupsEl.innerHTML = B.supportingGroups.map(g => `
      <div class="group" style="--c:${g.color}">
        <div class="gh"><b>${esc(g.title)}</b><span>${esc(g.ep)}</span></div>
        <div class="mem">
          ${g.members.map(m => `<div><b>${esc(m.name)}</b><em>${esc(m.role)}</em></div>`).join("")}
        </div>
        <a class="more" href="${g.md}" target="_blank" rel="noopener">프로필 읽기 ↗</a>
      </div>`).join("");
  }

  /* ---------------- timeline ---------------- */
  const tlEl = $("#timeline");
  if (tlEl) {
    tlEl.innerHTML = B.episodes.map(e => `
      <div class="tl reveal" style="--c:${e.color}">
        <div class="card">
          <div class="top">
            <span class="no">${esc(e.no)}</span>
            <h3>${esc(e.title)}</h3>
            <span class="un">${esc(e.unit)} · ${esc(e.hero)}</span>
          </div>
          <p>${esc(e.logline)}</p>
          <div class="stages"><span>1단계 — 암산 · 일반 엔딩</span><span>2단계 — 함정 · 진엔딩</span></div>
          <div class="tags">${e.highlights.map(h => `<span>${esc(h)}</span>`).join("")}</div>
          <div class="reward">다음 단서 — <b>${esc(e.reward)}</b></div>
          <button class="toggle" data-tl="${e.id}">1·2단계 · 퍼즐 보기</button>
          <div class="expand">
            <dl>
              <dt>1단계 · 일반 엔딩</dt><dd>${esc(e.s1)}<br><b class="code">${esc(e.s1code)}</b> — ${esc(e.s1end)}</dd>
              <dt>2단계 · 진엔딩</dt><dd>${esc(e.s2)}<br>함정 — ${e.s2traps.map(esc).join(" · ")}<br>${esc(e.s2end)}</dd>
              <dt>시그니처 기믹</dt><dd>${esc(e.gimmick)}</dd>
              <dt>핵심 퍼즐</dt><dd>${e.puzzles.map(esc).join(" · ")}</dd>
              <dt>카메오</dt><dd>${esc(e.cameo)}</dd>
              <dt>다음 화</dt><dd>${esc(e.hook)}</dd>
              <dt>원문</dt><dd><a href="${e.md}" target="_blank" rel="noopener" style="color:var(--teal)">제작 청사진 열기 ↗</a></dd>
            </dl>
          </div>
        </div>
      </div>`).join("");
    tlEl.addEventListener("click", ev => {
      const btn = ev.target.closest(".toggle");
      if (!btn) return;
      const tl = btn.closest(".tl");
      tl.classList.toggle("open");
      btn.textContent = tl.classList.contains("open") ? "접기" : "1·2단계 · 퍼즐 보기";
    });
  }

  /* ---------------- relations ---------------- */
  const relEl = $("#relSvg");
  if (relEl) {
    const { nodes, edges } = B.relations;
    const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
    const edgeSvg = edges.map((e, i) => {
      const a = byId[e.a], b = byId[e.b];
      return `<g data-i="${i}">
        <line class="edge" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"></line>
        <text class="elabel" x="${(a.x + b.x) / 2}" y="${(a.y + b.y) / 2 - 6}">${esc(e.label)}</text>
      </g>`;
    }).join("");
    const nodeSvg = nodes.map(n => `
      <g class="node" data-node="${n.id}" style="--c:${n.color}" transform="translate(${n.x},${n.y})">
        <circle r="40"></circle>
        <text y="6">${esc(n.name)}</text>
      </g>`).join("");
    relEl.innerHTML = `
      <svg viewBox="0 0 1000 660" role="img" aria-label="다섯 문지기와 하린의 관계도">
        <text x="500" y="640" text-anchor="middle" fill="#5f6f79" font-size="11" letter-spacing="3">표 공명 · RELATION MAP</text>
        <g>${edgeSvg}</g>
        <g>${nodeSvg}</g>
      </svg>`;
    const labels = $$(".elabel", relEl);
    $$("g[data-i]", relEl).forEach(g => {
      const i = +g.dataset.i;
      g.addEventListener("mouseenter", () => {
        g.querySelector(".edge").classList.add("hot");
        labels[i].classList.add("show");
      });
      g.addEventListener("mouseleave", () => {
        g.querySelector(".edge").classList.remove("hot");
        labels[i].classList.remove("show");
      });
    });
    relEl.addEventListener("click", ev => {
      const n = ev.target.closest(".node");
      if (n) openCharacter(n.dataset.node, n);
    });
  }

  const relList = $("#relList");
  if (relList) {
    relList.innerHTML = B.characters.map(c =>
      `<button data-char="${c.id}"><b>${esc(c.name)}</b><span>${esc(c.epithet)}</span></button>`).join("");
  }

  /* ---------------- roadmap ---------------- */
  const roadEl = $("#road");
  if (roadEl) {
    roadEl.innerHTML = B.roadmap.map(r => `
      <div class="rd" style="--c:${r.color}">
        <div class="g">${esc(r.grade)}</div>
        <h3>${esc(r.title)}</h3>
        <div class="q">${esc(r.question)}</div>
        <ul>${r.units.map(u => `<li>${esc(u)}</li>`).join("")}</ul>
        <p>${esc(r.note)}</p>
      </div>`).join("");
  }

  /* ---------------- tracks ---------------- */
  const tracksEl = $("#tracks");
  if (tracksEl) {
    tracksEl.innerHTML = B.tracks.map((t, i) => `
      <div class="trk" data-track="${t.id}" style="--c:${t.color}">
        <button class="play" aria-label="${esc(t.title)} 재생">▶</button>
        <div class="ti"><b>${esc(t.title)}</b><small>${esc(t.ep)}</small></div>
        <div class="mi">${esc(t.bpm)}<br>${esc(t.inst)}</div>
        <div class="du">${esc(t.dur)}</div>
        <div class="bar"><i></i></div>
      </div>`).join("");
  }

  /* ---------------- audio player ---------------- */
  const audio = new Audio();
  audio.preload = "metadata";
  let cur = null;
  let dismissed = false;
  const player = $("#player");
  const pTitle = $("#pTitle");
  const pSub = $("#pSub");
  const pBar = $("#pBar i");
  const pMain = $("#pPlay");
  const pPrev = $("#pPrev");
  const pNext = $("#pNext");
  const pBarWrap = $("#pBar");
  const pClose = $("#pClose");

  function syncPlayerA11y() {
    if (!player) return;
    const on = player.classList.contains("on");
    if (on) {
      player.removeAttribute("inert");
      player.setAttribute("aria-hidden", "false");
    } else {
      player.setAttribute("inert", "");
      player.setAttribute("aria-hidden", "true");
    }
  }

  function trackById(id) { return B.tracks.find(t => t.id === id); }

  function paint() {
    $$(".trk").forEach(row => {
      const on = cur && !dismissed && row.dataset.track === cur.id;
      row.classList.toggle("playing", !!on);
      const btn = row.querySelector(".play");
      if (btn) btn.textContent = on && !audio.paused ? "❚❚" : "▶";
    });
    if (cur) {
      pTitle.textContent = cur.title;
      pSub.textContent = `${cur.ep} · ${cur.bpm}`;
      pMain.textContent = audio.paused ? "▶" : "❚❚";
      player.classList.toggle("on", !dismissed);
      syncPlayerA11y();
    }
  }

  function play(id) {
    const t = trackById(id);
    if (!t) return;
    if (cur && cur.id === id) {
      dismissed = false;
      if (audio.paused) audio.play(); else audio.pause();
      paint();
      return;
    }
    cur = t;
    dismissed = false;
    audio.src = t.file;
    audio.currentTime = 0;
    audio.play().catch(() => {});
    paint();
  }

  audio.addEventListener("timeupdate", () => {
    if (!audio.duration) return;
    pBar.style.width = (audio.currentTime / audio.duration * 100) + "%";
  });
  audio.addEventListener("play", paint);
  audio.addEventListener("pause", paint);
  audio.addEventListener("ended", () => { next(1); });
  audio.addEventListener("loadedmetadata", paint);

  function next(dir) {
    if (!cur) { play(B.tracks[0].id); return; }
    const i = B.tracks.findIndex(t => t.id === cur.id);
    const n = (i + dir + B.tracks.length) % B.tracks.length;
    play(B.tracks[n].id);
  }

  if (tracksEl) {
    tracksEl.addEventListener("click", ev => {
      const row = ev.target.closest(".trk");
      if (row) play(row.dataset.track);
    });
  }
  if (pMain) pMain.addEventListener("click", () => { if (!cur) play(B.tracks[0].id); else play(cur.id); });
  if (pPrev) pPrev.addEventListener("click", () => next(-1));
  if (pNext) pNext.addEventListener("click", () => next(1));
  const soundBtn = $("#soundBtn");
  if (pClose) pClose.addEventListener("click", () => {
    const hadFocus = player.contains(document.activeElement);
    audio.pause();
    dismissed = true;
    player.classList.remove("on");
    syncPlayerA11y();
    if (hadFocus) { if (soundBtn) soundBtn.focus(); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  });
  if (pBarWrap) pBarWrap.addEventListener("click", ev => {
    if (!audio.duration) return;
    const r = pBarWrap.getBoundingClientRect();
    audio.currentTime = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * audio.duration;
  });

  if (soundBtn) soundBtn.addEventListener("click", () => {
    document.getElementById("sound").scrollIntoView({ behavior: "smooth" });
  });

  /* ---------------- modal ---------------- */
  const modal = $("#modal");
  const panel = $("#modalPanel");
  const closeBtn = $("#modalClose");
  const bd = $("#modalBd");
  let modalOpener = null;

  function canFocus(el) {
    if (!el || typeof el.focus !== "function") return false;
    try { return el.tabIndex >= 0 || el.isContentEditable; } catch (e) { return false; }
  }

  function openModal(html, opener) {
    modalOpener = canFocus(opener) ? opener : (document.activeElement && document.activeElement !== document.body ? document.activeElement : null);
    panel.innerHTML = html;
    modal.classList.add("on");
    document.body.style.overflow = "hidden";
    bindModal();
    const first = panel.querySelector(".close");
    if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
  }
  function closeModal() {
    if (!modal || !modal.classList.contains("on")) return;
    modal.classList.remove("on");
    document.body.style.overflow = "";
    const back = modalOpener;
    modalOpener = null;
    if (back && document.contains(back) && typeof back.focus === "function") {
      try { back.focus({ preventScroll: true }); } catch (e) { back.focus(); }
    }
  }
  function bindModal() {
    $$(".m-tabs button", panel).forEach(btn => {
      btn.addEventListener("click", () => {
        $$(".m-tabs button", panel).forEach(b => b.classList.remove("on"));
        $$(".m-pane", panel).forEach(p => p.classList.remove("on"));
        btn.classList.add("on");
        const pane = $("#" + btn.dataset.pane, panel);
        if (pane) pane.classList.add("on");
      });
    });
    const themeBtn = $(".theme-play", panel);
    if (themeBtn) themeBtn.addEventListener("click", () => {
      play(themeBtn.dataset.theme);
      document.getElementById("sound").scrollIntoView({ behavior: "smooth" });
    });
  }

  function charModal(c) {
    return `
      <button class="close" id="modalClose" aria-label="닫기">✕</button>
      <div class="m-top" style="--c:${c.color}">
        <div class="m-ph">
          <img src="${c.portrait}" alt="${esc(c.name)}">
          <div class="fade"></div>
        </div>
        <div class="m-info">
          <div class="ep">${esc(c.role)}</div>
          <h2 id="modalTitle">${esc(c.name)}</h2>
          <div class="en">${esc(c.en)} · ${esc(c.epithet)}</div>
          <div class="q">“${esc(c.quote)}”</div>
          <p class="sum">${esc(c.summary)}</p>
          <div class="m-stats">
            <div><small>나이</small><b>${esc(c.age)}</b></div>
            <div><small>세계</small><b>${esc(c.unit)}</b></div>
            <div><small>표</small><b>${esc(c.token)}</b></div>
          </div>
          <button class="theme-play" data-theme="${c.themeId}" style="border:1px solid var(--line2);background:rgba(255,255,255,.03);color:var(--teal);border-radius:999px;padding:7px 14px;font-family:var(--sans);font-size:11px;letter-spacing:.08em;cursor:pointer">테마 듣기 ♪</button>
        </div>
      </div>
      <div class="m-body" style="--c:${c.color}">
        <div class="m-tabs">
          <button class="on" data-pane="story">이야기</button>
          <button data-pane="lines">대사</button>
          <button data-pane="voice">목소리</button>
          <button data-pane="scenes">장면</button>
        </div>
        <div class="m-pane on" id="story">
          <div class="two">
            <div class="block">
              <h4>외형과 소품</h4>
              <ul>${c.look.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
              <h4 style="margin-top:18px">팔레트</h4>
              <div class="pal">${c.palette.map(p => `<span><i style="background:${p.hex}"></i>${esc(p.name)} ${p.hex}</span>`).join("")}</div>
              <h4 style="margin-top:18px">성격</h4>
              <p>${c.traits.map(esc).join(" · ")}</p>
            </div>
            <div class="block">
              <h4>욕망과 결핍</h4>
              <p><b style="color:#dfe7ec">원하는 것</b> — ${esc(c.want)}</p>
              <p><b style="color:#dfe7ec">필요한 것</b> — ${esc(c.need)}</p>
              <p><b style="color:#dfe7ec">결함</b> — ${esc(c.flaw)}</p>
              <p><b style="color:#dfe7ec">두려움</b> — ${esc(c.fear)}</p>
              <h4 style="margin-top:16px">화별 감정선</h4>
              <ul>${c.arc.map(a => `<li><b style="color:${c.color};font-weight:500">${esc(a.ep)}</b> — ${esc(a.text)}</li>`).join("")}</ul>
            </div>
          </div>
          <div class="block" style="margin-top:20px">
            <h4>관계</h4>
            <ul>${c.relations.map(r => `<li><b style="color:#dfe7ec;font-weight:500">${esc(r.name)}</b> — ${esc(r.text)}</li>`).join("")}</ul>
          </div>
        </div>
        <div class="m-pane" id="lines">
          <div class="lines">${c.lines.map(l => `<div class="line"><b>${esc(l.label)}</b><p>${esc(l.text)}</p></div>`).join("")}</div>
          <div class="block" style="margin-top:18px">
            <h4>말투 규칙</h4>
            <p>${esc(c.speech.principles)}</p>
            <p><b style="color:#dfe7ec">어미</b> — ${esc(c.speech.endings)}</p>
            <p><b style="color:#dfe7ec">버릇</b> — ${esc(c.speech.habit)}</p>
            <p><b style="color:#dfe7ec">금지어</b> — ${esc(c.speech.forbidden)}</p>
            <p><b style="color:#dfe7ec">호칭</b> — ${esc(c.speech.addresses)}</p>
          </div>
        </div>
        <div class="m-pane" id="voice">
          <div class="vgrid">
            <div><span>음높이</span><b>${esc(c.voice.pitch)}</b></div>
            <div><span>속도</span><b>${esc(c.voice.pace)}</b></div>
            <div><span>음색</span><b>${esc(c.voice.timbre)}</b></div>
            <div><span>호흡</span><b>${esc(c.voice.breath)}</b></div>
            <div><span>리듬</span><b>${esc(c.voice.rhythm)}</b></div>
            <div><span>캐스팅</span><b>${esc(c.voice.cast)}</b></div>
          </div>
          <div class="block" style="margin-top:18px">
            <h4>TTS 지시</h4>
            <p>${esc(c.voice.tts)}</p>
          </div>
          <div class="block" style="margin-top:18px">
            <h4>샘플 대사 읽기</h4>
            <p style="font-family:var(--serif);font-size:15px;color:#dfe7ec">${esc(c.lines[0].text)}</p>
          </div>
        </div>
        <div class="m-pane" id="scenes">
          ${c.scenes.map(s => `
            <div class="scene">
              <div class="st">${esc(s.title)}</div>
              <div class="sm">${esc(s.meta)}</div>
              <div class="sl">${s.lines.map(([w, t]) => `<div><b>${esc(w)}</b><p>${esc(t)}</p></div>`).join("")}</div>
              <p class="note">${esc(s.note)}</p>
            </div>`).join("")}
          <a class="more" href="${c.md}" target="_blank" rel="noopener" style="color:var(--teal);font-size:12px">전체 프로필 읽기 ↗</a>
        </div>
      </div>`;
  }

  function keyModal(k) {
    return `
      <button class="close" id="modalClose" aria-label="닫기">✕</button>
      <div class="m-top" style="--c:${k.color}">
        <div class="m-ph">
          <img src="${k.portrait}" alt="${esc(k.name)}">
          <div class="fade"></div>
        </div>
        <div class="m-info">
          <div class="ep">${esc(k.role)}</div>
          <h2 id="modalTitle">${esc(k.name)}</h2>
          <div class="en">${esc(k.en)}</div>
          <div class="q">“${esc(k.line)}”</div>
          <p class="sum">${esc(k.desc)}</p>
          <div class="m-stats">
            <div><small>원하는 것</small><b>${esc(k.want)}</b></div>
            <div><small>결함</small><b>${esc(k.flaw)}</b></div>
            <div><small>목소리</small><b>${esc(k.voice)}</b></div>
          </div>
        </div>
      </div>
      <div class="m-body" style="--c:${k.color}">
        <div class="block">
          <h4>대화 장면</h4>
          <div class="scene">
            <div class="sl">${k.scene.map(([w, t]) => `<div><b>${esc(w)}</b><p>${esc(t)}</p></div>`).join("")}</div>
          </div>
          <a class="more" href="${k.md}" target="_blank" rel="noopener" style="color:var(--teal);font-size:12px">전체 프로필 읽기 ↗</a>
        </div>
      </div>`;
  }

  function openCharacter(id, opener) {
    const c = B.characters.find(x => x.id === id);
    if (c) return openModal(charModal(c), opener);
    const k = B.keySupporting.find(x => x.id === id);
    if (k) return openModal(keyModal(k), opener);
  }

  document.addEventListener("click", ev => {
    const c = ev.target.closest("[data-char]");
    if (c) openCharacter(c.dataset.char, c);
    const k = ev.target.closest("[data-key]");
    if (k) openCharacter(k.dataset.key, k);
  });
  if (bd) bd.addEventListener("click", closeModal);
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", ev => {
    if (ev.target.id === "modalClose" || ev.target.classList.contains("close")) closeModal();
  });
  document.addEventListener("keydown", ev => {
    if (ev.key === "Escape" && modal.classList.contains("on")) closeModal();
    if (ev.key === " " && modal.classList.contains("on")) { /* no-op */ }
  });

  // re-bind dynamic close buttons
  const mo = new MutationObserver(() => {
    const btn = panel.querySelector(".close");
    if (btn && !btn.dataset.bound) {
      btn.dataset.bound = "1";
      btn.addEventListener("click", closeModal);
    }
  });
  mo.observe(panel, { childList: true });

  /* ---------------- reveal ---------------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  $$(".reveal").forEach(el => io.observe(el));

  /* ---------------- footer year ---------------- */
  const yr = $("#yr"); if (yr) yr.textContent = new Date().getFullYear();
})();
