/* ZelfstandigBoekhouden - fiscale kalender v1. UI-only, geen boekhoudmutaties.
   31 maart: klantenlisting/omzet vorig kalenderjaar voor Belgische kleineondernemersvrijstelling.
   Andere aangiftedeadlines blijven 'te bevestigen' en worden niet verzonnen. */
(() => {
  'use strict';
  const KEY='zelfstandigboekhouden-calendar-status-v1';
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
      select.addEventListener('change',()=>{states[e.id]=select.value;save();render()});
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
    card.innerHTML='<h2>📅 Fiscale kalender</h2><div class="note">Afgestemd op btw-regime en inkomstenjaar. Herinneringen starten 30 dagen vooraf. Afvinkstatussen blijven voorlopig alleen op dit toestel bewaard. Dit is geen officiële indiening.</div><div id="fiscalCalendarList"></div>';
    limits.appendChild(card);
    const warning=document.createElement('div');warning.id='fiscalCalendarAlert';warning.className='card';warning.hidden=true;
    dashboard.insertBefore(warning,dashboard.firstChild);
    for(const id of ['profileStatus','profileVat','limitStatus','limitVat','year','limitYear','dashboardYear']){
      const el=$(id);if(el)el.addEventListener('change',()=>setTimeout(render,0));
    }
    window.addEventListener('focus',render);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
    render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
