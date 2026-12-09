# -*- coding: utf-8 -*-
"""诗屿 — local poetry browser (stdlib only)."""
import base64
import itertools
import json
import os
import random
import re
import shutil
import sqlite3
import subprocess
import sys
import threading
import time
from datetime import date, datetime, timedelta
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

def _app_root():
    """打包成 exe 后，资源（data / static）在 exe 旁边，而不是临时解压目录。"""
    if getattr(sys, "frozen", False):
        return os.path.dirname(os.path.abspath(sys.executable))
    return os.path.dirname(os.path.abspath(__file__))


ROOT = _app_root()
DB = os.path.join(ROOT, "data", "poetry.db")
STATIC = os.path.join(ROOT, "static")
PORT = int(os.environ.get("SHIYU_PORT", "8390"))

GENRES = ["唐诗", "宋诗", "宋词", "元曲", "诗经", "楚辞", "清词", "汉诗"]

DATA_DIR = os.path.join(STATIC, "data")
ENRICH_DB = os.path.join(ROOT, "data", "enrich.db")
IMAGERY_DB = os.path.join(ROOT, "data", "imagery.db")
PINYIN_DB = os.path.join(ROOT, "data", "pinyin.db")

# 收藏与批注属于用户数据，放到 LOCALAPPDATA，卸载/覆盖安装都不会丢。
STATE_DIR = os.environ.get("SHIYU_STATE_DIR") or os.path.join(
    os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"), "ShiYu"
)
FAV_DB = os.path.join(STATE_DIR, "favorites.db")
_LEGACY_FAV_DB = os.path.join(ROOT, "data", "favorites.db")

try:
    os.makedirs(STATE_DIR, exist_ok=True)
except OSError as e:
    print("create state dir failed: %s" % e)


def _migrate_favorites():
    """从旧版安装目录把收藏库搬到用户目录；只在目标不存在时搬一次。"""
    try:
        if os.path.abspath(FAV_DB) == os.path.abspath(_LEGACY_FAV_DB):
            return
        if os.path.exists(FAV_DB) or not os.path.exists(_LEGACY_FAV_DB):
            return
        os.makedirs(STATE_DIR, exist_ok=True)
        shutil.copy2(_LEGACY_FAV_DB, FAV_DB)
    except Exception as e:
        print("migrate favorites failed: %s" % e)


_migrate_favorites()


