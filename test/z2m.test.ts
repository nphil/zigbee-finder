import { describe, expect, test } from "bun:test";
import { filterDevices, sortDevices } from "../src/lib/devices.ts";
import { loadAreas, normIeee, parseDevices } from "../src/lib/z2m.ts";
import type { HomeAssistant } from "../src/types.ts";

const PAYLOAD = JSON.stringify([
  { ieee_address: "0x00124b0000000001", network_address: 0, friendly_name: "Coordinator", type: "Coordinator", disabled: false },
  {
    ieee_address: "0xA4C138805A75FFFF",
    network_address: 64440,
    friendly_name: "Front Yard Climate Sensor",
    type: "EndDevice",
    power_source: "Battery",
    definition: { vendor: "Tuya", model: "TS0201", description: "Temperature & humidity sensor" },
  },
  { ieee_address: "0x00158d0001aabbcc", network_address: 4660, friendly_name: "Hall lamp", type: "Router", power_source: "Mains (single phase)", definition: { vendor: "IKEA", model: "LED1623G12" } },
  { ieee_address: "0x00158d0001aabbdd", network_address: 4661, friendly_name: "Attic sensor", type: "EndDevice", power_source: "Battery", definition: { vendor: "Aqara", model: "WSDCGQ11LM" } },
  { ieee_address: "0x00158d0001aabbee", network_address: 4662, friendly_name: "Disabled thing", type: "Router", disabled: true },
  { ieee_address: "", network_address: 1, friendly_name: "no address" },
  { ieee_address: "0x00158d0001aabb00", network_address: 70000, friendly_name: "bad nwk" },
]);

describe("Zigbee2MQTT device list", () => {
  test("keeps usable devices and reads their traits", () => {
    const devices = parseDevices(PAYLOAD);
    expect(devices.map((d) => d.name)).toEqual(["Coordinator", "Front Yard Climate Sensor", "Hall lamp", "Attic sensor"]);
    const sensor = devices[1]!;
    expect(sensor.ieee).toBe("0xa4c138805a75ffff");
    expect(sensor.nwk).toBe(0xfbb8);
    expect(sensor.sleepy).toBe(true);
    expect(sensor.model).toBe("TS0201");
    expect(devices[2]!.sleepy).toBe(false);
  });

  test("garbage gives an empty list", () => {
    expect(parseDevices("not json")).toEqual([]);
    expect(parseDevices("{}")).toEqual([]);
    expect(parseDevices("")).toEqual([]);
  });

  test("IEEE addresses are normalised", () => {
    expect(normIeee("0xA4C138805A75FFFF")).toBe("0xa4c138805a75ffff");
    expect(normIeee("a4:c1:38:80:5a:75:ff:ff")).toBe("0xa4c138805a75ffff");
    expect(normIeee("0x1")).toBe("0x0000000000000001");
  });

  test("battery devices come first, then A to Z, and the coordinator is not offered", () => {
    const names = sortDevices(parseDevices(PAYLOAD)).map((d) => d.name);
    expect(names).toEqual(["Attic sensor", "Front Yard Climate Sensor", "Hall lamp"]);
  });

  test("search needs every word, across name, room, model and address", () => {
    const devices = parseDevices(PAYLOAD).map((d) => (d.name === "Hall lamp" ? { ...d, area: "Hallway" } : d));
    expect(filterDevices(devices, "front yard").map((d) => d.name)).toEqual(["Front Yard Climate Sensor"]);
    expect(filterDevices(devices, "hallway").map((d) => d.name)).toEqual(["Hall lamp"]);
    expect(filterDevices(devices, "ts0201 tuya").length).toBe(1);
    expect(filterDevices(devices, "0xfbb8").map((d) => d.name)).toEqual(["Front Yard Climate Sensor"]);
    expect(filterDevices(devices, "battery").map((d) => d.name)).toEqual(["Front Yard Climate Sensor", "Attic sensor"]);
    expect(filterDevices(devices, "zzz")).toEqual([]);
    expect(filterDevices(devices, "  ").length).toBe(devices.length);
  });
});

describe("areas", () => {
  test("areas come from the registry entry whose identifier is the device's IEEE address", async () => {
    const hass = {
      devices: {
        a: { id: "a", area_id: "yard", identifiers: [["mqtt", "zigbee2mqtt_0xA4C138805A75FFFF"]] },
        b: { id: "b", area_id: null, identifiers: [["mqtt", "zigbee2mqtt_0x00158d0001aabbcc"]] },
        c: { id: "c", area_id: "yard", identifiers: [["hue", "abc"]] },
      },
      areas: { yard: { area_id: "yard", name: "Front yard" } },
    } as unknown as HomeAssistant;
    const areas = await loadAreas(hass);
    expect([...areas.entries()]).toEqual([["0xa4c138805a75ffff", "Front yard"]]);
  });
});
