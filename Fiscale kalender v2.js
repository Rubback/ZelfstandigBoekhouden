/* ZelfstandigBoekhouden - fiscale kalender v1. UI-only, geen boekhoudmutaties.
   31 maart: klantenlisting/omzet vorig kalenderjaar voor Belgische kleineondernemersvrijstelling.
   Andere aangiftedeadlines blijven 'te bevestigen' en worden niet verzonnen. */
(() => {
  'use strict';
  const KEY='zelfstandigboekhouden-calendar-status-v1';
  const BASE='https://vrjoqlwlvmtpytjprgxg.supabase.co';
  const APIKEY='sb_publishable_k5DIu04rNFXYmoFAsIXt7g_0J9RYv-z';
  const SESSION='zelfstandigboekhouden-cloud-session-v1';
  const TABLE='fiscal_calendar_status';
  let currentUser=null, cloudReady=false, cloudVersions={}, pending=new Set(), busy=false;
  const authSession=()=>{try{return JSON.parse(sessionStorage.getItem(SESSION)||'null')}catch{return null}};
  async function authorized(){
    let a=authSession();if(!a?.user?.id||!a?.access_token)throw Error('Log eerst in bij Mijn account.');
    if(Date.now()>=(a.expires_at||0)-60000){
      if(!a.refresh_token)throw Error('Sessie verlopen. Log opnieuw in.');
      const r=await fetch(BASE+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:APIKEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:a.refresh_token})});
      const j=await r.json();if(!r.ok)throw Error(j.message||j.msg||'Sessie vernieuwen mislukt');
      a={...j,expires_at:Date.now()+1000*(j.expires_in||3600)};
      sessionStorage.setItem(SESSION,JSON.stringify(a));
    }return a;
  }
  async function api(path,options={}){
    const a=await authorized();
    const r=await fetch(BASE+path,{...options,headers:{apikey:APIKEY,Authorization:'Bearer '+a.access_token,'Content-Type':'application/json',...(options.headers||{})}});
    const text=await r.text();let j;try{j=text?JSON.parse(text):null}catch{j=text}
    if(!r.ok)throw Error(j?.message||j?.error||'HTTP '+r.status);return j;
  }
  function cloudMessage(text){const el=$('fiscalCloudStatus');if(el)el.textContent=text;}
  async function pullCloud(){
    if(busy||pending.size)return;
    const a=authSession();if(!a?.user?.id){if(currentUser){currentUser=null;cloudReady=false;cloudVersions={};states={};render()}cloudMessage('Log in om kalenderstatussen te synchroniseren.');return}
    busy=true;
    try{
      const user=(await authorized()).user.id;
      const rows=await api('/rest/v1/'+TABLE+'?select=event_id,status,updated_at&user_id=eq.'+encodeURIComponent(user)+'&limit=1000');
      if(user!==currentUser){states={};cloudVersions={};currentUser=user;}
      for(const row of rows){if(!['todo','done','na'].includes(row.status))continue;states[row.event_id]=row.status;cloudVersions[row.event_id]=row.updated_at;}
      cloudReady=true;render();cloudMessage('✅ Kalenderstatussen opgehaald uit Supabase.');
    }catch(e){cloudMessage('⚠️ Kalendercloud niet beschikbaar: '+e.message+'. Wijzig voorlopig geen statussen op meerdere toestellen.');}
    finally{busy=false}
  }
  async function changeCloud(eventId,status){
    states[eventId]=status;save();render();
    if(!cloudReady){cloudMessage('⚠️ Cloud nog niet geladen. Wijziging is alleen lokaal opgeslagen. Log in en haal eerst cloudstatussen op.');return}
    if(pending.has(eventId)){cloudMessage('⏳ Vorige statuswijziging wordt nog opgeslagen. Probeer daarna opnieuw.');return;}
    pending.add(eventId);cloudMessage('☁️ Status opslaan…');
    try{
      const user=(await authorized()).user.id;if(user!==currentUser)throw Error('Account is veranderd.');
      // Check the latest remote state before writing to avoid silent overwrites.
      const rows=await api('/rest/v1/'+TABLE+'?select=status,updated_at&user_id=eq.'+encodeURIComponent(user)+'&event_id=eq.'+encodeURIComponent(eventId)+'&limit=1');
      const remote=rows?.[0]||null;
      if((remote?.updated_at||null)!==(cloudVersions[eventId]||null)){
        if(remote){states[eventId]=remote.status;cloudVersions[eventId]=remote.updated_at;}else{states[eventId]='todo';delete cloudVersions[eventId];}
        save();render();throw Error('Status is op een ander toestel gewijzigd. Nieuwste cloudstatus is opgehaald; probeer opnieuw.');
      }
      const updated_at=new Date().toISOString();
      const saved=await api('/rest/v1/'+TABLE+'?on_conflict=user_id,event_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({user_id:user,event_id:eventId,status,updated_at})});
      cloudVersions[eventId]=saved?.[0]?.updated_at||updated_at;cloudMessage('✅ Status opgeslagen in Supabase.');
    }catch(e){cloudMessage('⚠️ Opslaan mislukt: '+e.message);}
    finally{pending.delete(eventId)}
  }
  const $=id=>document.getElementById(id);
  const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
  const daysUntil=d=>Math.round((d-today())/86400000);
  const fmt=d=>d.toLocaleDateString('nl-BE',{day:'numeric',month:'long',year:'numeric'});
  let states={};
  try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');if(v&&typeof v==='object')states=v}catch{}
  function getProfile(){return $('profileStatus')?.value||$('limitStatus')?.value||'student'}
  function getVat(){return $('profileVat')?.value||$('limitVat')?.value||'small'}
  function getYear(){return Number($('year')?.value)||new Date().getFullYear()}
  function events(){
    const y=getYear(),vat=getVat();
    const a=[];
    if(vat==='small')a.push({id:`listing-${y}`,title:`Klantenlisting en omzet ${y}`,date:new Date(y+1,2,31),channel:'Intervat',detail:'Jaarlijkse mededeling van de Belgische jaaromzet over het vorige kalenderjaar. Controleer de toepasselijke klantenlistingregels.'});
    a.push({id:`income-tax-${y}`,title:`Personenbelasting inkomsten ${y}`,date:null,channel:'MyMinfin / Tax-on-web',detail:'Exacte indieningsdatum voor dit aanslagjaar nog officieel te bevestigen.'});
    if(vat==='normal')a.push({id:`vat-${y}`,title:'Periodieke btw-aangiften',date:null,channel:'Intervat',detail:'De toepasselijke maand- of kwartaaldeadlines hangen af van je aangifteregime. Nog niet automatisch ingepland.'});
    a.push({id:`contributions-${y}`,title:'Sociale bijdragen controleren',date:null,channel:'Sociaal verzekeringsfonds',detail:'Controleer de concrete vervaldagen en betalingsuitnodigingen van je fonds.'});
    a.push({id:`eu-${y}`,title:'EU-transacties: bijzondere btw / IC-opgave',date:null,channel:'Intervat',detail:'Alleen indien van toepassing. Controleer buitenlandse aankopen en leveringen afzonderlijk.'});
    return a;
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(states))}catch(e){console.error(e)}}
  function render(){
    const list=$('fiscalCalendarList'),alert=$('fiscalCalendarAlert');if(!list)return;
    list.replaceChildren();
    const ev=events();
    for(const e of ev){
      const row=document.createElement('div');row.className='item';row.style.display='block';
      const title=document.createElement('strong');title.textContent=e.title;
      const date=document.createElement('div');date.className='small';
      const days=e.date?daysUntil(e.date):null;
      date.textContent=(e.date?fmt(e.date):'Datum nog te bevestigen')+' · '+e.channel;
      const detail=document.createElement('p');detail.className='small';detail.textContent=e.detail;
      const label=document.createElement('label');label.textContent='Status';label.style.margin='6px 0';
      const select=document.createElement('select');
      for(const [v,text] of [['todo','Nog te doen'],['done','Ingediend / afgehandeld'],['na','Niet van toepassing']]){const o=document.createElement('option');o.value=v;o.textContent=text;select.appendChild(o)}
      select.value=states[e.id]||'todo';
      select.addEventListener('change',()=>changeCloud(e.id,select.value));
      row.append(title,date,detail,label,select);
      if(days!==null&&states[e.id]!=='done'&&states[e.id]!=='na'&&days<=30){
        const warning=document.createElement('div');warning.className='note';
        warning.style.background=days<=7?'#ffe9ea':'#fff5db';
        warning.textContent=days<0?`⚠️ Deadline ${Math.abs(days)} dagen verstreken. Controleer indiening.`:days===0?'🔴 Deadline vandaag':`⚠️ Nog ${days} dagen tot de deadline`;
        row.appendChild(warning);
      }
      list.appendChild(row);
    }
    const upcoming=ev.filter(e=>e.date&&states[e.id]!=='done'&&states[e.id]!=='na'&&daysUntil(e.date)<=30).sort((a,b)=>a.date-b.date);
    if(upcoming.length){const e=upcoming[0],days=daysUntil(e.date);alert.hidden=false;alert.textContent=days<0?`🔴 ${e.title}: deadline verstreken. Controleer of ingediend.`:`${days<=7?'🔴':'🟠'} ${e.title}: ${days===0?'vandaag':`binnen ${days} dagen`}.`}
    else{alert.hidden=true;alert.textContent=''}
  }
  function init(){
    const limits=$('limits'),dashboard=$('dashboard');if(!limits||!dashboard||$('fiscalCalendarCard'))return;
    if(!document.getElementById('fiscalCalendarHiddenStyle')){const css=document.createElement('style');css.id='fiscalCalendarHiddenStyle';css.textContent='#fiscalCalendarAlert[hidden]{display:none!important}';document.head.appendChild(css)}
    const card=document.createElement('div');card.id='fiscalCalendarCard';card.className='card';
    card.innerHTML='<h2>📅 Fiscale kalender</h2><div class="note">Afgestemd op btw-regime en inkomstenjaar. Herinneringen starten 30 dagen vooraf. Afvinkstatussen synchroniseren via je Supabase-account. Dit is geen officiële indiening.</div><div id="fiscalCloudStatus" class="small" aria-live="polite">Kalendercloud verbinden…</div><button id="fiscalCloudRefresh" type="button" class="secondary">Statussen ophalen</button><div id="fiscalCalendarList"></div>';
    limits.appendChild(card);
    const warning=document.createElement('div');warning.id='fiscalCalendarAlert';warning.className='card';warning.hidden=true;
    dashboard.insertBefore(warning,dashboard.firstChild);
    for(const id of ['profileStatus','profileVat','limitStatus','limitVat','year','limitYear','dashboardYear']){
      const el=$(id);if(el)el.addEventListener('change',()=>setTimeout(render,0));
    }
    $('fiscalCloudRefresh').onclick=pullCloud;
    window.addEventListener('focus',()=>{render();pullCloud()});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();pullCloud()}});
    render();setTimeout(pullCloud,1000);
    let lastId=null;setInterval(()=>{const id=authSession()?.user?.id||null;if(id!==lastId){lastId=id;pullCloud()}},2500);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
