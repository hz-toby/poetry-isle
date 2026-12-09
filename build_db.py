# -*- coding: utf-8 -*-
"""Build SQLite database for the poetry desktop app."""
import json
import os
import re
import sqlite3
import sys

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data-src")
DB_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
DB = os.path.join(DB_DIR, "poetry.db")


def lines_of(item):
    v = item.get("paragraphs") or item.get("content") or item.get("para") or []
    if isinstance(v, str):
        v = [v]
    return [s.strip() for s in v if isinstance(s, str) and s.strip()]


def text_of(item):
    return "\n".join(lines_of(item))


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def iter_entries(path, genre, dynasty):
    data = load(path)
    if isinstance(data, dict):
        data = [data]
    for item in data:
        if not isinstance(item, dict):
            continue
        content = text_of(item)
        if not content:
            continue
        title = item.get("title") or item.get("rhythmic") or item.get("chapter") or "无题"
        title = str(title).strip()
        author = (item.get("author") or "佚名")
        author = str(author).strip()
        if genre == "宋词" and item.get("rhythmic") and not item.get("title"):
            title = str(item["rhythmic"])
        yield {
            "title": title,
            "author": author,
            "dynasty": dynasty,
            "genre": genre,
            "content": content,
            "excerpt": lines_of(item)[0][:40] if lines_of(item) else content[:40],
            "featured": 0,
        }


def main():
    os.makedirs(DB_DIR, exist_ok=True)
    if os.path.exists(DB):
        os.remove(DB)
    conn = sqlite3.connect(DB)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute(
        """CREATE TABLE poems(
            id INTEGER PRIMARY KEY,
            title TEXT, author TEXT, dynasty TEXT, genre TEXT,
            content TEXT, excerpt TEXT, featured INTEGER)"""
    )
    conn.execute("CREATE VIRTUAL TABLE poems_fts USING fts5(title, author, content, tokenize='trigram')")

    sources = []
    tang = os.path.join(BASE, "全唐诗")
    for name in sorted(os.listdir(tang)):
        if name.startswith("poet.tang."):
            sources.append((os.path.join(tang, name), "唐诗", "唐", 0))
        elif name.startswith("poet.song."):
            sources.append((os.path.join(tang, name), "宋诗", "宋", 0))
    if os.path.exists(os.path.join(tang, "唐诗三百首.json")):
        sources.append((os.path.join(tang, "唐诗三百首.json"), "唐诗", "唐", 1))
    if os.path.exists(os.path.join(tang, "唐诗补录.json")):
        sources.append((os.path.join(tang, "唐诗补录.json"), "唐诗", "唐", 0))

    ci = os.path.join(BASE, "宋词")
    for name in sorted(os.listdir(ci)):
        if name.startswith("ci.song."):
            sources.append((os.path.join(ci, name), "宋词", "宋", 0))
    if os.path.exists(os.path.join(ci, "宋词三百首.json")):
        sources.append((os.path.join(ci, "宋词三百首.json"), "宋词", "宋", 1))

    extra = [
        ("元曲/yuanqu.json", "元曲", "元", 0),
        ("诗经/shijing.json", "诗经", "先秦", 0),
        ("楚辞/chuci.json", "楚辞", "先秦", 0),
        ("纳兰性德/纳兰性德诗集.json", "清词", "清", 0),
        ("曹操诗集/caocao.json", "汉诗", "汉", 0),
        ("水墨唐诗/shuimotangshi.json", "唐诗", "唐", 0),
    ]
    for rel, genre, dynasty, feat in extra:
        p = os.path.join(BASE, rel)
        if os.path.exists(p):
            sources.append((p, genre, dynasty, feat))

    total = 0
    next_id = 1
    for path, genre, dynasty, feat in sources:
        try:
            items = list(iter_entries(path, genre, dynasty))
        except Exception as e:
            print("skip", path, e)
            continue
        for it in items:
            it["featured"] = feat
        rows = [
            (next_id + i, it["title"], it["author"], it["dynasty"], it["genre"], it["content"], it["excerpt"], it["featured"])
            for i, it in enumerate(items)
        ]
        ids = list(range(next_id, next_id + len(rows)))
        next_id += len(rows)
        conn.executemany(
            "INSERT INTO poems(id,title,author,dynasty,genre,content,excerpt,featured) VALUES (?,?,?,?,?,?,?,?)",
            rows,
        )
        conn.executemany(
            "INSERT INTO poems_fts(rowid,title,author,content) VALUES (?,?,?,?)",
            [(r[0], r[1], r[2], r[5]) for r in rows],
        )
        total += len(rows)
        print(f"{genre:4s} {os.path.basename(path):24s} +{len(rows)}")

    conn.execute("CREATE INDEX idx_genre ON poems(genre)")
    conn.execute("CREATE INDEX idx_author ON poems(author)")
    conn.execute("CREATE INDEX idx_featured ON poems(featured)")
    conn.commit()
    conn.execute("INSERT INTO poems_fts(poems_fts) VALUES('optimize')")
    conn.commit()
    print("TOTAL", total)
    print("db MB", round(os.path.getsize(DB) / 1048576, 1))
    conn.close()


if __name__ == "__main__":
    main()
