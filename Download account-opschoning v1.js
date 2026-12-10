/* Alleen visuele opschoning van de bestaande Supabase-login.
   Login, logout, wachtwoordherstel en sessies blijven werken. */
(() => {
  'use strict';
  function cleanup() {
    const card = document.getElementById('cloudLoginCard');
    if (!card) return;
    const title = card.querySelector('h2');
    if (title) title.textContent = '☁️ Mijn account';
    const intro = card.querySelector(':scope > .note');
    if (intro) intro.hidden = true;
    const signedIn = document.getElementById('cloudSignedIn');
    if (signedIn) {
      const heading = [...signedIn.querySelectorAll('h3')]
        .find(el => /Testkost toevoegen/i.test(el.textContent));
      if (heading) {
        let node = heading;
        while (node) {
          const next = node.nextElementSibling;
          node.hidden = true;
          node = next;
        }
      }
    }
    const status = document.getElementById('cloudStatus');
    if (status) {
      status.hidden = true;
      // Existing login logic can continue updating the hidden status.
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cleanup);
  else cleanup();
})();