def _load_json(name, default):
    try:
        with open(os.path.join(DATA_DIR, name), encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print("load %s failed: %s" % (name, e))
        return default


AUTHORS = _load_json("authors.json", {})
_notes = _load_json("notes.json", {"notes": []})
NOTES = _notes.get("notes", [])
_quotes = _load_json("quotes.json", {"quotes": []})
QUOTES = _quotes.get("quotes", [])
MOODS = _load_json("moods.json", {"categories": []})
CHAR_EYES = _load_json("char_eyes.json", {"count": 0, "chars": []})


def norm(text):
    """去掉标点与空白，便于比对名句。"""
    if not text:
        return ""
    return "".join(ch for ch in text if ch.strip() and not ch in "，。、；：？！「」『』（）《》〈〉—…·,.;:?!\"'()[]")


QUOTE_INDEX = []
for _q in QUOTES:
    QUOTE_INDEX.append({
        "raw": _q["l"],
        "key": norm(_q["l"]),
        "author": _q.get("a", ""),
        "title": _q.get("t", ""),
        "id": _q.get("id"),
        "status": _q.get("status", ""),
        "unresolved": bool(_q.get("unresolved")),
    })


def find_quote(author, title, line):
    """按名句原文定位审计条目；作者/篇名只用来消歧。"""
    key = norm(line)
    if not key:
        return None
    author_key = norm(author)
    title_key = norm(title)
    for q in QUOTE_INDEX:
        if q["key"] != key:
            continue
        if author_key and norm(q["author"]) != author_key:
            continue
        if title_key and norm(q["title"]) != title_key:
            continue
        return q
    return None


try:
    import zhconv

    _EXTRA_SC = str.maketrans({"迳": "径", "麤": "粗", "迺": "乃", "煖": "暖", "炤": "照"})

    def sc(text):
        if not text:
            return text
        return zhconv.convert(text, "zh-cn").translate(_EXTRA_SC)

    def tc(text):
        if not text:
            return text
        return zhconv.convert(text, "zh-hant")
except Exception:  # 转繁为简不可用时直接返回原文
    def sc(text):
        return text

    def tc(text):
        return text


def connect():
    conn = sqlite3.connect(DB, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


# 同一个诗人在库里常按简繁两副名字各存一份（陆游 / 陸游、陈与义 / 陳與義），
# 诗人页只认其中收诗多的那个，另一边的作品就"失踪"了。这里按简体名归并。
_AUTHOR_MAP = None


def _author_map():
    global _AUTHOR_MAP
    if _AUTHOR_MAP is None:
        conn = connect()
        try:
            rows = conn.execute(
                "SELECT DISTINCT author FROM poems WHERE author IS NOT NULL AND author <> ''"
            ).fetchall()
        finally:
            conn.close()
        m = {}
        for r in rows:
            a = r["author"].strip()
            if a:
                m.setdefault(sc(a), []).append(a)
        _AUTHOR_MAP = m
    return _AUTHOR_MAP


def author_variants(name):
    """一个名字在库里的所有写法；简体名相同的都算同一个人。"""
    name = (name or "").strip()
    if not name:
        return []
    names = list(_author_map().get(sc(name)) or [])
    if name not in names:
        names.append(name)
    if len(names) == 1:
        for v in _variants(name):
            if v not in names:
                names.append(v)
    return names


_TITLE_SEPS = ("・", "·", "‧", "•", "．")

# 《乐府诗集》十二类的分类名，挂在篇名前像档案号：「鼓吹曲辞 将进酒」
_TITLE_PREFIXES = (
    "郊庙歌辞", "燕射歌辞", "鼓吹曲辞", "横吹曲辞", "相和歌辞", "清商曲辞",
    "舞曲歌辞", "琴曲歌辞", "杂曲歌辞", "近代曲辞", "杂歌谣辞", "新乐府辞",
)


def clean_title(t):
    """把「鼓吹曲辞 将进酒」还原成「将进酒」，组诗序号收成「其一」。"""
    t = (t or "").strip()
    t = t.replace("联句句", "联句")
    for p in _TITLE_PREFIXES:
        if t.startswith(p):
            rest = t[len(p):].lstrip(" ·　/　")
            if rest:
                t = rest
                break
    # 组诗的「出塞 一」写成「出塞其一」，列表里不散着半个空格
    m = _TITLE_SEQ_RE.search(t)
    if m and not t.endswith("其一"):
        t = t[:m.start()] + "其" + m.group(1)
    # 元稹《咏廿四气诗》二十四首：「咏廿四气诗 立春正月节」→ 间隔号
    for pre in ("咏廿四气诗 ", "詠廿四氣詩 "):
        if t.startswith(pre):
            t = pre.strip() + "·" + t[len(pre):]
            break
    return t


_TITLE_SEP_RE = re.compile("[\u00b7\u30fb\u2027\u2022\uff0e\uff65]")
_TITLE_SEQ_RE = re.compile(r"\s+([一二三四五六七八九十百]+)$")


def title_head(t):
    """「曲牌・唱词」只取前半。"""
    parts = _TITLE_SEP_RE.split(t or "", maxsplit=1)
    return (parts[0] or "").strip()


def short_title(t):
    """元曲的标题是「曲牌・整段唱词」，列表里只留曲牌；宋词的「词牌·题目」不动。

    判断依据是分隔号后面那段有多长：超过 12 字就是唱词，截；不到就是题目，留着。
    """
    if not t:
        return t
    t = clean_title(t)
    parts = _TITLE_SEP_RE.split(t, maxsplit=1)
    if len(parts) == 2:
        head, tail = parts[0].strip(), parts[1].strip()
        if head and len(tail) > 10:
            return head
    if len(t) > 24:
        return t[:22] + "…"
    return t


def row_to_item(r):
    title = sc(r["title"])
    clean = clean_title(title)
    return {
        "id": r["id"],
        "title": title,
        "title_clean": clean,
        "short_title": short_title(title),
        "author": sc(r["author"]),
        "dynasty": sc(r["dynasty"]),
        "genre": r["genre"],
        "excerpt": sc(r["excerpt"]),
        "featured": r["featured"],
    }


def is_pinyin_query(q):
    """纯拉丁字母（可带空格）当作拼音查询，比如 jys / jingyesi / libai。"""
    s = (q or "").strip()
    if len(s.replace(" ", "")) < 2:
        return False
    return all((c.isascii() and c.isalpha()) or c.isspace() for c in s)


def pinyin_ids(q, limit=800):
    """先认全拼与有名篇的首字母；不给三字母以内查询放无边的前缀匹配。"""
    if not os.path.exists(PINYIN_DB):
        return []
    key = "".join(q.lower().split())
    if not key:
        return []
    conn = sqlite3.connect(PINYIN_DB, timeout=5)
    conn.row_factory = sqlite3.Row
    try:
        def ids(sql, args):
            return [r["poem_id"] for r in conn.execute(sql, args).fetchall()]

        # 1. 作者全拼：libai / liqingzhao
        rows = ids("SELECT poem_id FROM py WHERE a = ? ORDER BY f DESC, len ASC LIMIT ?", (key, limit))
        if rows:
            return rows
        # 2. 篇名全拼：jingyesi
        rows = ids("SELECT poem_id FROM py WHERE t = ? ORDER BY f DESC, len ASC LIMIT ?", (key, limit))
        if rows:
            return rows
        if len(key) <= 3:
            # 3. 作者首字母，但只在诗人在名篇里有作品时成立：lb 出李白，lqz 出李清照
            author_rows = conn.execute(
                "SELECT poem_id,f FROM py WHERE ai = ? ORDER BY f DESC, len ASC LIMIT ?",
                (key, limit),
            ).fetchall()
            if any(r["f"] for r in author_rows):
                return [r["poem_id"] for r in author_rows]
            # 4. 名篇的首字母：jys 只留静夜思，不再拖出金榆山土人言
            line_rows = ids(
                "SELECT poem_id FROM py WHERE ti = ? AND f = 1 ORDER BY len ASC LIMIT ?",
                (key, limit),
            )
            if line_rows:
                return line_rows
            if author_rows:
                return [r["poem_id"] for r in author_rows]
            return ids("SELECT poem_id FROM py WHERE ti = ? ORDER BY f DESC, len ASC LIMIT ?", (key, limit))

        # 5. 四个字母以上才允许前缀：jingye / qingzhao
        return ids(
            "SELECT poem_id FROM py WHERE t LIKE ? OR ti LIKE ? "
            "ORDER BY (CASE WHEN t LIKE ? THEN 0 ELSE 1 END), f DESC, len ASC LIMIT ?",
            (key + "%", key + "%", key + "%", limit),
        )
    finally:
        conn.close()


def search_by_pinyin(q, genre, page, size):
    ids = pinyin_ids(q)
    if not ids:
        return {"total": 0, "page": page, "size": size, "items": [], "pinyin": True}
    conn = connect()
    try:
        gcond, garg = "", []
        if genre:
            if genre == "精选":
                gcond = " AND p.featured = 1"
            elif genre == "全库":
                pass
            else:
                gcond = " AND p.genre = ?"
                garg = [genre]
        cols = "p.id,p.title,p.author,p.dynasty,p.genre,p.excerpt,p.featured"
        marks = ",".join("?" * len(ids))
        rows = conn.execute(
            "SELECT " + cols + " FROM poems p WHERE p.id IN (" + marks + ")" + gcond, ids + garg
        ).fetchall()
        rank = {pid: i for i, pid in enumerate(ids)}
        rows.sort(key=lambda r: rank.get(r["id"], 1 << 30))
        rows = dedupe(rows)
        total = len(rows)
        offset = (page - 1) * size
        return {
            "total": total,
            "page": page,
            "size": size,
            "items": [row_to_item(r) for r in rows[offset: offset + size]],
            "pinyin": True,
        }
    finally:
        conn.close()


def suggest(q, limit=8):
    """搜索框联想：诗人 + 篇名，中文按前缀，字母按拼音。"""
    q = (q or "").strip()
    if not q:
        return {"items": []}
    conn = connect()
    try:
        items = []
        seen_title = set()
        if is_pinyin_query(q):
            ids = pinyin_ids(q, 180)
            if ids:
                marks = ",".join("?" * len(ids))
                rows = conn.execute(
                    "SELECT id,title,author,genre FROM poems WHERE id IN (" + marks + ")", ids
                ).fetchall()
                rank = {pid: i for i, pid in enumerate(ids)}
                rows.sort(key=lambda r: rank.get(r["id"], 1 << 30))
                for r in rows:
                    if len(items) >= limit:
                        break
                    tt = sc(r["title"]) or ""
                    if len(r["title"] or "") > 18 or tt in seen_title:
                        continue
                    seen_title.add(tt)
                    items.append({
                        "type": "poem", "id": r["id"], "title": tt,
                        "author": sc(r["author"]), "genre": r["genre"],
                    })
            return {"items": items[:limit]}

        vs = query_variants(q)
        seen_authors = set()
        # 先递一两条名句：输入「月」时，联想里不该只有诗题。
        seen_lines = set()
        for qi in QUOTE_INDEX:
            if len([x for x in items if x.get("type") == "line"]) >= 2:
                break
            if not qi.get("id") or not qi.get("raw") or q not in qi["raw"]:
                continue
            key = norm(qi["raw"])
            if key in seen_lines:
                continue
            seen_lines.add(key)
            items.append({
                "type": "line", "id": qi["id"], "line": qi["raw"],
                "title": qi.get("title", ""), "author": qi.get("author", ""),
            })
        for v in vs[:1]:
            arows = conn.execute(
                "SELECT author, COUNT(*) c FROM poems WHERE author LIKE ? "
                "GROUP BY author ORDER BY c DESC LIMIT 2", (v + "%",)
            ).fetchall()
            for a in arows:
                nm = sc(a["author"])
                if not nm or nm in seen_authors:
                    continue
                seen_authors.add(nm)
                vs = author_variants(a["author"])
                ph = ",".join("?" * len(vs))
                c = conn.execute(
                    "SELECT COUNT(*) c FROM poems WHERE author IN (%s)" % ph, vs
                ).fetchone()["c"]
                items.append({"type": "author", "name": nm, "count": c})

        for v in vs:
            rows = conn.execute(
                "SELECT id,title,author,genre FROM poems WHERE title LIKE ? AND length(title) <= 18 "
                "ORDER BY featured DESC, length(title) ASC, id LIMIT ?",
                (v + "%", limit),
            ).fetchall()
            if rows:
                for r in rows:
                    tt = sc(r["title"]) or ""
                    if tt in seen_title:
                        continue
                    seen_title.add(tt)
                    items.append({
                        "type": "poem", "id": r["id"], "title": tt,
                        "author": sc(r["author"]), "genre": r["genre"],
                    })
                    if len(items) >= limit:
                        break
                break
        return {"items": items[:limit]}
    finally:
        conn.close()


_CACHE = {}
_CACHE_ORDER = []
_CACHE_MAX = 16
_CACHE_CAP = 600
_CACHE_LOCK = None


def _cache_lock():
    global _CACHE_LOCK
    if _CACHE_LOCK is None:
        import threading

        _CACHE_LOCK = threading.Lock()
    return _CACHE_LOCK


def _query_all(conn, q, gcond, garg):
    """一次取出前 600 条（已去重）；total 为 601 表示「还有更多」。"""
    cols = "p.id,p.title,p.author,p.dynasty,p.genre,p.excerpt,p.featured"
    best = (0, [])
    for v in query_variants(q):
        if len(v) >= 3:
            res = run_fts(conn, cols, v, gcond, garg)
            if res[0] > 0:
                best = res
                break
        res = run_like(conn, cols, v, gcond, garg)
        if res[0] > 0:
            best = res
            break
    total, rows = best
    return total, dedupe(rows, _CACHE_CAP)


def _search_genre(genre):
    """检索页只分体裁，不把「精选」混进全文结果。"""
    if genre == "精选":
        return "p.featured = 1", []
    if genre and genre != "全库":
        return "p.genre = ?", [genre]
    return "", []


def _exact_author(q):
    """搜「李白」时先认诗人，而不是先摊开所有含「李白」二字的诗。"""
    conn = connect()
    try:
        for name in author_variants(q) or [q]:
            row = conn.execute(
                "SELECT author FROM poems WHERE author = ? LIMIT 1", (name,)
            ).fetchone()
            if row:
                return sc(row["author"])
    finally:
        conn.close()
    return ""


def _exact_title(q):
    """三字以上的明确篇名（静夜思、水调歌头）优先给诗题，不与长句里的偶合混在一起。"""
    conn = connect()
    try:
        for v in query_variants(q):
            row = conn.execute(
                "SELECT id FROM poems WHERE title = ? LIMIT 1", (v,)
            ).fetchone()
            if row:
                return True
    finally:
        conn.close()
    return False


def search_lines(q, genre, page, size):
    """以「句」为主：一首诗只取一条命中句，先看名篇，再看短篇。"""
    gcond, garg = _search_genre(genre)
    conn = connect()
    try:
        hit, total, rows = "", 0, []
        for v in query_variants(q):
            where = "p.content LIKE ?"
            args = ["%" + v + "%"]
            if gcond:
                where += " AND " + gcond
                args += garg
            total = conn.execute(
                "SELECT COUNT(*) c FROM poems p WHERE " + where, args
            ).fetchone()["c"]
            if total:
                hit = sc(v)
                rows = conn.execute(
                    "SELECT p.id,p.title,p.author,p.dynasty,p.genre,p.content,p.featured "
                    "FROM poems p WHERE " + where +
                    " ORDER BY p.featured DESC, length(p.content) ASC, p.id LIMIT ? OFFSET ?",
                    args + [max(90, size * 6), (page - 1) * size],
                ).fetchall()
                break

        items, seen = [], set()
        for r in rows:
            body = sc(r["content"]) or ""
            for raw in body.splitlines():
                line = raw.strip()
                if not line or hit not in line:
                    continue
                key = norm(line)
                if key in seen:
                    continue
                seen.add(key)
                items.append({
                    "id": r["id"],
                    "title": sc(r["title"]),
                    "short_title": short_title(sc(r["title"])),
                    "author": sc(r["author"]),
                    "dynasty": sc(r["dynasty"]),
                    "genre": r["genre"],
                    "line": line,
                    "featured": r["featured"],
                })
                break
            if len(items) >= size:
                break
        return {
            "q": q, "scope": "line", "hit": hit,
            "total": total, "page": page, "size": size, "items": items,
        }
    finally:
        conn.close()


def search_titles(q, genre, page, size):
    """只搜篇名：适合「静夜思」「水调歌头」这类明确要找一首诗的时候。"""
    gcond, garg = _search_genre(genre)
    conn = connect()
    try:
        hit, total, rows = "", 0, []
        for v in query_variants(q):
            where = "p.title LIKE ?"
            args = ["%" + v + "%"]
            if gcond:
                where += " AND " + gcond
                args += garg
            total = conn.execute(
                "SELECT COUNT(*) c FROM poems p WHERE " + where, args
            ).fetchone()["c"]
            if total:
                hit = sc(v)
                rows = conn.execute(
                    "SELECT p.id,p.title,p.author,p.dynasty,p.genre,p.excerpt,p.featured "
                    "FROM poems p WHERE " + where +
                    " ORDER BY (p.title = ?) DESC, p.featured DESC, length(p.content) ASC, p.id "
                    "LIMIT ? OFFSET ?",
                    args + [v, size, (page - 1) * size],
                ).fetchall()
                break
        return {
            "q": q, "scope": "title", "hit": hit,
            "total": total, "page": page, "size": size,
            "items": [row_to_item(r) for r in rows],
        }
    finally:
        conn.close()


def search_authors(q, genre, page, size):
    """按诗人聚合：一个名字一张笺，点开再去读他的全部作品。"""
    gcond, garg = _search_genre(genre)
    conn = connect()
    try:
        hit, rows = "", []
        for v in query_variants(q):
            where = "p.author LIKE ?"
            args = ["%" + v + "%"]
            if gcond:
                where += " AND " + gcond
                args += garg
            rows = conn.execute(
                "SELECT p.author, MIN(p.dynasty) dy, COUNT(*) c FROM poems p WHERE " + where +
                " GROUP BY p.author ORDER BY (p.author = ?) DESC, c DESC, p.author LIMIT 61",
                args + [v],
            ).fetchall()
            if rows:
                hit = sc(v)
                break
        total = len(rows)
        poem_total = sum(r["c"] for r in rows)
        rows = rows[(page - 1) * size: page * size]
        return {
            "q": q, "scope": "author", "hit": hit,
            "total": total, "poem_total": poem_total, "page": page, "size": size,
            "items": [{
                "name": sc(r["author"]),
                "dynasty": sc(r["dy"]),
                "count": r["c"],
            } for r in rows],
        }
    finally:
        conn.close()


def search_scoped(q, genre, page, size, scope):
    """auto：先认诗人，再寻句，再寻题；明确的页签则各守其职。"""
    scope = (scope or "auto").strip().lower()
    if scope in ("", "auto"):
        if _exact_author(q):
            return search_authors(q, genre, page, size)
        # 一字、两字多是意象（月、春风），先给句；三字以上的明确篇名先给题。
        if len(norm(q)) >= 3 and _exact_title(q):
            return search_titles(q, genre, page, size)
        data = search_lines(q, genre, page, size)
        if data["total"]:
            return data
        line_data = data
        data = search_titles(q, genre, page, size)
        if data["total"]:
            return data
        data = search_authors(q, genre, page, size)
        if data["total"]:
            return data
        # 三处都没有，仍停在「诗句」，不要空着页签却亮着「诗人」。
        return line_data
    if scope == "title":
        return search_titles(q, genre, page, size)
    if scope == "author":
        return search_authors(q, genre, page, size)
    return search_lines(q, genre, page, size)


def search(q, genre, page, size, scope=""):
    q = (q or "").strip()
    if q and is_pinyin_query(q):
        return search_by_pinyin(q, genre, page, size)
    if q and scope:
        return search_scoped(q, genre, page, size, scope)

    gcond, garg = "", []
    if genre:
        if genre == "精选":
            gcond = "p.featured = 1"
        elif genre == "全库":
            pass
        else:
            gcond = "p.genre = ?"
            garg = [genre]

    cols = "p.id,p.title,p.author,p.dynasty,p.genre,p.excerpt,p.featured"
    offset = (page - 1) * size

    # 体裁浏览：精确计数、按需分页（有索引，本来就快，不进缓存）
    if not q:
        conn = connect()
        try:
            where = (" WHERE " + gcond) if gcond else ""
            total = conn.execute("SELECT COUNT(*) c FROM poems p" + where, garg).fetchone()["c"]
            order = " ORDER BY p.id" if genre == "精选" else " ORDER BY p.featured DESC, p.id"
            rows = conn.execute(
                "SELECT " + cols + " FROM poems p" + where + order + " LIMIT ? OFFSET ?", garg + [size, offset]
            ).fetchall()
        finally:
            conn.close()
        return {"total": total, "page": page, "size": size, "items": [row_to_item(r) for r in rows]}

    key = (q, genre)
    lock = _cache_lock()
    with lock:
        hit = _CACHE.get(key)
    if hit is None:
        conn = connect()
        try:
            hit = _query_all(conn, q, gcond, garg)
        finally:
            conn.close()
        with lock:
            if key not in _CACHE:
                _CACHE[key] = hit
                _CACHE_ORDER.append(key)
                while len(_CACHE_ORDER) > _CACHE_MAX:
                    _CACHE.pop(_CACHE_ORDER.pop(0), None)

    total, rows = hit
    return {
        "total": total,
        "page": page,
        "size": size,
        "items": [row_to_item(r) for r in rows[offset: offset + size]],
    }


_COMMON = None


# ── 断简：从「残句」里剔掉存目、空行与说明文字，只留一行诗 ─────────
_FRAGMENTS = None
_FRAGMENT_LOCK = None
_FRAGMENT_BAD = ("无正文", "诗题", "存目", "缺", "佚", "□", "�")
# 开卷先铺二十四纸，作者与朝代错开，不必让一家的六十句占满第一屏。
_FRAGMENT_HEAD = [
    2188, 6209, 6226, 6212, 266900, 275274,
    292882, 296463, 305684, 760, 807, 1505,
    6211, 7055, 9472, 9482, 9514, 307679,
    303623, 303624, 6846, 305606, 305607, 304172,
]


def _fragment_title(raw):
    t = sc(raw) or ""
    t = re.sub(r"\s+", " ", t).strip()
    if t.startswith("句"):
        rest = t[1:].strip()
        return "句·" + re.sub(r"\s+", "", rest) if rest else "残句"
    t = short_title(t)
    t = re.sub(r"(?<!·)(其[一二三四五六七八九十百]+)$", r"·\1", t)
    t = re.sub(r"\s+·", "·", t)
    if t in ("", "无题"):
        return "残句"
    return t


def _fragment_lock():
    global _FRAGMENT_LOCK
    if _FRAGMENT_LOCK is None:
        _FRAGMENT_LOCK = threading.Lock()
    return _FRAGMENT_LOCK


def _build_fragments():
    conn = connect()
    try:
        rows = conn.execute(
            "SELECT id,title,author,dynasty,content FROM poems WHERE genre='残句' ORDER BY id"
        ).fetchall()
    finally:
        conn.close()
    seen = set()
    by_id = {}
    for r in rows:
        line = re.sub(r"\s+", "", sc(r["content"]).strip()).replace("翦", "剪")
        plain = re.sub(r"[^\u4e00-\u9fff]", "", line)
        if not (4 <= len(plain) <= 80):
            continue
        if any(x in line for x in _FRAGMENT_BAD):
            continue
        title = sc(r["title"]) or ""
        if any(x in title for x in ("存目", "无正文")):
            continue
        author = sc(r["author"]) or "佚名"
        key = (line, author)
        if key in seen:
            continue
        seen.add(key)
        by_id[int(r["id"])] = {
            "id": int(r["id"]),
            "line": line,
            "author": author,
            "title": _fragment_title(title),
            "dynasty": sc(r["dynasty"]),
        }
    items = [by_id[i] for i in _FRAGMENT_HEAD if i in by_id]
    items += [x for i, x in by_id.items() if i not in set(_FRAGMENT_HEAD)]
    return items


def fragments(page, size):
    global _FRAGMENTS
    if _FRAGMENTS is None:
        with _fragment_lock():
            if _FRAGMENTS is None:
                _FRAGMENTS = _build_fragments()
    total = len(_FRAGMENTS)
    start = (page - 1) * size
    conn = connect()
    try:
        raw_total = conn.execute("SELECT COUNT(*) c FROM poems WHERE genre='残句'").fetchone()["c"]
    finally:
        conn.close()
    return {
        "total": total,
        "raw_total": raw_total,
        "page": page,
        "size": size,
        "items": _FRAGMENTS[start:start + size],
    }


def _common_chars():
    """GB2312 一级字库（3755 个常用字），不在这批里的才算生僻。"""
    global _COMMON
    if _COMMON is None:
        s = set()
        for b1 in range(0xB0, 0xD8):
            for b2 in range(0xA1, 0xFF):
                try:
                    s.add(bytes([b1, b2]).decode("gb2312"))
                except UnicodeDecodeError:
                    continue
        _COMMON = s
    return _COMMON


def annotate(text):
    """只给常用字之外的生僻字注音：返回 {字: 拼音}。"""
    text = (text or "")[:600]
    if not text:
        return {"map": {}}
    try:
        from pypinyin import Style, pinyin
    except Exception:
        return {"map": {}, "error": "no pinyin lib"}
    common = _common_chars()
    out = {}
    for ch in text:
        if ch in out or not ("\u4e00" <= ch <= "\u9fff"):
            continue
        if ch in common:
            continue
        got = pinyin(ch, style=Style.TONE, errors="ignore")
        if got and got[0] and got[0][0]:
            out[ch] = got[0][0]
    return {"map": out}


def query_variants(q):
    """语料为繁体：把简体查询转成繁体，各种繁体写法都试一遍。"""
    out = []
    for t in ("zh-hant", "zh-tw", "zh-hk"):
        try:
            v = zhconv.convert(q, t)
        except Exception:
            v = q
        if v and v not in out:
            out.append(v)
    if q not in out:
        out.append(q)
    return out


def run_fts(conn, cols, v, gcond, garg):
    match = '"' + v.replace('"', " ") + '"'
    where = "poems_fts MATCH ?"
    wargs = [match]
    if gcond:
        where += " AND " + gcond
        wargs += garg
    try:
        rows = conn.execute(
            "SELECT " + cols + " FROM poems_fts JOIN poems p ON p.id = poems_fts.rowid WHERE " + where +
            " ORDER BY rank LIMIT ?", wargs + [_CACHE_CAP + 1]
        ).fetchall()
    except sqlite3.OperationalError:
        return 0, []
    if len(rows) > _CACHE_CAP:
        return _CACHE_CAP + 1, rows[:_CACHE_CAP]
    return len(rows), rows


def run_like(conn, cols, v, gcond, garg):
    like = "%" + v + "%"
    where = "(p.content LIKE ? OR p.title LIKE ? OR p.author LIKE ?)"
    wargs = [like, like, like]
    if gcond:
        where += " AND " + gcond
        wargs += garg
    rows = conn.execute(
        "SELECT " + cols + " FROM poems p WHERE " + where +
        " ORDER BY (CASE WHEN p.author = ? THEN 0 ELSE 1 END),"
        " (CASE WHEN p.title = ? THEN 0 ELSE 1 END), p.featured DESC, p.id LIMIT ?",
        wargs + [v, v, _CACHE_CAP + 1]
    ).fetchall()
    if len(rows) > _CACHE_CAP:
        return _CACHE_CAP + 1, rows[:_CACHE_CAP]
    return len(rows), rows


def resolve_poem(author, title):
    conn = connect()
    try:
        tvars = query_variants(title) if title else []
        avars = author_variants(author) if author else []
        for ta in avars:
            for tt in tvars:
                r = conn.execute(
                    "SELECT id FROM poems WHERE author = ? AND title LIKE ? "
                    "ORDER BY (CASE WHEN title = ? THEN 0 ELSE 1 END), featured DESC, length(content) DESC LIMIT 1",
                    (ta, "%" + tt + "%", tt),
                ).fetchone()
                if r:
                    return r["id"]
        for tt in tvars:
            r = conn.execute(
                "SELECT id FROM poems WHERE title = ? ORDER BY featured DESC, length(content) DESC LIMIT 1",
                (tt,),
            ).fetchone()
            if r:
                return r["id"]
        return None
    finally:
        conn.close()


def dedupe(rows, limit=600):
    seen = set()
    out = []
    for r in rows:
        key = (r["title"], r["author"], r["excerpt"])
        if key in seen:
            continue
        seen.add(key)
        out.append(r)
        if len(out) >= limit:
            break
    return out


def enrich_lookup(content, title, author):
    """在古诗文网整理库里找这首的注释/译文/赏析：先按正文指纹，再按篇名+作者。"""
    if not os.path.exists(ENRICH_DB):
        return None
    conn = sqlite3.connect(ENRICH_DB, timeout=5)
    conn.row_factory = sqlite3.Row
    try:
        row = None
        ckey = norm(content)
        if ckey:
            row = conn.execute("SELECT * FROM enrich WHERE content_key = ? LIMIT 1", (ckey,)).fetchone()
            if not row:
                # 库内不少诗按繁体存，注释库用简体指纹；转一遍再试
                ckey2 = norm(sc(content))
                if ckey2 and ckey2 != ckey:
                    row = conn.execute("SELECT * FROM enrich WHERE content_key = ? LIMIT 1", (ckey2,)).fetchone()
        if not row:
            # 正文有异文（如「曾云 / 层云」）时，精确指纹会对不上；
            # 先用同一首诗的开头做前缀匹配，避免落到同题异首（如杜甫三首《望岳》）。
            prefix = ckey[:18]
            if prefix:
                row = conn.execute(
                    "SELECT * FROM enrich WHERE content_key LIKE ? AND title = ? AND author = ? "
                    "ORDER BY length(notes) DESC LIMIT 1",
                    (prefix + "%", title, author),
                ).fetchone()
        if not row:
            row = conn.execute(
                "SELECT * FROM enrich WHERE title = ? AND author = ? "
                "ORDER BY length(notes) DESC LIMIT 1", (title, author)
            ).fetchone()
        if not row:
            s_title, s_author = sc(title), sc(author)
            if (s_title, s_author) != (title, author):
                row = conn.execute(
                    "SELECT * FROM enrich WHERE title = ? AND author = ? "
                    "ORDER BY length(notes) DESC LIMIT 1", (s_title, s_author)
                ).fetchone()
        if not row:
            # 词牌分隔符有「・」「·」两种写法，统一后再对一次
            nt = (title or "").replace("・", "·").replace("．", "·").replace("﹒", "·")
            for _a in (author, sc(author)):
                row = conn.execute(
                    "SELECT * FROM enrich WHERE "
                    "REPLACE(REPLACE(REPLACE(title,'・','·'),'．','·'),'﹒','·') = ? AND author = ? "
                    "ORDER BY length(notes) DESC LIMIT 1",
                    (nt, _a),
                ).fetchone()
                if row:
                    break
        if not row:
            return None
        return {
            "notes": [x for x in (row["notes"] or "").split("\n") if x.strip()],
            "trans": [x for x in (row["trans"] or "").split("\n") if x.strip()],
            "shang": (row["shang"] or "").strip(),
            "tags": json.loads(row["tags"]) if row["tags"] else [],
            "fmt": row["fmt"] or "",
            "src_type": row["src_type"] or "",
        }
    finally:
        conn.close()


_AUTHOR_NAME_INDEX = None
_AUTHOR_NAME_LOCK = threading.Lock()


def _author_name_index():
    """简体归一后的作者名 -> 小传库里的原始写法。

    只收有非空小传的名字；同名的不同写法都保留，真正取值时再判断是否冲突。
    """
    global _AUTHOR_NAME_INDEX
    if _AUTHOR_NAME_INDEX is not None:
        return _AUTHOR_NAME_INDEX
    with _AUTHOR_NAME_LOCK:
        if _AUTHOR_NAME_INDEX is not None:
            return _AUTHOR_NAME_INDEX
        idx = {}
        if os.path.exists(ENRICH_DB):
            conn = sqlite3.connect(ENRICH_DB, timeout=5)
            try:
                rows = conn.execute(
                    "SELECT DISTINCT name FROM authors WHERE bio IS NOT NULL AND trim(bio) <> ''"
                ).fetchall()
            finally:
                conn.close()
            for (original,) in rows:
                if not original:
                    continue
                key = norm(sc(original))
                if key:
                    idx.setdefault(key, []).append(original)
        _AUTHOR_NAME_INDEX = idx
        return idx


def enrich_bio(name):
    if not os.path.exists(ENRICH_DB):
        return ""
    conn = sqlite3.connect(ENRICH_DB, timeout=5)
    conn.row_factory = sqlite3.Row
    try:
        row = conn.execute("SELECT bio FROM authors WHERE name = ?", (name,)).fetchone()
        if row and (row["bio"] or "").strip():
            return row["bio"]
        # 诗库里的作者名常是简体，小传库可能按繁体或异体收录（劉兼 / 刘兼）。
        # 精确名没命中时，再按简体归一后的名字找；有多份互相冲突的小传就不合并。
        candidates = _author_name_index().get(norm(sc(name)), [])
        if not candidates:
            return ""
        bios = {}
        for candidate in candidates:
            r = conn.execute("SELECT bio FROM authors WHERE name = ?", (candidate,)).fetchone()
            bio = (r["bio"] if r else "") or ""
            if bio.strip():
                bios[bio] = candidate
        # 只有一份唯一小传才采用；同名多份且内容不同，宁可显示暂无小传。
        if len(bios) == 1:
            return next(iter(bios))
        return ""
    finally:
        conn.close()


def get_poem(pid):
    conn = connect()
    try:
        r = conn.execute("SELECT * FROM poems WHERE id = ?", (pid,)).fetchone()
        if not r:
            return None
        item = row_to_item(r)
        content = sc(r["content"]) or ""
        item["content"] = content
        author = item["author"]
        a_names = author_variants(r["author"])
        a_ph = ",".join("?" * len(a_names))
        same = conn.execute(
            "SELECT COUNT(*) c FROM poems WHERE author IN (%s)" % a_ph, a_names
        ).fetchone()["c"]
        item["author_count"] = same

        # 作者小传
        bio = AUTHORS.get(author)
        if not bio:
            for k, v in AUTHORS.items():
                if norm(k) and norm(k) == norm(author):
                    bio = v
                    break
        item["author_bio"] = bio or ""
        if not bio:
            bio = enrich_bio(author)
            item["author_bio"] = bio or ""
            item["author_src"] = "gushiwen" if bio else ""
        else:
            item["author_src"] = "hand"
        item["author_note"] = "" if item["author_bio"] else "暂无小传，此诗人的生平资料尚未收录。"

        # 千古名句：优先按 pinned id 锁定；没有 id 的旧条目才按作者+篇名回退
        line_keys = [norm(l) for l in content.split("\n") if l.strip()]
        flat = "".join(line_keys)
        famous = []
        seen_famous = set()
        for q in QUOTE_INDEX:
            if q["unresolved"]:
                continue
            qid = q.get("id")
            if qid:
                try:
                    if int(qid) != int(item["id"]):
                        continue
                except (TypeError, ValueError):
                    continue
            else:
                if norm(q["author"]) != norm(author):
                    continue
                qt, nt = norm(q["title"]), norm(item["title"])
                if not qt or not (qt == nt or qt in nt or nt in qt):
                    continue
            if not q["key"] or q["key"] in seen_famous:
                continue
            seen_famous.add(q["key"])
            famous.append({"line": q["raw"], "title": q["title"], "in_body": q["key"] in line_keys or q["key"] in flat})
            if len(famous) >= 3:
                break
        if not famous:
            # 没有篇名对应时，退回全文命中
            for q in QUOTE_INDEX:
                if q["key"] and q["key"] in flat:
                    famous.append({"line": q["raw"], "title": q["title"], "in_body": True})
                    if len(famous) >= 3:
                        break
        item["famous"] = famous

        # 注释 / 译文 / 赏析
        note = None
        nt = norm(item["title"])
        # 有 id 的按 id 精确命中：诗经里「柏舟」「无衣」这类同名篇，靠标题会认错
        note = None
        for n in NOTES:
            if n.get("id") and int(n["id"]) == int(item["id"]):
                note = n
                break
        if note is None:
            for n in NOTES:
                if n.get("id"):
                    continue
                if norm(n["author"]) != norm(author):
                    continue
                key = norm(n["title"])
                if key and (key == nt or key in nt or nt.startswith(key)):
                    note = n
                    break
        if note:
            item["note"] = note.get("note", [])
            item["trans"] = note.get("trans", [])
            item["shang"] = note.get("shang", "")
            item["note_src"] = "hand"
            item["tags"] = []
            item["fmt"] = ""
        else:
            extra = enrich_lookup(content, item["title"], author) or {}
            item["note"] = extra.get("notes", [])
            item["trans"] = extra.get("trans", [])
            item["shang"] = extra.get("shang", "")
            item["note_src"] = "gushiwen" if (item["note"] or item["trans"] or item["shang"]) else ""
            item["tags"] = extra.get("tags", [])
            item["fmt"] = extra.get("fmt", "")

        lines = [l for l in content.split("\n") if l.strip()]
        chars = len(norm(content))
        item["stat"] = {"lines": len(lines), "chars": chars, "genre": item["genre"]}

        # 读完这一首之后接着读：同作者其他名篇（名篇优先、短篇在前，正文雷同的不重复推荐）
        more = []
        if author and author != "佚名":
            cands = conn.execute(
                "SELECT id,title,author,dynasty,genre,excerpt,featured,content FROM poems "
                "WHERE author IN (%s) AND id <> ? "
                "ORDER BY featured DESC, length(content) ASC, id LIMIT 24" % a_ph,
                a_names + [pid],
            ).fetchall()
            # 比较用库里的繁体原文，避免繁简差异导致去重失效
            seen_body = {norm(r["content"])}
            seen_title = {norm(r["title"])}
            for m in cands:
                body = norm(m["content"])
                tkey = norm(m["title"])
                if body and body in seen_body:
                    continue
                if tkey and any(tkey in st or st in tkey for st in seen_title if st):
                    continue
                seen_body.add(body)
                seen_title.add(tkey)
                more.append(row_to_item(m))
                if len(more) >= 6:
                    break
        item["more"] = more
        if item["genre"] in ("宋词", "清词"):
            item["cipai"] = extract_cipai(item["title"])
        else:
            item["cipai"] = ""
        item["title"] = item["title_clean"] or item["title"]
        return item
    finally:
        conn.close()


def _today_term(d=None):
    """今天落在哪个节气里：取最近一个已经到的节气。"""
    d = d or date.today()
    best = None
    for name, md, _words in SOLAR_TERMS:
        try:
            cur = date(d.year, md[0], md[1])
        except ValueError:
            continue
        if cur <= d and (best is None or cur > best[0]):
            best = (cur, name)
    return best[1] if best else ""


def _daily_term_ids(term):
    ids = list(TERM_PICKS.get(term) or [])
    # 一个节气自己只有两三首时，往期会连着几天翻到同一首；
    # 不足 8 首就把整个季节的选诗并进来，至少让一个月有点变化。
    if len(ids) < 8:
        for _i in SEASON_PICKS.get(_TERM_SEASON.get(term, ""), []):
            if _i not in ids:
                ids.append(_i)
    return ids


def _daily_candidates(conn, term, cache):
    """某一天的候选池；同一个节气在一个月里只查一次。"""
    key = term or "__featured__"
    if key in cache:
        return cache[key]
    rows = []
    used_term = term
    if term:
        ids = _daily_term_ids(term)
        if ids:
            ph = ",".join("?" for _ in ids)
            rows = conn.execute(
                "SELECT * FROM poems WHERE id IN (%s) AND LENGTH(TRIM(content)) >= 8" % ph,
                ids,
            ).fetchall()
    if not rows and term:
        kws = TERM_TITLE_KWS.get(term, [])
        if kws:
            ph = " OR ".join("title LIKE ?" for _ in kws)
            rows = conn.execute(
                "SELECT * FROM poems WHERE featured = 1 AND (%s)" % ph,
                ["%" + k + "%" for k in kws],
            ).fetchall()
    if not rows:
        rows = conn.execute(
            "SELECT * FROM poems WHERE featured = 1 AND genre IN ('唐诗','宋词')"
        ).fetchall()
        used_term = ""
    if not rows:
        rows = conn.execute("SELECT * FROM poems LIMIT 50").fetchall()
        used_term = ""
    cache[key] = (rows, used_term)
    return cache[key]


def _daily_pick(rows, used, seed):
    """同月里优先挑没出现过的；都出现过了，就挑最久没见的那首。"""
    unseen = [r for r in rows if r["id"] not in used]
    if unseen:
        pool = unseen
    else:
        oldest = min(used[r["id"]] for r in rows)
        pool = [r for r in rows if used[r["id"]] == oldest]
    return random.Random(seed).choice(pool)


def _daily_series(year, month, end_day=None, cap_today=True):
    today = date.today()
    try:
        first = date(year, month, 1)
    except ValueError:
        return []
    if cap_today and first > today:
        return []
    if month == 12:
        nxt = date(year + 1, 1, 1)
    else:
        nxt = date(year, month + 1, 1)
    last = nxt - timedelta(days=1)
    if cap_today:
        last = min(last, today)
    if end_day:
        last = min(last, date(year, month, end_day))
    conn = connect()
    try:
        cache = {}
        used = {}
        out = []
        d = first
        while d <= last:
            term = _today_term(d)
            rows, used_term = _daily_candidates(conn, term, cache)
            r = _daily_pick(rows, used, d.toordinal())
            used[r["id"]] = d.day
            item = row_to_item(r)
            item["content"] = sc(r["content"])
            item["title"] = item["title_clean"] or item["title"]
            item["date"] = d.isoformat()
            if used_term:
                item["term"] = used_term
            out.append(item)
            d += timedelta(days=1)
        return out
    finally:
        conn.close()


def daily(day=None):
    today = day or date.today()
    items = _daily_series(today.year, today.month, today.day, cap_today=False)
    return items[-1]


def daily_month(year, month):
    """某个月已经过去的每一天各是哪一首；未来的日子不返回。"""
    today = date.today()
    try:
        first = date(year, month, 1)
    except ValueError:
        return {"error": "bad_month"}
    if first > today:
        return {"year": year, "month": month, "today": today.isoformat(), "days": []}
    days = []
    for p in _daily_series(year, month, cap_today=True):
        days.append({
            "date": p.get("date"),
            "day": int(p.get("date", "")[-2:]),
            "id": p.get("id"),
            "title": p.get("title") or "无题",
            "author": p.get("author") or "佚名",
            "dynasty": p.get("dynasty") or "",
            "genre": p.get("genre") or "",
            "term": p.get("term") or "",
        })
    return {"year": year, "month": month, "today": today.isoformat(), "days": days}


def stats():
    conn = connect()
    try:
        rows = conn.execute("SELECT genre, COUNT(*) c FROM poems GROUP BY genre ORDER BY c DESC").fetchall()
        total = conn.execute("SELECT COUNT(*) c FROM poems").fetchone()["c"]
        authors = conn.execute("SELECT COUNT(DISTINCT author) c FROM poems").fetchone()["c"]
        return {"total": total, "authors": authors, "genres": [{"name": r["genre"], "count": r["c"]} for r in rows]}
    finally:
        conn.close()


# ── 漫游：按当下季节挑一首，顺手给一句语境 ─────────────────
# 不是全库随机，只在精选池里按季节意象加权，挑出来的东西才像有人挑过

SEASON_WORDS = {
    "春": ["春", "花", "柳", "燕", "莺", "桃", "杏", "蝶", "草", "细雨"],
    "夏": ["夏", "荷", "莲", "蝉", "暑", "竹", "凉", "池", "扇", "绿阴"],
    "秋": ["秋", "霜", "菊", "雁", "枫", "梧", "露", "月", "夕", "桂", "砧"],
    "冬": ["冬", "雪", "梅", "寒", "冰", "炉", "腊", "松", "褐", "火"],
}

SEASON_LEAD = {
    "春": "风软了，读点轻的",
    "夏": "暑气里挑一句凉的",
    "秋": "天短了，适合读带霜的",
    "冬": "围炉时读一句冷的",
}

_WANDER = {"pool": None, "at": 0.0, "recent": []}


def current_season():
    m = date.today().month
    if m in (3, 4, 5):
        return "春"
    if m in (6, 7, 8):
        return "夏"
    if m in (9, 10, 11):
        return "秋"
    return "冬"


def wander_pool():
    """精选池，缓存十分钟。只挑短到中篇，太长的读不进去。"""
    now = time.time()
    if _WANDER["pool"] and now - _WANDER["at"] < 600:
        return _WANDER["pool"]
    conn = connect()
    try:
        rows = conn.execute(
            "SELECT * FROM poems WHERE featured = 1 AND genre IN ('唐诗','宋词') "
            "AND length(content) BETWEEN 16 AND 220"
        ).fetchall()
    finally:
        conn.close()
    _WANDER["pool"] = rows
    _WANDER["at"] = now
    return rows


def wander():
    season = current_season()
    pool = wander_pool()
    if not pool:
        return daily()
    words = SEASON_WORDS[season]
    others = [w for s, ws in SEASON_WORDS.items() if s != season for w in ws]
    recent = _WANDER["recent"]

    scored = []
    for r in pool:
        body = r["content"] or ""
        hits = [w for w in words if w in body]
        side = [w for w in others if w in body]
        score = 1.0 + 2.4 * min(2, len(hits))
        if side and len(hits) <= 1:
            score *= 0.6          # 别的季节味道重过当季，压一压（秋日推春诗很怪）
        n = body.count("\n") + 1
        if 3 <= n <= 6:
            score += 0.9          # 三四行到六行，一屏刚好放下
        elif n <= 2:
            score += 0.15         # 两句太短，卡片会显空
        if r["id"] in recent:
            score = 0
        if score > 0:
            scored.append((score, hits, side, r))

    # 优先只在带当季意象的诗里挑；一首都没有才退回全池
    withword = [s for s in scored if s[1]]
    if withword:
        scored = withword

    if not scored:
        _WANDER["recent"] = []
        return wander()

    total = sum(s[0] for s in scored)
    pick = random.uniform(0, total)
    acc = 0.0
    chosen = scored[-1]
    for item in scored:
        acc += item[0]
        if pick <= acc:
            chosen = item
            break

    _, hits, side, r = chosen
    recent.append(r["id"])
    del recent[:-40]

    out = row_to_item(r)
    out["content"] = sc(r["content"])
    out["season"] = season
    out["mood"] = hits[:2]
    out["lead"] = SEASON_LEAD[season] if hits else "随手翻到一首，读读看"
    return out


# ── 我的喜欢：收藏某一句话 ─────────────────────────────
def fav_conn():
    conn = sqlite3.connect(FAV_DB, timeout=5)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS favorites (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          poem_id INTEGER NOT NULL,
          line TEXT NOT NULL,
          title TEXT, author TEXT, dynasty TEXT, genre TEXT,
          note TEXT,
          created_at TEXT NOT NULL,
          UNIQUE(poem_id, line)
        )
        """
    )
    try:
        conn.execute("ALTER TABLE favorites ADD COLUMN note TEXT")
    except sqlite3.OperationalError:
        pass
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS dots (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          poem_id INTEGER NOT NULL,
          line TEXT NOT NULL,
          title TEXT, author TEXT, dynasty TEXT,
          created_at TEXT NOT NULL,
          UNIQUE(poem_id, line)
        )
        """
    )
    conn.commit()
    return conn


def fav_set_note(poem_id, line, note):
    line = (line or "").strip()
    if not poem_id or not line:
        return {"error": "bad request"}
    note = (note or "").strip()[:400]
    conn = fav_conn()
    try:
        cur = conn.execute(
            "UPDATE favorites SET note = ? WHERE poem_id = ? AND line = ?",
            (note or None, poem_id, line),
        )
        conn.commit()
        if cur.rowcount == 0:
            return {"error": "not found"}
        return {"ok": True, "poem_id": poem_id, "line": line, "note": note}
    finally:
        conn.close()


def fav_add(poem_id, line):
    line = (line or "").strip()
    if not poem_id or not line:
        return None
    poem = get_poem(poem_id)
    if not poem:
        return None
    conn = fav_conn()
    try:
        conn.execute(
            "INSERT OR IGNORE INTO favorites (poem_id, line, title, author, dynasty, genre, created_at) "
            "VALUES (?,?,?,?,?,?,?)",
            (
                poem_id, line, poem.get("title", ""), poem.get("author", ""),
                poem.get("dynasty", ""), poem.get("genre", ""),
                datetime.now().isoformat(timespec="seconds"),
            ),
        )
        conn.commit()
        row = conn.execute(
            "SELECT id FROM favorites WHERE poem_id = ? AND line = ?", (poem_id, line)
        ).fetchone()
        return {"id": row["id"], "poem_id": poem_id, "line": line}
    finally:
        conn.close()


def fav_remove(poem_id, line):
    conn = fav_conn()
    try:
        conn.execute("DELETE FROM favorites WHERE poem_id = ? AND line = ?", (poem_id, line.strip()))
        conn.commit()
        return {"ok": True}
    finally:
        conn.close()


def fav_list(poem_id=None):
    conn = fav_conn()
    try:
        if poem_id:
            rows = conn.execute(
                "SELECT line, note FROM favorites WHERE poem_id = ? ORDER BY id", (poem_id,)
            ).fetchall()
            notes = {}
            for r in rows:
                n = (r["note"] or "").strip()
                if n:
                    notes[r["line"]] = n
            dots = [
                r["line"]
                for r in conn.execute(
                    "SELECT line FROM dots WHERE poem_id = ? ORDER BY id", (poem_id,)
                ).fetchall()
            ]
            return {"lines": [r["line"] for r in rows], "notes": notes, "dots": dots}
        rows = conn.execute(
            "SELECT id, poem_id, line, title, author, dynasty, genre, note, created_at "
            "FROM favorites ORDER BY id DESC"
        ).fetchall()
        items = []
        for r in rows:
            it = dict(r)
            it["title"] = clean_title(sc(r["title"])) if r["title"] else r["title"]
            it["author"] = sc(r["author"])
            items.append(it)
        return {
            "items": items,
            "total": len(rows),
        }
    finally:
        conn.close()


def dot_set(poem_id, line, on):
    """圈点：只留一个朱点，不占用喜欢，也不要求先写批注。"""
    line = (line or "").strip()
    if not poem_id or not line:
        return {"error": "bad request"}
    conn = fav_conn()
    try:
        if on:
            poem = get_poem(poem_id)
            if not poem:
                return {"error": "not found"}
            conn.execute(
                "INSERT OR IGNORE INTO dots (poem_id, line, title, author, dynasty, created_at) "
                "VALUES (?,?,?,?,?,?)",
                (
                    poem_id, line, poem.get("title", ""), poem.get("author", ""),
                    poem.get("dynasty", ""), datetime.now().isoformat(timespec="seconds"),
                ),
            )
        else:
            conn.execute("DELETE FROM dots WHERE poem_id = ? AND line = ?", (poem_id, line))
        conn.commit()
        return {"ok": True, "on": bool(on), "poem_id": poem_id, "line": line}
    finally:
        conn.close()


def dot_list(poem_id=None):
    conn = fav_conn()
    try:
        if poem_id:
            rows = conn.execute(
                "SELECT line FROM dots WHERE poem_id = ? ORDER BY id", (poem_id,)
            ).fetchall()
            return {"lines": [r["line"] for r in rows]}
        rows = conn.execute(
            "SELECT id, poem_id, line, title, author, dynasty, created_at "
            "FROM dots ORDER BY id DESC"
        ).fetchall()
        items = []
        for r in rows:
            it = dict(r)
            it["title"] = clean_title(sc(r["title"])) if r["title"] else r["title"]
            it["author"] = sc(r["author"])
            items.append(it)
        return {"items": items, "total": len(rows)}
    finally:
        conn.close()


# ── 案头备份：把喜欢、批注、圈点收进一个文件 ─────────────
def desk_export():
    conn = fav_conn()
    try:
        favs = [
            {
                "poem_id": r["poem_id"],
                "line": r["line"],
                "title": r["title"],
                "author": r["author"],
                "dynasty": r["dynasty"],
                "genre": r["genre"],
                "note": r["note"],
                "created_at": r["created_at"],
            }
            for r in conn.execute(
                "SELECT poem_id, line, title, author, dynasty, genre, note, created_at "
                "FROM favorites ORDER BY id"
            ).fetchall()
        ]
        dots = [
            {
                "poem_id": r["poem_id"],
                "line": r["line"],
                "title": r["title"],
                "author": r["author"],
                "dynasty": r["dynasty"],
                "created_at": r["created_at"],
            }
            for r in conn.execute(
                "SELECT poem_id, line, title, author, dynasty, created_at "
                "FROM dots ORDER BY id"
            ).fetchall()
        ]
        return {
            "app": "诗屿",
            "kind": "desk-backup",
            "version": 1,
            "exported_at": datetime.now().isoformat(timespec="seconds"),
            "favorites": favs,
            "dots": dots,
        }
    finally:
        conn.close()


def desk_import(payload):
    """合并式导入：同一句只留一份，批注以导入文件里的非空内容为准。"""
    if not isinstance(payload, dict):
        return {"error": "bad backup"}
    favs = payload.get("favorites")
    dots = payload.get("dots")
    favs = favs if isinstance(favs, list) else []
    dots = dots if isinstance(dots, list) else []
    if not favs and not dots:
        return {"error": "empty backup"}
    if len(favs) > 5000 or len(dots) > 5000:
        return {"error": "backup too large"}

    now = datetime.now().isoformat(timespec="seconds")
    added = updated = dotted = skipped = 0
    conn = fav_conn()
    try:
        for raw in favs:
            if not isinstance(raw, dict):
                skipped += 1
                continue
            try:
                poem_id = int(raw.get("poem_id") or 0)
            except (TypeError, ValueError):
                skipped += 1
                continue
            line = str(raw.get("line") or "").strip()[:300]
            note = str(raw.get("note") or "").strip()[:400]
            poem = get_poem(poem_id) if poem_id and line else None
            if not poem:
                skipped += 1
                continue
            created = str(raw.get("created_at") or "").strip()[:40] or now
            old = conn.execute(
                "SELECT note FROM favorites WHERE poem_id = ? AND line = ?", (poem_id, line)
            ).fetchone()
            if old:
                old_note = (old["note"] or "").strip()
                if note and note != old_note:
                    conn.execute(
                        "UPDATE favorites SET note = ?, title = ?, author = ?, dynasty = ?, genre = ? "
                        "WHERE poem_id = ? AND line = ?",
                        (
                            note, poem.get("title", ""), poem.get("author", ""),
                            poem.get("dynasty", ""), poem.get("genre", ""), poem_id, line,
                        ),
                    )
                    updated += 1
                else:
                    skipped += 1
                continue
            conn.execute(
                "INSERT INTO favorites (poem_id, line, title, author, dynasty, genre, note, created_at) "
                "VALUES (?,?,?,?,?,?,?,?)",
                (
                    poem_id, line, poem.get("title", ""), poem.get("author", ""),
                    poem.get("dynasty", ""), poem.get("genre", ""), note or None, created,
                ),
            )
            added += 1

        for raw in dots:
            if not isinstance(raw, dict):
                skipped += 1
                continue
            try:
                poem_id = int(raw.get("poem_id") or 0)
            except (TypeError, ValueError):
                skipped += 1
                continue
            line = str(raw.get("line") or "").strip()[:300]
            poem = get_poem(poem_id) if poem_id and line else None
            if not poem:
                skipped += 1
                continue
            created = str(raw.get("created_at") or "").strip()[:40] or now
            cur = conn.execute(
                "INSERT OR IGNORE INTO dots (poem_id, line, title, author, dynasty, created_at) "
                "VALUES (?,?,?,?,?,?)",
                (
                    poem_id, line, poem.get("title", ""), poem.get("author", ""),
                    poem.get("dynasty", ""), created,
                ),
            )
            if cur.rowcount:
                dotted += 1
            else:
                skipped += 1
        conn.commit()
        return {
            "ok": True,
            "favorites_added": added,
            "favorites_updated": updated,
            "dots_added": dotted,
            "skipped": skipped,
        }
    finally:
        conn.close()


# ── 诗人主页 ─────────────────────────────────────────
def author_bio_of(name):
    # 小传的键有的按繁体存，页面传进来是简体；两边都试一遍
    bio = AUTHORS.get(name) or AUTHORS.get(tc(name))
    if not bio:
        keys = {norm(name), norm(tc(name))}
        for k, v in AUTHORS.items():
            if norm(k) in keys:
                bio = v
                break
    if bio:
        return bio, "hand"
    bio = enrich_bio(name)
    return bio, ("gushiwen" if bio else "")


def author_page(name, page=1, size=36, genre=""):
    name = (name or "").strip()
    if not name:
        return None
    variants = author_variants(name)
    conn = connect()
    try:
        places = ",".join("?" * len(variants))
        hit = conn.execute(
            "SELECT author, dynasty, COUNT(*) c FROM poems WHERE author IN (%s) "
            "GROUP BY author, dynasty ORDER BY c DESC LIMIT 1" % places,
            variants,
        ).fetchone()
        if not hit:
            return None
        real_author = hit["author"]
        dynasty = sc(hit["dynasty"])
        offset = (page - 1) * size
        rows = conn.execute(
            "SELECT id,title,author,dynasty,genre,excerpt,featured,content FROM poems "
            "WHERE author IN (%s) AND dynasty = ? ORDER BY featured DESC, length(content) ASC, id" % places,
            variants + [hit["dynasty"]],
        ).fetchall()
        seen = set()
        uniq = []
        for r in rows:
            key = norm(sc(r["content"]))[:12]
            if key and key in seen:
                continue
            seen.add(key)
            uniq.append(r)

        # 体裁分布按去重后的作品算，保证各档之和等于「全部」
        counts = {}
        for r in uniq:
            g = sc(r["genre"]) or "其他"
            counts[g] = counts.get(g, 0) + 1
        genres = [{"name": g, "count": c} for g, c in
                  sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))]
        all_total = len(uniq)
        genre = (genre or "").strip()
        if genre not in counts:
            genre = ""
        if genre:
            uniq = [r for r in uniq if (sc(r["genre"]) or "其他") == genre]

        names = {norm(sc(real_author)), norm(real_author)}
        famous = [q["l"] for q in QUOTES if norm(q.get("a", "")) in names][:5]
        qtitle = {norm(q["t"]) for q in QUOTES if norm(q.get("a", "")) in names}
        uniq.sort(key=lambda r: (
            0 if norm(sc(r["title"])) in qtitle else 1,
            -r["featured"],
            len(r["content"] or ""),
        ))
        total = len(uniq)
        rows = uniq[offset:offset + size]
        bio, src = author_bio_of(sc(real_author))

        # 同时代：先按时代分段取同段诗人，再退回同一朝代
        same = []
        for _en, _sp, _ds, _names in ERAS:
            if real_author in _names or sc(real_author) in _names:
                cand = [n for n in _names if n not in (real_author, sc(real_author))]
                if cand:
                    q2 = ",".join("?" * len(cand))
                    cnt = {r["author"]: r["c"] for r in conn.execute(
                        "SELECT author, COUNT(*) c FROM poems WHERE author IN (%s) GROUP BY author" % q2,
                        cand,
                    ).fetchall()}
                    cand = [n for n in cand if cnt.get(n, 0) > 0]
                    cand.sort(key=lambda n: -cnt.get(n, 0))
                    same = cand[:6]
                break
        if not same:
            for r in conn.execute(
                "SELECT author, COUNT(*) c FROM poems WHERE dynasty = ? AND author != ? "
                "GROUP BY author ORDER BY c DESC LIMIT 20",
                (hit["dynasty"], real_author),
            ).fetchall():
                if sc(r["author"]) == sc(real_author):
                    continue
                same.append(sc(r["author"]))
                if len(same) >= 6:
                    break

        return {
            "name": sc(real_author),
            "dynasty": dynasty,
            "bio": bio,
            "bio_src": src,
            "famous": famous,
            "same_era": same,
            "network": network_of(sc(real_author)),
            "pairs": pair_of(sc(real_author)),
            "era": era_of(sc(real_author)),
            "life": life_of(sc(real_author)),
            "total": total,
            "all_total": all_total,
            "genre": genre,
            "genres": genres,
            "page": page,
            "size": size,
            "items": [row_to_item(r) for r in rows],
        }
    finally:
        conn.close()


