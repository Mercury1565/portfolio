---
title: Exact nearest-neighbor point-cloud distance on the Jetson Thor PVA
summary: >-
  To compare two LiDAR frames, you find, for every point in the new frame, its nearest
  neighbor in the previous one. That search is expensive, and on a vehicle it shouldn't
  compete with the detector for the GPU. I'm implementing an exact 1-nearest-neighbor
  point-cloud distance on the Programmable Vision Accelerator (PVA) of NVIDIA's Jetson Thor.
  Reference points are grouped into buckets with bounding boxes so whole buckets can be
  ruled out at once, and queries are processed together in small teams. A step-by-step Python
  model and an independent brute-force reference check every result.
status: current
period: 2026 – present
order: 2
tags:
  - Edge accelerators
  - NVIDIA Jetson Thor
  - Nearest-neighbor search
  - C++
  - Point clouds
links:
  - label: Code
    url: https://github.com/Mercury1565/1nn-on-pva
---

## Why it matters

The scene-change score in my [temporal reuse work](../temporal-reuse-3d-perception/) depends on a
point-cloud distance between consecutive frames. That only pays off if computing the score is much
cheaper than the work it lets us skip. Moving it onto the PVA, a vision accelerator that sits beside
the GPU on Jetson-class platforms, keeps the GPU free for the detector.

## Approach

- **Exact, not approximate.** For every query point of frame *t*, the operator finds the true
  nearest point of frame *t−1*, and the cloud distance is the square root of the summed squared
  distances.
- **Bucketing.** On the CPU, the reference cloud is split into buckets of 512 points, each with a
  bounding box. A whole bucket is skipped when its box is provably farther than the best match
  found so far.
- **Teams of queries.** Queries are processed in teams of 16, so data loaded into the accelerator's
  vector memory is reused across many queries.
- **Quantization.** Coordinates are quantized to 16-bit integers to fit the PVA's vector units.
- **Bucketing strategy.** Morton-order and median-split bucketing are compared on real KITTI frames.

## Verification

A Python model of the method acts as the answer key, and test vectors with exact expected
answers are generated from KITTI. The operator passes a suite of correctness tests against an
independent brute-force CPU reference.
