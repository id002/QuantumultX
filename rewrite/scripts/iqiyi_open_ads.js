// Updated: 2026-12-29 12:29:11 +08:00
(function main() {
  const body = typeof $response !== "undefined" && $response && $response.body;
  if (!body) {
    $done({});
    return;
  }
  try {
    const obj = JSON.parse(body);
    if (obj && typeof obj === "object") {
      delete obj.adSlots;
      $done({ body: JSON.stringify(obj) });
      return;
    }
  } catch (e) {}
  $done({});
})();
