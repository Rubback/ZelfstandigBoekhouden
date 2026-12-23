/* Auto-refresh existing credit-note lists after login, focus and visibility. No writes. */
(()=>{'use strict';
const ids=['cnRefresh','cnManageRefresh'];let lastUser=null,lastRefresh=0,timer=null;
function user(){for(const storage of [sessionStorage,localStorage])for(const key of ['zelfstandigboekhouden-cloud-session-v1','sb-vrjoqlwlvmtpytjprgxg-auth-token']){try{const x=JSON.parse(storage.getItem(key)||'null');const s=x?.currentSession||x?.session||x;if(s?.access_token&&s?.user?.id)return s.user.id}catch{}}return null}
function refresh(force=false){if(document.hidden)return;const id=user();if(!id){lastUser=null;return}if(!force&&id===lastUser&&Date.now()-lastRefresh<15000)return;const buttons=ids.map(x=>document.getElementById(x)).filter(Boolean);if(!buttons.length)return;lastUser=id;lastRefresh=Date.now();buttons.forEach(b=>b.click())}
function schedule(force=false){clearTimeout(timer);timer=setTimeout(()=>refresh(force),450)}
function init(){window.addEventListener('focus',()=>schedule());window.addEventListener('pageshow',()=>schedule());document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});setInterval(()=>{const id=user();if(id!==lastUser)schedule(true);else schedule()},60000);setTimeout(()=>schedule(true),1800)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
