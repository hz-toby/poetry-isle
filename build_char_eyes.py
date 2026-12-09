# -*- coding: utf-8 -*-
"""生成「字谱」数据：二十四字，每字一主句，另收同字句。

用法：
    python build_char_eyes.py

数据只取库内已有诗句：主句人工指定，其余从名句与 featured 诗中挑，
按作者、篇目去重，不做任何拼接或改写。
"""
import json
import os
import re
import sqlite3

from zhconv import convert

ROOT = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(ROOT, "data", "poetry.db")
QUOTES = os.path.join(ROOT, "static", "data", "quotes.json")
OUT = os.path.join(ROOT, "static", "data", "char_eyes.json")


def sc(text):
    return convert(text or "", "zh-cn").translate(str.maketrans({"翦": "剪", "牀": "床"}))


def norm(text):
    return "".join(ch for ch in (text or "") if ch.strip() and ch not in "，。、；：？！「」『』（）《》〈〉—…·,.;:?!\"'()[]")


def plain_len(text):
    return len(re.sub(r"[^\u4e00-\u9fff]", "", text or ""))


TITLE_PREFIXES = (
    "郊庙歌辞", "燕射歌辞", "鼓吹曲辞", "横吹曲辞", "相和歌辞", "清商曲辞",
    "舞曲歌辞", "琴曲歌辞", "杂曲歌辞", "近代曲辞", "杂歌谣辞", "新乐府辞",
)
AUTHOR_FIX = {"后主煜": "李煜", "不详": "无名氏", "张": ""}
EXCLUDE_LINES = {
    "气蒸云梦泽，波撼岳阳城。",  # 云梦泽是地名，不是「梦」
    "郁孤台下清江水。",          # 郁孤台是地名，不是「孤」
}


def clean_title(t):
    t = re.sub(r"\s+", " ", sc(t)).strip()
    t = t.replace("联句句", "联句")
    for p in TITLE_PREFIXES:
        if t.startswith(p):
            rest = t[len(p):].lstrip(" ·　/　")
            if rest:
                t = rest
                break
    if t.startswith("句"):
        rest = t[1:].strip()
        return "句·" + re.sub(r"\s+", "", rest) if rest else "残句"
    if t in ("", "佚名"):
        return "残句"
    # 组诗尾码统一成「·其一 / ·其二」，别留下半截空格。
    t = re.sub(
        r"\s+(其?[一二三四五六七八九十百]+)$",
        lambda m: "·" + ("其" if not m.group(1).startswith("其") else "") + m.group(1),
        t,
    )
    t = re.sub(r"\s+·", "·", t)
    return t[:26] + "…" if len(t) > 26 else t


# 二十四字：按「独、空、寒、远……」的呼吸排，不按拼音。
CHARS = [
    "独", "空", "寒", "远", "孤", "闲",
    "静", "深", "暗", "残", "斜", "尽",
    "生", "归", "愁", "醉", "梦", "忽",
    "直", "断", "还", "知", "惜", "疑",
]

GLOSS = {
    "独": "一个人，也是一整个世界",
    "空": "空出来的地方，才装得下回声",
    "寒": "冷到极处，反而清醒",
    "远": "望不到的地方，才叫远方",
    "孤": "一个人站着，天地就大了",
    "闲": "无事时，才听得见时间",
    "静": "声音退尽，万物现身",
    "深": "往里走，才见层次",
    "暗": "看不见的，先在心里亮",
    "残": "缺了一角，仍有光",
    "斜": "不端正的角度，才有余味",
    "尽": "到了尽头，才肯回头",
    "生": "从旧处，生出新意",
    "归": "所有远行，最后都回到一个字",
    "愁": "说不清的，都交给这个字",
    "醉": "把清醒暂时借给天地",
    "梦": "醒着不能去的地方",
    "忽": "诗最会写的一瞬间",
    "直": "不拐弯的力量",
    "断": "断开的地方，风进来了",
    "还": "兜了一圈，又回到原处",
    "知": "知道之后，反而无话",
    "惜": "舍不得，才写得深",
    "疑": "将信将疑，诗意拐弯",
}

