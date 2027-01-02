// ---- Email AFAC: the AFAC Airport Contacts app's own Compose page, in a pop-up here (its #mail link and html.emb). One copy of the emails and the addresses, kept there.
// Nothing is sent from here: its button opens a draft in the pilot's email app. What it reports back is kept: name, phone, email and organization with the pilot's details (s.me.*), the rest with this trip (s.mail.*). Never passengers' names
// s.maoe = this trip's Mexican airport of entry; s.pkg.to = the one the application was emailed to
const mxCode=c=>{c=String(c||'').toUpperCase().trim();return/^[A-Z0-9]{3,4}$/.test(c)?c:''},maoe=()=>val('s.maoe',''),MLK={pilot:'s.me.who',sig:'s.me.ph',email:'s.me.email',org:'s.me.org',route:'s.mail.route',time:'s.mail.time',next:'s.mail.next',hum:'s.mail.hum'};
const maoeF=(id,v=maoe())=>`<label class="nl aoe mx">Airport of entry in Mexico<span><input type="text" class="maoe" id="${id}" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. MMPE" value="${E(v)}"></span></label>`;
function setMaoe(c){c=mxCode(c);const was=maoe(),to=val('s.pkg.to','');if(c===was)return;const i=all().find(z=>z.id==='aiu'),K=['s.maoe','c.aiu.sent','c.aiu.conf'],w=K.map(k=>[k,val(k,'')]);set('s.maoe',c);
  // the new airport hasn't heard from the pilot yet
  if(c&&to&&c!==to&&(chk(i,'sent')||chk(i,'conf'))){set('c.aiu.sent',0);set('c.aiu.conf',0);say(`Airport of entry changed to ${c}. Email them your application too.`,()=>{w.forEach(x=>set(x[0],x[1]||(x[0][0]==='c'?0:'')));draw()})}
  later(calm)}
function maoeFields(){document.querySelectorAll('.maoe').forEach(x=>{if(window.GGPAirport&&!x.dataset.on){x.dataset.on=1;GGPAirport.attach(x,{label:'Airport of entry',placeholder:'e.g. MMPE',get:maoe,set:c=>setMaoe(c),filter:r=>r.country==='MX'})}})}
let mlF=null,mlT=0,mlOut=false;
const mlAt=h=>AFAC+(h?'#'+h:'');
function mlOpen(){const c=maoe();if(!c){const x=$('maoe');x?.scrollIntoView({block:'center'});x?.focus();return say('Enter your airport of entry first.')}
  const q={mail:'aiu',ap:c,po:location.origin,tail:val('s.lopa.reg',''),owner:val('s.lopa.own',''),date:val('s.dep',''),ltr:on('llc')?1:0,sh:shCan()?1:'',file:pkState()?.name||''};for(const k in MLK)q[k]=val(MLK[k],'');
  const n=$('ml-n');$('ml-t').textContent='Email AFAC at '+c;n.textContent='Opening…';$('ml-w').hidden=false;mlF?.remove();mlF=document.createElement('iframe');mlF.title='Email to AFAC';mlF.allow='clipboard-write';mlF.src=AFAC+'?lang=en#'+new URLSearchParams(Object.entries(q).filter(x=>x[1]!==''));$('f-mail').append(mlF);mlOut=false;
  clearTimeout(mlT);mlT=setTimeout(()=>mlNo('This didn’t open. It needs a connection.'),9000);$('f-mail').showModal()}
