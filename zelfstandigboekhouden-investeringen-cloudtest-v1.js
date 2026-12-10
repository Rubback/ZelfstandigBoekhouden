/* ZelfstandigBoekhouden: isolated investment cloud test. No changes to local save. */
(() => {
  'use strict';
  const BASE='https://vrjoqlwlvmtpytjprgxg.supabase.co';
  const KEY='sb_publishable_k5DIu04rNFXYmoFAsIXt7g_0J9RYv-z';
  const SESSION='zelfstandigboekhouden-cloud-session-v1';
  const $=id=>document.getElementById(id);
  function session(){try{return JSON.parse(sessionStorage.getItem(SESSION)||'null')}catch{return null}}
  async function auth(){let s=session();if(!s?.access_token||!s?.user?.id)throw Error('Log eerst in bij Instellingen > Cloudaccount.');if(Date.now()>=(s.expires_at||0)-60000){if(!s.refresh_token)throw Error('Sessie verlopen, log opnieuw in.');const r=await fetch(BASE+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token})});const j=await r.json();if(!r.ok)throw Error(j.message||j.msg||'Sessie vernieuwen mislukt');s={...j,expires_at:Date.now()+1000*(j.expires_in||3600)};sessionStorage.setItem(SESSION,JSON.stringify(s))}return s}
  async function api(path,opts={}){const s=await auth();const r=await fetch(BASE+path,{...opts,headers:{apikey:KEY,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json',...(opts.headers||{})}});const t=await r.text();let j;try{j=t?JSON.parse(t):null}catch{j=t}if(!r.ok)throw Error(j?.message||j?.error||'HTTP '+r.status);return j}
  function init(){const form=$('investmentForm');if(!form||$('investmentCloudTest'))return;
    const box=document.createElement('div');box.id='investmentCloudTest';box.className='receiptbox';box.style.marginTop='12px';
    const desc=document.createElement('p');desc.className='small';desc.textContent='☁️ Investeringen-cloudtest: dit stuurt een investering naar Supabase, zonder de gewone lokale Opslaan-knop te gebruiken. Foto’s worden nog niet geüpload. Gebruik fictieve gegevens.';
    const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent='☁️ Test investering naar cloud';
    const refresh=document.createElement('button');refresh.type='button';refresh.className='secondary';refresh.textContent='Cloudinvesteringen ophalen';refresh.style.marginLeft='6px';
    const status=document.createElement('div');status.className='small';status.setAttribute('aria-live','polite');status.style.marginTop='9px';
    const list=document.createElement('div');list.className='small';
    box.append(desc,button,refresh,status,list);form.appendChild(box);
    async function load(){status.textContent='Ophalen…';try{const rows=await api('/rest/v1/investments?select=id,purchase_date,supplier,description,purchase_amount,professional_percentage,depreciation_years&order=created_at.desc&limit=50');list.replaceChildren();for(const x of rows){const row=document.createElement('div');row.style.padding='7px 0';row.textContent=`${x.purchase_date} · ${x.description} · € ${Number(x.purchase_amount).toFixed(2)} · ${x.depreciation_years} jaar`;list.appendChild(row)}status.textContent=rows.length+' cloudinvesteringen zichtbaar.'}catch(e){status.textContent='Fout bij ophalen: '+e.message}}
    button.addEventListener('click',async()=>{button.disabled=true;status.textContent='Investering uploaden…';try{const s=await auth(),purchase_date=$('invDate').value,purchase_amount=Number($('invAmount').value),supplier=$('invSupplier').value.trim(),description=$('invName').value.trim(),category=$('invCategory').value,professional_percentage=Number($('invPct').value),depreciation_years=Number($('invYears').value);if(!purchase_date||!description||!Number.isFinite(purchase_amount)||purchase_amount<=0||!Number.isInteger(depreciation_years)||depreciation_years<1||!Number.isFinite(professional_percentage)||professional_percentage<0||professional_percentage>100)throw Error('Vul de investeringsvelden correct in.');await api('/rest/v1/investments',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({user_id:s.user.id,purchase_date,purchase_amount,supplier,description,category,professional_percentage,depreciation_years})});status.textContent='✅ Investering in Supabase opgeslagen. Klik niet ook op gewoon Opslaan.';await load()}catch(e){status.textContent='❌ Niet opgeslagen: '+e.message}finally{button.disabled=false}});
    refresh.addEventListener('click',load);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
