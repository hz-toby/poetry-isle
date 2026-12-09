# -*- coding: utf-8 -*-
"""诗屿桌面窗口（pywebview / WebView2）。

开发：python app.py
打包：见 build.ps1
"""
import ctypes
import json
import os
import socket
import sys
import threading
import time

import webview


def app_root():
    if getattr(sys, "frozen", False):
        return os.path.dirname(os.path.abspath(sys.executable))
    return os.path.dirname(os.path.abspath(__file__))


ROOT = app_root()
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

import server  # noqa: E402  (需要先设好 ROOT)

PORT = server.PORT

# 窗口几何存这里：和 exe 分开放，重装 exe 也不会丢
STATE_DIR = os.path.join(os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"), "ShiYu")
GEO_FILE = os.path.join(STATE_DIR, "window.json")


def screen_box():
    try:
        u = ctypes.windll.user32
        return (
            u.GetSystemMetrics(76),  # 虚拟屏左上 X
            u.GetSystemMetrics(77),
            u.GetSystemMetrics(78),  # 虚拟屏宽
            u.GetSystemMetrics(79),
        )
    except Exception:
        return 0, 0, 1920, 1080


def load_geo():
    try:
        with open(GEO_FILE, encoding="utf-8") as f:
            o = json.load(f)
        w = int(o.get("w") or 0)
        h = int(o.get("h") or 0)
        if not (900 <= w <= 6000 and 600 <= h <= 4000):
            return None
        sx, sy, sw, sh = screen_box()
        x = o.get("x")
        y = o.get("y")
        # 换过显示器或拔过外接屏时，别把窗口放到看不见的地方
        if x is None or y is None or x + w < sx + 120 or x > sx + sw - 120 or y + h < sy + 80 or y > sy + sh - 80:
            x, y = None, None
        return {"w": w, "h": h, "x": x, "y": y, "max": bool(o.get("max"))}
    except Exception:
        return None


def save_geo(win):
    try:
        os.makedirs(STATE_DIR, exist_ok=True)
        w = int(win.width or 0)
        h = int(win.height or 0)
        if w < 400 or h < 300:
            return
        sx, sy, sw, sh = screen_box()
        o = {"w": w, "h": h, "x": win.x, "y": win.y}
        if w >= sw - 40 and h >= sh - 40:
            o["max"] = True
        with open(GEO_FILE, "w", encoding="utf-8") as f:
            json.dump(o, f)
    except Exception:
        pass


def port_open(port, timeout=0.35):
    s = socket.socket()
    s.settimeout(timeout)
    try:
        s.connect(("127.0.0.1", port))
        return True
    except Exception:
        return False
    finally:
        try:
            s.close()
        except Exception:
            pass


def serve():
    try:
        httpd = server.ThreadingHTTPServer(("127.0.0.1", PORT), server.Handler)
        httpd.daemon_threads = True
        httpd.serve_forever()
    except Exception as e:
        print("server stopped:", e)


def warm():
    """后台把词牌、赠答、诗地图、主题、节气几张索引建好，别让第一次点进去等太久。"""
    for fn in (
        server.theme_index,
        server.color_index,
        server.solar_index,
        server.place_index,
        server.cipai_index,
        server.network_index,
    ):
        try:
            fn()
        except Exception:
            pass


def main():
    if not port_open(PORT):
        threading.Thread(target=serve, daemon=True).start()
        for _ in range(40):
            if port_open(PORT):
                break
            time.sleep(0.15)
        threading.Thread(target=warm, daemon=True).start()

    geo = load_geo() or {}

    win = webview.create_window(
        "诗屿 · 诗词",
        url="http://127.0.0.1:%d/" % PORT,
        width=geo.get("w", 1280),
        height=geo.get("h", 880),
        x=geo.get("x"),
        y=geo.get("y"),
        min_size=(1000, 680),
        background_color="#F7F4EC",
        maximized=geo.get("max", False),
    )
    win.events.closing += lambda: save_geo(win)
    webview.start(debug=False)


if __name__ == "__main__":
    main()
