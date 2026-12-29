// The master checklist. Rules:
//  - id never changes and is never reused: users' check marks hang on it. Reword, reorder or move items freely.
//  - Requirement changed? raise rev, set revDate and revNote: anyone who had checked it is asked to recheck.
//    Typo or rewording only: leave rev alone.
//  - New item: set added (yyyy-mm-dd). It shows "New" to anyone who started before that date.
//  - ver = date the requirement was last checked against src. Leave it out if it hasn't been.
// Fields: p phase, t title, d details (HTML), go [label,url], when (trip setup keys, all must be on), subs [[id,label,when?]], opt, rare
const UPDATED='2026-12-29';
const L=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const AFAC='https://afac-airport-contacts.netlify.app/',FPDOC='https://docs.google.com/document/d/1kSFcgkQgupOKxaXpfuuMgzvEPCf_RJ19T1q_2541drI/edit?usp=sharing';
const EAPIS=`File through ${L('https://flashpass.net','FlashPass')}, ${L('https://bajabushpilots.com','Baja Bush Pilots')} or ${L('https://eapis.cbp.dhs.gov','CBP eAPIS')}. Keep an e-copy of every email submitted on your behalf.`;
const PC=[['pic','Pilot'],['sic','Copilot','cop']];
// Disclaimers: the page and the PDF both print these
const DISC=[
 '<b>Rules change, often without notice.</b> Government requirements, forms, fees, hours and phone numbers change, and offices apply them differently. This list may be out of date, incomplete or wrong for your trip.',
 '<b>Confirm before every trip</b> with the authorities themselves: AFAC, INM and customs in Mexico; CBSA in Canada; CBP and the FAA in the US. If they say something different from this list, follow them.',
 '<b>Unofficial.</b> Not run by, endorsed by or connected with any government agency, or any company or website linked here. Linked sites and documents belong to their owners and can change.',
 '<b>A planning aid from one pilot’s experience.</b> It is not legal, customs, insurance or veterinary advice, or flight instruction. The pilot in command is responsible for the flight and for meeting every requirement.',
 '<b>“Checked against … on” means that day only.</b> Items without a date haven’t been checked against an official source for this list.',
 '<b>Paper and offline copies are snapshots.</b> Open the app with a connection before each trip to get the latest list.',
 '<b>No warranty of any kind.</b> Use it at your own risk.'];
const TOGGLES=[['mx','Mexico'],['ca','Canada'],['dom','Flights within Mexico','mx'],['cop','Copilot'],['bmed','BasicMed'],['llc','Aircraft not in my own name'],['exp','Experimental'],['water','Crossing water'],['dog','Dog']];
const PHASES=[
 {id:'prep',t:'Weeks before'},
 {id:'two',t:'Two or more days before',off:['dep',-2]},
 {id:'eve',t:'Day before departure',off:['dep',-1]},
 {id:'day',t:'Departure day',off:['dep',0]},
 {id:'ret',t:'Before you return',off:['ret',-1]},
 {id:'bind',t:'Binder',two:1,hint:'A 3-ring binder with sheet protectors, and a pouch for passports and cash. Also keep each document in a cloud folder, named like <span class="mono">McClelland-medical</span> or <span class="mono">N211WP-airworthiness</span>.'},
 {id:'bring',t:'Bring onboard',two:1,hint:'Wayne’s personal list. Hide what you don’t need and add your own.'}];
