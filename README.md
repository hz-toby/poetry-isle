# 诗屿 · Poetry Isle

[![CI](https://github.com/hz-toby/poetry-isle/actions/workflows/ci.yml/badge.svg)](https://github.com/hz-toby/poetry-isle/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/hz-toby/poetry-isle?label=release)](https://github.com/hz-toby/poetry-isle/releases/latest)

诗屿，是一张临窗的书桌。

桌上摊着三千多年的诗。从《诗经》到清词，三十四万首，随手翻开一首，注、译、赏析都在旁边；再往下翻，是诗人的生平、交游，和一幅依诗而作的画。

不知从哪读起，就翻每日一诗；也可以循朝代、词牌、主题、意象慢慢找。只记得一句，也能顺着这一句找回去。

窗是纸色的，字是宋体，页边偶尔一枚朱砂印，像旧书里留下的记号。读到哪里，喜欢哪一句，写下什么，都留在这张桌上。

![诗屿首页](docs/screenshots/home.jpg)

## 下载

Windows 10 / 11，64 位。安装包约 623MB，诗词、注释和诗境图都在里面，装好就能读。

**[下载诗屿 v250 安装包](https://github.com/hz-toby/poetry-isle/releases/latest)**

安装不用管理员权限，收藏、批注、窗口位置和续读记录都在 `%LOCALAPPDATA%\ShiYu`，覆盖安装不会丢。安装包没有代码签名，Windows 首次运行可能提示“未知发布者”；SHA256 见 Release 的 `SHA256.txt`。

## 案上

唐诗、宋诗、宋词、元曲、诗经、楚辞、清词、汉诗，各自成卷；另有 628 首精选，不知道从哪读起时，可以从那里进。

诗旁尽量备着注释、译文、赏析、诗人小传、生卒年、交游、同题与地名。读诗时遇到的人、地、典故，不必再开一个窗口去查。

记得诗句、标题、诗人或拼音，都能找到；想随意翻翻，就从朝代、词牌、主题、意象、断简、字谱、诗地图或诗人行迹进去。

有些诗翻开来，旁边就是一幅诗境图；这样的画共四百四十二幅。它们不是历史图像或实景照片，而是由 AI 辅助生成，再经人工筛选、裁切、调色与排版；页边枝、地图墨块和纸纹也属于这类素材。诗地图把诗里的地名落到地图上，诗人年表把生卒、交游与行迹串在一起。

喜欢的句子可以单独收着，写批注、圈点；想带走，就导出整包 JSON，或只把有批注的那部分导出成 Markdown 札记。也能把单句做成卡片，或铺一面摘抄墙。

![阅读页](docs/screenshots/reader.jpg)

![案头与导出](docs/screenshots/mine.jpg)

## 源码运行

### 环境

- Windows 10 / 11
- Python 3.11
- Node.js 18+（仅构建时的 JS 语法检查与朱印算法验收需要）
- Microsoft Edge WebView2 Runtime（Windows 11 通常已内置）

### 1. 安装依赖

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 2. 准备诗词数据库

仓库不包含 1.7GB 的 `data/*.db`，也不包含第三方原始语料。先取 `chinese-poetry`：

```powershell
git clone https://github.com/chinese-poetry/chinese-poetry data-src
python build_db.py
python build_pinyin.py
python build_imagery.py
python build_quotes.py
python build_char_eyes.py
python author_years.py
```

`build_db.py` 会生成 `data/poetry.db`；其余脚本生成拼音、意象、名句、字谱与生卒年数据。注释 / 译文 / 赏析是可选的，见 [`docs/DATA.md`](docs/DATA.md)。

### 3. 打开窗口

```powershell
python app.py
```

只跑 HTTP 服务、不开窗口：

```powershell
python server.py
```

默认地址 `http://127.0.0.1:8390/`；设置 `SHIYU_PORT` 可换端口。

## 打包 Windows 单文件

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
```

只构建到 `dist\ShiYu.exe`、不替换正在用的版本：

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File .\build.ps1 -NoRestart
```

构建前会检查字体子集、`static/js/` 下 10 个前端模块的语法、朱印名单、生卒年与名句映射；任何一项不过都会在 PyInstaller 之前停下。构建后的单文件约 18.6MB，运行时仍需同目录的 `data\` 与 `static\`。

`build.ps1` 会先找 `SHIYU_PYTHON`、常见的 Python 3.11 安装位置，再退回 `PATH`；Node 同理可用 `SHIYU_NODE` 指定。

## Windows 安装包

普通用户用安装包，不需要装 Python：

```powershell
.\installer\build-installer.ps1
```

需要 Inno Setup 7，`ISCC.exe` 在 `PATH` 或 `INNO_SETUP_HOME` 里。脚本会先跑 `build.ps1 -NoRestart`，再编译安装包，产物在 `dist\installer\ShiYu-v250-win64-setup.exe`，同时写 `SHA256.txt`。

安装到 `%LOCALAPPDATA%\Programs\ShiYu`，按用户安装，不弹 UAC；收藏、批注、窗口位置和续读记录在 `%LOCALAPPDATA%\ShiYu`，覆盖安装不会丢。当前安装包还没有代码签名证书，Windows 首次运行会提示“未知发布者”。

本次 v250 安装包 652,979,678 字节，SHA256 `B84087CDCC4BE83E07DD9473A0C793CA9465B6D7167493C09D06AB594AA2B728`；覆盖安装到标准目录后 52 项冒烟与 UI 回归全过，UI 回归覆盖 4 组高 DPI、键盘链路、深链翻页与检查更新。

只改了静态资源、想快速重打安装包：

```powershell
.\installer\build-installer.ps1 -SkipBuild
```

## 测试

先让服务跑起来（`python app.py` 或 `python server.py`），再执行：

```powershell
python smoke_test.py --port 8390
```

当前版本 52 项冒烟检查（源码模式 51 项）。`tests/ui_regression.py` 另外覆盖 4 组高 DPI、键盘链路、深链翻页与检查更新。源码模式没有 `ShiYu.exe` 时加 `--source`，会跳过“打包产物”一项：

```powershell
python smoke_test.py --port 8390 --source
```

键盘与高 DPI 回归（自己起临时服务，需要 Playwright + Edge）：

```powershell
python tests\ui_regression.py
```

CI 在 [`.github/workflows/ci.yml`](.github/workflows/ci.yml)，跑 Python 语法、10 个前端模块的 `node --check`，以及 [`scripts/check_static.py`](scripts/check_static.py) 的版本 / 442 幅诗境 / 92 个字体 / 本机路径检查。完整 52 项冒烟需要本地 1.7GB 诗词库，仍放在本机跑。

## 仓库边界

**会提交**：`app.py`、`server.py`、`server_favorites.py`、构建脚本、`static/`（页面、字体、诗境图）、`static/data/*.json`、`data/quote_map.json`、审计 CSV、文档与截图。

**不会提交**：

- `data/*.db`（`poetry.db` 约 428MB，`enrich.db` 约 1.2GB）
- `data-src/`、`data-enrich*/`（第三方原始语料）
- `favorites.db`、`exports/`（个人收藏与导出）
- `backups/`、`验收-*/`、`assets-src/`、`_tmp_*`、`build/`、`dist/`、`*.exe`

完整说明见 [`docs/DATA.md`](docs/DATA.md)、[`docs/PUBLISHING.md`](docs/PUBLISHING.md) 与 [`.gitignore`](.gitignore)。

## 项目结构

```text
.
├─ app.py                 # WebView2 窗口入口
├─ server.py              # 标准库 HTTP 服务 + SQLite 查询
├─ server_favorites.py    # 收藏、批注、圈点与案头备份
├─ version.py             # 版本号与 Release 地址唯一来源
├─ static/
│  ├─ index.html          # 单页壳
│  ├─ js/                 # 10 个前端模块：核心、诗库、首页、历法、地图、阅读、检索、路由、桌面、启动
│  ├─ style.css           # 纸本视觉
│  ├─ data/               # 名句、主题、节气、诗境索引等
│  ├─ fonts/              # 本地字体子集（含 OFL）
│  └─ scenes/             # 诗境、页边枝、地图墨块
├─ data/                  # 运行时数据库（不提交）
├─ docs/                  # 架构、数据、路线、开发记录
├─ build.ps1              # 审计 → PyInstaller → 验收
├─ ShiYu.spec             # PyInstaller 配置
├─ version_info.txt       # exe 文件版本 / 产品名 / 版权
├─ installer/             # Inno Setup 安装包脚本与构建脚本
├─ scripts/check_static.py # CI 用的静态检查
├─ tests/ui_regression.py # 键盘链路与高 DPI 回归
├─ .github/workflows/     # GitHub Actions
└─ smoke_test.py          # 52 项冒烟检查（源码模式 51 项）
```

## 已知边界

- **Windows 桌面优先**：当前不做手机 App，也不保证 macOS / Linux 一键运行。
- **4K 是居中留白**：3840 宽下纸面仍按 1440 宽居中，不铺满整屏；这是为了阅读行长，后续可加一档宽纸。
- **诗境还未补齐**：628 首精选里仍有 248 首没有专属诗境。
- **数据体积大**：全量数据库约 1.7GB，首次构建需要几分钟；仓库只放源码与静态资源。
- **安装包未签名**：还没有代码签名证书，Windows 首次运行会提示“未知发布者”；校验值随包提供。
- **只做手动检查更新**：关于页可手动查 GitHub Release，发现新版本后打开下载页；不做后台轮询，也不做静默更新。
- **结构已拆开**：收藏、批注、圈点与案头备份在 `server_favorites.py`；前端九千多行单体已拆成 `static/js/` 下 10 个按领域脚本。`server.py` 仍约 17 万字节，后续可继续按路由拆。
- **CI 只跑静态检查**：完整 52 项冒烟需要 1.7GB 诗词库，仍在本机跑。

更细的后续计划见 [`docs/ROADMAP.md`](docs/ROADMAP.md)。

## 许可与数据来源

代码以 MIT 许可发布，见 [`LICENSE`](LICENSE)。

诗词原文来自 [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)（MIT）；注释 / 译文 / 赏析来自古诗文网整理版与 ChinesePoetryLibrary，**不随仓库分发**；字体为 Ma Shan Zheng、Zhi Mang Xing、LXGW WenKai（SIL OFL 1.1）。第三方组件、数据来源与再分发注意事项见 [`NOTICE.md`](NOTICE.md) 和 [`docs/DATA_PROVENANCE.md`](docs/DATA_PROVENANCE.md)。

`static/scenes/` 里的诗境、页边枝、地图墨块、纸纹为 AI 辅助生成后人工整理；`docs/screenshots/` 是应用界面截图。它们都不是历史图像。再分发这些图片时，请保留本说明。

> 这是一个个人阅读项目。若你打算把 `enrich.db` 或第三方语料一起再分发，请先自行确认对应数据源的使用条款。

## 开发记录

早期到 v233 的完整迭代记录保留在 [`docs/development-log.md`](docs/development-log.md)；v234–v250 的版本摘要见 [`CHANGELOG.md`](CHANGELOG.md)。

## 致谢

- [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)：诗词与作者小传
- [yxcs/poems-db](https://github.com/yxcs/poems-db)：注释 / 译文 / 赏析整理
- ChinesePoetryLibrary：注释补充
- Ma Shan Zheng、Zhi Mang Xing、LXGW WenKai：本地字体
- 以及所有把古诗留在互联网上的人
