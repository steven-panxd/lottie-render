(() => {
  const id = document.querySelector('meta[name="ga4-id"]')?.content;
  if (!/^G-[A-Z0-9]+$/.test(id || '')) return;
  const key = 'lottie-analytics-consent-v1';
  const panel = document.getElementById('analytics-choice');
  const settings = document.getElementById('analytics-settings');
  let allowed = false, loaded = false, pageSent = false;
  const events = new Set(['render_start', 'render_success', 'render_failure', 'render_cancel', 'download_click', 'github_click']);
  function gtag() { (window.dataLayer ||= []).push(arguments); }
  // Strip arbitrary URL parameters, fragments and referrer paths before sending to Google.
  const location = new URL(window.location.origin + window.location.pathname);
  const params = new URLSearchParams(window.location.search);
  for (const name of ['utm_source', 'utm_medium', 'utm_campaign']) {
    const value = params.get(name);
    if (value && /^[a-zA-Z0-9_-]{1,64}$/.test(value)) location.searchParams.set(name, value);
  }
  let referrer = '';
  try { referrer = new URL(document.referrer).origin; } catch {}
  const context = { page_location: location.href, page_referrer: referrer, page_title: 'Lottie to MP4 converter' };
  function enable() {
    allowed = true;
    window['ga-disable-' + id] = false;
    if (!loaded) {
      gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      gtag('consent', 'update', { analytics_storage: 'granted' });
      gtag('js', new Date());
      gtag('config', id, { ...context, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_domain: window.location.hostname });
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      document.head.appendChild(script);
      loaded = true;
    } else gtag('consent', 'update', { analytics_storage: 'granted' });
    if (!pageSent) { gtag('event', 'page_view', context); pageSent = true; }
  }
  function choose(accept) {
    try { localStorage.setItem(key, accept ? 'granted' : 'denied'); } catch {}
    panel.hidden = true;
    if (accept) enable();
    else {
      allowed = false;
      window['ga-disable-' + id] = true;
      if (loaded) gtag('consent', 'update', { analytics_storage: 'denied' });
      // Cookies are scoped to this demo host, not the user's portfolio domain.
      for (const part of document.cookie.split(';')) {
        const name = part.trim().split('=')[0];
        if (name !== '_ga' && name !== '_ga_' + id.slice(2)) continue;
        for (const domain of ['', '; Domain=' + window.location.hostname]) {
          document.cookie = name + '=; Max-Age=0; Path=/' + domain;
        }
      }
    }
  }
  window.demoAnalytics = (name, values = {}) => {
    if (!allowed || !events.has(name)) return;
    const safe = { ...context };
    if (['sample', 'upload'].includes(values.input_kind)) safe.input_kind = values.input_kind;
    if (Number.isFinite(values.duration_ms)) safe.duration_ms = Math.max(0, Math.round(values.duration_ms));
    if (Number.isInteger(values.http_status)) safe.http_status = values.http_status;
    if (['header', 'result', 'footer', 'body'].includes(values.link_position)) safe.link_position = values.link_position;
    gtag('event', name, safe);
  };
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a');
    if (!link || link.href !== 'https://github.com/steven-panxd/lottie-render') return;
    window.demoAnalytics('github_click', { link_position: link.closest('#star-prompt') ? 'result' : link.closest('header') ? 'header' : link.closest('footer') ? 'footer' : 'body' });
  });
  settings.hidden = false;
  settings.onclick = () => { panel.hidden = false; document.getElementById('analytics-accept').focus(); };
  document.getElementById('analytics-accept').onclick = () => choose(true);
  document.getElementById('analytics-decline').onclick = () => choose(false);
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  if (saved === 'granted') enable();
  else panel.hidden = saved === 'denied';
})();
