/* ==========================================================================
   1단원 · 소수와 소인수분해 — 소수 타일 · 머지 디펜스
   art.js — 배경 일러스트(수정 채석장, 와이드/세로)와 캐릭터 스프라이트 로더
   · 이미지가 아직 없어도 엔진은 실루엣/그라데이션으로 화면을 채운다.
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

  var SRC = {
    boss:   [BASE + 'spr/boss.webp', 0.941],
    turret: [BASE + 'spr/turret.webp', 0.886]
  };

  var sprites = {};
  Object.keys(SRC).forEach(function (k) {
    var im = mkImg(SRC[k][0]);
    var o = { cv: im, w: SRC[k][1], h: 1, ok: false };
    im.onload = function () { o.w = im.naturalWidth; o.h = im.naturalHeight; o.ok = true; };
    im.onerror = function () { o.ok = false; };
    sprites[k] = o;
  });

  A.bg = { wide: mkImg(BASE + 'quarry-wide.jpg'), tall: mkImg(BASE + 'quarry-tall.jpg'), wideOK: false, tallOK: false };
  A.bg.wide.onload = function () { A.bg.wideOK = true; };
  A.bg.tall.onload = function () { A.bg.tallOK = true; };
  A.bg.wide.onerror = function () { A.bg.wideOK = false; };
  A.bg.tall.onerror = function () { A.bg.tallOK = false; };

  /* 배경 일러스트 안의 지평선(소실점) 높이 비율 — 엔진의 지평선을 여기에 맞춘다 */
  A.HORIZON = { wide: 0.262, tall: 0.150 };
  /* 소실점 가로 위치(이미지 폭 대비) */
  A.VANISH = { wide: 0.512, tall: 0.553 };

  A.get = function () { return sprites; };
  A.ready = function (w, h) { return (w / h) < 1.05 ? A.bg.tallOK : A.bg.wideOK; };
  A.pickBg = function (w, h) { return (w / h) < 1.05 ? A.bg.tall : A.bg.wide; };
  A.horizon = function (w, h) { return (w / h) < 1.05 ? A.HORIZON.tall : A.HORIZON.wide; };

  global.Unit1Art = A;
})(window);
