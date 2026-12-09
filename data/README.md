# data/

运行时 SQLite 数据库放在这里，但**不提交到 Git**。

| 文件 | 作用 | 大小（当前全量） | 是否必需 |
|---|---|---:|---:|
| `poetry.db` | 343,118 首诗词 + FTS5 全文索引 | 约 428MB | 是 |
| `enrich.db` | 注释、译文、赏析、诗人小传 | 约 1.2GB | 可选 |
| `imagery.db` | 111 个意象的句索引 | 约 45MB | 可选 |
| `pinyin.db` | 拼音 / 首字母搜索 | 约 43MB | 可选 |
| `place.db` | 19 处诗地图的地点索引 | 约 1.3MB | 可选，首次访问地图时自动生成 |
| `favorites.db` | 本地收藏、批注、圈点 | 个人数据 | 运行时自动创建 |
| `quote_map.json` | 241 句名句的 id 映射 | 约 70KB | 构建校验需要，已提交 |

## 重建

```powershell
git clone https://github.com/chinese-poetry/chinese-poetry data-src
python build_db.py
python build_pinyin.py
python build_imagery.py
python build_quotes.py
python build_char_eyes.py
python author_years.py
```

`build_db.py` 只依赖 `data-src/`；其余脚本依赖刚生成的 `poetry.db`。注释库需要额外下载第三方语料，见 [`../docs/DATA.md`](../docs/DATA.md)。

## 注意

- `poetry.db` 是构建产物，不要提交；运行 `app.py` / `server.py` 前需要先生成它。
- `favorites.db` 只属于本机用户，不要打进 release，也不要在 issue 里上传。
- `data/` 下其它一次性 JSON / CSV 是历史整理中间件，默认不提交；`quote_map.json` 是例外。
