(()=>{'use strict';
const VERSION='v0.2',$=i=>document.getElementById(i),E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};
// ---- the user's own layer: key -> {v,t}. Newest wins, key by key, so two devices can change different items.
// trip = when the current trip started (older check marks don't count) · first = first use (oldest wins)
// s.<setup> · c.<item>.<sub> = rev checked, 0 = unchecked · h.<item> = hidden · n.<item> = note · u.<id> = own item {t,p} or null
//MERGE
let doc=lsGet('cfo.doc',{}),view=lsGet('cfo.view','mine'),fold=lsGet('cfo.fold',{}),open=new Set();
const val=(k,d)=>doc[k]?doc[k].v:d;
function set(k,v){const now=Date.now();if(!doc.first)doc.first={v:now,t:now};doc[k]={v,t:Math.max(now,(doc[k]?.t||0)+1)};lsSet('cfo.doc',doc);sync.soon()}
const on=k=>!!val('s.'+k,k==='mx')&&(k!=='dom'||!!val('s.mx',true));
const applies=w=>(w||[]).every(on),trip0=()=>val('trip',0);
const chk=k=>{const e=doc['c.'+k];return e&&e.t>=trip0()?+e.v||0:0};
const rev=i=>i.rev||1;const subs=i=>(i.subs||[['x','']]).filter(s=>!s[2]||on(s[2]));
const own=()=>Object.keys(doc).filter(k=>k.startsWith('u.')&&doc[k].v).map(k=>({id:k,own:1,p:doc[k].v.p,t:doc[k].v.t,k:doc[k].t})).sort((a,b)=>a.id<b.id?-1:1);
const desc=i=>{for(const k in i.sc||{})if(on(k))return i.sc[k];return i.s||''};
const hidden=i=>!!val('h.'+i.id,0);
const st=i=>{const v=subs(i).map(s=>chk(i.id+'.'+s[0])),done=v.every(x=>x>=rev(i)),stale=v.some(x=>x&&x<rev(i));return{done,stale,some:v.some(x=>x>=rev(i))}};
const all=()=>[...ITEMS,...own()];
// ---- dates: typed dd-mmm-yyyy (looser forms accepted), stored yyyy-mm-dd
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dmy=s=>{const[y,m,d]=s.split('-');return d+'-'+MON[m-1]+'-'+y},iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const add=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)},today=()=>iso(new Date());
function parseDay(s){
  s=String(s||'').toLowerCase().trim();if(!s)return'';let y,mo,d,m;
  if(m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s)){y=+m[1];mo=m[2]-1;d=+m[3]}
  else{
    s=s.replace(/^(sun|mon|tue|wed|thu|fri|sat)[a-z]*[\s,.]*/,'').replace(/(\d)(st|nd|rd|th)\b/g,'$1');
    if(m=/^(\d{1,2})[^a-z0-9]*([a-z]{3,})[^a-z0-9]*(\d{4}|\d{2})?$/.exec(s))m=[0,m[1],m[2],m[3]];
    else if(m=/^([a-z]{3,})[^a-z0-9]*(\d{1,2})(?:[^a-z0-9]+(\d{4}|\d{2}))?$/.exec(s))m=[0,m[2],m[1],m[3]];else return null;
    mo=['january','february','march','april','may','june','july','august','september','october','november','december'].findIndex(x=>x.startsWith(m[2])||(m[2]==='sept'&&x==='september'));if(mo<0)return null;
    d=+m[1];const n=new Date();n.setHours(0,0,0,0);y=m[3]?+m[3]+(m[3].length===2?2000:0):n.getFullYear()+(new Date(n.getFullYear(),mo,d)<n?1:0)}
  const t=new Date(y,mo,d,12);return t.getMonth()===mo&&t.getDate()===d?iso(t):null;
}
const due=p=>{const d=p.off&&val('s.'+p.off[0],'');return d?add(d,p.off[1]):''};
// ---- drawing
const chev='<span class="chev" aria-hidden="true">▼</span>';
function row(i,p){
  const s=st(i),na=!applies(i.when),hid=hidden(i),op=open.has(i.id),ss=subs(i),note=val('n.'+i.id,''),fresh=i.added&&Date.parse(i.added)>Math.max(trip0(),val('first',Date.now()));
  const tags=[i.opt&&'<span class="tag">optional</span>',i.rare&&'<span class="tag" title="Should have it, but it’s rarely if ever asked for">rarely asked for</span>',i.own&&'<span class="tag">yours</span>',fresh&&'<span class="tag hot">New</span>',na&&`<span class="tag">only if: ${E((i.when||[]).filter(w=>!on(w)).map(w=>TOGGLES.find(x=>x[0]===w)[1]).join(', '))}</span>`,hid&&'<span class="tag">hidden</span>'].filter(Boolean).join('');
  const go=i.go?`<a class="go1" href="${E(i.go[1])}"${/^tel:/.test(i.go[1])?'':' target="_blank" rel="noopener"'}>${E(i.go[0])}</a>`:'';
  return `<li class="it${s.done?' done':''}${s.stale?' stale':''}${na||hid?' dim':''}" id="i-${E(i.id)}">
<div class="ln"><label class="ck"><input type="checkbox" data-c="${E(i.id)}"${s.done?' checked':''}${!s.done&&s.some?' data-half="1"':''}><span class="tx"><span class="ti"><b>${E(i.t)}</b>${desc(i)?'<i>:</i>':''}</span> ${desc(i)?`<span class="ds">${E(desc(i))}</span>`:''}${tags}</span></label>${go}<button type="button" class="more${i.d||i.ver?'':' bare'}" data-o="${E(i.id)}" aria-expanded="${op}" aria-label="${op?'Close':'Open'} ${i.d?'details':'note'}: ${E(i.t)}">${chev}</button></div>
${i.subs&&ss.length>1?`<div class="subs">${ss.map(x=>`<label class="sb"><input type="checkbox" data-c="${E(i.id)}" data-s="${x[0]}"${chk(i.id+'.'+x[0])>=rev(i)?' checked':''}><span>${E(x[1])}</span></label>`).join('')}</div>`:''}
${s.stale?`<p class="chg">Changed ${dmy(i.revDate)}: ${E(i.revNote||'')} Please recheck.</p>`:''}
${!op&&note?`<p class="nt">${E(note)}</p>`:''}
${op?`<div class="det">${i.d?`<p>${i.d}</p>`:''}${i.ver?`<p class="fine">Checked against ${L(E(i.src[1]),E(i.src[0]))} on ${dmy(i.ver)}.</p>`:''}
<label class="nl">Your note<textarea data-n="${E(i.id)}" rows="2" maxlength="500">${E(note)}</textarea></label>
<button type="button" class="btn sm" ${i.own?`data-del="${E(i.id)}">Delete this item`:`data-h="${E(i.id)}">${hid?'Put back on my list':'Hide from my list'}`}</button></div>`:''}</li>`;
}
const mine=i=>applies(i.when)&&!hidden(i);
function draw(){
  const L0=all(),m=L0.filter(mine),dn=m.filter(i=>st(i).done).length,re=m.filter(i=>st(i).stale).length;
  $('cnt').innerHTML=`<b>${dn} of ${m.length}</b> done${re?` · <b class="am">${re} to recheck</b>`:''}`;$('barf').style.width=(m.length?100*dn/m.length:0)+'%';
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
  $('tg').innerHTML=TOGGLES.filter(t=>!t[2]||on(t[2])).map(t=>`<button type="button" class="pill" data-t="${t[0]}" aria-pressed="${on(t[0])}">${t[1]}</button>`).join('');
  const D=['dep','ret'].map(k=>val('s.'+k,'')),setup=[D.filter(Boolean).map(dmy).join(' to ')||'no dates yet',TOGGLES.filter(t=>on(t[0])).map(t=>t[1]).join(', ')].filter(Boolean).join(' · ');
  $('tripsub').textContent=setup;
  ['dep','ret'].forEach((k,n)=>{if(document.activeElement!==$(k))$(k).value=D[n]?dmy(D[n]):''});
  $('dwarn').textContent=D[0]&&D[1]&&D[1]<D[0]?'Your return is before your departure.':'';
  $('phases').innerHTML=PHASES.map((p,n)=>{
    const its=L0.filter(i=>i.p===p.id),a=its.filter(mine),d=a.filter(i=>st(i).done).length,shown=view==='all'?its:view==='todo'?a.filter(i=>!st(i).done||open.has(i.id)):a;
    const dd=due(p),late=dd&&d<a.length&&dd<today(),f=!!fold[p.id];let g='';
    return `<section class="step${f?' fold':''}" id="p-${p.id}"><button type="button" class="step-head" data-f="${p.id}" aria-expanded="${!f}"><span class="step-num">${n+2}</span>${chev}<h2>${p.t}</h2><span class="step-sub">${dd?`<span class="${late?'am':''}">${p.id==='two'?'by ':''}${dmy(dd)}</span> · `:''}${d===a.length&&a.length?'✓ all done':`${d} of ${a.length}`}</span></button>
<div class="bd">${p.hint?`<p class="hint">${p.hint}</p>`:''}<ul class="items${p.two?' two':''}">${shown.map(i=>{const h=i.g&&i.g!==g?`<li class="grp"><h3>${g=i.g}</h3></li>`:'';return h+row(i,p)}).join('')||`<li class="nil">${view==='todo'?'Nothing left to do here.':'Nothing here.'}</li>`}</ul>
<form class="addf" data-p="${p.id}"><input type="text" maxlength="120" placeholder="Add your own item" aria-label="Add your own item to ${p.t}"><button class="btn sm">Add</button></form></div></section>`}).join('');
  document.querySelectorAll('[data-half]').forEach(x=>x.indeterminate=true);
}
function redraw(sel){draw();if(sel)document.querySelector(sel)?.focus({preventScroll:true})}
let tm;const say=(t,undo)=>{$('toast').innerHTML=E(t)+(undo?' <button type="button" id="undo">Undo</button>':'');$('toast').hidden=false;if(undo)$('undo').onclick=()=>{undo();$('toast').hidden=true};clearTimeout(tm);tm=setTimeout(()=>$('toast').hidden=true,undo?8000:3000)};
document.addEventListener('change',e=>{const x=e.target,d=x.dataset;
  if(d.c){const i=all().find(z=>z.id===d.c);(d.s?[[d.s]]:subs(i)).forEach(s=>set('c.'+i.id+'.'+s[0],x.checked?rev(i):0));redraw(`[data-c="${CSS.escape(d.c)}"]${d.s?`[data-s="${d.s}"]`:':not([data-s])'}`)}
  if(d.n)set('n.'+d.n,x.value.trim());
  if(d.cal){if(x.value){set('s.'+d.cal,x.value);draw()}}
  if(x.id==='dep'||x.id==='ret'){const v=parseDay(x.value);$('h-'+x.id).textContent=v===null?'Type a date like 09-Jan-2027':'';if(v!==null){set('s.'+x.id,v);x.value=v?dmy(v):'';draw()}}
});
document.querySelectorAll('.cal input').forEach(d=>{d.addEventListener('pointerdown',()=>{d.value=val('s.'+d.dataset.cal,'')});d.addEventListener('click',()=>{try{d.showPicker()}catch{}})});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.o){open.has(d.o)?open.delete(d.o):open.add(d.o);redraw(`[data-o="${CSS.escape(d.o)}"]`)}
  if(d.f){fold[d.f]=!fold[d.f];lsSet('cfo.fold',fold);if(d.f==='trip'||d.f==='acct')foldFixed();else redraw(`[data-f="${d.f}"]`)}
  if(d.t){set('s.'+d.t,on(d.t)?0:1);redraw(`[data-t="${d.t}"]`)}
  if(d.view){view=d.view;lsSet('cfo.view',view);redraw(`[data-view="${view}"]`)}
  if(d.h){const h=hidden({id:d.h})?0:1;set('h.'+d.h,h);open.delete(d.h);draw();say(h?'Hidden. “Everything” shows it again.':'Back on your list.',()=>{set('h.'+d.h,h?0:1);draw()})}
  if(d.del){const old=doc[d.del].v;set(d.del,null);open.delete(d.del);draw();say('Deleted.',()=>{set(d.del,old);draw()})}
});
document.addEventListener('submit',e=>{const f=e.target;if(!f.classList.contains('addf'))return;e.preventDefault();const x=f.firstElementChild,t=x.value.trim();if(!t)return;
  set('u.'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),{t,p:f.dataset.p});redraw(`.addf[data-p="${f.dataset.p}"] input`)});
