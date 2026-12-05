-- Night Shift: add this site's list to the shared members database.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run. Safe to re-run.
-- Until this runs, the sign-up form says "something went wrong" (join_campaign rejects unknown campaigns).
-- Change the site column once the domain is chosen.
insert into public.campaigns (slug, name, site) values
  ('night-shift', 'Night Shift', 'nightshift.energy')
on conflict (slug) do update set name = excluded.name, site = excluded.site;
