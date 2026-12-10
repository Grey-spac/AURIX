import type { Metadata } from 'next';
import Link from 'next/link';
import { StoreShell } from '@/components/store-shell';

export const metadata: Metadata = {
  title: 'Privacy Notice | AURIX',
  description: 'How AURIX handles account, order, location, browser-storage and optional analytics information.',
  alternates: { canonical: '/privacy-policy' },
};

export default function PrivacyPolicy() {
  return <StoreShell>
    <div className="page-hero glass"><div><span className="eyebrow">✦ YOUR PRIVACY MATTERS</span><h1>Privacy Notice</h1><p>Clear information about the personal data used to operate AURIX and your choices.</p><small>Last updated: 10 December 2026</small></div><img src="/brand/aurix-icon.png?v=20261210" alt="AURIX" onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src="/favicon.svg";}} /></div>
    <article className="content-panel glass legal-content">
      <p><b>About this notice</b></p>
      <p>This notice describes the data practices visible in the current AURIX website build. It should be read with the <Link href="/cookie-policy">Cookie Policy</Link>, <Link href="/terms-and-conditions">Terms &amp; Conditions</Link>, and the store's <Link href="/contact">contact details</Link>. The operator must keep this notice aligned with the integrations, vendors and business processes actually enabled in production.</p>

      <h2>1. Who operates AURIX and how to contact us</h2>
      <p>The website currently identifies its operator as <b>Rishabh Web &amp; Digital Operations</b>. For privacy questions, requests or grievances, contact <a href="mailto:rishabhgoko@gmail.com?subject=AURIX%20privacy%20request">rishabhgoko@gmail.com</a> or use the details on the <Link href="/contact">Contact page</Link>. The operator should ensure that the displayed business identity and privacy contact remain accurate and monitored.</p>

      <h2>2. Personal data the website may process</h2>
      <ul>
        <li><b>Account and profile information:</b> name, email address, phone number, sign-in/session information and, where a customer chooses to provide them, gender, shopping interests and city/state/country details. AURIX does not ask customers to store their full date of birth in their profile. Authentication is handled through the configured Supabase service; AURIX application code does not read a customer's password.</li>
        <li><b>Orders and delivery:</b> recipient name, email, phone number, delivery/billing address, PIN code, selected payment preference, items, quantities, order status, invoice references and shipment details.</li>
        <li><b>Customer content and support:</b> product review text, review images where enabled, support messages and contact-form enquiries, including name, email, optional phone number, enquiry topic and message.</li>
        <li><b>Optional location:</b> the account page can save an approximate location only after a customer chooses the location-sharing control and grants browser permission. The current API rounds latitude and longitude to two decimal places and records a minimum stated accuracy of 1,500 metres. The checkout address helper separately requests location only after the customer taps its button and sends coordinates to OpenStreetMap Nominatim to suggest an address; the customer can review or correct the result.</li>
        <li><b>Device and browser storage:</b> cart contents, session/order continuity, authentication state and privacy choices may be stored in the browser. See the <Link href="/cookie-policy">Cookie Policy</Link> for detail.</li>
        <li><b>Optional measurement data:</b> if configured and enabled, and only after the relevant choice is granted, analytics or advertising tags may receive page and commerce events such as product views, cart actions and purchase values. The current tag code is designed not to send free-text search terms, page query strings, email addresses or phone numbers as analytics event fields.</li>
      </ul>

      <h2>3. Why the information is used</h2>
      <ul>
        <li>To create and secure customer accounts, authenticate sessions and provide account features.</li>
        <li>To receive and manage order requests, calculate order information, arrange delivery, provide invoices and handle returns or customer support.</li>
        <li>To provide optional address assistance or approximate location features when the customer actively requests them.</li>
        <li>To maintain service security, prevent misuse, troubleshoot failures and keep necessary operational records.</li>
        <li>To receive, route and respond to contact-form enquiries and related customer-support requests.</li>
        <li>To personalise optional offers only where the customer has enabled the relevant profile preference.</li>
        <li>To measure site use, advertising campaigns and conversions only where the visitor has enabled the matching optional consent category.</li>
      </ul>

      <h2>4. Service providers and sharing</h2>
      <p>The application code integrates or is designed to work with the following services. The operator should confirm the exact production configuration and vendor terms before launch:</p>
      <ul>
        <li><b>Supabase:</b> authentication and application database services.</li>
        <li><b>Vercel:</b> website hosting and deployment infrastructure.</li>
        <li><b>OpenStreetMap Nominatim:</b> reverse-geocoding when a customer actively requests current-location address assistance at checkout.</li>
        <li><b>India PIN-code lookup service:</b> address assistance when a customer asks the checkout form to look up a PIN code.</li>
        <li><b>Google:</b> Google Analytics 4, Google Tag Manager and Google Ads integrations may be enabled by the operator. The storefront loads the configured optional Google tags only after the corresponding choice is granted. Google's own services process data under their own terms and privacy information.</li>
        <li><b>Meta:</b> Meta Pixel may be enabled for advertising measurement after the advertising choice is granted. Server-side Meta Conversions API forwarding is currently paused in this code release because the present browser-only consent record cannot be independently verified by the server.</li>
      </ul>
      <p>Personal data should only be shared with service providers for documented purposes and under appropriate security, confidentiality and processor arrangements. The operator must confirm vendor accounts, data locations, international-transfer terms and retention settings.</p>

      <h2>5. Payments</h2>
      <p>The recovered checkout currently presents a Cash on Delivery request subject to seller confirmation and states that online payment is not enabled. Do not enter card PINs, UPI PINs, OTPs or banking passwords into AURIX forms or support messages. If a payment provider is added later, this notice and the checkout flow must be updated before enabling it.</p>

      <h2>6. Browser storage, analytics and advertising</h2>
      <p>Essential storage supports the cart, sign-in/session continuity and privacy choices. Analytics and advertising are optional. New visitors are shown a choice; optional tags remain unloaded unless the matching category is enabled. You may reject optional technologies or change the categories later using <b>Cookie preferences</b> in the website footer. More information is available in the <Link href="/cookie-policy">Cookie Policy</Link>.</p>
      <p>After a choice is saved, the website attempts to send a minimal receipt to its same-origin privacy endpoint. When the Supabase consent-ledger migration and server-only database key are configured, the receipt records a random browser reference, the selected analytics and advertising categories, the notice version, the action selected and a server timestamp. It does not include the visitor's IP address, browser user-agent, email address or phone number. If the endpoint or database migration is unavailable, the browser preference still controls tag loading, but no server-side receipt is created.</p>
      <p>Google's use of data when you use partner sites and apps is described by <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">Google's partner-site data disclosure</a>. For broader information, see <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google's Privacy Policy</a> and <a href="https://www.facebook.com/privacy/policy/" target="_blank" rel="noopener noreferrer">Meta's Privacy Policy</a>.</p>

      <h2>7. Retention and security</h2>
      <p>Personal data must be retained only for the period needed for its stated purpose or an applicable legal obligation, then securely erased or anonymised. Order, invoice, tax, security, consent-receipt and contact-enquiry records may require different periods. The operator must publish and enforce the specific retention periods across the production database, backups, processors and logs; this code change does not itself configure automated expiry or deletion. Contact enquiries are stored in a restricted server-side table and are not exposed for direct public access. The website uses server-side secret keys for privileged database operations; such keys must never be exposed to browser code or committed to public repositories.</p>

      <h2>8. Your choices and privacy requests</h2>
      <p>You can withdraw optional analytics or advertising consent at any time using <b>Cookie preferences</b> in the footer. You can also remove a saved approximate location through the account location controls. For requests concerning access to a summary of your personal data, correction, completion, updating, erasure where applicable, withdrawal of consent or a privacy grievance, email <a href="mailto:rishabhgoko@gmail.com?subject=AURIX%20privacy%20request">rishabhgoko@gmail.com</a> with the subject “AURIX privacy request”. We may ask for proportionate information to verify the request. Do not email passwords, OTPs, card details or UPI PINs.</p>
      <p>For the applicable statutory grievance route and any further complaint mechanism, see the official information made available by the Data Protection Board of India when its process applies. You can also use our <Link href="/grievance-redressal">Grievance Redressal page</Link>.</p>

      <h2>9. Children and age eligibility</h2>
      <p>AURIX is intended for adults aged 18 or over. If you are under 18, do not create an account. A self-declaration at registration, if used, is not identity-verified age assurance and does not prove age. The operator must implement and test appropriate age controls and obtain legal review before processing children's personal data or enabling any child account; where required by applicable law, verifiable parent or guardian consent and child-protection controls must be in place first.</p>

      <h2>10. Changes to this notice</h2>
      <p>This notice may be updated when the website, service providers or legal requirements change. Material changes should be communicated in a clear way and consent should be requested again where legally required.</p>

      <p className="policy-note">This notice describes the website implementation and services identified in its source code. It is not a legal opinion or a certification of DPDP, consumer-law or Google-policy compliance. The operator must verify production integrations, vendor terms, database policies, retention controls, customer-rights handling and business contact details before launch.</p>
    </article>
  </StoreShell>;
}
