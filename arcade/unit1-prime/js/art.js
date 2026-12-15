/* ==========================================================================
   1단원 · 소수 칼날 — art.js
   배경 일러스트(수정 동굴 야경, 와이드/세로) 로더.
   이미지가 아직 없어도 엔진은 그라데이션으로 화면을 채운다.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  var BASE = './assets/';

  function mkImg(src) {
    var im = new Image();
    im.src = src;
    return im;
  }

  A.bg = {
    wide: mkImg(BASE + 'cavern-wide.jpg'),
    tall: mkImg(BASE + 'cavern-tall.jpg'),
    wideOK: false, tallOK: false
  };
  A.bg.wide.onload = function () { A.bg.wideOK = true; };
  A.bg.tall.onload = function () { A.bg.tallOK = true; };
  A.bg.wide.onerror = function () { A.bg.wideOK = false; };
  A.bg.tall.onerror = function () { A.bg.tallOK = false; };

  A.ready = function (w, h) { return (w / h) < 1.05 ? A.bg.tallOK : A.bg.wideOK; };
  A.pickBg = function (w, h) { return (w / h) < 1.05 ? A.bg.tall : A.bg.wide; };

  global.Unit1Art = A;
})(window);