# ── 诗人并称 ─────────────────────────────────────────
PAIRS = [
    ("李杜", ("李白", "杜甫"), "唐", "一个飘逸如天上谪仙，一个沉郁如地上老农，唐诗的两座主峰并肩而立。"),
    ("小李杜", ("李商隐", "杜牧"), "唐", "晚唐的最后一束光：一个把心事藏进典故，一个把风流写进江南。"),
    ("王孟", ("王维", "孟浩然"), "唐", "诗中有画，画中有诗，两人把山水田园写成了一种活法。"),
    ("高岑", ("高适", "岑参"), "唐", "边塞的双声道：一个写沙场的人心，一个写塞外的奇景。"),
    ("元白", ("元稹", "白居易"), "唐", "新乐府的旗手，主张诗要写给人人看得懂、听得进。"),
    ("刘柳", ("刘禹锡", "柳宗元"), "唐", "同榜进士，同贬南荒，一个豪气不改，一个孤峭入骨。"),
    ("韩柳", ("韩愈", "柳宗元"), "唐", "古文运动的两只手，把文章从骈俪里拽回人间。"),
    ("韩孟", ("韩愈", "孟郊"), "唐", "以文为诗，以奇为美，硬语盘空的一路。"),
    ("郊岛", ("孟郊", "贾岛"), "唐", "寒士之音：一个苦吟到心，一个推敲到骨。"),
    ("张王", ("张籍", "王建"), "唐", "乐府里的市井，写征夫、写织妇、写最普通的苦。"),
    ("温韦", ("温庭筠", "韦庄"), "唐", "花间词的两支笔：一个浓艳如锦，一个清淡如话。"),
    ("沈宋", ("沈佺期", "宋之问"), "唐", "律诗的定型者，把声律对仗钉成了规矩。"),
    ("初唐四杰", ("王勃", "杨炯", "卢照邻", "骆宾王"), "唐", "他们把宫体诗从楼台拉向江山与边塞。"),
    ("苏辛", ("苏轼", "辛弃疾"), "宋", "词到他俩手里，才装得下山河、兵法与一生不平。"),
    ("欧苏", ("欧阳修", "苏轼"), "宋", "北宋文坛的接力，一个开路，一个登顶。"),
    ("苏黄", ("苏轼", "黄庭坚"), "宋", "宋诗的两种声音：一个随口成章，一个句法森严。"),
    ("二晏", ("晏殊", "晏几道"), "宋", "父子词人，一个圆融含蓄，一个痴绝到底。"),
    ("周柳", ("周邦彦", "柳永"), "宋", "慢词的两座工坊，一个精工如织，一个铺叙如诉。"),
    ("姜张", ("姜夔", "张炎"), "宋", "清空骚雅的一脉，格律精严，余味在字外。"),
    ("苏门四学士", ("黄庭坚", "秦观", "晁补之", "张耒"), "宋", "同一座师门，四种笔性。"),
    ("中兴四大家", ("陆游", "杨万里", "范成大", "尤袤"), "宋", "南宋诗坛的四根梁柱，各有各的硬。"),
    ("唐宋八大家", ("韩愈", "柳宗元", "欧阳修", "苏洵", "苏轼", "苏辙", "王安石", "曾巩"), "唐宋", "八个人，撑起了古文八百年。"),
    ("济南二安", ("李清照", "辛弃疾"), "宋", "同是济南人，一个号易安，一个字幼安；一婉约，一豪放。"),
]

