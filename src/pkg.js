// ---- AIU package: the pilot's own files, put in order and merged into one PDF. (README, e-Binder)
// Nothing is uploaded or stored: the files stay in this page's memory until it is reloaded. pdf-lib merges; pdf.js is loaded only for a PDF that pdf-lib can't take (protected, or a form it can't flatten), whose pages then go in as pictures.
// Slot: [id, title, what it should be, binder item with its expiration date, whose date, maker]
// Wayne's numbered order (3 to 8), the order the Enhanced AFAC Flight Plan package needs: there the AIU and receipt (1, 2) go in front, manifest and flight plans (9, 10) behind
const pkSlots=()=>[['reg','Aircraft registration','','b-reg'],['aw','Airworthiness certificate',''],['elt','ELT registration','406 MHz','b-elt'],['ins','Insurance binder','English, plus Spanish if you have it','b-ins'],
  ...(on('llc')?[['own','Owner’s letter','The signed, notarized copy','b-llc','','own']]:[]),
  ['lic','Pilot license','Both sides'],['med','Pilot medical',on('bmed')?'BasicMed course certificate':'','b-med','pic'],...(on('cop')?[['lic2','Copilot license','Both sides'],['med2','Copilot medical','','b-med','sic']]:[]),
  ['lopa','LOPA','','','','lopa'],['more','Anything else','Optional']];
