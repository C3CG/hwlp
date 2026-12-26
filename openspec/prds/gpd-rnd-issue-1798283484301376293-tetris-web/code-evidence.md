# 代码证据锚点

- prd-id：`gpd-rnd-issue-1798283484301376293-tetris-web`
- 路径类型：外部澄清 PRD，无产品 `evidence.md`，本文件为完整索引。
- 持久记忆检索：未配置

## 锚点

| 条目ID | 类型（复用/新建/反例） | 路径:行号 | 说明 | 强度（已证实/部分证实/未证实） |
|---|---|---|---|---|
| E-01 | 新建 | openspec/specs/index.md:3 | 能力索引无业务行，确认无既有游戏规格 | 已证实 |
| E-02 | 新建 | openspec/changes/archive/index.md:3 | 归档索引无业务行，确认无历史实现 | 已证实 |
| E-03 | 新建 | openspec/config.yaml:1 | 宿主 schema 为 spec-driven | 已证实 |
| E-04 | 反例 | openspec/specs/index.md:3 | 不存在可复用的页面、循环或存储模块 | 已证实 |

## 探测记录

- `git -C hwlp` 仅有 `Initialize repository` 与本次 openspec 脚手架。
- `codegraph_explore`：项目无业务符号。
- `detect-workspace`：未识别工程单元。
