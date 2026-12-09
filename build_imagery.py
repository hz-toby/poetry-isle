# -*- coding: utf-8 -*-
"""从 poetry.db 抽诗句，建意象索引 data/imagery.db。

每词保留名篇优先的前 LIMIT_PER_WORD 句；word_counts 记全库真实命中数。
按 featured DESC 顺序扫全表，命中数到上限就跳过，不再写中间表再裁剪。
"""
import os
import sqlite3
import time

from zhconv import convert

ROOT = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(ROOT, "data", "poetry.db")
OUT = os.path.join(ROOT, "data", "imagery.db")
LIMIT_PER_WORD = 4000

GROUPS = {
    "天象": "月 星 云 风 雨 雪 霜 露 霞 雾 日 虹 斗 辰 晖 阳",
    "山水": "山 水 江 河 湖 海 溪 泉 舟 桥 关 岸 洲 涧 塘 池 浦 汀 峰 岭 岩 石",
    "草木": "花 柳 梅 竹 松 桃 菊 荷 草 莲 杏 兰 桂 苔 苇 芦 枫 梧 桑 杨 榆",
    "动物": "雁 鹤 鸥 鸦 蝉 马 猿 鱼 蝶 燕 莺",
    "器物": "酒 茶 琴 笛 箫 剑 灯 烛 扇 帘 楼 窗 镜 书 墨 砚 棋 钟 鼓 寺 塔",
    "时令": "春 夏 秋 冬 夜 晓 晨 暮 昏",
    "情思": "愁 梦 泪 醉 归 别 老 思 恨 怨 孤",
}
WORDS = []
GROUP_OF = {}
for _g, _s in GROUPS.items():
    for _w in _s.split():
        if _w not in WORDS:
            WORDS.append(_w)
            GROUP_OF[_w] = _g

# 全部是单字词：反过来按字命中，一句只扫一遍
CHAR_SET = set()
for _w in WORDS:
    CHAR_SET.update(_w)

HARD = "。？！；?!"


def s2(t):
    return convert(t or "", "zh-cn")


def split_lines(content):
    """先按句号切出整联；整联超过 26 字再按逗号拆开。"""
    for raw in (content or "").split("\n"):
        buf = []
        for ch in raw:
            if ch in HARD:
                seg = "".join(buf).strip()
                if len(seg) >= 2:
                    yield from _maybe_split(seg)
                buf = []
            else:
                buf.append(ch)
        seg = "".join(buf).strip()
        if len(seg) >= 2:
            yield from _maybe_split(seg)


def _maybe_split(seg):
    if len(seg) <= 26:
        yield seg
        return
    buf = []
    for ch in seg:
        if ch in "，,、；;":
            part = "".join(buf).strip()
            if len(part) >= 2:
                yield part
            buf = []
        else:
            buf.append(ch)
    part = "".join(buf).strip()
    if len(part) >= 2:
        yield part


def main():
    t0 = time.time()
    tmp = OUT + ".tmp"
    for p in (tmp,):
        if os.path.exists(p):
            os.remove(p)
    out = sqlite3.connect(tmp)
    cur = out.cursor()
    cur.execute("PRAGMA journal_mode = OFF")
    cur.execute("PRAGMA synchronous = OFF")
    cur.execute(
        """
        CREATE TABLE imagery (
          word TEXT NOT NULL,
          poem_id INTEGER NOT NULL,
          text TEXT NOT NULL,
          author TEXT,
          title TEXT,
          genre TEXT,
          featured INTEGER DEFAULT 0
        )
        """
    )

    src = sqlite3.connect(DB)
    src.row_factory = sqlite3.Row
    rows = src.execute(
        "SELECT id,title,author,genre,content,featured FROM poems "
        "ORDER BY featured DESC, id"
    )

    keep = dict.fromkeys(WORDS, 0)   # 已写入条数
    total = dict.fromkeys(WORDS, 0)  # 全库真实命中数
    batch = []
    n_poem = 0
    for r in rows:
        n_poem += 1
        author = s2(r["author"])
        title = s2(r["title"])
        featured = r["featured"] or 0
        for seg in split_lines(r["content"]):
            plain = s2(seg)
            hit = CHAR_SET.intersection(plain)
            if not hit:
                continue
            for w in hit:
                total[w] += 1
                if keep[w] < LIMIT_PER_WORD:
                    keep[w] += 1
                    batch.append((w, r["id"], plain, author, title, r["genre"], featured))
        if len(batch) >= 20000:
            cur.executemany("INSERT INTO imagery VALUES (?,?,?,?,?,?,?)", batch)
            out.commit()
            batch = []
        if n_poem % 50000 == 0:
            print("已处理", n_poem, "首", round(time.time() - t0, 1), "s", flush=True)
    if batch:
        cur.executemany("INSERT INTO imagery VALUES (?,?,?,?,?,?,?)", batch)
        out.commit()

    print("建索引…", round(time.time() - t0, 1), "s", flush=True)
    cur.execute("CREATE INDEX idx_imagery_word ON imagery(word, featured DESC)")

    cur.execute("CREATE TABLE word_counts (word TEXT PRIMARY KEY, n INTEGER, g TEXT)")
    cur.executemany(
        "INSERT INTO word_counts VALUES (?,?,?)",
        [(w, total[w], GROUP_OF[w]) for w in WORDS],
    )
    out.commit()

    n = cur.execute("SELECT COUNT(*) FROM imagery").fetchone()[0]
    print("入库诗句", n, "| 词数", len(WORDS), "| 用时", round(time.time() - t0, 1), "s")
    for w, c in sorted(total.items(), key=lambda x: -x[1])[:10]:
        print("  ", w, c)
    out.close()
    src.close()

    if os.path.exists(OUT):
        os.remove(OUT)
    os.replace(tmp, OUT)
    print("已写入", OUT, os.path.getsize(OUT) // 1024 // 1024, "MB")


if __name__ == "__main__":
    main()
