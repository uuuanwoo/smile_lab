# GitHub 上传准备

仓库根目录应是 `expression-calibration` 内的项目文件，而不是包含全部备份的上一级目录。

## 已整理

- README 对应当前 V14 主界面和已固化默认参数。
- `npm run check` 与 `npm test` 可直接运行，无运行时 npm 安装依赖。
- GitHub Checks 在推送与 PR 时运行语法和单元测试；Publish Live Demo 在 main 更新或手动运行时验证并部署当前版本。
- `.gitignore` 排除本地 hosting 配置、设计废稿、压缩包、环境文件、日志和依赖目录。
- `dist/vendor/` 与 `dist/assets/` 是运行所需资源，应随源码一起提交。
- 未增加项目开源许可证；第三方库的许可证单独保留。

## 上传方式

当前代码仓库为 https://github.com/uuuanwoo/smile_lab 。可用 GitHub Desktop 的 Push origin 同步 `main`。不要上传本地完整备份压缩包或 `.openai/`。

GitHub Ready ZIP 是便于传递的源码副本，不包含 `.git`、本地 hosting 配置和 UI 备份；真正的可恢复完整快照单独保留在项目外的 `backups/`。

## 在线 Demo

本项目可作为静态网站托管，发布目录选择 `dist`，不需要构建命令。GitHub Pages 如使用 Actions，应将 `dist` 作为静态产物；直接使用分支部署只支持根目录或 docs 目录，不能直接选择 dist。仓库提供 `.github/workflows/pages.yml`，验证通过后只发布当前 `dist/`。在仓库 Settings → Pages 中将 Source 设为 GitHub Actions。

托管后必须通过 HTTPS 打开，并由用户允许摄像头。保留 `assets`、`vendor` 的目录结构；不要只上传 `index.html`。
