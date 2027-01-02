// ---- Getting Started: a sticky note for a first visit, with arrows to the three places. It comes off once a date is set and the binder has been opened (or with its ×).
// cfo.gs per device: {b:1} = binder opened, {x:1} = note gone for good. Never shown to someone who already has dates and a binder underway.
let gs=lsGet('cfo.gs',{});
const gsDate=()=>Object.keys(doc).some(k=>/^(t\.[^.]+\.)?s\.dep$/.test(k)&&doc[k].v),gsBind=()=>!!gs.b||Object.keys(doc).some(k=>/^[ce]\.b-/.test(k)&&doc[k].v),gsIn=()=>!!lsGet('cfo.sync',{}).session;
// phones and iPads get their own note, with one thing to do: sign in, after the computer has set up the e-Binder. It comes off when that e-Binder arrives; its × means "just this device"
const gsPh=()=>!pkCan&&isPhone(),gsHave=()=>!!adLs()||Object.keys(doc).some(k=>/^[ce]\.b-/.test(k)&&doc[k].v),phFirst=()=>gsPh()&&!gs.x&&!gsHave();
function gsOff(){const n=$('gs');gs.x=1;lsSet('cfo.gs',gs);if(n.hidden)return;n.classList.add('off');gsArrows();setTimeout(()=>{n.hidden=true;document.body.classList.remove('gson');gsArrows()},matchMedia('(prefers-reduced-motion:reduce)').matches?0:900)}
function gsDraw(){const n=$('gs');
  if(gsPh()){n.classList.add('ph');if(gs.x)return gsArrows();if(gsHave())return gsOff();const si=sync.inn();n.hidden=false;
    $('gs-ph').innerHTML=si?sync.wait()?'<b class="gt">✓ Signed in</b><p>Looking for your e-Binder…</p>':`<b class="gt">✓ Signed in</b><p>But there’s no e-Binder from your computer yet.</p><p><b>On your computer,</b> open this Checklist, sign in as ${E(sync.who())}, and choose your documents folder.</p>`:'<b class="gt">Start on your computer!!</b><p>Open this Checklist there, set up your <span class="nb1">e-Binder,</span> and sign in.</p><p><b>Done that?</b> <button type="button" class="gsi" data-dev="in">Sign in here</button> with the same email.</p>';
    $('gs-ph').innerHTML+='<p class="gsn">No computer? Tap × to use just this device.</p>';return gsArrows()}
  if(!folded('bind')&&!gs.b){gs.b=1;lsSet('cfo.gs',gs)}
  const d=[gsDate(),gsBind(),gsIn()];
  const cls=()=>document.body.classList.toggle('gson',!n.hidden);
  if(gs.x)return gsArrows();
  if(d[0]&&d[1])return gsOff();
  n.hidden=false;cls();n.querySelectorAll('[data-gs]').forEach((b,i)=>{b.classList.toggle('dn',d[i]);b.querySelector('i').textContent=d[i]?'✓':i+1});gsArrows()}
