// Updated: 2026-12-29 12:29:11 +08:00
(function main() {
  const body = typeof $response !== "undefined" && $response && $response.body;
  if (!body) {
    $done({});
    return;
  }
  try {
    const obj = JSON.parse(body);
    if (obj && obj.data && obj.data.list && typeof obj.data.list === "object") {
      obj.data.list = Object.values(obj.data.list).filter(
        (a) => !(a && a.feedContent && a.feedContent.flag === 2)
      );
      $done({ body: JSON.stringify(obj) });
      return;
    }
  } catch (e) {}
  $done({});
})();
