---
title: Evidence-based static branch prediction with graph neural networks
summary: >-
  For my undergraduate thesis, I built a static branch predictor that learns from a program's
  structure instead of running it. A modular pipeline converts LLVM IR into control-flow graphs
  with structured node and edge features, and a graph neural network predicts how each branch
  will go. It improved accuracy on the hard-to-predict branches where simple heuristics fail.
  The thesis was graded 99/100.
status: past
period: 2024 – 2025
order: 10
tags:
  - Graph neural networks
  - LLVM
  - Compilers
  - PyTorch
links:
  - label: Code
    url: https://github.com/poseidon2022/EBSBP-Using-GNNs
  - label: Thesis (PDF)
    url: https://drive.google.com/file/d/1wAoKt7BMr0K0oDh3kUHEzX1V_aGpBWdv/view?usp=sharing
---

## Summary

Static branch prediction guesses a branch's direction at compile time, which is useful for code
layout and for processors and compilers that have no runtime history to rely on. Classic approaches
use hand-written heuristics. This work treats the program as a graph instead.

- **Pipeline:** LLVM IR → control-flow graphs with structured node and edge features.
- **Model:** a graph neural network trained to predict branch outcomes from that structure.
- **Result:** better accuracy on hard-to-predict branches than the baselines.

Bachelor's thesis, Electrical and Computer Engineering, Addis Ababa University (graded 99/100).
