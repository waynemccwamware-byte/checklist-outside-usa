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
let mlK='aiu';   // 'aiu', or 'out'/'ret' for the Enhanced AFAC Flight Plan
const mlItem=()=>mlK==='aiu'?'i-aiu':'i-'+FPX[mlK].id,mlS=()=>mlK==='aiu'?pkState():fpState(mlK);
const mlAt=h=>AFAC+(h?'#'+h:'');
// the flight plan goes to every Mexican airport on the route; the pop-up opens at the first
function mlOpen(k='aiu'){mlK=k;const S=mlS(),R=k==='aiu'?[]:String(S?.route||'').split('-').filter(fpMx),c=k==='aiu'||!R.length||k==='out'&&R.includes(maoe())?maoe():R[0];if(!c){const x=$('maoe');x?.scrollIntoView({block:'center'});x?.focus();return say('Enter your airport of entry first.')}
  const q={mail:'aiu',ap:c,po:location.origin,tail:val('s.lopa.reg',''),owner:val('s.lopa.own',''),date:val('s.dep',''),ltr:on('llc')?1:0,gm:gmOn()?1:'',sh:isPhone()&&shCan()?1:'',file:S?.name||''};if(k!=='aiu')Object.assign(q,{mail:'fp',date:S.d,nw:S.nw?1:''});for(const z in MLK)q[z]=val(MLK[z],'');if(k!=='aiu')q.route=S.route;
  const n=$('ml-n');$('ml-t').textContent='Email AFAC at '+c;n.textContent='Opening…';$('ml-w').hidden=false;mlF?.remove();mlF=document.createElement('iframe');mlF.title='Email to AFAC';mlF.allow='clipboard-write';mlF.src=AFAC+'?lang=en#'+new URLSearchParams(Object.entries(q).filter(x=>x[1]!==''));$('f-mail').append(mlF);mlOut=false;
  clearTimeout(mlT);mlT=setTimeout(()=>mlNo('This didn’t open. It needs a connection.'),9000);$('f-mail').showModal()}
const mlNo=t=>{$('ml-n').innerHTML=E(t)+` <a class="lnk go" href="${mlAt(maoe())}" target="_blank" rel="noopener">Open AFAC Airport Contacts</a>`};
addEventListener('message',e=>{if(!mlF||e.source!==mlF.contentWindow||e.origin!==new URL(AFAC).origin)return;const d=e.data||{};
  if(d.afac==='ready'){clearTimeout(mlT);$('ml-w').hidden=true;mlF.focus()}
  if(d.afac==='noap'){clearTimeout(mlT);mlNo(maoe()+' isn’t in AFAC’s directory. Check the code, or look it up by name.')}
  if(d.afac==='close')$('f-mail').close();
  if(d.afac==='set'&&MLK[d.k]&&typeof d.v==='string'&&(mlK==='aiu'||!/^(route|time|next)$/.test(d.k)))set(MLK[d.k],d.v.slice(0,300));
  if(d.afac==='share'&&d.to){shOpen({to:String(d.to),s:String(d.s||''),b:String(d.b||'')});$('f-mail').close()}
  if(d.afac==='open'&&/^mailto:/.test(d.u||'')){mlOut=true;location.href=d.u;$('f-mail').close()}});   // the draft is in the pilot's email app: back to the Checklist
$('ml-x').onclick=()=>$('f-mail').close();
$('f-mail').addEventListener('close',()=>{clearTimeout(mlT);mlF?.remove();mlF=null;draw();document.getElementById(mlItem())?.scrollIntoView({block:'nearest'});if(mlOut)say(`The draft is in your email app. Attach ${shWhere()}, send it, then check Emailed.`);mlOut=false});
document.addEventListener('click',e=>{if(e.target.closest('#ml-go'))mlOpen()});
// ---- the email with its PDF attached. A mailto link can't carry a file, but the device's share menu can. It has no To line, so the addresses are copied for pasting.
// The PDF is the one just built, or the one in the folder; otherwise the pilot picks it. It goes from this device to the mail app, nowhere else
let shM=null,shF=null,pkLast=null;
const shCan=()=>{try{return!!navigator.share&&navigator.canShare({files:[new File(['x'],'a.pdf',{type:'application/pdf'})]})}catch{return false}};
const shWhere=()=>{const S=mlS();return S?.name?S.name+(S.dir&&S.dir!=='*'?` from your ${S.dir} folder`:''):'the PDF'};
async function shFind(){const n=mlS()?.name,l=mlK==='aiu'?pkLast:fpLast[mlK];if(!n)return null;if(l?.name===n)return l;
  for(const h of[pkDir,pkDocs])if(h)try{if(await pkAllow(h,'read'))return await(await h.getFileHandle(n)).getFile()}catch{}return null}
