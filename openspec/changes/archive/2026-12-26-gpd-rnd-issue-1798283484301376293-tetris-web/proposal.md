# Proposal

- 工单号：issue-1798283484301376293
- change-id：`gpd-rnd-issue-1798283484301376293-tetris-web`
- schema：`spec-driven`
- 分级：L2 标准（见 `deliverables/tiering.md`）
- 流程：gpd-rnd / spec-driven
- PRD：`openspec/prds/gpd-rnd-issue-1798283484301376293-tetris-web/prd.md`
- 反交底：同目录 `prd-analysis.md` + `code-evidence.md`；机械自检 `gpd-rnd handover` 通过。统计：已支持 1 / 有限 0 / 不支持 7。handover 未 lock；LoopForge 下独立评审由下游 design-review 节点执行。

## Why

空仓需要交付电脑浏览器可玩的经典单机俄罗斯方块，覆盖 PRD R-01～R-07 与 AC-01～AC-03。

## What Changes

- 新增静态游戏页：打开即可开始一局，键盘完成移动、旋转、软降、硬降与消行。
- 新增对局规则：10×20、7 种方块、计分升级、P 暂停、堆满结束、「再来一局」。
- 新增本机最高分：浏览器本地存储，刷新后保留。
- 新增可独立运行的规则单测，覆盖碰撞、消行、计分、升级、结束判定。

## 拆分建议

**触发判定**：单仓、单 capability、预估切片 ≤15 — 未触发 SHOULD 拆分。

**默认建议**：暂不拆分（档 1）

## Capabilities

### New Capabilities

- `tetris-classic`：经典单机俄罗斯方块对局、键盘操作、计分暂停结束与本机最高分。

### Modified Capabilities

- （无）

## Impact

- 代码：仓库根新增 `index.html`、`css/style.css`、`js/engine.js`、`js/app.js`、`tests/engine.test.mjs`。
- 规格：新增 `tetris-classic`。
- 依赖：无第三方运行时；使用浏览器 Canvas、键盘事件与 `localStorage`。
- 消费方：探测 `consumerKinds=[]`；交付面为电脑浏览器页面。
- 回滚：删除新增静态文件即可；无服务端数据迁移。
- 非目标：引用 PRD §4。

## 技术选型与核验证据

### 静态 HTML + Canvas 2D + 经典脚本（非 ES module）

- 来源：https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API
- 一致结论摘要：Canvas 2D 可在页面内绘制游戏画面，无需打包器。
- 检索时间：2026-12-26
- 来源：https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/getContext
- 一致结论摘要：`getContext("2d")` 返回 2D 绘制上下文，属广泛可用能力。
- 检索时间：2026-12-26
- 仓内第二源：澄清假设「技术栈采用常见网页实现」；空仓无既有框架。

### 键盘：`KeyboardEvent.code` + `preventDefault`

- 来源：https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code
- 一致结论摘要：游戏按键宜用 `code`（如 `ArrowUp`、`Space`），并阻止默认滚动。
- 检索时间：2026-12-26
- 来源：https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_key_values
- 一致结论摘要：方向键与空格有稳定键值；空格 `key` 为空格字符。
- 检索时间：2026-12-26

### 最高分：`localStorage`

- 来源：https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
- 一致结论摘要：`localStorage` 跨刷新与会话保存字符串；`file:` 源的持久化规范未给出保证，可能抛 `SecurityError`。
- 检索时间：2026-12-26
- 来源：https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API
- 一致结论摘要：`localStorage` 按源持久化，刷新后仍可读。
- 检索时间：2026-12-26
- 锁定口径：优先 `localStorage`；读写失败时本局仍可玩，最高分仅内存；AC-03 以桌面浏览器可持久化为验收。直接打开 `index.html` 时用经典脚本，避免 module 在 `file:` 下失败。

### 计分：澄清给定的经典倍率

- 来源：平台澄清摘要（单消 100 / 双消 300 / 三消 500 / 四消 800，再乘当前等级；每 10 行升级）
- 一致结论摘要：本需求计分与升级以澄清口径为准。
- 检索时间：2026-12-26
- 来源：https://harddrop.com/wiki/Scoring 与 https://tetris.wiki/Scoring
- 一致结论摘要：Guideline 同样采用 100/300/500/800 × level；本需求不纳入 T-Spin、连击、软硬降加分。
- 检索时间：2026-12-26

## 已关闭口径

- 打开页面后提供「开始游戏」入口。
- 旋转：顺时针；目标格被占或越界则本次旋转无效。
- 新块无法生成即结束。
- 暂停与结束时停止下落。
- 随机：每次生成在 7 种中等概率独立抽取。

## handover → spec 映射

| 反交底条目 | spec |
|---|---|
| 2.1 棋盘与方块 | Requirement: 棋盘与方块 |
| 2.2 键盘操作 | Requirement: 键盘操作 |
| 2.3 消行计分升级 | Requirement: 消行计分升级 |
| 2.4 暂停 | Requirement: 暂停 |
| 2.5 结束与重开 | Requirement: 结束与重开 |
| 2.6 本机最高分 | Requirement: 本机最高分 |
| 2.7 打开即可玩 | Requirement: 打开即可玩 |
| 2.8 非目标 | Requirement: 范围外能力保持关闭 |
