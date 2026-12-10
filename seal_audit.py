# -*- coding: utf-8 -*-
"""全量核对诗人朱印名单。

从 data/poetry.db 取全部作者名，用 static/js/ 里的 poetSealText 实际跑一遍，
把「不盖印」「待人工看」「正常」分成三档，输出 seal_audit.csv。

用法：
    python seal_audit.py
    python seal_audit.py --top 100
    python seal_audit.py --check --quiet   # 供 build.ps1 调用
"""
import argparse
import csv
import json
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(ROOT, "data", "poetry.db")
APP_MODULES = (
    "app-core.js", "app-library.js", "app-home.js", "app-almanac.js",
    "app-atlas.js", "app-reader.js", "app-search.js", "app-route.js",
    "app-desk.js", "app-boot.js",
)
OUT = os.path.join(ROOT, "seal_audit.csv")
REVIEW_OUT = os.path.join(ROOT, "seal_review.csv")

NON_PERSON_RE = re.compile(
    r"(無名|无名|佚名|不詳|不详|未詳|未详|無考|无考|缺名|闕名|阙名|失姓|失名|失撰|"
    r"知錄|知录|鬼|某名公|崇寧名賢|崇宁名贤|歌辭|歌辞|總集|总集|選集|选集|殘題|残題|残题|"
    r"殘句|残句|衆詩人|众诗人|作品|作者|輯錄|辑录|整理|編輯|编辑|主編|主编)"
)
PLACEHOLDER_RE = re.compile(r"[□�]")
JOINT_RE = re.compile(r"[、，,　]")
UNCERTAIN_RE = re.compile(r"[{｛][^{}｝]*[}｝]|[?？]")


def extract_js_function(source, name):
    marker = "function " + name + "("
    start = source.find(marker)
    if start < 0:
        raise RuntimeError("app.js 找不到函数 %s" % name)
    rest = source[start:]
    m = re.search(r"\n\}\r?\n", rest)
    if not m:
        raise RuntimeError("app.js 函数 %s 没有找到结尾" % name)
    return rest[:m.end()]


def node_path():
    node = os.environ.get("SHIYU_NODE") or r"C:\Program Files\nodejs\node.exe"
    if not os.path.isfile(node):
        node = shutil.which("node") or ""
    if not node:
        raise RuntimeError("未找到 Node，无法运行 app.js 里的朱印算法")
    return node


def read_app_source():
    parts = []
    for name in APP_MODULES:
        with open(os.path.join(ROOT, "static", "js", name), encoding="utf-8") as f:
            parts.append(f.read())
    return "\n".join(parts)


def seal_values(names):
    source = read_app_source()
    fn = extract_js_function(source, "poetSealText")
    script = fn + """
const fs = require('fs');
const names = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(names.map(n => poetSealText(n, ''))));
"""
    proc = subprocess.run(
        [node_path(), "-e", script],
        input=json.dumps(names, ensure_ascii=False),
        capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60,
    )
    if proc.returncode != 0:
        raise RuntimeError("Node 运行失败：%s" % (proc.stderr or proc.stdout).strip())
    values = json.loads(proc.stdout)
    if len(values) != len(names):
        raise RuntimeError("Node 返回数量不对：%s/%s" % (len(values), len(names)))
    return values


def classify(name, seal):
    raw = (name or "").strip()
    reasons = []
    if not raw:
        reasons.append("空名")
    if PLACEHOLDER_RE.search(raw):
        reasons.append("占位符")
    if raw.startswith("《"):
        reasons.append("书名号开头")
    m = NON_PERSON_RE.search(raw)
    if m:
        reasons.append("规则词:" + m.group(1))
    if seal == "":
        if JOINT_RE.search(raw):
            reasons.append("joint")
        if UNCERTAIN_RE.search(raw):
            reasons.append("uncertain")
        return "excluded", "；".join(reasons) or "规则排除"
    # 合署名、未定字已由 poetSealText 留白，不再产生 review；
    # 保留这两类原因，便于在规则回退时定位。
    if JOINT_RE.search(raw):
        reasons.append("joint")
    if UNCERTAIN_RE.search(raw):
        reasons.append("uncertain")
    return ("review" if reasons else "ok"), "；".join(reasons)


