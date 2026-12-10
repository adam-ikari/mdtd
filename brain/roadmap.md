---
slug: roadmap
title: Roadmap
role: milestones
updated: "2026-12-10T10:33:58"
---

# Roadmap

## Milestones

当前版本 1.0.12。下面是方向与候选顺序，不是承诺；具体日期由实际排期决定。

```mermaid
gantt
  title 路线
  dateFormat YYYY-MM-DD
  section 已交付
  任务移动与写盘修复 :done, 2026-12-10, 1d
  撤销重做与失败回滚 :done, 2026-12-10, 1d
  section 候选
  输入框光标编辑 :candidate, 2026-12-11, 5d
  搜索与过滤 :candidate, after candidate, 5d
  单文件二进制发布 :candidate, after candidate, 5d
```

- 已交付：任务树移动与写盘修复、单元测试、类型检查、CI、包管理器统一、撤销/重做、写盘失败回滚、稳定渲染 key。
- 候选：输入框光标编辑、搜索过滤、TUI 快照测试、单文件二进制或 Homebrew 分发。
