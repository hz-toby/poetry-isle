# 架构

## 一句话

`app.py` 起一个只监听 `127.0.0.1` 的标准库 HTTP 服务，再用 pywebview / WebView2 打开 `static/index.html`；前端是一个无框架单页应用，数据从 `server.py` 的 JSON API 与本地 SQLite 来。

```text
┌─────────────────────────────┐
│ WebView2 窗口 (app.py)       │
│  └─ static/index.html        │
│      ├─ app.js  (路由/视图)   │
│      └─ style.css (纸本视觉)  │
└──────────────┬──────────────┘
               │ http://127.0.0.1:8390
┌──────────────▼──────────────┐
│ server.py                    │
│  ├─ 静态文件                  │
│  ├─ /api/* JSON              │
│  └─ SQLite 查询               │
│      ├─ data/poetry.db       │
│      ├─ data/enrich.db       │
│      ├─ data/imagery.db      │
│      ├─ data/pinyin.db       │
│      ├─ data/place.db        │
│      └─ data/favorites.db    │
└─────────────────────────────┘
```

## 启动流程

1. `app.py` 读 `SHIYU_PORT`（默认 8390），检查端口是否已被占用。
2. 未占用则在后台线程启动 `ThreadingHTTPServer`，绑定 `127.0.0.1`。
3. 后台线程预热主题、颜色、节气、地点、词牌、交游索引。
4. `webview.create_window` 打开 `http://127.0.0.1:<port>/?desktop=1&v=240`，`frameless=True`，由页面内的纸色标题栏接管窗口外观。
5. `WindowChrome` 通过 `js_api` 提供 `start_drag` / `start_resize` / `toggle_max` / `is_maximized` / `minimize` / `close`；窗口关闭时把尺寸 / 位置写入 `%LOCALAPPDATA%\ShiYu\window.json`，重开时若屏幕变化会自动回默认位置。

## 后端

`server.py` 只依赖 Python 标准库（`http.server`、`sqlite3`、`json`、`re` 等）。`zhconv` 与 `pypinyin` 是可选增强：前者做繁简转换，后者做拼音检索；缺了会返回原文或空结果，不会让应用崩溃。

主要 API 分组：

| 分组 | 典型路径 | 说明 |
|---|---|---|
| 检索 | `/api/search`、`/api/suggest` | 诗句 / 标题 / 诗人 / 拼音 |
| 阅读 | `/api/poem`、`/api/annotate` | 正文、注释、译文、赏析、小传 |
| 每日 / 漫游 | `/api/daily`、`/api/wander` | 按日期、节气、季节意象挑诗 |
| 作者 | `/api/author`、`/api/pair`、`/api/same_title` | 主页、交游、同题 |
| 索引 | `/api/quotes`、`/api/moods`、`/api/imagery`、`/api/solar`、`/api/theme` | 名句、意象、节气、主题 |
| 地图 | `/api/place`、`/api/place_duo`、`/api/road`、`/api/read_places` | 19 处地点、两朝对照、诗路 |
| 词牌 | `/api/cipai` | 141 个词牌与作品列表 |
| 案头 | `/api/favs`、`/api/fav/export`、`/api/fav/import`、`/api/fav/note`、`/api/dot` | 收藏、批注、圈点、备份 |
| 版本 | `/api/version` | 应用版本、Release 地址 |
| 静态 | `/static/*`、`/js/*`、`/data/*` | 页面、前端模块、字体、诗境图、JSON |

`favorites.db` 在首次写入时创建；`poetry.db` 与 `enrich.db` 以只读查询为主；`place.db` 在第一次访问地图时生成。

## 前端

- `static/index.html` 是一个壳：纸色自绘标题栏、导航、各频道容器、阅读页、案头都在这里。
- `static/js/` 按领域拆成 10 个经典脚本，由 `index.html` 按序加载：`app-core`、`app-library`、`app-home`、`app-almanac`、`app-atlas`、`app-reader`、`app-search`、`app-route`、`app-desk`、`app-boot`。共享状态和 DOM 引用在 `app-core`，初始化在最后的 `app-boot`。
- 前端负责 hash 路由（`#library`、`#p=<id>`、`#author=`、`#theme` 等）、API 请求、渲染、键盘、Canvas 卡片，以及标题栏拖动 / 缩放 / 三键的 JS 绑定。
- `static/style.css` 用 CSS 变量控制纸色、墨色、朱砂、字号；桌面优先，1280–4K 做断点收口。
- 没有 React / Vue / 构建工具；改完刷新即可。版本号用 `?v=248` 这类查询串做缓存失效。

## 数据层

- `poetry.db`：`poems` 主表 + `poems_fts` 全文索引；`build_db.py` 生成。
- `enrich.db`：注释 / 译文 / 赏析 / 小传；`build_enrich.py` 与 `build_enrich2.py` 生成。
- `imagery.db`：111 个意象的句索引；`build_imagery.py` 生成。
- `pinyin.db`：标题 / 作者全拼与首字母；`build_pinyin.py` 生成。
- `place.db`：19 处地点的诗歌 id；首次访问地图时生成。
- `favorites.db`：本机收藏、批注、圈点；用户数据，不进 Git。
- `static/data/*.json`：名句、主题、节气、色彩、时代、诗境索引等页面直接读取的整理数据。

## 打包

`build.ps1` 的顺序：

1. 检查 Python / PyInstaller / Node、字体子集数量、OFL、`static/js/` 下 10 个模块的语法。
2. 用 `seal_audit.py`、`author_years.py`、`quote_check.py` 做数据审计。
3. `PyInstaller --noconfirm --clean ShiYu.spec`。
4. 默认替换根目录 `ShiYu.exe`、备份旧 exe、启动并跑 `smoke_test.py`；`-NoRestart` 只构建到 `dist/`。

`ShiYu.spec` 只把 Python 依赖的 `zhconv` / `pypinyin` 数据文件打进去；`data/` 与 `static/` 仍在 exe 旁边，方便替换诗境图和数据库。

## 已知技术债

- `server.py` 仍是单文件大块（约 17 万字节），已拆出收藏层和版本层；后续可按“检索 / 阅读 / 地图 / 案头”继续拆路由。
- `smoke_test.py` 的“打包产物”检查要求根目录有 exe；纯源码开发时用 `--source` 跳过。
- 数据构建依赖多个外部仓库，首次搭建门槛偏高；后续可提供预构建 DB 的 Release 资产或下载脚本。
- 目前是 Windows / WebView2 单平台；跨平台不是当前目标。
- CI 只跑静态检查；完整 50 项冒烟和多 DPI UI 回归仍需本地 1.7GB 数据库。
