import { describe, expect, it } from "vitest";
import { closestFrame } from "../closest-frame";

const FRAMERATES = [24, 25, 30, 50, 60, 120, 29.97, 23.976];

/** A saved animation stores a time in whole nanoseconds and reads it back as ms. */
const saveRoundTrip = (ms: number) => Math.round(ms * 1e6) / 1e6;

describe("closestFrame", () => {
  it("puts a frame whose time is a whole number of ms exactly there", () => {
    expect(closestFrame(1000.4, 30)).toBe(1000);
    expect(closestFrame(3001, 30)).toBe(3000);
    for (const fps of [24, 25, 30, 50, 60, 120]) {
      for (let frame = 0; frame <= 100 * fps; frame += fps) {
        expect(closestFrame((frame * 1000) / fps + 0.2, fps)).toBe((frame * 1000) / fps);
      }
    }
  });

  it("gives every frame the time a saved animation reads back for it", () => {
    for (const fps of FRAMERATES) {
      for (let frame = 0; frame <= 3000; frame += 1) {
        const time = closestFrame(frame * (1000 / fps), fps);
        expect(saveRoundTrip(time)).toBe(time);
      }
    }
  });

  it("is a fixed point: a frame's time snaps to itself", () => {
    for (const fps of FRAMERATES) {
      for (let frame = 0; frame <= 3000; frame += 7) {
        const time = closestFrame(frame * (1000 / fps), fps);
        expect(closestFrame(time, fps)).toBe(time);
      }
    }
  });

  it("picks the nearest frame, within a nanosecond of its true time", () => {
    for (const fps of FRAMERATES) {
      const duration = 1000 / fps;
      for (let stamp = -500; stamp <= 20000; stamp += 3.7) {
        const frame = Math.round(stamp / duration);
        expect(Math.abs(closestFrame(stamp, fps) - (frame * 1000) / fps)).toBeLessThanOrEqual(5e-7);
      }
    }
  });

  it("returns the stamp unchanged for a framerate that is not positive", () => {
    expect(closestFrame(12.345, 0)).toBe(12.345);
    expect(closestFrame(12.345, -30)).toBe(12.345);
  });
});
