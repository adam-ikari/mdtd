---
slug: background
title: Project background
role: project background
updated: "2026-12-10T10:25:25"
---

# Project background

## Why

mdtd 是一个极简的终端待办应用：用键盘快速增删改查任务，数据存成普通 Markdown，方便与 git、笔记系统共存。

## Goals

- 键盘优先，常见操作不需要离开主列表。
- 任务支持层级，父子关系在移动、完成、删除时保持一致。
- 文件是唯一事实来源，格式对人可读、对 git 友好。
- 中英文界面。

## Non-goals

- 不做云同步、账号或多端协作。
- 不引入数据库；todo 文件保持纯文本。
- 不做富文本或复杂项目管理（依赖、日历、提醒）。

## Target user

在终端里工作、希望待办与代码或笔记放在同一个仓库的人。
