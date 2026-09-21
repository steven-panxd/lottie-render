# Optional demo analytics

Set `GA4_MEASUREMENT_ID=G-XXXXXXXXXX` for the demo server (or in the VPS Compose env file). Leave it unset to disable analytics. No analytics are included in library or CLI rendering.

Create a GA4 web stream for your demo and **turn off Enhanced Measurement**. This avoids automatic file names, form interactions and duplicate events. The demo explicitly sends:

| Event | Meaning |
| --- | --- |
| page_view | One page view after consent |
| render_start | Conversion requested; sample or upload |
| render_success | MP4 response fully received; duration in ms |
| render_failure | Failed conversion; HTTP status only (0 for network failure) |
| render_cancel | Visitor cancelled |
| download_click | Download clicked, not proof of a saved file |
| github_click | Repository link clicked; header, result, footer or body |

Visitors must opt in before the Google tag loads. They can decline or change their choice through Analytics preferences. Ads consent stays denied and Google Signals/ad personalization are disabled in the tag. Consent is stored locally; GA cookies are scoped to the demo hostname. No animation content, file names, API keys, raw error messages or user IDs are sent. URLs exclude arbitrary queries/fragments; only simple `utm_source`, `utm_medium`, and `utm_campaign` labels are retained. Referrers contain only their origin. Never put personal information in campaign labels.

Google still processes ordinary browser/network information when visitors opt in. The choice panel links its privacy policy. Browser blocking and declined consent mean GA4 counts are incomplete; these are frontend interaction counts, not authoritative server totals or unique npm users. GitHub clicks are not stars. Reports do not backfill earlier usage.

Use Realtime to verify collection, then Events/traffic acquisition for reporting. Mark `render_success` as a key event if useful. For local tests use a test ID with Google's script intercepted, so test runs do not pollute production. Do not enable Enhanced Measurement later without reviewing the data it collects.
