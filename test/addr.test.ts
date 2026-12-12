import { describe, expect, test } from "bun:test";
import { findDevice, fmtShort, parseNearby, parseTarget, sameDevice, trackPayload } from "../src/lib/addr.ts";
import type { Z2MDevice } from "../src/types.ts";

const dev = (over: Partial<Z2MDevice>): Z2MDevice => ({
  ieee: "0xa4c138805a75ffff",
  nwk: 0xfbb8,
  name: "Front Yard Climate Sensor",
  type: "EndDevice",
  sleepy: true,
  vendor: "Tuya",
  model: "TS0201",
  description: "",
  area: "",
  ...over,
});

describe("addresses", () => {
  test("short addresses are padded upper case hex", () => {
    expect(fmtShort(0xfbb8)).toBe("0xFBB8");
    expect(fmtShort(0)).toBe("0x0000");
    expect(fmtShort(0x1a)).toBe("0x001A");
  });

  test("the track action gets both addresses as text", () => {
    expect(trackPayload(dev({}))).toEqual({ short_address: "0xFBB8", ieee_address: "0xa4c138805a75ffff" });
  });

  test("near-you text is split into short and IEEE sources", () => {
    expect(parseNearby("0xFBB8:-52,0xa4c138805a75ffff:-60,0x0000:-71")).toEqual([
      { nwk: 0xfbb8, rssi: -52 },
      { ieee: "0xa4c138805a75ffff", rssi: -60 },
      { nwk: 0, rssi: -71 },
    ]);
  });

  test("near-you text tolerates empty and damaged items", () => {
    expect(parseNearby("")).toEqual([]);
    expect(parseNearby("0xFBB8:-52,garbage,0x12345:-40,0xABCD:abc,0xABCD:-44")).toEqual([
      { nwk: 0xfbb8, rssi: -52 },
      { nwk: 0xabcd, rssi: -44 },
    ]);
  });

  test("the target text names one device by one or both addresses", () => {
    expect(parseTarget("0xFBB8,0xa4c138805a75ffff")).toEqual({ nwk: 0xfbb8, ieee: "0xa4c138805a75ffff" });
    expect(parseTarget("0xFBB8")).toEqual({ nwk: 0xfbb8 });
    expect(parseTarget("none")).toBeNull();
    expect(parseTarget("")).toBeNull();
  });

  test("a device is found by its IEEE address first, so a recycled short address cannot mislead", () => {
    const a = dev({});
    const b = dev({ ieee: "0x00124b0001020304", nwk: 0x1111, name: "Hall light" });
    expect(findDevice({ nwk: 0x1111 }, [a, b])?.name).toBe("Hall light");
    expect(findDevice({ nwk: 0xfbb8, ieee: "0x00124b0001020304" }, [a, b])?.name).toBe("Hall light");
    expect(findDevice({ nwk: 0x9999 }, [a, b])).toBeUndefined();
    expect(sameDevice({ ieee: "0xa4c138805a75ffff" }, a)).toBe(true);
    expect(sameDevice({ nwk: 0x1111 }, a)).toBe(false);
  });
});
