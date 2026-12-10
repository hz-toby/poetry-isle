# -*- coding: utf-8 -*-
"""诗屿 smoke test：静态资源、字体、诗人落款与打包产物。

用法：
    python smoke_test.py
    python smoke_test.py --port 8390
    python smoke_test.py --port 8390 --wait 20

退出码：0 全部通过；1 有检查失败；2 服务未启动。
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
BASE = "http://127.0.0.1:8390"

APP_MODULES = (
    "app-core.js", "app-library.js", "app-home.js", "app-almanac.js",
    "app-atlas.js", "app-reader.js", "app-search.js", "app-route.js",
    "app-desk.js", "app-boot.js",
)


def read_app_source():
    """按 index.html 的顺序拼回前端源码，供 Node 纯函数测试。"""
    parts = []
    for name in APP_MODULES:
        path = os.path.join(ROOT, "static", "js", name)
        with open(path, encoding="utf-8") as f:
            parts.append(f.read())
    return "\n".join(parts)

EXPECTED_PLACES = [
    "长安", "洛阳", "汴京", "太原", "幽燕", "齐鲁", "塞外", "凉州",
    "巴蜀", "三峡", "江州", "襄阳", "潇湘", "桃源", "淮南", "金陵",
    "江南", "岭南", "桂林",
]


class CheckFailed(AssertionError):
    pass


def fetch(path, timeout=8):
    """Return (status, headers, body)；404 也正常返回，便于断言。"""
    req = urllib.request.Request(
        BASE + path,
        headers={
            "User-Agent": "ShiYu-smoke/1.0",
            "Cache-Control": "no-cache",
            "Pragma": "no-cache",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.headers, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers, e.read()


def get_json(path):
    status, headers, body = fetch(path)
    if status != 200:
        raise CheckFailed("%s 返回 %s，期望 200" % (path, status))
    try:
        return json.loads(body.decode("utf-8"))
    except Exception as e:
        raise CheckFailed("%s 不是合法 JSON：%s" % (path, e))


def require(condition, message):
    if not condition:
        raise CheckFailed(message)


def wait_server(seconds):
    deadline = time.time() + seconds
    last = ""
    while time.time() < deadline:
        try:
            status, _, _ = fetch("/", timeout=1.5)
            if status == 200:
                return True
            last = "HTTP %s" % status
        except Exception as e:
            last = str(e)
        time.sleep(0.4)
    print("服务未就绪：%s（%s）" % (BASE, last))
    return False


def check_index():
    status, headers, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    text = body.decode("utf-8")
    require("诗屿" in text, "首页缺少「诗屿」")
    require(re.search(r'/style\.css\?v=\d+', text), "style.css 缺少版本号")
    require(re.search(r'/js/app-core\.js\?v=\d+', text), "app.js 缺少版本号")
    require(re.search(r'/fonts/brush\.css\?v=\d+', text), "brush.css 缺少版本号")
    require(re.search(r'/fonts/author/author\.css\?v=\d+', text), "author.css 缺少版本号")
    require('id="aSigYears"' in text, "诗人页缺少生卒年节点 aSigYears")
    require('id="aSigDot2"' in text, "诗人页缺少第二个分隔点 aSigDot2")


def check_v173_edges():
    """v173：页边题识四事——换句、节气枝、读迹、案头墨卷。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ('id="pageEdge"', 'id="pageEdgeTrail"', 'id="pageEdgeTerm"', 'data-season="winter"'):
        require(needle in index, "index.html 缺少 v173 页边节点：%s" % needle)

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("function renderEdgeTrail", "function inkPhraseFromCard", "function applySolarTerm",
                   "function renderInkScroll", "shiyu.inkTrail", "SEASON_TERMS", "inkRibbonPath",
                   "scene-mine-plum-bamboo-ink.webp"):
        require(needle in js, "app.js 缺少 v173 契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (".page-edge-trail", ".page-edge-dot", ".ink-scroll", ".ink-scroll-scene",
                   ".ink-scene-art", ".ink-scene-bamboo", ".ink-scene-seal",
                   '#pageEdge[data-season="spring"]'):
        require(needle in css, "style.css 缺少 v173 契约：%s" % needle)
    status, _, image = fetch("/scenes/scene-mine-plum-bamboo-ink.webp")
    require(status == 200, "案头墨卷素材返回 %s" % status)
    require(image[:4] == b"RIFF" and image[8:12] == b"WEBP", "案头墨卷不是 WebP")


def check_v177_five():
    """v177：案头四季、花上有主、页边随诗、墨批、读迹入舆图。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ('id="readerBranch"', 'id="readerBranchTerm"'):
        require(needle in index, "index.html 缺少 v177 页边枝节点：%s" % needle)

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in (
        "const INK_SEASON_ART", "scene-mine-spring-ink.webp", "scene-mine-summer-ink.webp",
        "scene-mine-autumn-ink.webp", "ink-scene-node", "function branchFromPoem",
        "function applyPoemBranch", "poem-margin", "function openPoemNoteEditor",
        "map-read-seal", "/api/read_places",
    ):
        require(needle in js, "app.js 缺少 v177 契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (
        ".ink-scene-node", '#pageEdge[data-branch="lotus"]', ".reader-branch",
        ".poem-margin", ".map-read-seal", ".map-read-legend",
    ):
        require(needle in css, "style.css 缺少 v177 契约：%s" % needle)

    for path in (
        "/scenes/scene-mine-spring-ink.webp",
        "/scenes/scene-mine-summer-ink.webp",
        "/scenes/scene-mine-autumn-ink.webp",
    ):
        status, _, image = fetch(path)
        require(status == 200, "%s 返回 %s" % (path, status))
        require(image[:4] == b"RIFF" and image[8:12] == b"WEBP", "%s 不是 WebP" % path)
    status, _, image = fetch("/scenes/scene-lotus.png")
    require(status == 200, "scene-lotus.png 返回 %s" % status)
    require(image[:8] == b"\x89PNG\r\n\x1a\n", "scene-lotus.png 不是 PNG")

    data = get_json("/api/read_places?ids=333298,333305,333308")
    items = data.get("items") or []
    require(len(items) == 3, "读迹入舆图只回 %d 首，期望 3" % len(items))
    require(any("长安" in (x.get("places") or []) for x in items),
            "读迹入舆图缺长安落点")

    fav = get_json("/api/favs?poem_id=2702")
    require("notes" in fav and isinstance(fav["notes"], dict), "诗页批注接口缺 notes 字典")


def check_v178_four():
    """v178：晨昏换光、朱点圈点、花上读句。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require("style.css?v=" in index and "/js/app-core.js?v=" in index,
            "index.html 缺少样式/脚本缓存号")

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in (
        "DAYPART_LABELS", "function syncDaypart", "function scrollReaderToLine",
        "function loadDots", "/api/dot", "dotBtn",
    ):
        require(needle in js, "app.js 缺少 v178 契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (
        ".ink-scroll-day", 'body[data-daypart="dusk"]', ".poem-dot-btn",
        ".dot-card",
    ):
        require(needle in css, "style.css 缺少 v178 契约：%s" % needle)

    fav = get_json("/api/favs?poem_id=2702")
    require("dots" in fav and isinstance(fav["dots"], list), "诗页接口缺 dots 列表")
    dots = get_json("/api/dots")
    require("items" in dots and isinstance(dots["items"], list), "圈点接口缺 items")


