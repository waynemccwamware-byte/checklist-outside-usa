# python3 tools/test_pkg.py : the AIU package maker . Needs reportlab, pypdf, Pillow, qpdf, pdftotext, pdftoppm
import re,subprocess,time
from pathlib import Path
from playwright.sync_api import sync_playwright
from reportlab.pdfgen import canvas
from PIL import Image,ImageDraw
from pypdf import PdfReader
T=Path('/tmp/pkgt');T.mkdir(exist_ok=True);R=Path(__file__).resolve().parent.parent;H='http://localhost:8898/'
def pdf(n,pages,form=0):
    c=canvas.Canvas(str(T/n),pagesize=(612,792))
    for p in pages:
        c.setFont('Helvetica',20);c.drawString(72,700,p)
        if form:c.acroForm.textfield(name='own',x=72,y=600,width=300,height=30,value='FILLED-IN-VALUE')
        c.showPage()
    c.save()
pdf('McClelland-license.pdf',['LICENSE front','LICENSE back']);pdf('N12345-registration.pdf',['REGISTRATION doc']);pdf('ELT registration.pdf',['ELT doc'],1);pdf('scan0042.pdf',['OWNER letter'])
pdf('i.pdf',['INSURANCE p1','INSURANCE p2']);subprocess.run(['qpdf','--encrypt','','own','256','--',T/'i.pdf',T/'InsuranceBinder_2027.pdf'],check=True);subprocess.run(['qpdf','--encrypt','pw','own','256','--',T/'i.pdf',T/'locked-insurance.pdf'],check=True)
(T/'broken-medical.pdf').write_bytes(b'%PDF-1.4 nothing here');(T/'notes.txt').write_text('x')
im=Image.new('RGB',(3000,2000),'white');d=ImageDraw.Draw(im);d.rectangle((0,0,3000,300),fill='red');e=Image.Exif();e[274]=6;im.save(T/'Pat medical.jpg',exif=e);Image.new('RGBA',(400,300),(0,0,255,120)).save(T/'airworthiness.png')
F=lambda *n:[str(T/x) for x in n];n=0
def ok(name,v):
    global n;print(('PASS ' if v else 'FAIL ')+name);n+=not v
