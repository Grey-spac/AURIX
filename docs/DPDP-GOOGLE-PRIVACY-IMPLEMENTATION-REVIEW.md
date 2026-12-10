# AURIX DPDP / Google Privacy Implementation Review

**Review date:** 10 December 2026  
**Source reviewed:** recovered AURIX Next.js project, 182 deployed source files plus recovery-only placeholders  
**Status:** privacy controls improved; production/legal compliance is not certified.

## 1. Changes made in this release

- Replaced the first-visit consent panel's 3-second auto-dismiss with a persistent choice prompt.
- Added three clear first-visit actions: Reject optional, Customize and Accept all. The customization view separates Analytics from Advertising and keeps Essential storage active.
- Added a versioned browser consent record (`aurix-consent-v2`) and migration from the previous `aurix-consent-v1` record. Choices can be revised through the footer's **Cookie preferences** action.
- Removed the account-page privacy-settings card and moved the reusable settings entry into the global footer. The footer is now available on account, cart and wishlist routes as well.
- Added Google Consent Mode defaults with analytics/ad storage, ad user data and ad personalization denied before Google tags are injected. The implementation blocks optional tags until the visitor makes a choice (basic consent flow).
- Stopped including URL query strings in page-view measurement and stopped forwarding free-text search terms in commerce events. Event payloads are restricted to a small allowlist of commerce fields.
- Paused server-side Meta Conversions API forwarding. The old implementation had no server-verifiable per-order advertising-consent record; browser-local consent could be bypassed by calling the endpoint directly. The API now returns HTTP 410 and the admin interface prevents re-enabling it. Any legacy stored CAPI token is deleted when the admin saves the paused integration.
- Added a dedicated Cookie Policy and expanded the Privacy Notice and Grievance Redressal page content.
- Added keyboard focus entry, focus trapping, Escape handling and focus restoration to the cookie-preferences dialog for improved accessibility.
- Removed a duplicate order-details route condition and removed arbitrary free-text `content_name` from marketing event payloads to reduce accidental personal-data collection.
- Added an explicit checkout notice that current-location coordinates are sent to OpenStreetMap Nominatim for address suggestions when the visitor actively uses the location button.
- Added conservative HTTP security headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`.
- Removed an unused standalone Google Analytics page-view component that was not consent-aware and could be accidentally reintroduced by a future import.
- Added `.env.example` with placeholders only and restored `assets/.gitkeep`.

## 2. DPDP Act / Rules timing verified on the review date

The Ministry of Electronics and Information Technology's commencement notification dated 13 November 2025 phases the DPDP Act provisions. The notification states that specified provisions commenced on publication, section 6(9) and section 27(1)(d) commence one year later (13 November 2026), and the main provisions listed in clause (c) commence eighteen months later (13 May 2027).

The Digital Personal Data Protection Rules, 2025 similarly state that Rules 1, 2 and 17–21 commence on publication; Rule 4 commences one year later (13 November 2026); and Rules 3, 5–16, 22 and 23 commence eighteen months after publication (13 May 2027).

Rule 3 is particularly relevant to notice design: it describes an independently understandable, clear notice that itemises personal data and specified purposes and provides a way to withdraw consent, exercise rights and complain to the Board. Rule 6 describes security safeguards, access controls, logs, backups and processor-contract measures; Rule 7 describes breach notification; Rule 8 addresses erasure/retention; Rule 9 requires a published contact for data-processing questions; and Rule 10 addresses verifiable parental consent for children.

**Official sources:**
- DPDP Act commencement notification, G.S.R. 843(E), 13 November 2025: https://egazette.gov.in/WriteReadData/2025/267647.pdf
- Digital Personal Data Protection Rules, 2025, G.S.R. 846(E), 13 November 2025: https://egazette.gov.in/WriteReadData/2025/267650.pdf
- MeitY DPDP Rules 2025 document listing and corrigendum: https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa

## 3. Google requirements considered

- Google Consent Mode documentation says default consent states must be set before tags or measurement commands, and states should be updated from user choices. It also describes persistence of choices. This release sets denied defaults and uses a basic mode that does not inject non-essential tags until the matching category is accepted.
- Google Search spam policies prohibit deceptive/misleading functionality and scaled content abuse. The code review did not certify all page content, product claims, structured data or backlinks against every Search policy.
- Google Merchant Center checkout guidance says refund/return information, terms and contact methods should be easy to find, and customer information must be handled securely. AURIX has contact, shipping, payment, return/refund and terms pages, but the operator must confirm their real-world accuracy and consistency with Merchant Center.
- Google Ads data collection/use policies require clear disclosures and responsible handling of customer data. The event layer now excludes arbitrary payload fields and query strings; production tags and conversion destinations still require review.
- Google Publisher privacy-disclosure policies apply where Google Publisher products/ad code are used. AURIX's current source shows Ads/Analytics measurement integrations, not enough evidence to conclude that AdSense/Ad Manager is deployed. Apply the publisher-specific policy if such a product is enabled.

**Official Google sources:**
- Consent Mode setup: https://developers.google.com/tag-platform/security/guides/consent
- Consent Mode overview: https://developers.google.com/tag-platform/security/concepts/consent-mode
- Search spam policies: https://developers.google.com/search/docs/essentials/spam-policies
- Merchant Center checkout requirements: https://support.google.com/merchants/answer/9158778?hl=en-in
- Google Ads data collection/use: https://support.google.com/adspolicy/answer/6020956?hl=en
- Publisher privacy disclosures (if Publisher products are used): https://support.google.com/publisherpolicies/answer/10437794

## 4. Source-specific findings and remaining production work

The recovered code indicates the following data flows:

- Supabase handles browser authentication and the application database. Privileged server operations use `SUPABASE_SECRET_KEY`; it must stay server-side.
- Account profile code can store optional date of birth, gender, interests and location fields. Shopping interests are gated by a separate personalization checkbox.
- Account location sharing requires a customer action and stores rounded coordinates in `customer_location_shares`; the account has a remove-location action.
- Checkout location assistance requests browser geolocation only after a button click and uses Nominatim reverse-geocoding. PIN-code lookup calls `api.postalpincode.in` after the customer requests a lookup.
- The checkout source currently says Cash on Delivery request only and that online payment is not configured. Update legal pages and privacy disclosures if a payment provider is later introduced.
- The existing newsletter source describes only local UI confirmation; do not represent it as a functioning subscription until a consent-aware email provider/backend is connected.

The following work is still required before the operator can claim full DPDP compliance or full Google-policy compliance:

1. **Business/controller identity:** confirm the exact legal name, address, privacy/grievance contact person, and a monitored mailbox. The current website shows “Rishabh Web & Digital Operations” and `rishabhgoko@gmail.com`; verify these are the correct accountable business details.
2. **Operational consent evidence:** the new cookie preference is stored in browser local storage only. It is suitable for client-side tag gating but is not a tamper-resistant server-side record and does not prove consent for account/profile/order data. Add server-side consent receipts with notice version, purpose/category, timestamp, method, withdrawal and user/session linkage before relying on them as legal evidence.
3. **Data-principal rights workflow:** provide a staffed access/correction/erasure/grievance process, identity-verification steps, tracking, response SLAs and an appropriate Data Protection Board escalation reference when available. The current page provides an email route, not an automated rights portal.
4. **Children:** the recovered code has no verifiable parental-consent system. Before enabling accounts for people under 18, implement age handling and verifiable parent/guardian consent and the required child-data restrictions. Do not rely on a simple checkbox as verification.
5. **Retention:** create and enforce a retention/deletion schedule for account data, orders, invoices, location records, marketing logs, backups and processor copies, accounting for legal retention duties.
6. **Security operations:** review Supabase Row Level Security and service-role use table-by-table; audit admin authorization on every admin route; add appropriate rate limits and abuse controls; confirm encryption, backups, least privilege, audit-log retention and breach-response playbooks. Implement the DPDP Rules' breach-notice process before its commencement date.
7. **Processor/vendor arrangements:** confirm current Supabase and Vercel plans/regions, DPA/processor clauses, Nominatim and PIN-code service terms, Google and Meta account configurations, sub-processors, cross-border processing and each vendor's retention settings.
8. **Google Tag Manager:** inspect every tag, trigger, custom HTML tag and server-side container. The site gates GTM loading behind Advertising consent, but a misconfigured container can still send more data than intended after it loads. Ensure all tags respect consent and do not pass PII, sensitive categories, precise location or raw URL query parameters.
9. **Google Merchant Center:** ensure the public business name/contact, product prices/availability, accepted payment methods, shipping charges/timelines, cancellation, return/refund terms and landing pages match Merchant Center settings and actual fulfilment operations.
10. **Search quality:** run Search Console, Rich Results Test, Lighthouse/Core Web Vitals and mobile usability checks on the deployed domain; review canonical URLs, indexability, structured data, image alt text, product descriptions and redirects. This source-only review cannot confirm ranking, crawling or policy approval.
11. **Production environment:** set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` in the correct Vercel environments. Never put the secret key in a `NEXT_PUBLIC_` variable. `.env.example` contains placeholders only.
12. **Consent QA:** before release, test Accept all, Reject optional, Analytics only, Advertising only, withdrawal from footer, reload persistence, private browsing/storage failures, Tag Assistant and browser network requests. Confirm no GA4/GTM/Meta request occurs before the matching choice.

