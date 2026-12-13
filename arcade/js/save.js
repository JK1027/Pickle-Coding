/* arcade/js/save.js — localStorage 공통 저장 (arcade-bible §2.5)
   키 규칙: arcade.{단원번호}.{게임id}.save
   저장 스키마(공통): { version, stage, best:{score,grade,accuracy}, misses:{코드:횟수}, updatedAt } */
(function (global) {
  'use strict';

  var PREFIX = 'arcade';

  function key(unit, id) { return PREFIX + '.' + unit + '.' + id + '.save'; }

  function clone(v) {
    if (v === null || v === undefined) return v;
    return JSON.parse(JSON.stringify(v));
  }

  function isPlain(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  /* 기본값에 저장값을 덮어쓴다. 없는 키는 기본값을 유지하고, 모르는 키는 그대로 살린다. */
  function merge(base, over) {
    if (over === null || over === undefined) return clone(base);
    if (Array.isArray(base)) return Array.isArray(over) ? clone(over) : clone(base);
    if (isPlain(base) && isPlain(over)) {
      var out = clone(base);
      Object.keys(over).forEach(function (k) {
        out[k] = (k in out) ? merge(out[k], over[k]) : clone(over[k]);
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
      if (d === null) return parsed;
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
