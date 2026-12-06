// Extras: app lock, private (encrypted) journal, assistant memory, study cards, travel, image scanning.
(()=>{
Object.assign(TYPES,{card:'Flashcard',exam:'Exam',trip:'Trip'});
const enc=new TextEncoder(),dec=new TextDecoder(),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),unb=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const kdf=async(pw,salt,hash)=>{const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits','deriveKey']),p={name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'};
  return hash?b64(await crypto.subtle.deriveBits(p,k,256)):crypto.subtle.deriveKey(p,k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])};
const seal=async(k,t)=>{const iv=crypto.getRandomValues(new Uint8Array(12));return b64(iv)+'.'+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode(t)))};
const unseal=async(k,s)=>{const[a,b]=s.split('.');return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb(a)},k,unb(b)))};
const hdr=t=>`<div class="top"><h2>${t}</h2><button class="btn g" data-a="shut">Done</button></div>`,rm=id=>`<div class="top"><span></span><button class="btn d" data-a="del" data-id="${id}">Delete</button></div>`;
const days=d=>Math.round((new Date(d+'T00:00')-new Date(TD()+'T00:00'))/864e5);
// ---------- app lock ----------
let fails=0,until=0,hid=0;
function lockScreen(){if(!S.lock||$('#lk'))return;document.body.insertAdjacentHTML('beforeend','<div id="lk" style="position:fixed;inset:0;z-index:50;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:20px"><div class="card big" style="max-width:320px;width:100%;text-align:center"><h1 style="font-size:22px">Varonika is locked</h1><input id="pin" type="password" inputmode="numeric" autocomplete="off" placeholder="PIN" aria-label="PIN"><button class="btn" data-a="unlock">Unlock</button><div id="pe" class="m warn" aria-live="polite"></div></div></div>');setTimeout(()=>$('#pin')&&$('#pin').focus(),50)}
A.unlock=async()=>{if(Date.now()<until){$('#pe').textContent='Too many tries. Wait 30 seconds.';return}const p=$('#pin').value;if(!p)return;
  if(await kdf(p,unb(S.lock.salt),1)==S.lock.hash){fails=0;$('#lk').remove()}else{if(++fails>=5){until=Date.now()+3e4;fails=0}$('#pe').textContent='Wrong PIN';$('#pin').value=''}};
A.setpin=async()=>{const p=$('#np').value;if(!/^\d{4,12}$/.test(p))return toast('Use 4 to 12 digits');const s=crypto.getRandomValues(new Uint8Array(16));S.lock={salt:b64(s),hash:await kdf(p,s,1)};save();toast('PIN set');render()};
A.rmlock=()=>{if(confirm('Remove the PIN lock?')){delete S.lock;save();render()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)hid=Date.now();else if(S.lock&&hid&&Date.now()-hid>6e4)lockScreen()});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='pin')A.unlock()});lockScreen();
// ---------- private journal ----------
let jk=null,jkAt=0,pjId=null;
async function jkey(pass){if(S.jv){const k=await kdf(pass,unb(S.jv.salt));try{if(await unseal(k,S.jv.check)!='ok')return null}catch(e){return null}return k}
  const s=crypto.getRandomValues(new Uint8Array(16)),k=await kdf(pass,s);S.jv={salt:b64(s),check:await seal(k,'ok')};save();return k}
function gate(id){pjId=id;if(jk&&Date.now()-jkAt<6e5)return pjEdit();
  openSheet(hdr('Private journal')+`<div class="m">${S.jv?'Enter your journal passphrase.':'Create a passphrase. Entries are encrypted on this device with it. If you forget it, they cannot be recovered.'}</div><input id="jp" type="password" autocomplete="off" placeholder="Passphrase (6+ characters)"><button class="btn" data-a="pjgo">Continue</button><div id="je" class="m warn"></div>`,null)}
A.pj=()=>gate(null);
A.pjgo=async()=>{const p=$('#jp').value;if(p.length<6){$('#je').textContent='Use at least 6 characters.';return}const k=await jkey(p);if(!k){$('#je').textContent='Wrong passphrase.';return}jk=k;jkAt=Date.now();pjEdit()};
async function pjEdit(){let o={b:'',h:''};const i=pjId&&get(pjId);if(i&&i.enc){try{o=JSON.parse(await unseal(jk,i.enc))}catch(e){return toast('Couldn’t decrypt this entry')}}
  openSheet(hdr('Private entry')+`<textarea id="pjb" style="min-height:220px" placeholder="Write freely…">${esc(o.b)}</textarea><label>Highlight of the day</label><input id="pjh" value="${esc(o.h)}"><button class="btn" data-a="pjsave">Save encrypted</button>`,null)}
