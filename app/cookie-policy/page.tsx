import type { Metadata } from 'next';
import Link from 'next/link';
import { StoreShell } from '@/components/store-shell';

export const metadata: Metadata = {
  title: 'Cookie Policy | AURIX',
  description: 'How AURIX uses essential browser storage and optional analytics and advertising technologies.',
  alternates: { canonical: '/cookie-policy' },
};

export default function CookiePolicy() {
  return <StoreShell>
    <div className="page-hero glass"><div><span className="eyebrow">✦ YOUR PREFERENCES</span><h1>Cookie Policy</h1><p>Understand essential browser storage and control optional measurement technologies.</p><small>Last updated: 10 December 2026</small></div><img src="/brand/aurix-icon.png?v=20261210" alt="AURIX" onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src="/favicon.svg";}} /></div>
    <article className="content-panel glass legal-content">
      <p>AURIX currently uses first-party browser storage as well as optional third-party measurement tags. Not every browser-storage item is technically a cookie, but this policy covers cookies and similar technologies such as local storage and session storage.</p>

      <h2>1. Essential storage</h2>
      <p>Essential storage supports functions requested by the visitor and is not controlled by the optional analytics/advertising switches. Examples in the current code include:</p>
      <ul>
        <li><b>Shopping cart:</b> cart contents are saved in local storage so the basket can be restored during later visits.</li>
        <li><b>Authentication and account session:</b> the Supabase client maintains the browser authentication session needed for sign-in and account functions.</li>
        <li><b>Checkout continuity:</b> session storage is used for the recent order confirmation and to avoid firing the same client-side purchase event more than once in the same browser session.</li>
        <li><b>Privacy preference:</b> your optional analytics and advertising choices are saved in local storage under the AURIX consent record so the site can remember them.</li>
      </ul>

      <h2>2. Optional analytics</h2>
      <p>If Google Analytics 4 is configured and you enable Analytics, AURIX may load the Google Analytics tag to measure general page visits and permitted commerce events. The current implementation avoids sending page query strings and free-text search terms to analytics, because those fields may contain personal information.</p>

      <h2>3. Optional advertising and measurement</h2>
      <p>If enabled by the site operator and accepted by you, AURIX may load Google Tag Manager, Google Ads conversion measurement and Meta Pixel. The Google Tag Manager container is treated as advertising-controlled because the container may include advertising tags. The operator must review the contents of the container and ensure that every tag respects the consent signals. Server-side Meta Conversions API forwarding is paused in this release until advertising consent can be verified by the server.</p>

      <h2>4. Your choices</h2>
      <p>On your first visit, choose <b>Accept all</b>, <b>Reject optional</b> or <b>Customize</b>. In Customize, Analytics and Advertising can be managed separately. Essential storage remains active. To revisit or withdraw an optional choice, select <b>Cookie preferences</b> in the website footer. Your choice is saved in this browser; clearing browser storage or using a different browser/device may cause the question to appear again.</p>
      <p>When you save a choice, the website also attempts to send a minimal receipt to its same-origin privacy endpoint. If the Supabase migration and server-only database key are configured, that receipt stores a random browser reference, the selected categories, notice version, action and server timestamp. It does not store an IP address, browser user-agent, email address or phone number. If receipt storage is not configured, your browser choice still applies to tag loading, but a server-side receipt is not created.</p>

      <h2>5. Third-party technologies</h2>
      <p>When optional tags are enabled, the relevant third-party provider may set or read cookies or use similar identifiers under its own terms. Read <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">Google's partner-site data disclosure</a>, <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google's Privacy Policy</a> and <a href="https://www.facebook.com/privacy/policy/" target="_blank" rel="noopener noreferrer">Meta's Privacy Policy</a>.</p>

      <h2>6. Location and address tools</h2>
      <p>Browser geolocation is not a cookie. AURIX requests it only after a customer taps a location button and the browser permission is granted. Checkout address assistance may send coordinates to OpenStreetMap Nominatim to suggest an address. Account location sharing, when separately requested, stores an approximate rounded location that the customer can remove from the account controls.</p>

      <h2>7. Browser controls</h2>
      <p>You can clear cookies and local/session storage using your browser settings. Clearing essential storage may sign you out, empty your cart or remove saved privacy choices. Browser-level blocking may also affect checkout or account features.</p>

      <p>For more information about personal data, purposes, providers and privacy requests, read the <Link href="/privacy-policy">Privacy Notice</Link> or visit <Link href="/grievance-redressal">Grievance Redressal</Link>.</p>
      <p className="policy-note">The list of optional tags depends on the production configuration. The operator must maintain an inventory of all scripts and cookies actually deployed, including every tag inside Google Tag Manager, and update this policy when that inventory changes. A consent receipt does not replace review of the actual tags, vendor settings or consent signals.</p>
    </article>
  </StoreShell>;
}
