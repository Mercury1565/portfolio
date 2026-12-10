---
title: DBTui
summary: >-
  A lightweight, keyboard-driven terminal UI for exploring PostgreSQL databases: browse schemas,
  tables, and columns, preview rows, and run ad-hoc SQL without leaving the terminal.
  Read-only by default.
tech:
  - Go
  - PostgreSQL
  - TUI
repo: https://github.com/Mercury1565/DBTui
year: "2025"
featured: true
order: 4
---

- **Schema navigation** through a tree of schemas, tables, and columns.
- **Data preview** of the first N rows of any table.
- **Ad-hoc queries** in a dedicated panel (`F5` to run).
- **Keyboard-first:** `Tab` cycles panels, `r` refreshes, `q` quits.
- **Safe by default:** writes happen only when you explicitly type and run them.

Install with `go install github.com/Mercury1565/DBTui@latest`.
