# -*- coding: utf-8 -*-
"""名句精确映射校验：id 必须存在，exact/variant/unresolved 必须与库内正文一致。"""
import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))


def load():
    with open(os.path.join(ROOT, "static", "data", "quotes.json"), encoding="utf-8") as f:
        quotes = json.load(f).get("quotes", [])
    with open(os.path.join(ROOT, "data", "quote_map.json"), encoding="utf-8") as f:
        quote_map = json.load(f)
    return quotes, quote_map


def check(quiet=False):
    sys.path.insert(0, ROOT)
    os.chdir(ROOT)
    import server as s

    quotes, quote_map = load()
    items = quote_map.get("items", [])
    errors = []
    if len(quotes) != 241:
        errors.append("quotes.json 共 %s 条，期望 241" % len(quotes))
    if len(items) != len(quotes):
        errors.append("quote_map.json 共 %s 条，与 quotes.json %s 条不一致" % (len(items), len(quotes)))

    conn = s.connect()
    conn.row_factory = s.sqlite3.Row
    counts = {"exact": 0, "variant": 0, "unresolved": 0}
    try:
        for i, (q, item) in enumerate(zip(quotes, items)):
            line = q.get("l", "")
            pid = q.get("id")
            status = q.get("status", "")
            if i != item.get("i") or line != item.get("line"):
                errors.append("[%d] quotes/quote_map 行不一致" % i)
            if pid != item.get("pid") or status != item.get("status"):
                errors.append("[%d] quotes/quote_map id 或 status 不一致" % i)
            counts[status] = counts.get(status, 0) + 1

            if not pid:
                if status != "unresolved" or not q.get("unresolved"):
                    errors.append("[%d] 无 id 但未标记 unresolved" % i)
                continue

            row = conn.execute("SELECT content FROM poems WHERE id = ?", (pid,)).fetchone()
            if not row:
                errors.append("[%d] id %s 不在 poems 表" % (i, pid))
                continue
            key = s.norm(line)
            in_body = key in s.norm(s.sc(row["content"] or ""))
            want = "exact" if in_body else "variant"
            if status != want:
                errors.append("[%d] %s 标为 %s，正文校验为 %s" % (i, line[:14], status, want))
    finally:
        conn.close()

    if counts.get("exact") + counts.get("variant") + counts.get("unresolved") != len(quotes):
        errors.append("status 计数不完整：%s" % counts)
    if quote_map.get("counts") != {
        "total": len(quotes),
        "exact": counts.get("exact", 0),
        "variant": counts.get("variant", 0),
        "unresolved": counts.get("unresolved", 0),
        "pinned": sum(1 for q in quotes if q.get("id")),
    }:
        errors.append("quote_map.json 的 counts 与 quotes.json 不一致")

    if errors:
        print("名句映射校验失败：")
        for e in errors[:40]:
            print(" -", e)
        if len(errors) > 40:
            print(" - ... 共 %d 条" % len(errors))
        return 1
    if not quiet:
        print("名句映射通过：%s" % counts)
    return 0


def main():
    parser = argparse.ArgumentParser(description="诗屿名句精确映射校验")
    parser.add_argument("--check", action="store_true", help="校验模式（默认也执行校验）")
    parser.add_argument("--quiet", action="store_true", help="通过时不打印")
    args = parser.parse_args()
    return check(quiet=args.quiet)


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    sys.exit(main())
