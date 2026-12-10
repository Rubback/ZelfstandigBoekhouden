/* UI-only: replace obsolete local backup display with cloud overview.
   Does not change existing save, authentication, transactions or database logic. */
(() => {
  'use strict';
  const BASE = 'https://vrjoqlwlvmtpytjprgxg.supabase.co';
  const KEY = 'sb_publishable_k5DIu04rNFXYmoFAsIXt7g_0J9RYv-z';
  const SESSION = 'zelfstandigboekhouden-cloud-session-v1';
  const $ = id => document.getElementById(id);
  const number = n => new Intl.NumberFormat('nl-BE').format(n);
  function session() { try { return JSON.parse(sessionStorage.getItem(SESSION)||'null'); } catch {return null;} }
  async function authorized() {
    let s=session();
    if(!s?.access_token || !s?.user?.id) throw Error('Log eerst in onder Cloudaccount.');
    if(Date.now()>=(s.expires_at||0)-60000){
      if(!s.refresh_token)throw Error('Sessie verlopen. Log opnieuw in.');
      const r=await fetch(BASE+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token})});
      const j=await r.json();if(!r.ok)throw Error(j.message||j.msg||'Sessie vernieuwen mislukt');
      s={...j,expires_at:Date.now()+1000*(j.expires_in||3600)};
      sessionStorage.setItem(SESSION,JSON.stringify(s));
    }
    return s;
  }
  async function fetchAll(table,columns){
    const s=await authorized(),rows=[];let offset=0;
    while(true){
      const r=await fetch(BASE+'/rest/v1/'+table+'?select='+encodeURIComponent(columns)+'&order=created_at.asc&limit=1000&offset='+offset,{headers:{apikey:KEY,Authorization:'Bearer '+s.access_token}});
      const data=await r.json();if(!r.ok)throw Error(data.message||data.error||'HTTP '+r.status);
      if(!Array.isArray(data))throw Error('Onverwacht antwoord van Supabase.');
      rows.push(...data);if(data.length<1000)break;
      offset+=data.length;if(offset>100000)throw Error('Te veel records voor deze controle.');
    }
    return rows;
  }
  function hideOldUI(){
    const old=$('backupMonitor');if(old)old.hidden=true;
    const oldStorage=$('storageStatus');if(oldStorage)oldStorage.hidden=true;
    // These exports and imports operate on local data only. Keep them out of the cloud UI.
    for(const id of ['exportJson','exportCsv','importJson','resetData']){
      const el=$(id);if(!el)continue;
      if(el.id==='importJson'&&el.parentElement?.tagName==='LABEL')el.parentElement.hidden=true;
      else el.hidden=true;
    }
  }
  async function refresh(){
    const status=$('cloudOverviewStatus'),btn=$('cloudOverviewRefresh');if(!status)return;
    btn.disabled=true;status.textContent='☁️ Cloudgegevens controleren…';
    try{
      const [transactions,investments]=await Promise.all([
        fetchAll('transactions','id,type,proof_path'),fetchAll('investments','id,proof_path')
      ]);
      const income=transactions.filter(x=>x.type==='income').length;
      const expense=transactions.filter(x=>x.type==='expense').length;
      const proofs=transactions.filter(x=>x.proof_path).length+investments.filter(x=>x.proof_path).length;
      $('cloudOverviewCounts').textContent=`${number(income)} inkomsten · ${number(expense)} kosten · ${number(investments.length)} investeringen · ${number(proofs)} gekoppelde bewijsstukken`;
      status.textContent='✅ Cloudgegevens opgehaald op '+new Date().toLocaleString('nl-BE')+'.';
      $('cloudOverviewNote').textContent='Dit controleert de databaseverwijzingen. Het bevestigt niet dat elk bestand leesbaar is of dat er een onafhankelijke herstelback-up bestaat.';
    }catch(e){status.textContent='⚠️ Cloudcontrole mislukt: '+e.message;$('cloudOverviewNote').textContent='Er zijn geen gegevens gewijzigd.';}
    finally{btn.disabled=false;}
  }
  function init(){
    const settings=$('settings');if(!settings||$('cloudOverviewCard'))return;
    hideOldUI();
    const card=document.createElement('div');card.className='card';card.id='cloudOverviewCard';
    card.innerHTML='<h2>☁️ Cloudopslag & controle</h2><div id="cloudOverviewStatus" class="note" aria-live="polite">Log in om je cloudgegevens te controleren.</div><p id="cloudOverviewCounts" class="small"></p><button type="button" id="cloudOverviewRefresh" class="secondary">Cloudgegevens controleren</button><p id="cloudOverviewNote" class="small">Je administratie staat in Supabase. Een afzonderlijke volledige cloudexport en hersteltest moeten we nog bouwen.</p>';
    settings.appendChild(card);
    $('cloudOverviewRefresh').addEventListener('click',refresh);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
