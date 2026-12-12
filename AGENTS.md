# Zigbee Finder: notes for contributors and agents

A handheld ESP32-C6/H2 that passively listens on one 802.15.4 channel and reports how loudly one
chosen Zigbee device is heard, plus a Lovelace card to choose the device and show a warmer/colder gauge.

## Layout

- `components/zigbee_finder/`: ESPHome external component (ESP-IDF only, C6 and H2).
  - `mac_frame.h`: parses the 802.15.4 MAC header (2003/2006/2015 rules for PAN compression).
  - `finder_core.h`: target matching, smoothed RSSI (time-aware average), per-minute count, nearby table.
    Both headers are plain C++ with no ESP dependencies so they run on the host.
  - `zigbee_finder.cpp/.h`: radio setup, ISR callback (copies the header into a lock-free ring, drops
    and counts when full), main-loop processing, entities, `track` and `stop` actions.
  - `__init__.py`: config schema and code generation. Pulls in the IDF components, enables
    software coexistence when Wi-Fi is configured.
- `esphome/zigbee-finder.yaml`: example device config (pinned to the release tag).
- `src/`: the card (Lit + TypeScript). `lib/` is pure logic (addresses, signal, device list, finder
  discovery); `zigbee-finder-card.ts` is the element; `styles/` has the Lucent tokens and card CSS.
- `dist/zigbee-finder-card.js`: the committed bundle that HACS and the Marketplace serve.
- `dev/`: browser harness with a fake `hass` (`npm run dev`, port 4180, `?scenario=picker|hearing|listening|quiet|close|offline|missing|error`).
- `tests/host/`: C++ unit tests for the two headers. `test/`: card unit tests (bun).

## Rules

- The finder never transmits or ACKs. It matches only frames whose 802.15.4 source address is the target
  (short address or 64-bit address); headers are plaintext, so no network key is needed.
- Entity names in the YAML are what the card looks for (`Target RSSI`, `Smoothed RSSI`, `Last heard`,
  `Frames per minute`, `Status`, `Near you`, `Target`). Change both sides together.
- Entity states the card parses: `near_you` is `0xFBB8:-52,0xa4c1...:-60`; `target` is `none` or `0xFBB8,0xa4c1...`.
- Keep docs current in the same change as the code.

## Build and test

```
make -C tests/host                # component logic (needs g++)
npm ci && npm run typecheck && npm test && npm run build   # card; commit dist/
```

Device Builder compile of the example needs the component pushed to GitHub first (it fetches
`external_components` from there).

## Release

1. Rebuild `dist/`, commit, push, wait for CI.
2. `gh release create vX.Y.Z dist/zigbee-finder-card.js` and set the example YAML `ref` to the new tag.

`NODE_ENV=production` skips dev dependencies; use `NODE_ENV=development npm ci --include=dev` there.
