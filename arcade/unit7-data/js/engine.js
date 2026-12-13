/* 데이터 감찰관 — 화면 전환·판정·피드백·저장 */
(function () {
  'use strict';
  const D = window.UNIT7;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

  /* ────────────────────────────── 사운드 ────────────────────────────── */
  const Sound = (function () {
    let ctx = null, muted = false;
    function ac() {
      if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(f, dur, o) {
      o = o || {};
      const c = ac();
      if (!c || muted) return;
      const t0 = c.currentTime + (o.when || 0);
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(f, t0);
      if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f * o.slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(o.gain || 0.08, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(c.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.03);
    }
    return {
      unlock() { ac(); },
      click() { tone(640, 0.05, { type: 'triangle', gain: 0.04 }); },
      coin() { tone(1180, 0.07, { gain: 0.045 }); tone(1600, 0.09, { gain: 0.035, when: 0.05 }); },
      ok() { tone(523, 0.11, { type: 'triangle', gain: 0.09 }); tone(784, 0.16, { type: 'triangle', gain: 0.08, when: 0.1 }); tone(1046, 0.22, { type: 'triangle', gain: 0.06, when: 0.2 }); },
      bad() { tone(232, 0.17, { type: 'sawtooth', gain: 0.06, slide: 0.55 }); },
      stamp() { tone(132, 0.13, { type: 'square', gain: 0.08, slide: 0.55 }); tone(88, 0.2, { type: 'sine', gain: 0.07, when: 0.07 }); },
      bell() { [880, 1174, 1318, 1760].forEach((f, i) => tone(f, 1.1, { gain: 0.05, when: i * 0.06 })); },
      toggle() { muted = !muted; return muted; },
      isMuted() { return muted; }
    };
  })();

  /* ────────────────────────────── 상태 ────────────────────────────── */
  const state = {
    axis: D.round1.startDefault,
    r1done: false, r1tries: 0,
    r2rows: [], r2picked: -1, r2fixed: false, r2done: false, r2sum: false, r2tries: 0,
    alloc: D.round3.start.slice(),
    r3done: false, r3res: null,
    misses: {}, startedAt: 0, endedAt: 0, best: null,
    rush: null
  };

  function loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem(D.meta.saveKey) || 'null');
      if (s && s.best) state.best = s.best;
    } catch (e) { /* 저장 없음 */ }
  }
  function writeSave(stage) {
    try {
      localStorage.setItem(D.meta.saveKey, JSON.stringify({
        version: 1, stage: stage || 1, best: state.best || null,
        misses: state.misses, updatedAt: new Date().toISOString()
      }));
    } catch (e) { /* 저장 불가 */ }
  }
  function missTotal() {
    return Object.keys(state.misses).reduce((n, k) => n + state.misses[k], 0);
  }
  function addMiss(code) {
    state.misses[code] = (state.misses[code] || 0) + 1;
    writeSave(state.r3done ? 3 : state.r2fixed ? 2 : 1);
  }

  /* ────────────────────────────── 공통 UI ────────────────────────────── */
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('on', s.id === id));
    const order = ['s-title', 's-r1', 's-r2', 's-r3', 's-report'];
    const at = order.indexOf(id);
    $$('#steps i').forEach((el, i) => {
      el.classList.toggle('done', at > i + 1);
      el.classList.toggle('now', at === i + 1);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function fb(el, kind, html) {
    if (!el) return;
    el.hidden = false;
    el.className = 'fb ' + kind;
    el.innerHTML = '<span class="fb-ic" aria-hidden="true">' + (kind === 'ok' ? '✓' : kind === 'bad' ? '!' : 'i') + '</span><div>' + html + '</div>';
  }
  function stamp(text, tone) {
    const s = $('#stamp');
    s.textContent = text;
    s.className = 'stamp show ' + (tone || '');
    clearTimeout(stamp._t);
    stamp._t = setTimeout(() => { s.className = 'stamp'; }, 1500);
  }
  function shake(el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }
  const fmtN = n => (Math.round(n * 100) / 100).toFixed(2);

  /* ────────────────────────────── 라운드 1 ────────────────────────────── */
  const R1 = D.round1;

  function renderR1() {
    const start = state.axis, range = R1.max - start;
    $('#r1bars').innerHTML = R1.bars.map(b => {
      const pct = Math.max(4, ((b.value - start) / range) * 100);
      return '<div class="barcol"><div class="bar" style="height:' + pct.toFixed(1) + '%;--c:' + b.color + '">' +
        '<span class="bval">' + b.value + '</span></div></div>';
    }).join('');
    $('#r1names').innerHTML = R1.bars.map(b => '<span><em aria-hidden="true">' + b.icon + '</em>' + b.name + '</span>').join('');

    const labels = [];
    for (let v = 0; v <= R1.max; v += 20) if (v >= start) labels.push(v);
    if (labels.indexOf(start) < 0) labels.push(start);
    labels.sort((a, b) => a - b);
    $('#r1yaxis').innerHTML = labels.map(v =>
      '<span style="bottom:' + (((v - start) / range) * 100).toFixed(2) + '%">' + v + '</span>'
    ).join('');
    $('#r1grid').innerHTML = labels.filter(v => v !== start).map(v =>
      '<i style="bottom:' + (((v - start) / range) * 100).toFixed(2) + '%"></i>'
    ).join('');

    $('#axisOut').textContent = '세로축 ' + start;
    $('#axisOut2').textContent = start;
    $('#axisRange').value = start;

    const hi = R1.bars[0].value, lo = R1.bars[R1.bars.length - 1].value;
    const screenRatio = (hi - start) / (lo - start);
    const realRatio = hi / lo;
    if (start > 0) {
      $('#r1note').innerHTML =
        '세로축이 <b>' + start + '</b>에서 시작해요. 화면 속 높이 비 <b>' + screenRatio.toFixed(1) +
        '배</b> · 실제 표 비 <b>' + realRatio.toFixed(1) + '배</b> — 차이가 과장돼 보입니다.';
    } else {
      $('#r1note').innerHTML =
        '세로축 0부터. 화면 속 높이 비 <b>' + screenRatio.toFixed(1) + '배</b> = 실제 표 비 <b>' +
        realRatio.toFixed(1) + '배</b> — 이제 정직합니다.';
    }
  }

  function initR1() {
    state.axis = R1.startDefault;
    state.r1done = false;
    $('#r1next').hidden = true;
    $('#r1fb').hidden = true;
    $('#axisRange').disabled = false;
    $('#r1check').disabled = false;
    $('#r1check').textContent = '복원 확인';
    $('.hint', $('#r1check').closest('.card')).innerHTML = '슬라이더를 <b>0</b>까지 내려 축을 복원한 뒤 <b>복원 확인</b>을 누르세요.';
    $$('#r1steps [data-d]').forEach(b => { b.disabled = false; });
    renderR1();
  }

  function bindR1() {
    $('#axisRange').addEventListener('input', e => {
      if (state.r1done) return;
      state.axis = Math.max(0, Math.min(40, Math.round(+e.target.value)));
      renderR1();
      if (!$('#r1fb').hidden) $('#r1fb').hidden = true;
    });
    $$('#r1steps [data-d]').forEach(b => b.addEventListener('click', () => {
      if (state.r1done) return;
      Sound.click();
      state.axis = Math.max(0, Math.min(40, state.axis + (+b.dataset.d)));
      renderR1();
      $('#r1fb').hidden = true;
    }));

    $('#r1check').addEventListener('click', () => {
      if (state.r1done) return;
      Sound.unlock();
      state.r1tries++;
      if (state.axis > 0) {
        addMiss('axis-partial');
        Sound.bad();
        shake($('#chartCard'));
        fb($('#r1fb'), 'bad', '아직 세로축이 <b>' + state.axis + '</b>에서 시작해요. <b>0</b>까지 내려야 막대 높이가 실제 비율과 같아집니다.');
        return;
      }
      state.r1done = true;
      $('#axisRange').disabled = true;
      $$('#r1steps [data-d]').forEach(b => b.disabled = true);
      renderR1();
      Sound.stamp();
      stamp('축 복원', 'ok');
      fb($('#r1fb'), 'ok',
        '복원 완료 — 세로축이 <b>0</b>에서 시작합니다. 롤러코스터 92표, 관람차 66표로 실제 차이는 약 <b>1.4배</b>예요. ' +
        '막대 높이만 보고 “2배”라고 말하면 안 됩니다.');
      $('#r1next').hidden = false;
      $('#r1check').disabled = true;
      $('#r1check').textContent = '복원 완료';
      $('.hint', $('#r1check').closest('.card')).innerHTML = '세로축이 0부터 시작합니다. 이제 막대 높이가 실제 비율과 같아요.';
      writeSave(1);
      $('#r1fb').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    $('#r1next').addEventListener('click', () => { Sound.click(); show('s-r2'); });
  }

  /* ────────────────────────────── 라운드 2 ────────────────────────────── */
  const R2 = D.round2;

  function relSum() {
    return state.r2rows.reduce((n, r) => n + r.rel, 0);
  }

  function renderR2() {
    $('#r2body').innerHTML = state.r2rows.map((r, i) => {
      const isPick = state.r2picked === i;
      const fixed = state.r2fixed && r.forged;
      return '<tr' + (fixed ? ' class="is-fixed"' : '') + '>' +
        '<td class="nm"><span class="ic" aria-hidden="true">' + r.icon + '</span>' + r.name + '</td>' +
        '<td class="fq">' + r.freq + '</td>' +
        '<td class="relcell"><button type="button" class="relbtn' + (isPick ? ' is-picked' : '') + (fixed ? ' is-ok' : '') +
        '" data-i="' + i + '"' + (state.r2fixed ? ' disabled' : '') + '>' + r.rel.toFixed(2) + '</button></td>' +
        '</tr>';
    }).join('');

    const sum = relSum();
    const cell = $('#r2sum');
    cell.textContent = sum.toFixed(2);
    cell.classList.toggle('is-bad', Math.abs(sum - 1) > 1e-9);
    cell.classList.toggle('is-ok', Math.abs(sum - 1) < 1e-9);
  }

  function showFix(r) {
    $('#fixCard').hidden = false;
    $('#fixQ').innerHTML = '<b>' + r.name + '</b>의 상대도수는 얼마일까요? <span class="muted">도수 ' + r.freq + ' ÷ 전체 ' + R2.total + '</span>';
    $('#fixChips').innerHTML = R2.chips.map(c =>
      '<button type="button" class="chip" data-v="' + c.v + '">' + c.label + '</button>'
    ).join('');
    $('#fixCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function initR2() {
    state.r2rows = R2.rows.map(r => Object.assign({}, r));
    state.r2picked = -1; state.r2fixed = false; state.r2done = false; state.r2sum = false; state.r2tries = 0;
    $('#fixCard').hidden = true;
    $('#sumCard').hidden = true;
    $('#r2fb').hidden = true;
    $('#r2next').hidden = true;
    $('#r2hint').innerHTML = '상대도수 칸을 눌러 위조를 지적하세요.';
    $$('#sumBtns button').forEach(b => { b.disabled = false; b.className = ''; });
    renderR2();
  }

  function bindR2() {
    $('#r2body').addEventListener('click', e => {
      const btn = e.target.closest('.relbtn');
      if (!btn || state.r2fixed) return;
      const i = +btn.dataset.i;
      const r = state.r2rows[i];
      Sound.click();
      if (!r.forged) {
        shake(btn);
        Sound.bad();
        fb($('#r2fb'), 'info', '이 칸은 맞아요 — ' + r.freq + ' ÷ ' + R2.total + ' = ' + (r.freq / R2.total).toFixed(2) +
          '. 합계가 1이 아닌 이유는 다른 칸에 있습니다.');
        return;
      }
      state.r2picked = i;
      renderR2();
      showFix(r);
      $('#r2hint').innerHTML = '위조 칸을 찾았습니다. 올바른 값을 골라 고치세요.';
    });

    $('#fixChips').addEventListener('click', e => {
      const btn = e.target.closest('.chip');
      if (!btn || state.r2fixed) return;
      const v = +btn.dataset.v;
      const r = state.r2rows[state.r2picked];
      state.r2tries++;
      $('#fixChips').querySelectorAll('.chip').forEach(c => c.classList.remove('is-picked'));
      btn.classList.add('is-picked');

      if (Math.abs(v - r.correct) < 1e-9) {
        r.rel = r.correct;
        state.r2fixed = true;
        $('#fixCard').hidden = true;
        renderR2();
        Sound.stamp();
        stamp('승인', 'ok');
        fb($('#r2fb'), 'ok',
          '위조 칸을 잡았습니다 — ' + r.name + ' ' + r.freq + ' ÷ ' + R2.total + ' = <b>0.20</b>. ' +
          '상대도수 합이 <b>1.00</b>이 되었어요.');
        $('#r2hint').innerHTML = '상대도수 합은 1. 이제 마지막 확인 하나.';
        writeSave(2);
        setTimeout(() => { $('#sumCard').hidden = false; $('#sumCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 650);
        return;
      }

      // 오답 칩
      Sound.bad();
      shake($('#fixCard'));
      if (v === 40) {
        addMiss('freq-vs-relative');
        fb($('#r2fb'), 'bad', '<b>40</b>은 도수(개수)예요. 상대도수는 전체 ' + R2.total + '에 대한 <b>비율</b>입니다. 40 ÷ 200을 계산해 보세요.');
      } else if (v === 0.3) {
        addMiss('sum-not-one');
        fb($('#r2fb'), 'bad', '<b>0.3</b>은 이미 합계를 1.10으로 만든 값이에요. 40 ÷ 200을 다시 계산해 보세요.');
      } else {
        addMiss('sum-not-one');
        fb($('#r2fb'), 'bad', '<b>' + v + '</b>이면 합계가 1이 되지 않아요. 40 ÷ 200을 다시 계산해 보세요.');
      }
    });

    $('#sumBtns').addEventListener('click', e => {
      const btn = e.target.closest('button[data-v]');
      if (!btn || state.r2sum) return;
      state.r2sum = true;
      const v = +btn.dataset.v;
      $$('#sumBtns button').forEach(b => b.disabled = true);
      btn.classList.add(v === 1 ? 'is-ok' : 'is-bad');
      if (v === 1) {
        Sound.ok();
        fb($('#r2fb'), 'ok', '맞습니다 — 상대도수의 합은 <b>1</b>입니다. 100은 백분율로 바꿨을 때의 값이에요.');
      } else {
        addMiss('relative-sum-100');
        Sound.bad();
        fb($('#r2fb'), 'bad', '상대도수의 합은 <b>1</b>이에요. <b>100</b>은 각 상대도수에 100을 곱해 백분율로 나타냈을 때입니다.');
      }
      state.r2done = true;
      $('#r2next').hidden = false;
      $('#sumCard').hidden = true;
    });

    $('#r2next').addEventListener('click', () => { Sound.click(); show('s-r3'); });
  }

  /* ────────────────────────────── 라운드 3 ────────────────────────────── */
  const R3 = D.round3;

  function renderRelBars() {
    $('#relbars').innerHTML = R3.stalls.map(s =>
      '<div class="relrow" style="--c:' + s.color + '">' +
      '<span class="ri" aria-hidden="true">' + s.icon + '</span>' +
      '<span class="rn">' + s.name + '</span>' +
      '<span class="rtrack"><b style="width:' + (s.rel * 100) + '%"></b></span>' +
      '<span class="rv">' + s.rel.toFixed(1) + '</span>' +
      '</div>'
    ).join('');
  }

  function renderAlloc() {
    const sum = state.alloc.reduce((a, b) => a + b, 0);
    R3.stalls.forEach((s, i) => {
      const n = $('#num' + i);
      if (n) n.textContent = state.alloc[i];
    });
    const remain = $('#remain');
    remain.textContent = sum < R3.total ? (R3.total - sum) + '개 남음'
      : sum > R3.total ? (sum - R3.total) + '개 초과' : '딱 맞았어요';
    remain.className = 'remain' + (sum === R3.total ? ' ok' : sum > R3.total ? ' over' : '');
    $('#openBtn').disabled = sum !== R3.total;
  }

  function buildStalls() {
    $('#stalls').innerHTML = R3.stalls.map((s, i) =>
      '<div class="stall" style="--c:' + s.color + ';--a:' + s.accent + '">' +
      '<div class="st-top"><span class="st-ic" aria-hidden="true">' + s.icon + '</span>' +
      '<span class="st-name">' + s.name + '<i>상대도수 ' + s.rel.toFixed(1) + '</i></span></div>' +
      '<div class="st-num"><b id="num' + i + '">' + state.alloc[i] + '</b><span>개</span></div>' +
      '<div class="st-btns">' +
      '<button type="button" data-i="' + i + '" data-d="-10">−10</button>' +
      '<button type="button" data-i="' + i + '" data-d="-1">−1</button>' +
      '<button type="button" data-i="' + i + '" data-d="1">+1</button>' +
      '<button type="button" data-i="' + i + '" data-d="10">+10</button>' +
      '</div></div>'
    ).join('');
  }

  function initR3() {
    state.alloc = R3.start.slice();
    state.r3done = false;
    state.r3res = null;
    if (state.rush) { state.rush.stop(); state.rush = null; }
    renderRelBars();
    buildStalls();
    renderAlloc();
    $('#allocCard').hidden = false;
    $('#simCard').hidden = true;
    $('#resultCard').hidden = true;
  }

  function showResult(res) {
    state.r3res = res;
    state.r3done = true;
    const stalls = res.stalls;
    const diffs = stalls.map(s => s.stock - s.demand);
    const good = diffs.every(d => Math.abs(d) <= 3);
    const worstIdx = diffs.reduce((wi, d, i) => (Math.abs(d) > Math.abs(diffs[wi]) ? i : wi), 0);
    const worst = stalls[worstIdx];

    let line;
    if (good) {
      Sound.ok();
      stamp('영업 성공', 'ok');
      line = '상대도수 그대로 배분했습니다 — 팝콘 50 · 음료 30 · 아이스크림 20. ' +
        '재고가 거의 남지 않고 줄도 밀리지 않았어요. <b>상대도수 × 전체 인원 = 준비할 물량</b>.';
    } else {
      Sound.bad();
      addMiss('alloc-not-proportional');
      if (diffs[worstIdx] < 0) {
        line = '<b>' + worst.name + '</b>은(는) 100명 중 <b>' + worst.demand + '명</b>이 찾았는데 ' +
          worst.stock + '개만 준비했어요. <b>' + (-diffs[worstIdx]) + '명</b>이 발길을 돌렸습니다. ' +
          '상대도수 0.5는 “100명 중 50명”이라는 뜻이에요.';
      } else {
        line = '<b>' + worst.name + '</b>은(는) ' + worst.demand + '명만 찾아 <b>' +
          diffs[worstIdx] + '개</b>가 남았어요. 팝콘 손님이 가장 많은데 재고가 모자랐습니다. ' +
          '상대도수 × 100으로 다시 배분해 보세요.';
      }
    }

    $('#resHead').innerHTML = '<span class="res-tag">영업 종료</span><h3>' +
      (good ? '완벽한 러시 아워!' : '재고가 어긋났어요') + '</h3>' +
      '<p>손님 <b>' + R3.total + '명</b> · 판매 <b>' + res.coins + '개</b></p>';

    $('#resRows').innerHTML = stalls.map(s => {
      const d = s.stock - s.demand;
      const tag = d < 0 ? '<span class="tag bad">' + (-d) + '명 품절</span>'
        : d > 0 ? '<span class="tag warn">' + d + '개 남음</span>'
        : '<span class="tag ok">딱 맞음</span>';
      return '<div class="res-row"><span class="ri" aria-hidden="true">' + s.icon + '</span>' +
        '<b>' + s.name + '</b><span class="rs">준비 ' + s.stock + ' · 손님 ' + s.demand +
        ' · 판매 ' + s.sold + '</span>' + tag + '</div>';
    }).join('');

    fb($('#resFb'), good ? 'ok' : 'bad', line);
    $('#simCard').hidden = true;
    $('#resultCard').hidden = false;
    $('#resultCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    writeSave(3);
  }

  function bindR3() {
    $('#stalls').addEventListener('click', e => {
      const btn = e.target.closest('button[data-d]');
      if (!btn) return;
      const i = +btn.dataset.i, d = +btn.dataset.d;
      const next = state.alloc[i] + d;
      if (next < 0 || next > R3.total) return;
      Sound.click();
      state.alloc[i] = next;
      renderAlloc();
    });

    $('#openBtn').addEventListener('click', () => {
      const sum = state.alloc.reduce((a, b) => a + b, 0);
      if (sum !== R3.total) return;
      Sound.unlock();
      Sound.bell();
      $('#allocCard').hidden = true;
      $('#simCard').hidden = false;
      $('#resultCard').hidden = true;
      requestAnimationFrame(() => {
        let lastCoin = 0, lastMiss = 0;
        state.rush = window.UNIT7Rush.run($('#rushCanvas'), {
          stalls: R3.stalls, stock: state.alloc.slice(), total: R3.total
        }, {
          onTick(total) {
            if (total - lastCoin >= 6) { lastCoin = total; Sound.coin(); }
          },
          onMiss() {
            const now = performance.now();
            if (now - lastMiss > 900) { lastMiss = now; Sound.bad(); }
          },
          onDone(res) { showResult(res); }
        });
      });
    });

    $('#retryBtn').addEventListener('click', () => {
      Sound.click();
      if (state.rush) { state.rush.stop(); state.rush = null; }
      state.alloc = R3.start.slice();
      state.r3done = false;
      $('#simCard').hidden = true;
      $('#resultCard').hidden = true;
      $('#allocCard').hidden = false;
      buildStalls();
      renderAlloc();
    });

    $('#reportBtn').addEventListener('click', () => { Sound.click(); openReport(); });
  }

  /* ────────────────────────────── 보고서 ────────────────────────────── */
  const GRADE_ORDER = { S: 4, A: 3, B: 2, C: 1 };

  function openReport() {
    state.endedAt = state.endedAt || Date.now();
    const total = missTotal();
    const acc = Math.round((3 / (3 + total)) * 100);
    const grade = total === 0 ? 'S' : total <= 2 ? 'A' : total <= 4 ? 'B' : 'C';
    const sec = Math.max(1, Math.round(((state.endedAt || Date.now()) - (state.startedAt || Date.now())) / 1000));
    const mm = Math.floor(sec / 60), ss = String(sec % 60).padStart(2, '0');

    $('#reportGrade').textContent = grade;
    $('#reportGrade').className = 'grade g-' + grade;
    $('#repTime').textContent = mm + ':' + ss;
    $('#repAcc').textContent = acc + '%';
    $('#repMiss').textContent = total + '회';

    const codes = Object.keys(state.misses).sort((a, b) => state.misses[b] - state.misses[a]).slice(0, 3);
    if (!codes.length) {
      $('#repList').innerHTML = '<li class="none"><span class="fb-ic" aria-hidden="true">✓</span>' +
        '<div><b>오개념 없음</b><i>세 가지 함정을 모두 첫 시도에 잡았습니다.</i></div></li>';
      $('#repLine').textContent = '오늘은 “상대도수는 비율, 합은 1, 축은 0부터”를 그대로 다시 말해 주세요.';
    } else {
      $('#repList').innerHTML = codes.map(c => {
        const m = D.mis[c] || { label: c, fix: '' };
        return '<li><span class="cnt">' + state.misses[c] + '회</span>' +
          '<div><b>' + m.label + '</b><i>' + m.fix + '</i></div></li>';
      }).join('');
      $('#repLine').textContent = D.teacher[codes[0]] || D.mis[codes[0]].fix;
    }

    const best = state.best;
    if (!best || GRADE_ORDER[grade] > GRADE_ORDER[best.grade] ||
      (GRADE_ORDER[grade] === GRADE_ORDER[best.grade] && acc > best.acc)) {
      state.best = { grade, acc, misses: total, at: new Date().toISOString() };
      writeSave(3);
    }
    stamp(grade === 'S' ? '완벽 검수' : '검수 완료', grade === 'S' ? 'ok' : '');
    Sound.ok();
    show('s-report');
  }

  function renderBest() {
    const b = state.best;
    $('#bestLine').innerHTML = b
      ? '최고 기록 <b>' + b.grade + '등급</b> · 정확도 ' + b.acc + '%'
      : '아직 기록이 없어요. 3라운드면 충분합니다.';
  }

  /* ────────────────────────────── 시작·초기화 ────────────────────────────── */
  function resetAll() {
    state.misses = {};
    state.startedAt = 0;
    state.endedAt = 0;
    initR1(); initR2(); initR3();
    $('#sndBtn').textContent = Sound.isMuted() ? '🔇' : '🔊';
  }

  function startGame() {
    Sound.unlock();
    Sound.click();
    resetAll();
    state.startedAt = Date.now();
    initR1();
    show('s-r1');
  }

  function init() {
    loadSave();
    renderBest();
    initR1(); initR2(); initR3();
    bindR1(); bindR2(); bindR3();

    $('#startBtn').addEventListener('click', startGame);
    $('#againBtn').addEventListener('click', () => { Sound.click(); startGame(); });
    $('#homeBtn').addEventListener('click', () => { Sound.click(); show('s-title'); renderBest(); });
    $('#sndBtn').addEventListener('click', e => {
      e.stopPropagation();
      const m = Sound.toggle();
      $('#sndBtn').textContent = m ? '🔇' : '🔊';
      $('#sndBtn').setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기');
      if (!m) Sound.click();
    });
    $('#sndBtn').textContent = Sound.isMuted() ? '🔇' : '🔊';
    show('s-title');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
