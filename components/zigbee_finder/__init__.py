"""Zigbee Finder: measure how loudly one Zigbee device is heard by a passive 802.15.4 sniffer.

The radio only listens. It never transmits and never joins the network, so it works on any
ESP32-C6 or ESP32-H2 (the chips with an 802.15.4 radio) next to a running Zigbee network.
"""

from esphome import automation
import esphome.codegen as cg
from esphome.components import sensor, text_sensor
from esphome.components.esp32 import (
    add_idf_sdkconfig_option,
    include_builtin_idf_component,
    only_on_variant,
    request_software_coexistence,
)
from esphome.components.esp32.const import VARIANT_ESP32C6, VARIANT_ESP32H2
import esphome.config_validation as cv
from esphome.const import (
    CONF_ID,
    DEVICE_CLASS_DURATION,
    DEVICE_CLASS_SIGNAL_STRENGTH,
    ENTITY_CATEGORY_DIAGNOSTIC,
    STATE_CLASS_MEASUREMENT,
    UNIT_DECIBEL_MILLIWATT,
    UNIT_SECOND,
)
from esphome.core import CORE

CODEOWNERS = ["@nphil"]
DEPENDENCIES = ["esp32"]
AUTO_LOAD = ["sensor", "text_sensor"]

CONF_CHANNEL = "channel"
CONF_PAN_ID = "pan_id"
CONF_SMOOTHING = "smoothing"
CONF_HEARING_TIMEOUT = "hearing_timeout"
CONF_SHORT_ADDRESS = "short_address"
CONF_IEEE_ADDRESS = "ieee_address"

CONF_RSSI = "rssi"
CONF_SMOOTHED_RSSI = "smoothed_rssi"
CONF_LAST_HEARD = "last_heard"
CONF_FRAMES_PER_MINUTE = "frames_per_minute"
CONF_STATUS = "status"
CONF_NEARBY = "nearby"
CONF_TARGET = "target"

zigbee_finder_ns = cg.esphome_ns.namespace("zigbee_finder")
ZigbeeFinder = zigbee_finder_ns.class_("ZigbeeFinder", cg.Component)
TrackAction = zigbee_finder_ns.class_("TrackAction", automation.Action)
StopAction = zigbee_finder_ns.class_("StopAction", automation.Action)


def _rssi_schema(decimals):
    return sensor.sensor_schema(
        unit_of_measurement=UNIT_DECIBEL_MILLIWATT,
        accuracy_decimals=decimals,
        device_class=DEVICE_CLASS_SIGNAL_STRENGTH,
        state_class=STATE_CLASS_MEASUREMENT,
        icon="mdi:signal",
    )


CONFIG_SCHEMA = cv.All(
    cv.Schema(
        {
            cv.GenerateID(): cv.declare_id(ZigbeeFinder),
            cv.Optional(CONF_CHANNEL, default=25): cv.int_range(min=11, max=26),
            cv.Optional(CONF_PAN_ID): cv.hex_uint16_t,
            cv.Optional(
                CONF_SMOOTHING, default="4s"
            ): cv.positive_time_period_milliseconds,
            cv.Optional(
                CONF_HEARING_TIMEOUT, default="60s"
            ): cv.positive_time_period_milliseconds,
            cv.Optional(CONF_RSSI): _rssi_schema(0),
            cv.Optional(CONF_SMOOTHED_RSSI): _rssi_schema(1),
            cv.Optional(CONF_LAST_HEARD): sensor.sensor_schema(
                unit_of_measurement=UNIT_SECOND,
                accuracy_decimals=0,
                device_class=DEVICE_CLASS_DURATION,
                state_class=STATE_CLASS_MEASUREMENT,
                icon="mdi:timer-sand",
            ),
            cv.Optional(CONF_FRAMES_PER_MINUTE): sensor.sensor_schema(
                accuracy_decimals=1,
                state_class=STATE_CLASS_MEASUREMENT,
                icon="mdi:chart-line",
            ),
            cv.Optional(CONF_STATUS): text_sensor.text_sensor_schema(
                icon="mdi:radar"
            ),
            cv.Optional(CONF_NEARBY): text_sensor.text_sensor_schema(
                icon="mdi:access-point-network",
                entity_category=ENTITY_CATEGORY_DIAGNOSTIC,
            ),
            cv.Optional(CONF_TARGET): text_sensor.text_sensor_schema(
                icon="mdi:target",
                entity_category=ENTITY_CATEGORY_DIAGNOSTIC,
            ),
        }
    ).extend(cv.COMPONENT_SCHEMA),
    cv.only_on_esp32,
    cv.only_with_framework("esp-idf"),
    only_on_variant(supported=[VARIANT_ESP32C6, VARIANT_ESP32H2]),
)

