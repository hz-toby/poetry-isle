# -*- coding: utf-8 -*-
"""诗屿静态检查：不启动服务，也不依赖 1.7GB 诗词库。

公开仓库的 CI 和本地提交前都可以跑：
    python scripts/check_static.py
"""
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STATIC = ROOT / "static"
ERRORS = []


def check(condition, message):
    if not condition:
        ERRORS.append(message)


def read(path):
    return path.read_text(encoding="utf-8")


def main():
    index = STATIC / "index.html"
    app_js = STATIC / "app.js"
    style_css = STATIC / "style.css"
    scenes_file = STATIC / "data" / "scenes.json"

    for path in (index, app_js, style_css, scenes_file, ROOT / "app.py", ROOT / "server.py",
                 ROOT / "server_favorites.py"):
        check(path.is_file(), "缺少文件：%s" % path.relative_to(ROOT))

    if ERRORS:
        return report()

    html = read(index)
    check("v247" in html, "index.html 版本号不是 v247")
    check("app.js?v=247" in html, "index.html 没有引用 app.js?v=247")
    check("style.css?v=247" in html, "index.html 没有引用 style.css?v=247")

    js = read(app_js)
    check("?v=247" in js, "app.js 没有 v247 缓存号")
    check("RESUME_KEY" in js, "app.js 缺少 v247 续读键")
    check("shiyu.resume." in js, "app.js 缺少续读存储前缀")
    check("prefers-reduced-motion" in js or "reduced-motion" in js,
          "app.js 缺少减少动效处理")

    app = read(ROOT / "app.py")
    check("private_mode=False" in app, "app.py 没有关闭 WebView2 隐私模式")
    check("storage_path=WEBVIEW_DIR" in app, "app.py 没有固定 WebView2 存储目录")
    check("STATE_DIR = server.STATE_DIR" in app, "app.py 没有复用 server 的用户状态目录")
    check("?desktop=1&v=247" in app, "app.py 启动 URL 不是 v247")

    server = read(ROOT / "server.py")
    check("from server_favorites import FavoritesStore" in server,
          "server.py 没有从独立模块导入收藏存储")
    check('FAV_DB = os.path.join(STATE_DIR, "favorites.db")' in server,
          "server.py 收藏库没有放到用户目录")
    check("os.makedirs(STATE_DIR, exist_ok=True)" in server,
          "server.py 没有在启动时创建用户状态目录")

    try:
        scenes = json.loads(read(scenes_file))
    except Exception as exc:
        ERRORS.append("scenes.json 不是合法 JSON：%s" % exc)
        scenes = {}
    check(len(scenes) == 322, "scenes.json 应为 322 条，实际 %d 条" % len(scenes))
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
    for path in [ROOT / "app.py", ROOT / "server.py", index, app_js, style_css]:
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
    print("静态检查通过：版本号、322 幅诗境、92 个字体、存储配置、无本机路径。")
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    sys.exit(main())
