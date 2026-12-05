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

## 4. 向目录提 PR（只加一个 YAML 文件）

市场读取 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 目录；dsh-market 和官方 Discover 的 index 都来自它。**不是**向 dsh-market 仓库提插件条目，也**不要编辑 README**（README 由 `data/plugins/*.yml` 自动生成）。

按 [contributing.md](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md)，新增一个文件：

`data/plugins/jinhongfeng__dsh-device-transfer.yml`

```yaml
url: https://github.com/jinhongfeng/dsh-device-transfer
name: jinhongfeng/dsh-device-transfer
category: remote
description:
  en: 'Direct file and text transfer between two DSH instances over a LAN or VPN: per-device records, batch receive, pause/resume, reconnect recovery, and SHA-256 verification. Opens a token-authenticated plaintext HTTP listener; use it only on trusted networks.'
  zh: '两台 DSH 之间通过局域网或 VPN 直连互传文件与消息：按设备记录、批量接收、暂停续传、断线恢复、SHA-256 校验；明文 HTTP + 密钥鉴权，仅限可信网络。'
```

- `category: remote` 对应目录里的 Remote & Mobile；如果维护者认为 `tools` 更合适，他们会直接改，不会因此打回。
- 文件名必须与 `url` 推导的 slug 一致；不要改 README，不要给别人的条目做无关修改。
- 一个 PR 最多 3 条；这次是 1 条。

### 提交前必须满足

- **仓库创建满 1 天。** 本仓库创建于 `2026-12-05T03:48:50Z`，因此最早在 **2026-12-06 11:48（Asia/Shanghai）** 之后提交才能通过 CI；提前提会被自动检查拦下。
- 仓库已添加 `dsh-plugin` topic（GitHub 仓库页 → About 旁边的齿轮 → Topics）。
- `package.json` 声明了 `dsh.bundle`（已满足），仓库有真实可用代码（已满足）。
- npm 是可选的，但 `package.json.repository` 已指回本仓库，npm 映射会自动关联。提交前确认 `registry.npmjs.org/dsh-device-transfer` 的 `latest` 是 `0.2.0`，并且 `dist.tarball` 能下载——新包首发可能先出现 `0.0.0-stage` 占位或 tarball 短暂 404。若看到占位符，等 npm 处理完再提交。
- PR 描述里写：一个条目、npm 包名、安装命令、安全边界（监听 `47822`、密钥鉴权、明文 HTTP、无中继、无遥测、本机接口仅回环同源）、Windows 系统文件选择器、测试情况。

合并后：dsh-market 从 `https://awesome-dsh-plugin.com/plugins.json` 读取条目；官方 Discover 可添加 `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`。README 由 CI 重新生成，不需要手动改。

## 可选的官方 Discover

DSH 自带的 Discover 读取用户配置的 index，而不是一个上传入口。安装实验性 market bundle 或在设置里加 index 源即可浏览同一目录。当前 profile 使用的是 dsh-market，两者数据源一致。

## 不要做的事

- 不要向 npm 发布 `dsh-lan-bridge`（已被占用）。
- 不要把设计稿当截图提交。
- 不要在未验证干净安装前提 PR。
- 不要承诺加密传输；当前是密钥鉴权的明文 HTTP。