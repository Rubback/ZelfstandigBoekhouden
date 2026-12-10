/* ZelfstandigBoekhouden - filtermodule voor bestaande cloudtransactielijst.
   Alleen DOM-weergave; geen Supabase- of opslagmutaties.
   Compatibel met de bestaande 3-transacties + Toon meer-module. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  function init() {
    const list = $('allTransactions');
    if (!list || $('transactionFiltersV1')) return;
    const card = list.closest('.card');
    if (!card) return;
    const style = document.createElement('style');
    style.id = 'transactionFiltersStylesV1';
    style.textContent = `
      #transactionFiltersV1{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:14px 0}
      #transactionFiltersV1 input,#transactionFiltersV1 select{min-width:0;width:100%;margin:0}
      #transactionFiltersV1 .wide{grid-column:1/-1}
      #transactionFiltersV1 label{margin:0 0 4px}
      #allTransactions.filter-active > .item{display:flex!important}
      #allTransactions.filter-active > .item.filter-hidden{display:none!important}
      #transactionFilterCount{font-size:12px;color:#65758b;margin:8px 0}
      @media(max-width:350px){#transactionFiltersV1{grid-template-columns:1fr}#transactionFiltersV1 .wide{grid-column:auto}}
    `;
    document.head.appendChild(style);
    const panel = document.createElement('div');
    panel.id = 'transactionFiltersV1';
    panel.innerHTML = `
      <div class="wide"><label for="tfSearch">Zoeken</label><input id="tfSearch" type="search" placeholder="Klant, leverancier, omschrijving, factuur…"></div>
      <div><label for="tfType">Type</label><select id="tfType"><option value="all">Alles</option><option value="income">Inkomsten</option><option value="expense">Kosten</option></select></div>
      <div><label for="tfStatus">Betaling</label><select id="tfStatus"><option value="all">Alle statussen</option><option value="paid">Betaald</option><option value="open">Openstaand</option><option value="overdue">Vervallen</option><option value="cancelled">Geannuleerd</option></select></div>
      <div><label for="tfPeriod">Periode</label><select id="tfPeriod"><option value="all">Alle periodes</option><option value="month">Deze maand</option><option value="quarter">Dit kwartaal</option><option value="year">Dit jaar</option></select></div>
      <div><label for="tfProof">Bewijsstuk</label><select id="tfProof"><option value="all">Alle bewijsstukken</option><option value="yes">Met bewijs</option><option value="no">Zonder bewijs</option></select></div>
      <button id="tfClear" type="button" class="secondary wide">Filters wissen</button>
    `;
    const count = document.createElement('div');count.id = 'transactionFilterCount';count.hidden = true;
    list.insertAdjacentElement('beforebegin',panel);
    list.insertAdjacentElement('beforebegin',count);
    const selectors = ['tfSearch','tfType','tfStatus','tfPeriod','tfProof'];
    const norm = value => String(value||'').toLocaleLowerCase('nl-BE').trim();
    function dateMatches(date,period) {
      if (period === 'all') return true;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
      const now = new Date(), y = now.getFullYear(), m = now.getMonth()+1;
      const [dy,dm] = date.split('-').map(Number);
      if (period==='year') return dy===y;
      if (period==='month') return dy===y&&dm===m;
      if (period==='quarter') return dy===y&&Math.floor((dm-1)/3)===Math.floor((m-1)/3);
      return true;
    }
    function apply() {
      const q=norm($('tfSearch').value),type=$('tfType').value,status=$('tfStatus').value,
        period=$('tfPeriod').value,proof=$('tfProof').value;
      const active=Boolean(q||type!=='all'||status!=='all'||period!=='all'||proof!=='all');
      list.classList.toggle('filter-active',active);
      const more=$('transactionsShowMore'),compactCount=$('transactionsCompactCount');
      if (more) more.style.display=active?'none':'';
      if (compactCount) compactCount.style.display=active?'none':'';
      let matched=0;
      const items=[...list.querySelectorAll(':scope > .item')];
      for (const el of items) {
        const text=norm(el.textContent),isIncome=Boolean(el.querySelector('.amount.income')),
          isExpense=Boolean(el.querySelector('.amount.expense'));
        const matchType=type==='all'||(type==='income'&&isIncome)||(type==='expense'&&isExpense);
        const pay=el.querySelector('.paystatus');
        const matchStatus=status==='all'||(isIncome&&pay&&(
          status==='paid'&&pay.classList.contains('paid')||
          status==='open'&&(pay.classList.contains('openpay')||pay.classList.contains('open'))||
          status==='overdue'&&pay.classList.contains('overdue')||
          status==='cancelled'&&pay.classList.contains('cancelled')));
        const date=(el.textContent.match(/\b\d{4}-\d{2}-\d{2}\b/)||[])[0]||'';
        const hasProof=Boolean(el.querySelector('.cloudProofView,.viewEntryProof,.proofok'));
        const matchProof=proof==='all'||(proof==='yes'&&hasProof)||(proof==='no'&&isExpense&&!hasProof);
        const ok=(!q||text.includes(q))&&matchType&&matchStatus&&dateMatches(date,period)&&matchProof;
        el.classList.toggle('filter-hidden',active&&!ok);
        if(ok)matched++;
      }
      count.hidden=!active;
      if(active)count.textContent=matched+' van '+items.length+' transacties gevonden';
    }
    for(const id of selectors){$(id).addEventListener('input',apply);$(id).addEventListener('change',apply)}
    $('tfClear').addEventListener('click',()=>{ $('tfSearch').value='';for(const id of selectors.slice(1))$(id).value='all';apply() });
    // Reapply filters when the existing app replaces list items after cloud sync.
    new MutationObserver(apply).observe(list,{childList:true});
    apply();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
