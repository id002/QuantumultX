// Updated: 2026-12-29 12:29:11 +08:00
(function main() {
  const reqBody = typeof $request !== "undefined" && $request && $request.body;
  if (!reqBody) {
    $done({});
    return;
  }
  try {
    const obj = JSON.parse(reqBody);
    let resp = {};
    if (obj && obj.placementNo === "0007") {
      resp = {
        materialsList: [{ billMaterialsId: "6491", filePath: "ddgksf2013", creativeType: 1 }],
        advertParam: { skipTime: 1 },
        code: "00",
      };
    } else if (obj && obj.placementNo === "G0054") {
      resp = { code: "00", materialsList: [{}] };
    } else {
      resp = { code: "00", message: "无广告返回" };
    }
    const payload = JSON.stringify(resp);
    if (typeof $task !== "undefined") {
      $done({ body: payload });
    } else {
      $done({ response: { body: payload } });
    }
  } catch (e) {
    $done({});
  }
})();
