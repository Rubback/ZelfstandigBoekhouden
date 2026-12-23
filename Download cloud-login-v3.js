/* ZelfstandigBoekhouden - Cloudlogin v2 with Supabase password recovery.
   Replaces cloud-login-v1; existing local bookkeeping remains unchanged. */
(() => {
  'use strict';
  const BASE = 'https://vrjoqlwlvmtpytjprgxg.supabase.co';
  const KEY = 'sb_publishable_k5DIu04rNFXYmoFAsIXt7g_0J9RYv-z';
  const SESSION = 'zelfstandigboekhouden-cloud-session-v1';
  const $ = id => document.getElementById(id);
  let auth = null, recoveryToken = null;
  const css = document.createElement('style');
  css.textContent = '#cloudLoginCard input{width:100%;margin:5px 0 10px}#cloudLoginCard .cloud-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}#cloudLoginCard .cloud-status{padding:9px;background:#eef6ff;border-radius:10px;white-space:pre-wrap;font-size:13px}#cloudLoginCard .cloud-item{padding:8px;border-bottom:1px solid #ddd;font-size:13px}#cloudLoginCard .cloud-link{border:0;background:none;color:#164575;text-decoration:underline;padding:8px 0;cursor:pointer;font:inherit}';
  document.head.appendChild(css);
  function status(text) { $('cloudStatus').textContent = text; }
  function saveSession() { try { if(auth)sessionStorage.setItem(SESSION,JSON.stringify(auth));else sessionStorage.removeItem(SESSION); }catch{} if(auth?.access_token&&auth?.user)window.dispatchEvent(new CustomEvent('zb:cloud-auth-ready',{detail:{userId:auth.user.id}}));else window.dispatchEvent(new Event('zb:cloud-auth-logout')); }
  function show() {
    const recovering = Boolean(recoveryToken);
    const signedIn = !recovering && Boolean(auth?.access_token && auth?.user);
    $('cloudAuthForm').hidden = recovering || signedIn;
    $('cloudSignedIn').hidden = recovering || !signedIn;
    $('cloudRecoveryForm').hidden = !recovering;
    $('cloudWho').textContent = signedIn ? auth.user.email : '';
  }
  async function request(path, {method='GET',body,headers={},bearer}={}) {
    const jwt = bearer === undefined ? auth?.access_token : bearer;
    const response = await fetch(BASE+path,{
      method,
      headers:{apikey:KEY,...(jwt?{Authorization:'Bearer '+jwt}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},
      ...(body!==undefined?{body:JSON.stringify(body)}:{})
    });
    const text = await response.text();let data;
    try{data=text?JSON.parse(text):null}catch{data=text}
    if(!response.ok)throw Error(data?.message||data?.msg||data?.error_description||data?.error||'HTTP '+response.status);
    return data;
  }
  async function ensureSession() {
    if(!auth)throw Error('Log eerst in.');
    if(Date.now()<auth.expires_at-60000)return;
    if(!auth.refresh_token)throw Error('Sessie verlopen. Log opnieuw in.');
    const updated=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:auth.refresh_token}});
    auth={...updated,expires_at:Date.now()+1000*(updated.expires_in||3600)};saveSession();
  }
  async function guarded(fn) {
    const buttons=[...document.querySelectorAll('#cloudLoginCard button')];buttons.forEach(b=>b.disabled=true);
    try{await fn()}catch(e){status('Fout: '+e.message)}finally{buttons.forEach(b=>b.disabled=false)}
  }
  async function refresh() {
    await ensureSession();
    const rows=await request('/rest/v1/transactions?select=id,transaction_date,amount,description,type,party&order=created_at.desc&limit=20');
    const list=$('cloudList');list.replaceChildren();
    if(!rows.length){list.textContent='Nog geen cloudtransacties.';return}
    for(const r of rows){const el=document.createElement('div');el.className='cloud-item';el.textContent=`${r.transaction_date} · ${r.description} · € ${Number(r.amount).toFixed(2)}`;list.appendChild(el)}
  }
  function parseRecoveryLink() {
    const hash=new URLSearchParams(location.hash.replace(/^#/,''));
    if(hash.get('type')==='recovery' && hash.get('access_token')) {
      recoveryToken=hash.get('access_token');
      history.replaceState(null,'',location.pathname+location.search);
      return true;
    }
    const query=new URLSearchParams(location.search);
    if(query.get('error_description')){
      const error=query.get('error_description');
      history.replaceState(null,'',location.pathname);
      return error;
    }
    return false;
  }
  function init() {
    const settings=$('settings');if(!settings||$('cloudLoginCard'))return;
    const card=document.createElement('div');card.className='card';card.id='cloudLoginCard';
    card.innerHTML=`<h2>☁️ Cloudaccount (test)</h2>
      <div class="note">Deze koppeling test login en cloudtransacties. Je bestaande boekhouding blijft voorlopig lokaal.</div>
      <div id="cloudAuthForm"><label>E-mailadres</label><input id="cloudEmail" type="email" autocomplete="email">
      <label>Wachtwoord</label><input id="cloudPassword" type="password" autocomplete="current-password">
      <div class="cloud-row"><button type="button" id="cloudSignup" class="primary">Registreren</button><button type="button" id="cloudLogin" class="primary">Inloggen</button></div>
      <button type="button" id="cloudForgot" class="cloud-link">Wachtwoord vergeten?</button></div>
      <div id="cloudRecoveryForm" hidden><h3>🔐 Nieuw wachtwoord instellen</h3>
      <label>Nieuw wachtwoord (minstens 8 tekens)</label><input id="cloudNewPassword" type="password" autocomplete="new-password">
      <label>Bevestig nieuw wachtwoord</label><input id="cloudConfirmPassword" type="password" autocomplete="new-password">
      <button type="button" id="cloudSetPassword" class="primary">Wachtwoord wijzigen</button>
      <button type="button" id="cloudCancelRecovery" class="secondary">Annuleren</button></div>
      <div id="cloudSignedIn" hidden><p>Ingelogd als <strong id="cloudWho"></strong></p>
      <button type="button" id="cloudLogout" class="secondary">Uitloggen</button>
      <h3>Cloudtransacties</h3><button type="button" id="cloudRefresh" class="secondary">Vernieuwen</button><div id="cloudList"></div>
      <h3>Testkost toevoegen</h3><label>Omschrijving</label><input id="cloudDescription" value="Cloudtest vanuit app">
      <label>Bedrag (€)</label><input id="cloudAmount" type="number" min="0.01" step="0.01" value="10">
      <button type="button" id="cloudAdd" class="primary">Testkost opslaan in Supabase</button></div>
      <div id="cloudStatus" class="cloud-status">Cloudlogin klaar.</div>`;
    settings.prepend(card);
    try{const stored=JSON.parse(sessionStorage.getItem(SESSION)||'null');if(stored?.access_token&&stored?.user)auth=stored}catch{}
    const recovery=parseRecoveryLink();show();
    if(recovery===true){
      status('Herstellink herkend. Vul tweemaal je nieuwe wachtwoord in.');
      const b=document.querySelector('.tabs button[data-page="settings"]');
      if(b){document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));settings.classList.add('active');document.querySelectorAll('.tabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active')}
    }else if(typeof recovery==='string')status('Herstellink ongeldig of verlopen: '+recovery);
    $('cloudSignup').onclick=()=>guarded(async()=>{
      const email=$('cloudEmail').value.trim(),password=$('cloudPassword').value;
      if(!email||password.length<8)throw Error('Vul een e-mailadres en wachtwoord van minstens 8 tekens in.');
      const r=await request('/auth/v1/signup',{method:'POST',body:{email,password}});
      if(r.access_token){auth={...r,expires_at:Date.now()+1000*(r.expires_in||3600)};saveSession();show();await refresh()}
      else status('Registratie ontvangen. Bevestig je e-mailadres en log daarna in.');
    });
    $('cloudLogin').onclick=()=>guarded(async()=>{
      const r=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:$('cloudEmail').value.trim(),password:$('cloudPassword').value}});
      auth={...r,expires_at:Date.now()+1000*(r.expires_in||3600)};saveSession();show();status('Ingelogd. De gewone boekhouding blijft voorlopig lokaal.');await refresh();
    });
    $('cloudForgot').onclick=()=>guarded(async()=>{
      const email=$('cloudEmail').value.trim();if(!email||!email.includes('@'))throw Error('Vul eerst je e-mailadres in.');
      const redirectTo=location.origin+location.pathname;
      await request('/auth/v1/recover?redirect_to='+encodeURIComponent(redirectTo),{method:'POST',body:{email},bearer:null});
      status('Als dit e-mailadres bestaat, ontvang je een herstelmail. Open de nieuwste mail in dezelfde browser.');
    });
    $('cloudSetPassword').onclick=()=>guarded(async()=>{
      if(!recoveryToken)throw Error('Geen geldige herstelsessie. Vraag een nieuwe herstelmail aan.');
      const password=$('cloudNewPassword').value,confirm=$('cloudConfirmPassword').value;
      if(password.length<8)throw Error('Gebruik minstens 8 tekens.');
      if(password!==confirm)throw Error('De wachtwoorden komen niet overeen.');
      await request('/auth/v1/user',{method:'PUT',body:{password},bearer:recoveryToken});
      recoveryToken=null;auth=null;saveSession();$('cloudNewPassword').value='';$('cloudConfirmPassword').value='';show();
      status('✅ Wachtwoord gewijzigd. Log nu in met je nieuwe wachtwoord.');
    });
    $('cloudCancelRecovery').onclick=()=>{recoveryToken=null;show();status('Herstel geannuleerd. Vraag een nieuwe link aan als je je wachtwoord niet kent.')};
    $('cloudLogout').onclick=()=>guarded(async()=>{try{await request('/auth/v1/logout',{method:'POST'})}catch{}auth=null;saveSession();show();status('Uitgelogd.')});
    $('cloudRefresh').onclick=()=>guarded(refresh);
    $('cloudAdd').onclick=()=>guarded(async()=>{
      await ensureSession();const amount=Number($('cloudAmount').value),description=$('cloudDescription').value.trim();
      if(!description||!Number.isFinite(amount)||amount<=0)throw Error('Vul een geldige testkost in.');
      await request('/rest/v1/transactions',{method:'POST',headers:{Prefer:'return=minimal'},body:{user_id:auth.user.id,type:'expense',transaction_date:new Date().toISOString().slice(0,10),amount,party:'Cloudtest',description,category:'Andere beroepskosten',professional_percentage:100}});
      status('Testkost opgeslagen in de cloud.');await refresh();
    });
    if(auth&&!recoveryToken){guarded(refresh);setTimeout(()=>window.dispatchEvent(new CustomEvent('zb:cloud-auth-ready',{detail:{userId:auth.user.id}})),0);}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
