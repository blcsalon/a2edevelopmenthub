import { expect, it } from "vitest";
import { PlaybackClock } from "../src/scene/playback";
import { makeSampled, sampleObject } from "../src/anim";
import { PACK1 } from "../src/scene/packs";

it.each([5, 10, 15, 30, 60])("tracks real time and camera/object keys at %i FPS", fps => {
  const clock = new PlaybackClock();
  clock.reset(0, 300);
  const { objects } = PACK1[0].build();
  const tracks = [true, false].map(camera => objects.find(o => (o.model === "cinecam") === camera && o.keys.length > 1)!);
  for (let i = 1; i <= fps * 6; i++) {
    const { time } = clock.sample(300 + 1000 * i / fps, 16, false);
    expect(time).toBeCloseTo(i / fps, 9);
    for (const o of tracks) {
      const a = sampleObject(o, time, makeSampled());
      const b = sampleObject(o, i / fps, makeSampled());
      expect(a.position.distanceTo(b.position)).toBeLessThan(1e-8);
      expect(Math.abs(a.quaternion.dot(b.quaternion))).toBeCloseTo(1, 7);
    }
  }
});

it("excludes suspended time and rebases seeks, loops and rate changes", () => {
  const c = new PlaybackClock();
  c.reset(0, 0);
  const paused = c.sample(500, 10, false).time;
  c.reset(paused, 10500);
  expect(c.sample(11000, 10, false).time).toBe(1);
  c.reset(9, 11000);
  expect(c.sample(12000, 10, false)).toEqual({ time: 10, playing: false });
  expect(c.sample(33000, 10, true)).toEqual({ time: 1, playing: true });
  expect(c.sample(12000, 10, true, 2).time).toBe(1);
});