$('newtrip').onclick=()=>{const keep=structuredClone(doc);set('trip',Date.now());set('s.dep','');set('s.ret','');open.clear();draw();
  say('New trip started. Your setup, notes and own items are kept.',()=>{const n=Date.now()+1;['trip','s.dep','s.ret'].forEach(k=>doc[k]={v:keep[k]?keep[k].v:k==='trip'?0:'',t:n});lsSet('cfo.doc',doc);sync.soon();draw()})};
//PDF
function foldFixed(){['trip','acct'].forEach(k=>{const s=$('p-'+k);s.classList.toggle('fold',!!fold[k]);s.querySelector('[data-f]').setAttribute('aria-expanded',!fold[k])})}
$('disc').innerHTML=DISC.map(x=>`<li>${x}</li>`).join('');$('upd').textContent=dmy(UPDATED);$('ver').textContent=VERSION+' preview';

// ---- email sign-in and sync: App Conventions §8d, from Day's Flight Schedule V7.2 (request kept in localStorage,
// wait resumes after a reload, failed checks retried, another tab's session adopted)
const sync=(()=>{
  const K='cfo.sync',PK='cfo.signin.pending',FN='.netlify/functions/sync';
  let cfg=lsGet(K,{}),busy=false,again=false,timer,wt=null,err='',checking=false;
  const save=()=>lsSet(K,cfg),pd=()=>{const p=lsGet(PK,null);return p&&p.rid?p:null},msg=t=>{$('smsg').textContent=t||''};
  async function call(op,body){
    const c=new AbortController(),to=setTimeout(()=>c.abort(),15000);
    try{const r=await fetch(FN+'?op='+op,{method:'POST',signal:c.signal,cache:'no-store',headers:{'Content-Type':'application/json',...(cfg.session?{'X-Session':cfg.session}:{})},body:JSON.stringify(body||{})});
      let j={};try{j=await r.json()}catch{}
      if(!r.ok){const e=new Error(j.error||'HTTP '+r.status);e.status=r.status;throw e}return j}finally{clearTimeout(to)}}
  const stop=()=>{clearInterval(wt);wt=null;document.removeEventListener('visibilitychange',check)};
  const start=()=>{stop();wt=setInterval(check,3000);document.addEventListener('visibilitychange',check)};
  function adopt(){if(cfg.session)return false;const c=lsGet(K,{});if(!c.session)return false;cfg=c;stop();lsSet(PK,null);err='';doc=merge(doc,lsGet('cfo.doc',{}));msg('Signed in as '+cfg.email+'.');show();run();return true}
  window.addEventListener('storage',e=>{if(e.key===K)adopt();if(e.key==='cfo.doc'){doc=merge(doc,lsGet('cfo.doc',{}));calm()}});
  // don't redraw under someone who is typing
  function calm(){const a=document.activeElement;if(a&&/^(TEXTAREA|INPUT)$/.test(a.tagName)&&a.type!=='checkbox'&&a.closest('#phases,#p-trip'))a.addEventListener('blur',()=>setTimeout(draw,50),{once:true});else draw()}
  async function run(){
    if(!cfg.session)return true;if(busy){again=true;return true}
    busy=true;err='';show();let ok=true;
    try{const j=await call('sync',{doc}),before=JSON.stringify(doc);doc=merge(doc,j.doc);lsSet('cfo.doc',doc);cfg.last=Date.now();cfg.dirty=0;if(j.email)cfg.email=j.email;if(JSON.stringify(doc)!==before)calm()}
    catch(e){ok=false;cfg.dirty=1;if(e.status===401){cfg.session='';msg('You were signed out on this device. Sign in again to keep syncing; your checklist is safe here.')}else err=e.status?'server said '+e.status:navigator.onLine===false?'offline':'no connection'}
    save();busy=false;show();if(again){again=false;run()}return ok}
  function soon(){if(!cfg.session)return;cfg.dirty=1;save();clearTimeout(timer);timer=setTimeout(run,700)}
  const when=t=>{const d=new Date(t),h=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');return iso(d)===today()?h:dmy(iso(d))+' '+h};
  function show(){const inn=!!cfg.session,s=inn?(busy?'Syncing…':err?`Not synced (${err}); saved here`:cfg.last?'Synced '+when(cfg.last):'Signed in'):'Saved on this device only';
    $('dot').className=$('dot2').className='dot'+(inn?err?' err':' on':'');$('sst').textContent=s;$('stop').textContent=inn?s:s+' · Sign in';
    $('who').textContent=inn?cfg.email:'';$('sin').hidden=inn;$('sout').hidden=!inn;if(inn)$('otpr').hidden=true}
  async function signedIn(j){stop();lsSet(PK,null);cfg.session=j.session;cfg.email=j.email;cfg.dirty=1;err='';save();show();const ok=await run();msg('Signed in as '+cfg.email+(ok?'. Your checklist now follows you to every device you sign in on.':', but the server couldn’t be reached yet. It will retry.'))}
  async function send(){const email=$('em').value.trim();if(!email){msg('Enter your email address.');return $('em').focus()}
    $('send').disabled=true;try{const j=await call('signin',{email});$('otpr').hidden=false;$('otp').focus();msg('Sent to '+email+'. Tap the link in the email, or type the code here. This page signs itself in either way.');lsSet(PK,{rid:j.rid,email,exp:Date.now()+(j.minutes||30)*6e4});start()}catch(e){msg(e.status?e.message:'Couldn’t reach the server. Check your connection and try again.')}$('send').disabled=false}
  async function check(){if(adopt())return;const p=pd();if(!p||cfg.session){stop();return}
    if(document.visibilityState!=='visible'||checking)return;
    if(Date.now()>p.exp){stop();lsSet(PK,null);return msg('That sign-in email has expired. Send a new one.')}
    checking=true;try{const j=await call('waiting',{rid:p.rid});if(j.session)await signedIn(j)}catch(e){if(e.status===410||e.status===400){stop();lsSet(PK,null);msg(e.message)}}finally{checking=false}}
  async function verify(){try{await signedIn(await call('verify',{email:$('em').value.trim(),otp:$('otp').value}))}catch(e){msg(e.message)}}
  $('f-em').onsubmit=e=>{e.preventDefault();send()};$('f-otp').onsubmit=e=>{e.preventDefault();verify()};
  $('snow').onclick=run;
  $('sgo').onclick=async()=>{try{await call('signout')}catch{}cfg={email:cfg.email};save();err='';$('em').value=cfg.email||'';show();msg('Signed out on this device. Your checklist stays here.')};
  $('stop').onclick=()=>{fold.acct=false;lsSet('cfo.fold',fold);foldFixed();$('p-acct').scrollIntoView({behavior:'smooth',block:'start'});if(!cfg.session)$('em').focus({preventScroll:true})};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&cfg.session&&(cfg.dirty||Date.now()-(cfg.last||0)>15000))run()});
  setInterval(()=>{if(document.visibilityState==='visible'&&cfg.session&&Date.now()-(cfg.last||0)>55000)run()},60000);
  window.addEventListener('online',()=>{if(cfg.dirty)run()});
  window.addEventListener('hashchange',()=>{if(/^#s=/.test(location.hash))location.reload()});
  async function boot(){
    show();if(cfg.email)$('em').value=cfg.email;
    const m=/^#s=([a-z0-9]{16})\.([a-z0-9]{24})$/.exec(location.hash);
    if(m){try{history.replaceState(null,'',location.pathname+location.search)}catch{}fold.acct=false;foldFixed();
      try{await signedIn(await call('verify',{id:m[1],lt:m[2]}));msg('Signed in here too. If you asked from another browser or device, it signs itself in; you can close this one.')}catch(e){msg(e.message)}$('p-acct').scrollIntoView({block:'start'});return}
    const p=pd();if(p){if(cfg.session||Date.now()>p.exp)lsSet(PK,null);else{$('em').value=p.email;$('otpr').hidden=false;msg('Waiting for you to tap the link in the email sent to '+p.email+' (or type the code here). This page signs itself in.');start();check()}}
    if(cfg.session)run()}
  return{soon,boot}})();
foldFixed();draw();sync.boot();
if('serviceWorker'in navigator&&/\.netlify\.app$/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{});
fetch('https://tally.yuki.sh/counters/wamware/checklist-outside-usa',{method:'POST'}).catch(()=>{});
})();
