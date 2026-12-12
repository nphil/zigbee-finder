# Zigbee Finder

Find a forgotten Zigbee device by walking around with a small battery-powered gadget.

You pick the device on your phone (any device Zigbee2MQTT knows). The finder listens for that one
device and the card shows a **warmer / colder** gauge, like the children's game. Optional beeps get
faster as you get closer.

- **The finder**: an ESP32-C6 (or ESP32-H2) board running ESPHome. It only *listens*. It never joins
  your Zigbee network and never sends anything.
- **The card**: a Home Assistant dashboard card where you pick the device and watch the gauge.

## What you need

- An **ESP32-C6** board (for example the ESP32-C6-DevKitC-1) and a USB cable. An ESP32-H2 also works.
  A USB power bank makes it handheld.
- Home Assistant with the ESPHome Device Builder and Zigbee2MQTT (the card needs the admin user,
  because it reads the device list from Zigbee2MQTT through MQTT).

## Set it up (about 15 minutes)

1. **Create the device.** In the ESPHome Device Builder add a device, then paste
   [`esphome/zigbee-finder.yaml`](esphome/zigbee-finder.yaml). Change `channel` and `pan_id` to your own
   (Zigbee2MQTT → Settings → Advanced: *Zigbee channel* and *Network ID / PAN ID*). Add a
   `zigbee_finder_api_key` secret, or let Device Builder generate the encryption key.
2. **Flash it once over USB.** Plug the board into the computer you browse from, press
   **Install → Plug into this computer** and pick the board. Later updates go over Wi-Fi.
3. **Adopt it in Home Assistant.** *Settings → Devices & services*: accept the discovered ESPHome
   device "Zigbee Finder".
4. **Add the card.** On Home Assistant 2026.11 or newer open the Marketplace, add the custom
   repository `nphil/zigbee-finder` (type: dashboard). On older versions use HACS: *Custom repositories*,
   repository `nphil/zigbee-finder`, type *Dashboard*. Then edit a dashboard and add the
   **Zigbee Finder** card, or in YAML:

   ```yaml
   type: custom:zigbee-finder-card
   ```

## Use it

1. Open the card on your phone and pick the lost device. Battery devices are listed first.
2. Walk slowly. The gauge moves a few seconds behind you. Turn on **Beep and vibrate** if you want
   sound while you look (browsers beep only after you tap the switch).
3. Battery devices speak only every few seconds to minutes. If it says *Listening*, press the device's
   button or give it a minute.
4. When the gauge says **Very close**, look behind, under and inside things. Tap **Change device** to stop.

## What to expect

- It tells you "this room" or "this corner", not an exact spot. Walls, metal and your own body change the
  reading by many dB, so judge by the trend, not one number.
- The finder only hears frames the device itself sends. A sleepy sensor may be silent for a minute.
- The finder shares its radio with Wi-Fi, so it can miss frames. If Wi-Fi is on channels 1-11 near
  Zigbee channel 25 the overlap is small; the finder listens best when its Wi-Fi is quiet.
- It does not join the network and does not need the network key: it reads only the plain address
  fields at the start of each frame.

## Card options

```yaml
type: custom:zigbee-finder-card
title: Zigbee Finder      # optional
prefix: zigbee_finder     # optional, only if you have several finders or renamed the device
```

## The finder's entities and actions

With the device named `zigbee-finder` the entities are `sensor.zigbee_finder_target_rssi`,
`_smoothed_rssi`, `_last_heard`, `_frames_per_minute`, `_status` (idle / listening / hearing / radio
error), `_near_you` (loudest sources heard) and `_target`. The actions are
`esphome.zigbee_finder_track` (`short_address`, `ieee_address`; one or both) and
`esphome.zigbee_finder_stop`.

## Not proven yet

The software compiles and its frame parsing is tested. Reception on real hardware, how well it copes
with Wi-Fi at the same time, and the card against a live Zigbee2MQTT are checked only in mock form until
someone flashes a board. If something is off, please open an issue.

Developer notes are in [AGENTS.md](AGENTS.md).
