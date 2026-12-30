// The master checklist. Rules:
//  - Retired ids: ca-us (into cbp), f-fp (into domfp).
//  - id never changes and is never reused: users' check marks hang on it. Reword, reorder or move items freely.
//  - Requirement changed? raise rev, set revDate and revNote: anyone who had checked it is asked to recheck.
//    Typo or rewording only: leave rev alone.
//  - Every line: t = 2 to 4 word Title (verb first for things to do, a noun for things to carry); s = one-line description, 40 characters at most,
//    deadline first (sc = the description when that trip setup key is on). Everything else goes in d, behind the chevron.
//  - New item: set added (yyyy-mm-dd). It shows "New" to anyone who started before that date.
//  - Items in the bind section keep their checks when a new trip starts (keep:1). exp:1 = one expiration date; exp:'subs' = one per pilot; xl = the date's label, if not Expires. due:1 = say Due, not Expires.
//  - go = the link on the closed line; go2 = a second one; row:1 = links on their own row on phones.
//  - alt:{setup key:{fields}} replaces those fields while that trip setup key is on.
//  - rare:1 = rarely asked for. ec:1 = stored in cloud folder, no paper copy needed. The two are independent.
//  - ver = date the requirement was last checked against src. Leave it out if it hasn't been.
// Fields: p phase, t title, s description, sc {setup key: description}, d details (HTML), go [label,url], when (trip setup keys, all must be on), subs [[id,label,when?]], opt, rare
const UPDATED='2026-12-29';
const L=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const AFAC='https://afac-airport-contacts.netlify.app/',FPDOC='https://docs.google.com/document/d/1kSFcgkQgupOKxaXpfuuMgzvEPCf_RJ19T1q_2541drI/edit?usp=sharing';
const EAPIS=`File through ${L('https://flashpass.net','FlashPass')}, ${L('https://bajabushpilots.com','Baja Bush Pilots')} or ${L('https://eapis.cbp.dhs.gov','CBP eAPIS')}. Keep an e-copy of every email submitted on your behalf.`;
// CBP's list of current fact sheets; ?field_airport_code_value=KSDM alone finds one airport (its other, blank search fields make it find nothing)
const CBPFS='https://www.cbp.gov/newsroom/publications/general-aviation-airport-fact-sheets';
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
const TOGGLES_ON=['mx','dom','llc'];   // on until the user taps them; their own choice is then kept
const PHASES=[
 {id:'bind',t:'Start or Refresh Your Binder',pdf:'Binder',two:1,keep:1},
 {id:'prep',t:'Weeks before'},
 {id:'two',t:'Two or more days before',off:['dep',-2]},
 {id:'eve',t:'Day before departure',off:['dep',-1]},
 {id:'day',t:'Departure day',off:['dep',0]},
 {id:'ret',t:'Before you return',off:['ret',-1]},
 {id:'bring',t:'Bring onboard',two:1,hint:'Wayne’s personal list. Hide what you don’t need and add your own.'}];
