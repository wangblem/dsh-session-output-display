<img src="./assets/icon-180.png" width="72" height="72" alt="dsh-session-output-display icon">

# dsh-session-output-display

一个用于 DeepSeek Harness（DSH）的小插件，在会话窗口右下角显示当前会话的已追踪产出文件，方便集中查看和打开。它复用 DSH 自带的交付物数据、文件右键菜单和侧边栏预览，不修改原生界面。

当前版本为 `0.2.1`（包名与仓库名由 `session-output-display` 更名为 `dsh-session-output-display`），面向 DSH `>=0.3.0-rc.5 <0.5.0-0`。

![会话产出托盘预览](./preview.png)

> 展示范围：DSH 已追踪的会话交付物（内置 `deliverables` 与 `present`），不是对整个工作区的文件扫描。详见下方「覆盖范围」。

## 功能

- **自动汇总**：读取当前会话各 Turn 的 `deliverables`，列出由 `write`、`edit`、`str_replace_editor` 等受追踪写入工具生成，或通过 `present` 展示的文件，包括 Word、PDF、PPTX、表格、图片、代码、MATLAB 等。
- **历史补齐**：切换或重新载入会话后，在后台通过会话原生 `loadOlder()` 补齐较早历史页；同一文件只显示一次，新会话产物按时间顺序排列。
- **跟随当前会话**：切换会话时只显示该会话自己的交付物；进入插件、会话管理等全局面板时隐藏，回到会话视图自动出现。
- **左键打开**：调用 DSH 的 `dsh-resource://file/session/...` 资源地址，在右侧栏使用原生代码、图片、Markdown、Office 等预览打开。
- **右键菜单**：复用原生 `file` 目标菜单，提供侧边栏打开、浮窗打开、在文件夹显示、默认应用/Word 打开、复制文件路径、另存为、添加到对话等；具体项目由当前 DSH 宿主注册的动作决定。
- **可收起、移动和缩放**：右上角折叠为胶囊；按住标题栏拖动，双击标题栏恢复默认位置；四边和四角有透明无标记的拉伸热区；尺寸与位置按浏览器本地保存。
- **默认收起 + 新产出红点**：没有保存过收起偏好时默认以胶囊收起；收起状态下，若存在尚未查看的（可见）产出，数量角标显示为红色。点击胶囊展开即视为已查看（当前会话的产出全部记入已看），角标转成普通灰色；之后再收起时，出现新路径，或同一路径在后续 Turn 重新产出，都会重新变红。已看记录会按“路径 + 最近产出 Turn”保存，并在其他窗口/标签页修改筛选、布局或已看记录时同步。
- **长列表可滚动**：卡片拉矮或产物较多时出现带上下箭头的圆角滚动条，支持滑块、箭头和滚轮。
- **主题跟随**：优先使用 DSH 主题变量，跟随明/暗主题与主文字颜色。
- **按类型筛选（设置）**：标题栏「设置」进入设置视图，可勾选 / 取消要显示的成果类型 —— Word 文档、Markdown 文档、Python 脚本、PDF、幻灯片、表格、图片、MATLAB、其他代码、数据 / Notebook、纯文本 / 日志、压缩包、其他（未列出的扩展名）。每类后面显示当前会话里该类产出的数量；全部取消时列表显示空状态并可点「调整显示类型」回来；「全部显示」一键恢复。筛选只影响列表显示，不改动 DSH 已追踪的交付物；设置保存在浏览器 `localStorage`，重新加载页面后仍生效。

## 覆盖范围

托盘直接复用内置交付物事件，因此与 DSH 原生文件卡片看到的内容一致：

- 会列出：受追踪的写入/编辑工具产出的文件，以及 `present` 登记的交付物。
- 不会自动列出：由 PowerShell、Python、MATLAB 等脚本直接写出的文件，或仅通过不产生交付物事件的修改触达的文件。若希望它们出现在托盘里，请在结束任务前调用 `present` 将它们登记到当前会话。
- 本插件不会递归扫描工作区，因此不会猜测哪些文件算「最终产物」，也不会把缓存、依赖目录或临时文件混进列表。

