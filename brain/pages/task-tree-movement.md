---
id: task-tree-movement
title: "任务树移动以同级任务块为单位"
category: decision
status: active
tags: [task-tree, ux, correctness]
created: "2026-12-10T10:25:59"
updated: "2026-12-10T15:12:20"
---

<!-- compiled_truth -->
## 结论

任务树没有 parent id，父子关系完全由列表顺序和 `level` 推导。移动必须在同级任务块之间进行：

- 上移：与前一个同级任务整块交换，跳过它的子树。
- 下移：与后一个同级任务整块交换，跳过它的子树。
- 选中位置跟随被移动块的起点。
- 第一个子任务上移是无操作，不允许把缩进任务放到文件首行。
- 块是原子单位，移动前后任何任务的 `level` 都不变。

## 新增任务

- 新任务继承当前选中任务的 `level`，插入到该任务块之后，成为它的同级任务；列表为空时 `level` 为 0。
- 插入后选中新任务，避免用户找不到它落在哪里。

## 树结构改动的检查

- 每次持久化改动后先调用 `normalizeLevels`：首个任务为 0，最多比上一个任务深一级，负数归零。
- 再调用 `recomputeCompleted` 自底向上重算完成状态。
- 规范化与重算只替换发生变化的任务对象；未变化的任务保持原引用，配合 `React.memo` 只重渲染受影响的行。

## 完成状态

- 有子任务的任务，`completed` 必须等于“所有直接子任务都完成”。
- 载入文件时也重算一次，手改过的 Markdown 不会带着不一致的父状态进内存。
- 因此移动、升降级、删除、新增之后，父任务状态都会自动跟上，不需要每个动作各自处理。

## 为什么

旧实现把任务移动到相邻下标，目标可能落在别的任务子树内部，`level` 不变但父子关系被静默改变。新增任务固定为 0 级并追加到末尾，会把子任务错误地挂到别的父节点下。父任务状态只在 toggle 时局部更新，载入或层级调整后会与树结构不一致。

## 相关约束

- 解析文件时也修正非法层级。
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

- time: 2026-12-10T15:05:57
  kind: decision
  summary: "新增任务继承当前层级，树改动后统一规范化"
  source: "src/services/taskTree.ts、src/store/taskStore.ts 与 tests/taskTree.test.ts"
  affects: [task-tree-movement]

- time: 2026-12-10T15:12:01
  kind: decision
  summary: "完成状态改为全局不变量：每次改动与载入都重算"
  source: "src/services/taskTree.ts、src/store/taskStore.ts 与 bun 集成检查"
  affects: [task-tree-movement]

- time: 2026-12-10T15:12:20
  kind: decision
  summary: "修正上一版 compiled_truth 中的乱码字符"
  source: "自我检查"
  affects: [task-tree-movement]