NOTE = {
    "独": "天地都退开，只剩这一人、一舟、一竿雪。",
    "空": "山空了，才听见人语；楼空了，才看见江流。",
    "寒": "寒不是温度，是诗里忽然收紧的那一下。",
    "远": "目送不到尽头，诗就从那里开始。",
    "孤": "孤不是少，是把周围的空也算了进来。",
    "闲": "闲下来，桂花落地的声音才进得来。",
    "静": "静不是没有声音，是声音都落回了原处。",
    "深": "深是时间和草木一起长出来的。",
    "暗": "暗处藏香、藏路，也藏一个还没说出口的人。",
    "残": "残月、残红、残局，都是诗不肯收尾的地方。",
    "斜": "斜是光的角度，也是心思偏出去的那一点。",
    "尽": "尽处有长江、有落日，也有一杯还没喝完的酒。",
    "生": "生是草从灰里长出来，也是人从梦里醒过来。",
    "归": "归期未定，归心先到了。",
    "愁": "愁不是一种情绪，是一江春水向东流。",
    "醉": "醉里挑灯看剑，醉卧沙场听歌。",
    "梦": "梦是诗的另一个入口，也是出口。",
    "忽": "忽如一夜春风来，忽然就换了人间。",
    "直": "孤烟直上，飞流直下，都是不肯回头的写法。",
    "断": "断处不是结束，是让读者停一下。",
    "还": "还乡、还愿、还一杯酒，都是把路走成一个圆。",
    "知": "知是春江水暖，也是欲辨已忘言。",
    "惜": "惜春、惜别、惜一句还没说完的话。",
    "疑": "疑是地上霜，也是山重水复处忽然看见的村。",
}

# 主句：人工挑一句最能定住这个字的，poem_id 与原文都在库中。
MAIN = {
    "独": (345143, "孤舟蓑笠翁，独钓寒江雪。"),
    "空": (311962, "空山新雨后，天气晚来秋。"),
    "寒": (180758, "墙角数枝梅，凌寒独自开。"),
    "远": (345181, "孤帆远影碧空尽，唯见长江天际流。"),
    "孤": (307852, "大漠孤烟直，长河落日圆。"),
    "闲": (345200, "人闲桂花落，夜静春山空。"),
    "静": (333290, "缺月挂疏桐，漏断人初静。"),
    "深": (312036, "国破山河在，城春草木深。"),
    "暗": (199795, "疏影横斜水清浅，暗香浮动月黄昏。"),
    "残": (333391, "今宵酒醒何处？杨柳岸，晓风残月。"),
    "斜": (275794, "远上寒山石径斜，白云生处有人家。"),
    "尽": (312046, "无边落木萧萧下，不尽长江滚滚来。"),
    "生": (312008, "野火烧不尽，春风吹又生。"),
    "归": (311841, "君问归期未有期，巴山夜雨涨秋池。"),
    "愁": (298334, "问君能有几多愁？恰似一江春水向东流。"),
    "醉": (311934, "醉卧沙场君莫笑，古来征战几人回。"),
    "梦": (315703, "醉里挑灯看剑，梦回吹角连营。"),
    "忽": (345149, "忽如一夜春风来，千树万树梨花开。"),
    "直": (310467, "飞流直下三千尺，疑是银河落九天。"),
    "断": (298313, "剪不断，理还乱，是离愁，别是一般滋味在心头。"),
    "还": (180942, "春风又绿江南岸，明月何时照我还。"),
    "知": (312065, "海内存知己，天涯若比邻。"),
    "惜": (312090, "劝君莫惜金缕衣，劝君惜取少年时。"),
    "疑": (312139, "床前看月光，疑是地上霜。"),
}


def bad_line(text):
    if not text or "□" in text or "�" in text:
        return True
    if "[" in text or "]" in text:
        return True
    for token in ("无正文", "诗题", "存目", "缺", "佚"):
        if token in text:
            return True
    return False


def make_item(pid, line, author, title, dynasty):
    author = AUTHOR_FIX.get(sc(author), sc(author)) or "佚名"
    return {
        "id": int(pid),
        "line": line.strip(),
        "author": author,
        "title": clean_title(title),
        "dynasty": sc(dynasty),
    }


