# -*- coding: utf-8 -*-
"""诗屿桌面窗口（pywebview / WebView2）。

开发：python app.py
打包：见 build.ps1
"""
import ctypes
import ctypes.wintypes as wintypes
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


class WindowChrome:
    """v240 无边框窗口的纸色标题栏。

    pywebview 在 Windows 上不支持纸色原生标题栏，所以改成 frameless，
    自己画标题栏；拖动、缩放、最小化、最大化、关闭都走 Win32。
    """

    def __init__(self, maximized=False):
        self._win = None
        self._hwnd = None
        self._drag_lock = threading.Lock()
        self._resize_lock = threading.Lock()
        self._maximized = bool(maximized)

    def bind(self):
        if sys.platform != "win32":
            return
        u = ctypes.windll.user32
        u.FindWindowW.restype = wintypes.HWND
        self._hwnd = u.FindWindowW(None, "诗屿")
        return self._maximized

    def is_maximized(self):
        try:
            if not self._hwnd:
                self.bind()
            if self._hwnd:
                return bool(ctypes.windll.user32.IsZoomed(self._hwnd))
        except Exception:
            pass
        return self._maximized

    def toggle_max(self):
        target = not self._maximized
        self._maximized = target
        try:
            if target:
                self._win.maximize()
            else:
                self._win.restore()
        except Exception:
            self._maximized = not target
        return target

    def minimize(self):
        try:
            self._win.minimize()
        except Exception:
            pass
        return True

    def close(self):
        try:
            self._win.destroy()
        except Exception:
            pass
        return True

    def start_drag(self):
        if self._maximized or self._drag_lock.locked():
            return False
        threading.Thread(target=self._drag_loop, daemon=True).start()
        return True

    def _drag_loop(self):
        if not self._drag_lock.acquire(blocking=False):
            return
        try:
            if not self._hwnd:
                self.bind()
            if not self._hwnd:
                return
            u = ctypes.windll.user32
            pt = wintypes.POINT()
            rect = wintypes.RECT()
            if not u.GetCursorPos(ctypes.byref(pt)):
                return
            if not u.GetWindowRect(self._hwnd, ctypes.byref(rect)):
                return
            sx, sy = pt.x, pt.y
            x0, y0 = rect.left, rect.top
            while u.GetAsyncKeyState(0x01) & 0x8000:
                u.GetCursorPos(ctypes.byref(pt))
                u.SetWindowPos(
                    self._hwnd,
                    0,
                    x0 + (pt.x - sx),
                    y0 + (pt.y - sy),
                    0,
                    0,
                    0x0001 | 0x0004 | 0x0010,  # NOSIZE | NOZORDER | NOACTIVATE
                )
                time.sleep(0.008)
            # 拖到屏幕最上方时等同于最大化
            if pt.y <= 4:
                self.toggle_max()
        finally:
            self._drag_lock.release()

    def start_resize(self, edge):
        if self._maximized or self._resize_lock.locked():
            return False
        if edge not in ("n", "s", "e", "w", "ne", "nw", "se", "sw"):
            return False
        threading.Thread(target=self._resize_loop, args=(edge,), daemon=True).start()
        return True

    def _resize_loop(self, edge):
        if not self._resize_lock.acquire(blocking=False):
            return
        try:
            if not self._hwnd:
                self.bind()
            if not self._hwnd:
                return
            u = ctypes.windll.user32
            pt = wintypes.POINT()
            rect = wintypes.RECT()
            if not u.GetCursorPos(ctypes.byref(pt)):
                return
            if not u.GetWindowRect(self._hwnd, ctypes.byref(rect)):
                return
            sx, sy = pt.x, pt.y
            x0, y0, r0, b0 = rect.left, rect.top, rect.right, rect.bottom
            dpi = u.GetDpiForWindow(self._hwnd) or 96
            scale = dpi / 96.0
            min_w, min_h = int(1000 * scale), int(680 * scale)
            while u.GetAsyncKeyState(0x01) & 0x8000:
                u.GetCursorPos(ctypes.byref(pt))
                dx, dy = pt.x - sx, pt.y - sy
                left, top, right, bottom = x0, y0, r0, b0
                if "w" in edge:
                    left = min(x0 + dx, r0 - min_w)
                if "e" in edge:
                    right = max(r0 + dx, x0 + min_w)
                if "n" in edge:
                    top = min(y0 + dy, b0 - min_h)
                if "s" in edge:
                    bottom = max(b0 + dy, y0 + min_h)
                u.SetWindowPos(
                    self._hwnd,
                    0,
                    left,
                    top,
                    right - left,
                    bottom - top,
                    0x0004 | 0x0010,  # NOZORDER | NOACTIVATE
                )
                time.sleep(0.008)
        finally:
            self._resize_lock.release()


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

    chrome = WindowChrome(maximized=geo.get("max", False))
    win = webview.create_window(
        "诗屿",
        url="http://127.0.0.1:%d/?desktop=1&v=240" % PORT,
        width=geo.get("w", 1280),
        height=geo.get("h", 880),
        x=geo.get("x"),
        y=geo.get("y"),
        min_size=(1000, 680),
        background_color="#F7F4EC",
        maximized=geo.get("max", False),
        frameless=True,
        easy_drag=False,
        shadow=False,
        js_api=chrome,
    )
    chrome._win = win
    win.events.shown += chrome.bind
    win.events.closing += lambda: save_geo(win)
    webview.start(debug=False)


if __name__ == "__main__":
    main()


