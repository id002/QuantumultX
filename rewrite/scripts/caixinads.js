// Updated: 2026-12-29 12:29:11 +08:00
(function main() {
  const raw = typeof $response !== "undefined" && $response && $response.body;
  if (typeof raw !== "string" || !raw) {
    $done({});
    return;
  }
  const body = raw
    .replace(/sday":"[^"]*"/g, 'sday":"2029-12-01 00:00:00"')
    .replace(/eday":"[^"]*"/g, 'eday":"2029-12-30 00:00:00"')
    .replace(/intval":\d/g, 'intval":0');
  $done({ body });
})();
