# -*- coding: utf-8 -*-
"""从作者小传生成 `static/data/author_years.json`。

只取「姓名后面紧跟括号」的明确生卒区间，以及「生于…/卒于…」各一个明确年份；
不取叙述性事件年份、年号区间、生年范围。宁可少收，不猜年份。

用法：
    python author_years.py                 # 重新生成 JSON 与审核 CSV
    python author_years.py --check --quiet # 只校验现有 JSON 是否与数据源一致
"""
import argparse
import csv
import json
import os
import re
import sqlite3
import sys

from zhconv import convert

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW_DIR = os.path.join(ROOT, "data-src", "全唐诗")
ENRICH_DB = os.path.join(ROOT, "data", "enrich.db")
OUT_JSON = os.path.join(ROOT, "static", "data", "author_years.json")
OUT_CSV = os.path.join(ROOT, "author_years.csv")
CURATED_JSON = os.path.join(ROOT, "data-src", "tang_author_years.json")
POETRY_DB = os.path.join(ROOT, "data", "poetry.db")

RAW_FILES = [
    ("authors.tang.json", "全唐诗·作者小传"),
    ("authors.song.json", "全宋诗·作者小传"),
]

CN_DIGITS = {
    "〇": 0, "零": 0, "○": 0,
    "一": 1, "二": 2, "三": 3, "四": 4, "五": 5,
    "六": 6, "七": 7, "八": 8, "九": 9,
}
CN_CLASS = "〇零○一二三四五六七八九"
YEAR_CORE = r"(?:公元前|前)?\s*(?:[" + CN_CLASS + r"]{2,4}|\d{2,4})"

# 姓名后紧跟括号里的日期；允许「约」「？」和常见连接号。
RANGE_RE = re.compile(
    r"(?P<pre1>[约約]?)\s*"
    r"(?P<y1>" + YEAR_CORE + r")\s*(?P<u1>年)?\s*(?P<q1>[？?]?)\s*"
    r"(?:[—–\-－−~～至]+)\s*"
    r"(?P<pre2>[约約]?)\s*"
    r"(?P<y2>" + YEAR_CORE + r")\s*(?P<u2>年)?\s*(?P<q2>[？?]?)"
)

BIRTH_RE = re.compile(
    r"生(?:于|年|辰)?[^。；\n]{0,50}?"
    r"(?P<pre>[约約]?)\s*(?P<y>" + YEAR_CORE + r")\s*年?\s*(?P<q>[？?]?)"
)
DEATH_RE = re.compile(
    r"卒(?:于|年)?[^。；\n]{0,50}?"
    r"(?P<pre>[约約]?)\s*(?P<y>" + YEAR_CORE + r")\s*年?\s*(?P<q>[？?]?)"
)


def norm(s):
    return convert((s or "").strip(), "zh-cn")


def year_value(raw):
    """把「一一九二」「○五六」「779」「前202」转成整数。"""
    s = re.sub(r"\s+", "", raw or "")
    s = s.replace("年", "").replace("？", "").replace("?", "")
    s = s.replace("约", "").replace("約", "")
    bc = bool(re.search(r"公元前|前", s))
    s = re.sub(r"公元前|前", "", s)
    if not s:
        return None
    if all(ch in CN_DIGITS for ch in s):
        # 全宋诗小传里有「○五六」这种省略千位「一」的写法；
        # 只对以「○/零」开头的三字年份补千位，不猜其他残缺写法。
        if len(s) == 3 and s[0] in "〇零○":
            s = "一" + s
        digits = "".join(str(CN_DIGITS[ch]) for ch in s)
        if not digits:
            return None
        value = int(digits)
    else:
        m = re.search(r"\d{1,4}", s)
        if not m:
            return None
        value = int(m.group(0))
    return -value if bc else value


def ends_with_question(m, key):
    return "？" in (m.group("q" + key) or "") or "?" in (m.group("q" + key) or "")


