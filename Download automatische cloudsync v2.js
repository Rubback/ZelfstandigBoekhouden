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
    owner=s.user.id;baseline=snapshot(values);pending=false;$('settingsCloudStatus').textContent='✅ Instellingen opgeslagen in Supabase.';
  }
  async function download() {
    const s = await authorized();
    const rows = await api('/rest/v1/user_settings?select=full_name,self_employed_status,vat_regime,fiscal_year,student_hours&user_id=eq.'+encodeURIComponent(s.user.id)+'&limit=1');
    if (!rows?.length) {
      $('settingsCloudStatus').textContent='ℹ️ Nog geen instellingen in de cloud. Kies eerst Opslaan op je oorspronkelijke toestel.';
      return;
    }
    if (!confirm('De cloudinstellingen vervangen je huidige lokale profiel, boekjaar en studentenuren op dit toestel. Doorgaan?')) return;
    applying=true;try{applyCloud(rows[0]);owner=s.user.id;baseline=snapshot(rows[0]);pending=false;}finally{applying=false;}
    $('settingsCloudStatus').textContent='✅ Cloudinstellingen toegepast. Controleer profiel, boekjaar en studentenuren.';
  }
  // Auto-sync starts only after a cloud baseline has been read.
  let owner=null, baseline=null, applying=false, pending=false, busy=false, timer=null;
  const snapshot = row => JSON.stringify({full_name:row.full_name||null,self_employed_status:row.self_employed_status,vat_regime:row.vat_regime,fiscal_year:Number(row.fiscal_year),student_hours:Number(row.student_hours)});
  function notice(text){if($('settingsCloudStatus'))$('settingsCloudStatus').textContent=text;}
  async function remoteRow(){const s=await authorized();const rows=await api('/rest/v1/user_settings?select=full_name,self_employed_status,vat_regime,fiscal_year,student_hours&user_id=eq.'+encodeURIComponent(s.user.id)+'&limit=1');return {id:s.user.id,row:rows?.[0]||null};}
  async function autoPull(){
    if(busy||pending)return;
    busy=true;
    try{
      const {id,row}=await remoteRow();
      if(owner!==id){owner=id;baseline=null;}
      if(!row){notice('☁️ Nog geen cloudinstellingen. Gebruik eenmalig Nu opslaan op het toestel met je juiste instellingen.');return;}
      const signature=snapshot(row);
      if(signature!==baseline){
        applying=true;
        try{applyCloud(row);baseline=signature;}finally{applying=false;}
        notice('✅ Instellingen uit Supabase bijgewerkt.');
      }else notice('✅ Instellingen zijn gesynchroniseerd.');
    }catch(e){notice('⚠️ Synchronisatie niet beschikbaar: '+e.message)}
    finally{busy=false;}
  }
  async function autoPush(){
    if(busy){setTimeout(autoPush,350);return;}
    if(!pending)return;
    busy=true;
    try{
      const {id,row}=await remoteRow();
      if(owner!==id){owner=id;baseline=null;}
      if(row && baseline===null){notice('⚠️ Eerst de cloudinstellingen ophalen voordat je wijzigingen automatisch opslaat.');pending=false;return;}
      if(row && snapshot(row)!==baseline){
        pending=false;notice('⚠️ Instellingen zijn intussen op een ander toestel gewijzigd. Geen overschrijving uitgevoerd. Klik Nu ophalen om ze te bekijken.');return;
      }
      const values=readLocal();
      await api('/rest/v1/user_settings?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:id,...values})});
      baseline=snapshot(values);pending=false;notice('✅ Wijzigingen automatisch opgeslagen in Supabase.');
    }catch(e){notice('⚠️ Automatisch opslaan mislukt: '+e.message+'. Probeer Nu opslaan.');}
    finally{busy=false;}
  }
  function schedulePush(){if(applying||!owner||baseline===null)return;pending=true;clearTimeout(timer);timer=setTimeout(autoPush,700);}
  function startAuto(){
    for(const id of ['profileStatus','profileVat','year','ownerName','hoursInput']){
      const el=$(id);if(el){el.addEventListener('change',schedulePush);}
    }
    // Login is provided by the existing cloud-login module; watch for the first session.
    let lastUser=null;
    setInterval(()=>{
      const id=getSession()?.user?.id||null;
      if(id!==lastUser){lastUser=id;owner=null;baseline=null;pending=false;clearTimeout(timer);if(id)autoPull();else notice('Log in onder Cloudaccount om automatisch te synchroniseren.');}
    },1500);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!pending)autoPull();});
    window.addEventListener('focus',()=>{if(!pending)autoPull();});
  }
  function init() {
    const settings = $('settings');
    if (!settings || $('settingsCloudCard')) return;
    const card = document.createElement('div');card.className='card';card.id='settingsCloudCard';
    card.innerHTML = '<h2>☁️ Instellingen synchroniseren</h2>'+
      '<div class="note">Automatische synchronisatie van naam, statuut, btw-regime, boekjaar en studentenuren. Wijzigingen op een ander toestel worden opgehaald wanneer je de app opnieuw opent. Boekingen en foto’s blijven ongewijzigd.</div>'+
      '<div class="actions" style="margin-top:12px">'+
      '<button type="button" id="settingsCloudUpload" class="primary">Nu opslaan</button>'+
      '<button type="button" id="settingsCloudDownload" class="secondary">Nu ophalen</button></div>'+
      '<div id="settingsCloudStatus" class="note" aria-live="polite">Log in onder Cloudaccount en synchroniseer je instellingen.</div>';
    const existing = settings.querySelector('#cloudLoginCard');
    if (existing) existing.insertAdjacentElement('afterend',card);
    else settings.prepend(card);
    $('settingsCloudUpload').addEventListener('click',()=>withBusy(upload));
    $('settingsCloudDownload').addEventListener('click',()=>withBusy(download));
    startAuto();
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})();
