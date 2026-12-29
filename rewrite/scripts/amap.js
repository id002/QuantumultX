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
    if (url.includes("valueadded/alimama/splash_screen")) {
      if (obj.data && Array.isArray(obj.data.ad)) {
        for (const item of obj.data.ad) {
          if (item && item.set && item.set.setting) {
            item.set.setting.display_time = 0;
          }
          if (item && Array.isArray(item.creative) && item.creative[0]) {
            item.creative[0].start_time = 2240150400;
            item.creative[0].end_time = 2240150400;
          }
        }
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("faas/amap-navigation/main-page")) {
      if (obj.data) {
        if (obj.data.cardList) {
          obj.data.cardList = Object.values(obj.data.cardList).filter(
            (c) => c && (c.dataType === "LoginCard" || c.dataType === "FrequentLocation")
          );
        }
        if (obj.data.pull3 && obj.data.pull3.msgs) obj.data.pull3.msgs = [];
        if (obj.data.business_position) obj.data.business_position = [];
        if (obj.data.mapBizList) obj.data.mapBizList = [];
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("profile/index/node")) {
      if (obj.data) {
        delete obj.data.tipData;
        if (obj.data.cardList) {
          obj.data.cardList = Object.values(obj.data.cardList).filter(
            (c) => c && (c.dataType === "MyOrderCard" || c.dataType === "GdRecommendCard")
          );
        }
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("new_hotword")) {
      if (obj.data && obj.data.header_hotword) {
        obj.data.header_hotword = [];
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("ws/promotion-web/resource")) {
      const clearProps = ["icon", "banner", "tips", "popup", "bubble", "other"];
      if (obj.data) {
        for (const prop of clearProps) {
          if (obj.data[prop]) obj.data[prop] = [];
        }
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("ws/msgbox/pull")) {
      if (obj.msgs) obj.msgs = [];
      if (obj.pull3 && obj.pull3.msgs) obj.pull3.msgs = [];
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("ws/message/notice/list")) {
      if (obj.data && obj.data.noticeList) obj.data.noticeList = [];
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("ws/shield/frogserver/aocs")) {
      const keywords = [
        "gd_notch_logo",
        "home_business_position_config",
        "his_input_tip",
        "operation_layer",
        "aiNative",
        "ai_",
        "_ai",
      ];
      if (obj.data && typeof obj.data === "object") {
        for (const key of Object.keys(obj.data)) {
          if (keywords.some((kw) => key.includes(kw))) {
            obj.data[key] = { status: 1, version: "", value: "" };
          }
        }
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("search/nearbyrec_smart")) {
      const dropProps = ["coupon", "scene", "activity", "commodity_rec", "operation_activity"];
      if (obj.data) {
        for (const prop of dropProps) {
          delete obj.data[prop];
        }
        if (Array.isArray(obj.data.modules)) {
          obj.data.modules = obj.data.modules.filter((m) => !dropProps.includes(m));
        }
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
  } catch (e) {}
  $done({});
})();
