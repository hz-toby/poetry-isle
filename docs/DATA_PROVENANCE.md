# 数据来源与再分发提示

> 这一页是给未来的自己 / 贡献者看的。它不构成法律意见；真要公开再分发数据时，请回到原始项目核对最新条款。

## 代码

- 诗屿代码：MIT。
- 你可以自由使用、修改、再分发代码，保留 MIT 声明即可。

## 诗词文本与作者

| 数据 | 来源 | 许可 / 说明 | 是否随仓库 |
|---|---|---|---|
| 诗词正文、作者、词牌、部分小传 | [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry) | MIT；原项目声明数据来自互联网，使用时保留其许可 | 否，构建时克隆到 `data-src/` |

## 注释 / 译文 / 赏析

| 数据 | 来源 | 许可 / 说明 | 是否随仓库 |
|---|---|---|---|
| 注释、译文、赏析、作者小传 | [yxcs/poems-db](https://github.com/yxcs/poems-db) | 原 README 写明“个人整理，不涉及其他授权问题，可以随意使用”，但仓库内没有独立 LICENSE 文件；数据整理自古诗文网 | 否，生成 `data/enrich.db` |
| 唐诗 / 其他注释补充 | ChinesePoetryLibrary | 原项目说明为 MPL-2.0（以原项目页面为准） | 否，生成 `data/enrich.db` |

**建议**：

- 代码仓库不提交 `enrich.db`（约 1.2GB），也不提交 `data-enrich*/` 原始语料。
- 如果要发 Release 附带数据库，先确认古诗文网整理版与 ChinesePoetryLibrary 的条款；拿不准就只发代码与静态资源，让使用者本地构建。
- Issue / PR 里不要上传数据库或大段注释原文；贴少量样例并注明来源即可。

## 名句、意象、字谱、节气等整理数据

- 这些 JSON 是项目根据库内诗词筛选、排序、人工校订后的结果，随仓库提交。
- 诗句本身属于公共领域；筛选与编排是项目工作。
- 引用时请保留项目出处；大量复制整理结果前先开 issue 说一声。

## 字体

| 字体 | 用途 | 许可 | 许可文件 |
|---|---|---|---|
| Ma Shan Zheng | 诗地图地名、部分题字 | SIL OFL 1.1 | `static/fonts/MaShanZheng-OFL.txt` |
| Zhi Mang Xing | 诗人名字体 | SIL OFL 1.1 | `static/fonts/author/OFL-ZhiMangXing.txt` |
| LXGW WenKai | 诗人名字体缺字回退 | SIL OFL 1.1 | `static/fonts/author/OFL-LXGW-WenKai.txt` |

字体以子集形式打包；再分发时保留 OFL 与版权声明。

## 诗境图 / 视觉素材

- `static/scenes/` 里的诗境、页边枝、地图墨块、纸纹，为 **AI 辅助生成**后经人工筛选、裁切、调色与排版所得；不是历史图像、文物照片或实景照片。
- 这些图片不来自第三方图库；本项目不声明它们是历史资料。再分发时请保留本说明，并同时确认你所使用的生成工具条款。
- `docs/screenshots/` 是应用界面截图，不是生成图；截图里的界面文字由应用渲染。
- 应用图标 `icons/app-yo.ico` 为本项目自制。

## 用户数据

- `data/favorites.db`、`exports/` 属于本机用户，不随仓库、不随 Release 分发。
- 应用没有账号系统、没有遥测、没有外部 API；阅读记录只写本地 SQLite 与 `localStorage`。
