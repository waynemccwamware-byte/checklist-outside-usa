# python3 tools/test_pkg.py : the AIU package maker (?test). Needs reportlab, pypdf, Pillow, qpdf, pdftotext, pdftoppm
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
    def page(q='?test',w=402,h=874):
        p=b.new_context(viewport={'width':w,'height':h},accept_downloads=True).new_page();p.route(re.compile('^https://'),lambda r:r.abort());p.on('pageerror',lambda e:errs.append(str(e)));p.goto(H+q);return p
    x=page('');ok('hidden without ?test',not x.locator('#testb').is_visible() and x.locator('[data-form=pkg]').count()==0 and 'Email AFAC' in x.evaluate("document.getElementById('i-aiu').textContent"))
    ok('no test libraries loaded',x.evaluate("performance.getEntriesByType('resource').every(r=>!/pdf-lib|pdfjs/.test(r.name))"))
    for w in(402,1280):
        k=page(w=w);k.evaluate("localStorage.setItem('cfo.doc',JSON.stringify({'s.dep':{v:'2027-02-11',t:1},'s.ret':{v:'2027-02-18',t:1},'e.b-reg.x':{v:'2028-07-31',t:1},first:{v:1,t:1}}))");k.reload();k.click('#p-bind .step-head')
        ok(f'Binder says not built {w}','not built yet' in k.inner_text('.pkbox'));k.locator('.pkbox [data-form=pkg]').click();k.set_input_files('#pkg-in',F('N12345-registration.pdf'));k.wait_for_selector('.pkf');k.click('#pkg-go');k.wait_for_selector('#pkg-save')
        ok('making alone is not enough','not built yet' in k.evaluate("document.querySelector('.pkbox').textContent"))
        with k.expect_download():k.click('#pkg-save')
        k.wait_for_selector('#f-pkg',state='hidden');t=k.inner_text('.pkbox');ok('built, with pages and name','AIU PDF built' in t and '1 page,' in t and 'AIU-Application_11-Feb-2027.pdf' in t and 'Next:' not in t);ok('bar says so','AIU PDF built' in k.inner_text('#p-bind .step-sub'))
        k.check('#pkb-ok');t=k.inner_text('.pkbox');ok('checked; no email step here','built and checked' in t and not re.search('Next:|[Ee]mail',t));k.reload();ok('kept after a reload','built and checked' in k.inner_text('.pkbox'));k.locator('#p-bind').scroll_into_view_if_needed();k.screenshot(path=f'/tmp/pk4_{w}.png')
        k.evaluate("document.getElementById('i-aiu').scrollIntoView()");x1=k.evaluate("document.getElementById('i-aiu').textContent");ok('the AIU line says so','built and checked' in x1 and 'Rebuild' in x1)
        k.click('#newtrip');ok('new trip starts not built','not built yet' in k.inner_text('.pkbox'));k.click('#triplist .pill >> nth=0')
        k.click('[data-o="b-reg"]');k.fill('[data-date="e.b-reg.x"]','31-Jul-2030');k.press('[data-date="e.b-reg.x"]','Tab');k.click('h1');ok('changed Binder date asks for a rebuild',k.wait_for_function("/has changed/.test(document.querySelector('.pkbox').textContent)",timeout=4000))
        ok('Mark as not built is behind the arrow',k.locator('#pkb-no').count()==0);k.click('.pkt .more');k.click('#pkb-no');ok('can be unmarked','not built yet' in k.inner_text('.pkbox'));k.click('#undo');ok('undo','has changed' in k.inner_text('.pkbox'))
        k.click('#pkb-no');k.click('#pkb-have');ok('already have it','marked as built' in k.inner_text('.pkbox'))
        k.goto(H);ok('none of it without ?test',k.locator('.pkbox').count()==0 and 'AIU PDF' not in k.inner_text('#p-bind'))
    # the folder picker can't be driven by a test, so it hands over a real folder in the browser's private storage
    MK="window.__n='N211WP';window.showDirectoryPicker=async()=>{if(window.__abort){window.__abort=0;throw new DOMException('x','AbortError')}return(await navigator.storage.getDirectory()).getDirectoryHandle(window.__n,{create:true})}"
    ls="(async()=>{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle('N211WP'),o={};for await(const[k,f]of d.entries())o[k]=(await f.getFile()).size;return o})()"
    for w,h in((402,874),(1280,900)):
        q=b.new_context(viewport={'width':w,'height':h},accept_downloads=True).new_page();q.route(re.compile('^https://'),lambda r:r.abort());q.on('pageerror',lambda e:errs.append(str(e)));q.add_init_script(MK);q.goto(H+'?test')
        q.evaluate("localStorage.setItem('cfo.doc',JSON.stringify({'s.dep':{v:'2027-02-11',t:1},first:{v:1,t:1}}))");q.reload();q.click('#p-bind .step-head')
        def mk():q.locator('.pkbox [data-form=pkg]').click();q.set_input_files('#pkg-in',F('N12345-registration.pdf'));q.wait_for_selector('.pkf');q.click('#pkg-go');q.wait_for_selector('#pkg-dir')
        N='AIU-Application_11-Feb-2027.pdf';msg=lambda s:q.wait_for_function("s=>(document.getElementById('pkg-m').textContent+document.getElementById('pkg-r').textContent).includes(s)",arg=s,timeout=5000)
        mk();ok(f'offers the folder first {w}',q.inner_text('#pkg-dir')=='Save in my AIU folder' and q.locator('#pkg-as').count()==0);q.locator('#pkg-r').scroll_into_view_if_needed();q.screenshot(path=f'/tmp/pk5_{w}.png')
        q.evaluate("window.__abort=1");q.click('#pkg-dir');msg('No folder was chosen');ok('cancelled: other ways offered, not marked built',q.locator('#pkg-as').is_visible() and 'not built yet' in q.evaluate("document.querySelector('.pkbox').textContent"))
        gone=lambda:q.wait_for_selector('#f-pkg',state='hidden',timeout=5000)
        ok('no email step, no look-it-over',not re.search('cover email|Look it over',q.inner_text('#pkg-r')));q.click('#pkg-dir');gone();L=q.evaluate(ls);ok('file is in the folder',list(L)==[N] and L[N]>500);q.wait_for_timeout(200)
        ok('saving lands on the Binder box',q.evaluate("(()=>{const r=document.querySelector('.pkbox').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()"));q.screenshot(path=f'/tmp/pk7_{w}.png');t=q.inner_text('.pkbox');ok('Binder names the folder','Saved in your N211WP folder as '+N in t and q.inner_text('#pkb-open')=='Review the PDF');q.check('#pkb-ok');ok('reviewed: just Open',q.inner_text('#pkb-open')=='Open the PDF');q.uncheck('#pkb-ok');ok('and back',q.inner_text('#pkb-open')=='Review the PDF');ok('AFAC badges',q.locator('.items .tag.af').count()==8 and q.locator('#i-b-pexp .tag.af,#i-b-pexp .tag.hot').count()==0);q.locator('#p-bind').scroll_into_view_if_needed();q.screenshot(path=f'/tmp/pk6_{w}.png')
        q.reload();q.wait_for_selector('#pkb-open',timeout=4000);ok('folder remembered after a reload',True)
        with q.expect_popup() as pop:q.click('#pkb-open')
        ok('opens the PDF',pop.value is not None);pop.value.close()
        mk();ok('button names the folder',q.inner_text('#pkg-dir')=='Save in folder: N211WP');q.click('#pkg-dir');q.wait_for_selector('#pkg-both');ok('asks before replacing',len(q.evaluate(ls))==1 and 'already has a file' in q.inner_text('#pkg-r'))
        q.click('#pkg-both');gone();ok('keep both',sorted(q.evaluate(ls))==sorted([N,N.replace('.pdf','-2.pdf')]));mk();q.click('#pkg-dir');q.wait_for_selector('#pkg-rep');q.click('#pkg-rep');gone();ok('replace',len(q.evaluate(ls))==2)
        q.evaluate("(async()=>{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle('N211WP');await d.removeEntry('"+N+"')})()");q.click('#pkb-open');q.wait_for_function("/any more/.test(document.getElementById('toast').textContent)",timeout=4000);ok('says so when the file is gone',True)
        q.evaluate("document.querySelector('#i-aiu [data-form=pkg]').click()");ok('from the AIU line: back to the checklist, PDF gone once saved','Back to the checklist' in q.inner_text('#pkg-back') and q.locator('#pkg-r').is_hidden());q.wait_for_function("!document.getElementById('pkg-go').disabled",timeout=6000);q.click('#pkg-go');q.wait_for_selector('#pkg-dir');ok('unsaved PDF: says so','Back without saving' in q.inner_text('#pkg-back'));q.click('#pkg-back');q.evaluate("document.querySelector('#i-aiu [data-form=pkg]').click()");ok('and it is discarded',q.locator('#pkg-r').is_hidden());q.click('#pkg-back');q.wait_for_timeout(200);ok('back at the AIU line',q.evaluate("(()=>{const r=document.getElementById('i-aiu').getBoundingClientRect();return r.top>=0&&r.top<innerHeight})()") or not q.locator('#i-aiu').is_visible())
        q.evaluate("(async()=>{const r=await navigator.storage.getDirectory(),d=await r.getDirectoryHandle('MyDocs',{create:true});for(const n of['10-x.pdf','2-y.pdf','page.html','.DS_Store']){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write('%PDF-1.4');await w.close()}const s=await d.getDirectoryHandle('Old',{create:true});await s.getFileHandle('z.png',{create:true});window.__n='MyDocs'})()");q.wait_for_timeout(300)
        q.click('#pkd-sel');q.wait_for_selector('.pkls li');ok('folder selected and listed',q.locator('.pkls li').all_inner_texts()==['Old ›','2-y.pdf','10-x.pdf','page.html']);ok('web page files are not opened',q.locator('.pkls li >> nth=3').locator('button').count()==0);q.locator('#p-bind').scroll_into_view_if_needed();q.screenshot(path=f'/tmp/pk8_{w}.png')
        q.click('[data-pkf="0"]');q.wait_for_selector('[data-pkup]');ok('goes into a subfolder',q.locator('.pkls li').all_inner_texts()==['z.png']);q.click('[data-pkup]');q.wait_for_selector('[data-pkf="2"]')
        with q.expect_popup() as pop:q.click('[data-pkf="1"]')
        pop.value.close();q.reload();q.wait_for_selector('#pkd-ls',timeout=4000);ok('selected folder remembered, link box still there','MyDocs' in q.inner_text('.pkd') and q.inner_text('#fedit')=='Add a link')
        ok('list still open, as left, with a count',q.locator('.pkls').count()==1 and '3 files in folder' in q.inner_text('.pkd') and 'No AIU documents recognized by name, 3 other files.' in q.inner_text('.pkls') and 'not those inside subfolders' in q.inner_text('.pkls'));q.click('#pkd-ls');ok('chevron folds it',q.locator('.pkls').count()==0);q.reload();q.wait_for_function("/3 files in folder/.test(document.querySelector('.pkd').textContent)",timeout=4000);ok('and it stays folded',q.locator('.pkls').count()==0)
        y=q.evaluate("[document.querySelector('.pkd'),document.querySelector('.pkbox'),document.getElementById('i-b-lic')].map(e=>e.getBoundingClientRect().top)");ok('folder, then the AIU PDF box, then the list',y==sorted(y))
        B64=lambda n:__import__('base64').b64encode((T/n).read_bytes()).decode()
        put="async a=>{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle('N9',{create:true});for(const[n,b]of a){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write(Uint8Array.from(atob(b),c=>c.charCodeAt(0)));await w.close()}window.__n='N9'}"
        q.evaluate(put,[['3-N1-registration.pdf',B64('N12345-registration.pdf')],['6-pilot-license.pdf',B64('McClelland-license.pdf')],['AIU-Application_N1_01-Jan-2027.pdf',B64('i.pdf')],['mystery.pdf',B64('scan0042.pdf')],['old notes.txt','eA==']])
        q.click('#pkd-sel');q.wait_for_function("/N9/.test(document.querySelector('.pkd').textContent)");ok('mixed folder counted','4 files in folder' in q.inner_text('.pkd') and '2 AIU documents, 2 other files, plus your built AIU PDF.' in q.inner_text('.pkls'));ok('no flag for one file each',q.locator('.pk2').count()==0);q.locator('.pkbox [data-form=pkg]').click()
        st="Object.fromEntries(pk=[...document.querySelectorAll('#pkg-l .pkf')].map(f=>[f.querySelector('.pkn').firstChild.textContent,f.querySelector('select')?.value]))".replace('pk=','')
        q.wait_for_function("document.querySelectorAll('#pkg-l>li>.pkf').length===2&&!document.getElementById('pkg-go').disabled",timeout=8000);ok('folder files loaded by themselves, own PDF and text file skipped',q.evaluate(st)=={'3-N1-registration.pdf':'reg','6-pilot-license.pdf':'lic','mystery.pdf':''} and '1 other file in your folder, left out' in q.inner_text('#pkg-l') and 'placed' not in q.inner_text('#pkg-s'));q.screenshot(path=f'/tmp/pk9_{w}.png')
        q.click('.pko summary');q.locator('.pko select').select_option('own');q.wait_for_function("document.querySelectorAll('#pkg-l>li>.pkf').length===3");ok('an unrecognized one can be placed',q.evaluate(st)['mystery.pdf']=='own');q.click('#pkg-go');q.wait_for_selector('#pkg-dir');ok('makes 4 pages','4 pages' in q.inner_text('#pkg-r'));q.click('#pkg-back')
        q.evaluate(put,[['3-N1-registration.pdf',B64('i.pdf')]]);q.locator('.pkbox [data-form=pkg]').click();q.wait_for_function("/2 pages/.test([...document.querySelectorAll('.pkf')].find(f=>/3-N1/.test(f.textContent))?.textContent||'')",timeout=6000);ok('a renewed file is picked up, and the old PDF dropped',q.locator('#pkg-r').is_hidden() and q.evaluate(st)['mystery.pdf']=='own')
    f=b.new_context(viewport={'width':1280,'height':900},accept_downloads=True).new_page();f.add_init_script("delete window.showDirectoryPicker");f.route(re.compile('^https://'),lambda r:r.abort());f.goto(H+'?test');f.evaluate("document.querySelector('#i-aiu [data-form=pkg]').click()");f.set_input_files('#pkg-in',F('N12345-registration.pdf'));f.wait_for_selector('.pkf');f.click('#pkg-go');f.wait_for_selector('#pkg-save');ok('Safari and Firefox: plain save',f.inner_text('#pkg-save')=='Save the PDF' and f.locator('#pkg-dir').count()==0)
    import datetime
    dd=lambda n:(datetime.date.today()+datetime.timedelta(n)).isoformat();dm=lambda n:(datetime.date.today()+datetime.timedelta(n)).strftime('%d-%b-%Y')
    for w in(402,1280):
        a=b.new_context(viewport={'width':w,'height':900}).new_page();a.route(re.compile('^https://'),lambda r:r.abort());a.on('pageerror',lambda e:errs.append(str(e)));a.add_init_script(MK);a.goto(H+'?test')
        D=lambda **k:(a.evaluate("d=>{localStorage.clear();localStorage.setItem('cfo.doc',JSON.stringify(d))}",{**{'first':{'v':1,'t':1}},**{x.replace('__','.').replace('_','-'):{'v':v,'t':1} for x,v in k.items()}}),a.reload(),a.click('#p-bind .step-head'))
        bx=lambda:a.inner_text('.pkbox');cnt=lambda:int(re.search(r'Binder (\d+) of (\d+)',a.inner_text('#cnt'))[1])
        D(s__dep=dd(40),s__ret=dd(47));ok(f'apply: no permit asked for {w}','applying for a new one' in bx() and 'scanned' not in bx() and a.locator('#phases #i-b-aiu,.items #i-b-aiu').count()==0);ok('no nagging for its date','AIU' not in a.inner_text('#flags'));c0=cnt()
        a.click('#pkb-have');a.check('#pkb-ok');ok('PDF checked counts as ready',cnt()==c0+1)
        a.click('#pkb-got');ok('I have a current AIU','scan it' in bx() and cnt()==c0);a.click('#undo');ok('undo',"applying" in bx())
        D(s__dep=dd(-1),s__ret=dd(5));ok('after arrival it asks for the originals and scans','put it in your Binder and scan it' in bx() and 'AIU to scan' in a.inner_text('#p-bind .step-sub'))
        a.evaluate(put,[['1-N1-AIU-Permiso-exp-20oct26.pdf',B64('N12345-registration.pdf')],['2-N1-AIU-Receipt.pdf',B64('scan0042.pdf')],['fuel receipt.pdf',B64('scan0042.pdf')]]);a.click('#pkd-sel');a.wait_for_function("/just one page/.test(document.querySelector('.pkbox').textContent)",timeout=8000);ok('scans found by name, one-page permit questioned','In your folder: 1-N1-AIU-Permiso' in bx() and 'In your folder: 2-N1-AIU-Receipt' in bx());a.click('#pkd-ls')
        a.evaluate("document.querySelector('.pkbox').scrollIntoView()");a.screenshot(path=f'/tmp/pa1_{w}.png')
        for k in('orig','perm','rec'):a.check(f'.pkbox [data-s="{k}"]')
        a.fill('#aiu-fo','2026999999');a.press('#aiu-fo','Tab');a.fill('.pkbox [data-date]',dm(170));a.press('.pkbox [data-date]','Tab');a.click('h1');a.wait_for_function("/current, valid through/.test(document.querySelector('.pkbox').textContent)",timeout=4000)
        ok('current','AIU: current, valid through '+dm(170) in bx() and 'AIU current ✓' in a.inner_text('#p-bind .step-sub'));a.evaluate("document.querySelector('.pkbox').scrollIntoView()");a.screenshot(path=f'/tmp/pa2_{w}.png')
        a.click('#newtrip');a.fill('#dep',dm(60));a.press('#dep','Tab');a.fill('#ret',dm(66));a.press('#ret','Tab');a.click('h1');a.wait_for_timeout(300)
        ok('later trip inside it: current, folio kept, nothing to apply for','AIU: current' in bx() and a.input_value('#aiu-fo')=='2026999999' and a.locator('#i-aiu').count()==0)
        a.fill('#ret',dm(190));a.press('#ret','Tab');a.click('h1');a.wait_for_function("/before this trip ends/.test(document.querySelector('.pkbox').textContent)",timeout=4000);ok('a trip that outlasts it goes back to applying','applying for a new one' in bx() and a.locator('#i-aiu').count()==1)
        a.click('#pkb-got');ok('a newer one starts clean',a.locator('.pkbox input:checked').count()==0 and a.input_value('#aiu-fo')=='' and a.input_value('.pkbox [data-date]')=='')
        a.click('.pkt .more');a.fill('.pkbox textarea','my note');a.press('.pkbox textarea','Tab');a.click('h1');a.wait_for_timeout(200);a.click('.pkt .more');ok('note',"my note" in bx())
        with a.expect_download() as dl:a.click('#pdf')
        dl.value.save_as('/tmp/pb.pdf');ok('paper binder PDF lists the originals','Originals, not copies' in subprocess.run(['pdftotext','-layout','/tmp/pb.pdf','-'],capture_output=True,text=True).stdout)
        a.goto(H);ok('without ?test the old line is back',a.locator('#i-b-aiu').count()==1 and 'AIU Paperwork' in a.evaluate("document.getElementById('i-b-aiu').textContent"))
    z=page();z.evaluate("localStorage.setItem('cfo.doc',JSON.stringify({'s.dep':{v:'2027-02-11',t:1},first:{v:1,t:1}}))");z.reload();z.click('#p-bind .step-head');ok('badge line once, and none without ?test',z.inner_text('.lgd').count('Goes in the PDF')==1 and 'Canada' not in z.inner_text('.lgd'));z.click('#fedit');z.fill('#folder','https://drive.example.com/x');z.press('#folder','Enter');z.click('h1');z.wait_for_selector('.pkfl a');ok('link added in the box',z.inner_text('#fedit')=='Change link' and z.locator('#folder').count()==0);z.goto(H);z.wait_for_selector('.lgd');ok('public: table without AFAC, link box as before',z.locator('.tag.af,.pkfo').count()==0 and z.locator('.lgd tr').count()==3 and z.locator('text=Open my cloud folder').count()==1)
    # Chrome hasn't allowed reading yet: the last count still shows, and nothing is asked
    c=b.new_context(viewport={'width':1280,'height':900}).new_page();c.route(re.compile('^https://'),lambda r:r.abort());c.on('pageerror',lambda e:errs.append(str(e)));c.add_init_script(MK+";if(localStorage.getItem('deny'))FileSystemHandle.prototype.queryPermission=async()=>'prompt';FileSystemHandle.prototype.requestPermission=async()=>{window.__asked=1;return'granted'}");c.goto(H+'?test');c.click('#p-bind .step-head')
    c.evaluate(put,[['3-N1-registration.pdf',B64('N12345-registration.pdf')],['6-pilot-license.pdf',B64('McClelland-license.pdf')],['AIU-Application_N1_01-Jan-2027.pdf',B64('i.pdf')]]);c.click('#pkd-sel');c.wait_for_selector('.pkls li');c.evaluate("localStorage.setItem('deny','1')");c.reload();c.wait_for_selector('#pkd-ls');c.wait_for_timeout(400)
    ok('count shows before Chrome allows reading, without asking','2 files in folder' in c.inner_text('.pkd') and c.locator('.pkls').count()==0 and not c.evaluate("window.__asked"));c.locator('.pkfo').scroll_into_view_if_needed();c.screenshot(path='/tmp/pk11.png');c.click('#pkd-ls');c.wait_for_selector('.pkls li');ok('then opens after the OK',c.evaluate("window.__asked")==1 and '2 AIU documents, plus your built AIU PDF.' in c.inner_text('.pkls'))
    g=page();g.evaluate("document.querySelector('#i-aiu [data-form=pkg]').click()");W={'4a-N211WP-406ELT-registration-exp09Sep2027.pdf':'elt','3-N211WP-registration-exp-jul2028.pdf':'reg','4-N211WP-airworthiness.pdf':'aw','5-N211WP-insurance-mx-pg1-4-exp-04apr2027.pdf':'ins','5b-N211WP-incl-SAmerica-Notarized-Letter-on-Aircraft-Use-WAMware.pdf':'own','5c-N211WP-Insurance-Binder-exp-sep2027.pdf':'ins','6-McClelland-pilot-license-dlv.pdf':'lic','7-McClelland-BasicMed-Cert-Jul2025.pdf':'med','8-N211WP-LOPA - Location of Px Accommodation - W_B.pdf':'lopa'}
    g.set_input_files('#pkg-in',[{'name':k,'mimeType':'application/pdf','buffer':(T/'scan0042.pdf').read_bytes()} for k in W]);g.wait_for_function("document.querySelectorAll('.pkf select').length===9",timeout=30000)
    s=g.evaluate("Object.fromEntries([...document.querySelectorAll('.pkf')].map(f=>[f.querySelector('.pkn').firstChild.textContent,f.querySelector('select').value]))");ok('two insurance files pointed out',g.locator('.pk2').count()==1 and '2 files for this one' in g.inner_text('.pk2'));g.screenshot(path='/tmp/pk10.png');ok('real-style names sorted '+str({k:s[k] for k in W if s[k]!=W[k]}),s==W)
    for w,h in((402,874),(1280,900)):
        p=page(w=w,h=h);reqs=[];p.on('request',lambda r:reqs.append((r.method,r.url)))
        p.evaluate("localStorage.setItem('cfo.doc',JSON.stringify({'s.dep':{v:'2027-02-08',t:1},'s.ret':{v:'2027-02-15',t:1},'e.b-reg.x':{v:'2027-02-10',t:1},first:{v:1,t:1}}))");p.reload()
        ok(f'banner {w}',p.locator('#testb').is_visible());p.evaluate("document.querySelector('#i-aiu [data-form=pkg]').click()")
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
        p.evaluate("document.querySelector('#i-aiu [data-form=pkg]').click()");p.set_input_files('#pkg-in',F('McClelland-license.pdf'));p.wait_for_timeout(300);ok('same file twice is skipped','Already added' in p.inner_text('#pkg-m') and p.locator('#pkg-r').is_hidden())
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
        z=page(w=w,h=h);z.evaluate("document.querySelector('#i-aiu [data-form=pkg]').click()");z.set_input_files('#pkg-in',F('N1-insurance.pdf','big medical.jpg','McClelland-license.pdf'));z.wait_for_function("document.querySelectorAll('.pkf select').length===3",timeout=60000)
        t0=time.time();z.click('#pkg-go');z.wait_for_selector('#pkg-big',timeout=120000);z.locator('#pkg-r').scroll_into_view_if_needed();z.screenshot(path=f'/tmp/pk3_{w}.png')
        sz=z.inner_text('#pkg-r p').split(chr(10))[-1]
        with z.expect_download() as dl:z.click('#pkg-save')
        o=T/f'sm{w}.pdf';dl.value.save_as(o);r=PdfReader(o);a=o.stat().st_size;print('   shrunk to',round(a/1e6,1),'MB in',round(time.time()-t0),'s:',sz)
        ok('under 10 MB, 9 pages',a<10e6 and len(r.pages)==9);tx=[subprocess.run(['pdftotext','-f',str(i+1),'-l',str(i+1),o,'-'],capture_output=True,text=True).stdout for i in range(9)]
        ok('text pages untouched, order kept','PLAIN TEXT' in tx[2] and 'front' in tx[6] and 'back' in tx[7]);subprocess.run(['pdftoppm','-r','30','-png',o,str(T/f's{w}')],check=True)
        pg=[Image.open(T/f's{w}-{i}.png').convert('RGB') for i in(1,2,4,6)];ok('scans the right way up, full page',all(p.getpixel((p.width//2,8))[1]>180 and p.getpixel((p.width//2,8))[0]<90 for p in pg))
        z.evaluate("document.querySelector('#i-aiu [data-form=pkg]').click()");z.click('#pkg-go');z.wait_for_selector('#pkg-big',timeout=120000);z.click('#pkg-big');ok('full size on request, with the warning',z.locator('#pkg-sm').is_visible() and z.locator('#pkg-big').count()==0 and 'too large to email' in z.inner_text('#pkg-r'));z.click('#pkg-sm');z.wait_for_selector('#pkg-big',timeout=60000);ok('and smaller again',True)
    ok('no page errors '+str(errs),not errs);b.close()
finally:srv.kill()
print('failures:',n)
