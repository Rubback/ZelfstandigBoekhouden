/* ZelfstandigBoekhouden: test cloud upload from the existing + Kost form.
   Does NOT change existing local save, editing, or accounting calculations. */
(() => {
  'use strict';
  const BASE = 'https://vrjoqlwlvmtpytjprgxg.supabase.co';
  const KEY = 'sb_publishable_k5DIu04rNFXYmoFAsIXt7g_0J9RYv-z';
  const SESSION = 'zelfstandigboekhouden-cloud-session-v1';
  const $ = id => document.getElementById(id);
  function readSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION) || 'null'); }
    catch { return null; }
  }
  async function validSession() {
    let session = readSession();
    if (!session?.access_token || !session?.user?.id) throw Error('Log eerst in onder Instellingen > Cloudaccount.');
    if (Date.now() >= (session.expires_at || 0) - 60000) {
      if (!session.refresh_token) throw Error('Sessie verlopen. Log opnieuw in.');
      const response = await fetch(BASE + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', headers: {'apikey': KEY, 'Content-Type': 'application/json'},
        body: JSON.stringify({refresh_token: session.refresh_token})
      });
      const json = await response.json();
      if (!response.ok) throw Error(json.msg || json.message || 'Sessie verlopen. Log opnieuw in.');
      session = {...json, expires_at: Date.now() + 1000 * (json.expires_in || 3600)};
      sessionStorage.setItem(SESSION, JSON.stringify(session));
    }
    return session;
  }
  async function upload() {
    const session = await validSession();
    if ($('entryType')?.value !== 'expense') throw Error('Open eerst + Kost.');
    const amount = Number($('entryAmount')?.value);
    const date = $('entryDate')?.value;
    const party = $('entryParty')?.value.trim();
    const description = $('entryDescription')?.value.trim();
    const category = $('entryCategory')?.value || 'Andere beroepskosten';
    const professional_percentage = Number($('entryPct')?.value);
    if (!date || !party || !description || !Number.isFinite(amount) || amount <= 0 ||
        !Number.isFinite(professional_percentage) || professional_percentage < 0 || professional_percentage > 100) {
      throw Error('Vul eerst datum, leverancier, omschrijving, bedrag en beroepspercentage correct in.');
    }
    const body = {user_id: session.user.id, type: 'expense', transaction_date: date,
      amount, party, description, category, professional_percentage};
    const response = await fetch(BASE + '/rest/v1/transactions', {
      method: 'POST', headers: {'apikey': KEY, 'Authorization': 'Bearer ' + session.access_token,
        'Content-Type': 'application/json', 'Prefer': 'return=representation'},
      body: JSON.stringify(body)
    });
    const text = await response.text();
    let result;
    try { result = JSON.parse(text); } catch { result = null; }
    if (!response.ok) throw Error(result?.message || result?.error || 'HTTP ' + response.status);
    return result;
  }
  function init() {
    const form = $('entryForm');
    const fields = $('expenseFields');
    if (!form || !fields || $('cloudExpenseTestButton')) return;
    const box = document.createElement('div');
    box.style.cssText = 'margin:12px 0;padding:12px;background:#eef6ff;border-radius:12px;';
    const info = document.createElement('p');
    info.style.cssText = 'font-size:12px;margin:0 0 8px;color:#17406b;';
    info.textContent = '☁️ Cloudtest: stuurt deze kost apart naar Supabase. Dit is nog NIET de gewone Opslaan-knop. Gebruik fictieve gegevens en druk daarna niet op gewoon Opslaan om dubbels te vermijden.';
    const button = document.createElement('button');
    button.type = 'button'; button.id = 'cloudExpenseTestButton';
    button.className = 'secondary'; button.textContent = '☁️ Test: deze kost naar cloud';
    const message = document.createElement('div');
    message.id = 'cloudExpenseTestStatus';
    message.setAttribute('aria-live','polite');
    message.style.cssText = 'font-size:12px;margin-top:8px;white-space:pre-wrap;';
    box.append(info, button, message);
    fields.appendChild(box);
    button.addEventListener('click', async () => {
      button.disabled = true;
      button.textContent = 'Cloudopslag testen…';
      message.textContent = '';
      try {
        const rows = await upload();
        const id = Array.isArray(rows) && rows[0]?.id ? ' ID: ' + rows[0].id : '';
        message.textContent = '✅ Cloudkost opgeslagen.' + id + '\nControleer onder Instellingen > Cloudaccount > Vernieuwen en op je tweede toestel.';
      } catch(e) {
        message.textContent = '❌ Cloudopslag mislukt: ' + e.message + '\nEr is niets aan je lokale administratie veranderd.';
      } finally {
        button.disabled = false;
        button.textContent = '☁️ Test: deze kost naar cloud';
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
