/*
 * حراج سوريا — عميل Supabase خفيف عبر fetch مباشرة (دون أي مكتبة).
 * يغطي: المصادقة، الإعلانات، رفع الصور، المفضلة، البلاغات، الحظر،
 * قبول الشروط، وحذف الحساب. الحماية الحقيقية في Row Level Security.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.HarajApi = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SESSION_KEY = "haraj_sy_session";

  function isConfigured(config) {
    return Boolean(
      config &&
        typeof config.supabaseUrl === "string" &&
        config.supabaseUrl.trim().length > 0 &&
        typeof config.supabaseAnonKey === "string" &&
        config.supabaseAnonKey.trim().length > 0
    );
  }

  function memoryStorage() {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k)
    };
  }

  function defaultStorage() {
    try {
      return typeof localStorage !== "undefined" ? localStorage : memoryStorage();
    } catch {
      return memoryStorage();
    }
  }

  /* تحويل صف قاعدة البيانات إلى شكل الإعلان الذي تعرفه الواجهة */
  function listingFromRow(row, publicImageUrl) {
    const images = Array.isArray(row.listing_images)
      ? [...row.listing_images].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      : [];
    return {
      id: row.id,
      ownerId: row.owner_id,
      title: row.title,
      description: row.description || "",
      category: row.category,
      governorate: row.governorate,
      price: Number(row.price),
      currency: row.currency === "USD" ? "$" : "ل.س",
      contactPhone: row.contact_phone || "",
      status: row.status,
      createdAt: Date.parse(row.created_at) || Date.now(),
      imageUrl: images.length ? publicImageUrl(images[0].storage_path) : "",
      imagePaths: images.map((i) => i.storage_path)
    };
  }

  function createClient(config, options) {
    if (!isConfigured(config)) throw new Error("Supabase config is empty");
    const opts = options || {};
    const fetchImpl = opts.fetch || (typeof fetch !== "undefined" ? fetch.bind(globalThis) : null);
    if (!fetchImpl) throw new Error("fetch is not available");
    const storage = opts.storage || defaultStorage();
    const base = config.supabaseUrl.replace(/\/+$/, "");
    const anonKey = config.supabaseAnonKey;

    function getSession() {
      try {
        const raw = storage.getItem(SESSION_KEY);
        const session = raw ? JSON.parse(raw) : null;
        return session && session.access_token ? session : null;
      } catch {
        return null;
      }
    }

    function setSession(session) {
      if (!session || !session.access_token) {
        storage.removeItem(SESSION_KEY);
        return null;
      }
      const stored = {
        access_token: session.access_token,
        refresh_token: session.refresh_token || "",
        expires_at:
          session.expires_at ||
          Math.floor(Date.now() / 1000) + (Number(session.expires_in) || 3600),
        user: session.user || null
      };
      storage.setItem(SESSION_KEY, JSON.stringify(stored));
      return stored;
    }

    function currentUser() {
      const session = getSession();
      return session ? session.user : null;
    }

    async function parseResponse(res) {
      const text = await res.text();
      let data = null;
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
      }
      if (!res.ok) {
        const message =
          (data && (data.message || data.error_description || data.error || data.msg)) ||
          `طلب فاشل (${res.status})`;
        throw new Error(typeof message === "string" ? message : `طلب فاشل (${res.status})`);
      }
      return data;
    }

    async function request(path, { method = "GET", body, auth = true, headers = {} } = {}) {
      const session = auth ? getSession() : null;
      /* مفاتيح sb_publishable_ ليست JWT: تُرسل في apikey فقط، وAuthorization
         لجلسة المستخدم فقط. المفتاح القديم anon (JWT يبدأ بـ eyJ) يُرسل في كليهما. */
      const bearer = session ? session.access_token : (anonKey.startsWith("eyJ") ? anonKey : null);
      const res = await fetchImpl(`${base}${path}`, {
        method,
        headers: {
          apikey: anonKey,
          ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...headers
        },
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
      return parseResponse(res);
    }

    async function refreshSession() {
      const session = getSession();
      if (!session || !session.refresh_token) return null;
      const data = await request("/auth/v1/token?grant_type=refresh_token", {
        method: "POST",
        auth: false,
        body: { refresh_token: session.refresh_token }
      });
      return setSession(data);
    }

    /* جلسة صالحة أو null — يحدّث التوكن إن انتهى */
    async function ensureSession() {
      const session = getSession();
      if (!session) return null;
      if (session.expires_at && session.expires_at * 1000 > Date.now() + 30000) return session;
      try {
        return await refreshSession();
      } catch {
        setSession(null);
        return null;
      }
    }

    async function signUp(email, password) {
      const data = await request("/auth/v1/signup", {
        method: "POST",
        auth: false,
        body: { email, password }
      });
      /* إن كان تأكيد البريد مفعّلاً لن تعود جلسة فوراً */
      if (data && data.access_token) setSession(data);
      return data;
    }

    async function signIn(email, password) {
      const data = await request("/auth/v1/token?grant_type=password", {
        method: "POST",
        auth: false,
        body: { email, password }
      });
      return setSession(data);
    }

    async function signOut() {
      try {
        await request("/auth/v1/logout", { method: "POST" });
      } finally {
        setSession(null);
      }
    }

    function publicImageUrl(storagePath) {
      return `${base}/storage/v1/object/public/listing-images/${storagePath}`;
    }

    async function listListings({ limit = 100 } = {}) {
      const select =
        "id,owner_id,title,description,category,governorate,price,currency," +
        "contact_phone,status,created_at,listing_images(storage_path,sort_order)";
      const rows = await request(
        `/rest/v1/listings?select=${encodeURIComponent(select)}` +
          `&status=eq.active&order=created_at.desc&limit=${Number(limit) || 100}`
      );
      return (Array.isArray(rows) ? rows : []).map((row) => listingFromRow(row, publicImageUrl));
    }

    function requireUser() {
      const user = currentUser();
      if (!user || !user.id) throw new Error("يجب تسجيل الدخول أولاً");
      return user;
    }

    async function createListing(ad) {
      const user = requireUser();
      const rows = await request("/rest/v1/listings", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: {
          owner_id: user.id,
          title: ad.title,
          description: ad.description || "",
          category: ad.category,
          governorate: ad.governorate,
          price: ad.price,
          currency: ad.currency === "$" ? "USD" : "SYP",
          contact_phone: ad.contactPhone || null,
          status: "active"
        }
      });
      const row = Array.isArray(rows) ? rows[0] : rows;
      return listingFromRow({ ...row, listing_images: [] }, publicImageUrl);
    }

    /* حذف إعلان المستخدم = إخفاؤه (status=removed) مع بقاء سجل للإشراف */
    async function deleteListing(listingId) {
      requireUser();
      await request(`/rest/v1/listings?id=eq.${encodeURIComponent(listingId)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: { status: "removed" }
      });
    }

    async function uploadListingImage(file, listingId) {
      const user = requireUser();
      const safeName = String(file.name || "image.jpg").replace(/[^\w.\-]+/g, "_");
      const path = `${user.id}/${listingId}/${Date.now()}-${safeName}`;
      const session = getSession();
      const res = await fetchImpl(`${base}/storage/v1/object/listing-images/${path}`, {
        method: "POST",
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": file.type || "application/octet-stream",
          "x-upsert": "false"
        },
        body: file
      });
      await parseResponse(res);
      await request("/rest/v1/listing_images", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: { listing_id: listingId, storage_path: path, sort_order: 0 }
      });
      return publicImageUrl(path);
    }

    async function listFavouriteIds() {
      const user = requireUser();
      const rows = await request(
        `/rest/v1/favourites?select=listing_id&user_id=eq.${encodeURIComponent(user.id)}`
      );
      return (Array.isArray(rows) ? rows : []).map((r) => r.listing_id);
    }

    async function setFavourite(listingId, isFavourite) {
      const user = requireUser();
      if (isFavourite) {
        await request("/rest/v1/favourites", {
          method: "POST",
          headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
          body: { user_id: user.id, listing_id: listingId }
        });
      } else {
        await request(
          `/rest/v1/favourites?user_id=eq.${encodeURIComponent(user.id)}` +
            `&listing_id=eq.${encodeURIComponent(listingId)}`,
          { method: "DELETE", headers: { Prefer: "return=minimal" } }
        );
      }
    }

    async function reportListing(listingId, reportedUserId, reason, details) {
      const user = requireUser();
      await request("/rest/v1/reports", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: {
          reporter_id: user.id,
          listing_id: listingId,
          reported_user_id: reportedUserId || null,
          reason,
          details: details || ""
        }
      });
    }

    async function listBlockedUserIds() {
      const user = requireUser();
      const rows = await request(
        `/rest/v1/blocks?select=blocked_id&blocker_id=eq.${encodeURIComponent(user.id)}`
      );
      return (Array.isArray(rows) ? rows : []).map((r) => r.blocked_id);
    }

    async function blockUser(blockedUserId) {
      const user = requireUser();
      await request("/rest/v1/blocks", {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
        body: { blocker_id: user.id, blocked_id: blockedUserId }
      });
    }

    async function hasAcceptedTerms(version) {
      const user = requireUser();
      const rows = await request(
        `/rest/v1/terms_acceptances?select=terms_version` +
          `&user_id=eq.${encodeURIComponent(user.id)}` +
          `&terms_version=eq.${encodeURIComponent(version)}`
      );
      return Array.isArray(rows) && rows.length > 0;
    }

    async function acceptTerms(version) {
      const user = requireUser();
      await request("/rest/v1/terms_acceptances", {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
        body: { user_id: user.id, terms_version: version }
      });
    }

    /* حذف الحساب نهائياً عبر Edge Function (متطلب Google Play) */
    async function deleteAccount() {
      requireUser();
      await request("/functions/v1/delete-account", { method: "POST", body: {} });
      setSession(null);
    }

    return {
      getSession,
      ensureSession,
      currentUser,
      signUp,
      signIn,
      signOut,
      listListings,
      createListing,
      deleteListing,
      uploadListingImage,
      publicImageUrl,
      listFavouriteIds,
      setFavourite,
      reportListing,
      listBlockedUserIds,
      blockUser,
      hasAcceptedTerms,
      acceptTerms,
      deleteAccount
    };
  }

  return { isConfigured, createClient, listingFromRow, SESSION_KEY };
});
