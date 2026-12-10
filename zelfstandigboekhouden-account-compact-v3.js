/* ZelfstandigBoekhouden: verberg alle oude cloudtestvelden in Mijn account.
   Alleen visuele opschoning; login, logout, herstel en clouddata blijven intact. */
(() => {
  'use strict';
  function clean() {
    const card = document.getElementById('cloudLoginCard');
    if (!card) return;
    const title = card.querySelector('h2');
    if (title) title.textContent = '☁️ Mijn account';
    const intro = card.querySelector(':scope > .note');
    if (intro) intro.hidden = true;
    if (!document.getElementById('accountCompactHideStyle')) {
      const css=document.createElement('style');css.id='accountCompactHideStyle';
      css.textContent='#cloudLoginCard [hidden]{display:none!important}';document.head.appendChild(css);
    }
    const signed = card.querySelector('#cloudSignedIn');
    if (!signed) return;
    // Keep only the signed-in identity and logout button in this section.
    // The actual login/authentication code and elements remain in the DOM.
    const who = signed.querySelector('#cloudWho');
    const logout = signed.querySelector('#cloudLogout');
    const identityParagraph = who?.closest('p');
    for (const child of [...signed.children]) {
      if (child !== identityParagraph && child !== logout) child.hidden = true;
    }
    // Also hide legacy labels even if their associated input is elsewhere.
    for (const label of signed.querySelectorAll('label')) {
      if (/^(omschrijving|bedrag\s*\(€\))$/i.test(label.textContent.trim())) label.hidden = true;
    }
    const status = card.querySelector('#cloudStatus');
    if (status) status.hidden = true;
  }
  function init() {
    clean();
    const card = document.getElementById('cloudLoginCard');
    if (!card) return;
    // Run again when the auth UI changes, without observing attribute changes.
    const signed = card.querySelector('#cloudSignedIn');
    if (signed) new MutationObserver(clean).observe(signed, {childList:true,subtree:false});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})();