def format_range(m, source, source_name, raw, note=""):
    a = year_value(m.group("y1"))
    b = year_value(m.group("y2"))
    if not a or not b:
        return None
    approx_a = bool(m.group("pre1")) or ends_with_question(m, "1")
    approx_b = bool(m.group("pre2")) or ends_with_question(m, "2")
    if a >= b or not (10 <= b - a <= 120):
        return None
    return {
        "name": source_name,
        "birth": ("约" if approx_a else "") + str(a),
        "death": ("约" if approx_b else "") + str(b),
        "source": source,
        "raw": raw,
        "note": note,
    }


def extract_name_range(name, text, source):
    """姓名后紧跟括号的明确区间。先姓名直连，再允许「宋太祖趙匡胤」这种 1–3 字别名。"""
    for n in sorted({name, norm(name)}, key=len, reverse=True):
        if len(n) < 2:
            continue
        m = re.search(re.escape(n) + r"\s*[（(]\s*" + RANGE_RE.pattern + r"\s*[）)]", text)
        if m:
            raw = m.group(0)
            return format_range(m, source, name, raw)
        # 仅限开头附近的别名；别名里不能出现「与/及/和」等连接词，避免把别人的年份算进来。
        m = re.search(
            re.escape(n) + r"([\u4e00-\u9fff]{1,3})\s*[（(]\s*" + RANGE_RE.pattern + r"\s*[）)]",
            text,
        )
        if m and m.start() <= 12 and not re.search(r"[与與及和、，,。；;]", m.group(1)):
            raw = m.group(0)
            return format_range(m, source, name, raw, note="别名：" + m.group(1))
    return None


def extract_birth_death(name, text, source):
    """只收「生于某年」+「卒于某年」两个单年；不收范围、不收只有一端。"""
    # 小传里可能先讲别人；要求姓名在生年之前出现，降低串人风险。
    name_poss = [text.find(n) for n in {name, norm(name)} if len(n) >= 2 and text.find(n) >= 0]
    if not name_poss:
        return None
    birth = BIRTH_RE.search(text)
    death = DEATH_RE.search(text)
    if not birth or not death:
        return None
    if birth.start() < min(name_poss) or death.start() < birth.start():
        return None
    a = year_value(birth.group("y"))
    b = year_value(death.group("y"))
    if not a or not b or a >= b or not (10 <= b - a <= 120):
        return None
    approx_a = bool(birth.group("pre")) or "？" in (birth.group("q") or "") or "?" in (birth.group("q") or "")
    approx_b = bool(death.group("pre")) or "？" in (death.group("q") or "") or "?" in (death.group("q") or "")
    raw = text[birth.start():death.end()]
    return {
        "name": name,
        "birth": ("约" if approx_a else "") + str(a),
        "death": ("约" if approx_b else "") + str(b),
        "source": source,
        "raw": raw,
        "note": "生卒叙述",
    }


def load_raw_entries():
    entries = []
    for filename, source in RAW_FILES:
        path = os.path.join(RAW_DIR, filename)
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            rows = json.load(f)
        for row in rows:
            name = (row.get("name") or "").strip()
            desc = row.get("desc") or ""
            if not name or not desc:
                continue
            item = extract_name_range(name, desc, source)
            if item:
                entries.append(item)
    return entries


def load_enrich_entries(poem_names):
    if not os.path.exists(ENRICH_DB):
        return []
    conn = sqlite3.connect(ENRICH_DB)
    try:
        rows = conn.execute("SELECT name, bio FROM authors").fetchall()
    finally:
        conn.close()
    entries = []
    for name, bio in rows:
        if not name or not bio or norm(name) not in poem_names:
            continue
        item = extract_name_range(name, bio, "古诗文网小传")
        if item:
            entries.append(item)
            continue
        item = extract_birth_death(name, bio, "古诗文网小传")
        if item:
            entries.append(item)
    return entries


