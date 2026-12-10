# 发布到 GitHub

这个目录就是未来的仓库根。先把这里当独立仓库，不要直接在源码根 `git init`，免得把 1.7GB 数据库和验收素材带进去。

## 1. 已经定下的

- 仓库名：`poetry-isle`。
- 可见性：**公开（Public）**。
- 仓库地址：`https://github.com/hz-toby/poetry-isle`，公开仓库；v250 Release 已发布：`https://github.com/hz-toby/poetry-isle/releases/tag/v250`，含安装包（asset `859720026`）与 `SHA256.txt`（asset `859725074`）。v249 / v248 仍保留。
- 图片说明：诗境、页边枝、地图墨块、纸纹为 **AI 辅助生成**后人工筛选、裁切、调色；README、NOTICE、`docs/DATA_PROVENANCE.md` 都已写明，不冒充历史图像。
- 许可证：暂按 MIT，版权名写 `Poetry Isle contributors`；如果要改成个人名字或别的协议，先改 `LICENSE` 和 `README.md`。
- 数据库：Release 的 Windows 安装包附带 `poetry.db` / `enrich.db` / `imagery.db` / `pinyin.db` / `place.db`；Git 仓库仍不提交这些文件。
- 安装包：Inno Setup 7，按用户安装到 `%LOCALAPPDATA%\Programs\ShiYu`；当前没有代码签名证书。

## 2. 本地仓库

当前 `github-ready/` 已经初始化过 Git，并有一个本地提交；确认没有漏文件后，后续直接提交即可：

```powershell
cd .\github-ready
git status --short
```

`git status` 里不应该出现：

- `*.db`、`data-src/`、`data-enrich*/`
- `ShiYu.exe`、`dist/`、`build/`
- `favorites.db`、`exports/`
- `验收-*`、`backups/`
- 含 `C:\Users\...` 的个人路径文件

如果要从零重建仓库：

```powershell
git init -b main
git add .
git commit -m "chore: initial public snapshot (v250)"
```

## 3. 推到 GitHub

在 GitHub 新建空仓库 `poetry-isle`，可见性选 **Public**，不要勾 README / LICENSE，然后：

```powershell
git remote add origin https://github.com/<你的账号>/poetry-isle.git
git push -u origin main
```

如果开了双因素认证，用 Personal Access Token 或 GitHub CLI 登录。

## 4. 发 Release

1. 在源码根跑 `pwsh -File .\installer\build-installer.ps1`，构建 exe 并编译安装包。
2. Release 上传：
   - `dist\installer\ShiYu-v250-win64-setup.exe`
   - `dist\installer\SHA256.txt`
   - 可选：`dist\ShiYu.exe`（给只想替换 exe 的老用户）
3. 本项目按用户决定不做代码签名；Release 说明里明确写“未签名，Windows 会提示未知发布者”，并附 SHA256，不要冒充已签名。
4. 本次构建：`ShiYu-v250-win64-setup.exe` 652,979,678 字节，SHA256 `B84087CDCC4BE83E07DD9473A0C793CA9465B6D7167493C09D06AB594AA2B728`。
5. 安装包已经包含 `data\*.db`、`static\`、`使用说明.txt`、`LICENSE`、`NOTICE.md`；不要再额外压一个重复的 zip。
6. **不要**把 `favorites.db`、`exports/`、`backups/` 或个人截图打进包。
7. Release 说明里再写一句：诗境图为 AI 辅助生成后人工整理，不是历史图像。

GitHub Actions 的 `CI` workflow 会在 push / PR 时跑静态检查；它不跑 52 项完整冒烟，因为仓库不带 1.7GB 诗词库。

## 5. 体积与 LFS

当前发布副本约 130MB（Git 对象约 110MiB），直接推 GitHub 可以接受。若以后诗境图继续增长：

- 超过 100MB 单文件才必须 LFS；当前没有。
- 仓库超过 1GB 再考虑把 `static/scenes/` 拆到 Release 或 LFS。
- 不要把 `poetry.db` 提交进 Git；它超过 GitHub 单文件限制。

## 6. 发布后设置（v250 已完成）

- 仓库 About 已填简介、主页、Topics：`chinese-poetry`、`inno-setup`、`offline`、`poetry`、`pyinstaller`、`webview2`、`windows-desktop`。
- Issues 已开启，`bug_report.yml` / `feature_request.yml` 已就位。
- 公开仓库的 demo 图使用 `docs/screenshots/` 里现成的 5 张，不截含个人批注的案头。
- v250 CI run `48518410932` 结论 success；公开仓库提交 `3559290` 与 tag `v250` 指向同一提交。
