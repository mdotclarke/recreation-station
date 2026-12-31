# Setting up Recreation Station

About 20 minutes, once. You need three free accounts: GitHub (you have it), Supabase and Vercel.

## 1. Create the database (Supabase)

1. Go to https://supabase.com, sign in with GitHub and click **New project**.
   - Name: `recreation-station`. Region: **West EU (Paris)** or **Central EU (Frankfurt)**.
   - Save the database password somewhere safe (you won't need it day to day).
2. When the project is ready, open **SQL Editor → New query**, paste the whole of
   [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
3. Open [`supabase/seed.sql`](supabase/seed.sql), put your and Ayla's real emails at the top,
   paste it into a new query and **Run**. Nothing is emailed to anyone: the emails are only the list of
   who may sign in. Justin and Catherine are optional; leave them as `null` and add them later
   from the Team page.
   This loads the January to November roadmap, areas, onboarding steps, starter crop plan and docs.
4. Paste [`supabase/garden-planner.sql`](supabase/garden-planner.sql) into another new query and **Run**.
   This adds the garden tables (beds, plants, the harvest and job log, paths and trees, seeds, saved plants, menus and recipes), and it is safe to run on a database you set up earlier.
5. Open **Project Settings → API keys** (or the **Connect** button) and copy:
   - the **Project URL** (`https://xxxx.supabase.co`)
   - the **publishable** (or `anon`) key. Never use the `secret` / `service_role` key in the app.

## 2. Put the site online (Vercel)

1. Go to https://vercel.com, sign in with GitHub, click **Add New → Project** and import
   the `recreation-station` repository.
2. Under **Environment Variables** add:
   - `VITE_SUPABASE_URL` = the Project URL
   - `VITE_SUPABASE_ANON_KEY` = the publishable/anon key
3. Click **Deploy**. You get an address like `https://recreation-station.vercel.app`
   (you can add your own domain later under Settings → Domains).

## 3. Connect sign-in to the site

In Supabase, **Authentication → URL Configuration**:
- **Site URL**: your Vercel address.
- **Redirect URLs**: add the same address, plus `http://localhost:5173` if you'll run it locally.

### Sign-in emails (important)

Supabase's built-in email sender is only for testing: it is heavily rate-limited and may only
deliver to your own Supabase team's addresses. Before inviting the wider team, add a real sender:

1. Create a free account at https://resend.com (3,000 emails a month free), add and verify a domain
   you own (or use their test sender to start), and create an API key.
2. In Supabase: **Authentication → Emails → SMTP Settings → Enable custom SMTP**:
   host `smtp.resend.com`, port `465`, user `resend`, password = the API key,
   sender e.g. `hq@yourdomain`, name `Recreation Station`.
3. Optional: under **Authentication → Emails → Templates → Magic Link**, change the wording to
   something friendlier ("Your link to Recreation Station").

Until that's done, you can still sign in with a password: in Supabase go to
**Authentication → Users → Add user → Create new user**, use an invited email, set a password
and tick **Auto confirm**. Then choose "Use a password instead" on the sign-in page.

## 4. Invite the team

Only people on the **Team** page can sign in. As an admin, click **Team → + Add person**, then send
them the site link. They enter their email and tap the link that arrives.

- **Admins** (Ayla, Mike, Justin) can change everything.
- Each **area** (Garden, Kitchen…) has a lead and a team. Add people to an area from its
  **Edit area** button. They can then edit that area's tasks and docs (and the crop plan for
  Garden, suppliers for Kitchen).
- Everyone can read everything, add tasks and docs, comment, and tick off their own tasks and onboarding.

On a phone, open the site and choose **Add to Home Screen** to use it like an app.

## Running it on your own computer (optional)

```bash
npm install
cp .env.example .env.local   # then fill in the two values
npm run dev                  # opens http://localhost:5173
```

### Live weather for the garden
The frost and watering alerts use average dates until someone sets where the garden is, on the
Calendar page (under Season). After that the page asks MET Norway (api.met.no, free, CC BY 4.0) for the forecast,
with the place rounded to about a kilometre. No account or key is needed.

### Jardin Sauvage on its own

`npm run build:planner` builds just the garden app (calendar, beds, plant catalogue, harvest year
and wild plant guide) into `dist-planner/`, with sample beds and no sign-in or database. It is the version used to try
it out before the full site is online.

Plant photos are in `public/foraging/`, with their credits in `src/garden/photos.json`. They come
from iNaturalist's open data under CC0, CC BY or CC BY-SA licences, so keep the credit next to each one.
Look at any new photo yourself before adding it, and check that it shows the right species. The map in
`src/garden/sightings.json` is made from the same data, with the department outline from france-geojson.
