/* Creditnota's v1: veilige aparte registratie en koppeling aan facturen.
   Geen automatische aanpassing aan bestaande omzet, dashboard of export. */
(()=>{'use strict';
const BASE='https://vrjoqlwlvmtpytjprgxg.supabase.co',KEY='sb_publishable_k5DIu04rNFXYmoFAsIXt7g_0J9RYv-z',SESSION='zelfstandigboekhouden-cloud-session-v1';
const $=id=>document.getElementById(id);
function session(){
  // De bestaande login kan sessies bewaren in sessionStorage of localStorage.
  // Gebruik alleen de bekende app-sleutel en Supabase Auth-sessies van dit project.
  const keys=[SESSION,'sb-vrjoqlwlvmtpytjprgxg-auth-token'];
  for(const store of [sessionStorage,localStorage])for(const key of keys){
    try{
      const raw=store.getItem(key);if(!raw)continue;
      const parsed=JSON.parse(raw),s=parsed?.currentSession||parsed?.session||parsed;
      if(s?.access_token&&s?.user?.id){
        const expires_at=s.expires_at&&s.expires_at<100000000000?s.expires_at*1000:s.expires_at;
        return {...s,expires_at:expires_at||Date.now()+300000,_storage:store,_key:key};
      }
    }catch(e){}
  }
  return null;
}
async function auth(){let s=session();if(!s?.access_token||!s?.user?.id)throw Error('Log in bij Mijn account.');if(s.refresh_token&&Date.now()>=(s.expires_at||0)-60000){const r=await fetch(BASE+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token})});const j=await r.json();if(!r.ok)throw Error(j.message||'Sessie verlopen');s={...j,expires_at:Date.now()+1000*(j.expires_in||3600)};(s._storage||sessionStorage).setItem(s._key||SESSION,JSON.stringify(({_storage,_key,...clean})=>clean)(s))}return s}
async function api(path,opts={}){const s=await auth();const r=await fetch(BASE+'/rest/v1/'+path,{...opts,headers:{apikey:KEY,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json',...(opts.headers||{})}});const text=await r.text();let j;try{j=text?JSON.parse(text):null}catch{j=text}if(!r.ok)throw Error(j?.message||j?.error||'HTTP '+r.status);return j}
async function all(table){let rows=[],offset=0;while(true){const part=await api(table+'?select=*&order=created_at.desc&limit=1000&offset='+offset);if(!Array.isArray(part))throw Error('Ongeldig antwoord');rows.push(...part);if(part.length<1000)break;offset+=part.length;if(offset>100000)throw Error('Te veel records')}return rows}
let transactions=[],notes=[];
const money=n=>new Intl.NumberFormat('nl-BE',{style:'currency',currency:'EUR'}).format(Number(n)||0);
function message(s){$('cnStatus').textContent=s}
function selectInvoices(){const direction=$('cnDirection').value,kind=direction==='sales'?'income':'expense',sel=$('cnInvoice');sel.replaceChildren();for(const t of transactions.filter(t=>t.type===kind)){const o=document.createElement('option');o.value=t.id;o.textContent=[t.transaction_date,t.invoice_number||t.party||t.description||t.id,money(t.amount)].join(' · ');sel.appendChild(o)}if(!sel.options.length){const o=document.createElement('option');o.textContent='Geen passende facturen gevonden';o.value='';sel.appendChild(o)}renderNotes()}
function renderNotes(){const list=$('cnList');list.replaceChildren();for(const n of notes){const t=transactions.find(x=>x.id===n.original_transaction_id);const div=document.createElement('div');div.className='item';div.style.display='block';div.textContent=[n.credit_note_date,n.direction==='sales'?'Verkoop-CN':'Aankoop-CN',n.credit_note_number,money(n.amount),'↳ '+(t?.invoice_number||t?.party||n.original_transaction_id)].join(' · ');list.appendChild(div)}}
async function refresh(){try{message('☁️ Gegevens ophalen…');[transactions,notes]=await Promise.all([all('transactions'),all('credit_notes')]);selectInvoices();message('✅ Creditnota’s opgehaald.')}catch(e){message('❌ '+e.message)}}
async function save(){const b=$('cnSave');b.disabled=true;try{const s=await auth(),direction=$('cnDirection').value,id=$('cnInvoice').value,t=transactions.find(x=>x.id===id),amount=Number($('cnAmount').value),number=$('cnNumber').value.trim(),date=$('cnDate').value;if(!t||t.type!==(direction==='sales'?'income':'expense'))throw Error('Selecteer een passende oorspronkelijke factuur.');if(!number||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(amount)||amount<=0)throw Error('Vul nummer, datum en positief bedrag in.');const prior=notes.filter(n=>n.original_transaction_id===id).reduce((a,n)=>a+Number(n.amount),0);if(prior+amount>Number(t.amount)+0.005)throw Error('Totaal van creditnota’s mag factuurbedrag niet overschrijden.');await api('credit_notes',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({user_id:s.user.id,direction,original_transaction_id:id,credit_note_number:number,credit_note_date:date,amount,description:$('cnDescription').value.trim()})});$('cnNumber').value='';$('cnAmount').value='';$('cnDescription').value='';await refresh();message('✅ Creditnota geregistreerd en gekoppeld. Let op: financiële totalen worden in deze eerste stap nog niet automatisch aangepast.')}catch(e){message('❌ '+e.message)}finally{b.disabled=false}}
function init(){const target=$('transactions');if(!target||$('cnCard'))return;const c=document.createElement('div');c.className='card';c.id='cnCard';c.innerHTML='<h2>↩️ Creditnota registreren</h2><p class="small">Koppel een verkoop- of aankoopcreditnota aan een bestaande factuur. Dit is de eerste, veilige registratiestap: dashboard, betalingen en Excel-export worden nog niet aangepast.</p><label for="cnDirection">Soort</label><select id="cnDirection"><option value="sales">Verkoopcreditnota</option><option value="purchase">Aankoopcreditnota</option></select><label for="cnInvoice">Oorspronkelijke factuur</label><select id="cnInvoice"></select><label for="cnNumber">Creditnotanummer</label><input id="cnNumber" placeholder="CN-2026-001"><label for="cnDate">Datum</label><input id="cnDate" type="date"><label for="cnAmount">Bedrag in EUR (positief invoeren)</label><input id="cnAmount" type="number" min="0.01" step="0.01"><label for="cnDescription">Omschrijving</label><input id="cnDescription"><div class="actions"><button id="cnSave" type="button" class="primary">Creditnota opslaan</button><button id="cnRefresh" type="button" class="secondary">Vernieuwen</button></div><p id="cnStatus" class="small" aria-live="polite"></p><h3>Geregistreerde creditnota’s</h3><div id="cnList"></div>';target.appendChild(c);$('cnDate').value=new Date().toISOString().slice(0,10);$('cnDirection').addEventListener('change',selectInvoices);$('cnSave').addEventListener('click',save);$('cnRefresh').addEventListener('click',refresh);refresh()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
