# -*- coding: utf-8 -*-
"""v227：把 19 张地点舆图各裁一条 9.3:1 的彩墨引首。

v234 起，19 张页首已改为高清重绘（assets-src/v234/place-head），
成品在 static/scenes/place-head 下；本脚本默认不再覆盖，避免把高清版
重新压回 900 宽舆图裁切的糊图。确需从舆图重裁时加 --force。
"""
from pathlib import Path
import sys
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "static" / "scenes" / "place-map"
OUT = ROOT / "static" / "scenes" / "place-head"
W, H = 1470, 158

# 每张图的主景纵向位置（0 上，1 下）。值按主景所在带微调。
FOCAL = {
    "bashu": 0.42,
    "bianjing": 0.55,
    "changan": 0.50,
    "guilin": 0.45,
    "huainan": 0.55,
    "jiangnan": 0.40,
    "jiangzhou": 0.50,
    "jinling": 0.55,
    "liangzhou": 0.50,
    "lingnan": 0.50,
    "luoyang": 0.55,
    "qilu": 0.50,
    "saiwai": 0.62,
    "sanxia": 0.50,
    "taiyuan": 0.45,
    "taoyuan": 0.62,
    "xiangyang": 0.50,
    "xiaoxiang": 0.55,
    "youyan": 0.55,
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for slug, fy in FOCAL.items():
        src = SRC / (slug + ".webp")
        if not src.exists():
            raise SystemExit("missing " + str(src))
        out = OUT / (slug + ".webp")
        if out.exists() and "--force" not in sys.argv:
            print(f"{slug:9s} skip (v234 高清版已存在；--force 可重裁)")
            continue
        im = Image.open(src).convert("RGB")
        sw, sh = im.size
        crop_h = max(1, int(round(sw / (W / H))))
        top = int(round((sh - crop_h) * fy))
        top = max(0, min(sh - crop_h, top))
        crop = im.crop((0, top, sw, top + crop_h))
        crop = crop.resize((W, H), Image.LANCZOS)
        crop.save(out, "WEBP", quality=86, method=6)
        print(f"{slug:9s} {crop.size} {out.stat().st_size:6d}B  y={fy}")


if __name__ == "__main__":
    main()
