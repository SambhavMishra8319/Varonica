// Push reminders when the app is closed. Mirrors upcoming reminders to Firestore; a Cloud Function sends them via FCM.
import {getApp} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {getAuth} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {getFirestore,doc,setDoc,deleteDoc} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import {getMessaging,getToken,isSupported} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging.js';
import {vapidKey} from './firebase-config.js';
let app=null,db,auth,t;
try{app=getApp();db=getFirestore(app);auth=getAuth(app)}catch(e){}
const ok=!!app&&!!vapidKey&&!/^YOUR/.test(vapidKey);
const P=S.push=Object.assign({on:false,ids:[],h:{},dev:''},S.push||{});
const devId=tok=>tok.slice(-40).replace(/[^\w-]/g,'_');
async function mirror(){
  const u=auth&&auth.currentUser;if(!ok||!u||!P.on)return;
  const now=Date.now(),want=new Map();let dirty=false;
  for(const i of S.items){if(i.done||!i.date)continue;
    if(i.type=='task'&&i.remind){const at=new Date(i.date+'T'+(i.time||'09:00')).getTime();if(at>now-36e5&&at<now+60*864e5)want.set(i.id,{at,title:'Reminder: '+i.title,body:''})}
    else if(i.type=='event'&&i.time){const at=new Date(i.date+'T'+i.time).getTime()-6e5;if(at>now&&at<now+30*864e5)want.set(i.id,{at,title:i.title+' starts soon',body:i.time})}}
  const ids=[...want.keys()].slice(0,200);
  try{
    for(const id of ids){const w=want.get(id),k=w.at+'|'+w.title;if(P.h[id]===k)continue;
      await setDoc(doc(db,'reminders',u.uid+'_'+id),{uid:u.uid,at:w.at,title:w.title,body:w.body});P.h[id]=k;dirty=true}
    for(const id of P.ids)if(!want.has(id)){await deleteDoc(doc(db,'reminders',u.uid+'_'+id));delete P.h[id];dirty=true}
    if(JSON.stringify(ids)!=JSON.stringify(P.ids)){P.ids=ids;dirty=true}
  }catch(e){}
  if(dirty)save();
}
const o0=window.onLocalSave;
window.onLocalSave=()=>{o0&&o0();clearTimeout(t);t=setTimeout(mirror,1500)};
A.pushon=async()=>{
  if(!ok)return toast('Add your web push key to firebase-config.js (see README)');
  if(!(await isSupported()))return toast('Push isn’t supported here (on iPhone, install the app first)');
  const u=auth.currentUser;if(!u)return toast('Sign in first (Settings & data)');
  if(await Notification.requestPermission()!='granted')return toast('Notifications were blocked');
  try{const reg=await navigator.serviceWorker.ready,tok=await getToken(getMessaging(app),{vapidKey,serviceWorkerRegistration:reg});
    P.dev=devId(tok);await setDoc(doc(db,'users',u.uid,'devices',P.dev),{token:tok,ua:navigator.userAgent.slice(0,120),at:Date.now()});
    P.on=true;P.h={};save();mirror();toast('Push reminders are on for this device');render()}
  catch(e){toast('Couldn’t enable push: '+e.message)}};
A.pushoff=async()=>{const u=auth&&auth.currentUser;try{if(u&&P.dev)await deleteDoc(doc(db,'users',u.uid,'devices',P.dev))}catch(e){}P.on=false;save();render()};
const P0=V_.prefs;
V_.prefs=()=>P0().replace('<div class="card"><h2>Phone & laptop','<div class="card"><h2>Push reminders (app closed)</h2><div class="m">'+(!ok?'Not set up. See the README (needs the Firebase Blaze plan, a web push key and the reminder function).':P.on?'On for this device. Reminders and event alerts arrive even when the app is closed.':'Off for this device.')+'</div>'+(ok?(P.on?'<button class="chip" data-a="pushoff">Turn off</button>':'<button class="chip" data-a="pushon">Turn on</button>'):'')+'</div><div class="card"><h2>Phone & laptop');
