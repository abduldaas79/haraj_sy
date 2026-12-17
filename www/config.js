/*
 * إعدادات حراج سوريا — عدّل هذا الملف بعد إنشاء مشروع Supabase.
 *
 * 1) أنشئ مشروعاً على https://supabase.com
 * 2) طبّق supabase/migrations/0001_init.sql من SQL Editor
 * 3) انسخ Project URL والمفتاح العام (publishable key الذي يبدأ بـ sb_publishable_،
 *    أو anon key القديم) من Project Settings → API Keys
 * 4) الصقهما هنا. المفتاح العام آمن للنشر في الواجهة لأن الحماية تتم
 *    عبر Row Level Security في قاعدة البيانات.
 *    ⚠️ لا تضع مفتاح secret/service_role هنا أبداً.
 *
 * ما دامت القيم فارغة يعمل الموقع في «الوضع التجريبي» ببيانات نموذجية
 * محفوظة في المتصفح فقط.
 */
window.HARAJ_CONFIG = {
  supabaseUrl: "", // مثال: "https://xxxxxxxxxxxx.supabase.co"
  supabaseAnonKey: "",

  /*
   * سعر صرف تقريبي (ل.س مقابل $) يُستخدم فقط لترتيب الإعلانات بالسعر
   * عند اختلاط العملات. راجعه دورياً وعدّله عند الحاجة.
   */
  sypPerUsd: 13000,

  /* نسخة شروط الاستخدام الحالية — غيّرها عند تحديث terms.html */
  termsVersion: "2026-12-17"
};
