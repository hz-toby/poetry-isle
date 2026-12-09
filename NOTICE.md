# NOTICE

诗屿的代码以 MIT 许可发布。诗词文本、注释数据、字体与生成图片各有自己的来源和条款；本文件只做归集，不替代原始许可。

## 代码

- 本项目代码：MIT，见 [`LICENSE`](LICENSE)。

## 诗词与作者数据

- [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)
  - 许可：MIT
  - 用途：诗词正文、作者、词牌、部分作者小传
  - 本仓库不包含其原始 JSON；构建时由使用者自行克隆到 `data-src/`

## 注释 / 译文 / 赏析

- [yxcs/poems-db](https://github.com/yxcs/poems-db)
  - 原项目说明：数据整理自古诗文网，可自由使用；仓库内未见独立 LICENSE 文件
  - 用途：注释、译文、赏析、诗人小传的补充
  - 本仓库不包含其原始语料，也不包含由它生成的 `data/enrich.db`

- ChinesePoetryLibrary
  - 原项目说明：MPL-2.0（以原项目页面为准）
  - 用途：唐诗 / 其他部分的注释补充
  - 本仓库不包含其原始语料或生成的数据库

> 如果你打算在 GitHub Release、网盘或其它地方再分发 `enrich.db`，请先确认上述数据源的最新条款。拿不准时，只分发代码与静态资源，让使用者本地构建。

## 字体

- Ma Shan Zheng（马善政毛笔楷书）：SIL Open Font License 1.1
  - 许可文件：`static/fonts/MaShanZheng-OFL.txt`
- Zhi Mang Xing（志莽行书）：SIL Open Font License 1.1
  - 许可文件：`static/fonts/author/OFL-ZhiMangXing.txt`
- LXGW WenKai（霞鹜文楷）：SIL Open Font License 1.1
  - 许可文件：`static/fonts/author/OFL-LXGW-WenKai.txt`

字体以子集形式随应用分发；再分发时请保留对应 OFL 文件与版权声明。

## 诗境与视觉素材

- `static/scenes/` 下的诗境、页边枝、地图墨块、纸纹等，为 **AI 辅助生成**后经人工筛选、裁切、调色与排版所得；不是历史图像、文物照片或实景照片。
- 这些图片不来自第三方图库；本项目不对第三方图库素材作授权声明。
- 再分发这些图片时，请保留本说明，并同时确认你所使用的生成工具条款。
- 应用图标 `icons/app-yo.ico` 为本项目自制。
- `docs/screenshots/` 是应用界面截图，不是生成图。

## 第三方服务

诗屿不调用在线 API，不包含账号系统，不上传阅读记录。应用只在 `127.0.0.1` 上启动本地 HTTP 服务。
