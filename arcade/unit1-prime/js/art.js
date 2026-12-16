/* ==========================================================================
   1단원 · 소수 칼날 — art.js
   배경 일러스트(수정 동굴 야경, 와이드/세로) 로더.
   이미지가 아직 없어도 엔진은 그라데이션으로 화면을 채운다.
   [D5] 두 방향을 모두 받지 않는다 — 처음에는 화면 방향에 맞는 쪽만 받고,
   회전·리사이즈로 반대 방향이 필요해질 때 그쪽을 마저 받는다.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  var BASE = './assets/';

  A.bg = { wide: null, tall: null, wideOK: false, tallOK: false };

  function load(which) {
    if (A.bg[which]) return A.bg[which];
    var im = new Image();
    im.decoding = 'async';
    im.onload = function () { A.bg[which + 'OK'] = true; };
    im.onerror = function () { A.bg[which + 'OK'] = false; };
    im.src = BASE + 'cavern-' + which + '.jpg';
    A.bg[which] = im;
    return im;
  }
  function which(w, h) { return (w / h) < 1.05 ? 'tall' : 'wide'; }

  A.ready = function (w, h) { var k = which(w, h); load(k); return A.bg[k + 'OK']; };
  A.pickBg = function (w, h) { return load(which(w, h)); };

  /* 타이틀 배경이 바로 보이도록 현재 화면 방향부터 받는다 */
  load(which(global.innerWidth || 1, global.innerHeight || 1));

  global.Unit1Art = A;
})(window);
