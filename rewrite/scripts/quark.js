// Updated: 2026-12-29 12:29:11 +08:00
(function main() {
  const body = typeof $response !== "undefined" && $response && $response.body;
  if (!body) {
    $done({});
    return;
  }
  try {
    const obj = JSON.parse(body);
    if (obj && obj.result && typeof obj.result === "object") {
      for (const key of Object.keys(obj.result)) {
        if (key.includes("cms_")) {
          delete obj.result[key];
        }
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
  } catch (e) {}
  $done({});
})();
