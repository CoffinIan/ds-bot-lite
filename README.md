# DS Bot Lite

基于 [Fei-Craft/DS-Bot](https://github.com/Fei-Craft/DS-Bot) `ds-bot@0.4.13`（Apache-2.0）的本地可运行裁剪基线，配合 [`@xmanrui/dsh-im@5.14.1`](https://github.com/xmanrui/dsh-im) 作为唯一飞书接入层。

## 当前状态

| 项目 | 状态 |
|---|---|
| 原版 `ds-bot@0.4.13` | 已从 `desktop` profile 卸载；数据、会话与配置未删除 |
| DS Bot Lite `0.4.13-lite.1` | 已作为本地包链接安装并激活 |
| `@xmanrui/dsh-im@5.14.1` | 已安装并激活 |
| 数据备份 | `E:\DSBotBackups\pre-lite-20261218-205236`（含 `bot/`、`sessions/`、profile 元数据） |
| 本地版本控制 | 已初始化 `main` 分支并提交基线；`18ae88da5118` = 初始 Lite 基线，`9e97eaf68ea9` = Lite 品牌与工作面入口 |
| 已验证界面 | DSH Desktop 当前窗口标题已显示 `DS Bot Lite`，原生侧栏左下角入口显示“打开 DS Bot Lite 工作面” |

## 这一版改了什么

### 1. 原生界面优先

上游客户端支持两套表面：`bot`（DS Bot 接管整个工作界面）和 `agent`（撤回所有替换，显示 DSH 原生界面）。上游默认进入 `bot`。

Lite 修改了 [`scripts/apply-lite.mjs`](scripts/apply-lite.mjs) 对应的内置客户端入口：

- 全新启动默认 `agent`：侧栏、会话页、输入区、模型/权限控件都是 DSH 原生界面；
- 使用独立的 `dsbot-lite.surface.v1` 偏好键，旧版缓存的 `bot` 选择不会让 Lite 重新接管；
- 如需 DS Bot 的私聊、群聊、富视图、画布，仍可在原生界面中点击 **Back to DS Bot** 主动进入 Bot 工作面；切回经典 Agent 模式后回到原生界面。

上游源码对应位置：`ds-bot/src/client/surface.js` 的 `readMode` / `writeMode`。由于上游 npm 包只带构建后的 `client.js`，本仓库用可审阅、幂等的脚本对同一逻辑打补丁。完整 Git 源码包在当前网络下未能下载完成，因此这一版是**内置客户端补丁基线**，不是完整可重新构建的上游 Git 分支。

### 2. 保留的 DS Bot 能力

保留上游实现，不重写：

- Bot 名册、角色、模型、主控与多 Bot；
- 私聊、群聊、委派协作；
- 富视图与画布；
- 原有的设置页与原生设置壳内的 DS Bot 管理入口；
- `@xmanrui/dsh-im` 的“绑定 DS Bot”依赖的 Host API、`sessionId` 语义与 `ask_user` 交互。

### 3. 已关闭或未引入的

- 已从 profile 移除原版包，Lite 作为唯一 `ds-bot` Host 运行；
- 在 Lite 的 [`cordis.patch.yml`](ds-bot/cordis.patch.yml) 中关闭遥测、更新检查、Bot 浏览器和 GitHub 连接器，保留 `codeMode.enabled: false`；
- 没有引入任何官方 `@deepseek-ai/dsh-im` 包，飞书只走 `@xmanrui/dsh-im`，且由用户只创建一个飞书机器人。

### 4. 工作空间与归档

DS Bot 原有数据仍在 `%USERPROFILE%\.dsh\bot`，聊天原文在 `%USERPROFILE%\.dsh\sessions`。Lite 增加 [`bin/ds-bot-lite.mjs`](bin/ds-bot-lite.mjs) 与 `plugin.js` 中的本地偏好读取：

```powershell
# 查看当前 Lite 版本、表面默认值与工作空间
node E:\CodeSpace\ds-bot-lite\bin\ds-bot-lite.mjs status

# 独立工作空间
node E:\CodeSpace\ds-bot-lite\bin\ds-bot-lite.mjs init-workspace --mode dedicated --path E:\DSBotWorkspace

# 嵌入已有工作空间：只占用 <该工作空间>\.dsh\dsbot
node E:\CodeSpace\ds-bot-lite\bin\ds-bot-lite.mjs init-workspace --mode embedded --path E:\你的已有工作空间
```

`init-workspace` 只创建归档目录并写入 `%USERPROFILE%\.dsh\bot-lite.json`，作为之后新 Bot 的默认团队目录；不修改现有 Bot 的 `workDir`、不移动或删除任何会话。切换后在 DSH 插件页把 `ds-bot` 关开一次，或重启 DSH，使新默认值生效。已有 Bot 的 `workDir` 仍在 DS Bot 设置里各自调整。

目录约定：`archive/private`、`archive/groups`、`exports`、`canvases`。原创数据与归档仍以 DS Bot 自身的数据目录为准。

## 飞书：单机器人绑定

已安装且启用的 `@xmanrui/dsh-im@5.14.1` 在 **DSH 设置 → IM机器人 → 飞书** 中操作：

1. 只创建一个飞书应用机器人（扫码或 App ID / Secret）；
2. 先给机器人发一条私聊消息，建立会话；
3. 在机器人“投递设置 → 绑定 DS Bot”选择你的总控 Bot 与这条私聊；
4. 收紧访问权限与命令权限，只允许自己或指定白名单；
5. 需要任务完成主动通知时，开启对应私聊目标的会话双向同步/投递设置，并按需保存稳定投递目标；
6. 群 Boss 不另建飞书应用。由总控统一对外，群 Boss 通过 DS Bot 内部协作把结果交回总控，或用同一个机器人的主动投递目标通知你。

凭据、二维码和飞书配置由你本人在 DSH 设置里完成；本仓库不包含任何密钥。

## 版本控制

本地仓库由 `scripts/git-local.mjs`（基于纯 JavaScript 的 isomorphic-git）初始化；不依赖系统 Git。每次修改后运行：

```powershell
cd E:\CodeSpace\ds-bot-lite
node scripts/git-local.mjs "type(scope): 说明"
```

GitHub Console（`dsh-github-console@0.14.0`）已启用并连接到 `CoffinIan` 的 GitHub App，但该账号当前没有可访问的仓库，且 GitHub App 安装令牌没有创建个人仓库的权限（需要 PAT/设备授权，或先在 GitHub 上建一个空仓库）。本地 Git 数据是标准 `.git` 目录，可在建好远端后配置 remote 再推送。

## 验证范围与已知差距

已验证：

- 原版包已卸载，备份存在；
- Lite 与 `@xmanrui/dsh-im` 均被 DSH 插件管理器激活；
- Lite `client.js`、`plugin.js` 与工作空间 CLI 通过 Node 语法检查；
- Lite Host 已成功加载依赖（修复了本地链接安装缺少运行时依赖的问题）。

尚未完成、需要后续迭代：

- **不是完整模块级重写**：Lite 目前保留上游 Host 与内置客户端的绝大部分代码，只改默认表面与配置；232 个宿主文件的物理裁剪、自建 Stepped Context 替换原生压缩等尚未实施；
- **设置壳仍是上游实现**：DS Bot 管理仍在 DSH 设置中、能力保留，但还没有改写成原生设置壳中的一个独立页面；
- **Bot 工作面为显式切换**：尚未做“进入总控专属工作区时自动切到 Bot 表面、离开自动还原”的自动作用域；
- **没有实际发起飞书扫码/绑定**：需要你的账号与飞书应用；绑定后请按上面清单实测一轮私聊、`ask_user` 与完成通知；
- **需要刷新/重启桌面端确认界面**：Host 已热重载；打开已缓存的旧页面时请重启 DSH Desktop 或强制刷新。
