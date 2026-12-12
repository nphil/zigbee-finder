import { describe, expect, test } from "bun:test";
import { bandOf, beepIntervalMs, hintFor, level, pushSample, trendOf } from "../src/lib/signal.ts";

describe("gauge level", () => {
  test("maps dBm onto 0..1 and clamps", () => {
    expect(level(-95)).toBe(0);
    expect(level(-120)).toBe(0);
    expect(level(-35)).toBe(1);
    expect(level(-10)).toBe(1);
    expect(level(-65)).toBeCloseTo(0.5, 5);
    expect(level(null)).toBe(0);
    expect(level(Number.NaN)).toBe(0);
  });

  test("bands go from cold to very close, and 'listening' when nothing is heard", () => {
    expect(bandOf(0.9, false)).toBe("none");
    expect(bandOf(0.1, true)).toBe("cold");
    expect(bandOf(0.3, true)).toBe("cool");
    expect(bandOf(0.5, true)).toBe("warm");
    expect(bandOf(0.7, true)).toBe("hot");
    expect(bandOf(0.9, true)).toBe("close");
  });
});

describe("trend", () => {
  test("needs at least three seconds of history", () => {
    const h = pushSample(pushSample([], 1000, -80), 2500, -60);
    expect(trendOf(h, 2500)).toBeNull();
    expect(trendOf([], 2500)).toBeNull();
  });

  test("rising readings are warmer, falling are colder, small moves are steady", () => {
    const up = [{ t: 0, v: -80 }, { t: 5000, v: -74 }, { t: 9000, v: -70 }];
    const down = [{ t: 0, v: -60 }, { t: 5000, v: -66 }, { t: 9000, v: -70 }];
    const flat = [{ t: 0, v: -60 }, { t: 5000, v: -61 }, { t: 9000, v: -60.5 }];
    expect(trendOf(up, 9000)).toBe("warmer");
    expect(trendOf(down, 9000)).toBe("colder");
    expect(trendOf(flat, 9000)).toBe("steady");
  });

  test("only the last ten seconds count", () => {
    const h = [{ t: 0, v: -90 }, { t: 20000, v: -60 }, { t: 24000, v: -60 }, { t: 28000, v: -61 }];
    expect(trendOf(h, 28000)).toBe("steady");
  });

  test("history keeps thirty seconds and ignores a reading that is not newer", () => {
    let h = pushSample([], 0, -70);
    h = pushSample(h, 20000, -65);
    h = pushSample(h, 40000, -60);
    expect(h.map((s) => s.t)).toEqual([20000, 40000]);
    expect(pushSample(h, 40000, -50).map((s) => s.v)).toEqual([-65, -50]);
  });
});

describe("beeps and hints", () => {
  test("beeps speed up as the signal rises", () => {
    expect(beepIntervalMs(0)).toBe(1100);
    expect(beepIntervalMs(1)).toBe(120);
    expect(beepIntervalMs(0.5)).toBeLessThan(beepIntervalMs(0.2));
    expect(beepIntervalMs(5)).toBe(120);
  });

  test("hints say what to do next", () => {
    const base = { heard: true, lvl: 0.5, trend: null, lastHeardSeconds: 2, sleepy: true } as const;
    expect(hintFor({ ...base, heard: false })).toContain("press its button");
    expect(hintFor({ ...base, heard: false, sleepy: false })).not.toContain("button");
    expect(hintFor({ ...base, trend: "warmer" })).toContain("warmer");
    expect(hintFor({ ...base, trend: "colder" })).toContain("colder");
    expect(hintFor({ ...base, lvl: 0.9, trend: "colder" })).toContain("Very close");
    expect(hintFor({ ...base, lastHeardSeconds: 95 })).toContain("95 seconds");
  });
});
