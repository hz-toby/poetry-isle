# -*- coding: utf-8 -*-
"""把 yxcs/poems-db（古诗文网整理版）建成诗屿用的注释/译文/赏析索引库。"""
import json
import os
import re
import sqlite3

import zhconv

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data-enrich", "extracted", "poems-db-master")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "enrich.db")

PUNCT = re.compile(r"[^\u4e00-\u9fffA-Za-z0-9]")


def sc(text):
    return zhconv.convert(text or "", "zh-cn")


def norm(text):
    return PUNCT.sub("", sc(text))


def clip(text, limit):
    text = (text or "").strip()
    return text[:limit]


def build_poems(conn):
    files = ["poems1.json", "poems2.json", "poems3.json", "poems4.json"]
    total = kept = 0
    for fn in files:
        path = os.path.join(BASE, fn)
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    rec = json.loads(line)
                except Exception:
                    continue
                total += 1
                notes = [n for n in (rec.get("notes") or []) if n and n.strip()]
                trans = [t for t in (rec.get("translate") or []) if t and t.strip()]
                shang_arr = [s for s in (rec.get("appreciation") or []) if s and s.strip()]
                if not (notes or trans or shang_arr):
                    continue
                content = rec.get("content") or []
                ckey = norm("".join(content))
                if not ckey:
                    continue
                tags = rec.get("tags") or []
                conn.execute(
                    "INSERT OR REPLACE INTO enrich(content_key,title,author,dynasty,trans,notes,shang,tags,fmt,src_type) "
                    "VALUES(?,?,?,?,?,?,?,?,?,?)",
                    (
                        ckey,
                        sc(rec.get("name") or ""),
                        sc(rec.get("author") or ""),
                        sc(rec.get("dynasty") or ""),
                        clip("\n".join(trans), 1600),
                        clip("\n".join(notes), 1800),
                        clip("\n".join(shang_arr), 2200),
                        json.dumps([sc(t) for t in tags][:8], ensure_ascii=False),
                        sc(rec.get("format") or ""),
                        sc(rec.get("type") or ""),
                    ),
                )
                kept += 1
    return total, kept


BIO_TYPES = ("简介", "生平", "人物生平", "轶事", "成就", "评价")


def pick_bio(record):
    desc = record.get("describe") or []
    if isinstance(desc, list) and desc:
        ordered = []
        for item in desc:
            if not isinstance(item, dict):
                continue
            t = item.get("type") or ""
            body = item.get("content") or []
            text = "".join(x for x in body if isinstance(x, str))
            if not text:
                continue
            score = 0 if any(k in t for k in ("简介", "生平")) else 1
            ordered.append((score, text))
        ordered.sort(key=lambda x: x[0])
        if ordered:
            return clip(ordered[0][1].replace("　", " ").strip(), 260)
    for k in ("intro", "desc", "description", "bio"):
        v = record.get(k)
        if isinstance(v, str) and v.strip():
            return clip(v.strip(), 260)
    return ""


def build_authors(conn):
    path = os.path.join(BASE, "poems-authors.json")
    if not os.path.exists(path):
        return 0
    n = 0
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                rec = json.loads(line)
            except Exception:
                continue
            name = sc(rec.get("name") or rec.get("author") or "")
            if not name:
                continue
            bio = pick_bio(rec)
            if not bio:
                continue
            conn.execute(
                "INSERT OR REPLACE INTO authors(name,bio,dynasty,avatar) VALUES(?,?,?,?)",
                (name, bio, sc(rec.get("dynasty") or ""), rec.get("avatar") or ""),
            )
            n += 1
    return n


if __name__ == "__main__":
    if os.path.exists(OUT):
        os.remove(OUT)
    conn = sqlite3.connect(OUT)
    conn.execute(
        "CREATE TABLE enrich(content_key TEXT PRIMARY KEY, title TEXT, author TEXT, dynasty TEXT,"
        " trans TEXT, notes TEXT, shang TEXT, tags TEXT, fmt TEXT, src_type TEXT)"
    )
    conn.execute("CREATE INDEX idx_title ON enrich(title)")
    conn.execute("CREATE INDEX idx_author ON enrich(author)")
    conn.execute("CREATE TABLE authors(name TEXT PRIMARY KEY, bio TEXT, dynasty TEXT, avatar TEXT)")
    total, kept = build_poems(conn)
    authors = build_authors(conn)
    conn.commit()
    conn.execute("VACUUM")
    conn.close()
    print("poems seen:", total, "kept:", kept, "authors:", authors)
    print("db MB:", round(os.path.getsize(OUT) / 1024 / 1024, 1))
