/* ==========================================================================
   arcade/unit2-sign/js/art.js — 외계인 침공 아트 레이어
   · 배경: 생성 일러스트(우주 정거장 교량 + 성운 + 원거리 비콘) 2종(와이드/세로)
   · 캐릭터: 생성 3D 스프라이트(투명 PNG→WebP). 배경 크로마는 빌드 단계에서
             완전히 제거했고, 발밑 접지 그림자·네온 림라이트는 캐릭터에 맞춰
             구운 뒤 엔진이 런타임 그림자를 더한다.
   · 게임 로직과 분리되어 있고, 이미지가 아직 없어도 엔진은 실루엣으로 버틴다.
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

  /* ------------------------------------------------------- 캐릭터 스프라이트
     각 스프라이트는 {cv, w, h, ok} — w/h 는 로드 전에도 쓸 수 있는 기본 비율. */
  var SRC = {
    marine: [BASE + 'spr/marine.webp', 0.657],
    elite:  [BASE + 'spr/elite.webp',  0.807],
    mech:   [BASE + 'spr/mech.webp',   0.896],
    alien:  [BASE + 'spr/alien.webp',  0.761],
    brute:  [BASE + 'spr/brute.webp',  1.172],
    guard:  [BASE + 'spr/guard.webp',  0.586],
    drone:  [BASE + 'spr/drone.webp',  1.675],
    boss:   [BASE + 'spr/boss.webp',   1.056]
  };

  var sprites = {};
  Object.keys(SRC).forEach(function (k) {
    var im = mkImg(SRC[k][0]);
    var o = { cv: im, w: SRC[k][1], h: 1, ok: false };
    im.onload = function () {
      o.w = im.naturalWidth;
      o.h = im.naturalHeight;
      o.ok = true;
    };
    im.onerror = function () { o.ok = false; };
    sprites[k] = o;
  });

  /* --------------------------------------------------------------- 배경 로드 */
  A.bg = {
    wide: mkImg(BASE + 'space-bridge-wide.jpg'),
    tall: mkImg(BASE + 'space-bridge-tall.jpg'),
    wideOK: false,
    tallOK: false
  };
  A.bg.wide.onload = function () { A.bg.wideOK = true; };
  A.bg.tall.onload = function () { A.bg.tallOK = true; };
  A.bg.wide.onerror = function () { A.bg.wideOK = false; };
  A.bg.tall.onerror = function () { A.bg.tallOK = false; };
  /* 배경 이미지의 소실점 높이(0.605)와 가로 위치(이미지 폭 대비) */
  A.HORIZON = 0.605;
  A.VANISH = { wide: 0.415, tall: 0.5 };
  A.vanishX = function (w, h) { return (w / h) < 1.05 ? A.VANISH.tall : A.VANISH.wide; };

  A.get = function () { return sprites; };
  A.ready = function (w, h) {
    return (w / h) < 1.05 ? A.bg.tallOK : A.bg.wideOK;
  };
  A.pickBg = function (w, h) { return (w / h) < 1.05 ? A.bg.tall : A.bg.wide; };

  global.Unit2Art = A;
})(window);
