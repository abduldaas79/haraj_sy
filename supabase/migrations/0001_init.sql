-- حراج سوريا — المخطط الأولي لقاعدة البيانات (Supabase / Postgres)
-- طبّقه من Supabase Dashboard → SQL Editor، أو عبر Supabase CLI:
--   supabase db push
-- ملاحظة: لا أسرار في هذا الملف. الحماية تتم عبر Row Level Security.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- تطبيع النص العربي للبحث (نفس قواعد helpers.js في الواجهة)
-- ---------------------------------------------------------------------------
create or replace function public.normalize_arabic(input text)
returns text
language sql
immutable
as $$
  select lower(
    regexp_replace(
      translate(
        coalesce(input, ''),
        'إأآٱةىؤئ٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹',
        'ااااهيوي01234567890123456789'
      ),
      '[ً-ٰٟـ]', '', 'g'
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- الجداول
-- ---------------------------------------------------------------------------

-- ملف المستخدم العام (الاسم المعروض فقط؛ لا بيانات خاصة هنا)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 5 and 90),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null check (category in (
    'cars', 'realestate', 'electronics', 'furniture',
    'jobs', 'services', 'clothes', 'other'
  )),
  governorate text not null check (governorate in (
    'دمشق', 'ريف دمشق', 'حلب', 'حمص', 'حماة', 'اللاذقية', 'طرطوس',
    'إدلب', 'درعا', 'السويداء', 'دير الزور', 'الرقة', 'الحسكة', 'القنيطرة'
  )),
  price numeric(14, 2) not null check (price > 0),
  currency text not null check (currency in ('USD', 'SYP')),
  contact_phone text check (char_length(contact_phone) <= 20),
  status text not null default 'active' check (status in ('active', 'sold', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- نص بحث مطبّع يشمل العنوان والوصف والمحافظة واسم التصنيف بالعربية
  search_text text generated always as (
    public.normalize_arabic(
      title || ' ' || description || ' ' || governorate || ' ' ||
      case category
        when 'cars' then 'سيارات'
        when 'realestate' then 'عقارات'
        when 'electronics' then 'إلكترونيات'
        when 'furniture' then 'أثاث'
        when 'jobs' then 'وظائف'
        when 'services' then 'خدمات'
        when 'clothes' then 'ملابس'
        else 'أخرى'
      end
    )
  ) stored
);

create table public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  storage_path text not null unique,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.favourites (
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  listing_id uuid references public.listings (id) on delete set null,
  reported_user_id uuid references auth.users (id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 60),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open'
    check (status in ('open', 'reviewed', 'actioned', 'dismissed')),
  created_at timestamptz not null default now(),
  -- بلاغ واحد لكل مستخدم عن الإعلان نفسه (منع الإغراق)
  unique (reporter_id, listing_id)
);

create table public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.terms_acceptances (
  user_id uuid not null references auth.users (id) on delete cascade,
  terms_version text not null,
  accepted_at timestamptz not null default now(),
  primary key (user_id, terms_version)
);

-- ---------------------------------------------------------------------------
-- فهارس
-- ---------------------------------------------------------------------------
create index listings_active_created_idx
  on public.listings (created_at desc) where status = 'active';
create index listings_category_idx on public.listings (category) where status = 'active';
create index listings_governorate_idx on public.listings (governorate) where status = 'active';
create index listings_owner_idx on public.listings (owner_id);
create index listings_search_trgm_idx
  on public.listings using gin (search_text gin_trgm_ops);
create index listing_images_listing_idx on public.listing_images (listing_id, sort_order);
create index reports_status_idx on public.reports (status, created_at desc);

-- ---------------------------------------------------------------------------
-- محفّزات: updated_at + إنشاء ملف تلقائي عند التسجيل
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger listings_set_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(coalesce(new.email, ''), '@', 1))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.favourites enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.terms_acceptances enable row level security;

-- profiles: قراءة عامة (اسم معروض فقط)، تعديل للمالك فقط
create policy "profiles are publicly readable"
  on public.profiles for select using (true);
create policy "users insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "users update own profile"
  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- listings: الجمهور يرى النشطة فقط، المالك يرى ويدير إعلاناته كلها
create policy "active listings are publicly readable"
  on public.listings for select
  using (status = 'active' or auth.uid() = owner_id);
create policy "users create own listings"
  on public.listings for insert
  with check (auth.uid() = owner_id and status = 'active');
create policy "owners update own listings"
  on public.listings for update
  using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "owners delete own listings"
  on public.listings for delete using (auth.uid() = owner_id);

-- listing_images: تتبع رؤية الإعلان وملكيته
create policy "images of visible listings are readable"
  on public.listing_images for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and (l.status = 'active' or l.owner_id = auth.uid())
    )
  );
create policy "owners add images to own listings"
  on public.listing_images for insert
  with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );
create policy "owners delete own listing images"
  on public.listing_images for delete
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );

-- favourites / blocks / terms_acceptances: خاصة بصاحبها بالكامل
create policy "users manage own favourites"
  on public.favourites for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users manage own blocks"
  on public.blocks for all
  using (auth.uid() = blocker_id) with check (auth.uid() = blocker_id);
create policy "users manage own terms acceptances"
  on public.terms_acceptances for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- reports: المستخدم يبلّغ ويرى بلاغاته؛ المعالجة للمشرف عبر service_role
create policy "users create own reports"
  on public.reports for insert with check (auth.uid() = reporter_id);
create policy "users read own reports"
  on public.reports for select using (auth.uid() = reporter_id);

-- صلاحيات الجداول (RLS يقيّد الصفوف فوقها)
grant select on public.profiles, public.listings, public.listing_images to anon;
grant select, insert, update, delete
  on public.profiles, public.listings, public.listing_images,
     public.favourites, public.blocks, public.terms_acceptances
  to authenticated;
grant select, insert on public.reports to authenticated;

-- ---------------------------------------------------------------------------
-- تخزين صور الإعلانات: قراءة عامة، رفع/حذف داخل مجلد المستخدم فقط
-- المسار المتوقع: <user_id>/<listing_id>/<filename>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('listing-images', 'listing-images', true)
on conflict (id) do nothing;

create policy "listing images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'listing-images');

create policy "users upload to own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users update own images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users delete own images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
