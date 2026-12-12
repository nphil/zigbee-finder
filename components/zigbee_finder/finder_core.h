#pragma once

// The finder's bookkeeping, with no ESP-IDF or ESPHome dependencies so it can be unit-tested on a
// normal computer (tests/host): target addresses, signal smoothing, frame rate, and the "loudest
// nearby" ranking. All times are milliseconds on one monotonic clock.

#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <string>

#include "mac_frame.h"

namespace zbf {

// ---------------------------------------------------------------------------------------------
// Target address
// ---------------------------------------------------------------------------------------------

struct Target {
  bool has_short{false};
  uint16_t short_addr{0};
  bool has_ext{false};
  uint64_t ext_addr{0};

  bool any() const { return this->has_short || this->has_ext; }

  /// True when `src` (the MAC source of a received frame) is this device, by whichever address
  /// the frame happens to use.
  bool matches(const MacAddress &src) const {
    if (src.mode == ADDR_SHORT)
      return this->has_short && src.short_addr == this->short_addr;
    if (src.mode == ADDR_EXTENDED)
      return this->has_ext && src.ext_addr == this->ext_addr;
    return false;
  }
};

/// Read one address string: "0xFBB8" / "fbb8" (short) or "0xa4c138805a75ffff" / "a4:c1:..." (IEEE).
/// The length decides which: 1-4 hex digits is a short address, exactly 16 an IEEE address.
/// Returns 0 for empty input (nothing given), 2 for short, 8 for IEEE, -1 for anything else.
inline int parse_address_text(const std::string &text, uint16_t &short_addr, uint64_t &ext_addr) {
  uint64_t value = 0;
  int digits = 0;
  size_t i = 0;
  while (i < text.size() && (text[i] == ' ' || text[i] == '\t'))
    i++;
  if (i + 1 < text.size() && text[i] == '0' && (text[i + 1] == 'x' || text[i + 1] == 'X'))
    i += 2;
  for (; i < text.size(); i++) {
    const char c = text[i];
    int v;
    if (c >= '0' && c <= '9')
      v = c - '0';
    else if (c >= 'a' && c <= 'f')
      v = c - 'a' + 10;
    else if (c >= 'A' && c <= 'F')
      v = c - 'A' + 10;
    else if (c == ':' || c == '-' || c == ' ' || c == '\t' || c == '\r' || c == '\n')
      continue;
    else
      return -1;
    if (digits >= 16)
      return -1;
    value = (value << 4) | static_cast<uint64_t>(v);
    digits++;
  }
  if (digits == 0)
    return 0;
  if (digits <= 4) {
    short_addr = static_cast<uint16_t>(value);
    return 2;
  }
  if (digits == 16) {
    ext_addr = value;
    return 8;
  }
  return -1;
}

/// Build a target from the two strings the `track` action receives. Each string may hold either
/// kind of address (the card sends the short one first and the IEEE one second), and either may
/// be empty. Returns false when nothing usable was given or a string is not an address.
inline bool make_target(const std::string &a, const std::string &b, Target &out) {
  Target t;
  for (const std::string *s : {&a, &b}) {
    uint16_t sh = 0;
    uint64_t ex = 0;
    switch (parse_address_text(*s, sh, ex)) {
      case 0:
        break;
      case 2:
        t.has_short = true;
        t.short_addr = sh;
        break;
      case 8:
        t.has_ext = true;
        t.ext_addr = ex;
        break;
      default:
        return false;
    }
  }
  if (!t.any())
    return false;
  out = t;
  return true;
}

// ---------------------------------------------------------------------------------------------
// Signal of the tracked device
// ---------------------------------------------------------------------------------------------

class TargetStats {
 public:
  static constexpr uint32_t WINDOW_S = 60;
  // A burst of frames (a router relaying) must still move the average, so a sample never counts
  // for less than this share however close it is to the last one.
  static constexpr float MIN_ALPHA = 0.15f;

  void reset(uint64_t now_ms) {
    this->started_ms_ = now_ms;
    this->heard_ = false;
    this->raw_ = 0;
    this->smoothed_ = 0;
    this->last_ms_ = 0;
    this->frames_ = 0;
    this->buckets_.fill(Bucket{});
  }

  /// Record one frame the target sent. `tau_s` is the smoothing time constant in seconds.
  void on_frame(uint64_t now_ms, int8_t rssi, float tau_s) {
    if (!this->heard_) {
      this->smoothed_ = rssi;
    } else {
      const float dt = static_cast<float>(now_ms - this->last_ms_) / 1000.0f;
      float alpha = tau_s > 0 ? 1.0f - std::exp(-dt / tau_s) : 1.0f;
      if (alpha < MIN_ALPHA)
        alpha = MIN_ALPHA;
      this->smoothed_ += alpha * (static_cast<float>(rssi) - this->smoothed_);
    }
    this->heard_ = true;
    this->raw_ = rssi;
    this->last_ms_ = now_ms;
    this->frames_++;
    const uint32_t sec = static_cast<uint32_t>(now_ms / 1000);
    Bucket &b = this->buckets_[sec % WINDOW_S];
    if (b.second != sec || !b.used) {
      b.second = sec;
      b.count = 0;
      b.used = true;
    }
    b.count++;
  }

  bool heard() const { return this->heard_; }
  int8_t raw() const { return this->raw_; }
  float smoothed() const { return this->smoothed_; }
  uint32_t frames() const { return this->frames_; }