A.pjsave=async()=>{const i=(pjId&&get(pjId))||mk('journal',{date:TD()});i.enc=await seal(jk,JSON.stringify({b:$('#pjb').value,h:$('#pjh').value}));Object.assign(i,{body:'',grat:'',hl:'Private entry',priv:true});jkAt=Date.now();save();toast('Saved, encrypted');shut()};
const J0=V_.journal;V_.journal=()=>J0().replace('<button class="btn" data-a="today_j">Write today</button>','<button class="btn" data-a="today_j">Write today</button><button class="chip" data-a="pj">🔒 Private entry</button>');
// ---------- assistant memory ----------
S.mem=S.mem||[];const R1=VA.route;
VA.route=async q=>{q=(q||'').trim();const c=q.replace(/^(hey |ok |okay )?(varonika|jarvis)[ ,.]*/i,''),l=c.toLowerCase().replace(/[.!?]+$/,''),u=()=>VA.chat.push({r:'u',h:esc(q)});let m;
  if(m=c.match(/^(?:remember|note|keep in mind)\s+that\s+(.+)/i)){u();VA.ask('Remember: '+m[1],()=>{S.mem.push({t:m[1],at:Date.now()});save();VA.say('I’ll remember that.')});return}
  if(/what (do|did) you (remember|know)|what do you know about me/.test(l)){u();VA.say(S.mem.length?'<b>I remember:</b><ul>'+S.mem.map(x=>'<li>'+esc(x.t)+'</li>').join('')+'</ul>':'I don’t have any saved memories yet. Say “remember that …”.');return}
  if(/^forget (everything|all)/.test(l)){u();VA.ask('Forget all saved memories',()=>{S.mem=[];save();VA.say('Done. Memories cleared.')});return}
  return R1(q)};
A.memdel=d=>{S.mem.splice(+d.k,1);save();render()};
// ---------- study ----------
let ses=null;const due=()=>S.items.filter(i=>i.type=='card'&&(!i.due||i.due<=TD()));
V_.study=()=>{
  if(ses){const c=get(ses.q[ses.i]);if(!c){ses=null;return V_.study()}
    return hd('Review',`${ses.i+1} of ${ses.q.length}`)+`<div class="card big" style="text-align:center;min-height:180px"><div class="m">${esc(c.folder||'')}</div><h2 style="font-size:22px">${esc(c.title)}</h2>${ses.show?`<hr style="border:0;border-top:1px solid var(--line)"><div style="white-space:pre-wrap">${esc(c.body)}</div>`:''}</div>`
      +(ses.show?[['0','Again'],['1','Hard'],['2','Good'],['3','Easy']].map(([k,n])=>`<button class="chip" data-a="rate" data-r="${k}">${n}</button>`).join(''):'<button class="btn" data-a="reveal">Show answer</button>')+' <button class="chip" data-a="endrev">End</button>'}
  const C=S.items.filter(i=>i.type=='card'),decks=[...new Set(C.map(c=>c.folder||'General'))],X=S.items.filter(i=>i.type=='exam').sort((a,b)=>a.date.localeCompare(b.date));
  return hd('Study',`${due().length} cards due`,'<button class="btn" data-a="newcard">New card</button>')
  +`<div class="card">${decks.map(d=>{const n=C.filter(c=>(c.folder||'General')==d);return `<div class="row"><div class="grow"><div class="t">${esc(d)}</div><div class="m">${n.length} cards · ${n.filter(c=>!c.due||c.due<=TD()).length} due</div></div><button class="chip" data-a="rev" data-d="${esc(d)}">Review</button></div>`}).join('')||'<div class="empty">Add cards to start. They come back on a spaced schedule.</div>'}${C.length?'<button class="btn" data-a="rev" data-d="">Review all due</button>':''}</div>`
  +`<div class="card"><div class="top"><h2>Exams</h2><button class="chip" data-a="newexam">Add exam</button></div>${X.map(x=>{const d=days(x.date);return `<div class="row"><div class="grow" data-a="edit" data-id="${x.id}"><div class="t">${esc(x.title)}</div><div class="m">${fd(x.date)}</div></div><b>${d<0?'past':d+' days'}</b></div>`}).join('')||'<div class="empty">No exams yet.</div>'}</div>`
  +(C.length?`<div class="card"><h2>All cards</h2>${C.slice(0,30).map(c=>`<div class="row"><div class="grow" data-a="edit" data-id="${c.id}"><div class="t">${esc(c.title)}</div></div></div>`).join('')}</div>`:'')};
