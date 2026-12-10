---
title: "LUT-Lock: logic locking a pipelined processor"
summary: >-
  Most chip designers send their designs to outside foundries, which can overproduce, clone, or
  tamper with them. Logic locking makes a chip work only after a secret key is loaded once it is
  back from the fab. I applied LUT-Lock, which hides chosen logic gates inside blank,
  key-programmed look-up tables, to the control logic of a 2-way superscalar, 3-stage LC2K
  processor, and measured how well it holds up. With the correct key, the locked processor runs
  every test program cycle-for-cycle like the original, and formal checks prove it equivalent to
  the RTL. With no key or a wrong key, it fails them all. I also evaluated its resistance to
  oracle-guided SAT attacks, comparing it against random placement.
status: current
period: "2026"
order: 3
tags:
  - Hardware security
  - Logic locking
  - SystemVerilog
  - Yosys
  - Verilator
  - SAT attacks
links:
  - label: Code
    url: https://github.com/Mercury1565/lut-on-lc2k
---

## The threat

A foundry sees every gate of the chips it builds. An untrusted foundry can make extra copies,
reverse-engineer the design, or plant a hardware Trojan. Older locking schemes, such as XOR key
gates, fall to the oracle-guided SAT attack, often in seconds. Point-function locks add a
recognizable block that can simply be found and removed.

## LUT-Lock

LUT-Lock replaces a few real gates with blank look-up tables, and the table contents are the key.
There is no extra block to remove, because the LUTs *are* the logic. Its strength comes from where
the LUTs go: logic that feeds few outputs, signals that are heavily skewed toward 0 or 1, never two
LUTs side by side, and never on the critical path.

## What I built

- **The processor.** A synthesizable 2-way superscalar, 3-stage (IF → ID → COM) LC2K pipeline in
  SystemVerilog. All control logic is isolated in combinational blocks, which become the lock
  targets.
- **A locking tool.** Python tooling reads the Yosys netlist, applies the placement rules using
  per-cycle control traces from real programs, swaps gates for LUTs, and emits the key.
- **Key storage.** The key is split between a write-once on-chip OTP share and a board-level blob.
  Neither part is enough on its own.
- **Verification.** Every build (RTL, synthesized, gate-level, and locked) is checked cycle-exact
  against golden outputs. Yosys miter + SAT formally proves the locked netlist with the correct
  key equivalent to the RTL.
- **Security studies.** A SAT-attack grid on ISCAS-85 benchmarks and on the processor, a scaling
  study on ALUs and multipliers of growing width, area overhead, wrong-key behavior, and what an
  attacker holding only the locked netlist can do to insert a Trojan.
