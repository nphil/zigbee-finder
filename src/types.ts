/** The slice of Home Assistant's frontend objects this card uses. */

export interface HassEntityState {
  state: string;
  attributes: Record<string, unknown>;
  last_updated: string;
  last_changed: string;
}

export interface HassArea {
  area_id: string;
  name: string;
}

export interface HassDevice {
  id: string;
  name?: string | null;
  name_by_user?: string | null;
  area_id?: string | null;
  identifiers?: Array<[string, string]>;
}

export interface HomeAssistant {
  states: Record<string, HassEntityState>;
  services: Record<string, Record<string, unknown>>;
  areas?: Record<string, HassArea>;
  devices?: Record<string, HassDevice>;
  connection: {
    subscribeMessage<T>(callback: (message: T) => void, subscribeMessage: Record<string, unknown>): Promise<() => void>;
  };
  callService(domain: string, service: string, data?: Record<string, unknown>): Promise<unknown>;
  callWS<T>(message: Record<string, unknown>): Promise<T>;
}

export interface ZigbeeFinderCardConfig {
  type: string;
  /** Entity name prefix of the finder (the part between `sensor.` and `_target_rssi`). Found automatically when left out. */
  prefix?: string;
  /** Card title. Defaults to "Zigbee Finder". */
  title?: string;
}

/** A device from Zigbee2MQTT's `bridge/devices` list, reduced to what the card needs. */
export interface Z2MDevice {
  ieee: string; // "0xa4c138805a75ffff", lower case
  nwk: number; // short (network) address
  name: string; // Zigbee2MQTT friendly name
  type: "Coordinator" | "Router" | "EndDevice" | "GreenPower" | "Unknown";
  sleepy: boolean; // a battery end device: it only speaks when it has something to say
  vendor: string;
  model: string;
  description: string;
  area: string; // Home Assistant area name, "" when unknown
}

/** One entry of the finder's "near you" list. */
export interface NearbyEntry {
  nwk?: number;
  ieee?: string;
  rssi: number;
}

/** The address(es) the finder is currently tracking. */
export interface TargetAddress {
  nwk?: number;
  ieee?: string;
}
