// Workout, Diet (with weight) and Money modules, weekly review, and voice/text commands for them.
(()=>{
Object.assign(TYPES,{workout:'Workout',meal:'Meal',expense:'Expense',body:'Weight'});
S.fit=Object.assign({target:{kcal:'',p:'',c:'',f:''},budget:'',cur:'₹',foods:[],plan:{},tpl:{'Push day':['Bench press','Overhead press','Triceps pushdown'],'Pull day':['Pull-up','Barbell row','Biceps curl'],'Leg day':['Squat','Lunges','Leg press','Calf raise'],'Full body':['Squat','Bench press','Row','Plank'],'Cardio':['Run (minutes)'],'Yoga & stretch':['Stretching (minutes)']}},S.fit||{});
const F=()=>S.fit,T=()=>F().target,cur=()=>F().cur||'₹',sum=(a,k)=>a.reduce((x,i)=>x+(+i[k]||0),0),meals=d=>S.items.filter(i=>i.type=='meal'&&i.date==d);
const volOf=w=>(w.ex||[]).reduce((a,e)=>a+e.sets.reduce((b,s)=>b+(+s.r||0)*(+s.w||0),0),0);
const guessMeal=()=>{const h=new Date().getHours();return h<11?'Breakfast':h<16?'Lunch':h<21?'Dinner':'Snack'};
const CATS=['Food','Transport','Bills','Shopping','Health','Fun','Other'];
const guess=t=>/food|grocer|lunch|dinner|breakfast|snack|coffee|restaurant|swiggy|zomato|milk|vegetable/i.test(t)?'Food':/uber|ola|fuel|petrol|diesel|bus|metro|auto|train|cab|flight/i.test(t)?'Transport':/rent|bill|electric|internet|recharge|wifi|emi|insurance/i.test(t)?'Bills':/doctor|medicine|pharmacy|gym|hospital/i.test(t)?'Health':/movie|game|netflix|party|trip/i.test(t)?'Fun':/shop|cloth|amazon|flipkart|shoe/i.test(t)?'Shopping':'Other';
let dd=TD(),mm=TD().slice(0,7);
const bar=(v,t,l)=>`<div style="margin:8px 0"><div class="top"><span>${l}</span><span class="m">${Math.round(v)}${+t?' / '+t:''}</span></div><div class="bar"><div style="width:${+t?Math.min(100,v/t*100):0}%"></div></div></div>`;
const prs=()=>{const m={};S.items.filter(i=>i.type=='workout').forEach(w=>(w.ex||[]).forEach(e=>e.sets.forEach(s=>{const k=e.n.toLowerCase();if(+s.w>(m[k]||0))m[k]=+s.w})));return m};
// ---------- pages ----------
V_.workout=()=>{const td=TD(),from=addD(td,-6),W=S.items.filter(i=>i.type=='workout').sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created),wk=W.filter(w=>w.date>=from&&w.date<=td),
  dow=['sun','mon','tue','wed','thu','fri','sat'],today=F().plan[dow[new Date().getDay()]],names=Object.keys(F().tpl);
  let st=0,d=td;const has=x=>W.some(w=>w.date==x&&(w.ex||[]).length);if(!has(d))d=addD(d,-1);while(has(d)){st++;d=addD(d,-1)}
  return hd('Workout',`${wk.length} this week · ${Math.round(wk.reduce((a,w)=>a+volOf(w),0))} kg lifted · ${st} day streak`)
  +`<div class="card">${today&&today!='Rest'?`<div class="m">Planned for today</div><button class="btn" data-a="wstart" data-n="${esc(today)}">Start ${esc(today)}</button>`:'<div class="m">'+(today=='Rest'?'Today is a rest day.':'No workout planned for today.')+'</div>'}</div>`
  +`<div class="card"><h2>Start a workout</h2>${names.map(n=>`<button class="chip" data-a="wstart" data-n="${esc(n)}">${esc(n)}</button>`).join('')}<button class="chip" data-a="wstart" data-n="Workout">Empty</button></div>`
  +`<div class="card"><h2>Weekly plan</h2>${dow.slice(1).concat(dow[0]).map(k=>`<label>${k.toUpperCase()}</label><select data-plan="${k}"><option value="">Not set</option><option ${F().plan[k]=='Rest'?'selected':''}>Rest</option>${names.map(n=>`<option ${F().plan[k]==n?'selected':''}>${esc(n)}</option>`).join('')}</select>`).join('')}</div>`
  +`<div class="card"><h2>History</h2>${W.length?W.slice(0,15).map(w=>`<div class="row"><div class="grow" data-a="edit" data-id="${w.id}"><div class="t">${esc(w.title||'Workout')}</div><div class="m">${fd(w.date)} · ${(w.ex||[]).length} exercises · ${Math.round(volOf(w))} kg${w.dur?' · '+w.dur+' min':''}</div></div></div>`).join(''):'<div class="empty">No workouts yet. Start one above.</div>'}</div>`};
function weightCard(){const B=S.items.filter(i=>i.type=='body'&&i.w).sort((a,b)=>a.date.localeCompare(b.date)).slice(-30),v=B.map(b=>+b.w),mn=Math.min(...v),mx=Math.max(...v),
  pts=v.map((y,k)=>`${B.length>1?k/(B.length-1)*200:100},${mx==mn?20:40-(y-mn)/(mx-mn)*36}`).join(' ');
  return `<div class="card"><h2>Weight</h2>${B.length?`<div><b style="font-size:26px">${v[v.length-1]} kg</b> <span class="m">${B.length>1?((v[v.length-1]-v[0])>0?'+':'')+(v[v.length-1]-v[0]).toFixed(1)+' kg since '+fd(B[0].date):''}</span></div><svg viewBox="0 0 200 44" style="width:100%;height:60px" aria-hidden="true"><polyline fill="none" stroke="var(--acc)" stroke-width="2" points="${pts}"/></svg>`:'<div class="empty">No weight logged yet.</div>'}<input id="bw" type="number" step="0.1" placeholder="Today’s weight (kg)"><button class="btn g" data-a="wlog">Log weight</button></div>`}
V_.diet=()=>{const M=meals(dd),t=T(),days=Array.from({length:7},(_,k)=>addD(TD(),k-6)),ks=days.map(d=>sum(meals(d),'kcal')),mx=Math.max(1,...ks,+t.kcal||0);
  return hd('Diet',fd(dd),'<button class="ib" data-a="ddm" data-n="-1" aria-label="Previous day">‹</button><button class="ib" data-a="ddm" data-n="1" aria-label="Next day">›</button>')
  +`<div class="card">${bar(sum(M,'kcal'),t.kcal,'Calories')}${bar(sum(M,'p'),t.p,'Protein g')}${bar(sum(M,'c'),t.c,'Carbs g')}${bar(sum(M,'f'),t.f,'Fat g')}<button class="btn" data-a="newmeal">Add food</button></div>`
  +(F().foods.length?`<div class="card"><h2>Quick add</h2>${F().foods.slice(0,12).map((f,k)=>`<button class="chip" data-a="qfood" data-k="${k}">${esc(f.title)} · ${f.kcal}</button>`).join('')}</div>`:'')
  +['Breakfast','Lunch','Dinner','Snack'].map(g=>{const L=M.filter(m=>m.meal==g);return `<div class="card"><div class="top"><h2>${g}</h2><span class="m">${Math.round(sum(L,'kcal'))} kcal</span></div>${L.length?L.map(m=>`<div class="row"><div class="grow" data-a="edit" data-id="${m.id}"><div class="t">${esc(m.title)}</div><div class="m">${m.kcal||0} kcal · P ${m.p||0} · C ${m.c||0} · F ${m.f||0}</div></div></div>`).join(''):'<div class="empty">Nothing logged.</div>'}</div>`}).join('')
  +`<div class="card"><h2>Last 7 days (kcal)</h2><div style="display:flex;gap:6px;align-items:flex-end;height:90px">${ks.map((v,k)=>`<div style="flex:1;text-align:center"><div style="height:${v/mx*60}px;background:var(--acc);border-radius:6px 6px 0 0;min-height:2px"></div><div class="m" style="font-size:11px">${days[k].slice(8)}</div></div>`).join('')}</div></div>`
  +weightCard()+`<div class="card"><h2>My daily targets</h2><div class="m">You set these numbers. For personal goals, check with a doctor or registered dietitian.</div>${[['kcal','Calories'],['p','Protein g'],['c','Carbs g'],['f','Fat g']].map(([k,n])=>`<label>${n}</label><input type="number" data-tg="${k}" value="${esc(t[k])}">`).join('')}</div>`};
V_.money=()=>{const E=S.items.filter(i=>i.type=='expense'&&i.date.startsWith(mm)).sort((a,b)=>b.date.localeCompare(a.date)),tot=sum(E,'amt'),b=+F().budget;
  return hd('Money',new Date(mm+'-01T00:00').toLocaleDateString(undefined,{month:'long',year:'numeric'}),'<button class="ib" data-a="mmn" data-n="-1" aria-label="Previous month">‹</button><button class="ib" data-a="mmn" data-n="1" aria-label="Next month">›</button>')
  +`<div class="card"><b style="font-size:28px">${cur()}${Math.round(tot).toLocaleString()}</b>${b?` <span class="m">of ${cur()}${b} budget</span>`:''}${b?bar(tot,b,'Budget used'):''}<button class="btn" data-a="newexp">Add expense</button></div>`
  +`<div class="card"><h2>By category</h2>${CATS.map(c=>{const v=sum(E.filter(e=>e.cat==c),'amt');return v?`<div style="margin:8px 0"><div class="top"><span>${c}</span><span class="m">${cur()}${Math.round(v)}</span></div><div class="bar"><div style="width:${v/tot*100}%"></div></div></div>`:''}).join('')||'<div class="empty">No expenses this month.</div>'}</div>`
  +`<div class="card"><h2>Expenses</h2>${E.map(e=>`<div class="row"><div class="grow" data-a="edit" data-id="${e.id}"><div class="t">${esc(e.title||e.cat)}</div><div class="m">${fd(e.date)} · ${e.cat}</div></div><b>${cur()}${e.amt}</b></div>`).join('')||'<div class="empty">Nothing yet.</div>'}</div>`
  +`<div class="card"><h2>Settings</h2><label>Monthly budget</label><input type="number" data-bud value="${esc(F().budget)}"><label>Currency symbol</label><input data-cur value="${esc(cur())}" maxlength="3"></div>`};
// ---------- sheets ----------
const top=(t)=>`<div class="top"><h2>${t}</h2><button class="btn g" data-a="shut">Done</button></div>`,del=id=>`<div class="top"><span></span><button class="btn d" data-a="del" data-id="${id}">Delete</button></div>`;
function wSheet(id){const w=get(id),pr=prs();w.ex=w.ex||[];
  let h=top('Workout')+fld('Name','title',w)+fld('Date','date',w,'date')+fld('Duration (minutes)','dur',w,'number');
  w.ex.forEach((e,x)=>{const b=pr[e.n.toLowerCase()];h+=`<div class="card"><div class="top"><b>${esc(e.n)}</b><button class="chip" data-a="xdel" data-id="${id}" data-x="${x}">Remove</button></div>${b?`<div class="m">Heaviest logged: ${b} kg</div>`:''}${e.sets.map((s,k)=>`<div style="display:flex;gap:6px"><span class="m" style="width:24px;padding-top:10px">${k+1}</span><input type="number" inputmode="decimal" placeholder="reps" data-wf="r" data-x="${x}" data-k="${k}" value="${esc(s.r)}"><input type="number" inputmode="decimal" placeholder="kg" data-wf="w" data-x="${x}" data-k="${k}" value="${esc(s.w)}"></div>`).join('')}<button class="chip" data-a="sadd" data-id="${id}" data-x="${x}">+ set</button></div>`});
  openSheet(h+`<input id="nex" placeholder="Add exercise, press Enter"><label>Notes</label><textarea data-f="body">${esc(w.body)}</textarea><div class="top"><button class="chip" data-a="wtpl" data-id="${id}">Save as template</button><button class="btn d" data-a="del" data-id="${id}">Delete</button></div>`,id)}
function mSheet(id){const m=get(id);openSheet(top('Food')+fld('Food','title',m)+sel_('Meal','meal',m,['Breakfast','Lunch','Dinner','Snack'])+fld('Date','date',m,'date')+fld('Calories (kcal)','kcal',m,'number')+fld('Protein (g)','p',m,'number')+fld('Carbs (g)','c',m,'number')+fld('Fat (g)','f',m,'number')
  +`<div class="card"><label>Look up a packaged food (Open Food Facts, per 100 g)</label><input id="ofs" placeholder="e.g. oats, paneer"><label>Amount eaten (g)</label><input id="ofg" type="number" value="100"><button class="chip" data-a="ofs">Search</button><div id="ofr"></div></div>`+del(id),id)}
function xSheet(id){const e=get(id);openSheet(top('Expense')+fld('What for','title',e)+fld('Amount','amt',e,'number')+sel_('Category','cat',e,CATS)+fld('Date','date',e,'date')+del(id),id)}
function bSheet(id){const b=get(id);openSheet(top('Weight')+fld('Date','date',b,'date')+fld('Weight (kg)','w',b,'number')+del(id),id)}
const E1=edit;edit=function(id){const i=get(id);if(!i)return;({workout:wSheet,meal:mSheet,expense:xSheet,body:bSheet}[i.type]||E1)(id)};
const S0=shut;shut=function(){const i=typeof sheetFn=='string'&&get(sheetFn);
  if(i&&((i.type=='meal'&&!i.title&&!i.kcal)||(i.type=='expense'&&!i.amt)||(i.type=='workout'&&!i.title&&!(i.ex||[]).length)||(i.type=='body'&&!i.w))){S.items=S.items.filter(x=>x!==i);save()}
  else if(i&&i.type=='meal'&&i.title&&i.kcal){const f=F().foods,k=f.findIndex(x=>x.title.toLowerCase()==i.title.toLowerCase());if(k>-1)f.splice(k,1);f.unshift({title:i.title,kcal:i.kcal,p:i.p||'',c:i.c||'',f:i.f||''});f.length=Math.min(f.length,40);save()}
  S0()};
// ---------- actions ----------
const startW=n=>mk('workout',{title:n,date:TD(),dur:'',ex:(F().tpl[n]||[]).map(x=>({n:x,sets:[{r:'',w:''}]}))});
A.wstart=d=>wSheet(startW(d.n).id);A.sadd=d=>{get(d.id).ex[+d.x].sets.push({r:'',w:''});save();wSheet(d.id)};A.xdel=d=>{get(d.id).ex.splice(+d.x,1);save();wSheet(d.id)};
A.wtpl=d=>{const w=get(d.id);F().tpl[w.title||'My workout']=w.ex.map(e=>e.n);save();toast('Template saved')};
A.newmeal=()=>mSheet(mk('meal',{date:dd,meal:guessMeal(),title:'',kcal:'',p:'',c:'',f:''}).id);
A.qfood=d=>{mk('meal',Object.assign({},F().foods[+d.k],{date:dd,meal:guessMeal()}));toast('Added');render()};
A.ddm=d=>{dd=addD(dd,+d.n);render()};A.mmn=d=>{const x=new Date(mm+'-01T00:00');x.setMonth(x.getMonth()+ +d.n);mm=iso(x).slice(0,7);render()};
A.newexp=()=>xSheet(mk('expense',{date:mm==TD().slice(0,7)?TD():mm+'-01',title:'',amt:'',cat:'Food'}).id);
A.wlog=()=>{const v=$('#bw').value;if(!v)return;mk('body',{date:TD(),w:v});render()};
A.wrev=()=>{location.hash='ai';VA.route('weekly review')};
let ofr=[];
A.ofs=async()=>{const q=$('#ofs').value.trim();if(!q)return;const o=$('#ofr');o.innerHTML='<div class="m">Searching…</div>';
  try{const j=await(await fetch('https://world.openfoodfacts.org/cgi/search.pl?search_terms='+encodeURIComponent(q)+'&search_simple=1&action=process&json=1&page_size=8&fields=product_name,brands,nutriments')).json();
    ofr=(j.products||[]).filter(p=>p.product_name&&p.nutriments&&p.nutriments['energy-kcal_100g']!=null);
    o.innerHTML=ofr.length?ofr.map((p,k)=>`<div class="row"><div class="grow" data-a="ofpick" data-k="${k}"><div class="t">${esc(p.product_name)}</div><div class="m">${esc(p.brands||'')} · ${Math.round(p.nutriments['energy-kcal_100g'])} kcal per 100 g</div></div></div>`).join(''):'<div class="m">No results. Enter the values by hand.</div>'}
  catch(e){o.innerHTML='<div class="m">Couldn’t reach the food database. Enter the values by hand.</div>'}};
A.ofpick=d=>{const p=ofr[+d.k],g=(+$('#ofg').value||100)/100,n=p.nutriments,m=get(sheetFn);
  Object.assign(m,{title:p.product_name+(g!=1?` (${Math.round(g*100)} g)`:''),kcal:Math.round(n['energy-kcal_100g']*g),p:Math.round((n.proteins_100g||0)*g),c:Math.round((n.carbohydrates_100g||0)*g),f:Math.round((n.fat_100g||0)*g)});save();mSheet(m.id)};
document.addEventListener('input',e=>{const t=e.target,x=t.dataset;if(!x)return;
  if(x.wf){get(sheetFn).ex[+x.x].sets[+x.k][x.wf]=t.value;save()}
  if(x.tg){F().target[x.tg]=t.value;save()}if(x.bud!=null){F().budget=t.value;save()}if(x.cur!=null){F().cur=t.value||'₹';save()}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.plan){F().plan[t.dataset.plan]=t.value;save();render()}});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='nex'&&e.target.value.trim()){const w=get(sheetFn);w.ex.push({n:e.target.value.trim(),sets:[{r:'',w:''}]});save();wSheet(w.id)}});
