# Night Shift

Campaign site for building nuclear power properly in Britain: clean power that works the night shift, alongside wind and solar. Keep the stations we have, build a fleet instead of one-offs, and stop gas setting the price of clean power.

An independent citizens' campaign. Not affiliated with any energy company, industry body, government or political party.

Plain static site for GitHub Pages: no build step, no dependencies.

```
index.html               the homepage
privacy.html             privacy policy
unsubscribe.html         one-click unsubscribe (link: unsubscribe.html?t=<token>)
assets/style.css         styles
assets/main.js           the Steady Line (one canvas, driven by scroll), live mix, sign-up, counter
assets/week.js           the still week: Britain's grid, 4–10 Nov 2026, hourly, in GW
data/still-week-2026-11.json   the same data as plain JSON
assets/config.js         Supabase URL, publishable key and this site's campaign slug (night-shift)
assets/supabase.js       tiny client for join_campaign / leave_campaign / campaign_star_count
supabase/add-campaign.sql  adds the night-shift list to the shared database (run once)
```

## Run locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## The picture

One canvas sits behind the page. It draws a real week of Britain's electricity as a landscape: nuclear along the bottom (the steady line), wind above it, and gas as smoke on top. As you scroll:

1. **Hero:** the week draws itself in.
2. **The still week:** a cursor moves to the moments in the text (Wed 20:00 wind at 10.7 GW, Sun 07:00 wind at 0.3 GW, Mon 17:00 gas at 24.9 GW) and the rest of the week dims.
3. **The cliff:** the nuclear band splits into five strata, one per station. Heysham 1 and Hartlepool switch off (March 2028), then Heysham 2 and Torness (March 2030), and gas takes their place. Hinkley Point C appears as a dashed outline. This one is a schematic: each station gets an equal share.
4. **Partners:** an illustration of the same week with three times as much nuclear, where the extra nuclear replaces gas. It's labelled on the page as an illustration, not a forecast.

Under `prefers-reduced-motion` every scene shows its end state with no movement.

## Data

- **The week:** [Elexon BMRS](https://bmrs.elexon.co.uk/generation-by-fuel-type) `FUELHH`, half-hourly generation by fuel type, averaged to hours (UTC). Transmission-connected plants only: rooftop solar and small embedded wind aren't in it, which is why there is no solar layer. Gas is CCGT + OCGT. Two missing half-hours were interpolated. The week was chosen because it had the lowest average wind of any seven days in the winter months (November to February) since November 2025.
- **Right now:** [NESO Carbon Intensity API](https://carbonintensity.org.uk/) `/generation`, fetched in the browser. If it fails, the chip stays hidden.

## Facts used

Every number on the page is listed with its source in the Sources section at the bottom of `index.html`. Check any new claim before adding it, and never compare Hinkley's strike price (2012 money) with wind auction prices (2024 money).

## Sign-ups

Sign-ups go to the shared Supabase project used by all of the campaigns, under the campaign `night-shift`. The database schema lives in the Siipy/emp repo (`supabase/schema.sql`). **Run `supabase/add-campaign.sql` once before launch**, or the form will fail with "unknown campaign". The member counter shows once there are at least 10 sign-ups.

This site's key can only call `join_campaign()`, `leave_campaign()` and the count; it can't read the member list. Never put the secret or service_role key in this repo.

## Before launch

- Pick and buy the domain, add a `CNAME` file, and update `privacy@nightshift.energy`, the `site` column in `supabase/add-campaign.sql`, and the share links.
- Add a 1200×630 `og:image` once the domain is known.