_PAIR_MAP = {p[0]: p for p in PAIRS}


def pair_of(author):
    """这位诗人被后人归进了哪些并称。"""
    n = norm(author)
    if not n:
        return []
    out = []
    for name, members, era, _note in PAIRS:
        if any(norm(m) == n for m in members):
            out.append({
                "name": name,
                "era": era,
                "with": [m for m in members if norm(m) != n],
            })
    return out


def pair_page(name):
    p = _PAIR_MAP.get((name or "").strip())
    if not p:
        return {"error": "no_pair"}
    name, members, era, note = p
    conn = connect()
    try:
        out = []
        for m in members:
            variants = _variants(m)
            marks = ",".join("?" * len(variants))
            rows = conn.execute(
                "SELECT id,title,author,dynasty,genre,excerpt,featured,content FROM poems "
                "WHERE author IN (%s) ORDER BY featured DESC, length(content) ASC, id" % marks,
                variants,
            ).fetchall()
            seen, uniq = set(), []
            for r in rows:
                k = norm(sc(r["content"]))[:12]
                if k and k in seen:
                    continue
                seen.add(k)
                uniq.append(r)
            bio, _src = author_bio_of(m)
            out.append({
                "name": m,
                "dynasty": sc(uniq[0]["dynasty"]) if uniq else "",
                "total": len(uniq),
                "bio": bio or "",
                "items": [row_to_item(r) for r in uniq[:5]],
            })
        return {"name": name, "era": era, "note": note, "members": out}
    finally:
        conn.close()


# ── 诗与时代：一条时间轴 ─────────────────────────────
# (分期, 年代, 一句气象, 代表诗人)
ERAS = [
    ("初唐", "618—712", "四杰破齐梁，声律始成。",
     ("王勃", "杨炯", "卢照邻", "骆宾王", "陈子昂", "沈佺期", "宋之问",
      "张若虚", "刘希夷", "杜审言", "王绩", "上官仪", "李峤", "苏味道", "崔融", "王梵志")),
    ("盛唐", "713—765", "气象万千，李杜并峙。",
     ("李白", "杜甫", "王维", "孟浩然", "王昌龄", "高适", "岑参", "贺知章",
      "张九龄", "王之涣", "李颀", "崔颢", "储光羲", "常建", "祖咏", "王翰")),
    ("中唐", "766—835", "元和体变，诗到元和体变新。",
     ("白居易", "元稹", "韩愈", "柳宗元", "刘禹锡", "孟郊", "贾岛", "李贺",
      "张籍", "王建", "元结", "韦应物", "刘长卿", "钱起", "司空曙", "李益",
      "卢纶", "韩翃", "戴叔伦", "戎昱", "皎然")),
    ("晚唐", "836—907", "夕阳无限好，只是近黄昏。",
     ("李商隐", "杜牧", "温庭筠", "韦庄", "韩偓", "皮日休", "陆龟蒙", "罗隐",
      "司空图", "郑谷", "杜荀鹤", "许浑", "赵嘏", "李频", "曹邺", "于濆",
      "鱼玄机", "薛涛")),
    ("北宋", "960—1127", "以文为诗，理趣渐生。",
     ("苏轼", "欧阳修", "王安石", "黄庭坚", "秦观", "周邦彦", "晏殊", "晏几道",
      "柳永", "张先", "宋祁", "梅尧臣", "苏舜钦", "曾巩", "苏辙", "苏洵",
      "范仲淹", "司马光", "贺铸", "毛滂", "张耒", "晁补之", "陈师道", "李之仪")),
    ("南宋", "1127—1279", "山河半壁，词多慷慨。",
     ("陆游", "辛弃疾", "杨万里", "范成大", "尤袤", "姜夔", "吴文英", "周密",
      "张炎", "王沂孙", "史达祖", "高观国", "刘克庄", "刘过", "陈亮", "文天祥",
      "岳飞", "李清照", "朱淑真", "叶绍翁", "戴复古", "严羽", "汪元量", "蒋捷",
      "张孝祥", "张元干")),
    ("元", "1271—1368", "曲代诗兴，市井声口。",
     ("张养浩", "乔吉", "张可久", "贯云石", "徐再思", "高明", "杨维桢",
      "萨都剌", "虞集", "刘因", "仇远")),
    ("清", "1644—1911", "词学中兴，情致转深。",
     ("纳兰性德", "顾炎武", "王士祯", "朱彝尊", "陈维崧", "袁枚", "龚自珍",
      "黄景仁", "厉鹗", "赵翼", "张惠言", "项鸿祚", "王国维")),
]

_ERA_NAMES = {e[0]: e for e in ERAS}
_ERA_CACHE = os.path.join(DATA_DIR, "eras.json")

_ERAS = None
_ERA_LOCK = threading.Lock()

# 几组常见的诗用异体字，去重时先归到一边（如「噫吁嚱」与「噫吁戏」）
_VAR_FOLD = str.maketrans({"嚱": "戏", "戲": "戏", "於": "于", "閒": "闲",
                           "裏": "里", "儘": "尽", "牠": "它"})


def _ex_key(ex):
    return re.sub(r"[^\u4e00-\u9fff]", "", sc(ex)).translate(_VAR_FOLD)[:20]


def _build_era_index():
    name2era = {}
    for era, _y, _n, poets in ERAS:
        for nm in poets:
            name2era[norm(nm)] = era
    conn = connect()
    try:
        rows = conn.execute(
            "SELECT id,author,excerpt,featured FROM poems "
            "WHERE excerpt IS NOT NULL AND excerpt != ''"
        ).fetchall()
    finally:
        conn.close()
    buckets = {e[0]: [] for e in ERAS}
    for r in rows:
        a = norm(sc(r["author"] or ""))
        era = name2era.get(a)
        if not era:
            continue
        ex = r["excerpt"] or ""
        buckets[era].append((-(r["featured"] or 0), -len(ex), r["id"], _ex_key(ex)))
    out = {}
    for era, arr in buckets.items():
        arr.sort()
        seen, picked = set(), []
        for it in arr:
            if it[3] in seen:
                continue
            seen.add(it[3])
            picked.append(it[2])
            if len(picked) >= 120:
                break
        out[era] = picked
    return out


def era_index(block=True):
    global _ERAS
    with _ERA_LOCK:
        if _ERAS is not None:
            return _ERAS
        if os.path.exists(_ERA_CACHE):
            try:
                with open(_ERA_CACHE, "r", encoding="utf-8") as f:
                    _ERAS = json.load(f)
                return _ERAS
            except Exception:
                pass
        if not block:
            return None
        t0 = time.time()
        _ERAS = _build_era_index()
        try:
            with open(_ERA_CACHE, "w", encoding="utf-8") as f:
                json.dump(_ERAS, f, ensure_ascii=False)
        except Exception:
            pass
        sys.stderr.write("[eras] %.2fs\n" % (time.time() - t0))
        return _ERAS


def era_list():
    idx = era_index(block=True) or {}
    out = []
    for era, years, note, poets in ERAS:
        ids = idx.get(era) or []
        out.append({
            "name": era, "years": years, "note": note,
            "poets": len(poets), "n": len(ids), "top": list(poets)[:4],
        })
    return {"items": out}


def era_page(name):
    m = _ERA_NAMES.get((name or "").strip())
    if not m:
        return {"error": "no_era"}
    era, years, note, poets = m
    ids = (era_index(block=True) or {}).get(era) or []
    head = ids[:96]
    conn = connect()
    try:
        if not head:
            return {"name": era, "years": years, "note": note,
                    "poets": [], "items": [], "total": 0, "roster": len(poets)}
        marks = ",".join("?" * len(head))
        rows = conn.execute(
            "SELECT id,title,author,dynasty,genre,excerpt FROM poems WHERE id IN (%s)" % marks,
            head,
        ).fetchall()
        byid = {r["id"]: r for r in rows}
        items, tally = [], {}
        for pid in head:
            r = byid.get(pid)
            if not r:
                continue
            a = sc(r["author"] or "")
            tally[a] = tally.get(a, 0) + 1
            items.append({
                "id": r["id"],
                "line": sc(r["excerpt"] or ""),
                "author": a,
                "title": short_title(sc(r["title"] or "")),
                "dynasty": sc(r["dynasty"] or ""),
                "genre": sc(r["genre"] or ""),
            })
        chips = sorted(tally.items(), key=lambda kv: (-kv[1], kv[0]))
        return {
            "name": era, "years": years, "note": note,
            "poets": [{"name": k, "n": v} for k, v in chips],
            "items": items, "total": len(ids), "roster": len(poets),
        }
    finally:
        conn.close()


def era_of(author):
    """这位诗人落在哪个时代。"""
    a = norm(sc(author or ""))
    if not a:
        return ""
    for era, _y, _n, poets in ERAS:
        if any(norm(p) == a for p in poets):
            return era
    return ""


# ── 诗人的一生：几行年表 ─────────────────────────────
# 只给最常被翻到的十几位立传，宁少不硬凑。
LIVES = {
    "李白": [
        (701, "生于西域碎叶，五岁随父迁蜀。"),
        (725, "仗剑去国，辞亲远游，出三峡。"),
        (742, "奉诏入京，供奉翰林，贺知章呼为谪仙。"),
        (744, "赐金放还；洛阳遇杜甫，同游梁宋。"),
        (755, "安史之乱起，避地剡中。"),
        (757, "入永王李璘幕，兵败下狱，长流夜郎。"),
        (759, "行至白帝城遇赦，放舟东下。"),
        (762, "卒于当涂，年六十二。"),
    ],
    "杜甫": [
        (712, "生于河南巩县，杜审言之孙。"),
        (735, "游齐赵，登泰山，作《望岳》。"),
        (746, "入长安求仕，困居十年。"),
        (755, "授河西尉，不就；安史之乱起。"),
        (757, "自贼中脱身，授左拾遗。"),
        (759, "弃官西行，入蜀，筑成都草堂。"),
        (765, "离蜀东下，漂泊夔州、湖湘。"),
        (770, "卒于湘江舟中，年五十九。"),
    ],
    "王维": [
        (701, "生于蒲州，太原王氏。"),
        (721, "进士及第，为大乐丞。"),
        (737, "以监察御史出使河西，作《使至塞上》。"),
        (756, "安禄山陷长安，被迫受伪职。"),
        (758, "责授太子中允，后迁尚书右丞。"),
        (761, "卒于辋川别业，年六十一。"),
    ],
    "白居易": [
        (772, "生于河南新郑。"),
        (800, "进士及第，年二十九。"),
        (815, "贬江州司马，作《琵琶行》。"),
        (822, "出为杭州刺史，筑白堤。"),
        (825, "改苏州刺史。"),
        (829, "以太子宾客分司东都，定居洛阳。"),
        (846, "卒于洛阳，年七十五。"),
    ],
    "刘禹锡": [
        (772, "生于嘉兴，自称中山靖王之后。"),
        (793, "进士及第，登博学宏辞科。"),
        (805, "参与永贞革新，贬朗州司马。"),
        (815, "召还京师，再贬连州刺史。"),
        (824, "转夔州刺史，采巴渝民歌。"),
        (828, "回朝，玄都观桃花诗讥权贵。"),
        (842, "卒于洛阳，年七十一。"),
    ],
    "李商隐": [
        (813, "生于荥阳，字义山。"),
        (829, "入天平军节度使令狐楚幕，学骈文。"),
        (837, "进士及第。"),
        (838, "入泾原节度使王茂元幕，娶其女，遂陷牛李党争。"),
        (851, "妻王氏卒，此后诗多悼亡。"),
        (858, "卒于郑州，年四十六。"),
    ],
    "杜牧": [
        (803, "生于京兆万年，杜佑之孙。"),
        (828, "进士及第，又中贤良方正。"),
        (833, "在淮南节度使牛僧孺幕，居扬州。"),
        (839, "入朝为监察御史。"),
        (842, "出为黄州刺史。"),
        (852, "卒于长安，年五十。"),
    ],
    "苏轼": [
        (1037, "生于眉山，父苏洵，弟苏辙。"),
        (1057, "进士及第，欧阳修惊其文。"),
        (1079, "乌台诗案，贬黄州团练副使，作前后《赤壁赋》。"),
        (1085, "回朝，迁翰林学士。"),
        (1094, "贬惠州。"),
        (1097, "再贬儋州。"),
        (1100, "遇赦北归。"),
        (1101, "卒于常州，年六十六。"),
    ],
    "欧阳修": [
        (1007, "生于绵州，四岁丧父，母画荻教字。"),
        (1030, "进士及第。"),
        (1045, "庆历新政败，贬滁州，作《醉翁亭记》。"),
        (1054, "回朝，奉诏修《新唐书》。"),
        (1060, "知贡举，取苏轼、苏辙、曾巩。"),
        (1071, "以太子少师致仕，归颍州。"),
        (1072, "卒，年六十六。"),
    ],
    "王安石": [
        (1021, "生于临川。"),
        (1042, "进士及第，签书淮南判官。"),
        (1058, "上《上仁宗皇帝言事书》，倡变法。"),
        (1069, "拜参知政事，次年拜相，行新法。"),
        (1074, "罢相，知江宁府。"),
        (1076, "再罢，退居钟山。"),
        (1086, "卒，年六十六。"),
    ],
    "黄庭坚": [
        (1045, "生于洪州分宁，字鲁直。"),
        (1067, "进士及第。"),
        (1080, "知太和县，诗风渐成。"),
        (1094, "以修《神宗实录》不实，贬涪州别驾。"),
        (1102, "再贬宜州。"),
        (1105, "卒于宜州贬所，年六十一。"),
    ],
    "陆游": [
        (1125, "生于淮河舟中，是年金兵南侵。"),
        (1153, "锁厅试第一，秦桧孙埙居其次，遂遭抑。"),
        (1172, "入四川宣抚使王炎幕，南郑从军八月。"),
        (1178, "提举福建常平茶盐公事。"),
        (1189, "罢官，归山阴，闲居二十年。"),
        (1206, "开禧北伐，出山修史。"),
        (1210, "卒，年八十五，临终作《示儿》。"),
    ],
    "辛弃疾": [
        (1140, "生于济南，时已沦于金。"),
        (1161, "聚众二千起义，率五十骑缚张安国南归。"),
        (1170, "上《美芹十论》，陈复国方略。"),
        (1181, "遭劾罢官，闲居上饶带湖。"),
        (1203, "起知绍兴府兼浙东安抚使。"),
        (1207, "卒，年六十八。"),
    ],
    "李清照": [
        (1084, "生于济南章丘，父李格非，母王氏善文。"),
        (1101, "嫁赵明诚，夫妇共事金石。"),
        (1127, "靖康之变，仓皇南渡。"),
        (1129, "赵明诚卒于建康。"),
        (1132, "定居临安，晚景孤寂。"),
        (1155, "前后卒，年七十余。"),
    ],
    "纳兰性德": [
        (1655, "生于北京，满洲正黄旗，明珠长子。"),
        (1676, "进士，授三等侍卫，出入禁闼。"),
        (1677, "妻卢氏卒，悼亡之作自此始。"),
        (1682, "随康熙东巡，出山海关。"),
        (1685, "卒，年三十一。"),
    ],
}

LIVES.update({
    "孟浩然": [
        (689, "生于襄阳，家世业儒，早岁隐居鹿门山。"),
        (728, "游长安，应进士试不第。"),
        (730, "漫游吴越，泛舟镜湖、耶溪。"),
        (735, "赴荆州，入张九龄幕。"),
        (737, "归襄阳，仍隐鹿门。"),
        (740, "病卒，年五十二。"),
    ],
    "王昌龄": [
        (698, "生于京兆长安，家贫。"),
        (727, "进士及第，授秘书省校书郎。"),
        (734, "登博学宏辞科，迁汜水尉。"),
        (738, "贬岭南。"),
        (748, "贬龙标尉，李白寄诗「我寄愁心与明月」。"),
        (755, "安史之乱起，还乡。"),
        (757, "为亳州刺史闾丘晓所杀。"),
    ],
    "岑参": [
        (715, "生于河南仙州，曾祖岑文本为太宗朝宰相。"),
        (744, "进士及第，授右内率府兵曹参军。"),
        (749, "赴安西，入高仙芝幕。"),
        (754, "再度出塞，入封常清幕，诗境由此大开。"),
        (757, "回朝，任右补阙。"),
        (765, "出为嘉州刺史，世称「岑嘉州」。"),
        (770, "卒于成都。"),
    ],
    "高适": [
        (704, "生于渤海蓨县。"),
        (731, "赴长安求仕不遇，北游燕赵。"),
        (749, "举有道科，授封丘尉。"),
        (756, "辅佐哥舒翰守潼关，兵败。"),
        (757, "讨永王李璘，迁淮南节度使。"),
        (764, "任剑南节度使，封渤海县侯——唐代诗人以功名显者，唯适一人。"),
        (765, "卒，年六十二。"),
    ],
    "陈子昂": [
        (661, "生于梓州射洪，富家子，少任侠。"),
        (684, "进士及第，上书论政，武则天奇其才。"),
        (686, "随乔知之北征，出居延海。"),
        (696, "随武攸宜征契丹，献策不用，登幽州台作歌。"),
        (698, "解职归乡。"),
        (702, "为县令段简所害，年四十二。"),
    ],
    "张九龄": [
        (678, "生于韶州曲江，岭南第一家。"),
        (702, "进士及第。"),
        (733, "拜中书令，为开元最后一位贤相。"),
        (736, "为李林甫所排，罢相。"),
        (740, "卒于韶州，年六十三。"),
    ],
    "韦应物": [
        (737, "生于京兆，少年为玄宗三卫郎，任侠使气。"),
        (755, "安史之乱起，流落失职，始折节读书。"),
        (763, "起为洛阳丞。"),
        (783, "出为滁州刺史。"),
        (788, "任苏州刺史，世称「韦苏州」。"),
        (792, "卒。"),
    ],
    "柳宗元": [
        (773, "生于长安，河东柳氏。"),
        (793, "进士及第。"),
        (805, "参与永贞革新，贬永州司马，一住十年。"),
        (815, "迁柳州刺史。"),
        (819, "卒于柳州，年四十七，柳州人立庙祀之。"),
    ],
    "孟郊": [
        (751, "生于湖州武康，少孤。"),
        (791, "进士及第，年四十一，有「春风得意马蹄疾」。"),
        (796, "任溧阳尉，迎母就养，作《游子吟》。"),
        (800, "辞官，游历江湖。"),
        (814, "卒，年六十四。"),
    ],
    "贾岛": [
        (779, "生于范阳，早年为僧，法名无本。"),
        (810, "还俗，应进士试，屡不第。"),
        (837, "贬长江主簿，世称「贾长江」。"),
        (841, "迁普州司仓参军。"),
        (843, "卒于普州。"),
    ],
    "李贺": [
        (790, "生于福昌，唐宗室远支，家道已落。"),
        (807, "应进士试，因父名「晋肃」犯讳被阻，韩愈作《讳辩》亦无用。"),
        (810, "任奉礼郎，掌朝会祭祀位次。"),
        (813, "辞官归昌谷。"),
        (816, "卒，年二十七。"),
    ],
    "元稹": [
        (779, "生于洛阳，北魏宗室后裔。"),
        (803, "进士及第。"),
        (806, "授左拾遗，屡上书言事。"),
        (810, "贬江陵士曹参军。"),
        (819, "回朝，迁中书舍人。"),
        (823, "拜同中书门下平章事。"),
        (831, "卒于武昌，年五十三。"),
    ],
    "元好问": [
        (1190, "生于忻州秀容，北魏拓跋氏后裔。"),
        (1221, "金宣宗兴定五年进士及第。"),
        (1233, "汴京陷落，被羁管聊城。"),
        (1257, "卒于获鹿，年六十八。"),
    ],
    "温庭筠": [
        (812, "生于太原，唐初宰相温彦博之后。"),
        (840, "应进士试，屡不第，出入歌楼酒肆。"),
        (848, "任隋县尉。"),
        (858, "贬方城尉。"),
        (866, "卒，词名满天下而终身不遇。"),
    ],
    "韦庄": [
        (836, "生于京兆杜陵。"),
        (880, "黄巢入长安，困于兵中，后作《秦妇吟》。"),
        (894, "进士及第，年五十九。"),
        (901, "入蜀，为王建掌书记。"),
        (907, "前蜀建国，任宰相。"),
        (910, "卒于成都。"),
    ],
    "晏殊": [
        (991, "生于抚州临川，五岁能诗，十四岁以神童荐。"),
        (1005, "赐同进士出身。"),
        (1027, "罢知宣州。"),
        (1042, "任枢密使。"),
        (1043, "拜相。"),
        (1055, "卒，年六十五。"),
    ],
    "柳永": [
        (984, "生于崇安，官宦子弟，少有名。"),
        (1009, "赴京应试，屡不第，流连汴京歌楼。"),
        (1034, "进士及第，年五十余。"),
        (1040, "任余杭令。"),
        (1053, "卒，身后无钱下葬，相传由歌妓集资。"),
    ],
    "秦观": [
        (1049, "生于高邮，少豪隽。"),
        (1085, "进士及第。"),
        (1094, "贬处州。"),
        (1096, "再贬郴州，作《踏莎行·郴州旅舍》。"),
        (1097, "贬雷州。"),
        (1100, "放还，卒于藤州。"),
    ],
    "周邦彦": [
        (1056, "生于钱塘，少疏隽。"),
        (1084, "献《汴都赋》，擢为太学正。"),
        (1097, "出知溧水县。"),
        (1114, "提举大晟府，主持朝廷音乐。"),
        (1121, "卒。"),
    ],
    "范仲淹": [
        (989, "生于徐州，二岁丧父，母改嫁。"),
        (1015, "进士及第。"),
        (1040, "任陕西经略安抚副使，御西夏，军中称「小范老子」。"),
        (1043, "参知政事，行庆历新政。"),
        (1046, "贬邓州，作《岳阳楼记》。"),
        (1052, "卒，年六十四。"),
    ],
    "岳飞": [
        (1103, "生于相州汤阴。"),
        (1122, "应募从军。"),
        (1134, "收复襄阳六郡。"),
        (1140, "郾城大捷，进军朱仙镇，直逼汴京。"),
        (1141, "一日十二金牌召还，下狱。"),
        (1142, "死于大理寺狱，年三十九。"),
    ],
    "文天祥": [
        (1236, "生于吉州庐陵。"),
        (1256, "进士第一，状元及第。"),
        (1275, "元兵东下，散家财起兵勤王。"),
        (1278, "兵败被俘。"),
        (1279, "过零丁洋，作「人生自古谁无死」。"),
        (1283, "就义于大都，年四十七。"),
    ],
    "姜夔": [
        (1155, "生于饶州鄱阳，幼随父宦居汉阳。"),
        (1176, "过扬州，作《扬州慢》。"),
        (1191, "客居合肥，与琵琶女相往还。"),
        (1197, "上书论雅乐，进《大乐议》。"),
        (1221, "卒于杭州，终身布衣。"),
    ],
    "张养浩": [
        (1270, "生于济南。"),
        (1301, "授东平学正。"),
        (1315, "任礼部尚书。"),
        (1321, "辞官归济南，筑云庄，闲居八年。"),
        (1329, "关中大旱，赴任陕西行台中丞，赈饥劳瘁，卒于任上。"),
    ],
    "杨万里": [
        (1127, "生于吉州吉水。"),
        (1154, "进士及第。"),
        (1179, "知常州。"),
        (1188, "任秘书少监。"),
        (1192, "辞官归里，闲居十五年，号诚斋。"),
        (1206, "卒，年八十。"),
    ],
    "范成大": [
        (1126, "生于平江吴县。"),
        (1157, "进士及第。"),
        (1170, "出使金国，全节而归，作《揽辔录》。"),
        (1175, "知成都府，蜀中称「范公」。"),
        (1182, "任参知政事。"),
        (1193, "卒，年六十八。"),
    ],
})