const mlNo=t=>{$('ml-n').innerHTML=E(t)+` <a class="lnk go" href="${mlAt(maoe())}" target="_blank" rel="noopener">Open AFAC Airport Contacts</a>`};
addEventListener('message',e=>{if(!mlF||e.source!==mlF.contentWindow||e.origin!==new URL(AFAC).origin)return;const d=e.data||{};
  if(d.afac==='ready'){clearTimeout(mlT);$('ml-w').hidden=true;mlF.focus()}
  if(d.afac==='noap'){clearTimeout(mlT);mlNo(maoe()+' isn’t in AFAC’s directory. Check the code, or look it up by name.')}
  if(d.afac==='close')$('f-mail').close();
  if(d.afac==='set'&&MLK[d.k]&&typeof d.v==='string')set(MLK[d.k],d.v.slice(0,300));
  if(d.afac==='share'&&d.to){shOpen({to:String(d.to),s:String(d.s||''),b:String(d.b||'')});$('f-mail').close()}
  if(d.afac==='open'&&/^mailto:/.test(d.u||'')){mlOut=true;location.href=d.u;$('f-mail').close()}});   // the draft is in the pilot's email app: back to the Checklist
$('ml-x').onclick=()=>$('f-mail').close();
$('f-mail').addEventListener('close',()=>{clearTimeout(mlT);mlF?.remove();mlF=null;draw();document.getElementById('i-aiu')?.scrollIntoView({block:'nearest'});if(mlOut)say(`The draft is in your email app. Attach ${shWhere()}, send it, then check Emailed.`);mlOut=false});
document.addEventListener('click',e=>{if(e.target.closest('#ml-go'))mlOpen()});
// ---- the email with its PDF attached. A mailto link can't carry a file, but the device's share menu can. It has no To line, so the addresses are copied for pasting.
// The PDF is the one just built, or the one in the folder; otherwise the pilot picks it. It goes from this device to the mail app, nowhere else
let shM=null,shF=null,pkLast=null;
const shCan=()=>{try{return!!navigator.share&&navigator.canShare({files:[new File(['x'],'a.pdf',{type:'application/pdf'})]})}catch{return false}};
const shWhere=()=>{const S=pkState();return S?.name?S.name+(S.dir&&S.dir!=='*'?` from your ${S.dir} folder`:''):'the PDF'};
async function shFind(){const n=pkState()?.name;if(!n)return null;if(pkLast?.name===n)return pkLast;
  for(const h of[pkDir,pkDocs])if(h)try{if(await pkAllow(h,'read'))return await(await h.getFileHandle(n)).getFile()}catch{}return null}
function shDraw(){const n=pkState()?.name;$('sh-f').innerHTML=shF?`<b>${E(shF.name)}</b> <small>${mb(shF.size)}</small>`:n?`Choose <b>${E(n)}</b> on this device.`:'Choose your AIU application PDF.';$('sh-pick').textContent=shF?'Choose another':'Choose the PDF';$('sh-pick').className='btn'+(shF?'':' primary');$('sh-go').disabled=!shF;$('sh-to').textContent=shM?.to||''}
function shOpen(m){$('toast').hidden=true;shM=m;shF=null;$('sh-m').textContent='';$('sh-pc').hidden=isPhone();shDraw();$('f-share').showModal();$('f-share').querySelector('.dsc').hint?.();shFind().then(f=>{if(f&&shM===m&&!shF){shF=f;shDraw()}})}
$('sh-x').onclick=()=>$('f-share').close();$('sh-pick').onclick=()=>$('sh-in').click();
$('sh-in').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf')return $('sh-m').textContent='That isn’t a PDF.';$('sh-m').textContent='';shF=f;shDraw()};
$('f-share').addEventListener('click',async e=>{const k=e.target.closest('[data-sh]');if(!k)return;let ok=1;try{await navigator.clipboard.writeText(shM[k.dataset.sh])}catch{ok=0}$('sh-m').textContent=ok?k.textContent+' copied.':'Couldn’t copy. Select the text and copy it instead.'});
$('sh-go').onclick=()=>{if(!shF)return;const f=new File([shF],shF.name,{type:'application/pdf'});navigator.clipboard?.writeText(shM.to).catch(()=>{});
  navigator.share({files:[f],title:shM.s,text:shM.b}).then(()=>{$('f-share').close();say('Once you’ve sent it, check Emailed.')}).catch(x=>{$('sh-m').textContent=x.name==='AbortError'?'Closed without sharing. The addresses are still copied.':'The share menu didn’t open. Tap the button again.'})};
