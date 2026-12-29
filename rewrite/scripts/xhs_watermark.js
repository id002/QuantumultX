// Updated: 2026-12-29 12:29:11 +08:00
const STORE_KEY = "xhs_livephoto_url_map_v1";
const MAX_CACHE_ENTRIES = 240;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
function isValidHttpUrl(val) {
  return typeof val === "string" && /^https?:\/\//i.test(val);
}
function isValidId(val) {
  return (typeof val === "string" && val.length > 0) || (typeof val === "number" && Number.isFinite(val));
}
function pickBestLiveUrl(livePhoto) {
  if (!livePhoto || typeof livePhoto !== "object") return "";
  const stream = livePhoto.media && livePhoto.media.stream;
  if (!stream || typeof stream !== "object") return "";
  const candidates = [];
  const codecs = ["h265", "h264"];
  for (let i = 0; i < codecs.length; i++) {
    const list = stream[codecs[i]];
    if (!Array.isArray(list)) continue;
    for (let j = 0; j < list.length; j++) {
      const s = list[j];
      if (!s || !isValidHttpUrl(s.master_url)) continue;
      candidates.push(s);
    }
  }
  if (!candidates.length) return "";
  const defaultLive = candidates.filter(
    (s) => s.default_stream === 1 && /livephoto/i.test(String(s.stream_desc || ""))
  );
  const pool = defaultLive.length
    ? defaultLive
    : candidates.filter((s) => s.default_stream === 1);
  const active = pool.length ? pool : candidates;
  active.sort((a, b) => (Number(b.size) || 0) - (Number(a.size) || 0));
  return active[0].master_url;
}
function readCacheEntry(entry, nowMs) {
  if (typeof entry === "string") {
    return isValidHttpUrl(entry) ? entry : "";
  }
  if (!entry || typeof entry !== "object") return "";
  if (!isValidHttpUrl(entry.u)) return "";
  if (typeof entry.t === "number" && nowMs - entry.t > CACHE_TTL_MS) return "";
  return entry.u;
}
function loadCache(nowMs) {
  if (typeof $prefs === "undefined" || !$prefs || typeof $prefs.valueForKey !== "function") {
    return {};
  }
  try {
    const raw = $prefs.valueForKey(STORE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const cleaned = {};
    const keys = Object.keys(parsed);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = parsed[k];
      if (typeof v === "string" && isValidHttpUrl(v)) {
        cleaned[k] = { u: v, t: nowMs };
      } else if (v && typeof v === "object" && isValidHttpUrl(v.u)) {
        if (typeof v.t !== "number" || nowMs - v.t <= CACHE_TTL_MS) {
          cleaned[k] = { u: v.u, t: typeof v.t === "number" ? v.t : nowMs };
        }
      }
    }
    return cleaned;
  } catch (e) {
    return {};
  }
}
function saveCache(map) {
  if (typeof $prefs === "undefined" || !$prefs || typeof $prefs.setValueForKey !== "function") {
    return;
  }
  try {
    const keys = Object.keys(map);
    if (keys.length > MAX_CACHE_ENTRIES) {
      const drop = keys.length - MAX_CACHE_ENTRIES;
      for (let i = 0; i < drop; i++) {
        delete map[keys[i]];
      }
    }
    $prefs.setValueForKey(JSON.stringify(map), STORE_KEY);
  } catch (e) {}
}
(function main() {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const body = typeof $response !== "undefined" && $response && $response.body;
  if (!body) {
    $done({});
    return;
  }
  let obj;
  try {
    obj = JSON.parse(body);
  } catch (e) {
    $done({});
    return;
  }
  if (!obj || typeof obj !== "object") {
    $done({});
    return;
  }
  const nowMs = Date.now();
  let modified = false;
  if (/\/api\/sns\/v\d+\/note\/(?:image)?feed(?=[/?#]|$)/i.test(url)) {
    if (Array.isArray(obj.data)) {
      let cache = null;
      let cacheDirty = false;
      for (let i = 0; i < obj.data.length; i++) {
        const group = obj.data[i];
        if (!group || !Array.isArray(group.note_list)) continue;
        for (let j = 0; j < group.note_list.length; j++) {
          const note = group.note_list[j];
          if (!note || typeof note !== "object") continue;
          if (note.media_save_config && typeof note.media_save_config === "object") {
            if (note.media_save_config.disable_watermark !== true) {
              note.media_save_config.disable_watermark = true;
              modified = true;
            }
          }
          if (Array.isArray(note.images_list)) {
            for (let k = 0; k < note.images_list.length; k++) {
              const img = note.images_list[k];
              if (!img || !img.live_photo) continue;
              const bestUrl = pickBestLiveUrl(img.live_photo);
              if (!bestUrl) continue;
              if (!cache) cache = loadCache(nowMs);
              const vid = img.live_photo.media && img.live_photo.media.video_id;
              const fid = img.live_photo_file_id;
              const rec = { u: bestUrl, t: nowMs };
              if (isValidId(vid)) {
                delete cache["v:" + vid];
                cache["v:" + vid] = rec;
                cacheDirty = true;
              }
              if (isValidId(fid)) {
                delete cache["f:" + fid];
                cache["f:" + fid] = rec;
                cacheDirty = true;
              }
            }
          }
        }
      }
      if (cacheDirty && cache) {
        saveCache(cache);
      }
    }
  } else if (/\/api\/sns\/v\d+\/note\/live_photo\/save(?=[/?#]|$)/i.test(url)) {
    const datas = obj.data && obj.data.datas;
    if (Array.isArray(datas) && datas.length) {
      const cache = loadCache(nowMs);
      for (let i = 0; i < datas.length; i++) {
        const item = datas[i];
        if (!item || typeof item !== "object") continue;
        const byVid = isValidId(item.video_id) ? readCacheEntry(cache["v:" + item.video_id], nowMs) : "";
        const byFid = isValidId(item.file_id) ? readCacheEntry(cache["f:" + item.file_id], nowMs) : "";
        const replacement = byVid || byFid;
        if (replacement && item.url !== replacement) {
          item.url = replacement;
          modified = true;
        }
      }
    }
  }
  $done(modified ? { body: JSON.stringify(obj) } : {});
})();