A.rev=d=>{const q=due().filter(c=>!d.d||(c.folder||'General')==d.d).map(c=>c.id);if(!q.length)return toast('Nothing due right now');ses={q,i:0,show:false};render()};
A.reveal=()=>{ses.show=true;render()};A.endrev=()=>{ses=null;render()};
A.rate=d=>{const c=get(ses.q[ses.i]),r=+d.r;c.ease=c.ease||2.5;c.ivl=c.ivl||0;c.reps=c.reps||0;
  if(r==0){c.reps=0;c.ivl=0;c.ease=Math.max(1.3,c.ease-.2)}
  else{c.ivl=r==1?Math.max(1,Math.round(c.ivl*1.2)):c.reps==0?1:c.reps==1?3:Math.round(c.ivl*c.ease*(r==3?1.3:1));if(r==3)c.ease+=.15;if(r==1)c.ease=Math.max(1.3,c.ease-.15);c.reps++}
  c.due=addD(TD(),c.ivl);save();ses.i++;ses.show=false;if(ses.i>=ses.q.length){toast('Review complete');ses=null}render()};
A.newcard=()=>edit(mk('card',{folder:'General',title:'',body:''}).id);A.newexam=()=>edit(mk('exam',{title:'',date:addD(TD(),14)}).id);
// ---------- travel ----------
const ESS=['Passport / ID','Phone charger','Medicines','Wallet & cards','Toiletries','Clothes','Power bank','Tickets'];
V_.travel=()=>{const T=S.items.filter(i=>i.type=='trip').sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'));
  return hd('Travel',`${T.length} trips`,'<button class="btn" data-a="newtrip">New trip</button>')+`<div class="card">${T.map(t=>{const p=t.pack||[],n=t.date?days(t.date):null;return `<div class="row"><div class="grow" data-a="edit" data-id="${t.id}"><div class="t">${esc(t.title)}</div><div class="m">${esc(t.loc||'')} ${t.date?fd(t.date):''}${t.end?' → '+fd(t.end):''}${n!=null&&n>=0?' · in '+n+' days':''} · packed ${p.filter(x=>x.d).length}/${p.length}</div></div></div>`}).join('')||'<div class="empty">Plan your first trip.</div>'}</div>`};
A.newtrip=()=>edit(mk('trip',{title:'',date:'',end:'',loc:'',pack:[]}).id);
function tSheet(id){const t=get(id);t.pack=t.pack||[];
  openSheet(hdr('Trip')+fld('Trip name','title',t)+fld('Destination','loc',t)+fld('Start','date',t,'date')+fld('End','end',t,'date')+fld('Budget','budget',t,'number')+'<label>Packing list</label>'
  +t.pack.map((p,k)=>`<div class="row"><button class="ck ${p.d?'on':''}" data-a="ptog" data-id="${id}" data-k="${k}" aria-label="Packed"></button><div class="grow ${p.d?'dn':''}">${esc(p.t)}</div><button class="chip" data-a="prm" data-id="${id}" data-k="${k}" aria-label="Remove">×</button></div>`).join('')
  +'<input id="np2" placeholder="Add item, press Enter">'+ESS.filter(e=>!t.pack.some(p=>p.t==e)).map(e=>`<button class="chip" data-a="padd" data-id="${id}" data-t="${esc(e)}">+ ${esc(e)}</button>`).join('')
  +`<label>Itinerary and notes</label><textarea data-f="body" style="min-height:120px">${esc(t.body)}</textarea><div class="top"><button class="chip" data-a="tcal" data-id="${id}">Add to calendar</button><button class="btn d" data-a="del" data-id="${id}">Delete</button></div>`,id)}