_LIFE_MAP = {norm(k): v for k, v in LIVES.items()}

# 从《全宋诗》作者小传等资料预计算出的生卒年；只收姓名后紧跟括号的明确区间，
# 不收叙述性年份。人工 LIVES 优先，缺失时再用这张表。
_AUTHOR_YEARS = _load_json("author_years.json", {})
_AUTHOR_YEARS_MAP = {
    norm(k): v for k, v in _AUTHOR_YEARS.items()
    if isinstance(v, list) and len(v) >= 2 and all(isinstance(x, str) for x in v[:2])
}


def life_of(author):
    key = norm(sc(author or ""))
    years = _LIFE_MAP.get(key)
    if years:
        return years
    years = _AUTHOR_YEARS_MAP.get(key)
    if years:
        # 预计算表只有起止年；补成和手工年表相同的 [年份, 说明] 结构，
        # 诗人页的「一生」时间轴也能直接渲染。
        return [[years[0], "生"], [years[1], "卒"]]
    return []


# ── 词牌索引 ─────────────────────────────────────────
CIPAI = set("""
十六字令 忆江南 忆王孙 调笑令 如梦令 乌夜啼 相见欢 长相思 生查子 点绛唇
浣溪沙 菩萨蛮 卜算子 采桑子 减字木兰花 诉衷情 清平乐 谒金门 好事近 忆秦娥
更漏子 阮郎归 画堂春 眼儿媚 西江月 醉花阴 浪淘沙 鹧鸪天 南乡子 临江仙
鹊桥仙 虞美人 玉楼春 踏莎行 蝶恋花 一剪梅 渔家傲 苏幕遮 青玉案 天仙子
江城子 满江红 水调歌头 满庭芳 念奴娇 桂枝香 水龙吟 雨霖铃 永遇乐 望海潮
沁园春 贺新郎 摸鱼儿 兰陵王 瑞鹤仙 八声甘州 扬州慢 疏影 暗香 齐天乐
木兰花慢 高阳台 琐窗寒 解语花 风流子 眉妩 长亭怨慢 淡黄柳 翠楼吟 湘月
凄凉犯 惜红衣 琵琶仙 玲珑四犯 侧犯 蓦山溪 洞仙歌 玉漏迟 扫花游 南浦
解连环 拜星月慢 尉迟杯 西河 夜飞鹊 花犯 过秦楼 大酺 瑞龙吟 应天长
渡江云 忆旧游 绛都春 宴清都 千秋岁 粉蝶儿 一丛花 河满子 行香子 惜分飞
木兰花 木兰花令 偷声木兰花 添声杨柳枝 竹枝 杨柳枝 渔歌子 潇湘神 忆汉月 花非花
南歌子 荷叶杯 望江南 回波乐 三台 抛球乐 醉公子 清平调 喜迁莺 金错刀
少年游 六么令 昭君怨 醉太平 撼庭秋 庆清朝 庆春泽 双双燕 绮罗香 一萼红
卖花声 醉蓬莱 烛影摇红 倦寻芳 月华清 思越人 天门谣 迷仙引 并蒂芙蓉 凤凰台上忆吹箫
江南春 春光好 长相思令 玉蝴蝶 玉簟凉 玉楼宴 龙山会 且坐令 生了子 氐州第一
""".split())

CIPAI_SEP = ("·", "・", "‧", "•", "　", " ")


def extract_cipai(title):
    """从词题里取出词牌名；认不出返回空串。"""
    t = sc((title or "").strip())
    if not t:
        return ""
    for sep in CIPAI_SEP:
        if sep in t:
            head = t.split(sep)[0].strip()
            if head in CIPAI:
                return head
    if t in CIPAI:
        return t
    for L in (9, 8, 7, 6, 5, 4, 3, 2):
        if t[:L] in CIPAI:
            return t[:L]
    return ""


_CIPAI = None


def cipai_index():
    """{"counts": [(词牌, 数量)...], "map": {词牌: [id...]}}"""
    global _CIPAI
    if _CIPAI is not None:
        return _CIPAI
    conn = connect()
    try:
        rows = conn.execute(
            "SELECT id, title, author, featured, substr(content,1,30) AS head FROM poems "
            "WHERE genre IN ('宋词','清词') ORDER BY featured DESC, id"
        ).fetchall()
    finally:
        conn.close()
    m = {}
    seen = {}
    alln = 0
    for r in rows:
        alln += 1
        # 词牌表是简体，标题里有一半是繁体（蝶戀花 / 滿江紅），先归一
        cp = extract_cipai(sc(r["title"]))
        if not cp:
            continue
        # 同一作者写同一个词牌，开头 30 字一样就是同一首（库里有重复入库的版本）
        key = (cp, r["author"], (r["head"] or "").strip())
        bucket = seen.setdefault(cp, set())
        if key[2] and key in bucket:
            continue
        bucket.add(key)
        m.setdefault(cp, []).append(r["id"])
    counts = sorted([(k, len(v)) for k, v in m.items()], key=lambda x: -x[1])
    _CIPAI = {"counts": counts, "map": m, "all": alln}
    return _CIPAI


def cipai_list():
    idx = cipai_index()
    total = sum(n for _k, n in idx["counts"])
    return {
        "total": total,
        "all_total": idx.get("all", total),
        "items": [{"name": k, "n": n} for k, n in idx["counts"]],
    }


def cipai_lines(name, page=1, size=36):
    idx = cipai_index()
    ids = idx["map"].get(name) or []
    total = len(ids)
    page_ids = ids[(page - 1) * size: page * size]
    if not page_ids:
        return {"name": name, "total": total, "page": page, "size": size, "items": []}
    conn = connect()
    try:
        ph = ",".join("?" * len(page_ids))
        rows = {r["id"]: r for r in conn.execute(
            "SELECT id,title,author,dynasty,genre,excerpt,featured,content FROM poems WHERE id IN (%s)" % ph,
            page_ids,
        )}
        items = [row_to_item(rows[i]) for i in page_ids if i in rows]
    finally:
        conn.close()
    return {"name": name, "total": total, "page": page, "size": size, "items": items}


# ── 诗的地图 ───────────────────────────────────────────
# 二十处诗人反复写到的坐标，关键词只收「看到就能定坐标」的实地名，
# 不放「江」「山」这类泛指，否则整库都会落进来。
PLACES = [
    ("长安", ["长安", "渭城", "灞桥", "曲江", "终南", "咸阳", "京兆", "骊山"]),
    ("洛阳", ["洛阳", "洛水", "金谷", "北邙", "嵩山", "龙门"]),
    ("汴京", ["汴京", "开封", "汴河", "大梁", "夷门"]),
    ("太原", ["太原", "晋阳", "并州", "汾水"]),
    ("幽燕", ["幽燕", "蓟北", "幽州", "燕山", "渔阳", "易水", "黄金台"]),
    ("齐鲁", ["齐鲁", "泰山", "济南", "历下", "琅琊", "岱宗"]),
    ("塞外", ["塞上", "塞下", "出塞", "玉门", "阳关", "楼兰", "燕然", "阴山", "轮台", "瀚海", "敕勒"]),
    ("凉州", ["凉州", "武威", "河西", "陇西", "祁连"]),
    ("巴蜀", ["巴蜀", "蜀道", "峨眉", "剑门", "锦城", "成都", "嘉陵", "锦江", "渝州"]),
    ("三峡", ["三峡", "瞿塘", "巫峡", "白帝", "夔州", "西陵", "巴东"]),
    ("江州", ["江州", "浔阳", "九江", "庐山", "香炉", "琵琶亭", "彭蠡"]),
    ("襄阳", ["襄阳", "岘山", "鹿门", "汉水"]),
    ("潇湘", ["潇湘", "湘江", "洞庭", "衡阳", "岳阳", "岳麓", "九疑", "汨罗"]),
    ("桃源", ["桃源", "武陵", "桃花源"]),
    ("淮南", ["淮南", "寿阳", "八公", "淝水", "淮上"]),
    ("金陵", ["金陵", "建康", "石头城", "秦淮", "钟山", "乌衣巷"]),
    ("江南", ["江南", "姑苏", "扬州", "钱塘", "西湖", "苏州", "杭州", "虎丘", "会稽", "山阴", "兰亭", "剡溪"]),
    ("岭南", ["岭南", "广州", "番禺", "罗浮", "潮州"]),
    ("桂林", ["桂林", "桂州", "漓江", "象郡"]),
]
PLACE_DB = os.path.join(ROOT, "data", "place.db")
_PLACE = None


def _place_build():
    """扫一遍全库，把每处地方的诗歌 id 落到 place.db，之后启动直接读。"""
    # 正文大半是繁体，关键词得准备简繁两副面孔，否则「长安」只剩零头
    kws = []
    for name, words in PLACES:
        forms = []
        for w in words:
            forms.append(w)
            t = tc(w)
            if t != w:
                forms.append(t)
        kws.append((name, forms))
    buckets = {name: [] for name, _ in PLACES}
    conn = connect()
    try:
        for r in conn.execute("SELECT id, title, content, featured FROM poems"):
            text = (r["title"] or "") + "\n" + (r["content"] or "")
            for name, forms in kws:
                for kw in forms:
                    if kw in text:
                        buckets[name].append((r["featured"] or 0, r["id"]))
                        break
    finally:
        conn.close()
    try:
        w = sqlite3.connect(PLACE_DB)
        try:
            w.execute("DROP TABLE IF EXISTS place_poems")
            w.execute("CREATE TABLE place_poems(name TEXT, pid INTEGER)")
            for name, rows in buckets.items():
                rows.sort(key=lambda x: (-x[0], x[1]))
                w.executemany("INSERT INTO place_poems VALUES (?,?)", [(name, i) for _, i in rows])
            w.execute("CREATE INDEX idx_place ON place_poems(name)")
            w.commit()
        finally:
            w.close()
    except Exception:
        pass
    return {name: [i for _, i in rows] for name, rows in buckets.items()}


def place_index(block=True):
    global _PLACE
    if _PLACE is not None:
        return _PLACE
    if not block:
        return None
    fresh = os.path.exists(PLACE_DB) and os.path.getmtime(PLACE_DB) >= os.path.getmtime(DB)
    if fresh:
        try:
            m = {}
            c = sqlite3.connect(PLACE_DB)
            try:
                for name, pid in c.execute("SELECT name, pid FROM place_poems ORDER BY rowid"):
                    m.setdefault(name, []).append(pid)
            finally:
                c.close()
            if m:
                _PLACE = m
                return m
        except Exception:
            pass
    _PLACE = _place_build()
    return _PLACE


def place_list():
    # 直接运行 server.py（open-app.ps1）不会经过 app.warm()，这里兜底读/建索引，
    # 否则 _PLACE 永远是 None，页面会一直显示「地图还在晕染」。
    idx = place_index(block=True)
    if idx is None:
        return {"pending": True, "items": [], "total": 0}
    lines = place_sips(idx)
    dyn = place_dyn(idx)
    items = [
        {
            "name": n,
            "n": len(idx.get(n) or []),
            "line": lines.get(n, ""),
            "voices": VOICES.get(n, []),
            "dyn": dyn.get(n, {}),
        }
        for n, _ in PLACES
    ]
    return {"items": items, "total": sum(x["n"] for x in items)}


# 地图上悬停时浮出的那一句：每处挑一句真写这里的，人工定，不靠关键词瞎猜
SIPS = {
    "长安": "长安一片月，万户捣衣声",
    "洛阳": "洛阳亲友如相问，一片冰心在玉壶",
    "汴京": "今宵酒醒何处，杨柳岸晓风残月",
    "太原": "客舍并州已十霜，归心日夜忆咸阳",
    "幽燕": "前不见古人，后不见来者",
    "齐鲁": "岱宗夫如何，齐鲁青未了",
    "塞外": "秦时明月汉时关，万里长征人未还",
    "凉州": "葡萄美酒夜光杯，欲饮琵琶马上催",
    "巴蜀": "蜀道之难，难于上青天",
    "三峡": "两岸猿声啼不住，轻舟已过万重山",
    "江州": "浔阳江头夜送客，枫叶荻花秋瑟瑟",
    "襄阳": "襄阳好风日，留醉与山翁",
    "潇湘": "气蒸云梦泽，波撼岳阳城",
    "桃源": "渔舟逐水爱山春，两岸桃花夹去津",
    "淮南": "淮南一叶下，自觉洞庭波",
    "金陵": "朱雀桥边野草花，乌衣巷口夕阳斜",
    "江南": "日出江花红胜火，春来江水绿如蓝",
    "岭南": "日啖荔枝三百颗，不辞长作岭南人",
    "桂林": "桂林山水甲天下，玉碧罗青意可参",
}


def place_sips(idx):
    return SIPS


# 谁在哪几处写过：全量倒排算一次，存成 json，之后查字典
_AUTH_PLACES = None


def _author_places_all():
    global _AUTH_PLACES
    if _AUTH_PLACES is not None:
        return _AUTH_PLACES
    cache = os.path.join(DATA_DIR, "author_places.json")
    if os.path.exists(cache):
        try:
            with open(cache, "r", encoding="utf-8") as f:
                _AUTH_PLACES = json.load(f)
                return _AUTH_PLACES
        except Exception:
            pass
    idx = place_index() or {}
    m = {}
    conn = connect()
    try:
        for name, ids in idx.items():
            for i in range(0, len(ids), 500):
                chunk = ids[i : i + 500]
                q = (
                    "SELECT author, COUNT(*) AS n FROM poems WHERE id IN (%s) GROUP BY author"
                    % ",".join("?" * len(chunk))
                )
                try:
                    rows = conn.execute(q, chunk).fetchall()
                except Exception:
                    rows = []
                for r in rows:
                    a = (r["author"] or "").strip()
                    if not a:
                        continue
                    d = m.setdefault(a, {})
                    d[name] = d.get(name, 0) + int(r["n"])
    finally:
        conn.close()
    _AUTH_PLACES = m
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        with open(cache, "w", encoding="utf-8") as f:
            json.dump(m, f, ensure_ascii=False)
    except Exception:
        pass
    return m


