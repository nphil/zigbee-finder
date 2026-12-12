import type { NearbyEntry, TargetAddress, Z2MDevice } from "../types.ts";
import { normIeee } from "./z2m.ts";

/** 0xFBB8, the way the finder writes a short address. */
export function fmtShort(nwk: number): string {
  return `0x${nwk.toString(16).toUpperCase().padStart(4, "0")}`;
}

/** Split `0xFBB8` / `0xa4c138805a75ffff` style text into whichever kind it is. */
function parseAddr(text: string): TargetAddress | null {
  const hex = text.trim().replace(/^0x/i, "");
  if (!/^[0-9a-f]+$/i.test(hex)) return null;
  if (hex.length <= 4) return { nwk: parseInt(hex, 16) };
  if (hex.length === 16) return { ieee: normIeee(hex) };
  return null;
}

/** The finder's "near you" text: `0xFBB8:-52,0xa4c138805a75ffff:-60`. Bad items are skipped. */
export function parseNearby(text: string): NearbyEntry[] {
  const out: NearbyEntry[] = [];
  for (const item of text.split(",")) {
    const cut = item.lastIndexOf(":");
    if (cut < 0) continue;
    const addr = parseAddr(item.slice(0, cut));
    const rssi = Number(item.slice(cut + 1));
    if (!addr || !Number.isFinite(rssi)) continue;
    out.push({ ...addr, rssi });
  }
  return out;
}

/** The finder's "target" text: `0xFBB8,0xa4c138805a75ffff`, or `none` when it is not tracking. */
export function parseTarget(text: string): TargetAddress | null {
  const out: TargetAddress = {};
  for (const part of text.split(",")) {
    const addr = parseAddr(part);
    if (addr) Object.assign(out, addr);
  }
  return out.nwk === undefined && out.ieee === undefined ? null : out;
}

/** The two strings the finder's `track` action takes. */
export function trackPayload(device: Z2MDevice): { short_address: string; ieee_address: string } {
  return { short_address: fmtShort(device.nwk), ieee_address: device.ieee };
}

export function sameDevice(address: TargetAddress, device: Z2MDevice): boolean {
  return (address.ieee !== undefined && address.ieee === device.ieee) || (address.nwk !== undefined && address.nwk === device.nwk);
}

/** Look an address up in the device list. A short address is only trusted when no IEEE address was given. */
export function findDevice(address: TargetAddress, devices: readonly Z2MDevice[]): Z2MDevice | undefined {
  if (address.ieee !== undefined) return devices.find((d) => d.ieee === address.ieee);
  if (address.nwk !== undefined) return devices.find((d) => d.nwk === address.nwk);
  return undefined;
}
