# 上架插件市场清单

本目录已经是可发布的 npm 包：包名 `dsh-device-transfer`，版本 `0.2.0`，MIT 许可。这里记录从本地包到 dsh-market / Discover 上架的剩余步骤。

## 为什么叫这个名字

npm 上的 `dsh-lan-bridge` 已被另一位作者占用（不是本插件）。`dsh-device-transfer` 已确认在 npm 上尚未被占用。内部路由、数据目录 `~/.dsh-lan-bridge` 和草稿键沿用旧名，以保留升级连续性。

## 发布前检查（已填）

- 仓库：<https://github.com/jinhongfeng/dsh-device-transfer>
- `package.json` 已填 `repository`、`homepage`、`bugs`、`author: jinhongfeng`、MIT。
- `LICENSE` 版权人为 `jinhongfeng`。

## 1. 上传仓库

本目录已经初始化 git 并提交；上游仓库已存在（此前只上传过 tgz）：

```sh
cd D:\cache\DSH\dsh-device-transfer
git remote add origin https://github.com/jinhongfeng/dsh-device-transfer.git
git fetch origin
git rebase origin/main
git push -u origin main
git tag v0.2.0
git push origin v0.2.0
```

根目录旧的 `dsh-device-transfer-0.2.0.tgz` 不再跟踪；发布包从本目录 `npm pack` 生成，或挂到 GitHub Release。

建议在 README 里放一张真实运行截图（先刷新 DSH 页面再截，不要用设计稿代替实际界面）。

## 2. 发布到 npm

```sh
cd D:\cache\DSH\dsh-device-transfer
npm login
npm publish --access public
npm view dsh-device-transfer version
```

发布前先校验打包内容：

```sh
npm pack --dry-run
node test/host-v2.test.mjs
node test/client-render.test.mjs
```

确认 tarball 含 `index.js`、`client.js`、`cordis.patch.yml`、`locale/*.json`、`docs/DETAIL.md`、`icon.svg`、`README.md`、`LICENSE`，且不含 `node_modules`、`dist`、测试文件。

## 3. 用干净 profile 验证一键安装

```sh
dsh plugin --profile <profile> add dsh-device-transfer
```

确认：

- 侧边栏出现「设备互传」，页面能打开。
- 两台机器能互连、发消息、收发文件。
- 暂停/继续、断线重连、SHA-256 校验正常。
- 卸载后不残留数据（`~/.dsh-lan-bridge` 不会被自动删除，这是设计选择）。

## 4. 向目录提 PR

市场读取 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 目录；dsh-market 和官方 Discover 的 index 都来自它。**不是**向 dsh-market 仓库提插件条目。

在 [contributing.md](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md) 允许的分类里加一行。设备互传适合 **Remote & Mobile**（跨设备）或 **Tools & Capabilities**，以维护者归类为准。模板：

```markdown
- [jinhongfeng/dsh-device-transfer](https://github.com/jinhongfeng/dsh-device-transfer) - Direct file and text transfer between two DSH instances on the same LAN or VPN: a three-column device/chat/queue UI, per-device records, batch receive, pause/resume, reconnect recovery, and SHA-256 verification. Opens a token-authenticated plaintext HTTP listener; use it only on trusted networks.
```

PR 描述里说明：

- npm 包名 `dsh-device-transfer`（与仓库同名，避免与已存在的 `dsh-lan-bridge` 混淆）。
- 安装命令：`dsh plugin add dsh-device-transfer`。
- 安全边界：监听 `0.0.0.0:47822`、密钥鉴权、明文 HTTP、无中继、无遥测；本机页面接口只接受回环同源请求。
- 系统文件选择器在 Windows 上通过 PowerShell 调用；macOS/Linux 未实测。
- 测试与截图：真实运行的截图（刷新页面后截）。

目录维护者会实际安装并核对描述。合并后：

- dsh-market 下一次打开时从 `https://awesome-dsh-plugin.com/plugins.json` 读取到条目；
- 官方 Discover 可添加 index 源：`https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`；
- GitHub Discussions 评论、截图和更新检查都依赖公开仓库。

## 可选的官方 Discover

DSH 自带的 Discover 读取用户配置的 index，而不是一个上传入口。安装实验性 market bundle 或在设置里加 index 源即可浏览同一目录。当前 profile 使用的是 dsh-market，两者数据源一致。

## 不要做的事

- 不要向 npm 发布 `dsh-lan-bridge`（已被占用）。
- 不要把设计稿当截图提交。
- 不要在未验证干净安装前提 PR。
- 不要承诺加密传输；当前是密钥鉴权的明文 HTTP。