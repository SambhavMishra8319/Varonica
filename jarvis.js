// Voice + action layer: speak to Varonika, wake word, spoken briefings, confirmed actions, timers, day planning.
(()=>{
const SR=window.SpeechRecognition||window.webkitSpeechRecognition,VA=window.VA,C=VA.chat;
let rec=null,mode='',awaiting=false,speaking=false,aw;const noted=new Set();
const plain=h=>new DOMParser().parseFromString(h,'text/html').body.textContent;
const setState=s=>{document.body.dataset.va=s;const e=document.getElementById('hs');if(e)e.textContent={listen:'Listening…',speak:'Speaking…'}[s]||'Standing by'};
const st=document.createElement('style');
st.textContent=`.hud{background:radial-gradient(circle at 50% 0,#0d3a31,#06140f);color:#d8fff0;border:1px solid rgba(61,217,160,.35);border-radius:22px;padding:20px;text-align:center;margin-bottom:12px}
.orb{position:relative;width:120px;height:120px;margin:0 auto 8px}.orb i{position:absolute;inset:0;border-radius:50%;border:2px solid rgba(61,217,160,.7);border-top-color:transparent;animation:spin 6s linear infinite}
.orb i:nth-child(2){inset:12px;border-color:rgba(120,240,255,.7) transparent;animation-duration:4s;animation-direction:reverse}.orb i:nth-child(3){inset:24px;animation-duration:9s}
.orb b{position:absolute;inset:42px;border-radius:50%;background:radial-gradient(#c8fff3,#3dd9a0 60%,transparent 70%);box-shadow:0 0 30px #3dd9a0;animation:pulse 2.4s ease-in-out infinite}
body[data-va=listen] .orb b{animation-duration:.7s;background:radial-gradient(#fff,#7be8ff 60%,transparent 70%);box-shadow:0 0 40px #7be8ff}body[data-va=speak] .orb i{animation-duration:1.5s}
.hud .chip{background:rgba(255,255,255,.08);border-color:rgba(61,217,160,.4);color:#d8fff0}.hud .btn{color:#06241A;background:#3dd9a0}
.mic{position:fixed;right:18px;bottom:calc(142px + env(safe-area-inset-bottom,0px));width:46px;height:46px;border-radius:50%;border:1px solid var(--line);background:var(--card);font-size:20px;cursor:pointer;z-index:6;box-shadow:0 4px 14px rgba(0,0,0,.18)}
body[data-va=listen] .mic{background:#7be8ff;animation:pulse 1s infinite}@media(min-width:900px){.mic{bottom:96px}}
@keyframes spin{to{transform:rotate(360deg)}}@keyframes pulse{50%{transform:scale(1.15);opacity:.85}}@media(prefers-reduced-motion:reduce){.orb i,.orb b,.mic{animation:none!important}}`;
document.head.append(st);
document.body.insertAdjacentHTML('beforeend','<button class="mic" data-a="mic" aria-label="Talk to Varonika">🎙</button>');
// ----- speech out / in -----
function speak(t,force){if(!(S.ai.voice||force)||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(plain(t).slice(0,600));
  u.onstart=()=>{speaking=true;setState('speak')};u.onend=u.onerror=()=>{speaking=false;setState(rec?'listen':'')};speechSynthesis.speak(u)}
function stopRec(){mode='';try{rec&&rec.abort()}catch(e){}rec=null;setState('')}
function startRec(m){if(!SR){toast('Voice input isn’t supported in this browser. Try Chrome, Edge or Safari.');return}stopRec();mode=m;rec=new SR();rec.lang=navigator.language||'en-US';rec.continuous=m=='wake';rec.interimResults=false;
  rec.onstart=()=>setState('listen');
  rec.onresult=e=>{if(!speaking)handle(e.results[e.results.length-1][0].transcript.trim())};
  rec.onerror=e=>{if(/not-allowed|service-not-allowed/.test(e.error)){S.ai.wakeOn=false;save();mode='';toast('Microphone permission is blocked')}};
  rec.onend=()=>{setState('');if(mode=='wake'&&S.ai.wakeOn)setTimeout(()=>{try{rec.start()}catch(e){}},400)};
  try{rec.start()}catch(e){}}
function handle(t){const l=t.toLowerCase(),w=(S.ai.wake||'varonika').toLowerCase();
  if(mode=='wake'){const k=l.indexOf(w);if(k>-1){const rest=t.slice(k+w.length).replace(/^[\s,.:!]+/,'');if(rest)VA.route(rest);else{say('Yes?');openWin()}}else if(awaiting)VA.route(t);return}
  VA.route(t)}
const openWin=()=>{awaiting=true;clearTimeout(aw);aw=setTimeout(()=>awaiting=false,10000)};
function say(h){C.push({r:'a',h});render();speak(h);if(V!='ai')toast(plain(h))}
const pend=()=>[...C].reverse().find(m=>m.act&&!m.done);
function ask(label,fn){C.push({r:'a',h:esc(label)+'. Confirm?',act:fn});render();speak(label+'. Say confirm or cancel.');openWin()}
// ----- helpers -----
const SW=new Set('the and for mark complete finish done task tick check off with that this log add track record'.split(' '));
const words=s=>s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').split(/\s+/).filter(x=>x.length>2&&!SW.has(x));
const best=(L,q)=>{const w=words(q);let b=null,s=0;L.forEach(i=>{const t=(i.title||'').toLowerCase(),n=w.filter(x=>t.includes(x)).length;if(n>s){s=n;b=i}});return b};
const NAVS={home:'home',task:'tasks',calendar:'calendar',note:'notes',journal:'journal',habit:'habits',goal:'goals',timetable:'timetable',library:'library',setting:'prefs',assistant:'ai',year:'year'};
function briefing(){const td=TD(),L=on(td).filter(i=>!i.done),o=tasks().filter(i=>!i.done&&i.date&&i.date<td),hb=S.items.filter(i=>i.type=='habit'&&val(i.id,td)<(+i.target||1)),h=new Date().getHours();
  return [(h<12?'Good morning':h<17?'Good afternoon':'Good evening')+(S.name?', '+S.name:'')+'.',
   L.length?`You have ${L.length} item${L.length>1?'s':''} today. First up: ${L[0].time?'at '+L[0].time+', ':''}${L[0].title}.`:'Your schedule is clear today.',
   o.length?`${o.length} task${o.length>1?'s are':' is'} overdue, starting with ${o[0].title}.`:'',hb.length?'Habits still to log: '+hb.map(x=>x.title).join(', ')+'.':''].filter(Boolean).join(' ')}
function planDay(){const td=TD(),busy=new Set(on(td).filter(i=>i.time).map(i=>+i.time.slice(0,2))),R={high:0,medium:1,low:2},
  T=tasks().filter(i=>!i.done&&(!i.date||i.date<=td)&&!i.time).sort((a,b)=>(R[a.pri]??1)-(R[b.pri]??1)||(a.date||'9').localeCompare(b.date||'9')).slice(0,6),hrs=[];
  for(let h=Math.max(9,new Date().getHours()+1);h<19&&hrs.length<T.length;h++)if(!busy.has(h)&&h!=13)hrs.push(h);
  return hrs.map((h,k)=>({t:T[k],time:pad(h)+':00'}))}
// ----- command engine -----
async function act(q){
  const l=q.toLowerCase().trim().replace(/^(hey |ok |okay )?(varonika|jarvis)[ ,.]*/,'').replace(/[.!?]+$/,''),u=()=>C.push({r:'u',h:esc(q)}),p=pend();let m;
  if(p&&/^(yes|yeah|yep|sure|confirm|do it|go ahead|okay|ok)\b/.test(l)){u();p.done=1;p.act();return true}
  if(p&&/^(no|nope|cancel|never ?mind|stop|don.?t)\b/.test(l)){u();p.done=1;say('Cancelled.');return true}
  if(m=l.match(/^(?:open|go to|show me|show|take me to)\s+(?:my\s+)?(\w+)/)){const k=Object.keys(NAVS).find(k=>m[1].startsWith(k));if(k){u();location.hash=NAVS[k];say('Opening '+NAVS[k]+'.');return true}}
  if(/\b(brief|briefing|good morning|my day|daily summary)\b|what.?s (up|happening)/.test(l)){u();say(esc(briefing()));return true}
  if(/what.?s next|next (event|meeting|appointment)/.test(l)){u();const n=new Date(),hm=pad(n.getHours())+':'+pad(n.getMinutes()),x=on(TD()).find(i=>i.time&&i.time>=hm&&!i.done);say(x?esc(`Next: ${x.title} at ${x.time}.`):'Nothing else is scheduled today.');return true}
  if(/what.?s the time|what time is it/.test(l)){u();say(new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}));return true}
  if(m=l.match(/(?:timer|focus|pomodoro|remind me in)\D*(\d+)\s*(min|hour|hr)/)){u();const n=+m[1]*(m[2]=='min'?1:60);setTimeout(()=>{const t=`Your ${n} minute timer is done.`;toast(t);speak(t,true);window.notify&&notify(t);},n*6e4);say(`Timer set for ${n} minutes.`);return true}
  if(/plan (my )?(day|today)|schedule my (day|tasks)/.test(l)){u();const P=planDay();if(!P.length)say('There is nothing unscheduled to plan.');
    else ask('Schedule '+P.map(x=>x.time+' '+x.t.title).join(', '),()=>{P.forEach(x=>{x.t.time=x.time;x.t.date=TD()});save();say('Your day is planned.')});return true}
  m=l.match(/^(?:mark|complete|finish|tick|check off|done with)\s+(.+?)(?:\s+(?:as\s+)?(?:done|complete|completed|finished))?$/)||l.match(/^(.+?)\s+(?:is|are)\s+(?:done|finished|complete)$/);
  if(m){u();const t=best(tasks().filter(i=>!i.done),m[1]);if(!t)say('I couldn’t find an open task like that.');else ask(`Mark “${t.title}” as done`,()=>{A.tog({id:t.id});say('Done.')});return true}
  if(m=l.match(/^(?:log|record|track|add)\s+(.+)/)){const h=best(S.items.filter(i=>i.type=='habit'),m[1]);
    if(h){u();const n=parseFloat((m[1].match(/\d+(\.\d+)?/)||[1])[0])||1;ask(`Log ${n} ${h.unit||''} for ${h.title}`.replace(/\s+/g,' '),()=>{const L=S.logs[h.id]=S.logs[h.id]||{};L[TD()]=+h.target>1?(L[TD()]||0)+n:1;save();say(`Logged ${h.title}.`)});return true}}
  if(/^(add|create|new|remind me|schedule|set up|put|note|remember|i (have|need|want) to|don.?t forget)\b/.test(l)){u();
    const forced=(l.match(/^(?:add|create|new|set up|schedule|put)?\s*(?:a |an )?(task|event|meeting|appointment|reminder|note)\b/)||[])[1],
    clean=q.replace(/^(hey |ok |okay )?(varonika|jarvis)[ ,.]*/i,'').replace(/^(add|create|new|set up|schedule|put|note|remember)\s+(?:a |an |the )?(?:task|event|meeting|appointment|reminder|note)?\s*(?:to |for |called |named |that )?/i,'').trim()||q,
    x=parse(clean),isNote=/^(note|remember|jot|write down)/.test(l)||forced=='note',type=/event|meeting|appointment/.test(forced||'')?'event':isNote?'note':x.type,rem=forced=='reminder'||(x.remind&&type=='task'),
    o={title:isNote?clean.slice(0,60):x.title,date:isNote?'':x.date,time:isNote?'':x.time,remind:rem};if(isNote)o.body=clean;
    ask(`Add ${type} “${o.title}”${o.date?' on '+fd(o.date):''}${o.time?' at '+o.time:''}${rem?' with a reminder':''}`,()=>{mk(type,o);say('Added.')});return true}
  return false}
VA.say=say;VA.ask=ask;
VA.route=async q=>{q=(q||'').trim();if(q&&!(await act(q)))VA.send(q)};
// ----- UI hooks -----
A.mic=()=>rec?stopRec():startRec('one');
A.vyes=d=>{const m=C[d.i];if(m&&m.act&&!m.done){m.done=1;m.act()}};A.vno=d=>{const m=C[d.i];if(m){m.done=1;say('Cancelled.')}};
A.vtts=()=>{S.ai.voice=!S.ai.voice;save();render();if(S.ai.voice)speak('Voice replies on.')};
A.vwake=()=>{S.ai.wakeOn=!S.ai.wakeOn;save();S.ai.wakeOn?startRec('wake'):stopRec();render()};
A.vbrief=()=>speak(esc(briefing()),true);
const AI0=V_.ai;V_.ai=()=>AI0().replace('<div class="card">',`<div class="hud"><div class="orb" aria-hidden="true"><i></i><i></i><i></i><b></b></div><div id="hs" class="m" style="color:#9fe9cf" aria-live="polite">${{listen:'Listening…',speak:'Speaking…'}[document.body.dataset.va]||'Standing by'}</div>
<div style="margin-top:8px"><button class="btn" data-a="mic">🎙 Talk</button><button class="chip" data-a="vwake">${S.ai.wakeOn?'Wake word on':'Wake word off'}</button><button class="chip" data-a="vtts">${S.ai.voice?'Voice replies on':'Voice replies off'}</button></div>
<div class="m" style="color:#9fe9cf;margin-top:8px">${SR?'Say “'+esc(S.ai.wake)+'” then a command, or tap Talk.':'Voice input needs Chrome, Edge or Safari. Typing works everywhere.'}</div>
<div style="margin-top:8px">${['Brief me','Plan my day','Add task buy groceries tomorrow 5 pm','Start a 25 minute focus timer','Log water'].map(c=>`<button class="chip" data-a="ask" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div></div><div class="card">`);
const H0=V_.home;V_.home=()=>H0().replace('<div class="stats">',`<div class="card"><div class="top"><div><b>Daily briefing</b><div class="m">${esc(briefing())}</div></div><button class="chip" data-a="vbrief">▶ Play</button></div></div><div class="stats">`);
const P0=V_.prefs;V_.prefs=()=>P0().replace('<div class="card"><h2>AI assistant</h2>',`<div class="card"><h2>Voice</h2><div class="m">Wake-word listening keeps the microphone on while this page is open. Your browser’s speech service may process the audio. Typing always works.</div><label>Wake word</label><input data-wake value="${esc(S.ai.wake)}" placeholder="varonika"><button class="chip" data-a="vwake">${S.ai.wakeOn?'Turn wake word off':'Turn wake word on'}</button><button class="chip" data-a="vtts">${S.ai.voice?'Turn voice replies off':'Turn voice replies on'}</button></div><div class="card"><h2>AI assistant</h2>`);
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.wake!=null){S.ai.wake=e.target.value.trim().toLowerCase()||'varonika';save()}});
// ----- proactive alerts: events starting within 10 minutes -----
setInterval(()=>{const now=Date.now(),td=TD();on(td).filter(i=>i.type=='event'&&i.time&&!i.done).forEach(i=>{const mins=(new Date(td+'T'+i.time)-now)/6e4,k=i.id+td;
  if(mins>0&&mins<=10&&!noted.has(k)){noted.add(k);const t=`Heads up: ${i.title} starts in ${Math.ceil(mins)} minutes.`;toast(t);speak(t)}})},30000);
if(S.ai.wakeOn)startRec('wake');
})();
