/* ZelfstandigBoekhouden - onafhankelijke cloudexport v1.
   Alleen lezen: verandert geen cloudgegevens. */
(() => {
  'use strict';
  const BASE='https://vrjoqlwlvmtpytjprgxg.supabase.co';
  const KEY='sb_publishable_k5DIu04rNFXYmoFAsIXt7g_0J9RYv-z';
  const SESSION='zelfstandigboekhouden-cloud-session-v1';
  const BUCKET='Receipts';
  const $=id=>document.getElementById(id);
  function session(){try{return JSON.parse(sessionStorage.getItem(SESSION)||'null')}catch{return null}}
  async function authorized(){
    let s=session();
    if(!s?.access_token||!s?.user?.id)throw Error('Log eerst in bij Cloudaccount.');
    if(Date.now()>=(s.expires_at||0)-60000){
      if(!s.refresh_token)throw Error('Sessie verlopen. Log opnieuw in.');
      const r=await fetch(BASE+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token})});
      const j=await r.json();if(!r.ok)throw Error(j.message||j.msg||'Sessie vernieuwen mislukt');
      s={...j,expires_at:Date.now()+1000*(j.expires_in||3600)};
      sessionStorage.setItem(SESSION,JSON.stringify(s));
    }
    return s;
  }
  async function call(path,opts={}){
    const s=await authorized();
    const r=await fetch(BASE+path,{...opts,headers:{apikey:KEY,Authorization:'Bearer '+s.access_token,...(opts.headers||{})}});
    const text=await r.text();let result;
    try{result=text?JSON.parse(text):null}catch{result=text}
    if(!r.ok)throw Error(result?.message||result?.error||'HTTP '+r.status);
    return result;
  }
  async function allRows(table){
    let offset=0,rows=[];
    while(true){
      const batch=await call('/rest/v1/'+table+'?select=*&order=created_at.asc&limit=1000&offset='+offset);
      if(!Array.isArray(batch))throw Error('Ongeldig databaseantwoord voor '+table);
      rows.push(...batch);
      if(batch.length<1000)break;
      offset+=batch.length;
      if(offset>100000)throw Error('Te veel records. Export afgebroken.');
    }
    return rows;
  }
  function blobToBase64(blob){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(reader.error||Error('Foto lezen mislukt'));
      reader.readAsDataURL(blob);
    });
  }
  async function getProof(path){
    if(!path)return null;
    const s=await authorized();
    const r=await fetch(BASE+'/storage/v1/object/authenticated/'+BUCKET+'/'+path.split('/').map(encodeURIComponent).join('/'),{headers:{apikey:KEY,Authorization:'Bearer '+s.access_token}});
    if(!r.ok)throw Error('Bewijsstuk niet bereikbaar: '+path+' (HTTP '+r.status+')');
    const blob=await r.blob();
    if(!blob.size)throw Error('Leeg bewijsstuk: '+path);
    return {path,mime:blob.type||'application/octet-stream',size:blob.size,data:await blobToBase64(blob)};
  }
  async function exportBackup(){
    const button=$('cloudBackupExport'),status=$('cloudBackupStatus');
    button.disabled=true;
    try{
      const s=await authorized();
      status.textContent='☁️ Transacties en investeringen ophalen…';
      const [transactions,investments,settings]=await Promise.all([
        allRows('transactions'),allRows('investments'),
        call('/rest/v1/user_settings?select=*&user_id=eq.'+encodeURIComponent(s.user.id)+'&limit=1')
      ]);
      const paths=[...new Set([...transactions,...investments].map(x=>x.proof_path).filter(Boolean))];
      const proofs=[];
      for(let i=0;i<paths.length;i++){
        status.textContent='📷 Bewijsstukken ophalen: '+(i+1)+' / '+paths.length;
        proofs.push(await getProof(paths[i]));
      }
      const backup={format:'ZelfstandigBoekhouden-cloudbackup',version:1,
        exported_at:new Date().toISOString(),user_id:s.user.id,
        transactions,investments,user_settings:settings?.[0]||null,proofs};
      const payload=JSON.stringify(backup);
      // Check serialized export before starting download.
      const check=JSON.parse(payload);
      if(check.transactions.length!==transactions.length||check.investments.length!==investments.length||check.proofs.length!==paths.length)
        throw Error('Controle van back-upinhoud mislukt.');
      const blob=new Blob([payload],{type:'application/json'}),url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;
      a.download='ZelfstandigBoekhouden-cloudbackup-'+new Date().toISOString().slice(0,10)+'.json';
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      status.textContent='✅ Export gestart: '+transactions.length+' transacties, '+investments.length+' investeringen, '+proofs.length+' bewijsstukken. Controleer in Bestanden/Downloads of het bestand daadwerkelijk aanwezig is.';
    }catch(e){status.textContent='❌ Geen volledige back-up gemaakt: '+e.message+'\nDe cloudgegevens zijn niet gewijzigd.'}
    finally{button.disabled=false}
  }
  async function checkFile(){
    const file=$('cloudBackupFile').files?.[0],status=$('cloudBackupStatus');
    if(!file){status.textContent='Selecteer eerst een JSON-back-up.';return}
    try{
      const x=JSON.parse(await file.text());
      if(x.format!=='ZelfstandigBoekhouden-cloudbackup'||x.version!==1||!Array.isArray(x.transactions)||!Array.isArray(x.investments)||!Array.isArray(x.proofs))
        throw Error('Ongeldig back-upformaat.');
      const paths=new Set(x.proofs.map(p=>p.path));
      const missing=[...x.transactions,...x.investments].filter(r=>r.proof_path&&!paths.has(r.proof_path));
      if(missing.length)throw Error(missing.length+' gekoppelde bewijsstukken ontbreken in dit bestand.');
      for(const p of x.proofs){if(!p.data?.startsWith('data:')||!p.path)throw Error('Ongeldig bewijsstuk in de back-up.');}
      status.textContent='✅ Bestand leesbaar: '+x.transactions.length+' transacties, '+x.investments.length+' investeringen, '+x.proofs.length+' bewijsstukken. Dit is een bestandscontrole, nog geen hersteltest. Bewaar de back-up veilig.';
    }catch(e){status.textContent='❌ Back-upcontrole mislukt: '+e.message}
  }
  function init(){
    const settings=$('settings');if(!settings||$('cloudBackupCard'))return;
    const card=document.createElement('div');card.className='card';card.id='cloudBackupCard';
    card.innerHTML='<h2>💾 Onafhankelijke cloudback-up</h2>'+
      '<div class="note">Download een JSON-bestand met alle cloudtransacties, investeringen, gebruikersinstellingen en gekoppelde bewijsstukken. De export wijzigt niets in Supabase.</div>'+
      '<button id="cloudBackupExport" type="button" class="primary">Download volledige cloudback-up</button>'+
      '<label>Gedownloade back-up controleren</label><input id="cloudBackupFile" type="file" accept=".json,application/json">'+
      '<button id="cloudBackupCheck" type="button" class="secondary">Controleer back-upbestand</button>'+
      '<div id="cloudBackupStatus" class="note" aria-live="polite">Nog geen cloudback-up gemaakt.</div>'+
      '<p class="small">Herstellen/importeren is nog niet ingebouwd. Verwijder geen cloudgegevens op basis van alleen deze controle. Bewaar het bestand in een veilige privémap, bijvoorbeeld iCloud Drive.</p>';
    settings.appendChild(card);
    $('cloudBackupExport').addEventListener('click',exportBackup);
    $('cloudBackupCheck').addEventListener('click',checkFile);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
