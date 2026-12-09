# 发布到 GitHub

这个目录就是未来的仓库根。先把这里当独立仓库，不要直接在源码根 `git init`，免得把 1.7GB 数据库和验收素材带进去。

## 1. 已经定下的

- 仓库名：`poetry-isle`。
- 可见性：**公开（Public）**。
- 图片说明：诗境、页边枝、地图墨块、纸纹为 **AI 辅助生成**后人工筛选、裁切、调色；README、NOTICE、`docs/DATA_PROVENANCE.md` 都已写明，不冒充历史图像。
- 许可证：暂按 MIT，版权名写 `Poetry Isle contributors`；如果要改成个人名字或别的协议，先改 `LICENSE` 和 `README.md`。
- 数据库：Release 要不要附带 `poetry.db` / `enrich.db` 还没定。拿不准就先只发代码与静态资源，让使用者按 `docs/DATA.md` 本地构建。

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
git commit -m "chore: initial public snapshot (v247)"
```

## 3. 推到 GitHub

在 GitHub 新建空仓库 `poetry-isle`，可见性选 **Public**，不要勾 README / LICENSE，然后：

```powershell
git remote add origin https://github.com/<你的账号>/poetry-isle.git
git push -u origin main
```

如果开了双因素认证，用 Personal Access Token 或 GitHub CLI 登录。

## 4. 发 Release

1. 在源码根用 `build.ps1 -NoRestart` 构建 `dist\ShiYu.exe`。
2. 组装发布包：
   - `ShiYu.exe`
   - `data\*.db`（如果决定附带）
   - `static\`
   - `使用说明.txt`
   - `LICENSE` / `NOTICE.md`
3. 压成 `ShiYu-v247-win64.zip`，算 SHA256，写进 Release 说明。
4. **不要**把 `favorites.db`、`exports/`、`backups/` 或个人截图打进包。
5. Release 说明里再写一句：诗境图为 AI 辅助生成后人工整理，不是历史图像。

## 5. 体积与 LFS

当前发布副本约 103MB（Git 对象约 87MiB），直接推 GitHub 可以接受。若以后诗境图继续增长：

- 超过 100MB 单文件才必须 LFS；当前没有。
- 仓库超过 1GB 再考虑把 `static/scenes/` 拆到 Release 或 LFS。
- 不要把 `poetry.db` 提交进 Git；它超过 GitHub 单文件限制。

## 6. 第一次发布后

- 在仓库 About 里填一句简介、主页、Topics：`python`、`pywebview`、`chinese-poetry`、`offline`、`desktop`。
- 开 Issues，贴 `bug_report.yml` / `feature_request.yml`。
- 公开仓库的 demo 图用 `docs/screenshots/` 里现成的 5 张，不要再截含个人批注的案头。
