(()=>{'use strict';
const VERSION='v0.101',$=i=>document.getElementById(i),E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// ?new = practice copy: starts as a brand-new user every time, kept in memory only, with sign-in off, so the real checklist here and online is never read or changed
const FRESH=/[?&]new(=|&|$)/.test(location.search),mem={},LS=FRESH?{getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v},removeItem:k=>{delete mem[k]}}:null,store=()=>LS||localStorage;
const lsGet=(k,d)=>{try{const v=JSON.parse(store().getItem(k));return v??d}catch{return d}},lsSet=(k,v)=>{try{v==null?store().removeItem(k):store().setItem(k,JSON.stringify(v))}catch{}};
// ?test = features still being worked out (the AIU package, src/pkg.js), on top of the user's real checklist. Without it none of them show. ?new&test = both
const TEST=/[?&]test(=|&|$)/.test(location.search);   // for features still being worked out; none right now
// ---- the user's own layer: key -> {v,t}. Newest wins, key by key, so two devices can change different items.
// trip = when the first trip was last started over (older check marks don't count, except in the binder) · e.<item>.<sub> = expires yyyy-mm-dd · s.folder = cloud folder link · first = first use (oldest wins)
// Trips: the first one uses the plain keys below; every later one keeps its own setup, dates, checks and notes under t.<trip>.<key>.
// tr.<trip> = when it was made, null = deleted (tr.0 = the first). Shared by all trips: binder checks and notes, expirations, hidden lines, own items, folder link.
// s.<setup> · c.<item>.<sub> = rev checked, 0 = unchecked · h.<item> = hidden · n.<item> = note · u.<id> = own item {t,p} or null
//MERGE
let doc=lsGet('cfo.doc',{}),view=lsGet('cfo.view','mine'),fold=lsGet('cfo.fold',{}),open=new Set();
let cur=lsGet('cfo.cur',null);   // the trip open on this device
const BIND=new Set(ITEMS.filter(i=>i.p==='bind').map(i=>i.id)),inBind=id=>id.startsWith('u.')?doc[id]?.v?.p==='bind':BIND.has(id);
const K=k=>{if(cur==='0'||/^(first$|trip$|[ehu]\.|tr\.|s\.folder$|s\.(lopa|me|own|aiu|bn)\.)/.test(k))return k;const m=/^[cn]\.(u\.[a-z0-9]+|[^.]+)/.exec(k);return m&&inBind(m[1])?k:'t.'+cur+'.'+k};
const val=(k,d)=>{const e=doc[K(k)];return e?e.v:d};
const trips=()=>{const l=Object.keys(doc).filter(k=>/^tr\./.test(k)&&k!=='tr.0'&&doc[k].v).map(k=>k.slice(3));if(!doc['tr.0']||doc['tr.0'].v!==null||!l.length)l.unshift('0');
  const D=t=>[of(t,'s.dep'),of(t,'s.ret')||of(t,'s.dep')],past=t=>{const e=D(t)[1];return!!e&&e<today()},w=t=>(past(t)?'2':D(t)[0]?'0'+D(t)[0]:'1');
  return l.map(t=>({t,past:past(t),dep:D(t)[0]})).sort((a,b)=>w(a.t)<w(b.t)?-1:w(a.t)>w(b.t)?1:a.past?(a.dep<b.dep?1:-1):0)};
const of=(t,k)=>doc[t==='0'?k:'t.'+t+'.'+k]?.v||'';
const tname=t=>['s.dep','s.ret'].map(k=>of(t,k)).filter(Boolean).map(dmy).join(' to ')||'No dates yet';
function openTrip(t){const a=document.activeElement;if(a&&a!==document.body)a.blur();cur=t;lsSet('cfo.cur',t);open.clear()}   // blur first: a note being typed is saved to the trip it belongs to
function fixCur(){const l=trips();if(!l.some(x=>x.t===cur)){cur=l[0].t;lsSet('cfo.cur',cur)}}   // new device, or the open trip was deleted elsewhere: the next trip coming up
function set(k,v){k=K(k);const now=Date.now();if(!doc.first)doc.first={v:now,t:now};doc[k]={v,t:Math.max(now,(doc[k]?.t||0)+1)};lsSet('cfo.doc',doc);sync.soon()}
const on=k=>!!val('s.'+k,TOGGLES_ON.includes(k));
const applies=w=>(w||[]).every(on),trip0=()=>cur==='0'?val('trip',0):doc['tr.'+cur]?.v||0;
const kept=i=>!!PHASES.find(p=>p.id===i.p)?.keep,chk=(i,s)=>{if(i.exp&&ranOut(i,s))return 0;if(s==='pdf'&&i.id==='aiu')return aiuReady()||chk(i,'sent')?rev(i):0;const e=doc[K('c.'+i.id+'.'+s)];return e&&(kept(i)||cur!=='0'||e.t>=trip0())?+e.v||0:0};
const rev=i=>i.rev||1;const subs=i=>(i.subs||[['x','']]).filter(s=>!s[2]||on(s[2]));
const own=()=>Object.keys(doc).filter(k=>k.startsWith('u.')&&doc[k].v).map(k=>({id:k,own:1,exp:doc[k].v.p==='bind'?1:0,p:doc[k].v.p==='day'?'ret':doc[k].v.p,t:doc[k].v.t,k:doc[k].t})).sort((a,b)=>a.id<b.id?-1:1);
const desc=i=>{for(const k in i.sc||{})if(on(k))return i.sc[k];return i.s||''};
const hidden=i=>!!val('h.'+i.id,0);
const st=i=>{if(i.id==='b-aiu')return aiuSt(i);const v=subs(i).map(s=>chk(i,s[0])),done=v.every(x=>x>=rev(i)),stale=v.some(x=>x&&x<rev(i));return{done,stale,some:v.some(x=>x>=rev(i))}};
const aoeCode=c=>{c=String(c||'').toUpperCase().trim();return/^[A-Z]{3}$/.test(c)?'K'+c:/^[A-Z0-9]{3,4}$/.test(c)?c:''};
const alt=i=>{const x=alt0(i);return on('ca')&&(x.cd||x.need)?{...x,d:[x.d,x.cd].filter(Boolean).join(' '),rare:x.need?0:x.rare}:x};
const alt0=i=>{if(i.id==='b-aiu')return aiuItem(i);if(i.id==='aoe'&&maoe())return{...i,s:maoe()+': phone or WhatsApp',go2:['AFAC at '+maoe(),AFAC+'#'+maoe()]};if(i.aoe&&val('s.aoe','')){const c=val('s.aoe');return{...i,s:c+': phone or email',go:[c+' fact sheet',CBPFS+'?field_airport_code_value='+encodeURIComponent(c)]}}for(const k in i.alt||{})if(on(k))return{...i,...i.alt[k]};return i};
// BasicMed on and Canada only: the BasicMed line is out. FAA Medical Certificate (b-fmed) has its own check and date, so BasicMed's never pass for it.
const all=()=>[...ITEMS.filter(i=>i.id!=='b-med'||!(on('bmed')&&on('ca')&&!on('mx'))).map(alt),...own()].sort((a,b)=>(a.day||0)-(b.day||0));   // same-day items go after the day-before ones
// the subheading in a section with days; its date turns amber when something under it is left undone and the day has passed
const dayOf=(i,p)=>{const v=due(p);return{t:p.days[i.day?1:0],d:v&&i.day?add(v,1):v}};
// "Changes for Canada", at the top of the binder
function caBox(l){const m=new Map();l.filter(i=>i.cn&&mine(i)).forEach(i=>m.set(i.cn,[...m.get(i.cn)||[],i]));
  return!on('ca')||!m.size?'':`<div class="cabox"><p><b>Changes for Canada</b> <span>Tap one to open it.</span></p><ul>${[...m].map(([t,v])=>`<li>${v.map(i=>`<button type="button" class="lnk go" data-go="${E(i.id)}">${E(i.t)}</button>`).join(', ')}: ${E(t)}</li>`).join('')}</ul></div>`}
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
// ---- expiration dates (binder): flagged when they run out before the trip ends
const exps=i=>!i.exp?[]:(i.exp==='subs'?subs(i):[['x','']]).map(s=>{const v=val('e.'+i.id+'.'+s[0],''),R=val('s.ret',''),D=R||val('s.dep',''),over=!!D&&D<today(),gone=v&&v<today()&&!over,bad=!!v&&(gone||(!!D&&v<D));
  return{k:'e.'+i.id+'.'+s[0],s:s[0],l:s[1]&&subs(i).length>1?s[1]:'',v,bad,m:!v?'':(gone?(i.due?'Was due ':'Expired ')+dmy(v):(i.due?'Due ':'Expires ')+dmy(v)+(bad?', before you '+(R?'return':'depart'):''))}});
const lapse=i=>exps(i).some(x=>x.bad);
// a binder check doesn't count for a trip that the item won't last through. The stored check stays, so it still counts for an earlier trip.
const ranOut=(i,s)=>exps(i).some(x=>x.bad&&(i.exp!=='subs'||x.s===s));
// renewed: a new date for something that had run out asks for a fresh check, because the copy in the binder is the old one
function setDay(k,v){const m=/^e\.(.+)\.([a-z]+)$/.exec(k),i=m&&all().find(z=>z.id===m[1]),was=i&&ranOut(i,m[2]);set(k,v);if(m?.[1]==='b-pexp'){const o=bnOv('b-pexp',m[2]);if(val(o,''))set(o,'');if(!v)set('c.b-pexp.'+m[2],0);return pexpOn()}if(!was||ranOut(i,m[2]))return;if(m[1]==='b-aiu')set('s.aiu.folio','');
  const l=(i.exp==='subs'?[[m[2]]]:i.subs||[['x']]).map(s=>'c.'+i.id+'.'+s[0]).filter(c=>val(c,0));l.forEach(c=>set(c,0));if(l.length)say('Date saved. Check it off again once the new copy is in your folder.')}
// Passport Expiration is only a date, so a date that lasts through the trip checks it off. The pilot's own uncheck stays until the date changes
function pexpOn(){const i=all().find(z=>z.id==='b-pexp');if(i)subs(i).forEach(s=>{if(val('e.b-pexp.'+s[0],'')&&!ranOut(i,s[0])&&!chk(i,s[0])&&val(bnOv('b-pexp',s[0]),'')!=='off')set('c.b-pexp.'+s[0],rev(i))})}
// what runs out before the open trip ends; null = no trip to check (no dates, over, or dates the wrong way round)
function flags(){const d=val('s.dep',''),R=val('s.ret','')||d;if(!R||R<today()||d>R)return null;const list=[],none=[];
  all().filter(i=>i.exp&&mine(i)&&kept(i)).forEach(i=>exps(i).forEach(x=>{const n=i.t+(x.l?` (${x.l})`:'');if(!x.v)none.push({id:i.id,k:x.k,n});else if(x.bad)list.push({id:i.id,k:x.k,n,d:x.v,due:i.due?1:0,m:x.m})}));
  return{dep:d,ret:R,list,none,sig:list.map(x=>x.k+'='+x.d).sort().join()}}
const mailed=f=>!!f.sig&&lsGet('cfo.flag',{})[cur]===f.sig;
const dateF=(k,v,l)=>`<div class="df"><label>${l}<span class="datef"><input type="text" data-date="${k}" value="${v?dmy(v):''}" autocomplete="off" placeholder="dd-mmm-yyyy"><span class="cal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg><input type="date" data-cal="${k}" tabindex="-1" aria-label="Pick a date: ${l}"></span></span></label><span class="err" role="status"></span></div>`;
// a redraw waits until the finger or mouse is up, so the tap that ended an edit isn't lost, and until typing ends
let down=false;document.addEventListener('pointerdown',()=>down=true,true);['pointerup','pointercancel'].forEach(e=>document.addEventListener(e,()=>down=false,true));
const later=f=>{if(!down)return setTimeout(f,0);let ran=0;const go=()=>{if(!ran++)setTimeout(f,30)};document.addEventListener('pointerup',go,{once:true});document.addEventListener('pointercancel',go,{once:true})};
// a text box that hasn't been typed in doesn't hold up the redraw: it's drawn again and the cursor put back. Not on iPhone and iPad, where that could drop the keyboard
function calmIn(a){if(iOS||!a.closest('#binder,#phases')||/^(usaoe|maoe2?)$/.test(a.id)||a.value!==a.defaultValue)return false;const d=a.dataset,q=a.id?'#'+a.id:d.n?`[data-n="${CSS.escape(d.n)}"]`:d.date?`[data-date="${CSS.escape(d.date)}"]`:a.closest('.addf')?`.addf[data-p="${a.closest('.addf').dataset.p}"] input`:'';if(!q)return false;const p=[a.selectionStart,a.selectionEnd];draw();const b=document.querySelector(q);b?.focus({preventScroll:true});try{b?.setSelectionRange(...p)}catch{}return true}
function calm(){const a=document.activeElement;if(a&&/^(TEXTAREA|INPUT)$/.test(a.tagName)&&a.type!=='checkbox'&&calmIn(a))return;if(a&&/^(TEXTAREA|INPUT)$/.test(a.tagName)&&a.type!=='checkbox'&&a.closest('#binder,#phases,#p-trip'))a.addEventListener('blur',()=>later(calm),{once:true});else draw()}
let folderEdit=false,folderTx=null,ready=false;
// ---- drawing
// what the Binder's badges mean: only the ones in use on this trip
// clicking only in cloud, rarely asked for or optional hides those e-Binder lines on this device (fold.hb). It only changes what's shown: counts, PDFs and the AIU don't change,
// and a line that is open, expiring or due for a recheck stays
const HB={ec:'only in cloud',rare:'rarely asked for',opt:'optional'},hbOff=k=>!!fold.hb?.[k],hbHid=i=>kept(i)&&Object.keys(HB).some(k=>i[k]&&hbOff(k))&&!open.has(i.id)&&!lapse(i)&&!st(i).stale;
const hbTag=(k,c='')=>`<button type="button" class="tgb" data-hb="${k}" aria-pressed="${hbOff(k)}" aria-label="${hbOff(k)?'Show':'Hide'} lines marked ${HB[k]}" title="${hbOff(k)?'Show':'Hide'} these lines"><span class="tag${c}">${HB[k]}</span>${hbOff(k)?'<span class="hbx" aria-hidden="true">×</span>':''}</button>`;
const hbBar=its=>{const K=Object.keys(HB).filter(k=>hbOff(k)&&its.some(i=>i[k])),n=its.filter(hbHid).length;return K.length?`<p class="hbar"><span>${n} line${n===1?'':'s'} hidden:</span>${K.map(k=>hbTag(k,k==='ec'?' ec':'')).join('')}</p>`:''};
function legend(its){const r=(c,t,d,y,k)=>y?`<tr><th scope="row">${k?hbTag(k,c):`<span class="tag${c}">${t}</span>`}</th><td>${d}</td></tr>`:'';
  return`<details class="lgd" id="lgd"${fold.lgd===false?'':' open'}><summary>What the badges mean</summary><table><tbody>${r(' af','AFAC','Goes in the PDF you email AFAC, for both your AIU application and your Enhanced AFAC Flight Plan.',on('mx')&&its.some(i=>AFD.includes(i.id)))}${r(' ec','only in cloud','Unlikely that a paper copy will be requested. Download it to your phone or iPad, or make it available offline, before you go, so it opens without a signal.',its.some(i=>i.ec),'ec')}${r('','rarely asked for','You should have it, but you’ll seldom if ever be asked to show it.',its.some(i=>i.rare),'rare')}${r('','optional','Your call, or only if it applies to you.',its.some(i=>i.opt),'opt')}${r(' can','Canada','Canada has its own rule for this one. Open the arrow to read it.',on('ca')&&its.some(i=>i.cn))}</tbody></table>${its.some(i=>i.ec||i.rare||i.opt)?'<p class="hint">Click <b>only in cloud</b>, <b>rarely asked for</b> or <b>optional</b> to hide those lines. Click its red × to bring them back. Hidden lines still count, and still print.</p>':''}<p class="hint">We suggest paper copies of everything except the items marked only in cloud. Which ones you carry is up to you.</p></details>`}
const chev='<span class="chev" aria-hidden="true">▼</span>';
function row(i,p){
  const s=st(i),na=!applies(i.when),hid=hidden(i)||hbHid(i),op=open.has(i.id),ss=subs(i),note=val('n.'+i.id,''),fresh=i.added&&Date.parse(i.added)>Math.max(trip0(),val('first',Date.now()));
  const tags=[on('mx')&&AFD.includes(i.id)&&'<span class="tag af">AFAC</span>',on('ca')&&i.cn&&'<span class="tag can">Canada</span>',i.opt&&'<span class="tag">optional</span>',i.rare&&'<span class="tag" title="Should have it, but it’s rarely if ever asked for">rarely asked for</span>',i.ec&&'<span class="tag ec" title="Unlikely that a paper copy will be requested">only in cloud</span>',i.own&&'<span class="tag">yours</span>',fresh&&!s.done&&'<span class="tag hot">New</span>',na&&`<span class="tag">only if: ${E((i.when||[]).filter(w=>!on(w)).map(w=>TOGGLES.find(x=>x[0]===w)[1]).join(', '))}</span>`,hid&&'<span class="tag">hidden</span>'].filter(Boolean).join('');
  const lk=g=>g&&g[1][0]==='#'?`<button type="button" class="go1 gb" data-form="${g[1].slice(1)}">${E(g[0])}</button>`:g?`<a class="go1" href="${E(g[1])}"${/^tel:/.test(g[1])?'':' target="_blank" rel="noopener"'}>${E(g[0])}</a>`:'',go=i.id==='aiu'&&aiuMode()!=='have'?'':i.row?`<span class="gos">${lk(i.go)}${lk(i.go2)}</span>`:lk(i.go);
  return `<li class="it${bnRes?.hot.has(i.id)?' hot':''}${s.done?' done':''}${s.stale||lapse(i)?' stale':''}${na||hid?' dim':''}" id="i-${E(i.id)}">
<div class="ln"><label class="ck"><input type="checkbox" data-c="${E(i.id)}"${s.done?' checked':''}${!s.done&&s.some?' data-half="1"':''}><span class="tx${i.ec?' ecx':''}"><span class="ti"><b>${E(i.t)}</b>${desc(i)?'<i>:</i>':''}</span> ${desc(i)?`<span class="ds">${E(desc(i))}</span>`:''}${tags}</span></label>${go}<button type="button" class="more${i.d||i.ver||i.exp?'':' bare'}" data-o="${E(i.id)}" aria-expanded="${op}" aria-label="${op?'Close':'Open'} ${i.d||i.exp?'details':'note'}: ${E(i.t)}">${chev}</button></div>
${i.subs&&ss.length>1?`<div class="subs">${ss.map(x=>`<label class="sb"><input type="checkbox" data-c="${E(i.id)}" data-s="${x[0]}"${chk(i,x[0])>=rev(i)?' checked':''}><span>${E(x[1])}</span></label>`).join('')}</div>`:''}
${s.stale?`<p class="chg">Changed ${dmy(i.revDate)}: ${E(i.revNote||'')} Please recheck.</p>`:''}
${exps(i).filter(x=>x.v).map(x=>`<p class="${x.bad?'chg':'exd'}">${x.l?x.l+': ':''}${x.m}</p>`).join('')}
${i.id==='b-aiu'?aiuTell(i):i.id==='aiu'?pkBox(i):''}${i.id==='b-pexp'&&!op?exps(i).filter(x=>!x.v).map(x=>`<p class="adl"><button type="button" class="lnk go" data-go="b-pexp" data-k="${x.k}">Enter the ${x.l?E(x.l.toLowerCase())+'’s ':''}date</button></p>`).join(''):''}${bnLine(i)}${adLine(i,op)}${!op&&note?`<p class="nt">${E(note)}</p>`:''}
${op?`<div class="det">${i.d?`<p>${i.d}</p>`:''}${i.ver?`<p class="fine">Checked against ${L(E(i.src[1]),E(i.src[0]))} on ${dmy(i.ver)}.</p>`:''}
${i.exp?`<div class="dates">${exps(i).map(x=>dateF(x.k,x.v,(i.xl||'Expires')+(x.l?' ('+x.l+')':''))).join('')}</div>`:''}
${i.id==='b-aiu'?aiuMore():''}${i.id==='aoe'?maoeF('maoe2'):''}${i.aoe?`<label class="nl aoe">Your US AOE, for its fact sheet link<span><input type="text" id="usaoe" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="US arrival airport" value="${E(val('s.aoe',''))}"></span></label>`:''}
<label class="nl">Your note<textarea data-n="${E(i.id)}" rows="2" maxlength="500">${E(note)}</textarea></label>
<button type="button" class="btn sm" ${i.own?`data-del="${E(i.id)}">Delete this item`:`data-h="${E(i.id)}">${hid?'Put back on my list':'Hide from my list'}`}</button></div>`:''}</li>`;
}
// with an AIU that lasts through the trip there's nothing to apply for, unless this trip already did
const mine=i=>applies(i.when)&&!hidden(i)&&!(i.id==='b-aiu'&&aiuMode()==='apply')&&!(i.id==='aiu'&&aiuOk()&&!chk(i,'sent')&&!chk(i,'conf'));
// shown on the list, though not counted, while there's no permit that covers this trip
const aiuRow=i=>i.id==='b-aiu'&&applies(i.when)&&!hidden(i);
let gsReady=false;
function draw(){
  if(gsReady)setTimeout(gsDraw,0);   // the Getting Started note
  fixCur();pexpOn();
  const L0=all(),B=L0.filter(i=>mine(i)&&kept(i)),bd=B.filter(i=>st(i).done).length,bx=B.filter(lapse).length,m=L0.filter(i=>mine(i)&&!kept(i)),dn=m.filter(i=>st(i).done).length,re=L0.filter(i=>mine(i)&&st(i).stale).length;
  $('cnt').innerHTML=`Trip <b>${dn} of ${m.length}</b> · e-Binder <b>${bd} of ${B.length}</b>${bx?` · <b class="am">${bx} expiring</b>`:''}${re?` · <b class="am">${re} to recheck</b>`:''}`;$('barf').style.width=(m.length?100*dn/m.length:0)+'%';
  foldLbl();document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
  $('tg').innerHTML=TOGGLES.filter(t=>!t[2]||on(t[2])).map(t=>`<button type="button" class="pill" data-t="${t[0]}" aria-pressed="${on(t[0])}">${t[1]}</button>`).join('');
  const D=['dep','ret'].map(k=>val('s.'+k,'')),setup=[D.filter(Boolean).map(dmy).join(' to ')||'no dates yet',TOGGLES.filter(t=>on(t[0])).map(t=>t[1]).join(', ')].filter(Boolean).join(' · ');
  $('tripsub').textContent=setup;
  ['dep','ret'].forEach((k,n)=>{if(document.activeElement!==$(k))$(k).value=D[n]?dmy(D[n]):''});
  const tr=trips();$('trips').hidden=$('deltrip').hidden=tr.length<2;
  $('triplist').innerHTML=tr.map(x=>`<button type="button" class="pill" data-trip="${x.t}" aria-pressed="${x.t===cur}">${E(tname(x.t))}${x.past?' (past)':''}</button>`).join('');
  const fl=flags(),fh=!fl||(!fl.list.length&&!fl.none.length)?'':(fl.list.length?`<p class="am"><b>${fl.list.length===1?'1 e-Binder item runs':fl.list.length+' e-Binder items run'} out before this trip ends</b></p><ul>${fl.list.map(x=>`<li><button type="button" class="lnk am" data-go="${E(x.id)}" data-k="${E(x.k)}">${E(x.n)}</button>: ${E(x.m)}</li>`).join('')}</ul><p class="hint">${sync.inn()?mailed(fl)?'We emailed you this list.':'We’ll email you this list shortly.':'Sign in below and we’ll email you this list too.'}</p>`:'')+(fl.none.length?`<p class="hint">${fl.none.length===1?'1 e-Binder item has':fl.none.length+' e-Binder items have'} no expiration date yet, so ${fl.none.length===1?'it isn’t':'they aren’t'} checked against this trip. Tap to add ${fl.none.length===1?'it':'one'}: ${fl.none.map(x=>`<button type="button" class="lnk go" data-go="${E(x.id)}" data-k="${E(x.k)}">${E(x.n)}</button>`).join(', ')}</p>`:'');
  if($('flags').dataset.h!==fh){$('flags').dataset.h=fh;$('flags').innerHTML=fh}$('flags').className=fl&&fl.list.length?'flags hot':'flags';
  $('tapwhat').innerHTML=isNew()?'<b>First, tap what applies.</b> Your e-Binder and the lists below adjust.':'Tap what applies. The list below adjusts.';
  $('cwarn').hidden=!(on('ca')&&on('bmed'));
  $('dwarn').textContent=D[0]&&D[1]&&D[1]<D[0]?'Your return is before your departure.':'';
  const F=val('s.folder',''),STD=()=>`<div class="folder">${F&&!folderEdit?`<a class="btn primary" href="${E(F)}" target="_blank" rel="noopener">Open my cloud folder</a><button type="button" class="btn" id="fedit">Change</button>`:`<label class="nl">Your cloud folder’s link (Google Drive, iCloud, Dropbox…)<input type="text" id="folder" inputmode="url" autocapitalize="off" spellcheck="false" autocomplete="off" maxlength="480" placeholder="https://…" value="${E(folderTx??F)}"></label><span class="btns"><button type="button" class="btn primary" id="fsave">Save</button>${folderEdit?'<button type="button" class="btn" id="fcan">Cancel</button>':''}</span><span class="err" id="ferr" role="status"></span>`}</div>`,intro=`${bnNews()}${pkCan||pkLook()?pkFolderUi(STD(),F):`<div class="pkfo"><p class="pkft"><b>Your documents</b></p><p>${pkCloud}</p><p>To add a document from here, tap <b>Add</b> on its line below.${F?'':' Paste your subfolder’s web link here, and a button will open it.'}</p>${STD()}${adList()}<p class="hint"><button type="button" class="lnk go" data-dev="1">What your computer does, and what this device does</button></p></div>`}
<p class="hint">Your checkmarks carry over to each new trip, except for anything that runs out before that trip ends.</p>`;
  const html=PHASES.map((p,n)=>{
    let shown;const its=L0.filter(i=>i.p===p.id),a=its.filter(mine),d=a.filter(i=>st(i).done).length;shown=view==='all'?its:view==='todo'?its.filter(i=>mine(i)&&!st(i).done||(mine(i)||aiuRow(i))&&(open.has(i.id)||lapse(i))):its.filter(i=>mine(i)||aiuRow(i));if(view!=='all')shown=shown.filter(i=>!hbHid(i));
    const d0=due(p),dd=p.days&&d0?add(d0,1):d0,lateD=k=>d0&&a.some(i=>!i.day===!k&&!st(i).done)&&(k?dd:d0)<today(),late=p.days?lateD(0)||lateD(1):dd&&d<a.length&&dd<today(),f=folded(p.id),x=p.keep?a.filter(lapse).length:0;let g='';
    return `<section class="step${f?' fold':''}" id="p-${p.id}"><button type="button" class="step-head" data-f="${p.id}" aria-expanded="${!f}">${p.keep?'<svg class="fic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h6l2 2h10v11H3z"/></svg>':`<span class="step-num">${n+1}</span>`}${chev}<h2>${p.t}</h2><span class="step-sub">${dd?`<span class="${late?'am':''}">${p.id==='two'?'by ':''}${dmy(dd)}</span> · `:''}${d===a.length&&a.length?p.keep?'✓ all ready':'✓ all done':`${d} of ${a.length}${p.keep?' ready':''}`}${x?` · ${x} expiring`:''}${p.id==='two'&&on('mx')?aiuSub():''}</span>${p.keep&&f&&d<a.length?`<span class="cta${fold.bind===undefined?' pulse':''}">${d?'Open to continue':'Open to get started'}</span>`:''}</button>${p.keep?`<p class="lead">${isNew()?'<b>Set up your trip below, then start here.</b> ':f&&!d?'<b>Start here.</b> ':''}<b>It’s all about the documents.</b> Collect them in your e-Binder, and everything flows from there: ${on('mx')?'your AIU application, your Enhanced AFAC Flight Plans and ':''}your paper copies. A checkmark means the document is <b>current</b>, and <b>in your folder</b>.</p>`:''}
<div class="bd">${p.keep?intro+caBox(its)+legend(its.filter(mine)):''}${p.hint?`<p class="hint">${p.hint}</p>`:''}${p.keep?hbBar(a):''}<ul class="items${p.two?' two':''}">${shown.map(i=>{const y=p.days&&dayOf(i,p),G=y?y.t:i.g,h=G&&G!==g?`<li class="grp"><h3>${g=G}${y&&y.d?` <span class="${lateD(i.day)?'am':'gd'}">${dmy(y.d)}</span>`:''}</h3></li>`:'';return h+row(i,p)}).join('')||`<li class="nil">${view==='todo'?'Nothing left to do here.':'Nothing here.'}</li>`}</ul>
<form class="addf" data-p="${p.id}"><input type="text" maxlength="120" placeholder="Add your own item" aria-label="Add your own item to ${p.t}"><button class="btn sm">Add</button></form>${p.keep?bnClrUi():''}</div></section>`});$('binder').innerHTML=html[0];$('phases').innerHTML=html.slice(1).join('');
  aoeField();maoeFields();
  document.querySelectorAll('[data-half]').forEach(x=>x.indeterminate=true);
}
// nothing set, dated or checked yet: the wording sends a newcomer to Your trip first, because the binder depends on it
const isNew=()=>!Object.keys(doc).some(k=>/^(t\.[^.]+\.)?[sceu]\./.test(k)||k.startsWith('tr.'));
const folded=k=>fold[k]??k!=='trip';   // first visit: only Your trip is open, because the list depends on it
// before v0.49 only the binder started closed: someone who had already opened or closed a section keeps the rest open
if(Object.keys(fold).length&&!fold.v)['trip','prep','two','eve','ret','bring','acct'].forEach(k=>fold[k]??=false);fold.v=1;
// the shared airport field (App Conventions §3j); without it (offline), a typed code still works
const setAoe=c=>{c=aoeCode(c);if(c!==val('s.aoe','')){set('s.aoe',c);later(calm)}};
function aoeField(){const x=$('usaoe');if(x&&window.GGPAirport&&!x.dataset.on){x.dataset.on=1;GGPAirport.attach(x,{label:'US arrival airport',get:()=>val('s.aoe',''),set:c=>setAoe(c),filter:r=>r.country==='US',afac:false})}}
function redraw(sel){draw();if(sel)document.querySelector(sel)?.focus({preventScroll:true})}
let tm;const say=(t,undo)=>{$('toast').innerHTML=E(t)+(undo?' <button type="button" id="undo">Undo</button>':'');$('toast').hidden=false;if(undo)$('undo').onclick=()=>{undo();$('toast').hidden=true};clearTimeout(tm);tm=setTimeout(()=>$('toast').hidden=true,undo?8000:Math.max(3000,t.length*65))};
document.addEventListener('change',e=>{const x=e.target,d=x.dataset;
  if(d.c){const i=all().find(z=>z.id===d.c);const ss=d.s?[[d.s]]:subs(i),nod=s=>i.id==='b-pexp'&&!val('e.b-pexp.'+s[0],''),out=x.checked&&i.exp?ss.filter(s=>ranOut(i,s[0])||nod(s)):[];ss.filter(s=>!out.includes(s)).forEach(s=>{if(s[0]==='pdf')return(x.checked||d.s)&&aiuTick(x.checked);set('c.'+i.id+'.'+s[0],x.checked?rev(i):0);if(kept(i))bnHand(i,s[0],x.checked)});if(d.c==='aiu'&&(!d.s||d.s==='sent'))set('s.pkg.to',x.checked?maoe():'');
    if(out.length){open.add(i.id);draw();document.querySelector(`[data-date="e.${CSS.escape(i.id)}.${i.exp==='subs'?out[0][0]:'x'}"]`)?.focus({preventScroll:true});say(out.some(nod)?'Enter the expiration date, and it checks itself off.':'This runs out before the trip ends. Enter the new date first.')}
    else redraw(`[data-c="${CSS.escape(d.c)}"]${d.s?`[data-s="${d.s}"]`:':not([data-s])'}`)}
  if(d.n)set('n.'+d.n,x.value.trim());
  if(d.cal){setDay(d.cal,x.value);draw()}
  if(d.date){const v=parseDay(x.value);x.closest('.df').querySelector('.err').textContent=v===null?'Type a date like 09-Jan-2027':'';if(v!==null){setDay(d.date,v);x.value=v?dmy(v):'';later(calm)}}
  if(x.classList.contains('maoe')&&!x.dataset.on){x.value=mxCode(x.value);setMaoe(x.value)}
  if(x.id==='usaoe'&&!x.dataset.on){x.value=aoeCode(x.value);setAoe(x.value)}
});
// a finish date's calendar starts at its start date, so it opens on that month and earlier days can't be picked. Typing still takes any date.
const FROM={'s.ret':'s.dep','s.own.d2':'s.own.d1'};
document.addEventListener('pointerdown',e=>{const d=e.target,k=d.dataset?.cal;if(!k)return;const lo=FROM[k]?val(FROM[k],''):'',v=val(k,'');if(lo)d.min=lo;else d.removeAttribute('min');d.value=lo&&v<lo?'':v;d.seed='';
  if(iOS&&!d.value&&lo>today())d.value=d.seed=lo});
// iPhone and iPad ignore min and open on today, so the calendar is given the start date to open on. Closed without picking another day = that day, as iOS does with today.
document.addEventListener('change',e=>{e.target.seed=''},true);
document.addEventListener('focusout',e=>{const d=e.target,s=d.seed;if(!s)return;d.seed='';if(d.value===s)d.dispatchEvent(new Event('change',{bubbles:true}))});
// computer, phone and iPad: the whole story from its link; a short one, once, when a phone or iPad first opens the e-Binder
// the phone's folder link: saved by its button or Enter, whether or not it changed. What's typed survives a redraw until then
function folderSave(){const x=$('folder'),v=x.value.trim(),was=val('s.folder','');if(v&&!/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i.test(v)){$('ferr').textContent='Paste the whole link, starting with https://';return x.focus()}
  set('s.folder',v);lsSet('cfo.fl',null);folderEdit=false;folderTx=null;draw();say(v?'Saved ✓':was?'Link removed.':'There’s no link to save yet.')}
document.addEventListener('input',e=>{if(e.target.id==='folder')folderTx=e.target.value});
document.addEventListener('keydown',e=>{if(e.target.id==='folder'&&e.key==='Enter'){e.preventDefault();folderSave()}});
const isPhone=()=>iOS||/Android/i.test(navigator.userAgent);
function devShow(brief){const D=$('f-dev'),S=D.querySelector('.dsc');D.classList.toggle('brief',brief);$('dev-all').hidden=!brief;$('dev-ok').textContent=brief?'Got it':'Done';$('dev-si').hidden=!isPhone()||sync.inn();if(!D.open)D.showModal();S.scrollTop=0;S.hint?.()}
const devFirst=()=>{if(isPhone()&&!lsGet('cfo.dev',0)&&!$('f-dev').open)devShow(true)};
$('f-dev').addEventListener('close',()=>lsSet('cfo.dev',1));$('dev-x').onclick=()=>$('f-dev').close();
document.addEventListener('click',e=>{const k=e.target.closest?.('[data-dev]')?.dataset.dev;if(!k)return;if(k==='1')return devShow(false);if(k==='all')return devShow(false);$('f-dev').close();if(k==='in')$('stop').click()});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-hb]');if(!b)return;const k=b.dataset.hb,bar=!!b.closest('.hbar'),o=!hbOff(k);if(o)all().forEach(i=>{if(kept(i)&&i[k])open.delete(i.id)});fold.hb={...fold.hb,[k]:o?1:0};lsSet('cfo.fold',fold);const y=b.getBoundingClientRect().top;draw();const q=document.querySelector(`${bar?'.hbar':'.lgd'} [data-hb="${k}"]`)||document.querySelector(`.lgd [data-hb="${k}"]`);if(q?.checkVisibility?.()){if(!bar)scrollBy(0,q.getBoundingClientRect().top-y);q.focus({preventScroll:true})}});
document.addEventListener('click',e=>{const d=e.target;if(d.dataset?.cal)try{d.showPicker()}catch{}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.o){open.has(d.o)?open.delete(d.o):open.add(d.o);redraw(`[data-o="${CSS.escape(d.o)}"]`)}
  if(d.f){fold[d.f]=!folded(d.f);lsSet('cfo.fold',fold);if(d.f==='trip'||d.f==='acct')foldFixed();else redraw(`[data-f="${d.f}"]`)}
  if(d.trip&&d.trip!==cur){openTrip(d.trip);redraw(`[data-trip="${d.trip}"]`);say('Trip: '+tname(cur)+'.')}
  if(d.go){fold.bind=false;lsSet('cfo.fold',fold);open.add(d.go);draw();const x=document.getElementById('i-'+d.go);x?.scrollIntoView({behavior:'smooth',block:'center'});(x?.querySelector(`[data-date="${d.k}"]`)||x?.querySelector('[data-date]'))?.focus({preventScroll:true})}
  if(d.form)formOpen(d.form,b);
  if(b.id==='fedit'){folderEdit=true;folderTx=null;redraw('#folder')}if(b.id==='fcan'){folderEdit=false;folderTx=null;redraw('#fedit')}if(b.id==='fsave')folderSave();
  if(d.t){set('s.'+d.t,on(d.t)?0:1);redraw(`[data-t="${d.t}"]`)}
  if(d.view){view=d.view;lsSet('cfo.view',view);redraw(`[data-view="${view}"]`)}
  if(d.h){const h=hidden({id:d.h})?0:1;set('h.'+d.h,h);open.delete(d.h);draw();say(h?'Hidden. “Everything” shows it again.':'Back on your list.',()=>{set('h.'+d.h,h?0:1);draw()})}
  if(d.del){const old=doc[d.del].v;set(d.del,null);open.delete(d.del);draw();say('Deleted.',()=>{set(d.del,old);draw()})}
});
document.addEventListener('submit',e=>{const f=e.target;if(!f.classList.contains('addf'))return;e.preventDefault();const x=f.firstElementChild,t=x.value.trim();if(!t)return;
  set('u.'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),{t,p:f.dataset.p});redraw(`.addf[data-p="${f.dataset.p}"] input`)});
