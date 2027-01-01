// ---- LOPA: fill in the aircraft, pick the seats, save the PDF. One description of the drawing feeds both the preview (SVG) and the PDF.
const LF=['reg','own','mfr','typ'],LL={reg:'Registration',own:'Registered owner',mfr:'Manufacturer',typ:'Type'};
function lopaShapes(s){
  const tan=s==='2t',club=s==='6c',rows=tan?2:parseInt(s)/2,e=250+rows*135+30,c=tan?85:35,b=300-c,q=(x0,y0,x1,y1,x2,y2)=>[x0+(x1-x0)*2/3,y0+(y1-y0)*2/3,x2+(x1-x2)*2/3,y2+(y1-y2)*2/3,x2,y2],o=[];
  o.push({p:[20,150],s:[[40,c+45,120,c,230,c],[e,c],[e+80,c,800,120,850,135],[850,165],[800,180,e+80,b,e,b],[230,b],[120,b,40,b-45,20,150]],f:250,w:2.5});
  o.push({p:[175,c+22],s:[q(175,c+22,135,150,175,b-22),[215,b-14],q(215,b-14,185,150,215,c+14)],f:225,w:1.5},{x:80,y:156,z:16,l:'Nose'});let n=0;
  for(let r=0;r<rows;r++){const aft=club&&r===1,x=aft?381:club&&r===2?545:250+r*135;for(const y of tan?[150]:[205,95]){
    o.push({r:[x,y-38,78,76,10],f:236,w:2},{r:[aft?x-16:x+78,y-32,16,64,6],f:200,w:2},{x:x+39,y:y+7,z:20,b:1,l:n?'Px'+n:'Pilot'});n++;
    if(club)o.push({x:x+39,y:y+26,z:12,l:aft?'faces aft':'faces fwd'})}}
  return o}
function lopaSvg(s){return`<svg viewBox="0 0 870 300" role="img" aria-label="Seating layout, nose at left: ${E($('lp-seats').selectedOptions[0].text)}">${lopaShapes(s).map(z=>z.p?`<path d="M${z.p}${z.s.map(k=>(k.length>2?'C':'L')+k).join('')}Z" fill="rgb(${z.f},${z.f},${z.f})" stroke="#333" stroke-width="${z.w}"/>`:z.r?`<rect x="${z.r[0]}" y="${z.r[1]}" width="${z.r[2]}" height="${z.r[3]}" rx="${z.r[4]}" fill="rgb(${z.f},${z.f},${z.f})" stroke="#333" stroke-width="${z.w}"/>`:`<text x="${z.x}" y="${z.y}" text-anchor="middle" font-size="${z.z}"${z.b?' font-weight="600"':''} fill="#111">${z.l}</text>`).join('')}</svg>`}
const lopaVal=k=>{const v=$('lp-'+k).value.trim();return k==='reg'?v.toUpperCase():v};
function lopaPdf(){
  const J=new window.jspdf.jsPDF({unit:'pt',format:'letter'}),X=68,W=504,k=W/870,Y=196;J.setProperties({title:'LOPA',author:lopaVal('own')});
  J.setFont('helvetica','bold');J.setFontSize(15);J.text('LOPA: Location of Passenger Accommodations',X+W/2,60,{align:'center'});
  LF.forEach((f,n)=>{const y=96+n*22;J.setFont('helvetica','normal');J.setFontSize(10.5);J.setTextColor(70);J.text(LL[f],X,y);J.setFont('helvetica','bold');J.setTextColor(0);let z=11.5;J.setFontSize(z);const v=safe(lopaVal(f));while(z>7&&J.getTextWidth(v)>W-112)J.setFontSize(z-=.5);J.text(v,X+108,y);J.setDrawColor(150);J.setLineWidth(.6);J.line(X+104,y+4,X+W,y+4)});
  lopaShapes($('lp-seats').value).forEach(z=>{
    if(z.l){J.setFont('helvetica',z.b?'bold':'normal');J.setFontSize(z.z*k);J.setTextColor(20);return J.text(z.l,X+z.x*k,Y+z.y*k,{align:'center'})}
    J.setFillColor(z.f);J.setDrawColor(50);J.setLineWidth(z.w*k);
    if(z.r){const[x,y,w,h,r]=z.r;return J.roundedRect(X+x*k,Y+y*k,w*k,h*k,r*k,r*k,'FD')}
    let[a,b]=z.p;J.lines(z.s.map(s=>{const o=s.map((v,n)=>(v-(n%2?b:a))*k);[a,b]=s.slice(-2);return o}),X+z.p[0]*k,Y+z.p[1]*k,[1,1],'FD',true)});
  return J}
const lopaDraw=()=>{$('lp-d').innerHTML=lopaSvg($('lp-seats').value)};
const lopaFill=()=>[...LF,'seats'].forEach(k=>$('lp-'+k).value=val('s.lopa.'+k,k==='seats'?'4':''));
function lopaOpen(){lopaFill();$('lp-m').textContent='';bnFormBtns('lp');lopaDraw();$('lopa').showModal();$('lopa').querySelector('.dsc').hint()}
[...LF,'seats'].forEach(k=>{$('lp-'+k).addEventListener('input',lopaDraw);$('lp-'+k).addEventListener('change',()=>set('s.lopa.'+k,k==='seats'?$('lp-seats').value:lopaVal(k)))});
$('lp-x').onclick=()=>$('lopa').close();
const lopaName=()=>'LOPA'+(lopaVal('reg')?'_'+lopaVal('reg').replace(/[^A-Z0-9-]/g,''):'')+'.pdf';
$('lp-pdf').onclick=()=>savePdf(lopaPdf,lopaName,m=>$('lp-m').textContent=m,bnForm()?null:lopaPrint);$('lp-pr').onclick=()=>lopaPrint();$('lp-dir').onclick=()=>bnFormSave('lp');
// iPhone and iPad: the share sheet has Print and Save to Files. Elsewhere the PDF is saved, then the print window opens.
function lopaPrint(){printPage('<h1>LOPA: Location of Passenger Accommodations</h1>'+LF.map(f=>`<p class="lr"><span>${LL[f]}</span><b>${E(lopaVal(f))}&nbsp;</b></p>`).join('')+lopaSvg($('lp-seats').value))}
function printPage(h){$('lp-print').innerHTML=h;document.body.classList.add('lpp');window.addEventListener('afterprint',()=>document.body.classList.remove('lpp'),{once:true});setTimeout(()=>window.print(),300)}
