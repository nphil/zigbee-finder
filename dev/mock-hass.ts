/** Fake `hass` for the dev harness: a finder that answers the track/stop actions, and a Zigbee2MQTT
 * device list. Every change builds a NEW hass object, as Home Assistant does. */
import type { HassEntityState, HomeAssistant } from "../src/types.ts";

export const PREFIX = "zigbee_finder";

const NAMES: Array<[string, string, string, "EndDevice" | "Router", string, string]> = [
  ["Front Yard Climate Sensor", "Front yard", "Tuya", "EndDevice", "TS0201", "Temperature & humidity sensor"],
  ["Garage Door Contact", "Garage", "Aqara", "EndDevice", "MCCGQ11LM", "Door & window sensor"],
  ["Attic Motion Sensor", "Attic", "Aqara", "EndDevice", "RTCGQ11LM", "Motion sensor"],
  ["Basement Water Leak", "Basement", "Aqara", "EndDevice", "SJCGQ11LM", "Water leak sensor"],
  ["Shed Climate Sensor", "", "Tuya", "EndDevice", "TS0201", "Temperature & humidity sensor"],
  ["Kitchen Window Contact", "Kitchen", "Aqara", "EndDevice", "MCCGQ11LM", "Door & window sensor"],
  ["Hall Lamp", "Hallway", "IKEA", "Router", "LED1623G12", "TRADFRI bulb E27"],
  ["Landing Light", "Upstairs", "IKEA", "Router", "LED1649C5", "TRADFRI bulb E14"],
  ["Office Plug", "Office", "Innr", "Router", "SP 120", "Smart plug"],
  ["Living Room Repeater", "Living room", "IKEA", "Router", "E1746", "TRADFRI signal repeater"],
];

/** About 65 devices, like a real house. */
export function z2mDevices(): unknown[] {
  const list: unknown[] = [{ ieee_address: "0x00124b0029aabb01", network_address: 0, friendly_name: "Coordinator", type: "Coordinator", disabled: false }];
  const rooms = ["Bedroom", "Bathroom", "Porch", "Study", "Nursery", "Cellar", "Balcony"];
  for (let i = 0; i < 64; i++) {
    const base = NAMES[i % NAMES.length]!;
    const first = i < NAMES.length;
    const name = first ? base[0] : `${rooms[i % rooms.length]} ${base[0].split(" ").slice(-2).join(" ").toLowerCase()} ${Math.floor(i / NAMES.length) + 1}`;
    list.push({
      ieee_address: first && i === 0 ? "0xa4c138805a75ffff" : `0x00158d00${(0x010000 + i * 37).toString(16).padStart(8, "0")}`,
      network_address: first && i === 0 ? 0xfbb8 : 0x1000 + i * 91,
      friendly_name: name,
      type: base[3],
      power_source: base[3] === "EndDevice" ? "Battery" : "Mains (single phase)",
      definition: { vendor: base[2], model: base[4], description: base[5] },
      disabled: false,
    });
  }
  return list;
}

function st(state: string): HassEntityState {
  const now = new Date().toISOString();
  return { state, attributes: {}, last_updated: now, last_changed: now };
}

export type Scenario = "picker" | "hearing" | "listening" | "quiet" | "offline" | "missing" | "close" | "error";

export interface Mock {
  hass: () => HomeAssistant;
  onChange: (cb: (h: HomeAssistant) => void) => void;
  calls: Array<{ domain: string; service: string; data: unknown }>;
}

