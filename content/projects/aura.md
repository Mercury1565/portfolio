---
title: Aura
summary: >-
  A terminal-based AI code reviewer that checks your staged changes before you commit. It
  ranks issues by an "Aura Loss" score and shows them side by side with your diff, in a fast
  TUI built with Go and Bubble Tea.
tech:
  - Go
  - Bubble Tea
  - LLMs
repo: https://github.com/Mercury1565/Aura
image: /uploads/projects/aura.jpg
imageAlt: Aura's terminal interface showing staged code changes next to AI review comments
year: "2026"
featured: true
order: 3
---

There's no greater *aura loss* than a reviewer commenting "this won't even compile" on your pull
request. Aura sits between your late-night coding session and your peers.

- **Aura scoring:** feedback is scored and sorted so high-impact issues come first.
- **Dual-engine review:** structured JSON output for precision, with a fallback parser for
  free-form model responses.
- **Side-by-side diffing:** your staged changes next to the AI's comments, right in the terminal.
- **Dry-run mode:** `aura --dry` prints a prioritized summary and exits, handy in scripts.