function shDraw(){const n=mlS()?.name;$('sh-f').innerHTML=shF?`<b>${E(shF.name)}</b> <small>${mb(shF.size)}</small>`:n?`Choose <b>${E(n)}</b> on this device.`:mlK==='aiu'?'Choose your AIU application PDF.':'Choose your flight plan PDF.';$('sh-pick').textContent=shF?'Choose another':'Choose the PDF';$('sh-pick').className='btn'+(shF?'':' primary');$('sh-go').disabled=!shF;$('gm-go').disabled=!shF||gmBusy;$('sh-to').textContent=shM?.to||''}
function shOpen(m){$('toast').hidden=true;shM=m;shF=null;const g=gmOn();$('sh-m').textContent='';$('sh-h').textContent=g?'Create a Gmail draft':'Email with PDF attached';$('sh-s').hidden=$('sh-p').hidden=g;$('sh-g').hidden=!g;$('gm-ok').hidden=true;$('gm-go').hidden=false;if(g)gmLoad().catch(()=>{});shDraw();$('f-share').showModal();$('f-share').querySelector('.dsc').hint?.();shFind().then(f=>{if(f&&shM===m&&!shF){shF=f;shDraw()}})}
$('sh-x').onclick=()=>$('f-share').close();$('sh-pick').onclick=()=>$('sh-in').click();
$('sh-in').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf')return $('sh-m').textContent='That isn’t a PDF.';$('sh-m').textContent='';shF=f;shDraw()};
$('f-share').addEventListener('click',async e=>{const k=e.target.closest('[data-sh]');if(!k)return;let ok=1;try{await navigator.clipboard.writeText(shM[k.dataset.sh])}catch{ok=0}$('sh-m').textContent=ok?k.textContent+' copied.':'Couldn’t copy. Select the text and copy it instead.'});
$('sh-go').onclick=()=>{if(!shF)return;const f=new File([shF],shF.name,{type:'application/pdf'});navigator.clipboard?.writeText(shM.to).catch(()=>{});
  navigator.share({files:[f],title:shM.s,text:shM.b}).then(()=>{$('f-share').close();say('Once you’ve sent it, check Emailed.')}).catch(x=>{$('sh-m').textContent=x.name==='AbortError'?'Closed without sharing. The addresses are still copied.':'The share menu didn’t open. Tap the button again.'})};
// ---- a finished Gmail draft, PDF included. GMID (public, not a secret) is a Google app in Testing (project checklist-gmail-draft): Google lets only its listed test users approve it, so the button is off unless switched on
// by opening the app once with ?gmail (s.me.gm, kept with the pilot's details; ?gmail=off switches it off). Computers only.
// Google's own pop-up asks; the pass it gives lasts about an hour and stays in this page's memory. The PDF goes from this computer straight to Gmail. Only a draft is ever made: nothing here sends
const GMID='615926479692-righlpo7cvs7sauj2cbfn061bv5g5qog.apps.googleusercontent.com',GMS='https://www.googleapis.com/auth/gmail.compose',gmId=()=>window.GMTEST||GMID,gmOn=()=>!!gmId()&&!isPhone()&&!!val('s.me.gm',0);
let gmTok=null,gmLib=null,gmBusy=false;
{const g=new URLSearchParams(location.search).get('gmail');if(g!==null)setTimeout(()=>{set('s.me.gm',g==='off'?0:1);say(g==='off'?'Create Gmail draft is off.':'Create Gmail draft is on. It’s in Email AFAC, on computers.')},0)}   // after the rest of the app is up
const gmLib0=()=>window.google?.accounts?.oauth2,gmLoad=()=>gmLib0()?Promise.resolve():gmLib||(gmLib=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=ok;s.onerror=()=>{gmLib=null;s.remove();no(Error('Couldn’t reach Google. Check your connection and try again.'))};document.head.append(s)}));
const gmAsk=()=>new Promise((ok,no)=>{if(gmTok&&gmTok.till>Date.now())return ok(gmTok.t);
  google.accounts.oauth2.initTokenClient({client_id:gmId(),scope:GMS,
    callback:r=>{if(r.error||!r.access_token)return no(Error(r.error==='access_denied'?'Google wasn’t given permission, so no draft was made.':'Google said no: '+(r.error_description||r.error||'unknown reason')));if(!google.accounts.oauth2.hasGrantedAllScopes(r,GMS))return no(Error('The box that allows drafts wasn’t checked on Google’s page. Try again and check it.'));gmTok={t:r.access_token,till:Date.now()+(+r.expires_in||3600)*1e3-6e4};ok(r.access_token)},
    error_callback:e=>no(Error(e?.type==='popup_failed_to_open'?'Google’s window was blocked. Allow pop-ups for this page and try again.':'Google’s window was closed, so no draft was made.'))}).requestAccessToken()});
