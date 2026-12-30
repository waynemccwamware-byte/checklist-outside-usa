# python3 tools/test.py : app behaviour + the §8d sign-in test, against the real function (tools/dev-server.mjs)
import json,re,subprocess,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent.parent;H='http://localhost:8899/';srv=subprocess.Popen(['node',str(R/'tools/dev-server.mjs'),'8899']);time.sleep(1)
t=lambda q='':json.loads(urllib.request.urlopen(H+'_t?'+q).read())
n=0
def ok(name,v):
    global n;print(('PASS ' if v else 'FAIL ')+name);n+=not v
signed=lambda p:p.evaluate("!!(JSON.parse(localStorage.getItem('cfo.sync')||'{}').session)")
def wait(f,s=12):
    e=time.time()+s
    while time.time()<e:
        try:
            if f():return True
        except Exception:pass   # page is reloading
        time.sleep(.2)
    return False
link=lambda:re.search(r'http\S+#s=\S+',t()[-1]['text'])[0]
box=lambda p,i,s='':p.locator(f'[data-c="{i}"]'+(f'[data-s="{s}"]' if s else ':not([data-s])'))
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch();errs=[]
    def page(ctx=None,w=390,h=844):
        c=ctx or b.new_context(viewport={'width':w,'height':h});c.route(re.compile(r'^https://'),lambda r:r.abort())
        p=c.new_page();p.on('pageerror',lambda e:errs.append(str(e)));p.goto(H);p.click('[data-f="bind"]');return p
    f=b.new_page();f.goto(H);ok('binder starts folded, trip in view',not f.locator('#i-b-lic').is_visible() and f.locator('#dep').is_visible() and 'Open to get started' in f.inner_text('#p-bind'));f.click('#p-bind .step-head');ok('bar opens the binder',f.locator('#i-b-lic').is_visible() and f.locator('.cta').count()==0)
    a=page()
    ok('Mexico on, Canada hidden',a.locator('#i-aiu').count()==1 and a.locator('#i-ca-call').count()==0)
    a.fill('#dep','9 jan 2027');a.press('#dep','Tab');a.fill('#ret','16-Jan-2027');a.press('#ret','Tab')
    ok('dates',wait(lambda:a.input_value('#dep')=='09-Jan-2027' and 'by 07-Jan-2027' in a.inner_text('#p-two .step-sub') and '15-Jan-2027' in a.inner_text('#p-ret .step-sub')))
    pills=lambda p:p.evaluate("[...document.querySelectorAll('.pill[aria-pressed=true]')].map(e=>e.dataset.t).join()")
    ok('default pills',pills(a)=='mx,llc');a.click('[data-t="llc"]');a.reload();ok('own pill choice kept',pills(a)=='mx');a.click('[data-t="llc"]')
    a.click('[data-t="ca"]');ok('Canada on',a.locator('#i-ca-call').count()==1)
    a.click('[data-t="cop"]');ok('copilot subs',box(a,'b-lic','sic').count()==1)
    box(a,'b-lic','pic').check();ok('half done',not box(a,'b-lic').is_checked() and box(a,'b-lic').evaluate('e=>e.indeterminate'))
    a.click('[data-t="cop"]');ok('no copilot = done',box(a,'b-lic').is_checked())
    box(a,'vigente','x').check()
    box(a,'gps').check();a.click('[data-o="gps"]');a.fill('[data-n="gps"]','cycle 2701 <b>');a.click('[data-o="gps"]');ok('note escaped',a.inner_text('#i-gps .nt')=='cycle 2701 <b>')
    a.fill('.addf[data-p="bring"] input','Dramamine');a.press('.addf[data-p="bring"] input','Enter');ok('own item','Dramamine' in a.inner_text('#p-bring'))
    a.click('[data-o="o-cook"]');a.click('[data-h="o-cook"]');ok('hide',a.locator('#i-o-cook').count()==0)
    a.reload();ok('kept after reload',box(a,'gps').is_checked() and 'Dramamine' in a.inner_text('#p-bring') and a.locator('#i-o-cook').count()==0)
    a.click('[data-o="b-reg"]');a.fill('[data-date="e.b-reg.x"]','12 jan 2027');a.press('[data-date="e.b-reg.x"]','Tab');a.click('#p-bind .hint >> nth=0')
    ok('expires before return',wait(lambda:'Expires 12-Jan-2027, before you return' in a.inner_text('#i-b-reg') and '1 expiring' in a.inner_text('#cnt')))
    a.fill('#folder','javascript:alert(1)');a.press('#folder','Enter');ok('bad folder link refused','https://' in a.inner_text('#ferr') and a.locator('.folder a').count()==0)
    a.fill('#folder','https://drive.google.com/drive/folders/abc');a.click('#i-roam input');ok('folder link, and the tap that ended typing counts',wait(lambda:a.get_attribute('.folder a','href')=='https://drive.google.com/drive/folders/abc') and box(a,'roam').is_checked())
    # sign-in: ask, reload while away, two failed checks, link in another browser
    a.fill('#em','w@x.com');a.click('#send');a.wait_for_selector('#otpr:not([hidden])');a.reload();a.wait_for_timeout(300)
    ok('waiting survives reload','Waiting for you' in a.inner_text('#smsg'));t('fail=2')
    c=page();c.goto(link());c.reload() if not c.url.startswith(H) else None
    ok('link browser signed in',wait(lambda:signed(c)));ok('asking page signed in',wait(lambda:signed(a)))
    c.wait_for_timeout(500);c.click('#snow');ok('second device has the list',wait(lambda:c.locator('#i-gps input').first.is_checked() and 'Dramamine' in c.inner_text('#p-bring') and 'Expires 12-Jan-2027' in c.inner_text('#i-b-reg') and c.locator('.folder a').count()==1))
    box(c,'cards').check();box(a,'maps').check();c.wait_for_timeout(1500);a.click('#snow');c.click('#snow');c.wait_for_timeout(800);a.click('#snow')
    ok('different edits both kept',wait(lambda:all(box(p,i).is_checked() for p in(a,c) for i in('cards','maps'))))
    # same browser, second tab
    t('nolimit');m=b.new_context();m1=page(m);m1.fill('#em','w@x.com');m1.click('#send');m1.wait_for_selector('#otpr:not([hidden])');m2=page(m);m2.goto('about:blank');m2.goto(link())
    ok('second tab',wait(lambda:signed(m2)) and wait(lambda:signed(m1)))
    # code, wrong code, replaced request, expired request
    t('nolimit');d=page();d.fill('#em','v@x.com');d.click('#send');d.wait_for_selector('#otpr:not([hidden])');code=re.search(r'code (\d{6})',t()[-1]['subject'])[1]
    d.fill('#otp','000000' if code!='000000' else '111111');d.press('#otp','Enter');ok('wrong code',wait(lambda:'isn’t right' in d.inner_text('#smsg')))
    d.fill('#otp',code);d.press('#otp','Enter');ok('right code',wait(lambda:signed(d)));ok('accounts separate','Dramamine' not in d.inner_text('#p-bring'))
    t('nolimit');e=page();e.fill('#em','v@x.com');e.click('#send');e.wait_for_selector('#otpr:not([hidden])');t('dropreq');ok('410 stops',wait(lambda:e.evaluate("localStorage.getItem('cfo.signin.pending')")is None))
    e.evaluate("localStorage.setItem('cfo.signin.pending',JSON.stringify({rid:'x'.repeat(32),email:'w@x.com',exp:1}))");e.reload();ok('expired cleared',e.evaluate("localStorage.getItem('cfo.signin.pending')")is None)
    # list update: a raised rev asks for a recheck, a rewording doesn't
    html=(R/'site/index.html').read_text();h2=html.replace("{id:'gps',p:'prep',t:'Check","{id:'gps',rev:2,revDate:'2027-01-02',revNote:'Test change.',p:'prep',t:'Check").replace("{id:'cards',p:'prep',opt:1,t:'Notify","{id:'cards',p:'bring',opt:1,t:'Do notify").replace("{id:'plates',","{id:'newone',p:'prep',added:'2099-01-01',t:'Brand new'},{id:'plates',")
    a.context.route(H,lambda r:r.fulfill(body=h2,content_type='text/html'));a.reload()
    ok('changed item asks for recheck',not box(a,'gps').is_checked() and 'Changed 02-Jan-2027: Test change. Please recheck.' in a.inner_text('#i-gps'))
    ok('moved and reworded item stays checked',box(a,'cards').is_checked());ok('new item tagged','New' in a.inner_text('#i-newone'))
    a.click('#newtrip');ok('new trip clears checks, keeps binder and own items',not box(a,'cards').is_checked() and box(a,'b-lic').is_checked() and 'Dramamine' in a.inner_text('#p-bring') and a.input_value('#dep')=='')
    a.click('#undo');ok('undo new trip',box(a,'cards').is_checked() and a.input_value('#dep')=='09-Jan-2027')
    ok('no sideways scroll',a.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    q=page();q.click('[data-view="all"]');[q.click(f'[data-t="{k}"]') for k in('ca','cop','bmed','exp','water','dog')]
    bad=q.evaluate("[...document.querySelectorAll('.ds,.ti')].filter(e=>e.getBoundingClientRect().height>24&&!e.closest('#i-vigente')).map(e=>e.textContent)");ok('emergency strips checkbox','Emergency strips' in q.inner_text('#i-vigente'));ok('emergency strips link',q.locator('#i-vigente .go1').nth(1).get_attribute('href')=='https://emergency-airstrips-mexico.netlify.app/');ok('titles and descriptions fit one line on iPhone '+str(bad),not bad)
    q.click('[data-o="cbp"]');q.fill('#usaoe','sdm');q.press('#usaoe','Tab');q.click('h1')
    ok('US AOE sets the fact sheet link',wait(lambda:q.get_attribute('#i-cbp .gos a','href').endswith('?field_airport_code_value=KSDM') and q.inner_text('#i-cbp .gos')=='KSDM fact sheet'))
    ok('Canada changes the CBP line','2 to 23 hours' in q.inner_text('#i-cbp'));ok('gray chevron only without details',q.locator('#i-o-cook .bare').count()==1 and q.locator('#i-aiu .bare').count()==0)
    ok('cloud folder tag on four items, apart from rarely asked for',q.locator('.it .tag.ec').count()==4 and 'rarely' not in q.inner_text('#i-b-bmed'))
    ok('ELT has an expiration date',q.evaluate("document.querySelector('[data-o=\"b-elt\"]').click(),!!document.querySelector('[data-date=\"e.b-elt.x\"]')"))
    ok('flight review: one date per pilot',q.evaluate("document.querySelector('[data-o=\"b-fr\"]').click(),document.querySelectorAll('#i-b-fr [data-date]').length")==2)
    ok('no bold behind the chevrons',q.evaluate("document.querySelector('[data-o=\"aiu\"]').click(),[...document.querySelectorAll('.det b')].every(b=>+getComputedStyle(b).fontWeight<500)"))
    ok('BasicMed: next action due','next action' in q.inner_text('#i-b-med'))
    q.click('[data-o="b-med"]');ok('BasicMed date label','Next due (Pilot)' in q.inner_text('#i-b-med'));q.click('[data-t="bmed"]');ok('regular medical','3 copies' in q.inner_text('#i-b-med') and '61.23' in q.inner_text('#i-b-med'));q.click('[data-t="bmed"]')
    q.fill('.addf[data-p="bind"] input','MAPFRE policy');q.press('.addf[data-p="bind"] input','Enter');uid=q.evaluate("[...document.querySelectorAll('#p-bind [data-c]')].find(e=>e.dataset.c.startsWith('u.')).dataset.c")
    q.click(f'[data-o="{uid}"]');q.fill('#ret','30-Apr-2027');q.press('#ret','Tab');q.fill(f'[data-date="e.{uid}.x"]','21-Apr-2027');q.press(f'[data-date="e.{uid}.x"]','Enter');q.click('h1')
    ok('own binder item has a date and warns',wait(lambda:'Expires 21-Apr-2027, before you return' in q.inner_text('#p-bind')))
    ok('AOE has both links; AFAC package is the day before',q.locator('#i-aoe .gos a').count()==2 and q.locator('#p-eve #i-fpmx-out').count()==1)
    q.locator('#p-two').screenshot(path='/tmp/q1.png');q.locator('#p-bind').screenshot(path='/tmp/q2.png')
    ok('DVFR outbound last the day before, return kept',q.evaluate("[...document.querySelectorAll('#p-eve .it')].pop().id")=='i-dvfr-out' and q.locator('#p-ret #i-dvfr-ret').count()==1)
    ca=page();ok('no Canada warning on a Mexico trip',not ca.locator('#cwarn').is_visible() and ca.locator('#i-ca-med').count()==0)
    ca.click('[data-t="ca"]');ca.click('[data-t="bmed"]');ok('Canada + BasicMed warns',ca.locator('#cwarn').is_visible() and ca.locator('#p-prep #i-ca-med').count()==1 and 'next action' in ca.inner_text('#i-b-med'))
    ca.click('[data-t="mx"]');ok('Canada only: medical certificate, radio papers required, no Mexico lines','3 copies' in ca.inner_text('#i-b-med') and 'Required in Canada' in ca.inner_text('#i-b-rsl') and 'rarely' not in ca.inner_text('#i-b-rop') and ca.locator('#i-aiu,#i-adsb1090,#i-o-mxn').count()==0 and 'the paper copies. ' in ca.inner_text('#p-bind'))
    ok('schedule shows for Canada only, both ways',ca.locator('#p-eve #i-sched').count()==1 and ca.locator('#p-ret #i-sched-ret').count()==1)
    ca.click('[data-t="exp"]');ca.click('[data-t="dog"]');bad=ca.evaluate("[...document.querySelectorAll('.ds,.ti')].filter(e=>e.getBoundingClientRect().height>24).map(e=>e.textContent)");ok('Canada lines fit iPhone '+str(bad),not bad)
    ca.screenshot(path='/tmp/ca.png',full_page=True)
    ok('schedule before each flight',q.evaluate("document.querySelector('#p-eve .it').id")=='i-sched' and q.evaluate("document.querySelector('#p-ret .it').id")=='i-sched-ret' and 'return to the US' in q.inner_text('#p-ret h2'))
    ok('sign-in line amber while signed out',q.evaluate("getComputedStyle(document.getElementById('stop')).color===getComputedStyle(document.querySelector('.am')).color"))
    ok('no Departure day; sections number 1 to 7',q.evaluate("[...document.querySelectorAll('.step-num')].map(e=>e.textContent).join('')")=='1234567' and q.locator('#p-day').count()==0 and q.evaluate("[...document.querySelectorAll('#p-ret .it')].map(e=>e.id).join()").find('i-dvfr-ret,i-distant')>0 and q.locator('#p-eve #i-ca-arr').count()==1)
    q.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('cfo.doc'));d['u.zz1']={v:{t:'Old day item',p:'day'},t:1};localStorage.setItem('cfo.doc',JSON.stringify(d))})()");q.reload();ok('own item from Departure day kept','Old day item' in q.inner_text('#p-ret'))
    ok('disclaimers',a.locator('#disc li').count()==7)
    ok('sign-in line fits on iPhone',q.evaluate("document.querySelector('#stop').getBoundingClientRect().height<34"))
    s=page();s.click('[data-o="eapis-ret"]');s.screenshot(path='/tmp/phone.png');s.locator('#p-two').scroll_into_view_if_needed();s.evaluate("document.querySelector('#p-two').scrollIntoView()");s.screenshot(path='/tmp/phone2.png')
    s.locator('#p-ret').screenshot(path='/tmp/phone3.png')
    z=page(w=1280,h=900);z.fill('#dep','09-Jan-2027');z.press('#dep','Tab');z.fill('#ret','16-Jan-2027');z.press('#ret','Tab');z.click('[data-o="b-reg"]');z.fill('[data-date="e.b-reg.x"]','12-Jan-2027');z.press('[data-date="e.b-reg.x"]','Enter');z.click('h1');z.wait_for_timeout(200);z.screenshot(path='/tmp/wide.png');z.locator('#p-bind').screenshot(path='/tmp/wide2.png');box(z,'gps').check();box(z,'aiu','sent').check();z.click('[data-t="water"]')
    z.click('[data-o="dbs"]');z.fill('[data-n="dbs"]','G1000 expires 21-Jan-2027');z.press('[data-n="dbs"]','Tab')
    with z.expect_download() as dl:z.click('#pdf')
    dl.value.save_as('/tmp/print.pdf');ok('PDF name',dl.value.suggested_filename=='Checklist_Outside_USA_09-Jan-2027.pdf')
    ok('no page errors '+str(errs),not errs);b.close()
finally: srv.kill()
print('failures:',n)
