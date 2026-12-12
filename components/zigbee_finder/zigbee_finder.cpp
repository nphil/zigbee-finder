#include "zigbee_finder.h"

#include "esphome/core/log.h"

#ifdef USE_ESP32

#include <atomic>
#include <cmath>
#include <cstring>

#include "sdkconfig.h"
#include "esp_attr.h"
#include "esp_ieee802154.h"
#include "esp_timer.h"

#if !CONFIG_IEEE802154_ENABLED
#error "zigbee_finder needs CONFIG_IEEE802154_ENABLED (an ESP32-C6 or ESP32-H2 with the ieee802154 IDF component)"
#endif
#if defined(USE_WIFI) && CONFIG_ESP_COEX_SW_COEXIST_ENABLE
#include "esp_coexist.h"
#elif defined(USE_WIFI)
#warning "Wi-Fi software coexistence is off: Wi-Fi traffic will make the 802.15.4 radio miss frames"
#endif

namespace esphome {
namespace zigbee_finder {

static const char *const TAG = "zigbee_finder";

// ---------------------------------------------------------------------------------------------
// Radio callback side. Runs in interrupt context: it only copies a few bytes into a ring buffer
// and hands the radio's receive buffer straight back. Everything else happens in loop().
// ---------------------------------------------------------------------------------------------

namespace {

constexpr uint32_t RING_SIZE = 128;  // power of two
constexpr size_t HEADER_BYTES = 24;  // 2 FC + 1 seq + 2 PAN + 8 dst + 2 PAN + 8 src is 23

struct RxRecord {
  uint64_t t_us;
  int8_t rssi;
  uint8_t copied;  // header bytes held in `header`
  uint8_t header[HEADER_BYTES];
};

RxRecord g_ring[RING_SIZE];
std::atomic<uint32_t> g_head{0};  // next slot the radio callback writes
std::atomic<uint32_t> g_tail{0};  // next slot loop() reads
std::atomic<uint32_t> g_dropped{0};

void IRAM_ATTR on_receive_done(uint8_t *frame, esp_ieee802154_frame_info_t *info) {
  const uint32_t head = g_head.load(std::memory_order_relaxed);
  if (head - g_tail.load(std::memory_order_acquire) >= RING_SIZE) {
    g_dropped.fetch_add(1, std::memory_order_relaxed);
  } else {
    // frame[0] is the PSDU length, which counts the two bytes the radio overwrites with RSSI/LQI.
    const uint8_t len = frame[0];
    RxRecord &r = g_ring[head & (RING_SIZE - 1)];
    r.t_us = static_cast<uint64_t>(esp_timer_get_time());
    r.rssi = info->rssi;
    const size_t mac_bytes = len > 2 ? static_cast<size_t>(len - 2) : 0;
    r.copied = static_cast<uint8_t>(mac_bytes < HEADER_BYTES ? mac_bytes : HEADER_BYTES);
    memcpy(r.header, frame + 1, r.copied);
    g_head.store(head + 1, std::memory_order_release);
  }
  esp_ieee802154_receive_handle_done(frame);
}

inline uint64_t now_ms() { return static_cast<uint64_t>(esp_timer_get_time()) / 1000; }

}  // namespace

// ---------------------------------------------------------------------------------------------

void ZigbeeFinder::setup() {
  esp_ieee802154_event_cb_list_t callbacks = {};
  callbacks.rx_done_cb = on_receive_done;
  esp_err_t err = esp_ieee802154_event_callback_list_register(callbacks);
  if (err == ESP_OK)
    err = esp_ieee802154_enable();
  if (err != ESP_OK) {
    ESP_LOGE(TAG, "Could not start the 802.15.4 radio (%s)", esp_err_to_name(err));
    this->publish_status_("radio error");
    this->mark_failed();
    return;
  }
  esp_ieee802154_set_channel(this->channel_);
  // Promiscuous mode hears every frame on the channel and makes the radio stay silent: it sends no
  // acknowledgements, so it cannot disturb the Zigbee network it is listening to.
  esp_ieee802154_set_promiscuous(true);
  err = esp_ieee802154_receive();
  if (err != ESP_OK) {
    ESP_LOGE(TAG, "Could not start listening (%s)", esp_err_to_name(err));
    this->publish_status_("radio error");
    this->mark_failed();
    return;
  }
#if defined(USE_WIFI) && CONFIG_ESP_COEX_SW_COEXIST_ENABLE
  // One antenna serves Wi-Fi and 802.15.4: let the coexistence scheduler share it.
  err = esp_coex_wifi_i154_enable();
  if (err != ESP_OK)
    ESP_LOGW(TAG, "Wi-Fi/802.15.4 coexistence not enabled (%s)", esp_err_to_name(err));
#endif
  this->radio_ok_ = true;
  this->publish_target_idle_();
  this->publish_status_("idle");
  if (this->nearby_ != nullptr)
    this->nearby_->publish_state("");
  ESP_LOGI(TAG, "Listening on 802.15.4 channel %u", this->channel_);
}

void ZigbeeFinder::dump_config() {
  ESP_LOGCONFIG(TAG, "Zigbee Finder:");
  ESP_LOGCONFIG(TAG, "  Channel: %u", this->channel_);
  if (this->pan_filter_) {
    ESP_LOGCONFIG(TAG, "  PAN ID filter: 0x%04X", this->pan_id_);
  }
  ESP_LOGCONFIG(TAG, "  Smoothing: %u ms", static_cast<unsigned>(this->smoothing_ms_));
  ESP_LOGCONFIG(TAG, "  Hearing timeout: %u ms", static_cast<unsigned>(this->hearing_timeout_ms_));
  LOG_SENSOR("  ", "Target RSSI", this->rssi_);
  LOG_SENSOR("  ", "Smoothed RSSI", this->smoothed_);
  LOG_SENSOR("  ", "Last heard", this->last_heard_);
  LOG_SENSOR("  ", "Frames per minute", this->frames_per_minute_);
  LOG_TEXT_SENSOR("  ", "Status", this->status_);
  LOG_TEXT_SENSOR("  ", "Nearby", this->nearby_);
  LOG_TEXT_SENSOR("  ", "Target", this->target_);
}

void ZigbeeFinder::loop() {
  if (!this->radio_ok_)
    return;
  this->process_pending_();
  this->publish_periodic_(now_ms());
}

void ZigbeeFinder::process_pending_() {
  uint32_t tail = g_tail.load(std::memory_order_relaxed);
  const uint32_t head = g_head.load(std::memory_order_acquire);
  // Bounded per pass so a burst cannot starve the rest of the main loop.
  uint32_t budget = 64;
  while (tail != head && budget-- > 0) {
    const RxRecord &r = g_ring[tail & (RING_SIZE - 1)];
    ::zbf::MacHeader hdr;
    if (::zbf::parse_mac_header(r.header, r.copied, hdr))
      this->handle_frame_(hdr, r.rssi, r.t_us / 1000);
    tail++;
    g_tail.store(tail, std::memory_order_release);
  }
}

void ZigbeeFinder::handle_frame_(const ::zbf::MacHeader &hdr, int8_t rssi, uint64_t t_ms) {
  if (hdr.src.mode != ::zbf::ADDR_SHORT && hdr.src.mode != ::zbf::ADDR_EXTENDED)
    return;  // an acknowledgement or similar: no sender to attribute it to
  if (this->pan_filter_) {
    uint16_t pan;
    if (::zbf::source_pan(hdr, pan) && pan != this->pan_id_)
      return;  // another network on the same channel
  }
  this->sources_.on_frame(hdr.src, rssi, t_ms);
  if (this->active_ && this->target_addr_.matches(hdr.src)) {
    this->stats_.on_frame(t_ms, rssi, static_cast<float>(this->smoothing_ms_) / 1000.0f);
    this->raw_dirty_ = true;
  }
}

void ZigbeeFinder::publish_periodic_(uint64_t t_ms) {
  // A new reading goes out at most five times a second: a router can send far more than that.
  if (this->raw_dirty_ && t_ms - this->last_raw_publish_ms_ >= 200) {
    this->raw_dirty_ = false;
    this->last_raw_publish_ms_ = t_ms;
    if (this->rssi_ != nullptr)
      this->rssi_->publish_state(this->stats_.raw());
    if (this->smoothed_ != nullptr)
      this->smoothed_->publish_state(this->stats_.smoothed());
    this->publish_status_(this->stats_.status(t_ms, this->hearing_timeout_ms_));
  }

  if (t_ms - this->last_slow_publish_ms_ < 1000)
    return;
  this->last_slow_publish_ms_ = t_ms;

  const uint32_t dropped = g_dropped.load(std::memory_order_relaxed);
  if (dropped != this->dropped_reported_) {
    ESP_LOGW(TAG, "Dropped %u frames: the main loop was too busy to read them", static_cast<unsigned>(dropped - this->dropped_reported_));
    this->dropped_reported_ = dropped;
  }

  if (this->active_) {
    if (this->last_heard_ != nullptr)
      this->last_heard_->publish_state(this->stats_.seconds_since(t_ms));
    if (this->frames_per_minute_ != nullptr)
      this->frames_per_minute_->publish_state(this->stats_.frames_per_minute(t_ms));
    this->publish_status_(this->stats_.status(t_ms, this->hearing_timeout_ms_));
  }

  if (this->nearby_ != nullptr) {
    // 8 sources of up to 22 characters stay well inside a state's 255 characters.
    std::string nearby = this->sources_.format_loudest(t_ms, 8, 250);
    if (nearby != this->published_nearby_) {
      this->published_nearby_ = nearby;
      this->nearby_->publish_state(nearby);
    }
  }
}

void ZigbeeFinder::publish_status_(const char *status) {
  if (this->published_status_ != nullptr && strcmp(status, this->published_status_) == 0)
    return;
  this->published_status_ = status;
  if (this->status_ != nullptr)
    this->status_->publish_state(status);
}

void ZigbeeFinder::publish_target_idle_() {
  if (this->target_ != nullptr)
    this->target_->publish_state("none");
}

void ZigbeeFinder::describe_target_(char *buf, size_t size) const {
  int n = 0;
  if (this->target_addr_.has_short)
    n += snprintf(buf + n, size - n, "0x%04X", static_cast<unsigned>(this->target_addr_.short_addr));
  if (this->target_addr_.has_ext) {
    snprintf(buf + n, size - n, "%s0x%016llx", n > 0 ? "," : "",
             static_cast<unsigned long long>(this->target_addr_.ext_addr));
  }
}

void ZigbeeFinder::publish_target_text_() {
  if (this->target_ == nullptr)
    return;
  char buf[48];
  this->describe_target_(buf, sizeof buf);
  this->target_->publish_state(buf);
}

bool ZigbeeFinder::track(const std::string &a, const std::string &b) {
  ::zbf::Target t;
  if (!::zbf::make_target(a, b, t)) {
    ESP_LOGW(TAG, "track: '%s' / '%s' is not a short (0xFBB8) or IEEE (16 hex digits) address", a.c_str(), b.c_str());
    return false;
  }
  const uint64_t t_ms = now_ms();
  this->target_addr_ = t;
  this->active_ = true;
  this->stats_.reset(t_ms);
  this->raw_dirty_ = false;
  if (this->rssi_ != nullptr)
    this->rssi_->publish_state(NAN);
  if (this->smoothed_ != nullptr)
    this->smoothed_->publish_state(NAN);
  if (this->last_heard_ != nullptr)
    this->last_heard_->publish_state(NAN);
  if (this->frames_per_minute_ != nullptr)
    this->frames_per_minute_->publish_state(0);
  this->publish_target_text_();
  this->publish_status_("listening");
  char buf[48];
  this->describe_target_(buf, sizeof buf);
  ESP_LOGI(TAG, "Tracking %s", buf);
  return true;
}

void ZigbeeFinder::stop() {
  if (!this->active_)
    return;
  this->active_ = false;
  this->target_addr_ = ::zbf::Target{};
  this->raw_dirty_ = false;
  if (this->rssi_ != nullptr)
    this->rssi_->publish_state(NAN);
  if (this->smoothed_ != nullptr)
    this->smoothed_->publish_state(NAN);
  if (this->last_heard_ != nullptr)
    this->last_heard_->publish_state(NAN);
  if (this->frames_per_minute_ != nullptr)
    this->frames_per_minute_->publish_state(NAN);
  this->publish_target_idle_();
  this->publish_status_("idle");
  ESP_LOGI(TAG, "Stopped tracking");
}

}  // namespace zigbee_finder
}  // namespace esphome

#endif  // USE_ESP32
