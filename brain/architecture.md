---
slug: architecture
title: System architecture
role: system architecture
updated: "2026-12-10T10:25:25"
---

# System architecture

## Overview

单进程终端应用，按职责分层：

- 入口与终端生命周期：`src/cli.tsx`（meow 解析参数、Ink render、备用屏幕）。
- 界面与输入：`src/App.tsx`、`src/components/InputBox.tsx`（useInput 分发按键、渲染列表与输入框）。
- 状态与动作：`src/store/taskStore.ts`（zustand，所有修改任务的动作、写盘排队）。
- 领域逻辑：`src/services/taskTree.ts`（按 level 推导父子关系的纯函数）、`src/services/fileManager.ts`（Markdown 解析、格式化、读写）、`src/services/i18n.ts` 与 `src/locales/*.json`。

## Module graph

```mermaid
graph TD
  CLI[cli.tsx] --> APP[App.tsx]
  APP --> STORE[taskStore.ts]
  APP --> INPUT[InputBox.tsx]
  APP --> I18N[i18n.ts]
  STORE --> TREE[taskTree.ts]
  STORE --> FILE[fileManager.ts]
  STORE --> I18N
  I18N --> LOCALES[locales/en.json, zh.json]
```

## Constraints

- 任务层级只由列表位置和 `level` 推导，没有显式 parent id；任何移动都必须整块搬移。
- 写盘是异步的，必须串行并反馈失败；使用临时文件加 rename。
- 构建由 esbuild 加 Babel 完成，TypeScript 只做类型检查（`tsc --noEmit`）。
- 发布产物已打包，运行时只需 Node；开发测试需要 Node 22.18 以上的类型擦除。
