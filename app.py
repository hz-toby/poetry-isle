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
import webbrowser

import webview


def app_root():
    if getattr(sys, "frozen", False):
        return os.path.dirname(os.path.abspath(sys.executable))
    return os.path.dirname(os.path.abspath(__file__))


ROOT = app_root()
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

import server  # noqa: E402  (需要先设好 ROOT)
import version  # noqa: E402

PORT = server.PORT

# 窗口几何与 WebView2 存储跟 server 共用同一个用户状态目录
STATE_DIR = server.STATE_DIR
GEO_FILE = os.path.join(STATE_DIR, "window.json")
WEBVIEW_DIR = os.path.join(STATE_DIR, "webview")
_geo_dirty = False


class MONITORINFO(ctypes.Structure):
    _fields_ = [
        ("cbSize", wintypes.DWORD),
        ("rcMonitor", wintypes.RECT),
        ("rcWork", wintypes.RECT),
        ("dwFlags", wintypes.DWORD),
    ]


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
        if not (600 <= w <= 6000 and 500 <= h <= 4000):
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


def save_geo(win, force=False):
    global _geo_dirty
    if not force and not _geo_dirty:
        # 启动时 WebView2 会先报一次客户区尺寸；没被用户动过就不落盘，
        # 免得每次开窗都按客户区把外沿削掉一圈。
        return
    try:
        os.makedirs(STATE_DIR, exist_ok=True)
        w = int(win.width or 0)
        h = int(win.height or 0)
        # pywebview 的 width/height 是客户区逻辑尺寸；无边框窗口外沿还差一圈。
        # 存外沿，并按窗口 DPI 折回逻辑像素，重启后才不会一轮轮缩水。
        try:
            u = ctypes.windll.user32
            u.FindWindowW.restype = wintypes.HWND
            hwnd = u.FindWindowW(None, "诗屿")
            if hwnd:
                rect = wintypes.RECT()
                if u.GetWindowRect(hwnd, ctypes.byref(rect)):
                    scale = 1.0
                    try:
                        dpi = u.GetDpiForWindow(hwnd) or 96
                        scale = dpi / 96.0
                    except Exception:
                        pass
                    w = int(round((rect.right - rect.left) / scale))
                    h = int(round((rect.bottom - rect.top) / scale))
        except Exception:
            pass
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


_last_geo_save = 0.0
_started_at = time.monotonic()