def main():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row

    quotes = json.load(open(QUOTES, encoding="utf-8")).get("quotes", [])
    quote_by_id = {}
    for q in quotes:
        if q.get("id"):
            quote_by_id.setdefault(int(q["id"]), []).append(sc(q.get("l", "")))

    featured = {}
    for r in conn.execute("SELECT id,title,author,dynasty,content FROM poems WHERE featured=1"):
        lines = [x.strip() for x in (r["content"] or "").split("\n") if x.strip()]
        for line in lines:
            if plain_len(line) >= 4:
                featured.setdefault(int(r["id"]), []).append(sc(line))

    out = []
    for ch in CHARS:
        pid, wanted = MAIN[ch]
        row = conn.execute(
            "SELECT id,title,author,dynasty,content FROM poems WHERE id=?", (pid,)
        ).fetchone()
        if not row:
            raise SystemExit("主句诗 id 不存在：%s %s" % (ch, pid))
        content = sc(row["content"])
        wanted_norm = norm(wanted)
        main_line = ""
        for line in [x.strip() for x in content.split("\n") if x.strip()]:
            if norm(line) == wanted_norm:
                main_line = line
                break
        if not main_line:
            for line in [x.strip() for x in content.split("\n") if x.strip()]:
                if ch in line:
                    main_line = line
                    break
        if not main_line:
            raise SystemExit("主句找不到：%s %s" % (ch, wanted))

        main_item = make_item(row["id"], main_line, row["author"], row["title"], row["dynasty"])
        seen = {norm(main_line)}
        picked = [main_item]

        # 名句优先，其次 featured；同一句、同一首诗只取一次。
        def add_item(cand):
            if len(picked) >= 8:
                return
            if not cand or bad_line(cand["line"]) or ch not in cand["line"]:
                return
            if cand["line"].strip() in EXCLUDE_LINES:
                return
            if not cand["author"] or len(cand["author"]) < 2:
                return
            if not (4 <= plain_len(cand["line"]) <= 36):
                return
            key = norm(cand["line"])
            if key in seen or any(x["id"] == cand["id"] for x in picked):
                return
            seen.add(key)
            picked.append(cand)

        for q in quotes:
            qid = q.get("id")
            if not qid:
                continue
            qline = sc(q.get("l", ""))
            if ch not in qline:
                continue
            qr = conn.execute(
                "SELECT id,title,author,dynasty FROM poems WHERE id=?", (int(qid),)
            ).fetchone()
            if qr:
                add_item(make_item(qr["id"], qline, qr["author"], qr["title"], qr["dynasty"]))

        # 先长句后短句，避免同一位作者连续占满；篇目去重已在 add_item 里。
        candidates = []
        for fid, lines in featured.items():
            fr = conn.execute(
                "SELECT id,title,author,dynasty FROM poems WHERE id=?", (fid,)
            ).fetchone()
            if not fr:
                continue
            for line in lines:
                if ch in line:
                    candidates.append(make_item(fr["id"], line, fr["author"], fr["title"], fr["dynasty"]))
        candidates.sort(key=lambda x: (abs(plain_len(x["line"]) - 7), x["id"]))
        author_seen = {x["author"] for x in picked}
        for cand in candidates:
            if len(picked) >= 8:
                break
            if cand["author"] in author_seen and len(picked) < 7:
                continue
            before = len(picked)
            add_item(cand)
            if len(picked) > before:
                author_seen.add(cand["author"])

        # 若作者限制导致不足，再放开补满。
        for cand in candidates:
            if len(picked) >= 8:
                break
            add_item(cand)

        out.append({
            "char": ch,
            "gloss": GLOSS[ch],
            "note": NOTE[ch],
            "main": picked[0],
            "lines": picked[1:],
        })

    conn.close()
    data = {
        "version": 191,
        "count": len(out),
        "chars": out,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print("wrote", OUT, "chars", len(out), "lines", sum(1 + len(x["lines"]) for x in out))
    for x in out:
        print(x["char"], 1 + len(x["lines"]), x["main"]["line"], "|", x["main"]["author"])


if __name__ == "__main__":
    main()
