import { describe, expect, test } from "bun:test";
import { discoverFinder, snapshot } from "../src/lib/finder.ts";
import type { HassEntityState, HomeAssistant } from "../src/types.ts";

const st = (state: string, last_updated = "2026-12-12T10:00:00+00:00"): HassEntityState => ({ state, attributes: {}, last_updated, last_changed: last_updated });

function hassWith(prefix: string, extra: Record<string, HassEntityState> = {}, services: string[] = [`${prefix}_track`, `${prefix}_stop`]): HomeAssistant {
  const states: Record<string, HassEntityState> = {
    [`sensor.${prefix}_target_rssi`]: st("-60"),
    [`sensor.${prefix}_smoothed_rssi`]: st("-61.4"),
    [`sensor.${prefix}_last_heard`]: st("3"),
    [`sensor.${prefix}_frames_per_minute`]: st("12.5"),
    [`sensor.${prefix}_status`]: st("hearing"),
    [`sensor.${prefix}_near_you`]: st("0xFBB8:-52"),
    [`sensor.${prefix}_target`]: st("0xFBB8,0xa4c138805a75ffff"),
    ...extra,
  };
  return { states, services: { esphome: Object.fromEntries(services.map((s) => [s, {}])) } } as unknown as HomeAssistant;
}

describe("finder discovery", () => {
  test("finds the finder by its entities and its two actions", () => {
    const refs = discoverFinder(hassWith("zigbee_finder"));
    expect(refs?.prefix).toBe("zigbee_finder");
    expect(refs?.trackService).toBe("zigbee_finder_track");
    expect(refs?.stopService).toBe("zigbee_finder_stop");
    expect(refs?.nearby).toBe("sensor.zigbee_finder_near_you");
  });

  test("returns null when no finder is installed", () => {
    expect(discoverFinder({ states: { "sensor.other": st("1") }, services: {} } as unknown as HomeAssistant)).toBeNull();
  });

  test("a configured prefix selects one finder, with or without the sensor. part", () => {
    const hass = hassWith("zigbee_finder", { ...hassWith("hall_finder").states });
    expect(discoverFinder(hass, "hall_finder")?.prefix).toBe("hall_finder");
    expect(discoverFinder(hass, "sensor.hall_finder_target_rssi")?.prefix).toBe("hall_finder");
    expect(discoverFinder(hass, "nope")).toBeNull();
  });

  test("when the ESPHome node has a different name, the only track/stop pair is used", () => {
    const refs = discoverFinder(hassWith("zigbee_finder", {}, ["handheld_track", "handheld_stop", "other_stop"]));
    expect(refs?.trackService).toBe("handheld_track");
    expect(refs?.stopService).toBe("handheld_stop");
  });

  test("no actions listed means no action names", () => {
    const refs = discoverFinder(hassWith("zigbee_finder", {}, []));
    expect(refs?.trackService).toBeNull();
  });
});

describe("finder snapshot", () => {
  test("reads numbers and text, and treats unknown/unavailable as missing", () => {
    const hass = hassWith("zigbee_finder", { "sensor.zigbee_finder_last_heard": st("unknown"), "sensor.zigbee_finder_target_rssi": st("unavailable") });
    const snap = snapshot(hass, discoverFinder(hass)!);
    expect(snap).toMatchObject({ online: true, status: "hearing", smoothed: -61.4, raw: null, lastHeard: null, perMinute: 12.5, nearby: "0xFBB8:-52" });
    expect(snap.target).toBe("0xFBB8,0xa4c138805a75ffff");
  });

  test("an unavailable status means the finder is offline", () => {
    const hass = hassWith("zigbee_finder", { "sensor.zigbee_finder_status": st("unavailable") });
    const snap = snapshot(hass, discoverFinder(hass)!);
    expect(snap.online).toBe(false);
    expect(snap.status).toBe("");
  });

  test("an empty target reads as none", () => {
    const hass = hassWith("zigbee_finder", { "sensor.zigbee_finder_target": st("") });
    expect(snapshot(hass, discoverFinder(hass)!).target).toBe("none");
  });
});
