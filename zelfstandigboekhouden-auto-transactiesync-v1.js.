/* ZelfstandigBoekhouden - automatische cloudverversing v1.
   Alleen bestaande synchronisatieknoppen aanroepen; geen opslag- of rekenlogica wijzigen. */
(() => {
  'use strict';
  const SESSION = 'zelfstandigboekhouden-cloud-session-v1';
  const INTERVAL_MS = 60000;
  const MIN_GAP_MS = 12000;
  let lastRun = 0;
  let lastUser = null;
  let running = false;
  let timer = null;

  function accountId() {
    try {
      const s = JSON.parse(sessionStorage.getItem(SESSION) || 'null');
      return s?.access_token && s?.user?.id ? s.user.id : null;
    } catch { return null; }
  }
  function editing() {
    return Boolean(
      document.getElementById('entryPanel')?.classList.contains('open') ||
      document.getElementById('investmentPanel')?.classList.contains('open') ||
      document.getElementById('cloudEditPanel')?.classList.contains('open') ||
      document.getElementById('investmentCloudEditor')?.classList.contains('open')
    );
  }
  function refresh(force = false) {
    if (document.hidden || editing() || running) return;
    const user = accountId();
    if (!user) { lastUser = null; return; }
    const changedAccount = user !== lastUser;
    if (!force && !changedAccount && Date.now() - lastRun < MIN_GAP_MS) return;
    const transactions = document.getElementById('cloudExpensesRefresh');
    const investments = document.getElementById('investmentCloudRefresh');
    if (!transactions && !investments) return;
    lastUser = user;
    lastRun = Date.now();
    running = true;
    try {
      // Bestaande app-handlers halen de data op en werken het dashboard bij.
      if (transactions) transactions.click();
      if (investments) investments.click();
    } finally {
      // Voorkomt herhaalde requests door opeenvolgende focus-events.
      setTimeout(() => { running = false; }, 1500);
    }
  }
  function schedule(force = false) {
    clearTimeout(timer);
    timer = setTimeout(() => refresh(force), 300);
  }
  function init() {
    if (document.getElementById('autoCloudSyncIndicator')) return;
    const settings = document.getElementById('settings');
    if (settings) {
      const note = document.createElement('div');
      note.id = 'autoCloudSyncIndicator';
      note.className = 'note';
      note.textContent = '🔄 Cloudtransacties en investeringen worden automatisch ververst bij terugkeer naar de app en tijdens gebruik. De knop Synchroniseren blijft beschikbaar.';
      settings.appendChild(note);
    }
    window.addEventListener('focus', () => schedule());
    window.addEventListener('pageshow', () => schedule());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) schedule();
    });
    setInterval(() => {
      const user = accountId();
      if (user !== lastUser) schedule(true);
      else schedule();
    }, INTERVAL_MS);
    // Eerste check na het laden van de bestaande app.
    setTimeout(() => schedule(), 1800);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
