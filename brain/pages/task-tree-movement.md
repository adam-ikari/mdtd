---
id: task-tree-movement
title: "任务树移动以同级任务块为单位"
category: decision
status: active
tags: [task-tree, ux, correctness]
created: "2026-12-10T10:25:59"
updated: "2026-12-10T10:26:12"
---

<!-- compiled_truth -->
## 结论

任务树没有 parent id，父子关系完全由列表顺序和 `level` 推导。移动必须在同级任务块之间进行：

- 上移：与前一个同级任务整块交换，跳过它的子树。
- 下移：与后一个同级任务整块交换，跳过它的子树。
- 选中位置跟随被移动块的起点。
- 第一个子任务上移是无操作，不允许把缩进任务放到文件首行。
- 块是原子单位，移动前后任何任务的 `level` 都不变。

## 为什么

旧实现把任务移动到相邻下标，目标可能落在别的任务子树内部，`level` 不变但父子关系被静默改变。例如 `[A, a, B]` 把 B 上移会得到 `[A, B, a]`，`a` 从 A 的子任务变成 B 的子任务。父任务带子任务下移还会被错误拒绝，选中位置也会指到别的任务。

## 相关约束

- 解析文件时修正非法层级：首个任务为 0，最多比上一个任务深一级。
- 上移与下移只做同级换位；跨层级交给 `h` / `l` 的层级调整。


## Timeline

- time: 2026-12-10T10:25:59
  kind: decision
  summary: "Created this page: 任务树移动以同级任务块为单位"
  source: "src/services/taskTree.ts 与 0aa5662"
  affects: [task-tree-movement]

- time: 2026-12-10T10:26:12
  kind: decision
  summary: "确定块级移动语义与不变量"
  source: "0aa5662 与 tests/taskTree.test.ts"
  affects: [task-tree-movement]
