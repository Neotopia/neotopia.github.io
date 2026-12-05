# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: recruiters and hiring managers** evaluating Lisa for a role that mixes Digital Analytics and Analytics Engineering. Typical situation: they open the link from LinkedIn or a job application, often on a phone, and skim for a few seconds before deciding whether to dig in.
- **Secondary: technical hiring managers / data leads** who want to judge depth (SQL, dbt, BigQuery, tracking quality) by opening the projects.
- Both FR and EN readers.

## Product Purpose

Personal portfolio of Lisa Momas, Digital Analytics specialist (4+ years: tracking implementation, data quality, decision dashboards) now building end-to-end Analytics Engineering skills (Python, dbt, BigQuery, pipeline architecture). Based in Paris.

Goal: land a **mixed Digital Analytics + Analytics Engineering role**, with both profiles shown on equal footing. Success means a recruiter understands who she is in seconds, sees credible proof of both skill sets, and reaches out on LinkedIn.

## Positioning

The bridge between the two halves of the data chain: someone who designs the tracking and measurement at the source *and* builds the pipelines and models that turn it into decisions (GA4/GTM/TagCommander → BigQuery/PostgreSQL → dbt → dashboards).

## Operating Context

- Visitors arrive mostly from LinkedIn, job applications and Medium articles.
- Projects live on GitHub (Neotopia); articles on Medium. Every project card currently links out to its repository.
- Bilingual site (EN default, FR toggle), language persisted across pages.

## Capabilities and Constraints

- Static site on GitHub Pages (neotopia.github.io): plain HTML/CSS/JS, no build step today; Tailwind via Play CDN (flagged by the audit; a static build is an accepted next step).
- Pages: `index.html` (portfolio), `politique-confidentialite.html` (privacy policy, FR/EN).
- Consent: the site's own FR/EN banner (`assets/js/consent.js`). GTM loads on every page with Consent Mode denied; every GTM tag requires `analytics_storage`, so nothing reaches Google before "Accept". A "Cookie settings" control in the footer re-opens the banner.
- Click tracking via `data-interaction-type` / `data-section` attributes → dataLayer; keep these attributes on interactive elements.
- **Privacy constraint:** no personal domain (`lisamomas.com` was removed from code and git history) and no personal contact data added to the site. Open question: the privacy policy still lists a personal Gmail as the GDPR contact.

## Brand Commitments

- Name: Lisa Momas; GitHub handle Neotopia.
- Visual identity: the original teal / Inter look stays (white ground, teal accents, hero waves, running rabbit). A four-season nature redesign was built and rejected on 2026-11-28 (archived in `.impeccable/archive/refonte-saisons-2026-11-28/`); a stronger custom direction may come later, possibly on another stack.
- Kept from that exploration: the rabbit's train on a thin rail down the left edge (wagons Tracking · BigQuery · dbt · Dashboard), with sample web-analytics metrics clearly labelled "sample / exemple".

## Evidence on Hand

- Three real projects on GitHub: E-commerce Analytics (GA4 / BigQuery: acquisition, funnel, retention cohorts, churn), Paris Real Estate (DVF open data, Python EL → BigQuery → dbt staging/marts/tests), Global Markets (Python → PostgreSQL → dbt → Metabase).
- Medium articles on digital analytics.
- Dashboard screenshots: some may exist; Lisa will provide them. Not yet in the repo.
- **No real project metrics yet.** Never fabricate figures: the current hero widgets (3.82 %, +18.4 %…) are invented and must be either removed or clearly labelled as sample data.

## Product Principles

1. Proof before decoration: the visual world frames the work, it never hides or replaces it.
2. Honest data: every number shown is real and sourced, or explicitly labelled as an example.
3. Two profiles, one story: tracking at the source and engineering downstream are shown as one continuous chain.
4. Skimmable in seconds, deep on demand: the essentials read fast on a phone; depth lives one click away.
5. Privacy by default: LinkedIn is the only contact channel; no personal data on the page.

## Accessibility & Inclusion

WCAG 2.2 AA as the target (audit 2026-11-28: contrast, reduced-motion alternatives, landmarks, touch targets). Every seasonal theme must keep AA contrast, and all ambient animation (train, trees, seasons) needs a calm `prefers-reduced-motion` alternative.
