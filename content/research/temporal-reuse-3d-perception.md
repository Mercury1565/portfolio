---
title: Reusing work across frames in LiDAR 3D perception
summary: >-
  A self-driving car runs a 3D object detector on every LiDAR sweep, many times a second,
  even though consecutive sweeps often look almost the same. I'm building a pipeline that
  measures how much the scene has changed and decides, frame by frame, whether to copy the
  previous detections, reuse intermediate results, or run the detector fresh. The goal is to
  save compute without missing what matters. Alongside it, I'm studying how point-based
  detectors can reuse their sampling stage from one frame to the next, and how to tell
  whether a set of samples covers the scene well.
status: current
period: 2026 – present
order: 1
tags:
  - 3D object detection
  - LiDAR point clouds
  - Efficient inference
  - nuScenes
  - KITTI
links:
  - label: Similarity score
    url: https://github.com/Mercury1565/Point-Cloud-Similarity-Score
  - label: Threshold selection
    url: https://github.com/Mercury1565/mnemosyne_threshold_selector
  - label: Warm D-FPS (MMDetection3D)
    url: https://github.com/Mercury1565/warm_dfps_integration_with_mmdetection3d
  - label: FPS-Voronoi
    url: https://github.com/Mercury1565/fps_voronoi
---

## The idea

Perception is one of the most expensive things an autonomous vehicle does, and it is repeated
for every frame. Much of that work is redundant: when the car is stopped at a light, or the road
ahead is empty, the next LiDAR sweep carries little new information. If we can tell *safely* when
a frame is "close enough" to the last one, we can skip or shortcut work and spend the savings on
latency, power, or harder frames.

## How it works

**1. A scene-change score.** For each pair of consecutive frames, the pipeline computes cheap
signals such as the Chamfer distance between the two point clouds, the vehicle's own speed, and
how many objects are in view. A learned model turns them into a similarity score. Its training
target comes from what actually happened: how consistently tracked object identities persist
(F1) and how far their 3D boxes drift (3D mIoU). Both an offline model and an online,
self-adapting version are being explored.

**2. A three-way decision.** Two thresholds on the score pick one of three modes per frame:

| Score | Action |
|---|---|
| very similar | copy the previous frame's detections |
| somewhat similar | reuse intermediate results, recompute the rest |
| different | run the full detector |

Instead of picking thresholds by eye from a trade-off curve, they are set by rules written down in
advance, which treat a frame as a failure only when its accuracy loss rises above the metric's own
noise floor. They are then checked on held-out scenes.

**3. Reusing the sampling stage.** Point-based detectors such as 3DSSD begin by picking a small
set of representative points with farthest-point sampling (D-FPS). I integrated a *warm-started*
D-FPS into MMDetection3D. It carries over last frame's samples that are still valid and only fills
in the rest.

**4. Judging sample quality.** FPS-Voronoi measures how well a set of samples represents the
cloud. Each sample's Voronoi cell is inspected for coverage gaps, redundant samples that sit too
close together, and samples that represent almost nothing. The flags point the way to an
adaptive resampler.

*This is ongoing work. Results will be posted here as they are published.*
