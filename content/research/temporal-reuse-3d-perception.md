---
title: 'Mnemosyne: Exploiting Temporal Redundancy for Efficient LiDAR-Based 3D Object Detection'
summary: >-
  A self-driving car runs a 3D object detector on every LiDAR sweep, many times a second, even
  though consecutive sweeps often look almost the same. I'm building a pipeline that measures how
  much the scene has changed and decides, frame by frame, whether to copy the previous detections,
  reuse intermediate results, or run the detector fresh. The goal of this work is to save compute
  without missing what matters. 
status: current
period: 2026 – present
order: 1
tags:
  - 3D object detection
  - LiDAR point clouds
  - Efficient inference
  - nuScenes
  - KITTI
links: []
---

## The idea

Perception is one of the most expensive things an autonomous vehicle does, and it is repeated
for every frame. Much of that work is redundant: when the car is stopped at a light, or the road
ahead is empty, the next LiDAR sweep carries little new information. If we can tell *safely* when
a frame is "close enough" to the last one, we can skip or shortcut work and spend the savings on
latency, power, or harder frames.
