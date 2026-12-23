/* Creditnota financiële controle v1: alleen-lezen, geen wijziging van dashboard of database. */
(()=>{'use strict';
const BASE='https://vrjoqlwlvmtpytjprgxg.supabase.co',KEY='sb_publishable_k5DIu04rNFXYmoFAsIXt7g_0J9RYv-z';
const $=id=>document.getElementById(id);
function session(){for(const storage of [sessionStorage,localStorage])for(const key of ['zelfstandigboekhouden-cloud-session-v1','sb-vrjoqlwlvmtpytjprgxg-auth-token']){try{const j=JSON.parse(storage.getItem(key)||'null');const s=j?.currentSession||j?.session||j;if(s?.access_token&&s?.user?.id)return s}catch{}}return null}
async function read(table){const s=session();if(!s)throw Error('Geen geldige cloudlogin gevonden.');let all=[];for(let offset=0;offset<=100000;offset+=1000){const r=await fetch(`${BASE}/rest/v1/${table}?select=*&limit=1000&offset=${offset}`,{headers:{apikey:KEY,Authorization:'Bearer '+s.access_token}});const j=await r.json();if(!r.ok)throw Error(j.message||j.error||'HTTP '+r.status);if(!Array.isArray(j))throw Error('Ongeldige cloudrespons');all.push(...j);if(j.length<1000)return all}throw Error('Te veel records')}
const money=n=>new Intl.NumberFormat('nl-BE',{style:'currency',currency:'EUR'}).format(n);
async function check(){const button=$('cnFinanceCheckBtn'),result=$('cnFinanceCheckResult');button.disabled=true;result.textContent='Cloudgegevens controleren…';try{
 const [transactions,notes]=await Promise.all([read('transactions'),read('credit_notes')]);const byId=new Map(transactions.map(t=>[t.id,t]));const lines=[],errors=[];
 const year=Number($('dashboardYear')?.value||$('year')?.value||new Date().getFullYear());let sales=0,purchases=0;
 for(const n of notes){const t=byId.get(n.original_transaction_id),amount=Number(n.amount),valid=Number.isFinite(amount)&&amount>0;
  if(!t||!valid||!['sales','purchase'].includes(n.direction)||t.type!==(n.direction==='sales'?'income':'expense')){errors.push(n.credit_note_number+' heeft een ongeldige factuurkoppeling of bedrag');continue}
  const yr=Number(String(n.credit_note_date||'').slice(0,4));if(yr!==year)continue;
  const professional=Number(t.professional_percentage??100)/100;
  if(n.direction==='sales')sales+=amount;else purchases+=amount*professional;
  lines.push([n.credit_note_number,n.direction==='sales'?'Verkoop':'Aankoop',t.invoice_number||t.party||t.id,money(amount),n.direction==='purchase'?money(amount*professional):money(amount)]);
 }
 const totals=new Map();for(const n of notes){const amount=Number(n.amount);if(!Number.isFinite(amount))continue;totals.set(n.original_transaction_id,(totals.get(n.original_transaction_id)||0)+amount)}
 for(const [id,total] of totals){const t=byId.get(id);if(t&&total>Number(t.amount)+0.005)errors.push('Creditnota’s overschrijden factuur '+(t.invoice_number||id))}
 const wrap=document.createElement('div');const p=document.createElement('p');p.textContent=`Boekjaar ${year}: verkoopcreditnota’s verminderen omzet met ${money(sales)}; aankoopcreditnota’s verminderen beroepskosten met ${money(purchases)}. Indicatief effect op resultaat: ${money(-sales+purchases)}.`;wrap.appendChild(p);
 const info=document.createElement('p');info.className='small';info.textContent='Dit is een aparte controle. De bedragen zijn nog NIET in dashboard, betalingsopvolging, Excel-export of cloudback-up verwerkt. Creditnota’s worden op creditnotadatum toegerekend.';wrap.appendChild(info);
 for(const row of lines){const item=document.createElement('div');item.className='item';item.textContent=row.join(' · ');wrap.appendChild(item)}
 if(errors.length){const err=document.createElement('p');err.textContent='⚠️ '+errors.join('; ');wrap.appendChild(err)}result.replaceChildren(wrap);
 }catch(e){result.textContent='❌ Controle mislukt: '+e.message}finally{button.disabled=false}}
function init(){const card=$('cnCard');if(!card||$('cnFinanceCheckBtn'))return;const box=document.createElement('div');box.innerHTML='<h3>Financiële controle creditnota’s</h3><button id="cnFinanceCheckBtn" type="button" class="secondary">Controleer effect op omzet en kosten</button><div id="cnFinanceCheckResult" class="note" aria-live="polite">Nog niet gecontroleerd.</div>';card.appendChild(box);$('cnFinanceCheckBtn').addEventListener('click',check)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
