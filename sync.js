// Firebase sync layer: Google sign-in + Firestore with offline cache.
// Data layout: users/{uid}/items/{id} (one doc per item), users/{uid}/meta/state (habit logs, widgets, theme).
// Attachments stay on the device (Firestore docs are limited to 1 MB).
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithPopup,GoogleAuthProvider,signOut} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,onSnapshot,writeBatch} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import {firebaseConfig as cfg} from './firebase-config.js';

const ok=!!cfg.apiKey&&!/^YOUR/.test(cfg.apiKey);
let user=null,db,auth,ready=false,last=new Map(),lastMeta='',timer,unsubs=[],status='';
const st=o=>JSON.stringify(o,(k,v)=>v&&typeof v=='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
const clone=o=>JSON.parse(JSON.stringify(o));
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const metaOf=()=>({logs:S.logs,widgets:S.widgets,theme:S.theme||'',name:S.name||'',hist:S.hist.slice(-20)});
if(ok){const app=initializeApp(cfg);auth=getAuth(app);db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})}

window.onLocalSave=()=>{clearTimeout(timer);timer=setTimeout(push,800)};
window.afterRender=paint;
window.getToken=()=>user?user.getIdToken():null;
A.signin=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>toast('Sign-in failed: '+e.code));
A.signout=()=>signOut(auth);

async function push(){
  if(!user||!ready)return;
  const base=['users',user.uid],ops=[],seen=new Set();
  for(const i of S.items){
    const o=clone(Object.assign({},i,{att:undefined})),j=st(o);seen.add(i.id);
    if(last.get(i.id)!==j){ops.push(b=>b.set(doc(db,...base,'items',i.id),o));last.set(i.id,j)}
  }
  for(const id of [...last.keys()])if(!seen.has(id)){ops.push(b=>b.delete(doc(db,...base,'items',id)));last.delete(id)}
  const m=clone(metaOf()),mj=st(m);
  if(mj!==lastMeta){ops.push(b=>b.set(doc(db,...base,'meta','state'),m));lastMeta=mj}
  try{
    for(let k=0;k<ops.length;k+=400){const b=writeBatch(db);ops.slice(k,k+400).forEach(f=>f(b));await b.commit()}
    status='Synced '+new Date().toLocaleTimeString();
  }catch(e){status='Sync error: '+e.message}
  paint();
}

function listen(){
  const base=['users',user.uid];let first=true;
  unsubs.push(onSnapshot(collection(db,...base,'items'),snap=>{
    let changed=false;
    snap.docChanges().forEach(c=>{
      const id=c.doc.id;
      if(c.type=='removed'){
        const k=S.items.findIndex(i=>i.id==id);
        if(k>-1&&last.has(id)){S.items.splice(k,1);changed=true}
        last.delete(id);return;
      }
      const o=c.doc.data(),j=st(o);
      if(last.get(id)===j)return;
      const k=S.items.findIndex(i=>i.id==id);
      if(k>-1&&S.items[k].att)o.att=S.items[k].att;
      if(k>-1)S.items[k]=o;else S.items.push(o);
      last.set(id,j);changed=true;
    });
    if(changed){persist();render()}
    if(first){first=false;ready=true;window.onLocalSave()}
    paint();
  },e=>{status='Sync error: '+e.message;paint()}));
  unsubs.push(onSnapshot(doc(db,...base,'meta','state'),s=>{
    if(!s.exists())return;
    const m=s.data(),j=st(m);if(j===lastMeta)return;lastMeta=j;
    if(m.logs)for(const h in m.logs)S.logs[h]=Object.assign(S.logs[h]||{},m.logs[h]);
    if(m.widgets)S.widgets=m.widgets;
    S.theme=m.theme||'';if(m.name)S.name=m.name;
    if(S.theme)document.documentElement.dataset.theme=S.theme;else delete document.documentElement.dataset.theme;
    if(m.hist)S.hist=m.hist;
    persist();render();
  }));
}

if(ok)onAuthStateChanged(auth,u=>{
  user=u;unsubs.forEach(f=>f());unsubs=[];last.clear();lastMeta='';ready=false;status='';
  if(u)listen();
  paint();
});

function paint(){
  const e=document.getElementById('acct');if(!e)return;
  const h='<h2>Account & sync</h2>';
  e.innerHTML=!ok?h+'<div class="m">Cloud sync is off. Add your Firebase config to firebase-config.js.</div>'
   :user?h+`<div class="m">Signed in as ${esc(user.email||user.displayName||'')}<br>${esc(status||'Connected')}</div><button class="chip" data-a="signout">Sign out</button>`
   :h+'<div class="m">Sign in to sync across devices. Works offline too.</div><button class="chip" data-a="signin">Sign in with Google</button>';
}
paint();
