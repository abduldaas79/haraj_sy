"use strict";
/* اختبارات الدوال النقية — التشغيل: npm test  (أو node --test tests/) */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("../www/helpers.js");

test("normalizeArabic: hamza variants, ة/ه, ي/ى, diacritics, tatweel, digits", () => {
  assert.equal(H.normalizeArabic("آيفون"), "ايفون");
  assert.equal(H.normalizeArabic("إلكترونيات"), "الكترونيات");
  assert.equal(H.normalizeArabic("عباية"), "عبايه");
  assert.equal(H.normalizeArabic("موسى"), "موسي");
  assert.equal(H.normalizeArabic("سَيَّارَة"), "سياره");
  assert.equal(H.normalizeArabic("سيـــارة"), "سياره");
  assert.equal(H.normalizeArabic("آيفون ١٣"), "ايفون 13");
  assert.equal(H.normalizeArabic("  دمشق   حلب "), "دمشق حلب");
  assert.equal(H.normalizeArabic(null), "");
});

test("matchesQuery: normalized search incl. category and governorate", () => {
  const ad = {
    title: "آيفون 13 — 128GB",
    description: "مع العلبة والشاحن",
    governorate: "حمص",
    category: "electronics"
  };
  assert.ok(H.matchesQuery(ad, "ايفون", "إلكترونيات"));
  assert.ok(H.matchesQuery(ad, "١٣", "إلكترونيات"));
  assert.ok(H.matchesQuery(ad, "حمص", "إلكترونيات"));
  assert.ok(H.matchesQuery(ad, "الكترونيات", "إلكترونيات"));
  assert.ok(H.matchesQuery(ad, "ايفون حمص", "إلكترونيات"));
  assert.ok(!H.matchesQuery(ad, "دمشق", "إلكترونيات"));
  assert.ok(H.matchesQuery(ad, "", "إلكترونيات"));
});

test("priceInUsd + sortAds: currencies are not compared by raw number", () => {
  const iphone = { id: "a", price: 520, currency: "$", createdAt: 1 };
  const service = { id: "b", price: 150000, currency: "ل.س", createdAt: 2 };
  const laptop = { id: "c", price: 390, currency: "$", createdAt: 3 };
  // 150,000 SYP at 13,000 SYP/$ ≈ $11.5 — cheapest, not most expensive
  assert.ok(H.priceInUsd(service, 13000) < 12);
  assert.equal(H.priceInUsd(iphone, 13000), 520);
  assert.deepEqual(
    H.sortAds([iphone, service, laptop], "price-asc", 13000).map((a) => a.id),
    ["b", "c", "a"]
  );
  assert.deepEqual(
    H.sortAds([iphone, service, laptop], "price-desc", 13000).map((a) => a.id),
    ["a", "c", "b"]
  );
  assert.deepEqual(
    H.sortAds([iphone, service, laptop], "newest", 13000).map((a) => a.id),
    ["c", "b", "a"]
  );
  // Bad rate falls back to the default instead of dividing by zero
  assert.ok(H.priceInUsd(service, 0) > 0);
});

test("resultsCountText: Arabic plural forms", () => {
  assert.equal(H.resultsCountText(0), "");
  assert.equal(H.resultsCountText(1), "إعلان واحد");
  assert.equal(H.resultsCountText(2), "إعلانان");
  assert.equal(H.resultsCountText(5), "5 إعلانات");
  assert.equal(H.resultsCountText(10), "10 إعلانات");
  assert.equal(H.resultsCountText(11), "11 إعلاناً");
  assert.equal(H.resultsCountText(16), "16 إعلاناً");
  assert.equal(H.resultsCountText(100), "100 إعلان");
});

test("timeAgo: Arabic relative time with correct units", () => {
  const nowTs = Date.UTC(2026, 11, 17, 12, 0, 0);
  const minute = 60 * 1000;
  assert.match(H.timeAgo(nowTs - 1 * minute, nowTs), /دقيقة/);
  assert.match(H.timeAgo(nowTs - 5 * minute, nowTs), /5|٥/);
  assert.match(H.timeAgo(nowTs - 60 * minute, nowTs), /ساعة/);
  assert.match(H.timeAgo(nowTs - 3 * 60 * minute, nowTs), /ساعات|ساعة/);
  assert.match(H.timeAgo(nowTs - 24 * 60 * minute, nowTs), /يوم/);
  assert.match(H.timeAgo(nowTs - 3 * 24 * 60 * minute, nowTs), /أيام|يوم/);
  assert.equal(H.timeAgo("not-a-date", nowTs), "");
});

test("validateStoredAds: corrupt storage cannot crash init", () => {
  assert.deepEqual(H.validateStoredAds(null), []);
  assert.deepEqual(H.validateStoredAds("junk"), []);
  assert.deepEqual(H.validateStoredAds({ not: "an array" }), []);
  assert.deepEqual(H.validateStoredAds([null, 42, "x", {}]), []);
  const good = {
    id: "u1",
    title: "سيارة للبيع",
    category: "cars",
    governorate: "دمشق",
    price: "8500",
    currency: "$",
    createdAt: 123
  };
  const badPrice = { ...good, id: "u2", price: -5 };
  const badCurrency = { ...good, id: "u3", currency: "EUR" };
  const result = H.validateStoredAds([good, badPrice, badCurrency]);
  assert.equal(result.length, 1);
  assert.equal(result[0].price, 8500);
  assert.equal(result[0].description, "");
});

test("validateStoredFavourites: only unique string ids survive", () => {
  assert.deepEqual(H.validateStoredFavourites(null), []);
  assert.deepEqual(H.validateStoredFavourites("junk"), []);
  assert.deepEqual(H.validateStoredFavourites(["a", "a", 1, null, "", "b"]), ["a", "b"]);
});

test("escapeHTML escapes markup", () => {
  assert.equal(
    H.escapeHTML('<script>alert("x")</script>'),
    "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"
  );
});