def main():
    parser = argparse.ArgumentParser(description="诗屿朱印名单核对")
    parser.add_argument("--top", type=int, default=40, help="终端打印前多少个待看名字")
    parser.add_argument("--check", action="store_true", help="校验审计结果并生成 CSV；失败返回非 0")
    parser.add_argument("--quiet", action="store_true", help="只打印统计，不打印长名单")
    args = parser.parse_args()

    conn = sqlite3.connect(DB)
    rows = conn.execute(
        "select author, count(*) from poems group by author order by count(*) desc"
    ).fetchall()
    names = [a or "" for a, _ in rows]
    counts = {a or "": n for a, n in rows}
    seals = seal_values(names)

    audit = []
    for name, seal in zip(names, seals):
        status, reason = classify(name, seal)
        audit.append({
            "name": name,
            "count": counts.get(name, 0),
            "seal": seal,
            "status": status,
            "reason": reason,
        })

    order = {"excluded": 0, "review": 1, "ok": 2}
    audit.sort(key=lambda r: (order[r["status"]], -r["count"], r["name"]))

    with open(OUT, "w", newline="", encoding="utf-8-sig", errors="replace") as f:
        writer = csv.DictWriter(f, fieldnames=["name", "count", "seal", "status", "reason"])
        writer.writeheader()
        writer.writerows(audit)

    excluded = [r for r in audit if r["status"] == "excluded"]
    review = [r for r in audit if r["status"] == "review"]
    ok = [r for r in audit if r["status"] == "ok"]

    # 单独留一张 79 行的小表，人工复核时不用在 1.3 万行里翻。
    with open(REVIEW_OUT, "w", newline="", encoding="utf-8-sig", errors="replace") as f:
        writer = csv.DictWriter(f, fieldnames=["name", "count", "seal", "status", "reason"])
        writer.writeheader()
        writer.writerows(review)

    if args.check:
        errors = []
        if len(audit) != len(names):
            errors.append("审计行数 %d 与作者数 %d 不一致" % (len(audit), len(names)))
        unknown = [r["name"] for r in audit if r["status"] not in order]
        if unknown:
            errors.append("存在未知状态：%s" % "、".join(unknown[:5]))
        bad_excluded = [r["name"] for r in audit
                        if r["status"] == "excluded" and (r["seal"] or "").strip()]
        if bad_excluded:
            errors.append("已排除但仍有朱印：%s" % "、".join(bad_excluded[:5]))
        bad_sealed = [r["name"] for r in audit
                      if r["status"] in ("review", "ok") and not (r["seal"] or "").strip()]
        if bad_sealed:
            errors.append("正常/待看但朱印为空：%s" % "、".join(bad_sealed[:5]))
        if errors:
            print("朱印审计检查失败：", file=sys.stderr)
            for e in errors:
                print("  - " + e, file=sys.stderr)
            raise SystemExit(1)

    print("作者名：%d" % len(audit))
    print("不盖印：%d" % len(excluded))
    print("待人工看：%d" % len(review))
    print("正常盖印：%d" % len(ok))
    if not args.quiet:
        print("\n不盖印名单：")
        for r in excluded[:80]:
            print("  %5d  %-28s  %s" % (r["count"], r["name"], r["seal"] or "（空）"))
        print("\n待看前 %d 个：" % args.top)
        for r in review[:args.top]:
            print("  %5d  %-28s  seal=%-4s  %s" % (r["count"], r["name"], r["seal"], r["reason"]))
    print("\nCSV：%s" % OUT)
    print("复核表：%s" % REVIEW_OUT)


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    main()
