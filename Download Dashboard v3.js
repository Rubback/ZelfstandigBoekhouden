/* ZelfstandigBoekhouden: only dashboard layout. No data, API, or accounting changes. */
(() => {
  'use strict';
  function init() {
    const dashboard = document.getElementById('dashboard');
    if (!dashboard || document.getElementById('dashboardLayoutV1')) return;
    const exportCard = document.getElementById('bookkeeperExportCard');
    const period = document.getElementById('dashboardPeriod');
    const overviewCard = period?.closest('.card');
    if (exportCard && overviewCard && dashboard.contains(exportCard)) {
      overviewCard.insertAdjacentElement('afterend', exportCard);
    }
    const recent = document.getElementById('recent');
    if (!recent) return;
    const card = recent.closest('.card');
    if (!card) return;
    const css = document.createElement('style');
    css.id = 'dashboardLayoutV1';
    css.textContent = '#recent > .item:nth-of-type(n+4){display:none!important}#dashboardAllTransactions{width:100%;margin-top:12px}';
    document.head.appendChild(css);
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'dashboardAllTransactions';
    button.className = 'secondary';
    button.textContent = 'Bekijk alle transacties →';
    button.addEventListener('click', () => {
      const tab = document.querySelector('.tabs button[data-page="transactions"]');
      if (tab) tab.click();
    });
    recent.insertAdjacentElement('afterend', button);
    const update = () => {
      const count = recent.querySelectorAll(':scope > .item').length;
      button.hidden = count === 0;
    };
    new MutationObserver(update).observe(recent, {childList:true});
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})();
