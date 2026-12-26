// Updated: 2026-12-27 00:45:11 +08:00
let obj=JSON.parse($response.body);delete obj.adSlots,$done({body:JSON.stringify(obj)});
