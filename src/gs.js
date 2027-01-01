// ---- Getting Started: a sticky note for a first visit, with arrows to the three places. It comes off once a date is set and the binder has been opened (or with its ×).
// cfo.gs per device: {b:1} = binder opened, {x:1} = note gone for good. Never shown to someone who already has dates and a binder underway.
let gs=lsGet('cfo.gs',{});
const gsDate=()=>Object.keys(doc).some(k=>/^(t\.[^.]+\.)?s\.dep$/.test(k)&&doc[k].v),gsBind=()=>!!gs.b||Object.keys(doc).some(k=>/^[ce]\.b-/.test(k)&&doc[k].v),gsIn=()=>!!lsGet('cfo.sync',{}).session;
function gsDraw(){const n=$('gs');
  if(!folded('bind')&&!gs.b){gs.b=1;lsSet('cfo.gs',gs)}
  const d=[gsDate(),gsBind(),gsIn()];
  const cls=()=>document.body.classList.toggle('gson',!n.hidden);
  if(gs.x)return gsArrows();
  if(d[0]&&d[1]){gs.x=1;lsSet('cfo.gs',gs);if(n.hidden)return;n.classList.add('off');gsArrows();setTimeout(()=>{n.hidden=true;cls();gsArrows()},matchMedia('(prefers-reduced-motion:reduce)').matches?0:900);return}
  n.hidden=false;cls();n.querySelectorAll('[data-gs]').forEach((b,i)=>{b.classList.toggle('dn',d[i]);b.querySelector('i').textContent=d[i]?'✓':i+1});gsArrows()}
// arrows: measured from the page each time, so they follow the layout; hand-drawn look, no clicks caught
function gsArrows(){const v=$('gsa'),n=$('gs');if(n.hidden||n.classList.contains('off')){v.innerHTML='';return}
  const R=document.querySelector('.rig').getBoundingClientRect(),wide=matchMedia('(min-width:820px)').matches,box=e=>{const r=e.getBoundingClientRect();return{l:r.left-R.left,r:r.right-R.left,t:r.top-R.top,b:r.bottom-R.top,x:(r.left+r.right)/2-R.left,y:(r.top+r.bottom)/2-R.top}};
  if(wide)n.style.top=box($('p-trip')).t+4+'px';else n.style.top='';
  const N=box(n),shut=folded('trip'),D=box(shut?$('tripsub'):$('ret').closest('.df')),d0=box(shut?$('p-trip').querySelector('.step-num'):$('dep').closest('.df')),M=document.documentElement.clientWidth-R.left-2,B=box(document.querySelector('#p-bind .cta')||document.querySelector('#p-bind .step-head')),H=box($('p-bind')),S=box($('stop')),st=[...n.querySelectorAll('[data-gs]')].map(box),dn=[...n.querySelectorAll('[data-gs]')].map(b=>b.classList.contains('dn'));
  const go=wide?[[[N.l-9,st[0].y],[N.l-60,st[0].y-34],[D.r+90,D.y-26],[D.r+10,D.y]],[[N.x-34,N.t-2],[N.x-62,N.t-16],[B.x-58,B.b+34],[B.x-30,B.b+7]],S.r<N.l?[[N.r-20,N.t-6],[Math.min(N.r+34,M),N.t-40],[N.r-20,S.y],[S.r+10,S.y]]:[[N.r-20,N.t-6],[Math.min(N.r+34,M+4),N.t-30],[Math.min(N.r+30,M),S.b+46],[S.r-26,S.b+6]]]
    :[[[N.l-9,st[0].y],[-9,N.b],[-9,d0.y-90],[d0.l-3,d0.y+4]],[[N.r-90,N.b-4],[N.r-92,N.b+22],[H.r-62,N.b-2],[H.r-58,H.t-3]],[[N.r-34,N.t-4],[N.r+2,N.t-6],[S.r-6,S.b+20],[S.r-40,S.b+3]]];
  // the top bar sticks while the note scrolls under it: an arrow whose place has gone under the bar is left out
  const bar=box(document.querySelector('.barrow')).b,under=wide?[Math.min(D.y,N.t)<bar,Math.min(B.b,N.t)<bar,N.t<bar+12]:[st[0].y<bar+12,N.b<bar+16,N.t<bar+12];
  v.innerHTML=go.map(([a,b,c,e],i)=>{if(dn[i]||under[i])return'';const t=Math.atan2(e[1]-c[1],e[0]-c[0]),h=(q,L)=>`${(e[0]-L*Math.cos(t+q)).toFixed(1)} ${(e[1]-L*Math.sin(t+q)).toFixed(1)}`,p=i===2&&wide&&S.r<N.l?`M${a}C${[N.r-6,N.t-12]} ${[M-3,N.t-14]} ${[M-3,N.t-40]}L${[M-3,H.t+4]}C${[M-3,S.y+4]} ${[M-14,S.y]} ${[M-46,S.y]}L${e}M`:i||wide?`M${a}C${b} ${c} ${e}M`:`M${a}C${[N.l-30,st[0].y+4]} ${[-6,st[0].y+30]} ${[-6,st[0].y+90]}L${[-6,d0.y-50]}C${[-6,d0.y-14]} ${[2,d0.y+4]} ${e}M`;const p2=p+`${h(.5,15)}L${e}L${h(-.62,13)}`;return`<path class="h" d="${p2}"/><path d="${p2}"/><circle cx="${a[0]}" cy="${a[1]}" r="14"/><text x="${a[0]}" y="${a[1]+6.6}">${i+1}</text>`}).join('')}
document.querySelectorAll('[data-gs]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.gs;
  if(k==='trip'){fold.trip=false;foldFixed();draw();$('dep').scrollIntoView({behavior:'smooth',block:'center'});$('dep').focus({preventScroll:true})}
  else if(k==='bind'){fold.bind=false;lsSet('cfo.fold',fold);draw();$('p-bind').scrollIntoView({behavior:'smooth',block:'start'});devFirst()}
  else $('stop').click()}));
$('gs-x').onclick=()=>{gs.x=1;lsSet('cfo.gs',gs);$('gs').hidden=true;document.body.classList.remove('gson');gsArrows()};
new ResizeObserver(gsArrows).observe(document.querySelector('.rig'));document.fonts?.ready.then(gsArrows);
document.addEventListener('change',()=>setTimeout(gsDraw,0));   // the page waits to redraw while someone is still in the date boxes; the note doesn't
let gsT=0;window.addEventListener('scroll',()=>{if(!gsT&&!$('gs').hidden)gsT=requestAnimationFrame(()=>{gsT=0;gsArrows()})},{passive:true});
