#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
extract_scripts.py — 방탈출 23개 단원 대사집 자동 추출 · 싱크 검사

`escape/g{1..3}/unit{1..N}/js/data.js`를 유일한 원본(Single Source of Truth)으로 삼아
플레이 순서(인트로 → 1단계 방 → 일반 엔딩 → 2단계 방 → 진엔딩)대로
방 정보 · 기믹/조건 요약 · 대사 · 선택지 · 피드백 · 엔딩 컷/편지를
읽기 전용 마크다운(`docs/scripts/g{g}-unit{u}.md`)으로 펼친다.

사용법:
  python3 scripts/extract_scripts.py              # docs/scripts/*.md + README.md 재생성
  python3 scripts/extract_scripts.py --check      # data.js ↔ docs/scripts 일치 + 불변값 검사
  python3 scripts/extract_scripts.py --write-invariants   # 불변값 매니페스트(scripts/invariants.json) 갱신
  python3 scripts/extract_scripts.py --only g1-unit1      # 특정 단원만 미리보기(파일 쓰지 않음)

의존성: Python 3 + `quickjs` (data.js의 IIFE·atob 디코딩을 실행하기 위해).
        data.js가 빠진 환경이면 `npm`의 node로도 대체 가능하지만, 이 저장소는 quickjs를 쓴다.
