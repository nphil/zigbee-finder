/** Turning raw radio readings into something a person can walk by. */

/** Weakest and strongest readings the gauge shows. -95 dBm is the edge of hearing; -35 is arm's length. */
export const RSSI_FLOOR = -95;
export const RSSI_CEIL = -35;

export type Band = "none" | "cold" | "cool" | "warm" | "hot" | "close";

export const BAND_LABEL: Record<Band, string> = {
  none: "Listening",
  cold: "Cold",
  cool: "Cool",
  warm: "Warm",
  hot: "Hot",
  close: "Very close",
};

/** 0 (barely heard) to 1 (right next to it). */
export function level(dbm: number | null): number {
  if (dbm === null || !Number.isFinite(dbm)) return 0;
  return Math.min(1, Math.max(0, (dbm - RSSI_FLOOR) / (RSSI_CEIL - RSSI_FLOOR)));
}

export function bandOf(lvl: number, heard: boolean): Band {
  if (!heard) return "none";
  if (lvl < 0.25) return "cold";
  if (lvl < 0.45) return "cool";
  if (lvl < 0.65) return "warm";
  if (lvl < 0.85) return "hot";
  return "close";
}

export interface Sample {
  t: number; // ms
  v: number; // dBm
}

/** Add a reading and drop the ones older than `keepMs`. Returns a new list. */
export function pushSample(history: readonly Sample[], t: number, v: number, keepMs = 30_000): Sample[] {
  const out = history.filter((s) => t - s.t <= keepMs && s.t < t);
  out.push({ t, v });
  return out;
}

export type Trend = "warmer" | "colder" | "steady" | null;

/** Compare the newest reading with the oldest one inside the window. `null` until there is enough
 * history (at least 3 s of it) to say anything. */
export function trendOf(history: readonly Sample[], now: number, windowMs = 10_000, thresholdDb = 2): Trend {
  const recent = history.filter((s) => now - s.t <= windowMs);
  const first = recent[0];
  const last = recent[recent.length - 1];
  if (!first || !last || recent.length < 2 || last.t - first.t < 3000) return null;
  const delta = last.v - first.v;
  if (delta >= thresholdDb) return "warmer";
  if (delta <= -thresholdDb) return "colder";
  return "steady";
}

/** Milliseconds between beeps: slow when cold, fast when close. */
export function beepIntervalMs(lvl: number): number {
  const clamped = Math.min(1, Math.max(0, lvl));
  return Math.round(1100 - clamped * 980);
}

export interface HintInput {
  heard: boolean;
  lvl: number;
  trend: Trend;
  lastHeardSeconds: number | null;
  sleepy: boolean;
}

/** One plain sentence about what to do next. */
export function hintFor(i: HintInput): string {
  if (!i.heard) {
    return i.sleepy
      ? "Nothing heard yet. A battery device only speaks now and then: press its button, or give it a minute."
      : "Nothing heard yet. Give it a minute; walk a little and check again.";
  }
  if (i.lastHeardSeconds !== null && i.lastHeardSeconds > 30) {
    return i.sleepy
      ? `Quiet for ${Math.round(i.lastHeardSeconds)} seconds. Battery devices go silent between messages: keep walking, or press its button.`
      : `Quiet for ${Math.round(i.lastHeardSeconds)} seconds. The reading below is the last one heard.`;
  }
  if (i.lvl >= 0.85) return "Very close. Look within a couple of metres, behind and inside things.";
  if (i.trend === "warmer") return "Getting warmer. Keep going this way.";
  if (i.trend === "colder") return "Getting colder. Turn around or try another direction.";
  if (i.trend === "steady") return "Holding steady. Take a few steps in a new direction.";
  return "Walk slowly. The needle moves a few seconds after you do.";
}