// delete = its keys go too (merge does that everywhere); undo puts them back
function dropTrip(t){const keep=structuredClone(doc),was=cur;set('tr.'+t,null);doc=merge(doc,{});lsSet('cfo.doc',doc);return()=>{for(const k in keep)if(k.startsWith('t.'+t+'.')&&!doc[k])doc[k]=keep[k];set('tr.'+t,keep['tr.'+t]?.v||1);openTrip(was);draw()}}
$('newtrip').onclick=()=>{openTrip(cur);const was=cur,pre=cur==='0'?'':'t.'+cur+'.',sp='s.';
  if(!val('s.dep','')&&!val('s.ret','')&&!all().some(i=>!kept(i)&&subs(i).some(s=>chk(i,s[0])))){draw();$('dep').focus();return say('This trip is still blank. Add its dates to use it.')}
  if(trips().length>=30)return say('That’s 30 trips. Delete an old one first.');
  const setup=Object.keys(doc).filter(k=>k.startsWith(pre+sp)).map(k=>k.slice(pre.length)).filter(k=>!/^s\.(dep|ret|maoe|folder|(lopa|me|own|cbp|pkg|aiu|bn|mail)\..*)$/.test(k)).map(k=>[k,doc[pre+k].v]),t=Date.now().toString(36);
  set('tr.'+t,Date.now());openTrip(t);setup.forEach(([k,v])=>set(k,v));fold.trip=false;lsSet('cfo.fold',fold);foldFixed();draw();
  say('New trip started. Your other trips are saved under Your trips.',()=>{dropTrip(t);openTrip(was);draw()})};