def save_geo_soon(win):
    """拖动/缩放会连续触发事件，轻一点写，别每次鼠标移动都落盘。"""
    global _last_geo_save, _geo_dirty
    now = time.monotonic()
    if now - _started_at < 2.5:
        # 开窗头两秒的 moved/resized 是 WebView2 自己在报客户区，不是用户操作。
        return
    if now - _last_geo_save < 0.45:
        return
    _last_geo_save = now
    _geo_dirty = True
    save_geo(win)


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
    """无边框窗口的纸色标题栏。

    pywebview 在 Windows 上不支持纸色原生标题栏，所以改成 frameless，
    自己画标题栏；拖动、缩放、三键和贴靠都走 Win32。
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
        self._apply_dwm()
        return self._maximized

    def _apply_dwm(self):
        """圆角 + 纸色细边框。失败就算了，不影响窗口本身。"""
        if not self._hwnd:
            return
        try:
            dwm = ctypes.windll.dwmapi
            # DWMWA_WINDOW_CORNER_PREFERENCE = 33, DWMWCP_ROUND = 2
            corner = ctypes.c_int(2)
            dwm.DwmSetWindowAttribute(self._hwnd, 33, ctypes.byref(corner), ctypes.sizeof(corner))
            # DWMWA_BORDER_COLOR = 34, COLORREF 是 0x00BBGGRR
            border = ctypes.c_int(0x00E8F1F7)
            dwm.DwmSetWindowAttribute(self._hwnd, 34, ctypes.byref(border), ctypes.sizeof(border))
        except Exception:
            pass

    def _work_area(self):
        """光标所在显示器的可用区域（已扣任务栏）。"""
        try:
            u = ctypes.windll.user32
            pt = wintypes.POINT()
            u.GetCursorPos(ctypes.byref(pt))
            u.MonitorFromPoint.argtypes = [wintypes.POINT, wintypes.DWORD]
            u.MonitorFromPoint.restype = wintypes.HMONITOR
            hmon = u.MonitorFromPoint(pt, 2)  # MONITOR_DEFAULTTONEAREST
            mi = MONITORINFO()
            mi.cbSize = ctypes.sizeof(mi)
            u.GetMonitorInfoW.argtypes = [wintypes.HMONITOR, ctypes.POINTER(MONITORINFO)]
            u.GetMonitorInfoW.restype = wintypes.BOOL
            if hmon and u.GetMonitorInfoW(hmon, ctypes.byref(mi)):
                return mi.rcWork
        except Exception:
            pass
        u = ctypes.windll.user32
        return wintypes.RECT(0, 0, u.GetSystemMetrics(0), u.GetSystemMetrics(1))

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

    def snap(self, zone):
        """把窗口贴到光标所在屏幕的左/右/上/下半个或四个角。"""
        if zone not in ("left", "right", "top", "bottom", "tl", "tr", "bl", "br"):
            return False
        try:
            if not self._hwnd:
                self.bind()
            if not self._hwnd:
                return False
            if self.is_maximized():
                try:
                    self._win.restore()
                except Exception:
                    pass
                time.sleep(0.08)
            wa = self._work_area()
            w, h = wa.right - wa.left, wa.bottom - wa.top
            x, y = wa.left, wa.top
            if zone in ("left", "right"):
                w = max(480, w // 2)
                if zone == "right":
                    x = wa.right - w
            elif zone in ("top", "bottom"):
                h = max(360, h // 2)
                if zone == "bottom":
                    y = wa.bottom - h
            else:
                w, h = max(480, w // 2), max(360, h // 2)
                if "r" in zone:
                    x = wa.right - w
                if "b" in zone:
                    y = wa.bottom - h
            ctypes.windll.user32.SetWindowPos(
                self._hwnd, 0, x, y, w, h, 0x0004 | 0x0010
            )
            self._maximized = False
            return True
        except Exception:
            return False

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

    def open_external(self, url):
        """只允许打开诗屿自己的 GitHub 页面，避免 JS 把窗口带跑。"""
        try:
            if not str(url).startswith(version.REPO_URL):
                return False
            webbrowser.open(str(url))
            return True
        except Exception:
            return False

    def start_drag(self):
        if self.is_maximized() or self._drag_lock.locked():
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
            # 松手时碰屏幕边缘：上缘最大化，左右缘半屏贴靠。
            wa = self._work_area()
            if pt.y <= wa.top + 5:
                self.toggle_max()
            elif pt.x <= wa.left + 6:
                self.snap("left")
            elif pt.x >= wa.right - 7:
                self.snap("right")
        finally:
            self._drag_lock.release()

    def start_resize(self, edge):
        if self.is_maximized() or self._resize_lock.locked():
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
            # pywebview 的窗口坐标已经是逻辑像素，直接按逻辑尺寸限制，别再乘 DPI。
            min_w, min_h = 620, 680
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
        url="http://127.0.0.1:%d/?desktop=1&v=%s" % (PORT, version.VERSION_TAG.lstrip("v")),
        width=geo.get("w", 1280),
        height=geo.get("h", 880),
        x=geo.get("x"),
        y=geo.get("y"),
        min_size=(620, 680),
        background_color="#F7F4EC",
        maximized=geo.get("max", False),
        frameless=True,
        easy_drag=False,
        shadow=False,
        js_api=chrome,
    )
    chrome._win = win
    win.events.shown += chrome.bind
    win.events.moved += lambda: save_geo_soon(win)
    win.events.resized += lambda: save_geo_soon(win)
    win.events.closing += lambda: save_geo(win)
    try:
        os.makedirs(WEBVIEW_DIR, exist_ok=True)
    except OSError:
        pass
    webview.start(debug=False, private_mode=False, storage_path=WEBVIEW_DIR)


if __name__ == "__main__":
    main()