A.ptog=d=>{const p=get(d.id).pack[+d.k];p.d=!p.d;save();tSheet(d.id)};A.prm=d=>{get(d.id).pack.splice(+d.k,1);save();tSheet(d.id)};
A.padd=d=>{get(d.id).pack.push({t:d.t,d:false});save();tSheet(d.id)};
A.tcal=d=>{const t=get(d.id);if(!t.date)return toast('Set a start date first');mk('event',{title:'Trip: '+t.title,date:t.date,loc:t.loc||'',links:[t.id]});toast('Added to your calendar')};
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='np2'&&e.target.value.trim()){const t=get(sheetFn);t.pack.push({t:e.target.value.trim(),d:false});save();tSheet(t.id)}});
// ---------- sheets for the new types ----------
const cSheet=id=>{const c=get(id);openSheet(hdr('Flashcard')+fld('Front (question)','title',c)+`<label>Back (answer)</label><textarea data-f="body">${esc(c.body)}</textarea>`+fld('Deck','folder',c)+rm(id),id)};
const xmSheet=id=>{const x=get(id);openSheet(hdr('Exam')+fld('Exam','title',x)+fld('Date','date',x,'date')+rm(id),id)};
const E2=edit;edit=function(id){const i=get(id);if(!i)return;if(i.enc)return gate(id);if(i.type=='card')return cSheet(id);if(i.type=='exam')return xmSheet(id);if(i.type=='trip')return tSheet(id);E2(id)};
const S2=shut;shut=function(){const i=typeof sheetFn=='string'&&get(sheetFn);if(i&&['card','exam','trip'].includes(i.type)&&!i.title){S.items=S.items.filter(x=>x!==i);save()}S2()};
// ---------- image scanning (Smart mode) ----------
let sm='';const fi=document.createElement('input');fi.type='file';fi.accept='image/*';fi.hidden=true;document.body.append(fi);
const shrink=f=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const s=Math.min(1,1280/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.8).split(',')[1])};im.onerror=rej;im.src=URL.createObjectURL(f)});
A.scan=d=>{if(!S.ai.smart)return toast('Turn on Smart mode in Settings & data to scan images');if(!confirm('The photo will be sent to the AI service to be read. Continue?'))return;sm=d.m;fi.click()};
fi.onchange=async()=>{const f=fi.files[0];fi.value='';if(!f)return;
  try{const tok=await(window.getToken&&getToken());if(!tok)return toast('Sign in first (Settings & data)');const img=await shrink(f);toast('Reading image…');
    const r=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({mode:sm,image:img})}),j=await r.json();if(!r.ok)throw new Error(j.error||r.status);
    if(sm=='receipt'){const o=JSON.parse(j.text.replace(/```json|```/g,'').trim());edit(mk('expense',{title:o.merchant||'Receipt',amt:o.total||'',cat:['Food','Transport','Bills','Shopping','Health','Fun','Other'].includes(o.category)?o.category:'Other',date:/^\d{4}-\d\d-\d\d$/.test(o.date||'')?o.date:TD()}).id);toast('Check the details, then tap Done')}
    else edit(mk('note',{title:'Scanned note',body:j.text}).id)}catch(e){toast('Scan failed: '+e.message)}};
const M0=V_.money;V_.money=()=>M0().replace('<button class="btn" data-a="newexp">','<button class="chip" data-a="scan" data-m="receipt">📷 Scan receipt</button> <button class="btn" data-a="newexp">');
const N0=V_.notes;V_.notes=()=>N0().replace('<button class="btn" data-a="new" data-ty="note">','<button class="chip" data-a="scan" data-m="note">📷 Scan</button> <button class="btn" data-a="new" data-ty="note">');
// ---------- settings cards ----------
const P1=V_.prefs;V_.prefs=()=>P1().replace('<div class="card"><h2>Integrations',`<div class="card"><h2>Screen lock</h2><div class="m">Asks for a PIN when you open the app or return after a minute. It hides the screen; it does not encrypt data stored on this device (private journal entries are encrypted separately).</div>${S.lock?'<button class="chip" data-a="rmlock">Remove PIN</button><label>Change PIN</label>':'<label>New PIN (4 to 12 digits)</label>'}<input id="np" type="password" inputmode="numeric" autocomplete="off"><button class="chip" data-a="setpin">${S.lock?'Change PIN':'Set PIN'}</button></div>
<div class="card"><h2>Assistant memory</h2><div class="m">Things you told the assistant to remember. Kept on this device; shared with the AI only in Smart mode.</div>${S.mem.map((x,k)=>`<div class="row"><div class="grow">${esc(x.t)}</div><button class="chip" data-a="memdel" data-k="${k}">Forget</button></div>`).join('')||'<div class="empty">Nothing yet. Say “remember that …”.</div>'}</div><div class="card"><h2>Integrations`);
MORE.splice(1,0,['study','Study'],['travel','Travel']);
})();