  /// Seconds since the target was last heard, or NaN when it has not been heard yet.
  float seconds_since(uint64_t now_ms) const {
    if (!this->heard_)
      return NAN;
    return static_cast<float>(now_ms - this->last_ms_) / 1000.0f;
  }

  /// Frames per minute over the last minute. For the first minute the count is scaled up to a full
  /// minute, but never from less than 10 s of listening, so one early frame is not read as a rate.
  float frames_per_minute(uint64_t now_ms) const {
    const uint32_t now_s = static_cast<uint32_t>(now_ms / 1000);
    uint32_t total = 0;
    for (const Bucket &b : this->buckets_) {
      if (b.used && now_s - b.second < WINDOW_S)
        total += b.count;
    }
    float listened = static_cast<float>(now_ms - this->started_ms_) / 1000.0f;
    if (listened > WINDOW_S)
      listened = WINDOW_S;
    if (listened < 10.0f)
      listened = 10.0f;
    return static_cast<float>(total) * 60.0f / listened;
  }

  /// "hearing" while the target was heard within `timeout_ms`, otherwise "listening".
  const char *status(uint64_t now_ms, uint32_t timeout_ms) const {
    if (this->heard_ && now_ms - this->last_ms_ <= timeout_ms)
      return "hearing";
    return "listening";
  }

 private:
  struct Bucket {
    uint32_t second{0};
    uint16_t count{0};
    bool used{false};
  };
  std::array<Bucket, WINDOW_S> buckets_{};
  uint64_t started_ms_{0};
  uint64_t last_ms_{0};
  uint32_t frames_{0};
  float smoothed_{0};
  int8_t raw_{0};
  bool heard_{false};
};

// ---------------------------------------------------------------------------------------------
// Everything heard nearby
// ---------------------------------------------------------------------------------------------

class SourceTable {
 public:
  static constexpr size_t CAPACITY = 96;
  static constexpr uint32_t WINDOW_MS = 60000;
  static constexpr float ALPHA = 0.4f;

  void clear() { this->entries_.fill(Entry{}); }

  /// Note one frame sent by `src`. A full table makes room by dropping the source heard longest ago.
  void on_frame(const MacAddress &src, int8_t rssi, uint64_t now_ms) {
    if (src.mode != ADDR_SHORT && src.mode != ADDR_EXTENDED)
      return;
    const bool ext = src.mode == ADDR_EXTENDED;
    const uint64_t key = ext ? src.ext_addr : src.short_addr;
    Entry *free_slot = nullptr;
    Entry *oldest = nullptr;
    for (Entry &e : this->entries_) {
      if (!e.used) {
        if (!free_slot)
          free_slot = &e;
        continue;
      }
      if (e.ext == ext && e.key == key) {
        e.ema += ALPHA * (static_cast<float>(rssi) - e.ema);
        e.last_ms = now_ms;
        return;
      }
      if (!oldest || e.last_ms < oldest->last_ms)
        oldest = &e;
    }
    Entry *slot = free_slot ? free_slot : oldest;
    slot->used = true;
    slot->ext = ext;
    slot->key = key;
    slot->ema = rssi;
    slot->last_ms = now_ms;
  }

  /// "0xFBB8:-52,0x0000:-60": the loudest sources heard in the last minute, strongest first, at
  /// most `max_items`, and never longer than `max_len` characters.
  std::string format_loudest(uint64_t now_ms, size_t max_items, size_t max_len) const {
    std::array<const Entry *, 16> top{};
    if (max_items > top.size())
      max_items = top.size();
    size_t n = 0;
    for (const Entry &e : this->entries_) {
      if (!e.used || now_ms - e.last_ms > WINDOW_MS)
        continue;
      // Insert into the short list, strongest first; later heard wins a tie.
      size_t pos = n < max_items ? n : max_items;
      while (pos > 0 && stronger(e, *top[pos - 1])) {
        if (pos < max_items)
          top[pos] = top[pos - 1];
        pos--;
      }
      if (pos < max_items) {
        top[pos] = &e;
        if (n < max_items)
          n++;
      }
    }
    std::string out;
    for (size_t i = 0; i < n; i++) {
      char item[40];
      const Entry &e = *top[i];
      int w;
      if (e.ext) {
        w = snprintf(item, sizeof item, "0x%016llx:%d", static_cast<unsigned long long>(e.key),
                     static_cast<int>(std::lround(e.ema)));
      } else {
        w = snprintf(item, sizeof item, "0x%04X:%d", static_cast<unsigned>(e.key),
                     static_cast<int>(std::lround(e.ema)));
      }
      if (w < 0)
        break;
      const size_t add = static_cast<size_t>(w) + (out.empty() ? 0 : 1);
      if (out.size() + add > max_len)
        break;
      if (!out.empty())
        out += ',';
      out += item;
    }
    return out;
  }

 private:
  struct Entry {
    uint64_t key{0};
    uint64_t last_ms{0};
    float ema{0};
    bool ext{false};
    bool used{false};
  };

  static bool stronger(const Entry &a, const Entry &b) {
    if (a.ema != b.ema)
      return a.ema > b.ema;
    return a.last_ms > b.last_ms;
  }

  std::array<Entry, CAPACITY> entries_{};
};

}  // namespace zbf
