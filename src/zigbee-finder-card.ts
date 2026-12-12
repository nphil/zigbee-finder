import { LitElement, html, nothing, svg, type TemplateResult } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import { findDevice, fmtShort, parseNearby, parseTarget, sameDevice, trackPayload } from "./lib/addr.ts";
import { filterDevices, sortDevices } from "./lib/devices.ts";
import { discoverFinder, snapshot, type FinderRefs, type FinderSnapshot } from "./lib/finder.ts";
import { BAND_LABEL, bandOf, beepIntervalMs, hintFor, level, pushSample, trendOf, type Band, type Sample, type Trend } from "./lib/signal.ts";
import { loadAreas, subscribeDevices } from "./lib/z2m.ts";
import { CARD_CSS } from "./styles/card.ts";
import type { HomeAssistant, NearbyEntry, TargetAddress, Z2MDevice, ZigbeeFinderCardConfig } from "./types.ts";

/** Length of the gauge arc (a half circle of radius 96). */
const ARC_LENGTH = Math.PI * 96;
const ARC_PATH = "M 24 120 A 96 96 0 0 1 216 120";

const ICON = {
  search: svg`<path d="M10 4a6 6 0 1 0 3.7 10.7l4.8 4.8 1.4-1.4-4.8-4.8A6 6 0 0 0 10 4Zm0 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z"/>`,
  back: svg`<path d="m14.5 5.5-1.4-1.4L5.2 12l7.9 7.9 1.4-1.4L8 12l6.5-6.5Z"/>`,
  chevron: svg`<path d="m9.5 5.5 1.4-1.4 7.9 7.9-7.9 7.9-1.4-1.4L16 12 9.5 5.5Z"/>`,
  up: svg`<path d="M12 4 5 11l1.4 1.4L11 7.8V20h2V7.8l4.6 4.6L19 11l-7-7Z"/>`,
  down: svg`<path d="M12 20l7-7-1.4-1.4L13 16.2V4h-2v12.2l-4.6-4.6L5 13l7 7Z"/>`,
  steady: svg`<path d="M5 11h14v2H5z"/>`,
  sound: svg`<path d="M4 9v6h4l5 4V5L8 9H4Zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4ZM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6Z"/>`,
};