"""
from __future__ import annotations

import argparse
import base64
from fractions import Fraction
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = ROOT / "scripts"
OUT_DIR = ROOT / "docs" / "scripts"
INVARIANTS_PATH = SCRIPTS_DIR / "invariants.json"

GRADES = {1: 8, 2: 8, 3: 7}
TOTAL_UNITS = sum(GRADES.values())

# 설정집(세계관·인물·핵심 규칙·수학 의도) 문서 경로 — 중1은 docs/episodes/, 중2는 docs/math2/episodes/, 중3은 docs/math3/
SETTINGS_DOCS = {
    "g1-unit1": "docs/episodes/ep01-midnight-classroom.md",
    "g1-unit2": "docs/episodes/ep02-market-of-signs.md",
    "g1-unit3": "docs/episodes/ep03-archive-of-names.md",
    "g1-unit4": "docs/episodes/ep04-empty-coordinate.md",
    "g1-unit5": "docs/episodes/ep05-tower-of-half-degree.md",
    "g1-unit6": "docs/episodes/ep06-room-of-one-second.md",
    "g1-unit7": "docs/episodes/ep07-solid-figures.md",
    "g1-unit8": "docs/episodes/ep08-eighth-door.md",
    "g2-unit1": "docs/math2/episodes/ep01-receipt-without-end.md",
    "g2-unit2": "docs/math2/episodes/ep02-counting-names.md",
    "g2-unit3": "docs/math2/episodes/ep03-how-much-it-holds.md",
    "g2-unit4": "docs/math2/episodes/ep04-solution-for-two.md",
    "g2-unit5": "docs/math2/episodes/ep05-tilted-route.md",
    "g2-unit6": "docs/math2/episodes/ep06-closest-to-three.md",
    "g2-unit7": "docs/math2/episodes/ep07-two-with-one-name.md",
    "g2-unit8": "docs/math2/episodes/ep08-last-sentence.md",
    "g3-unit1": "docs/math3/ep01.md",
    "g3-unit2": "docs/math3/ep02.md",
    "g3-unit3": "docs/math3/ep03.md",
    "g3-unit4": "docs/math3/ep04.md",
    "g3-unit5": "docs/math3/ep05.md",
    "g3-unit6": "docs/math3/ep06.md",
    "g3-unit7": "docs/math3/ep07.md",
}

GENERATED_NOTICE = (
    "<!-- ⚠️ 자동 생성 파일 — 직접 수정하지 마세요. "
    "원본: {source} · 재생성: python3 scripts/extract_scripts.py · 검사: --check -->"
)

# quickjs에는 브라우저의 atob가 없으므로 data.js의 암호 해독 IIFE를 위해 폴리필을 넣는다.
ATOB_POLYFILL = r"""
var __B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function atob(s) {
  s = String(s).replace(/[^A-Za-z0-9+/=]/g, '');
  var out = '';
  for (var i = 0; i < s.length; i += 4) {
    var a = __B64.indexOf(s[i]), b = __B64.indexOf(s[i + 1]);
    var c = s[i + 2] === '=' ? -1 : __B64.indexOf(s[i + 2]);
    var d = s[i + 3] === '=' ? -1 : __B64.indexOf(s[i + 3]);
    if (a < 0 || b < 0) break;
    out += String.fromCharCode((a << 2) | (b >> 4));
    if (c >= 0) out += String.fromCharCode(((b & 15) << 4) | (c >> 2));
    if (d >= 0) out += String.fromCharCode(((c & 3) << 6) | d);
  }
  return out;
}
function btoa(s) {
  var out = '';
  for (var i = 0; i < s.length; i += 3) {
    var a = s.charCodeAt(i), b = s.charCodeAt(i + 1), c = s.charCodeAt(i + 2);
    out += __B64[(a >> 2) & 63];
    out += __B64[((a & 3) << 4) | ((b || 0) >> 4)];
    out += isNaN(b) ? '=' : __B64[((b & 15) << 2) | ((c || 0) >> 6)];
    out += isNaN(c) ? '=' : __B64[c & 63];
  }
  return out;
}
"""

WHO_FALLBACK = {"narr": "나레이션", "you": "나(플레이어)"}


def unit_ids():
    """(grade, unit, key) 목록 — g1-unit1 … g3-unit7"""
    for g, n in GRADES.items():
        for u in range(1, n + 1):
            yield g, u, f"g{g}-unit{u}"


def unit_dir(g: int, u: int) -> Path:
    return ROOT / "escape" / f"g{g}" / f"unit{u}"


def load_game(g: int, u: int) -> dict:
    """data.js를 quickjs로 실행해 GAME 객체를 dict로 돌려준다."""
    try:
        import quickjs  # type: ignore
    except ImportError as exc:  # pragma: no cover
        sys.exit("quickjs가 필요합니다: python3 -m pip install quickjs  (원인: %s)" % exc)
    src = (unit_dir(g, u) / "js" / "data.js").read_text(encoding="utf-8")
    ctx = quickjs.Context()
    ctx.eval(ATOB_POLYFILL)
    ctx.eval(src)
    return json.loads(ctx.eval("JSON.stringify(GAME)"))


def resolve_password(G: dict) -> str:
    """meta.password 또는 meta.passwordEnc(atob)에서 2단계 입장 암호를 얻는다."""
    meta = G.get("meta") or {}
    pw = meta.get("password") or ""
    if pw:
        return str(pw)
    enc = meta.get("passwordEnc")
    if enc:
        try:
            return base64.b64decode(enc).decode("utf-8")
        except Exception:
            return ""
    return ""


def resolve_save_key(g: int, u: int, G: dict) -> str:
    """engine.js의 SAVE_KEY(또는 meta.saveKey)를 읽는다. 절대 불변값."""
    meta_key = (G.get("meta") or {}).get("saveKey")
    if meta_key:
        return str(meta_key)
    eng = (unit_dir(g, u) / "js" / "engine.js").read_text(encoding="utf-8")
    m = re.search(r'const\s+SAVE_KEY\s*=\s*(?:GAME\.meta\.saveKey\s*\|\|\s*)?["\']([^"\']+)["\']', eng)
    if m:
        return m.group(1)
    m = re.search(r'const\s+SAVE_KEY\s*=\s*["\']([^"\']+)["\']', eng)
    if m:
        return m.group(1)
    return ""


def unit_page_meta(g: int, u: int) -> dict:
    """단원 index.html의 <title>·설명에서 에피소드 표기를 뽑는다."""
    page = (unit_dir(g, u) / "index.html").read_text(encoding="utf-8")
    title = re.search(r"<title>(.*?)</title>", page, re.S)
    desc = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', page)
    title_txt = html.unescape(title.group(1).strip()) if title else ""
    head = title_txt.split(" — ")[0].strip()
    # "여덟 번째 문 · EP01 1시의 교실" / "빈 페이지 · S2-EP04 두 사람의 해" / "해가 없는 이름 · S3-EP03"
    ep_code, ep_title = "", ""
    m = re.search(r"(S[23]-EP\d+|EP\d+)\s*(.*)$", head)
    if m:
        ep_code = m.group(1)
        ep_title = m.group(2).strip()
        prefix = head[: m.start()].strip().rstrip("·").strip()
        if not ep_title and prefix:
            ep_title = prefix
    else:
        ep_code, ep_title = head, ""
    return {
        "title_txt": title_txt,
        "ep_code": ep_code,
        "ep_title": ep_title,
        "desc": html.unescape(desc.group(1).strip()) if desc else "",
    }


_SUP_MAP = str.maketrans("0123456789+-=()n", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿ")


def _sup_repl(m: re.Match) -> str:
    inner = m.group(1)
    if all(ch in "0123456789+-=()n" for ch in inner):
        return inner.translate(_SUP_MAP)
    return f"^({inner})"


def _fmt_ans(val, is_frac: bool):
    if is_frac and isinstance(val, float) and not val.is_integer():
        return str(Fraction(val).limit_denominator(1000))
    return val


def strip_html(s: str) -> str:
    """해설·안내의 HTML을 읽기용 플레인 텍스트로 바꾼다."""
    if not isinstance(s, str):
        return str(s)
    s = re.sub(r"(?is)<script.*?</script>", "", s)
    s = re.sub(r"(?is)<style.*?</style>", "", s)
    s = re.sub(r"(?is)<sup>(.*?)</sup>", _sup_repl, s)
    s = re.sub(r"(?i)<br\s*/?>", "\n", s)
    s = re.sub(r"(?i)</(p|div|li|h[1-6]|tr)>", "\n", s)
    s = re.sub(r"(?i)<li[^>]*>", "- ", s)
    s = re.sub(r"</?[a-zA-Z][a-zA-Z0-9]*(?:\s+[^<>]*)?\s*/?>", "", s)
    s = html.unescape(s)
    lines = [ln.strip() for ln in s.splitlines()]
    # 빈 줄은 최대 한 줄로 압축
    out, blank = [], False
    for ln in lines:
        if not ln:
            if not blank and out:
                out.append("")
            blank = True
        else:
            out.append(ln)
            blank = False
    return "\n".join(out).strip()


class Renderer:
    def __init__(self, g: int, u: int, G: dict):
        self.g, self.u, self.G = g, u, G
        self.meta = G.get("meta") or {}
        self.chars = G.get("characters") or {}
        self.items = G.get("items") or {}
        self.who_seen = set()

    # ── 이름 ────────────────────────────────────────────────
    def who(self, key) -> str:
        if key is None:
            return ""
        if key in WHO_FALLBACK:
            return WHO_FALLBACK[key]
        ch = self.chars.get(key)
        if ch and ch.get("name"):
            return str(ch["name"])
        return str(key)

    def item_name(self, key) -> str:
        it = self.items.get(key)
        if it and it.get("name"):
            return f"{it['name']} (`{key}`)"
        return f"`{key}`"

    # ── 대사 ────────────────────────────────────────────────
    @staticmethod
    def is_line(v) -> bool:
        return isinstance(v, dict) and isinstance(v.get("text"), str) and ("who" in v or "ok" in v)

    def line_md(self, line: dict, prefix: str = "> ") -> list[str]:
        who = line.get("who")
        text = str(line.get("text", ""))
        tag = line.get("tag")
        feedback = line.get("feedback")
        speaker = self.who(who) if who is not None else ""
        label = f"**{speaker}**" if speaker else "**—**"
        if tag:
            label += f" 〔{tag}〕"
        hard = "  " if prefix.lstrip().startswith(">") else ""
        parts = strip_html(text).split("\n")
        out = [f"{prefix}{label}: {parts[0]}".rstrip() + hard]
        for p in parts[1:]:
            out.append((f"{prefix}{p}".rstrip() + hard) if p else prefix.rstrip())
        if feedback:
            fb = strip_html(str(feedback))
            for fbline in fb.split("\n"):
                out.append(f"{prefix}↳ 피드백: {fbline}".rstrip() + hard)
        return out

    def lines_md(self, lines, heading: str | None = None, quote: bool = True) -> list[str]:
        out = []
        if heading:
            out.append(heading)
        if not lines:
            return out
        for ln in lines:
            if self.is_line(ln):
                out += self.line_md(ln)
            elif isinstance(ln, str):
                out.append(f"> {ln}")
            else:
                out += self.generic(ln, 0)
        if quote:
            out.append("")
        return out

    # ── 필드/단계/선택지 ────────────────────────────────────
    def field_md(self, f: dict, prefix: str = "- ") -> list[str]:
        if not isinstance(f, dict):
            return [f"{prefix}{self.scalar(f)}"]
        label = f.get("label") or f.get("key") or "(필드)"
        is_frac = bool(f.get("fraction"))
        ans = _fmt_ans(f.get("answer", f.get("ans", f.get("answerText", ""))), is_frac)
        out = [f"{prefix}**{label}** → `{self.scalar(ans)}`"]
        extras = []
        for k in ("format", "example", "unit", "kind", "lead"):
            if f.get(k):
                extras.append(f"{k}: {self.scalar(f[k])}")
        if extras:
            out.append(f"{prefix}  - ({'; '.join(extras)})")
        traps = f.get("traps") or f.get("wrongTraps")
        if isinstance(traps, dict) and traps:
            out.append(f"{prefix}  - 오답 피드백:")
            for k, v in traps.items():
                if isinstance(v, dict) and isinstance(v.get("text"), str):
                    fb = f" — {strip_html(v['text'])}"
                    if v.get("feedback"):
                        fb += f" (피드백: {strip_html(v['feedback'])})"
                    out.append(f"{prefix}    - `{k}` → **{self.who(v.get('who'))}**{fb}")
                else:
                    out.append(f"{prefix}    - `{k}` → {self.scalar(v)}")
        elif isinstance(traps, list) and traps:
            out.append(f"{prefix}  - 오답 피드백:")
            for item in traps:
                if isinstance(item, dict) and isinstance(item.get("text"), str):
                    raw_k = item.get("v", item.get("value", item.get("tile", item.get("sig", item.get("expr", "?")))))
                    keyv = self.scalar(_fmt_ans(raw_k, is_frac))
                    if item.get("op") and "v" in item:
                        keyv = f"{item['op']} {keyv}"
                    out.append(f"{prefix}    - `{keyv}` → **{self.who(item.get('who'))}** — {strip_html(item['text'])}")
                else:
                    out.append(f"{prefix}    - {self.scalar(item)}")
        if f.get("wrong") and isinstance(f["wrong"], dict) and "text" in f["wrong"]:
            out.append(f"{prefix}  - 오답: **{self.who(f['wrong'].get('who'))}** — {strip_html(f['wrong']['text'])}")
        return out

    def options_md(self, options, prefix: str = "- ") -> list[str]:
        out = []
        for opt in options or []:
            if isinstance(opt, dict) and "text" in opt:
                mark = "✅ 정답" if opt.get("ok") else "선택지"
                out.append(f"{prefix}{mark}: “{strip_html(str(opt['text']))}”")
                if opt.get("who") or opt.get("feedback"):
                    fb = strip_html(str(opt.get("feedback", "")))
                    out.append(f"{prefix}  - 피드백 ({self.who(opt.get('who'))}): {fb}")
            else:
                out.append(f"{prefix}{self.scalar(opt)}")
        return out

    def step_md(self, st: dict, idx: int, indent: str = "") -> list[str]:
        if not isinstance(st, dict):
            return [f"{indent}{idx}. {self.scalar(st)}"]
        t = st.get("type", "")
        head = st.get("lead") or st.get("prompt") or st.get("question") or st.get("label") or ""
        out = [f"{indent}{idx}. **{strip_html(str(head))}**" + (f" (`{t}`)" if t else "")]
        sub = indent + "   "
        if st.get("formula"):
            out.append(f"{sub}- 식: {self.scalar(st['formula'])}")
        if st.get("prompt") and st.get("prompt") != head:
            out.append(f"{sub}- 안내: {strip_html(str(st['prompt']))}")
        if st.get("question") and st.get("question") != head:
            out.append(f"{sub}- 질문: {strip_html(str(st['question']))}")
        if st.get("plate"):
            out.append(f"{sub}- 판: {self.scalar(st['plate'])}")
        if st.get("answerText"):
            out.append(f"{sub}- 정답: `{self.scalar(st['answerText'])}`")
        if "answer" in st and not isinstance(st["answer"], (dict, list)):
            out.append(f"{sub}- 정답: `{self.scalar(st['answer'])}`")
        elif "answer" in st:
            out.append(f"{sub}- 정답: `{json.dumps(st['answer'], ensure_ascii=False)}`")
        for key in ("fields",):
            if st.get(key):
                out.append(f"{sub}- 입력 필드:")
                for f in st[key]:
                    out += self.field_md(f, sub + "  - ")
        if st.get("options"):
            out.append(f"{sub}- 선택지:")
            out += self.options_md(st["options"], sub + "  - ")
        for key in ("traps",):
            tr = st.get(key)
            if isinstance(tr, list) and tr:
                out.append(f"{sub}- 오답 피드백:")
                for item in tr:
                    if isinstance(item, dict) and "text" in item:
                        if item.get("op") and "v" in item:
                            keyv = f"{item['op']} {item['v']}"
                        else:
                            keyv = item.get("v", item.get("value", item.get("tile", item.get("sig", item.get("expr", "?")))))
                        out.append(f"{sub}  - `{keyv}` → **{self.who(item.get('who'))}** — {strip_html(item['text'])}")
                    else:
                        out.append(f"{sub}  - {self.scalar(item)}")
            elif isinstance(tr, dict) and tr:
                out.append(f"{sub}- 오답 피드백:")
                for k, v in tr.items():
                    if isinstance(v, dict) and "text" in v:
                        out.append(f"{sub}  - `{k}` → **{self.who(v.get('who'))}** — {strip_html(v['text'])}")
        if st.get("wrong"):
            out += self.line_md(st["wrong"], sub + "- 오답: ")
        for key, label in (("done", "완료 대사"), ("found", "발견"), ("limit", "한계 대사"), ("notMoved", "안내")):
            if isinstance(st.get(key), dict) and "text" in st[key]:
                out += self.line_md(st[key], f"{sub}- {label}: ")
            elif st.get(key):
                out.append(f"{sub}- {label}: {self.scalar(st[key])}")
        if st.get("balancedText"):
            out.append(f"{sub}- 완료: {strip_html(str(st['balancedText']))}")
        # 남은 스칼라 파라미터(수치·범위 등)는 한 줄로 요약
        skip = {
            "type", "lead", "prompt", "question", "label", "formula", "plate", "answer", "answerText",
            "fields", "options", "traps", "wrong", "done", "found", "limit", "notMoved", "balancedText",
            "question", "sums", "values",
        }
        rest = []
        for k, v in st.items():
            if k in skip or v in (None, "", [], {}):
                continue
            if isinstance(v, (str, int, float, bool)):
                rest.append(f"{k}={self.scalar(v)}")
            elif isinstance(v, list) and all(isinstance(x, (int, float, str)) for x in v):
                rest.append(f"{k}={self.scalar(v)}")
        if rest:
            out.append(f"{sub}- 조건: {', '.join(rest)}")
        return out

    @staticmethod
    def clean(v) -> str:
        s = str(v)
        if re.search(r"</?[a-zA-Z][a-zA-Z0-9]*(\s[^>]*)?>", s):
            s = strip_html(s)
        return s.replace("\n", " ")

    def scalar(self, v) -> str:
        if isinstance(v, bool):
            return "예" if v else "아니요"
        if v is None:
            return ""
        if isinstance(v, float) and v.is_integer():
            return str(int(v))
        if isinstance(v, dict):
            return json.dumps({k: self.scalar(x) for k, x in v.items()}, ensure_ascii=False)
        if isinstance(v, list):
            return "[" + ", ".join(self.scalar(x) for x in v) + "]"
        return self.clean(v).replace("`", "\\`")

    def generic(self, val, depth: int = 0, key: str | None = None) -> list[str]:
        """알 수 없는 구조도 빠뜨리지 않고 읽기 좋게 펼친다."""
        pad = "  " * depth
        out = []
        if self.is_line(val):
            return self.line_md(val, pad + "- ")
        if isinstance(val, dict):
            # {key: {who,text}} 트랩 맵
            if val and all(isinstance(v, dict) and "text" in v for v in val.values()):
                for k, v in val.items():
                    out.append(f"{pad}- `{k}` → **{self.who(v.get('who'))}** — {strip_html(v['text'])}")
                return out
            for k, v in val.items():
                if v in (None, "", [], {}):
                    continue
                if isinstance(v, (str, int, float, bool)):
                    txt = strip_html(str(v)) if isinstance(v, str) and "<" in str(v) else self.scalar(v)
                    out.append(f"{pad}- **{k}**: {txt}")
                elif k == "options" and isinstance(v, list):
                    out.append(f"{pad}- **선택지**:")
                    out += self.options_md(v, pad + "  - ")
                elif self.is_line(v) and not ("feedback" in v or "ok" in v):
                    out += self.line_md(v, f"{pad}- **{k}**: ")
                elif isinstance(v, list) and all(isinstance(x, (int, float, str)) for x in v):
                    out.append(f"{pad}- **{k}**: {', '.join(self.scalar(x) for x in v)}")
                else:
                    out.append(f"{pad}- **{k}**:")
                    out += self.generic(v, depth + 1, k)
            return out
        if isinstance(val, list):
            for item in val:
                if isinstance(item, dict) and "text" in item and ("ok" in item or "feedback" in item):
                    out += self.options_md([item], pad + "- ")
                elif self.is_line(item):
                    out += self.line_md(item, pad + "- ")
                elif isinstance(item, dict):
                    if "label" in item or "key" in item:
                        out += self.field_md(item, pad + "- ")
                    else:
                        out += self.generic(item, depth + 1)
                else:
                    out.append(f"{pad}- {self.scalar(item)}")
            return out
        out.append(f"{pad}- {self.scalar(val)}")
        return out

    # ── 핫스팟 ──────────────────────────────────────────────
    def hotspot_md(self, h: dict) -> list[str]:
        label = h.get("label") or h.get("id") or "핫스팟"
        out = [f"##### 🔍 {label}"]
        conds = []
        if h.get("need"):
            conds.append(f"필요 아이템: {self.item_name(h['need'])}")
        if h.get("openTool"):
            conds.append(f"도구: {self.item_name(h['openTool'])}")
        if h.get("openPuzzle"):
            conds.append("퍼즐 열기")
        if h.get("ifSolved"):
            conds.append("퍼즐 해결 후")
        if h.get("goto"):
            conds.append(f"이동: `{h['goto']}`")
        if h.get("label2"):
            conds.append(f"표기: {h['label2']}")
        if h.get("voice"):
            conds.append(f"음성: `{h['voice']}`")
        if conds:
            out.append("- 조건: " + " · ".join(conds))
        if h.get("needLines"):
            out.append("- 아직 열리지 않았을 때:")
            out += self.lines_md(h["needLines"])
        if h.get("lines"):
            out += self.lines_md(h["lines"])
        if h.get("linesAfter"):
            out.append("- 해결 후 변화:")
            out += self.lines_md(h["linesAfter"])
        if h.get("found"):
            out.append(f"- 단서: {strip_html(str(h['found']))}")
        if h.get("give"):
            out.append(f"- 획득: {self.item_name(h['give'])}")
        if h.get("giveAll"):
            out.append("- 획득: " + ", ".join(self.item_name(x) for x in h["giveAll"]))
        # 남은 키
        known = {"id", "x", "y", "label", "icon", "lines", "need", "needLines", "found", "give", "openTool",
                 "openPuzzle", "ifSolved", "goto", "voice", "giveAll", "linesAfter", "label2"}
        rest = {k: v for k, v in h.items() if k not in known and v not in (None, "", [], {})}
        if rest:
            out += self.generic(rest, 0)
        out.append("")
        return out

    # ── 퍼즐 ────────────────────────────────────────────────
    def puzzle_md(self, p: dict) -> list[str]:
        title = p.get("title") or "(제목 없음)"
        ptype = p.get("type") or "?"
        out = [f"#### 🧩 퍼즐 — {title} (`{ptype}`)"]
        if p.get("sub"):
            out.append(f"- 부제: {p['sub']}")
        if p.get("lead"):
            out.append(f"- 안내: {strip_html(str(p['lead']))}")
        for key in ("promptLine", "prompt", "question", "dataNote", "note", "findPrompt", "repairPrompt",
                    "lampLabel", "boxLabel", "counterLabel", "countLabel", "dialLabel", "unitLabel",
                    "ruleTip", "preQuestion", "emptyText"):
            if p.get(key):
                out.append(f"- {key}: {strip_html(str(p[key]))}")
        if p.get("need"):
            if isinstance(p["need"], int) and not isinstance(p["need"], bool):
                out.append(f"- 필요 장수: {p['need']}장")
            else:
                out.append(f"- 필요 아이템: {self.item_name(p['need'])}")
        if p.get("needLines"):
            out.append("- 필요 아이템 안내:")
            out += self.lines_md(p["needLines"])
        if p.get("combine"):
            c = p["combine"]
            out.append("- 단서 조합: " + (f"**{c.get('title')}** — " if c.get("title") else "") + strip_html(str(c.get("text", ""))))
            if c.get("pair"):
                out.append("  - 조합할 단서: " + ", ".join(f"`{x}`" for x in c["pair"]))
        if p.get("requireBefore"):
            rb = p["requireBefore"]
            out.append(f"- 선행 조건: `{rb.get('flag', '')}`")
            if rb.get("lines"):
                out += self.lines_md(rb["lines"])

        # ─ 정답/기믹 구조물 ─
        handled = {
            "type", "title", "sub", "icon", "lead", "promptLine", "prompt", "question", "dataNote", "note",
            "findPrompt", "repairPrompt", "lampLabel", "boxLabel", "counterLabel", "countLabel", "dialLabel",
            "unitLabel", "ruleTip", "preQuestion", "emptyText", "need", "needLines", "combine", "requireBefore",
            "wrong", "wrongCommon", "solveLines", "explanation", "reward", "rewardLine", "hints",
        }
        out.append("")
        out.append("**기믹 · 조건 · 정답**")
        out.append("")

        # 자주 쓰는 구조는 친절하게 먼저
        if p.get("fields"):
            out.append("- 입력 필드:")
            for f in p["fields"]:
                out += self.field_md(f, "  - ")
        if p.get("first"):
            f = p["first"]
            out.append("- 첫 번째 칸:")
            out.append(f"  - 문제: {strip_html(str(f.get('prompt', '')))}")
            out.append(f"  - 정답: `{self.scalar(f.get('answer'))}`")
            if f.get("traps"):
                out.append("  - 오답 피드백:")
                for k, v in f["traps"].items():
                    out.append(f"    - `{k}` → **{self.who(v.get('who'))}** — {strip_html(v.get('text', ''))}")
        if p.get("steps"):
            out.append("- 단계별 퍼즐:")
            for i, st in enumerate(p["steps"], 1):
                out += self.step_md(st, i, "  ")
        if p.get("options"):
            out.append("- 선택지:")
            out += self.options_md(p["options"], "  - ")
        if p.get("after"):
            out.append("- 이어지는 문제:")
            out += self.generic(p["after"], 1)
        if p.get("afterChoices"):
            out.append("- 이어지는 판단:")
            for q in p["afterChoices"]:
                out.append(f"  - **{strip_html(str(q.get('prompt', '')))}**")
                out += self.options_md(q.get("options"), "    - ")
        if p.get("rounds"):
            out.append("- 라운드:")
            for q in p["rounds"]:
                out.append(f"  - {strip_html(str(q.get('sentence', q.get('prompt', ''))))}")
                if q.get("phrases"):
                    out.append(f"    - 구절: {q['phrases']}")
                if q.get("tiles"):
                    out.append(f"    - 조각: {q['tiles']}")
                if q.get("answer"):
                    out.append(f"    - 정답: `{q['answer']}`")
                if q.get("note"):
                    out.append(f"    - 메모: {strip_html(str(q['note']))}")
                for k in ("wrong", "wrongAll", "wrongOrder"):
                    if isinstance(q.get(k), dict) and "text" in q[k]:
                        out += self.line_md(q[k], f"    - 오답({k}): ")
        if p.get("rows"):
            out.append("- 표:")
            for row in p["rows"]:
                if isinstance(row, dict):
                    out.append("  - " + " · ".join(f"{k}: {self.scalar(v)}" for k, v in row.items()))
                else:
                    out.append(f"  - {self.scalar(row)}")
        if p.get("cases"):
            out.append("- 경우:")
            for c in p["cases"]:
                out.append("  - " + (strip_html(str(c.get("text", c.get("lead", "")))) if isinstance(c, dict) else self.scalar(c)))
                if isinstance(c, dict):
                    for k, v in c.items():
                        if k in ("text", "lead"):
                            continue
                        if isinstance(v, (str, int, float, bool)):
                            out.append(f"    - {k}: {self.scalar(v)}")
                        elif isinstance(v, dict) and "text" in v:
                            out += self.line_md(v, "    - ")
                        else:
                            out += self.generic(v, 2, k)
        if p.get("doors"):
            out.append("- 문:")
            for d in p["doors"]:
                if isinstance(d, dict):
                    out.append("  - " + " · ".join(f"{k}: {self.scalar(v)}" for k, v in d.items()))
                else:
                    out.append(f"  - {self.scalar(d)}")
        if p.get("bars"):
            out.append(f"- 막대: {self.scalar(p['bars'])}")
        if p.get("tapes"):
            out.append(f"- 관측 카드: {self.scalar(p['tapes'])}")
        if p.get("planks"):
            out.append("- 판자: " + self.scalar(p["planks"]))
        if p.get("tiles"):
            out.append("- 조각: " + self.scalar(p["tiles"]))
        if p.get("points"):
            out.append("- 점: " + self.scalar(p["points"]))
        if p.get("orders"):
            out.append("- 순서: " + self.scalar(p["orders"]))
        if p.get("pairs"):
            out.append("- 짝: " + self.scalar(p["pairs"]))
        if p.get("stories") and p.get("graphs"):
            out.append("- 이야기: " + self.scalar(p["stories"]))
            out.append("- 그래프: " + self.scalar(p["graphs"]))
        if p.get("weights"):
            out.append("- 추: " + self.scalar(p["weights"]))
        if p.get("targets"):
            out.append("- 목표: " + self.scalar(p["targets"]))
        if p.get("classes"):
            out.append("- 계급: " + self.scalar(p["classes"]))
        if p.get("cards"):
            out.append("- 카드: " + self.scalar(p["cards"]))
        if p.get("decision") or p.get("dec") or p.get("eraser") or p.get("pour") or p.get("reveal") or p.get("stamp") or p.get("fold") or p.get("curve") or p.get("grid") or p.get("marks") or p.get("sector") or p.get("verdicts") or p.get("radii") or p.get("cups") or p.get("plates") or p.get("left") or p.get("right"):
            for k in ("decision", "dec", "eraser", "pour", "reveal", "stamp", "fold", "curve", "grid", "marks",
                      "verdicts", "radii", "cups", "plates", "left", "right"):
                if p.get(k) is not None:
                    if isinstance(p[k], dict) and p[k].get("hidden"):
                        pv = dict(p[k]); pv["hidden"] = strip_html(str(pv["hidden"]))
                        out.append(f"- {k}: " + json.dumps(pv, ensure_ascii=False))
                    else:
                        out.append(f"- {k}: " + self.scalar(p[k]))

        # 나머지 키를 일반 렌더러로 (오답 피드백에서 따로 보여 줄 트랩 키는 제외)
        trap_like = {k for k in p.keys() if k.endswith("Traps") or k in (
            "traps", "angleTraps", "wrongPairs", "wrongPair", "wrongX", "nearTrap", "missing", "short",
            "over", "under", "emptyHint", "swapHint", "pickHint", "followUp")}
        rest = {k: v for k, v in p.items() if k not in handled and k not in trap_like and k not in {
            "fields", "first", "steps", "options", "after", "afterChoices", "rounds", "rows", "cases", "doors",
            "bars", "tapes", "planks", "tiles", "points", "orders", "pairs", "stories", "graphs", "weights",
            "targets", "classes", "cards", "decision", "dec", "eraser", "pour", "reveal", "stamp", "fold",
            "curve", "grid", "marks", "verdicts", "radii", "cups", "plates", "left", "right",
        } and v not in (None, "", [], {})}
        if rest:
            out += self.generic(rest, 0)

        # ─ 오답 피드백 ─
        out.append("")
        out.append("**오답 피드백**")
        out.append("")
        wrong_is_map = isinstance(p.get("wrong"), dict) and "text" not in p.get("wrong", {})
        if p.get("wrong"):
            if wrong_is_map:
                # 이야기별 오답이 키로 묶인 형태(예: graphmatch) — 키별로 펼친다
                out.append("- **wrong**:")
                for kk, vv in p["wrong"].items():
                    if isinstance(vv, dict) and "text" in vv:
                        out.append(f"  - `{kk}` → **{self.who(vv.get('who'))}** — {strip_html(vv['text'])}")
                    else:
                        out.append(f"  - `{kk}` → {self.scalar(vv)}")
            else:
                out += self.line_md(p["wrong"], "> ")
        if p.get("wrongCommon"):
            out.append("")
            out.append("공통 오답 피드백:")
            out.append("")
            out += self.line_md(p["wrongCommon"], "> ")
        trap_keys = [k for k in p.keys() if k.endswith("Traps") or k in ("traps", "angleTraps", "wrongPairs", "wrongPair", "wrongX", "nearTrap", "missing", "short", "over", "under", "emptyHint", "swapHint", "pickHint", "followUp")]
        if not trap_keys and not wrong_is_map and not p.get("wrongCommon"):
            out.append("(없음)")
        for k in trap_keys:
            v = p.get(k)
            if isinstance(v, dict) and isinstance(v.get("text"), str) and "who" in v:
                out += self.line_md(v, f"- **{k}**: ")
            elif isinstance(v, dict):
                out.append(f"- **{k}**:")
                for kk, vv in v.items():
                    if isinstance(vv, dict) and "text" in vv:
                        out.append(f"  - `{kk}` → **{self.who(vv.get('who'))}** — {strip_html(vv['text'])}")
                    else:
                        out.append(f"  - `{kk}` → {self.scalar(vv)}")
            elif isinstance(v, list):
                out.append(f"- **{k}**:")
                for item in v:
                    if isinstance(item, dict) and "text" in item:
                        out.append(f"  - `{self.scalar(item.get('v', item.get('value', '')))}` → **{self.who(item.get('who'))}** — {strip_html(item['text'])}")
                    else:
                        out.append(f"  - {self.scalar(item)}")
            elif v not in (None, ""):
                out.append(f"- **{k}**: {self.scalar(v)}")
        out.append("")

        # ─ 풀이 대사 ─
        if p.get("solveLines"):
            out.append("**풀이 대사**")
            out.append("")
            out += self.lines_md(p["solveLines"])

        # ─ 보상 ─
        if p.get("reward") or p.get("rewardLine"):
            out.append("**보상**")
            out.append("")
            if p.get("reward"):
                out.append(f"- 아이템: {self.item_name(p['reward'])}")
            if p.get("rewardLine"):
                out.append(f"- 연출: {strip_html(str(p['rewardLine']))}")
            out.append("")

        # ─ 해설 ─
        if p.get("explanation"):
            out.append("**해설**")
            out.append("")
            exp = strip_html(str(p["explanation"]))
            for ln in exp.split("\n"):
                out.append(f"> {ln}" if ln else ">")
            out.append("")
        return out

    # ── 방 ──────────────────────────────────────────────────
    def room_md(self, stage_no: int, idx: int, r: dict) -> list[str]:
        no = r.get("no") or f"{idx:02d}"
        name = r.get("name") or "(이름 없음)"
        out = [f"### {stage_no}단계 · 방 {no} — {name}"]
        info = []
        if r.get("nameEn"):
            info.append(f"`{r['nameEn']}`")
        if r.get("clock"):
            info.append(f"시각 {r['clock']}")
        if r.get("topic"):
            info.append(f"주제: {r['topic']}")
        if r.get("id"):
            info.append(f"id `{r['id']}`")
        if info:
            out.append("- " + " · ".join(info))
        if r.get("bg"):
            out.append(f"- 배경: `{r['bg']}`")
        out.append("")

        if r.get("gate"):
            g = r["gate"]
            out.append("#### 🚪 방 입장 조건 (gate)")
            if g.get("clues"):
                out.append("- 필요한 단서: " + ", ".join(f"`{c}`" for c in g["clues"]))
            if g.get("nudge"):
                out.append("- 아직 단서가 모자랄 때:")
                out += self.lines_md(g["nudge"])
            rest = {k: v for k, v in g.items() if k not in ("clues", "nudge") and v not in (None, "", [], {})}
            if rest:
                out += self.generic(rest, 0)
            out.append("")

        if r.get("clues"):
            out.append("- 수집 단서(핫스팟 id): " + ", ".join(f"`{c}`" for c in r["clues"]))
        if r.get("exitHotspot") or r.get("fabLabel") or r.get("next") or r.get("open"):
            extra = []
            if r.get("exitHotspot"):
                extra.append(f"나가는 곳: `{r['exitHotspot']}`")
            if r.get("fabLabel"):
                extra.append(f"버튼: {r['fabLabel']}")
            if r.get("next"):
                extra.append(f"다음 방: `{r['next']}`")
            if r.get("open") is not None:
                extra.append(f"open: {r['open']}")
            out.append("- " + " · ".join(extra))
        if r.get("enter"):
            out.append("#### 📖 입장 대사")
            out.append("")
            out += self.lines_md(r["enter"])

        if r.get("hotspots"):
            out.append("#### 🔎 핫스팟")
            out.append("")
            for h in r["hotspots"]:
                out += self.hotspot_md(h)

        if r.get("puzzle"):
            out += self.puzzle_md(r["puzzle"])

        if r.get("hints"):
            out.append("#### 💡 힌트")
            out.append("")
            for i, hint in enumerate(r["hints"], 1):
                out.append(f"{i}. {strip_html(str(hint))}")
            out.append("")
        return out

    # ── 스테이지 ────────────────────────────────────────────
    def stage_md(self, stage_no: int) -> list[str]:
        sd = (self.G.get("stages") or {}).get(str(stage_no)) or {}
        stage_name = re.sub(r"^\s*\d단계\s*[·:.-]?\s*", "", str(sd.get("name", ""))).strip() or str(sd.get("name", ""))
        out = [f"## {stage_no}단계 — {stage_name}"]
        out.append("")
        if sd.get("label") or sd.get("tagline"):
            out.append("- " + " · ".join(x for x in [sd.get("label", ""), sd.get("tagline", "")] if x))
        if sd.get("shortName"):
            out.append(f"- 짧은 이름: {sd['shortName']}")
        st = sd.get("start") or {}
        if st:
            out.append("- 시작: " + " · ".join(f"{k}: {v}" for k, v in st.items() if v))
        fin = sd.get("finale") or {}
        if fin:
            out.append("- 피날레: " + " · ".join(f"{k}: {v}" for k, v in fin.items() if v))
        out.append("")
        for i, room in enumerate(sd.get("rooms") or [], 1):
            out += self.room_md(stage_no, i, room)
        end = sd.get("ending") or {}
        if end:
            out += self.ending_md(stage_no, end)
        if sd.get("recap"):
            out.append(f"#### 📝 {stage_no}단계 개념 회고 (recap)")
            out.append("")
            for item in sd["recap"]:
                out.append(f"- **{item.get('title', '')}** — {strip_html(str(item.get('body', '')))}")
            out.append("")
        return out

    def ending_md(self, stage_no: int, end: dict) -> list[str]:
        kind = "일반 엔딩" if stage_no == 1 else "진엔딩"
        out = [f"## {kind} — {end.get('title', '')}"]
        out.append("")
        if end.get("label") or end.get("id"):
            out.append("- " + " · ".join(x for x in [end.get("label", ""), (f"id `{end['id']}`" if end.get("id") else "")] if x))
        if end.get("bg"):
            out.append(f"- 배경: `{end['bg']}`")
        if end.get("cuts"):
            out.append("")
            out.append("### 엔딩 컷")
            out.append("")
            for i, cut in enumerate(end["cuts"], 1):
                img = cut.get("bg") or cut.get("img") or ""
                cap = cut.get("caption") or cut.get("cap") or ""
                out.append(f"{i}. `{img}` — {strip_html(str(cap))}")
        if end.get("handLine"):
            out.append(f"- 손글씨: {end['handLine']}")
        if end.get("letterTitle"):
            out.append("")
            out.append(f"### ✉️ {end['letterTitle']}")
            out.append("")
            for ln in end.get("letter") or []:
                out.append(f"> {ln}" if str(ln) != "" else ">")
        if end.get("noteKicker"):
            out.append("")
            out.append(f"**{end['noteKicker']}**")
        if end.get("note"):
            out.append("")
            out.append(f"**이면 · 기록**: {strip_html(str(end['note']))}")
        if end.get("outro"):
            out.append("")
            out.append(f"**아웃트로**: {strip_html(str(end['outro']))}")
        out.append("")
        return out

    # ── 문서 전체 ────────────────────────────────────────────
    def document(self) -> str:
        g, u = self.g, self.u
        source = f"escape/g{g}/unit{u}/js/data.js"
        pm = unit_page_meta(g, u)
        series = ("마법 아카데미 · 시간 미궁" if str(self.meta.get("title") or "").startswith("마법 아카데미") else "아직 쓰이지 않은") if g == 3 else (self.meta.get("title") or "")
        ep_code = pm["ep_code"] or self.meta.get("episode") or self.meta.get("ep") or f"EP{u:02d}"
        ep_title = pm["ep_title"]
        unit_name = self.meta.get("unit") or ""
        password = resolve_password(self.G)
        save_key = resolve_save_key(g, u, self.G)
        sd1 = (self.G.get("stages") or {}).get("1") or {}
        sd2 = (self.G.get("stages") or {}).get("2") or {}

        out = [GENERATED_NOTICE.format(source=source), ""]
        head_title = f"{series} · {ep_code}" + (f" 「{ep_title}」" if ep_title else "")
        out.append(f"# {head_title} — 중{g} {u}단원 대사집")
        out.append("")
        out.append("> ⚠️ **자동 생성 파일입니다. 직접 수정하지 마세요.**")
        out.append(f"> 원본은 `{source}` 하나뿐이며, 내용을 바꾸려면 `data.js`를 고친 뒤")
        out.append("> `python3 scripts/extract_scripts.py`로 다시 생성합니다. 설정·세계관은 `docs/`의 설정집을 보세요.")
        out.append("")
        out.append("## 단원 정보")
        out.append("")
        out.append(f"- 시리즈: **{series}** · 에피소드: `{ep_code}`" + (f" 「{ep_title}」" if ep_title else ""))
        out.append(f"- 단원: 중{g} {u}단원 — {unit_name}")
        out.append(f"- 2단계 입장 암호: `{password or '(없음)'}`")
        out.append(f"- SAVE_KEY: `{save_key or '(없음)'}`")
        out.append(f"- 분량: 1단계 {len(sd1.get('rooms') or [])}방 → 일반 엔딩 「{sd1.get('ending', {}).get('title', '')}」 → 2단계 {len(sd2.get('rooms') or [])}방 → 진엔딩 「{sd2.get('ending', {}).get('title', '')}」")
        out.append(f"- 원본: `{source}`")
        out.append("")

        # 인물
        if self.chars:
            out.append("## 등장인물")
            out.append("")
            for key, ch in self.chars.items():
                out.append(f"- **{ch.get('name', key)}** (`{key}`) — {ch.get('role', '')}")
            out.append("")

        # 아이템
        if self.items:
            out.append("## 소지품")
            out.append("")
            for key, it in self.items.items():
                out.append(f"- **{it.get('name', key)}** (`{key}`) — {it.get('desc', '')}")
            out.append("")

        # 인트로
        out.append("## 인트로")
        out.append("")
        for beat in (self.G.get("intro") or {}).get("beats") or []:
            kicker = beat.get("kicker", "")
            line = strip_html(str(beat.get("line", "")))
            out.append(f"- **{kicker}** — {line}")
        out.append("")

        out += self.stage_md(1)
        out += self.stage_md(2)
        return "\n".join(out).rstrip() + "\n"


def build_unit_doc(g: int, u: int) -> tuple[str, dict]:
    G = load_game(g, u)
    r = Renderer(g, u, G)
    pm = unit_page_meta(g, u)
    meta = G.get("meta") or {}
    return r.document(), {
        "g": g, "u": u, "key": f"g{g}-unit{u}",
        "series": (("마법 아카데미 · 시간 미궁" if str(meta.get("title") or "").startswith("마법 아카데미") else "아직 쓰이지 않은") if g == 3 else (meta.get("title") or "")),
        "episode": pm["ep_code"] or meta.get("episode") or meta.get("ep") or f"EP{u:02d}",
        "ep_title": pm["ep_title"],
        "unit": meta.get("unit") or "",
        "password": resolve_password(G),
        "save_key": resolve_save_key(g, u, G),
        "rooms1": len(((G.get("stages") or {}).get("1") or {}).get("rooms") or []),
        "rooms2": len(((G.get("stages") or {}).get("2") or {}).get("rooms") or []),
        "path": f"escape/g{g}/unit{u}",
    }


def build_index(infos: list[dict]) -> str:
    lines = [
        "<!-- ⚠️ 자동 생성 파일 — 직접 수정하지 마세요. 재생성: python3 scripts/extract_scripts.py -->",
        "",
        "# 방탈출 23개 단원 대사집 (자동 추출)",
        "",
        "> ⚠️ **자동 생성 파일입니다. 직접 수정하지 마세요.**",
        "> 모든 대사집은 각 단원의 `js/data.js`만을 원본(Single Source of Truth)으로 `scripts/extract_scripts.py`가",
        "> 플레이 순서(인트로 → 1단계 방 → 일반 엔딩 → 2단계 방 → 진엔딩)대로 펼친 읽기 전용 문서입니다.",
        "",
        "## 설정집과 대사집의 역할 분리",
        "",
        "| 구분 | 문서 | 역할 | 수정 방식 |",
        "| --- | --- | --- | --- |",
        "| **설정집** | `docs/world-bible.md`, `docs/characters/*`, `docs/episodes/ep01~08.md` (중1) · `docs/math2/world-bible.md`, `docs/math2/episodes/ep01~08.md` (중2) · `docs/math3/world-bible.md`, `docs/math3/ep01~07.md` (중3) | 세계관 · 인물 · 핵심 규칙 · 수학 의도 · 단원 설계 청사진 | 사람이 직접 작성·수정 |",
        "| **대사집** | `docs/scripts/g1-unit1.md` ~ `docs/scripts/g3-unit7.md` | 게임에 실제로 나오는 방 정보 · 기믹/조건 · 대사 · 선택지 · 피드백 · 엔딩 컷/편지 · 해설 | `data.js`에서 자동 추출 (직접 수정 금지) |",
        "| **게임 원본** | `escape/g1~g3/unit*/js/data.js` | 게임이 실제로 읽는 유일한 원본 | 사람이 수정하고 커밋 |",
        "",
        "### 변경 시 같은 커밋 동시 수정 규칙",
        "",
        "1. 게임의 대사 · 방 · 퍼즐 · 엔딩을 바꾸면 **`data.js`**를 고친다.",
        "2. 그 변경이 설정(시각·시간표, 인물 역할·동선, 결말·복선, 핵심 규칙)에 닿으면 **같은 커밋에서 해당 설정집(`docs/.../ep*.md`, 필요하면 `world-bible.md`·`characters/*`)도 함께 고친다.**",
        "3. 같은 커밋에서 `python3 scripts/extract_scripts.py`를 실행해 **`docs/scripts/`를 다시 생성**한다.",
        "4. 커밋 전에 `python3 scripts/extract_scripts.py --check`로 `data.js ↔ docs/scripts` 일치와 불변값(2단계 입장 암호, `SAVE_KEY`, 단원 수 23개, 구경로 리다이렉트)을 확인한다.",
        "5. 설정집만 바꾸고 게임을 안 바꾸는 '선행 설계'는 허용하지만, 그 경우에도 게임 구현 커밋에서 대사집을 다시 생성한다. 대사집을 손으로 고치지 않는다.",
        "",
        "## 생성·검사 명령",
        "",
        "```bash",
        "python3 scripts/extract_scripts.py                # 23개 대사집 + 이 README 재생성",
        "python3 scripts/extract_scripts.py --check        # 동기화·불변값 검사 (PASS/FAIL)",
        "```",
        "",
        "- 불변값 매니페스트: `scripts/invariants.json` (2단계 입장 암호 · `SAVE_KEY` · 단원 수 · 구경로)",
        "- 대사집은 공개 허브(`index.html`, `escape/index.html`)에서 링크하지 않는다.",
        "- 중2 일부 단원(EP02~EP08)과 중3 단원은 `data.js`에 정답이 해시(`h:…`)로 저장되어 있어 대사집의 '정답' 칸에 해시가 보일 수 있다. 같은 퍼즐의 **해설** 절에 정답 본문이 적혀 있으니 함께 본다.",
        "- `--check`는 `data.js ↔ docs/scripts` 일치, 2단계 입장 암호·`SAVE_KEY`·단원 수(23)·구경로 리다이렉트와 함께 **설정집(`ep*.md`)에 현재 방 이름·엔딩 제목·암호·SAVE_KEY·구현 경로가 반영됐는지**도 검사한다.",
        "",
        "## 단원별 대사집",
        "",
        "| 단원 | 시리즈 · 화 | 제목 | 단원명 | 방 (1/2단계) | 2단계 암호 | SAVE_KEY | 대사집 |",
        "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ]
    for info in infos:
        fn = f"{info['key']}.md"
        lines.append(
            f"| 중{info['g']} {info['u']}단원 | {info['series']} · {info['episode']} | {info['ep_title']} | "
            f"{info['unit']} | {info['rooms1']}/{info['rooms2']} | `{info['password']}` | `{info['save_key']}` | "
            f"[{fn}](./{fn}) |"
        )
    lines.append("")
    lines.append(f"- 총 **{len(infos)}개 단원** (중1 {GRADES[1]} · 중2 {GRADES[2]} · 중3 {GRADES[3]})")
    lines.append("")
    return "\n".join(lines)


def build_invariants(infos: list[dict]) -> dict:
    return {
        "note": "핵심 불변값 — 2단계 입장 암호 · SAVE_KEY · 단원 수. scripts/extract_scripts.py --check가 검사한다.",
        "grade_counts": {f"g{g}": n for g, n in GRADES.items()},
        "unit_count": TOTAL_UNITS,
        "units": {
            info["key"]: {
                "path": info["path"],
                "episode": info["episode"],
                "password": info["password"],
                "save_key": info["save_key"],
                "rooms": [info["rooms1"], info["rooms2"]],
            }
            for info in infos
        },
    }


def cmd_generate(only: str | None = None):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    infos = []
    for g, u, key in unit_ids():
        doc, info = build_unit_doc(g, u)
        infos.append(info)
        if only:
            if key == only:
                print(doc)
            continue
        (OUT_DIR / f"{key}.md").write_text(doc, encoding="utf-8")
    if only:
        return
    (OUT_DIR / "README.md").write_text(build_index(infos), encoding="utf-8")
    inv = build_invariants(infos)
    if not INVARIANTS_PATH.exists():
        INVARIANTS_PATH.write_text(json.dumps(inv, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"created {INVARIANTS_PATH.relative_to(ROOT)}")
    print(f"generated {len(infos)} scripts → docs/scripts/ (+ README.md)")


def cmd_write_invariants():
    infos = [build_unit_doc(g, u)[1] for g, u, _ in unit_ids()]
    INVARIANTS_PATH.write_text(json.dumps(build_invariants(infos), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {INVARIANTS_PATH.relative_to(ROOT)}")


def cmd_check() -> int:
    errors = []
    warnings = []

    if not INVARIANTS_PATH.exists():
        print("FAIL: scripts/invariants.json 이 없습니다. 먼저 --write-invariants 로 만드세요.")
        return 1
    inv = json.loads(INVARIANTS_PATH.read_text(encoding="utf-8"))

    # 1) 단원 수·학년별 수
    if inv.get("unit_count") != TOTAL_UNITS:
        errors.append(f"단원 수 불변값 불일치: manifest={inv.get('unit_count')} 실제={TOTAL_UNITS}")
    for g, n in GRADES.items():
        actual = len([d for d in (ROOT / "escape" / f"g{g}").glob("unit*") if (d / "js" / "data.js").exists()])
        if actual != n:
            errors.append(f"중{g} 단원 폴더 수 불일치: 기대 {n} · 실제 {actual}")
        if inv.get("grade_counts", {}).get(f"g{g}") != n:
            errors.append(f"중{g} 단원 수 불변값 불일치: manifest={inv.get('grade_counts', {}).get(f'g{g}')}")
    actual_units = sorted(
        f"g{g}-unit{u}" for g, u, _ in unit_ids() if (unit_dir(g, u) / "js" / "data.js").exists()
    )
    if len(actual_units) != TOTAL_UNITS:
        errors.append(f"data.js가 있는 단원이 {len(actual_units)}개 (기대 {TOTAL_UNITS})")
    if set(inv.get("units", {}).keys()) != {k for _, _, k in unit_ids()}:
        errors.append("invariants.json의 units 키가 23개 단원과 다릅니다")

    infos = []
    docs_checked = 0
    for g, u, key in unit_ids():
        try:
            doc, info = build_unit_doc(g, u)
        except Exception as exc:
            errors.append(f"{key}: data.js 로드 실패 — {exc}")
            continue
        infos.append(info)
        exp = inv["units"].get(key, {})
        # 2) 불변값: 암호 · SAVE_KEY · 방 수
        if info["password"] != exp.get("password"):
            errors.append(f"{key}: 2단계 입장 암호 불변값 어긋남 — 기대 {exp.get('password')!r} · data.js {info['password']!r}")
        if not info["password"]:
            errors.append(f"{key}: 2단계 입장 암호가 비어 있음")
        if info["save_key"] != exp.get("save_key"):
            errors.append(f"{key}: SAVE_KEY 불변값 어긋남 — 기대 {exp.get('save_key')!r} · 실제 {info['save_key']!r}")
        if [info["rooms1"], info["rooms2"]] != exp.get("rooms"):
            warnings.append(f"{key}: 방 수 변경 {exp.get('rooms')} → {[info['rooms1'], info['rooms2']]}")
        # SAVE_KEY가 data.js/meta/engine 양쪽에 있으면 서로 같은지
        meta_sk = (load_game(g, u).get("meta") or {}).get("saveKey")
        if meta_sk and meta_sk != info["save_key"]:
            errors.append(f"{key}: meta.saveKey({meta_sk!r})와 engine SAVE_KEY({info['save_key']!r}) 불일치")
        # 3) data.js ↔ docs/scripts 대사집 일치
        p = OUT_DIR / f"{key}.md"
        if not p.exists():
            errors.append(f"{key}: {p.relative_to(ROOT)} 없음")
        else:
            on_disk = p.read_text(encoding="utf-8")
            if on_disk != doc:
                errors.append(f"{key}: docs/scripts/{key}.md 가 data.js와 불일치 (재생성 필요)")
            else:
                docs_checked += 1
        # 4) 설정집(ep*.md) ↔ data.js 핵심 사실 동기화 검사
        sd_path = SETTINGS_DOCS[key]
        sd_file = ROOT / sd_path
        if not sd_file.exists():
            errors.append(f"{key}: 설정집 없음 — {sd_path}")
        else:
            sdt = sd_file.read_text(encoding="utf-8")
            G = load_game(g, u)
            facts = [f"escape/g{g}/unit{u}/", info["password"], info["save_key"], f"docs/scripts/{key}.md"]
            for st_no in ("1", "2"):
                for room in (G.get("stages") or {}).get(st_no, {}).get("rooms", []):
                    if room.get("name"):
                        facts.append(room["name"])
                end = (G.get("stages") or {}).get(st_no, {}).get("ending", {})
                if end.get("title"):
                    facts.append(end["title"])
            miss = sorted({f for f in facts if f and f not in sdt})
            if miss:
                errors.append(f"{key}: 설정집({sd_path})이 data.js와 어긋남 — 누락: {miss[:6]}")
        # 5) 신규 경로 필수 파일
        for rel in ("index.html", "js/data.js", "js/engine.js", "js/audio.js", "css/style.css"):
            if not (unit_dir(g, u) / rel).exists():
                errors.append(f"{key}: 필수 파일 없음 — {rel}")

    # 6) docs/scripts/README.md 인덱스 일치
    idx_path = OUT_DIR / "README.md"
    if not idx_path.exists():
        errors.append("docs/scripts/README.md 없음")
    else:
        want = build_index(infos)
        if idx_path.read_text(encoding="utf-8") != want:
            errors.append("docs/scripts/README.md 가 현재 data.js와 불일치 (재생성 필요)")
    # 7) 23개 외 파일이 docs/scripts에 남아 있지 않은지
    valid_names = {f"{k}.md" for _, _, k in unit_ids()} | {"README.md"}
    if OUT_DIR.exists():
        extra = [f.name for f in OUT_DIR.iterdir() if f.is_file() and f.name not in valid_names]
        if extra:
            warnings.append(f"docs/scripts/ 예상 밖 파일: {extra}")

    for w in warnings:
        print(f"WARN  {w}")
    if errors:
        for e in errors:
            print(f"FAIL  {e}")
        print(f"\nFAIL — 오류 {len(errors)}건 (대사집 일치 {docs_checked}/{TOTAL_UNITS} · 경고 {len(warnings)}건)")
        return 1
    print(f"PASS — 23개 단원: data.js ↔ docs/scripts 일치 {docs_checked}/{TOTAL_UNITS} · 설정집(ep*.md) 핵심 사실 동기화 {TOTAL_UNITS}/{TOTAL_UNITS} · "
          f"2단계 암호·SAVE_KEY·단원 수 불변값 이상 없음 · 경고 {len(warnings)}건")
    return 0


def main():
    ap = argparse.ArgumentParser(description="방탈출 23개 단원 대사집 자동 추출 · 싱크 검사")
    ap.add_argument("--check", action="store_true", help="data.js ↔ docs/scripts 일치 + 불변값 검사")
    ap.add_argument("--write-invariants", action="store_true", help="scripts/invariants.json 갱신")
    ap.add_argument("--only", metavar="g1-unit1", help="한 단원 대사집만 표준출력으로 미리보기")
    args = ap.parse_args()
    if args.write_invariants:
        cmd_write_invariants()
        return 0
    if args.check:
        sys.exit(cmd_check())
    cmd_generate(args.only)


if __name__ == "__main__":
    main()
