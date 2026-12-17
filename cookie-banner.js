// ── Baeloom Cookie Consent + Google Analytics ────────────────────────────────
// Replace GA_MEASUREMENT_ID with your actual GA4 measurement ID (e.g. G-XXXXXXXXXX)
const GA_ID = 'G-9ZHWJT4GV0';
const STORAGE_KEY = 'baeloom_cookie_consent';

// Load GA only if consent was given
function loadGA() {
  if (!GA_ID) return;
  const s = document.createElement('script');
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  s.async = true;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', GA_ID, { anonymize_ip: true });
}

// Meta Pixel, loaded on the same consent as GA. Nothing fires before the
// visitor accepts: the script tag itself is only injected from here, so a
// declined visitor never contacts Meta at all.
// Swapped 31 Aug 2026. The first pixel (1512250620726066) was created while Meta
// had switched us into the personal account context, so it ended up owned by ad
// account 2012074556156937 while the campaign runs in 111252691440747. A pixel
// owned by an ad account cannot be claimed by a business portfolio, so the only
// way out was a new one, created inside the portfolio and connected to the right
// ad account on the way in.
const META_PIXEL_ID = '2016987715681287';

function loadMetaPixel() {
  if (!META_PIXEL_ID || window.fbq) return;
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v;
    s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', META_PIXEL_ID);
  fbq('track', 'PageView');
}

// Fired when someone leaves the site for the app. This is the closest thing to
// a signup that can be measured without putting a pixel (and a second consent
// banner) on chat.baeloom.com. Per-ad it answers: which creative sent people
// who actually wanted in.
function trackAppClick(e) {
  // Analytics first, and outside the fbq guard on purpose. A blocked Meta pixel
  // used to mean this whole function returned before recording anything, so a
  // click was invisible in both places. chat.baeloom.com is a subdomain, which
  // GA4 usually treats as internal, so its automatic outbound-click measurement
  // does not catch these either. This is the only place they get counted.
  if (window.gtag) {
    gtag('event', 'click_to_app', {
      event_category: 'engagement',
      event_label: window.location.pathname
    });
  }

  if (!window.fbq) return;
  fbq('trackCustom', 'ClickToApp');

  // A plain left click navigates away immediately, which can kill the request
  // to Meta before it leaves the browser. Hold the navigation for a moment so
  // the beacon gets out, then go. Modified clicks (new tab, middle click) are
  // left alone: the page stays open, so the request completes on its own.
  const plainClick = e && e.button === 0 &&
    !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey &&
    !(this.target && this.target === '_blank');
  if (!plainClick) return;

  const href = this.href;
  if (!href) return;
  e.preventDefault();
  setTimeout(function () { window.location.href = href; }, 180);
}

function wireAppLinks() {
  document.querySelectorAll('a[href*="chat.baeloom.com"]').forEach((a) => {
    if (a.dataset.appClickWired) return;
    a.dataset.appClickWired = '1';
    a.addEventListener('click', trackAppClick);
  });
}

function setCookieChoice(accepted) {
  localStorage.setItem(STORAGE_KEY, accepted ? 'accepted' : 'declined');
  document.getElementById('baeloom-cookie-banner').remove();
  if (accepted) { loadGA(); loadMetaPixel(); wireAppLinks(); }
}

// The banner sat in English on the Dutch site too. Language comes from the
// path: everything under /nl/ is the Dutch site.
const COOKIE_NL = location.pathname.indexOf('/nl/') === 0 || location.pathname.indexOf('/nl') === 0;
const COOKIE_TXT = COOKIE_NL
  ? {
      body: 'We gebruiken cookies om te begrijpen hoe Baeloom gebruikt wordt. Lees ons ',
      link: 'cookiebeleid',
      decline: 'Weigeren',
      accept: 'Akkoord'
    }
  : {
      body: 'We use cookies to understand how people use Baeloom. Read our ',
      link: 'Cookies Policy',
      decline: 'Decline',
      accept: 'Accept'
    };

function initCookieBanner() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'accepted') { loadGA(); loadMetaPixel(); wireAppLinks(); return; }
  if (stored === 'declined') return;

  // Build banner
  const banner = document.createElement('div');
  banner.id = 'baeloom-cookie-banner';
  // 17 Dec 2026: a floating white card in the app's style (was a full-width bar)
  if (!document.getElementById('bcb-style')) {
    const st = document.createElement('style');
    st.id = 'bcb-style';
    st.textContent = `
      #baeloom-cookie-banner .bcb{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:440px;margin:0 auto;box-sizing:border-box;background:#fff;border-radius:24px;box-shadow:0 18px 50px rgba(74,29,0,.18),0 2px 8px rgba(74,29,0,.06);padding:18px 18px 16px;font-family:'Albert Sans',sans-serif;animation:bcbIn .45s cubic-bezier(.2,.8,.2,1) both}
      @keyframes bcbIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
      @media (prefers-reduced-motion:reduce){#baeloom-cookie-banner .bcb{animation:none}}
      #baeloom-cookie-banner p{margin:0 2px;font-size:14.5px;color:#7B6455;line-height:1.45;text-wrap:pretty}
      #baeloom-cookie-banner a{color:#E8611A;font-weight:600;text-decoration:underline;text-decoration-color:rgba(232,97,26,.35);text-underline-offset:3px}
      #baeloom-cookie-banner .bcb-k{display:flex;gap:10px;margin-top:14px}
      #baeloom-cookie-banner button{flex:1;height:46px;padding:0 12px;border-radius:999px;font-family:'Albert Sans',sans-serif;font-size:15px;font-weight:700;border:0;cursor:pointer;transition:background-color .15s ease}
      #baeloom-cookie-banner .bcb-no{background:rgba(74,29,0,.06);color:#4A1D00}
      #baeloom-cookie-banner .bcb-yes{background:#FF6D1F;color:#fff;box-shadow:0 8px 18px -8px rgba(255,109,31,.6)}
      @media (hover:hover){#baeloom-cookie-banner .bcb-no:hover{background:rgba(74,29,0,.1)}#baeloom-cookie-banner .bcb-yes:hover{background:#E8611A}}
    `;
    document.head.appendChild(st);
  }
  banner.innerHTML = `
    <div class="bcb" role="dialog" aria-live="polite">
      <p>${COOKIE_TXT.body}<a href="${COOKIE_NL ? '../cookies.html' : './cookies.html'}">${COOKIE_TXT.link}</a>.</p>
      <div class="bcb-k">
        <button type="button" class="bcb-no" onclick="setCookieChoice(false)">${COOKIE_TXT.decline}</button>
        <button type="button" class="bcb-yes" onclick="setCookieChoice(true)">${COOKIE_TXT.accept}</button>
      </div>
    </div>
  `;
  document.body.appendChild(banner);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCookieBanner);
} else {
  initCookieBanner();
}
