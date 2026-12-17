"use strict";
/*
 * حراج سوريا — منطق الواجهة.
 * وضعان: «تجريبي» (بيانات نموذجية + localStorage) ما دام config.js فارغاً،
 * و«خادم» (Supabase عبر api.js) عند تعبئة الإعدادات.
 */

const H = window.HarajHelpers;
const CONFIG = window.HARAJ_CONFIG || {};
const BACKEND_MODE = Boolean(window.HarajApi && window.HarajApi.isConfigured(CONFIG));
const api = BACKEND_MODE ? window.HarajApi.createClient(CONFIG) : null;
const TERMS_VERSION = CONFIG.termsVersion || "2026-12-17";
const SYP_PER_USD = CONFIG.sypPerUsd || H.DEFAULT_SYP_PER_USD;

const GOVERNORATES = [
  "دمشق", "ريف دمشق", "حلب", "حمص", "حماة", "اللاذقية", "طرطوس",
  "إدلب", "درعا", "السويداء", "دير الزور", "الرقة", "الحسكة", "القنيطرة"
];

/* أيقونات SVG بسيطة مرسومة بالخطوط */
const ICONS = {
  cars: '<path d="M4 16l1.6-5.2A2 2 0 0 1 7.5 9.4h9a2 2 0 0 1 1.9 1.4L20 16"/><path d="M3 16h18v3h-2.2M3 19h2.2M8 19h8"/><circle cx="7" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>',
  realestate: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  electronics: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  furniture: '<path d="M6 11V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4"/><path d="M4 13a2 2 0 0 1 4 0v1h8v-1a2 2 0 0 1 4 0v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M7 20v-2M17 20v-2"/>',
  jobs: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v2M3 13h18"/>',
  services: '<path d="M14.5 6.5a4 4 0 0 1 5.6-3.7l-3 3 1.4 2.8 3-1.1a4 4 0 0 1-5.3 4.2L8 20.2a2.1 2.1 0 0 1-3-3l8.5-8.5a4 4 0 0 1 1-2.2z"/>',
  clothes: '<path d="M9 4L4 7l2 3 2-1v11h8V9l2 1 2-3-5-3a3 3 0 0 1-6 0z"/>',
  other: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'
};

