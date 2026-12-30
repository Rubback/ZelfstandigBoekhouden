/* Boekjaarkeuze: uitsluitend 2026 t/m 2030. Verwijdert geen administratie. */
(()=>{'use strict';
const YEARS=[2026,2027,2028,2029,2030];
let updating=false;
function update(){if(updating)return;updating=true;try{
 const select=document.getElementById('dashboardYear');if(!select)return;
 const previous=Number(select.value),wanted=YEARS.includes(previous)?previous:2026;
 const current=Array.from(select.options).map(o=>Number(o.value));
 if(current.length===YEARS.length&&current.every((v,i)=>v===YEARS[i])&&Number(select.value)===wanted)return;
 select.replaceChildren(...YEARS.map(y=>{const o=document.createElement('option');o.value=String(y);o.textContent=String(y);return o}));
 select.value=String(wanted);select.dispatchEvent(new Event('change',{bubbles:true}));
 }finally{updating=false}}
function init(){update();const target=document.getElementById('dashboardYear');if(target){new MutationObserver(update).observe(target,{childList:true});}window.addEventListener('pageshow',update)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
