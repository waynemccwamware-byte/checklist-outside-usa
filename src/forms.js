// ---- CBP landing-rights email and owner's permission letter. Boxes: [doc key, label, placeholder, type]; d = date box (dd-mmm-yyyy).
// Shared by all trips: s.me.* s.own.* s.lopa.*. This trip only, never copied to a new one: s.cbp.*
// h = half width on phones, two to a row. A sample value in an empty box starts with "e.g." (App Conventions 3d)
const CE=[['s.cbp.to','CBP’s email (from the fact sheet)','','email'],['s.me.who','Your full name','As on your passport'],['s.me.ph','Mobile phone','e.g. 555-555-0100','tel','h'],['s.lopa.reg','Tail number','e.g. N12345','','h'],['s.aoe','US airport of entry','e.g. KSDM','','h'],['s.cbp.fr','Departing from','e.g. MMSF','','h'],['s.ret','Arrival date','','d','h'],['s.cbp.tm','Arrival time (local)','','time','h'],['s.cbp.px','Passengers','e.g. 2','number','h'],['s.cbp.cr','Crew','e.g. 1','number','h'],['s.cbp.ea','eAPIS confirmation number','']],
OW=[['s.lopa.own','Registered owner','Person or company'],['s.own.adr','Owner’s address','Street, city, state, ZIP, USA'],['s.own.sig','Signed by','Person signing for the owner'],['s.own.ttl','Title (companies only)','e.g. President','','h'],['s.own.d0','Letter date','','d','h'],['s.own.pil','Pilot','As on the pilot certificate'],['s.lopa.reg','Registration','e.g. N12345','','h'],['s.own.typ','Aircraft','e.g. Diamond DA40','','h'],['s.own.d1','Good from','','d','h'],['s.own.d2','Good through','','d','h']],
PL=[['Mexico','México'],['Canada','Canadá'],['Central America','Centroamérica'],['South America','Sudamérica'],['the Caribbean','el Caribe']],plOn=n=>!!val('s.own.p'+n,1);
const UP=/^s\.(lopa\.reg|aoe|cbp\.fr)$/,MO=['January','February','March','April','May','June','July','August','September','October','November','December'],MS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const den=s=>{const[y,m,d]=s.split('-');return`${d}-${MO[m-1]}-${y}`},des=s=>{const[y,m,d]=s.split('-');return`${+d} de ${MS[m-1]} de ${y}`};
const gap=(k,l,f)=>{const v=String(val(k,'')||(k==='s.own.typ'?[val('s.lopa.mfr',''),val('s.lopa.typ','')].filter(Boolean).join(' '):'')).trim();return v?(f?f(v):v):'\u0001'+l+'\u0002'};
const hi=s=>E(s).replace(/\u0001/g,'<mark>').replace(/\u0002/g,'</mark>'),pl=s=>s.replace(/\u0001/g,'[').replace(/\u0002/g,']'),line=s=>s.replace(/\u0001[^\u0002]*\u0002/g,'____________');
const box=([k,l,p,t,h])=>`<div class="${h||''}">${t==='d'?dateF(k,val(k,''),l):`<label class="nl">${l}<input type="${t||'text'}" data-fk="${k}" placeholder="${p}" maxlength="120" autocomplete="off" spellcheck="false"${UP.test(k)?' autocapitalize="characters"':''}${t==='number'?' min="0" max="99" inputmode="numeric"':''} value="${E(String(val(k,'')))}"></label>`}</div>`;
const cbpSubj=()=>`${gap('s.lopa.reg','tail number')} request landing rights ${gap('s.ret','date',den)}`;
const cbpBody=()=>`Hello,

Request landing rights: Private
Name of requestor: ${gap('s.me.who','full name')}
Contact number: ${gap('s.me.ph','phone')}
Date AND time of arrival: ${gap('s.ret','date',den)} at ${gap('s.cbp.tm','time')} local
Airport of arrival: ${gap('s.aoe','AOE')}
Airport of departure: ${gap('s.cbp.fr','airport')}
Tail number: ${gap('s.lopa.reg','tail number')}
Number of passengers: ${gap('s.cbp.px','number')}
Number of crew: ${gap('s.cbp.cr','number')}
eAPIS confirmation number: ${gap('s.cbp.ea','number')}
Border Overflight Exemption letter number: n/a
FBO: n/a
Carrier code (charter): n/a
Flight number (charter): n/a
Type 3 Bond number (charter): n/a

Thank you,
${gap('s.me.who','full name')}
${gap('s.me.ph','phone')}`;
const andJoin=(a,es)=>a.length<2?a.join(''):a.length===2?a.join(es?' y ':' and '):a.slice(0,-1).join(', ')+(es?' y ':', and ')+a.at(-1);
function ownText(es){   // the letter as paragraphs; '' = room for the signature
  const L=es?des:den,b=(k,a,c,f)=>gap(k,es?a:c,f),co=String(val('s.own.ttl','')).trim(),P=PL.filter((p,n)=>plOn(n)).map(p=>p[es?1:0]),to=P.length?andJoin(P,es):'\u0001'+(es?'países':'countries')+'\u0002',o=b('s.lopa.own','propietario','owner'),pi=b('s.own.pil','piloto','pilot'),r=b('s.lopa.reg','matrícula','registration'),ty=b('s.own.typ','aeronave','aircraft'),d1=b('s.own.d1','fecha','date',L),d2=b('s.own.d2','fecha','date',L);
  const T=es?{president:'Presidente',manager:'Gerente',member:'Miembro',owner:'Propietario'}[co.toLowerCase()]||co:co;
  return[o+'\n'+b('s.own.adr','dirección','address'),b('s.own.d0','fecha','date',L),...es?['A quien corresponda:',`${co?`En nombre de ${o}, propietario registrado`:'Como propietario registrado'} de la aeronave, doy fe de que ${pi} y sus pasajeros están autorizados a viajar en la aeronave ${r}, ${ty}, a aeródromos en ${to}, en vuelos PRIVADOS, durante el período del ${d1} al ${d2}. Estos pasajeros son familiares, amigos o invitados de ${pi}. Los vuelos se realizan conforme a las normas para operaciones PRIVADAS y sin fines de lucro, y NO son vuelos comerciales.`,'Solicitamos que se brinde a estos vuelos toda la atención necesaria para operar hacia, dentro y desde las zonas indicadas durante dicho período.','Atentamente,']
  :['To whom it may concern:',`${co?`On behalf of ${o}, the registered owner`:'As the registered owner'} of the aircraft, I attest that ${pi} and the pilot’s passengers are authorized to travel on aircraft ${r}, ${ty}, to airfields in ${to} on PRIVATE flights during the period ${d1} through ${d2}. These passengers are family, friends or guests of ${pi}. The flights are conducted under the rules for PRIVATE and not-for-profit operations, and are NOT commercial flights.`,'We ask that these flights be given all of the consideration necessary to operate to, within, and from the noted areas during that period.','Sincerely,'],'',b('s.own.sig','nombre de quien firma','name of signer')+(co?`\n${T}, ${o}`:'')]}
