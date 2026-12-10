/* ZelfstandigBoekhouden - veilige, handmatige synchronisatie van gebruikersinstellingen.
   Laat bestaande boekhoudfuncties ongemoeid. */
(() => {
  'use strict';
  const BASE = 'https://vrjoqlwlvmtpytjprgxg.supabase.co';
  const KEY = 'sb_publishable_k5DIu04rNFXYmoFAsIXt7g_0J9RYv-z';
  const SESSION = 'zelfstandigboekhouden-cloud-session-v1';
  const $ = id => document.getElementById(id);
  const allowedStatuses = ['student','secondary','main'];
  const allowedVat = ['small','normal'];
  function getSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION) || 'null'); }
    catch { return null; }
  }
  async function authorized() {
    let s = getSession();
    if (!s?.access_token || !s?.user?.id) throw Error('Log eerst in bij Cloudaccount.');
    if (Date.now() >= (s.expires_at || 0) - 60000) {
      if (!s.refresh_token) throw Error('Cloudsessie verlopen. Log opnieuw in.');
      const r = await fetch(BASE + '/auth/v1/token?grant_type=refresh_token', {
        method:'POST', headers:{apikey:KEY,'Content-Type':'application/json'},
        body:JSON.stringify({refresh_token:s.refresh_token})
      });
      const j = await r.json();
      if (!r.ok) throw Error(j.message || j.msg || 'Sessie vernieuwen mislukt');
      s = {...j,expires_at:Date.now()+1000*(j.expires_in||3600)};
      sessionStorage.setItem(SESSION,JSON.stringify(s));
    }
    return s;
  }
  async function api(path, opts={}) {
    const s = await authorized();
    const r = await fetch(BASE + path, {
      ...opts,
      headers:{apikey:KEY,Authorization:'Bearer '+s.access_token,
        'Content-Type':'application/json',...(opts.headers||{})}
    });
    const text = await r.text();
    let value;
    try {value = text ? JSON.parse(text) : null;} catch {value = text;}
    if (!r.ok) throw Error(value?.message || value?.error || 'HTTP '+r.status);
    return value;
  }
  function readLocal() {
    const status = $('profileStatus')?.value || 'student';
    const vat = $('profileVat')?.value || 'small';
    const year = Number($('year')?.value || 2026);
    const hours = Number($('hoursInput')?.value || 0);
    if (!allowedStatuses.includes(status) || !allowedVat.includes(vat) ||
        !Number.isInteger(year) || year < 2020 || year > 2100 ||
        !Number.isInteger(hours) || hours < 0) throw Error('Controleer profiel, boekjaar en studentenuren.');
    return {full_name:$('ownerName')?.value.trim() || null,
      self_employed_status:status,vat_regime:vat,fiscal_year:year,student_hours:hours};
  }
  function setValueAndChange(id,value) {
    const el = $(id);if (!el || value === undefined || value === null) return;
    el.value = String(value);
    el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function applyCloud(row) {
    if (!allowedStatuses.includes(row.self_employed_status) ||
        !allowedVat.includes(row.vat_regime)) throw Error('Onbekend profiel in cloud.');
    // Apply the existing app's change handlers; no direct manipulation of its internal state.
    setValueAndChange('profileStatus',row.self_employed_status);
    setValueAndChange('profileVat',row.vat_regime);
    setValueAndChange('year',row.fiscal_year);
    setValueAndChange('ownerName',row.full_name || '');
    setValueAndChange('hoursInput',row.student_hours ?? 0);
  }
  async function withBusy(fn) {
    const buttons = [$('settingsCloudUpload'),$('settingsCloudDownload')];
    buttons.forEach(b=>b.disabled=true);
    try {await fn();}
    catch(e) {$('settingsCloudStatus').textContent='❌ '+e.message;}
    finally {buttons.forEach(b=>b.disabled=false);}
  }
  async function upload() {
    const s = await authorized();
    const values = readLocal();
    await api('/rest/v1/user_settings?on_conflict=user_id',{
      method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify({user_id:s.user.id,...values})
    });
    $('settingsCloudStatus').textContent='✅ Instellingen opgeslagen in Supabase. Open de app op je andere toestel en kies Ophalen.';
  }
  async function download() {
    const s = await authorized();
    const rows = await api('/rest/v1/user_settings?select=full_name,self_employed_status,vat_regime,fiscal_year,student_hours&user_id=eq.'+encodeURIComponent(s.user.id)+'&limit=1');
    if (!rows?.length) {
      $('settingsCloudStatus').textContent='ℹ️ Nog geen instellingen in de cloud. Kies eerst Opslaan op je oorspronkelijke toestel.';
      return;
    }
    if (!confirm('De cloudinstellingen vervangen je huidige lokale profiel, boekjaar en studentenuren op dit toestel. Doorgaan?')) return;
    applyCloud(rows[0]);
    $('settingsCloudStatus').textContent='✅ Cloudinstellingen toegepast. Controleer profiel, boekjaar en studentenuren.';
  }
  function init() {
    const settings = $('settings');
    if (!settings || $('settingsCloudCard')) return;
    const card = document.createElement('div');card.className='card';card.id='settingsCloudCard';
    card.innerHTML = '<h2>☁️ Instellingen synchroniseren</h2>'+
      '<div class="note">Deze eerste versie synchroniseert alleen je naam, zelfstandig statuut, btw-regime, boekjaar en studentenuren. Je boekingen en foto’s worden niet gewijzigd.</div>'+
      '<div class="actions" style="margin-top:12px">'+
      '<button type="button" id="settingsCloudUpload" class="primary">Instellingen opslaan in cloud</button>'+
      '<button type="button" id="settingsCloudDownload" class="secondary">Instellingen ophalen</button></div>'+
      '<div id="settingsCloudStatus" class="note" aria-live="polite">Log in onder Cloudaccount en synchroniseer je instellingen.</div>';
    const existing = settings.querySelector('#cloudLoginCard');
    if (existing) existing.insertAdjacentElement('afterend',card);
    else settings.prepend(card);
    $('settingsCloudUpload').addEventListener('click',()=>withBusy(upload));
    $('settingsCloudDownload').addEventListener('click',()=>withBusy(download));
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})();
