# -*- coding: utf-8 -*-
"""诗屿桌面版 UI 回归：键盘链路 + 高 DPI 版式。

用法：
    python tests/ui_regression.py
    python tests/ui_regression.py --port 8399 --headed

脚本会自己起一个临时 server.py（默认 8399），跑完关掉。
需要 Playwright 和 Edge（Windows 自带）或 Playwright Chromium。
"""
import argparse
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = ""
ERRORS = []
SHOTS = ROOT / "tests" / "artifacts"


def check(condition, message):
    if not condition:
        ERRORS.append(message)


def wait_server(port, timeout=40):
    url = "http://127.0.0.1:%d/" % port
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=0.8) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            time.sleep(0.4)
    return False


def start_server(port):
    if wait_server(port, 0.5):
        return None
    env = os.environ.copy()
    env["SHIYU_PORT"] = str(port)
    proc = subprocess.Popen(
        [sys.executable, "server.py"],
        cwd=str(ROOT),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    if not wait_server(port, 40):
        proc.terminate()
        raise RuntimeError("server.py 没有在 40 秒内起来")
    return proc


def launch(p, headed=False):
    headless = not headed
    try:
        return p.chromium.launch(channel="msedge", headless=headless)
    except Exception:
        return p.chromium.launch(headless=headless)


def layout_metrics(page):
    return page.evaluate(
        """() => {
          const de = document.documentElement;
          const seal = document.querySelector('.winbar-seal');
          const r = seal ? seal.getBoundingClientRect() : null;
          return {
            innerWidth: window.innerWidth,
            innerHeight: window.innerHeight,
            dpr: window.devicePixelRatio,
            scrollWidth: de.scrollWidth,
            clientWidth: de.clientWidth,
            seal: r ? {w: r.width, h: r.height, left: r.left, top: r.top} : null
          };
        }"""
    )


def test_layout(browser, dpr, width, height):
    context = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=dpr,
    )
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(BASE + "?desktop=1", wait_until="networkidle", timeout=30000)
    page.wait_for_function("() => document.body && !document.body.classList.contains('booting')", timeout=20000)
    page.wait_for_timeout(700)

    m = layout_metrics(page)
    label = "DPR %.1f / %d×%d" % (dpr, width, height)
    check(m["scrollWidth"] <= m["clientWidth"] + 1, "%s 出现横向溢出（%d > %d）" % (label, m["scrollWidth"], m["clientWidth"]))
    check(bool(m["seal"]) and m["seal"]["w"] >= 18 and m["seal"]["h"] >= 18, "%s 标题栏屿印过小" % label)
    check(bool(m["seal"]) and m["seal"]["left"] >= 0 and m["seal"]["top"] >= 0, "%s 标题栏屿印被裁掉" % label)
    check(not errors, "%s 页面报错：%s" % (label, "；".join(errors[:3])))

    SHOTS.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=str(SHOTS / ("home-dpr%s-%d.png" % (str(dpr).replace(".", "_"), width))))
    context.close()


def test_keyboard(browser):
    context = browser.new_context(viewport={"width": 1280, "height": 880}, device_scale_factor=1)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(BASE + "?desktop=1", wait_until="networkidle", timeout=30000)
    page.wait_for_function("() => document.body && !document.body.classList.contains('booting')", timeout=20000)

    page.keyboard.press("Control+K")
    page.wait_for_timeout(250)
    check(page.evaluate("() => !document.querySelector('#cmdk').hidden"), "Ctrl+K 没有打开命令面板")
    check(page.evaluate("() => document.activeElement && document.activeElement.id === 'cmdkInput'"),
          "Ctrl+K 后焦点不在命令输入框")
    page.keyboard.press("Escape")
    page.wait_for_timeout(200)
    check(page.evaluate("() => document.querySelector('#cmdk').hidden"), "Esc 没有关闭命令面板")

    page.keyboard.press("Shift+Slash")
    page.wait_for_timeout(250)
    check(page.evaluate("() => !document.querySelector('#helpSheet').hidden"), "? 没有打开快捷键表")
    page.keyboard.press("Escape")
    page.wait_for_timeout(200)
    check(page.evaluate("() => document.querySelector('#helpSheet').hidden"), "Esc 没有关闭快捷键表")

    page.keyboard.press("/")
    page.wait_for_timeout(200)
    check(page.evaluate("() => document.activeElement && document.activeElement.id === 'q'"),
          "/ 没有把焦点放到搜索框")

    page.goto(BASE + "#library", wait_until="networkidle", timeout=30000)
    page.wait_for_selector("#grid [data-pid]", timeout=20000)
    page.locator("#grid [data-pid]").first.click()
    page.wait_for_selector("#sheet:not([hidden])", timeout=20000)
    page.click("#detailBtn")
    page.wait_for_selector("#reader:not([hidden])", timeout=20000)
    page.wait_for_timeout(700)
    check(page.evaluate("() => document.querySelector('#reader').classList.contains('in')"),
          "阅读页没有进入 in 状态")
    before = page.evaluate("() => document.querySelector('#readerCrumb').textContent")
    page.keyboard.press("f")
    page.wait_for_timeout(250)
    check(page.evaluate("() => document.querySelector('#reader').classList.contains('focus')"),
          "F 没有进入专注")
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(900)
    after = page.evaluate("() => document.querySelector('#readerCrumb').textContent")
    check(before != after, "→ 没有翻到下一首")
    page.keyboard.press("Escape")
    page.wait_for_timeout(250)
    check(page.evaluate("() => !document.querySelector('#reader').classList.contains('focus')"),
          "Esc 没有退出专注")
    page.keyboard.press("Escape")
    page.wait_for_timeout(350)
    check(page.evaluate("() => document.querySelector('#reader').hidden"), "第二次 Esc 没有关闭阅读页")
    check(not errors, "键盘链路页面报错：%s" % "；".join(errors[:3]))
    context.close()


