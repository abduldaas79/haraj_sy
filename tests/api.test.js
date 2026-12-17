"use strict";
/* اختبارات عميل Supabase مع fetch وهمي — لا شبكة حقيقية */
const test = require("node:test");
const assert = require("node:assert/strict");
const Api = require("../www/api.js");

const CONFIG = { supabaseUrl: "https://example.supabase.co", supabaseAnonKey: "anon-key" };

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

function fakeFetch(responses, calls) {
  return async (url, options) => {
    calls.push({ url, options });
    const next = responses.shift();
    return {
      ok: next.status >= 200 && next.status < 300,
      status: next.status,
      text: async () => (next.body == null ? "" : JSON.stringify(next.body))
    };
  };
}

test("isConfigured requires both URL and anon key", () => {
  assert.equal(Api.isConfigured({ supabaseUrl: "", supabaseAnonKey: "" }), false);
  assert.equal(Api.isConfigured({ supabaseUrl: "https://x.supabase.co" }), false);
  assert.equal(Api.isConfigured(null), false);
  assert.equal(Api.isConfigured(CONFIG), true);
});

test("signIn stores the session and sends apikey header", async () => {
  const calls = [];
  const storage = memoryStorage();
  const client = Api.createClient(CONFIG, {
    storage,
    fetch: fakeFetch(
      [{
        status: 200,
        body: {
          access_token: "tok",
          refresh_token: "ref",
          expires_in: 3600,
          user: { id: "user-1", email: "a@example.com" }
        }
      }],
      calls
    )
  });
  await client.signIn("a@example.com", "secret1");
  assert.equal(client.currentUser().id, "user-1");
  assert.match(calls[0].url, /\/auth\/v1\/token\?grant_type=password$/);
  assert.equal(calls[0].options.headers.apikey, "anon-key");
  assert.ok(storage.getItem(Api.SESSION_KEY).includes("tok"));
});

test("listListings maps rows to UI ads incl. currency and image URL", async () => {
  const calls = [];
  const client = Api.createClient(CONFIG, {
    storage: memoryStorage(),
    fetch: fakeFetch(
      [{
        status: 200,
        body: [{
          id: "l1",
          owner_id: "user-2",
          title: "هيونداي أفانتي",
          description: "حالة ممتازة",
          category: "cars",
          governorate: "دمشق",
          price: "8500.00",
          currency: "USD",
          contact_phone: "+963900000000",
          status: "active",
          created_at: "2026-12-17T10:00:00Z",
          listing_images: [{ storage_path: "user-2/l1/car.jpg", sort_order: 0 }]
        }]
      }],
      calls
    )
  });
  const ads = await client.listListings();
  assert.equal(ads.length, 1);
  assert.equal(ads[0].currency, "$");
  assert.equal(ads[0].price, 8500);
  assert.equal(
    ads[0].imageUrl,
    "https://example.supabase.co/storage/v1/object/public/listing-images/user-2/l1/car.jpg"
  );
  assert.match(calls[0].url, /status=eq\.active/);
});

test("API errors surface the server message", async () => {
  const client = Api.createClient(CONFIG, {
    storage: memoryStorage(),
    fetch: fakeFetch(
      [{ status: 400, body: { error_description: "Invalid login credentials" } }],
      []
    )
  });
  await assert.rejects(
    () => client.signIn("a@example.com", "wrong"),
    /Invalid login credentials/
  );
});

test("backend actions require a signed-in user", async () => {
  const client = Api.createClient(CONFIG, {
    storage: memoryStorage(),
    fetch: fakeFetch([], [])
  });
  await assert.rejects(() => client.createListing({ title: "x" }), /تسجيل الدخول/);
  await assert.rejects(() => client.deleteAccount(), /تسجيل الدخول/);
});

test("publishable key is sent as apikey only, never as Bearer", async () => {
  const calls = [];
  const client = Api.createClient(
    { supabaseUrl: "https://example.supabase.co", supabaseAnonKey: "sb_publishable_test123" },
    { storage: memoryStorage(), fetch: fakeFetch([{ status: 200, body: [] }], calls) }
  );
  await client.listListings();
  assert.equal(calls[0].options.headers.apikey, "sb_publishable_test123");
  assert.equal(calls[0].options.headers.Authorization, undefined);
});

test("legacy anon JWT is still sent as Bearer when signed out", async () => {
  const calls = [];
  const client = Api.createClient(
    { supabaseUrl: "https://example.supabase.co", supabaseAnonKey: "eyJlegacy.anon.jwt" },
    { storage: memoryStorage(), fetch: fakeFetch([{ status: 200, body: [] }], calls) }
  );
  await client.listListings();
  assert.equal(calls[0].options.headers.Authorization, "Bearer eyJlegacy.anon.jwt");
});
