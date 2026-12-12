/** Dev harness bootstrap: mounts one `zigbee-finder-card` against a fake hass.
 * Query: scenario=picker|hearing|listening|quiet|close|offline|missing|error, theme=dark|light|glass-dark|glass-light,
 * width=<px> (default 390).
 */
import "./ha-card-shim.ts";
import "../src/main.ts";
import type { HomeAssistant, ZigbeeFinderCardConfig } from "../src/types.ts";
import { createMock, type Scenario } from "./mock-hass.ts";
import { applyTheme } from "./themes.ts";

interface CardElement extends HTMLElement {
  hass?: HomeAssistant;
  setConfig(config: ZigbeeFinderCardConfig): void;
}

const q = new URLSearchParams(location.search);
const scenario = (q.get("scenario") ?? "picker") as Scenario;
applyTheme(q.get("theme"));
const wrap = document.getElementById("wrap")!;
wrap.style.width = `${Number(q.get("width")) || 390}px`;

const card = document.createElement("zigbee-finder-card") as CardElement;
card.setConfig({ type: "custom:zigbee-finder-card" });
wrap.appendChild(card);

const mock = createMock(scenario);
card.hass = mock.hass();
mock.onChange((h) => {
  card.hass = h;
});
(window as unknown as { __mock: unknown }).__mock = { card, mock };
