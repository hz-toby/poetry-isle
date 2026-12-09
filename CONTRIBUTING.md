# Contributing

诗屿是一个桌面优先的个人项目，但欢迎 issue 和小的 PR。先开 issue 说清问题，再动代码，能省很多来回。

## 本地检查

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

node --check static\app.js
python -m compileall -q app.py server.py smoke_test.py
```

要跑完整冒烟，先准备 `data/poetry.db`（见 `docs/DATA.md`），启动服务，再：

```powershell
python smoke_test.py --port 8390
```

`smoke_test.py` 最后一项会检查根目录的 `ShiYu.exe`；只改源码时可以先跳过打包，或者用 `build.ps1` 生成后再跑。

## 提交前

- 不要提交 `data/*.db`、`data-src/`、`data-enrich*/`、`favorites.db`、`exports/`、`backups/`、`验收-*/`、`dist/`、`*.exe`。
- 不要提交个人路径、用户名、聊天记录、截图里的私人内容。
- 新增诗境图请同时更新 `static/data/scenes.json`，并说明是 AI 辅助生成还是手绘、用了什么工具、做了哪些人工修整。
- 改动阅读页 / 主题页 / 宽屏布局时，附 1280、1440、1920、3840 四档截图；截图前等 `document.body.classList.contains('booting')` 结束。
- 修改名句、生卒年、朱印、字谱数据后，至少跑 `quote_check.py --check`、`author_years.py --check`、`seal_audit.py --check`。
- 视觉上尽量沿用现有纸本语言：低饱和、宋体为骨、朱砂点睛；不要引入大面积高饱和色、外部 CDN 或在线字体。

## Commit message

短句即可，建议：

```text
reader: add full-scene viewer
theme: restore 1472x700 cards
data: add 60 scene entries
fix: keep long title inside reader bar
```

## 许可

提交代码即表示同意以 MIT 许可分发；提交数据或图片时请确认你有权这样做，并在 PR 里写清来源。