const ownHtml=f=>[1,0].map(es=>`<div class="ltr" lang="${es?'es':'en'}">${ownText(es).map(p=>p?`<p>${f(p).replace(/\n/g,'<br>')}</p>`:'<p class="sg"></p>').join('')}</div>`).join('');
function ownPdf(){const J=new window.jspdf.jsPDF({unit:'pt',format:'letter'});J.setProperties({title:'Owner’s permission letter'});
  [1,0].forEach((es,n)=>{if(n)J.addPage();J.setFont('times','normal');J.setFontSize(12);J.setTextColor(0);let y=90;ownText(es).forEach(p=>{if(!p){y+=44;J.setDrawColor(60);J.setLineWidth(.7);J.line(80,y,300,y);y+=15;return}J.splitTextToSize(safe(line(p)),452).forEach(l=>{J.text(l,80,y);y+=16.5});y+=12})});return J}
const FM={cbp:{f:CE,draw:()=>{$('cbp-v').innerHTML=`<b>To:</b> ${hi(gap('s.cbp.to','CBP’s email'))}\n<b>Subject:</b> ${hi(cbpSubj())}\n\n${hi(cbpBody())}`}},own:{f:OW,draw:()=>{$('own-v').innerHTML=ownHtml(hi)}}};
function formOpen(k,b){if(k==='lopa')return lopaOpen();if(k==='pkg')return pkOpen(b);const F=FM[k];$(k+'-f').innerHTML=F.f.map(box).join('');if(k==='own')$('own-p').innerHTML=PL.map((p,n)=>`<label class="sb"><input type="checkbox" data-pl="${n}"${plOn(n)?' checked':''}>${p[0][0].toUpperCase()+p[0].slice(1)}</label>`).join('');$(k+'-m').textContent='';if(k==='own')bnFormBtns('own');F.draw();$('f-'+k).showModal();$('f-'+k).querySelector('.dsc').hint()}
for(const k in FM){const D=$('f-'+k);
  D.addEventListener('change',e=>{const x=e.target,d=x.dataset;
    if(d.fk){let v=x.value.trim();if(UP.test(d.fk))v=x.value=v.toUpperCase();if(d.fk==='s.aoe'){v=x.value=aoeCode(v);setAoe(v)}else set(d.fk,v)}
    if(d.pl)set('s.own.p'+d.pl,x.checked?1:0);
    setTimeout(()=>{if(d.cal){const t=D.querySelector(`[data-date="${d.cal}"]`),v=val(d.cal,'');t.value=v?dmy(v):'';t.closest('.df').querySelector('.err').textContent=''}FM[k].draw()},0)});
  $(k+'-x').onclick=()=>D.close()}
