/* arcade/js/save.js — localStorage 공통 저장 (arcade-bible §2.5)
   키 규칙: arcade.{단원번호}.{게임id}.save
   저장 스키마(공통): { version, stage, best:{score,grade,accuracy}, misses:{코드:횟수}, updatedAt } */
(function (global) {
  'use strict';

  var PREFIX = 'arcade';

  function key(unit, id) { return PREFIX + '.' + unit + '.' + id + '.save'; }

  /* 프로토타입을 건드리는 열쇠 — 손상·악의 저장값이 들어와도 읽지 않는다 */
  function unsafeKey(k) {
    return k === '__proto__' || k === 'constructor' || k === 'prototype';
  }

  /* JSON 값의 깊은 복사 — 위험한 키는 어느 깊이에서든 건너뛴다 */
  function clone(v) {
    if (v === null || v === undefined) return v;
    if (Array.isArray(v)) return v.map(clone);
    if (typeof v === 'object') {
      var out = {};
      Object.keys(v).forEach(function (k) {
        if (unsafeKey(k)) return;
        out[k] = clone(v[k]);
      });
      return out;
    }
    if (typeof v === 'function') return undefined;
    return v;
  }

  function isPlain(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  /* 기본값에 저장값을 덮어쓴다. 없는 키는 기본값을 유지하고, 모르는 키는 그대로 살린다.
     기본값이 null/undefined인 자리(예: 단계별 이어하기 체크포인트 runLv)는 저장값을 그대로
     복원하고(clone이 위험한 키를 걸러낸다), 모양이 다른 값(예: 기본값은 객체인데 저장값이
     배열 "[]"·문자열)은 기본값을 유지하며, 프로토타입 열쇠(__proto__·constructor·prototype)와
     자기 키가 아닌 값은 건드리지 않는다. */
  function merge(base, over) {
    if (over === null || over === undefined) return clone(base);
    if (base === null || base === undefined) return clone(over);
    if (Array.isArray(base)) return Array.isArray(over) ? clone(over) : clone(base);
    if (isPlain(base) !== isPlain(over)) return clone(base);
    if (isPlain(base)) {
      var out = clone(base);
      Object.keys(over).forEach(function (k) {
        if (unsafeKey(k)) return;
        out[k] = Object.prototype.hasOwnProperty.call(out, k) ? merge(out[k], over[k]) : clone(over[k]);
      });
      return out;
    }
    return (typeof over === typeof base) ? over : clone(base);
  }

  function available() {
    try {
      var t = '__arcade_probe__';
      localStorage.setItem(t, '1');
      localStorage.removeItem(t);
      return true;
    } catch (e) { return false; }
  }

  function read(k, defaults) {
    var d = (defaults === undefined) ? null : clone(defaults);
    try {
      var raw = localStorage.getItem(k);
      if (!raw) return d;
      var parsed = JSON.parse(raw);
      /* 기본값 없이 읽을 때도 clone을 거친다 — 프로토타입 열쇠(__proto__·constructor·prototype)를
         어느 깊이에서든 걷어낸 값만 돌려준다 */
      if (d === null) return clone(parsed);
      return merge(d, parsed);
    } catch (e) {
      return d;
    }
  }

  function write(k, obj) {
    try {
      localStorage.setItem(k, JSON.stringify(obj));
      return true;
    } catch (e) { return false; }
  }

  function reset(k) {
    try { localStorage.removeItem(k); return true; } catch (e) { return false; }
  }

  function nowIso() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    var off = -d.getTimezoneOffset();
    var sign = off >= 0 ? '+' : '-';
    var oh = p(Math.floor(Math.abs(off) / 60));
    var om = p(Math.abs(off) % 60);
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
      'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + sign + oh + ':' + om;
  }

  global.ArcadeSave = {
    key: key,
    read: read,
    write: write,
    reset: reset,
    available: available,
    nowIso: nowIso,
    clone: clone
  };
})(window);
