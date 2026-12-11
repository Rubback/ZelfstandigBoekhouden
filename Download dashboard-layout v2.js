/* ZelfstandigBoekhouden dashboard layout v2: resilient to dynamic card creation.
   Presentation only. No changes to Supabase, calculations, or transaction data. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let initialized = false;
  function apply() {
    const dashboard = $('dashboard');
    const overview = $('dashboardPeriod')?.closest('.card');
    const exportCard = $('bookkeeperExportCard');
    const recent = $('recent');
    if (!dashboard || !overview || !recent) return false;
    // Export is created by a separate module, possibly after this module runs.
    if (!exportCard || !dashboard.contains(exportCard)) return false;
    if (exportCard.previousElementSibling !== overview) {
      overview.insertAdjacentElement('afterend', exportCard);
    }
    if (!initialized) {
      initialized = true;
      const css = document.createElement('style');
      css.id = 'dashboardLayoutV2Styles';
      css.textContent = '#recent > .item:nth-child(n+4){display:none!important}#dashboardAllTransactionsV2{width:100%;margin-top:12px}';
      document.head.appendChild(css);
      const button = document.createElement('button');
      button.type = 'button';
      button.id = 'dashboardAllTransactionsV2';
      button.className = 'secondary';
      button.textContent = 'Bekijk alle transacties →';
      button.addEventListener('click', () => {
        document.querySelector('.tabs button[data-page="transactions"]')?.click();
      });
      recent.insertAdjacentElement('afterend', button);
      const update = () => {
        button.hidden = !recent.querySelector(':scope > .item');
      };
      new MutationObserver(update).observe(recent, {childList:true});
      update();
    }
    return true;
  }
  function init() {
    if (apply()) return;
    let tries = 0;
    const retry = setInterval(() => {
      if (apply() || ++tries >= 30) clearInterval(retry);
    }, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