## 安装

要求：DeepSeek Harness `>=0.3.0-rc.5 <0.5.0-0`（Web/桌面客户端）。

从 GitHub 安装（DSH 插件页添加仓库，或使用 DSH CLI）：

```powershell
dsh plugin add github:wangblem/dsh-session-output-display
```

也可以在 DSH 的插件管理页面选择添加插件，填入 `github:wangblem/dsh-session-output-display`，或下载仓库 Release 中的 `.tgz` 包安装。安装或更新后按提示重启/刷新页面。

本地开发时：

```powershell
git clone https://github.com/wangblem/dsh-session-output-display.git
cd dsh-session-output-display
npm test
```

然后在 DSH 插件页选择添加本地插件目录。本包没有运行时第三方依赖，不需要构建。

## 使用

| 操作 | 效果 |
| --- | --- |
| 左键点击文件 | 在右侧栏打开预览 |
| 右键点击文件 | 打开与原生文件卡片一致的文件菜单 |
| 点击标题栏「设置」 | 进入显示类型设置，勾选要显示的成果类型（按钮变为「返回」，点击回到列表） |
| 设置视图「全部显示」 | 清除类型筛选，显示所有类型（默认状态） |
| 默认（未保存偏好） | 收起为「会话产出 N」胶囊；有未查看的新产出时角标为红色，无新产出时为灰色 |
| 点击胶囊展开 | 展开列表，并把当前会话的产出（含被筛选隐藏的项）记为已查看 → 角标转灰 |
| 同一路径在后续 Turn 重新产出 | 列表仍只显示一条（取最新 Turn 的版本）；收起状态下重新标红为未读 |
| 在另一个窗口修改筛选/已看记录/布局 | 当前窗口通过 `storage` 事件同步 |
| 点击右上角箭头 | 展开/折叠托盘 |
| 拖动标题栏或折叠胶囊 | 移动位置 |
| 拖动四边或四角 | 调整宽高；另一侧保持不动 |
| 双击标题栏 | 恢复默认位置与默认尺寸 |
| 列表滚轮 / 滚动条 | 查看其余产物 |

折叠状态、位置、尺寸、显示类型筛选与已查看记录保存在浏览器 `localStorage`。为保留更名前的布局、筛选与已看记录，键名前缀沿用 `session-output-display:`（更早的 `dsh-deliverables-dock:*` 仍作为回退读取）：

- `collapsed-v1`：`1` 收起 / `0` 展开；无此键 = 默认收起。
- `type-filter-v1`：被隐藏的类型 id 数组；无此键 = 全部显示。
- `seen-v2`：`{ [sessionId]: { marks: { [pathKey]: revision }, at: 毫秒 } }`，`revision` 是该路径最近一次出现的 Turn 号；每会话最多保留最新 200 个文件、最多 64 个会话。兼容读取旧 `seen-v1` 的 `{ keys: [产出 key…], at }`，下一次展开时迁移为 `seen-v2`。
- `position-v1` / `size-v1`：位置与尺寸；旧前缀 `dsh-deliverables-dock:*` 仍会回退读取。

收起时可见产出里 key 不在已看记录、或 revision 与记录不一致（同路径在后续 Turn 重产出）的即未读红点。其它标签页/窗口改动 `collapsed-v1`、`type-filter-v1`、`seen-v2`、`position-v1` 或 `size-v1` 时会同步到当前窗口。

双击标题栏只重置位置与尺寸；清除上述 `session-output-display:*` 键可重置布局、筛选与已看记录。

## 实现方式