srv=subprocess.Popen(['node',str(R/'tools/dev-server.mjs'),'8898']);time.sleep(1)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch();errs=[]
    def page(q='',w=402,h=874):
        p=b.new_context(viewport={'width':w,'height':h},accept_downloads=True).new_page();p.route(re.compile('^https://'),lambda r:r.abort());p.on('pageerror',lambda e:errs.append(str(e)));p.goto(H+q);return p
    x=page('');ok('no test banner',x.locator('#testb').count()==0)
    ok('no test libraries loaded',x.evaluate("performance.getEntriesByType('resource').every(r=>!/pdf-lib|pdfjs/.test(r.name))"))
    for w in(402,1280):
        k=page(w=w);k.evaluate("localStorage.setItem('cfo.doc',JSON.stringify({'s.dep':{v:'2027-02-11',t:1},'s.ret':{v:'2027-02-18',t:1},'e.b-reg.x':{v:'2028-07-31',t:1},first:{v:1,t:1}}))");k.reload();(k.click('#p-bind .step-head'),k.click('#p-two .step-head'))
        rdy=lambda:k.locator('#i-aiu [data-s=pdf]').is_checked();ok(f'one line: three boxes, next step is Build {w}',k.locator('#i-aiu .subs input').count()==3 and not rdy() and k.inner_text('#i-aiu .btn.primary')=='Build the PDF' and 'Email AFAC' not in k.inner_text('#i-aiu'));k.evaluate("document.querySelector('#i-aiu').scrollIntoView({block:'center'})");k.screenshot(path=f'/tmp/ai0_{w}.png');k.locator('.pkbox [data-form=pkg]').click();k.set_input_files('#pkg-in',F('N12345-registration.pdf'));k.wait_for_selector('.pkf');k.click('#pkg-go');k.wait_for_selector('#pkg-save')
        ok('making alone is not enough','Merges your documents' in k.evaluate("document.querySelector('.pkbox').textContent"))
        with k.expect_download():k.click('#pkg-save')
        k.wait_for_selector('#f-pkg',state='hidden');t=k.inner_text('.pkbox');ok('built, with pages and name','Built ' in t and '1 page,' in t and 'AIU-Application_11-Feb-2027.pdf' in t and rdy() and k.inner_text('#i-aiu .btn.primary')=='Email AFAC');ok('bar says so','AIU PDF built' in k.inner_text('#p-two .step-sub'))
        k.reload();ok('kept after a reload',rdy() and 'Built ' in k.inner_text('.pkbox'));k.evaluate("document.querySelector('#i-aiu').scrollIntoView({block:'center'})");k.screenshot(path=f'/tmp/ai1_{w}.png')
        k.check('#i-aiu [data-s=sent]');ok('emailed: waiting, no big button','Waiting for AFAC' in k.inner_text('.pkbox') and k.locator('#i-aiu .btn').count()==0);k.locator('#i-aiu [data-s=pdf]').click();k.wait_for_timeout(150);ok('PDF stays ready once emailed',rdy() and 'Uncheck Emailed first' in k.inner_text('#toast'));k.evaluate("document.querySelector('#i-aiu').scrollIntoView({block:'center'})");k.screenshot(path=f'/tmp/ai2_{w}.png');k.check('#i-aiu [data-s=conf]');ok('confirmed: done',k.locator('#i-aiu.done').count()==1);k.uncheck('#i-aiu [data-s=conf]');k.uncheck('#i-aiu [data-s=sent]')
        k.click('#newtrip');ok('new trip starts not built',not rdy() and 'Merges your documents' in k.inner_text('.pkbox'));k.click('#triplist .pill >> nth=0')
        k.click('[data-o="b-reg"]');k.fill('[data-date="e.b-reg.x"]','31-Jul-2030');k.press('[data-date="e.b-reg.x"]','Tab');k.click('h1');ok('changed Binder date asks for a rebuild',k.wait_for_function("/has changed/.test(document.querySelector('.pkbox').textContent)",timeout=4000) and not rdy() and k.inner_text('#i-aiu .btn.primary')=='Rebuild the PDF');k.evaluate("document.querySelector('#i-aiu').scrollIntoView({block:'center'})");k.screenshot(path=f'/tmp/ai3_{w}.png')
        k.check('#i-aiu [data-s=pdf]');ok('the pilot says it’s fine',rdy() and 'has changed' not in k.inner_text('.pkbox') and 'AIU-Application' in k.inner_text('.pkbox'));k.uncheck('#i-aiu [data-s=pdf]');ok('can be unmarked','Merges your documents' in k.inner_text('.pkbox'));k.click('#undo');ok('undo',rdy() and 'AIU-Application' in k.inner_text('.pkbox'))
        k.uncheck('#i-aiu [data-s=pdf]');k.check('#i-aiu [data-s=pdf]');ok('already have it',rdy() and 'Attach your PDF' in k.inner_text('.pkbox'));k.locator('#i-aiu > .ln input').check();ok('the whole line at once',k.locator('#i-aiu.done').count()==1)
    # the folder picker can't be driven by a test, so it hands over a real folder in the browser's private storage
    MK="window.__n='N211WP';window.showDirectoryPicker=async()=>{if(window.__abort){window.__abort=0;throw new DOMException('x','AbortError')}return(await navigator.storage.getDirectory()).getDirectoryHandle(window.__n,{create:true})}"
    ls="(async()=>{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle('N211WP'),o={};for await(const[k,f]of d.entries())o[k]=(await f.getFile()).size;return o})()"
    for w,h in((402,874),(1280,900)):
        q=b.new_context(viewport={'width':w,'height':h},accept_downloads=True).new_page();q.route(re.compile('^https://'),lambda r:r.abort());q.on('pageerror',lambda e:errs.append(str(e)));q.add_init_script(MK);q.goto(H)
        q.evaluate("localStorage.setItem('cfo.doc',JSON.stringify({'s.dep':{v:'2027-02-11',t:1},first:{v:1,t:1}}))");q.reload();(q.click('#p-bind .step-head'),q.click('#p-two .step-head'))
        def mk():q.locator('.pkbox [data-form=pkg]').click();q.set_input_files('#pkg-in',F('N12345-registration.pdf'));q.wait_for_selector('.pkf');q.click('#pkg-go');q.wait_for_selector('#pkg-dir')
        N='AIU-Application_11-Feb-2027.pdf';msg=lambda s:q.wait_for_function("s=>(document.getElementById('pkg-m').textContent+document.getElementById('pkg-r').textContent).includes(s)",arg=s,timeout=5000)
        mk();ok(f'offers the folder first {w}',q.inner_text('#pkg-dir')=='Save in my AIU folder' and q.locator('#pkg-as').count()==0);q.locator('#pkg-r').scroll_into_view_if_needed();q.screenshot(path=f'/tmp/pk5_{w}.png')
        q.evaluate("window.__abort=1");q.click('#pkg-dir');msg('No folder was chosen');ok('cancelled: other ways offered, not marked built',q.locator('#pkg-as').is_visible() and 'Merges your documents' in q.evaluate("document.querySelector('.pkbox').textContent"))
        gone=lambda:q.wait_for_selector('#f-pkg',state='hidden',timeout=5000)
        ok('no email step, no look-it-over',not re.search('cover email|Look it over',q.inner_text('#pkg-r')));q.click('#pkg-dir');gone();L=q.evaluate(ls);ok('file is in the folder',list(L)==[N] and L[N]>500);q.wait_for_timeout(200)
        ok('saving lands on the Binder box',q.evaluate("(()=>{const r=document.querySelector('.pkbox').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()"));q.screenshot(path=f'/tmp/pk7_{w}.png');t=q.inner_text('.pkbox');ok('Binder names the folder','Saved in your N211WP folder as '+N in t and q.inner_text('#pkb-open')=='Open the PDF' and 'Look over every page' in t);ok('AFAC badges',q.locator('#p-bind .items .tag.af').count()==8 and q.locator('#i-b-pexp .tag.af,#i-b-pexp .tag.hot').count()==0);q.locator('#p-bind').scroll_into_view_if_needed();q.screenshot(path=f'/tmp/pk6_{w}.png')
        q.reload();q.wait_for_selector('#pkb-open',timeout=4000);ok('folder remembered after a reload',True)
        with q.expect_popup() as pop:q.click('#pkb-open')
        ok('opens the PDF',pop.value is not None);pop.value.close()
        mk();ok('button names the folder',q.inner_text('#pkg-dir')=='Save in folder: N211WP');q.click('#pkg-dir');q.wait_for_selector('#pkg-both');ok('asks before replacing',len(q.evaluate(ls))==1 and 'already has a file' in q.inner_text('#pkg-r'))
        q.click('#pkg-both');gone();ok('keep both',sorted(q.evaluate(ls))==sorted([N,N.replace('.pdf','-2.pdf')]));mk();q.click('#pkg-dir');q.wait_for_selector('#pkg-rep');q.click('#pkg-rep');gone();ok('replace',len(q.evaluate(ls))==2)
        q.evaluate("(async()=>{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle('N211WP');await d.removeEntry('"+N+"')})()");q.click('#pkb-open');q.wait_for_function("/any more/.test(document.getElementById('toast').textContent)",timeout=4000);ok('says so when the file is gone',True)
        q.evaluate("document.querySelector('.pkbox [data-form=pkg]').click()");ok('back to the checklist, PDF gone once saved','Back to the checklist' in q.inner_text('#pkg-back') and q.locator('#pkg-r').is_hidden());q.wait_for_function("!document.getElementById('pkg-go').disabled",timeout=6000);q.click('#pkg-go');q.wait_for_selector('#pkg-dir');ok('unsaved PDF: says so','Back without saving' in q.inner_text('#pkg-back'));q.click('#pkg-back');q.wait_for_timeout(300);q.evaluate("document.querySelector('.pkbox [data-form=pkg]').click()");ok('and it is discarded',q.locator('#pkg-r').is_hidden());q.click('#pkg-back');q.wait_for_timeout(200);ok('back at the AIU line',q.evaluate("(()=>{const r=document.querySelector('.pkbox').getBoundingClientRect();return r.top>=0&&r.top<innerHeight})()"))
        q.evaluate("(async()=>{const r=await navigator.storage.getDirectory(),d=await r.getDirectoryHandle('MyDocs',{create:true});for(const n of['10-x.pdf','2-y.pdf','page.html','.DS_Store']){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write('%PDF-1.4');await w.close()}const s=await d.getDirectoryHandle('Old',{create:true});await s.getFileHandle('z.png',{create:true});window.__n='MyDocs'})()");q.wait_for_timeout(300)
        q.click('#pkd-sel');q.wait_for_function("/MyDocs/.test(document.querySelector('.pkd')?.textContent)");q.click('#pkd-ls');q.wait_for_selector('.pkls li');ok('folder selected and listed',[t.split(chr(10))[0] for t in q.locator('.pkls .pkn').all_inner_texts()]==['Old ›','2-y.pdf','10-x.pdf','page.html']);ok('web page files are not opened',q.locator('.pkls li >> nth=3').locator('button').count()==0);q.locator('#p-bind').scroll_into_view_if_needed();q.screenshot(path=f'/tmp/pk8_{w}.png')
        q.click('[data-pkf="0"]');q.wait_for_selector('[data-pkup]');ok('goes into a subfolder',q.locator('.pkls .pkn').all_inner_texts()==['z.png']);q.click('[data-pkup]');q.wait_for_selector('[data-pkf="2"]')
        with q.expect_popup() as pop:q.click('[data-pkf="1"]')
        pop.value.close();q.reload();q.wait_for_selector('#pkd-ls',timeout=4000);ok('selected folder remembered, phone link offered','MyDocs' in q.inner_text('.pkd') and q.inner_text('#fedit')=='Set it up')
        ok('list still open, as left, with a count',q.locator('.pkls').count()==1 and '3 files in folder' in q.inner_text('.pkd') and '2 files not recognized' in q.inner_text('.pkfo') and 'inside subfolders' in q.inner_text('.pkls'));q.click('#pkd-ls');ok('chevron folds it',q.locator('.pkls').count()==0);q.reload();q.wait_for_function("/3 files in folder/.test(document.querySelector('.pkd')?.textContent)",timeout=4000);ok('and it stays folded',q.locator('.pkls').count()==0)
        y=q.evaluate("[document.querySelector('.pkd'),document.querySelector('.pkbox'),document.getElementById('i-b-lic')].map(e=>e.getBoundingClientRect().top)");ok('folder, then the list, then the AIU step',y[0]<y[2]<y[1])
        B64=lambda n:__import__('base64').b64encode((T/n).read_bytes()).decode()
        put="async a=>{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle('N9',{create:true});for(const[n,b]of a){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write(Uint8Array.from(atob(b),c=>c.charCodeAt(0)));await w.close()}window.__n='N9'}"
        q.evaluate(put,[['3-N1-registration.pdf',B64('N12345-registration.pdf')],['6-pilot-license.pdf',B64('McClelland-license.pdf')],['AIU-Application_N1_01-Jan-2027.pdf',B64('i.pdf')],['mystery.pdf',B64('scan0042.pdf')],['old notes.txt','eA==']])
        q.click('#pkd-sel');q.wait_for_function("/N9.*files in folder/.test(document.querySelector('.pkd')?.textContent)");ok('mixed folder counted','4 files in folder' in q.inner_text('.pkd') and '2 of 19' in q.inner_text('.pkfo'));ok('no flag for one file each',q.locator('.pk2').count()==0);q.locator('.pkbox [data-form=pkg]').click()
        st="Object.fromEntries(pk=[...document.querySelectorAll('#pkg-l .pkf')].map(f=>[f.querySelector('.pkn').firstChild.textContent,f.querySelector('select')?.value]))".replace('pk=','')
        q.wait_for_function("document.querySelectorAll('#pkg-l>li>.pkf').length===2&&!document.getElementById('pkg-go').disabled",timeout=8000);ok('folder files loaded by themselves, own PDF and text file skipped',q.evaluate(st)=={'3-N1-registration.pdf':'reg','6-pilot-license.pdf':'lic','mystery.pdf':''} and '1 other file in your folder, left out' in q.inner_text('#pkg-l') and 'placed' not in q.inner_text('#pkg-s'));q.screenshot(path=f'/tmp/pk9_{w}.png')
        q.click('.pko summary');q.locator('.pko select').select_option('own');q.wait_for_function("document.querySelectorAll('#pkg-l>li>.pkf').length===3");ok('an unrecognized one can be placed',q.evaluate(st)['mystery.pdf']=='own');q.click('#pkg-go');q.wait_for_selector('#pkg-dir');ok('makes 4 pages','4 pages' in q.inner_text('#pkg-r'));q.click('#pkg-back')
        q.evaluate(put,[['3-N1-registration.pdf',B64('i.pdf')]]);q.locator('.pkbox [data-form=pkg]').click();q.wait_for_function("/2 pages/.test([...document.querySelectorAll('.pkf')].find(f=>/3-N1/.test(f.textContent))?.textContent||'')",timeout=6000);ok('a renewed file is picked up, and the old PDF dropped',q.locator('#pkg-r').is_hidden() and q.evaluate(st)['mystery.pdf']=='own')
    f=b.new_context(viewport={'width':1280,'height':900},accept_downloads=True).new_page();f.add_init_script("delete window.showDirectoryPicker");f.route(re.compile('^https://'),lambda r:r.abort());f.goto(H);f.evaluate("document.querySelector('.pkbox [data-form=pkg]').click()");f.set_input_files('#pkg-in',F('N12345-registration.pdf'));f.wait_for_selector('.pkf');f.click('#pkg-go');f.wait_for_selector('#pkg-save');ok('Safari and Firefox: plain save',f.inner_text('#pkg-save')=='Save the PDF' and f.locator('#pkg-dir').count()==0)
    import datetime
    dd=lambda n:(datetime.date.today()+datetime.timedelta(n)).isoformat();dm=lambda n:(datetime.date.today()+datetime.timedelta(n)).strftime('%d-%b-%Y')
    for w in(402,1280):
        a=b.new_context(viewport={'width':w,'height':900}).new_page();a.route(re.compile('^https://'),lambda r:r.abort());a.on('pageerror',lambda e:errs.append(str(e)));a.add_init_script(MK);a.goto(H)
        D=lambda **k:(a.evaluate("d=>{localStorage.clear();localStorage.setItem('cfo.doc',JSON.stringify(d))}",{**{'first':{'v':1,'t':1}},**{x.replace('__','.').replace('_','-'):{'v':v,'t':1} for x,v in k.items()}}),a.reload(),(a.click('#p-bind .step-head'),a.click('#p-two .step-head')))
        bx=lambda:a.inner_text('.pkbox');cnt=lambda:int(re.search(r'Binder (\d+) of (\d+)',a.inner_text('#cnt'))[1])
        D(s__dep=dd(40),s__ret=dd(47));ok(f'apply: no permit asked for {w}','Build the PDF' in bx() and 'Issued at your airport of entry' in a.inner_text('#p-bind #i-b-aiu') and a.locator('#p-bind .grp').first.inner_text()=='AIU');ok('no nagging for its date','AIU' not in a.inner_text('#flags'));c0=cnt()
        tot=lambda:re.search(r'Binder \d+ of (\d+)',a.inner_text('#cnt'))[1];n0=tot();a.evaluate("document.querySelector('#i-b-aiu').scrollIntoView({block:'center'})");a.screenshot(path=f'/tmp/pa0_{w}.png')
        a.locator('#i-b-aiu [data-s=perm]').check();a.locator('#i-b-aiu [data-s=rec]').check();ok('both scans checked by hand: asks for the date, not counted yet','Add its Valid through date' in a.inner_text('#i-b-aiu') and tot()==n0 and a.locator('#i-b-aiu.done').count()==0)
        a.click('#i-b-aiu [data-go]');a.fill('#i-b-aiu [data-date]',dm(-70));a.press('#i-b-aiu [data-date]','Tab');a.click('h1');a.wait_for_timeout(300);ok('expired: says so, points to the application, not counted','needs a new one' in a.inner_text('#i-b-aiu') and 'Expired '+dm(-70) in a.inner_text('#i-b-aiu') and tot()==n0 and a.locator('#i-b-aiu [data-s=perm]:checked').count()==0 and a.locator('.pkbox').count()==1);a.evaluate("document.querySelector('#i-b-aiu').scrollIntoView({block:'center'})");a.screenshot(path=f'/tmp/pa1_{w}.png')
        a.fill('#i-b-aiu [data-date]',dm(100));a.press('#i-b-aiu [data-date]','Tab');a.click('h1');a.wait_for_timeout(300);a.locator('#i-b-aiu [data-s=perm]').check();a.locator('#i-b-aiu [data-s=rec]').check();ok('new date and scans: done and counted',a.locator('#i-b-aiu.done').count()==1 and int(tot())==int(n0)+1 and a.locator('.pkbox').count()==0)
        D(s__dep=dd(40),s__ret=dd(47));a.check('#i-aiu [data-s=pdf]');ok('a step, not a Binder item',cnt()==c0)
        ln=lambda:a.inner_text('#i-b-aiu')
        a.click('#i-aiu .more');a.click('#i-aiu [data-go="b-aiu"]');a.wait_for_timeout(200);ok('have a current AIU: the link opens its date in the e-Binder',a.evaluate("document.activeElement?.dataset.date")=='e.b-aiu.x');a.fill('#i-b-aiu [data-date]',dm(100));a.press('#i-b-aiu [data-date]','Tab');a.click('h1');a.wait_for_timeout(200);ok('and with it the line goes away',a.locator('#i-aiu').count()==0)
        D(s__dep=dd(-1),s__ret=dd(5));ok('after arrival the permit and receipt are Binder lines','carry the originals' in ln() and a.locator('.pkbox').count()==0)
        a.evaluate(put,[['1-N1-AIU-Permiso-exp-'+(datetime.date.today()+datetime.timedelta(170)).strftime('%d%b%y')+'.pdf',B64('N12345-registration.pdf')],['2-N1-AIU-Receipt.pdf',B64('scan0042.pdf')],['fuel receipt.pdf',B64('scan0042.pdf')]]);a.click('#pkd-sel');a.wait_for_function("/just one page/.test(document.getElementById('i-b-aiu').textContent)",timeout=8000);ok('scans found by name, one-page permit questioned','1-N1-AIU-Permiso' in ln() and '2-N1-AIU-Receipt' in ln() and a.locator('#i-b-aiu [data-s=rec]').is_checked() and not a.locator('#i-b-aiu [data-s=perm]').is_checked())
        ok('its date offered','AIU Permit and Receipt: '+dm(170) in a.inner_text('.pkfo'));a.click('[data-bnu="0.0"]');a.wait_for_timeout(100);a.locator('#i-b-aiu [data-s=perm]').check();a.click('#i-b-aiu .more');a.fill('#aiu-fo','2026999999');a.press('#aiu-fo','Tab');a.click('h1');a.wait_for_timeout(300)
        ok('current',dm(170) in ln() and a.locator('#i-b-aiu.done').count()==1);a.evaluate("document.querySelector('#i-b-aiu').scrollIntoView({block:'center'})");a.screenshot(path=f'/tmp/pa2_{w}.png')
        a.click('#newtrip');a.fill('#dep',dm(60));a.press('#dep','Tab');a.fill('#ret',dm(66));a.press('#ret','Tab');a.click('h1');a.wait_for_timeout(300)
        ok('later trip inside it: current, folio kept, nothing to apply for',a.locator('#i-b-aiu.done').count()==1 and a.evaluate("JSON.parse(localStorage.getItem('cfo.doc'))['s.aiu.folio'].v")=='2026999999' and a.locator('#i-aiu').count()==0)
        a.fill('#ret',dm(190));a.press('#ret','Tab');a.click('h1');a.wait_for_function("/before this trip ends/.test(document.querySelector('.pkbox')?.textContent||'')",timeout=4000);ok('a trip that outlasts it goes back to applying',a.locator('#i-b-aiu').count()==1 and 'needs a new one' in ln() and a.locator('#i-aiu').count()==1)
        a.locator('#i-b-aiu [data-date]').count() or a.click('#i-b-aiu .more');a.fill('#i-b-aiu [data-date]',dm(300));a.press('#i-b-aiu [data-date]','Tab');a.click('h1');a.wait_for_timeout(300);ok('a newer one starts clean',a.locator('#i-b-aiu [data-s=perm]:checked').count()==0 and a.input_value('#aiu-fo')=='' and a.locator('#i-aiu').count()==0)
        a.click('#aiu-new');ok('and back to applying',a.locator('.pkbox').count()==1 and a.input_value('#i-b-aiu [data-date]')=='' if a.locator('#i-b-aiu [data-date]').count() else a.locator('.pkbox').count()==1);a.click('#undo')
        with a.expect_download() as dl:a.click('#pdf')
        dl.value.save_as('/tmp/pb.pdf');ok('paper binder PDF lists the originals','carry the originals' in subprocess.run(['pdftotext','-layout','/tmp/pb.pdf','-'],capture_output=True,text=True).stdout)
    z=page();z.add_init_script(MK);z.evaluate("localStorage.setItem('cfo.doc',JSON.stringify({'s.dep':{v:'2027-02-11',t:1},first:{v:1,t:1}}))");z.reload();z.click('#p-bind .step-head');ok('badge line once',z.inner_text('.lgd').count('Goes in the PDF')==1 and 'Canada' not in z.inner_text('.lgd'));z.evaluate("(async()=>{const r=await navigator.storage.getDirectory();await r.getDirectoryHandle('MyDocs',{create:true});window.__n='MyDocs'})()");z.wait_for_timeout(200);z.click('#pkd-sel');z.wait_for_selector('#fedit');z.click('#fedit');z.fill('#folder','javascript:alert(1)');z.click('#fsave');ok('bad link refused','https://' in z.inner_text('#ferr') and z.locator('#folder').count()==1);z.fill('#folder','https://drive.example.com/x');z.press('#folder','Enter');ok('Enter saves, and says so',not z.locator('#fedit').is_visible() and z.inner_text('.phl summary')=='Phone link' and z.locator('#folder').count()==0 and 'Saved' in z.inner_text('#toast') and z.get_attribute('.pkph a','href')=='https://drive.example.com/x');z.click('.phl summary');z.click('#fedit');z.press('#folder','Enter');ok('unchanged: still closes',z.locator('#folder').count()==0);z.click('.phl summary');z.click('#fedit');z.fill('#folder','https://other.example.com/y');z.press('#folder','Tab');z.wait_for_timeout(200);ok('Tab goes to Save, text kept',z.evaluate("document.activeElement.id")=='fsave' and z.input_value('#folder').endswith('/y'));z.click('#fcan');ok('Cancel keeps the old one',z.get_attribute('.pkph a','href')=='https://drive.example.com/x')
    g=page();g.evaluate("document.querySelector('.pkbox [data-form=pkg]').click()");W={'4a-N211WP-406ELT-registration-exp09Sep2027.pdf':'elt','3-N211WP-registration-exp-jul2028.pdf':'reg','4-N211WP-airworthiness.pdf':'aw','5-N211WP-insurance-mx-pg1-4-exp-04apr2027.pdf':'ins','5b-N211WP-incl-SAmerica-Notarized-Letter-on-Aircraft-Use-WAMware.pdf':'own','5c-N211WP-Insurance-Binder-exp-sep2027.pdf':'ins','6-McClelland-pilot-license-dlv.pdf':'lic','7-McClelland-BasicMed-Cert-Jul2025.pdf':'med','8-N211WP-LOPA - Location of Px Accommodation - W_B.pdf':'lopa'}
    g.set_input_files('#pkg-in',[{'name':k,'mimeType':'application/pdf','buffer':(T/'scan0042.pdf').read_bytes()} for k in W]);g.wait_for_function("document.querySelectorAll('.pkf select').length===9",timeout=30000)
    s=g.evaluate("Object.fromEntries([...document.querySelectorAll('.pkf')].map(f=>[f.querySelector('.pkn').firstChild.textContent,f.querySelector('select').value]))");ok('two insurance files pointed out',g.locator('.pk2').count()==1 and '2 files, ' in g.inner_text('.pk2'));g.screenshot(path='/tmp/pk10.png');ok('real-style names sorted '+str({k:s[k] for k in W if s[k]!=W[k]}),s==W)
    for w,h in((402,874),(1280,900)):
        p=page(w=w,h=h);reqs=[];p.on('request',lambda r:reqs.append((r.method,r.url)))
        p.evaluate("localStorage.setItem('cfo.doc',JSON.stringify({'s.dep':{v:'2027-02-08',t:1},'s.ret':{v:'2027-02-15',t:1},'e.b-reg.x':{v:'2027-02-10',t:1},first:{v:1,t:1}}))");p.reload()
        p.evaluate("document.querySelector('.pkbox [data-form=pkg]').click()")
        ok('starts empty, button off',p.locator('#pkg-go').is_disabled() and 'Still missing: Aircraft registration' in p.inner_text('#pkg-s'))
        p.set_input_files('#pkg-in',F('N12345-registration.pdf','McClelland-license.pdf','ELT registration.pdf','InsuranceBinder_2027.pdf','Pat medical.jpg','airworthiness.png','scan0042.pdf','locked-insurance.pdf','broken-medical.pdf','notes.txt'))
        p.wait_for_function("document.querySelectorAll('.pkf').length===10&&!/Reading/.test(document.getElementById('pkg-s').textContent)",timeout=60000)
        t=p.inner_text('#pkg-l');ok('locked, damaged and text files explained','needs a password' in t and 'can’t be read' in t and 'Only PDFs and pictures' in t)
        ok('protected PDF goes in as pictures','2 pages, added as pictures' in t);ok('registration flagged',"Expires 10-Feb-2027, before you return" in t)
        s=p.evaluate("Object.fromEntries([...document.querySelectorAll('.pkf')].filter(f=>f.querySelector('select')).map(f=>[f.querySelector('.pkn').firstChild.textContent,f.querySelector('select').value]))")
        ok(f'sorted by name',s=={'N12345-registration.pdf':'reg','McClelland-license.pdf':'lic','ELT registration.pdf':'elt','InsuranceBinder_2027.pdf':'ins','Pat medical.jpg':'med','airworthiness.png':'aw','scan0042.pdf':''});
        p.screenshot(path=f'/tmp/pk1_{w}.png')
        p.locator('.pkf',has_text='scan0042').locator('select').select_option('own')
        p.click('#pkg-l [data-form=lopa]');p.fill('#lp-own','Example Aviation LLC');p.fill('#lp-reg','n12345');p.press('#lp-reg','Tab');p.click('#lp-x')
        p.wait_for_function("document.getElementById('pkg-s').textContent.includes('All documents are in')",timeout=5000);ok('LOPA made here counts',True)
        p.click('#pkg-go');p.wait_for_selector('#pkg-save',timeout=30000)
        p.locator('#pkg-r').scroll_into_view_if_needed();p.screenshot(path=f'/tmp/pk2_{w}.png');ok('no sideways scroll',p.evaluate("(()=>{const e=document.querySelector('#f-pkg .dsc');return e.scrollWidth<=e.clientWidth})()"))
        with p.expect_download() as dl:p.click('#pkg-save')
        o=T/f'out{w}.pdf';dl.value.save_as(o);r=PdfReader(o);ok('name',dl.value.suggested_filename=='AIU-Application_N12345_08-Feb-2027.pdf')
        tx=[subprocess.run(['pdftotext','-f',str(i+1),'-l',str(i+1),o,'-'],capture_output=True,text=True).stdout for i in range(len(r.pages))]
        ok('small PDF left alone',p.locator('#pkg-big').count()==0 and p.locator('#pkg-sm').count()==0);ok(f'10 pages in order {len(tx)}',len(tx)==10 and 'REGISTRATION' in tx[0] and 'ELT' in tx[2] and 'OWNER' in tx[5] and 'front' in tx[6] and 'back' in tx[7] and 'N12345' in tx[9]);ok('form value kept as text','FILLED-IN-VALUE' in tx[2])
        subprocess.run(['pdftoppm','-r','40','-png',o,str(T/f'o{w}')],check=True);subprocess.run(['qpdf','--check',o],check=True,capture_output=True)
        ph=Image.open(T/f'o{w}-09.png').convert('RGB');W,Hh=ph.size;ok('phone photo upright',Hh>W and ph.getpixel((int(W*.85),Hh//2))[0]>200 and ph.getpixel((int(W*.85),Hh//2))[1]<80)
        ok('protected page is not blank',min(Image.open(T/f'o{w}-04.png').convert('L').tobytes())<100)
        ok('nothing sent out',not[q for q in reqs if q[0]!='GET' and 'tally' not in q[1]]);
        ok('files not stored',p.evaluate("!JSON.stringify(localStorage).includes('license.pdf')"))
        p.evaluate("document.querySelector('.pkbox [data-form=pkg]').click()");p.set_input_files('#pkg-in',F('McClelland-license.pdf'));p.wait_for_timeout(300);ok('same file twice is skipped','Already added' in p.inner_text('#pkg-m') and p.locator('#pkg-r').is_hidden())
        p.locator('.pkf',has_text='N12345-reg').locator('[data-pkx]').click();ok('remove',p.locator('#pkg-go').inner_text()=='Make the PDF anyway' and 'Aircraft registration' in p.inner_text('#pkg-s'))
    import os
    nz=Image.frombytes('RGB',(1700,2200),os.urandom(1700*2200*3)).resize((1100,1424)).resize((2550,3300),Image.BICUBIC);dr=ImageDraw.Draw(nz);dr.rectangle((0,0,2550,400),fill='lime')
    c=canvas.Canvas(str(T/'N1-insurance.pdf'),pagesize=(612,792));nz.save(T/'nz.jpg',quality=97);nz.save(T/'big medical.jpg',quality=97)
    for i in range(6):
        if i==2:c.setFont('Helvetica',20);c.drawString(72,700,'PLAIN TEXT PAGE')
        else:nz.rotate(0).save(T/f'nz{i}.jpg',quality=97-i);c.drawImage(str(T/f'nz{i}.jpg'),0,0,612,792)
        c.showPage()
    c.save()
    for w,h in((402,874),(1280,900)):
        z=page(w=w,h=h);z.evaluate("document.querySelector('.pkbox [data-form=pkg]').click()");z.set_input_files('#pkg-in',F('N1-insurance.pdf','big medical.jpg','McClelland-license.pdf'));z.wait_for_function("document.querySelectorAll('.pkf select').length===3",timeout=60000)
        t0=time.time();z.click('#pkg-go');z.wait_for_selector('#pkg-big',timeout=120000);z.locator('#pkg-r').scroll_into_view_if_needed();z.screenshot(path=f'/tmp/pk3_{w}.png')
        sz=z.inner_text('#pkg-r p').split(chr(10))[-1]
        with z.expect_download() as dl:z.click('#pkg-save')
        o=T/f'sm{w}.pdf';dl.value.save_as(o);r=PdfReader(o);a=o.stat().st_size;print('   shrunk to',round(a/1e6,1),'MB in',round(time.time()-t0),'s:',sz)
        ok('under 10 MB, 9 pages',a<10e6 and len(r.pages)==9);tx=[subprocess.run(['pdftotext','-f',str(i+1),'-l',str(i+1),o,'-'],capture_output=True,text=True).stdout for i in range(9)]
        ok('text pages untouched, order kept','PLAIN TEXT' in tx[2] and 'front' in tx[6] and 'back' in tx[7]);subprocess.run(['pdftoppm','-r','30','-png',o,str(T/f's{w}')],check=True)
        pg=[Image.open(T/f's{w}-{i}.png').convert('RGB') for i in(1,2,4,6)];ok('scans the right way up, full page',all(p.getpixel((p.width//2,8))[1]>180 and p.getpixel((p.width//2,8))[0]<90 for p in pg))
        z.evaluate("document.querySelector('.pkbox [data-form=pkg]').click()");z.click('#pkg-go');z.wait_for_selector('#pkg-big',timeout=120000);z.click('#pkg-big');ok('full size on request, with the warning',z.locator('#pkg-sm').is_visible() and z.locator('#pkg-big').count()==0 and 'too large to email' in z.inner_text('#pkg-r'));z.click('#pkg-sm');z.wait_for_selector('#pkg-big',timeout=60000);ok('and smaller again',True)
    ok('no page errors '+str(errs),not errs);b.close()
finally:srv.kill()
print('failures:',n)
