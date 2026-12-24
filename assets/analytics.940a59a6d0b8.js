/* Existing personal GA4 web stream; do not send preview or lab traffic. */
(() => {
  if (location.hostname !== 'crcandia.com' && location.hostname !== 'www.crcandia.com') return;
  if (window.__crcandiaAnalyticsStarted) return;
  window.__crcandiaAnalyticsStarted = true;
  const measurementId = 'G-K36SCNP9VW';
  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
  gtag('js', new Date());
  // Public URL path only, without query-string or fragment; no custom user identifiers.
  gtag('config', measurementId, {allow_google_signals:false,allow_ad_personalization_signals:false,
      page_location:location.origin+location.pathname});
  const script=document.createElement('script');
  script.async=true;
  script.src='https://www.googletagmanager.com/gtag/js?id='+measurementId;
  document.head.appendChild(script);
})();
