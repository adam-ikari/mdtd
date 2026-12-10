---
id: task-persistence
title: "Markdown 任务的写盘规则"
category: decision
status: active
tags: [storage, markdown, io]
created: "2026-12-10T10:25:59"
updated: "2026-12-10T10:26:12"
---

<!-- compiled_truth -->
## 结论

任务存成 Markdown 复选框，文件头是 YAML front matter。写盘规则：

- 保留 front matter 的未知字段，刷新 `modified`，缺 `created` 时补上。
- 只替换任务区：第一个任务行之前、最后一个任务行之后的内容原样保留。
- 夹在任务之间的非任务行不保留，因为任务重排后它们的位置无法定义。
- 使用临时文件加 rename 原子替换，并保留原文件权限。
- store 内的写操作串行排队，失败时显示红色错误消息，不假装保存成功。
- 兼容 CRLF、`[X]`、tab 缩进和空复选框。

## 为什么

旧实现整文件重写，会丢掉标题、备注等非任务内容；写盘未 await，磁盘错误时界面仍显示成功；并发写可能用旧快照覆盖新状态。

## 已知限制

- 任务之间夹的笔记会丢。
- 写盘失败只提示，不回滚内存状态。


## Timeline

- time: 2026-12-10T10:25:59
  kind: decision
  summary: "Created this page: Markdown 任务的写盘规则"
  source: "src/services/fileManager.ts 与 0aa5662"
  affects: [task-persistence]

- time: 2026-12-10T10:26:12
  kind: decision
  summary: "确定 Markdown 写盘与保留规则"
  source: "0aa5662 与 tests/fileManager.test.ts"
  affects: [task-persistence]