const gmU8=s=>new TextEncoder().encode(s),gmB64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},gmFold=s=>s.replace(/.{76}(?=.)/g,'$&\r\n');
// a subject with accents, in the pieces that mail headers allow; split between characters, never inside one
const gmHead=s=>{s=s.replace(/[\r\n]+/g,' ');if(/^[\x20-\x7e]*$/.test(s))return s;const o=[];let c='';for(const ch of s){if(gmU8(c+ch).length>42){o.push(c);c=''}c+=ch}o.push(c);return o.map(x=>'=?UTF-8?B?'+gmB64(gmU8(x))+'?=').join('\r\n ')};
function gmMime(m,name,pdf){const B='cfo_'+[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join(''),n=name.replace(/[^\w.() -]/g,'_');
  return['To: '+m.to.replace(/[\r\n]+/g,' ').split(/,\s*/).join(',\r\n '),'Subject: '+gmHead(m.s),'MIME-Version: 1.0',`Content-Type: multipart/mixed; boundary="${B}"`,'','--'+B,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',gmFold(gmB64(gmU8(m.b.replace(/\r?\n/g,'\r\n')))),'--'+B,`Content-Type: application/pdf; name="${n}"`,`Content-Disposition: attachment; filename="${n}"`,'Content-Transfer-Encoding: base64','',gmFold(gmB64(pdf)),'--'+B+'--',''].join('\r\n')}
async function gmMake(){if(!shF||gmBusy)return;const M=t=>$('sh-m').textContent=t,m=shM,f=shF;if(f.size>18e6)return M('This PDF is too big for Gmail. Rebuild it smaller first.');
  gmBusy=true;$('gm-go').disabled=true;
  try{if(!gmLib0()){M('Reaching Google…');await gmLoad();return M('Ready now. Click Create Gmail draft again.')}   // the click that opens Google's window has to be a fresh one
    M('Waiting for Google’s window…');const t=await gmAsk();M('Creating the draft…');
    let r;try{r=await fetch('https://gmail.googleapis.com/upload/gmail/v1/users/me/drafts?uploadType=media',{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'message/rfc822'},body:gmMime(m,f.name,new Uint8Array(await f.arrayBuffer()))})}catch{throw Error('Couldn’t reach Gmail. Check your connection, then look in your Gmail drafts before trying again.')}
    if(!r.ok){const j=await r.json().catch(()=>({}));if(r.status===401)gmTok=null;throw Error(r.status===401?'Google’s permission ran out. Click again.':'Gmail didn’t accept it: '+(j.error?.message||'error '+r.status))}
    if(shM!==m||!$('f-share').open)return say('The draft is in Gmail, with the PDF attached.');
    $('gm-ok').hidden=false;$('gm-go').hidden=true;M('')}
  catch(e){M(e.message)}finally{gmBusy=false;$('gm-go').disabled=!shF}}
$('gm-go').onclick=gmMake;$('gm-a').onclick=()=>{$('f-share').close();say('Look the draft over and send it from Gmail, then check Emailed.')};
