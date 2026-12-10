# -*- coding: utf-8 -*-
"""诗屿静态检查：不启动服务，也不依赖 1.7GB 诗词库。

公开仓库的 CI 和本地提交前都可以跑：
    python scripts/check_static.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STATIC = ROOT / "static"
VERSION = "v250"
CACHE_VERSION = "v=250"
APP_MODULES = [
    "app-core.js", "app-library.js", "app-home.js", "app-almanac.js",
    "app-atlas.js", "app-reader.js", "app-search.js", "app-route.js",
    "app-desk.js", "app-boot.js",
]
ERRORS = []


def check(condition, message):
    if not condition:
        ERRORS.append(message)


def read(path):
    return path.read_text(encoding="utf-8")


def main():
    index = STATIC / "index.html"
    app_modules = [STATIC / "js" / name for name in APP_MODULES]
    style_css = STATIC / "style.css"
    scenes_file = STATIC / "data" / "scenes.json"

    required = [index, style_css, scenes_file, ROOT / "app.py", ROOT / "server.py",
                ROOT / "server_favorites.py", ROOT / "version.py"] + app_modules
    for path in required:
        check(path.is_file(), "缺少文件：%s" % path.relative_to(ROOT))

    if ERRORS:
        return report()

    html = read(index)
    check(VERSION in html, "index.html 版本号不是 %s" % VERSION)
    check("style.css?%s" % CACHE_VERSION in html,
          "index.html 没有引用 style.css?%s" % CACHE_VERSION)
    for name in APP_MODULES:
        check("/js/%s?%s" % (name, CACHE_VERSION) in html,
              "index.html 没有按顺序引用 /js/%s?%s" % (name, CACHE_VERSION))
    check(not (STATIC / "app.js").exists(), "static/app.js 仍存在，旧单体没有清掉")
    check((STATIC / "scenes" / "home-hanjiang-key.webp").is_file(),
          "缺少首页冬季主图 WebP")
    check(not (STATIC / "scenes" / "home-hanjiang-key.png").exists(),
          "首页冬季主图 PNG 仍在 static")
    check((STATIC / "paper-authored.webp").is_file(), "缺少纸纹 WebP")
    check(not (STATIC / "paper-authored.jpg").exists(), "旧纸纹 JPG 仍在 static")
    check(not list((STATIC / "data").glob("*.bak*")), "static/data 仍有旧备份")
    check(not list((STATIC / "scenes" / "search-deco").glob("*-raw.png")),
          "搜索页装饰仍有未裁切 raw 图")

    js = "\n".join(read(path) for path in app_modules)
    check("home-hanjiang-key.png" not in js, "前端仍回退到冬季主图 PNG")
    check("RESUME_KEY" in js, "前端模块缺少续读键")
    check("shiyu.resume." in js, "前端模块缺少续读存储前缀")
    check("prefers-reduced-motion" in js or "reduced-motion" in js,
          "前端模块缺少减少动效处理")
    check("checkForUpdates" in js and "api.github.com/repos/hz-toby/poetry-isle" in js,
          "前端模块缺少手动检查更新")
    check("open_external" in js, "前端模块缺少外链桥接调用")

    app = read(ROOT / "app.py")
    check("private_mode=False" in app, "app.py 没有关闭 WebView2 隐私模式")
    check("storage_path=WEBVIEW_DIR" in app, "app.py 没有固定 WebView2 存储目录")
    check("STATE_DIR = server.STATE_DIR" in app, "app.py 没有复用 server 的用户状态目录")
    check("version.VERSION_TAG" in app, "app.py 启动 URL 没有使用统一版本号")
    check("def open_external" in app, "app.py 没有外链桥接方法")

    server = read(ROOT / "server.py")
    check("from server_favorites import FavoritesStore" in server,
          "server.py 没有从独立模块导入收藏存储")
    check("from version import VERSION, VERSION_TAG, RELEASES_URL" in server,
          "server.py 没有从 version.py 读取版本")
    check('FAV_DB = os.path.join(STATE_DIR, "favorites.db")' in server,
          "server.py 收藏库没有放到用户目录")
    check("os.makedirs(STATE_DIR, exist_ok=True)" in server,
          "server.py 没有在启动时创建用户状态目录")
    check('p == "/api/version"' in server, "server.py 缺少 /api/version")
    check('p.startswith("/js/")' in server, "server.py 没有放行 /js/ 前端模块")
    check('cache = "no-cache"' in server, "server.py 图片没有改为每次校验缓存")
    check('"X-Content-Type-Options", "nosniff"' in server,
          "server.py 缺少 X-Content-Type-Options")

    try:
        scenes = json.loads(read(scenes_file))
    except Exception as exc:
        ERRORS.append("scenes.json 不是合法 JSON：%s" % exc)
        scenes = {}
    check(len(scenes) == 442, "scenes.json 应为 442 条，实际 %d 条" % len(scenes))
    missing = []
    for poem_id, meta in scenes.items():
        src = (meta or {}).get("src") or ""
        if not src.startswith("/scenes/"):
            missing.append("%s 的 src 不是 /scenes/ 路径" % poem_id)
            continue
        if not (STATIC / src.lstrip("/")).is_file():
            missing.append("%s 缺图：%s" % (poem_id, src))
    check(not missing, "诗境图缺失：%s" % "；".join(missing[:8]))

    fonts = list((STATIC / "fonts" / "mashanzheng").glob("*.woff2"))
    check(len(fonts) == 92, "马善政字体应为 92 个 woff2，实际 %d 个" % len(fonts))
    check((STATIC / "fonts" / "MaShanZheng-OFL.txt").is_file(),
          "缺少 MaShanZheng-OFL.txt")

    # 防止把本机绝对路径带进公开仓库。
    leaks = []
    for path in [ROOT / "app.py", ROOT / "server.py", index, style_css] + app_modules:
        text = read(path)
        for pattern in (r"C:\\Users\\[^\s\"']+", r"/Users/[^\s\"']+"):
            for match in re.finditer(pattern, text):
                leaks.append("%s: %s" % (path.relative_to(ROOT), match.group(0)))
    check(not leaks, "发现本机绝对路径：%s" % "；".join(leaks[:5]))

    return report()


def report():
    if ERRORS:
        print("静态检查失败（%d 项）：" % len(ERRORS))
        for error in ERRORS:
            print(" - %s" % error)
        return 1
    print("静态检查通过：版本号、10 个前端模块、442 幅诗境、92 个字体、WebP 大图、缓存与存储配置、无本机路径。")
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    sys.exit(main())

