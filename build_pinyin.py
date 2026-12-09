# -*- coding: utf-8 -*-
"""为诗屿生成拼音检索表 data/pinyin.db

用法：python build_pinyin.py
表 py 每行：标题全拼 / 标题首字母 / 作者全拼 / 作者首字母 / 是否名篇 / 正文长度
搜索时按「完全匹配 → 前缀匹配 → 包含匹配」分层取，名篇优先、短诗在前。
换诗库后重跑一次即可。
"""
import os
import re
import sqlite3
import time

from pypinyin import Style, lazy_pinyin

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "data", "poetry.db")
OUT = os.path.join(ROOT, "data", "pinyin.db")

LETTERS = re.compile(r"[a-z]+")
TITLE_FULL_MAX = 48
TITLE_INIT_MAX = 24


def _join(parts):
    return "".join(LETTERS.findall("".join(parts).lower()))


def py_full(text):
    if not text:
        return ""
    return _join(lazy_pinyin(text))


def py_init(text):
    if not text:
        return ""
    return _join(lazy_pinyin(text, style=Style.FIRST_LETTER))


def main():
    if not os.path.exists(SRC):
        raise SystemExit("找不到 %s" % SRC)

    src = sqlite3.connect(SRC)
    src.row_factory = sqlite3.Row
    rows = src.execute(
        "SELECT id, title, author, featured, length(content) AS clen FROM poems ORDER BY id"
    ).fetchall()
    src.close()
    total = len(rows)
    print("诗句总数：%d" % total, flush=True)

    if os.path.exists(OUT):
        os.remove(OUT)
    out = sqlite3.connect(OUT)
    out.execute("PRAGMA journal_mode=OFF")
    out.execute("PRAGMA synchronous=OFF")
    out.execute(
        "CREATE TABLE py (poem_id INTEGER PRIMARY KEY, t TEXT, ti TEXT, a TEXT, ai TEXT, f INTEGER, len INTEGER)"
    )

    acache = {}
    buf = []
    t0 = time.time()
    for i, r in enumerate(rows, 1):
        title = r["title"] or ""
        author = r["author"] or ""
        ap = acache.get(author)
        if ap is None:
            ap = (py_full(author), py_init(author))
            acache[author] = ap
        buf.append((
            r["id"],
            py_full(title)[:TITLE_FULL_MAX],
            py_init(title)[:TITLE_INIT_MAX],
            ap[0],
            ap[1],
            r["featured"] or 0,
            r["clen"] or 0,
        ))
        if len(buf) >= 5000:
            out.executemany("INSERT OR REPLACE INTO py VALUES (?,?,?,?,?,?,?)", buf)
            out.commit()
            buf = []
            print("  %6d / %d   %.0fs" % (i, total, time.time() - t0), flush=True)

    if buf:
        out.executemany("INSERT OR REPLACE INTO py VALUES (?,?,?,?,?,?,?)", buf)
    out.commit()

    print("建索引…", flush=True)
    for col in ("t", "ti", "a", "ai"):
        out.execute("CREATE INDEX idx_py_%s ON py(%s)" % (col, col))
        out.commit()
    out.execute("VACUUM")
    out.close()
    print("完成：%s   %.1f MB   %.0fs" % (OUT, os.path.getsize(OUT) / 1048576.0, time.time() - t0))


if __name__ == "__main__":
    main()
