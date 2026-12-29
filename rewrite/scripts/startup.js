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
    if (
      /^https?:\/\/api\.m\.jd\.com\/api\?functionId=delivery_show/.test(url) &&
      obj &&
      obj.data &&
      obj.data.materialList
    ) {
      obj.data.materialList.startTime = 3667476800000;
      obj.data.materialList.endTime = 3667908800000;
      $done({ body: JSON.stringify(obj) });
      return;
    }
  } catch (e) {}
  $done({});
})();
