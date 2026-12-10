(() => {
  'use strict';

  const STORAGE_KEY = 'aurix-consent-v1';
  const CONSENT_VERSION = 1;
  const DEFAULTS = Object.freeze({
    version: CONSENT_VERSION,
    essential: true,
    analytics: false,
    marketing: false
  });

  function readSavedConsent() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const value = JSON.parse(raw);
      if (!value || value.version !== CONSENT_VERSION ||
          typeof value.analytics !== 'boolean' ||
          typeof value.marketing !== 'boolean') return null;
      return {
        version: CONSENT_VERSION,
        essential: true,
        analytics: value.analytics,
        marketing: value.marketing,
        updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : null
      };
    } catch {
      return null;
    }
  }

  let consent = readSavedConsent();
  let lastFocusedElement = null;
  let previousBodyOverflow = '';

  const root = document.createElement('div');
  root.id = 'aurix-privacy-root';
  root.innerHTML = `
    <section class="aurix-consent-banner" id="aurix-consent-banner"
      aria-label="Cookie and privacy choices" hidden>
      <div class="aurix-consent-copy">
        <strong>Your privacy matters</strong>
        <p>Essential browser storage supports core store features. Optional analytics and advertising are off unless you choose them. You can change your choice later from the footer.</p>
        <small>No optional analytics or advertising tags are currently installed on this storefront.</small>
      </div>
      <div class="aurix-consent-actions">
        <button type="button" class="aurix-consent-button" data-aurix-action="reject">Reject optional</button>
        <button type="button" class="aurix-consent-button" data-aurix-action="customize">Customize</button>
        <button type="button" class="aurix-consent-button" data-aurix-action="accept">Accept all</button>
      </div>
    </section>

    <div class="aurix-preferences-backdrop" id="aurix-preferences-backdrop" hidden>
      <section class="aurix-preferences-dialog" id="aurix-preferences-dialog"
        role="dialog" aria-modal="true" aria-labelledby="aurix-preferences-title"
        aria-describedby="aurix-preferences-description" tabindex="-1">
        <button type="button" class="aurix-preferences-close"
          data-aurix-action="close" aria-label="Close privacy preferences">×</button>
        <p class="aurix-preferences-eyebrow">AURIX · PRIVACY</p>
        <h2 id="aurix-preferences-title">Privacy & cookie settings</h2>
        <p id="aurix-preferences-description">Choose which optional technologies you allow. Essential storage is always active because it supports the storefront and saves your privacy choice.</p>

        <div class="aurix-preference-row">
          <div><strong>Essential storage</strong><small>Shopping bag, sign-in when configured, and privacy preferences.</small></div>
          <label class="aurix-switch"><input type="checkbox" checked disabled aria-label="Essential storage always active"><span aria-hidden="true"></span></label>
        </div>
        <div class="aurix-preference-row">
          <div><strong>Analytics</strong><small>Would help measure site usage and improve the storefront. No analytics tag is currently installed.</small></div>
          <label class="aurix-switch"><input type="checkbox" data-aurix-consent="analytics"><span aria-hidden="true"></span><span class="aurix-sr-only">Allow analytics</span></label>
        </div>
        <div class="aurix-preference-row">
          <div><strong>Advertising</strong><small>Would support advertising measurement or personalization. No advertising tag is currently installed.</small></div>
          <label class="aurix-switch"><input type="checkbox" data-aurix-consent="marketing"><span aria-hidden="true"></span><span class="aurix-sr-only">Allow advertising</span></label>
        </div>
        <p class="aurix-preferences-note">Your selection is saved in this browser. Selecting a category records your preference; it does not activate an integration that is not installed.</p>
        <div class="aurix-preferences-actions">
          <button type="button" class="aurix-consent-button" data-aurix-action="reject">Reject optional</button>
          <button type="button" class="aurix-consent-button" data-aurix-action="save">Save my choices</button>
        </div>
      </section>
    </div>`;

  document.body.appendChild(root);

  const banner = root.querySelector('#aurix-consent-banner');
  const backdrop = root.querySelector('#aurix-preferences-backdrop');
  const dialog = root.querySelector('#aurix-preferences-dialog');
  const analyticsInput = root.querySelector('[data-aurix-consent="analytics"]');
  const marketingInput = root.querySelector('[data-aurix-consent="marketing"]');
  const footerSettingsLink = document.querySelector('#privacy-settings-open');

  function publishConsent(nextConsent) {
    consent = Object.freeze({ ...nextConsent, essential: true });
    window.AURIXConsent = consent;
    window.dispatchEvent(new CustomEvent('aurix:consent-updated', {
      detail: { ...consent }
    }));
  }

  function closePreferences(restoreFocus = true) {
    backdrop.hidden = true;
    document.body.style.overflow = previousBodyOverflow;
    if (footerSettingsLink) footerSettingsLink.setAttribute('aria-expanded', 'false');
    if (restoreFocus && lastFocusedElement instanceof HTMLElement) lastFocusedElement.focus();
    lastFocusedElement = null;
  }

  function openPreferences() {
    lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    analyticsInput.checked = Boolean(consent?.analytics);
    marketingInput.checked = Boolean(consent?.marketing);
    previousBodyOverflow = document.body.style.overflow;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    if (footerSettingsLink) footerSettingsLink.setAttribute('aria-expanded', 'true');
    dialog.focus();
  }

  function savePreferences(analytics, marketing) {
    const next = {
      version: CONSENT_VERSION,
      essential: true,
      analytics: Boolean(analytics),
      marketing: Boolean(marketing),
      updatedAt: new Date().toISOString()
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The preference remains active for this page view if storage is unavailable.
    }
    publishConsent(next);
    banner.hidden = true;
    closePreferences();
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-aurix-action]');
    if (!button) return;

    switch (button.dataset.aurixAction) {
      case 'accept':
        savePreferences(true, true);
        break;
      case 'reject':
        savePreferences(false, false);
        break;
      case 'customize':
        openPreferences();
        break;
      case 'save':
        savePreferences(analyticsInput.checked, marketingInput.checked);
        break;
      case 'close':
        closePreferences();
        break;
      default:
        break;
    }
  });

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closePreferences();
  });

  document.addEventListener('keydown', (event) => {
    if (backdrop.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closePreferences();
      return;
    }
    if (event.key === 'Tab') {
      const focusable = [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        .filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  if (footerSettingsLink) {
    footerSettingsLink.addEventListener('click', (event) => {
      event.preventDefault();
      openPreferences();
    });
  }

  if (consent) {
    publishConsent(consent);
  } else {
    publishConsent(DEFAULTS);
    banner.hidden = false;
  }
})();