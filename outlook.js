// Outlook / Microsoft 365 calendar: imports events (and optionally exports new local events). Uses MSAL in the browser.
(()=>{
const CID=window.MS_CLIENT_ID,ok=!!CID&&!/^YOUR/.test(CID),G='https://graph.microsoft.com/v1.0',SC=['Calendars.ReadWrite','User.Read'];
S.ms=Object.assign({connected:false,export:false,last:'',err:''},S.ms||{});
let pca=null,busy=false;const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
const sh=s=>{let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
async function init(){if(pca)return pca;if(!window.msal)throw new Error('Microsoft sign-in script not loaded');
  pca=new msal.PublicClientApplication({auth:{clientId:CID,authority:'https://login.microsoftonline.com/common',redirectUri:location.origin+'/'},cache:{cacheLocation:'localStorage'}});await pca.initialize();return pca}
async function token(inter){const p=await init(),acc=p.getAllAccounts()[0];
  if(acc){try{return(await p.acquireTokenSilent({scopes:SC,account:acc})).accessToken}catch(e){if(!inter)throw e}}
  if(!inter)throw new Error('Tap Connect Outlook');const r=await p.loginPopup({scopes:SC});p.setActiveAccount(r.account);return r.accessToken}
async function gj(t,u,o={}){const r=await fetch(u.startsWith('http')?u:G+u,Object.assign({},o,{headers:{Authorization:'Bearer '+t,'Content-Type':'application/json',Prefer:'outlook.timezone="'+tz+'"'}}));
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||r.status);return j}
async function sync(inter){
  if(busy||!ok)return;busy=true;const M=S.ms;M.err='';if(V=='prefs')render();
  try{
    const t=await token(inter),a=new Date(addD(TD(),-7)+'T00:00').toISOString(),b=new Date(addD(TD(),90)+'T00:00').toISOString(),out=[];
    let u=`/me/calendarView?startDateTime=${encodeURIComponent(a)}&endDateTime=${encodeURIComponent(b)}&$top=100&$select=id,subject,start,isAllDay,location,bodyPreview,isCancelled`;
    do{const j=await gj(t,u);out.push(...(j.value||[]));u=j['@odata.nextLink']}while(u&&out.length<600);
    const seen=new Set();
    for(const e of out){if(e.isCancelled)continue;const s=e.start.dateTime,gid='ol:'+e.id;seen.add(gid);
      const f={title:e.subject||'(no title)',date:s.slice(0,10),time:e.isAllDay?'':s.slice(11,16),loc:(e.location&&e.location.displayName)||'',body:e.bodyPreview||''},i=S.items.find(x=>x.gid==gid);
      if(i)Object.assign(i,f);else mk('event',Object.assign({id:'o_'+sh(e.id)},f,{gid,src:'outlook'}))}
    if(!u){const lo=addD(TD(),-6),hi=addD(TD(),89);S.items=S.items.filter(i=>!(i.gid&&i.gid.startsWith('ol:')&&i.date>=lo&&i.date<=hi&&!seen.has(i.gid)))}
    if(M.export)for(const i of S.items.filter(x=>x.type=='event'&&x.date&&!x.gid)){
      const body={subject:i.title,body:{contentType:'text',content:i.body||''},location:{displayName:i.loc||''}};
      if(i.time){const s=new Date(i.date+'T'+i.time);body.start={dateTime:i.date+'T'+i.time+':00',timeZone:tz};const e=new Date(+s+(i.dur||60)*6e4);body.end={dateTime:iso(e)+'T'+pad(e.getHours())+':'+pad(e.getMinutes())+':00',timeZone:tz}}
      else{body.isAllDay=true;body.start={dateTime:i.date+'T00:00:00',timeZone:tz};body.end={dateTime:addD(i.date,1)+'T00:00:00',timeZone:tz}}
      const r=await gj(t,'/me/events',{method:'POST',body:JSON.stringify(body)});i.gid='ol:'+r.id}
    M.connected=true;M.last=new Date().toLocaleString();
  }catch(e){M.err=e.message}
  busy=false;save();render()}
A.oconnect=()=>sync(true);A.osync=()=>sync(false);
A.odisc=async()=>{try{const p=await init(),acc=p.getAllAccounts()[0];if(acc)await p.logoutPopup({account:acc,postLogoutRedirectUri:location.origin+'/'})}catch(e){}Object.assign(S.ms,{connected:false,err:'',last:''});save();render()};
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.oexp!=null){S.ms.export=e.target.checked;save()}});
const P=V_.prefs;V_.prefs=()=>{const M=S.ms;return P().replace('<div class="card"><h2>Integrations',`<div class="card"><h2>Outlook / Microsoft 365</h2>${!ok?'<div class="m">Add your Microsoft client ID in integrations-config.js to turn this on.</div>':`<div class="m">${M.connected?'Connected':'Not connected'}${M.last?' · last sync '+esc(M.last):''}</div>${M.err?`<div class="m warn">${esc(M.err)}</div>`:''}<div class="m">Events from the last week to 90 days ahead are imported. Changes made in Outlook replace local copies.</div><label style="color:var(--ink)"><input type="checkbox" data-oexp style="width:auto;margin-right:6px" ${M.export?'checked':''}>Also send new Varonika events to Outlook</label><button class="chip" data-a="${M.connected?'osync':'oconnect'}">${M.connected?'Sync now':'Connect Outlook'}</button>${M.connected?'<button class="chip" data-a="odisc">Disconnect</button>':''}`}</div><div class="card"><h2>Integrations`)};
if(ok){setTimeout(()=>{if(S.ms.connected)sync(false)},3500);setInterval(()=>{if(S.ms.connected&&!document.hidden)sync(false)},3e5)}
})();
