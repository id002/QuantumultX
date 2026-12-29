// Updated: 2026-12-29 12:29:11 +08:00
(function main() {
  const headers = (typeof $request !== "undefined" && $request && $request.headers) || {};
  const ua = headers["User-Agent"] || headers["user-agent"] || "";
  if (
    /(AMap|Cainiao|%E9%97%B2%E9%B1%BC|%E9%A3%9E%E7%8C%AA%E6%97%85%E8%A1%8C|%E5%96%B5%E8%A1%97|%E5%A4%A9%E7%8C%AB|Alibaba|MovieApp|Hema4iPhone|Moon|DMPortal)/.test(
      ua
    )
  ) {
    $done({ body: "ddgksf2013" });
    return;
  }
  $done({});
})();
