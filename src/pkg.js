// ---- AIU package: the pilot's own files, put in order and merged into one PDF. TEST only for now (?test in the address).
// Nothing is uploaded or stored: the files stay in this page's memory until it is reloaded. pdf-lib merges; pdf.js is loaded only for a PDF that pdf-lib can't take (protected, or a form it can't flatten), whose pages then go in as pictures.
// Slot: [id, title, what it should be, binder item with its expiration date, whose date, maker]
// Wayne's numbered order (3 to 8), the order the Enhanced AFAC Flight Plan package needs: there the AIU and receipt (1, 2) go in front, manifest and flight plans (9, 10) behind
const pkSlots=()=>[['reg','Aircraft registration','','b-reg'],['aw','Airworthiness certificate',''],['elt','ELT registration','406 MHz','b-elt'],['ins','Insurance binder','English, plus Spanish if you have it','b-ins'],
  ...(on('llc')?[['own','Owner’s letter','The signed, notarized copy','b-llc','','own']]:[]),
  ['lic','Pilot license','Both sides'],['med','Pilot medical',on('bmed')?'BasicMed course certificate':'','b-med','pic'],...(on('cop')?[['lic2','Copilot license','Both sides'],['med2','Copilot medical','','b-med','sic']]:[]),
  ['lopa','LOPA','','','','lopa'],['more','Anything else','Optional']];
