// ---- phones and iPads (and browsers that can't open a folder): Add a document. Photos or PDFs in, one well-named PDF out, handed to the share sheet; the pilot saves it in the folder, and the line is checked off.
// The name is one that bnGuess puts on the same line, so the computer finds it later. Nothing is uploaded here. Synced: s.bn.ls = {t,f:[[name,line,box]]} from the computer's last look, s.bn.add = [[name,line,box,t]] added from a phone since
const ADN={'b-lic':'pilot-license','b-fmed':'FAA-medical-certificate','b-bmed':'BasicMed-recognized-in-Mexico','b-log':'pilot-logbook-summary','b-rop':'radio-operator-permit','b-fr':'flight-review','b-kid':'child-consent-letter','b-pass':'passport','b-llc':'owners-permission-letter','b-reg':'registration','b-cval':'Canada-validation-form','b-aw':'airworthiness','b-elt':'406ELT-registration','b-pol':'full-insurance-policy','b-lopa':'LOPA','b-cbp':'CBP-decal','b-lim':'operating-limitations','b-rsl':'radio-station-license','b-afm':'flight-manual','b-noise':'noise-certificate','b-dog':'dog-vaccination-records'};
const ADS={'b-aiu':{perm:'AIU-Permiso',rec:'AIU-Receipt'},'b-ins':{en:'insurance-binder',es:'insurance-binder-spanish'},'b-mx':{ann:'annual-inspection',full:'full-logbook'}};
const ADL={'b-aiu':{perm:'the Permiso',rec:'the Receipt'},'b-ins':{en:'the English binder',es:'the Spanish binder'},'b-mx':{ann:'the annual entries',full:'the full logbook'}};
const adOn=i=>!pkCan&&kept(i)&&i.id!=='b-pexp',adLs=()=>val('s.bn.ls',null),adNew=()=>{const n=new Set((adLs()?.f||[]).map(x=>x[0]));return(val('s.bn.add',null)||[]).filter(x=>!n.has(x[0]))};
const adAll=()=>[...adNew().map(x=>[x[0],x[1],x[2],1]),...(adLs()?.f||[])];
const adK=(i,s)=>!i.exp||i.id==='b-aiu'&&s==='rec'?'':'e.'+i.id+'.'+(i.exp==='subs'?s:'x');
function adName(i,s,d){const t=val('s.lopa.reg','').replace(/[^A-Z0-9-]/g,''),b=ADS[i.id]?.[s]||(i.id==='b-med'?(on('bmed')?'BasicMed-cert':'pilot-medical'):ADN[i.id])||bnClean(i.t).replace(/\s+/g,'-'),p=(t&&/^(AIU|Aircraft)$/.test(i.g)?t+'-':'')+b+(s==='sic'?'-copilot':''),e=(d?'-exp-'+dmy(d).replace(/-/g,''):'')+'.pdf',h=new Set(adAll().map(x=>x[0]));let n=p+e;for(let k=2;h.has(n);k++)n=`${p}-${k}${e}`;return n}
// under a line: what's still to add; once it's all there, only behind the arrow
function adLine(i,op){if(!adOn(i))return'';const S=subs(i),u=S.filter(s=>!chk(i,s[0])),l=u.length?u:op?S:[];
  return l.length?`<p class="adl">${l.map(s=>`<button type="button" class="lnk go" data-ad="${E(i.id)}|${s[0]}">${u.length?'Add':'Replace'} ${ADL[i.id]?.[s[0]]||(s[0]==='sic'?'the copilot’s':S.length>1?'the pilot’s':u.length?'a document':'the document')}</button>`).join('')}</p>`:''}
// the phone's list of what's in the folder
function adList(){const L=adLs(),A=adAll(),o=!!fold.pls,n=A.length;if(!n)return'<p class="hint">To see a list of your files here, open the e-Binder once on your computer, signed in with the same email.</p>';
  return`<div class="pkfl"><button type="button" class="pkd" id="ad-ls" aria-expanded="${o}">${chev}<b>What’s in your e-Binder</b><span>· ${n===1?'1 file':n+' files'}</span></button></div>${o?`<div class="pkls"><ul>${A.map(x=>`<li class="adr"><span>${E(x[0])}</span><small>${x[1]==='-'?'Not an e-Binder document':x[1]?E(bnT(x[1],x[2])):'<span class="am">Not recognized</span>'}${x[3]?' · <span class="pky">added here</span>':''}</small></li>`).join('')}</ul><p class="hint" style="margin:6px 0 0">${L?`As your computer saw it on ${dmy(iso(new Date(L.t)))} at ${new Date(L.t).toTimeString().slice(0,5)}. `:''}Files put in the folder any other way show up after your computer looks again. To open one, use Open my cloud folder.</p></div>`:''}`}