// arrows: measured from the page each time, so they follow the layout; hand-drawn look, no clicks caught
function gsArrows(){const v=$('gsa'),n=$('gs');const ph=gsPh();if(n.hidden||n.classList.contains('off')||ph&&sync.inn()){v.innerHTML='';return}
  const R=document.querySelector('.rig').getBoundingClientRect(),wide=!ph&&matchMedia('(min-width:820px)').matches,box=e=>{const r=e.getBoundingClientRect();return{l:r.left-R.left,r:r.right-R.left,t:r.top-R.top,b:r.bottom-R.top,x:(r.left+r.right)/2-R.left,y:(r.top+r.bottom)/2-R.top}};
  if(wide)n.style.top=box($('p-trip')).t+4+'px';else n.style.top='';
  const N=box(n),shut=folded('trip'),D=box(shut?$('tripsub'):$('ret').closest('.df')),d0=box(shut?$('p-trip').querySelector('.step-num'):$('dep').closest('.df')),M=document.documentElement.clientWidth-R.left-2,B=box(document.querySelector('#p-bind .cta')||document.querySelector('#p-bind .step-head')),H=box($('p-bind')),S=box($('stop')),st=[...n.querySelectorAll('[data-gs]')].map(ph?()=>N:box),dn=ph?[1,1,0]:[...n.querySelectorAll('[data-gs]')].map(b=>b.classList.contains('dn'));
  const go=wide?[[[N.l-9,st[0].y],[N.l-60,st[0].y-34],[D.r+90,D.y-26],[D.r+10,D.y]],[[N.x-34,N.t-2],[N.x-62,N.t-16],[B.x-58,B.b+34],[B.x-30,B.b+7]],S.r<N.l?[[N.r-20,N.t-6],[Math.min(N.r+34,M),N.t-40],[N.r-20,S.y],[S.r+10,S.y]]:[[N.r-20,N.t-6],[Math.min(N.r+34,M+4),N.t-30],[Math.min(N.r+30,M),S.b+46],[S.r-26,S.b+6]]]
    :[[[N.l-9,st[0].y],[-9,N.b],[-9,d0.y-90],[d0.l-3,d0.y+4]],[[N.r-90,N.b-4],[N.r-92,N.b+22],[H.r-62,N.b-2],[H.r-58,H.t-3]],[[N.r-34,N.t-4],[N.r+2,N.t-6],[S.r-6,S.b+20],[S.r-40,S.b+3]]];
  // the top bar sticks while the note scrolls under it: an arrow whose place has gone under the bar is left out
  const bar=box(document.querySelector('.barrow')).b,under=wide?[Math.min(D.y,N.t)<bar,Math.min(B.b,N.t)<bar,N.t<bar+12]:[st[0].y<bar+12,N.b<bar+16,N.t<bar+12];
  v.innerHTML=go.map(([a,b,c,e],i)=>{if(dn[i]||under[i])return'';const t=Math.atan2(e[1]-c[1],e[0]-c[0]),h=(q,L)=>`${(e[0]-L*Math.cos(t+q)).toFixed(1)} ${(e[1]-L*Math.sin(t+q)).toFixed(1)}`,p=i===2&&wide&&S.r<N.l?`M${a}C${[N.r-6,N.t-12]} ${[M-3,N.t-14]} ${[M-3,N.t-40]}L${[M-3,H.t+4]}C${[M-3,S.y+4]} ${[M-14,S.y]} ${[M-46,S.y]}L${e}M`:i||wide?`M${a}C${b} ${c} ${e}M`:`M${a}C${[N.l-30,st[0].y+4]} ${[-6,st[0].y+30]} ${[-6,st[0].y+90]}L${[-6,d0.y-50]}C${[-6,d0.y-14]} ${[2,d0.y+4]} ${e}M`;const p2=p+`${h(.5,15)}L${e}L${h(-.62,13)}`;return`<path class="h" d="${p2}"/><path d="${p2}"/><circle cx="${a[0]}" cy="${a[1]}" r="${ph?6:14}"/>${ph?'':`<text x="${a[0]}" y="${a[1]+6.6}">${i+1}</text>`}`}).join('')}
document.querySelectorAll('[data-gs]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.gs;
  if(k==='trip'){fold.trip=false;foldFixed();draw();$('dep').scrollIntoView({behavior:'smooth',block:'center'});$('dep').focus({preventScroll:true})}
  else if(k==='bind'){fold.bind=false;lsSet('cfo.fold',fold);draw();$('p-bind').scrollIntoView({behavior:'smooth',block:'start'});devFirst()}
  else $('stop').click()}));
$('gs-x').onclick=()=>{gs.x=1;lsSet('cfo.gs',gs);$('gs').hidden=true;document.body.classList.remove('gson');gsArrows();if(gsPh()){fold.trip=false;lsSet('cfo.fold',fold);foldFixed();draw()}};
new ResizeObserver(gsArrows).observe(document.querySelector('.rig'));document.fonts?.ready.then(gsArrows);
document.addEventListener('change',()=>setTimeout(gsDraw,0));   // the page waits to redraw while someone is still in the date boxes; the note doesn't
let gsT=0;window.addEventListener('scroll',()=>{if(!gsT&&!$('gs').hidden)gsT=requestAnimationFrame(()=>{gsT=0;gsArrows()})},{passive:true});