// the Binder items whose files go in both AFAC PDFs: they get the AFAC badge
const AFD=['b-lic','b-med','b-reg','b-aw','b-elt','b-ins','b-llc','b-lopa'];
let pkF=[],pkSub=0,pkOut=null,pkBusy='',pkInto='';
// file name -> slot. The first match wins, so ELT registration is tested before registration
// a full policy: has its own e-Binder line and stays out of the AFAC PDFs. A Mexican-issued one goes with the insurance binder
const pkPol=/(full|complete|entire)( \w+)? policy|^(?!.*(binder|mexic| mx |mapfre|spanish|espanol|seguro)).* policy /;
// Mexico's letter recognizing BasicMed isn't the pilot's medical
const pkBm=/basic ?med.*(mexic| mx |afac|dgac|recogni|recono)|(mexic| mx |afac|dgac).*basic ?med/;
const pkGuess=name=>{const n=' '+name.replace(/\.[a-z0-9]+$/i,'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/(\d)([a-z])/gi,'$1 $2').replace(/([a-z])(\d)/gi,'$1 $2').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ',two=on('cop')&&/ co ?pilot| sic /.test(n)?'2':'';
  const r=[['',/ unsigned /],['',pkBm],['elt',/ elt | 406 |beacon| noaa /],['med',/medical| basic ?med| bmed | cmec |medico/],['lopa',/ lopa |seating|cabin layout/],['aw',/airworth|aeronaveg/],['',pkPol],['',/passport|pasaporte|radio|driver/],['ins',/insur|seguro|policy|coverage| binder /],['own',/ owners? |permission|notar| carta /],['reg',/registration|matricula| reg /],['lic',/licen[sc]|licencia|airman|pilot cert/]].find(x=>x[1].test(n));
  const k=r&&r[0]?r[0]+(/^(lic|med)$/.test(r[0])?two:''):'';return pkSlots().some(s=>s[0]===k)?k:''};
const pkLib={};const pkLoad=u=>pkLib[u]??=new Promise((y,n)=>{const s=document.createElement('script');s.src=u;s.onload=y;s.onerror=()=>{delete pkLib[u];s.remove();n(Error('The PDF maker didn’t load. Check your connection and try again.'))};document.head.append(s)});
const pkJpg=(c,q=.85)=>new Promise((y,n)=>c.toBlob(async b=>b?y(new Uint8Array(await b.arrayBuffer())):n(Error('This picture is too large for this device.')),'image/jpeg',q));
const pkHeic=/\.hei[cf]$/i;
async function pkJpeg(f){try{await pkLoad('heic-to-1.6.7.js')}catch{throw Error('The photo converter didn’t load. Check your connection and try again.')}
  let b;try{b=await HeicTo({blob:f,type:'image/jpeg',quality:.92})}catch{throw Error('This photo couldn’t be read. Save it as a JPG or PDF first.')}return new File([b],f.name.replace(pkHeic,'')+'.jpg',{type:'image/jpeg'})}
// a photo or scan, turned the right way up, at most 2200 px on its long side
async function pkPic(f){if(pkHeic.test(f.name)&&!await createImageBitmap(f).then(b=>b.close()||true,()=>false))f=await pkJpeg(f);const u=URL.createObjectURL(f),i=new Image();try{i.src=u;await i.decode().catch(()=>{throw Error('This browser can’t open that kind of picture. Save it as a JPG or PDF first.')});
  const k=Math.min(1,2200/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);
  const r={d:await pkJpg(c),w:c.width,h:c.height};c.width=c.height=0;return r}finally{URL.revokeObjectURL(u)}}
// pages as pictures, at their own size: 200 dpi unless told otherwise. only = just these page numbers (from 0); the rest come back empty
async function pkRaster(bytes,dpi=200,q=.85,only,tell){let P;try{P=await import(new URL('pdfjs-4.10.38.min.js',document.baseURI).href)}catch{throw Error('The PDF reader didn’t load. Check your connection and try again.')}
  P.GlobalWorkerOptions.workerSrc=new URL('pdfjs-4.10.38.worker.min.js',document.baseURI).href;let d;
  try{d=await P.getDocument({data:bytes.slice(),isEvalSupported:false}).promise}catch(e){throw Error(e.name==='PasswordException'?'This PDF needs a password to open. Save a copy without one, then add that.':'This PDF can’t be read. It may be damaged.')}
  const o=[];try{for(let n=1;n<=d.numPages;n++){if(only&&!only.includes(n-1)){o.push(null);continue}tell?.();const p=await d.getPage(n),v1=p.getViewport({scale:1}),v=p.getViewport({scale:Math.min(dpi/72,3000/Math.max(v1.width,v1.height))}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
    await p.render({canvasContext:c.getContext('2d'),viewport:v,background:'#fff'}).promise;o.push({d:await pkJpg(c,q),w:c.width,h:c.height,pt:[v1.width,v1.height]});c.width=c.height=0;p.cleanup()}}finally{d.destroy()}return o}
// ---- Make it smaller: only heavy pages (scans, photos) are redone as lighter pictures, and only where that helps; text pages stay as they are. x.sm = page -> lighter picture or nothing.
// Steps down until the PDF is under PKT. Email limits count the attachment after it has grown by about a third; AFAC's own limit isn't known, hence well under 25 MB
const PKT=10e6,PKS=[[170,.75],[140,.68],[120,.6]];
async function pkLight(p,dpi,q){const u=URL.createObjectURL(new Blob([p.d],{type:'image/jpeg'})),i=new Image();try{i.src=u;await i.decode();const k=Math.min(1,dpi*11/Math.max(p.w,p.h)),c=document.createElement('canvas');c.width=Math.round(p.w*k);c.height=Math.round(p.h*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);const r={...p,d:await pkJpg(c,q),w:c.width,h:c.height};c.width=c.height=0;return r.d.length<p.d.length?r:p}finally{URL.revokeObjectURL(u)}}
async function pkWeigh(x){if(x.wt)return;if(!x.pdf){x.wt=x.pics.map(p=>p.d.length);return}   // what each page weighs by itself
  const s=await PDFLib.PDFDocument.load(x.pdf);x.wt=[];for(let n=0;n<x.n;n++){const o=await PDFLib.PDFDocument.create();o.addPage((await o.copyPages(s,[n]))[0]);x.wt.push((await o.save()).length)}}
async function pkShrink(auto){const big=pkOut,S=pkSlots(),F=pkF.filter(x=>!x.err&&S.some(s=>s[0]===x.slot));let best=null;$('pkg-m').textContent='';
  try{pkBusy='Making it smaller…';pkDraw();for(const x of F)await pkWeigh(x);const H=x=>{const l=pkPg(x).l;return x.wt.flatMap((w,n)=>w>15e4&&(!l||l.includes(n))?[n]:[])},all=F.reduce((t,x)=>t+H(x).length,0);
    for(const[dpi,q]of PKS){let k=0;const tell=()=>{$('pkg-s').textContent=`Making it smaller: page ${++k} of ${all}…`};
      for(const x of F){const h=H(x);x.sm=[];if(!h.length)continue;
        if(x.pdf){const R=await pkRaster(x.pdf,dpi,q,h,tell);x.sm=R.map((p,n)=>p&&p.d.length<x.wt[n]*.9?p:null)}else for(const n of h){tell();x.sm[n]=await pkLight(x.pics[n],dpi,q)}}
      const o=await pkBuild();if(!best||o.blob.size<best.blob.size)best=o;if(best.blob.size<PKT)break}}
  catch(e){$('pkg-m').textContent='Couldn’t make it smaller: '+e.message}
  F.forEach(x=>delete x.sm);pkBusy='';
  if(best&&best.blob.size<big.blob.size*.95){best.big=big;pkOut=best}else if(!auto&&!$('pkg-m').textContent)$('pkg-m').textContent='This is already about as small as it can be and stay readable.';
  if(best&&pkOut===big)big.min=1;pkDraw();$('pkg-r').scrollIntoView({block:'nearest'})}
async function pkRead(f){const b=new Uint8Array(await f.arrayBuffer()),pdf=new TextDecoder('latin1').decode(b.subarray(0,1024)).includes('%PDF-');
  if(!pdf){if(!/^image\//.test(f.type)&&!/\.(jpe?g|png|heic|heif|webp|gif|tiff?)$/i.test(f.name))throw Error('Only PDFs and pictures can go in.');return{pics:[await pkPic(f)],n:1}}
  await pkLoad('pdf-lib-1.17.1.min.js');
  try{const D=await PDFLib.PDFDocument.load(b);let out=b;if(D.catalog.has(PDFLib.PDFName.of('AcroForm'))&&D.getForm().getFields().length){D.getForm().flatten();out=await D.save()}return{pdf:out,n:D.getPageCount()}}   // filled-in form boxes are made part of the page, or they'd be lost in the merge
  catch{const pics=await pkRaster(b);return{pics,n:pics.length,ras:1}}}
async function pkAdd(files,slot){const l=[...files];pkOut=null;const dup=[];
  for(const[n,f]of l.entries()){pkBusy=`Reading ${n+1} of ${l.length}…`;
    if(pkF.some(x=>x.name===f.name&&x.size===f.size&&!x.err)){dup.push(f.name);continue}
    pkF=pkF.filter(x=>!(x.err&&x.name===f.name));pkDraw();const x={id:'f'+Date.now().toString(36)+n,name:f.name,size:f.size,slot:slot||pkGuess(f.name)};
    try{Object.assign(x,await pkRead(f))}catch(e){x.err=e.message||'This file couldn’t be read.'}pkF.push(x)}
  pkBusy='';pkDraw();$('pkg-m').textContent=dup.length?'Already added: '+dup.join(', ')+'.':''}
// The selected folder's files, read when the form opens and brought up to date each time after. x.dir = came from the folder; x.lazy = not recognized by name: listed, not read unless the pilot places it
let pkSkip=new Set();
const pkIn=n=>/\.(pdf|jpe?g|png|heic|heif|webp|gif|tiff?)$/i.test(n)&&!/^[.~]|^AIU-Application/i.test(n)&&!fpIs(n)&&!fpOwn(n);
const pkSlot=n=>{if(!lsGet('cfo.bnm',{})[n])return pkGuess(n);const g=bnGuess(n)||[],k={'b-reg':'reg','b-aw':'aw','b-elt':'elt','b-ins':'ins','b-llc':'own','b-lic':'lic','b-med':'med','b-lopa':'lopa'}[g[0]]||'',s=k&&g[1]==='sic'?k+'2':k;return pkSlots().some(z=>z[0]===s)?s:''};
async function pkSync(){if(!pkDocs||pkBusy)return;const M=t=>$('pkg-m').textContent=t;pkBusy=`Reading your ${pkDocs.name} folder…`;pkDraw();let ch=0;
  try{if(!await pkAllow(pkDocs,'read')){pkBusy='';pkDraw();return M(`Chrome needs your OK to read your ${pkDocs.name} folder. Tap “Use my folder” and choose Allow.`)}
    const L=[];pkSub=0;for await(const h of pkDocs.values())if(h.kind!=='file')pkSub+=!/^[.~]/.test(h.name);else if(pkIn(h.name)&&!pkSkip.has(h.name))L.push(await h.getFile());
    L.sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
    const same=(x,f)=>x.name===f.name&&x.size===f.size&&(!x.dir||x.mod===f.lastModified),gone=pkF.filter(x=>x.dir&&!L.some(f=>same(x,f)));if(gone.length){pkF=pkF.filter(x=>!gone.includes(x));ch=1}
    for(const[n,f]of L.entries()){if(pkF.some(x=>same(x,f)))continue;const x={id:'d'+Date.now().toString(36)+n,name:f.name,size:f.size,mod:f.lastModified,dir:1,slot:gone.find(g=>g.name===f.name)?.slot||pkSlot(f.name)};
      if(!x.slot)x.lazy=f;else{ch=1;pkBusy=`Reading ${f.name}…`;pkDraw();try{Object.assign(x,await pkRead(f))}catch(e){x.err=e.message||'This file couldn’t be read.'}}pkF.push(x)}
  }catch(e){M(e.name==='NotFoundError'?`Your ${pkDocs.name} folder isn’t there any more. Select it again in the e-Binder.`:'Couldn’t read your folder: '+e.message)}
  if(ch)pkOut=null;pkBusy='';pkDraw()}
// placed by hand: an unrecognized file is read now
async function pkPut(x,slot){x.slot=slot;pkOut=null;if(x.lazy){const f=x.lazy;delete x.lazy;pkBusy=`Reading ${x.name}…`;pkDraw();try{Object.assign(x,await pkRead(f))}catch(e){x.err=e.message||'This file couldn’t be read.'}pkBusy=''}pkDraw()}
const pkGood=s=>pkF.filter(x=>!x.err&&x.slot===s).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})),pkMade=()=>!pkGood('lopa').length&&!!val('s.lopa.reg','')&&!!val('s.lopa.own','');
const pkMiss=()=>pkSlots().filter(s=>s[0]!=='more'&&!pkGood(s[0]).length&&!(s[0]==='lopa'&&pkMade()));
const pkName=()=>'AIU-Application'+(val('s.lopa.reg','')?'_'+val('s.lopa.reg').replace(/[^A-Z0-9-]/g,''):'')+(val('s.dep','')?'_'+dmy(val('s.dep')):'')+'.pdf';
// only some pages of a file: "1-4, 7", remembered by file name on this device. l = their indexes, null = all
const pkPg=x=>{const s=String(lsGet('cfo.pgs',{})[x.name]||'').trim();if(!s||!(x.n>1))return{s:'',l:null};const l=new Set();for(const p of s.split(/[,;\s]+/).filter(Boolean)){const m=/^(\d+)(?:[-–](\d+))?$/.exec(p),a=m&&+m[1],b=m&&+(m[2]||m[1]);if(!m||a<1||b<a||b>x.n)return{s,l:null,bad:1};for(let k=a;k<=b;k++)l.add(k-1)}return{s,l:[...l].sort((a,b)=>a-b)}},pkN=x=>{const l=pkPg(x).l;return l?l.length:x.n};
const pgs=n=>n+(n===1?' page':' pages'),mb=n=>n<1e5?Math.max(1,Math.round(n/1e3))+' KB':(n/1e6).toFixed(1)+' MB';
// which e-Binder line a slot belongs to, and whether it's the copilot's (null = doesn't matter)
const pkLine=z=>{const id={reg:'b-reg',aw:'b-aw',elt:'b-elt',ins:'b-ins',own:'b-llc',lopa:'b-lopa'}[z[0]]||(/^lic/.test(z[0])?'b-lic':'b-med');return[id,/^b-(lic|med)$/.test(id)?/2$/.test(z[0]):null]};
// where the app can't open the folder: the names it has for a slot, so the pilot knows what to pick
const pkNames=z=>{if(pkCan||pkDocs||z[0]==='more')return[];const[id,c]=pkLine(z);return adAll().filter(y=>y[1]===id&&(c===null||(y[2]==='sic')===c)).map(y=>y[0])};
function pkDraw(){if(!pkOut)pkAsk='';const S=pkSlots(),known=s=>S.some(z=>z[0]===s),opt=x=>`<select data-pk="${x.id}" aria-label="Which document is ${E(x.name)}?">${known(x.slot)?'':'<option value="" selected>Which document is this?</option>'}${S.map(s=>`<option value="${s[0]}"${s[0]===x.slot?' selected':''}>${s[1]}</option>`).join('')}</select>`;
  const file=x=>`<div class="pkf"><span class="pkn">${E(x.name)}<small>${x.err?`<span class="am">${E(x.err)}</span>`:(pkN(x)<x.n?pkN(x)+' of ':'')+pgs(x.n)+(x.ras?', added as pictures (protected or form PDF)':'')}${pkPg(x).bad?` <span class="am">Type pages like 1-4 or 1, 3, up to ${x.n}.</span>`:''}</small>${!x.err&&x.n>1?`<label class="pgl">Pages <input type="text" data-pg="${x.id}" value="${E(pkPg(x).s)}" placeholder="all" maxlength="40" autocomplete="off" inputmode="numeric"></label>`:''}</span>${x.err?'':known(x.slot)?`<span class="pkm">Reassign${opt(x)}</span>`:opt(x)}<button type="button" class="dx" data-pkx="${x.id}" aria-label="Remove ${E(x.name)}">×</button></div>`;
  const rest=pkF.filter(x=>x.lazy),loose=pkF.filter(x=>!x.lazy&&(x.err||!known(x.slot))),un=loose.filter(x=>!x.err).length;
  $('pkg-l').innerHTML=(loose.length?`<li class="pkl"><b class="am">${un?'Tell me which document '+(un===1?'this is':'these are'):'Not added'}</b>${loose.map(file).join('')}</li>`:'')+S.map(s=>{
    const g=pkGood(s[0]),made=s[0]==='lopa'&&pkMade(),nm=g.length||made?[]:pkNames(s),i=s[3]&&all().find(z=>z.id===s[3]),x=i&&exps(i).find(z=>z.s===(s[4]||'x')),ok=g.length||made;
    return`<li><div class="pkh"><span class="pkc${ok?' y':''}" aria-hidden="true">${ok?'✓':'○'}</span><span><b>${s[1]}</b>${s[2]?` <small>${s[2]}</small>`:''}${x&&x.v?` <small class="${x.bad?'am':''}">${s[2]?'· ':''}${E(x.m)}</small>`:''}${made?' <small>Made from your LOPA details here</small>':''}${nm.length?`<small class="pkw">In your folder: ${E(nm.join(', '))}</small>`:''}</span><span class="pkb">${s[5]&&!g.length?`<button type="button" class="inl" data-form="${s[5]}">${made?'Edit':'Make yours'}</button>`:''}<button type="button" class="inl" data-pka="${s[0]}" aria-label="${nm.length?'Choose the':'Add a'} file: ${s[1]}">${nm.length?'Choose':'Add'}</button></span></div>${g.map(file).join('')}${g.length>1&&s[0]!=='more'?`<p class="pk2">${g.length} files, ${pgs(g.reduce((t,x)=>t+pkN(x),0))}. Remove any that AFAC doesn’t need with its ×, or choose pages.</p>`:''}</li>`}).join('');
  const ro=$('pkg-l').dataset.rest==='1';if(rest.length)$('pkg-l').innerHTML+=`<li><details class="pko"${ro?' open':''}><summary>${rest.length===1?'1 other file':rest.length+' other files'} in your folder, left out</summary>${rest.map(x=>`<div class="pkf"><span class="pkn">${E(x.name)}</span>${opt(x)}</div>`).join('')}</details></li>`;
  $('pkg-h').textContent='AIU application PDF'+(val('s.dep','')?' · trip of '+dmy(val('s.dep')):'');
  // an AIU is good for up to 180 days: a sooner trip's may do for this one
  const d0=val('s.dep',''),e0=aiuEnd(),sn=d0&&trips().find(x=>x.t!==cur&&!x.past&&x.dep&&x.dep>=today()&&x.dep<d0&&add(x.dep,179)>=e0&&(doc[(x.t==='0'?'':'t.'+x.t+'.')+'s.mx']?.v??TOGGLES_ON.includes('mx')));$('pkg-e').hidden=!sn;if(sn)$('pkg-e').textContent=`Your ${dmy(sn.dep)} trip is sooner. Its AIU may cover this one too.`;
  const fo=!!pkDocs;$('pkg-t').innerHTML=fo?`AFAC wants all your documents in one PDF. These come from your <b style="color:var(--text-primary)">${E(pkDocs.name)}</b> folder, sorted by file name; check that each is in the right place.${pkSub?' Files inside subfolders aren’t included.':''} <b style="color:var(--text-primary)">They stay on this computer:</b> nothing is uploaded.`:pkTop()+PKT0;
  $('pkg-fo').hidden=!(pkCan||pkLook())||!!pkF.some(x=>x.dir);$('pkg-fo').textContent=pkDocs?'Use my folder':'Select my subfolder';$('pkg-fo').disabled=!!pkBusy;$('pkg-pick').textContent=pkF.length?'Add other files':'Choose your files';$('pkg-pick').classList.toggle('primary',!pkF.length&&!pkCan&&!pkLook());
  const m=pkMiss(),any=pkF.some(x=>!x.err&&known(x.slot))||pkMade();
  $('pkg-s').innerHTML=pkBusy?E(pkBusy):(m.length?[['Still to choose',m.filter(s=>pkNames(s).length)],['Still missing',m.filter(s=>!pkNames(s).length)]].filter(x=>x[1].length).map(x=>`<span class="am">${x[0]}: ${x[1].map(s=>s[1]).join(', ')}.</span>`).join(' '):'<b>All documents are in.</b>')+(un?` <span class="am">${un===1?'1 file isn’t':un+' files aren’t'} placed yet and will be left out.</span>`:'');
  $('pkg-go').disabled=!!pkBusy||!any||pkF.some(x=>!x.err&&known(x.slot)&&pkPg(x).bad);$('pkg-pick').disabled=!!pkBusy;$('pkg-go').textContent=m.length&&any?'Make the PDF anyway':'Make the PDF';$('pkg-go').hidden=!!pkOut;$('pkg-clr').hidden=!pkF.length;
  $('pkg-r').hidden=!pkOut||!!pkBusy;$('pkg-back').textContent='‹ '+(pkOut?'Back without saving':pkHome());
  if(pkOut)$('pkg-r').innerHTML=`<p><b>${E(pkOut.name)}</b><br>${pgs(pkOut.n)}, ${mb(pkOut.blob.size)}${pkOut.big?` (${mb(pkOut.big.blob.size)} at full size)`:''}</p>${pkOut.big?'<p class="am">Scans were made lighter so the PDF is easy to email. Check that the small print reads well.</p>':''}<ol>${pkOut.toc.map(t=>`<li>${E(t[0])} <small>page${t[2]>t[1]?'s '+t[1]+' to '+t[2]:' '+t[1]}</small></li>`).join('')}</ol>${pkOut.blob.size>18e6?`<p class="am">This may be too large to email. Many email services stop at about 25 MB, and attachments grow by about a third when sent.${pkOut.big||pkOut.min?' Try smaller scans, or leave out pages AFAC doesn’t need.':''}</p>`:''}${pkOut.big||pkOut.min||pkOut.blob.size<5e6?'':'<div class="btns"><button type="button" class="btn'+(pkOut.blob.size>18e6?' primary':'')+'" id="pkg-sm">Make it smaller</button></div>'}${pkAsk?`<p class="am">Your ${E(pkTo().name)} folder already has a file with this name.</p>`:''}<div class="btns">${pkBtns()}</div><div class="btns">${iOS||pkCan?'':`<a class="btn" href="${pkOut.url}" target="_blank" rel="noopener">Look it over</a>`}${pkOut.big?'<button type="button" class="btn" id="pkg-big">Use full size</button>':''}</div><p class="hint" style="margin:8px 0 0">${iOS?'Choose Save to Files and pick the folder with your AIU documents (iCloud, Google Drive, Dropbox or On My iPhone). Look it over there before you send it.':pkCan&&!pkTo()?'Pick the folder with your AIU documents once, and this browser remembers it. Google Drive, Dropbox, iCloud or a local folder all work the same way. You can look the PDF over from the checklist.':pkCan?(bnRW?'':'Your browser may ask to save changes to the folder. Choose Save changes: that’s how the PDF gets there. ')+'You can look it over from the checklist.':'Look it over before you send it.'}</p>`}
const pkKey=()=>[cur,pkName(),pkSlots().map(s=>s[0]),...['reg','own','mfr','typ','seats'].map(k=>val('s.lopa.'+k,''))].join('|');   // what the finished PDF depends on besides the files
// puts pictures and PDF pages into D; sm = lighter pictures for some pages, l = just these pages
const pkPen=D=>{const pic=async p=>{const i=await D.embedJpg(p.d);if(p.pt)return D.addPage(p.pt).drawImage(i,{x:0,y:0,width:p.pt[0],height:p.pt[1]});
      const[W,H]=p.w>p.h?[792,612]:[612,792],k=Math.min((W-72)/p.w,(H-72)/p.h);D.addPage([W,H]).drawImage(i,{x:(W-p.w*k)/2,y:(H-p.h*k)/2,width:p.w*k,height:p.h*k})};
    const put=async(b,sm=[],l=null)=>{const s=await PDFLib.PDFDocument.load(b),I=l||s.getPageIndices(),c=await D.copyPages(s,I.filter(n=>!sm[n]));for(const n of I)sm[n]?await pic(sm[n]):D.addPage(c.shift())};return{pic,put}};
async function pkBuild(){await pkLoad('pdf-lib-1.17.1.min.js');const D=await PDFLib.PDFDocument.create(),toc=[],{pic,put}=pkPen(D);D.setTitle('AIU application documents'+(val('s.lopa.reg','')?': '+safe(val('s.lopa.reg')):''));
    for(const s of pkSlots()){const from=D.getPageCount()+1;
      for(const x of pkGood(s[0])){const l=pkPg(x).l;if(x.pdf)await put(x.pdf,x.sm,l);else for(const[n,p]of x.pics.entries())if(!l||l.includes(n))await pic(x.sm?.[n]||p)}
      if(s[0]==='lopa'&&pkMade()){if(!window.jspdf)throw Error('The LOPA maker hasn’t loaded. Reload the page with a connection, then try again.');lopaFill();await put(new Uint8Array(lopaPdf().output('arraybuffer')))}
      if(D.getPageCount()>=from)toc.push([s[1],from,D.getPageCount()])}
    const blob=new Blob([await D.save()],{type:'application/pdf'});return{key:pkKey(),blob,url:URL.createObjectURL(blob),name:pkName(),n:D.getPageCount(),toc}}
async function pkMake(){pkBusy='Making the PDF…';$('pkg-m').textContent='';pkDraw();
  try{pkOut=await pkBuild();if(pkOut.blob.size>=5e6)return pkShrink(1)}
  catch(e){$('pkg-m').textContent='Couldn’t make the PDF: '+e.message}
  pkBusy='';pkDraw();if(pkOut)$('pkg-r').scrollIntoView({block:'nearest'})}
// ---- the pilot's documents folder, picked once. Google Drive, Dropbox, iCloud or plain local: on a computer each is just a folder. Chrome and Edge only; elsewhere Downloads or the share sheet.
// The browser keeps the folder (IndexedDB, this device only; the practice copy keeps nothing) and asks the pilot again before the app may use it.
const pkCan=!iOS&&'showDirectoryPicker'in window;let pkDir=null,pkDocs=null,pkAsk='',pkPick=false;   // pkDocs = the documents folder selected in the e-Binder; pkDir = where the PDF was last saved, if that's another one
// Safari and Firefox on a computer: no lasting connection, but the pilot can choose the folder for one look (a file box that takes a folder). pkShim makes what it gives look like Chrome's folder, read-only,
// so everything that reads the folder works the same. It lasts until the page is reloaded
const pkLook=()=>!pkCan&&!isPhone();
function pkShim(files){const mk=name=>({kind:'directory',name,m:new Map(),async*values(){yield*this.m.values()},async getFileHandle(n){const h=this.m.get(n);if(h?.kind==='file')return h;throw new DOMException('not there','NotFoundError')},async queryPermission(o){return o?.mode==='readwrite'?'denied':'granted'},async requestPermission(o){return this.queryPermission(o)}});let root=null;
  for(const f of files){const p=(f.webkitRelativePath||f.name).split('/'),n=p.pop();root??=mk(p[0]||'Your folder');let d=root;for(const q of p.slice(1)){if(!d.m.has(q))d.m.set(q,mk(q));d=d.m.get(q)}d.m.set(n,{kind:'file',name:n,getFile:async()=>f})}return root}
const pkChoose=()=>new Promise(r=>{const x=$('pk-dir');x.value='';x.onchange=()=>{const h=pkShim([...x.files]);if(!h)say('Nothing was found in that folder. Put your documents in it first, then look again.');r(h)};x.oncancel=()=>r(null);x.click()});
const pkTo=()=>pkDir||pkDocs;
const pkDb=(mode,f)=>new Promise((y,n)=>{const o=indexedDB.open('cfo-pkg',1);o.onupgradeneeded=()=>o.result.createObjectStore('h');o.onerror=()=>n(o.error);o.onsuccess=()=>{const t=o.result.transaction('h',mode),q=f(t.objectStore('h'));t.oncomplete=()=>{o.result.close();y(q.result)};t.onerror=()=>{o.result.close();n(t.error)}}});
const pkKeep=async(h,k='dir')=>{k==='dir'?pkDir=h:pkDocs=h;if(!FRESH)try{await pkDb('readwrite',s=>s.put(h,k))}catch{}};
const pkAllow=async(h,mode)=>!h.requestPermission||await h.requestPermission({mode})==='granted';
async function pkInto1(h,name,blob=pkOut.blob){const f=await h.getFileHandle(name,{create:true}),w=await f.createWritable();await w.write(blob);await w.close();if((await f.getFile()).size!==blob.size)throw Error('the file came out incomplete')}
// how: '' = first try, 'replace', 'both', 'change' = pick another folder
async function pkFolder(how=''){const M=t=>$('pkg-m').textContent=t;M('');let h=pkTo();
  try{if(!h||how==='change'){try{h=await window.showDirectoryPicker({id:'aiu-docs',mode:'readwrite'})}catch(e){if(e.name!=='AbortError')throw e;pkPick=true;pkDraw();return M('No folder was chosen. If Chrome wouldn’t let you use that one, try “Choose where to save”.')}await pkKeep(h)}
    if(!await pkAllow(h,'readwrite')){pkPick=true;pkDraw();return M(`Chrome needs your OK to save in ${h.name}. Tap the button again and choose Allow.`)}
    let name=pkOut.name;const has=async n=>{try{await h.getFileHandle(n);return true}catch(e){if(e.name==='NotFoundError')return false;throw e}};
    if(how!=='replace'&&await has(name)){if(how!=='both'){pkAsk=name;pkDraw();return}for(let n=2;await has(name);n++)name=pkOut.name.replace(/\.pdf$/,`-${n}.pdf`)}
    await pkInto1(h,name);pkAsk='';pkSaved(name,h.name)}
  catch(e){pkAsk='';pkPick=true;if(e.name==='NotFoundError'){if(pkDir)pkDir=null;else pkDocs=null}pkDraw();M(e.name==='NotFoundError'?'That folder isn’t there any more. Pick it again.':`Couldn’t save in that folder (${e.message}). Try “Choose where to save”.`)}}
// the ordinary save window, for a folder Chrome won't hand over
async function pkSaveAs(){try{const f=await window.showSaveFilePicker({id:'aiu-docs',suggestedName:pkOut.name,types:[{description:'PDF',accept:{'application/pdf':['.pdf']}}]}),w=await f.createWritable();await w.write(pkOut.blob);await w.close();pkSaved(f.name,'*')}
  catch(e){if(e.name!=='AbortError')$('pkg-m').textContent='Couldn’t save there: '+e.message+'. Use Save to Downloads.'}}
// dir: folder's name, '*' = chosen in the save window, '' = Downloads or the share sheet
function pkSaved(name,dir){pkAsk='';pkLast=new File([pkOut.blob],name,{type:'application/pdf'});pkNote({...pkOut,name},dir);$('f-pkg').close()}   // the e-Binder's box (or the AIU line) says the rest
const pkHome=()=>$('f-fp').open?'Back to the flight plan PDF':'Back to the checklist',pkHand=n=>[pkDir,pkDocs].find(h=>h&&h.name===n);
// ---- the documents folder in the Binder: selected once on this computer, its files listed and opened here. std = the web-link box, which also serves phones
let pkLs=null;const pkView={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',txt:'text/plain'},pkExt=n=>(/\.([a-z0-9]+)$/i.exec(n)||[,''])[1].toLowerCase();
const pkOwn=h=>/^AIU-Application.*\.pdf$/i.test(h.name);   // the PDF built here isn't one of the pilot's documents
const pkFolderUi=(std,F)=>bnBox(std,F);
async function pkList(st){const it=[];for await(const h of st.at(-1).values())if(!/^[.~]|^Icon\r?$|^desktop\.ini$/i.test(h.name))it.push(h);it.sort((a,b)=>(a.kind==='file')-(b.kind==='file')||a.name.localeCompare(b.name,'en',{numeric:true}));pkLs={st,it,root:st.length>1?pkLs?.root:it};if(st.length<2){await aiuScan(it);await bnScan(it)}if(ready)calm()}
// reads the folder again only where the browser already allows it, so nothing pops up
const pkPeek=()=>{if(pkDocs&&!(pkLs?.st.length>1))pkDocs.queryPermission?.({mode:'read'}).then(q=>{if(q==='granted')return pkList([pkDocs])}).catch(()=>{})};
const pkFold=o=>{fold.pkls=o;lsSet('cfo.fold',fold)};
async function pkDocsDo(b){const no=e=>{if(e.name==='NotFoundError'){pkLs=null;draw();say('That folder or file isn’t there any more. Select your folder again.')}else say('Couldn’t open it: '+e.message)};
  if(b.id==='pkd-sel'&&!pkCan){const h=await pkChoose();if(!h)return;pkDocs=h;lsSet('cfo.fl',null);pkSkip.clear();pkFold(false);$('toast').hidden=true;await pkList([h]).catch(no);if($('toast').hidden)say('Folder checked. Nothing new to check off.');return}
  if(b.id==='pkd-sel'){let h;try{h=await window.showDirectoryPicker({id:'docs',mode:'read'})}catch(e){return e.name==='AbortError'?0:no(e)}await pkKeep(h,'docs');pkSkip.clear();pkFold(false);return pkList([h]).catch(no)}
  if(b.id==='pkd-ls'&&pkLs&&fold.pkls){pkFold(false);return redraw('#pkd-ls')}
  try{if(!await pkAllow(pkDocs,'read'))return say('Chrome needs your OK to look in that folder.');if(b.id==='pkd-ls'){pkFold(true);await pkList([pkDocs]);return document.getElementById('pkd-ls')?.focus({preventScroll:true})}
    if(b.dataset.pkup)return await pkList(pkLs.st.slice(0,-1));const x=pkLs.it[b.dataset.pkf];if(x.kind==='directory')return await pkList([...pkLs.st,x]);pkTab(await x.getFile(),b)}catch(e){no(e)}}
// only PDFs, pictures and plain text are opened, under their own type, so a file can't run anything in this page's name
function pkTab(f,b){const u=URL.createObjectURL(new Blob([f],{type:pkView[pkExt(f.name)]||'text/plain'}));if(window.open(u,'_blank'))return;const a=document.createElement('a');a.className=b.className;a.href=u;a.target='_blank';a.textContent='Ready: open '+f.name;b.replaceWith(a);a.focus()}
// from the Binder: open the saved PDF, or say that it's gone
async function pkShow(b){const s=pkState(),d=pkHand(s.dir);try{if(!await pkAllow(d,'read'))return say('Chrome needs your OK to look in that folder.');pkTab(await(await d.getFileHandle(s.name)).getFile(),b)}
  catch(e){say(e.name==='NotFoundError'?`It isn’t in your ${s.dir} folder any more. It may have been moved or renamed.`:'Couldn’t open it: '+e.message)}}
const pkBtns=()=>{const b=(id,t,c='')=>`<button type="button" class="btn${c}" id="${id}">${t}</button>`;if(!pkCan)return b('pkg-save',iOS?'Save or share the PDF':'Save the PDF',' primary');
  if(pkAsk)return b('pkg-rep','Replace it',' primary')+b('pkg-both','Keep both');
  return b('pkg-dir',pkTo()?'Save in folder: '+E(pkTo().name):'Save in my AIU folder',' primary')+(pkTo()?b('pkg-chg','Change folder'):'')+(pkPick?b('pkg-as','Choose where to save'):'')+b('pkg-save','Save to Downloads')};
// ---- what the checklist remembers about the PDF (never the file): this trip's s.pkg.on = day saved, s.pkg.d = pages|size|name|Binder dates then|folder's name ('*' = chosen in the save window, blank = Downloads or the share sheet), s.pkg.ok = looked over. Synced like the checks
const pkSig=()=>pkSlots().map(s=>{const i=s[3]&&all().find(z=>z.id===s[3]),x=i&&exps(i).find(z=>z.s===(s[4]||'x'));return x&&x.v||''}).join();
function pkNote(o,dir=''){set('s.pkg.on',today());set('s.pkg.d',[o?o.n:'',o?mb(o.blob.size):'',o?o.name:'',pkSig(),dir.replace(/\|/g,' ')].join('|'));draw()}
function pkState(){const on=val('s.pkg.on','');if(!on)return null;const[n,size,name,sig,dir='']=String(val('s.pkg.d','')).split('|');return{on,n:+n,size,name,dir,old:sig!==pkSig()}}
// ---- the AIU box in the Binder, in place of the AIU Paperwork line (b-aiu). It follows the permit's life:
// apply = no AIU that lasts through this trip: the application PDF. have = the permit and receipt were issued at the AOE: originals in the paper binder, scans in the folder, valid-through date and folio.
// Shared by all trips: e.b-aiu.x (valid through), c.b-aiu.orig/perm/rec, s.aiu.folio. This trip only: s.pkg.have = 1 the pilot says there's a permit, 'no' there isn't
const aiuEnd=()=>val('s.ret','')||val('s.dep','')||today(),aiuOk=()=>{const x=val('e.b-aiu.x',''),e=aiuEnd();return!!x&&x>=e&&(e<today()||x>=today())};
const aiuMode=()=>{if(aiuOk())return'have';if(val('e.b-aiu.x',''))return'apply';const h=String(val('s.pkg.have','')),d=val('s.dep','');return h==='1'||(h!=='no'&&d&&d<=today())?'have':'apply'};
// the e-Binder line, always there: its two boxes say the scans are in the folder, and the date says whether it lasts through this trip. Without such a date it isn't counted as missing (mine)
const aiuItem=i=>({...i,t:'AIU Permit and Receipt',s:aiuMode()==='have'?'Scans here; carry the originals':'Issued at your airport of entry',xl:'Valid through',go:undefined,subs:[['perm','Permiso, front and back'],['rec','Receipt']],d:'AFAC issues both on paper at your airport of entry. Until then, this line doesn’t count as missing. '+(pkCan||!isPhone()?'Scan them as soon as you have them: whole pages, with all four edges showing. Save them in your folder, e.g. <span class="mono">N12345-AIU-Permiso-exp-20Oct2027</span> and <span class="mono">N12345-AIU-Receipt</span>; the scans go':'Add them here as soon as you have them; the scans go')+' in your Enhanced AFAC Flight Plan emails. Carry the originals: the crew must have the permit and payment receipt, and you’ll often be asked to show them.'});
// the application's "PDF ready" box isn't a checkmark of its own: it's the PDF (s.pkg), or the email it went in
const aiuReady=()=>{const p=pkState();return!!p&&!p.old};
function aiuTick(on){const s=pkState(),w=['on','d'].map(x=>['s.pkg.'+x,val('s.pkg.'+x,'')]),back=()=>{w.forEach(x=>set(x[0],x[1]));draw()};
  if(on){if(!s)pkNote();else if(s.old){const d=String(val('s.pkg.d','')).split('|');d[3]=pkSig();set('s.pkg.d',d.join('|'))}return}
  if(chk(all().find(i=>i.id==='aiu'),'sent'))return say('You’ve emailed it. Uncheck Emailed first.');
  w.forEach(x=>set(x[0],''));say('Marked as not built. Any file you saved is still there.',back)}
const aiuSt=i=>{const v=i.subs.map(x=>!!chk(i,x[0]));return{done:aiuOk()&&v.every(Boolean),stale:false,some:v.some(Boolean)||aiuOk()}};
// what's left to do on that line, in words
const aiuTell=i=>{const x=val('e.b-aiu.x','');return!x&&i.subs.every(z=>chk(i,z[0]))?`<p class="chg"><button type="button" class="lnk go" data-go="b-aiu" data-k="e.b-aiu.x">Add its Valid through date</button> to finish. It’s in line 1 of the permit.</p>`:x&&!aiuOk()&&aiuMode()==='apply'?'<p class="chg">This trip needs a new one. Once it’s issued, enter its date here. <button type="button" class="lnk go" id="aiu-go">Go to your AIU application</button></p>':''};
const aiuMore=()=>`<label class="nl" style="max-width:220px">Folio number<input type="text" id="aiu-fo" maxlength="24" autocomplete="off" spellcheck="false" placeholder="e.g. 2026123456" value="${E(val('s.aiu.folio',''))}"></label><p class="hint">Both are on the permit: the date in line 1, the Folio at the upper right. The receipt has a different Folio.</p>${aiuMode()==='have'?'<div class="btns" style="margin:0 0 8px"><button type="button" class="btn sm" id="aiu-new">I need a new AIU</button></div>':''}`;
const aiuSub=()=>{if(aiuMode()==='have')return aiuSt(all().find(i=>i.id==='b-aiu')).done?' · AIU current ✓':'';const p=pkState();return p?p.old?' · AIU PDF needs rebuilding':' · AIU PDF built ✓':''};
// back to applying: the permit on the AIU line isn't good for this trip after all. Undo puts it back
function aiuSet(){const K0=['e.b-aiu.x','s.aiu.folio','c.b-aiu.orig','c.b-aiu.perm','c.b-aiu.rec','s.pkg.have'],w=K0.map(x=>[x,val(x,'')]);K0.slice(0,5).forEach(x=>{if(val(x,''))set(x,x[0]==='c'?0:'')});set('s.pkg.have','no');
  fold.two=false;open.delete('b-aiu');lsSet('cfo.fold',fold);draw();document.getElementById('i-aiu')?.scrollIntoView({block:'center'});say('Back to applying: build and email the AIU application.',()=>{w.forEach(x=>set(x[0],x[1]));draw()})}
// scans recognized by name in the selected folder; a one-page permit gets a question, because the back is easily missed
let aiuSc={};const aiuPerm=/(?=.*\baiu\b).*\b(permi[st]\w*|autorizacion)\b|^(?!.*\b(propietario|dueno|owner|menor|radio|pesca|migra\w*|conducir|armas?)\b).*\bpermiso\b/,aiuRec=/(?=.*\b(aiu|sct|afac)\b).*\b(receipt|recibo|comprobante)\b/;
async function aiuScan(it){const nm=n=>' '+n.replace(/\.[a-z0-9]+$/i,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ',F=it.filter(h=>h.kind==='file'&&/\.(pdf|jpe?g|png|heic)$/i.test(h.name)&&!/^AIU-Application/i.test(h.name)),pick=r=>F.filter(h=>r.test(nm(h.name))).at(-1);
  const r=pick(aiuRec),p=pick(aiuPerm),o={rec:r?.name,perm:p?.name};if(p)try{if(!/\.pdf$/i.test(p.name))o.n=1;else{await pkLoad('pdf-lib-1.17.1.min.js');o.n=(await PDFLib.PDFDocument.load(await(await p.getFile()).arrayBuffer(),{ignoreEncryption:true})).getPageCount()}}catch{}
  aiuSc=o;if(ready)calm()}
// inside the Email AIU Application line: what's next. Build, send, wait for the reply
function pkBox(i){if(!on('mx')||aiuMode()==='have')return'';const s=pkState(),x=val('e.b-aiu.x',''),sent=chk(i,'sent'),conf=chk(i,'conf');
  const bt=(id,t,c='')=>`<button type="button" class="btn${c}"${id==='build'?' data-form="pkg"':` id="pkb-${id}"`}>${t}</button>`,lk=(id,t)=>`<button type="button" class="lnk go"${id==='build'?' data-form="pkg"':` id="pkb-${id}"`}>${t}</button>`,can=s&&s.dir&&pkHand(s.dir),send=`<button type="button" class="btn primary" id="ml-go">Email AFAC${maoe()?' at '+E(maoe()):''}</button>`,to=val('s.pkg.to',''),moved=!sent&&to&&maoe()&&to!==maoe()?`<p class="am">You emailed ${E(to)}. Your airport of entry is now ${E(maoe())}, so email them too.</p>`:'';
  // what the folder has for it, and a permit found there that's still good
  const need=bnHere()?pkSlots().filter(z=>z[0]!=='more'&&!(z[0]==='lopa'&&pkMade())).filter(z=>{const[id,c]=pkLine(z);return!bnOf(id).some(y=>c===null||(y[1]==='sic')===c)}):null,pm=bnOf('b-aiu').find(y=>y[1]==='perm'&&y[3].length===10&&y[3]>=aiuEnd());
  const inF=(need?need.length?`<p class="am">Not in your folder yet: ${need.map(z=>z[1]).join(', ')}.</p>`:'<p class="pky">✓ Every document it needs is in your folder.</p>':'')+(pm?`<p>Your folder has an AIU permit good through ${dmy(pm[3])}: ${E(pm[0])}. If it’s yours for this trip, ${aiuHave('enter that date in your e-Binder')}.</p>`:'');
  const ran=x&&!sent?`<p class="am">Your AIU ${x<today()?'ran out':'runs out'} ${dmy(x)}${x<today()?'':', before this trip ends'}.</p>`:'';
  const file=s&&s.n?`<p class="hint">Built ${dmy(s.on)}: ${pgs(s.n)}, ${E(s.size)}. ${s.dir&&s.dir!=='*'?`Saved in your <b>${E(s.dir)}</b> folder as`:'Saved as'} <span class="mono">${E(s.name)}</span>.</p>`:'',links=(...l)=>`<p class="pkl">${l.filter(Boolean).join('')}</p>`,open=can?lk('open','Open the PDF'):'',name=s&&s.n?lk('cp','Copy file name'):'';
  // on a phone it's the computer's job, but nobody is stuck without one
  const go=w=>!pkCan&&isPhone()?`<p><b>${w} the PDF on your computer.</b> It picks up every file from your folder; this Checklist then shows it here as ready.</p>${links(lk('build','No computer? '+w+' it here'))}`:`<div class="btns">${bt('build',w+' the PDF',' primary')}</div>`;
  let t;
  if(conf)t=s?.old?'<p class="am">A date for one of its documents has changed since you built it. Ask AFAC whether they need the new one.</p>'+links(open,lk('build','Rebuild the PDF')):open?links(open):'';
  else if(sent)t=`<p>${s?.old?'<span class="am">A date for one of its documents has changed since you built it. Ask AFAC whether they need the new one.</span>':'Waiting for AFAC’s confirmation. If you hear nothing, call or WhatsApp the airport’s AFAC office.'}</p>`+links(open,s?.old?lk('build','Rebuild the PDF'):'',`<a class="lnk go" href="${AFAC}${maoe()?'#'+E(maoe()):''}" target="_blank" rel="noopener">${maoe()?'AFAC at '+E(maoe()):'AFAC contacts'}</a>`);
  else if(!s)t=ran+inF+go('Build')+`<p class="hint">Merges your documents into the one PDF that AFAC wants. Have it already? Check PDF ready.</p>`;
  else if(s.old)t=ran+'<p class="am">An e-Binder date for one of its documents has changed since you built it. Rebuild it with the new document.</p>'+inF+go('Rebuild')+file+links(open);
  else t=ran+file+`<div class="btns">${send}</div><p class="hint">${s.n?'Look over every page first, then attach it to your email.':'Attach your PDF to the email.'}</p>`+links(open,lk('build',s.n?'Rebuild the PDF':'Build one here'),name);
  return`<div class="pkbox" id="i-pk-aiu">${maoeF('maoe')}${moved}${t}</div>`}
const aiuHave=t=>`<button type="button" class="lnk go" data-go="b-aiu" data-k="e.b-aiu.x">${t}</button>`;
{document.addEventListener('click',e=>{const k=e.target.closest('button')?.id;
    const fb=e.target.closest('#pkd-sel,#pkd-ls,[data-pkf],[data-pkup]');if(fb)pkDocsDo(fb);
    if(k==='pkb-open')pkShow(e.target.closest('button'));if(k==='pkb-cp')navigator.clipboard.writeText(pkState().name).then(()=>say('File name copied.'),()=>say('Couldn’t copy. Select the name above instead.'));
    // a newer permit: the old one's date, folio and checks go. Undo puts them back
    if(k==='aiu-go'){fold.two=false;lsSet('cfo.fold',fold);draw();(document.getElementById('i-aiu')||$('p-two')).scrollIntoView({behavior:'smooth',block:'center'})}});
  document.addEventListener('change',e=>{if(e.target.id==='aiu-fo')set('s.aiu.folio',e.target.value.trim());})}
function pkOpen(b){if(pkOut&&pkOut.key!==pkKey())pkOut=null;$('pkg-m').textContent='';pkDraw();$('f-pkg').showModal();$('f-pkg').querySelector('.dsc').hint();pkLoad('pdf-lib-1.17.1.min.js').catch(()=>{});pkSync()}
const pkTop=()=>{const s=pkState();return(s&&s.n&&!s.old?`<b class="pky">Already built ${dmy(s.on)}.</b> It was saved as <span class="mono">${E(s.name)}</span>, so you only need this to make a new one.<br>`:'')+`<b style="color:var(--text-primary)">Easier on ${isPhone()?'your computer, in Chrome or Edge':'this computer in Chrome or Edge'},</b> which picks up every file for you.<br>`};
const PKT0=$('pkg-t').innerHTML;
{
  const D=$('f-pkg'),I=$('pkg-in');
  $('pkg-x').onclick=()=>D.close();
  // every way off the form (the button, the ×, Esc) lands where it was opened from, at the result. A PDF that wasn't saved is dropped; the folder's files load again next time
  D.addEventListener('close',()=>{pkOut=null;pkAsk='';pkDraw();if($('f-fp').open)return;fold.two=false;lsSet('cfo.fold',fold);draw();(document.getElementById('i-aiu')||document.querySelector('.pkbox'))?.scrollIntoView({block:'center'});pkPeek()});
  const pick=s=>{pkInto=s;I.value='';I.click()};$('pkg-pick').onclick=()=>pick('');I.onchange=()=>{if(I.files.length)pkAdd(I.files,pkInto)};
  $('pkg-go').onclick=pkMake;$('pkg-clr').onclick=()=>{pkF=[];pkSkip.clear();pkOut=null;$('pkg-m').textContent='';pkDraw()};
  D.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||pkBusy)return;if(b.dataset.pka)pick(b.dataset.pka);if(b.dataset.pkx){const g=pkF.find(x=>x.id===b.dataset.pkx);if(g.dir)pkSkip.add(g.name);pkF=pkF.filter(x=>x.id!==b.dataset.pkx);pkOut=null;pkDraw()}
    if(b.id==='pkg-sm')pkShrink();if(b.id==='pkg-big'){pkOut=pkOut.big;pkAsk='';pkDraw()}
    if(b.dataset.back)D.close();if(b.id==='pkg-fo'){if(pkDocs)pkSync();else pkDocsDo({id:'pkd-sel'}).then(()=>{if(pkDocs)pkSync()})}
    if(b.id==='pkg-dir')pkFolder();if(b.id==='pkg-chg')pkFolder('change');if(b.id==='pkg-rep')pkFolder('replace');if(b.id==='pkg-both')pkFolder('both');if(b.id==='pkg-as')pkSaveAs();
    if(b.id==='pkg-save'){const f=new File([pkOut.blob],pkOut.name,{type:'application/pdf'});if(iOS&&navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).then(()=>pkSaved(pkOut.name,'')).catch(e=>{if(e.name!=='AbortError')$('pkg-m').textContent='The share sheet didn’t open. Tap the button again.'});else{const a=document.createElement('a');a.href=pkOut.url;a.download=pkOut.name;a.click();pkSaved(pkOut.name,'')}}});
  D.addEventListener('change',e=>{const g=e.target.dataset.pg;if(g&&!pkBusy){const x=pkF.find(z=>z.id===g),o=lsGet('cfo.pgs',{}),v=e.target.value.trim();if(!v||/^all$/i.test(v))delete o[x.name];else o[x.name]=v;lsSet('cfo.pgs',o);pkOut=null;return pkDraw()}const k=e.target.dataset.pk;if(k&&!pkBusy)pkPut(pkF.find(x=>x.id===k),e.target.value)});
  D.addEventListener('toggle',e=>{if(e.target.classList?.contains('pko'))$('pkg-l').dataset.rest=e.target.open?'1':''},true);
  D.addEventListener('dragover',e=>e.preventDefault());D.addEventListener('drop',e=>{e.preventDefault();if(!pkBusy&&e.dataTransfer.files.length)pkAdd(e.dataTransfer.files,'')});
  if(pkCan&&!FRESH)Promise.all(['dir','docs'].map(k=>pkDb('readonly',s=>s.get(k)))).then(([a,b])=>{pkDir=a||null;pkDocs=b||null;if((a||b)&&ready)calm();pkPeek()}).catch(()=>{});
  for(const k of['lopa','f-own'])$(k).addEventListener('close',()=>{if(D.open){pkOut=null;pkDraw()}});   // made or edited from here
}
