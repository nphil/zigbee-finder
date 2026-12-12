import type { Z2MDevice } from "../types.ts";
import { fmtShort } from "./addr.ts";

/** Devices people lose are mostly sleepy battery ones, so they come first; each group A to Z. */
export function sortDevices(devices: readonly Z2MDevice[]): Z2MDevice[] {
  return devices
    .filter((d) => d.type !== "Coordinator")
    .sort((a, b) => Number(b.sleepy) - Number(a.sleepy) || a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }));
}

/** Every word typed must appear somewhere in the name, room, make, model or an address. */
export function filterDevices(devices: readonly Z2MDevice[], query: string): Z2MDevice[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...devices];
  return devices.filter((d) => {
    const hay = [d.name, d.area, d.vendor, d.model, d.description, d.ieee, fmtShort(d.nwk), d.sleepy ? "battery" : "mains"].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