// ---------- weekly review ----------
function review(){const td=TD(),from=addD(td,-6),ts=new Date(from+'T00:00').getTime(),I=S.items,days=Array.from({length:7},(_,k)=>addD(from,k)),
  done=I.filter(i=>i.type=='task'&&i.done&&i.doneAt>=ts).length,W=I.filter(i=>i.type=='workout'&&i.date>=from&&i.date<=td),kd=days.map(d=>sum(meals(d),'kcal')).filter(x=>x>0),
  avg=kd.length?Math.round(kd.reduce((a,b)=>a+b)/kd.length):0,t=+T().kcal,sp=sum(I.filter(i=>i.type=='expense'&&i.date>=from&&i.date<=td),'amt'),
  B=I.filter(i=>i.type=='body'&&i.w&&i.date>=from).sort((a,b)=>a.date.localeCompare(b.date)),tips=[];
  const neg=I.filter(g=>g.type=='goal'&&!I.some(t=>t.type=='task'&&!t.done&&t.links.includes(g.id)));
  if(!W.length)tips.push('No workouts this week. Pick one fixed slot for next week.');if(kd.length&&kd.length<4)tips.push('Log meals on more days for a clearer picture.');if(neg.length)tips.push(`“${esc(neg[0].title)}” has no open tasks. Add a next step.`);
  const L=[`${done} tasks completed`,`${W.length} workout${W.length==1?'':'s'}, ${Math.round(W.reduce((a,w)=>a+volOf(w),0))} kg lifted`,kd.length?`Average intake ${avg} kcal over ${kd.length} logged days${t?` (your target ${t})`:''}`:'No meals logged',`${cur()}${Math.round(sp)} spent`,B.length>1?`Weight ${B[0].w} → ${B[B.length-1].w} kg`:''].filter(Boolean);
  return '<b>Your week in review</b><ul>'+L.map(x=>'<li>'+x+'</li>').join('')+'</ul>'+(tips.length?'<b>Suggestions</b><ul>'+tips.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'')}
