import { ZigbeeFinderCard } from "./zigbee-finder-card.ts";

if (!customElements.get("zigbee-finder-card")) {
  customElements.define("zigbee-finder-card", ZigbeeFinderCard);
}

declare global {
  interface Window {
    customCards?: Array<{ type: string; name: string; description: string; preview?: boolean }>;
  }
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: "zigbee-finder-card",
  name: "Zigbee Finder",
  description: "Pick any Zigbee2MQTT device and find it by walking around with the Zigbee Finder.",
  preview: true,
});
