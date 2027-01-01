// Updated: 2027-01-01 15:04:58 +08:00
(function main() {
  "use strict";
  function toAsciiBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      out[i] = str.charCodeAt(i) & 0xff;
    }
    return out;
  }
  function indexOfBytes(u8, needle, start, end) {
    const nLen = needle.length;
    if (nLen === 0) return start;
    const limit = end - nLen;
    if (limit < start) return -1;
    const first = needle[0];
    for (let i = start; i <= limit; i++) {
      if (u8[i] !== first) continue;
      let ok = true;
      for (let j = 1; j < nLen; j++) {
        if (u8[i + j] !== needle[j]) {
          ok = false;
          break;
        }
      }
      if (ok) return i;
    }
    return -1;
  }
  function containsAscii(u8, needle, start, end) {
    return indexOfBytes(u8, needle, start, end) !== -1;
  }
  function containsAnyAscii(u8, needles, start, end) {
    for (let i = 0; i < needles.length; i++) {
      if (indexOfBytes(u8, needles[i], start, end) !== -1) return true;
    }
    return false;
  }
  function readAscii(u8, start, end) {
    let s = "";
    for (let i = start; i < end; i++) {
      const c = u8[i];
      if (c < 0x20 || c > 0x7e) return null;
      s += String.fromCharCode(c);
    }
    return s;
  }
  function encodeVarint(val, out) {
    let v = val;
    while (v >= 0x80) {
      out.push((v & 0x7f) | 0x80);
      v = Math.floor(v / 128);
    }
    out.push(v & 0x7f);
  }
  function readVarint(u8, pos, end) {
    let val = 0;
    let mul = 1;
    for (let i = 0; i < 10 && pos < end; i++) {
      const b = u8[pos++];
      if (i < 7) {
        val += (b & 0x7f) * mul;
        mul *= 128;
      }
      if ((b & 0x80) === 0) {
        return { val: val, next: pos };
      }
    }
    return null;
  }
  function parseFields(u8, start, end) {
    const fields = [];
    let pos = start;
    while (pos < end) {
      const rawStart = pos;
      const tagRes = readVarint(u8, pos, end);
      if (!tagRes) return null;
      pos = tagRes.next;
      const tag = tagRes.val;
      const fn = Math.floor(tag / 8);
      const wt = tag & 7;
      if (fn <= 0) return null;
      if (wt === 0) {
        const vRes = readVarint(u8, pos, end);
        if (!vRes) return null;
        pos = vRes.next;
        fields.push({ fn: fn, wt: wt, rawStart: rawStart, rawEnd: pos, val: vRes.val });
      } else if (wt === 1) {
        if (pos + 8 > end) return null;
        const dStart = pos;
        pos += 8;
        fields.push({ fn: fn, wt: wt, rawStart: rawStart, rawEnd: pos, dataStart: dStart, dataEnd: pos });
      } else if (wt === 2) {
        const lenRes = readVarint(u8, pos, end);
        if (!lenRes) return null;
        pos = lenRes.next;
        const len = lenRes.val;
        if (len < 0 || pos + len > end) return null;
        const dStart = pos;
        pos += len;
        fields.push({ fn: fn, wt: wt, rawStart: rawStart, rawEnd: pos, dataStart: dStart, dataEnd: pos });
      } else if (wt === 5) {
        if (pos + 4 > end) return null;
        const dStart = pos;
        pos += 4;
        fields.push({ fn: fn, wt: wt, rawStart: rawStart, rawEnd: pos, dataStart: dStart, dataEnd: pos });
      } else {
        return null;
      }
    }
    return fields;
  }
  function concatParts(parts) {
    let total = 0;
    for (let i = 0; i < parts.length; i++) total += parts[i].length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (let i = 0; i < parts.length; i++) {
      out.set(parts[i], offset);
      offset += parts[i].length;
    }
    return out;
  }
  function encodeVarintField(fn, val) {
    const arr = [];
    encodeVarint(fn * 8, arr);
    encodeVarint(val, arr);
    return new Uint8Array(arr);
  }
  function encodeBytesField(fn, payload) {
    const hdr = [];
    encodeVarint(fn * 8 + 2, hdr);
    encodeVarint(payload.length, hdr);
    const out = new Uint8Array(hdr.length + payload.length);
    out.set(hdr, 0);
    out.set(payload, hdr.length);
    return out;
  }
  const TOGGLE_OVERRIDES = {
    iqad_splash_forbid_splash: 2,
    iqad_splash_background_launch_forbid_cold_splash: 2,
    iqad_common_enable_clean_ad_cache: 2,
    iqad_splash_hot_splash_show_when_enter_foreground: 1,
    iqad_splash_background_launch_enter_fore_show_hot_splash: 1,
    iqad_splash_pb_request_force_quic: 1,
    iqad_splash_use_pb_quic_default_ip: 1,
    iqad_splash_pb_quic_use_cached_ip: 1,
    iqad_splash_use_pb_request: 1,
    iqad_splash_pre_fetcher_in_advance: 1,
    iqad_splash_use_new_pre_fetcher_plan: 1,
    iqad_splash_enable_quic_preconnect: 1,
    iqad_splash_enable_preload_splash_container_view: 1,
    iqad_splash_enable_pre_set_splash_window_level: 1,
    iqad_common_enable_splash_animation_high_perf: 1,
    lvip_pre_ad_promotion_enable: 1,
    kmm_forbid_pause_ad_in_vertical_stream: 2,
  };
  const REMOTE_CONFIG_OVERRIDES = {
    iqad_splash_quic_default_ip: "",
    iqad_common_cgi_httpdns_domains: "[]",
    iqad_splash_pip_hot_splash_config: "{\"forbid_pip_hot_splash\":1,\"min_background_time\":999999}",
    iqad_feed_enable_download_feed_ad: "0",
    iqad_video_preload_pre_ad_enable: "0",
    qad_pre_ad_open_opt_enable: "false",
    iqad_splash_longterm_order_max_size_normal: "0",
    iqad_splash_longterm_order_max_size_lower: "0",
    iqad_splash_best_order_download: "0",
    iqad_splash_enable_new_cache_resource: "0",
    iqad_splash_local_logic_cold_reserve_time: "0",
    iqad_splash_real_time_pull_cold_hold_time: "0",
    iqad_splash_local_logic_hot_reserve_time: "0",
    iqad_splash_real_time_pull_hot_hold_time: "0",
    iqad_splash_cold_launch_total_timeout_interval_ms: "1",
    iqad_splash_hot_launch_total_timeout_interval_ms: "1",
    iqad_splash_quic_connect_timeout: "1",
    iqad_splash_quic_total_timeout: "1",
    iqad_splash_online_request_timeout_dynamic: "0",
    iqad_splash_realtime_pull_timeout_dynamic: "0",
    iqad_splash_enable_enter_foreground_close_splash: "1",
    iqad_splash_enable_enter_background_close_splash: "1",
    SplashAdMaxDisplayDuration: "0",
    SplashMinDisplayDuration: "0",
    SplashAllowClickDuration: "0",
    SplashMinDisplayNum: "0",
  };
  const M_VIPLOADING = toAsciiBytes("ad.viploading");
  const M_FLOAT_AD = toAsciiBytes("InnerAdCommonPromotionEventActivityList");
  const BLOCK_AD_MARKERS = [
    toAsciiBytes("AdFeedInfo"),
    toAsciiBytes("AdFocusPoster"),
    toAsciiBytes("InnerAdItem"),
    toAsciiBytes("VIPActivityEntry"),
    toAsciiBytes("AdDownloadAction"),
    toAsciiBytes("AdOpenAppAction"),
    toAsciiBytes("AdOpenWxProgramAction"),
    toAsciiBytes("e_commerce_tab"),
  ];
  const EXTRA_AD_MARKERS = [
    toAsciiBytes("AdResponseInfo"),
    toAsciiBytes("InnerAdPromotionEventList"),
  ];
  const FAST_AD_MARKERS = BLOCK_AD_MARKERS.concat(EXTRA_AD_MARKERS, [
    M_VIPLOADING,
    M_FLOAT_AD,
  ]);
  function processTabToggle(u8) {
    const top = parseFields(u8, 0, u8.length);
    if (!top) return null;
    let modified = false;
    const parts = [];
    for (let i = 0; i < top.length; i++) {
      const f = top[i];
      if (f.fn === 3 && f.wt === 2) {
        const entryFields = parseFields(u8, f.dataStart, f.dataEnd);
        if (entryFields) {
          let key = null;
          for (let j = 0; j < entryFields.length; j++) {
            if (entryFields[j].fn === 1 && entryFields[j].wt === 2) {
              key = readAscii(u8, entryFields[j].dataStart, entryFields[j].dataEnd);
              break;
            }
          }
          if (key && Object.prototype.hasOwnProperty.call(TOGGLE_OVERRIDES, key)) {
            const targetVal = TOGGLE_OVERRIDES[key];
            const entryParts = [];
            let entryChanged = false;
            for (let j = 0; j < entryFields.length; j++) {
              const ef = entryFields[j];
              if (ef.fn === 2 && ef.wt === 2) {
                const subFields = parseFields(u8, ef.dataStart, ef.dataEnd);
                if (subFields) {
                  const subParts = [];
                  let foundF2 = false;
                  let subChanged = false;
                  for (let k = 0; k < subFields.length; k++) {
                    const sf = subFields[k];
                    if (sf.fn === 2 && sf.wt === 0) {
                      foundF2 = true;
                      if (sf.val !== targetVal) {
                        subParts.push(encodeVarintField(2, targetVal));
                        subChanged = true;
                      } else {
                        subParts.push(u8.subarray(sf.rawStart, sf.rawEnd));
                      }
                    } else {
                      subParts.push(u8.subarray(sf.rawStart, sf.rawEnd));
                    }
                  }
                  if (!foundF2) {
                    subParts.push(encodeVarintField(2, targetVal));
                    subChanged = true;
                  }
                  if (subChanged) {
                    entryParts.push(encodeBytesField(2, concatParts(subParts)));
                    entryChanged = true;
                  } else {
                    entryParts.push(u8.subarray(ef.rawStart, ef.rawEnd));
                  }
                } else {
                  entryParts.push(u8.subarray(ef.rawStart, ef.rawEnd));
                }
              } else {
                entryParts.push(u8.subarray(ef.rawStart, ef.rawEnd));
              }
            }
            if (entryChanged) {
              parts.push(encodeBytesField(3, concatParts(entryParts)));
              modified = true;
              continue;
            }
          }
        }
      }
      parts.push(u8.subarray(f.rawStart, f.rawEnd));
    }
    return modified ? concatParts(parts) : null;
  }
  function processTabRemoteConfig(u8) {
    const top = parseFields(u8, 0, u8.length);
    if (!top) return null;
    let modified = false;
    const parts = [];
    for (let i = 0; i < top.length; i++) {
      const f = top[i];
      if (f.fn === 3 && f.wt === 2) {
        const entryFields = parseFields(u8, f.dataStart, f.dataEnd);
        if (entryFields) {
          let key = null;
          for (let j = 0; j < entryFields.length; j++) {
            if (entryFields[j].fn === 1 && entryFields[j].wt === 2) {
              key = readAscii(u8, entryFields[j].dataStart, entryFields[j].dataEnd);
              break;
            }
          }
          if (key && Object.prototype.hasOwnProperty.call(REMOTE_CONFIG_OVERRIDES, key)) {
            const newValStr = REMOTE_CONFIG_OVERRIDES[key];
            const newValBytes = toAsciiBytes(newValStr);
            const entryParts = [];
            let entryChanged = false;
            for (let j = 0; j < entryFields.length; j++) {
              const ef = entryFields[j];
              if (ef.fn === 2 && ef.wt === 2) {
                const subFields = parseFields(u8, ef.dataStart, ef.dataEnd);
                if (subFields) {
                  const subParts = [];
                  let foundF1 = false;
                  let subChanged = false;
                  for (let k = 0; k < subFields.length; k++) {
                    const sf = subFields[k];
                    if (sf.fn === 1 && sf.wt === 2) {
                      foundF1 = true;
                      const oldVal = readAscii(u8, sf.dataStart, sf.dataEnd);
                      if (oldVal !== newValStr) {
                        subParts.push(encodeBytesField(1, newValBytes));
                        subChanged = true;
                      } else {
                        subParts.push(u8.subarray(sf.rawStart, sf.rawEnd));
                      }
                    } else {
                      subParts.push(u8.subarray(sf.rawStart, sf.rawEnd));
                    }
                  }
                  if (!foundF1) {
                    subParts.unshift(encodeBytesField(1, newValBytes));
                    subChanged = true;
                  }
                  if (subChanged) {
                    entryParts.push(encodeBytesField(2, concatParts(subParts)));
                    entryChanged = true;
                  } else {
                    entryParts.push(u8.subarray(ef.rawStart, ef.rawEnd));
                  }
                } else {
                  entryParts.push(u8.subarray(ef.rawStart, ef.rawEnd));
                }
              } else {
                entryParts.push(u8.subarray(ef.rawStart, ef.rawEnd));
              }
            }
            if (entryChanged) {
              parts.push(encodeBytesField(3, concatParts(entryParts)));
              modified = true;
              continue;
            }
          }
        }
      }
      parts.push(u8.subarray(f.rawStart, f.rawEnd));
    }
    return modified ? concatParts(parts) : null;
  }
  function cleanBlockList(u8, start, end) {
    const fields = parseFields(u8, start, end);
    if (!fields) return { changed: false, empty: false, bytes: null };
    let changed = false;
    let emptied = false;
    const parts = [];
    for (let i = 0; i < fields.length; i++) {
      const bf = fields[i];
      if (bf.fn === 5 && bf.wt === 2 && containsAnyAscii(u8, BLOCK_AD_MARKERS, bf.dataStart, bf.dataEnd)) {
        const items = parseFields(u8, bf.dataStart, bf.dataEnd);
        if (items) {
          let origBlocks = 0;
          let keptBlocks = 0;
          let f5Changed = false;
          const itemParts = [];
          for (let j = 0; j < items.length; j++) {
            const it = items[j];
            if (it.fn === 1 && it.wt === 2) {
              origBlocks++;
              if (containsAnyAscii(u8, BLOCK_AD_MARKERS, it.dataStart, it.dataEnd)) {
                f5Changed = true;
                continue;
              }
              keptBlocks++;
            }
            itemParts.push(u8.subarray(it.rawStart, it.rawEnd));
          }
          if (f5Changed) {
            changed = true;
            if (origBlocks > 0 && keptBlocks === 0) {
              emptied = true;
              break;
            }
            parts.push(encodeBytesField(5, concatParts(itemParts)));
            continue;
          }
        }
      }
      parts.push(u8.subarray(bf.rawStart, bf.rawEnd));
    }
    if (emptied) return { changed: true, empty: true, bytes: null };
    return changed ? { changed: true, empty: false, bytes: concatParts(parts) } : { changed: false, empty: false, bytes: null };
  }
  function cleanSection(u8, start, end) {
    const fields = parseFields(u8, start, end);
    if (!fields) return { changed: false, empty: false, bytes: null };
    let origBlockLists = 0;
    let keptBlockLists = 0;
    let changed = false;
    const parts = [];
    for (let i = 0; i < fields.length; i++) {
      const sf = fields[i];
      if (sf.fn === 2 && sf.wt === 2) {
        origBlockLists++;
        if (containsAnyAscii(u8, BLOCK_AD_MARKERS, sf.dataStart, sf.dataEnd)) {
          const res = cleanBlockList(u8, sf.dataStart, sf.dataEnd);
          if (res.changed) {
            changed = true;
            if (res.empty) continue;
            keptBlockLists++;
            parts.push(encodeBytesField(2, res.bytes));
            continue;
          }
        }
        keptBlockLists++;
      }
      parts.push(u8.subarray(sf.rawStart, sf.rawEnd));
    }
    if (changed && origBlockLists > 0 && keptBlockLists === 0) {
      return { changed: true, empty: true, bytes: null };
    }
    return changed ? { changed: true, empty: false, bytes: concatParts(parts) } : { changed: false, empty: false, bytes: null };
  }
  function cleanExtraContainer(u8, start, end) {
    const fields = parseFields(u8, start, end);
    if (!fields) return null;
    let changed = false;
    const parts = [];
    for (let i = 0; i < fields.length; i++) {
      const ef = fields[i];
      if (ef.fn === 1 && ef.wt === 2 && containsAnyAscii(u8, EXTRA_AD_MARKERS, ef.dataStart, ef.dataEnd)) {
        changed = true;
        continue;
      }
      parts.push(u8.subarray(ef.rawStart, ef.rawEnd));
    }
    return changed ? concatParts(parts) : null;
  }
  function processTrpc(u8) {
    if (u8.length < 16 || u8[0] !== 0x09 || u8[1] !== 0x30) return null;
    const totalLen = ((u8[4] << 24) | (u8[5] << 16) | (u8[6] << 8) | u8[7]) >>> 0;
    const hdrLen = (u8[8] << 8) | u8[9];
    const bodyStart = 16 + hdrLen;
    if (totalLen !== u8.length || bodyStart > totalLen) return null;
    if (!containsAnyAscii(u8, FAST_AD_MARKERS, bodyStart, totalLen)) return null;
    const top = parseFields(u8, bodyStart, totalLen);
    if (!top) return null;
    let modified = false;
    const parts = [];
    for (let i = 0; i < top.length; i++) {
      const f = top[i];
      if (f.wt === 2) {
        if (f.fn === 4 && containsAscii(u8, M_VIPLOADING, f.dataStart, f.dataEnd)) {
          modified = true;
          continue;
        }
        if (f.fn === 2 && containsAscii(u8, M_FLOAT_AD, f.dataStart, f.dataEnd)) {
          modified = true;
          continue;
        }
        if ((f.fn === 1 || f.fn === 3) && containsAnyAscii(u8, BLOCK_AD_MARKERS, f.dataStart, f.dataEnd)) {
          const sec = cleanSection(u8, f.dataStart, f.dataEnd);
          if (sec.changed) {
            modified = true;
            if (!sec.empty) {
              parts.push(encodeBytesField(f.fn, sec.bytes));
            }
            continue;
          }
        }
        if ((f.fn === 4 || f.fn === 7) && containsAnyAscii(u8, EXTRA_AD_MARKERS, f.dataStart, f.dataEnd)) {
          const extra = cleanExtraContainer(u8, f.dataStart, f.dataEnd);
          if (extra !== null) {
            modified = true;
            parts.push(encodeBytesField(f.fn, extra));
            continue;
          }
        }
      }
      parts.push(u8.subarray(f.rawStart, f.rawEnd));
    }
    if (!modified) return null;
    const newBody = concatParts(parts);
    const newTotal = bodyStart + newBody.length;
    const out = new Uint8Array(newTotal);
    out.set(u8.subarray(0, bodyStart), 0);
    out.set(newBody, bodyStart);
    out[4] = (newTotal >>> 24) & 0xff;
    out[5] = (newTotal >>> 16) & 0xff;
    out[6] = (newTotal >>> 8) & 0xff;
    out[7] = newTotal & 0xff;
    return out;
  }
  function cleanM3u8Ads(m3u8) {
    const nl = "(?:&#x0?[aAdD];|&#0?1[03];|\\r?\\n)+";
    const lineChar = "(?:(?!&#x0?[aAdD];|&#0?1[03];|[\\r\\n]).)+";
    const re = new RegExp(
      "#EXT-X-DISCONTINUITY" +
        nl +
        "(?:#EXTINF:" +
        lineChar +
        nl +
        "https?:\\/\\/" +
        lineChar +
        nl +
        ")+#EXT-X-DISCONTINUITY(?:" +
        nl +
        ")?",
      "g"
    );
    return m3u8.replace(re, "");
  }
  function processGetVinfo(body) {
    if (typeof body !== "string" || !body) return null;
    let out = body;
    let modified = false;
    if (out.indexOf("<m3u8>") !== -1 || out.indexOf("<ad>") !== -1) {
      const m3u8Replaced = out.replace(/(<m3u8>)([\s\S]*?)(<\/m3u8>)/g, function (_m, p1, p2, p3) {
        const cleaned = cleanM3u8Ads(p2);
        if (cleaned !== p2) modified = true;
        return p1 + cleaned + p3;
      });
      out = m3u8Replaced;
      const adReplaced = out.replace(/<ad>[\s\S]+?<\/ad>/g, function () {
        modified = true;
        return "<ad></ad>";
      });
      out = adReplaced;
      return modified ? out : null;
    }
    const trimmed = out.trim();
    if (trimmed.charAt(0) === "{") {
      try {
        const obj = JSON.parse(trimmed);
        if (obj && typeof obj === "object") {
          if (obj.ad) {
            delete obj.ad;
            modified = true;
          }
          if (obj.adList) {
            obj.adList = [];
            modified = true;
          }
          if (obj.vl && Array.isArray(obj.vl.vi)) {
            for (let i = 0; i < obj.vl.vi.length; i++) {
              const vi = obj.vl.vi[i];
              if (!vi || typeof vi !== "object") continue;
              if (vi.ad) {
                delete vi.ad;
                modified = true;
              }
              if (typeof vi.m3u8 === "string") {
                const cleaned = cleanM3u8Ads(vi.m3u8);
                if (cleaned !== vi.m3u8) {
                  vi.m3u8 = cleaned;
                  modified = true;
                }
              }
            }
          }
          return modified ? JSON.stringify(obj) : null;
        }
      } catch (e) {
        return null;
      }
    }
    return null;
  }
  try {
    const url = (typeof $request !== "undefined" && $request && $request.url) || "";
    const resp = typeof $response !== "undefined" ? $response : null;
    if (!resp) {
      $done({});
      return;
    }
    if (/^https?:\/\/vv\.video\.qq\.com\/getvinfo(?:[?#]|$)/i.test(url)) {
      const cleanedText = processGetVinfo(resp.body);
      $done(cleanedText !== null ? { body: cleanedText } : {});
      return;
    }
    const rawBytes = resp.bodyBytes;
    if (!rawBytes) {
      $done({});
      return;
    }
    const u8 = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
    if (u8.length === 0) {
      $done({});
      return;
    }
    let result = null;
    if (/^https?:\/\/config\.ab\.qq\.com\/tab\/GetTabToggle(?:[?#]|$)/i.test(url)) {
      result = processTabToggle(u8);
    } else if (/^https?:\/\/config\.ab\.qq\.com\/tab\/GetTabRemoteConfig(?:[?#]|$)/i.test(url)) {
      result = processTabRemoteConfig(u8);
    } else if (/^https?:\/\/i\.video\.qq\.com\/(?:[?#]|$)/i.test(url)) {
      result = processTrpc(u8);
    }
    if (result) {
      $done({
        bodyBytes: result.buffer.slice(result.byteOffset, result.byteOffset + result.byteLength),
      });
    } else {
      $done({});
    }
  } catch (e) {
    $done({});
  }
})();