def check_v184_reads():
    """v184：四扇门固定为展卷、访书、卧游、伏案；v181 墨尽印现不退化。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require("style.css?v=250" in index and "/js/app-core.js?v=250" in index,
            "index.html 未切到 v247 缓存号")

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in (
        "map-ink-trail-layer", "map-ink-wash", "playInkTrail",
        "is-seal-pending", "is-seal-in", "--seal-delay", "map-read-drop-b",
        "prefers-reduced-motion",
        "const total = 550 * (route.length - 1) + 1800 + 520",
        '"展卷"', '"访书"', '"卧游"', '"伏案"', "door-read", "door-use",
    ):
        require(needle in js, "app.js 缺少 v184 契约：%s" % needle)
    for banned in ("map-read-path", "map-read-line-layer", "playReadPath",
                   "mapDropSeal", "is-route-head"):
        require(banned not in js, "app.js 仍残留旧行线或旧印：%s" % banned)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (
        ".map-ink-wash", ".map-ink-trail-layer", "mapInkWash",
        ".map-read-seal.is-seal-pending", ".map-read-seal.is-seal-in",
        "mapSealPress", "prefers-reduced-motion", ".map-read-drop-b",
        ".door-use",
    ):
        require(needle in css, "style.css 缺少 v184 契约：%s" % needle)
    for banned in ("map-read-path", "map-read-line-layer", "mapReadSealBreath",
                   "mapDropSeal", "is-route-head"):
        require(banned not in css, "style.css 仍残留旧行线或旧印：%s" % banned)

    status, headers, _ = fetch("/scenes/ink-drop-mask.webp")
    require(status == 200, "读迹墨晕贴图返回 %s" % status)
    require("image/webp" in (headers.get("Content-Type") or ""),
            "读迹墨晕贴图 MIME 不是 image/webp")


def check_v185_paintings():
    """v185：诗题旁小画、名句半幅、色笺、案头三物。"""
    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in (
        "function readerPaintingFor", "READER_PAINTING_WORDS", "is-borrowed",
        "function quotePaintingFor", "quote-seal",
        "const COLOR_HEX", "cc-index", "lc-mark",
        "function deskBookmark", "function deskPressedFlower", "function deskUnfinishedLetter",
        "desk-ledger", "desk-bookmark",
    ):
        require(needle in js, "app.js 缺少 v185 契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (
        ".reader-head", ".reader-scene.reader-painting", ".reader-painting::after",
        ".quote-art", ".quote-body", ".grid.color-mode .color-card", ".cc-name::after",
        ".grid.colorline-mode .line-card", ".desk-things", ".desk-bookmark",
        ".desk-pressed", ".desk-letter", ".desk-ledger-row",
    ):
        require(needle in css, "style.css 缺少 v185 契约：%s" % needle)

    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require('class="reader-scene reader-painting"' in index,
            "index.html 的 rScene 未改成诗题旁小画")
    require('class="reader-head"' in index, "index.html 缺少 reader-head 题画行")


def check_v186_reader_layers():
    """v186：诗眼、物候小谱、纸上的天气。"""
    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in (
        "const POEM_EYES", "function poemEyeFor", "function applyPoemEye",
        "function readerSpecimenFor", "function renderReaderSpecimen",
        "function readerWeatherFor", "function renderReaderWeather",
        '"345143": { char: "独"',
    ):
        require(needle in js, "app.js 缺少 v186 契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (
        ".poem-eye", ".reader-eye-note", ".reader-specimen",
        ".reader-weather", '.reader-weather[data-weather="snow"]',
        ".reader-weather-note",
    ):
        require(needle in css, "style.css 缺少 v186 契约：%s" % needle)

    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ('id="rEyeNote"', 'id="rSpecimen"', 'id="rWeather"', 'id="rWeatherNote"'):
        require(needle in index, "index.html 缺少 v186 节点：%s" % needle)

    poem = get_json("/api/poem?id=345143")
    require("独钓寒江雪" in (poem.get("content") or ""),
            "v186 验收诗《江雪》正文异常")


def check_v187_paper_light():
    """v187：纸上的光，月 / 灯 / 暮，天气优先。"""
    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in (
        "function readerLightText", "function readerLightFor",
        "function renderReaderLight", "renderReaderLight(p)",
        'kind: "lamp"', 'kind: "dusk"', 'kind: "moon"',
        "readerWeatherFor(p)) return null",
    ):
        require(needle in js, "app.js 缺少 v187 契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (
        ".reader-light", '.reader-light[data-light="moon"]',
        '.reader-light[data-light="lamp"]', '.reader-light[data-light="dusk"]',
        "@keyframes light-in", "mix-blend-mode:screen",
    ):
        require(needle in css, "style.css 缺少 v187 契约：%s" % needle)

    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require('id="rLight"' in index, "index.html 缺少 v187 纸光层")
    require("style.css?v=250" in index and "/js/app-core.js?v=250" in index,
            "index.html 未切到 v247 缓存号")

    moon = get_json("/api/poem?id=312139")
    lamp = get_json("/api/poem?id=345238")
    dusk = get_json("/api/poem?id=311840")
    require("月" in (moon.get("content") or ""), "v187 月例诗《静夜思》正文异常")
    require("银烛" in (lamp.get("content") or ""), "v187 灯例诗《秋夕》正文异常")
    require("夕阳" in (dusk.get("content") or ""), "v187 暮例诗《乐游原》正文异常")


def check_v191_fragments_eyes():
    """v191/v196：断简只存一句，字谱一页一字；页边残竹与设色朱萼也要在。"""
    frags = get_json("/api/fragments?page=1&size=24")
    require(frags.get("total") == 662, "断简总数应为 662，实际 %s" % frags.get("total"))
    require(frags.get("raw_total") == 1062, "断简原始残句应为 1062，实际 %s" % frags.get("raw_total"))
    require(frags.get("page") == 1 and frags.get("size") == 24, "断简分页参数回显不对")
    items = frags.get("items") or []
    require(len(items) == 24, "断简第一叠应为 24 条，实际 %s" % len(items))
    require(items[0].get("id") == 2188 and items[0].get("line") == "春风吹孤云。",
            "断简开卷顺序不对：%s" % (items[0].get("line") if items else "无"))
    for it in items:
        require(it.get("id") and it.get("line") and it.get("author"), "断简条目缺字段：%s" % it)
        require(not any(x in it["line"] for x in ("无正文", "诗题", "存目", "□", "�")),
                "断简混入坏句：%s" % it["line"])
    big = get_json("/api/fragments?page=1&size=999")
    require(big.get("size") == 60, "断简 size 上限应为 60，实际 %s" % big.get("size"))

    eyes = get_json("/api/eyes")
    require(eyes.get("count") == 24, "字谱应为 24 字，实际 %s" % eyes.get("count"))
    chars = eyes.get("chars") or []
    require(len(chars) == 24, "字谱 chars 应为 24 项，实际 %s" % len(chars))
    require([x.get("char") for x in chars][:4] == ["独", "空", "寒", "远"],
            "字谱字序不对")
    lines = 0
    for x in chars:
        require(x.get("char") in x.get("main", {}).get("line", ""),
                "字谱主句不含本字：%s" % x.get("char"))
        require(x.get("gloss") and x.get("note"), "字谱缺 gloss/note：%s" % x.get("char"))
        require(len(x.get("lines") or []) == 7, "字谱每字应收 7 条同字句：%s" % x.get("char"))
        for ln in [x["main"]] + (x.get("lines") or []):
            require(x["char"] in ln.get("line", ""), "字谱同字句不含本字：%s" % x["char"])
            require(ln.get("id") and ln.get("author") and ln.get("title"), "字谱句缺出处：%s" % ln)
            lines += 1
    require(lines == 192, "字谱总句数应为 192，实际 %s" % lines)

    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ('id="fragSheet"', 'id="fragSheetLine"', 'id="fragSheetSrc"', 'id="fragSheetBack"',
                   "frag-frontis", "eye-frontis", 'class="frag-edge"', 'class="eye-edge"',
                   'scene-frag-bamboo-color.webp', 'scene-plum-rouge-cut.webp', '残竹听风', '朱萼横斜'):
        require(needle in index, "index.html 缺少 v196 节点：%s" % needle)

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("function loadFragments", "function openFragmentSheet", "function loadEyeIndex",
                   "function openEyeWork", "function renderEyeWork", "function renderEyeStage",
                   'hash === "#fragments"', 'hash.startsWith("#eye=")', "function makeIntroArt",
                   "eye-stage-char", "eye-stage-band", "eye-stage-far", "eye-stage-ghost", "eye-stage-extra", "eye-sheet-scene", "eye-stage-dots", "eye-stage-next", "eye-stage-copy-folio", "字笺 ", "同字 · 另三句", "frag-scroll-color.webp"):
        require(needle in js, "app.js 缺少 v196 契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (".frag-field", ".frag-line", ".frag-sheet-panel", ".frag-frontis",
                   ".eye-stage", ".eye-stage-band", ".eye-stage-far", ".eye-sheet-scene", ".eye-stage-ghost", ".eye-stage-extra", ".eye-stage-char", ".eye-stage-glyph", ".eye-stage-copy",
                   ".eye-stage-dots", ".eye-dot", ".eye-sheet", ".eye-sheet-glyph",
                   ".eye-sheet-body .eye-gloss", ".frag-edge-art", ".eye-edge-art",
                   ".frag-intro-art", ".season-sprig"):
        require(needle in css, "style.css 缺少 v196 契约：%s" % needle)

    for asset in ("/scenes/scene-mine-plum-bamboo-ink.webp",
                  "/scenes/scene-plum-rouge-cut.webp",
                  "/scenes/scene-mountain-ink.webp",
                  "/scenes/scene-moon-ink.webp",
                  "/scenes/scene-moon-full.webp",
                  "/scenes/frag-scroll-color.webp"):
        status, _, body = fetch(asset)
        require(status == 200 and len(body) > 5000,
                "%s 未正常返回（status=%s, bytes=%s）" % (asset, status, len(body)))


def check_v118_shell():
    """v118：四扇门、首页书桌、我的案头、一诗一路。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require('id="subchips"' in index, "首页缺少四门子标签容器 subchips")
    require('id="routeBtn"' in index, "阅读页缺少诗路按钮 routeBtn")

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in (
        "const DOORS", "LIBRARY_CHIPS", "function activeDoor", "function loadHome",
        "function loadMineRecent", "function openRouteSheet", "function bindRouteBtn",
        "POEM_ROUTES", "shiyu.recentPoems", "shiyu.pos.", "function routeFromHash",
        "route-stop-index",
    ):
        require(needle in js, "app.js 缺少 v118 契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (".door{", ".subchips{", ".home-desk", ".hd-grid", ".mine-row",
                   ".route-sheet", ".route-map-box", ".route-stop-num"):
        require(needle in css, "style.css 缺少 v118 契约：%s" % needle)

    routes = get_json("/data/poem_routes.json")
    require(isinstance(routes, dict) and len(routes) >= 8,
            "诗路数据不足 8 首：%s" % (len(routes) if isinstance(routes, dict) else routes))
    for poem_id, route in routes.items():
        require(str(poem_id).isdigit(), "诗路键不是诗 id：%s" % poem_id)
        require(route.get("title") and route.get("author") and route.get("note"),
                "诗路 %s 缺题名 / 作者 / 题注" % poem_id)
        stops = route.get("stops") or []
        require(len(stops) >= 2, "诗路 %s 站点不足 2：%s" % (poem_id, len(stops)))
        for stop in stops:
            require(stop.get("place") and stop.get("line") and stop.get("event"),
                    "诗路 %s 站点缺地名 / 诗句 / 事件：%s" % (poem_id, stop))
            require(stop.get("label") in ("left", "right", "top", "bottom"),
                    "诗路 %s 站点 label 异常：%s" % (poem_id, stop.get("label")))
            require(0 <= float(stop.get("x", -1)) <= 100 and 0 <= float(stop.get("y", -1)) <= 100,
                    "诗路 %s / %s 坐标越界" % (poem_id, stop.get("place")))
        poem = get_json("/api/poem?id=%s" % poem_id)
        require(bool(poem.get("title")), "诗路 %s 对应诗正文不存在" % poem_id)


def check_font_css():
    status, headers, body = fetch("/fonts/brush.css")
    require(status == 200, "brush.css 返回 %s" % status)
    ctype = headers.get("Content-Type", "")
    require(ctype.startswith("text/css"), "brush.css Content-Type 为 %s" % ctype)
    text = body.decode("utf-8")
    require("ShiYu Brush" in text, "brush.css 缺 ShiYu Brush 字体名")
    require(text.count("@font-face") == 92, "brush.css 的 @font-face 不是 92 个")
    require("http://" not in text and "https://" not in text, "brush.css 仍含远程 URL")
    require(text.count("url(mashanzheng/") == 92, "brush.css 本地 woff2 引用不是 92 个")


def check_author_font_css():
    status, headers, body = fetch("/fonts/author/author.css")
    require(status == 200, "author.css 返回 %s" % status)
    ctype = headers.get("Content-Type", "")
    require(ctype.startswith("text/css"), "author.css Content-Type 为 %s" % ctype)
    text = body.decode("utf-8")
    require("ShiYu Author" in text, "author.css 缺 ShiYu Author 字体名")
    require("ShiYu AuthorFallback" in text, "author.css 缺 ShiYu AuthorFallback 字体名")
    require(text.count("@font-face") == 93, "author.css 的 @font-face 不是 93 个")
    require("http://" not in text and "https://" not in text, "author.css 仍含远程 URL")
    require(text.count("url(./files/") == 92, "author.css 的本地子集引用不是 92 个")
    require("lxgw-missing.woff2" in text, "author.css 缺生僻字 fallback")


def check_author_font_binary():
    for path, minimum in (
        ("/fonts/author/files/zhi-mang-xing-5-400-normal.woff2", 1000),
        ("/fonts/author/lxgw-missing.woff2", 50000),
    ):
        status, headers, body = fetch(path)
        require(status == 200, "%s 返回 %s" % (path, status))
        ctype = headers.get("Content-Type", "")
        require(ctype.startswith("font/woff2"), "%s Content-Type 为 %s" % (path, ctype))
        require(len(body) > minimum, "%s 文件过小" % path)
        require(body[:4] == b"wOF2", "%s 不是 WOFF2 文件头" % path)


def check_font_binary():
    path = "/fonts/mashanzheng/mashanzheng-001.woff2"
    status, headers, body = fetch(path)
    require(status == 200, "%s 返回 %s" % (path, status))
    ctype = headers.get("Content-Type", "")
    require(ctype.startswith("font/woff2"), "%s Content-Type 为 %s" % (path, ctype))
    require(len(body) > 1000, "%s 文件过小" % path)
    require(body[:4] == b"wOF2", "%s 不是 WOFF2 文件头" % path)


def check_font_tree():
    font_dir = os.path.join(ROOT, "static", "fonts", "mashanzheng")
    require(os.path.isdir(font_dir), "缺少 static/fonts/mashanzheng")
    files = [n for n in os.listdir(font_dir) if n.lower().endswith(".woff2")]
    require(len(files) == 92, "mashanzheng 目录 woff2 数量为 %s，期望 92" % len(files))
    total = sum(os.path.getsize(os.path.join(font_dir, n)) for n in files)
    require(total > 3_000_000, "字体总量过小：%s 字节" % total)
    ofl = os.path.join(ROOT, "static", "fonts", "MaShanZheng-OFL.txt")
    require(os.path.isfile(ofl), "缺少 MaShanZheng-OFL.txt")
    with open(ofl, encoding="utf-8") as f:
        license_text = f.read()
    require("SIL OPEN FONT LICENSE" in license_text, "OFL 文本不完整")


def check_map():
    data = get_json("/api/place")
    items = data.get("items") or []
    require(len(items) == 19, "诗地图返回 %s 处，期望 19" % len(items))
    names = [it.get("name") for it in items]
    require(set(names) == set(EXPECTED_PLACES), "诗地图地名集合不一致：%s" % names)
    require(int(data.get("total") or 0) >= 40000, "诗地图总落笔数异常：%s" % data.get("total"))
    for it in items:
        require(isinstance(it.get("n"), int) and it["n"] > 0, "地名 %s 的计数异常" % it.get("name"))
        require(bool(it.get("line")), "地名 %s 缺少题注诗句" % it.get("name"))


def check_author_libai():
    data = get_json("/api/author?name=" + urllib.parse.quote("李白"))
    require(data.get("name") == "李白", "李白页姓名不对：%s" % data.get("name"))
    require(int(data.get("all_total") or data.get("total") or 0) > 0, "李白页没有作品")
    life = data.get("life") or []
    require(isinstance(life, list) and life, "李白页缺少生平 life")
    years = []
    for row in life:
        if isinstance(row, list) and row:
            year = int(row[0])
            years.append(year)
    require(years, "李白 life 里没有年份")
    require(min(years) == 701 and max(years) == 762, "李白生卒年异常：%s—%s" % (min(years), max(years)))
    require(data.get("bio"), "李白页缺少小传")


def check_author_years():
    """生卒年：原始小传表补出的年份要走到接口；叙述性年份不能误当生卒。"""
    cases = [
        ("严羽", ["约1192", "约1245"]),
        ("周敦颐", ["1017", "1073"]),
        ("包融", ["695", "764"]),
        ("元好问", [1190, 1257]),
        ("贯休", ["832", "912"]),
    ]
    for name, want in cases:
        data = get_json("/api/author?name=" + urllib.parse.quote(name))
        life = data.get("life") or []
        got = []
        for row in life:
            if isinstance(row, list) and row:
                got.append(row[0])
            elif isinstance(row, str) and row:
                got.append(row)
        require(len(got) >= 2, "%s 页缺少生卒年：%s" % (name, got))
        require(got[0] == want[0] and got[-1] == want[1],
                "%s 生卒年异常：%s，期望 %s" % (name, got[:2], want))

    # 王建在库里另有一条宋代同名的 1 首记录；诗人页应取作品多的唐代，不能显示成宋。
    data = get_json("/api/author?name=" + urllib.parse.quote("王建"))
    require(data.get("dynasty") == "唐", "王建页朝代取错：%s" % data.get("dynasty"))
    require((data.get("life") or [])[:2] == [["767", "生"], ["830", "卒"]],
            "王建生卒年异常：%s" % data.get("life"))

    # 卫宗武小传里的「1241—1252」是淳祐年号，不是生卒；不能被当成年份。
    data = get_json("/api/author?name=" + urllib.parse.quote("卫宗武"))
    require(not (data.get("life") or []), "卫宗武不应有生卒年，接口却返回 %s" % data.get("life"))

    # 小传库常按简体收录，诗库作者名是繁体；归一化后要能接上，且不能串到别人。
    data = get_json("/api/author?name=" + urllib.parse.quote("杨万里"))
    require(data.get("bio"), "杨万里页未接上归一化小传")
    require(data.get("bio_src") == "gushiwen", "杨万里页小传来源不对：%s" % data.get("bio_src"))
    require("杨万里" in (data.get("bio") or ""), "杨万里页小传疑似串人")

    # 交游索引不能再停在 pending；严羽至少有「送吴会卿」等交游记录。
    data = get_json("/api/author?name=" + urllib.parse.quote("严羽"))
    network = data.get("network") or {}
    require(not network.get("pending"), "严羽页交游仍是 pending")
    require(int(network.get("out_total") or 0) > 0, "严羽页交游应有记录")


def check_author_non_person():
    data = get_json("/api/author?name=" + urllib.parse.quote("郊廟朝會歌辭"))
    require(data.get("name") in ("郊廟朝會歌辭", "郊庙朝会歌辞"),
            "非人名条目姓名不对：%s" % data.get("name"))
    require(int(data.get("all_total") or data.get("total") or 0) > 0, "郊廟朝會歌辭没有作品")


def extract_js_function(source, name):
    marker = "function " + name + "("
    start = source.find(marker)
    require(start >= 0, "app.js 找不到函数 %s" % name)
    rest = source[start:]
    m = re.search(r"\n\}\r?\n", rest)
    require(m, "app.js 函数 %s 没有找到结尾" % name)
    return rest[:m.end()]


def check_seal_algorithm():
    """直接在 Node 里跑前端源码的两个纯函数，验朱印与生卒年。"""
    source = read_app_source()
    seal_src = extract_js_function(source, "poetSealText")
    years_src = extract_js_function(source, "poetYearsOf")

    node = os.environ.get("SHIYU_NODE") or r"C:\Program Files\nodejs\node.exe"
    if not os.path.isfile(node):
        node = shutil.which("node") or ""
    require(node and os.path.isfile(node), "未找到 Node，无法运行诗人印算法测试")

    seal_cases = [
        ["李白", "字太白", "太白"],
        ["李清照", "号易安居士", "易安"],
        ["纳兰性德", "字容若", "容若"],
        ["花蕊夫人徐氏", "", "花蕊"],
        ["高明《蔡伯喈琵琶记》", "", "高明"],
        ["郊廟朝會歌辭", "", ""],
        ["無名氏《张协状元》", "", ""],
        ["敦煌人作品[一]", "", ""],
        ["不詳", "", ""],
        ["缺名", "", ""],
        ["失撰人名", "", ""],
        ["無名僧", "", ""],
        ["姚述尧2", "", "述尧"],
        ["[嚴]續姬", "", "續姬"],
        ["耿[湋]", "", "耿湋"],
        ["太宗皇帝李世民", "", "世民"],
        ["玄宗皇帝李隆基", "", "隆基"],
        ["太宗皇帝", "", ""],
        ["明皇帝", "", ""],
        ["女學士宋氏若華", "", "若華"],
        ["獨孤遐叔妻白氏", "", "白氏"],
        ["鮑氏君[徽]微", "", "君徽"],
        ["軒轅集", "", "軒轅"],
        ["傅知錄", "", ""],
        ["梁知錄", "", ""],
        ["河[湄]鬼", "", ""],
        ["道鏡　善導", "", ""],
        ["趙與{𥫗/？/心}", "", ""],
        ["芙蓉古丈夫　毛女", "", ""],
        ["□", "", ""],
    ]
    year_cases = [
        [[[701, "生"], [762, "卒"]], "", "李白", "701—762"],
        [[[1084, "生"], [1155, "前后卒，年七十余。"]], "", "李清照", "1084—约1155"],
        [[[-202, "生"], [-196, "卒"]], "", "王绩", "前202—前196"],
        [[[701, "约生于..."]], "", "李白", "约701"],
        [[[1084, "生"]], "", "李清照", "1084"],
        [["约1192", "约1245"], "", "严羽", "约1192—约1245"],
        [[], "王绩(585--644)", "王绩", "585—644"],
        [[], "王绩(585-644)", "王绩", "585—644"],
        [[], "元稹（779年－831年）", "元稹", "779—831"],
        [[], "刘克庄(1187～1269)", "刘克庄", "1187—1269"],
        [[], "严羽生年大致在1192～1197年间，卒年约在1241～1245年间。", "严羽", "生卒年不详"],
        [[], "家庭背景 他的高祖在宣和年间（1119—1125年）官忻州神武军使。", "元好问", "生卒年不详"],
        [[], "南宋·理宗赵昀淳祐（1241—1252）年间为朝官，历官尚书郎。", "卫宗武", "生卒年不详"],
        [[], "叶清臣与叶梦得（1077～1148）之关系，见《石林燕语》。", "叶清臣", "生卒年不详"],
        [[], "", "", "生卒年不详"],
        [[[0, "?"]], "", "", "生卒年不详"],
    ]
    script = seal_src + "\n" + years_src + """
const sealCases = %s;
const yearCases = %s;
const bad = [];
for (const [name, alias, want] of sealCases) {
  let got;
  try { got = poetSealText(name, alias); } catch (e) { got = "ERR:" + e.message; }
  if (got !== want) bad.push({ kind: "seal", name, alias, want, got });
}
for (const [life, bio, name, want] of yearCases) {
  let got;
  try { got = poetYearsOf(life, bio, name); } catch (e) { got = "ERR:" + e.message; }
  if (got !== want) bad.push({ kind: "years", life, bio, name, want, got });
}
if (bad.length) {
  console.error(JSON.stringify(bad, null, 2));
  process.exit(1);
}
console.log("seal cases ok: " + sealCases.length + " / years " + yearCases.length);
""" % (json.dumps(seal_cases, ensure_ascii=False), json.dumps(year_cases, ensure_ascii=False))

    temp = tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8")
    try:
        temp.write(script)
        temp.close()
        proc = subprocess.run(
            [node, temp.name],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=30,
        )
        require(proc.returncode == 0,
                "诗人印 / 生卒年算法测试失败：%s" % (proc.stderr or proc.stdout).strip())
    finally:
        try:
            os.unlink(temp.name)
        except OSError:
            pass


def check_frontend_contract():
    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("function poetSealText", "function poetYearsOf", "minor-glow",
                   "minor-on", "aSigYears", "aSigDot2", "map-minor-b", "無名", "歌辭"):
        require(needle in js, "app.js 缺少契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (".map-minor-index", ".minor-glow", ".minor-on", ".author-sig-years"):
        require(needle in css, "style.css 缺少契约：%s" % needle)


def check_removed_debug_route():
    status, _, _ = fetch("/_font_test.html")
    require(status == 404, "/_font_test.html 仍可访问（%s）" % status)


def check_quote_mapping():
    """名句必须按 pinned id 指向原诗；真异文留在原诗，库外名句不硬指错诗。"""
    data = get_json("/api/quotes")
    quotes = data.get("quotes") or []
    require(len(quotes) == 241, "名句接口返回 %s 条，期望 241" % len(quotes))
    unresolved = [q for q in quotes if q.get("unresolved")]
    require(len(unresolved) == 6, "库外名句应为 6 条，实际 %s" % len(unresolved))
    require(sum(1 for q in quotes if q.get("id")) == 235, "已钉 id 的名句应为 235 条")
    require(all(q.get("id") or q.get("unresolved") for q in quotes), "名句存在既无 id 也未标记 unresolved 的条目")

    by_line = {q.get("line"): q for q in quotes}
    for line, pid in {
        "举头望明月，低头思故乡。": 312139,
        "飞流直下三千尺，疑是银河落九天。": 310467,
        "会当凌绝顶，一览众山小。": 345175,
        "同是天涯沦落人，相逢何必曾相识。": 312007,
        "春花秋月何时了，往事知多少。": 298334,
        "稻花香里说丰年，听取蛙声一片。": 315468,
        "山中相送罢，日暮掩柴扉。": 345198,
    }.items():
        q = by_line.get(line)
        require(q is not None, "名句接口缺少：%s" % line)
        require(q.get("id") == pid, "名句 id 不对：%s -> %s，期望 %s" % (line, q.get("id"), pid))

    # 旧前端不传 id 时，服务端也要从 QUOTE_INDEX 的 pinned id 走，不能先按标题猜。
    old_cases = [
        ("李白", "静夜思", "举头望明月，低头思故乡。", 312139),
        ("杜甫", "望岳", "会当凌绝顶，一览众山小。", 345175),
        ("白居易", "琵琶行", "同是天涯沦落人，相逢何必曾相识。", 312007),
        ("李煜", "虞美人", "春花秋月何时了，往事知多少。", 298334),
        ("辛弃疾", "西江月", "稻花香里说丰年，听取蛙声一片。", 315468),
    ]
    for author, title, line, pid in old_cases:
        qs = urllib.parse.urlencode({"author": author, "title": title, "line": line})
        got = get_json("/api/quote?" + qs)
        require(got.get("id") == pid, "旧参数名句改指失败：%s -> %s，期望 %s" % (line, got.get("id"), pid))

    # 库外名句明确 404，不能再回退到同题的错诗。
    for author, title, line in [
        ("陶渊明", "饮酒", "采菊东篱下，悠然见南山。"),
        ("曹操", "龟虽寿", "老骥伏枥，志在千里。"),
    ]:
        qs = urllib.parse.urlencode({"author": author, "title": title, "line": line})
        status, _, _ = fetch("/api/quote?" + qs)
        require(status == 404, "库外名句应返回 404，实际 %s：%s" % (status, line))

    # 真异文：仍挂在原诗下，in_body=false，前端才能显示异文提示条。
    data = get_json("/api/poem?id=312139")
    famous = data.get("famous") or []
    hit = [f for f in famous if f.get("line") == "举头望明月，低头思故乡。"]
    require(hit, "《静夜思》名句未挂到 pinned 诗")
    require(hit[0].get("in_body") is False, "《静夜思》异文不应标成 in_body=true")

    # 指错诗：改指后的诗，名句必须能在正文对上。
    data = get_json("/api/poem?id=310467")
    famous = data.get("famous") or []
    hit = [f for f in famous if f.get("line") == "飞流直下三千尺，疑是银河落九天。"]
    require(hit, "《望庐山瀑布》名句未挂到改指后的诗")
    require(hit[0].get("in_body") is True, "《望庐山瀑布》名句仍与正文对不上")


def check_v197_page_art():
    """v197：名句只借原诗场景；诗人 / 地点 / 词牌 / 岁时补画心。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ('id="aArt"', 'id="cipaiFrontis"', 'id="placeFrontis"',
                   'class="solar-frontis"', "四时行焉"):
        require(needle in index, "index.html 缺少 v197 节点：%s" % needle)

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("function ensureReaderScenes", "function firstSceneForItems",
                   "const AUTHOR_ART_PICK", "cipai-work-mode", "place-mode",
                   "const direct = READER_SCENES[String(q.id)]"):
        require(needle in js, "app.js 缺少 v197 契约：%s" % needle)
    require("return readerPaintingFor(seed)" not in js,
            "app.js 名句仍在借关键词 fallback")

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (".quote-card.no-art", ".author-art", ".cipai-frontis",
                   ".place-frontis", ".solar-frontis", ".cipai-work-mode",
                   ".grid.place-mode", "body.landscape-mode .list-head.place-head"):
        require(needle in css, "style.css 缺少 v197 契约：%s" % needle)

    scenes = get_json("/data/scenes.json")
    require(len(scenes) == 442, "诗境图应为 442 张，实际 %s" % len(scenes))
    quotes = get_json("/api/quotes").get("quotes") or []
    direct = [q for q in quotes if q.get("id") is not None and str(q["id"]) in scenes]
    require(len(quotes) == 241 and len(direct) == 218,
            "名句直接场景数不对：%s / %s" % (len(direct), len(quotes)))

    status, _, body = fetch("/scenes/scene-moon-card.webp")
    require(status == 200 and len(body) > 5000,
            "v197 墨月图标未正常返回（status=%s, bytes=%s）" % (status, len(body)))

    status, headers, body = fetch("/scenes/place-map/changan.webp")
    require(status == 200 and len(body) > 5000,
            "地点页长安舆图未正常返回（status=%s, bytes=%s）" % (status, len(body)))
    require("image/webp" in (headers.get("Content-Type") or ""),
            "地点页舆图 MIME 不是 image/webp")

    place = get_json("/api/place?name=%E9%95%BF%E5%AE%89&page=1&size=36")
    require(place.get("total") == 4834 and len(place.get("items") or []) == 36,
            "地点页长安首请求不对：total=%s items=%s"
            % (place.get("total"), len(place.get("items") or [])))


def check_v204_moods():
    """v204：句签十帖，每帖十句；十帖纸色、画心托纸与原诗入口都要在。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require("style.css?v=250" in index and "/js/app-core.js?v=250" in index,
            "index.html 未切到 v247 缓存号")

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("function loadMoods", "function renderMoodShell", "function renderMoodSheet",
                   "function selectMood", "function openMoodLine", "function copyMoodLine",
                   "MOODS_PROMISE", "moodId", "#moods", "moodByline", "mood-tab-art-wrap",
                   "mood-line-art", "mood-caption-art", "c.tab || motif",
                   "document.body.dataset.mood"):
        require(needle in js, "app.js 缺少 v204 契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (".mood-shell", ".mood-rail", ".mood-tab", ".mood-sheet",
                   ".mood-art-frame", ".mood-lines", ".mood-line.is-lead",
                   ".mood-line.is-last", ".mood-toast", "mask-composite", "body.moods-page",
                   ".mood-tab-art-wrap", ".mood-tab-art", ".mood-line-art", ".mood-caption-art",
                   "--mood-wash", "body.moods-page::after", ".mood-art .mood-seal",
                   '.mood-sheet[data-layout="side"] .mood-art::after'):
        require(needle in css, "style.css 缺少 v204 契约：%s" % needle)

    data = get_json("/api/moods")
    require(data.get("version") == 1 and data.get("title") == "句签",
            "句签接口版本或标题不对：%s / %s" % (data.get("version"), data.get("title")))
    cats = data.get("categories") or []
    require(len(cats) == 10, "句签应为 10 类，实际 %s" % len(cats))
    ids = [c.get("id") for c in cats]
    require(ids == ["zhiji", "kuang", "fenggu", "zimian", "shiran",
                    "qingxing", "qingshen", "yuanjin", "yihan", "kuaren"],
            "句签分类顺序不对：%s" % ids)
    require(len({c.get("name") for c in cats}) == 10, "句签分类名有重复")
    for mid in ids:
        require('body[data-mood="%s"]' % mid in css,
                "style.css 缺少「%s」的纸色变量" % mid)

    all_lines = []
    unresolved = []
    for c in cats:
        lines = c.get("lines") or []
        require(len(lines) == 10, "「%s」应为 10 句，实际 %s" % (c.get("name"), len(lines)))
        require(c.get("image", "").startswith("/scenes/"), "「%s」画心路径不对" % c.get("name"))
        status, headers, image = fetch(c["image"])
        require(status == 200 and len(image) > 2000,
                "「%s」画心未正常返回：%s bytes" % (c.get("name"), len(image)))
        ok = (image[:4] == b"RIFF" and image[8:12] == b"WEBP") or image[:8] == b"\x89PNG\r\n\x1a\n"
        require(ok, "「%s」画心不是 WebP/PNG" % c.get("name"))
        motifs = c.get("motifs") or []
        require(len(motifs) >= 2, "「%s」至少要有两张小画" % c.get("name"))
        for m in motifs:
            require(isinstance(m, str) and m.startswith("/scenes/"),
                    "「%s」小画路径不对：%s" % (c.get("name"), m))
            status, headers, motif = fetch(m)
            require(status == 200 and len(motif) > 500,
                    "「%s」小画未正常返回：%s（%s bytes）"
                    % (c.get("name"), m, len(motif)))
            ok = ((motif[:4] == b"RIFF" and motif[8:12] == b"WEBP")
                  or motif[:8] == b"\x89PNG\r\n\x1a\n")
            require(ok, "「%s」小画不是 WebP/PNG：%s" % (c.get("name"), m))
        tab = c.get("tab")
        if tab:
            require(isinstance(tab, str) and tab.startswith("/scenes/"),
                    "「%s」栏头小画路径不对：%s" % (c.get("name"), tab))
            status, headers, tab_img = fetch(tab)
            require(status == 200 and len(tab_img) > 500,
                    "「%s」栏头小画未正常返回：%s" % (c.get("name"), tab))
        for l in lines:
            require(l.get("line") and l.get("author") and l.get("title"),
                    "「%s」有句子缺正文、作者或篇名" % c.get("name"))
            all_lines.append(l["line"])
            if l.get("unresolved") or not l.get("id"):
                unresolved.append((c.get("name"), l["line"], l.get("id"), l.get("title")))
    require(len(all_lines) == 100, "句签总句数应为 100，实际 %s" % len(all_lines))
    require(len(set(all_lines)) == 100, "句签有重复句子：%s 句 / %s 唯一"
            % (len(all_lines), len(set(all_lines))))
    require(len(unresolved) == 1 and unresolved[0][1].startswith("采菊东篱下"),
            "「原诗暂缺」应只标在采菊东篱下：%s" % unresolved)

    qingshen = next(c for c in cats if c.get("id") == "qingshen")
    tags = [l.get("tag") for l in qingshen.get("lines") or [] if l.get("tag")]
    require(tags.count("双向") == 5 and tags.count("单向") == 5,
            "情深页双向 / 单向标签数不对：%s" % tags)

    for c in cats:
        l = (c.get("lines") or [])[0]
        if not l.get("id"):
            continue
        poem = get_json("/api/poem?id=%s" % l["id"])
        require(str(poem.get("id")) == str(l["id"]), "「%s」首句原诗打不开：%s" % (c.get("name"), l["id"]))


def check_v206_moods():
    """v206：十帖纸性只落在一张纸面，纸名改边签与页脚，全站底色不动。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require("style.css?v=250" in index and "/js/app-core.js?v=250" in index,
            "index.html 未切到 v247 缓存号")

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("mood-paper-edge", "mood-foot-paper", "cat.paper"):
        require(needle in js, "app.js 缺少 v206 纸面契约：%s" % needle)
    require("mood-kicker" not in js, "app.js 仍残留 v205 句签眉题")

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in ("--mood-paper", ".mood-paper-edge", ".mood-sheet::before",
                   "var(--mood-paper)", "body.moods-page::after"):
        require(needle in css, "style.css 缺少 v206 纸面契约：%s" % needle)
    require("display:none!important" in css, "style.css 未隐藏整页纸色")
    require("mood-kicker" not in css, "style.css 仍残留 v205 眉题样式")

    expected = {
        "zhiji": ("赭麻纸", "胸中有岳，脚下有路，纸上自有千峰。"),
        "kuang": ("赤褐皮纸", "傲骨不折，且把明月拿来下酒。"),
        "fenggu": ("青竹纸", "雪可压竹，风可摧枝，节不可曲。"),
        "zimian": ("陶红纸", "路远先走，天寒先燃，不必等风。"),
        "shiran": ("苔绿纸", "雨过不记，风来不惊，一蓑任平生。"),
        "qingxing": ("靛蓝纸", "识得庐山真面，仍爱人间烟火。"),
        "qingshen": ("胭脂宣", "不言相思，字字都在，句句都藏。"),
        "yuanjin": ("绛紫皮纸", "舟去不留，柳自垂，到此便是成全。"),
        "yihan": ("秋香纸", "当时未懂，后来字字都有回声。"),
        "kuaren": ("荷粉宣", "芙蓉出水，不在粉黛，在骨中清气。"),
    }
    data = get_json("/api/moods")
    cats = data.get("categories") or []
    require(len(cats) == 10, "句签应为 10 类，实际 %s" % len(cats))
    for c in cats:
        mid = c.get("id")
        require(mid in expected, "句签出现未知分类：%s" % mid)
        pair = (c.get("paper"), c.get("intro"))
        require(pair == expected[mid],
                "「%s」纸名或小跋未切到 v206：%s" % (c.get("name"), pair))
        status, headers, image = fetch("/papers/%s.webp" % mid)
        require(status == 200 and len(image) > 8000,
                "「%s」纸纹未正常返回：status=%s bytes=%s"
                % (c.get("name"), status, len(image)))
        require("image/webp" in (headers.get("Content-Type") or ""),
                "「%s」纸纹 MIME 不是 image/webp" % c.get("name"))
        require(image[:4] == b"RIFF" and image[8:12] == b"WEBP",
                "「%s」纸纹不是 WebP" % c.get("name"))
        require("--mood-paper:url(/papers/%s.webp)" % mid in css,
                "style.css 未给「%s」挂纸纹" % c.get("name"))


def check_v206_imagery():
    """v206：意象句谱三列、编号、墨图、字影；风字 30 句可翻。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require("style.css?v=250" in index and "/js/app-core.js?v=250" in index,
            "index.html 未切到 v247 缓存号")

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("imageryScenePool", "imageryCard", "imagery-mode",
                   "imagery-no", "imagerySceneForWord", "paintImageryFrontis"):
        require(needle in js, "app.js 缺少 v206 意象句谱契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (".grid.imagery-mode", "repeat(3,minmax(0,1fr))",
                   ".imagery-no", ".imagery-motif", ".imagery-ghost",
                   ".imagery-card .quote-foot"):
        require(needle in css, "style.css 缺少 v206 意象句谱样式：%s" % needle)

    data = get_json("/api/imagery?w=" + urllib.parse.quote("风") + "&page=1&size=30")
    require(data.get("total") == 3682, "风字可翻阅句数应为 3682，实际 %s" % data.get("total"))
    require(len(data.get("items") or []) == 30, "风字首页应为 30 句")


def check_v208_search():
    """v208：检索笺右置，一枚「寻」印、一句淡题；旧长线、回车提示与白胶囊都不再出现。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require('class="mast-quote"' in index and "不学诗，无以言" in index,
            "index.html 缺少顶栏题句")
    require('class="search-seal"' in index and ">寻</span>" in index,
            "index.html 缺少「寻」小印")
    require('placeholder="诗 · 人 · 句"' in index, "搜索 placeholder 未收短")
    require('title="搜诗句、诗人，或拼音，如 jys"' in index,
            "搜索 title 未保留完整说明")
    require("search-hint" not in index and "search-icon" not in index,
            "index.html 仍残留回车提示或旧放大镜")

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    require("v208 · 检索笺" in css, "style.css 缺少 v208 检索笺")
    for needle in (".mast-quote", ".search-wrap", ".search-seal",
                   ".search-wrap:focus-within", ".suggest.recent-mode",
                   ".sug-tag", ".sug-item.is-author", "flex:0 0 362px"):
        require(needle in css, "style.css 缺少 v208 搜索样式：%s" % needle)
    require("left:auto;right:0" in css, "style.css 联想层未右对齐检索笺")


def check_v209_search():
    """v209：检索页按句/题/人分开，不再把同题诗平铺成卡片。"""
    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    require("v209 · 检索页" in css, "style.css 缺少 v209 检索页")
    for needle in (".list-head.search-head", ".search-scopes", ".search-scope.on",
                   ".search-item", ".search-line-text", ".search-title-text",
                   ".search-author-name", ".sug-item.is-line", ".sug-kind"):
        require(needle in css, "style.css 缺少 v209 检索样式：%s" % needle)

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("searchScopeNav", "renderSearchList", "searchTextNode",
                   "openPoem(p.id, true, p.line)", "searchScope = \"auto\""):
        require(needle in js, "app.js 缺少 v209 检索逻辑：%s" % needle)

    data = get_json("/api/search?q=" + urllib.parse.quote("月") + "&scope=line&page=1&size=12")
    require(data.get("scope") == "line", "月字检索未进入诗句范围")
    require(data.get("total", 0) > 1000, "月字检索总数异常：%s" % data.get("total"))
    require(any("月" in (it.get("line") or "") for it in data.get("items") or []),
            "月字检索结果中没有命中句")

    data = get_json("/api/search?q=" + urllib.parse.quote("静夜思") + "&scope=auto&page=1&size=12")
    require(data.get("scope") == "title", "静夜思未自动落到诗题")
    require((data.get("items") or [{}])[0].get("title") == "静夜思", "静夜思首条不是原题")

    data = get_json("/api/search?q=" + urllib.parse.quote("李白") + "&scope=auto&page=1&size=12")
    require(data.get("scope") == "author", "李白未自动落到诗人")
    require((data.get("items") or [{}])[0].get("name") == "李白", "李白首条不是诗人页")

    data = get_json("/api/suggest?q=" + urllib.parse.quote("月"))
    require(any(it.get("type") == "line" for it in data.get("items") or []),
            "月字联想未先递名句")

    data = get_json("/api/search?q=jys&scope=auto&page=1&size=12")
    require(data.get("total", 0) <= 5, "jys 首字母仍拖出过多结果")
    require((data.get("items") or [{}])[0].get("title") == "静夜思", "jys 首条不是静夜思")

    data = get_json("/api/search?q=lb&scope=auto&page=1&size=12")
    require((data.get("items") or [{}])[0].get("author") == "李白", "lb 首条不是李白")


def check_v210_plum():
    """v210：检索笺右侧一枝完整墨梅，只落在页边，不与搜索框相压。"""
    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    require("v210 · 检索笺右侧" in css, "style.css 缺少 v210 墨梅")
    for needle in (".search-plum", "left:calc(100% + 24px)",
                   "plum-rouge.png", "max-width:1320px"):
        require(needle in css, "style.css 缺少 v210 墨梅样式：%s" % needle)

    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require('class="search-plum"' in index, "index.html 缺少 search-plum")

    status, headers, body = fetch("/scenes/search-deco/plum-rouge.png")
    require(status == 200 and len(body) > 10_000, "墨梅素材不可用：%s / %s 字节" % (status, len(body)))


def check_v211_seasons():
    """v211：检索笺的枝随四时换，春柳、夏竹、秋枫、冬梅四张素材都可用。"""
    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    require("v211 · 检索枝随四时" in css, "style.css 缺少 v211 四时枝")
    for needle in (
        '[data-season="spring"] ~ .topbar .search-plum',
        '[data-season="summer"] ~ .topbar .search-plum',
        '[data-season="autumn"] ~ .topbar .search-plum',
        '[data-season="winter"] ~ .topbar .search-plum',
        "spring-branch.png", "summer-branch.png", "autumn-branch.png", "plum-rouge.png",
        "transition:opacity .35s ease", "#pageEdge.is-branch-changing",
    ):
        require(needle in css, "style.css 缺少 v211 四时枝：%s" % needle)

    for name, floor in (
        ("spring-branch.png", 8_000),
        ("summer-branch.png", 8_000),
        ("autumn-branch.png", 8_000),
        ("plum-rouge.png", 100_000),
    ):
        status, _, body = fetch("/scenes/search-deco/" + name)
        require(status == 200 and len(body) > floor,
                "四时枝素材不可用：%s / %s / %s 字节" % (name, status, len(body)))


def check_v213_fill_art():
    """v213：词牌、并称、节日节气与时代详情的补画。"""
    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    require("v212 · 补画" in css, "style.css 缺少 v212 补画")
    for needle in (
        "pair-frontis", ".pair-col-head", ".pair-art",
        ".quote-card.no-art .quote-art.is-blank",
        "scene-moon-ink.webp",
    ):
        require(needle in css, "style.css 缺少 v212 补画：%s" % needle)

    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ('id="pairFrontis"', 'id="pairFrontisImg"', "双峰并峙", 'id="cipaiFrontisSeal"'):
        require(needle in index, "index.html 缺少 v212 并称/词牌页首：%s" % needle)

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("AUTHOR_FALLBACK_ART", "authorFallbackArt", "pair-col-head", "pair-art", "panel-shore-ink.webp",
                   "FESTIVAL_FRONTIS", "SOLAR_FRONTIS_NOTE", "ERA_FRONTIS", "showFrontisArt", "showSeasonFrontis"):
        require(needle in js, "app.js 缺少 v212 补画契约：%s" % needle)

    for path, floor in (
        ("/scenes/scene-moon-ink.webp", 10_000),
        ("/scenes/panel-shore-ink.webp", 50_000),
        ("/scenes/scene-mountain-ink.webp", 20_000),
        ("/scenes/theme-season-spring.webp", 20_000),
        ("/scenes/theme-season-summer.webp", 20_000),
        ("/scenes/theme-season-autumn.webp", 20_000),
        ("/scenes/theme-season-winter.webp", 20_000),
        ("/mountains2-alpha.webp", 100_000),
    ):
        status, _, body = fetch(path)
        require(status == 200 and len(body) > floor,
                "v212 素材不可用：%s / %s / %s 字节" % (path, status, len(body)))


def check_v250_assets():
    """v250：首页不再双载 PNG，大图统一 WebP，图片改为每次校验。"""
    status, _, body = fetch("/")
    require(status == 200, "首页返回 %s" % status)
    html = body.decode("utf-8", "replace")
    require("Poetry Isle" in html, "首页标题未统一为 Poetry Isle")
    require("home-hanjiang-key.webp" in html and "home-hanjiang-key.png" not in html,
            "首页仍在引用冬季主图 PNG")
    status, _, body = fetch("/js/app-home.js")
    require(status == 200 and "home-hanjiang-key.png" not in body.decode("utf-8", "replace"),
            "app-home.js 仍在回退到冬季主图 PNG")
    for path, floor in (
        ("/scenes/home-hanjiang-key.webp", 400_000),
        ("/mountains2-alpha.webp", 200_000),
        ("/paper-authored.webp", 150_000),
    ):
        status, headers, body = fetch(path)
        require(status == 200 and len(body) > floor,
                "v250 大图不可用：%s / %s / %s 字节" % (path, status, len(body)))
        require(headers.get("Cache-Control") == "no-cache",
                "v250 图片缓存策略不对：%s / %s" % (path, headers.get("Cache-Control")))
    for path in ("/scenes/home-hanjiang-key.png", "/mountains2-alpha.png", "/paper-authored.jpg"):
        status, _, _ = fetch(path)
        require(status == 404, "旧大图仍在提供：%s / %s" % (path, status))
    status, headers, _ = fetch("/fonts/mashanzheng/mashanzheng-001.woff2")
    require(status == 200 and "max-age=86400" in (headers.get("Cache-Control") or ""),
            "字体缓存策略不对：%s / %s" % (status, headers.get("Cache-Control")))



def check_v214_polish():
    """v214：满宽页首检索枝、页首柔边、阅读借景方月与长页回卷。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ('id="toTop"', "style.css?v=250", "/js/app-core.js?v=250"):
        require(needle in index, "index.html 缺少 v214 收口：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    require("v214 · 整体收口" in css, "style.css 缺少 v214 收口段")
    for needle in (
        ".to-top", "body.landscape-mode .search-plum",
        "mask-image", "linear-gradient(90deg,transparent 0,#000 9%",
        "linear-gradient(0deg,transparent 0,#000 10%",
        ".reader-scene.reader-painting.is-borrowed",
        "aspect-ratio:1/1", "flex:0 0 158px",
        "mix-blend-mode:multiply",
    ):
        require(needle in css, "style.css 缺少 v214 收口：%s" % needle)

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("toTop: document.getElementById(\"toTop\")", "function syncToTop",
                   "function queueToTopSync", "window.scrollTo({ top: 0, behavior: \"smooth\" })"):
        require(needle in js, "app.js 缺少 v214 回卷：%s" % needle)

    status, headers, body = fetch("/scenes/scene-moon-card.webp")
    require(status == 200 and len(body) > 5000,
            "v214 借景月卡不可用：%s / %s 字节" % (status, len(body)))
    require("image/webp" in (headers.get("Content-Type") or ""),
            "v214 借景月卡 MIME 不是 image/webp")


def check_v215_finish():
    """v215：案头空态压花清供，阅读页左栏读记。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ('id="rColophon"', "reader-colophon", "读至此", ">留</span>"):
        require(needle in index, "index.html 缺少 v215 读记：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    require("v215 · 案头空态与阅读页左栏" in css, "style.css 缺少 v215 收口段")
    for needle in (
        ".mine-empty-press", ".mine-empty::after{display:none}",
        ".mine-empty-press-seal", "width:210px", "height:168px",
        ".reader-colophon", ".reader-colophon .rc-text",
        ".reader.focus .reader-colophon{display:none}",
        "@media (max-width:1180px){.reader-colophon{display:none}}",
    ):
        require(needle in css, "style.css 缺少 v215 收口：%s" % needle)

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("mine-empty-press", "案头 · 清供", "先搁一枝",
                   "scenes/scene-plum-card.webp", "mine-empty-press-seal"):
        require(needle in js, "app.js 缺少 v215 案头清供：%s" % needle)

    status, headers, body = fetch("/scenes/scene-plum-card.webp")
    require(status == 200 and len(body) > 5000,
            "v215 压花素材不可用：%s / %s 字节" % (status, len(body)))
    require("image/webp" in (headers.get("Content-Type") or ""),
            "v215 压花素材 MIME 不是 image/webp")


def check_v223_finish():
    """v223：彩色梅枝与断简、诗库左对齐、去绿、个人白框、地点页小景。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ("style.css?v=250", "/js/app-core.js?v=250"):
        require(needle in index, "index.html 缺少 v232 缓存号：%s" % needle)
    require("v=223" not in index, "index.html 仍残留 v223 缓存号")

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    require("v223 · 去灰、去绿、个人页白框" in css, "style.css 缺少 v223 段")
    require("--sage:#8E7660" in css, "v223 未把主题绿改成暖褐")
    for needle in (
        "scene-plum-rouge-branch.webp",
        ".grid.lib-mode .card.lib-card .tag{",
        "margin-left:0;padding-left:0;text-align:left;",
        ".frag-intro-art img{",
        "saturate(1.10) contrast(1.02) brightness(.99)",
        ".chip.on,.imagery-chip.on{",
        "background:#8F4A37",
        ".grid.fav-mode.notes-mode{",
        ".grid.fav-mode .fav-card{",
        "rgba(255,255,255,.84)",
        ".grid.fav-mode .dot-card{",
        ".place-frontis img{",
        ".grid.place-mode .card .tag{",
        "color:#A25F46",
    ):
        require(needle in css, "style.css 缺少 v223 收口：%s" % needle)

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("frag-scroll-color.webp", "notes-mode", "GRID_MODES"):
        require(needle in js, "app.js 缺少 v223 契约：%s" % needle)

    for asset in (
        "/scenes/scene-plum-rouge-branch.webp",
        "/scenes/frag-scroll-color.webp",
    ):
        status, headers, body = fetch(asset)
        require(status == 200 and len(body) > 20_000,
                "%s 未正常返回（status=%s, bytes=%s）" % (asset, status, len(body)))
        require("image/webp" in (headers.get("Content-Type") or ""),
                "%s MIME 不是 image/webp" % asset)

    slugs = ("saiwai", "youyan", "changan", "luoyang", "bashu", "sanxia",
             "xiangyang", "xiaoxiang", "jinling", "qilu", "jiangnan", "lingnan",
             "liangzhou", "taiyuan", "bianjing", "taoyuan", "jiangzhou",
             "huainan", "guilin")
    for slug in slugs:
        asset = "/scenes/place-map/%s.webp" % slug
        status, headers, body = fetch(asset)
        require(status == 200 and len(body) > 30_000,
                "%s 未正常返回（status=%s, bytes=%s）" % (asset, status, len(body)))
        require("image/webp" in (headers.get("Content-Type") or ""),
                "%s MIME 不是 image/webp" % asset)


def check_v224_finish():
    """v224：四季设色枝、断简残竹、地点页地域色。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require("scene-frag-bamboo-color.webp" in index, "index.html 未换断简残竹素材")

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    require("v224 · 四季设色枝" in css, "style.css 缺少 v224 段")
    for needle in (
        "#pageEdge[data-season=\"spring\"] .page-edge-branch{",
        "scene-willow-color.webp",
        "#pageEdge[data-season=\"summer\"] .page-edge-branch{",
        "scene-bamboo-color.webp",
        "#pageEdge[data-season=\"autumn\"] .page-edge-branch{",
        "scene-maple-color.webp",
        "#pageEdge[data-season=\"winter\"] .page-edge-branch{",
        "#pageEdge[data-branch=\"lotus\"] .page-edge-branch{",
        "scene-lotus-color.webp",
        ".frag-edge-art{",
        "opacity:.24",
        "filter:sepia(.12) saturate(1.02) contrast(.96)",
    ):
        require(needle in css, "style.css 缺少 v224 收口：%s" % needle)

    for asset in (
        "/scenes/scene-willow-color.webp",
        "/scenes/scene-bamboo-color.webp",
        "/scenes/scene-maple-color.webp",
        "/scenes/scene-lotus-color.webp",
        "/scenes/scene-frag-bamboo-color.webp",
    ):
        status, headers, body = fetch(asset)
        require(status == 200 and len(body) > 20_000,
                "%s 未正常返回（status=%s, bytes=%s）" % (asset, status, len(body)))
        require("image/webp" in (headers.get("Content-Type") or ""),
                "%s MIME 不是 image/webp" % asset)


PLACE_HEAD_SLUGS = (
    "bashu", "bianjing", "changan", "guilin", "huainan", "jiangnan",
    "jiangzhou", "jinling", "liangzhou", "lingnan", "luoyang", "qilu",
    "saiwai", "sanxia", "taiyuan", "taoyuan", "xiangyang", "xiaoxiang",
    "youyan",
)


def check_v227_fixes():
    """v227：巡检七项——逐地引首、冬页换图、喜欢页收口、色卡、页首、句卡、1024 标签。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    require("style.css?v=250" in index and "/js/app-core.js?v=250" in index,
            "index.html 未切到 v247 缓存号")
    require('id="placeHeadScroll"' in index, "index.html 缺逐地引首节点")
    require('width="2940" height="316"' in index, "逐地引首尺寸标注不对")
    require("place-head-color.webp" not in index, "index.html 仍引用 v226 共用引首")

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in (
        "placeHeadScroll", "PLACE_SLUG", "/scenes/place-head/",
        '"/scenes/345149.webp"',
        "mine-head-copy", "mine-actions", "ensureWallBtn",
    ):
        require(needle in js, "app.js 缺少 v227 契约：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (
        "v227 · 巡检七项修正",
        ".place-head-scroll[hidden]",
        ".mine-head{",
        ".mine-actions{",
        ".color-card{--c-a:.28",
        '.color-card[data-color="白"]',
        ".list-head.solar-head{",
        ".list-head.pair-head{",
        "min-height:140px",
        ".author-pairs .pair-k",
        "@media (max-width:1100px)",
    ):
        require(needle in css, "style.css 缺少 v227 收口：%s" % needle)

    for slug in PLACE_HEAD_SLUGS:
        path = "/scenes/place-head/%s.webp" % slug
        status, headers, body = fetch(path)
        require(status == 200 and len(body) > 15_000,
                "%s 未正常返回（status=%s, bytes=%s）" % (path, status, len(body)))
        require("image/webp" in (headers.get("Content-Type") or ""),
                "%s MIME 不是 image/webp" % path)

    data = get_json("/api/imagery?w=%s&page=1&size=40" % urllib.parse.quote("风"))
    titles = " ".join(str(x.get("title") or "") for x in (data.get("items") or []))
    require("在岳咏蝉" not in titles, "意象接口仍有「在岳咏蝉」错字")
    require("在狱咏蝉" in titles, "意象接口未回「在狱咏蝉」")


def check_v228_search_flower():
    """v228：检索花移入笺内，换胭脂梅；冬季页边朱萼提亮。"""
    status, headers, body = fetch("/style.css?v=250")
    require(status == 200, "style.css?v=250 未正常返回（status=%s）" % status)
    css = body.decode("utf-8", "replace")
    require(".topbar .search-wrap .search-plum" in css, "style.css 缺少检索花收口选择器")
    require("right:30px" in css, "检索花未移到笺内右端")
    require("padding-right:120px" in css, "检索框未给花让出右侧空间")
    require("plum-rouge.png" in css, "检索花未换胭脂梅素材")
    require("opacity:.66;filter:saturate(1.25) contrast(1.07)" in css,
            "冬季页边朱萼未提亮")

    status, headers, body = fetch("/scenes/search-deco/plum-rouge.png")
    require(status == 200, "胭脂梅素材未正常返回（status=%s）" % status)
    require(body[:8] == b"\x89PNG\r\n\x1a\n", "胭脂梅素材不是 PNG")
    require(len(body) > 100_000, "胭脂梅素材过小：%s 字节" % len(body))
    require("image/png" in (headers.get("Content-Type") or ""), "胭脂梅素材 MIME 不是 image/png")


def check_v229_dots_empty():
    """v229：圈点空态收紧留白，1293×765 首屏说明离开底边。"""
    status, _, body = fetch("/style.css?v=250")
    require(status == 200, "style.css?v=250 未正常返回（status=%s）" % status)
    css = body.decode("utf-8", "replace")
    require(".empty.dots-empty{padding:18px 0 28px;gap:12px}" in css,
            "style.css 缺少 v229 圈点空态留白")

    status, _, body = fetch("/app.js?v=247")
    require(status == 200, "app.js?v=247 未正常返回（status=%s）" % status)
    js = body.decode("utf-8", "replace")
    require('el.empty.classList.add("dots-empty")' in js, "app.js 未标圈点空态")
    require('el.empty.classList.remove("dots-empty")' in js, "app.js 未清圈点空态")


def check_v230_art():
    """v230/v232：岁时八物象、岁时页首去白框。"""
    status, _, body = fetch("/style.css?v=250")
    require(status == 200, "style.css?v=250 未正常返回（status=%s）" % status)
    css = body.decode("utf-8", "replace")
    require("grid-template-columns:80px minmax(0,1fr)" in css,
            "style.css 缺少 v230 节日卡双栏布局")
    require(".fest-art img" in css, "style.css 缺少节令物象图")
    require(".list-head.solar-head .solar-frontis img" in css,
            "style.css 缺少 v230 岁时页首羽化")

    status, _, body = fetch("/app.js?v=247")
    require(status == 200, "app.js?v=247 未正常返回（status=%s）" % status)
    js = body.decode("utf-8", "replace")
    require("ERA_ART" in js, "app.js 未接时代册页")
    require("FESTIVAL_ART" in js, "app.js 未接节令物象")
    require("/scenes/era/01.webp?v=232" in js, "时代册页缓存号未切 v232")
    require("/scenes/festivals/spring.webp?v=232" in js, "节令物象缓存号未切 v232")

    for asset, min_size in (
        ("/scenes/festivals/spring.webp", 20_000),
        ("/scenes/festivals/lantern.webp", 15_000),
        ("/scenes/festivals/qingming.webp", 30_000),
        ("/scenes/festivals/duanwu.webp", 20_000),
        ("/scenes/festivals/qixi.webp", 12_000),
        ("/scenes/festivals/moon.webp", 20_000),
        ("/scenes/festivals/chongyang.webp", 30_000),
        ("/scenes/festivals/chuxi.webp", 20_000),
    ):
        status, headers, body = fetch(asset)
        require(status == 200, "%s 未正常返回（status=%s）" % (asset, status))
        require(body[:4] == b"RIFF" and body[8:12] == b"WEBP", "%s 不是 WebP" % asset)
        require(len(body) > min_size, "%s 体积过小：%s 字节" % (asset, len(body)))
        require("image/webp" in (headers.get("Content-Type") or ""), "%s MIME 不是 image/webp" % asset)


def check_v232_era_plates():
    """v232：诗与时代改为八段各一景，按唐、宋、元、清四章排成册页年表。"""
    status, _, body = fetch("/style.css?v=250")
    require(status == 200, "style.css?v=250 未正常返回（status=%s）" % status)
    css = body.decode("utf-8", "replace")
    require(".era-art img" in css, "style.css 缺少时代册页图")
    require(".era-group-head" in css, "style.css 缺少时代分章标题")
    require(".era-top-label" in css and ".era-top-grid" in css, "style.css 缺少代表诗人栏")
    require(".era-group-note" in css and ".era-group-title" in css, "style.css 缺少章首短注")

    status, _, body = fetch("/app.js?v=247")
    require(status == 200, "app.js?v=247 未正常返回（status=%s）" % status)
    js = body.decode("utf-8", "replace")
    require("ERA_ART" in js, "app.js 缺少时代册页映射")
    require("ERA_GROUPS" in js, "app.js 缺少唐、宋、元、清分章")
    require("代表诗人" in js, "app.js 缺少代表诗人标签")
    require("从四杰到李商隐" in js and "#author=" in js, "app.js 缺少章首短注或诗人入口")
    require("/scenes/era/01.webp?v=232" in js, "时代册页缓存号未切 v232")

    for i in range(1, 9):
        asset = "/scenes/era/%02d.webp" % i
        status, headers, body = fetch(asset)
        require(status == 200, "%s 未正常返回（status=%s）" % (asset, status))
        require(body[:4] == b"RIFF" and body[8:12] == b"WEBP", "%s 不是 WebP" % asset)
        require(len(body) > 20_000, "%s 体积过小：%s 字节" % (asset, len(body)))
        require("image/webp" in (headers.get("Content-Type") or ""), "%s MIME 不是 image/webp" % asset)


def check_v233_seals():
    """v233：全站朱印统一为印泥底纹、纸白字、手压边。"""
    status, _, body = fetch("/style.css?v=250")
    require(status == 200, "style.css?v=250 未正常返回（status=%s）" % status)
    css = body.decode("utf-8", "replace")
    require("v233" in css and "seal-plate.webp" in css, "style.css 缺少 v233 朱印样式")
    for cls in (".author-seal", ".page-edge-seal", ".hd-art-index", ".mood-name-mark", ".mood-seal"):
        require(cls in css, "style.css 缺少朱印选择器：%s" % cls)
    status, headers, body = fetch("/scenes/seal-plate.webp?v=247")
    require(status == 200, "seal-plate.webp 未正常返回（status=%s）" % status)
    require("image/webp" in (headers.get("Content-Type") or ""), "seal-plate.webp MIME 不是 image/webp")
    require(len(body) > 5_000, "seal-plate.webp 过小：%s 字节" % len(body))


def check_v235_art():
    """v235：地点小景去遮罩，诗人六景、二十诗境与精选卷首入库。"""
    status, _, body = fetch("/style.css?v=250")
    require(status == 200, "style.css?v=250 未正常返回（status=%s）" % status)
    css = body.decode("utf-8", "replace")
    m = re.search(r"\.lib-frontis img\{([^}]*)\}", css)
    require(m is not None, "style.css 缺少 .lib-frontis img 规则")
    rule = m.group(1)
    require("mask-image" not in rule and "mask-composite" not in rule,
            ".lib-frontis img 仍用 CSS 遮罩，会重新发糊")
    require("background:transparent" in rule, ".lib-frontis img 未设为透明底")

    m = re.search(r"\.place-frontis img\{([^}]*)\}", css)
    require(m is not None, "style.css 缺少 .place-frontis img 规则")
    place_rule = m.group(1)
    require("mask-image" not in place_rule and "mask-composite" not in place_rule,
            ".place-frontis img 仍用 CSS 遮罩，v235 应改用已烘 alpha 的新图")
    require("background:transparent" in place_rule or "opacity:1" in place_rule,
            ".place-frontis img 未按新图规则收口")
    require(".cipai-frontis.is-alpha img" in css and "mask-image:none" in css,
            "词牌目录页缺少 is-alpha 去遮罩规则")

    status, _, body = fetch("/app.js?v=247")
    require(status == 200, "app.js?v=247 未正常返回（status=%s）" % status)
    js = body.decode("utf-8", "replace")
    for slug in ("hanshi", "yuanqu", "jingxuan", "chuci", "qingci"):
        require("/scenes/frontis/%s.webp" % slug in js, "app.js 缺少体裁卷首 %s" % slug)
    for name in ("shore", "moon", "mountain", "window", "boat", "frontier"):
        path = "/scenes/author-fallback/%s.webp" % name
        require(path in js, "app.js 缺少诗人通用小景 %s" % path)
    require("/scenes/place-frontis/${slug}.webp?v=247" in js,
            "app.js 地点小景未切到 v235 新目录")
    require("is-alpha" in js and "frontis/songci.webp?v=247" in js,
            "词牌目录页未切到 songci 羽化图")

    slugs = ["bashu", "bianjing", "changan", "guilin", "huainan", "jiangnan",
             "jiangzhou", "jinling", "liangzhou", "lingnan", "luoyang", "qilu",
             "saiwai", "sanxia", "taiyuan", "taoyuan", "xiangyang", "xiaoxiang", "youyan"]
    for slug in slugs:
        status, headers, body = fetch("/scenes/place-head/%s.webp?v=247" % slug)
        require(status == 200, "%s 页首未正常返回（status=%s）" % (slug, status))
        require("image/webp" in (headers.get("Content-Type") or ""), "%s 页首 MIME 不是 image/webp" % slug)
        require(len(body) > 100_000, "%s 页首仍偏小（%s 字节），可能不是高清版" % (slug, len(body)))

        status, headers, body = fetch("/scenes/place-frontis/%s.webp?v=247" % slug)
        require(status == 200, "%s 地点小景未正常返回（status=%s）" % (slug, status))
        require("image/webp" in (headers.get("Content-Type") or ""), "%s 地点小景 MIME 不是 image/webp" % slug)
        require(len(body) > 60_000, "%s 地点小景过小（%s 字节）" % (slug, len(body)))
        require(open(os.path.join(ROOT, "static", "scenes", "place-frontis", slug + ".webp"), "rb").read(8)[:4] == b"RIFF",
                "%s 地点小景不是 WebP 容器" % slug)

    genres = ["tangshi", "songshi", "songci", "yuanqu", "shijing", "chuci",
              "qingci", "hanshi", "quanku", "jingxuan"]
    bodies = []
    for slug in genres:
        status, headers, body = fetch("/scenes/frontis/%s.webp?v=247" % slug)
        require(status == 200, "%s 体裁卷首未正常返回（status=%s）" % (slug, status))
        require("image/webp" in (headers.get("Content-Type") or ""), "%s 体裁卷首 MIME 不是 image/webp" % slug)
        require(len(body) > 20_000, "%s 体裁卷首过小：%s 字节" % (slug, len(body)))
        bodies.append(body)
    require(len(set(bodies)) == len(genres), "十类体裁卷首仍有重复文件")
    require(len(bodies[genres.index("jingxuan")]) > 90_000,
            "精选卷首仍是旧图或压缩过小")

    for name in ("shore", "moon", "mountain", "window", "boat", "frontier"):
        status, headers, body = fetch("/scenes/author-fallback/%s.webp?v=247" % name)
        require(status == 200, "%s 诗人小景未正常返回（status=%s）" % (name, status))
        require("image/webp" in (headers.get("Content-Type") or ""), "%s 诗人小景 MIME 不是 image/webp" % name)
        require(len(body) > 80_000, "%s 诗人小景过小（%s 字节）" % (name, len(body)))

    ids = ["311856", "312041", "345168", "312070", "312097", "345178", "312002",
           "312135", "312154", "333400", "333286", "333294", "333457", "333452",
           "312111", "345105", "311912", "345148", "312187", "311837"]
    for sid in ids:
        status, headers, body = fetch("/scenes/%s.webp?v=247" % sid)
        require(status == 200, "%s 诗境未正常返回（status=%s）" % (sid, status))
        require("image/webp" in (headers.get("Content-Type") or ""), "%s 诗境 MIME 不是 image/webp" % sid)
        require(len(body) > 100_000, "%s 诗境过小（%s 字节）" % (sid, len(body)))

    scenes = json.load(open(os.path.join(ROOT, "static", "data", "scenes.json"), encoding="utf-8"))
    require(len(scenes) == 442, "scenes.json 条数不对：%s" % len(scenes))
    for sid in ids:
        require(sid in scenes, "scenes.json 缺少诗境 %s" % sid)
        require(scenes[sid].get("src") == "/scenes/%s.webp" % sid,
                "scenes.json 的 %s src 不对" % sid)


def check_v237_art():
    """v237：再补六十首诗境（唐诗三十、宋词三十），全部 1472×700 WebP。"""
    scene_ids = [
        "309874", "311829", "311843", "311845", "311859", "311861",
        "311888", "311890", "311965", "311970", "311935", "311936",
        "311941", "311994", "311997", "312136", "312147", "312150",
        "312157", "345174", "345172", "345165", "312055", "345142",
        "345201", "345255", "345253", "345271", "311924", "312125",
        "333409", "333415", "333418", "333421", "333291", "333319",
        "333472", "333482", "333484", "333487", "333458", "333459",
        "333464", "333370", "333376", "333383", "333390", "333392",
        "333397", "333403", "333417", "333427", "333429", "333256",
        "333335", "333498", "333369", "333525", "333447", "333361",
    ]
    scenes = json.load(open(os.path.join(ROOT, "static", "data", "scenes.json"), encoding="utf-8"))
    require(len(scenes) == 442, "v249 后 scenes.json 应为 442 条，实际 %s" % len(scenes))
    for sid in scene_ids:
        require(sid in scenes, "scenes.json 缺少 v237 诗境 %s" % sid)
        require(scenes[sid].get("src") == "/scenes/%s.webp" % sid,
                "v237 诗境 %s 的 src 不对" % sid)
        p = os.path.join(ROOT, "static", "scenes", sid + ".webp")
        require(os.path.isfile(p), "缺少 v237 诗境文件 %s" % sid)
        require(os.path.getsize(p) > 100_000, "v237 诗境 %s 过小" % sid)
        head = open(p, "rb").read(12)
        require(head[:4] == b"RIFF" and head[8:12] == b"WEBP",
                "v237 诗境 %s 不是 WebP 容器" % sid)

    for sid in ("311829", "312157", "333397"):
        status, headers, body = fetch("/scenes/%s.webp?v=247" % sid)
        require(status == 200, "v237 诗境 %s 未正常返回（status=%s）" % (sid, status))
        require("image/webp" in (headers.get("Content-Type") or ""),
                "v237 诗境 %s MIME 不是 image/webp" % sid)
        require(len(body) > 100_000, "v237 诗境 %s 过小（%s 字节）" % (sid, len(body)))


def check_v242_art():
    """v242：再补六十首诗境（唐诗三十、宋词三十），全部 1472×700 WebP。"""
    scene_ids = [
        "312153", "312075", "345177", "311986", "312081", "311996",
        "345129", "311958", "312143", "312011", "312124", "312098",
        "311968", "345264", "345183", "311937", "312001", "312095",
        "311978", "311993", "311966", "311964", "311889", "312158",
        "312148", "312134", "311850", "311864", "312072", "312060",
        "333272", "333269", "333282", "333278", "333251", "333257",
        "333254", "333252", "333379", "333386", "333377", "333382",
        "333380", "333477", "333489", "333491", "333490", "333402",
        "333401", "333394", "333462", "333461", "333367", "333513",
        "333360", "333505", "333504", "333521", "333516", "333497",
    ]
    scenes = json.load(open(os.path.join(ROOT, "static", "data", "scenes.json"), encoding="utf-8"))
    require(len(scenes) == 442, "v249 后 scenes.json 应为 442 条，实际 %s" % len(scenes))
    for sid in scene_ids:
        require(sid in scenes, "scenes.json 缺少 v242 诗境 %s" % sid)
        require(scenes[sid].get("src") == "/scenes/%s.webp" % sid,
                "v242 诗境 %s 的 src 不对" % sid)
        p = os.path.join(ROOT, "static", "scenes", sid + ".webp")
        require(os.path.isfile(p), "缺少 v242 诗境文件 %s" % sid)
        require(os.path.getsize(p) > 100_000, "v242 诗境 %s 过小" % sid)
        head = open(p, "rb").read(12)
        require(head[:4] == b"RIFF" and head[8:12] == b"WEBP",
                "v242 诗境 %s 不是 WebP 容器" % sid)

    for sid in ("312153", "345129", "311968", "333272", "333497"):
        status, headers, body = fetch("/scenes/%s.webp?v=247" % sid)
        require(status == 200, "v242 诗境 %s 未正常返回（status=%s）" % (sid, status))
        require("image/webp" in (headers.get("Content-Type") or ""),
                "v242 诗境 %s MIME 不是 image/webp" % sid)
        require(len(body) > 100_000, "v242 诗境 %s 过小（%s 字节）" % (sid, len(body)))


def check_v249_art():
    """v249：再补两轮共 120 首诗境（唐诗 60、宋词 60），全部 1472×700 WebP。"""
    scene_ids = [
        "312079", "311933", "345270", "312162", "311879", "312110",
        "311955", "311957", "311956", "312066", "312073", "312074",
        "311915", "312118", "312076", "312040", "312127", "311967",
        "312144", "312142", "312141", "312049", "311844", "312113",
        "311900", "311927", "311979", "345208", "311897", "312146",
        "333362", "333495", "333330", "333307", "333338", "333363",
        "333263", "333406", "333266", "333339", "333436", "333438",
        "333375", "333475", "333470", "333359", "333284", "333496",
        "333258", "333341", "333345", "333510", "333387", "333412",
        "333413", "333372", "333455", "333467", "333469", "333340",
        "312192", "311914", "345187", "312091", "312094", "311836",
        "311925", "311909", "311898", "311998", "345176", "312140",
        "312188", "345269", "311959", "311984", "311867", "311916",
        "311860", "312160", "312003", "311961", "312107", "312114",
        "312034", "345141", "312132", "311886", "312082", "312053",
        "333357", "333437", "333501", "333312", "333471", "333441",
        "333442", "333478", "333267", "333411", "333313", "333508",
        "333249", "333439", "333446", "333448", "333344", "312874",
        "333300", "333305", "333416", "333298", "333434", "333250",
        "333253", "333350", "333506", "333343", "333507", "333273",
    ]
    scenes = json.load(open(os.path.join(ROOT, "static", "data", "scenes.json"), encoding="utf-8"))
    require(len(scenes) == 442, "v249 后 scenes.json 应为 442 条，实际 %s" % len(scenes))
    for sid in scene_ids:
        require(sid in scenes, "scenes.json 缺少 v249 诗境 %s" % sid)
        require(scenes[sid].get("src") == "/scenes/%s.webp" % sid,
                "v249 诗境 %s 的 src 不对" % sid)
        p = os.path.join(ROOT, "static", "scenes", sid + ".webp")
        require(os.path.isfile(p), "缺少 v249 诗境文件 %s" % sid)
        require(os.path.getsize(p) > 100_000, "v249 诗境 %s 过小" % sid)
        head = open(p, "rb").read(12)
        require(head[:4] == b"RIFF" and head[8:12] == b"WEBP",
                "v249 诗境 %s 不是 WebP 容器" % sid)

    for sid in ("312079", "311933", "312192", "333357", "311886", "333273"):
        status, headers, body = fetch("/scenes/%s.webp?v=250" % sid)
        require(status == 200, "v249 诗境 %s 未正常返回（status=%s）" % (sid, status))
        require("image/webp" in (headers.get("Content-Type") or ""),
                "v249 诗境 %s MIME 不是 image/webp" % sid)
        require(len(body) > 100_000, "v249 诗境 %s 过小（%s 字节）" % (sid, len(body)))


def check_v238_theme():
    """v238：主题页「本季诗选」恢复 1472:700 全幅，不再用 16:9 裁横图。"""
    status, _, css = fetch("/style.css?v=250")
    require(status == 200, "style.css?v=250 未正常返回（status=%s）" % status)
    css = css.decode("utf-8")
    require(".season-poem-img{display:block;line-height:0;aspect-ratio:1472/700" in css,
            "主题诗选卡未按 1472:700 显示")
    status, _, js = fetch("/app.js?v=247")
    require(status == 200, "app.js?v=247 未正常返回（status=%s）" % status)
    js = js.decode("utf-8")
    require("theme-winter-inset.webp" not in js,
            "主题诗选仍在使用竖版 inset 图")


def check_v244_chrome():
    """v244：标题栏印章换宋体与浅朱色，并回归品牌对齐、菜单、贴靠与自绘窗栏。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ('id="readerKeyHint"', 'id="focusHint"', 'id="winbar"',
                   'id="winbarDrag"', 'id="winMin"', 'id="winMax"',
                   'id="winClose"', 'data-edge="e"', 'id="winMenuBtn"', 'class="win-dots"',
                   'id="winSnapMenu"', 'data-snap="left"', 'data-snap="right"',
                   'id="cmdk"', 'id="cmdkInput"', 'id="helpSheet"',
                   'id="aboutSheet"'):
        require(needle in index, "index.html 缺少 v244 桌面契约：%s" % needle)
    for needle in ('id="sceneView"', 'id="sceneViewImg"', 'id="sceneViewCap"',
                   "点开看全幅"):
        require(needle not in index, "index.html 仍保留全幅看图层：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in ("#winbar{", ".win-resize", ".reader-keyhint",
                   "@media (min-width:1600px)", "@media (min-width:2200px)",
                   ".cmdk-panel{", ".win-snap-menu{", ".desk-panel{", ".win-menu{", ".win-dots"):
        require(needle in css, "style.css 缺少 v244 桌面契约：%s" % needle)
    for needle in (".scene-view{", ".reader-scene-zoom"):
        require(needle not in css, "style.css 仍保留全幅看图层：%s" % needle)
    seal = re.search(r"\.winbar-seal\{(.*?)\}", css, re.S)
    require(seal is not None, "style.css 缺少 .winbar-seal 规则")
    seal_css = seal.group(1) if seal else ""
    require("font-family:var(--serif)" in seal_css and "font-size:13px" in seal_css
            and "font-weight:500" in seal_css and "color:#A7624C" in seal_css,
            ".winbar-seal 未使用 v244 的宋体浅朱色样式")

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("exportDeskNotes", "导出札记", "initDesktopExperience",
                   "openCmdk", "toggleCmdk", "toggleHelp", "openWinMenu",
                   "start_drag", "start_resize", "toggle_max", "DESK_CMDS"):
        require(needle in js, "app.js 缺少 v244 桌面契约：%s" % needle)
    for needle in ("openSceneViewer", "closeSceneViewer", "点开看全幅"):
        require(needle not in js, "app.js 仍保留全幅看图层：%s" % needle)


def check_v246_motion():
    """v246：五处轻动效 + v245 落印/吸墨，均带 reduced-motion 降级。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ("style.css?v=250", "/js/app-core.js?v=250", "v250"):
        require(needle in index, "index.html 未切到 v247：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (
        "body.booting .winbar-seal{animation:none}",
        "animation:sealLand .45s",
        "sealHalo .46s",
        "@keyframes sealLand{",
        "@keyframes sealHalo{",
        ".reader-body.is-inking .poem-line{",
        "@keyframes poemInk{",
        ".reader.in .reader-scene img{",
        "@keyframes sceneSink{",
        ".life-list.is-life::before{",
        "@keyframes lifeLine{",
        ".life-item.is-life::before{",
        "@keyframes lifeDot{",
        ".grid.lib-mode .card.lib-card:active{",
        ".eye-stage.is-shifting .eye-stage-char{",
        "@keyframes eyeGlyphIn{",
        ".eye-stage.is-shifting .eye-stage-copy{",
        ".poem-line.is-note-inking .line-text::after{",
        "@keyframes noteInkDot{",
        ".poem-margin.is-note-reveal{",
        "@keyframes notePaper{",
        ".reader-paper.is-page-push{",
        "@keyframes pagePush{",
    ):
        require(needle in css, "style.css 缺少 v246 动效契约：%s" % needle)
    seal_reduce = re.search(
        r"@media \(prefers-reduced-motion:reduce\)\{\s*\.winbar-seal\{animation:none!important\}\s*\}",
        css,
    )
    require(seal_reduce is not None, "标题栏落印缺少 reduced-motion 降级")
    reader_reduce = re.search(
        r"@media \(prefers-reduced-motion:reduce\)\{\s*\.reader-body\.is-inking \.poem-line\{(.*?)\}\s*\}",
        css,
        re.S,
    )
    require(reader_reduce is not None, "诗句吸墨缺少 reduced-motion 降级")
    require("animation:none!important" in reader_reduce.group(1)
            and "opacity:1!important" in reader_reduce.group(1),
            "诗句吸墨的 reduced-motion 降级不完整")
    v246_reduce = re.search(
        r"@media \(prefers-reduced-motion:reduce\)\{\s*\.life-list\.is-life::before,(.*?)\n\}",
        css,
        re.S,
    )
    require(v246_reduce is not None, "v246 五处动效缺少 reduced-motion 降级")
    require(".reader-paper.is-page-push" in v246_reduce.group(1)
            and ".grid.lib-mode .card.lib-card:hover" in v246_reduce.group(1)
            and "transform:none!important" in v246_reduce.group(1),
            "v246 的 reduced-motion 降级不完整")

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in ("function playPoemInk", "Math.min(i * 35, cap) + wait",
                   "playPoemInk(el.rBody, pushDir ? 60 : 0)",
                   "function playPagePush", "playPagePush(pushDir)",
                   "readerPushDir = dir", "openReader(p, anchorLine, pushDir, resume)",
                   "function playLifeLine", "playLifeLine(el.aLife)",
                   "function playEyeShift", "playEyeShift(stage)",
                   "function inkNote", "inkNote(row, line, v)"):
        require(needle in js, "app.js 缺少 v246 动效契约：%s" % needle)

    status, _, body = fetch("/boot.js")
    require(status == 200, "boot.js 返回 %s" % status)
    boot = body.decode("utf-8")
    require('classList.remove("booting")' in boot,
            "boot.js 结束后未移除 booting，落印无法启动")


def check_v247_resume():
    """v247：续读记住读到第几句、滚动位置与专注，回到原句并落一枚短签。"""
    status, _, body = fetch("/")
    require(status == 200, "/ 返回 %s" % status)
    index = body.decode("utf-8")
    for needle in ("style.css?v=250", "/js/app-core.js?v=250", "v250"):
        require(needle in index, "index.html 未切到 v247：%s" % needle)

    status, _, body = fetch("/style.css")
    require(status == 200, "style.css 返回 %s" % status)
    css = body.decode("utf-8")
    for needle in (".yesterday .y-i{", ".resume-tag{", "@keyframes resumeTag{"):
        require(needle in css, "style.css 缺少 v247 续读样式：%s" % needle)
    reduce = re.search(
        r"@media \(prefers-reduced-motion:reduce\)\{\s*\.resume-tag\{animation:none!important;opacity:\.82;transform:none\}\s*\}",
        css,
    )
    require(reduce is not None, "v247 读到小签缺少 reduced-motion 降级")

    status, _, body = fetch("/app.js")
    require(status == 200, "app.js 返回 %s" % status)
    js = body.decode("utf-8")
    for needle in (
        'const RESUME_KEY = "shiyu.resume."',
        "function readResume",
        "function saveResume",
        "function readerLineAtCenter",
        "function queueSaveResume",
        "openPoem(last.id, true, line, true)",
        "scrollReaderToLine(resumeLine, !!resume)",
        "setFocus(!!(resumeData && resumeData.focus), true)",
    ):
        require(needle in js, "app.js 缺少 v247 续读契约：%s" % needle)

    home_resume = re.search(
        r"el\.empty\.hidden = true;\s*if \(el\.yesterday\) el\.yesterday\.hidden = true;\s*paintYesterday\(\);",
        js,
    )
    require(home_resume is not None, "app.js 首页 loadHome 未画续读入口")
    home_route = re.search(
        r'history\.replaceState\(null, "", back\);\s*lastRoutedHash = null;',
        js,
    )
    require(home_route is not None, "app.js 关闭阅读页回首页时未强制重路由")

    app_path = os.path.join(ROOT, "app.py")
    require(os.path.isfile(app_path), "缺少 app.py")
    with open(app_path, encoding="utf-8") as f:
        app_src = f.read()
    for needle in (
        'WEBVIEW_DIR = os.path.join(STATE_DIR, "webview")',
        "private_mode=False",
        "storage_path=WEBVIEW_DIR",
    ):
        require(needle in app_src, "app.py 缺少 v247 续读持久化配置：%s" % needle)


def check_package():
    exe = os.path.join(ROOT, "ShiYu.exe")
    require(os.path.isfile(exe), "缺少 ShiYu.exe")
    size = os.path.getsize(exe)
    require(size > 10_000_000, "ShiYu.exe 过小：%s 字节" % size)


CHECKS = [
    ("页面与版本号", check_index),
    ("v173 页边题识", check_v173_edges),
    ("v177 五件扩展", check_v177_five),
    ("v178 四件扩展", check_v178_four),
    ("v184 四读与墨尽印现", check_v184_reads),
    ("v185 诗境画心与色笺案头", check_v185_paintings),
    ("v186 诗眼物候与纸上天气", check_v186_reader_layers),
    ("v187 纸上的光", check_v187_paper_light),
    ("v196 断简与字谱", check_v191_fragments_eyes),
    ("四扇门 / 书桌 / 案头 / 诗路", check_v118_shell),
    ("字体 CSS / MIME", check_font_css),
    ("字体二进制 / MIME", check_font_binary),
    ("作者名字体 CSS", check_author_font_css),
    ("作者名字体二进制", check_author_font_binary),
    ("字体文件与 OFL", check_font_tree),
    ("诗地图 19 处", check_map),
    ("李白生卒年", check_author_libai),
    ("生卒年覆盖率与误判", check_author_years),
    ("非人名作者接口", check_author_non_person),
    ("诗人印 / 生卒年算法", check_seal_algorithm),
    ("诗人印 / 卷末联动契约", check_frontend_contract),
    ("名句 id 精确映射与改指", check_quote_mapping),
    ("v197 页心与画心", check_v197_page_art),
    ("v204 句签十帖", check_v204_moods),
    ("v206 意象句谱", check_v206_imagery),
    ("v206 十帖纸性", check_v206_moods),
    ("v208 检索笺", check_v208_search),
    ("v209 检索页", check_v209_search),
    ("v210 检索笺墨梅", check_v210_plum),
    ("v211 检索枝随四时", check_v211_seasons),
    ("v213 补画与词牌并称", check_v213_fill_art),
    ("v214 版式与回卷收口", check_v214_polish),
    ("v215 案头清供与读记", check_v215_finish),
    ("v223 彩色图与去绿白框", check_v223_finish),
    ("v224 四季枝与地域色", check_v224_finish),
    ("v227 巡检七项修正", check_v227_fixes),
    ("v228 检索花与页边梅", check_v228_search_flower),
    ("v229 圈点空态留白", check_v229_dots_empty),
    ("v230 时代长卷与节令物象", check_v230_art),
    ("v232 时代八景册页", check_v232_era_plates),
    ("v233 全站朱印", check_v233_seals),
    ("v235 六景、二十诗境与地点小景", check_v235_art),
    ("v237 六十首新诗境", check_v237_art),
    ("v242 六十首新诗境", check_v242_art),
    ("v249 一百二十首新诗境", check_v249_art),
    ("v250 首页大图与缓存收口", check_v250_assets),
    ("v238 主题诗选全幅", check_v238_theme),
    ("v244 标题栏印章与桌面交互", check_v244_chrome),
    ("v246 五处轻动效与诗句吸墨", check_v246_motion),
    ("v247 续读回原处", check_v247_resume),
    ("临时字体路由已移除", check_removed_debug_route),
    ("打包产物", check_package),
]


def main():
    parser = argparse.ArgumentParser(description="诗屿 smoke test")
    parser.add_argument("--port", type=int, default=8390, help="本地服务端口，默认 8390")
    parser.add_argument("--wait", type=float, default=15, help="等待服务启动的秒数，默认 15")
    parser.add_argument("--source", action="store_true", help="源码模式：跳过 ShiYu.exe 打包产物检查")
    args = parser.parse_args()

    global BASE
    BASE = "http://127.0.0.1:%d" % args.port
    print("诗屿 smoke test -> %s" % BASE)
    if args.source:
        print("源码模式：跳过“打包产物”检查")

    if not wait_server(args.wait):
        return 2

    checks = [(name, fn) for name, fn in CHECKS if not (args.source and fn is check_package)]
    failed = []
    for name, fn in checks:
        try:
            fn()
            print("  ok   %s" % name)
        except Exception as e:
            failed.append((name, str(e)))
            print("  FAIL %s：%s" % (name, e))

    if failed:
        print("\n%d 项失败：" % len(failed))
        for name, message in failed:
            print(" - %s：%s" % (name, message))
        return 1

    print("\n全部通过（%d 项）" % len(checks))
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    sys.exit(main())





















