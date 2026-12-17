"use strict";
/* حراج سوريا — منطق الواجهة التجريبية (بيانات نموذجية، دون خادم) */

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

/* إعلانات تجريبية نموذجية — ليست إعلانات حقيقية */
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

/* الحالة والتخزين المحلي */
const LS_ADS = "haraj_sy_user_ads";
const LS_FAVS = "haraj_sy_favourites";
const loadJSON = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};
const saveJSON = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* التخزين غير متاح */ }
};

const state = {
  query: "",
  category: "",
  governorate: "",
  sort: "newest",
  favOnly: false,
  userAds: loadJSON(LS_ADS, []),
  favourites: new Set(loadJSON(LS_FAVS, []))
};

const $ = (id) => document.getElementById(id);
const escapeHTML = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function formatPrice(ad) {
  const num = Number(ad.price).toLocaleString("ar-SY-u-nu-latn");
  return ad.currency === "$" ? `${num} $` : `${num} ل.س`;
}
function timeAgo(ts) {
  const mins = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (mins < 60) return `قبل ${mins} دقيقة`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `قبل ${hours} ساعة`;
  const days = Math.round(hours / 24);
  return `قبل ${days} يوم`;
}
function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2600);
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

/* عرض الإعلانات */
function visibleAds() {
  let ads = [...state.userAds, ...SAMPLE_ADS];
  const q = state.query.trim();
  if (q) ads = ads.filter((a) => (a.title + " " + (a.description || "")).includes(q));
  if (state.category) ads = ads.filter((a) => a.category === state.category);
  if (state.governorate) ads = ads.filter((a) => a.governorate === state.governorate);
  if (state.favOnly) ads = ads.filter((a) => state.favourites.has(a.id));
  if (state.sort === "price-asc") ads.sort((a, b) => a.price - b.price);
  else if (state.sort === "price-desc") ads.sort((a, b) => b.price - a.price);
  else ads.sort((a, b) => b.createdAt - a.createdAt);
  return ads;
}

function render() {
  const ads = visibleAds();
  const grid = $("listings");
  grid.innerHTML = "";
  $("empty-state").hidden = ads.length > 0;
  $("results-count").textContent = ads.length ? `${ads.length} إعلان` : "";

  for (const ad of ads) {
    const card = document.createElement("article");
    card.className = "card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `عرض تفاصيل: ${ad.title}`);
    const fav = state.favourites.has(ad.id);
    card.innerHTML = `
      <div class="card-media">
        ${icon(ad.category)}
        <span class="card-badge">${escapeHTML(catName(ad.category))}</span>
        <button type="button" class="fav-btn" data-fav="${escapeHTML(ad.id)}"
          aria-pressed="${fav}" aria-label="${fav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}">${fav ? "♥" : "♡"}</button>
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHTML(ad.title)}</h3>
        <div class="card-price">${escapeHTML(formatPrice(ad))}</div>
        <div class="card-meta"><span>${escapeHTML(ad.governorate)}</span><span>${timeAgo(ad.createdAt)}</span></div>
      </div>`;
    card.addEventListener("click", (e) => {
      if (e.target.closest(".fav-btn")) return;
      openDetail(ad);
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDetail(ad); }
    });
    grid.appendChild(card);
  }

  grid.querySelectorAll(".fav-btn").forEach((btn) =>
    btn.addEventListener("click", () => toggleFavourite(btn.dataset.fav)));
}

function toggleFavourite(id) {
  if (state.favourites.has(id)) state.favourites.delete(id);
  else state.favourites.add(id);
  saveJSON(LS_FAVS, [...state.favourites]);
  render();
}

/* تفاصيل الإعلان */
function openDetail(ad) {
  const fav = state.favourites.has(ad.id);
  $("detail-content").innerHTML = `
    <div class="detail-media">${icon(ad.category)}</div>
    <h2 id="detail-title">${escapeHTML(ad.title)}</h2>
    <p class="detail-price">${escapeHTML(formatPrice(ad))}</p>
    <div class="detail-meta">
      <span>التصنيف: ${escapeHTML(catName(ad.category))}</span>
      <span>المحافظة: ${escapeHTML(ad.governorate)}</span>
      <span>نُشر ${timeAgo(ad.createdAt)}</span>
    </div>
    <p>${escapeHTML(ad.description || "لا يوجد وصف إضافي لهذا الإعلان.")}</p>
    <div class="detail-actions">
      <button type="button" class="btn btn-primary" id="detail-contact">إظهار رقم التواصل</button>
      <button type="button" class="btn btn-ghost" id="detail-fav" aria-pressed="${fav}">
        ${fav ? "♥ في المفضلة" : "♡ أضف إلى المفضلة"}
      </button>
    </div>
    <p class="form-hint" id="detail-contact-note" hidden>هذا إعلان تجريبي، لذا لا يوجد رقم تواصل حقيقي.</p>`;
  $("detail-contact").addEventListener("click", () => { $("detail-contact-note").hidden = false; });
  $("detail-fav").addEventListener("click", () => { toggleFavourite(ad.id); openDetail(ad); });
  showModal("detail-backdrop");
}

function showModal(id) { $(id).hidden = false; document.body.style.overflow = "hidden"; }
function hideModal(id) { $(id).hidden = true; document.body.style.overflow = ""; }

/* إضافة إعلان جديد */
function handlePost(e) {
  e.preventDefault();
  const form = e.target;
  const title = form.title.value.trim();
  const price = Number(form.price.value);
  const error = $("post-error");
  const fail = (msg) => { error.textContent = msg; error.hidden = false; };

  if (title.length < 5) return fail("يرجى إدخال عنوان واضح للإعلان (5 أحرف على الأقل).");
  if (!form.category.value) return fail("يرجى اختيار التصنيف.");
  if (!form.governorate.value) return fail("يرجى اختيار المحافظة.");
  if (!Number.isFinite(price) || price <= 0) return fail("يرجى إدخال سعر صحيح أكبر من صفر.");
  error.hidden = true;

  const ad = {
    id: "u" + Date.now().toString(36),
    title,
    category: form.category.value,
    governorate: form.governorate.value,
    price,
    currency: form.currency.value,
    description: form.description.value.trim(),
    createdAt: Date.now()
  };
  state.userAds.unshift(ad);
  saveJSON(LS_ADS, state.userAds);
  form.reset();
  hideModal("post-backdrop");
  state.category = ""; state.governorate = ""; state.query = ""; state.favOnly = false;
  $("search-input").value = ""; $("gov-filter").value = ""; $("fav-only").checked = false;
  document.querySelectorAll(".category-chip").forEach((chip) =>
    chip.setAttribute("aria-pressed", String(chip.dataset.category === "")));
  render();
  toast("تم نشر إعلانك بنجاح");
  document.getElementById("listings").scrollIntoView({ behavior: "smooth" });
}

/* ربط الأحداث */
function init() {
  buildControls();
  render();

  $("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    state.query = $("search-input").value;
    render();
  });
  $("search-input").addEventListener("input", (e) => { state.query = e.target.value; render(); });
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

  $("open-post").addEventListener("click", () => showModal("post-backdrop"));
  $("post-close").addEventListener("click", () => hideModal("post-backdrop"));
  $("detail-close").addEventListener("click", () => hideModal("detail-backdrop"));
  $("post-form").addEventListener("submit", handlePost);

  for (const id of ["detail-backdrop", "post-backdrop"]) {
    $(id).addEventListener("click", (e) => { if (e.target === $(id)) hideModal(id); });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { hideModal("detail-backdrop"); hideModal("post-backdrop"); }
  });
}

document.addEventListener("DOMContentLoaded", init);
