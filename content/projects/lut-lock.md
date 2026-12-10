---
title: LUT-Lock on LC2K
summary: >-
  Logic locking for a 2-way superscalar LC2K processor: chosen gates are hidden inside blank,
  key-programmed look-up tables, so the chip only works once its secret key is loaded. Includes
  a Python locking tool, split on-chip/off-chip key storage, formal equivalence proofs, and a
  SAT-attack evaluation.
tech:
  - SystemVerilog
  - Python
  - Yosys
  - Verilator
  - SAT solvers
repo: https://github.com/Mercury1565/lut-on-lc2k
year: "2026"
featured: true
order: 2
---

A hardware-security project protecting a processor against untrusted foundries, which could
otherwise overproduce, clone, or plant Trojans in a chip. The research side of the project is
described on its [research page](../../research/lut-lock-processor/).

## What's in the repo

- **The processor:** a synthesizable 2-way superscalar, 3-stage (IF → ID → COM) LC2K pipeline in
  SystemVerilog, with all control logic isolated in combinational blocks.
- **The locking tool:** reads the Yosys netlist, chooses where to put LUTs using per-cycle control
  traces from real programs, swaps gates for LUTs, and emits the key.
- **Key storage:** the key is split between a write-once on-chip OTP share and a board-level blob.
  The key register resets to zero, never to the key.
- **Verification:** every build (RTL, synthesized, gate-level, locked) is checked cycle-exact
  against golden outputs on 36 programs. With the correct key the locked CPU passes all 36, and
  with no key or a wrong key it fails all 36. Yosys formally proves the locked netlist with the
  correct key equivalent to the RTL.
- **Attacks and costs:** an oracle-guided SAT-attack grid, a scaling study, area overhead,
  wrong-key behavior, and a Trojan-insertion study.

## A key result

<img src="../../uploads/projects/lut-lock-scaling.png" width="1600" height="674" loading="lazy" alt="Median SAT-attack time for LUT-Lock placement versus random placement on the LC2K processor, ALUs and multipliers" />

With 5% of gates turned into LUTs, LUT-Lock's placement held out past the one-hour attack limit on
the processor's larger blocks and on a 16-bit multiplier. Random placement of the same number of
LUTs was broken in under two minutes. On small or regular logic such as ALUs, placement made
little difference.
