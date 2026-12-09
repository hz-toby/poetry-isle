# -*- coding: utf-8 -*-
"""把 ChinesePoetryLibrary（80 万首 AI 注释版）的「唐 / 其他」部分并入 enrich.db。

唐诗 5.5 万首 + 其他 7 万首，补上译文 / 赏析 / 标签；
作者库补 3.9 万位诗人小传。已有的人工 / 古诗文网条目字段更全，不覆盖，只补空字段。
"""
import glob
import json
import os
import sqlite3

from zhconv import convert

ROOT = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(ROOT, "data", "enrich.db")
SRC = os.path.join(ROOT, "data-enrich2", "extract")


def s2(s):
    return convert(s or "", "zh-cn")


def norm(text):
    return "".join(ch for ch in s2(text) if ch.isalnum())


def txt(v):
    if isinstance(v, str):
        return v.strip()
    if isinstance(v, list):
        out = []
        for x in v:
            if isinstance(x, dict):
                word = str(x.get("word", "")).strip()
                meaning = str(x.get("meaning", "")).strip()
                if word and meaning:
                    out.append(f"{word}：{meaning}")
                elif meaning:
                    out.append(meaning)
            else:
                s = str(x).strip()
                if s:
                    out.append(s)
        return "\n".join(out)
    return ""


conn = sqlite3.connect(DB)
cur = conn.cursor()
cur.execute(
    """
    CREATE TABLE IF NOT EXISTS enrich (
      content_key TEXT PRIMARY KEY, title TEXT, author TEXT, dynasty TEXT,
      trans TEXT, notes TEXT, shang TEXT, tags TEXT, fmt TEXT, src_type TEXT
    )
    """
)
cur.execute(
    """
    CREATE TABLE IF NOT EXISTS authors (
      name TEXT PRIMARY KEY, bio TEXT, dynasty TEXT, avatar TEXT
    )
    """
)

added = merged = skipped = 0
files = (
    sorted(glob.glob(os.path.join(SRC, "唐", "*.json")))
    + sorted(glob.glob(os.path.join(SRC, "其他", "*.json")))
    + sorted(glob.glob(os.path.join(SRC, "宋", "**", "*.json"), recursive=True))
    + sorted(glob.glob(os.path.join(SRC, "元", "*.json")))
)
for path in files:
    try:
        with open(path, encoding="utf-8") as fh:
            data = json.load(fh)
    except Exception as exc:  # noqa: BLE001
        print("跳过", os.path.basename(path), exc)
        continue
    for rec in data:
        content = txt(rec.get("content"))
        key = norm(content)
        if not key:
            skipped += 1
            continue
        title = s2(txt(rec.get("title")))
        author = s2(txt(rec.get("author")))
        dynasty = s2(txt(rec.get("dynasty")))
        trans = txt(rec.get("translation"))
        notes = txt(rec.get("explanation"))
        shang = txt(rec.get("appreciation"))
        tags = [t for t in (txt(rec.get("tags"))).split() if t]
        row = cur.execute(
            "SELECT notes, trans, shang, tags FROM enrich WHERE content_key = ?", (key,)
        ).fetchone()
        if row:
            merged += 1
            cur.execute(
                "UPDATE enrich SET notes = COALESCE(NULLIF(notes,''), ?), "
                "trans = COALESCE(NULLIF(trans,''), ?), "
                "shang = COALESCE(NULLIF(shang,''), ?), "
                "tags = CASE WHEN tags IS NULL OR tags = '' THEN ? ELSE tags END "
                "WHERE content_key = ?",
                (notes, trans, shang, json.dumps(tags, ensure_ascii=False) if tags else "", key),
            )
        else:
            added += 1
            cur.execute(
                "INSERT OR REPLACE INTO enrich VALUES (?,?,?,?,?,?,?,?,?,?)",
                (key, title, author, dynasty, trans, notes, shang,
                 json.dumps(tags, ensure_ascii=False) if tags else "", "", "cpl"),
            )
conn.commit()

au = os.path.join(SRC, "author.json")
if os.path.exists(au):
    with open(au, encoding="utf-8") as fh:
        authors = json.load(fh)
    a_add = 0
    for a in authors:
        name = s2(txt(a.get("author_name")))
        bio = txt(a.get("biography"))
        dynasty = s2(txt(a.get("dynasty")))
        if not name or not bio:
            continue
        cur.execute("SELECT bio FROM authors WHERE name = ?", (name,)).fetchone()
        if cur.execute("SELECT 1 FROM authors WHERE name = ?", (name,)).fetchone():
            continue
        cur.execute("INSERT INTO authors VALUES (?,?,?,?)", (name, bio, dynasty, ""))
        a_add += 1
    conn.commit()
    print("新增作者", a_add)

print("新增篇目", added, "补空字段", merged, "跳过", skipped)
print("enrich 总数", cur.execute("SELECT COUNT(*) FROM enrich").fetchone()[0])
print("authors 总数", cur.execute("SELECT COUNT(*) FROM authors").fetchone()[0])
conn.close()
