import type { HassEntityState, HomeAssistant } from "../types.ts";

/** Entities and actions of one Zigbee Finder device, as Home Assistant names them. */
export interface FinderRefs {
  prefix: string;
  rssi: string;
  smoothed: string;
  lastHeard: string;
  perMinute: string;
  status: string;
  nearby: string;
  target: string;
  /** The `esphome.<node>_track` / `_stop` actions; null when Home Assistant does not list them. */
  trackService: string | null;
  stopService: string | null;
}

const SUFFIX = "_target_rssi";

/** Find the finder. `prefix` (e.g. `zigbee_finder`) picks one when there are several. */
export function discoverFinder(hass: HomeAssistant, prefix?: string): FinderRefs | null {
  const wanted = prefix?.trim().replace(/^sensor\./, "").replace(/_target_rssi$/, "");
  let found: string | null = null;
  if (wanted) {
    found = hass.states[`sensor.${wanted}${SUFFIX}`] ? wanted : null;
  } else {
    for (const id of Object.keys(hass.states)) {
      if (!id.startsWith("sensor.") || !id.endsWith(SUFFIX)) continue;
      const p = id.slice("sensor.".length, id.length - SUFFIX.length);
      if (hass.states[`sensor.${p}_smoothed_rssi`] && hass.states[`sensor.${p}_near_you`]) {
        found = p;
        break;
      }
    }
  }
  if (!found) return null;
  const esphome = Object.keys(hass.services.esphome ?? {});
  const service = (verb: string): string | null => {
    if (esphome.includes(`${found}_${verb}`)) return `${found}_${verb}`;
    // The ESPHome node name can differ from the entity prefix; accept the only pair that exists.
    const all = esphome.filter((s) => s.endsWith(`_${verb}`));
    const mates = all.filter((s) => esphome.includes(`${s.slice(0, -verb.length)}${verb === "track" ? "stop" : "track"}`));
    return mates.length === 1 ? (mates[0] ?? null) : null;
  };
  return {
    prefix: found,
    rssi: `sensor.${found}_target_rssi`,
    smoothed: `sensor.${found}_smoothed_rssi`,
    lastHeard: `sensor.${found}_last_heard`,
    perMinute: `sensor.${found}_frames_per_minute`,
    status: `sensor.${found}_status`,
    nearby: `sensor.${found}_near_you`,
    target: `sensor.${found}_target`,
    trackService: service("track"),
    stopService: service("stop"),
  };
}

/** A number from a sensor, or null for unknown / unavailable / not a number. */
export function numberState(s: HassEntityState | undefined): number | null {
  if (!s || s.state === "unknown" || s.state === "unavailable" || s.state === "") return null;
  const n = Number(s.state);
  return Number.isFinite(n) ? n : null;
}

/** Text from a text sensor, or "" for unknown / unavailable. */
export function textState(s: HassEntityState | undefined): string {
  if (!s || s.state === "unknown" || s.state === "unavailable") return "";
  return s.state;
}

/** What the card needs from the finder at one moment. */
export interface FinderSnapshot {
  online: boolean;
  status: "idle" | "listening" | "hearing" | "radio error" | "";
  target: string; // raw text, "none" when idle
  smoothed: number | null;
  raw: number | null;
  lastHeard: number | null;
  perMinute: number | null;
  nearby: string;
  /** When the smoothed reading was last refreshed (ms since epoch), for the trend. */
  smoothedAt: number;
}

export function snapshot(hass: HomeAssistant, refs: FinderRefs): FinderSnapshot {
  const status = hass.states[refs.status];
  const smoothed = hass.states[refs.smoothed];
  const raw = status?.state ?? "";
  const known = raw === "idle" || raw === "listening" || raw === "hearing" || raw === "radio error";
  return {
    online: !!status && status.state !== "unavailable",
    status: known ? (raw as FinderSnapshot["status"]) : "",
    target: textState(hass.states[refs.target]) || "none",
    smoothed: numberState(smoothed),
    raw: numberState(hass.states[refs.rssi]),
    lastHeard: numberState(hass.states[refs.lastHeard]),
    perMinute: numberState(hass.states[refs.perMinute]),
    nearby: textState(hass.states[refs.nearby]),
    smoothedAt: smoothed ? Date.parse(smoothed.last_updated) || 0 : 0,
  };
}
