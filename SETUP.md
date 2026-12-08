# Karas Restaurant: setup

The new site is a Next.js app that runs entirely on Vercel: a Neon Postgres database and a
Vercel Blob store for uploaded photos and videos, both added from the Vercel dashboard, on
their free plans. Guests see the menu, gallery, reviews and a floor plan of free tables;
booking requests reach Fatih on WhatsApp and wait in the admin page at `/admin` until he
accepts or declines them.

The old Framer export is kept in `legacy/` in case anything needs to be checked.

## 1. Put the project on Vercel

1. vercel.com > **Add New > Project** > import this GitHub repository, branch `redesign`
   (or `main` once it is merged). Framework: Next.js. Root: the repository root.
2. Deploy once. The site already works with the built-in menu and photos, without bookings.

## 2. Add the database (Neon, free)

1. In the Vercel project: **Storage > Create Database > Neon** (Serverless Postgres), Free plan,
   region Frankfurt (closest to Greece). Connect it to the project for all environments.
   Vercel adds `DATABASE_URL` to the project for you.
2. Open the database in the Neon console (**Open in Neon**) > **SQL Editor**.
3. Paste all of `db/schema.sql`, run it. Then paste all of `db/seed.sql`, run it.
   This loads the menu (145 dishes in 4 languages), a sample floor plan, the gallery and the settings.

## 3. Add the photo and video store (Vercel Blob, free)

1. **Storage > Create > Blob**, access **Public**, connect it to the project.
   Vercel adds `BLOB_READ_WRITE_TOKEN` for you.

## 4. Set Fatih's password and redeploy

1. **Settings > Environment Variables**, add:
   - `ADMIN_PASSWORD` = Fatih's admin password, at least 8 characters (12+ is better).
   - `SESSION_SECRET` = any long random text (for example from a password generator).
2. **Deployments > ... > Redeploy**. Open `/admin` and sign in with the password.
   Changing `ADMIN_PASSWORD` later signs every phone out. After 8 wrong tries the login
   waits 15 minutes.

## 5. Point karasrestaurant.store at Vercel

The domain currently serves the old site through GitHub Pages (the `CNAME` file).

1. Vercel project > **Settings > Domains** > add `karasrestaurant.store` and `www.karasrestaurant.store`.
2. At the domain registrar, change the DNS records to the ones Vercel shows
   (an `A` record to Vercel's IP for the root, a `CNAME` to `cname.vercel-dns.com` for www).
   Remove the old GitHub Pages `A` records (185.199.x.x).
3. In GitHub > repository **Settings > Pages**, turn Pages off once Vercel shows the domain as valid.

## 6. Copy the photos off Framer (optional, recommended)

The photos, the hero video and the printed menu pages are still loaded from Framer's CDN.
To keep them working after the Framer site is closed, copy them into Vercel Blob once,
from your own computer:

```bash
npm install
npx vercel link && npx vercel env pull .env.local   # or copy DATABASE_URL and BLOB_READ_WRITE_TOKEN by hand
npm run import-media
```

## Free plan limits worth knowing

- **Vercel Blob (Hobby): 1 GB of storage** and 10 GB of downloads a month. Photos are shrunk
  on the phone before upload, so they are small; videos are the big ones (each is capped at
  50 MB). Delete old videos from the Gallery tab now and then, or post long ones as Instagram
  reels, which cost nothing. If a limit is passed, uploads stop working for up to 30 days;
  nothing is charged.
- **Neon (Free): 1 GB database**, far more than the site needs. The database sleeps after
  5 minutes with no visits and wakes on the next one, so the first page load after a quiet
  spell can take a second longer.
- **Vercel Hobby** is meant for personal, non-commercial projects. A restaurant site is
  commercial, so check Vercel's fair use terms; if it matters, the Pro plan removes the
  question (the database and blob store stay the same).

## For Fatih: using the admin on the phone

Open `karasrestaurant.store/admin` on the phone, log in, then "Add to Home Screen".

- **Bookings**: requests waiting at the top. Accept or Decline opens WhatsApp with a ready
  message to the guest. "+ New" adds an agency booking or blocks tables; pick several
  tables to join them for a big group.
- **Tables**: drag tables to arrange the floor plan; tap one to change seats, shape or name.
  Add areas (Seafront, Inside...) and tables. Untick "Bookable online" for tables kept for walk-ins.
- **Reviews**: copy good Google reviews (name, stars, text, language, month) word for word;
  each one hangs as a postcard on the site. The Google score and count are set here too.
- **Gallery**: upload photos or videos from the phone, or paste an Instagram reel link.
  "Top" puts a video in the hero arch.
- **Menu**: edit dishes in 4 languages, prices, allergens, hide a dish.
- **Live music**: days, time, text and poster of the live-show pop-up.
- **Settings**: seating times, WhatsApp number, how far ahead guests can book, Google rating.

## Updating the database later

`db/schema.sql` only adds what is missing (`create table if not exists`), so after an update
that adds a table (for example `reviews`), paste the whole file into the Neon SQL Editor again.
It does not touch existing data.

## Outside services

The site loads nothing from other companies at runtime except: the photos still on Framer's
CDN until step 6 is done, and an Instagram reel's own player when a guest taps a reel.
No chat widget, no review widget, no map embed; fonts are bundled with the site.

## Still to check

- The Romanian and Turkish menu texts were translated by Claude: a native speaker should read them.
- The sample floor plan (30 tables in 3 areas) is a placeholder: Fatih arranges the real one in **Tables**.
- The admin is in English.
- No reviews are filled in: Fatih adds real ones in **Reviews** (the site never shows made-up reviews).

## Local development

```bash
npm install
npm run dev      # http://localhost:3000, works without a database using lib/seed/seed.json
npm run lint     # type check
node scripts/build-seed.mjs   # regenerates the seed after editing scripts/menu-source.mjs
```

## If the site says the database needs an update

After an update that adds something new (for example the reviews), open /admin. If a yellow box says "The database needs a quick update", tap **Update database now**. It only adds what is missing and keeps every booking and photo. Running db/schema.sql again in the Neon SQL editor does the same thing.
