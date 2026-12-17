/* حراج سوريا — دوال نقية قابلة للاختبار (تعمل في المتصفح وNode دون مكتبات) */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.HarajHelpers = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /*
   * سعر صرف تقريبي جداً (ليرة سورية مقابل الدولار) يُستخدم فقط لترتيب
   * الإعلانات بالسعر عند اختلاط العملات، وليس لتحويل الأسعار المعروضة.
   * عدّله من config.js (sypPerUsd) عند تغيّر سعر الصرف بشكل كبير.
   */
  const DEFAULT_SYP_PER_USD = 13000;

  const CURRENCIES = ["$", "ل.س"];

  /* تطبيع النص العربي للبحث: همزات، ة/ه، ي/ى، تشكيل، تطويل، أرقام عربية */
  function normalizeArabic(value) {
    return String(value == null ? "" : value)
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[ً-ٰٟ]/g, "") // التشكيل
      .replace(/ـ/g, "") // التطويل
      .replace(/[إأآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function adSearchText(ad, categoryName) {
    return normalizeArabic(
      [ad.title, ad.description || "", ad.governorate || "", categoryName || ""].join(" ")
    );
  }

  function matchesQuery(ad, query, categoryName) {
    const q = normalizeArabic(query);
    if (!q) return true;
    const haystack = adSearchText(ad, categoryName);
    return q.split(" ").every((word) => haystack.includes(word));
  }

  /* قيمة السعر بالدولار تقريبياً لأغراض الترتيب فقط */
  function priceInUsd(ad, sypPerUsd) {
    const rate = Number(sypPerUsd) > 0 ? Number(sypPerUsd) : DEFAULT_SYP_PER_USD;
    const price = Number(ad && ad.price);
    if (!Number.isFinite(price)) return 0;
    return ad.currency === "$" ? price : price / rate;
  }

  function sortAds(ads, sort, sypPerUsd) {
    const list = [...ads];
    if (sort === "price-asc") {
      list.sort((a, b) => priceInUsd(a, sypPerUsd) - priceInUsd(b, sypPerUsd));
    } else if (sort === "price-desc") {
      list.sort((a, b) => priceInUsd(b, sypPerUsd) - priceInUsd(a, sypPerUsd));
    } else {
      list.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    }
    return list;
  }

  function formatPrice(ad) {
    const num = Number(ad.price).toLocaleString("ar-SY-u-nu-latn");
    return ad.currency === "$" ? `${num} $` : `${num} ل.س`;
  }

  /* «قبل ساعة» بصياغة عربية صحيحة عبر Intl */
  function timeAgo(ts, now) {
    const then = Number(ts);
    const current = Number(now == null ? Date.now() : now);
    if (!Number.isFinite(then)) return "";
    const diffMs = Math.max(0, current - then);
    const minutes = Math.floor(diffMs / 60000);
    let value;
    let unit;
    if (minutes < 60) {
      value = Math.max(1, minutes);
      unit = "minute";
    } else if (minutes < 60 * 24) {
      value = Math.floor(minutes / 60);
      unit = "hour";
    } else if (minutes < 60 * 24 * 30) {
      value = Math.floor(minutes / (60 * 24));
      unit = "day";
    } else if (minutes < 60 * 24 * 365) {
      value = Math.floor(minutes / (60 * 24 * 30));
      unit = "month";
    } else {
      value = Math.floor(minutes / (60 * 24 * 365));
      unit = "year";
    }
    try {
      return new Intl.RelativeTimeFormat("ar", { numeric: "always" }).format(-value, unit);
    } catch {
      return `قبل ${value}`;
    }
  }

  /* عدد النتائج بصياغة عربية صحيحة */
  function resultsCountText(count) {
    const n = Number(count) || 0;
    if (n === 0) return "";
    if (n === 1) return "إعلان واحد";
    if (n === 2) return "إعلانان";
    if (n >= 3 && n <= 10) return `${n} إعلانات`;
    if (n >= 11 && n <= 99) return `${n} إعلاناً`;
    return `${n} إعلان`;
  }

  function escapeHTML(s) {
    return String(s == null ? "" : s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  /* التحقق من شكل إعلان واحد قادم من التخزين المحلي أو الشبكة */
  function isValidStoredAd(ad) {
    return Boolean(
      ad &&
        typeof ad === "object" &&
        typeof ad.id === "string" &&
        ad.id.length > 0 &&
        typeof ad.title === "string" &&
        ad.title.trim().length > 0 &&
        typeof ad.category === "string" &&
        typeof ad.governorate === "string" &&
        Number.isFinite(Number(ad.price)) &&
        Number(ad.price) > 0 &&
        CURRENCIES.includes(ad.currency) &&
        Number.isFinite(Number(ad.createdAt))
    );
  }

  /* بيانات localStorage التالفة أو القديمة لا يجب أن تُسقط التطبيق */
  function validateStoredAds(value) {
    if (!Array.isArray(value)) return [];
    return value.filter(isValidStoredAd).map((ad) => ({
      ...ad,
      price: Number(ad.price),
      createdAt: Number(ad.createdAt),
      description: typeof ad.description === "string" ? ad.description : ""
    }));
  }

  function validateStoredFavourites(value) {
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((id) => typeof id === "string" && id.length > 0))];
  }

  return {
    DEFAULT_SYP_PER_USD,
    CURRENCIES,
    normalizeArabic,
    adSearchText,
    matchesQuery,
    priceInUsd,
    sortAds,
    formatPrice,
    timeAgo,
    resultsCountText,
    escapeHTML,
    isValidStoredAd,
    validateStoredAds,
    validateStoredFavourites
  };
});
