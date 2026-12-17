// حراج سوريا — حذف الحساب والبيانات نهائياً (متطلب Google Play).
//
// النشر:  supabase functions deploy delete-account
// المتغيرات SUPABASE_URL و SUPABASE_ANON_KEY و SUPABASE_SERVICE_ROLE_KEY
// يوفرها Supabase تلقائياً داخل Edge Functions — لا تضع أي سر في الكود.
//
// التدفق: التحقق من هوية المستدعي بتوكنه، حذف صوره وإعلاناته وبياناته،
// ثم حذف مستخدم المصادقة نفسه بمفتاح service_role.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json({ error: "server is not configured" }, 500);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) {
    return json({ error: "missing authorization token" }, 401);
  }

  // التحقق من هوية المستدعي بتوكنه هو — لا يمكن حذف حساب غيره
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser(token);
  if (userError || !user) {
    return json({ error: "invalid session" }, 401);
  }
  const userId = user.id;

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    // 1) حذف صور إعلاناته من التخزين
    const { data: ownListings } = await admin
      .from("listings")
      .select("id")
      .eq("owner_id", userId);
    const listingIds = (ownListings ?? []).map((l: { id: string }) => l.id);
    if (listingIds.length) {
      const { data: images } = await admin
        .from("listing_images")
        .select("storage_path")
        .in("listing_id", listingIds);
      const paths = (images ?? []).map(
        (i: { storage_path: string }) => i.storage_path,
      );
      if (paths.length) {
        await admin.storage.from("listing-images").remove(paths);
      }
    }

    // 2) حذف بياناته (الإعلانات تحذف صورها وصفوف المفضلة المرتبطة بها تباعاً)
    await admin.from("favourites").delete().eq("user_id", userId);
    await admin.from("blocks").delete().eq("blocker_id", userId);
    await admin.from("blocks").delete().eq("blocked_id", userId);
    await admin.from("terms_acceptances").delete().eq("user_id", userId);
    await admin.from("reports").delete().eq("reporter_id", userId);
    await admin.from("listings").delete().eq("owner_id", userId);
    await admin.from("profiles").delete().eq("id", userId);

    // 3) حذف مستخدم المصادقة نفسه
    const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
    if (deleteError) throw deleteError;

    return json({ ok: true });
  } catch (err) {
    console.error("delete-account failed", err);
    return json({ error: "failed to delete account" }, 500);
  }
});
