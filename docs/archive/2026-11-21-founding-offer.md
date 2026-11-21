# Founding offer, retired 21 Nov 2026

Retired by Dave's pricing update of 21 Nov 2026 (`quantai-audit-pricing-update.md`),
which replaced it with three fixed audit tiers ($2,000, $5,000 and $10,000 + GST).
Kept here so the removed copy isn't lost. None of it is served on any page.

`founding.js` (next to this file) is the counter that read the remaining spots
from the GTM engine's `/api/public/founding` endpoint. No page loads it any more.
The `data-until` behaviour it also carried (hiding the 10 December Christmas line
once the date has passed) now lives in `assets/until.js`.

## Copy that came off the site

- Strip under every hero: "Founding audits: $1,500 + GST, 3 left. See how it works"
- Price block: "$1,500", "+ GST · Founding audit"
- "Three founding audits at $1,500 + GST. Once they're gone, audits move to standard rates."
- Sold out state: "The three founding audits have gone."
- "Standard audits start at $2,000 + GST."
- "The founding price comes with three asks: an anonymised case study, half an hour of feedback, and your OK to use a short quote if you're happy with it."
- "If you go ahead with a build within 60 days, the fee comes off the build." (also in the FAQ:
  "If you do bring me back for a build inside 60 days, the audit fee comes off it.")
  Removed because the 60-day credit is an open item for Dave, not a decision.
- Not-for-profit FAQ: "Not-for-profits get 20% off a standard audit, so it starts at $1,600 + GST,
  and while the founding audits last you can take one of those at $1,500 + GST instead. The two don't stack."
- Email button subject: "AI audit" (now "Audit enquiry").

## Copy that came out of report page 3 (`tools/templates/report.html`)

- "Founding audit, fixed fee  $1,500 + GST"
- "Three founding audits at $1,500 + GST. Once they're gone, audits move to standard rates.
  In return I ask for an anonymised case study and half an hour of feedback on how it went."
