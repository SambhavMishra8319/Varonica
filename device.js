// Phone and laptop features: install (PWA), share target, shortcuts, notifications, app badge, ICS import,
// contacts picker, clipboard capture, place reminders, local backup folder.
(()=>{
const D=S.dev=Object.assign({geo:false,badge:true,folder:'',lastBackup:''},S.dev||{});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
window.notify=m=>{if(typeof Notification=='undefined'||Notification.permission!='granted')return;
  if(navigator.serviceWorker)navigator.serviceWorker.ready.then(r=>r.showNotification('Varonika',{body:m,icon:'icon-192.png',badge:'icon-192.png'})).catch(()=>{try{new Notification(m)}catch(e){}});else try{new Notification(m)}catch(e){}};
let dp=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e});
// ----- share target and shortcuts -----
const q=new URLSearchParams(location.search);
setTimeout(()=>{const t=[q.get('title'),q.get('text'),q.get('url')].filter(Boolean).join('\n');
  if(t){capSheet(/https?:\/\//.test(t)?'lib':'note');const c=$('#cin');if(c){c.value=t;c.dispatchEvent(new Event('input'))}}
  else if(q.get('capture'))capSheet();else if(q.get('talk')){location.hash='ai';try{A.mic()}catch(e){}}
  if(q.toString())history.replaceState(null,'',location.pathname+location.hash)},700);
// ----- app icon badge -----
function badge(){if(!D.badge||!navigator.setAppBadge)return;const n=tasks().filter(i=>!i.done&&i.date&&i.date<=TD()).length;n?navigator.setAppBadge(n).catch(()=>{}):navigator.clearAppBadge&&navigator.clearAppBadge().catch(()=>{})}
setInterval(badge,6e4);setTimeout(badge,1500);
// ----- ICS import -----
function impIcs(txt){let n=0;txt.replace(/\r?\n[ \t]/g,'').split('BEGIN:VEVENT').slice(1).forEach(b=>{
  const g=k=>{const m=b.match(new RegExp('^'+k+'[^:\\n]*:(.*)$','mi'));return m?m[1].trim().replace(/\\n/gi,'\n').replace(/\\([,;\\])/g,'$1'):''};
  const ds=b.match(/^DTSTART[^:\n]*:(\d{8})(?:T(\d{4}))?(Z)?/mi);if(!ds)return;
  let date=ds[1].replace(/(\d{4})(\d\d)(\d\d)/,'$1-$2-$3'),time=ds[2]?ds[2].replace(/(\d\d)(\d\d)/,'$1:$2'):'';
  if(ds[3]&&ds[2]){const d=new Date(Date.UTC(+ds[1].slice(0,4),+ds[1].slice(4,6)-1,+ds[1].slice(6,8),+ds[2].slice(0,2),+ds[2].slice(2,4)));date=iso(d);time=pad(d.getHours())+':'+pad(d.getMinutes())}
  const uid=g('UID')||g('SUMMARY')+date,gid='ics:'+uid,rr=(g('RRULE').match(/FREQ=(\w+)/)||[])[1],rec=rr&&['DAILY','WEEKLY','MONTHLY','YEARLY'].includes(rr)?rr.toLowerCase():'',
  f={title:g('SUMMARY')||'(no title)',date,time,loc:g('LOCATION'),body:g('DESCRIPTION'),rec},i=S.items.find(x=>x.gid==gid);
  if(i)Object.assign(i,f);else mk('event',Object.assign({id:'i_'+uid.replace(/\W/g,'').slice(0,40)},f,{gid,src:'ics'}));n++});save();return n}
document.addEventListener('change',e=>{const t=e.target;
  if(t.id=='icsf'&&t.files[0])t.files[0].text().then(x=>{toast(impIcs(x)+' events imported');render()});
  if(t.dataset&&t.dataset.badge!=null){D.badge=t.checked;save();badge()}});
// ----- contacts and clipboard -----
A.dcontacts=async()=>{if(!navigator.contacts||!window.ContactsManager)return toast('The contact picker works in Chrome on Android');
  try{const c=await navigator.contacts.select(['name','tel','email'],{multiple:true});c.forEach(x=>mk('lib',{title:(x.name||[])[0]||'Contact',folder:'Contacts',body:[...(x.tel||[]),...(x.email||[])].join('\n')}));toast(c.length+' saved to Library');render()}catch(e){}};
A.dclip=async()=>{try{const t=(await navigator.clipboard.readText()).trim();if(!t)return toast('Clipboard is empty');capSheet(/^https?:\/\//.test(t)?'lib':'note');const c=$('#cin');c.value=t;c.dispatchEvent(new Event('input'))}catch(e){toast('Clipboard access was blocked')}};
// ----- place reminders (while the app is open) -----
const dist=(a,b)=>{const r=x=>x*Math.PI/180,dl=r(b.lat-a.lat),dn=r(b.lng-a.lng),h=Math.sin(dl/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dn/2)**2;return 12742e3*Math.asin(Math.sqrt(h))};
let wid=null;
function geoWatch(){if(wid!=null){navigator.geolocation.clearWatch(wid);wid=null}if(!D.geo||!navigator.geolocation)return;
  wid=navigator.geolocation.watchPosition(p=>{const me={lat:p.coords.latitude,lng:p.coords.longitude};tasks().filter(i=>i.geo&&!i.done).forEach(i=>{if(dist(me,i.geo)<250&&Date.now()-(i.geoAt||0)>216e5){i.geoAt=Date.now();save();const m='You’re near the place for: '+i.title;toast(m);notify(m)}})},()=>{},{maximumAge:6e4})}
A.here=d=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{get(d.id).geo={lat:p.coords.latitude,lng:p.coords.longitude};D.geo=true;save();geoWatch();toast('Saved. You’ll be reminded within 250 m while the app is open.')},()=>toast('Location permission was blocked')):toast('Location isn’t available');
A.dgeo=()=>{D.geo=!D.geo;save();geoWatch();render()};
const E0=edit;edit=function(id){E0(id);const i=get(id),sh=document.querySelector('.sheet');if(i&&i.type=='task'&&sh)sh.insertAdjacentHTML('beforeend',`<div style="margin-top:10px"><button class="chip" data-a="here" data-id="${id}">📍 ${i.geo?'Update place to here':'Remind me at this place'}</button></div>`)};
geoWatch();
// ----- backup folder (Chrome/Edge on a laptop) -----
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('varo',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>res(r.result);r.onerror=rej});
const kv=async(m,k,v)=>{const d=await idb();return new Promise((res,rej)=>{const s=d.transaction('k',m=='get'?'readonly':'readwrite').objectStore('k'),r=m=='get'?s.get(k):s.put(v,k);r.onsuccess=()=>res(r.result);r.onerror=rej})};
async function backup(force){try{const h=await kv('get','dir');if(!h)return;
  if((await h.queryPermission({mode:'readwrite'}))!='granted'){if(!force||(await h.requestPermission({mode:'readwrite'}))!='granted')return}
  const f=await h.getFileHandle('varonika-backup-'+TD()+'.json',{create:true}),w=await f.createWritable();await w.write(JSON.stringify(S));await w.close();D.lastBackup=new Date().toLocaleString();save();if(force){toast('Backup saved to '+h.name);render()}}catch(e){if(force)toast('Backup failed')}}
A.dfolder=async()=>{if(!window.showDirectoryPicker)return toast('Backup folders work in Chrome or Edge on a laptop');try{const h=await kv('put','dir',await showDirectoryPicker({mode:'readwrite'}).then(x=>(D.folder=x.name,x)));await backup(true);render()}catch(e){}};
A.dbackup=()=>backup(true);
setTimeout(()=>D.folder&&backup(false),5000);setInterval(()=>D.folder&&backup(false),18e5);
// ----- settings card -----
A.dinstall=()=>dp?dp.prompt():toast('Use your browser menu: Install app, or Share > Add to Home Screen on iPhone');
A.dnotif=()=>typeof Notification=='undefined'?toast('Notifications aren’t supported here'):Notification.requestPermission().then(p=>{toast('Notifications: '+p);render()});
A.dics=()=>$('#icsf').click();
const P=V_.prefs;V_.prefs=()=>P().replace('<div class="card"><h2>Integrations',`<div class="card"><h2>Phone & laptop</h2><div class="m">Install Varonika like an app, then share links or text to it from other apps.</div>
<button class="chip" data-a="dinstall">Install app</button><button class="chip" data-a="dnotif">Notifications: ${typeof Notification=='undefined'?'n/a':Notification.permission}</button><button class="chip" data-a="dics">Import calendar file (.ics)</button><input type="file" id="icsf" accept=".ics,text/calendar" hidden>
<button class="chip" data-a="dcontacts">Pick contacts</button><button class="chip" data-a="dclip">Capture clipboard</button><button class="chip" data-a="dgeo">Place reminders: ${D.geo?'on':'off'}</button>
<button class="chip" data-a="dfolder">${D.folder?'Backup folder: '+esc(D.folder):'Choose backup folder'}</button>${D.folder?'<button class="chip" data-a="dbackup">Back up now</button>':''}
<label style="color:var(--ink);margin-top:6px"><input type="checkbox" data-badge style="width:auto;margin-right:6px" ${D.badge?'checked':''}>Show due-task count on the app icon</label>
${D.lastBackup?'<div class="m">Last backup: '+esc(D.lastBackup)+'</div>':''}</div><div class="card"><h2>Integrations`);
})();