const ITEMS=[
{id:'gps',p:'prep',t:'Check GPS Coverage',s:'Panel data for countries you’ll visit',d:'Navigation, approach and airport data. For Garmin you’ll want the “Americas” subscription.'},
{id:'adsb1090',p:'prep',t:'Confirm 1090 ADS-B',s:'Mexico needs ADS-B Out on 1090',when:['mx']},
{id:'expauth',p:'prep',t:'Get Experimental Authorization',s:'Special Authorization for Mexico',when:['mx','exp'],d:`Request it from ${L('mailto:experimentalaircraftpermits@gmail.com','experimentalaircraftpermits@gmail.com')}.`},
{id:'plates',p:'prep',opt:1,t:'Get Plates',s:'Approach and departure',d:'For example, Jeppesen.'},
{id:'maps',p:'prep',opt:1,t:'Get VFR Maps',s:'For Mexico',when:['mx'],d:`Download user maps (similar to sectionals) from ${L('http://zeroslope.com/maps/','zeroslope.com/maps')}, or subscribe to LatinAm VFR in ForeFlight.`},
{id:'roam',p:'prep',opt:1,t:'Arrange Data Roaming',s:'For your phone',d:'For example, AT&amp;T International Day Pass. Check your carrier for the current daily price.'},
{id:'cards',p:'prep',opt:1,t:'Notify Credit Card Companies'},

{id:'dbs',p:'two',t:'Update Databases',s:'Include international coverage',subs:[['panel','Panel (e.g. G1000)'],['ff','ForeFlight']]},
{id:'vigente',p:'two',t:'Check Your Airfields',s:'License current; pre-fly the approach',when:['mx'],row:1,go:['Mexican Airstrips','https://airfield-kml-builder.netlify.app/'],subs:[['x','License'],['fly','Pre-flown']],d:`Look up each airfield in Mexican Airstrips. Its AFAC license should show as current (“vigente”), with an expiration date. Then pre-fly it with the 3-D preview and Fly the approach. Second source for the license: ${L('https://airports.robrc.net/','robrc.net')}.`},
{id:'aoe',p:'two',t:'Contact Airport of Entry',s:'Phone or WhatsApp',when:['mx'],subs:[['fuel','Fuel'],['hrs','Hours']],row:1,go:['AOE Details','https://docs.google.com/spreadsheets/d/1Z25nsn4FikfLUuPF8mj9Rrt553BsqPG0hHV7b6x9xCs/edit'],go2:['AFAC Airport Contacts',AFAC],d:`Confirm they have fuel (avgas is <i>Gasavión</i>) and their hours of operation. See also the Baja Bush Pilots subforum for that airport, and the ${L('https://docs.google.com/presentation/d/1A69W_4S9O5hUZxHBk9QuclIeDa0zbJEw1sFJgOFRUNM/edit?slide=id.g3ec26cbb446_0_109#slide=id.g3ec26cbb446_0_109','layout of a typical AOE')}.`},
{id:'aiu',p:'two',t:'Email AIU Application',s:'2+ days before you arrive',when:['mx'],go:['Email AFAC',AFAC],subs:[['sent','Emailed'],['conf','Confirmation received']],d:`The AIU is Mexico’s Entry Permit. Email the application to your Airport of Entry <b>no later than 2 days before you arrive in Mexico.</b> Include your contact and flight details. What you get back varies. Best case, it’s an email or text saying you’re approved. If you’ve heard nothing, call or WhatsApp the airport’s AFAC office. <span class="am">Don’t depart the US until they confirm your AIU application is good.</span> The binder section lists what goes in the PDF. If you have a current AIU, bring the AIU and its payment receipt instead.`},
{id:'dogform',p:'two',t:'File Dog Form',s:'CDC form, for the return',when:['dog'],go:['CDC form','https://www.cdc.gov/importation/dogs/dog-import-form-instructions.html'],d:'One per dog. Your dog’s rabies vaccination must be current, and it must be microchipped.'},
{id:'dogout',p:'two',t:'Get US Vet Exam',s:'Dog: under 5 days before Mexico',when:['dog','mx'],d:'A screwworm exam by a US vet, less than 5 days before you cross into Mexico.'},

{id:'pax',p:'eve',t:'Brief Passengers',s:'Passports, and what not to pack',d:'For example: pack your passport now; no vaping products or weapons.'},
{id:'fpmx-out',p:'eve',t:'File AFAC Outbound',s:'A day or two ahead',when:['mx'],go:['How to file',FPDOC],subs:[['sent','Emailed'],['auth','Confirmation received']],d:`The enhanced AFAC flight plan package: one merged PDF, sent a day or two ahead to Mexico City and the airport AFAC offices, covering the leg into Mexico and any onward legs. Mexico City has to authorize it, though airports apply this unevenly. What you get back varies. Best case, it’s an email or text saying you’re approved. If you’ve heard nothing, call or WhatsApp the airport’s AFAC office. ${L(AFAC,'Email AFAC')} fills in the cover email.`,ver:'2026-12-29',src:['AOPA','https://www.aopa.org/news-and-media/all-news/2026/june/04/updated-entry-procedures-in-effect-in-mexico']},
{id:'eapis-out',p:'eve',t:'File eAPIS Outbound',s:'60+ minutes before departure',subs:[['us','US'],['mx','Mexico','mx']],d:`<b>At least 60 minutes before you depart the US</b>; about a day ahead is better. ${EAPIS} Wait for CBP’s clearance before you depart.`,ver:'2026-12-29',src:['CBP guide','https://www.faasafety.gov/files/events/GL/GL15/2024/GL15129201/CBP_Private_Air_Guide_3_0_(Jan_2015).pdf']},
{id:'fpl-out',p:'eve',t:'File Flight Plan Outbound',s:'IFR or DVFR',d:'File from your last US departure airport. ForeFlight takes it up to 27 days ahead; about a day is good.'},
{id:'ca-call',p:'eve',t:'Call Canada CBSA',s:'2 to 48 hours before arrival',when:['ca'],go:['888-226-7277','tel:+18882267277'],d:'Telephone Reporting Centre: at least 2 hours and no more than 48 hours before you arrive in Canada.',ver:'2026-12-29',src:['CBSA','https://www.cbsa-asfc.gc.ca/prog/canpass/generalavi-eng.html']},
{id:'sched',p:'eve',opt:1,t:'Day’s Flight Schedule',s:'Times, fuel and stops',when:['mx'],go:['Open app','https://days-flight-schedule.netlify.app/'],d:`Build the day in our Day’s Flight Schedule app and print it or save the PDF. See also ${L('https://docs.google.com/spreadsheets/d/17gmigDB27SAuPpuTUciicvdqgyZiQeT4kP_6w8UJtRw/edit?usp=sharing','a Baja example with an action list')}.`},
{id:'domfp',p:'eve',opt:1,t:'Pre-fill Paper Plans',s:'2 per stop, for flights within Mexico',when:['mx','dom'],d:`Partly fill in the paper flight plans before you go, and bring extra copies. Forms: ${L('https://drive.google.com/file/d/1xFW1fG0MLqlOZE9TDH_hAFFpl-0Qb_z0/view?usp=sharing','Mexican domestic flight plan')} or ${L('https://flashpass.net/docs/Flight_Plan.pdf','FlashPass version')}.`},

{id:'dvfr-out',p:'day',t:'Activate DVFR',s:'If filed: just before departure',d:'Filing a DVFR plan alone isn’t enough; activate it too. If IFR, don’t cancel until you’re across the border.'},
{id:'distant',p:'day',t:'Show Distant Traffic',s:'ForeFlight: Hide Distant Traffic off',d:'For areas of limited radio contact: Maps tab, gear icon at the top. You’ll then see traffic well above you, such as airliners. In an emergency, call them on 121.5 by name, e.g. “Volaris 1234”, to get their attention and have them relay messages.'},
{id:'ca-arr',p:'day',t:'Report Canada Arrival',s:'Get CBSA report number',when:['ca'],go:['888-226-7277','tel:+18882267277'],d:'Get your arrival report number and write it in the note below.'},

{id:'fpmx-ret',p:'ret',t:'File AFAC Return',s:'A day or two ahead',when:['mx'],go:['How to file',FPDOC],subs:[['sent','Emailed'],['auth','Confirmation received']],d:'The enhanced AFAC flight plan package again, for the legs back to the US. Send it a day or two ahead. Documents 1 to 9 are usually the same as outbound; the flight plans change. New cover email, to Mexico City and the airport AFAC offices. What you get back varies. Best case, it’s an email or text saying you’re approved. If you’ve heard nothing, call or WhatsApp the airport’s AFAC office.',ver:'2026-12-29',src:['AOPA','https://www.aopa.org/news-and-media/all-news/2026/june/04/updated-entry-procedures-in-effect-in-mexico']},
{id:'eapis-ret',p:'ret',t:'File eAPIS Return',s:'60+ minutes before departure',subs:[['us','US'],['mx','Mexico','mx']],d:`<b>At least 60 minutes before you depart for the US</b>, not before you arrive; about a day ahead is better. ${EAPIS} You need DHS’s approval message before you take off.`,ver:'2026-12-29',src:['19 CFR 122.22','https://www.ecfr.gov/current/title-19/chapter-I/part-122/subpart-C/section-122.22']},
{id:'fpl-ret',p:'ret',t:'File Flight Plan Return',s:'IFR or DVFR, to your US AOE',d:'ForeFlight takes it up to 27 days ahead; about a day is good.'},
{id:'cbp',p:'ret',aoe:1,row:1,t:'Contact US CBP',s:'Phone or email; varies by AOE',sc:{ca:'Canada: 2 to 23 hours ahead'},go:['AOE fact sheets',CBPFS],subs:[['x','Contacted'],['perm','Permission received']],d:`Get permission to land before you depart. Each AOE sets its own method and lead time, from an hour to a business day; its CBP fact sheet has the phone, email and hours. If your ETA slips past their tolerance, often 15 or 30 minutes, contact them again. <b>From Canada:</b> at least 2 hours, but less than 23 hours, before you arrive. ${L('https://docs.google.com/document/d/1F3VqsyHUxU7ynIe80OrTyjQO7F3lEWU-U0TwrMuqQhY/edit','Sample email requesting landing rights')}.`,ver:'2026-12-29',src:['CBP fact sheets',CBPFS]},
{id:'dogret',p:'ret',t:'Get Dog Certificate',s:'Within 5 days; government vet',when:['dog','mx'],d:'The screwworm certificate for the US. The inspection must be within 5 days before you return, and the certificate must be signed by a salaried <b>government</b> veterinary official. A private vet’s signature alone isn’t enough.',ver:'2026-12-29',src:['USDA','https://www.aphis.usda.gov/pet-travel/another-country-to-us-import/dogs']},
{id:'dvfr-ret',p:'ret',t:'Activate DVFR',s:'If filed: just before departure',d:'Filing a DVFR plan alone isn’t enough; activate it too. If IFR, don’t cancel until you’re back in the US.'},

{id:'b-aiu',p:'bind',exp:1,g:'Pilot',t:'AIU Paperwork',s:'Application, or AIU and receipt',when:['mx'],go:['Email AFAC',AFAC],d:'Cover email plus one PDF with e-copies of: pilot license, medical, aircraft registration, airworthiness, ELT registration, insurance binder, notarized owner letter (if needed) and LOPA.'},
{id:'b-lic',p:'bind',g:'Pilot',t:'Pilot License',s:'Both sides, 3 copies',subs:PC},
{id:'b-med',p:'bind',exp:'subs',g:'Pilot',t:'Pilot Medical',s:'3 copies',subs:PC,d:'A medical certificate is good through the end of a month. Third class: the 24th month after the exam if you were 40 or older, or the 60th if you were under 40. For example, 40 or older with an exam on 15-Jul-2025: good through 31-Jul-2027.',ver:'2026-12-29',src:['14 CFR 61.23','https://www.law.cornell.edu/cfr/text/14/61.23'],
 alt:{bmed:{s:'BasicMed: next action, every 2 years',xl:'Next due',due:1,d:'Enter whichever comes first: your online course (every 24 calendar months, through month-end) or your physician’s exam (every 48 months, to the day). BasicMed isn’t valid unless both are current. Bring 3 copies of the course certificate, and carry the CMEC form.',src:['FAA Safety Briefing, Jul/Aug 2017','https://www.faa.gov/sites/faa.gov/files/licenses_certificates/airmen_certification/basic_med/JulAug2017.pdf']}}},
{id:'b-bmed',p:'bind',ec:1,g:'Pilot',t:'BasicMed Document',s:'For Mexico',d:'Stored in your cloud folder; no paper copy needed. Download it before you go, so it opens without a signal.',when:['mx','bmed'],go:['Document','https://drive.google.com/open?id=1G4BEdollAPX7lPp0CX1WnXAz9mzOsZVV']},
{id:'b-log',p:'bind',g:'Pilot',rare:1,t:'Logbook Summary',subs:PC},
{id:'b-rop',p:'bind',g:'Pilot',rare:1,t:'Radio Operator Permit',s:'Good for life',go:['fcc.gov','https://www.fcc.gov'],d:'The FCC issues the Restricted Radiotelephone Operator Permit for the holder’s lifetime.',ver:'2026-12-29',src:['FCC','https://www.fcc.gov/wireless/bureau-divisions/mobility-division/commercial-radio-operator-license-program/commercial-0']},
{id:'b-fr',p:'bind',exp:'subs',xl:'Good through',g:'Pilot',rare:1,t:'Flight Review',s:'Logbook entry; good 24 calendar months',subs:PC,d:'Enter the last good day, which is the end of a month: a review done on 10-Mar-2025 is good through 31-Mar-2027. If you have a recent IPC, you can bring that entry too, but 14 CFR 61.56 doesn’t list it as a substitute for the flight review.',ver:'2026-12-29',src:['14 CFR 61.56','https://www.law.cornell.edu/cfr/text/14/61.56']},
{id:'b-pass',p:'bind',g:'Pilot',opt:1,t:'Passport Backup',s:'Hardcopy, plus a spare credit card',d:'In case your passport or wallet is stolen.'},
{id:'b-llc',p:'bind',exp:1,g:'Aircraft',t:'Owner’s Permission Letter',s:'Notarized; check end date',when:['llc'],go:['Example','https://drive.google.com/file/d/16FId7ocHJBjvVL6KMjjHUWIUuVivEZu8/view?usp=sharing'],d:'Use the end date stated in the letter.'},
{id:'b-reg',p:'bind',exp:1,g:'Aircraft',t:'Registration',s:'Not expired'},
{id:'b-aw',p:'bind',g:'Aircraft',t:'Airworthiness Certificate'},
{id:'b-elt',p:'bind',exp:1,g:'Aircraft',t:'ELT Registration',s:'406 MHz; renew every 2 years',go:['NOAA','https://beaconregistration.noaa.gov'],d:'NOAA registration expires every 2 years. NOAA sends a reminder starting about 2 months before.',ver:'2026-12-29',src:['NOAA','https://beaconregistration.noaa.gov/RGDB/faq']},
{id:'b-ins',p:'bind',exp:1,g:'Aircraft',t:'Insurance Binder',s:'With summary of coverage',sc:{mx:'Must explicitly state Mexico'},subs:[['en','English'],['es','Spanish (rarely asked for)','mx']],d:`For Mexico, it <b>must explicitly state Mexico</b> in the coverage area (${L('https://drive.google.com/file/d/1rceIaYQKwe2j_hEaA0XL15MDZ8GBZPZE/view?usp=sharing','reference document')}). Optional: a Mexican-issued policy, e.g. through ${L('https://bajabushpilots.com','Baja Bush Pilots')}.`},
{id:'b-pol',p:'bind',ec:1,g:'Aircraft',rare:1,t:'Full Insurance Policy',s:'Complete copy',d:'Stored in your cloud folder; no paper copy needed. Download it before you go, so it opens without a signal.'},
{id:'b-lopa',p:'bind',g:'Aircraft',t:'LOPA',s:'Passenger seating layout',when:['mx'],go:['4-seat example','https://docs.google.com/spreadsheets/d/1bb4zYvKnfnl2DUjwpDOzuqqwHh9jUdTpXCBwioPc8W8/edit']},
{id:'b-cbp',p:'bind',exp:1,g:'Aircraft',t:'CBP Decal',s:'With receipt; renew yearly',go:['DTOPS','https://dtops.cbp.dhs.gov'],d:'Renew every year.'},
{id:'b-lim',p:'bind',g:'Aircraft',rare:1,t:'Operating Limitations',d:'For example, chapter 2 of the AFM/POH.'},
{id:'b-wb',p:'eve',rare:1,t:'Print Weight and Balance',s:'For the actual loading',d:'For example, from ForeFlight.'},
{id:'b-rsl',p:'bind',exp:1,g:'Aircraft',rare:1,t:'Radio Station License',s:'Renew every 10 years',go:['fcc.gov','https://www.fcc.gov'],d:'The license term is 10 years. You can file to renew starting 90 days before it expires.',ver:'2026-12-29',src:['FCC','https://www.fcc.gov/aircraft-stations']},
{id:'b-mx',p:'bind',g:'Aircraft',rare:1,t:'Maintenance Records',subs:[['ann','Latest annual entries'],['full','Full logbook (stored in cloud folder)']],d:'The full logbook can stay in your cloud folder; no paper copy needed. Download it before you go, so it opens without a signal.'},
{id:'b-afm',p:'bind',ec:1,g:'Aircraft',rare:1,t:'Flight Manual',s:'AFM/POH with MEL',d:'Stored in your cloud folder; no paper copy needed. Download it before you go, so it opens without a signal.'},
{id:'b-noise',p:'bind',ec:1,g:'Aircraft',rare:1,t:'Noise Certificate',d:'Stored in your cloud folder; no paper copy needed. Download it before you go, so it opens without a signal.'},
{id:'f-out',p:'eve',t:'Print US eAPIS Outbound',s:'One confirmation email'},
{id:'f-ret',p:'ret',t:'Print US eAPIS Return',s:'One confirmation email'},
{id:'f-mx',p:'eve',ec:1,t:'Save Mexico eAPIS Emails',s:'All of them',when:['mx'],subs:[['out','Outbound'],['ret','Return']],d:'Save every email you get from Mexico eAPIS to your cloud folder. Download them before you go, so they open without a signal.'},

{id:'o-pp',p:'bring',t:'Passports',s:'For all travelers'},{id:'o-key',p:'bring',t:'Aircraft Keys',s:'And badge'},{id:'o-bind',p:'bring',t:'The Binder'},
{id:'o-mxn',p:'bring',t:'Mexican Pesos',when:['mx'],go:['Order','https://order.ceifx.com/']},{id:'o-wal',p:'bring',t:'Wallet'},{id:'o-cush',p:'bring',t:'Seat Cushions'},{id:'o-hs',p:'bring',t:'Third Headset'},
{id:'o-life',p:'bring',t:'Life Jackets',when:['water']},{id:'o-tie',p:'bring',t:'Tie-downs',s:'Ropes and chocks'},{id:'o-claw',p:'bring',t:'The Claw Tie-downs',s:'If parking on dirt'},{id:'o-prop',p:'bring',t:'Prop Lock',s:'If the field isn’t secured'},{id:'o-bag',p:'bring',t:'Flight Bag'},{id:'o-lun',p:'bring',t:'Lunch'},{id:'o-cook',p:'bring',t:'Cookies'}];
