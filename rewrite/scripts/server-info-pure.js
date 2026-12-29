// Updated: 2026-12-29 12:29:11 +08:00
(function main() {
  const policyName =
    typeof $environment !== "undefined" && $environment && $environment.params
      ? String($environment.params)
      : "DIRECT";
  const myRequest = {
    url: "https://my.ippure.com/v1/info",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1",
    },
    opts: { policy: policyName },
    timeout: 5000,
  };
  function handleError(msg) {
    const message = `<p style="text-align: center; font-family: -apple-system; font-size: large; font-weight: bold;">🛑 ${msg}</p>`;
    $done({ title: "🔎 IPPure 查询结果", htmlMessage: message });
  }
  function getFlagEmoji(countryCode) {
    if (!countryCode || typeof countryCode !== "string") return "🌍";
    const codePoints = countryCode
      .toUpperCase()
      .split("")
      .map((char) => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
  }
  function getRiskLevel(score) {
    if (score <= 25) return "<font color='#28a745'>低风险 ✅</font>";
    if (score <= 50) return "<font color='#ffc107'>中风险 🟡</font>";
    if (score <= 75) return "<font color='#ff8c00'>高风险 ⚠️</font>";
    return "<font color='#dc3545'>极高风险 ‼️</font>";
  }
  function generateHtmlMessage(data) {
    const flag = getFlagEmoji(data.countryCode);
    const ip = data.ip || "N/A";
    const isp = data.asOrganization || "N/A";
    const asn = data.asn ? `AS${data.asn}` : "N/A";
    let location = `${flag} ${data.countryCode || "N/A"}`;
    if (data.region) location += ` - ${data.region}`;
    if (data.city) location += ` - ${data.city}`;
    const typeStr = data.isResidential ? "住宅网络 🏠" : "数据中心 🏢";
    const score = Number(data.fraudScore) || 0;
    const riskInfo = getRiskLevel(score);
    const infos = [
      ["IP", ip],
      ["ISP", isp],
      ["ASN", asn],
      ["位置", location],
      ["类型", typeStr],
      ["欺诈值", `${score} 分`],
      ["风险等级", riskInfo],
    ];
    let res = `<div style="text-align: center; font-family: -apple-system; font-size: 15px; line-height: 1.5;">`;
    res += `<hr style="margin: 10px 0; border: 0; border-top: 1px solid #ddd;"/>`;
    infos.forEach((item) => {
      res += `<b><font color="#888">${item[0]} : </font></b><font color="#000">${item[1]}</font><br/>`;
    });
    res += `<hr style="margin: 10px 0; border: 0; border-top: 1px solid #ddd;"/>`;
    res += `<font color="#6959CD"><b>节点</b> ➟ ${policyName}</font>`;
    res += `</div>`;
    return res;
  }
  $task.fetch(myRequest).then(
    (response) => {
      try {
        const data = JSON.parse(response.body);
        const htmlMessage = generateHtmlMessage(data || {});
        console.log(`节点: ${policyName}\nIP: ${data && data.ip}\nRisk: ${data && data.fraudScore}`);
        $done({ title: "    🔎 IPPure 节点详情", htmlMessage });
      } catch (e) {
        handleError("解析失败");
      }
    },
    () => {
      handleError("查询超时");
    }
  );
})();
