import type { HomeAssistant, Z2MDevice } from "../types.ts";

export const Z2M_DEVICES_TOPIC = "zigbee2mqtt/bridge/devices";

const TYPES = new Set(["Coordinator", "Router", "EndDevice", "GreenPower"]);

/** Zigbee2MQTT's `ieee_address` in one canonical form: `0x` and 16 lower-case hex digits. */
export function normIeee(value: string): string {
  const hex = value.trim().toLowerCase().replace(/^0x/, "").replace(/[^0-9a-f]/g, "");
  return `0x${hex.padStart(16, "0")}`;
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Read the retained `bridge/devices` message. Anything unreadable gives an empty list. */
export function parseDevices(payload: string): Z2MDevice[] {
  let raw: unknown;
  try {
    raw = JSON.parse(payload);
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  const out: Z2MDevice[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const d = item as Record<string, unknown>;
    const ieee = str(d.ieee_address);
    const nwk = Number(d.network_address);
    if (!ieee || !Number.isInteger(nwk) || nwk < 0 || nwk > 0xffff) continue;
    if (d.disabled === true) continue;
    const type = TYPES.has(str(d.type)) ? (str(d.type) as Z2MDevice["type"]) : "Unknown";
    const power = str(d.power_source);
    const def = (typeof d.definition === "object" && d.definition !== null ? d.definition : {}) as Record<string, unknown>;
    out.push({
      ieee: normIeee(ieee),
      nwk,
      name: str(d.friendly_name) || ieee,
      type,
      sleepy: type === "EndDevice" && !/^mains/i.test(power),
      vendor: str(def.vendor),
      model: str(def.model),
      description: str(def.description),
      area: "",
    });
  }
  return out;
}

/** The Home Assistant area of each Zigbee2MQTT device, by IEEE address. Uses the registries the
 * frontend already holds; older frontends without them are asked over the websocket. */
export async function loadAreas(hass: HomeAssistant): Promise<Map<string, string>> {
  const areas = new Map<string, string>();
  let devices = hass.devices ? Object.values(hass.devices) : null;
  let areaNames: Record<string, { name: string }> | undefined = hass.areas;
  if (!devices) {
    try {
      devices = await hass.callWS<NonNullable<typeof devices>>({ type: "config/device_registry/list" });
    } catch {
      return areas;
    }
  }
  if (!areaNames) {
    try {
      const list = await hass.callWS<Array<{ area_id: string; name: string }>>({ type: "config/area_registry/list" });
      areaNames = Object.fromEntries(list.map((a) => [a.area_id, a]));
    } catch {
      return areas;
    }
  }
  for (const device of devices) {
    if (!device.area_id) continue;
    const area = areaNames?.[device.area_id]?.name;
    if (!area) continue;
    for (const [domain, id] of device.identifiers ?? []) {
      if (domain === "mqtt" && id.startsWith("zigbee2mqtt_")) areas.set(normIeee(id.slice("zigbee2mqtt_".length)), area);
    }
  }
  return areas;
}

/** Subscribe to the retained device list; the callback gets every update. Resolves to the unsubscribe function. */
export function subscribeDevices(hass: HomeAssistant, callback: (devices: Z2MDevice[]) => void): Promise<() => void> {
  return hass.connection.subscribeMessage<{ payload: string }>(
    (message) => callback(parseDevices(message.payload)),
    { type: "mqtt/subscribe", topic: Z2M_DEVICES_TOPIC },
  );
}
