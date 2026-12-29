// Updated: 2026-12-29 12:29:11 +08:00
(function main() {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const body = typeof $response !== "undefined" && $response && $response.body;
  if (!body) {
    $done({});
    return;
  }
  try {
    let responseBody = null;
    if (url.includes("activity")) {
      responseBody = url.includes("type_id=A03")
        ? { status: "ok", activities: [{ type: "tabbar", name: "aichat", feature: false }] }
        : { status: "ok", activities: [{}] };
    } else if (url.includes("operation/homefeatures")) {
      responseBody = { data: [] };
    } else if (url.includes("operation/feeds")) {
      const parsed = JSON.parse(body);
      if (parsed && Array.isArray(parsed.data)) {
        parsed.data = parsed.data.filter(
          (e) => e && typeof e.category_times_text === "string" && e.category_times_text.includes("人查看")
        );
      }
      responseBody = parsed;
    } else if (url.includes("operation/banners")) {
      responseBody = { data: [] };
    } else if (url.includes("operation/features")) {
      const parsed = JSON.parse(body);
      if (parsed && Array.isArray(parsed.data)) {
        parsed.data = parsed.data.filter((e) => e && typeof e.url === "string" && e.url.includes("cy://"));
      }
      responseBody = parsed;
    } else if (url.includes("campaigns")) {
      responseBody = { campaigns: [] };
    } else if (url.includes("notification/message_center")) {
      responseBody = { messages: [] };
    } else if (url.includes("config/cypage")) {
      responseBody = { popups: [], actions: [] };
    } else {
      $done({});
      return;
    }
    $done({ body: JSON.stringify(responseBody) });
  } catch (e) {
    $done({});
  }
})();