# 每处的唐 / 宋各占多少，算一次存下来，之后直接读
def place_dyn(idx):
    cache = os.path.join(DATA_DIR, "place_dyn.json")
    if os.path.exists(cache):
        try:
            with open(cache, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    out = {}
    conn = connect()
    try:
        for name, ids in idx.items():
            c = {"唐": 0, "宋": 0}
            for i in range(0, len(ids), 400):
                chunk = ids[i : i + 400]
                q = (
                    "SELECT dynasty, COUNT(*) AS n FROM poems WHERE id IN (%s) GROUP BY dynasty"
                    % ",".join("?" * len(chunk))
                )
                try:
                    rows = conn.execute(q, chunk).fetchall()
                except Exception:
                    rows = []
                for r in rows:
                    d = (r["dynasty"] or "").strip()
                    if "唐" in d:
                        c["唐"] += r["n"]
                    elif "宋" in d:
                        c["宋"] += r["n"]
            out[name] = c
    finally:
        conn.close()
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        with open(cache, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False)
    except Exception:
        pass
    return out


# 每处写得最多的几个人，仍然是人工定，只取真在这地方留下过诗的人
VOICES = {
    "长安": ["李白", "杜甫", "白居易"],
    "洛阳": ["白居易", "刘禹锡", "杜甫"],
    "汴京": ["柳永", "周邦彦", "李清照"],
    "太原": ["李白", "贾岛", "李频"],
    "幽燕": ["陈子昂", "高适", "李贺"],
    "齐鲁": ["杜甫", "李白", "苏轼"],
    "塞外": ["王昌龄", "岑参", "高适"],
    "凉州": ["王翰", "王之涣", "岑参"],
    "巴蜀": ["李白", "杜甫", "李商隐"],
    "三峡": ["李白", "杜甫", "刘禹锡"],
    "江州": ["白居易", "李白", "孟浩然"],
    "襄阳": ["孟浩然", "王维", "李白"],
    "潇湘": ["杜甫", "刘长卿", "柳宗元"],
    "桃源": ["陶渊明", "王维", "李白"],
    "淮南": ["杜牧", "刘禹锡", "韦应物"],
    "金陵": ["刘禹锡", "杜牧", "李白"],
    "江南": ["白居易", "杜牧", "苏轼"],
    "岭南": ["苏轼", "韩愈", "柳宗元"],
    "桂林": ["韩愈", "杜甫", "李商隐"],
}


# 同题：把「杂曲歌辞 长相思三首 一」归到「长相思」，看别人怎么写同一个题目
_LUYUE = (
    "杂曲歌辞",
    "相和歌辞",
    "鼓吹曲辞",
    "横吹曲辞",
    "清商曲辞",
    "舞曲歌辞",
    "琴曲歌辞",
    "近代曲辞",
    "杂歌谣辞",
    "郊庙歌辞",
    "新乐府辞",
)
_NUM = "一二三四五六七八九十百零〇两"


def core_title(t):
    parts = [p for p in re.split(r"[\s　]+", (t or "").strip()) if p]
    while parts:
        last = parts[-1]
        if re.fullmatch(r"[" + _NUM + r"\d]+", last):
            parts.pop()
            continue
        m = re.sub(r"[" + _NUM + r"\d]+[首章阕绝律篇]$", "", last)
        if m != last:
            if m:
                parts[-1] = m
            else:
                parts.pop()
            continue
        break
    while len(parts) > 1 and (parts[0] in _LUYUE or sc(parts[0]) in _LUYUE):
        parts.pop(0)
    return " ".join(parts) or (t or "").strip()


@lru_cache(maxsize=400)
def _variants(kw):
    """库内标题大半是繁体，一个词备简繁两副面孔。

    整词转换不够用——「陆游」转出来是「陸遊」，库内却是「陸游」，
    所以再逐字拆开，每个字都给简繁两种写法，做一次组合。
    """
    out = [kw]
    t = tc(kw)
    if t and t != kw:
        out.append(t)
    if 1 < len(kw) <= 4 and not kw.isascii():
        pools = []
        for ch in kw:
            pool = [ch]
            for fn in (tc, sc):
                try:
                    v = fn(ch)
                except Exception:
                    v = ch
                if v and len(v) == 1 and v not in pool:
                    pool.append(v)
            pools.append(pool)
        for combo in itertools.product(*pools):
            w = "".join(combo)
            if w not in out:
                out.append(w)
    return out


@lru_cache(maxsize=600)
def same_title(pid, limit=8):
    conn = connect()
    try:
        r = conn.execute("SELECT title FROM poems WHERE id = ?", (pid,)).fetchone()
        if not r:
            return {"core": "", "items": []}
        core = core_title(r["title"])
        if len(core) < 2:
            return {"core": sc(core), "items": []}
        pats = ["%" + v + "%" for v in _variants(core)]
        where = " OR ".join(["title LIKE ?"] * len(pats))
        rows = conn.execute(
            "SELECT id, title, author, dynasty, excerpt, featured FROM poems "
            "WHERE (" + where + ") AND id != ? "
            "ORDER BY featured DESC, LENGTH(content) ASC LIMIT 200",
            tuple(pats) + (pid,),
        ).fetchall()
    finally:
        conn.close()
    # LIKE 只是粗筛：长题里带「江雪」的（如「盧蒲江雪夜…」）不算同题，
    # 真正同题是清理后的标题一字不差
    core_n = norm(sc(core))
    rows = [x for x in rows if norm(sc(core_title(x["title"]))) == core_n]
    seen = {}
    out = []

    def push(x):
        a = x["author"] or ""
        if seen.get(a, 0) >= 2:
            return False
        seen[a] = seen.get(a, 0) + 1
        out.append(
            {
                "id": x["id"],
                "title": sc(x["title"]),
                "author": sc(a),
                "dynasty": x["dynasty"] or "",
                "excerpt": sc(x["excerpt"] or ""),
                "featured": int(x["featured"] or 0),
            }
        )
        return True

    # 按朝代分桶轮流取，唐、宋都要有，别让一朝的 featured 占满
    order = ["唐", "宋", "元", "明", "清"]
    buckets = {d: [] for d in order}
    others = []
    for x in rows:
        d = x["dynasty"] or ""
        (buckets[d] if d in buckets else others).append(x)
    idxs = {d: 0 for d in order}
    guard = 0
    while len(out) < limit and guard < 60:
        guard += 1
        moved = False
        for d in order:
            arr = buckets[d]
            while idxs[d] < len(arr):
                x = arr[idxs[d]]
                idxs[d] += 1
                if push(x):
                    moved = True
                    break
            if len(out) >= limit:
                break
        if len(out) >= limit:
            break
        if not moved:
            for x in others:
                if push(x):
                    moved = True
                    break
        if not moved:
            break
    return {"core": sc(core), "items": out}


@lru_cache(maxsize=800)
def poem_places(pid):
    """这首诗正文里出现了哪几处地方，按出现先后排。"""
    idx = place_index(block=True) or {}
    hit = [name for name, ids in idx.items() if pid in ids]
    if not hit:
        return {"items": []}
    conn = connect()
    try:
        r = conn.execute("SELECT content FROM poems WHERE id = ?", (pid,)).fetchone()
    finally:
        conn.close()
    body = sc(r["content"]) if r else ""
    hit.sort(key=lambda n: body.find(n) if n in body else 9999)
    return {"items": [{"name": n} for n in hit]}


def read_places(ids):
    """读迹入舆图：把本地读迹的 id 批量换回十九处地名。"""
    ids = [int(x) for x in ids if str(x).isdigit()][:80]
    if not ids:
        return {"items": []}
    idx = place_index(block=True) or {}
    by_id = {pid: [] for pid in ids}
    for name, pids in idx.items():
        pool = set(pids)
        for pid in ids:
            if pid in pool:
                by_id[pid].append(name)
    return {"items": [{"id": pid, "places": by_id[pid]} for pid in ids if by_id[pid]]}


# 主题：只认标题，宁缺毋滥；每类九百首，名篇与短章在前
THEMES = [
    ("送别", ("送", "别", "赠", "饯")),
    ("边塞", ("塞", "从军", "出关", "关山", "凉州", "陇西", "燕歌行")),
    ("思乡", ("思乡", "乡思", "望乡", "故园", "还乡", "忆家")),
    ("闺怨", ("闺", "怨", "妾", "思妇")),
    ("饮酒", ("酒", "醉", "饮", "酌")),
    ("山水", ("山水", "山居", "山中", "江上", "湖上", "溪", "泉", "瀑布")),
    ("禅意", ("禅", "僧", "寺", "庵", "偈")),
]

_THEMES = None
THEME_CACHE = os.path.join(DATA_DIR, "themes.json")


def theme_index(block=True):
    global _THEMES
    if _THEMES is not None:
        return _THEMES
    if not block:
        return None
    if os.path.exists(THEME_CACHE):
        try:
            with open(THEME_CACHE, "r", encoding="utf-8") as f:
                _THEMES = json.load(f)
                return _THEMES
        except Exception:
            pass
    conn = connect()
    try:
        rows = conn.execute(
            "SELECT id, title, featured, LENGTH(content) AS L FROM poems"
        ).fetchall()
    finally:
        conn.close()
    buckets = {name: [] for name, _ in THEMES}
    kwmap = {}
    for name, kws in THEMES:
        vs = []
        for k in kws:
            for v in _variants(k):
                if v not in vs:
                    vs.append(v)
        kwmap[name] = vs
    for r in rows:
        t = r["title"] or ""
        for name, kws in THEMES:
            if any(k in t for k in kwmap[name]):
                buckets[name].append((-(r["featured"] or 0), r["L"] or 0, r["id"]))
    out = {}
    for name, arr in buckets.items():
        arr.sort()
        out[name] = [x[2] for x in arr[:900]]
    del rows
    _THEMES = out
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        with open(THEME_CACHE, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False)
    except Exception:
        pass
    return out


def theme_list(name, page=1, size=36):
    m = theme_index(block=True) or {}
    ids = m.get(name) or []
    total = len(ids)
    page = max(1, int(page or 1))
    size = min(96, max(6, int(size or 36)))
    chunk = ids[(page - 1) * size : page * size]
    if not chunk:
        return {"name": name, "total": total, "items": []}
    conn = connect()
    try:
        q = "SELECT * FROM poems WHERE id IN (%s)" % ",".join("?" * len(chunk))
        rows = conn.execute(q, chunk).fetchall()
    finally:
        conn.close()
    byid = {r["id"]: r for r in rows}
    items = []
    for i in chunk:
        r = byid.get(i)
        if r:
            items.append(row_to_item(r))
    return {"name": name, "total": total, "items": items}


# ── 四时：一季一卷 ──────────────────────────────────
# 主题页不再把四季当四张图，四季各给一卷：卷首、诗选、六节气、节令、物候、季色。
SEASON_ORDER = ["春", "夏", "秋", "冬"]

SEASON_META = {
    "春": {"note": "生", "lead": "风软了，读点轻的",
           "intro": "风从柳梢来。读花、读雨，也读一点刚醒的事。",
           "caption": "春江初暖", "image": "/scenes/theme-season-spring.webp"},
    "夏": {"note": "长", "lead": "暑气里挑一句凉的",
           "intro": "日长，蝉响。挑一句凉的，放在午后。",
           "caption": "荷风送凉", "image": "/scenes/theme-season-summer.webp"},
    "秋": {"note": "收", "lead": "天短了，适合读带霜的",
           "intro": "天高，露白。读霜、读月，也读一点远意。",
           "caption": "霜林晚照", "image": "/scenes/theme-season-autumn.webp"},
    "冬": {"note": "藏", "lead": "围炉时读一句冷的",
           "intro": "夜长，炉暖。读雪、读梅，也读一点静。",
           "caption": "寒江独钓", "image": "/scenes/theme-season-winter.webp",
           "sprig": "/scenes/scene-plum-rouge-cut.webp"},
}

SEASON_FESTIVALS = {
    "春": ["春节", "元宵"],
    "夏": ["端午", "七夕"],
    "秋": ["中秋", "重阳"],
    "冬": ["除夕"],
}

# 节气兼节令：只在节气格里出现一次，标一个“节”字。
TERM_FESTIVALS = {"清明", "冬至"}

SEASON_COLORS = {
    "春": [
        ("柳黄", "#C9B36B", "碧玉妆成一树高，万条垂下绿丝绦。", 345210),
        ("桃红", "#D98C86", "竹外桃花三两枝，春江水暖鸭先知。", 194757),
        ("天青", "#9FB8B4", "春眠不觉晓，处处闻啼鸟。", 311949),
    ],
    "夏": [
        ("荷绿", "#6F9278", "接天莲叶无穷碧，映日荷花别样红。", 48020),
        ("石榴红", "#C25B4A", "毕竟西湖六月中，风光不与四时同。", 48020),
        ("月白", "#D9D4C5", "明月别枝惊鹊，清风半夜鸣蝉。", 315468),
    ],
    "秋": [
        ("桂黄", "#C8A24A", "中庭地白树栖鸦，冷露无声湿桂花。", 262542),
        ("霜红", "#B65C45", "停车坐爱枫林晚，霜叶红于二月花。", 275794),
        ("月白", "#D9D4C5", "明月几时有，把酒问青天。", 333287),
    ],
    "冬": [
        ("雪白", "#E4E0D5", "千山鸟飞绝，万径人踪灭。", 345143),
        ("墨", "#3A3733", "日暮苍山远，天寒白屋贫。", 308832),
        ("梅红", "#B65B58", "墙角数枝梅，凌寒独自开。", 180758),
    ],
}


def _season_line(r):
    line = sc(r["excerpt"] or "").strip()
    if line:
        return line
    body = sc(r["content"] or "")
    lines = [x.strip() for x in body.splitlines() if x.strip()]
    return "，".join(lines[:2])


def _season_poems(name, limit=6):
    ids = SEASON_PICKS.get(name) or []
    if not ids:
        return []
    conn = connect()
    try:
        q = "SELECT * FROM poems WHERE id IN (%s)" % ",".join("?" * len(ids))
        rows = conn.execute(q, ids).fetchall()
    finally:
        conn.close()
    byid = {r["id"]: r for r in rows}
    picked = []
    for idx, pid in enumerate(ids):
        r = byid.get(pid)
        if not r or not (r["content"] or "").strip():
            continue
        item = row_to_item(r)
        item["line"] = _season_line(r)
        item["short_title"] = short_title(item["title"])
        scene = "/scenes/%s.webp" % pid
        fp = os.path.join(STATIC, "scenes", "%s.webp" % pid)
        item["scene"] = scene if os.path.exists(fp) else ""
        item["scene_alt"] = "%s · %s" % (item["short_title"], item["author"])
        picked.append((0 if item["scene"] else 1, idx, item))
    picked.sort(key=lambda x: (x[0], x[1]))
    return [x[2] for x in picked[:limit]]


_SEASONS = None


def seasons_index():
    global _SEASONS
    if _SEASONS is not None:
        return _SEASONS
    solar = solar_index(block=True) or {}
    fest = festival_index(block=True) or {}
    now_term = solar_now()
    now_season = current_season()
    items = []
    for name in SEASON_ORDER:
        meta = SEASON_META[name]
        terms = []
        for term, md, _kw in SOLAR_TERMS:
            if _TERM_SEASON.get(term) != name:
                continue
            terms.append({
                "name": term,
                "md": "%d-%02d" % md,
                "n": len(solar.get(term) or []),
                "now": term == now_term,
                "festival": term in TERM_FESTIVALS,
            })
        festivals = []
        for fname, fmd, fnote, _kw in FESTIVALS:
            if fname in SEASON_FESTIVALS[name]:
                festivals.append({
                    "name": fname,
                    "md": fmd,
                    "note": fnote,
                    "n": len(fest.get(fname) or []),
                })
        colors = [
            {"name": cname, "hex": hexv, "line": line, "poem_id": pid}
            for cname, hexv, line, pid in SEASON_COLORS[name]
        ]
        items.append({
            "name": name,
            "note": meta["note"],
            "lead": meta["lead"],
            "intro": meta["intro"],
            "caption": meta["caption"],
            "image": meta["image"],
            "sprig": meta.get("sprig", ""),
            "intro": meta["intro"],
            "current": name == now_season,
            "terms": terms,
            "festivals": festivals,
            "phenology": [w for w in SEASON_WORDS.get(name, []) if w != name][:8],
            "poems": _season_poems(name),
            "colors": colors,
        })
    _SEASONS = {"now": now_season, "terms_now": now_term, "items": items}
    return _SEASONS


# ── 二十四节气 ────────────────────────────────────────
# (节气, 公历月日, 标题关键词)
# ── 岁时节令：八个节日 ───────────────────────────────
# (节日, 日期, 一句注, 标题关键词)
FESTIVALS = [
    ("春节", "正月初一", "爆竹一声，旧岁就换了",
     ["元日", "新年", "元旦", "岁旦", "正旦", "爆竹", "屠苏", "椒盘"]),
    ("元宵", "正月十五", "一年里灯火最盛的一夜",
     ["元宵", "上元", "元夕", "灯夕", "灯节", "看灯"]),
    ("清明", "四月初五", "雨里上坟，也踏青",
     ["清明", "寒食"]),
    ("端午", "五月初五", "龙舟、艾草，与一个人的名字",
     ["端午", "重五", "五日", "龙舟", "竞渡"]),
    ("七夕", "七月初七", "抬头看那两颗星",
     ["七夕", "牛女", "牵牛", "织女", "鹊桥"]),
    ("中秋", "八月十五", "月圆，人不一定圆",
     ["中秋", "八月十五"]),
    ("重阳", "九月初九", "登高，插茱萸，喝一杯",
     ["重阳", "九日", "登高", "茱萸"]),
    ("除夕", "腊月三十", "一年最后的一夜",
     ["除夕", "除夜", "岁除", "守岁"]),
]

_FEST = None
FEST_CACHE = os.path.join(DATA_DIR, "festivals.json")


def festival_index(block=True):
    global _FEST
    if _FEST is not None:
        return _FEST
    if not block:
        return None
    if os.path.exists(FEST_CACHE):
        try:
            with open(FEST_CACHE, "r", encoding="utf-8") as f:
                _FEST = json.load(f)
                return _FEST
        except Exception:
            pass
    conn = connect()
    try:
        rows = conn.execute(
            "SELECT id, title, featured, LENGTH(content) AS L FROM poems"
        ).fetchall()
    finally:
        conn.close()
    kwmap = {}
    for name, _md, _note, kws in FESTIVALS:
        vs = []
        for k in kws:
            for v in _variants(k):
                if v not in vs:
                    vs.append(v)
        kwmap[name] = vs
    buckets = {name: [] for name, _md, _n, _k in FESTIVALS}
    for r in rows:
        t = title_head(r["title"] or "")
        if not t:
            continue
        for name, _md, _note, _k in FESTIVALS:
            if any(k in t for k in kwmap[name]):
                buckets[name].append((-(r["featured"] or 0), r["L"] or 0, r["id"]))
    out = {}
    for name, arr in buckets.items():
        arr.sort()
        out[name] = [x[2] for x in arr]
    del rows
    _FEST = out
    try:
        with open(FEST_CACHE, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False)
    except Exception:
        pass
    return out


def _text_ids(ids):
    """留下摘句非空的，名篇优先、标题短的优先——节日首屏不至于全是次韵长题。"""
    if not ids:
        return ids
    conn = connect()
    try:
        q = ("SELECT id, excerpt, featured, title FROM poems WHERE id IN (%s)"
             % ",".join("?" * len(ids)))
        rows = conn.execute(q, ids).fetchall()
    finally:
        conn.close()
    rank = {}
    for r in rows:
        if sc(r["excerpt"] or "").strip() in ("", "无正文。", "无正文"):
            continue
        t = clean_title(sc(r["title"]))
        rank[r["id"]] = (0 if r["featured"] else 1, len(t), r["id"])
    return sorted([i for i in ids if i in rank], key=lambda i: rank[i])


def festival_list(name, page=1, size=36):
    m = festival_index(block=True) or {}
    ids = _text_ids(m.get(name) or [])
    total = len(ids)
    page = max(1, int(page or 1))
    size = min(96, max(6, int(size or 36)))
    chunk = ids[(page - 1) * size : page * size]
    if not chunk:
        return {"name": name, "total": total, "items": []}
    conn = connect()
    try:
        q = "SELECT * FROM poems WHERE id IN (%s)" % ",".join("?" * len(chunk))
        rows = conn.execute(q, chunk).fetchall()
    finally:
        conn.close()
    byid = {r["id"]: r for r in rows}
    items = [row_to_item(byid[i]) for i in chunk
             if i in byid and (byid[i]["content"] or "").strip()]
    return {"name": name, "total": total, "items": items}


SOLAR_TERMS = [
    ("立春", (2, 4), ["立春", "春盘", "打春", "剪彩", "东风解冻"]),
    ("雨水", (2, 19), ["雨水", "润物", "好雨", "獭祭"]),
    ("惊蛰", (3, 5), ["惊蛰", "启蛰", "蛰虫", "闻雷"]),
    ("春分", (3, 20), ["春分", "春社", "社日", "昼夜平分"]),
    ("清明", (4, 5), ["清明", "寒食", "踏青", "纸鸢"]),
    ("谷雨", (4, 20), ["谷雨", "牡丹", "荼蘼", "楝花"]),
    ("立夏", (5, 5), ["立夏", "称人", "新荷", "槐花"]),
    ("小满", (5, 21), ["小满", "缫丝", "麦秋", "枇杷"]),
    ("芒种", (6, 6), ["芒种", "梅雨", "插秧", "螳螂"]),
    ("夏至", (6, 21), ["夏至", "至日", "日长至", "纳凉"]),
    ("小暑", (7, 7), ["小暑", "纳凉", "蝉鸣", "曝书"]),
    ("大暑", (7, 23), ["大暑", "苦热", "流萤", "扇"]),
    ("立秋", (8, 7), ["立秋", "梧桐", "一叶", "新凉"]),
    ("处暑", (8, 23), ["处暑", "暑退", "秋声", "桂"]),
    ("白露", (9, 8), ["白露", "蒹葭", "秋露", "雁"]),
    ("秋分", (9, 23), ["秋分", "平分", "桂", "秋月"]),
    ("寒露", (10, 8), ["寒露", "菊", "茱萸", "登高"]),
    ("霜降", (10, 23), ["霜降", "霜", "枫", "柿"]),
    ("立冬", (11, 7), ["立冬", "围炉", "寒夜", "橙"]),
    ("小雪", (11, 22), ["小雪", "初雪", "梅花", "围炉"]),
    ("大雪", (12, 7), ["大雪", "雪", "冰", "梅花"]),
    ("冬至", (12, 22), ["冬至", "至日", "亚岁", "饺"]),
    ("小寒", (1, 6), ["小寒", "腊", "梅花", "探梅"]),
    ("大寒", (1, 20), ["大寒", "岁暮", "守岁", "腊"]),
]

_TERM_SEASON = {}
for _n, _md, _kw in SOLAR_TERMS:
    if _n in ("立春", "雨水", "惊蛰", "春分", "清明", "谷雨"):
        _TERM_SEASON[_n] = "春"
    elif _n in ("立夏", "小满", "芒种", "夏至", "小暑", "大暑"):
        _TERM_SEASON[_n] = "夏"
    elif _n in ("立秋", "处暑", "白露", "秋分", "寒露", "霜降"):
        _TERM_SEASON[_n] = "秋"
    else:
        _TERM_SEASON[_n] = "冬"

# 每日一诗挑「应景」的：标题里带着这个节气的字眼，才算数
TERM_TITLE_KWS = {
    "立春": ["立春", "春盘", "打春"],
    "雨水": ["雨水", "好雨", "喜雨"],
    "惊蛰": ["惊蛰", "闻雷"],
    "春分": ["春分", "春社", "社日"],
    "清明": ["清明", "寒食"],
    "谷雨": ["谷雨", "牡丹"],
    "立夏": ["立夏", "初夏"],
    "小满": ["小满"],
    "芒种": ["芒种", "梅雨"],
    "夏至": ["夏至", "至日"],
    "小暑": ["小暑", "苦热", "纳凉"],
    "大暑": ["大暑", "苦热", "纳凉"],
    "立秋": ["立秋", "新凉", "一叶"],
    "处暑": ["处暑", "秋声"],
    "白露": ["白露", "蒹葭"],
    "秋分": ["秋分", "秋夕"],
    "寒露": ["寒露", "九日", "登高", "重阳"],
    "霜降": ["霜降", "枫", "柿"],
    "立冬": ["立冬", "寒夜"],
    "小雪": ["小雪", "初雪", "余雪", "江雪", "雪"],
    "大雪": ["大雪", "雪"],
    "冬至": ["冬至", "至后"],
    "小寒": ["小寒", "探梅", "梅花"],
    "大寒": ["大寒", "岁暮", "守岁", "除夜"],
}

# 每个节气手挑几首：元稹《咏廿四气诗》二十四首一首对一节，再配该节气的名篇。
# 挑不到两首的节气（立夏、小满、小暑），daily() 会自动并进当季的季节池。
TERM_PICKS = {
    "立春": [303794, 257756, 285143],          # 元稹·立春正月节 / 杜甫·立春 / 罗隐·京中正月七日立春
    "雨水": [303795, 257445, 264500],          # 元稹·雨水正月中 / 杜甫·春夜喜雨 / 韩愈·早春呈水部张十八员外
    "惊蛰": [303796, 311160],                  # 元稹·惊蛰二月节 / 韦应物·观田家
    "春分": [303797, 286897, 321],             # 元稹·春分二月中 / 王驾·社日 / 徐铉·春分日
    "清明": [303798, 345236, 312111, 118188],  # 元稹·清明三月节 / 杜牧·清明 / 韩翃·寒食 / 吴惟信·苏堤清明即事
    "谷雨": [303799, 44398, 10847],            # 元稹·谷雨春光晓 / 范成大·晚春田园杂兴其八 / 朱槔·谷雨
    "立夏": [303800],                          # 元稹·立夏四月节
    "小满": [303801],                          # 元稹·小满四月中
    "芒种": [303802, 37114, 95590],            # 元稹·芒种五月节 / 陆游·时雨 / 赵师秀·约客
    "夏至": [303803, 263569, 271990],          # 元稹·夏至五月中 / 权德舆·夏至日作 / 白居易·和梦得夏至忆苏州
    "小暑": [303804],                          # 元稹·小暑六月节
    "大暑": [303805, 187823, 249009],          # 元稹·大暑六月中 / 王令·暑旱苦热 / 曾几·大暑
    "立秋": [303806, 56886, 345238],           # 元稹·立秋七月节 / 刘翰·立秋日 / 杜牧·秋夕
    "处暑": [303807, 95860, 45551],            # 元稹·处暑七月中 / 苏泂·长江二首其一 / 杨万里·秋凉晚步
    "白露": [303808, 312039, 344571],          # 元稹·白露八月节 / 杜甫·月夜忆舍弟 / 诗经·蒹葭
    "秋分": [303809, 265597, 262542],          # 元稹·秋分八月中 / 刘禹锡·秋词 / 王建·十五夜望月
    "寒露": [303810, 345190, 345207],          # 元稹·寒露九月节 / 王维·九月九日忆山东兄弟 / 孟浩然·过故人庄
    "霜降": [303811, 275794, 345140],          # 元稹·霜降九月中 / 杜牧·山行 / 张继·枫桥夜泊
    "立冬": [303812, 345215],                  # 元稹·立冬十月节 / 白居易·问刘十九
    "小雪": [303813, 345143, 345149, 345201],  # 元稹·小雪十月中 / 柳宗元·江雪 / 岑参·白雪歌 / 祖咏·终南望余雪
    "大雪": [303814, 308832, 345189],          # 元稹·大雪十一月节 / 刘长卿·逢雪宿芙蓉山主人 / 高适·别董大
    "冬至": [303815, 269796, 258006],          # 元稹·冬至十一月中 / 白居易·邯郸冬至夜思家 / 杜甫·小至
    "小寒": [303816, 199795, 180758],          # 元稹·小寒十二月节 / 林逋·山园小梅 / 王安石·梅花
    "大寒": [303817, 345208, 269186],          # 元稹·大寒十二月中 / 孟浩然·岁暮归南山 / 白居易·村居苦寒
}

# 季节池：节气本身挑不满两首时补进来，也做无节气时的兜底
SEASON_PICKS = {
    "春": [311949, 345210, 257445, 345237, 194757, 270482, 104316, 54787, 257656, 345200],
    "夏": [45455, 48020, 281483, 95590, 193678, 193771, 315468, 345232, 44408],
    "秋": [275794, 345140, 345238, 311962, 265597, 262542, 270424, 333388, 333287, 290414, 267876],
    "冬": [345143, 345149, 308832, 345215, 180758, 199795, 269796, 345189, 345208, 333262, 345110],
}

_SOLAR = None
SOLAR_CACHE = os.path.join(DATA_DIR, "solar.json")
_SOLAR_ORDER = sorted(range(len(SOLAR_TERMS)), key=lambda i: SOLAR_TERMS[i][1])


def solar_now():
    """按今天的日期，看落在哪个节气里（1/1–1/5 算冬至）。"""
    t = date.today()
    key = (t.month, t.day)
    cur = None
    for i in _SOLAR_ORDER:
        if SOLAR_TERMS[i][1] <= key:
            cur = SOLAR_TERMS[i][0]
        else:
            break
    return cur or "冬至"


def solar_index(block=True):
    global _SOLAR
    if _SOLAR is not None:
        return _SOLAR
    if not block:
        return None
    if os.path.exists(SOLAR_CACHE):
        try:
            with open(SOLAR_CACHE, "r", encoding="utf-8") as f:
                _SOLAR = json.load(f)
                return _SOLAR
        except Exception:
            pass
    conn = connect()
    try:
        rows = conn.execute(
            "SELECT id, title, featured, LENGTH(content) AS L FROM poems"
        ).fetchall()
    finally:
        conn.close()
    kwmap = {}
    for name, _md, kws in SOLAR_TERMS:
        vs = []
        for k in kws:
            for v in _variants(k):
                if v not in vs:
                    vs.append(v)
        kwmap[name] = vs
    buckets = {name: [] for name, _md, _kws in SOLAR_TERMS}
    for r in rows:
        t = r["title"] or ""
        if not t:
            continue
        for name, _md, _kws in SOLAR_TERMS:
            if any(k in t for k in kwmap[name]):
                buckets[name].append((-(r["featured"] or 0), r["L"] or 0, r["id"]))
    out = {}
    for name, arr in buckets.items():
        arr.sort()
        out[name] = [x[2] for x in arr[:300]]
    del rows
    _SOLAR = out
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        with open(SOLAR_CACHE, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False)
    except Exception:
        pass
    return out


def solar_list(name, page=1, size=36):
    m = solar_index(block=True) or {}
    ids = _text_ids(m.get(name) or [])
    total = len(ids)
    page = max(1, int(page or 1))
    size = min(96, max(6, int(size or 36)))
    chunk = ids[(page - 1) * size : page * size]
    if not chunk:
        return {"name": name, "total": total, "items": []}
    conn = connect()
    try:
        q = "SELECT * FROM poems WHERE id IN (%s)" % ",".join("?" * len(chunk))
        rows = conn.execute(q, chunk).fetchall()
    finally:
        conn.close()
    byid = {r["id"]: r for r in rows}
    items = [row_to_item(byid[i]) for i in chunk if i in byid]
    return {"name": name, "total": total, "items": items}


# ── 诗里的颜色 ────────────────────────────────────────
# 古人的颜色是成套的：青有苍碧翠绿，红有朱丹赤绛。同一族归一堆，别分太细。
COLORS = [
    ("青", ["青", "苍", "碧", "翠", "绿"], "#5F7A6A"),
    ("红", ["红", "朱", "丹", "赤", "绛", "绯"], "#B4553F"),
    ("白", ["白", "素", "皎", "皓"], "#C4BBAB"),
    ("黄", ["黄", "金"], "#B99A34"),
    ("紫", ["紫"], "#7A5C7E"),
    ("黑", ["黑", "玄", "墨", "乌", "黛"], "#2E2A26"),
    ("蓝", ["蓝", "靛"], "#4A6B8A"),
]

_COLORS = None
COLOR_CACHE = os.path.join(DATA_DIR, "colors.json")


def color_index(block=True):
    """按摘句里的颜色字，把句子分进七色。只认摘句，不扫正文——一句一色，才看得见。"""
    global _COLORS
    if _COLORS is not None:
        return _COLORS
    if not block:
        return None
    if os.path.exists(COLOR_CACHE):
        try:
            with open(COLOR_CACHE, "r", encoding="utf-8") as f:
                _COLORS = json.load(f)
                return _COLORS
        except Exception:
            pass
    conn = connect()
    try:
        rows = conn.execute(
            "SELECT id, title, author, dynasty, excerpt, featured, LENGTH(content) AS L "
            "FROM poems WHERE excerpt IS NOT NULL AND excerpt != ''"
        ).fetchall()
    finally:
        conn.close()
    kwmap = {}
    for name, kws, _hex in COLORS:
        vs = []
        for k in kws:
            for v in _variants(k):
                if v not in vs:
                    vs.append(v)
        kwmap[name] = vs
    buckets = {name: [] for name, _k, _h in COLORS}
    for r in rows:
        ex = r["excerpt"] or ""
        if not ex:
            continue
        key = _ex_key(ex)
        for name, _k, _h in COLORS:
            if any(k in ex for k in kwmap[name]):
                buckets[name].append((-(r["featured"] or 0), r["L"] or 0, r["id"], key))
    out = {}
    for name, arr in buckets.items():
        arr.sort()
        seen, picked = set(), []
        for item in arr:
            if item[3] in seen:
                continue
            seen.add(item[3])
            picked.append(item[2])
            if len(picked) >= 300:
                break
        out[name] = picked
    del rows
    _COLORS = out
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        with open(COLOR_CACHE, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False)
    except Exception:
        pass
    return out


def color_list(name, page=1, size=48):
    m = color_index(block=True) or {}
    ids = m.get(name) or []
    total = len(ids)
    page = max(1, int(page or 1))
    size = min(96, max(6, int(size or 48)))
    chunk = ids[(page - 1) * size : page * size]
    if not chunk:
        return {"name": name, "total": total, "items": []}
    conn = connect()
    try:
        q = "SELECT * FROM poems WHERE id IN (%s)" % ",".join("?" * len(chunk))
        rows = conn.execute(q, chunk).fetchall()
    finally:
        conn.close()
    byid = {r["id"]: r for r in rows}
    items = []
    for i in chunk:
        r = byid.get(i)
        if not r:
            continue
        items.append({
            "id": r["id"],
            "line": sc(r["excerpt"]),
            "author": sc(r["author"]),
            "title": short_title(sc(r["title"])),
            "dynasty": sc(r["dynasty"]),
        })
    return {"name": name, "total": total, "items": items}


def place_road(a, b):
    """两地之间：同时写过这两处的诗人，按两头都写得多排。"""
    ap = _author_places_all()
    out = []
    for name, m in (ap or {}).items():
        ca, cb = m.get(a, 0), m.get(b, 0)
        if ca and cb:
            out.append({"author": sc(name), "a": ca, "b": cb})
    out.sort(key=lambda x: (-min(x["a"], x["b"]), -(x["a"] + x["b"])))
    return {"a": a, "b": b, "items": out[:12], "total": len(out)}


def place_duo(name):
    """同一处地方，唐人与宋人各写下什么——各取三句，对照着看。

    优先取摘句里真出现这个地名的，凑不够才退回同地别的诗。
    """
    idx = place_index() or {}
    ids = idx.get(name) or []
    out = {"name": name, "tang": [], "song": []}
    if not ids:
        return out
    trad = tc(name)
    conn = connect()
    try:
        for key, kw in (("tang", "唐"), ("song", "宋")):
            strict, loose = [], []
            for i in range(0, len(ids), 500):
                chunk = ids[i:i + 500]
                ph = ",".join("?" * len(chunk))
                rows = conn.execute(
                    "SELECT id,title,author,dynasty,excerpt FROM poems WHERE id IN (%s) AND dynasty LIKE ?" % ph,
                    chunk + ["%" + kw + "%"],
                ).fetchall()
                for r in rows:
                    ex = (r["excerpt"] or "").strip()
                    if len(ex) < 6:
                        continue
                    item = {
                        "id": r["id"], "title": sc(r["title"]), "author": sc(r["author"]),
                        "dynasty": sc(r["dynasty"]), "excerpt": sc(ex),
                    }
                    if name in ex or trad in ex:
                        strict.append(item)
                    else:
                        loose.append(item)
                if len(strict) >= 3:
                    break
            out[key] = (strict + loose)[:3]
    finally:
        conn.close()
    return out


def place_lines(name, page=1, size=36):
    idx = place_index(block=True) or {}
    ids = idx.get(name) or []
    total = len(ids)
    page_ids = ids[(page - 1) * size: page * size]
    if not page_ids:
        return {"name": name, "total": total, "page": page, "size": size, "items": []}
    conn = connect()
    try:
        ph = ",".join("?" * len(page_ids))
        rows = {r["id"]: r for r in conn.execute(
            "SELECT id,title,author,dynasty,genre,excerpt,featured,content FROM poems WHERE id IN (%s)" % ph,
            page_ids,
        )}
        items = [row_to_item(rows[i]) for i in page_ids if i in rows]
    finally:
        conn.close()
    return {"name": name, "total": total, "page": page, "size": size, "items": items}


# ── 诗人赠答网络 ───────────────────────────────────────
REL_RE = re.compile(r"^(赠|送|寄|和|答|酬|怀|忆|别|哭|悼|挽|贺)([\u4e00-\u9fa5]{1,3})")

# 宋人写诗称字不称名，「和子由」「赠子美」才是常态。
# 这张表把常见字号/别号折回本名，只收指向明确、不易撞车的。
ALIAS = {
    "太白": "李白", "青莲": "李白",
    "子美": "杜甫", "少陵": "杜甫", "杜陵": "杜甫",
    "摩诘": "王维", "乐天": "白居易", "香山": "白居易",
    "退之": "韩愈", "昌黎": "韩愈",
    "子厚": "柳宗元", "梦得": "刘禹锡", "微之": "元稹",
    "义山": "李商隐", "牧之": "杜牧", "樊川": "杜牧",
    "少伯": "王昌龄", "达夫": "高适", "文房": "刘长卿",
    "长吉": "李贺", "飞卿": "温庭筠",
    "子瞻": "苏轼", "东坡": "苏轼",
    "子由": "苏辙", "颍滨": "苏辙",
    "鲁直": "黄庭坚", "山谷": "黄庭坚",
    "少游": "秦观", "淮海": "秦观",
    "介甫": "王安石", "半山": "王安石",
    "永叔": "欧阳修", "醉翁": "欧阳修", "六一": "欧阳修",
    "子固": "曾巩", "圣俞": "梅尧臣", "明允": "苏洵",
    "务观": "陆游", "放翁": "陆游",
    "廷秀": "杨万里", "诚斋": "杨万里",
    "致能": "范成大", "石湖": "范成大",
    "幼安": "辛弃疾", "稼轩": "辛弃疾",
    "易安": "李清照", "尧章": "姜夔", "白石": "姜夔",
    "美成": "周邦彦", "清真": "周邦彦",
    "耆卿": "柳永", "同叔": "晏殊", "叔原": "晏几道",
    "子野": "张先", "方回": "贺铸",
    "潜夫": "刘克庄", "后村": "刘克庄",
    "元晦": "朱熹", "晦庵": "朱熹", "紫阳": "朱熹",
    "安国": "张孝祥", "于湖": "张孝祥",
    "去非": "陈与义", "简斋": "陈与义",
    "履常": "陈师道", "后山": "陈师道",
    "文潜": "张耒", "无咎": "晁补之", "端叔": "李之仪",
    "少蕴": "叶梦得", "石林": "叶梦得",
    "希真": "朱敦儒", "仲宗": "张元干", "芦川": "张元干",
    "鹏举": "岳飞", "宋瑞": "文天祥", "文山": "文天祥",
    "君复": "林逋", "和靖": "林逋",
    "改之": "刘过", "龙洲": "刘过",
    "会孟": "刘辰翁", "须溪": "刘辰翁",
    "公谨": "周密", "草窗": "周密",
    "圣与": "王沂孙", "碧山": "王沂孙",
    "叔夏": "张炎", "玉田": "张炎",
    "君特": "吴文英", "梦窗": "吴文英",
    "邦卿": "史达祖", "胜欲": "蒋捷", "竹山": "蒋捷",
    "同甫": "陈亮", "龙川": "陈亮",
    "君实": "司马光", "尧夫": "邵雍",
    "伯淳": "程颢", "明道": "程颢",
    "正叔": "程颐", "伊川": "程颐",
    "子充": "周必大", "景卢": "洪迈",
    "子静": "陆九渊", "象山": "陆九渊",
    "希文": "范仲淹", "子京": "宋祁",
    "原父": "刘敞", "贡父": "刘攽", "叔党": "苏过",
    "元章": "米芾", "君谟": "蔡襄", "存中": "沈括",
    "伯纪": "李纲", "汝霖": "宗泽", "德远": "张浚",
    "彬甫": "虞允文", "正则": "叶适",
    # 「和陶」是宋人的固定写法，指向陶渊明
    "陶": "陶渊明",
}

_NET = None
_NET_LOCK = threading.Lock()
_AUTHORS = None


def author_set():
    global _AUTHORS
    if _AUTHORS is None:
        conn = connect()
        try:
            _AUTHORS = {sc(a).strip() for (a,) in conn.execute("SELECT DISTINCT author FROM poems") if a}
        finally:
            conn.close()
    return _AUTHORS


COMPOUND = set(
    "欧阳 司马 上官 诸葛 夏侯 皇甫 尉迟 公孙 慕容 长孙 宇文 司徒 司空 令狐 端木 独孤 "
    "南宫 东方 西门 呼延 澹台 公冶 宗政 濮阳 淳于 单于 太史 申屠 公羊 闻人 赫连 第五".split()
)


def parse_rel(t, known):
    """从标题解析出（关系, 对方本名）；认不出或对方不在作者库就返回 None。"""
    m = REL_RE.match(t)
    if not m:
        return None
    rel = m.group(1)
    body = t[1:]
    # 三字名最常见（王安石、黄庭坚），先试
    cand = body[:3]
    if len(cand) == 3 and ALIAS.get(cand, cand) in known:
        return rel, ALIAS.get(cand, cand)
    # 复姓不能用前两字当人名，否则「欧阳修」会被切成「欧阳」
    if body[:2] in COMPOUND:
        for L in (4, 3):
            cand = body[:L]
            if len(cand) == L and cand in known:
                return rel, cand
        return None
    cand = body[:2]
    if len(cand) == 2 and ALIAS.get(cand, cand) in known:
        return rel, ALIAS.get(cand, cand)
    first = body[:1]
    if first in ALIAS and ALIAS[first] in known:
        return rel, ALIAS[first]
    return None


def _build_network_index():
    """人名 -> {"out": [(关系, 对方, 诗 id, 标题)], "in": [...]}"""
    global _NET
    if _NET is not None:
        return _NET
    known = author_set()
    idx = {}
    conn = connect()
    try:
        rows = conn.execute("SELECT id, title, author FROM poems").fetchall()
    finally:
        conn.close()
    for r in rows:
        title = r["title"]
        author = r["author"]
        if not title or not author:
            continue
        t = sc(title).strip()
        hit = parse_rel(t, known)
        if not hit:
            continue
        rel, target = hit
        a = sc(author).strip()
        if target == a:
            continue
        idx.setdefault(a, {"out": [], "in": []})["out"].append((rel, target, r["id"], t))
        idx.setdefault(target, {"out": [], "in": []})["in"].append((rel, a, r["id"], t))
    _NET = idx
    return idx


def network_index():
    global _NET
    if _NET is not None:
        return _NET
    with _NET_LOCK:
        if _NET is not None:
            return _NET
        return _build_network_index()


def network_of(name, limit=16):
    if _NET is None:
        # 第一次打开诗人页时同步建一次索引，避免永远停在「正在整理」。
        # 全量约 1–2 秒，之后都走内存。
        try:
            network_index()
        except Exception:
            return {"out": [], "in": [], "out_total": 0, "in_total": 0, "pending": True}
    d = _NET.get(sc(name).strip())
    if not d:
        return {"out": [], "in": [], "out_total": 0, "in_total": 0}

    def pack(rows):
        """同一个人可能有多首、多种关系，这里按人收拢，记下首数与出现最多的关系。"""
        agg = {}
        for rel, target, pid, title in rows:
            e = agg.get(target)
            if e is None:
                agg[target] = {"name": target, "id": pid, "title": title, "n": 1, "rels": {rel: 1}}
            else:
                e["n"] += 1
                e["rels"][rel] = e["rels"].get(rel, 0) + 1
        for e in agg.values():
            e["rel"] = max(e["rels"].items(), key=lambda kv: kv[1])[0]
            e.pop("rels")
        return sorted(agg.values(), key=lambda x: (-x["n"], x["name"]))

    out = pack(d["out"])
    inn = pack(d["in"])
    return {
        "out": out[:limit],
        "in": inn[:limit],
        "out_total": len(out),
        "in_total": len(inn),
    }


# ── 意象索引 ─────────────────────────────────────────
def imagery_list():
    if not os.path.exists(IMAGERY_DB):
        return {"words": []}
    conn = sqlite3.connect(IMAGERY_DB, timeout=5)
    conn.row_factory = sqlite3.Row
    try:
        rows = conn.execute("SELECT word, n, g FROM word_counts ORDER BY n DESC").fetchall()
        return {"words": [{"word": r["word"], "n": r["n"], "g": r["g"]} for r in rows]}
    finally:
        conn.close()


def imagery_lines(word, page=1, size=30):
    if not os.path.exists(IMAGERY_DB):
        return {"word": word, "total": 0, "items": []}
    conn = sqlite3.connect(IMAGERY_DB, timeout=5)
    conn.row_factory = sqlite3.Row
    try:
        total = conn.execute("SELECT n FROM word_counts WHERE word = ?", (word,)).fetchone()
        real_total = total["n"] if total else 0
        served = conn.execute("SELECT COUNT(*) c FROM imagery WHERE word = ?", (word,)).fetchone()["c"]
        rows = conn.execute(
            "SELECT poem_id, text, author, title, genre FROM imagery WHERE word = ? "
            "ORDER BY featured DESC, rowid LIMIT ? OFFSET ?",
            (word, size, (page - 1) * size),
        ).fetchall()
        return {
            "word": word,
            "total": served,
            "real_total": real_total,
            "page": page,
            "size": size,
            "items": [dict(r) for r in rows],
        }
    finally:
        conn.close()


def same_imagery(pid, limit=6):
    """同一意象：先看这首诗里出现了哪些意象词，再找共享两个（退而一个）的别的诗。"""
    if not os.path.exists(IMAGERY_DB):
        return {"words": [], "items": []}
    conn = connect()
    try:
        r = conn.execute("SELECT id,title,author,content FROM poems WHERE id = ?", (pid,)).fetchone()
        if not r:
            return {"words": [], "items": []}
        text = sc(r["content"]) or ""
        src_author, src_title = r["author"], norm(sc(r["title"]))
        src_ct = norm(clean_title(sc(r["title"])))
        title_txt = sc(r["title"]) or ""
    finally:
        conn.close()

    ic = sqlite3.connect(IMAGERY_DB, timeout=5)
    ic.row_factory = sqlite3.Row
    try:
        cands = [w for w in ic.execute("SELECT word, n, g FROM word_counts ORDER BY n DESC").fetchall()
                 if w["word"] and w["word"] in text and w["g"] != "情思"]
        # 先避开「山」「江」「月」这类整库都在用的词；标题里出现的意象优先，其次取少见的
        generic = {"山", "江", "水", "风", "云", "月", "花", "夜", "晓", "斗", "人", "心"}
        specific = [w for w in cands if w["n"] <= 30000 and w["word"] not in generic] or cands
        specific.sort(key=lambda w: (0 if w["word"] in title_txt else 1, w["n"]))
        words = specific[:2]
        if not words:
            return {"words": [], "items": []}
        ws = [w["word"] for w in words]
        ph = ",".join("?" * len(ws))
        picks, got = [], set()
        for need in (2, 1):
            rows = ic.execute(
                "SELECT poem_id, COUNT(DISTINCT word) k, MIN(text) t FROM imagery "
                "WHERE word IN (%s) AND poem_id <> ? GROUP BY poem_id HAVING k >= ? "
                "ORDER BY k DESC, MAX(featured) DESC, MIN(rowid) LIMIT 80" % ph,
                ws + [pid, need],
            ).fetchall()
            for x in rows:
                if x["poem_id"] not in got:
                    got.add(x["poem_id"])
                    picks.append(dict(x))
            if len(picks) >= limit * 2:
                break
        if not picks:
            return {"words": [{"word": w["word"], "n": w["n"]} for w in words], "items": []}

        ids = [p["poem_id"] for p in picks]
        ph2 = ",".join("?" * len(ids))
        pc = connect()
        try:
            rows = {x["id"]: x for x in pc.execute(
                "SELECT id,title,author,dynasty,genre,excerpt,featured,content FROM poems "
                "WHERE id IN (%s)" % ph2, ids)}
        finally:
            pc.close()

        items, seen_body, seen_ct = [], set(), set()
        for p in picks:
            row = rows.get(p["poem_id"])
            if not row:
                continue
            rtitle = sc(row["title"]) or ""
            # 同题（含乐府前缀的异题）交给「同题」区块，这里不重复
            if norm(clean_title(rtitle)) == src_ct:
                continue
            # 同一作者、同一篇的另一个版本也不重复推荐
            ctkey = (sc(row["author"]), norm(clean_title(rtitle)))
            if ctkey in seen_ct:
                continue
            seen_ct.add(ctkey)
            if len(rtitle) > 20:
                continue
            body = norm(sc(row["content"]))
            if body and body[:12] in seen_body:
                continue
            seen_body.add(body[:12])
            it = row_to_item(row)
            it["line"] = sc(p.get("t") or "")
            it["shared"] = p["k"]
            items.append(it)
            if len(items) >= limit:
                break
        # 同一作者最多留两首，免得整块都是一个人
        out, per_author = [], {}
        for it in items:
            a = it["author"]
            if per_author.get(a, 0) >= 2:
                continue
            per_author[a] = per_author.get(a, 0) + 1
            out.append(it)
        return {"words": [{"word": w["word"], "n": w["n"]} for w in words], "items": out}
    finally:
        ic.close()


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, fmt, *args):
        pass

    def send_json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, path, ctype):
        with open(path, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        # 页面与脚本不缓存，方便随时改样式；字体与图标可以缓存
        self.send_header(
            "Cache-Control",
            "max-age=86400" if ctype.startswith(("font/", "image/")) else "no-store",
        )
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        u = urlparse(self.path)
        qs = parse_qs(u.query)
        p = u.path
        try:
            if p == "/api/search":
                q = (qs.get("q", [""])[0] or "").strip()
                genre = (qs.get("genre", [""])[0] or "").strip()
                page = max(1, int(qs.get("page", ["1"])[0] or 1))
                size = min(60, max(2, int(qs.get("size", ["24"])[0] or 24)))
                scope = (qs.get("scope", [""])[0] or "").strip().lower()
                return self.send_json(search(q, genre, page, size, scope))
            if p == "/api/fragments":
                page = max(1, int(qs.get("page", ["1"])[0] or 1))
                size = min(60, max(2, int(qs.get("size", ["24"])[0] or 24)))
                return self.send_json(fragments(page, size))
            if p == "/api/eyes":
                return self.send_json(CHAR_EYES)
            if p == "/api/suggest":
                q = (qs.get("q", [""])[0] or "").strip()
                return self.send_json(suggest(q, 8))
            if p == "/api/annotate":
                text = qs.get("text", [""])[0] or ""
                return self.send_json(annotate(text))
            if p == "/api/poem":
                pid = int(qs.get("id", ["0"])[0] or 0)
                data = get_poem(pid)
                if not data:
                    return self.send_json({"error": "not found"}, 404)
                return self.send_json(data)
            if p == "/api/daily":
                ds = (qs.get("date", [""])[0] or "").strip()
                if ds:
                    try:
                        d = date.fromisoformat(ds)
                    except ValueError:
                        return self.send_json({"error": "bad_date"}, 400)
                    return self.send_json(daily(d))
                return self.send_json(daily())
            if p == "/api/daily_month":
                try:
                    y = int(qs.get("year", [""])[0])
                    m = int(qs.get("month", [""])[0])
                except (TypeError, ValueError):
                    return self.send_json({"error": "bad_month"}, 400)
                if not (1 <= m <= 12) or not (1900 <= y <= 2100):
                    return self.send_json({"error": "bad_month"}, 400)
                return self.send_json(daily_month(y, m))
            if p == "/api/wander":
                return self.send_json(wander())
            if p == "/api/moods":
                return self.send_json(MOODS)
            if p == "/api/quotes":
                return self.send_json(
                    {"quotes": [{
                        "id": q.get("id"),
                        "line": q["l"],
                        "author": q["a"],
                        "title": q["t"],
                        "status": q.get("status", ""),
                        "unresolved": bool(q.get("unresolved")),
                    } for q in QUOTES]}
                )
            if p == "/api/quote":
                author = (qs.get("author", [""])[0] or "").strip()
                title = (qs.get("title", [""])[0] or "").strip()
                line = (qs.get("line", [""])[0] or "").strip()
                # 1) id 优先：前端已拿到 pinned id 时直接校验，不再猜标题
                raw_id = (qs.get("id", [""])[0] or "").strip()
                if raw_id:
                    try:
                        pinned = int(raw_id)
                    except (TypeError, ValueError):
                        pinned = 0
                    if pinned:
                        conn = connect()
                        try:
                            r = conn.execute("SELECT id FROM poems WHERE id = ?", (pinned,)).fetchone()
                        finally:
                            conn.close()
                        if r:
                            return self.send_json({"id": r["id"]})

                # 2) 没有 id 时，QUOTE_INDEX 里若有这条名句的 pinned id，也直接使用
                qhit = find_quote(author, title, line)
                if qhit is not None:
                    if qhit.get("id"):
                        return self.send_json({"id": qhit["id"]})
                    if qhit.get("unresolved"):
                        return self.send_json({"error": "quote_unresolved"}, 404)

                # 3) 最后才回退到旧逻辑：篇名解析 / 正文全文搜索
                hit = resolve_poem(author, title) if title else None
                if hit is None and line:
                    segs = [s for s in re.split(r"[，。、；：？！,.;:?!]", line) if len(s.strip()) >= 3]
                    target = max(segs, key=len) if segs else line
                    conn = connect()
                    try:
                        for v in query_variants(target):
                            total, rows = run_fts(conn, "p.id", v, "", [], 0, 1)
                            if rows:
                                hit = rows[0]["id"]
                                break
                        if hit is None:
                            for v in query_variants(target):
                                r = conn.execute(
                                    "SELECT id FROM poems WHERE content LIKE ? ORDER BY featured DESC LIMIT 1",
                                    ("%" + v + "%",),
                                ).fetchone()
                                if r:
                                    hit = r["id"]
                                    break
                    finally:
                        conn.close()
                if hit is None:
                    return self.send_json({"error": "not found"}, 404)
                return self.send_json({"id": hit})
            if p == "/api/random":
                g = (qs.get("genre", ["精选"])[0] or "精选").strip()
                conn = connect()
                try:
                    if g == "精选":
                        r = conn.execute(
                            "SELECT id FROM poems WHERE featured = 1 ORDER BY RANDOM() LIMIT 1"
                        ).fetchone()
                    else:
                        r = conn.execute(
                            "SELECT id FROM poems WHERE genre = ? AND featured = 1 ORDER BY RANDOM() LIMIT 1", (g,)
                        ).fetchone()
                        if not r:
                            r = conn.execute(
                                "SELECT id FROM poems WHERE genre = ? ORDER BY RANDOM() LIMIT 1", (g,)
                            ).fetchone()
                    if not r:
                        return self.send_json({"error": "empty"}, 404)
                    return self.send_json(get_poem(r["id"]))
                finally:
                    conn.close()
            if p == "/api/stats":
                return self.send_json(stats())
            if p == "/api/fav/export":
                return self.send_json(desk_export())
            if p == "/api/favs":
                pid = qs.get("poem_id", [""])[0]
                return self.send_json(fav_list(int(pid) if pid else None))
            if p == "/api/dots":
                pid = qs.get("poem_id", [""])[0]
                return self.send_json(dot_list(int(pid) if pid else None))
            if p == "/api/author":
                name = (qs.get("name", [""])[0] or "").strip()
                page = max(1, int(qs.get("page", ["1"])[0] or 1))
                size = min(96, max(6, int(qs.get("size", ["36"])[0] or 36)))
                genre = (qs.get("genre", [""])[0] or "").strip()
                data = author_page(name, page, size, genre)
                if not data:
                    return self.send_json({"error": "not found"}, 404)
                return self.send_json(data)
            if p == "/api/cipai":
                cp = (qs.get("name", [""])[0] or "").strip()
                if not cp:
                    return self.send_json(cipai_list())
                page = max(1, int(qs.get("page", ["1"])[0] or 1))
                size = min(60, max(6, int(qs.get("size", ["36"])[0] or 36)))
                return self.send_json(cipai_lines(cp, page, size))
            if p == "/api/pair":
                nm = (qs.get("name", [""])[0] or "").strip()
                data = pair_page(nm)
                if data.get("error"):
                    return self.send_json(data, 404)
                return self.send_json(data)
            if p == "/api/pairs":
                return self.send_json({"items": [
                    {"name": n, "era": e, "note": nt, "members": list(ms)} for n, ms, e, nt in PAIRS
                ]})
            if p == "/api/same_title":
                pid = qs.get("poem_id", ["0"])[0]
                return self.send_json(same_title(int(pid) if pid else 0))
            if p == "/api/poem_places":
                pid = qs.get("poem_id", ["0"])[0]
                return self.send_json(poem_places(int(pid) if pid else 0))
            if p == "/api/read_places":
                ids = [x for x in (qs.get("ids", [""])[0] or "").split(",") if x.strip()]
                return self.send_json(read_places(ids))
            if p == "/api/seasons":
                return self.send_json(seasons_index())
            if p == "/api/theme":
                m = theme_index(block=True) or {}
                items = [{"name": k, "n": len(v)} for k, v in m.items()]
                return self.send_json(
                    {"items": items, "total": sum(len(v) for v in m.values())}
                )
            if p == "/api/theme_list":
                nm = (qs.get("name", [""])[0] or "").strip()
                page = int(qs.get("page", ["1"])[0] or 1)
                size = int(qs.get("size", ["36"])[0] or 36)
                return self.send_json(theme_list(nm, page, size))
            if p == "/api/solar":
                m = solar_index(block=True) or {}
                items = [{"name": n, "md": "%d-%02d" % md, "n": len(m.get(n) or [])}
                         for n, md, _k in SOLAR_TERMS]
                return self.send_json({"items": items, "now": solar_now()})
            if p == "/api/solar_list":
                nm = (qs.get("name", [""])[0] or "").strip()
                page = int(qs.get("page", ["1"])[0] or 1)
                size = int(qs.get("size", ["36"])[0] or 36)
                return self.send_json(solar_list(nm, page, size))
            if p == "/api/festivals":
                m = festival_index(block=True) or {}
                out = []
                for name, md, note, _k in FESTIVALS:
                    out.append({
                        "name": name, "md": md, "note": note,
                        "n": len(m.get(name) or []),
                    })
                return self.send_json({"items": out})
            if p == "/api/festival_list":
                nm = (qs.get("name", [""])[0] or "").strip()
                page = int(qs.get("page", ["1"])[0] or 1)
                size = int(qs.get("size", ["36"])[0] or 36)
                return self.send_json(festival_list(nm, page, size))
            if p == "/api/color":
                m = color_index(block=True) or {}
                firsts = [((m.get(name) or [None])[0]) for name, _k, _h in COLORS]
                got = {}
                want = [i for i in firsts if i]
                if want:
                    conn = connect()
                    try:
                        q = "SELECT id, excerpt FROM poems WHERE id IN (%s)" % ",".join("?" * len(want))
                        for r in conn.execute(q, want):
                            got[r["id"]] = sc(r["excerpt"])
                    finally:
                        conn.close()
                out = [
                    {"name": name, "hex": hexv, "n": len(m.get(name) or []), "sample": got.get(fid, "")}
                    for (name, _k, hexv), fid in zip(COLORS, firsts)
                ]
                return self.send_json({"items": out})
            if p == "/api/color_list":
                nm = (qs.get("name", [""])[0] or "").strip()
                page = int(qs.get("page", ["1"])[0] or 1)
                size = int(qs.get("size", ["48"])[0] or 48)
                return self.send_json(color_list(nm, page, size))
            if p == "/api/eras":
                return self.send_json(era_list())
            if p == "/api/era":
                nm = (qs.get("name", [""])[0] or "").strip()
                return self.send_json(era_page(nm))
            if p == "/api/road":
                ra = (qs.get("a", [""])[0] or "").strip()
                rb = (qs.get("b", [""])[0] or "").strip()
                return self.send_json(place_road(ra, rb))
            if p == "/api/place_duo":
                pn = (qs.get("name", [""])[0] or "").strip()
                return self.send_json(place_duo(pn))
            if p == "/api/place":
                pl = (qs.get("name", [""])[0] or "").strip()
                if not pl:
                    return self.send_json(place_list())
                page = max(1, int(qs.get("page", ["1"])[0] or 1))
                size = min(60, max(6, int(qs.get("size", ["36"])[0] or 36)))
                return self.send_json(place_lines(pl, page, size))
            if p == "/api/same_imagery":
                try:
                    pid = int(qs.get("poem_id", ["0"])[0] or 0)
                except ValueError:
                    pid = 0
                return self.send_json(same_imagery(pid))
            if p == "/api/imagery":
                w = (qs.get("w", [""])[0] or "").strip()
                if not w:
                    return self.send_json(imagery_list())
                page = max(1, int(qs.get("page", ["1"])[0] or 1))
                size = min(60, max(6, int(qs.get("size", ["30"])[0] or 30)))
                return self.send_json(imagery_lines(w, page, size))
            if p in ("/", "/index.html"):
                return self.send_file(os.path.join(STATIC, "index.html"), "text/html; charset=utf-8")
            if p == "/style.css":
                return self.send_file(os.path.join(STATIC, "style.css"), "text/css; charset=utf-8")
            if p == "/app.js":
                return self.send_file(os.path.join(STATIC, "app.js"), "application/javascript; charset=utf-8")
            if p == "/boot.js":
                return self.send_file(os.path.join(STATIC, "boot.js"), "application/javascript; charset=utf-8")
            if p == "/data/scenes.json":
                fp = os.path.join(STATIC, "data", "scenes.json")
                if os.path.exists(fp):
                    return self.send_file(fp, "application/json; charset=utf-8")
            if p == "/data/poem_routes.json":
                fp = os.path.join(STATIC, "data", os.path.basename(p))
                if os.path.exists(fp):
                    return self.send_file(fp, "application/json; charset=utf-8")
            if p == "/card.js":
                return self.send_file(os.path.join(STATIC, "card.js"), "application/javascript; charset=utf-8")
            if p in (
                "/paper.jpg", "/mountains2.png", "/tower.png", "/boat.png", "/wall.png",
                "/paper-authored.jpg", "/mountains2-alpha.png", "/mountains-alpha.png",
                "/map-mtn.png", "/map-boat.png", "/map-geese.png", "/map-bamboo.png",
                "/map-willow.png", "/map-bell.png",
            ):
                name = p.lstrip("/")
                fp = os.path.join(STATIC, name)
                if os.path.exists(fp):
                    ctype = "image/jpeg" if name.endswith(".jpg") else "image/png"
                    return self.send_file(fp, ctype)
            if p.startswith("/papers/"):
                rel = p[len("/papers/"):]
                parts = [x for x in rel.split("/") if x and x not in (".", "..")]
                name = parts[-1] if parts else ""
                fp = os.path.join(STATIC, "papers", *parts)
                if os.path.exists(fp):
                    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
                    ctype = {"webp": "image/webp", "jpg": "image/jpeg",
                             "jpeg": "image/jpeg", "png": "image/png"}.get(ext)
                    if ctype:
                        return self.send_file(fp, ctype)
            if p.startswith("/scenes/"):
                rel = p[len("/scenes/"):]
                parts = [x for x in rel.split("/") if x and x not in (".", "..")]
                name = parts[-1] if parts else ""
                fp = os.path.join(STATIC, "scenes", *parts)
                if os.path.exists(fp):
                    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
                    ctype = {
                        "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg",
                        "webp": "image/webp",
                    }.get(ext)
                    if ctype:
                        return self.send_file(fp, ctype)
            if p.startswith("/fonts/"):
                # 字体目录下既有旧的整字 ttf，也有按 unicode-range 切的 woff2 子集，
                # 还有一份 @font-face 的 css；按扩展名给对 MIME，浏览器才肯用。
                rel = p[len("/fonts/"):]
                parts = [x for x in rel.split("/") if x and x not in (".", "..")]
                fp = os.path.join(STATIC, "fonts", *parts)
                ext = rel.rsplit(".", 1)[-1].lower() if "." in rel else ""
                ctype = {
                    "css": "text/css; charset=utf-8",
                    "woff2": "font/woff2",
                    "woff": "font/woff",
                    "ttf": "font/ttf",
                    "otf": "font/otf",
                }.get(ext)
                if ctype and os.path.isfile(fp):
                    return self.send_file(fp, ctype)
            if p == "/favicon.ico":
                fp = os.path.join(STATIC, "favicon.ico")
                if os.path.exists(fp):
                    return self.send_file(fp, "image/x-icon")
            return self.send_json({"error": "not found"}, 404)
        except BrokenPipeError:
            return
        except Exception as e:
            try:
                return self.send_json({"error": str(e)}, 500)
            except Exception:
                return

    def do_POST(self):
        u = urlparse(self.path)
        p = u.path
        try:
            length = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(length) if length else b"{}"
            try:
                payload = json.loads(raw.decode("utf-8") or "{}")
            except Exception:
                payload = {}
            if p in ("/api/fav", "/api/fav/remove"):
                poem_id = int(payload.get("poem_id") or 0)
                line = payload.get("line") or ""
                if p == "/api/fav":
                    res = fav_add(poem_id, line)
                    if not res:
                        return self.send_json({"error": "bad request"}, 400)
                    return self.send_json(res)
                return self.send_json(fav_remove(poem_id, line))
            if p == "/api/fav/import":
                return self.send_json(desk_import(payload))
            if p == "/api/fav/note":
                return self.send_json(
                    fav_set_note(
                        int(payload.get("poem_id") or 0),
                        payload.get("line") or "",
                        payload.get("note") or "",
                    )
                )
            if p == "/api/dot":
                return self.send_json(
                    dot_set(
                        int(payload.get("poem_id") or 0),
                        payload.get("line") or "",
                        bool(payload.get("on")),
                    )
                )
            if p == "/api/card/save":
                data = payload.get("data") or ""
                name = (payload.get("name") or "card.png").strip()
                if not data.startswith("data:image/png;base64,"):
                    return self.send_json({"error": "bad image"}, 400)
                try:
                    raw_png = base64.b64decode(data.split(",", 1)[1])
                except Exception:
                    return self.send_json({"error": "bad base64"}, 400)
                if len(raw_png) > 16 * 1024 * 1024 or len(raw_png) < 1000:
                    return self.send_json({"error": "bad size"}, 400)
                safe = re.sub(r'[\\/:*?"<>|\r\n\t]', "", name) or "card.png"
                if not safe.lower().endswith(".png"):
                    safe += ".png"
                out_dir = os.path.join(ROOT, "exports")
                os.makedirs(out_dir, exist_ok=True)
                fp = os.path.join(out_dir, safe)
                if os.path.exists(fp):
                    stem, ext = os.path.splitext(safe)
                    i = 2
                    while os.path.exists(os.path.join(out_dir, "%s-%d%s" % (stem, i, ext))):
                        i += 1
                    fp = os.path.join(out_dir, "%s-%d%s" % (stem, i, ext))
                with open(fp, "wb") as f:
                    f.write(raw_png)
                return self.send_json({"ok": True, "path": fp, "name": os.path.basename(fp)})
            if p == "/api/reveal":
                fp = (payload.get("path") or "").strip()
                if fp and os.path.isfile(fp):
                    subprocess.Popen('explorer /select,"%s"' % os.path.normpath(fp))
                    return self.send_json({"ok": True})
                return self.send_json({"error": "not found"}, 404)
            return self.send_json({"error": "not found"}, 404)
        except BrokenPipeError:
            return
        except Exception as e:
            try:
                return self.send_json({"error": str(e)}, 500)
            except Exception:
                return


if __name__ == "__main__":
    print(f"诗屿 running at http://127.0.0.1:{PORT}")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()

