---
slug: roadmap
title: Roadmap
role: milestones
updated: "2026-12-10T10:25:50"
---

# Roadmap

## Milestones

当前版本 1.0.12。已完成的内容以 git log 为准，这里只记方向。

```mermaid
gantt
  title 候选路线（未排期）
  dateFormat YYYY-MM-DD
  section 稳定性
  渲染 key 与更多树操作测试 :candidate, 2026-12-11, 7d
  写盘失败的回滚策略 :candidate, after candidate, 7d
  section 体验
  输入框光标移动 :candidate, 2026-12-11, 5d
  撤销操作 :candidate, after candidate, 5d
```

- 已交付：任务树移动与写盘修复、单元测试、类型检查、CI、包管理器统一。
- 候选：稳定渲染 key、写盘失败回滚、撤销、光标编辑。
