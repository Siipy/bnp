# Night Shift

Campaign site for nuclear power, worldwide: the power that never clocks off. Wind and sun do the day shift; nuclear works the night. Keep the reactors we have, build fleets instead of one-offs, count nuclear as clean, and keep building renewables too.

An independent citizens' campaign. Not affiliated with any energy company, industry body, government or political party.

Plain static site for GitHub Pages: no build step, no dependencies.

```
index.html               the homepage
privacy.html             privacy policy
unsubscribe.html         one-click unsubscribe (link: unsubscribe.html?t=<token>)
assets/style.css         styles
assets/main.js           the trefoil and chain reaction (one canvas, driven by scroll), counters, sign-up
assets/config.js         Supabase URL, publishable key and this site's campaign slug (night-shift)
assets/supabase.js       tiny client for join_campaign / leave_campaign / campaign_star_count
supabase/add-campaign.sql  adds the night-shift list to the shared database (run once)
```

## Run locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## The look

Black, hazard yellow (#FFD400) and Cherenkov blue (#2F7BFF). Archivo at its widest and heaviest for display, Martian Mono for labels. Hazard-stripe details and a rotated hazard tape.

**The mark** is a radiation trefoil with a crescent moon for its core: the night shift. One canvas behind the page draws it big, slowly turning, with a Cherenkov glow and a live chain reaction: neutrons fly out from the core, split the nuclei scattered across the screen, and each split releases more. Scrolling moves the trefoil between scenes (hero, to the side behind stats, faint behind panels, beside the sign-up). Signing up sets off a burst.

Under `prefers-reduced-motion` nothing moves.

## Facts used

Every number on the page is listed with its source in the Sources section at the bottom of `index.html`. Check any new claim before adding it, and never compare Hinkley's strike price (2012 money) with wind auction prices (2024 money).

## Sign-ups

Sign-ups go to the shared Supabase project used by all of the campaigns, under the campaign `night-shift`. The database schema lives in the Siipy/emp repo (`supabase/schema.sql`). **Run `supabase/add-campaign.sql` once before launch**, or the form will fail with "unknown campaign". The member counter shows once there are at least 10 sign-ups.

This site's key can only call `join_campaign()`, `leave_campaign()` and the count; it can't read the member list. Never put the secret or service_role key in this repo.

## Before launch

- Pick and buy the domain, add a `CNAME` file, and update `privacy@nightshift.energy`, the `site` column in `supabase/add-campaign.sql`, and the share links.
- Add a 1200×630 `og:image` once the domain is known.