_SENSORS = (
    (CONF_RSSI, "set_rssi_sensor"),
    (CONF_SMOOTHED_RSSI, "set_smoothed_rssi_sensor"),
    (CONF_LAST_HEARD, "set_last_heard_sensor"),
    (CONF_FRAMES_PER_MINUTE, "set_frames_per_minute_sensor"),
)
_TEXT_SENSORS = (
    (CONF_STATUS, "set_status_text_sensor"),
    (CONF_NEARBY, "set_nearby_text_sensor"),
    (CONF_TARGET, "set_target_text_sensor"),
)


async def to_code(config):
    var = cg.new_Pvariable(config[CONF_ID])
    await cg.register_component(var, config)

    cg.add(var.set_channel(config[CONF_CHANNEL]))
    if CONF_PAN_ID in config:
        cg.add(var.set_pan_id(config[CONF_PAN_ID]))
    cg.add(var.set_smoothing(config[CONF_SMOOTHING]))
    cg.add(var.set_hearing_timeout(config[CONF_HEARING_TIMEOUT]))

    for key, setter in _SENSORS:
        if key in config:
            sens = await sensor.new_sensor(config[key])
            cg.add(getattr(var, setter)(sens))
    for key, setter in _TEXT_SENSORS:
        if key in config:
            sens = await text_sensor.new_text_sensor(config[key])
            cg.add(getattr(var, setter)(sens))

    # ESPHome leaves these ESP-IDF parts out of the build unless a component asks for them.
    include_builtin_idf_component("ieee802154")
    include_builtin_idf_component("esp_hal_ieee802154")
    include_builtin_idf_component("esp_phy")
    add_idf_sdkconfig_option("CONFIG_IEEE802154_ENABLED", True)
    if "wifi" in CORE.config:
        # The antenna is shared with Wi-Fi, so the coexistence scheduler must be on.
        request_software_coexistence()


TRACK_SCHEMA = cv.Schema(
    {
        cv.GenerateID(): cv.use_id(ZigbeeFinder),
        cv.Optional(CONF_SHORT_ADDRESS): cv.templatable(cv.string),
        cv.Optional(CONF_IEEE_ADDRESS): cv.templatable(cv.string),
    }
)


@automation.register_action(
    "zigbee_finder.track", TrackAction, TRACK_SCHEMA, synchronous=True
)
async def track_to_code(config, action_id, template_arg, args):
    paren = await cg.get_variable(config[CONF_ID])
    var = cg.new_Pvariable(action_id, template_arg)
    await cg.register_parented(var, paren)
    for key, setter in (
        (CONF_SHORT_ADDRESS, "set_short_address"),
        (CONF_IEEE_ADDRESS, "set_ieee_address"),
    ):
        if key in config:
            template_ = await cg.templatable(config[key], args, cg.std_string)
            cg.add(getattr(var, setter)(template_))
    return var


@automation.register_action(
    "zigbee_finder.stop",
    StopAction,
    automation.maybe_simple_id({cv.GenerateID(): cv.use_id(ZigbeeFinder)}),
    synchronous=True,
)
async def stop_to_code(config, action_id, template_arg, args):
    paren = await cg.get_variable(config[CONF_ID])
    var = cg.new_Pvariable(action_id, template_arg)
    await cg.register_parented(var, paren)
    return var
