// Updated: 2026-12-29 12:29:11 +08:00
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
  try {
    if (url.includes("replyList")) {
      if (Array.isArray(obj.data) && obj.data.length) {
        obj.data = obj.data.filter((item) => item && item.id);
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("main/init")) {
      const blockedInitIds = new Set([945, 6390, 24455, 36839]);
      if (Array.isArray(obj.data) && obj.data.length) {
        obj.data = obj.data.filter((item) => item && !blockedInitIds.has(item.entityId));
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("indexV8")) {
      const blockedIndexIds = new Set([8639, 29349, 33006, 32557]);
      if (Array.isArray(obj.data)) {
        obj.data = obj.data.filter((item) => {
          if (!item) return false;
          const title = typeof item.title === "string" ? item.title : "";
          return !(
            item.entityTemplate === "sponsorCard" ||
            blockedIndexIds.has(item.entityId) ||
            title.includes("值得买") ||
            title.includes("红包")
          );
        });
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("dataList")) {
      const blockedTemplates = new Set(["sponsorCard", "iconButtonGridCard", "iconLargeScrollCard"]);
      if (Array.isArray(obj.data)) {
        obj.data = obj.data.filter((item) => {
          if (!item) return false;
          const title = typeof item.title === "string" ? item.title : "";
          return !blockedTemplates.has(item.entityTemplate) && !/流量|精选配件/.test(title);
        });
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("detail")) {
      if (obj.data && typeof obj.data === "object") {
        if (Array.isArray(obj.data.hotReplyRows) && obj.data.hotReplyRows.length) {
          obj.data.hotReplyRows = obj.data.hotReplyRows.filter((r) => r && r.id);
        }
        if (Array.isArray(obj.data.topReplyRows) && obj.data.topReplyRows.length) {
          obj.data.topReplyRows = obj.data.topReplyRows.filter((r) => r && r.id);
        }
        if (obj.data.include_goods_ids) obj.data.include_goods_ids = [];
        if (obj.data.include_goods) obj.data.include_goods = [];
        if (obj.data.detailSponsorCard) obj.data.detailSponsorCard = [];
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
  } catch (e) {}
  $done({});
})();
