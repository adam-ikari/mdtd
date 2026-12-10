---
id: edit-history-and-rollback
title: "撤销重做与写盘失败回滚"
category: decision
status: active
tags: [history, undo, persistence, react-key]
created: "2026-12-10T10:33:43"
updated: "2026-12-10T10:33:43"
---

<!-- compiled_truth -->
## 结论

所有会改任务的 store 动作排进单一 mutation 队列，逐个执行：

1. 把快照 `{ tasks, selected }` 记入 `past`（上限 100），清空 `future`。
2. 乐观更新内存状态。
3. `await writeTasks`。
4. 成功则保留；失败则恢复快照、恢复 `past` / `future`，并显示红色错误消息。

撤销与重做也走同一队列，恢复快照并写盘；写盘失败同样回滚。任务在内存里有稳定 id（`task-N`），只用于 React key 和历史，不写进 Markdown。

## 为什么

旧实现写盘失败只提示，内存已经改了；下一次保存会把半成功状态写下去。并发写还可能用旧快照覆盖新状态。用数组下标作 key 在重排时会复用错误的组件身份。

## 约束

- 任务对象不可原地修改，历史快照才能保持有效。
- id 由 `assignTaskIds` / `createTaskId` 生成：读文件时分配，新增任务时创建。
- 队列内的动作读取执行时的最新 state。


## Timeline

- time: 2026-12-10T10:33:43
  kind: decision
  summary: "Created this page: 撤销重做与写盘失败回滚"
  source: "src/store/taskStore.ts、src/services/history.ts 与 tests/history.test.ts"
  affects: [edit-history-and-rollback]

- time: 2026-12-10T10:33:43
  kind: decision
  summary: "确定串行 mutation、快照历史和稳定任务 id"
  source: "bun 集成检查 /tmp/opencode/store-check.ts"
  affects: [edit-history-and-rollback]