$('cbp-c').onclick=async()=>{try{await navigator.clipboard.writeText(pl(cbpSubj()+'\n\n'+cbpBody()));$('cbp-m').textContent='Copied: the subject line, then the message.'}catch{$('cbp-m').textContent='Couldn’t copy. Select the text above instead.'}};
$('cbp-o').onclick=()=>{location.href=`mailto:${encodeURIComponent(val('s.cbp.to','')).replace(/%40/g,'@')}?subject=${encodeURIComponent(pl(cbpSubj()))}&body=${encodeURIComponent(pl(cbpBody()).replace(/\n/g,'\r\n'))}`};
const ownName=()=>'Owner_Permission_Letter'+(val('s.lopa.reg','')?'_'+val('s.lopa.reg').replace(/[^A-Z0-9-]/g,''):'')+(bnForm()?'_UNSIGNED':'')+'.pdf',ownPrint=()=>printPage(ownHtml(s=>E(line(s))));
$('own-s').onclick=()=>savePdf(ownPdf,ownName,m=>$('own-m').textContent=m,bnForm()?null:ownPrint);$('own-pr').onclick=ownPrint;$('own-dir').onclick=()=>bnFormSave('own');
// More to see below: a fade at the bottom edge while there is more, and a "More below" button until about half a screen has been scrolled
document.querySelectorAll('dialog .dsc').forEach(S=>{const f=document.createElement('div'),m=document.createElement('button');f.className='dmore';S.after(f);m.type='button';m.className='mb';m.textContent='More below ↓';f.prepend(m);let seen=0;
  const up=()=>{const left=S.scrollHeight-S.scrollTop-S.clientHeight>12;if(S.scrollTop>S.clientHeight*.4)seen=1;f.classList.toggle('hasmore',left);m.hidden=!left||!!seen};
  S.addEventListener('scroll',up,{passive:true});new ResizeObserver(()=>{if(!S.closest('dialog').open)return;up()}).observe(S);S.hint=()=>{S.scrollTop=0;seen=0;up();requestAnimationFrame(()=>{if(S.scrollTop<=16)seen=0;up()})};
  m.onclick=()=>S.scrollBy({top:S.clientHeight*.8,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