- 一个浏览器端 Cordis 插件（`client.js`），Host 半边只导出与包名一致的插件名，`package.json` 同时声明 `dsh.bundle` 与 `dsh.client`。
- 注册到可叠加的 `shell.overlay` 槽位（`id: deliverables-dock`），不占用、不替换内置右侧栏。
- 通过 `ctx.uiSession.adapter.current` 跟随当前主会话并订阅 `hooks.chat`；通过 `ctx.layout.panelInfo` 仅在会话主视图显示。
- 数据来自 `chat.timeline` 中各 `TurnLocation.data.get('deliverables')` 的 `produced` 与 `presented`。
- 类型筛选：`DELIVERABLE_KINDS` 把扩展名归为 13 类；`collectDeliverables` 保留按路径去重，并为每个文件记录最近一次出现的 Turn 作为 `revision`；`visibleFilesOf` 只决定列表渲染，标题角标（含折叠胶囊）显示筛选后的数量。
- 红点：`unreadCountOf` 统计 `visibleFiles` 中 `seen-v2[sessionId].marks[pathKey] !== revision` 的数量；胶囊只有 `collapsed && unreadCount > 0` 时带 `ddock-count-new`（红底白字），其余为灰色 `.ddock-count`。展开时 `markFilesSeen` 把当前 `files` 的路径与 revision 写入 `seen-v2[sessionId]`（清理过期会话、限制 64 会话 × 200 文件），因此看过即转灰、收起后新路径或同路径的新 revision 会再红。
- 打开文件使用 `ctx.sidebarRight.openResourceIn(...)`；右键菜单使用内置 `useContextMenu().getTriggerProps({ kind: 'file', value: { sessionId, path } })`。

## 隐私与限制

- 本插件不发起网络请求、不读取凭据、不执行外部命令；只读取当前会话在客户端已有的交付物数据，并调用 DSH 原生菜单和预览能力。
- 托盘固定在窗口右下角，为长期驻留的余额/小鲸鱼挂件预留了底部空间。打开右侧栏预览时托盘仍浮在右下角，可能遮住右侧栏一部分；可以折叠或拖动托盘，后续版本会继续优化与右侧栏的避让。
- 右键菜单中「用 Word 打开」「另存为」等动作是否出现、有哪些可用项，由 DSH 当前加载的内置/第三方动作决定。
- 仅跟踪当前主会话中 DSH 已记录的交付物；子会话或脚本直接写出的文件不会单独汇总，除非显式 `present`。

## 开发与验证

```powershell
npm test            # check.mjs + test/client.test.mjs
npm pack --dry-run  # 检查 npm 发布内容
```

`test/client.test.mjs` 直接截取 `client.js` 的 `@pure:start` 区块，在 Node 中验证类型分类与筛选、路径去重与 revision 未读、`seen-v1` 迁移、存储上限与损坏数据、布局偏好等纯逻辑（当前 65 条断言）。原有的界面交互（左键打开、原生右键菜单、折叠/拖动/四边四角缩放、历史补齐、跨会话切换和全局面板隐藏）在桌面版 DSH `0.3.0-rc.5` 上人工验证；本版本在 DSH `0.4.0-rc.2` 运行态加载为 active，新增筛选/红点的实机交互尚未完整重跑。

更新内容见 [CHANGELOG.md](./CHANGELOG.md)。仓库不包含开发机临时脚本或截图源文件。

## English summary

`dsh-session-output-display` (formerly `session-output-display`) is a small DeepSeek Harness plugin that lists the current session's **tracked files** (emitted by tracked write/edit tools or registered with `present`) in a collapsible, draggable, resizable tray at the lower right. It includes a per-type filter, a default-collapsed pill with a revision-aware unread badge, and cross-window sync. Left-click opens a file in the native right sidebar; right-click reuses the native file context menu. It does not scan the workspace, make network requests, or store data outside browser `localStorage`. This is `0.2.1` for DSH `>=0.3.0-rc.5 <0.5.0-0`.

## License

[MIT](./LICENSE)