const ITEMS=[
{id:'gps',p:'prep',t:'Panel GPS covers the countries you’ll visit',d:'Navigation, approach and airport data. For Garmin you’ll want the “Americas” subscription.'},
{id:'adsb1090',p:'prep',t:'ADS-B Out is 1090',when:['mx'],d:'Mexico needs 1090.'},
{id:'expauth',p:'prep',t:'Special Authorization for experimental aircraft',when:['mx','exp'],d:`Request it from ${L('mailto:experimentalaircraftpermits@gmail.com','experimentalaircraftpermits@gmail.com')}.`},
{id:'plates',p:'prep',opt:1,t:'Approach and departure plates for your destinations',d:'For example, Jeppesen.'},
{id:'maps',p:'prep',opt:1,t:'VFR maps for Mexico',when:['mx'],d:`Download user maps (similar to sectionals) from ${L('http://zeroslope.com/maps/','zeroslope.com/maps')}, or subscribe to LatinAm VFR in ForeFlight.`},
{id:'roam',p:'prep',opt:1,t:'Data roaming for your phone',d:'For example, AT&amp;T International Day Pass. Check your carrier for the current daily price.'},
{id:'cards',p:'prep',opt:1,t:'Tell your credit card companies you’ll be abroad'},

{id:'dbs',p:'two',t:'Databases current, including international',subs:[['panel','Panel (e.g. G1000)'],['ff','ForeFlight']]},
{id:'vigente',p:'two',t:'Destination airfield’s license is current (“vigente”)',when:['mx'],go:['robrc.net','https://airports.robrc.net/'],d:'Worth checking if you haven’t landed there recently.'},
{id:'aoe',p:'two',t:'Airport of Entry: fuel and hours confirmed',when:['mx'],subs:[['fuel','Fuel'],['hrs','Hours']],go:['AOE details','https://docs.google.com/spreadsheets/d/1Z25nsn4FikfLUuPF8mj9Rrt553BsqPG0hHV7b6x9xCs/edit'],d:`Avgas is <i>Gasavión</i>. See also the Baja Bush Pilots subforum for that airport, and the ${L('https://docs.google.com/presentation/d/1A69W_4S9O5hUZxHBk9QuclIeDa0zbJEw1sFJgOFRUNM/edit?slide=id.g3ec26cbb446_0_109#slide=id.g3ec26cbb446_0_109','layout of a typical AOE')}.`},
{id:'aiu',p:'two',t:'Entry Permit (AIU) application emailed to the Airport of Entry',when:['mx'],go:['Email AFAC',AFAC],subs:[['sent','Emailed'],['conf','Receipt confirmed']],d:`<b>No later than 2 days before you arrive in Mexico.</b> Include your contact and flight details. Confirm receipt with the AOE by phone or WhatsApp. <b>Don’t depart the US until they confirm your AIU application is good.</b> The binder section lists what goes in the PDF. If you have a current AIU, bring the AIU and its payment receipt instead.`},
{id:'fpmx-out',p:'two',t:'Enhanced AFAC flight plan package, outbound',when:['mx'],go:['How to file',FPDOC],subs:[['sent','Emailed'],['auth','Authorized']],d:`One merged PDF, sent a few days ahead to Mexico City and the airport AFAC offices, covering the leg into Mexico and any onward legs. Mexico City has to authorize it; airports apply this unevenly, so stay in touch with the local AFAC office. ${L(AFAC,'Email AFAC')} fills in the cover email.`,ver:'2026-12-29',src:['AOPA','https://www.aopa.org/news-and-media/all-news/2026/june/04/updated-entry-procedures-in-effect-in-mexico']},
{id:'dogform',p:'two',t:'Dog: CDC Dog Import Form, for the return',when:['dog'],go:['CDC form','https://www.cdc.gov/importation/dogs/dog-import-form-instructions.html'],d:'One per dog. Your dog’s rabies vaccination must be current, and it must be microchipped.'},
{id:'dogout',p:'two',t:'Dog: screwworm exam by a US vet',when:['dog','mx'],d:'Less than 5 days before you cross into Mexico.'},

{id:'pax',p:'eve',t:'Note to passengers',d:'For example: pack your passport now; no vaping products or weapons.'},
{id:'eapis-out',p:'eve',t:'eAPIS outbound',subs:[['us','US'],['mx','Mexico','mx']],d:`<b>At least 60 minutes before you depart the US</b>; about a day ahead is better. ${EAPIS} Wait for CBP’s clearance before you depart.`,ver:'2026-12-29',src:['CBP guide','https://www.faasafety.gov/files/events/GL/GL15/2024/GL15129201/CBP_Private_Air_Guide_3_0_(Jan_2015).pdf']},
{id:'fpl-out',p:'eve',t:'US flight plan outbound, IFR or DVFR',d:'File from your last US departure airport. ForeFlight takes it up to 27 days ahead; about a day is good.'},
{id:'ca-call',p:'eve',t:'Call CBSA before crossing into Canada',when:['ca'],go:['888-226-7277','tel:+18882267277'],d:'Telephone Reporting Centre: at least 2 hours and no more than 48 hours before you arrive in Canada.',ver:'2026-12-29',src:['CBSA','https://www.cbsa-asfc.gc.ca/prog/canpass/generalavi-eng.html']},
{id:'sched',p:'eve',opt:1,t:'Day-of-flight schedule and action list',when:['mx'],go:['Baja example','https://docs.google.com/spreadsheets/d/17gmigDB27SAuPpuTUciicvdqgyZiQeT4kP_6w8UJtRw/edit?usp=sharing']},
{id:'domfp',p:'eve',opt:1,t:'Pre-filled flight plans for flights within Mexico',when:['mx','dom'],go:['Form','https://drive.google.com/file/d/1xFW1fG0MLqlOZE9TDH_hAFFpl-0Qb_z0/view?usp=sharing'],d:'Bring extra copies.'},

{id:'dvfr-out',p:'day',t:'If DVFR: activate just before departure',d:'Filing alone isn’t enough. If IFR, don’t cancel until you’re across the border.'},
{id:'distant',p:'day',t:'ForeFlight: Hide Distant Traffic off',d:'For areas of limited radio contact: Maps tab, gear icon at the top. You’ll then see traffic well above you, such as airliners. In an emergency, call them on 121.5 by name, e.g. “Volaris 1234”, to get their attention and have them relay messages.'},
{id:'ca-arr',p:'day',t:'On arrival in Canada, call CBSA again',when:['ca'],go:['888-226-7277','tel:+18882267277'],d:'Get your arrival report number and write it in the note below.'},

{id:'fpmx-ret',p:'ret',t:'Enhanced AFAC flight plan package, return',when:['mx'],go:['How to file',FPDOC],subs:[['sent','Emailed'],['auth','Authorized']],d:'A few days ahead, not the day before. Documents 1 to 9 are usually the same as outbound; the flight plans change. New cover email, to Mexico City and the airport AFAC offices.',ver:'2026-12-29',src:['AOPA','https://www.aopa.org/news-and-media/all-news/2026/june/04/updated-entry-procedures-in-effect-in-mexico']},
{id:'eapis-ret',p:'ret',t:'eAPIS return',subs:[['us','US'],['mx','Mexico','mx']],d:`<b>At least 60 minutes before you depart for the US</b>, not before you arrive; about a day ahead is better. ${EAPIS} You need DHS’s approval message before you take off.`,ver:'2026-12-29',src:['19 CFR 122.22','https://www.ecfr.gov/current/title-19/chapter-I/part-122/subpart-C/section-122.22']},
{id:'fpl-ret',p:'ret',t:'Flight plan to your US Airport of Entry, IFR or DVFR',d:'ForeFlight takes it up to 27 days ahead; about a day is good.'},
{id:'cbp',p:'ret',t:'CBP at your US Airport of Entry: call, and email if required',go:['Find the port','https://www.cbp.gov/contact/ports'],d:`Some stations want a call more than 1 hour before arrival, and possibly an email as much as 24 hours ahead (${L('https://www.cbp.gov/newsroom/publications/general-aviation-airport-fact-sheets','CBP fact sheets')}). KSDM: ${L('tel:+16194912620','619-491-2620')}. KCXL: ${L('tel:+17608029208','760-802-9208')}. ${L('https://docs.google.com/document/d/1F3VqsyHUxU7ynIe80OrTyjQO7F3lEWU-U0TwrMuqQhY/edit','Sample email requesting landing rights')}.`},
{id:'ca-us',p:'ret',t:'From Canada: call CBP at your US Airport of Entry',when:['ca'],d:'At least 2 hours, but less than 23 hours, before you arrive.'},
{id:'dogret',p:'ret',t:'Dog: screwworm certificate for the US',when:['dog','mx'],d:'The inspection must be within 5 days before you return, and the certificate must be signed by a salaried <b>government</b> veterinary official. A private vet’s signature alone isn’t enough.',ver:'2026-12-29',src:['USDA','https://www.aphis.usda.gov/pet-travel/another-country-to-us-import/dogs']},
{id:'dvfr-ret',p:'ret',t:'If DVFR: activate just before departure',d:'If IFR, don’t cancel until you’re back in the US.'},

{id:'b-aiu',p:'bind',g:'Pilot',t:'Entry Permit (AIU) application, or current AIU and receipt',when:['mx'],go:['Email AFAC',AFAC],d:'Cover email plus one PDF with e-copies of: pilot license, medical, aircraft registration, airworthiness, ELT registration, insurance binder, notarized owner letter (if needed) and LOPA.'},
{id:'b-lic',p:'bind',g:'Pilot',t:'Pilot license, both sides, 3 copies',subs:PC},
{id:'b-med',p:'bind',g:'Pilot',t:'Pilot medical, 3 copies',subs:PC},
{id:'b-bmed',p:'bind',g:'Pilot',t:'BasicMed: e-copy of the BasicMed document for Mexico',when:['mx','bmed'],go:['Document','https://drive.google.com/open?id=1G4BEdollAPX7lPp0CX1WnXAz9mzOsZVV']},
{id:'b-log',p:'bind',g:'Pilot',rare:1,t:'Pilot logbook summary',subs:PC},
{id:'b-rop',p:'bind',g:'Pilot',rare:1,t:'Radio Operator Permit',go:['fcc.gov','https://www.fcc.gov']},
{id:'b-fr',p:'bind',g:'Pilot',rare:1,t:'Logbook entry for latest Flight Review or IPC',subs:PC},
{id:'b-pass',p:'bind',g:'Pilot',opt:1,t:'Passport hardcopy and backup credit card',d:'In case your passport or wallet is stolen.'},
{id:'b-llc',p:'bind',g:'Aircraft',t:'Notarized permission letter from the owner',when:['llc'],go:['Example','https://drive.google.com/file/d/16FId7ocHJBjvVL6KMjjHUWIUuVivEZu8/view?usp=sharing']},
{id:'b-reg',p:'bind',g:'Aircraft',t:'Registration, not expired'},
{id:'b-aw',p:'bind',g:'Aircraft',t:'Airworthiness certificate'},
{id:'b-elt',p:'bind',g:'Aircraft',t:'406 ELT registration',go:['NOAA','https://beaconregistration.noaa.gov']},
{id:'b-ins',p:'bind',g:'Aircraft',t:'Insurance binder with summary of coverage',subs:[['en','English'],['es','Spanish (rarely asked for)','mx']],d:`For Mexico, it <b>must explicitly state Mexico</b> in the coverage area (${L('https://drive.google.com/file/d/1rceIaYQKwe2j_hEaA0XL15MDZ8GBZPZE/view?usp=sharing','reference document')}). Optional: a Mexican-issued policy, e.g. through ${L('https://bajabushpilots.com','Baja Bush Pilots')}.`},
{id:'b-pol',p:'bind',g:'Aircraft',rare:1,t:'Complete insurance policy',d:'An e-copy stored offline is fine.'},
{id:'b-lopa',p:'bind',g:'Aircraft',t:'LOPA (passenger seating layout)',when:['mx'],go:['4-seat example','https://docs.google.com/spreadsheets/d/1bb4zYvKnfnl2DUjwpDOzuqqwHh9jUdTpXCBwioPc8W8/edit']},
{id:'b-cbp',p:'bind',g:'Aircraft',t:'CBP decal and receipt',go:['DTOPS','https://dtops.cbp.dhs.gov'],d:'Renew every year.'},
{id:'b-lim',p:'bind',g:'Aircraft',rare:1,t:'Operating limitations',d:'For example, chapter 2 of the AFM/POH.'},
{id:'b-wb',p:'bind',g:'Aircraft',rare:1,t:'Weight and balance for the actual loading',d:'For example, from ForeFlight.'},
{id:'b-rsl',p:'bind',g:'Aircraft',rare:1,t:'Radio Station License',go:['fcc.gov','https://www.fcc.gov']},
{id:'b-mx',p:'bind',g:'Aircraft',rare:1,t:'Maintenance records',subs:[['ann','Latest annual entries'],['full','Full logbook']],d:'An e-copy of the full logbook stored offline is fine.'},
{id:'b-afm',p:'bind',g:'Aircraft',rare:1,t:'Aircraft Flight Manual, including the MEL',d:'An e-copy stored offline is fine.'},
{id:'b-noise',p:'bind',g:'Aircraft',rare:1,t:'Noise certificate',d:'An e-copy stored offline is fine.'},
{id:'f-out',p:'bind',g:'Hardcopies of filings',t:'US eAPIS outbound confirmation email'},
{id:'f-ret',p:'bind',g:'Hardcopies of filings',t:'US eAPIS return confirmation email'},
{id:'f-mx',p:'bind',g:'Hardcopies of filings',t:'Mexican APIS emails, via FlashPass',when:['mx'],subs:[['out','Outbound'],['ret','Return']]},
{id:'f-fp',p:'bind',g:'Hardcopies of filings',t:'Partly pre-filled paper flight plans, 2 per stop',when:['mx','dom'],go:['Form','https://flashpass.net/docs/Flight_Plan.pdf']},

{id:'o-pp',p:'bring',t:'Passports for all travelers'},{id:'o-key',p:'bring',t:'Aircraft keys and badge'},{id:'o-bind',p:'bring',t:'The binder itself'},
{id:'o-mxn',p:'bring',t:'Mexican pesos',when:['mx'],go:['Order','https://order.ceifx.com/']},{id:'o-wal',p:'bring',t:'Wallet'},{id:'o-cush',p:'bring',t:'Seat cushions'},{id:'o-hs',p:'bring',t:'Third headset'},
{id:'o-life',p:'bring',t:'Life jackets',when:['water']},{id:'o-tie',p:'bring',t:'Tie-down ropes and chocks'},{id:'o-claw',p:'bring',t:'The Claw tie-downs, if parking on dirt'},{id:'o-prop',p:'bring',t:'Prop lock, if the field isn’t secured'},{id:'o-bag',p:'bring',t:'Flight bag'},{id:'o-lun',p:'bring',t:'Lunch'},{id:'o-cook',p:'bring',t:'Cookies'}];
