#pragma once

// IEEE 802.15.4 MAC header parser. Plain C++ with no ESP-IDF or ESPHome dependencies, so the same
// file is unit-tested on a normal computer (tests/host).
//
// Only the plaintext MAC header is read: frame control, sequence number, PAN IDs and addresses.
// Zigbee encrypts the payload above this layer, so the sender of a frame is always visible.

#include <cstddef>
#include <cstdint>

namespace zbf {

enum MacFrameType : uint8_t {
  FRAME_BEACON = 0,
  FRAME_DATA = 1,
  FRAME_ACK = 2,
  FRAME_COMMAND = 3,
};

enum MacAddrMode : uint8_t {
  ADDR_NONE = 0,
  ADDR_SHORT = 2,
  ADDR_EXTENDED = 3,
};

struct MacAddress {
  uint8_t mode{ADDR_NONE};  // ADDR_NONE when the frame carries no such address
  bool has_pan{false};      // the PAN ID for this address is present in the header
  uint16_t pan{0};
  uint16_t short_addr{0};  // valid when mode == ADDR_SHORT
  uint64_t ext_addr{0};    // valid when mode == ADDR_EXTENDED; 0xa4c138805a75ffff style, most significant byte first
};

struct MacHeader {
  uint8_t type{0};
  uint8_t version{0};  // 0 = 802.15.4-2003, 1 = 2006, 2 = 2015
  bool security{false};
  bool pending{false};
  bool ack_request{false};
  bool pan_compression{false};
  bool seq_suppressed{false};
  bool has_seq{false};
  uint8_t seq{0};
  MacAddress dst;
  MacAddress src;
  size_t address_end{0};  // offset of the first byte after the addressing fields
};

namespace detail {

inline uint16_t rd16(const uint8_t *p) { return static_cast<uint16_t>(p[0] | (p[1] << 8)); }

inline uint64_t rd64(const uint8_t *p) {
  uint64_t v = 0;
  for (int i = 7; i >= 0; i--)
    v = (v << 8) | p[i];
  return v;
}

// Which PAN IDs the header carries, by frame version. 2003/2006 frames: the destination PAN is
// present whenever there is a destination address, and PAN ID compression drops the source PAN
// when both addresses exist (intra-PAN). 2015 frames use the table 7-6 rules of the standard.
inline void pan_presence(uint8_t version, uint8_t dst_mode, uint8_t src_mode, bool compression, bool &dst_pan,
                         bool &src_pan) {
  const bool dst = dst_mode != ADDR_NONE;
  const bool src = src_mode != ADDR_NONE;
  if (version < 2) {
    dst_pan = dst;
    src_pan = src && !(compression && dst);
    return;
  }
  if (!dst && !src) {
    dst_pan = compression;
    src_pan = false;
  } else if (!dst) {
    dst_pan = false;
    src_pan = !compression;
  } else if (!src) {
    dst_pan = !compression;
    src_pan = false;
  } else if (dst_mode == ADDR_EXTENDED && src_mode == ADDR_EXTENDED) {
    dst_pan = !compression;
    src_pan = false;
  } else {
    dst_pan = true;
    src_pan = !compression;
  }
}

}  // namespace detail

/// Parse the MAC header at the start of `buf` (the PSDU without its length byte), of which `len`
/// bytes are available. Returns false for a frame that cannot give a trustworthy answer: too
/// short, a reserved address mode or frame version, or a frame type whose control field has a
/// different layout (multipurpose, fragment, extended). Frames with no source address (an
/// immediate ACK, for example) parse successfully and report `src.mode == ADDR_NONE`.
inline bool parse_mac_header(const uint8_t *buf, size_t len, MacHeader &h) {
  h = MacHeader{};
  if (buf == nullptr || len < 2)
    return false;
  const uint16_t fc = detail::rd16(buf);
  h.type = fc & 0x07;
  h.security = (fc >> 3) & 1;
  h.pending = (fc >> 4) & 1;
  h.ack_request = (fc >> 5) & 1;
  h.pan_compression = (fc >> 6) & 1;
  const uint8_t dst_mode = (fc >> 10) & 3;
  h.version = (fc >> 12) & 3;
  const uint8_t src_mode = (fc >> 14) & 3;
  if (h.type > FRAME_COMMAND)
    return false;
  if (h.version == 3 || dst_mode == 1 || src_mode == 1)
    return false;
  h.seq_suppressed = h.version == 2 && ((fc >> 8) & 1);

  size_t i = 2;
  h.has_seq = !h.seq_suppressed;
  if (h.has_seq) {
    if (len < i + 1)
      return false;
    h.seq = buf[i++];
  }

  bool dst_pan = false, src_pan = false;
  detail::pan_presence(h.version, dst_mode, src_mode, h.pan_compression, dst_pan, src_pan);

  if (dst_pan) {
    if (len < i + 2)
      return false;
    h.dst.has_pan = true;
    h.dst.pan = detail::rd16(buf + i);
    i += 2;
  }
  h.dst.mode = dst_mode;
  if (dst_mode == ADDR_SHORT) {
    if (len < i + 2)
      return false;
    h.dst.short_addr = detail::rd16(buf + i);
    i += 2;
  } else if (dst_mode == ADDR_EXTENDED) {
    if (len < i + 8)
      return false;
    h.dst.ext_addr = detail::rd64(buf + i);
    i += 8;
  }

  if (src_pan) {
    if (len < i + 2)
      return false;
    h.src.has_pan = true;
    h.src.pan = detail::rd16(buf + i);
    i += 2;
  }
  h.src.mode = src_mode;
  if (src_mode == ADDR_SHORT) {
    if (len < i + 2)
      return false;
    h.src.short_addr = detail::rd16(buf + i);
    i += 2;
  } else if (src_mode == ADDR_EXTENDED) {
    if (len < i + 8)
      return false;
    h.src.ext_addr = detail::rd64(buf + i);
    i += 8;
  }

  // Intra-PAN: the source shares the destination's PAN when it carries none of its own.
  if (src_mode != ADDR_NONE && !h.src.has_pan && h.dst.has_pan) {
    h.src.pan = h.dst.pan;
  }
  h.address_end = i;
  return true;
}

/// The PAN ID the sender belongs to, or false when the header names none.
inline bool source_pan(const MacHeader &h, uint16_t &pan) {
  if (h.src.mode == ADDR_NONE)
    return false;
  if (h.src.has_pan || h.dst.has_pan) {
    pan = h.src.pan;
    return true;
  }
  return false;
}

}  // namespace zbf
