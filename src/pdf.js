// ---- PDF of the checklist as it stands, for the paper binder. Letter, wide left margin for the punch holes.
const txt=h=>{const d=document.createElement('div');d.innerHTML=h||'';return d.textContent},safe=s=>String(s).replace(/\r\n?/g,'\n').replace(/[^\n\x20-\x7e\xa0-\xff–—‘’“”•…€]/g,'?');
const pdfName=()=>'Checklist_Outside_USA'+(val('s.dep','')?'_'+dmy(val('s.dep')):'')+'.pdf';
function buildPdf(){
  const J=new window.jspdf.jsPDF({unit:'pt',format:'letter'}),X0=68,X1=580,TOP=44,BOT=752;let y=TOP,x=X0,w=X1-X0;
  J.setProperties({title:'Checklist for Flying Outside the USA',author:'GeezerGeek Pilot'});
  const F=(s,b,c=0)=>{J.setFont('helvetica',b||'normal');J.setFontSize(s);J.setTextColor(c)};
  const lines=(s,sz,b,ww)=>{F(sz,b);return J.splitTextToSize(safe(s),ww)};
  const tick=(px,py,s,on)=>{J.setDrawColor(60);J.setLineWidth(.8);J.rect(px,py,s,s);if(on){J.setLineWidth(1.5);J.line(px+s*.2,py+s*.55,px+s*.42,py+s*.8);J.line(px+s*.42,py+s*.8,px+s*.85,py+s*.2)}};
  F(15,'bold');J.text('Checklist for Flying Outside the USA',X0,y+8);y+=23;
  const D=['dep','ret'].map(k=>val('s.'+k,'')),its=all().filter(mine);
  F(9.5,'',60);J.text(safe((D[0]?'Depart '+dmy(D[0]):'Depart ____________')+'     '+(D[1]?'Return '+dmy(D[1]):'Return ____________')+'     '+TOGGLES.filter(t=>on(t[0])).map(t=>t[1]).join(', ')),X0,y);y+=8;
  // a row is measured first, so it never splits across pages
  const cell=(i,ww)=>{const s=st(i),ss=subs(i),D1=[desc(i),(x=>x.length?'('+x.join('; ')+')':'')([i.opt&&'optional',i.rare&&'rarely asked for',i.ec&&'stored in cloud folder'].filter(Boolean))].filter(Boolean).join(' '),tl=lines(i.t+(desc(i)?':':''),10.5,'bold',ww-17),tw=J.getTextWidth(tl[0])+4,D2=D1?lines(D1,10,'normal',ww-17):[],one=tl.length===1&&D2.length===1&&(F(10),tw+J.getTextWidth(D2[0])<=ww-17),dt=[txt(i.d)].filter(Boolean).join(' '),dl=dt?lines(dt,8.5,'normal',ww-17):[],nt=val('n.'+i.id,''),nl=nt?lines('Note: '+nt,9,'italic',ww-17):[],cg=s.stale?lines('Changed '+dmy(i.revDate)+': '+(i.revNote||'')+' Please recheck.',9,'bold',ww-17):[],ex=exps(i).filter(q=>q.v).flatMap(q=>lines((q.l?q.l+': ':'')+q.m,9,q.bad?'bold':'normal',ww-17).map(l=>[l,q.bad])),sub=i.subs&&ss.length>1,sr=[];if(sub){let sx=0;F(9);ss.forEach(z=>{const l=safe(z[1]),n=J.getTextWidth(l)+11;if(!sr.length||sx+n>ww-17){sr.push([]);sx=0}sr.at(-1).push([z[0],l,sx]);sx+=n+15})}
    return{h:(tl.length+(one?0:D2.length))*12.5+sr.length*14+(cg.length+ex.length)*11+dl.length*10.2+nl.length*11+5,draw(px,py){tick(px,py+1.5,9,s.done);let q=py+10;F(10.5,'bold');tl.forEach(l=>{J.text(l,px+17,q);q+=12.5});F(10);if(one)J.text(D2[0],px+17+tw,q-12.5);else D2.forEach(l=>{J.text(l,px+17,q);q+=12.5});
      F(9);sr.forEach(w=>{w.forEach(([k,l,x])=>{tick(px+17+x,q-7,7,chk(i,k)>=rev(i));J.text(l,px+28+x,q)});q+=14});
      F(9,'bold');cg.forEach(l=>{J.text(l,px+17,q);q+=11});ex.forEach(([l,b])=>{F(9,b?'bold':'normal');J.text(l,px+17,q);q+=11});F(8.5,'',80);dl.forEach(l=>{J.text(l,px+17,q);q+=10.2});F(9,'italic');nl.forEach(l=>{J.text(l,px+17,q);q+=11})}}};
  const room=h=>{if(y+h>BOT){J.addPage();y=TOP;return true}};
  PHASES.forEach(p=>{const a=its.filter(i=>i.p===p.id);if(!a.length)return;const d0=due(p),dd=p.days&&d0?add(d0,1):d0,n=p.two?2:1,gap=18,ww=(w-gap*(n-1))/n;
    const groups=[];a.forEach(i=>{const y=p.days&&dayOf(i,p),g=y?y.t+(y.d?' · '+dmy(y.d):''):i.g||(i.own&&groups.length?'Your own items':'');let G=groups.find(z=>z.g===g);if(!G)groups.push(G={g,l:[]});G.l.push(cell(i,ww))});
    if(!p.two&&!p.days){const flat=groups.flatMap(g=>g.l);groups.length=0;groups.push({g:'',l:flat})}
    const head=G=>G.g?15:0,rows=l=>{const r=[];for(let k=0;k<l.length;k+=n)r.push(l.slice(k,k+n));return r};
    y+=10;room(24+head(groups[0])+Math.max(...rows(groups[0].l)[0].map(c=>c.h)));
    J.setFillColor(232);J.rect(X0,y,w,16,'F');F(11,'bold');J.text(safe(p.pdf||p.t),X0+5,y+11.5);if(dd){F(9.5);J.text((p.id==='two'?'by ':'')+dmy(dd),X1-5,y+11.5,{align:'right'})}y+=22;
    groups.forEach(G=>{const R=rows(G.l);if(G.g){room(15+Math.max(...R[0].map(c=>c.h)));F(10,'bold');J.text(G.g,X0,y+9);y+=15}
      R.forEach(r=>{const h=Math.max(...r.map(c=>c.h));room(h);r.forEach((c,k)=>c.draw(X0+k*(ww+gap),y));y+=h})})});
  // disclaimers, kept together on one page
  const dc=DISC.map(d=>lines(txt(d),8.5,'normal',w-10)),dh=dc.reduce((s,l)=>s+l.length*10.4+3,0)+22;y+=12;room(dh);
  J.setDrawColor(120);J.setLineWidth(.6);J.line(X0,y,X1,y);F(10,'bold');J.text('Before you rely on this',X0,y+13);y+=26;F(8.5,'',40);
  dc.forEach(l=>{J.text('•',X0,y);l.forEach(s=>{J.text(s,X0+10,y);y+=10.4});y+=3});
  const N=J.getNumberOfPages(),now=new Date();for(let k=1;k<=N;k++){J.setPage(k);F(8,'',90);J.text(`List updated ${dmy(UPDATED)}. Printed ${dmy(today())} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}. Rules change often: confirm with the authorities before every trip.`,X0,772);J.text(`Page ${k} of ${N}`,X1,772,{align:'right'})}
  return J;
}
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function savePdf(make,nm,tell,then){
  if(!window.jspdf)return tell('The PDF maker hasn’t loaded. Reload the page with a connection, then try again.');
  try{const J=make(),name=nm();
    if(iOS&&navigator.canShare){const f=new File([J.output('blob')],name,{type:'application/pdf'});
      if(navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(e=>{if(e.name!=='AbortError')tell('The share sheet didn’t open. Tap the PDF button again.')});return}}
    J.save(name);tell('Saved '+name+'.');then?.()}catch(e){tell('Couldn’t make the PDF: '+e.message)}}
$('pdf').onclick=()=>savePdf(buildPdf,pdfName,say);