def test_deeplink_nav(browser):
    context = browser.new_context(viewport={"width": 1280, "height": 880}, device_scale_factor=1)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(BASE + "#p=312006&d=1", wait_until="networkidle", timeout=30000)
    page.wait_for_selector("#reader:not([hidden])", timeout=20000)
    page.wait_for_function("() => document.querySelector('#reader').classList.contains('in')", timeout=10000)
    page.wait_for_timeout(500)
    before = page.evaluate("() => document.querySelector('#readerCrumb').textContent")
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(900)
    after = page.evaluate("() => document.querySelector('#readerCrumb').textContent")
    check(before != after, "深链 #p= 打开后 → 没有翻到同作者名篇")
    check(not errors, "深链页面报错：%s" % "；".join(errors[:3]))
    context.close()


def test_update_check(browser):
    context = browser.new_context(viewport={"width": 1280, "height": 880}, device_scale_factor=1)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.add_init_script(
        "window.__opened=[];window.open=function(u){window.__opened.push(u);return null;};"
    )
    page.route(
        "https://api.github.com/repos/hz-toby/poetry-isle/releases/latest",
        lambda route: route.fulfill(
            status=200,
            content_type="application/json",
            body='{"tag_name":"v250","html_url":"https://github.com/hz-toby/poetry-isle/releases/tag/v250"}',
        ),
    )
    page.goto(BASE + "?desktop=1", wait_until="networkidle", timeout=30000)
    page.wait_for_function("() => document.body && !document.body.classList.contains('booting')", timeout=20000)
    page.locator("#winMenuBtn").click()
    page.wait_for_timeout(150)
    page.locator('[data-win-menu="about"]').click()
    page.wait_for_timeout(250)
    check(page.locator("#aboutSheet").is_visible(), "关于页没有打开")
    page.locator("#aboutCheckUpdate").click()
    page.wait_for_function(
        "() => document.querySelector('#aboutUpdateStatus').textContent.includes('v250')",
        timeout=10000,
    )
    status = page.locator("#aboutUpdateStatus").inner_text()
    button = page.locator("#aboutCheckUpdate").inner_text()
    check("有新版本" in status, "检查更新没有提示新版本：%s" % status)
    check("打开下载页" in button, "有新版本时按钮没有切换：%s" % button)
    page.locator("#aboutCheckUpdate").click()
    page.wait_for_timeout(300)
    opened = page.evaluate("() => window.__opened")
    check(
        bool(opened) and opened[-1] == "https://github.com/hz-toby/poetry-isle/releases/tag/v250",
        "打开下载页没有去到 Release：%s" % opened,
    )
    check(not errors, "检查更新页面报错：%s" % "；".join(errors[:3]))
    context.close()


def main():
    parser = argparse.ArgumentParser(description="诗屿 UI 回归")
    parser.add_argument("--port", type=int, default=8399)
    parser.add_argument("--headed", action="store_true")
    args = parser.parse_args()

    global BASE
    BASE = "http://127.0.0.1:%d/" % args.port
    proc = start_server(args.port)
    try:
        from playwright.sync_api import sync_playwright

        with sync_playwright() as p:
            browser = launch(p, args.headed)
            for dpr, width, height in ((1, 1280, 880), (1.5, 1280, 880), (1.5, 1920, 1080), (2, 2560, 1440)):
                test_layout(browser, dpr, width, height)
            test_keyboard(browser)
            test_deeplink_nav(browser)
            test_update_check(browser)
            browser.close()
    finally:
        if proc is not None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except Exception:
                proc.kill()

    if ERRORS:
        print("UI 回归失败（%d 项）：" % len(ERRORS))
        for error in ERRORS:
            print(" - %s" % error)
        return 1
    print("UI 回归通过：4 组高 DPI 版式、Ctrl+K、?、/、F、←/→、Esc、深链翻页、检查更新全链路。")
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    sys.exit(main())

