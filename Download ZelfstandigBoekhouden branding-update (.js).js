/* Branding-only update. Does not alter transactions, storage, authentication, or calculations. */
(() => {
  'use strict';
  const BRAND = 'ZelfstandigBoekhouden';
  function applyBrand() {
    document.title = BRAND;
    const heading = document.querySelector('header h1');
    if (heading && /mijn studentenzaak|studentenzaak/i.test(heading.textContent)) {
      heading.textContent = BRAND;
    }
    const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appleTitle) appleTitle.content = BRAND;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyBrand);
  else applyBrand();
})();
