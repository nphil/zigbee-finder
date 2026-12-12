// Host-side tests for the parts of the component that do not touch the radio. Build and run with
// `make -C tests/host` (CXX defaults to c++; `make CXX="zig c++"` also works).

#include <cmath>
#include <cstdio>
#include <cstring>
#include <initializer_list>
#include <string>
#include <vector>

#include "../../components/zigbee_finder/finder_core.h"
#include "../../components/zigbee_finder/mac_frame.h"

using namespace zbf;

static int g_checks = 0;
static int g_failures = 0;

#define CHECK(cond)                                                       \
  do {                                                                    \
    g_checks++;                                                           \
    if (!(cond)) {                                                        \
      g_failures++;                                                       \
      printf("FAIL %s:%d  %s\n", __FILE__, __LINE__, #cond);              \
    }                                                                     \
  } while (0)

#define CHECK_EQ(a, b)                                                    \
  do {                                                                    \
    g_checks++;                                                           \
    if (!((a) == (b))) {                                                  \
      g_failures++;                                                       \
      printf("FAIL %s:%d  %s == %s\n", __FILE__, __LINE__, #a, #b);       \
    }                                                                     \
  } while (0)

using Bytes = std::vector<uint8_t>;

static bool parse(const Bytes &b, MacHeader &h) { return parse_mac_header(b.data(), b.size(), h); }

// IEEE address a4:c1:38:80:5a:75:ff:ff as sent on air (least significant byte first).
static const Bytes EXT_ON_AIR = {0xff, 0xff, 0x75, 0x5a, 0x80, 0x38, 0xc1, 0xa4};
static const uint64_t EXT_VALUE = 0xa4c138805a75ffffULL;

static Bytes cat(std::initializer_list<Bytes> parts) {
  Bytes out;
  for (const Bytes &p : parts)
    out.insert(out.end(), p.begin(), p.end());
  return out;
}

// ---- MAC header parsing ----------------------------------------------------------------------

static void test_zigbee_data_frame() {
  // 0x8861: data, ack request, PAN ID compression, short destination, short source, version 0.
  const Bytes f = {0x61, 0x88, 0x2a, 0xc2, 0xbf, 0x00, 0x00, 0xb8, 0xfb, 0x09, 0x00};
  MacHeader h;
  CHECK(parse(f, h));
  CHECK_EQ(h.type, FRAME_DATA);
  CHECK_EQ(h.version, 0);
  CHECK(h.ack_request);
  CHECK(h.pan_compression);
  CHECK(h.has_seq);
  CHECK_EQ(h.seq, 0x2a);
  CHECK_EQ(h.dst.mode, ADDR_SHORT);
  CHECK(h.dst.has_pan);
  CHECK_EQ(h.dst.pan, 0xbfc2);
  CHECK_EQ(h.dst.short_addr, 0x0000);
  CHECK_EQ(h.src.mode, ADDR_SHORT);
  CHECK(!h.src.has_pan);  // intra-PAN: shares the destination's
  CHECK_EQ(h.src.pan, 0xbfc2);
  CHECK_EQ(h.src.short_addr, 0xfbb8);
  CHECK_EQ(h.address_end, 9u);
  uint16_t pan = 0;
  CHECK(source_pan(h, pan));
  CHECK_EQ(pan, 0xbfc2);
}

static void test_no_compression_has_both_pans() {
  // 0x8801: as above but PAN ID compression off: the frame names the source PAN as well.
  const Bytes f = {0x01, 0x88, 0x07, 0xc2, 0xbf, 0x34, 0x12, 0xc2, 0xbf, 0xb8, 0xfb};
  MacHeader h;
  CHECK(parse(f, h));
  CHECK(!h.pan_compression);
  CHECK(h.dst.has_pan);
  CHECK(h.src.has_pan);
  CHECK_EQ(h.dst.short_addr, 0x1234);
  CHECK_EQ(h.src.pan, 0xbfc2);
  CHECK_EQ(h.src.short_addr, 0xfbb8);
  CHECK_EQ(h.address_end, 11u);
}

static void test_other_pan_is_visible() {
  // A frame from a neighbour's network: source PAN differs from ours.
  const Bytes f = {0x01, 0x88, 0x01, 0xff, 0xff, 0xff, 0xff, 0x11, 0x22, 0x01, 0x00};
  MacHeader h;
  CHECK(parse(f, h));
  uint16_t pan = 0;
  CHECK(source_pan(h, pan));
  CHECK_EQ(pan, 0x2211);
  CHECK_EQ(h.dst.short_addr, 0xffff);  // broadcast
}

static void test_extended_source() {
  // 0xc861: data, ack request, compression, short destination, extended source.
  Bytes f = cat({{0x61, 0xc8, 0x05, 0xc2, 0xbf, 0x00, 0x00}, EXT_ON_AIR, {0xaa}});
  MacHeader h;
  CHECK(parse(f, h));
  CHECK_EQ(h.src.mode, ADDR_EXTENDED);
  CHECK_EQ(h.src.ext_addr, EXT_VALUE);
  CHECK_EQ(h.src.pan, 0xbfc2);
  CHECK_EQ(h.address_end, 15u);
}

static void test_extended_destination_and_source() {
  // 0xcc61: ext destination, ext source, compression: one PAN ID then 8 + 8 address bytes.
  Bytes f = cat({{0x61, 0xcc, 0x01, 0xc2, 0xbf}, Bytes(8, 0x11), EXT_ON_AIR});
  MacHeader h;
  CHECK(parse(f, h));
  CHECK_EQ(h.dst.mode, ADDR_EXTENDED);
  CHECK_EQ(h.dst.ext_addr, 0x1111111111111111ULL);
  CHECK_EQ(h.src.ext_addr, EXT_VALUE);
  CHECK_EQ(h.address_end, 21u);  // the longest header: 3 + 2 + 8 + 8
}

static void test_beacon_from_short_source() {
  // 0x8000: beacon, no destination, short source; the source PAN is sent.
  const Bytes f = {0x00, 0x80, 0x10, 0xc2, 0xbf, 0x00, 0x00, 0xff, 0xcf, 0x00, 0x00};
  MacHeader h;
  CHECK(parse(f, h));
  CHECK_EQ(h.type, FRAME_BEACON);
  CHECK_EQ(h.dst.mode, ADDR_NONE);
  CHECK_EQ(h.src.mode, ADDR_SHORT);
  CHECK(h.src.has_pan);
  CHECK_EQ(h.src.pan, 0xbfc2);
  CHECK_EQ(h.src.short_addr, 0x0000);
}

static void test_command_data_request() {
  // 0x8863: MAC command (data request) from a sleepy end device to its parent.
  const Bytes f = {0x63, 0x88, 0x77, 0xc2, 0xbf, 0x00, 0x00, 0xb8, 0xfb, 0x04};
  MacHeader h;
  CHECK(parse(f, h));
  CHECK_EQ(h.type, FRAME_COMMAND);
  CHECK_EQ(h.src.short_addr, 0xfbb8);
}

static void test_ack_has_no_source() {
  const Bytes f = {0x02, 0x00, 0x2a};  // immediate ACK: frame control and sequence number only
  MacHeader h;
  CHECK(parse(f, h));
  CHECK_EQ(h.type, FRAME_ACK);
  CHECK_EQ(h.src.mode, ADDR_NONE);
  CHECK_EQ(h.dst.mode, ADDR_NONE);
  CHECK_EQ(h.address_end, 3u);
  uint16_t pan;
  CHECK(!source_pan(h, pan));
}

static void test_truncated_headers_are_rejected() {
  const Bytes full = {0x01, 0x88, 0x07, 0xc2, 0xbf, 0x34, 0x12, 0xc2, 0xbf, 0xb8, 0xfb};
  for (size_t n = 0; n < full.size(); n++) {
    MacHeader h;
    CHECK(!parse_mac_header(full.data(), n, h));
  }
  MacHeader h;
  CHECK(parse(full, h));
  CHECK(!parse_mac_header(nullptr, 5, h));

  const Bytes ext = cat({{0x61, 0xc8, 0x05, 0xc2, 0xbf, 0x00, 0x00}, EXT_ON_AIR});
  for (size_t n = 0; n < ext.size(); n++)
    CHECK(!parse_mac_header(ext.data(), n, h));
  CHECK(parse(ext, h));
}

static void test_unusable_frames_are_rejected() {
  MacHeader h;
  CHECK(!parse({0x41, 0x84, 0x01, 0, 0, 0, 0}, h));  // reserved destination mode (1)
  CHECK(!parse({0x41, 0x48, 0x01, 0, 0, 0, 0}, h));  // reserved source mode (1)
  CHECK(!parse({0x41, 0xb8, 0x01, 0, 0, 0, 0, 0, 0}, h));  // frame version 3 is reserved
  CHECK(!parse({0x05, 0x88, 0x01, 0, 0, 0, 0, 0, 0}, h));  // multipurpose: different control layout
  CHECK(!parse({0x07, 0x88, 0x01, 0, 0, 0, 0, 0, 0}, h));  // extended frame type
  CHECK(!parse({0x61}, h));
}

static void test_2006_frame_version_parses_like_2003() {
  const Bytes f = {0x61, 0x98, 0x2a, 0xc2, 0xbf, 0x00, 0x00, 0xb8, 0xfb};  // version 1
  MacHeader h;
  CHECK(parse(f, h));
  CHECK_EQ(h.version, 1);
  CHECK_EQ(h.src.short_addr, 0xfbb8);
}

static void test_2015_sequence_number_suppression() {
  // version 2 (0x2000), seq suppressed (0x0100), short/short (0x8800), compression (0x40): data.
  const Bytes f = {0x41, 0xa9, 0xc2, 0xbf, 0x00, 0x00, 0xb8, 0xfb, 0x99};
  MacHeader h;
  CHECK(parse(f, h));
  CHECK_EQ(h.version, 2);
  CHECK(h.seq_suppressed);
  CHECK(!h.has_seq);
  CHECK_EQ(h.dst.pan, 0xbfc2);
  CHECK_EQ(h.dst.short_addr, 0x0000);
  CHECK_EQ(h.src.short_addr, 0xfbb8);
  CHECK_EQ(h.address_end, 8u);

  // The suppression bit means nothing in a 2003/2006 frame, where it is reserved.
  const Bytes v0 = {0x61, 0x89, 0x2a, 0xc2, 0xbf, 0x00, 0x00, 0xb8, 0xfb};
  CHECK(parse(v0, h));
  CHECK(h.has_seq);
  CHECK_EQ(h.seq, 0x2a);
}

static void test_2015_pan_id_compression_table() {
  MacHeader h;
  // short/short, compression off: both PAN IDs.
  CHECK(parse({0x01, 0xa8, 0x01, 0xaa, 0xaa, 0x00, 0x00, 0xbb, 0xbb, 0xb8, 0xfb}, h));
  CHECK(h.dst.has_pan && h.src.has_pan);
  CHECK_EQ(h.dst.pan, 0xaaaa);
  CHECK_EQ(h.src.pan, 0xbbbb);
  CHECK_EQ(h.src.short_addr, 0xfbb8);

  // ext/ext, compression off: destination PAN only (the standard's one asymmetric row).
  Bytes ee = cat({{0x01, 0xec, 0x01, 0xaa, 0xaa}, Bytes(8, 0x11), EXT_ON_AIR});
  CHECK(parse(ee, h));
  CHECK(h.dst.has_pan && !h.src.has_pan);
  CHECK_EQ(h.src.ext_addr, EXT_VALUE);
  CHECK_EQ(h.address_end, 5u + 16u);

  // ext/ext, compression on: no PAN ID at all.
  Bytes ee1 = cat({{0x41, 0xec, 0x01}, Bytes(8, 0x11), EXT_ON_AIR});
  CHECK(parse(ee1, h));
  CHECK(!h.dst.has_pan && !h.src.has_pan);
  CHECK_EQ(h.src.ext_addr, EXT_VALUE);
  uint16_t pan;
  CHECK(!source_pan(h, pan));

  // short destination, ext source, compression on: destination PAN only.
  Bytes se = cat({{0x41, 0xe8, 0x01, 0xaa, 0xaa, 0x00, 0x00}, EXT_ON_AIR});
  CHECK(parse(se, h));
  CHECK(h.dst.has_pan && !h.src.has_pan);
  CHECK_EQ(h.src.pan, 0xaaaa);

  // source only, compression off: the source PAN is sent; compression on: it is not.
  CHECK(parse({0x01, 0xa0 /*version 2, src short, no dst*/, 0x01, 0xcc, 0xcc, 0xb8, 0xfb}, h));
  CHECK_EQ(h.dst.mode, ADDR_NONE);
  CHECK(h.src.has_pan);
  CHECK_EQ(h.src.pan, 0xcccc);
  CHECK(parse({0x41, 0x80 | 0x20 /*version 2, src short*/, 0x01, 0xb8, 0xfb}, h));
  CHECK(!h.src.has_pan);
  CHECK_EQ(h.src.short_addr, 0xfbb8);

  // no addresses: compression on means a destination PAN ID is carried.
  CHECK(parse({0x41, 0x20, 0x01, 0xdd, 0xdd}, h));
  CHECK(h.dst.has_pan);
  CHECK_EQ(h.dst.pan, 0xdddd);
  CHECK(parse({0x01, 0x20, 0x01}, h));
  CHECK(!h.dst.has_pan);
  CHECK_EQ(h.address_end, 3u);

  // destination only, compression off: PAN ID plus address.
  CHECK(parse({0x01, 0x28, 0x01, 0xee, 0xee, 0x34, 0x12}, h));
  CHECK_EQ(h.src.mode, ADDR_NONE);
  CHECK_EQ(h.dst.short_addr, 0x1234);
}

// ---- Addresses -------------------------------------------------------------------------------

static void test_address_text() {
  uint16_t s = 0;
  uint64_t e = 0;
  CHECK_EQ(parse_address_text("0xFBB8", s, e), 2);
  CHECK_EQ(s, 0xfbb8);
  CHECK_EQ(parse_address_text("fbb8", s, e), 2);
  CHECK_EQ(s, 0xfbb8);
  CHECK_EQ(parse_address_text("0x0", s, e), 2);
  CHECK_EQ(s, 0);
  CHECK_EQ(parse_address_text("0xa4c138805a75ffff", s, e), 8);
  CHECK_EQ(e, EXT_VALUE);
  CHECK_EQ(parse_address_text("A4:C1:38:80:5A:75:FF:FF", s, e), 8);
  CHECK_EQ(e, EXT_VALUE);
  CHECK_EQ(parse_address_text("  0xa4c138805a75ffff ", s, e), 8);
  CHECK_EQ(parse_address_text("", s, e), 0);
  CHECK_EQ(parse_address_text("0x", s, e), 0);
  CHECK_EQ(parse_address_text("12345", s, e), -1);        // 5 digits: neither kind
  CHECK_EQ(parse_address_text("0xa4c138805a75ff", s, e), -1);  // 14 digits
  CHECK_EQ(parse_address_text("00a4c138805a75ffff", s, e), -1);  // 18 digits
  CHECK_EQ(parse_address_text("0xzzzz", s, e), -1);
  CHECK_EQ(parse_address_text("64440", s, e), -1);  // a decimal network address is not accepted
}

static void test_make_target() {
  Target t;
  CHECK(make_target("0xFBB8", "0xa4c138805a75ffff", t));
  CHECK(t.has_short && t.has_ext);
  CHECK_EQ(t.short_addr, 0xfbb8);
  CHECK_EQ(t.ext_addr, EXT_VALUE);

  Target swapped;
  CHECK(make_target("0xa4c138805a75ffff", "fbb8", swapped));  // order does not matter
  CHECK_EQ(swapped.short_addr, 0xfbb8);
  CHECK_EQ(swapped.ext_addr, EXT_VALUE);

  Target only_ieee;
  CHECK(make_target("", "a4c138805a75ffff", only_ieee));
  CHECK(!only_ieee.has_short && only_ieee.has_ext);

  Target keep = t;
  CHECK(!make_target("", "", keep));   // nothing given
  CHECK(!make_target("0xFBB8", "garbage", keep));
  CHECK(keep.has_short && keep.has_ext);  // a rejected request leaves the old target alone
}

static MacAddress short_src(uint16_t a) {
  MacAddress m;
  m.mode = ADDR_SHORT;
  m.short_addr = a;
  return m;
}
static MacAddress ext_src(uint64_t a) {
  MacAddress m;
  m.mode = ADDR_EXTENDED;
  m.ext_addr = a;
  return m;
}

static void test_target_matching() {
  Target t;
  make_target("0xFBB8", "0xa4c138805a75ffff", t);
  CHECK(t.matches(short_src(0xfbb8)));
  CHECK(!t.matches(short_src(0xfbb9)));
  CHECK(t.matches(ext_src(EXT_VALUE)));
  CHECK(!t.matches(ext_src(EXT_VALUE ^ 1)));
  CHECK(!t.matches(MacAddress{}));  // no source address

  Target shorty;
  make_target("0xFBB8", "", shorty);
  CHECK(!shorty.matches(ext_src(0xfbb8)));  // the same digits as an IEEE address are a different device
  Target ieee_only;
  make_target("", "0xa4c138805a75ffff", ieee_only);
  CHECK(!ieee_only.matches(short_src(0xffff)));
}

// ---- Signal statistics -----------------------------------------------------------------------

static void test_stats_smoothing() {
  TargetStats s;
  s.reset(0);
  CHECK(!s.heard());
  CHECK(std::isnan(s.seconds_since(5000)));
  s.on_frame(1000, -60, 4.0f);
  CHECK_EQ(s.raw(), -60);
  CHECK(std::fabs(s.smoothed() - (-60.0f)) < 1e-4f);  // first reading is taken as is

  // One second later: alpha = 1 - exp(-1/4), about 0.221.
  s.on_frame(2000, -40, 4.0f);
  const float alpha = 1.0f - std::exp(-0.25f);
  CHECK(std::fabs(s.smoothed() - (-60.0f + alpha * 20.0f)) < 1e-3f);
  CHECK_EQ(s.raw(), -40);

  // A burst of frames a millisecond apart still moves the average (minimum weight 0.15).
  TargetStats b;
  b.reset(0);
  b.on_frame(1000, -80, 4.0f);
  b.on_frame(1001, -50, 4.0f);
  CHECK(std::fabs(b.smoothed() - (-80.0f + TargetStats::MIN_ALPHA * 30.0f)) < 1e-3f);

  // A long gap makes the new reading nearly replace the old one.
  TargetStats g;
  g.reset(0);
  g.on_frame(1000, -80, 4.0f);
  g.on_frame(61000, -50, 4.0f);
  CHECK(std::fabs(g.smoothed() - (-50.0f)) < 0.01f);

  // The average of a steady signal stays put.
  TargetStats st;
  st.reset(0);
  for (int i = 0; i < 50; i++)
    st.on_frame(1000 + i * 500, -55, 4.0f);
  CHECK(std::fabs(st.smoothed() - (-55.0f)) < 1e-3f);
}

static void test_stats_last_heard_and_status() {
  TargetStats s;
  s.reset(10000);
  CHECK(std::strcmp(s.status(10000, 60000), "listening") == 0);
  s.on_frame(20000, -70, 4.0f);
  CHECK(std::fabs(s.seconds_since(23500) - 3.5f) < 1e-4f);
  CHECK(std::strcmp(s.status(23500, 60000), "hearing") == 0);
  CHECK(std::strcmp(s.status(80000, 60000), "hearing") == 0);   // exactly at the timeout
  CHECK(std::strcmp(s.status(80001, 60000), "listening") == 0);
  s.reset(90000);
  CHECK(!s.heard());
  CHECK(std::strcmp(s.status(90001, 60000), "listening") == 0);
}

static void test_stats_frames_per_minute() {
  TargetStats s;
  s.reset(0);
  CHECK(s.frames_per_minute(1000) == 0.0f);
  // 6 frames in the first 10 s: scaled to a minute from 10 s of listening = 36.
  for (int i = 0; i < 6; i++)
    s.on_frame(1000 + i * 1000, -60, 4.0f);
  CHECK(std::fabs(s.frames_per_minute(10000) - 36.0f) < 1e-3f);
  // One early frame is not extrapolated from less than 10 s.
  TargetStats one;
  one.reset(0);
  one.on_frame(500, -60, 4.0f);
  CHECK(std::fabs(one.frames_per_minute(1000) - 6.0f) < 1e-3f);

  // After a full minute the count is the real number in the last 60 s.
  TargetStats m;
  m.reset(0);
  for (int i = 0; i < 90; i++)
    m.on_frame(i * 1000ULL + 100, -60, 4.0f);  // one frame a second for 90 s
  CHECK(std::fabs(m.frames_per_minute(90000) - 60.0f) < 1.5f);
  // Silence: the rate falls to zero once the minute has passed.
  CHECK(m.frames_per_minute(200000) == 0.0f);
  // Several frames inside one second are all counted.
  TargetStats burst;
  burst.reset(0);
  for (int i = 0; i < 5; i++)
    burst.on_frame(30000 + i * 10, -60, 4.0f);
  CHECK(std::fabs(burst.frames_per_minute(60000) - 5.0f) < 1e-3f);
  // A slot reused a minute later starts from zero.
  TargetStats reuse;
  reuse.reset(0);
  reuse.on_frame(5000, -60, 4.0f);
  reuse.on_frame(65000, -60, 4.0f);
  CHECK(std::fabs(reuse.frames_per_minute(65000) - 1.0f) < 1e-3f);
}

// ---- Loudest nearby --------------------------------------------------------------------------

static void test_loudest_ranking_and_format() {
  SourceTable t;
  t.on_frame(short_src(0xfbb8), -52, 1000);
  t.on_frame(short_src(0x0000), -70, 1000);
  t.on_frame(ext_src(EXT_VALUE), -60, 1000);
  CHECK(t.format_loudest(2000, 8, 250) == "0xFBB8:-52,0xa4c138805a75ffff:-60,0x0000:-70");
  CHECK(t.format_loudest(2000, 2, 250) == "0xFBB8:-52,0xa4c138805a75ffff:-60");
  CHECK(t.format_loudest(2000, 1, 250) == "0xFBB8:-52");
  // "0xFBB8:-52" is 10 characters: a limit of 10 fits it, 9 does not.
  CHECK(t.format_loudest(2000, 8, 10) == "0xFBB8:-52");
  CHECK(t.format_loudest(2000, 8, 9) == "");
  // The same numbers as a short and an IEEE address are different sources.
  SourceTable same;
  same.on_frame(short_src(0x1234), -50, 0);
  same.on_frame(ext_src(0x1234), -51, 0);
  CHECK(same.format_loudest(1, 8, 250) == "0x1234:-50,0x0000000000001234:-51");
}

static void test_loudest_average_and_window() {
  SourceTable t;
  t.on_frame(short_src(0x1111), -50, 0);
  t.on_frame(short_src(0x1111), -80, 1000);  // moves a share (0.4) towards the new reading: -62
  CHECK(t.format_loudest(1000, 8, 250) == "0x1111:-62");
  t.on_frame(short_src(0x2222), -40, 60000);
  // 0x1111 was last heard 59 s ago: still listed. 61 s ago: gone.
  CHECK(t.format_loudest(60000, 8, 250) == "0x2222:-40,0x1111:-62");
  CHECK(t.format_loudest(61001, 8, 250) == "0x2222:-40");
  CHECK(t.format_loudest(200000, 8, 250) == "");
  // A frame with no source address changes nothing.
  t.on_frame(MacAddress{}, -10, 61000);
  CHECK(t.format_loudest(61001, 8, 250) == "0x2222:-40");
  // Equal strength: the one heard more recently comes first.
  SourceTable tie;
  tie.on_frame(short_src(0xaaaa), -60, 100);
  tie.on_frame(short_src(0xbbbb), -60, 200);
  CHECK(tie.format_loudest(300, 8, 250) == "0xBBBB:-60,0xAAAA:-60");
}

static void test_loudest_table_capacity() {
  SourceTable t;
  // Fill past capacity: the source heard longest ago is the one dropped.
  for (uint32_t i = 0; i < SourceTable::CAPACITY; i++)
    t.on_frame(short_src(static_cast<uint16_t>(0x1000 + i)), -90, 1000 + i);
  t.on_frame(short_src(0x1000), -30, 5000);  // refresh the oldest entry; 0x1001 is now the oldest
  t.on_frame(short_src(0x2000), -20, 6000);  // new source: evicts 0x1001
  std::string out = t.format_loudest(6000, 16, 250);
  CHECK(out.find("0x2000:-20") == 0);
  CHECK(out.find("0x1000:") != std::string::npos);
  CHECK(out.find("0x1001:") == std::string::npos);
  // The result never exceeds the limit and always holds whole items.
  CHECK(out.size() <= 250);
  CHECK(out.back() != ',');
}

int main() {
  test_zigbee_data_frame();
  test_no_compression_has_both_pans();
  test_other_pan_is_visible();
  test_extended_source();
  test_extended_destination_and_source();
  test_beacon_from_short_source();
  test_command_data_request();
  test_ack_has_no_source();
  test_truncated_headers_are_rejected();
  test_unusable_frames_are_rejected();
  test_2006_frame_version_parses_like_2003();
  test_2015_sequence_number_suppression();
  test_2015_pan_id_compression_table();
  test_address_text();
  test_make_target();
  test_target_matching();
  test_stats_smoothing();
  test_stats_last_heard_and_status();
  test_stats_frames_per_minute();
  test_loudest_ranking_and_format();
  test_loudest_average_and_window();
  test_loudest_table_capacity();
  printf("%d checks, %d failed\n", g_checks, g_failures);
  return g_failures == 0 ? 0 : 1;
}
