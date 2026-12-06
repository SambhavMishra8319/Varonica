// Google integration: Calendar (two-way), Tasks (two-way), Drive (recent files imported as links).
// Runs in the browser with Google Identity Services. Access tokens live in memory only (about 1 hour).
(()=>{
const CID=window.GOOGLE_CLIENT_ID,on_=CID&&!/^YOUR/.test(CID);
S.google=Object.assign({cal:true,tasks:true,drive:false,connected:false,last:'',err:'',del:[]},S.google||{});
const SC={cal:'https://www.googleapis.com/auth/calendar.events',tasks:'https://www.googleapis.com/auth/tasks',drive:'https://www.googleapis.com/auth/drive.metadata.readonly'};
const CAL='https://www.googleapis.com/calendar/v3/calendars/primary/events',TK='https://tasks.googleapis.com/tasks/v1/lists/@default/tasks';
let tok=null,exp=0,tokSc='',busy=false;
const hash=i=>[i.title,i.date,i.time,i.loc,i.body,i.done?1:0].join('|');
const scope=()=>Object.keys(SC).filter(k=>S.google[k]).map(k=>SC[k]).join(' ');
function ensure(inter){return new Promise((res,rej)=>{const sc=scope();if(!sc)return rej(new Error('Choose at least one Google feature'));
  if(tok&&Date.now()<exp&&tokSc==sc)return res();
  if(!window.google||!google.accounts)return rej(new Error('Google sign-in script not loaded'));
  google.accounts.oauth2.initTokenClient({client_id:CID,scope:sc,
    callback:r=>{if(r.error)return rej(new Error(r.error_description||r.error));tok=r.access_token;tokSc=sc;exp=Date.now()+(r.expires_in-60)*1000;S.google.connected=true;res()},
    error_callback:e=>rej(new Error(e.type=='popup_failed_to_open'?'Allow popups, then tap Sync now':(e.type||'cancelled')))
  }).requestAccessToken({prompt:inter?'consent':''})})}
const api=async(u,o={})=>{const r=await fetch(u,Object.assign({},o,{headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'}}));
  if(r.status==204)return{};const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||r.status);return j};
function up(gid,type,f,upd){let i=S.items.find(x=>x.gid==gid);
  if(!i){i=mk(type,Object.assign({id:'g_'+gid.replace(':','_')},f,{gid,src:'google'}));i.gu=upd;i.gh=hash(i)}
  else if(i.gu!==upd){Object.assign(i,f);i.gu=upd;i.gh=hash(i)}}
const ev=i=>{const b={summary:i.title,location:i.loc||'',description:i.body||''};
  if(i.time){const s=new Date(i.date+'T'+i.time);b.start={dateTime:s.toISOString()};b.end={dateTime:new Date(+s+(i.dur||60)*6e4).toISOString()}}
  else{b.start={date:i.date};b.end={date:i.edate&&i.edate>i.date?i.edate:addD(i.date,1)}}return b};
const tb=i=>{const b={title:i.title,notes:i.body||'',status:i.done?'completed':'needsAction',due:i.date?i.date+'T00:00:00.000Z':null};if(!i.done)b.completed=null;return b};
async function dels(){const G=S.google,left=[];
  for(const g of G.del){const k=g.split(':')[0],id=g.slice(g.indexOf(':')+1);if(!G[k=='cal'?'cal':'tasks']){left.push(g);continue}
    try{await api((k=='cal'?CAL:TK)+'/'+id,{method:'DELETE'})}catch(e){if(!/not found|deleted|404|410/i.test(e.message))left.push(g)}}
  G.del=left}
async function cal(){
  const tmin=new Date(addD(TD(),-7)+'T00:00'),tmax=new Date(addD(TD(),90)+'T00:00'),out=[];let pt='';
  do{const j=await api(CAL+'?singleEvents=true&orderBy=startTime&maxResults=250&timeMin='+encodeURIComponent(tmin.toISOString())+'&timeMax='+encodeURIComponent(tmax.toISOString())+(pt?'&pageToken='+pt:''));out.push(...(j.items||[]));pt=j.nextPageToken}while(pt&&out.length<750);
  const seen=new Set();
  for(const e of out){if(e.status=='cancelled')continue;const s=e.start||{};let date,time='',dur,edate;
    if(s.dateTime){const d=new Date(s.dateTime);date=iso(d);time=pad(d.getHours())+':'+pad(d.getMinutes());dur=e.end&&e.end.dateTime?Math.round((new Date(e.end.dateTime)-d)/6e4):60}else{date=s.date;edate=e.end&&e.end.date}
    if(!date)continue;const gid='cal:'+e.id;seen.add(gid);
    up(gid,'event',{title:e.summary||'(no title)',date,time,loc:e.location||'',body:e.description||'',dur,edate},e.updated)}
  if(!pt){const a=addD(TD(),-6),b=addD(TD(),89);S.items=S.items.filter(i=>!(i.gid&&i.gid.startsWith('cal:')&&i.date>=a&&i.date<=b&&!seen.has(i.gid)))}
  for(const i of S.items.filter(x=>x.type=='event'&&x.date&&(!x.gid||x.gid.startsWith('cal:')))){
    if(!i.gid){const r=await api(CAL,{method:'POST',body:JSON.stringify(ev(i))});i.gid='cal:'+r.id;i.gu=r.updated;i.gh=hash(i)}
    else if(hash(i)!==i.gh){const r=await api(CAL+'/'+i.gid.slice(4),{method:'PATCH',body:JSON.stringify(ev(i))});i.gu=r.updated;i.gh=hash(i)}}}
async function tsk(){
  const out=[];let pt='';
  do{const j=await api(TK+'?showCompleted=true&showHidden=true&maxResults=100'+(pt?'&pageToken='+pt:''));out.push(...(j.items||[]));pt=j.nextPageToken}while(pt&&out.length<1000);
  const seen=new Set();
  for(const t of out){const gid='task:'+t.id;seen.add(gid);up(gid,'task',{title:t.title||'(untitled)',body:t.notes||'',date:t.due?t.due.slice(0,10):'',done:t.status=='completed'},t.updated)}
  if(!pt)S.items=S.items.filter(i=>!(i.gid&&i.gid.startsWith('task:')&&!seen.has(i.gid)));
  for(const i of S.items.filter(x=>x.type=='task'&&(!x.gid||x.gid.startsWith('task:')))){
    if(!i.gid){const r=await api(TK,{method:'POST',body:JSON.stringify(tb(i))});i.gid='task:'+r.id;i.gu=r.updated;i.gh=hash(i)}
    else if(hash(i)!==i.gh){const r=await api(TK+'/'+i.gid.slice(5),{method:'PATCH',body:JSON.stringify(tb(i))});i.gu=r.updated;i.gh=hash(i)}}}
async function drv(){
  const j=await api('https://www.googleapis.com/drive/v3/files?pageSize=25&orderBy=modifiedTime%20desc&q=trashed%3Dfalse&fields=files(id,name,webViewLink,mimeType,modifiedTime)');
  for(const f of j.files||[])up('drive:'+f.id,'lib',{title:f.name,url:f.webViewLink||'',folder:'Google Drive',body:f.mimeType},f.modifiedTime)}
async function sync(inter){
  const G=S.google;if(busy||!on_)return;busy=true;G.err='';if(V=='prefs')render();
  try{await ensure(inter);await dels();if(G.cal)await cal();if(G.tasks)await tsk();if(G.drive)await drv();G.last=new Date().toLocaleString()}
  catch(e){G.err=e.message}
  busy=false;save();render()}
A.gconnect=()=>sync(true);A.gsync=()=>sync(false);
A.gdisc=()=>{try{tok&&google.accounts.oauth2.revoke(tok)}catch(e){}tok=null;Object.assign(S.google,{connected:false,err:'',last:''});save();render()};
const od=A.del;A.del=(d,e)=>{const i=get(d.id),g=i&&i.gid;od(d,e);if(g&&!get(d.id)&&/^(cal|task):/.test(g)){S.google.del.push(g);save()}};
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.g;if(!k)return;S.google[k]=e.target.checked;save();render()});
const P=V_.prefs;V_.prefs=()=>{const G=S.google;return P().replace('Google Calendar, Outlook, device calendar, AI assistant: not built yet','Outlook, Apple/device calendar, Google Photos: not built yet').replace('<div class="card"><h2>Integrations',
 `<div class="card"><h2>Google</h2>${!on_?'<div class="m">Add your Google client ID in integrations-config.js to turn this on.</div>':`<div class="m">${G.connected?'Connected':'Not connected'}${G.last?' · last sync '+esc(G.last):''}${busy?' · syncing…':''}</div>${G.err?`<div class="m warn">${esc(G.err)}</div>`:''}
 ${[['cal','Calendar (two-way)'],['tasks','Tasks, default list (two-way)'],['drive','Recent Drive files as Library links']].map(([k,n])=>`<label style="color:var(--ink)"><input type="checkbox" data-g="${k}" style="width:auto;margin-right:6px" ${G[k]?'checked':''}>${n}</label>`).join('')}
 <button class="chip" data-a="${G.connected?'gsync':'gconnect'}">${G.connected?'Sync now':'Connect Google'}</button>${G.connected?'<button class="chip" data-a="gconnect">Re-authorize</button><button class="chip" data-a="gdisc">Disconnect</button>':''}`}</div><div class="card"><h2>Integrations`)};
if(on_){setInterval(()=>{if(S.google.connected&&tok&&Date.now()<exp&&!document.hidden)sync(false)},3e5);
  setTimeout(()=>{if(S.google.connected)sync(false)},2500)}
})();
