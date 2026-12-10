"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { PublicMarketingRuntime } from "@/lib/marketing-runtime";

type Consent = {
  analytics: boolean;
  advertising: boolean;
  personalizedAdvertising: boolean;
  updatedAt: string;
  policyVersion: 3;
};
type ConsentDraft = Pick<Consent, "analytics" | "advertising" | "personalizedAdvertising">;
type ConsentView = "banner" | "preferences" | null;

const STORAGE_KEY = "aurix-consent-v3";
const DENIED: ConsentDraft = { analytics: false, advertising: false, personalizedAdvertising: false };

function readConsent(value: unknown): Consent | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (candidate.policyVersion !== 3 || typeof candidate.analytics !== "boolean" || typeof candidate.advertising !== "boolean" || typeof candidate.personalizedAdvertising !== "boolean" || typeof candidate.updatedAt !== "string" || !Number.isFinite(Date.parse(candidate.updatedAt))) return null;
  return { analytics: candidate.analytics, advertising: candidate.advertising, personalizedAdvertising: candidate.advertising && candidate.personalizedAdvertising, updatedAt: candidate.updatedAt, policyVersion: 3 };
}

function consentMode(draft: ConsentDraft) {
  return {
    analytics_storage: draft.analytics ? "granted" : "denied",
    ad_storage: draft.advertising ? "granted" : "denied",
    ad_user_data: draft.advertising ? "granted" : "denied",
    ad_personalization: draft.advertising && draft.personalizedAdvertising ? "granted" : "denied",
    personalization_storage: "denied",
  };
}
function clearFirstPartyCookies(prefixes: string[]) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const host = window.location.hostname;
  const domains = ["", ...(host.includes(".") ? [
    `; Domain=${host}`,
    `; Domain=.${host}`,
  ] : [])];
  document.cookie.split(";").forEach((entry) => {
    const name = entry.split("=")[0]?.trim();
    if (!name || !prefixes.some((prefix) => name.startsWith(prefix))) return;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/${domain}; SameSite=Lax${secure}`;
    }
  });
}

function isSensitivePath(pathname: string) {
  return /^\/(?:account|admin|api|auth|callback|cart|checkout|forgot-password|reset-password|invoice)(?:\/|$)/i.test(pathname);
}

declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
    fbq?: (...args: any[]) => void;
    _fbq?: any;
    aurixTrack?: (eventName: string, payload?: Record<string, any>) => string;
  }
}

export function MarketingRuntime({ config }: { config: PublicMarketingRuntime }) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<Consent | null>(null);
  const [view, setView] = useState<ConsentView>(null);
  const [draft, setDraft] = useState<ConsentDraft>(DENIED);
  const preferencesRef = useRef<HTMLElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Establish Google Consent Mode defaults before any Google tag is injected.
  // AURIX uses the conservative/basic flow: non-essential tags are not loaded until a choice is saved.
  useEffect(() => {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function (...args: any[]) {
      window.dataLayer?.push(args);
    };
    window.gtag("consent", "default", {
      ...consentMode(DENIED),
      functionality_storage: "granted",
      security_storage: "granted",
    });
  }, []);

  useEffect(() => {
    const openPreferences = () => {
      setDraft(consent ? { analytics: consent.analytics, advertising: consent.advertising, personalizedAdvertising: consent.personalizedAdvertising } : DENIED);
      setView("preferences");
    };
    window.addEventListener("aurix-open-privacy-settings", openPreferences);
    return () => window.removeEventListener("aurix-open-privacy-settings", openPreferences);
  }, [consent]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? readConsent(JSON.parse(saved)) : null;
      if (parsed) {
        setConsent(parsed);
        setDraft({ analytics: parsed.analytics, advertising: parsed.advertising, personalizedAdvertising: parsed.personalizedAdvertising });
        return;
      }
      // v1/v2 bundled measurement and personalisation; ask again for separate-purpose consent.
      localStorage.removeItem("aurix-consent-v1");
      localStorage.removeItem("aurix-consent-v2");
    } catch {
      // If browser storage is unavailable or corrupt, ask for a fresh choice in this session.
    }
    setView("banner");
  }, []);
  useEffect(() => {
    if (!consent) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function (...args: any[]) {
      window.dataLayer?.push(args);
    };
    window.gtag("consent", "update", consentMode(consent));

    if (consent.analytics && config.ga4 && !document.getElementById("aurix-dynamic-ga4")) {
      window.gtag("js", new Date());
      window.gtag("config", config.ga4, { send_page_view: false });
      const script = document.createElement("script");
      script.id = "aurix-dynamic-ga4";
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(config.ga4);
      document.head.appendChild(script);
    }

    // GTM is treated as advertising-controlled because its container may contain ad tags.
    // The tag-container contents are operator-managed and have not been independently inspected.
    // Keep this mixed-purpose execution path behind every optional category.
    if (consent.analytics && consent.advertising && consent.personalizedAdvertising && config.googleTagManager && !document.getElementById("aurix-dynamic-gtm")) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      const script = document.createElement("script");
      script.id = "aurix-dynamic-gtm";
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(config.googleTagManager);
      document.head.appendChild(script);
    }

    if (consent.advertising && config.metaPixel && !window.fbq) {
      const fbq: any = function (...args: any[]) {
        if (fbq.callMethod) fbq.callMethod.apply(fbq, args);
        else fbq.queue.push(args);
      };
      fbq.queue = [];
      fbq.loaded = true;
      fbq.version = "2.0";
      window.fbq = fbq;
      window._fbq = fbq;
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(script);
      fbq("init", config.metaPixel);
    }
  }, [consent, config]);

  useEffect(() => {
    if (!consent) {
      delete window.aurixTrack;
      return;
    }

    window.aurixTrack = (eventName: string, payload: Record<string, any> = {}) => {
      const allowed = config.events.find((item) => item.event_key === eventName);
      if (!allowed) return "";

      const eventId = String(payload.event_id || (typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now() + "-" + Math.random()));
      const clean: Record<string, any> = { event_id: eventId };
      const currency = String(payload.currency || "INR").toUpperCase();
      const value = Number(payload.value);
      if (/^[A-Z]{3}$/.test(currency)) clean.currency = currency;
      if (Number.isFinite(value) && value >= 0 && value <= 100000000) clean.value = value;

      // Only allow fixed, commerce-related fields. Free-text search terms and arbitrary payloads
      // are deliberately excluded so visitors cannot accidentally send emails/phone numbers.
      const transactionId = String(payload.transaction_id || "").trim();
      if (/^AX-[A-Z0-9-]{1,75}$/i.test(transactionId)) clean.transaction_id = transactionId;
      if (["product", "product_group"].includes(String(payload.content_type))) clean.content_type = payload.content_type;
      if (Array.isArray(payload.content_ids)) {
        clean.content_ids = payload.content_ids.slice(0, 20).map((id: unknown) => String(id).slice(0, 80)).filter(Boolean);
      }
      if (Array.isArray(payload.contents)) {
        clean.contents = payload.contents.slice(0, 20).map((item: any) => ({
          id: String(item?.id || "").slice(0, 80),
          quantity: Math.max(1, Math.min(100, Math.floor(Number(item?.quantity) || 1))),
          ...(Number.isFinite(Number(item?.item_price)) && Number(item.item_price) >= 0
            ? { item_price: Number(item.item_price) }
            : {}),
        })).filter((item: any) => item.id);
      }
      const numItems = Number(payload.num_items);
      if (Number.isInteger(numItems) && numItems >= 0 && numItems <= 1000) clean.num_items = numItems;

      const gaNames: Record<string, string> = {
        purchase: "purchase", add_to_cart: "add_to_cart", begin_checkout: "begin_checkout",
        add_payment_info: "add_payment_info", sign_up: "sign_up", login: "login",
        generate_lead: "generate_lead", contact: "contact", search: "search",
        view_item: "view_item", view_item_list: "view_item_list",
      };
      const metaNames: Record<string, string> = {
        purchase: "Purchase", add_to_cart: "AddToCart", begin_checkout: "InitiateCheckout",
        add_payment_info: "AddPaymentInfo", sign_up: "CompleteRegistration", login: "Login",
        generate_lead: "Lead", contact: "Contact", search: "Search", view_item: "ViewContent",
        view_item_list: "ViewContent",
      };

      if (consent.analytics && allowed.ga4_enabled && config.ga4 && window.gtag) {
        window.gtag("event", gaNames[eventName] || eventName, clean);
      }
      if (consent.advertising && allowed.google_ads_enabled && config.googleAds && window.gtag && allowed.google_ads_conversion_label) {
        window.gtag("event", "conversion", {
          send_to: config.googleAds + "/" + allowed.google_ads_conversion_label,
          value: clean.value,
          currency: clean.currency || "INR",
          transaction_id: clean.transaction_id,
        });
      }
      if (consent.advertising && allowed.meta_enabled && config.metaPixel && window.fbq) {
        window.fbq("track", metaNames[eventName] || eventName, clean, { eventID: eventId });
      }
      if (consent.analytics && consent.advertising && consent.personalizedAdvertising && config.googleTagManager) {
        window.dataLayer?.push({ event: "aurix_" + eventName, ...clean });
      }
      return eventId;
    };

    window.dispatchEvent(new Event("aurix-marketing-ready"));
    return () => { delete window.aurixTrack; };
  }, [consent, config]);

  useEffect(() => {
    if (!pathname || isSensitivePath(pathname)) return;
    if (pathname && consent?.advertising && config.metaPixel && window.fbq) {
      window.fbq("track", "PageView");
    }
    if (!consent?.analytics || !config.ga4 || !window.gtag) return;
    // Do not forward query strings: they can contain email addresses, tokens or other identifiers.
    const pageLocation = window.location.origin + pathname;
    window.gtag("event", "page_view", {
      page_path: pathname,
      page_location: pageLocation,
      page_title: document.title,
    });
    if (consent.analytics && consent.advertising && consent.personalizedAdvertising && config.googleTagManager) {
      window.dataLayer?.push({ event: "aurix_page_view", page_path: pathname });
    }
  }, [pathname, consent, config.ga4, config.googleTagManager, config.metaPixel]);

  function saveChoices(next: ConsentDraft) {
    const normalized: ConsentDraft = { ...next, personalizedAdvertising: next.advertising && next.personalizedAdvertising };
    const saved: Consent = { ...normalized, updatedAt: new Date().toISOString(), policyVersion: 3 };
    if (consent?.analytics && !normalized.analytics) clearFirstPartyCookies(["_ga", "_gid", "_gat", "_gac_", "AMP_"]);
    if (consent?.advertising && !normalized.advertising) clearFirstPartyCookies(["_gcl_", "_fbp", "_fbc"]);
    window.gtag?.("consent", "update", consentMode(saved));
    let persisted = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      localStorage.removeItem("aurix-consent-v1");
      localStorage.removeItem("aurix-consent-v2");
      persisted = true;
    } catch {
      // Keep the current session preference even where persistent storage is blocked.
    }
    const revokedPreviouslyGrantedChoice =
      (consent?.analytics === true && !normalized.analytics) ||
      (consent?.advertising === true && !normalized.advertising) ||
      (consent?.personalizedAdvertising === true && !normalized.personalizedAdvertising);
    setConsent(saved);
    setDraft(normalized);
    setView(null);
    // Reload after a persisted withdrawal so denied defaults run before optional tags.
    if (persisted && revokedPreviouslyGrantedChoice) window.location.reload();
  }
  function closePreferences() {
    setView(consent ? null : "banner");
  }

  useEffect(() => {
    if (view !== "preferences") return;

    previousFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

    const dialog = preferencesRef.current;
    const selector = 'button:not([disabled]), input:not([disabled]), a[href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>(selector) || [])
      .filter((element) => element.getClientRects().length > 0);

    // Move focus into the dialog and keep keyboard navigation inside it.
    window.requestAnimationFrame(() => (focusable()[0] || dialog)?.focus());

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePreferences();
        return;
      }
      if (event.key !== "Tab") return;

      const items = focusable();
      if (!items.length) {
        event.preventDefault();
        dialog?.focus();
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    };
  }, [view, consent]);

  if (view === "preferences") {
    return <div className="aurix-consent-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) closePreferences();
    }}>
      <section ref={preferencesRef} className="aurix-consent-panel aurix-consent-preferences glass" role="dialog" aria-modal="true" aria-labelledby="aurix-consent-title" tabIndex={-1}>
        <button className="aurix-consent-close" type="button" onClick={closePreferences} aria-label="Close privacy preferences">×</button>
        <div className="aurix-consent-heading"><span className="aurix-consent-mark" aria-hidden="true">✦</span><div><strong id="aurix-consent-title">Privacy preferences</strong><small>AURIX · YOUR CONTROL, YOUR CHOICE</small></div></div>
        <p className="aurix-consent-copy">Choose each optional purpose separately. Essential storage supports the cart, sign-in and security. Analytics measures site use; advertising measurement records campaign and conversion activity; personalised advertising allows supported advertising services to use activity to tailor ads.</p>
        <div className="aurix-consent-category">
          <div><strong>Essential storage</strong><p>Cart continuity, account/session security and remembering your privacy choice.</p></div>
          <span className="aurix-consent-always">Always active</span>
        </div>
        <label className="aurix-consent-category aurix-consent-toggle">
          <span><strong>Analytics</strong><small>Helps us understand visits and storefront use through Google Analytics, if configured.</small></span>
          <input type="checkbox" checked={draft.analytics} onChange={(event) => setDraft((old) => ({ ...old, analytics: event.target.checked }))} />
        </label>
        <label className="aurix-consent-category aurix-consent-toggle">
          <span><strong>Advertising and measurement</strong><small>Allows configured Google Ads, Google Tag Manager and Meta marketing technologies to measure campaigns and conversions.</small></span>
          <input type="checkbox" checked={draft.advertising} onChange={(event) => setDraft((old) => ({ ...old, advertising: event.target.checked, personalizedAdvertising: event.target.checked ? old.personalizedAdvertising : false }))} />
        </label>
        <label className="aurix-consent-category aurix-consent-toggle">
  <span><strong>Personalised advertising</strong><small>Allows Google advertising services to use permitted activity for ad personalisation. This choice is available only when advertising measurement is enabled.</small></span>
  <input type="checkbox" checked={draft.advertising && draft.personalizedAdvertising} disabled={!draft.advertising} onChange={(event) => setDraft((old) => ({ ...old, personalizedAdvertising: event.target.checked }))} />
</label>
<div className="aurix-consent-actions">
          <button className="btn" type="button" onClick={() => saveChoices(DENIED)}>Reject optional</button>
          <button className="btn" type="button" onClick={() => saveChoices(draft)}>Save choices</button>
          <button className="btn gold" type="button" onClick={() => saveChoices({ analytics: true, advertising: true, personalizedAdvertising: true })}>Accept all</button>
        </div>
        <p className="aurix-consent-links"><Link href="/privacy-policy">Privacy notice</Link><span>·</span><Link href="/cookie-policy">Cookie policy</Link></p>
      </section>
    </div>;
  }

  if (view === "banner") {
    return <aside className="aurix-consent-panel aurix-consent-banner glass" role="dialog" aria-modal="false" aria-labelledby="aurix-consent-banner-title">
      <div className="aurix-consent-heading"><span className="aurix-consent-mark" aria-hidden="true">✦</span><div><strong id="aurix-consent-banner-title">Your privacy choices</strong><small>AURIX · YOUR CONTROL, YOUR CHOICE</small></div></div>
      <p className="aurix-consent-copy">Essential storage keeps the store working. Analytics, advertising measurement and personalised advertising are optional and remain off until you choose. You can change your choices later from <b>Cookie preferences</b> in the footer.</p>
      <div className="aurix-consent-actions">
        <button className="btn" type="button" onClick={() => saveChoices(DENIED)}>Reject optional</button>
        <button className="btn" type="button" onClick={() => { setDraft(DENIED); setView("preferences"); }}>Customize</button>
        <button className="btn gold" type="button" onClick={() => saveChoices({ analytics: true, advertising: true, personalizedAdvertising: true })}>Accept all</button>
      </div>
      <p className="aurix-consent-links"><Link href="/privacy-policy">Privacy notice</Link><span>·</span><Link href="/cookie-policy">Cookie policy</Link></p>
    </aside>;
  }

  return null;
}
