// Updated: 2026-12-28 00:07:11 +08:00
const STORE_KEY = "xhs_livephoto_url_map_v1";
const MAX_CACHE_ENTRIES = 120;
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
      if (!s || typeof s.master_url !== "string" || !s.master_url) continue;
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
function loadCache() {
  try {
    const raw = $prefs.valueForKey(STORE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    return {};
  }
}
function saveCache(map) {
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
  const url = ($request && $request.url) || "";
  const body = $response && $response.body;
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
  let modified = false;
  if (/\/api\/sns\/v\d+\/note\/(?:image)?feed/i.test(url)) {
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
              if (!cache) cache = loadCache();
              const vid = img.live_photo.media && img.live_photo.media.video_id;
              const fid = img.live_photo_file_id;
              if (vid) {
                delete cache["v:" + vid];
                cache["v:" + vid] = bestUrl;
                cacheDirty = true;
              }
              if (fid) {
                delete cache["f:" + fid];
                cache["f:" + fid] = bestUrl;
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
  } else if (/\/api\/sns\/v\d+\/note\/live_photo\/save/i.test(url)) {
    const datas = obj.data && obj.data.datas;
    if (Array.isArray(datas) && datas.length) {
      const cache = loadCache();
      for (let i = 0; i < datas.length; i++) {
        const item = datas[i];
        if (!item || typeof item !== "object") continue;
        const replacement =
          (item.video_id && cache["v:" + item.video_id]) ||
          (item.file_id && cache["f:" + item.file_id]);
        if (replacement && item.url !== replacement) {
          item.url = replacement;
          modified = true;
        }
      }
    }
  }
  $done(modified ? { body: JSON.stringify(obj) } : {});
})();
