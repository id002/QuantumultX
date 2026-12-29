// Updated: 2026-12-29 12:29:11 +08:00
(function main() {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const body = typeof $response !== "undefined" && $response && $response.body;
  if (!body) {
    $done({});
    return;
  }
  let obj;
  try {
    obj = JSON.parse(body);
  } catch (e) {
    $done({});
    return;
  }
  if (!obj || typeof obj !== "object" || !obj.data || typeof obj.data !== "object") {
    $done({});
    return;
  }
  try {
    if (url.includes("people/my")) {
      obj.data.floatingInfo = {};
      if (obj.data.memberInfo) delete obj.data.memberInfo;
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (url.includes("twins/v4/feed/course")) {
      if (obj.data.modules && typeof obj.data.modules === "object") {
        obj.data.modules = Object.values(obj.data.modules).filter(
          (m) => m && m.code !== "homepageCommonContainer" && m.code !== "homepageLive"
        );
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }
    if (/config\/v\d+\/basic/.test(url)) {
      if (obj.data.bottomBarControl && typeof obj.data.bottomBarControl === "object") {
        obj.data.bottomBarControl.defaultTab = "home";
        if (obj.data.bottomBarControl.tabs && typeof obj.data.bottomBarControl.tabs === "object") {
          obj.data.bottomBarControl.tabs = Object.values(obj.data.bottomBarControl.tabs).filter(
            (t) =>
              t &&
              (t.tabType === "home" || t.tabType === "dynamic_sports" || t.tabType === "personal")
          );
        }
      }
      obj.data.homeTabs = [
        {
          type: "homeRecommend",
          order: 1,
          name: "推荐",
          schema: "keep://homepage/homeRecommend",
          showInFewDays: 7,
          reverseSwitch: false,
          default: true,
        },
        {
          type: "homePrime",
          order: 2,
          name: "会员",
          schema: "keep://coursepage/homePrime",
          showInFewDays: 7,
          reverseSwitch: false,
          default: false,
        },
      ];
      $done({ body: JSON.stringify(obj) });
      return;
    }
  } catch (e) {}
  $done({});
})();
