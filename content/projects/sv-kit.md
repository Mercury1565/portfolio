---
title: svkit
summary: >-
  A plug-in debug and PPA (power, performance, area) workbench for SystemVerilog projects.
  Add one config file to an existing repo and get a local web dashboard plus a CLI for
  synthesis results, clock sweeps, waveforms, gate-level schematics with the critical path
  highlighted, and an X-tracer that walks an unknown value back to its root cause.
tech:
  - Python
  - SystemVerilog
  - Yosys
  - OpenSTA
  - Web dashboard
repo: https://github.com/Mercury1565/sv-kit
image: /uploads/projects/sv-kit.jpg
imageAlt: svkit's design view showing a gate-level schematic with the critical path highlighted in red
year: "2026"
featured: true
order: 1
---

svkit **wraps your existing build** (Makefile, scripts). It never edits your Makefile or TCL and
never writes build files into your repo. Every simulation and synthesis is recorded as a *run*, so
history and comparisons come for free.

- **Synthesis:** quality-of-results dashboards and an N-run compare table, for Design Compiler or Yosys + OpenSTA.
- **Experiments:** named synthesis variants (area effort, Vt mix, corner, …) run as a matrix.
- **Clock sweep:** the minimum clock period that meets timing, with a slack-vs-period chart.
- **Waveforms:** VCD/FST with struct and enum decoding. Failing tests open at their first divergence from golden.
- **CPI / TPI** per test program.
- **Diagrams:** module-level block diagrams and gate-level cones drawn as schematics, with the critical path highlighted.
- **X tracer:** `svkit xtrace` walks an X back to its root cause.
