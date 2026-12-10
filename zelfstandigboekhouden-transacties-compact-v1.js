/* ZelfstandigBoekhouden: compact transactiesoverzicht, uitsluitend UI.
   Verandert geen boekingen, opslag, Supabase-verzoeken of bestaande knoppen. */
(() => {
  'use strict';
  function init() {
    const list = document.getElementById('allTransactions');
    if (!list || document.getElementById('transactionsShowMore')) return;

    const style = document.createElement('style');
    style.id = 'transactionsCompactStyle';
    style.textContent = `
      #allTransactions.transactions-collapsed > .item:nth-of-type(n+4) { display: none !important; }
      #transactionsShowMore { width: 100%; margin-top: 12px; }
      #transactionsCompactCount { margin-top: 8px; font-size: 12px; color: #65758b; }
    `;
    document.head.appendChild(style);

    const count = document.createElement('div');
    count.id = 'transactionsCompactCount';
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'transactionsShowMore';
    button.className = 'secondary';
    list.insertAdjacentElement('afterend', count);
    count.insertAdjacentElement('afterend', button);

    let expanded = false;
    function update() {
      const total = list.querySelectorAll(':scope > .item').length;
      list.classList.toggle('transactions-collapsed', !expanded);
      if (total <= 3) {
        count.hidden = true;
        button.hidden = true;
      } else {
        count.hidden = false;
        button.hidden = false;
        count.textContent = expanded ? `${total} transacties weergegeven` : `3 van ${total} transacties weergegeven`;
        button.textContent = expanded ? '▲ Toon minder' : `▼ Bekijk alle transacties (${total})`;
      }
    }
    button.addEventListener('click', () => {
      expanded = !expanded;
      update();
      if (!expanded) {
        const card = list.closest('.card');
        if (card) card.scrollIntoView({behavior: 'smooth', block: 'start'});
      }
    });
    // Recalculate after the existing app refreshes its list. No changes to the list itself.
    new MutationObserver(update).observe(list, {childList: true});
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
