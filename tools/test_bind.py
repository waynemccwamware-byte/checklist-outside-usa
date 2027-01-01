# python3 tools/test_bind.py : the folder fills the Binder. Run tools/test_pkg.py first: it makes the sample files
import base64,datetime,re,subprocess,time
from pathlib import Path
from playwright.sync_api import sync_playwright
from reportlab.pdfgen import canvas
T=Path('/tmp/pkgt');T.mkdir(exist_ok=True);R=Path(__file__).resolve().parent.parent;H='http://localhost:8899/';n=0
def ok(name,v):
    global n;print(('PASS ' if v else 'FAIL ')+name);n+=not v
def pdf(t):
    c=canvas.Canvas(str(T/'t.pdf'),pagesize=(612,792));[c.drawString(72,700-20*i,l) for i,l in enumerate(t.split('\n'))];c.save();return base64.b64encode((T/'t.pdf').read_bytes()).decode()
MK="""window.__n='Flying Docs';window.showDirectoryPicker=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle(window.__n,{create:true});
if(localStorage.getItem('deny'))FileSystemHandle.prototype.queryPermission=async()=>'prompt';FileSystemHandle.prototype.requestPermission=async()=>{window.__asked=(window.__asked||0)+1;return localStorage.getItem('deny')==='no'?'denied':'granted'}"""
PUT="async a=>{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle(window.__n,{create:true});for(const[n,b]of a){const w=await(await d.getFileHandle(n,{create:true})).createWritable();await w.write(Uint8Array.from(atob(b),c=>c.charCodeAt(0)));await w.close()}}"
RM="async n=>{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle(window.__n);await d.removeEntry(n)}"
LS="(async()=>{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle(window.__n),o=[];for await(const k of d.keys())o.push(k);return o.sort()})()"
DROP="([sel,fs])=>{const t=new DataTransfer();fs.forEach(([n,b])=>t.items.add(new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],n)));const e=document.querySelector(sel);for(const k of['dragover','drop'])e.dispatchEvent(new DragEvent(k,{bubbles:true,cancelable:true,dataTransfer:t}))}"
dd=lambda k:(datetime.date.today()+datetime.timedelta(k)).isoformat();fn=lambda k:(datetime.date.today()+datetime.timedelta(k)).strftime('%d%b%Y').lower();dm=lambda k:(datetime.date.today()+datetime.timedelta(k)).strftime('%d-%b-%Y')
srv=subprocess.Popen(['node',str(R/'tools/dev-server.mjs'),'8899']);time.sleep(1)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch();errs=[]
    for w,h in((402,874),(1280,900)):
        p=b.new_context(viewport={'width':w,'height':h}).new_page();p.route(re.compile('^https://'),lambda r:r.abort());p.on('pageerror',lambda e:errs.append(str(e)));p.add_init_script(MK)
        reqs=[];p.on('request',lambda r:reqs.append((r.method,r.url)));p.goto(H)
        p.evaluate("d=>{localStorage.setItem('cfo.doc',JSON.stringify(d))}",{'s.dep':{'v':dd(40),'t':1},'s.ret':{'v':dd(47),'t':1},'first':{'v':1,'t':1}});p.reload()
        ok(f'header says what a check means {w}','A check means the document is current, and in your folder.' in p.inner_text('#p-bind .lead2') and 'everything flows from there: your AIU application, your Enhanced AFAC Flight Plans and your paper copies.' in p.inner_text('#p-bind .lead >> nth=0'));ok('e-Binder everywhere',not [t for t in re.findall(r'(?i)(.{0,12})(?<!e-)\bbinder\b',p.evaluate("(()=>{const c=document.body.cloneNode(true);c.querySelectorAll('script,style').forEach(e=>e.remove());return c.textContent})()")) if not re.search('(?i)insurance $|paper $',t)] and 'Insurance Binder' in p.evaluate("document.getElementById('i-b-ins').textContent") and 'only in cloud' in p.evaluate("document.querySelector('.lgd').textContent") and 'stored in cloud folder' not in p.evaluate("document.getElementById('p-bind').textContent").lower() and 'no paper copy' not in p.evaluate("document.getElementById('p-bind').textContent").lower());p.click('#p-bind .step-head')
        bx=lambda:p.inner_text('.pkfo');chk=lambda i,s='':p.locator(f'#i-{i} input[data-c]'+(f'[data-s="{s}"]' if s else ':not([data-s])')).first.is_checked()
        ok('Your documents comes first, AIU box not in the Binder',bx().startswith('Your documents') and p.locator('#p-bind .pkbox').count()==0 and p.locator('#p-two .pkbox').count()==1 and p.locator('#i-b-aiu').count()==1)
        p.screenshot(path=f'/tmp/bn0_{w}.png');p.click('#pkd-sel');p.wait_for_selector('#bn-drop');ok('can start empty','0 of 19' in bx())
        ok('nothing checked yet','e-Binder 0 of' in p.inner_text('#cnt'))
        p.evaluate(DROP,['#bn-drop',[['McClelland-pilot-license.pdf',pdf('LIC')],['notes.txt','eA==']]]);p.wait_for_function("/1 of 19/.test(document.querySelector('.pkfo').textContent)",timeout=6000)
        ok('dropped file copied and checked off',p.evaluate(LS)==['McClelland-pilot-license.pdf'] and chk('b-lic') and 'McClelland-pilot-license.pdf' in p.inner_text('#i-b-lic'))
        new=[['3-N1-registration-exp-'+fn(500)+'.pdf',pdf('REG')],['5-N1-insurance-mx-exp-'+fn(90)+'.pdf',pdf('INS')],['5c-N1-Insurance-Binder-exp-sep2029.pdf',pdf('INS2')],['4-N1-airworthiness.pdf',pdf('AW')],['7-BasicMed-Cert-Jul2025.pdf',pdf('MED')],['N1-LOPA.pdf',pdf('LOPA')],['CBP-decal-exp-'+fn(-20)+'.pdf',pdf('CBP')],['N1 POH.pdf',pdf('POH')],['N1-engine-logbook.pdf',pdf('LOG')],
          ['4a-N1-406ELT-registration.pdf',pdf('NOAA 406 MHz beacon\nIssued 01/15/2026\nExpiration Date: '+(datetime.date.today()+datetime.timedelta(200)).strftime('%m/%d/%Y'))],['scan0042.pdf',pdf('?')],['AIU-Application_N1_01-Jan-2027.pdf',pdf('OLD')],['1-N1-AIU-Permiso-exp-'+fn(-70)+'.pdf',pdf('P')]]
        p.evaluate(PUT,new);p.click('#pkd-up');p.wait_for_function("/found and checked off/.test(document.getElementById('toast').textContent)",timeout=6000);p.wait_for_timeout(200)
        ok('Update finds the rest',all(chk(i) for i in('b-reg','b-aw','b-med','b-lopa','b-afm')) and chk('b-ins','en') and not chk('b-ins','es') and chk('b-mx','full') and not chk('b-mx','ann'));ok('an expired document gets no check',not chk('b-cbp'))
        p.wait_for_function("/Read from the document/.test(document.querySelector('.pkfo').textContent)",timeout=9000);t=bx();ok('dates: from names, from text, none from an issue date',dm(500) in t and dm(90) in t and 'earliest of 2 files' in t and dm(200) in t and 'Medical' not in t.split('Expiration dates found')[1].split('Link for')[0] and '15-Jan-2026' not in t);ok('counts',re.search(r'10 of 19',t) is not None and '12 files in folder' not in t and '13 files in folder' in t)
        ok('asked, not assumed',not p.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('cfo.doc')))").count('e.b-reg.x'))
        p.locator('.pkft').scroll_into_view_if_needed();p.evaluate("document.getElementById('toast').hidden=true;document.querySelector('.pkft').scrollIntoView();scrollBy(0,-60)");p.screenshot(path=f'/tmp/bn1_{w}.png',full_page=False)
        p.click('#bn-all');p.wait_for_timeout(100);ok('dates used',"Expires "+dm(500) in p.inner_text('#i-b-reg') and 'Expires '+dm(200) in p.inner_text('#i-b-elt') and 'Expired' in p.inner_text('#i-b-cbp') and not chk('b-cbp') and 'Expiration dates' not in bx());p.click('#undo');ok('undo','Expiration dates' in bx());p.click('#bn-all')
        p.evaluate("document.getElementById('toast').hidden=true;document.querySelector('.items').scrollIntoView();scrollBy(0,-60)");p.screenshot(path=f'/tmp/bn2_{w}.png')
        # unrecognized: placed by hand, once
        p.locator('.bnq select[data-bnm="scan0042.pdf"]').select_option('b-llc|x');p.wait_for_function("/scan0042/.test(document.getElementById('i-b-llc').textContent)",timeout=5000);ok('placed by hand',chk('b-llc') and 'not recognized' not in bx())
        # unchecked by the pilot stays unchecked; a changed file checks it again
        p.locator('#i-b-aw input').first.uncheck();p.click('#pkd-up');p.wait_for_timeout(500);ok('unchecked stays unchecked',not chk('b-aw'));p.click('#p-bind .step-head');p.evaluate(PUT,[['4-N1-airworthiness.pdf',pdf('AW again, longer')]]);p.click('#p-bind .step-head');p.wait_for_function("document.querySelector('#i-b-aw input').checked",timeout=5000);ok('opening the Binder looks again',True)
        p.evaluate(RM,'N1-LOPA.pdf');p.click('#pkd-up');p.wait_for_function("/any more/.test(document.getElementById('i-b-lopa').textContent)",timeout=5000);ok('a missing file is pointed out, not unchecked',chk('b-lopa'))
        # same name again
        p.evaluate(DROP,['#i-b-aw',[['4-N1-airworthiness.pdf',pdf('A new one entirely')]]]);p.wait_for_selector('#bn-rep');ok('asks before replacing','Already in your folder' in bx());p.click('#bn-both');p.wait_for_function("/airworthiness-2/.test(document.getElementById('i-b-aw').textContent)",timeout=5000);ok('keep both','4-N1-airworthiness-2.pdf' in p.evaluate(LS))
        p.evaluate(DROP,['#p-trip',[['x-passport.pdf',pdf('x')]]]);p.wait_for_timeout(200);ok('a drop elsewhere does nothing','x-passport.pdf' not in p.evaluate(LS) and p.url==H)
        # list, chosen document
        if not p.locator('.pkls').count():p.click('#pkd-ls')
        p.wait_for_selector('.pkls li');ok('list says what each file is','Registration' in p.inner_text('.pkls') and 'Your built PDF' in p.inner_text('.pkls'));p.evaluate("document.querySelector('.pkls').scrollIntoView();scrollBy(0,-60)");p.screenshot(path=f'/tmp/bn3_{w}.png');p.click('#pkd-ls')
        ok('no sideways scroll',p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        # clear and search again
        p.locator('#i-b-pexp input').first.check();p.locator('#i-b-noise input').first.check();p.locator('#i-b-aw input').first.uncheck();bf=p.inner_text('#cnt');p.click('#bnc-ask');ok('asks first','shared by all your trips' in p.inner_text('#p-bind') and p.inner_text('#cnt')==bf);p.evaluate("document.querySelector('#bnc-go').scrollIntoView({block:'center'});document.getElementById('toast').hidden=true");p.screenshot(path=f'/tmp/bn7_{w}.png');p.click('#bnc-x');ok('cancel',p.inner_text('#cnt')==bf and p.locator('#bnc-go').count()==0)
        ex=p.evaluate("JSON.parse(localStorage.getItem('cfo.doc'))['e.b-reg.x'].v");p.click('#bnc-ask');p.click('#bnc-go');p.wait_for_function("/found in your folder and checked off/.test(document.getElementById('toast').textContent)",timeout=6000)
        ok('cleared, then the folder checked off afresh',not chk('b-pexp') and not chk('b-noise') and not chk('b-lopa') and chk('b-aw') and chk('b-reg') and chk('b-llc') and not chk('b-cbp') and 'Passport' not in p.inner_text('#toast') and p.evaluate("JSON.parse(localStorage.getItem('cfo.doc'))['e.b-reg.x'].v")==ex)
        p.click('#undo');ok('undo brings every check back',p.inner_text('#cnt')==bf and chk('b-noise') and chk('b-lopa') and not chk('b-aw'));p.click('#pkd-up');p.wait_for_timeout(400);ok('and the next look leaves them be',not chk('b-aw') and p.inner_text('#cnt')==bf)
        # cleared on another device: this computer checks its files off again at the next look
        p.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('cfo.doc')),t=Date.now()+5;for(const k in d)if(/^c\\.b-/.test(k))d[k]={v:0,t};d['s.bn.clr']={v:t,t};localStorage.setItem('cfo.doc',JSON.stringify(d))})()");p.reload();p.wait_for_function("document.querySelector('#i-b-aw input')?.checked",timeout=6000);ok('cleared elsewhere: looked at afresh here',chk('b-reg') and not chk('b-noise'))
        # the AIU step knows what the folder has
        p.click('#p-two .step-head');t=p.inner_text('.pkbox');ok('AIU step: what is missing','Not in your folder yet: LOPA.' in t and 'current AIU' in t);p.evaluate("document.querySelector('.pkbox').scrollIntoView();scrollBy(0,-90)");p.screenshot(path=f'/tmp/bn4_{w}.png')
        # Chrome's OK is gone after a reload: the last look still shows; opening the Binder asks
        p.evaluate("localStorage.setItem('deny','1')");p.reload();p.wait_for_selector('#pkd-ls',state='attached');p.wait_for_timeout(300);ok('says the browser will ask before files are copied','may edit files in the folder' in p.evaluate("document.getElementById('bn-drop').textContent"));ok('last look kept, nothing asked','e-Binder documents found' in p.evaluate("document.querySelector('.pkfo').textContent") and not p.evaluate("window.__asked||0"))
        if p.locator('#p-bind.fold').count()==0:p.click('#p-bind .step-head')
        p.click('#p-bind .step-head');p.wait_for_function("window.__asked===1");ok('opening the Binder asks once',True);p.evaluate("localStorage.setItem('deny','no')");p.reload();p.wait_for_selector('#pkd-ls',state='attached');p.wait_for_timeout(200)
        if p.locator('#p-bind.fold').count()==0:p.click('#p-bind .step-head')
        p.click('#p-bind .step-head');p.wait_for_timeout(200);p.click('#p-bind .step-head');p.click('#p-bind .step-head');p.wait_for_timeout(200);ok('refused: not asked again',p.evaluate("window.__asked")==1)
        ok('nothing sent out',not[q for q in reqs if q[0]!='GET' and 'tally' not in q[1] and 'sync' not in q[1]]);ok('file names are not in the synced part',not re.search(r'\.pdf',p.evaluate("localStorage.getItem('cfo.doc')")))
    i=b.new_context(viewport={'width':402,'height':874}).new_page();i.add_init_script("delete window.showDirectoryPicker");i.route(re.compile('^https://'),lambda r:r.abort());i.on('pageerror',lambda e:errs.append(str(e)));i.goto(H);i.click('#p-bind .step-head');ok('phone: link box and why','check each one off below' in i.inner_text('.pkfo') and 'In Chrome or Edge on a computer' in i.inner_text('.pkfo') and i.locator('#folder').is_visible());i.screenshot(path='/tmp/bn5.png');ok('phone: nothing to clear yet',i.locator('#bnc-ask').count()==0);i.locator('#i-b-lic input').first.check();ok('phone: plain clear',i.inner_text('#bnc-ask')=='Clear all checks');i.click('#bnc-ask');i.click('#bnc-go');i.wait_for_timeout(200);ok('phone: cleared',not i.locator('#i-b-lic input').first.is_checked() and 'Checks cleared.' in i.inner_text('#toast'))
    w=b.new_context().new_page();w.route(re.compile('^https://'),lambda r:r.abort());w.goto(H);w.click('#p-bind .step-head');ok('new user: no note about older checks',w.locator('#bn-ok').count()==0);w.evaluate("localStorage.removeItem('cfo.wn');localStorage.setItem('cfo.doc',JSON.stringify({'c.b-lic.pic':{v:1,t:1},first:{v:1,t:1}}))");w.reload()
    if w.locator('#p-bind.fold').count():w.click('#p-bind .step-head')
    ok('earlier user: told once what a check means now','a check now means' in w.inner_text('#p-bind') and w.locator('#i-b-lic input').first.is_checked());w.screenshot(path='/tmp/bn6.png');w.click('#bn-ok');w.reload();w.wait_for_timeout(200);ok('and not again',w.locator('#bn-ok').count()==0)
    # recognizing names
    W={'N1-Mode-S-radio.pdf':'','Restricted Radiotelephone permit.pdf':'b-rop','N1 radio station license.pdf':'b-rsl','Flight Review 2026.pdf':'b-fr','Operating Limitations.pdf':'b-lim','Full insurance policy.pdf':'b-pol','noise-certificate.pdf':'b-noise','BasicMed recognized in Mexico.pdf':'b-bmed','drivers license.jpg':'','Passport.jpg':'b-pass','2026 annual.pdf':'b-mx','my logbook summary.pdf':'b-log','4a-N211WP-406ELT-registration-exp09Sep2027.pdf':'b-elt','5b-N211WP-incl-SAmerica-Notarized-Letter-on-Aircraft-Use-WAMware.pdf':'b-llc','8-N211WP-LOPA - Location of Px Accommodation - W_B.pdf':'b-lopa','2-N211WP-AIU-Receipt.pdf':'b-aiu','dog rabies cert.pdf':'b-dog','taxes.pdf':''}
    src=(R/'site/index.html').read_text().replace("{document.addEventListener('click',async e=>","window.__g=bnGuess;window.__d=bnNameDate;window.__x=bnTextDate;{document.addEventListener('click',async e=>",1)
    g=b.new_page();g.route(re.compile('^https://'),lambda r:r.abort());g.route(H,lambda r:r.fulfill(body=src,content_type='text/html'));g.goto(H)
    o={k:(g.evaluate('n=>__g(n)',k) or [''])[0] for k in W};ok('names '+str({k:o[k] for k in W if o[k]!=W[k]}),o==W)
    D={'4a-N211WP-406ELT-registration-exp09Sep2027.pdf':'2027-09-09','3-N211WP-registration-exp-jul2028.pdf':'2028-07','5-N211WP-insurance-mx-pg1-4-exp-04apr2027.pdf':'2027-04-04','7-McClelland-BasicMed-Cert-Jul2025.pdf':'','1-N211WP-AIU-Permiso-exp-20oct26.pdf':'2026-10-20','x expires 2028-07-31.pdf':'2028-07-31','x exp 07-31-2028.pdf':'2028-07-31','express.pdf':''}
    o={k:g.evaluate('n=>__d(n)',k) for k in D};ok('dates in names '+str({k:o[k] for k in D if o[k]!=D[k]}),o==D)
    X=[('Certificate issue 01/02/2021 Expiration Date: July 31, 2028',1,'2028-07-31'),('Policy Period: From 09/10/2026 to 09/10/2027 12:01 AM',0,''),('Policy Period From: September 10, 2026 To: September 10, 2027',0,'2027-09-10'),('expires 31 July 2028 ... expires 31 July 2029',1,''),('Expires 04/05/2027',0,''),('Expires 04/15/2027',0,'2027-04-15'),('no dates',1,'')]
    o=[g.evaluate('a=>__x(...a)',[a,bool(u)]) for a,u,_ in X];ok('dates in text '+str(o),o==[x[2] for x in X])
    ok('no page errors '+str(errs),not errs);b.close()
finally:srv.kill()
print('failures:',n)
