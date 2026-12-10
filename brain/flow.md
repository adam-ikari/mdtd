---
slug: flow
title: Key flows
role: key flows
updated: "2026-12-10T10:25:25"
---

# Key flows

## End-to-end path of a typical request

以“移动任务”为例：

```mermaid
sequenceDiagram
  participant U as User
  participant A as App.tsx
  participant S as taskStore.ts
  participant T as taskTree.ts
  participant F as fileManager.ts
  U->>A: Shift+J / Shift+K
  A->>S: moveTaskDown / moveTaskUp
  S->>T: moveTask(tasks, selected, direction)
  T-->>S: { tasks, selected } 或 null
  S-->>A: set(tasks, selected)
  S->>F: writeTasks(tasks, filePath)（排队）
  F-->>S: 成功，或错误消息
```

## Other important flows

- 启动：`cli.tsx` 解析 `--lang` 和文件参数，`init` 载入语言与任务，进入列表模式。
- 新增与编辑：`a` 或 `e` 进入输入模式，Enter 提交，Esc 取消。
- 完成同步：切换任务时子任务跟随，父任务按直接子任务重新计算。
- 删除：删除任务及其所有后代。
- 层级调整：`h` / `l` 提升或降低，整棵子树一起平移。