## 5. Limitations

This is a source-code improvement and implementation checklist, not a legal opinion, penetration test, independent security audit, vendor audit or Google approval. The current archive did not include production environment values, full Supabase database policies/settings, live tag-container contents, Vercel project settings, payment processor agreements or operational retention records. Those must be reviewed separately by the accountable operator and qualified Indian counsel/privacy professional.


## 7. Verification status and deployment boundary

- Node.js 22.16.0: JavaScript syntax checks passed for `server.mjs` and `scripts/prepare-android-assets.mjs`.
- JSON parsing passed for `package.json`, `package-lock.json`, `tsconfig.json`, `vercel.json` and `lib/demo-catalog.json`.
- Static checks passed for the consent version, reject/customize/accept actions, footer preferences entry, removal of the account-page privacy-settings card, removal of the unused consent-unaware analytics component, and grievance route mapping.
- The full `npm ci` attempt did not complete because the execution environment could not complete package/network access. As a result, the full TypeScript check and Next.js production build are **not verified**; a global `tsc` invocation reports missing Next.js/React/Supabase module type declarations because dependencies were not installed.
- This local Next.js source tree is not yet committed to `Grey-spac/AURIX`. At review time, the target GitHub branch contains a separate static-preview project (`package.json` runs `node server.mjs`), while this recovered project is `aurix-storefront-next` and requires Next.js 15 / Node.js 22. The Vercel `aurix` project is linked to `Aurix-Space/Aurix`, not `Grey-spac/AURIX`. Do not claim a branch commit or Vercel preview until the recovered Next.js tree has been transferred to the requested branch and a deployment has built successfully.
