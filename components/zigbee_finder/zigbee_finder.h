#pragma once

#include "esphome/core/component.h"
#include "esphome/core/automation.h"
#include "esphome/core/defines.h"
#include "esphome/components/sensor/sensor.h"
#include "esphome/components/text_sensor/text_sensor.h"

#include "finder_core.h"

#include <string>

namespace esphome {
namespace zigbee_finder {

/// Listens to the 802.15.4 radio in promiscuous mode and measures how loudly one chosen Zigbee
/// device (the target) is heard, using only frames the target itself transmitted.
class ZigbeeFinder : public Component {
 public:
  void setup() override;
  void loop() override;
  void dump_config() override;
  float get_setup_priority() const override { return setup_priority::AFTER_WIFI; }

  void set_channel(uint8_t channel) { this->channel_ = channel; }
  void set_pan_id(uint16_t pan_id) {
    this->pan_filter_ = true;
    this->pan_id_ = pan_id;
  }
  void set_smoothing(uint32_t ms) { this->smoothing_ms_ = ms; }
  void set_hearing_timeout(uint32_t ms) { this->hearing_timeout_ms_ = ms; }

  void set_rssi_sensor(sensor::Sensor *s) { this->rssi_ = s; }
  void set_smoothed_rssi_sensor(sensor::Sensor *s) { this->smoothed_ = s; }
  void set_last_heard_sensor(sensor::Sensor *s) { this->last_heard_ = s; }
  void set_frames_per_minute_sensor(sensor::Sensor *s) { this->frames_per_minute_ = s; }
  void set_status_text_sensor(text_sensor::TextSensor *s) { this->status_ = s; }
  void set_nearby_text_sensor(text_sensor::TextSensor *s) { this->nearby_ = s; }
  void set_target_text_sensor(text_sensor::TextSensor *s) { this->target_ = s; }

  /// Start tracking. Each string may be a short address ("0xFBB8") or an IEEE address (16 hex
  /// digits); either may be empty. Returns false (and keeps the old target) when neither is usable.
  bool track(const std::string &a, const std::string &b);
  void stop();

 protected:
  void process_pending_();
  void handle_frame_(const ::zbf::MacHeader &hdr, int8_t rssi, uint64_t now_ms);
  void publish_periodic_(uint64_t now_ms);
  void publish_status_(const char *status);
  void describe_target_(char *buf, size_t size) const;
  void publish_target_text_();
  void publish_target_idle_();

  uint8_t channel_{25};
  bool pan_filter_{false};
  uint16_t pan_id_{0};
  uint32_t smoothing_ms_{4000};
  uint32_t hearing_timeout_ms_{60000};

  sensor::Sensor *rssi_{nullptr};
  sensor::Sensor *smoothed_{nullptr};
  sensor::Sensor *last_heard_{nullptr};
  sensor::Sensor *frames_per_minute_{nullptr};
  text_sensor::TextSensor *status_{nullptr};
  text_sensor::TextSensor *nearby_{nullptr};
  text_sensor::TextSensor *target_{nullptr};

  bool radio_ok_{false};
  bool active_{false};
  ::zbf::Target target_addr_;
  ::zbf::TargetStats stats_;
  ::zbf::SourceTable sources_;

  // What was last published, so unchanged values are not sent again.
  const char *published_status_{nullptr};
  std::string published_nearby_;
  uint64_t last_slow_publish_ms_{0};
  uint64_t last_raw_publish_ms_{0};
  bool raw_dirty_{false};
  uint32_t dropped_reported_{0};
};

template<typename... Ts> class TrackAction : public Action<Ts...>, public Parented<ZigbeeFinder> {
 public:
  TEMPLATABLE_VALUE(std::string, short_address)
  TEMPLATABLE_VALUE(std::string, ieee_address)

  void play(const Ts &...x) override {
    const std::string a = this->short_address_.value(x...);
    const std::string b = this->ieee_address_.value(x...);
    this->parent_->track(a, b);
  }
};

template<typename... Ts> class StopAction : public Action<Ts...>, public Parented<ZigbeeFinder> {
 public:
  void play(const Ts &...x) override { this->parent_->stop(); }
};

}  // namespace zigbee_finder
}  // namespace esphome
