/**
 * consent.js — the site's own cookie consent (replaces Cookiebot).
 *
 * Load it in <head>, before anything else that touches the dataLayer.
 * - Google Consent Mode v2 defaults are set to "denied" first.
 * - Google Tag Manager is only injected after the visitor accepts
 *   ("basic" consent mode): until then no Google script runs at all.
 * - The choice is kept in localStorage for 6 months, then asked again.
 * - window.openConsent() reopens the banner ("Cookie settings" buttons).
 * - Refusing after an earlier accept switches consent back to denied,
 *   deletes the Google Analytics cookies and reloads so GTM is gone.
 */
(function () {
  var GTM_ID = 'GTM-K3VG4WXB';
  var KEY = 'consent';
  var MAX_AGE_MS = 1000 * 60 * 60 * 24 * 182;   // about 6 months

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    wait_for_update: 500
  });

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      if (v && typeof v.analytics === 'boolean' && Date.now() - v.ts < MAX_AGE_MS) return v;
    } catch (e) {}
    return null;
  }
  function save(analytics) {
    try { localStorage.setItem(KEY, JSON.stringify({ analytics: analytics, ts: Date.now() })); } catch (e) {}
  }

  var gtmLoaded = false;
  function loadGTM() {
    if (gtmLoaded) return;
    gtmLoaded = true;
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(s);
  }

  function grant() {
    gtag('consent', 'update', { analytics_storage: 'granted' });
    window.dataLayer.push({ event: 'consent_granted' });
    loadGTM();
  }

  function clearGaCookies() {
    var host = location.hostname;
    var domains = ['', host, '.' + host, '.' + host.split('.').slice(-2).join('.')];
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid') {
        domains.forEach(function (d) {
          document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }

  /* ── banner ───────────────────────────────────────────────────────────── */
  var text = {
    en: {
      title: 'Cookies',
      body: 'With your consent, this site uses Google Analytics to measure its audience (pages viewed, clicks). No advertising, no other trackers.',
      more: 'Privacy policy',
      accept: 'Accept',
      refuse: 'Refuse'
    },
    fr: {
      title: 'Cookies',
      body: 'Avec votre accord, ce site utilise Google Analytics pour mesurer son audience (pages vues, clics). Aucune publicité, aucun autre traceur.',
      more: 'Politique de confidentialité',
      accept: 'Accepter',
      refuse: 'Refuser'
    }
  };
  var banner;
  function lang() { return window.currentLang === 'fr' ? 'fr' : (document.documentElement.lang === 'fr' ? 'fr' : 'en'); }

  function render() {
    if (!banner) return;
    var t = text[lang()];
    banner.querySelector('.consent__title').textContent = t.title;
    banner.querySelector('.consent__body').textContent = t.body;
    var more = banner.querySelector('.consent__more');
    more.textContent = t.more;
    more.href = 'politique-confidentialite.html?lang=' + lang();
    banner.querySelector('[data-choice="accept"]').textContent = t.accept;
    banner.querySelector('[data-choice="refuse"]').textContent = t.refuse;
  }

  function build() {
    banner = document.createElement('section');
    banner.className = 'consent';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-labelledby', 'consent-title');
    banner.innerHTML =
      '<p class="consent__title" id="consent-title"></p>' +
      '<p class="consent__body"></p>' +
      '<div class="consent__actions">' +
      '<a class="consent__more" href="politique-confidentialite.html"></a>' +
      '<button type="button" class="consent__btn" data-choice="refuse"></button>' +
      '<button type="button" class="consent__btn" data-choice="accept"></button>' +
      '</div>';
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-choice]');
      if (!b) return;
      choose(b.getAttribute('data-choice') === 'accept');
    });
    document.body.appendChild(banner);
    render();
  }

  function show() {
    if (!banner) build();
    banner.hidden = false;
    var first = banner.querySelector('[data-choice="accept"]');
    if (first && document.activeElement && document.activeElement !== document.body) first.focus();
  }
  function hide() { if (banner) banner.hidden = true; }

  function choose(analytics) {
    var before = read();
    save(analytics);
    hide();
    if (analytics) {
      grant();
    } else if (gtmLoaded || (before && before.analytics)) {
      gtag('consent', 'update', { analytics_storage: 'denied' });
      clearGaCookies();
      location.reload();
    } else {
      clearGaCookies();
    }
  }

  window.openConsent = show;

  /* ── start ────────────────────────────────────────────────────────────── */
  var stored = read();
  if (stored && stored.analytics) grant();
  document.addEventListener('DOMContentLoaded', function () {
    if (!stored) show();
  });
  document.addEventListener('langchange', render);
})();
