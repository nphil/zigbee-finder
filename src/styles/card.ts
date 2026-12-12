import { css } from "lit";
import { CONTROL_CSS, TOKENS_CSS } from "./tokens.ts";

/** Card styles. Everything but the gauge colours comes from the Lucent tokens, which come from the
 * Home Assistant theme. The gauge colours are content: they are the warmer/colder scale itself. */
export const CARD_CSS = [
  TOKENS_CSS,
  CONTROL_CSS,
  css`
    :host {
      display: block;
      font-family: var(--lu-font);
      color: var(--lu-ink);
      --zf-cold: #3b82f6;
      --zf-cool: #14b8a6;
      --zf-warm: #eab308;
      --zf-hot: #f97316;
      --zf-close: #ef4444;
    }
    ha-card {
      display: block;
      overflow: hidden;
    }
    .wrap {
      display: grid;
      gap: var(--lu-space-4);
      padding: var(--lu-space-4);
      min-width: 0;
    }
    h2,
    h3,
    p {
      margin: 0;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .title {
      font-size: var(--lu-type-title);
      font-weight: 600;
      line-height: 1.25;
      overflow-wrap: anywhere;
    }
    .eyebrow {
      font-size: var(--lu-type-label);
      color: var(--lu-ink-2);
    }
    .sub,
    .muted,
    .count {
      font-size: var(--lu-type-label);
      line-height: 1.4;
      color: var(--lu-ink-2);
    }
    .head {
      display: grid;
      gap: var(--lu-space-1);
    }

    /* Messages and notices */
    .message {
      display: grid;
      gap: var(--lu-space-1);
      padding: var(--lu-space-4);
      border-radius: var(--lu-radius-tile);
      background: var(--lu-tile);
      line-height: 1.45;
    }
    .message p {
      color: var(--lu-ink-2);
      font-size: var(--lu-type-label);
    }
    .notice {
      padding: var(--lu-space-3) var(--lu-space-4);
      border-radius: var(--lu-radius-tile);
      background: color-mix(in srgb, var(--lu-danger) 14%, transparent);
      font-size: var(--lu-type-label);
      line-height: 1.45;
    }

    /* Search */
    .search {
      display: flex;
      align-items: center;
      gap: var(--lu-space-2);
      min-height: var(--lu-target);
      padding: 0 var(--lu-space-4);
      border-radius: var(--lu-radius-control);
      background: var(--lu-well);
      box-shadow: var(--lu-inset);
    }
    .search:focus-within {
      background-image: linear-gradient(var(--lu-focus-wash), var(--lu-focus-wash));
      box-shadow: var(--lu-inset), var(--lu-focus-landing);
    }
    .search input {
      flex: 1;
      min-width: 0;
      min-height: var(--lu-target);
      border: 0;
      outline: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: var(--lu-type-body);
    }
    .search input::placeholder {
      color: var(--lu-ink-3);
    }
    .icon {
      width: 24px;
      height: 24px;
      flex: none;
      fill: currentColor;
    }

    /* Rows (device picker and near-you list) */
    .list {
      display: grid;
      gap: var(--lu-space-2);
    }
    .row {
      display: flex;
      align-items: center;
      gap: var(--lu-space-3);
      width: 100%;
      min-height: 56px;
      padding: var(--lu-space-2) var(--lu-space-4);
      border: 0;
      border-radius: var(--lu-radius-row);
      background: var(--lu-tile);
      color: inherit;
      text-align: left;
      cursor: pointer;
      transition: transform var(--lu-motion-press) var(--lu-ease-press), background-color var(--lu-motion-label) var(--lu-ease);
    }
    .row.static {
      cursor: default;
    }
    button.row:hover {
      background-color: var(--lu-hover-wash);
    }
    button.row:active,
    .btn:active,
    .switch:active {
      transform: scale(var(--lu-scale-pressed));
    }
    .row-main {
      display: grid;
      flex: 1;
      min-width: 0;
      gap: 2px;
    }
    .row-name {
      font-size: var(--lu-type-body);
      font-weight: 500;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }
    .row-sub {
      font-size: var(--lu-type-label);
      line-height: 1.3;
      color: var(--lu-ink-2);
      overflow-wrap: anywhere;
    }
    .tag {
      flex: none;
      padding: 2px var(--lu-space-2);
      border-radius: var(--lu-radius-pill);
      background: var(--lu-accent-soft);
      font-size: var(--lu-type-caption);
      line-height: 1.5;
    }
    .row .icon {
      width: 20px;
      height: 20px;
      color: var(--lu-ink-3);
    }

    /* Finder header */
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--lu-space-3);
    }
    .bar-text {
      display: grid;
      flex: 1 1 180px;
      min-width: 0;
      gap: 2px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--lu-space-2);
      min-height: var(--lu-target);
      padding: 0 var(--lu-space-4);
      border: 0;
      border-radius: var(--lu-radius-control);
      background: var(--lu-glass-raised);
      box-shadow: var(--lu-highlight-raised), var(--lu-shadow-raised);
      font-size: var(--lu-type-label);
      font-weight: 500;
      cursor: pointer;
      transition: transform var(--lu-motion-press) var(--lu-ease-press);
    }

    /* Gauge */
    .gauge {
      position: relative;
      width: 100%;
      max-width: 360px;
      margin: 0 auto;
    }
    .gauge svg {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .arc-track,
    .arc-fill {
      fill: none;
      stroke-width: 18;
      stroke-linecap: round;
    }
    .arc-track {
      stroke: var(--lu-track-off);
    }
    .arc-fill {
      transition: stroke-dasharray var(--lu-motion-layer) var(--lu-ease), opacity var(--lu-motion-layer) var(--lu-ease);
    }
    .gauge.idle .arc-fill {
      opacity: 0;
    }
    .knob-turn {
      transform-origin: 120px 120px;
      transition: transform var(--lu-motion-layer) var(--lu-ease);
    }
    .gauge-knob {
      fill: var(--lu-card);
      stroke: var(--lu-ink);
      stroke-width: 3;
    }
    .gauge.idle .gauge-knob {
      stroke: var(--lu-ink-3);
    }
    .gauge-text {
      position: absolute;
      left: 18%;
      right: 18%;
      bottom: 2%;
      display: grid;
      justify-items: center;
      gap: 2px;
      text-align: center;
    }
    .band {
      display: inline-flex;
      align-items: center;
      gap: var(--lu-space-2);
      font-size: clamp(24px, 8vw, 32px);
      font-weight: 600;
      line-height: 1.1;
    }
    .dot {
      width: 12px;
      height: 12px;
      flex: none;
      border-radius: 50%;
      background: var(--lu-ink-3);
    }
    .gauge.cold .dot { background: var(--zf-cold); }
    .gauge.cool .dot { background: var(--zf-cool); }
    .gauge.warm .dot { background: var(--zf-warm); }
    .gauge.hot .dot { background: var(--zf-hot); }
    .gauge.close .dot { background: var(--zf-close); }
    .reading {
      font-size: var(--lu-type-label);
      color: var(--lu-ink-2);
    }
    .trend {
      display: inline-flex;
      align-items: center;
      gap: var(--lu-space-1);
      font-size: var(--lu-type-label);
      font-weight: 500;
    }
    .trend .icon {
      width: 18px;
      height: 18px;
    }
    .hint {
      text-align: center;
      font-size: var(--lu-type-body);
      line-height: 1.45;
      overflow-wrap: anywhere;
    }

    /* Tiles */
    .tiles {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--lu-space-2);
    }
    .tile {
      display: grid;
      align-content: start;
      gap: 2px;
      min-width: 0;
      padding: var(--lu-space-3);
      border-radius: var(--lu-radius-tile);
      background: var(--lu-tile);
    }
    .tile-label {
      font-size: var(--lu-type-caption);
      color: var(--lu-ink-2);
    }
    .tile-value {
      font-size: var(--lu-type-label);
      font-weight: 600;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }

    /* Sound switch */
    .switch {
      display: flex;
      align-items: center;
      gap: var(--lu-space-3);
      width: 100%;
      min-height: 56px;
      padding: var(--lu-space-2) var(--lu-space-4);
      border: 0;
      border-radius: var(--lu-radius-row);
      background: var(--lu-tile);
      text-align: left;
      cursor: pointer;
      transition: transform var(--lu-motion-press) var(--lu-ease-press);
    }
    .switch-text {
      display: grid;
      flex: 1;
      min-width: 0;
    }
    .switch-title {
      font-size: var(--lu-type-body);
      font-weight: 500;
    }
    .switch-sub {
      font-size: var(--lu-type-label);
      color: var(--lu-ink-2);
    }
    .track {
      position: relative;
      flex: none;
      width: 48px;
      height: 28px;
      border-radius: var(--lu-radius-pill);
      background: var(--lu-track-off);
      transition: background-color var(--lu-motion-label) var(--lu-ease);
    }
    .knob {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--lu-ink);
      transition: transform var(--lu-motion-label) var(--lu-ease);
    }
    .switch[aria-checked="true"] .track {
      background: var(--lu-accent);
    }
    .switch[aria-checked="true"] .knob {
      transform: translateX(20px);
      background: var(--lu-accent-ink);
    }

    /* Near you */
    .nearby {
      display: grid;
      gap: var(--lu-space-2);
    }
    .nearby h3 {
      font-size: var(--lu-type-body);
      font-weight: 600;
    }
    .meter {
      flex: none;
      width: 48px;
      height: 6px;
      border-radius: var(--lu-radius-pill);
      background: var(--lu-track-off);
      overflow: hidden;
    }
    .meter-fill {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--lu-accent);
    }
    .dbm {
      flex: none;
      min-width: 58px;
      text-align: right;
      font-size: var(--lu-type-label);
      color: var(--lu-ink-2);
    }

    @media (max-width: 359px) {
      .meter {
        display: none;
      }
    }
  `,
];