def load_curated_entries():
    """人工校订的唐五代高频诗人年表；只收录有明确生卒依据的条目。"""
    if not os.path.exists(CURATED_JSON):
        return []
    with open(CURATED_JSON, encoding="utf-8") as f:
        rows = json.load(f)
    entries = []
    for row in rows:
        name = (row.get("name") or "").strip()
        birth = (row.get("birth") or "").strip()
        death = (row.get("death") or "").strip()
        if not name or not birth or not death:
            continue
        if not year_value(birth) or not year_value(death):
            continue
        entries.append({
            "name": name,
            "birth": birth,
            "death": death,
            "source": row.get("source") or "唐五代诗人年表（人工校订）",
            "raw": "人工校订：%s—%s" % (birth, death),
            "note": row.get("note") or "",
        })
    return entries


def poem_author_names():
    conn = sqlite3.connect(POETRY_DB)
    try:
        return {norm(r[0]) for r in conn.execute("SELECT DISTINCT author FROM poems") if r[0]}
    finally:
        conn.close()


def build():
    poem_names = poem_author_names()
    entries = load_raw_entries() + load_enrich_entries(poem_names) + load_curated_entries()
    # 只保留诗库中确实有作品的作者。优先人工校订，其次「全宋诗/全唐诗」原始小传；
    # 同一层级来源若互相冲突，才视为无法判定、宁可不收。
    source_rank = {
        "唐五代诗人年表（人工校订）": -1,
        "全唐诗·作者小传": 0,
        "全宋诗·作者小传": 0,
        "古诗文网小传": 1,
    }
    by_key = {}
    conflicts = {}
    curated_keys = {
        norm(item["name"])
        for item in entries
        if item["source"] == "唐五代诗人年表（人工校订）"
    }
    for item in entries:
        key = norm(item["name"])
        if not key or key not in poem_names:
            continue
        rank = source_rank.get(item["source"], 2)
        old = by_key.get(key)
        if old is None:
            by_key[key] = item
            continue
        old_rank = source_rank.get(old["source"], 2)
        old_val = (old["birth"], old["death"])
        val = (item["birth"], item["death"])
        if old_val == val:
            continue
        if rank < old_rank:
            by_key[key] = item
        elif rank == old_rank:
            conflicts.setdefault(key, [old]).append(item)
    for key in conflicts:
        if key not in curated_keys:
            by_key.pop(key, None)

    out = {}
    rows = []
    for key, item in sorted(by_key.items()):
        out[key] = [item["birth"], item["death"]]
        rows.append({
            "name": key,
            "birth": item["birth"],
            "death": item["death"],
            "source": item["source"],
            "source_name": item["name"],
            "raw": item["raw"][:120],
            "note": item["note"],
        })
    return out, rows, conflicts


def write_outputs(out, rows):
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write("\n")
    with open(OUT_CSV, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["name", "birth", "death", "source", "source_name", "raw", "note"])
        writer.writeheader()
        writer.writerows(rows)


def check(out, conflicts):
    if not os.path.exists(OUT_JSON):
        raise SystemExit("缺少 static/data/author_years.json")
    with open(OUT_JSON, encoding="utf-8") as f:
        actual = json.load(f)
    if actual != out:
        raise SystemExit("author_years.json 与数据源不一致；请先运行 python author_years.py")
    print("生卒年数据校验通过：%d 位作者（冲突未收 %d 位）" % (len(out), len(conflicts)))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--quiet", action="store_true")
    args = parser.parse_args()
    out, rows, conflicts = build()
    if args.check:
        check(out, conflicts)
        return 0
    write_outputs(out, rows)
    if not args.quiet:
        print("生成 %d 位作者生卒年；冲突未收 %d 位。" % (len(out), len(conflicts)))
        print("JSON：%s" % OUT_JSON)
        print("审核表：%s" % OUT_CSV)
        if conflicts:
            print("未收冲突：" + "、".join(sorted(conflicts)))
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    raise SystemExit(main())
