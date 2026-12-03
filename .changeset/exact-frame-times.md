---
"@semio/utils": patch
---

`closestFrame` now returns a frame's exact time, `frame × 1000 / framerate` computed with one rounding and snapped to whole nanoseconds, the resolution animations are saved at. It used to compute `frame × (1000 / framerate)`, which rounds twice and put about 40% of frames at 30 fps a hair off their time (frame 30 at 1000.0000000000001 ms). A key placed on a frame now holds exactly the frame's time, before and after a save, so it matches the playhead snapped to that frame exactly.
