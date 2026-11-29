# 4b4u Website

Static GitHub Pages website with Supabase-powered public content and a protected admin dashboard.

## Repository structure

- `index.html` — public homepage
- `assets/` — shared CSS, public Supabase configuration, website renderer and admin code
- `admin/` — restricted admin dashboard
- `news/`, `changelog/`, `faq/`, `info/`, `gallery/`, `staff/`, `events/`, `history/` — editable public content pages
- `status/`, `players/`, `map/`, `spawn/`, `discord/` — integration placeholders; no fake live server data is shown
- `commands/` — 4b4u in-game commands
- `supabase/setup.sql` — database tables, storage bucket and Row Level Security policies
- `.github/workflows/pages.yml` — GitHub Pages deployment workflow

## Setup

1. Create a Supabase project.
2. Open `supabase/setup.sql` in the Supabase SQL Editor and run the complete script.
3. In Supabase Project Settings > API, copy the Project URL and the publishable key (or legacy anon key).
4. Put those two public values in `assets/config.js`. Never add a `service_role` or secret key to any file in this repository.
5. In Supabase Authentication settings, disable public sign-ups. Add the owner account manually in Authentication > Users using the dashboard.
6. Copy the new user's UUID from Authentication > Users. In the Supabase SQL Editor, grant admin access with:

   ```sql
   insert into public.admin_users (user_id)
   values ('PASTE-THE-USER-UUID-HERE');
   ```

7. Open `/admin/` and sign in using that user's email and password. Set the display username in the dashboard.
8. Keep only one active GitHub Pages deployment workflow. If the old broken workflow is still present, replace it or delete it so two workflows do not deploy at the same time.
9. Push the repository to the `main` branch. The included workflow uploads the `github-pages` artifact and deploys it.

## Security model

- There is no public admin registration UI.
- `admin_users` has no browser grants or RLS policies that let users self-promote.
- `public.is_4b4u_admin()` is a narrow security-definer check over the signed-in user's UUID. The function uses an empty `search_path` and returns only a boolean.
- Public visitors can read published content, settings and gallery metadata. Only approved admins can write them.
- The gallery bucket is public for reading, but RLS restricts upload, update and delete to admins.
- All rich text is rendered as plain text; HTML entered by admins is not executed.
- The public Supabase key is not a secret. Database RLS is the actual security boundary.

The username in this version is an administrator display name. Sign-in uses the account's email and password through Supabase Auth.
