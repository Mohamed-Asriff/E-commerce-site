# Eltronics E-Commerce Website

React + Vite storefront and admin console backed by **Supabase** (PostgreSQL, Auth, Row Level Security, and Realtime) and deployed via **Azure Static Web Apps**.

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create a Supabase project**
   - Go to [supabase.com](https://supabase.com/) and create a new project.
   - Open **SQL Editor** and run the full contents of [supabase/schema.sql](supabase/schema.sql).
     - Creates `products`, `customers`, `orders`, `store_settings`, and `admin_users` tables.
     - Configures Row Level Security (public read for `products`/`store_settings`; admin-only writes and admin-only access to `customers` and `orders`).
     - Enables Realtime updates across browsers and devices.
     - Seeds initial sample data safely (`ON CONFLICT DO NOTHING`).

3. **Create an admin account**
   - In Supabase Dashboard → **Authentication → Users → Add user**, create your admin user with email and password.
   - In **SQL Editor**, grant admin permissions to that user (replace with your email):
     ```sql
     INSERT INTO public.admin_users (user_id, email, role)
     SELECT id, email, 'admin'
     FROM auth.users
     WHERE lower(email) = lower('your-admin-email@example.com')
     ON CONFLICT (user_id) DO NOTHING;
     ```

4. **Configure environment variables**
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Fill in values from **Supabase Dashboard → Project Settings → API**:
     ```env
     VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
     VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
     ```
   - Only use the **anon (public)** key in Vite frontend variables. Never expose the `service_role` key.

5. **Run locally**
   ```bash
   npm run dev
   ```

## Deployment (Azure Static Web Apps via GitHub Actions)

1. In your GitHub repository, go to **Settings → Secrets and variables → Actions → New repository secret** and add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. The workflow in `.github/workflows/azure-static-web-apps-delightful-bush-0584d4d00.yml` passes those secrets into the Vite build automatically.
3. `public/staticwebapp.config.json` enables SPA fallback routing so direct loads and refreshes on routes like `/admin/products` or `/admin/customers` work properly.
4. Push to `main` to trigger deployment.

## Security Notes

- Admin credentials are no longer hardcoded in client-side source files.
- All database access is enforced server-side via Supabase Row Level Security (`public.is_admin()`).
- `.env` and `.env.*` (except `.env.example`) are excluded via `.gitignore`.
- Make sure `supabase/schema.sql` has been executed before testing CRUD operations.
