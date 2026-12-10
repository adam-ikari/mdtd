---
slug: stack
title: Tech stack
role: tech-stack choices
updated: "2026-12-10T10:52:20"
---

# Tech stack

## Technology choices

| domain | candidates | decision | rationale |
|---|---|---|---|
| 运行时 | Node / Bun | Node >= 20.10 | 发布为 npm CLI，只用标准 API |
| 终端 UI | Ink / blessed / raw ANSI | Ink + React 19 | 组件化渲染，useInput 处理按键 |
| UI 组件 | 手写 Ink 组件 / @inkjs/ui | @inkjs/ui 2.x | TextInput、Spinner、StatusMessage、Badge、Alert 直接用现成组件；任务树和布局仍自定义 |
| 状态 | React state / Zustand / Redux | Zustand | 单一 store，动作集中，依赖小 |
| 存储 | Markdown / SQLite / JSON | Markdown + YAML front matter | 人可读，git 友好，可手改 |
| 构建 | esbuild + Babel / tsc / tsup | esbuild + Babel | 打包单文件，Babel 处理 TSX |
| 类型检查 | tsc --noEmit | tsc --noEmit | Babel 只剥类型，必须单独检查 |
| 测试 | node:test / vitest / jest | node:test + 类型擦除 | 零新增依赖 |
| 包管理 | npm / pnpm / yarn | yarn 1.22 | CI 与发布脚本统一使用 yarn |

## Decision mindmap

```mermaid
graph LR
  D[mdtd] --> UI[Ink + React]
  UI --> UIKIT[@inkjs/ui]
  D --> STATE[Zustand]
  D --> DATA[Markdown files]
  D --> BUILD[esbuild + Babel + tsc]
  D --> TEST[node:test]
  D --> PM[yarn]
```

## Open items

- 任务行的 React key 已改为内存 id；历史与回滚已实现。
- 写盘失败只提示并回滚内存，不做跨进程冲突检测。
- 任务层级仍由位置推导，移动必须整块进行。
