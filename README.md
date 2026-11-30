# Multi-AI Chat Desktop

**简体中文** · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Deutsch](./README.de.md)

Multi-AI Chat Desktop 是基于 Tauri 2 的多 AI 协作桌面应用。输入一个问题，让多个已登录的 AI 网页端并行回答，或按工作流分工、审查和汇总。**支持 ChatGPT、Claude、Gemini、Grok、Meta AI、Kimi、DeepSeek、豆包 8 家 AI，可按需自由启用 1～8 家。** 新用户默认启用 ChatGPT、Claude、Gemini 和 Grok。

[上游官网](https://ted-h-com.github.io/multi-ai-chat-desktop/) · [上游 v1.9.8 下载](https://github.com/TED-H-com/multi-ai-chat-desktop/releases/tag/v1.9.8) · [上游发布记录](https://github.com/TED-H-com/multi-ai-chat-desktop/releases) · [MIT 许可证](./LICENSE)

## 近期更新

- **自由启用 1～8 家 AI。** 在 **设置 → 启用的 AI** 中可从 ChatGPT、Claude、Gemini、Grok、Meta AI、Kimi、DeepSeek、豆包中自由勾选任意数量（1～8 家），不再限制为 4 家，方便在多角色工作流中为每个角色分配不同的 AI。旧设置会自动迁移，切换会保留各家的本地登录资料。
- **DeepSeek 与豆包网页端。** DeepSeek（`chat.deepseek.com`）与豆包（`www.doubao.com/chat/`）作为独立选项接入，无需 API Key，支持微信/抖音等登录回跳、未登录拦截与自动发送捕获。
- **可配置多方咨询。** 在 **设置 → 工作流角色 → 多方咨询** 中可自由调整并行初答人数（2～4 位，先答 A/B/C/D）及是否包含审查步骤。当并行初答人数 ≥ 3 时自动附带篇幅精炼引导，并对传入审查/总结的超长单份回答做安全截断保护。
- **Kimi 网页端。** Kimi 作为独立选项接入，无需 API Key。适配器可以识别对话中的可用输入框，并结合思考、工具调用和回答完成信号，减少生成中的连接状态误判和提前结束。
- **Grok 连接状态。** Windows 上漏收 WebView2 标题事件时，应用会重新读取网页标题，并在标记「状态过期」前核对最新状态，减少 Grok 网页仍登录时的误报。
- **ChatGPT 自动发送。** 自动输入会选择当前可见的编辑器，发送确认会持续识别生成状态，减少误报发送失败和重复重试。
- **简体中文。** 在设置中可分别为「界面语言」和「回复语言」选择简体中文。界面跟随系统时可识别简体中文地区设置。回复语言选「自动」时，优先遵循当前问题里的明确语言要求。

以上更新适用于本分支。可按[开发与源码运行](#开发与源码运行)启动本仓库的版本。下方的安装包和旧版发布说明来自上游。

## 安装与登录

上游提供 [v1.9.8 安装包](https://github.com/TED-H-com/multi-ai-chat-desktop/releases/tag/v1.9.8)。

| 平台 | 下载文件 | 首次启动 |
|---|---|---|
| Windows 10/11 x64 | `x64-setup.exe` 或便携版 `.zip` | 安装包未签名，可能触发 SmartScreen 提示。缺少 WebView2 时，安装程序可以下载。 |
| macOS Apple Silicon | `aarch64.dmg` | 使用 ad-hoc 签名，尚未经过 Apple 公证。上游未发布 Intel 安装包。 |
| Linux x86_64 | `.AppImage` | 运行 `chmod +x Multi-AI*.AppImage` 后启动。建议使用 Ubuntu 22.04、Debian 12 或更新版本。 |

首次使用时，逐一打开已启用的 AI 窗格，在服务商网页内登录。每家的登录资料保存在各自独立的本地 WebView 中。Meta AI 的访客、邮箱、手机号、Facebook 或 Instagram 登录需要在 Meta AI 窗格内完成。

macOS 首次安装时，把 DMG 中的应用拖到「应用程序」，尝试打开一次，然后在「系统设置 → 隐私与安全性」中选择「仍要打开」并确认。受管理的 Mac 可能限制该操作。已安装旧版 `v1.0.0` 时，先移除旧应用。

Windows 便携版需从 [GitHub Releases](https://github.com/TED-H-com/multi-ai-chat-desktop/releases/latest) 手动下载更新。上游安装版可检查更新并打开下载页。

## 桌面版功能

- **多 AI 协作**。同一问题可以并行分发，也可按角色依次完成初答、审查和汇总。串行角色可使用同一家 AI，并行角色使用不同的 AI。
- **对话与网页面板**。可切换当前阅读的 AI、查看真实网页及放大对话。切换面板时，其他已打开的 AI 网页可继续处理任务。
- **本地对话记录**。可重新打开最多 30 份本地对话。追问只继承当前对话内的有限上下文。
- **Markdown 与回放**。支持 Markdown 渲染和导出、可选快照、回放、检查点及适配器诊断。
- **可选主题**。AI-Sister 四角色纪念版主题只作用于应用自身的界面。

需要独立工作区、完整工作流和本地对话记录时，可使用桌面版。希望在 Chrome 里复用已登录的网页标签时，可使用[浏览器扩展](https://chromewebstore.google.com/detail/multi-ai-chat/nomhpmmhkmolkmpkjfeainjoifkipdah)。

## 工作流

| 预设 | 流程 | 适合场景 |
|---|---|---|
| 自由模式 | 选中的 AI 并行回答 | 快速比较答案、生成图片 |
| 四方辩论 | 正方 → 反方 → 裁判 → 综合 | 检验论点和决策 |
| 多方咨询 | 2～4 份并行初答 → 可选审查 → 最终回答 | 调研和交叉核对 |
| 编程模式 | 规划 → 审查 → 初版 → 测试 → 修订 → 验收 → 最终版 | 软件规划和审查 |
| 圆桌辩论 | 5 轮，每轮 4 席，共 20 次发言 | 复杂问题的多轮讨论 |
| 头脑风暴 | 12 轮，4 个轮换席位，分 5 个阶段，共 48 次发言 | 生成、筛选和细化方案 |

结构化工作流在开始前检查所需角色。如果有 AI 未就绪，界面会指出对应角色，可打开窗格登录或重新分配角色。普通结构化工作流遇到持续错误会停止。头脑风暴会暂停，等你选择重试、跳过或取消。运行完整头脑风暴时，请保持四家 AI 登录并预留约 45 到 90 分钟。

工作流结束后，可在底部输入框继续当前对话。使用「新对话」可开启新的上下文。

## 隐私与兼容性

- 应用无需 API Key 或独立账号。提示词直接发送给选中的 AI 网页，内容仍由服务商按其政策处理。
- 各家的 Cookie 和浏览器资料存放在本机。快照默认关闭，在本地按所选隐私级别保存。诊断包和 Markdown 导出由用户主动触发。
- 第三方网页不具备 Tauri 应用权限。适配器更新是经过结构验证的 JSON 数据，访问范围由应用限定。
- 服务商的账号、订阅、用量、地区要求和安全验证仍然适用。网页改版可能影响自动输入、发送或回答检测。遇到 Grok 的安全验证时，在 Grok 窗格内手动完成。

上游的 Windows x64 有打包版启动记录，macOS Apple Silicon 只有部分实机验证，Linux x86_64 有 CI 打包记录。各平台与服务商的验证范围见[兼容性矩阵](./docs/COMPATIBILITY.md)。

安全漏洞请按 [SECURITY.md](./SECURITY.md) 私下报告。提交公开问题时，请先从诊断资料中移除账号、Cookie、令牌和对话内容。

## 开发与源码运行

需要 Node.js `^22.13.0 || >=24.0.0`、pnpm、稳定版 Rust 和 [Tauri 2 平台依赖](https://v2.tauri.app/start/prerequisites/)。首次编译 Rust 可能需要几分钟。

```sh
corepack enable # 系统没有 pnpm 时使用
pnpm install --frozen-lockfile
pnpm tauri dev
```

运行 `pnpm verify` 可执行仓库检查，`pnpm tauri build` 可生成当前平台的安装包。也可在本地 Codex 中用 `$launch-multi-ai-chat`，或在 Claude Code 中用 `/launch-multi-ai-chat` 启动源码版。步骤见[源码启动说明](./docs/AGENT-READY-SOURCE-RELEASE.md)。

控制面板主要包含三部分：

| 模块 | 职责 |
|---|---|
| `src/host` | 为 React 提供类型化的 Tauri 调用，管理 WebView 和本地设置。 |
| `src/bridge` | 接收网页状态，轮询回答片段与完成事件，并更新界面。 |
| `src/workflow` | 编排串行及并行角色，管理人工确认、执行快照与回放。 |

[项目规格](./docs/SPEC.md) · [架构](./docs/ARCHITECTURE.md) · [API 参考](./docs/API_REFERENCE.md) · [发布指南](./docs/RELEASE.md) · [贡献指南](./CONTRIBUTING.md)

## 上游版本记录

- **v1.9.8** 保留已捕获的 ChatGPT 有效回答，更新 Claude 回答正文识别，隔离上一轮遗留回调，以及更新诊断脱敏和依赖。[发布说明](https://github.com/TED-H-com/multi-ai-chat-desktop/releases/tag/v1.9.8)
- **v1.9.6** 适配 ChatGPT 的 Chat/Work 布局和新版输入框，改进 Grok 登录检测及 Heavy 继续生成时的等待逻辑，并加入 Meta AI 备用选项。[发布说明](https://github.com/TED-H-com/multi-ai-chat-desktop/releases/tag/v1.9.6)

## 项目与致谢

本仓库是 [TED-H-com/multi-ai-chat-desktop](https://github.com/TED-H-com/multi-ai-chat-desktop) 的分支。原项目由 **Ted Huang / TED-H** 创建，由 [AI-Sister.com](https://ai-sister.com) 赞助。软件采用 MIT 许可证。纪念版插图按项目专用授权使用，详见[插图授权说明](./src/assets/themes/ai-sister/NOTICE.md)。

感谢 Rumi-3653、George Ku、Dave Tseng、CE Lin 以及提供问题复现和诊断信息的 Windows、macOS 用户。具体贡献见[英文版致谢](./README.en.md#project-and-credits)。
