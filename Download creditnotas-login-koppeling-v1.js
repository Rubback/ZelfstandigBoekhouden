/* Creditnota synchronisatie via login event; geen polling of opslagwijzigingen. */
(()=>{'use strict';let busy=false,last=0;
function sync(){if(busy||Date.now()-last<1000)return;const a=document.getElementById('cnRefresh'),b=document.getElementById('cnManageRefresh');if(!a&&!b)return;busy=true;last=Date.now();a?.click();b?.click();setTimeout(()=>busy=false,1200)}
window.addEventListener('zb:cloud-auth-ready',sync);
window.addEventListener('focus',sync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(sync,500));else setTimeout(sync,500);
})();
