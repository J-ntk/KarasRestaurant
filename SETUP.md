# Karas Restaurant: setup

The new site is a Next.js app with a Supabase database. Guests see the menu, gallery,
reviews and a floor plan of free tables; booking requests reach Fatih on WhatsApp and
wait in the admin page at `/admin` until he accepts or declines them.

The old Framer export is kept in `legacy/` in case anything needs to be checked.

## 1. Create the database (Supabase, free plan)

1. Sign in at supabase.com and create a project. Region: Frankfurt (closest to Greece).
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, run it.
3. Paste all of `supabase/seed.sql`, run it. This loads the menu (145 dishes in 4 languages),
   a sample floor plan, the gallery and the settings.
4. **Project Settings > API**: copy the Project URL, the `anon` key and the `service_role` key.

## 2. Create Fatih's admin login

1. **Authentication > Users > Add user > Create new user**: Fatih's email and a password.
   Tick "Auto confirm user".
2. In **SQL Editor** run (with his email):

   ```sql
   insert into admins (user_id) select id from auth.users where email = 'FATIH_EMAIL_HERE';
   ```

3. **Authentication > Sign In / Providers**: turn off "Allow new users to sign up",
   so nobody else can create an account.

## 3. Deploy on Vercel

1. vercel.com > **Add New > Project** > import this GitHub repository, branch `redesign`
   (or `main` once it is merged). Framework: Next.js. Root: the repository root.
2. Environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = the Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = the anon key
   - Do **not** add the service_role key on Vercel.
3. Deploy, then open the `.vercel.app` address and check the site and `/admin`.

## 4. Point karasrestaurant.store at Vercel

The domain currently serves the old site through GitHub Pages (the `CNAME` file).

1. Vercel project > **Settings > Domains** > add `karasrestaurant.store` and `www.karasrestaurant.store`.
2. At the domain registrar, change the DNS records to the ones Vercel shows
   (an `A` record to Vercel's IP for the root, a `CNAME` to `cname.vercel-dns.com` for www).
   Remove the old GitHub Pages `A` records (185.199.x.x).
3. In GitHub > repository **Settings > Pages**, turn Pages off once Vercel shows the domain as valid.

## 5. Copy the photos off Framer (optional, recommended)

The photos, the hero video and the printed menu pages are still loaded from Framer's CDN.
To keep them working after the Framer site is closed, copy them into Supabase Storage once,
from your own computer:

```bash
cp .env.example .env.local      # fill in the URL, anon key and service_role key
npm install
npm run import-media
```

## 6. Supabase free plan: keep it awake

A free Supabase project pauses after a week with no visits. A live restaurant site gets
visits, but in the quiet winter months check the dashboard now and then, or upgrade.

## For Fatih: using the admin on the phone

Open `karasrestaurant.store/admin` on the phone, log in, then "Add to Home Screen".

- **Bookings**: requests waiting at the top. Accept or Decline opens WhatsApp with a ready
  message to the guest. "+ New" adds an agency booking or blocks tables; pick several
  tables to join them for a big group.
- **Tables**: drag tables to arrange the floor plan; tap one to change seats, shape or name.
  Add areas (Seafront, Inside...) and tables. Untick "Bookable online" for tables kept for walk-ins.
- **Gallery**: upload photos or videos from the phone, or paste an Instagram reel link.
  "Top" puts a video in the hero arch.
- **Menu**: edit dishes in 4 languages, prices, allergens, hide a dish.
- **Live music**: days, time, text and poster of the live-show pop-up.
- **Settings**: seating times, WhatsApp number, how far ahead guests can book, Google rating.

## Still to check

- The Romanian and Turkish menu texts were translated by Claude: a native speaker should read them.
- The sample floor plan (30 tables in 3 areas) is a placeholder: Fatih arranges the real one in **Tables**.
- The admin is in English.

## Local development

```bash
npm install
npm run dev      # http://localhost:3000, works without Supabase using lib/seed/seed.json
npm run lint     # type check
node scripts/build-seed.mjs   # regenerates the seed after editing scripts/menu-source.mjs
```