const CATEGORIES = [
  { id: "cars", name: "سيارات" },
  { id: "realestate", name: "عقارات" },
  { id: "electronics", name: "إلكترونيات" },
  { id: "furniture", name: "أثاث" },
  { id: "jobs", name: "وظائف" },
  { id: "services", name: "خدمات" },
  { id: "clothes", name: "ملابس" },
  { id: "other", name: "أخرى" }
];
const catName = (id) => (CATEGORIES.find((c) => c.id === id) || {}).name || "أخرى";
const icon = (id) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[id] || ICONS.other}</svg>`;

/* إعلانات تجريبية نموذجية — تظهر في الوضع التجريبي فقط، ليست إعلانات حقيقية */
const now = Date.now();
const HOUR = 3600 * 1000;
const SAMPLE_ADS = [
  { id: "s1", title: "هيونداي أفانتي 2012 — أوتوماتيك، حالة ممتازة", category: "cars", governorate: "دمشق", price: 8500, currency: "$", createdAt: now - 2 * HOUR, description: "سيارة اقتصادية، محرك 1600، فحص كامل، إطارات جديدة. المعاينة في المزة (إعلان تجريبي)." },
  { id: "s2", title: "كيا ريو 2018 للبيع — عداد قليل", category: "cars", governorate: "حلب", price: 11200, currency: "$", createdAt: now - 5 * HOUR, description: "خالية العلام من الداخل، صيانة دورية موثقة، جاهزة للفراغ (إعلان تجريبي)." },
  { id: "s3", title: "شقة 120م² في جرمانا — طابق ثالث، إكساء جيد", category: "realestate", governorate: "ريف دمشق", price: 38000, currency: "$", createdAt: now - 3 * HOUR, description: "ثلاث غرف وصالة، تدفئة مركزية، قريبة من الخدمات والمواصلات (إعلان تجريبي)." },
  { id: "s4", title: "محل تجاري للإيجار في الحمراء", category: "realestate", governorate: "دمشق", price: 4500000, currency: "ل.س", createdAt: now - 26 * HOUR, description: "واجهة واسعة على الشارع الرئيسي، مناسب لجميع الأنشطة التجارية. الإيجار شهري (إعلان تجريبي)." },
  { id: "s5", title: "آيفون 13 — 128GB، بطارية 91٪", category: "electronics", governorate: "حمص", price: 520, currency: "$", createdAt: now - 1 * HOUR, description: "مع العلبة والشاحن الأصلي، بدون أي خدوش، كفالة محل أسبوع (إعلان تجريبي)." },
  { id: "s6", title: "لابتوب HP — كور i5 جيل عاشر، رام 16GB", category: "electronics", governorate: "اللاذقية", price: 390, currency: "$", createdAt: now - 8 * HOUR, description: "قرص SSD بسعة 512GB، شاشة 15.6 بوصة، مناسب للدراسة والعمل المكتبي (إعلان تجريبي)." },
  { id: "s7", title: "طقم كنب سبع مقاعد — قماش مخمل", category: "furniture", governorate: "حماة", price: 6500000, currency: "ل.س", createdAt: now - 12 * HOUR, description: "استعمال خفيف، لون بيج، إمكانية التوصيل داخل المدينة (إعلان تجريبي)." },
  { id: "s8", title: "غرفة نوم كاملة — خشب زان", category: "furniture", governorate: "طرطوس", price: 980, currency: "$", createdAt: now - 50 * HOUR, description: "سرير مزدوج وخزانة ستة أبواب وتسريحة، حالة جيدة جداً (إعلان تجريبي)." },
  { id: "s9", title: "مطلوب محاسب لشركة تجارية — خبرة سنتين", category: "jobs", governorate: "دمشق", price: 2500000, currency: "ل.س", createdAt: now - 6 * HOUR, description: "دوام كامل، إجادة برامج المحاسبة وإكسل. الراتب الشهري قابل للتفاوض حسب الخبرة (إعلان تجريبي)." },
  { id: "s10", title: "فرصة عمل: مندوب مبيعات في المنطقة الوسطى", category: "jobs", governorate: "حمص", price: 180, currency: "$", createdAt: now - 30 * HOUR, description: "راتب ثابت + عمولات، يشترط امتلاك سيارة ومعرفة بأسواق حمص وحماة (إعلان تجريبي)." },
  { id: "s11", title: "صيانة مكيفات وتركيب — خدمة منزلية سريعة", category: "services", governorate: "إدلب", price: 150000, currency: "ل.س", createdAt: now - 4 * HOUR, description: "فني مختص بتركيب وصيانة جميع أنواع المكيفات، كشف مجاني داخل المدينة (إعلان تجريبي)." },
  { id: "s12", title: "نقل أثاث داخل دمشق وريفها بأسعار مناسبة", category: "services", governorate: "ريف دمشق", price: 600000, currency: "ل.س", createdAt: now - 20 * HOUR, description: "سيارات مجهزة وعمالة مدربة لفك وتركيب الأثاث، حجز مسبق (إعلان تجريبي)." },
  { id: "s13", title: "عباية مطرزة فاخرة — مقاسات متعددة", category: "clothes", governorate: "حلب", price: 420000, currency: "ل.س", createdAt: now - 15 * HOUR, description: "قماش كريب فاخر وتطريز يدوي، متوفرة بعدة ألوان (إعلان تجريبي)." },
  { id: "s14", title: "دراجة نارية 150cc — موديل 2021", category: "other", governorate: "درعا", price: 1150, currency: "$", createdAt: now - 40 * HOUR, description: "محرك بحالة الوكالة، أوراق نظامية جاهزة للفراغ (إعلان تجريبي)." },
  { id: "s15", title: "أرض زراعية 4 دونمات قرب الفرات", category: "realestate", governorate: "دير الزور", price: 16000, currency: "$", createdAt: now - 72 * HOUR, description: "تربة خصبة وماء ري متوفر، طريق معبّد حتى باب الأرض (إعلان تجريبي)." },
  { id: "s16", title: "تلفاز سامسونج 55 بوصة 4K سمارت", category: "electronics", governorate: "الحسكة", price: 430, currency: "$", createdAt: now - 9 * HOUR, description: "شاشة كريستال، ريموت صوتي، استعمال سنة واحدة فقط (إعلان تجريبي)." }
];

/* الحالة والتخزين المحلي — البيانات التالفة لا تُسقط التطبيق */
const LS_ADS = "haraj_sy_user_ads";
const LS_FAVS = "haraj_sy_favourites";
const loadJSON = (key, fallback) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return parsed == null ? fallback : parsed;
  } catch {
    return fallback;
  }
};
/* يعيد true عند النجاح — فشل الحفظ يجب أن يظهر للمستخدم لا أن يُخفى */
const saveJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

const state = {
  query: "",
  category: "",
  governorate: "",
  sort: "newest",
  favOnly: false,
  userAds: H.validateStoredAds(loadJSON(LS_ADS, [])),
  backendAds: [],
  favourites: new Set(H.validateStoredFavourites(loadJSON(LS_FAVS, []))),
  blockedUserIds: new Set(),
  user: null,
  termsAccepted: false,
  loading: false
};

const $ = (id) => document.getElementById(id);
const escapeHTML = H.escapeHTML;

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 3200);
}

function isOwnAd(ad) {
  if (BACKEND_MODE) return Boolean(state.user && ad.ownerId === state.user.id);
  return state.userAds.some((a) => a.id === ad.id);
}

/* بناء التصنيفات وقوائم المحافظات */
function buildControls() {
  const wrap = $("categories");
  const all = document.createElement("button");
  all.type = "button";
  all.className = "category-chip";
  all.dataset.category = "";
  all.setAttribute("aria-pressed", "true");
  all.innerHTML = `${icon("other")}<span>الكل</span>`;
  wrap.appendChild(all);
  for (const c of CATEGORIES) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "category-chip";
    b.dataset.category = c.id;
    b.setAttribute("aria-pressed", "false");
    b.innerHTML = `${icon(c.id)}<span>${c.name}</span>`;
    wrap.appendChild(b);
  }
  wrap.addEventListener("click", (e) => {
    const btn = e.target.closest(".category-chip");
    if (!btn) return;
    state.category = btn.dataset.category;
    wrap.querySelectorAll(".category-chip").forEach((chip) =>
      chip.setAttribute("aria-pressed", String(chip === btn)));
    render();
  });

  for (const g of GOVERNORATES) {
    $("gov-filter").appendChild(new Option(g, g));
    $("post-gov").appendChild(new Option(g, g));
  }
  for (const c of CATEGORIES) $("post-category").appendChild(new Option(c.name, c.id));
}

function visibleAds() {
  let ads = BACKEND_MODE ? [...state.backendAds] : [...state.userAds, ...SAMPLE_ADS];
  if (state.blockedUserIds.size) {
    ads = ads.filter((a) => !a.ownerId || !state.blockedUserIds.has(a.ownerId));
  }
  if (state.query.trim()) {
    ads = ads.filter((a) => H.matchesQuery(a, state.query, catName(a.category)));
  }
  if (state.category) ads = ads.filter((a) => a.category === state.category);
  if (state.governorate) ads = ads.filter((a) => a.governorate === state.governorate);
  if (state.favOnly) ads = ads.filter((a) => state.favourites.has(a.id));
  return H.sortAds(ads, state.sort, SYP_PER_USD);
}

/*
 * البطاقة ليست زراً بحد ذاتها: عنوانها زر حقيقي يفتح التفاصيل، وزر المفضلة
 * زر مستقل بجانبه — فلا عناصر تفاعلية متداخلة، وEnter/Space على القلب
 * يعملان كما هو متوقع دون فتح التفاصيل.
 */
function render() {
  const ads = visibleAds();
  const grid = $("listings");
  grid.innerHTML = "";
  $("empty-state").hidden = ads.length > 0 || state.loading;
  $("empty-state").textContent = BACKEND_MODE && !state.backendAds.length && !state.loading
    ? "لا توجد إعلانات بعد. كن أول من ينشر إعلاناً!"
    : "لا توجد إعلانات مطابقة. جرّب تغيير كلمة البحث أو عوامل التصفية.";
  $("results-count").textContent = state.loading ? "جارٍ التحميل…" : H.resultsCountText(ads.length);

  for (const ad of ads) {
    const card = document.createElement("article");
    card.className = "card";
    const fav = state.favourites.has(ad.id);
    const media = ad.imageUrl
      ? `<img class="card-img" src="${escapeHTML(ad.imageUrl)}" alt="" loading="lazy">`
      : icon(ad.category);
    card.innerHTML = `
      <div class="card-media">
        ${media}
        <span class="card-badge">${escapeHTML(catName(ad.category))}</span>
        <button type="button" class="fav-btn" data-fav="${escapeHTML(ad.id)}"
          aria-pressed="${fav}" aria-label="${fav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}">${fav ? "♥" : "♡"}</button>
      </div>
      <div class="card-body">
        <h3 class="card-title"><button type="button" class="card-open">${escapeHTML(ad.title)}</button></h3>
        <div class="card-price">${escapeHTML(H.formatPrice(ad))}</div>
        <div class="card-meta"><span>${escapeHTML(ad.governorate)}</span><span>${escapeHTML(H.timeAgo(ad.createdAt))}</span></div>
      </div>`;
    card.addEventListener("click", (e) => {
      if (e.target.closest(".fav-btn")) return;
      openDetail(ad, e.target.closest(".card-open") || card.querySelector(".card-open"));
    });
    grid.appendChild(card);
  }

  grid.querySelectorAll(".fav-btn").forEach((btn) =>
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavourite(btn.dataset.fav);
    }));
}

async function toggleFavourite(id) {
  const wasFavourite = state.favourites.has(id);
  if (wasFavourite) state.favourites.delete(id);
  else state.favourites.add(id);

  if (BACKEND_MODE) {
    if (!state.user) {
      /* المفضلة محلية لغير المسجلين حتى يسجّلوا الدخول */
      if (!saveJSON(LS_FAVS, [...state.favourites])) {
        revertFavourite(id, wasFavourite);
        toast("تعذّر حفظ المفضلة في هذا المتصفح");
        return;
      }
      render();
      return;
    }
    render();
    try {
      await api.setFavourite(id, !wasFavourite);
    } catch {
      revertFavourite(id, wasFavourite);
      render();
      toast("تعذّر تحديث المفضلة، حاول مرة أخرى");
    }
    return;
  }

  if (!saveJSON(LS_FAVS, [...state.favourites])) {
    revertFavourite(id, wasFavourite);
    toast("تعذّر حفظ المفضلة في هذا المتصفح");
    return;
  }
  render();
}

function revertFavourite(id, wasFavourite) {
  if (wasFavourite) state.favourites.add(id);
  else state.favourites.delete(id);
}

/* حذف إعلان المستخدم نفسه (محلياً في الوضع التجريبي، وعلى الخادم في وضع الخادم) */
async function deleteOwnAd(ad) {
  if (!window.confirm("هل أنت متأكد من حذف هذا الإعلان؟")) return false;
  if (BACKEND_MODE) {
    try {
      await api.deleteListing(ad.id);
      state.backendAds = state.backendAds.filter((a) => a.id !== ad.id);
      render();
      toast("تم حذف إعلانك");
      return true;
    } catch {
      toast("تعذّر حذف الإعلان، حاول مرة أخرى");
      return false;
    }
  }
  const previous = state.userAds;
  state.userAds = state.userAds.filter((a) => a.id !== ad.id);
  if (!saveJSON(LS_ADS, state.userAds)) {
    state.userAds = previous;
    toast("تعذّر حذف الإعلان من هذا المتصفح");
    return false;
  }
  render();
  toast("تم حذف إعلانك");
  return true;
}

/* تفاصيل الإعلان */
function openDetail(ad, triggerEl) {
  const fav = state.favourites.has(ad.id);
  const own = isOwnAd(ad);
  const media = ad.imageUrl
    ? `<img class="detail-img" src="${escapeHTML(ad.imageUrl)}" alt="">`
    : icon(ad.category);
  const moderation = BACKEND_MODE && state.user && !own
    ? `<div class="detail-actions">
         <button type="button" class="btn btn-ghost" id="detail-report">الإبلاغ عن الإعلان</button>
         <button type="button" class="btn btn-ghost" id="detail-block">حظر المعلن</button>
       </div>`
    : "";
  $("detail-content").innerHTML = `
    <div class="detail-media">${media}</div>
    <h2 id="detail-title">${escapeHTML(ad.title)}</h2>
    <p class="detail-price">${escapeHTML(H.formatPrice(ad))}</p>
    <div class="detail-meta">
      <span>التصنيف: ${escapeHTML(catName(ad.category))}</span>
      <span>المحافظة: ${escapeHTML(ad.governorate)}</span>
      <span>نُشر ${escapeHTML(H.timeAgo(ad.createdAt))}</span>
    </div>
    <p>${escapeHTML(ad.description || "لا يوجد وصف إضافي لهذا الإعلان.")}</p>
    <div class="detail-actions">
      <button type="button" class="btn btn-primary" id="detail-contact">إظهار رقم التواصل</button>
      <button type="button" class="btn btn-ghost" id="detail-fav" aria-pressed="${fav}">
        ${fav ? "♥ في المفضلة" : "♡ أضف إلى المفضلة"}
      </button>
      ${own ? '<button type="button" class="btn btn-danger" id="detail-delete">حذف إعلاني</button>' : ""}
    </div>
    ${moderation}
    <p class="form-hint" id="detail-contact-note" hidden></p>`;

  $("detail-contact").addEventListener("click", () => {
    const note = $("detail-contact-note");
    note.hidden = false;
    if (BACKEND_MODE && ad.contactPhone) {
      const digits = ad.contactPhone.replace(/[^\d+]/g, "");
      note.innerHTML =
        `رقم التواصل: <a href="tel:${escapeHTML(digits)}" dir="ltr">${escapeHTML(ad.contactPhone)}</a>` +
        ` · <a href="https://wa.me/${escapeHTML(digits.replace(/^\+/, ""))}" target="_blank" rel="noopener">واتساب</a>`;
    } else if (BACKEND_MODE) {
      note.textContent = "لم يضف المعلن رقم تواصل لهذا الإعلان.";
    } else {
      note.textContent = "هذا إعلان تجريبي، لذا لا يوجد رقم تواصل حقيقي.";
    }
  });
  $("detail-fav").addEventListener("click", async () => {
    await toggleFavourite(ad.id);
    openDetail(ad, triggerEl);
  });
  if (own) {
    $("detail-delete").addEventListener("click", async () => {
      if (await deleteOwnAd(ad)) hideModal("detail-backdrop");
    });
  }
  const reportBtn = $("detail-report");
  if (reportBtn) {
    reportBtn.addEventListener("click", async () => {
      const reason = window.prompt(
        "سبب البلاغ؟ اكتب واحداً من: احتيال / محتوى مسيء / إعلان مكرر / ممنوعات / أخرى",
        "احتيال"
      );
      if (!reason) return;
      try {
        await api.reportListing(ad.id, ad.ownerId, reason.trim().slice(0, 60), "");
        toast("شكراً، تم إرسال بلاغك وسيراجعه المشرف");
      } catch {
        toast("تعذّر إرسال البلاغ، حاول مرة أخرى");
      }
    });
  }
  const blockBtn = $("detail-block");
  if (blockBtn) {
    blockBtn.addEventListener("click", async () => {
      if (!window.confirm("حظر هذا المعلن؟ لن تظهر إعلاناته لك بعد الآن.")) return;
      try {
        await api.blockUser(ad.ownerId);
        state.blockedUserIds.add(ad.ownerId);
        hideModal("detail-backdrop");
        render();
        toast("تم حظر المعلن");
      } catch {
        toast("تعذّر الحظر، حاول مرة أخرى");
      }
    });
  }
  showModal("detail-backdrop", triggerEl);
}

/*
 * النوافذ المنبثقة: نقل التركيز إلى الداخل عند الفتح، حبس Tab داخلها،
 * إغلاق بـ Escape، وإعادة التركيز إلى العنصر الذي فتحها عند الإغلاق.
 */
const modalState = { lastFocused: null };
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function showModal(id, triggerEl) {
  const backdrop = $(id);
  if (backdrop.hidden) {
    modalState.lastFocused = triggerEl || document.activeElement;
  }
  backdrop.hidden = false;
  document.body.style.overflow = "hidden";
  const first = backdrop.querySelector(FOCUSABLE);
  if (first) first.focus();
}

function hideModal(id) {
  const backdrop = $(id);
  if (backdrop.hidden) return;
  backdrop.hidden = true;
  if (!document.querySelector(".modal-backdrop:not([hidden])")) {
    document.body.style.overflow = "";
  }
  const target = modalState.lastFocused;
  modalState.lastFocused = null;
  if (target && typeof target.focus === "function" && document.contains(target)) {
    target.focus();
  }
}

function trapTab(e) {
  const open = [...document.querySelectorAll(".modal-backdrop:not([hidden])")];
  if (!open.length) return;
  const backdrop = open[open.length - 1];
  const focusables = [...backdrop.querySelectorAll(FOCUSABLE)].filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

/* إضافة إعلان جديد */
async function handlePost(e) {
  e.preventDefault();
  const form = e.target;
  const title = form.title.value.trim();
  const price = Number(form.price.value);
  const error = $("post-error");
  const fail = (msg) => {
    error.textContent = msg;
    error.hidden = false;
    error.scrollIntoView({ block: "nearest" });
  };

  if (title.length < 5) return fail("يرجى إدخال عنوان واضح للإعلان (5 أحرف على الأقل).");
  if (!form.category.value) return fail("يرجى اختيار التصنيف.");
  if (!form.governorate.value) return fail("يرجى اختيار المحافظة.");
  if (!Number.isFinite(price) || price <= 0) return fail("يرجى إدخال سعر صحيح أكبر من صفر.");
  error.hidden = true;

  const draft = {
    title,
    category: form.category.value,
    governorate: form.governorate.value,
    price,
    currency: form.currency.value,
    description: form.description.value.trim(),
    contactPhone: form.contactPhone ? form.contactPhone.value.trim() : ""
  };

  if (BACKEND_MODE) {
    if (!state.user) {
      hideModal("post-backdrop");
      showModal("auth-backdrop", $("open-post"));
      toast("سجّل الدخول أولاً لنشر إعلانك");
      return;
    }
    if (!$("post-terms").checked && !state.termsAccepted) {
      return fail("يجب الموافقة على شروط الاستخدام قبل النشر.");
    }
    const submitBtn = form.querySelector('[type="submit"]');
    submitBtn.disabled = true;
    try {
      if (!state.termsAccepted) {
        await api.acceptTerms(TERMS_VERSION);
        state.termsAccepted = true;
      }
      const created = await api.createListing(draft);
      const photo = $("post-photo").files && $("post-photo").files[0];
      if (photo) {
        try {
          created.imageUrl = await api.uploadListingImage(photo, created.id);
        } catch {
          toast("نُشر الإعلان لكن تعذّر رفع الصورة");
        }
      }
      state.backendAds.unshift(created);
      finishPost(form);
    } catch (err) {
      fail(`تعذّر نشر الإعلان: ${err.message || "خطأ غير متوقع"}`);
    } finally {
      submitBtn.disabled = false;
    }
    return;
  }

  const ad = {
    id: "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    ...draft,
    createdAt: Date.now()
  };
  const nextAds = [ad, ...state.userAds];
  if (!saveJSON(LS_ADS, nextAds)) {
    return fail("تعذّر حفظ الإعلان في هذا المتصفح (قد تكون مساحة التخزين ممتلئة). لم يُنشر الإعلان.");
  }
  state.userAds = nextAds;
  finishPost(form);
}

function finishPost(form) {
  form.reset();
  hideModal("post-backdrop");
  state.category = ""; state.governorate = ""; state.query = ""; state.favOnly = false;
  $("search-input").value = ""; $("gov-filter").value = ""; $("fav-only").checked = false;
  document.querySelectorAll(".category-chip").forEach((chip) =>
    chip.setAttribute("aria-pressed", String(chip.dataset.category === "")));
  render();
  toast("تم نشر إعلانك بنجاح");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("listings").scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth"
  });
}

/* المصادقة (وضع الخادم فقط) */
let authMode = "signin";

function refreshAuthUI() {
  const btn = $("auth-button");
  btn.hidden = !BACKEND_MODE;
  btn.textContent = state.user ? "حسابي" : "تسجيل الدخول";
  $("auth-form").hidden = Boolean(state.user);
  $("auth-account").hidden = !state.user;
  $("auth-title").textContent = state.user
    ? "حسابي"
    : authMode === "signin"
      ? "تسجيل الدخول"
      : "إنشاء حساب";
  if (state.user) $("auth-user-email").textContent = state.user.email || "";
}

async function afterAuthChange() {
  refreshAuthUI();
  if (!BACKEND_MODE) return;
  if (state.user) {
    try {
      const [favIds, blockedIds, accepted] = await Promise.all([
        api.listFavouriteIds(),
        api.listBlockedUserIds(),
        api.hasAcceptedTerms(TERMS_VERSION)
      ]);
      state.favourites = new Set(favIds);
      state.blockedUserIds = new Set(blockedIds);
      state.termsAccepted = accepted;
      $("post-terms").checked = accepted;
    } catch {
      /* تبقى المفضلة المحلية كما هي عند فشل الجلب */
    }
  } else {
    state.blockedUserIds = new Set();
    state.termsAccepted = false;
    state.favourites = new Set(H.validateStoredFavourites(loadJSON(LS_FAVS, [])));
  }
  render();
}

async function handleAuth(e) {
  e.preventDefault();
  const email = $("auth-email").value.trim();
  const password = $("auth-password").value;
  const error = $("auth-error");
  const fail = (msg) => { error.textContent = msg; error.hidden = false; };
  if (!email || password.length < 6) {
    return fail("أدخل بريداً صحيحاً وكلمة مرور من 6 أحرف على الأقل.");
  }
  error.hidden = true;
  const submitBtn = $("auth-submit");
  submitBtn.disabled = true;
  try {
    if (authMode === "signup") {
      const data = await api.signUp(email, password);
      if (!data || !data.access_token) {
        toast("تم إنشاء الحساب — تحقق من بريدك لتأكيد الحساب ثم سجّل الدخول");
        authMode = "signin";
        refreshAuthUI();
        return;
      }
    } else {
      await api.signIn(email, password);
    }
    state.user = api.currentUser();
    hideModal("auth-backdrop");
    toast("مرحباً بك في حراج سوريا");
    await afterAuthChange();
  } catch (err) {
    fail(`تعذّر إتمام العملية: ${err.message || "خطأ غير متوقع"}`);
  } finally {
    submitBtn.disabled = false;
  }
}

async function loadBackendListings() {
  state.loading = true;
  render();
  try {
    state.backendAds = await api.listListings();
  } catch {
    toast("تعذّر تحميل الإعلانات من الخادم، تحقق من اتصالك");
    state.backendAds = [];
  } finally {
    state.loading = false;
    render();
  }
}

/* تهيئة الواجهة حسب الوضع */
function applyModeUI() {
  if (!BACKEND_MODE) return;
  $("demo-note").hidden = true;
  $("footer-note").innerHTML =
    "<strong>حراج سوريا</strong> — إعلانات مبوّبة في جميع المحافظات السورية. " +
    "النشر والتواصل بين المستخدمين مباشرة، دون وسيط أو عمليات دفع داخل التطبيق.";
  $("post-phone-field").hidden = false;
  $("post-photo-field").hidden = false;
  $("post-terms-field").hidden = false;
  $("post-hint").textContent = "سيظهر إعلانك لجميع المستخدمين بعد النشر.";
}

/* ربط الأحداث */
async function init() {
  buildControls();
  applyModeUI();
  refreshAuthUI();
  render();

  $("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    state.query = $("search-input").value;
    render();
  });
  let searchTimer = null;
  $("search-input").addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = e.target.value;
      render();
    }, 120);
  });
  $("gov-filter").addEventListener("change", (e) => { state.governorate = e.target.value; render(); });
  $("sort-select").addEventListener("change", (e) => { state.sort = e.target.value; render(); });
  $("fav-only").addEventListener("change", (e) => { state.favOnly = e.target.checked; render(); });
  $("reset-filters").addEventListener("click", () => {
    state.query = ""; state.category = ""; state.governorate = "";
    state.sort = "newest"; state.favOnly = false;
    $("search-input").value = ""; $("gov-filter").value = "";
    $("sort-select").value = "newest"; $("fav-only").checked = false;
    document.querySelectorAll(".category-chip").forEach((chip) =>
      chip.setAttribute("aria-pressed", String(chip.dataset.category === "")));
    render();
  });

  $("open-post").addEventListener("click", (e) => {
    if (BACKEND_MODE && !state.user) {
      showModal("auth-backdrop", e.currentTarget);
      toast("سجّل الدخول أولاً لنشر إعلانك");
      return;
    }
    showModal("post-backdrop", e.currentTarget);
  });
  $("post-close").addEventListener("click", () => hideModal("post-backdrop"));
  $("detail-close").addEventListener("click", () => hideModal("detail-backdrop"));
  $("post-form").addEventListener("submit", handlePost);

  $("auth-button").addEventListener("click", (e) => showModal("auth-backdrop", e.currentTarget));
  $("auth-close").addEventListener("click", () => hideModal("auth-backdrop"));
  $("auth-form").addEventListener("submit", handleAuth);
  $("auth-toggle").addEventListener("click", () => {
    authMode = authMode === "signin" ? "signup" : "signin";
    $("auth-submit").textContent = authMode === "signin" ? "تسجيل الدخول" : "إنشاء حساب";
    $("auth-toggle").textContent =
      authMode === "signin" ? "ليس لديك حساب؟ أنشئ حساباً" : "لديك حساب؟ سجّل الدخول";
    $("auth-password").autocomplete =
      authMode === "signin" ? "current-password" : "new-password";
    refreshAuthUI();
  });
  $("auth-signout").addEventListener("click", async () => {
    try {
      await api.signOut();
    } catch {
      /* الجلسة المحلية تُمسح في كل الأحوال */
    }
    state.user = null;
    hideModal("auth-backdrop");
    toast("تم تسجيل الخروج");
    await afterAuthChange();
  });
  $("auth-delete").addEventListener("click", async () => {
    if (!window.confirm("سيُحذف حسابك وإعلاناتك وبياناتك نهائياً ولا يمكن التراجع. هل أنت متأكد؟")) return;
    try {
      await api.deleteAccount();
      state.user = null;
      hideModal("auth-backdrop");
      toast("تم حذف حسابك وبياناتك");
      await loadBackendListings();
      await afterAuthChange();
    } catch (err) {
      toast(`تعذّر حذف الحساب: ${err.message || "خطأ غير متوقع"}`);
    }
  });

  for (const id of ["detail-backdrop", "post-backdrop", "auth-backdrop"]) {
    $(id).addEventListener("click", (e) => { if (e.target === $(id)) hideModal(id); });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      hideModal("detail-backdrop");
      hideModal("post-backdrop");
      hideModal("auth-backdrop");
    } else if (e.key === "Tab") {
      trapTab(e);
    }
  });

  if (BACKEND_MODE) {
    const session = await api.ensureSession();
    state.user = session ? api.currentUser() : null;
    await loadBackendListings();
    await afterAuthChange();
  }
}

document.addEventListener("DOMContentLoaded", init);
