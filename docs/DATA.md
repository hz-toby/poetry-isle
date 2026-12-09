# 数据与构建

诗屿的运行时数据分三层：诗词主库、可选的注释库、可选的索引库。仓库只提交代码、静态页面、字体与诗境图；数据库需要本地构建。

## 1. 主库：`poetry.db`

数据源：[chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)（MIT）。

```powershell
git clone https://github.com/chinese-poetry/chinese-poetry data-src
python build_db.py
```

产物 `data/poetry.db`，当前全量 343,118 首、13,894 位作者，约 428MB。`build_db.py` 会建 `poems` 表与 `poems_fts`（FTS5 trigram）索引；如果不需要全文搜索，可以在脚本里去掉 FTS 部分来减小体积，但搜索会退化为 `LIKE`。

## 2. 可选索引

```powershell
python build_pinyin.py      # data/pinyin.db，拼音 / 首字母搜索
python build_imagery.py     # data/imagery.db，111 个意象的句索引
python build_quotes.py      # static/data/quotes.json，241 句名句
python build_char_eyes.py   # static/data/char_eyes.json，24 字 / 192 句
python author_years.py      # static/data/author_years.json + author_years.csv
```

这些脚本都依赖 `poetry.db`；`build_pinyin.py` 还需要 `pypinyin`，`build_imagery.py` / `build_quotes.py` / `build_char_eyes.py` 需要 `zhconv`。

`data/place.db` 不需要手动建：第一次访问诗地图时，`server.py` 会扫全库生成并缓存（约 1.3MB）。

## 3. 可选注释库：`enrich.db`

注释、译文、赏析、诗人小传来自两个第三方整理项目，**不在本仓库内**，也不建议直接再分发生成的数据库。

### 3.1 古诗文网整理版

```powershell
mkdir data-enrich\extracted
git clone https://github.com/yxcs/poems-db data-enrich\extracted\poems-db-master
python build_enrich.py
```

`build_enrich.py` 读取 `data-enrich/extracted/poems-db-master/poems1.json` ~ `poems4.json`，生成 `data/enrich.db`。

### 3.2 ChinesePoetryLibrary

把该项目的唐 / 其他 / 宋 / 元导出放到 `data-enrich2/extract/`，再：

```powershell
python build_enrich2.py
```

它会把 AI 注释版里的译文、赏析、标签与作者小传补进 `enrich.db`；已有的人工 / 古诗文网字段不覆盖。

### 3.3 没有 `enrich.db` 会怎样

应用仍能启动、搜索、读诗、看图；注释 / 译文 / 赏析 / 小传区域为空或显示缺省提示。`server.py` 对 `enrich.db` 的读取都做了存在性判断。

## 4. 诗境图与静态数据

`static/scenes/` 已经随仓库提交，包含当前 322 张诗境、页边枝、地图墨块、纸纹等。`static/data/*.json` 是页面直接读取的整理数据，也随仓库提交。

诗境图的生成源文件（`assets-src/`）约 679MB，不进仓库；如果后续补图，建议把源图放到 Release 资产或对象存储，只在仓库里保留最终 WebP。

## 5. 构建顺序（从零开始）

```powershell
# 1. 依赖
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# 2. 主库
git clone https://github.com/chinese-poetry/chinese-poetry data-src
python build_db.py

# 3. 索引
python build_pinyin.py
python build_imagery.py
python build_quotes.py
python build_char_eyes.py
python author_years.py

# 4. 可选注释
#    见上面的 3.1 / 3.2

# 5. 跑起来
python app.py
```

首次建库需要几分钟；之后启动只读 SQLite，不再重建。

## 6. 不要提交的东西

`data/*.db`、`data-src/`、`data-enrich*/`、`favorites.db`、`exports/` 都不进 Git。原因分别是体积、第三方条款和个人数据。详见根目录 [`.gitignore`](../.gitignore) 与 [`DATA_PROVENANCE.md`](DATA_PROVENANCE.md)。

## 7. 用户数据

收藏、批注、圈点存在 `%LOCALAPPDATA%\ShiYu\favorites.db`，不在安装目录；覆盖安装、卸载都不会删。旧版放在 `data\favorites.db` 的，首次运行会自动复制到新位置，原文件保留不动。

窗口位置在 `%LOCALAPPDATA%\ShiYu\window.json`；续读记录在 WebView2 的 `%LOCALAPPDATA%\ShiYu\webview` localStorage 里。
