-- 4b4u website: secure Supabase setup
-- Run this entire file in Supabase Dashboard > SQL Editor.
-- No service-role key is used by the website. Admin access is granted only by inserting
-- a user ID into public.admin_users from the trusted SQL editor.

begin;

create table if not exists public.admin_users (
    user_id uuid primary key references auth.users(id) on delete cascade,
    created_at timestamptz not null default now()
);

create table if not exists public.admin_profiles (
    user_id uuid primary key references auth.users(id) on delete cascade,
    username text not null unique check (char_length(username) between 2 and 32),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.content_items (
    id uuid primary key default gen_random_uuid(),
    kind text not null check (kind in ('news','changelog','faq','staff','events','info','history')),
    title text not null check (char_length(title) between 1 and 140),
    category text not null default '' check (char_length(category) <= 80),
    body text not null default '' check (char_length(body) <= 10000),
    published boolean not null default true,
    created_by uuid references auth.users(id) on delete set null default auth.uid(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists content_items_kind_published_created_idx
    on public.content_items (kind, published, created_at desc);

create table if not exists public.site_settings (
    key text primary key check (key in ('site_tagline','site_description','eagler_ip','java_ip','discord_url')),
    value text not null,
    updated_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
    id uuid primary key default gen_random_uuid(),
    storage_path text not null unique,
    caption text not null default '' check (char_length(caption) <= 160),
    created_at timestamptz not null default now()
);

-- Safe helper: only checks membership in admin_users for the currently authenticated UID.
-- SECURITY DEFINER is narrowly scoped, uses an empty search_path and exposes only a boolean.
create or replace function public.is_4b4u_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.admin_users
        where user_id = (select auth.uid())
    );
$$;

revoke all on function public.is_4b4u_admin() from public, anon;
grant execute on function public.is_4b4u_admin() to authenticated;

-- Enable RLS on every application table.
alter table public.admin_users enable row level security;
alter table public.admin_profiles enable row level security;
alter table public.content_items enable row level security;
alter table public.site_settings enable row level security;
alter table public.gallery_items enable row level security;

-- Explicit table privileges. admin_users is never directly readable or writable by browser clients.
revoke all on public.admin_users from anon, authenticated;
revoke all on public.admin_profiles from anon, authenticated;
revoke all on public.content_items from anon, authenticated;
revoke all on public.site_settings from anon, authenticated;
revoke all on public.gallery_items from anon, authenticated;

grant select on public.content_items to anon, authenticated;
grant insert, update, delete on public.content_items to authenticated;

grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;

grant select on public.gallery_items to anon, authenticated;
grant insert, update, delete on public.gallery_items to authenticated;

grant select, insert, update, delete on public.admin_profiles to authenticated;

-- Published content is readable by everyone. Admins can also read drafts and manage all entries.
drop policy if exists "Public can read published content" on public.content_items;
create policy "Public can read published content"
    on public.content_items for select to anon, authenticated
    using (published = true);

drop policy if exists "Admins can manage content" on public.content_items;
create policy "Admins can manage content"
    on public.content_items for all to authenticated
    using ((select public.is_4b4u_admin()))
    with check ((select public.is_4b4u_admin()));

-- Public website settings are readable by visitors; only admins can change them.
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
    on public.site_settings for select to anon, authenticated
    using (true);

drop policy if exists "Admins can manage site settings" on public.site_settings;
create policy "Admins can manage site settings"
    on public.site_settings for all to authenticated
    using ((select public.is_4b4u_admin()))
    with check ((select public.is_4b4u_admin()));

-- Public gallery metadata; writes are admin-only.
drop policy if exists "Public can read gallery metadata" on public.gallery_items;
create policy "Public can read gallery metadata"
    on public.gallery_items for select to anon, authenticated
    using (true);

drop policy if exists "Admins can manage gallery metadata" on public.gallery_items;
create policy "Admins can manage gallery metadata"
    on public.gallery_items for all to authenticated
    using ((select public.is_4b4u_admin()))
    with check ((select public.is_4b4u_admin()));

-- Admin profile information is only available to approved admins.
drop policy if exists "Admins can manage admin profiles" on public.admin_profiles;
create policy "Admins can manage admin profiles"
    on public.admin_profiles for all to authenticated
    using ((select public.is_4b4u_admin()))
    with check ((select public.is_4b4u_admin()));

-- Public screenshots bucket. Downloads are public; upload/update/delete remain admin-only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    '4b4u-gallery',
    '4b4u-gallery',
    true,
    5242880,
    array['image/jpeg','image/png','image/webp']
)
on conflict (id) do update set
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view 4b4u gallery files" on storage.objects;
create policy "Public can view 4b4u gallery files"
    on storage.objects for select to anon, authenticated
    using (bucket_id = '4b4u-gallery');

drop policy if exists "Admins can upload 4b4u gallery files" on storage.objects;
create policy "Admins can upload 4b4u gallery files"
    on storage.objects for insert to authenticated
    with check (bucket_id = '4b4u-gallery' and (select public.is_4b4u_admin()));

drop policy if exists "Admins can update 4b4u gallery files" on storage.objects;
create policy "Admins can update 4b4u gallery files"
    on storage.objects for update to authenticated
    using (bucket_id = '4b4u-gallery' and (select public.is_4b4u_admin()))
    with check (bucket_id = '4b4u-gallery' and (select public.is_4b4u_admin()));

drop policy if exists "Admins can delete 4b4u gallery files" on storage.objects;
create policy "Admins can delete 4b4u gallery files"
    on storage.objects for delete to authenticated
    using (bucket_id = '4b4u-gallery' and (select public.is_4b4u_admin()));

-- Initial public settings. Existing admin-edited values are not overwritten.
insert into public.site_settings (key, value) values
    ('site_tagline', 'Your world. Your freedom.'),
    ('site_description', 'No rules. No limits. No protected bases. Explore a world where everything is possible. Build, survive and make your mark.'),
    ('eagler_ip', 'wss://4b4u.eagler.host'),
    ('java_ip', '4b4u.eagler.host'),
    ('discord_url', 'https://discord.gg/4Y8dMxH6zx')
on conflict (key) do nothing;

commit;
