# -*- coding: utf-8 -*-
"""用户数据：收藏、批注、圈点与案头备份。

这些数据存在 %LOCALAPPDATA%\\ShiYu\\favorites.db，和诗词库分开；
server.py 只保留同名包装函数，HTTP 路由不用关心 SQL。
"""
import sqlite3
from datetime import datetime


class FavoritesStore:
    def __init__(self, db_path, poem_lookup, clean_title, simplify):
        self.db_path = db_path
        self.poem_lookup = poem_lookup
        self.clean_title = clean_title
        self.simplify = simplify

    def conn(self):
        conn = sqlite3.connect(self.db_path, timeout=5)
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

    def set_note(self, poem_id, line, note):
        line = (line or "").strip()
        if not poem_id or not line:
            return {"error": "bad request"}
        note = (note or "").strip()[:400]
        conn = self.conn()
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

    def add(self, poem_id, line):
        line = (line or "").strip()
        if not poem_id or not line:
            return None
        poem = self.poem_lookup(poem_id)
        if not poem:
            return None
        conn = self.conn()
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

    def remove(self, poem_id, line):
        conn = self.conn()
        try:
            conn.execute("DELETE FROM favorites WHERE poem_id = ? AND line = ?", (poem_id, line.strip()))
            conn.commit()
            return {"ok": True}
        finally:
            conn.close()

    def list(self, poem_id=None):
        conn = self.conn()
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
                it["title"] = self.clean_title(self.simplify(r["title"])) if r["title"] else r["title"]
                it["author"] = self.simplify(r["author"])
                items.append(it)
            return {
                "items": items,
                "total": len(rows),
            }
        finally:
            conn.close()

    def set_dot(self, poem_id, line, on):
        """圈点：只留一个朱点，不占用喜欢，也不要求先写批注。"""
        line = (line or "").strip()
        if not poem_id or not line:
            return {"error": "bad request"}
        conn = self.conn()
        try:
            if on:
                poem = self.poem_lookup(poem_id)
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

    def dots(self, poem_id=None):
        conn = self.conn()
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
                it["title"] = self.clean_title(self.simplify(r["title"])) if r["title"] else r["title"]
                it["author"] = self.simplify(r["author"])
                items.append(it)
            return {"items": items, "total": len(rows)}
        finally:
            conn.close()

    def export_desk(self):
        conn = self.conn()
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

    def import_desk(self, payload):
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
        conn = self.conn()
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
                poem = self.poem_lookup(poem_id) if poem_id and line else None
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
                poem = self.poem_lookup(poem_id) if poem_id and line else None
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
