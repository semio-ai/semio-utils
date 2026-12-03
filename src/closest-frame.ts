/**
 * Snaps a timestamp in milliseconds to the nearest frame boundary.
 *
 * The frame's time is `frame × 1000 / framerate`, computed with one rounding
 * rather than as `frame × (1000 / framerate)`, which rounds twice and puts
 * frame 30 at 30 fps at 1000.0000000000001 ms instead of 1000. It is then
 * snapped to whole nanoseconds, the resolution animations are saved at, so a
 * key placed on a frame and read back from a saved animation holds exactly
 * the frame's time.
 *
 * @param stampMs - The timestamp in milliseconds.
 * @param framerate - The framerate (frames per second).
 * @returns The timestamp snapped to the nearest frame boundary in milliseconds.
 */
function closestFrame(stampMs: number, framerate: number): number {
  if (framerate <= 0) return stampMs;
  const frameIdx = Math.round((stampMs * framerate) / 1000);
  return Math.round(((frameIdx * 1000) / framerate) * 1e6) / 1e6;
}

export { closestFrame };