// the computer tells the phone what it found. Only when something changed, or the last word is over an hour old
function adPub(F,f,loose){const w={};for(const id in f)for(const x of f[id])w[x[0]]=[id,x[1]];const l=F.filter(h=>pkIn(h.name)).slice(0,300).map(h=>[h.name,...(w[h.name]||[loose.includes(h.name)?'':'-',''])]),o=adLs();
  if(!o||JSON.stringify(o.f)!==JSON.stringify(l)||Date.now()-o.t>36e5)set('s.bn.ls',{t:Date.now(),f:l});
  const a=val('s.bn.add',null)||[],n=new Set(l.map(x=>x[0])),k=a.filter(x=>!n.has(x[0])&&Date.now()-x[3]<2592e5);if(k.length!==a.length)set('s.bn.add',k)}   // three days for the cloud drive to bring it over
// ---- the form
let adI=null,adS='',adP=[],adOut=null,adBusy='',adAsk=false,adGen=0;
const adItem=()=>all().find(z=>z.id===adI),adPg=()=>adP.reduce((n,x)=>n+x.n,0);
const adDay=()=>adItem()&&adK(adItem(),adS)?parseDay($('ad-d').value):'';
function adOpen(k){[adI,adS]=k.split('|');const i=adItem();if(!i)return;adClear();const e=adK(i,adS),x=e&&exps(i).find(z=>z.k===e);
  $('add-h').textContent='Add: '+bnT(i.id,adS);$('ad-f').hidden=!e;$('ad-l').textContent=i.xl||'Expires';$('ad-d').value=x&&x.v&&!x.bad?dmy(x.v):'';$('ad-c').value='';adDraw();$('f-add').showModal();$('f-add').querySelector('.dsc').hint?.()}
function adClear(){adP.forEach(x=>x.u&&URL.revokeObjectURL(x.u));adP=[];adOut=null;adBusy='';adAsk=false;adGen++;$('ad-m').textContent=''}
function adDraw(){const i=adItem();if(!i)return;const n=adPg(),d=adDay(),old=adAll().filter(x=>x[1]===i.id&&(x[2]===adS||subs(i).length===1)).map(x=>x[0]),p1=i.id==='b-aiu'&&adS==='perm';
  $('ad-t').textContent=p1?'Front and back, whole pages with all four edges showing. AFAC wants both sides.':'Whole pages, with all four edges showing.';
  $('ad-p').innerHTML=adP.map((x,k)=>`<li>${x.u?`<img src="${x.u}" alt="">`:'<span class="adf">PDF</span>'}<span class="pkn">${x.u?'Picture '+(k+1):E(x.name)}${x.n>1?`<small>${x.n} pages</small>`:''}</span>${k?`<button type="button" class="btn sm" data-adu="${k}" aria-label="Move picture ${k+1} up">↑</button>`:''}<button type="button" class="dx" data-adx="${k}" aria-label="Remove picture ${k+1}">×</button></li>`).join('');
  $('ad-pk').textContent=n?'Add another page':'Take a photo, or choose pages';$('ad-pb').classList.toggle('primary',!n);
  $('ad-e').textContent=d===null?'Type a date like 09-Jan-2027':'';
  const lo=d&&aiuEnd&&d<(val('s.ret','')||val('s.dep','')||today());
  $('ad-s').innerHTML=adBusy?E(adBusy):!n?'':[p1&&n===1?'<span class="am">Just one page so far. Add the back too.</span>':'',lo?'<span class="am">That’s before this trip ends, so the line won’t be checked off.</span>':'',d===null?'':`Will be saved as <span class="mono">${E(adName(i,adS,d))}</span>`,old.length?`Already in your folder for this line: ${E(old.join(', '))}. If this replaces it, delete the old one after you save.`:''].filter(Boolean).map(t=>`<span class="adn">${t}</span>`).join('');
  $('ad-go').hidden=!n||adAsk;$('ad-go').disabled=!!adBusy||!adOut||d===null;$('ad-ask').hidden=!adAsk;$('ad-hp').hidden=!n||adAsk}
