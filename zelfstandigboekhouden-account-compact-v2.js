/* ZelfstandigBoekhouden: verberg dubbele cloudtransactielijst in Mijn account.
   Alleen weergave. Login, logout, herstel, Supabase en boekingen blijven intact. */
(() => {
  'use strict';
  function init() {
    const card = document.getElementById('cloudLoginCard');
    if (!card) return;
    const signedIn = card.querySelector('#cloudSignedIn');
    if (!signedIn) return;

    const heading = [...signedIn.querySelectorAll('h3')]
      .find(el => el.textContent.trim().toLowerCase() === 'cloudtransacties');
    if (heading) heading.hidden = true;

    // Alleen de dubbele transactielijst en haar knop verbergen.
    for (const id of ['cloudRefresh', 'cloudList']) {
      const el = card.querySelector('#' + id);
      if (el) el.hidden = true;
    }
    // Verberg ook de achtergebleven labels en invoervelden van de oude testkost.
    // Deze staan buiten de verborgen cloudlijst, maar worden nergens meer gebruikt.
    for (const id of ['cloudDescription', 'cloudAmount', 'cloudAdd']) {
      const el = card.querySelector('#' + id);
      if (!el) continue;
      if (el.previousElementSibling?.tagName === 'LABEL') {
        el.previousElementSibling.hidden = true;
      }
      el.hidden = true;
    }
    // E-mailadres, Uitloggen en accountbeheer blijven zichtbaar.
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else init();
})();
