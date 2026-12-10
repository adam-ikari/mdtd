---
id: build-test-toolchain
title: "构建、测试与包管理选择"
category: decision
status: active
tags: [build, testing, ci, package-manager]
created: "2026-12-10T10:25:59"
updated: "2026-12-10T10:26:12"
---

<!-- compiled_truth -->
## 结论

- 包管理只用 yarn 1.22（`yarn.lock` 加 `packageManager` 字段），不保留 npm 或 pnpm 的锁文件。
- 构建：esbuild 打包 `src/cli.tsx`，Babel 处理 TSX；TypeScript 只做 `tsc --noEmit`，因为 Babel 不检查类型。
- 测试：`node:test` 加 Node 原生 TypeScript 类型擦除，测试直接导入 `.ts` 源文件，零新增依赖；需要 Node 22.18 以上。
- 运行时 `engines` 为 Node >= 20.10（源码使用 JSON import attributes）。
- CI：push 与 PR 跑 typecheck、test、build；release 发布前同样跑检查。
- 生产构建不再启用 `mangleProps`。


## Timeline

- time: 2026-12-10T10:25:59
  kind: decision
  summary: "Created this page: 构建、测试与包管理选择"
  source: "package.json、tsconfig.json、.github/workflows 与 0aa5662"
  affects: [build-test-toolchain]

- time: 2026-12-10T10:26:12
  kind: decision
  summary: "确定 yarn、esbuild、tsc 与 node:test 的组合"
  source: "package.json、tsconfig.json、.github/workflows"
  affects: [build-test-toolchain]