async function adPick(files){const g=adGen;$('ad-m').textContent='';adAsk=false;for(const f of files){adBusy=`Reading ${f.name}…`;adDraw();try{const r=await pkRead(f);if(g!==adGen)return;const pic=!/pdf$/i.test(f.type)&&!r.pdf&&!r.ras;adP.push({...r,name:f.name,raw:pic?null:f,u:pic?URL.createObjectURL(new Blob([r.pics[0].d],{type:'image/jpeg'})):''})}catch(e){if(g!==adGen)return;$('ad-m').textContent=f.name+': '+(e.message||'this file couldn’t be read.')}}adBusy='';await adMake()}
// one PDF: a single PDF goes as it is; otherwise pictures on letter pages, the long way round when they're wide
async function adMake(){const g=++adGen;adOut=null;if(!adP.length)return adDraw();adBusy='Making the PDF…';adDraw();
  try{let b;if(adP.length===1&&adP[0].raw)b=adP[0].raw;else{await pkLoad('pdf-lib-1.17.1.min.js');const D=await PDFLib.PDFDocument.create();for(const x of adP){if(x.pdf){const s=await PDFLib.PDFDocument.load(x.pdf);(await D.copyPages(s,s.getPageIndices())).forEach(p=>D.addPage(p));continue}
      for(const p of x.pics){const w=p.w>p.h,W=w?792:612,H=w?612:792,k=Math.min(W/p.w,H/p.h),q=D.addPage([W,H]);q.drawImage(await D.embedJpg(p.d),{x:(W-p.w*k)/2,y:(H-p.h*k)/2,width:p.w*k,height:p.h*k})}}b=new Blob([await D.save()],{type:'application/pdf'})}
    if(g!==adGen)return;adOut=b}catch(e){if(g!==adGen)return;$('ad-m').textContent='Couldn’t make the PDF: '+e.message}adBusy='';adDraw()}
async function adSave(){const d=adDay();if(!adOut||d===null)return;const n=adName(adItem(),adS,d),f=new File([adOut],n,{type:'application/pdf'});$('ad-m').textContent='';
  if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]})}catch(e){$('ad-m').textContent=e.name==='AbortError'?'Closed without saving.':'The share sheet didn’t open. Tap the button again.';return}
  else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);$('ad-m').textContent='It’s in this device’s downloads. Move it to your e-Binder folder.'}
  adAsk=true;adDraw();$('ad-y').focus({preventScroll:true});$('ad-ask').scrollIntoView({block:'nearest'})}
function adDone(){const i=adItem(),s=adS,d=adDay(),k=adK(i,s),c=z=>'c.'+i.id+'.'+z,w=['s.bn.add','s.aiu.folio',bnOv(i.id,s),...(k?[k]:[]),...subs(i).map(z=>c(z[0]))].map(x=>[x,val(x,x[0]==='c'?0:x==='s.bn.add'?[]:'')]),n=adName(i,s,d),t=bnT(i.id,s);
  // a new date for something that had run out: what was checked was the old one
  if(k&&d){const was=ranOut(i,s);if(val(k,'')!==d)set(k,d);if(was&&!ranOut(adItem(),s)){subs(i).filter(z=>i.exp!=='subs'||z[0]===s).forEach(z=>{if(val(c(z[0]),0))set(c(z[0]),0)});if(i.id==='b-aiu')set('s.aiu.folio','')}}
  set('s.bn.add',[...adNew(),[n,i.id,s,Date.now()]]);if(val(bnOv(i.id,s),''))set(bnOv(i.id,s),'');const j=adItem(),no=ranOut(j,s);if(!no)set(c(s),rev(j));
  $('f-add').close();draw();document.getElementById('i-'+i.id)?.scrollIntoView({block:'center'});say(no?t+' added. Its date runs out before this trip ends, so it isn’t checked off.':t+' added and checked off.',()=>{w.forEach(x=>set(x[0],x[1]));draw()})}
{const D=$('f-add');$('add-x').onclick=()=>D.close();D.addEventListener('close',adClear);$('ad-in').onchange=e=>{const F=[...e.target.files];e.target.value='';if(F.length)adPick(F)};
  $('ad-d').oninput=()=>{adAsk=false};$('ad-d').onchange=()=>{const v=adDay();if(v)$('ad-d').value=dmy(v);adDraw()};$('ad-c').onchange=e=>{if(e.target.value){$('ad-d').value=dmy(e.target.value);adAsk=false;adDraw()}};
  $('ad-go').onclick=adSave;$('ad-y').onclick=adDone;$('ad-n').onclick=()=>{adAsk=false;$('ad-m').textContent='';adDraw()};
  document.addEventListener('click',e=>{const b=e.target.closest('button'),d=b?.dataset;if(!b)return;if(d.ad)adOpen(d.ad);if(b.id==='ad-ls'){fold.pls=!fold.pls;lsSet('cfo.fold',fold);redraw('#ad-ls')}
    if(d.adx){const[x]=adP.splice(+d.adx,1);if(x.u)URL.revokeObjectURL(x.u);adAsk=false;adMake()}if(d.adu){const k=+d.adu;adP.splice(k-1,0,...adP.splice(k,1));adAsk=false;adMake()}})}
