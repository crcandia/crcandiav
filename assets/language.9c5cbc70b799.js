/* Locale preference for the bilingual personal site. Explicit URLs remain addressable. */
(() => {
  const key = 'crcandia.language';
  const valid = value => value === 'es' || value === 'en';
  const read = () => {
    try { const value = localStorage.getItem(key); if (valid(value)) return value; } catch (_) {}
    try { const value = sessionStorage.getItem(key); if (valid(value)) return value; } catch (_) {}
    return null;
  };
  const save = value => {
    try { localStorage.setItem(key, value); return true; } catch (_) {}
    try { sessionStorage.setItem(key, value); return true; } catch (_) {}
    return false;
  };
  const explicit = new URLSearchParams(location.search).get('lang');
  if (valid(explicit)) save(explicit);
  if (location.pathname === '/' || location.pathname === '/index.html') {
    const preferred = valid(explicit) ? explicit : read();
    const browserLanguage = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase();
    const language = preferred || (/^es(?:-|$)/.test(browserLanguage) ? 'es' : 'en');
    if (language === 'es') { location.replace('/es/' + location.search + location.hash); return; }
  }
  document.addEventListener('click', event => {
    const anchor = event.target.closest?.('.lang a[hreflang]');
    if (!anchor) return;
    const language = anchor.getAttribute('hreflang');
    if (!valid(language)) return;
    if (!save(language) && language === 'en' && new URL(anchor.href).pathname === '/') {
      const href = new URL(anchor.href); href.searchParams.set('lang', 'en');
      anchor.href = href.href;
    }
  }, true);
})();
