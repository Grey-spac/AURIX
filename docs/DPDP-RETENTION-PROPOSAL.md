# AURIX — DPDP Data Retention Proposal

**Status:** Draft for operator approval — NOT an active deletion policy  
**Prepared:** 10 December 2026  
**Implementation target:** Preview environment only; no production deployment or deletion is authorised by this document.

## 1. Important legal distinction

This is an operational proposal, not legal advice or a certification of compliance. The operator must confirm AURIX's legal form, GST registration, applicable tax/accounting obligations, customer volumes, contractual duties, litigation/chargeback exposure and vendor retention settings before approving any schedule.

The DPDP Rules, 2025 were notified on 13 November 2025. Rule 1(4) states that Rules 3, 5–16, 22 and 23 commence eighteen months after publication (13 May 2027). Rule 6(1)(e) specifies a one-year retention period for relevant security logs. Rule 8(3) specifies a minimum one-year retention for personal data, associated traffic data and other processing logs for the purposes in the Seventh Schedule, unless another law requires longer. These statutory periods must be implemented when applicable and must not be shortened by a generic cleanup job.

Rule 8(1)'s Third Schedule includes a three-year inactivity period for an e-commerce entity with at least two crore registered users in India, for specified purposes and subject to stated exceptions. Do not assume this threshold applies to AURIX; verify its status and applicability before relying on that schedule.

For GST-registered persons, CGST Act section 36 generally requires covered accounts/records to be retained for 72 months from the due date of the annual return for the relevant year, with a longer period where the statutory proceedings proviso applies. For companies, Companies Act section 128(5) requires books of account for at least eight financial years. Applicability depends on AURIX's actual legal/tax status. Preserve only the records needed for those statutory purposes and restrict access; do not retain every customer profile field merely because an invoice must be kept.

## 2. Proposed operational schedule (approval required)

| Data category | Proposed rule | Deletion / review trigger | Safeguards and exceptions |
|---|---|---|---|
| Unresolved contact enquiries | Keep while actively handling; review at 12 months from last meaningful contact | Close and review at 12 months; delete or anonymise when no longer needed | Preserve only if dispute, complaint, legal hold or statutory duty applies |
| Resolved contact enquiries | 12 months after closure | Delete/anonymise after 12 months | Retain minimum metadata only if needed to evidence handling; confirm legal basis |
| Approximate saved account location | Keep only while the customer feature is enabled and needed | Delete immediately on customer removal/withdrawal; otherwise review after 90 days without use | Do not infer precise location; keep location separate from order delivery address |
| Cookie/analytics/advertising consent receipts | Proposed 3 years after the last preference action | Review and delete/anonymise after 3 years, subject to claims/legal hold | Keep minimal proof: opaque visitor reference, notice version, categories, action and timestamp; no IP or user-agent by default |
| Security and access logs | At least 1 year where Rule 6(1)(e) applies | Review after 1 year; delete when statutory and incident-response need ends | Extend for active investigation/legal hold; restrict and protect logs |
| Processing/traffic logs | At least 1 year where Rule 8(3) applies to a Seventh Schedule purpose | Review after 1 year; delete when statutory and operational need ends | Align vendor/processor copies and backups; do not use a 90-day default |
| Marketing event/delivery logs | Proposed 1 year where they form covered processing logs; otherwise document a shorter necessity-based period | Review after 1 year | Minimise event fields; no raw email/phone or free-text; respect consent withdrawal |
| Inactive customer profile | Proposed review after 24 months of inactivity; no automatic deletion until account/order dependencies are mapped | Notify/review first; delete or anonymise only after dependency and legal-hold checks | Do not delete records needed for an active order, dispute, tax/accounting or fraud investigation |
| Orders, invoices, tax/accounting records | Retain according to applicable statutory schedule, not a blanket 24-month rule | Date calculation must be based on relevant financial/tax year and proceedings | GST section 36 may require 72 months from annual-return due date; Companies Act section 128(5) may require 8 financial years for companies |
| Backups and processor copies | Align with the approved source-record schedule and documented backup rotation | Expire through documented backup lifecycle after primary deletion | Record restore/re-delete process; verify Supabase, Vercel and any other processors' terms |

## 3. Proposed implementation safeguards

1. No destructive retention job is enabled until the operator approves this schedule and legal/accounting applicability is confirmed.
2. Use a dry-run report first: count eligible rows by table/category, oldest record date, and exclusion reason. Never print personal data in the report.
3. Add legal-hold and active-order exclusions before deletion.
4. Prefer anonymisation where full deletion would break referential integrity or where a minimal transaction record must remain.
5. Notify customers before any deletion where required by the applicable DPDP Rule 8 process; do not rely on a silent cron job.
6. Log job execution using counts and identifiers only; never log full names, emails, phone numbers, addresses or message contents.
7. Apply the same deletion/retention instructions to processors and backup copies where contractually and technically possible.
8. Test on synthetic data in Preview first. Production execution requires a separate explicit approval.

## 4. Approval checklist

The operator must confirm:

- [ ] AURIX legal entity / business form (individual, partnership, LLP, company, etc.).
- [ ] Whether AURIX is GST-registered and which records are statutory GST records.
- [ ] Whether AURIX is a company subject to Companies Act section 128.
- [ ] Whether AURIX meets the DPDP Third Schedule threshold of at least two crore registered users in India.
- [ ] Whether any disputes, chargebacks, investigations, legal holds or contractual duties require longer retention.
- [ ] Whether the proposed operational periods in section 2 are accepted or need adjustment.
- [ ] The responsible operator and monitored privacy/grievance contact.

## 5. Official references

- Digital Personal Data Protection Rules, 2025, G.S.R. 846(E), especially Rule 1 commencement, Rule 6 security safeguards and Rule 8 erasure/retention: https://egazette.gov.in/WriteReadData/2025/267650.pdf
- Central Goods and Services Tax Act, 2017, section 36: https://www.indiacode.nic.in/bitstream/123456789/15689/5/A2017-12.pdf
- Companies Act, 2013, section 128(5): https://upload.indiacode.nic.in/showfile?actid=AC_CG_61_1375_00003_00003_1594717497353&filename=the_companies_act%2C_2013_no._18_of_2013_date_29.08.2013.pdf&type=actfile

---
**No retention automation is authorised by this draft.**