export function createMock(scenario: Scenario): Mock {
  const calls: Mock["calls"] = [];
  let listener: ((h: HomeAssistant) => void) | undefined;
  const target0 = "0xFBB8,0xa4c138805a75ffff";
  let target = scenario === "picker" || scenario === "missing" || scenario === "offline" ? "none" : target0;
  let startedAt = Date.now() - (scenario === "hearing" || scenario === "close" || scenario === "quiet" ? 40_000 : 0);
  let smoothed = scenario === "close" ? -42 : -74;
  let raw = smoothed;
  let lastHeard = 0;
  let perMinute = 11.4;
  let heardOnce = scenario !== "listening";

  const tick = (): void => {
    if (target === "none") return;
    const t = (Date.now() - startedAt) / 1000;
    if (scenario === "listening" && t < 5) return;
    heardOnce = true;
    if (scenario === "quiet") {
      lastHeard = 48;
      return;
    }
    const drift = scenario === "close" ? 0 : Math.min(t / 1.2, 28);
    const base = scenario === "close" ? -42 : -78 + drift;
    raw = Math.round(base + (Math.random() - 0.5) * 6);
    smoothed = smoothed + 0.3 * (raw - smoothed);
    lastHeard = Math.random() * 3;
    perMinute = 9 + Math.random() * 4;
  };

  const build = (): HomeAssistant => {
    const online = scenario !== "offline";
    const tracking = target !== "none";
    const status = !online ? "unavailable" : !tracking ? "idle" : heardOnce ? "hearing" : "listening";
    const states: Record<string, HassEntityState> = {};
    if (scenario !== "missing") {
      states[`sensor.${PREFIX}_target_rssi`] = st(tracking && heardOnce ? String(raw) : "unknown");
      states[`sensor.${PREFIX}_smoothed_rssi`] = st(tracking && heardOnce ? smoothed.toFixed(1) : "unknown");
      states[`sensor.${PREFIX}_last_heard`] = st(tracking && heardOnce ? lastHeard.toFixed(0) : "unknown");
      states[`sensor.${PREFIX}_frames_per_minute`] = st(tracking ? perMinute.toFixed(1) : "unknown");
      states[`sensor.${PREFIX}_status`] = st(status);
      states[`sensor.${PREFIX}_near_you`] = st("0xFBB8:-55,0x105B:-48,0x10B6:-63,0x0000:-71,0x1b3d:-79,0xa4c138805a75aaaa:-84,0x7777:-88");
      states[`sensor.${PREFIX}_target`] = st(online ? target : "unavailable");
    }
    const services = { esphome: { [`${PREFIX}_track`]: {}, [`${PREFIX}_stop`]: {} } };
    return {
      states,
      services,
      areas: { yard: { area_id: "yard", name: "Front yard" }, garage: { area_id: "garage", name: "Garage" }, attic: { area_id: "attic", name: "Attic" }, kitchen: { area_id: "kitchen", name: "Kitchen" } },
      devices: {
        a: { id: "a", area_id: "yard", identifiers: [["mqtt", "zigbee2mqtt_0xa4c138805a75ffff"]] },
      },
      connection: {
        async subscribeMessage<T>(cb: (m: T) => void): Promise<() => void> {
          if (scenario === "error") throw new Error("Unauthorized");
          setTimeout(() => cb({ payload: JSON.stringify(z2mDevices()) } as T), 120);
          return () => undefined;
        },
      },
      async callService(domain: string, service: string, data?: Record<string, unknown>): Promise<unknown> {
        calls.push({ domain, service, data });
        if (service.endsWith("_track")) {
          const short = String(data?.short_address ?? "");
          const ieee = String(data?.ieee_address ?? "");
          target = [short, ieee].filter(Boolean).join(",");
          startedAt = Date.now();
          heardOnce = false;
          smoothed = -80;
        } else if (service.endsWith("_stop")) {
          target = "none";
        }
        emit();
        return undefined;
      },
      async callWS<T>(): Promise<T> {
        throw new Error("not implemented in the harness");
      },
    } as unknown as HomeAssistant;
  };

  const emit = (): void => listener?.(build());
  setInterval(() => {
    tick();
    emit();
  }, 1000);

  return {
    hass: build,
    onChange: (cb) => {
      listener = cb;
    },
    calls,
  };
}