let pkF=[],pkOut=null,pkBusy='',pkInto='';
// file name -> slot. The first match wins, so ELT registration is tested before registration
const pkGuess=name=>{const n=' '+name.replace(/\.[a-z0-9]+$/i,'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/(\d)([a-z])/gi,'$1 $2').replace(/([a-z])(\d)/gi,'$1 $2').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ',two=on('cop')&&/ co ?pilot| sic /.test(n)?'2':'';
  const r=[['elt',/ elt | 406 |beacon| noaa /],['med',/medical| basic ?med| bmed | cmec |medico/],['lopa',/ lopa |seating|cabin layout/],['aw',/airworth|aeronaveg/],['',/full policy|complete policy|passport|pasaporte|radio|driver/],['ins',/insur|seguro|policy|coverage| binder /],['own',/ owners? |permission|notar| carta /],['reg',/registration|matricula| reg /],['lic',/licen[sc]|licencia|airman|pilot cert/]].find(x=>x[1].test(n));
  const k=r&&r[0]?r[0]+(/^(lic|med)$/.test(r[0])?two:''):'';return pkSlots().some(s=>s[0]===k)?k:''};
const pkLib={};const pkLoad=u=>pkLib[u]??=new Promise((y,n)=>{const s=document.createElement('script');s.src=u;s.onload=y;s.onerror=()=>{delete pkLib[u];s.remove();n(Error('The PDF maker didn’t load. Check your connection and try again.'))};document.head.append(s)});
const pkJpg=(c,q=.85)=>new Promise((y,n)=>c.toBlob(async b=>b?y(new Uint8Array(await b.arrayBuffer())):n(Error('This picture is too large for this device.')),'image/jpeg',q));
// a photo or scan, turned the right way up, at most 2200 px on its long side
async function pkPic(f){const u=URL.createObjectURL(f),i=new Image();try{i.src=u;await i.decode().catch(()=>{throw Error('This browser can’t open that kind of picture. Save it as a JPG or PDF first.')});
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
async function pkShrink(){const big=pkOut,S=pkSlots(),F=pkF.filter(x=>!x.err&&S.some(s=>s[0]===x.slot));let best=null;$('pkg-m').textContent='';
  try{pkBusy='Making it smaller…';pkDraw();for(const x of F)await pkWeigh(x);const H=x=>x.wt.flatMap((w,n)=>w>15e4?[n]:[]),all=F.reduce((t,x)=>t+H(x).length,0);
    for(const[dpi,q]of PKS){let k=0;const tell=()=>{$('pkg-s').textContent=`Making it smaller: page ${++k} of ${all}…`};
      for(const x of F){const h=H(x);x.sm=[];if(!h.length)continue;
        if(x.pdf){const R=await pkRaster(x.pdf,dpi,q,h,tell);x.sm=R.map((p,n)=>p&&p.d.length<x.wt[n]*.9?p:null)}else for(const n of h){tell();x.sm[n]=await pkLight(x.pics[n],dpi,q)}}
      const o=await pkBuild();if(!best||o.blob.size<best.blob.size)best=o;if(best.blob.size<PKT)break}}
  catch(e){$('pkg-m').textContent='Couldn’t make it smaller: '+e.message}
  F.forEach(x=>delete x.sm);pkBusy='';
  if(best&&best.blob.size<big.blob.size*.95){best.big=big;pkOut=best}else if(!$('pkg-m').textContent)$('pkg-m').textContent='This is already about as small as it can be and stay readable.';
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
const pkGood=s=>pkF.filter(x=>!x.err&&x.slot===s).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})),pkMade=()=>!pkGood('lopa').length&&!!val('s.lopa.reg','')&&!!val('s.lopa.own','');
const pkMiss=()=>pkSlots().filter(s=>s[0]!=='more'&&!pkGood(s[0]).length&&!(s[0]==='lopa'&&pkMade()));
const pkName=()=>'AIU-Application'+(val('s.lopa.reg','')?'_'+val('s.lopa.reg').replace(/[^A-Z0-9-]/g,''):'')+(val('s.dep','')?'_'+dmy(val('s.dep')):'')+'.pdf';
const pgs=n=>n+(n===1?' page':' pages'),mb=n=>n<1e5?Math.max(1,Math.round(n/1e3))+' KB':(n/1e6).toFixed(1)+' MB';
function pkDraw(){const S=pkSlots(),known=s=>S.some(z=>z[0]===s),opt=x=>`<select data-pk="${x.id}" aria-label="Which document is ${E(x.name)}?">${known(x.slot)?'':'<option value="" selected>Which document is this?</option>'}${S.map(s=>`<option value="${s[0]}"${s[0]===x.slot?' selected':''}>${s[1]}</option>`).join('')}</select>`;
  const file=x=>`<div class="pkf"><span class="pkn">${E(x.name)}<small>${x.err?`<span class="am">${E(x.err)}</span>`:pgs(x.n)+(x.ras?', added as pictures (protected or form PDF)':'')}</small></span>${x.err?'':known(x.slot)?`<span class="pkm">Move${opt(x)}</span>`:opt(x)}<button type="button" class="dx" data-pkx="${x.id}" aria-label="Remove ${E(x.name)}">×</button></div>`;
  const loose=pkF.filter(x=>x.err||!known(x.slot)),un=loose.filter(x=>!x.err).length;
  $('pkg-l').innerHTML=(loose.length?`<li class="pkl"><b class="am">${un?'Tell me which document '+(un===1?'this is':'these are'):'Not added'}</b>${loose.map(file).join('')}</li>`:'')+S.map(s=>{
    const g=pkGood(s[0]),made=s[0]==='lopa'&&pkMade(),i=s[3]&&all().find(z=>z.id===s[3]),x=i&&exps(i).find(z=>z.s===(s[4]||'x')),ok=g.length||made;
    return`<li><div class="pkh"><span class="pkc${ok?' y':''}" aria-hidden="true">${ok?'✓':'○'}</span><span><b>${s[1]}</b>${s[2]?` <small>${s[2]}</small>`:''}${x&&x.v?` <small class="${x.bad?'am':''}">${s[2]?'· ':''}${E(x.m)}</small>`:''}${made?' <small>Made from your LOPA details here</small>':''}</span><span class="pkb">${s[5]&&!g.length?`<button type="button" class="inl" data-form="${s[5]}">${made?'Edit':'Make yours'}</button>`:''}<button type="button" class="inl" data-pka="${s[0]}" aria-label="Add a file: ${s[1]}">Add</button></span></div>${g.map(file).join('')}</li>`}).join('');
  const m=pkMiss(),any=pkF.some(x=>!x.err&&known(x.slot))||pkMade();
  $('pkg-s').innerHTML=pkBusy?E(pkBusy):(m.length?`<span class="am">Still missing: ${m.map(s=>s[1]).join(', ')}.</span>`:'<b>All documents are in.</b>')+(un?` <span class="am">${un===1?'1 file isn’t':un+' files aren’t'} placed yet and will be left out.</span>`:'');
  $('pkg-go').disabled=!!pkBusy||!any;$('pkg-pick').disabled=!!pkBusy;$('pkg-go').textContent=m.length&&any?'Make the PDF anyway':'Make the PDF';$('pkg-go').hidden=!!pkOut;$('pkg-clr').hidden=!pkF.length;
  $('pkg-r').hidden=!pkOut||!!pkBusy;if(pkOut)$('pkg-r').innerHTML=`<p><b>${E(pkOut.name)}</b><br>${pgs(pkOut.n)}, ${mb(pkOut.blob.size)}${pkOut.big?` (was ${mb(pkOut.big.blob.size)})`:''}</p>${pkOut.big?'<p class="am">Check that the small print is still easy to read before you send it.</p>':''}<ol>${pkOut.toc.map(t=>`<li>${E(t[0])} <small>page${t[2]>t[1]?'s '+t[1]+' to '+t[2]:' '+t[1]}</small></li>`).join('')}</ol>${pkOut.blob.size>18e6?`<p class="am">This may be too large to email. Many email services stop at about 25 MB, and attachments grow by about a third when sent.${pkOut.big||pkOut.min?' Try smaller scans, or leave out pages AFAC doesn’t need.':''}</p>`:''}${pkOut.big||pkOut.min||pkOut.blob.size<5e6?'':'<div class="btns"><button type="button" class="btn'+(pkOut.blob.size>18e6?' primary':'')+'" id="pkg-sm">Make it smaller</button></div>'}<div class="btns"><button type="button" class="btn primary" id="pkg-save">${iOS?'Save or share the PDF':'Save the PDF'}</button>${iOS?'':`<a class="btn" href="${pkOut.url}" target="_blank" rel="noopener">Look it over</a>`}${pkOut.big?'<button type="button" class="btn" id="pkg-big">Back to full size</button>':''}<a class="btn" href="${AFAC}" target="_blank" rel="noopener">Next: the cover email</a></div><p class="hint" style="margin:8px 0 0">${iOS?'Choose Save to Files, look it over there, then attach it to the cover email.':'Look it over, then attach it to the cover email.'} In AFAC Airport Contacts, pick your airport of entry, then Compose Email to AFAC.</p>`}
async function pkBuild(){await pkLoad('pdf-lib-1.17.1.min.js');const D=await PDFLib.PDFDocument.create(),toc=[];D.setTitle('AIU application documents'+(val('s.lopa.reg','')?': '+safe(val('s.lopa.reg')):''));
    const pic=async p=>{const i=await D.embedJpg(p.d);if(p.pt)return D.addPage(p.pt).drawImage(i,{x:0,y:0,width:p.pt[0],height:p.pt[1]});
      const[W,H]=p.w>p.h?[792,612]:[612,792],k=Math.min((W-72)/p.w,(H-72)/p.h);D.addPage([W,H]).drawImage(i,{x:(W-p.w*k)/2,y:(H-p.h*k)/2,width:p.w*k,height:p.h*k})};
    const put=async(b,sm=[])=>{const s=await PDFLib.PDFDocument.load(b),I=s.getPageIndices(),c=await D.copyPages(s,I.filter(n=>!sm[n]));for(const n of I)sm[n]?await pic(sm[n]):D.addPage(c.shift())};
    for(const s of pkSlots()){const from=D.getPageCount()+1;
      for(const x of pkGood(s[0]))if(x.pdf)await put(x.pdf,x.sm);else for(const[n,p]of x.pics.entries())await pic(x.sm?.[n]||p);
      if(s[0]==='lopa'&&pkMade()){if(!window.jspdf)throw Error('The LOPA maker hasn’t loaded. Reload the page with a connection, then try again.');lopaFill();await put(new Uint8Array(lopaPdf().output('arraybuffer')))}
      if(D.getPageCount()>=from)toc.push([s[1],from,D.getPageCount()])}
    const blob=new Blob([await D.save()],{type:'application/pdf'});return{blob,url:URL.createObjectURL(blob),name:pkName(),n:D.getPageCount(),toc}}
async function pkMake(){pkBusy='Making the PDF…';$('pkg-m').textContent='';pkDraw();
  try{pkOut=await pkBuild()}
  catch(e){$('pkg-m').textContent='Couldn’t make the PDF: '+e.message}
  pkBusy='';pkDraw();if(pkOut)$('pkg-r').scrollIntoView({block:'nearest'})}
function pkOpen(){pkOut=null;$('pkg-m').textContent='';pkDraw();$('f-pkg').showModal();$('f-pkg').querySelector('.dsc').hint();pkLoad('pdf-lib-1.17.1.min.js').catch(()=>{})}
if(TEST){
  const D=$('f-pkg'),I=$('pkg-in');ITEMS.filter(i=>/^(b-)?aiu$/.test(i.id)).forEach(i=>Object.assign(i,{row:1,go2:i.go,go:['Build the PDF','#pkg']}));
  $('testb').hidden=false;if(FRESH)$('testreal').hidden=true;$('testb').querySelector('a').href=location.pathname;$('pkg-x').onclick=()=>D.close();
  const pick=s=>{pkInto=s;I.value='';I.click()};$('pkg-pick').onclick=()=>pick('');I.onchange=()=>{if(I.files.length)pkAdd(I.files,pkInto)};
  $('pkg-go').onclick=pkMake;$('pkg-clr').onclick=()=>{pkF=[];pkOut=null;$('pkg-m').textContent='';pkDraw()};
  D.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||pkBusy)return;if(b.dataset.pka)pick(b.dataset.pka);if(b.dataset.pkx){pkF=pkF.filter(x=>x.id!==b.dataset.pkx);pkOut=null;pkDraw()}
    if(b.id==='pkg-sm')pkShrink();if(b.id==='pkg-big'){pkOut=pkOut.big;pkDraw()}
    if(b.id==='pkg-save'){const f=new File([pkOut.blob],pkOut.name,{type:'application/pdf'});if(iOS&&navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(e=>{if(e.name!=='AbortError')$('pkg-m').textContent='The share sheet didn’t open. Tap the button again.'});else{const a=document.createElement('a');a.href=pkOut.url;a.download=pkOut.name;a.click();$('pkg-m').textContent='Saved '+pkOut.name+'.'}}});
  D.addEventListener('change',e=>{const k=e.target.dataset.pk;if(k){pkF.find(x=>x.id===k).slot=e.target.value;pkOut=null;pkDraw()}});
  D.addEventListener('dragover',e=>e.preventDefault());D.addEventListener('drop',e=>{e.preventDefault();if(!pkBusy&&e.dataTransfer.files.length)pkAdd(e.dataTransfer.files,'')});
  for(const k of['lopa','f-own'])$(k).addEventListener('close',()=>{if(D.open){pkOut=null;pkDraw()}});   // made or edited from here
}