// ---------- voice and text commands ----------
const R0=VA.route;
VA.route=async q=>{q=(q||'').trim();const l=q.toLowerCase().replace(/^(hey |ok |okay )?(varonika|jarvis)[ ,.]*/,'').replace(/[.!?]+$/,''),u=()=>VA.chat.push({r:'u',h:esc(q)});let m;
  if(/(weekly|week) review|review my week|week in review/.test(l)){u();VA.say(review());return}
  if(/how many calories|calories (left|today)|how.?s my diet/.test(l)){u();const M=meals(TD()),t=+T().kcal,k=sum(M,'kcal');VA.say(esc(`You’ve logged ${Math.round(k)} calories today${t?`, ${Math.max(0,Math.round(t-k))} left of your ${t}`:''}. Protein ${Math.round(sum(M,'p'))} grams.`));return}
  if(/how much (have i|did i) spen[dt]|my spending|spent this month/.test(l)){u();VA.say(esc(`You’ve spent ${cur()}${Math.round(sum(S.items.filter(i=>i.type=='expense'&&i.date.startsWith(TD().slice(0,7))),'amt'))} this month.`));return}
  if(/did i work ?out|how many workouts/.test(l)){u();const n=S.items.filter(i=>i.type=='workout'&&i.date>=addD(TD(),-6)).length;VA.say(esc(`You’ve logged ${n} workout${n==1?'':'s'} in the last 7 days.`));return}
  if(m=l.match(/(?:my )?weigh(?:t)?(?: is|ed)?\s*(\d+(?:\.\d+)?)/)){u();VA.ask(`Log weight ${m[1]} kg`,()=>{mk('body',{date:TD(),w:m[1]});VA.say('Weight logged.')});return}
  if(m=l.match(/(?:spent|paid)\s+(?:rs\.?|₹|\$)?\s*(\d+(?:\.\d+)?)\s*(?:rupees|rs|dollars)?\s*(?:on|for)?\s*(.*)$/)){u();const a=m[1],t=m[2].trim()||'Expense',c=guess(t);VA.ask(`Add expense ${cur()}${a} for ${t}, category ${c}`,()=>{mk('expense',{title:t,amt:a,cat:c,date:TD()});VA.say('Expense added.')});return}
  if(m=l.match(/^(?:i\s+)?(?:ate|had|eaten|log|add)\s+(.+?)\s+(\d+)\s*(?:kcal|calories|cal)\b(?:.*?(\d+)\s*g\s*protein)?(?:\s+(?:for|at)\s+(breakfast|lunch|dinner|snack))?/)){u();
    const meal=m[4]?m[4][0].toUpperCase()+m[4].slice(1):guessMeal();VA.ask(`Log ${m[1]}, ${m[2]} kcal, for ${meal}`,()=>{mk('meal',{title:m[1],kcal:m[2],p:m[3]||'',c:'',f:'',date:TD(),meal});VA.say('Food logged.')});return}
  if(m=l.match(/^(?:start|begin|log)\s+(?:a |an |my |the )?(.*?)\s*(?:workout|session|training|day)$/)){u();const n=m[1].trim(),key=Object.keys(F().tpl).find(k=>n&&k.toLowerCase().includes(n))||(n?n[0].toUpperCase()+n.slice(1):'Workout');
    VA.ask(`Start ${key} workout`,()=>{const w=startW(key);location.hash='workout';VA.say('Workout started.');setTimeout(()=>edit(w.id),300)});return}
  return R0(q)};
// ---------- home card, menus ----------
const H0=V_.home;V_.home=()=>{const M=meals(TD()),t=+T().kcal,w=S.items.find(i=>i.type=='workout'&&i.date==TD());
  return H0().replace('<div class="wg">',`<div class="card"><div class="top"><b>Body & money today</b><button class="chip" data-a="wrev">Weekly review</button></div><div class="m">${Math.round(sum(M,'kcal'))}${t?' / '+t:''} kcal · ${w?'workout: '+esc(w.title):'no workout logged'} · ${cur()}${Math.round(sum(S.items.filter(i=>i.type=='expense'&&i.date==TD()),'amt'))} spent</div></div><div class="wg">`)};
MORE.splice(1,0,['workout','Workout'],['diet','Diet & weight'],['money','Money']);
})();