function icon(name: keyof typeof ICON): TemplateResult {
  return html`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
}

function agoText(seconds: number | null): string {
  if (seconds === null) return "Not yet";
  if (seconds < 1.5) return "Just now";
  if (seconds < 60) return `${Math.round(seconds)} s ago`;
  return `${Math.floor(seconds / 60)} min ago`;
}

function snapshotsEqual(a: FinderSnapshot | null, b: FinderSnapshot | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (Object.keys(a) as Array<keyof FinderSnapshot>).every((k) => a[k] === b[k]);
}

/** How long to wait for the finder to confirm a new target, and for it to confirm a stop. */
const CONFIRM_MS = 6000;

export class ZigbeeFinderCard extends LitElement {
  static override properties = {
    _config: { state: true },
    _refs: { state: true },
    _snap: { state: true },
    _devices: { state: true },
    _devicesError: { state: true },
    _query: { state: true },
    _pending: { state: true },
    _leaving: { state: true },
    _notice: { state: true },
    _sound: { state: true },
  };

  static override styles = CARD_CSS;

  declare _config: ZigbeeFinderCardConfig | undefined;
  declare _refs: FinderRefs | null;
  declare _snap: FinderSnapshot | null;
  declare _devices: Z2MDevice[] | null;
  declare _devicesError: string;
  declare _query: string;
  declare _pending: Z2MDevice | null;
  declare _leaving: boolean;
  declare _notice: string;
  declare _sound: boolean;

  private _hass: HomeAssistant | undefined;
  private _history: Sample[] = [];
  private _lastSmoothedAt = 0;
  private _lastTarget = "none";
  private _unsubscribe: (() => void) | undefined;
  private _subscribing = false;
  private _areas = new Map<string, string>();
  private _pendingTimer: number | undefined;
  private _leavingTimer: number | undefined;
  private _devicesTimer: number | undefined;
  private _audio: AudioContext | undefined;
  private _beepTimer: number | undefined;

  constructor() {
    super();
    this._refs = null;
    this._snap = null;
    this._devices = null;
    this._devicesError = "";
    this._query = "";
    this._pending = null;
    this._leaving = false;
    this._notice = "";
    this._sound = false;
  }

  static getStubConfig(): Partial<ZigbeeFinderCardConfig> {
    return {};
  }

  setConfig(config: ZigbeeFinderCardConfig): void {
    if (config === null || typeof config !== "object") throw new Error("Invalid configuration");
    this._config = { ...config };
    if (this._hass) this.hass = this._hass;
  }

  getCardSize(): number {
    return 8;
  }

  getGridOptions(): { columns: number; min_columns: number } {
    return { columns: 12, min_columns: 6 };
  }

  set hass(hass: HomeAssistant) {
    this._hass = hass;
    const refs = discoverFinder(hass, this._config?.prefix);
    if (refs?.prefix !== this._refs?.prefix || refs?.trackService !== this._refs?.trackService || refs?.stopService !== this._refs?.stopService) {
      this._refs = refs;
    }
    const snap = refs ? snapshot(hass, refs) : null;
    if (snap) this._trackHistory(snap);
    if (!snapshotsEqual(snap, this._snap)) this._snap = snap;
    if (this.isConnected) void this._ensureDevices();
  }

  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this._hass) void this._ensureDevices();
    if (this._sound) this._beepLoop();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unsubscribe?.();
    this._unsubscribe = undefined;
    window.clearTimeout(this._devicesTimer);
    window.clearTimeout(this._beepTimer);
    window.clearTimeout(this._pendingTimer);
    window.clearTimeout(this._leavingTimer);
  }

  // ---- data -----------------------------------------------------------------------------------

  /** Keep the last half minute of smoothed readings for the warmer/colder arrow, and notice when
   * the finder starts or stops tracking so pending states can settle. */
  private _trackHistory(snap: FinderSnapshot): void {
    if (snap.target !== this._lastTarget) {
      this._lastTarget = snap.target;
      this._history = [];
      this._lastSmoothedAt = 0;
    }
    if (snap.target !== "none") {
      const target = parseTarget(snap.target);
      if (this._pending && target && sameDevice(target, this._pending)) this._clearPending();
      if (!this._pending) window.clearTimeout(this._pendingTimer);
    } else if (this._leaving) {
      this._leaving = false;
      window.clearTimeout(this._leavingTimer);
    }
    if (snap.smoothed !== null && snap.smoothedAt !== this._lastSmoothedAt) {
      this._lastSmoothedAt = snap.smoothedAt;
      this._history = pushSample(this._history, Date.now(), snap.smoothed);
    }
  }

  private _clearPending(): void {
    this._pending = null;
    window.clearTimeout(this._pendingTimer);
  }

  private async _ensureDevices(): Promise<void> {
    const hass = this._hass;
    if (!hass || this._unsubscribe || this._subscribing) return;
    this._subscribing = true;
    window.clearTimeout(this._devicesTimer);
    this._devicesTimer = window.setTimeout(() => {
      if (this._devices === null) {
        this._devicesError = "Zigbee2MQTT has not sent its device list. Check that MQTT is connected and that you are signed in as an administrator.";
      }
    }, 10_000);
    try {
      const unsubscribe = await subscribeDevices(hass, (devices) => {
        this._devices = devices.map((d) => ({ ...d, area: this._areas.get(d.ieee) ?? "" }));
        this._devicesError = "";
        void this._refreshAreas();
      });
      if (this.isConnected) this._unsubscribe = unsubscribe;
      else unsubscribe();
    } catch (error) {
      const text = error instanceof Error ? error.message : (error as { message?: string } | null)?.message ?? "";
      this._devicesError = `Could not read the Zigbee2MQTT device list${text ? ` (${text})` : ""}. This card needs the MQTT integration and an administrator account.`;
    } finally {
      this._subscribing = false;
    }
  }

  private async _refreshAreas(): Promise<void> {
    const hass = this._hass;
    if (!hass || this._areas.size > 0) return;
    this._areas = await loadAreas(hass);
    if (this._areas.size > 0 && this._devices) {
      this._devices = this._devices.map((d) => ({ ...d, area: this._areas.get(d.ieee) ?? "" }));
    }
  }

  private _device(): Z2MDevice | undefined {
    const target = this._snap ? parseTarget(this._snap.target) : null;
    if (!target) return undefined;
    return findDevice(target, this._devices ?? []);
  }

  // ---- actions --------------------------------------------------------------------------------

  private async _pick(device: Z2MDevice): Promise<void> {
    const hass = this._hass;
    const refs = this._refs;
    if (!hass || !refs) return;
    if (!refs.trackService) {
      this._notice = "Home Assistant does not list the finder's track action. Reload the ESPHome integration and try again.";
      return;
    }
    this._notice = "";
    this._leaving = false;
    window.clearTimeout(this._leavingTimer);
    this._pending = device;
    this._history = [];
    window.clearTimeout(this._pendingTimer);
    this._pendingTimer = window.setTimeout(() => {
      if (this._pending) {
        this._pending = null;
        this._notice = "The finder did not answer. Check that it is powered and on Wi-Fi, then try again.";
      }
    }, CONFIRM_MS);
    try {
      await hass.callService("esphome", refs.trackService, trackPayload(device));
    } catch (error) {
      this._clearPending();
      this._notice = `Could not start the search${error instanceof Error ? `: ${error.message}` : ""}.`;
    }
  }

  private async _stop(): Promise<void> {
    const hass = this._hass;
    const refs = this._refs;
    if (!hass || !refs) return;
    this._notice = "";
    this._clearPending();
    this._leaving = true;
    window.clearTimeout(this._leavingTimer);
    this._leavingTimer = window.setTimeout(() => {
      this._leaving = false;
    }, CONFIRM_MS);
    if (!refs.stopService) return;
    try {
      await hass.callService("esphome", refs.stopService, {});
    } catch (error) {
      this._leaving = false;
      this._notice = `Could not stop the search${error instanceof Error ? `: ${error.message}` : ""}.`;
    }
  }

  // ---- beeping --------------------------------------------------------------------------------

  private _toggleSound(): void {
    this._sound = !this._sound;
    window.clearTimeout(this._beepTimer);
    if (!this._sound) return;
    try {
      this._audio ??= new AudioContext();
      void this._audio.resume();
    } catch {
      this._audio = undefined;
    }
    this._beepLoop();
  }

  private _beepLoop = (): void => {
    window.clearTimeout(this._beepTimer);
    if (!this._sound) return;
    const snap = this._snap;
    const lvl = level(snap?.smoothed ?? null);
    const fresh = snap?.status === "hearing" && snap.lastHeard !== null && snap.lastHeard <= 30;
    if (fresh && lvl > 0.1) this._beep(lvl);
    this._beepTimer = window.setTimeout(this._beepLoop, fresh ? beepIntervalMs(lvl) : 500);
  };

  private _beep(lvl: number): void {
    const ctx = this._audio;
    if (ctx && ctx.state === "running") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 440 + 660 * lvl;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    }
    navigator.vibrate?.(40);
  }

  // ---- rendering ------------------------------------------------------------------------------

  protected override render(): TemplateResult {
    const title = this._config?.title ?? "Zigbee Finder";
    return html`<ha-card>
      <div class="wrap">${this._body(title)}</div>
    </ha-card>`;
  }

  private _body(title: string): TemplateResult {
    const refs = this._refs;
    const snap = this._snap;
    if (!refs || !snap) {
      return this._message(
        title,
        "Finder not found",
        this._config?.prefix
          ? `Home Assistant has no finder named “${this._config.prefix}”. Check the card's prefix setting.`
          : "Home Assistant has no Zigbee Finder yet. Flash the finder with the ESPHome config from the project page, then adopt it under Settings, Devices & services.",
      );
    }
    if (!snap.online) {
      return this._message(title, "Finder is offline", "Plug the finder in and wait a few seconds for it to join Wi-Fi. This card will wake up by itself.");
    }
    if (snap.status === "radio error") {
      return this._message(title, "Radio problem", "The finder could not start its Zigbee radio. Check that the board is an ESP32-C6 or ESP32-H2 and look at the device log.");
    }
    const tracking = !this._leaving && (snap.target !== "none" || this._pending !== null);
    return tracking ? this._finderView(snap) : this._pickerView(title);
  }

  private _message(title: string, heading: string, text: string): TemplateResult {
    return html`<h2 class="title">${title}</h2>
      <div class="message" role="status">
        <strong>${heading}</strong>
        <p>${text}</p>
      </div>`;
  }

  private _notices(): TemplateResult | typeof nothing {
    return this._notice ? html`<p class="notice" role="alert">${this._notice}</p>` : nothing;
  }

  // -- picker --

  private _pickerView(title: string): TemplateResult {
    const devices = this._devices ? sortDevices(this._devices) : null;
    const shown = devices ? filterDevices(devices, this._query) : [];
    return html`<div class="head">
        <h2 class="title">${title}</h2>
        <p class="sub">Pick the device you have lost. Battery devices come first because they are the ones that go missing.</p>
      </div>
      ${this._notices()}
      <label class="search">
        ${icon("search")}
        <span class="sr-only">Search devices</span>
        <input
          type="search"
          inputmode="search"
          autocomplete="off"
          enterkeyhint="search"
          placeholder="Search name, room or model"
          .value=${this._query}
          @input=${(e: Event) => {
            this._query = (e.target as HTMLInputElement).value;
          }}
        />
      </label>
      ${this._deviceList(devices, shown)}`;
  }

  private _deviceList(all: Z2MDevice[] | null, shown: Z2MDevice[]): TemplateResult {
    if (all === null) {
      if (this._devicesError) return html`<p class="notice" role="alert">${this._devicesError}</p>`;
      return html`<p class="muted" role="status">Loading your devices from Zigbee2MQTT…</p>`;
    }
    if (shown.length === 0) {
      return html`<p class="muted" role="status">${this._query ? html`No device matches “${this._query}”.` : "Zigbee2MQTT lists no devices."}</p>`;
    }
    return html`<p class="count" aria-live="polite">${shown.length === all.length ? `${all.length} devices` : `${shown.length} of ${all.length} devices`}</p>
      <ul class="list">
        ${repeat(
          shown,
          (d) => d.ieee,
          (d) => html`<li>
            <button class="row" @click=${() => void this._pick(d)}>
              <span class="row-main">
                <span class="row-name">${d.name}</span>
                <span class="row-sub">${[d.area, d.model || d.description].filter(Boolean).join(" · ") || fmtShort(d.nwk)}</span>
              </span>
              <span class="tag">${d.sleepy ? "Battery" : d.type === "Router" ? "Mains" : d.type === "EndDevice" ? "End device" : d.type}</span>
              ${icon("chevron")}
            </button>
          </li>`,
        )}
      </ul>`;
  }

  // -- finder --

  private _finderView(snap: FinderSnapshot): TemplateResult {
    const device = this._pending ?? this._device();
    const target = parseTarget(snap.target);
    const heard = snap.status === "hearing" && snap.smoothed !== null;
    const lvl = heard ? level(snap.smoothed) : 0;
    const band = bandOf(lvl, heard);
    const trend = heard ? trendOf(this._history, Date.now()) : null;
    const hint = hintFor({ heard, lvl, trend, lastHeardSeconds: snap.lastHeard, sleepy: device?.sleepy ?? true });
    const name = device?.name ?? (target ? [target.nwk !== undefined ? fmtShort(target.nwk) : "", target.ieee ?? ""].filter(Boolean).join(" ") : "Waiting for the finder");
    const sub = device ? [device.area, device.model || device.description].filter(Boolean).join(" · ") : "";
    return html`<div class="bar">
        <div class="bar-text">
          <p class="eyebrow">Finding</p>
          <h2 class="title">${name}</h2>
          ${sub ? html`<p class="sub">${sub}</p>` : nothing}
        </div>
        <button class="btn" @click=${() => void this._stop()}>${icon("back")}<span>Change device</span></button>
      </div>
      ${this._notices()}
      ${this._gauge(band, lvl, heard, snap, trend)}
      <p class="hint" aria-live="polite">${hint}</p>
      <div class="tiles">
        ${this._tile("Last heard", agoText(snap.lastHeard))}
        ${this._tile("Messages", snap.perMinute === null ? "—" : `${Math.round(snap.perMinute)} per min`)}
        ${this._tile("Latest", snap.raw === null ? "—" : `${snap.raw} dBm`)}
      </div>
      <button class="switch" role="switch" aria-checked=${this._sound ? "true" : "false"} @click=${() => this._toggleSound()}>
        ${icon("sound")}
        <span class="switch-text">
          <span class="switch-title">Beep and vibrate</span>
          <span class="switch-sub">Faster as you get closer</span>
        </span>
        <span class="track" aria-hidden="true"><span class="knob"></span></span>
      </button>
      ${this._nearby(snap, target)}`;
  }

  private _tile(label: string, value: string): TemplateResult {
    return html`<div class="tile"><span class="tile-label">${label}</span><span class="tile-value">${value}</span></div>`;
  }

  private _gauge(band: Band, lvl: number, heard: boolean, snap: FinderSnapshot, trend: Trend): TemplateResult {
    const dash = `${(ARC_LENGTH * lvl).toFixed(1)} ${ARC_LENGTH.toFixed(1)}`;
    const trendIcon = trend === "warmer" ? "up" : trend === "colder" ? "down" : "steady";
    const trendText = trend === "warmer" ? "Warmer" : trend === "colder" ? "Colder" : "Steady";
    const reading = heard && snap.smoothed !== null ? `${Math.round(snap.smoothed)} dBm` : "No signal yet";
    return html`<div
      class=${classMap({ gauge: true, [band]: true, idle: !heard })}
      role="meter"
      aria-label="Signal strength"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow=${Math.round(lvl * 100)}
      aria-valuetext=${`${BAND_LABEL[band]}, ${reading}`}
    >
      <svg viewBox="0 0 240 140" aria-hidden="true">
        <defs>
          <linearGradient id="zf-grad" gradientUnits="userSpaceOnUse" x1="24" y1="0" x2="216" y2="0">
            <stop offset="0" stop-color="var(--zf-cold)" />
            <stop offset="0.3" stop-color="var(--zf-cool)" />
            <stop offset="0.55" stop-color="var(--zf-warm)" />
            <stop offset="0.78" stop-color="var(--zf-hot)" />
            <stop offset="1" stop-color="var(--zf-close)" />
          </linearGradient>
        </defs>
        <path class="arc-track" d=${ARC_PATH} />
        <path class="arc-fill" d=${ARC_PATH} stroke="url(#zf-grad)" stroke-dasharray=${dash} />
        <g class="knob-turn" style=${`transform: rotate(${(lvl * 180).toFixed(1)}deg)`}>
          <circle class="gauge-knob" cx="24" cy="120" r="12" />
        </g>
      </svg>
      <div class="gauge-text">
        <span class="band" role="status"><span class="dot" aria-hidden="true"></span>${BAND_LABEL[band]}</span>
        <span class="reading">${reading}</span>
        ${heard && trend ? html`<span class="trend">${icon(trendIcon)}${trendText}</span>` : nothing}
      </div>
    </div>`;
  }

  private _nearby(snap: FinderSnapshot, target: TargetAddress | null): TemplateResult {
    const devices = this._devices ?? [];
    const entries = parseNearby(snap.nearby).filter((e) => !(target && ((e.nwk !== undefined && e.nwk === target.nwk) || (e.ieee !== undefined && e.ieee === target.ieee))));
    return html`<section class="nearby" aria-label="Near you now">
      <h3>Near you now</h3>
      ${entries.length === 0
        ? html`<p class="muted">Nothing else heard in the last minute.</p>`
        : html`<ul class="list">
            ${repeat(
              entries,
              (e) => (e.ieee ?? fmtShort(e.nwk ?? 0)),
              (e) => this._nearbyRow(e, findDevice(e, devices)),
            )}
          </ul>`}
    </section>`;
  }

  private _nearbyRow(entry: NearbyEntry, device: Z2MDevice | undefined): TemplateResult {
    const strength = Math.round(level(entry.rssi) * 100);
    const label = device?.name ?? "Unknown device";
    const addr = entry.nwk !== undefined ? fmtShort(entry.nwk) : (entry.ieee ?? "");
    const body = html`<span class="row-main">
        <span class="row-name">${label}</span>
        ${device?.area ? html`<span class="row-sub">${device.area}</span>` : device ? nothing : html`<span class="row-sub">${addr}</span>`}
      </span>
      <span class="meter" aria-hidden="true"><span class="meter-fill" style=${`width:${strength}%`}></span></span>
      <span class="dbm">${entry.rssi} dBm</span>`;
    if (device && device.type !== "Coordinator") {
      return html`<li>
        <button class="row" aria-label=${`${label}, ${entry.rssi} dBm. Find this one instead`} @click=${() => void this._pick(device)}>${body}</button>
      </li>`;
    }
    return html`<li><div class="row static">${body}</div></li>`;
  }
}
