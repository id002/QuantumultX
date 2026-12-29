// Updated: 2026-12-29 12:29:11 +08:00
(function main() {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const body = typeof $response !== "undefined" && $response && $response.body;
  if (!body) {
    $done({});
    return;
  }
  try {
    const obj = JSON.parse(body);
    if (!obj || typeof obj !== "object") {
      $done({});
      return;
    }
    if (url.includes("hotWords")) {
      obj.hotwords = {};
      obj.tabs = {};
      delete obj.abver;
    }
    if (url.includes("hotSearchTerms")) {
      if (obj.topData && typeof obj.topData === "object") {
        obj.topData.data = {};
      }
      obj.data = {};
    }
    $done({ body: JSON.stringify(obj) });
  } catch (e) {
    $done({});
  }
})();