$('deltrip').onclick=()=>{const n=tname(cur),t=cur;openTrip(cur);const undo=dropTrip(t);draw();say('Deleted: '+n+'. Your e-Binder is untouched.',undo)};
//PDF
//LOPA
// one button for all eight sections: Close all while any is open, else Open all. Line details are left as they are.
const SECS=()=>['trip',...PHASES.map(p=>p.id),'acct'],foldLbl=()=>{const o=SECS().some(k=>!folded(k));$('foldall').textContent=o?'Close all':'Open all';$('foldall').setAttribute('aria-label',(o?'Close':'Open')+' all sections')};
$('foldall').onclick=()=>{const c=SECS().some(k=>!folded(k));SECS().forEach(k=>fold[k]=c);lsSet('cfo.fold',fold);foldFixed();draw()};
function foldFixed(){foldLbl();['trip','acct'].forEach(k=>{const s=$('p-'+k);s.classList.toggle('fold',folded(k));s.querySelector('[data-f]').setAttribute('aria-expanded',!folded(k))})}
$('disc').innerHTML=DISC.map(x=>`<li>${x}</li>`).join('');$('upd').textContent=dmy(UPDATED);$('ver').textContent=VERSION+' beta';

// ---- email sign-in and sync: App Conventions §8d, from Day's Flight Schedule V7.2 (request kept in localStorage,
// wait resumes after a reload, failed checks retried, another tab's session adopted)
const sync=(()=>{
  const K='cfo.sync',PK='cfo.signin.pending',FN='.netlify/functions/sync';
  let cfg=lsGet(K,{}),was=!!cfg.session,busy=false,again=false,timer,wt=null,err='',checking=false;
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
  async function run(){
    if(!cfg.session)return true;if(busy){again=true;return true}
    busy=true;err='';show();let ok=true;
    try{const j=await call('sync',{doc}),before=JSON.stringify(doc);doc=merge(doc,j.doc);lsSet('cfo.doc',doc);cfg.last=Date.now();cfg.dirty=0;if(j.email)cfg.email=j.email;if(JSON.stringify(doc)!==before)calm();flagSoon()}
    catch(e){ok=false;cfg.dirty=1;if(e.status===401){cfg.session='';msg('You were signed out on this device. Sign in again to keep syncing; your checklist is safe here.')}else err=e.status?'server said '+e.status:navigator.onLine===false?'offline':'no connection'}
    save();busy=false;show();if(again){again=false;run()}return ok}
  function soon(){if(!cfg.session)return;flagSoon();cfg.dirty=1;save();clearTimeout(timer);timer=setTimeout(run,700)}
  let ft;const flagSoon=()=>{clearTimeout(ft);ft=setTimeout(flagRun,10000)};   // waits until the dates have settled
  async function flagRun(){if(!cfg.session)return;const a=document.activeElement;if(a?.dataset?.date)return flagSoon();const f=flags(),c0=cur;if(!f||!f.list.length||mailed(f))return;
    try{await call('flags',{trip:cur,dep:f.dep,ret:f.ret,items:f.list.map(({k,n,d,due})=>({k,n,d,due})),none:f.none.map(x=>x.n)});const m=lsGet('cfo.flag',{});m[c0]=f.sig;lsSet('cfo.flag',m);calm()}catch{}}   // tried again after the next change or reload
  const when=t=>{const d=new Date(t),h=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');return iso(d)===today()?h:dmy(iso(d))+' '+h};
  function show(){const inn=!!cfg.session,s=inn?(busy?'Syncing…':err?`Not synced (${err}); saved here`:cfg.last?'Synced '+when(cfg.last):'Signed in'):FRESH?'Practice copy, not saved':'Saved on this device only';
    $('dot').className=$('dot2').className='dot'+(inn?err?' err':' on':' err');$('sst').textContent=s;$('stop').classList.toggle('so',!inn);$('stop').textContent=inn?s:s+' · Sign in to access across devices';
    $('who').textContent=inn?cfg.email:'';$('sin').hidden=inn;$('sout').hidden=!inn;if(inn)$('otpr').hidden=true;if(inn!==was){was=inn;if(ready)calm()}}
  async function signedIn(j){stop();lsSet(PK,null);cfg.session=j.session;cfg.email=j.email;cfg.dirty=1;err='';save();show();const ok=await run();msg('Signed in as '+cfg.email+(ok?'. Your checklist now follows you to every device you sign in on.':', but the server couldn’t be reached yet. It will retry.'))}
  async function send(){if(FRESH)return msg('Sign-in is off in the practice copy, so your real checklist stays as it is.');const email=$('em').value.trim();if(!email){msg('Enter your email address.');return $('em').focus()}
    $('send').disabled=true;try{const j=await call('signin',{email});$('otpr').hidden=false;$('otp').focus();msg('Sent to '+email+'. Tap the link in the email, or type the code here. This page signs itself in either way.');lsSet(PK,{rid:j.rid,email,exp:Date.now()+(j.minutes||30)*6e4});start()}catch(e){msg(e.status?e.message:'Couldn’t reach the server. Check your connection and try again.')}$('send').disabled=false}
  async function check(){if(adopt())return;const p=pd();if(!p||cfg.session){stop();return}
    if(document.visibilityState!=='visible'||checking)return;
    if(Date.now()>p.exp){stop();lsSet(PK,null);return msg('That sign-in email has expired. Send a new one.')}
    checking=true;try{const j=await call('waiting',{rid:p.rid});if(j.session)await signedIn(j)}catch(e){if(e.status===410||e.status===400){stop();lsSet(PK,null);msg(e.message)}}finally{checking=false}}
  async function verify(){if(FRESH)return;try{await signedIn(await call('verify',{email:$('em').value.trim(),otp:$('otp').value}))}catch(e){msg(e.message)}}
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
  return{soon,boot,inn:()=>!!cfg.session}})();
$('fresh').hidden=!FRESH;$('fresh').querySelector('a').href=location.pathname;window.aoeReady=()=>{aoeField();maoeFields()};foldFixed();draw();gsReady=true;gsDraw();ready=true;sync.boot();
// A page left open (or restored by Safari) never loads again by itself: check for a newer version, keep it as the offline copy, and offer it.
const OWN=location.hostname==='checklist-outside-usa.netlify.app';let vt=0;
async function newer(){if(document.visibilityState!=='visible'||Date.now()-vt<6e5)return;vt=Date.now();
  try{const r=await fetch(location.pathname,{cache:'no-store'}),c=r.clone(),m=/VERSION='v(\d+)\.(\d+)'/.exec(await r.text());if(!r.ok||r.redirected||!m)throw 0;
    if(OWN&&'caches'in window)await(await caches.open('cfo-1')).put('/',c);
    const h=/v(\d+)\.(\d+)/.exec(VERSION);if(m[1]*1e4+ +m[2]>h[1]*1e4+ +h[2]&&!$('upg')){const b=document.createElement('button');b.id='upg';b.type='button';b.className='am';b.textContent=`New version v${m[1]}.${m[2]}: tap to load it`;b.onclick=()=>location.reload();$('ver').closest('.title-row').after(b)}
  }catch{vt=0}}
document.addEventListener('visibilitychange',newer);window.addEventListener('pageshow',newer);window.addEventListener('online',newer);newer();
if('serviceWorker'in navigator&&OWN)navigator.serviceWorker.register('sw.js').catch(()=>{});
fetch('https://tally.yuki.sh/counters/wamware/checklist-outside-usa',{method:'POST'}).catch(()=>{});
})();
