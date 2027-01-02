# Checklist for Flying Outside the USA
GeezerGeek Pilot app (public beta by direct link, not yet on the Control Panel). Replaces Wayne's Google Form of the same name. https://checklist-outside-usa.netlify.app

- `src/list.js`: the master checklist and disclaimers. Read the rules at its top before editing: item ids are permanent; raise `rev` only when a requirement changes.
- `src/app.js`, `src/pdf.js` (binder PDF), `src/merge.js` (shared with the server), `src/tpl.html`.
- `python3 tools/build.py <control-panel>/tools/ggp-footer/ggp_footer.py` writes `site/index.html` and copies merge() into the function.
- `python3 tools/test.py` runs the app and the App Conventions §8d sign-in paths against the real function with a fake mailbox.
- `netlify/functions/sync.mjs`: email sign-in and sync, dependency-free, copied from Day's Flight Schedule. Netlify Blobs store `checklist-outside-usa`. Env (Functions scope, secret): `RESEND_API_KEY`.
- `site/sw.js`: offline copy (network first). `site/jspdf-2.5.1.min.js` is served locally so the PDF works offline.

## The e-Binder (src/bind.js) and the AIU application PDF (src/pkg.js)
A check in the e-Binder means the document is current and in the pilot's folder. In Chrome or Edge on a computer the pilot selects the folder; files are recognized by name (`BNG`), checked off and linked, and looked through again each time the e-Binder is opened; a file that's gone unchecks its box. Dropped files are copied into the folder. Dates found are offered, never assumed. Elsewhere (phones, Safari, Firefox) the checks are made by hand.
"Two or more days before" has the AIU application PDF: the folder's documents merged in Wayne's numbered order, made lighter if 5 MB or more, saved back to the folder.
Files are never uploaded. On the computer only: the folder handle (IndexedDB `cfo-pkg`), files placed by hand and dates turned down (`cfo.bn`, `cfo.bnm`, `cfo.bnk`). Synced: checks, dates, file names (`s.bn.ls` from the computer, `s.bn.add` from a phone) and the PDF's status (`s.pkg.*`).
`site/pdf-lib-1.17.1.min.js` (MIT) merges; `site/pdfjs-4.10.38*.js` (Apache-2.0, legacy build, .mjs renamed .js) is loaded only for protected PDFs, forms that can't be flattened, making scans lighter, and reading dates from PDFs with text. `site/heic-to-1.6.7.js` (LGPL-3.0, unmodified, from npm heic-to; license beside it) turns HEIC photos into JPEG, loaded only when needed. `site/sw.js` keeps all of them for offline use.
`?test` in the address is for features still being worked out (constant `TEST`; none right now). Next: the Enhanced AFAC Flight Plan PDF = permit and receipt + this PDF + updated passenger info + a flight plan for each leg.
Tests: `tools/test_pkg.py`, then `tools/test_bind.py`, then `tools/test.py`; then `tools/test_add.py` and `tools/test_mail.py` (needs a clone of afac-airport-contacts beside this one); each ends with `failures: 0`.

## Versions
- v0.101 (02-Jan-2027): a passport date that lasts through the trip checks Passport Expiration off by itself (`pexpOn`). Once set, the phone link folds away. The result list tells documents this trip needs from the rest.
- v0.100 (02-Jan-2027): Safari and Firefox on a computer can look through the documents folder too, one look at a time (`pkLook`, `pkShim` in src/pkg.js). The phone's folder link is optional, comes after the folder, and has Save and Cancel.
- v0.99 (02-Jan-2027): Your documents asks for a subfolder of the cloud drive, e.g. e-binder-international. Safari and Firefox on a computer point to Chrome or Edge instead of showing the phone wording.
- v0.98 (01-Jan-2027): Create Gmail draft has its Google client (project checklist-gmail-draft, External, Testing: only its listed test users can approve it).
- v0.97 (01-Jan-2027): the share-menu email is for phones and tablets only. Create Gmail draft (src/mail.js): a draft with the PDF, through a Google "Personal" OAuth app (`GMID`) that only its owner can use; off while `GMID` is empty, and switched on with `?gmail`.
- v0.96 (01-Jan-2027): Email with PDF attached, through the device's share menu (src/mail.js). Clicking only in cloud, rarely asked for or optional in What the badges mean hides those e-Binder lines on this device (`fold.hb`); the red × brings them back.
- v0.95 (01-Jan-2027): Email AFAC opens the contacts app's Compose page in a pop-up here, filled in (src/mail.js). The Mexican airport of entry is kept with the trip (`s.maoe`); changing it after emailing asks to email the new one. AIU PDF: pages can be chosen per file, the title names the trip, and a sooner trip is pointed out.
- v0.94 (01-Jan-2027): Building the AIU PDF on a phone names the file to pick for each document, says "Still to choose" rather than "missing" for what's in the folder, and points to the computer or to a PDF that's already built.
- v0.93 (01-Jan-2027): One line for the AIU application: PDF ready, Emailed, Confirmation received, with a button for the next step. The separate PDF box and its "I already have the PDF" and "I have a current AIU" buttons are gone.
- v0.92 (01-Jan-2027): Fixed: the e-Binder's file lists never left the device; the server dropped them (`fileList` in sync.mjs). tools/test_add.py now syncs two devices through the real function.
- v0.91 (01-Jan-2027): Phones: the file name can be edited before saving; file names show under each line; a file renamed on its way is listed once, under its real name.
- v0.90 (01-Jan-2027): Phones and iPads: Add a document on each e-Binder line (src/add.js): photos or PDFs become one named PDF, handed to the share sheet, then the line is checked off and dated. What's in your e-Binder lists the files the computer last saw (file names now sync). The help says to check that the folder isn't shared. Move is now Reassign: it changes a file's line, not its place.
- v0.89 (01-Jan-2027): AIU Permit and Receipt always shows, in its own group above Pilot: a box for each scan, and its Valid through date decides whether it counts for the trip. "Permiso" alone in a file name is recognized. Selecting a folder asks whether the phone link still fits.
- v0.88 (01-Jan-2027): File names with / : and the like (Mac scans: "at 11/08/28 AM") are cleaned as they're dropped in; the browser can't write or list them. Vaccine records go to the Dogs line. A copy that fails is listed in the results.
- v0.87 (01-Jan-2027): The first time a phone or iPad opens the e-Binder, a short version of that help shows once (`cfo.dev`, this device only), with a sign-in nudge if signed out.
- v0.86 (01-Jan-2027): A graphic in that help: documents travel through the cloud folder, checkmarks through the Checklist.
- v0.85 (01-Jan-2027): Help on what the computer does and what a phone or iPad does, including adding or replacing a document on the trip (`#f-dev`). Folder list without dividing lines.
- v0.84 (01-Jan-2027): Tighter result, dates and not-recognized boxes with a mouse; roomier on touch screens. A checkmark the pilot sets or removes by hand is left alone by Update and reopening (`s.bn.o.*`), until a new file is dropped in for it or the checkmarks are cleared.
- v0.83 (01-Jan-2027): A file deleted from the folder takes its checkmark with it at the next look (Update, or opening the e-Binder), listed with Undo. A folder that suddenly looks empty unchecks nothing.
- v0.82 (01-Jan-2027): Move in the result list puts a file on another line and unchecks the wrong one. Logbooks: the pilot's or the airplane's by name; the bare word is asked about. The passport file's date is offered for Passport Expiration. A dropped Google Doc, Sheet or Slides file gets a link to its PDF. Insurance: the $300,000 in the DGAC's 2011 letter.
- v0.81 (01-Jan-2027): The DGAC's 2011 letter on foreign insurance is served from `site/docs/` (its Drive link asked for a sign-in).
- v0.80 (01-Jan-2027): After a drop, a list says what became of every file. The LOPA and the owner's letter are saved straight into the folder (the letter as UNSIGNED, not checked off). Add to my e-Binder copies Mexico's BasicMed policy letter, now served from `site/docs/`, into the folder. HEIC photos become JPEG when dropped; pictures that can't be read are refused at once. The drop box says how to name files.
- v0.79 (01-Jan-2027): When files for one line show different expiration dates, all are listed to pick from. An insurance policy file goes to Full Insurance Policy unless it says binder or is Mexican-issued. A saved date shows at once after Tab. What the badges mean folds. Amber drop box. Checkmark wording; clearer heads-up about the browser's Save changes prompt.
- v0.78 (01-Jan-2027): Clear checks and search again, at the bottom of the e-Binder: clears its checks for all trips and devices, then checks off what the folder holds (`s.bn.clr` makes other computers look afresh). Asks first; Undo.
- v0.77 (01-Jan-2027): The e-Binder and the AIU application PDF are public; `?test` is no longer needed. New: a heads-up that the browser will ask before this site may view or edit the folder, a one-time note for earlier users about what a check means now, wording for phones, PDF makers kept for offline use.
- v0.76 (01-Jan-2027): `?test` wording: the Binder is the e-Binder (Insurance Binder and the paper binder PDF keep their names); the badge "only in cloud", for which a paper copy is unlikely to be requested; the tagline "It's all about the documents" is back under the header.
- v0.75 (01-Jan-2027): `?test`: the pilot's folder fills the Binder (src/bind.js). A check means the document is current and in the folder. "Your documents" comes first: select a folder (empty is fine), Update, or drop new files, which are copied into it. Files are recognized by name for every Binder line, checked off and linked from it; unrecognized ones are placed by hand; a missing file is pointed out, not unchecked. The folder is looked through again each time the Binder is opened. Expiration dates are found in file names and in PDFs with text, and offered, never assumed. The AIU application PDF moved to "Two or more days before"; once there is a permit, the permit and receipt are a Binder line. Without `?test` nothing changed.
- v0.74 (31-Dec-2026): A small table above the Binder's list says what its badges mean (only those in use), in place of the "Print everything" paragraph. `?test`: one "Your documents" box with a line for the folder on this computer and one for the web link; the folder's file count is kept on the computer (`cfo.pkn`), so it shows with the list closed and before Chrome allows reading; the built AIU PDF is no longer counted as one of the files.
- v0.73 (31-Dec-2026): The New tag goes away once a line is checked, and is gone from Passport Expiration. `?test`: the folder line is "Folder with your AIU documents" and counts them by file name, so a folder that holds everything works too; two or more files for one document are pointed out, and so are subfolders (not read). An AFAC badge marks the Binder items that go in both AFAC PDFs (Mexico trips). Review the PDF until it's checked off, then Open the PDF; Mark as not built is behind the box's arrow.
- v0.72 (31-Dec-2026): `?test`: the AIU box replaces the AIU Paperwork line and follows the permit: applying (the PDF), then originals and scans with the valid-through date and folio, then current for later trips, when Email AIU Application drops off. Leaving the package form without saving discards the PDF (Back without saving).
- v0.71 (31-Dec-2026): `?test`: Build the PDF opens with the selected folder's files loaded and sorted, read fresh each time (earlier AIU-Application PDFs skipped; unrecognized files listed, left out). Saving closes the form and lands on the Binder's box, now below the folder part. The folder line folds with a chevron.
- v0.70 (31-Dec-2026): `?test`: Select my folder in the Binder (Chrome and Edge on a computer): lists its files and opens PDFs, pictures and text; also the default place to save the AIU PDF. The package form has a named way back, a clear saved state, and keeps the finished PDF when closed.
- v0.69 (31-Dec-2026): `?test`: Save to my documents folder (Chrome and Edge on a computer): picked once, kept by the browser, asks before replacing a file; the Binder names the folder and opens the PDF from it. Otherwise the save window, Downloads or the iPhone share sheet. Copy file name for finding it anywhere. PDFs of 5 MB or more are made smaller automatically; Use full size goes back.
- v0.68 (31-Dec-2026): `?test`: the Binder and both AIU lines show when the AIU PDF was built and looked over, and ask for a rebuild if a Binder date of one of its documents changes. Only the status is kept (s.pkg.*), per trip; never the file.
- v0.67 (31-Dec-2026): `?test`: Make it smaller (from 5 MB). Redoes only heavy pages as lighter pictures, 170 then 140 then 120 dpi, until the PDF is under 10 MB; text pages are left alone. Back to full size undoes it. The PDF follows Wayne's numbered order (registration first); several files for one document go in by name.
- v0.66 (31-Dec-2026): `?test`: file names with letters and digits run together (406ELT) sort correctly.
- v0.65 (31-Dec-2026): `?test` turns on the AIU package maker. Nothing changes without it.
- v0.64 (31-Dec-2026): sample values in empty boxes start with "e.g.", so they can't pass for real entries.
- v0.63 (31-Dec-2026): links side by side on a checklist line sit on the same baseline.
- v0.62 (31-Dec-2026): "More below" stays until about half a screen has been scrolled, not at the first nudge.
- v0.61 (31-Dec-2026): pop-ups scroll as one page under a fixed title row, with the action buttons at the end, after the letter or email.
- v0.60 (31-Dec-2026): pop-ups on phones put short boxes two to a line, and show "More below" and a fade while there is more to scroll to.
- v0.59 (31-Dec-2026): pop-ups stay clear of the iPhone clock and home bar when the app is opened from the Home Screen; the LOPA's Seats box lines up with the others.
- v0.58 (31-Dec-2026): pop-ups close with an × at the upper right (App Conventions 3w); the bottom row holds only actions.
- v0.57 (31-Dec-2026): look matched to the established apps (App Conventions 3a to 3d, 4; measured against Mexican Airstrips, GA Accident Stats, Weather, Fuel, TEC and Emergency Airstrips): 36 px fields and buttons, palette greys only, checklist lines and disclaimers on the type scale, amber arrows, full-height pull-downs in Safari, line spacing. The Getting Started sticky keeps its own look. On phones the checklist lines are 14 px with 13.5 px descriptions (Wayne found 12.5 px small).
- v0.56 (30-Dec-2026): larger numbers on the sticky and its arrows; shorter sticky.
- v0.55 (30-Dec-2026): sticky's arrows are numbered 1, 2, 3 and follow the top bar as the page scrolls; no enlarged text in iPhone landscape.
- v0.54 (30-Dec-2026): `?new` opens a practice copy: a brand-new user every time, in memory only, sign-in off. For testing and demos.
- v0.53 (30-Dec-2026): sticky 20% smaller and laid over the page from 820 px wide (pills make room for it); its first arrow points at the Your trip title when that section is closed.
- v0.52 (30-Dec-2026): the sticky sits over the page only from 1160 px wide; at 1024 it covered the Dog pill.
- v0.51 (30-Dec-2026): Getting Started sticky note with arrows for a first visit (`src/gs.js`): dates, Binder, sign-in. Comes off once a departure date is set and the Binder has been opened, or with its ×.
- v0.50 (30-Dec-2026): until something is set or checked, the Binder bar and Your trip tell a newcomer to set up the trip first.
- v0.49 (30-Dec-2026): a first visit opens with only Your trip open. Anyone who has opened or closed a section keeps what they had.
- v0.48 (30-Dec-2026): sections 4 and 5 are Departing the US and Returning to the US.
- v0.47 (30-Dec-2026): sections 4 and 5 are split by day (`day`): The day before / Departure day or Return day. Section 4 is now Before you depart the US. Report Canada Arrival, Activate DVFR and Show Distant Traffic are same-day lines.
- v0.46 (30-Dec-2026): a line between the trip pills and the action buttons. CBSA dropped its general aviation page (404): hours now link to its office directory, the reporting rules to Memorandum D2-5-12. All other links opened and checked.
- v0.45 (30-Dec-2026): Close all / Open all button beside To do, My list, Everything.
- v0.44 (30-Dec-2026): Binder for Canada: "Changes for Canada" box and Canada tags (`cn`); new lines FAA Medical Certificate (b-fmed, with BasicMed on), Child Consent Letter (b-kid), Canada Validation Form (b-cval); insurance minimums from CAR 606.02; Weight and Balance and Flight Manual lose "rarely asked for" with Canada on. The BasicMed line drops out on a Canada-only trip, so its check and date never count for Canada.
- v0.43 (30-Dec-2026): Show Distant Traffic is in Day before departing the US too, after Activate DVFR Outbound (id distant-out).
- v0.42 (30-Dec-2026): File eAPIS Return: clearer timing, rechecked against 19 CFR 122.22(b)(2): 60 minutes before departing the foreign airport. CBP, not DHS, in the text.
- v0.41 (30-Dec-2026): cloud-folder items say "Download it or make it available offline" (five lines and the Binder's instruction).
- v0.40 (30-Dec-2026): BasicMed Document is now BasicMed Recognized in Mx.
- v0.39 (30-Dec-2026): AIU PDF contents: insurance binder in English, plus Spanish if you have it.
- v0.38 (30-Dec-2026): Email AIU Application lists what goes in the PDF; the owner's letter and LOPA there open their makers.
- v0.37 (30-Dec-2026): iPhone and iPad ignore an earliest date, so their finish-date calendar is given the start date to open on.
- v0.36 (30-Dec-2026): the calendar for a finish date (return, letter's Good through) opens at its start date; earlier days can't be picked.
- v0.35 (30-Dec-2026): pop-ups: the frame no longer scrolls itself (it stuck in Wayne's installed Chrome app window); a panel inside does, and the buttons stay in view.
- v0.34 (30-Dec-2026): CBP landing-rights email and owner's permission letter in the app (`src/forms.js`), replacing links to Wayne's own copies. `s.me.*`, `s.own.*`, `s.lopa.*` are shared by all trips; `s.cbp.*` belongs to one trip and is never copied to a new one.
- v0.33 (30-Dec-2026): LOPA maker in the app (`src/lopa.js`): 2 side by side, 2 tandem, 4, 6 forward, 6 club; PDF; fields sync as `s.lopa.*`, shared by all trips. Replaces the 4-seat Google example.
- v0.32 (30-Dec-2026): the "no expiration date yet" line names the items; tapping one opens it at its date.
- v0.31 (30-Dec-2026): a page left open checks for a newer version (at most every 10 minutes while in view), keeps it as the offline copy, and offers "New version: tap to load it".
- v0.30 (30-Dec-2026): PDF keeps line breaks in notes (they printed as ?); the From Canada timing on Contact US CBP shows only with Canada on.
- v0.29 (30-Dec-2026): Get Dog Certificate names Mexico as the government.
- v0.28 (30-Dec-2026): Dog lines corrected from USDA's live pages: a SENASICA-authorized private vet (MVRA) can sign the certificate for the return, with the official list linked; the exam before Mexico links USDA's form.
- v0.27 (30-Dec-2026): Dog Vaccination Records in the binder when Dog is on: one check and one (earliest) expiration date for all dogs.
- 30-Dec-2026, server only: 60 sign-in emails a day (was 40), 20 expiration emails (was 40).
- v0.26 (30-Dec-2026): On the Control Panel (v1.71, beta test): full All Apps nav, shared full-screen helper; the offline worker registers only on this app's own address.
- v0.25 (30-Dec-2026): A binder check doesn't count for a trip the item won't last through (worked out per trip, nothing is erased). After a renewal, the item asks to be checked again.
- v0.24 (30-Dec-2026): Passport Expiration in the binder, one date each for pilot and copilot.
- v0.23 (30-Dec-2026): Saved trips: each keeps its own dates, buttons, checks and notes; the binder, hidden lines and own items are shared. Binder items that run out before the open trip ends are listed under its dates and emailed once to signed-in users (op=flags).
- v0.22 (30-Dec-2026): Check Your Airfields has an Emergency strips checkbox.
- v0.21 (30-Dec-2026): Check Your Airfields also covers emergency strips, with a second link to Planning Emergency Airstrips in Mexico.
- v0.20 (30-Dec-2026): While signed out, the sign-in line at the top is amber; signed in, it stays quiet.
- v0.19 (29-Dec-2026): Day before departure is now Day before departing the US.
- v0.18 (29-Dec-2026): Day's Flight Schedule is the first line in both flight sections: the filings below it need its times.
- v0.17 (29-Dec-2026): Day's Flight Schedule shows for Canada too.
- v0.16 (29-Dec-2026): Day's Flight Schedule also in Before you return, now titled Before you return to the US.
- v0.15 (29-Dec-2026): Canada reviewed against Transport Canada TP 15048, CBSA, USDA and AOPA. Warns that Canada doesn't accept BasicMed; new Canada lines for the FAA medical, ADS-B, experimental validation, AOE hours, rabies certificate and survival kit; radio license, operator permit and operating limitations shown as required in Canada; VFR plans; stay aboard until CBSA clears you.
- v0.14 (29-Dec-2026): Activate DVFR Outbound is its own line again, last in Day before departure; the other is now Activate DVFR Return.
- v0.13 (29-Dec-2026): Departure day section removed. Outbound Activate DVFR folded into File Flight Plan Outbound; Show Distant Traffic follows Activate DVFR in Before you return; Report Canada Arrival follows Call Canada CBSA. Own items added to Departure day show in Before you return.
- v0.12 (29-Dec-2026): Save Mexico eAPIS Emails: archived in the email app, not the cloud folder.
- v0.11 (29-Dec-2026): Pre-fill Paper Plans dropped, with its Flights within Mexico setup pill; AOE layout points to the new slides; Baja example spreadsheet link dropped (Day's Flight Schedule app replaces it).
- v0.10 (29-Dec-2026): Contact US CBP, with a US AOE field (shared airport field) that opens that airport's CBP fact sheet; Permission received; phone numbers dropped.
- v0.9 (29-Dec-2026): Day's Flight Schedule links to the app; Save Mexico eAPIS Emails (cloud folder); the two paper flight plan lines merged, optional.
- v0.8 (29-Dec-2026): Check Your Airfields (license and pre-fly, in Mexican Airstrips); Contact Airport of Entry with two links; Confirmation received; AFAC packages a day or two ahead, outbound moved to the day before.
- v0.7 (29-Dec-2026): Pilot Medical changes with the BasicMed pill (next action due: course or exam, whichever is first); month-end hint for a medical certificate; own Binder items can have an expiration date.
- v0.6 (29-Dec-2026): expiration dates on owner's letter, radio station license and flight review (per pilot; 14 CFR 61.56); operator permit good for life; details behind the chevron smaller, softer, not bold; wrapped tags line up.
- v0.5 (29-Dec-2026): "stored in cloud folder" tag (no paper copy needed) on insurance policy, flight manual, noise certificate, BasicMed document and the full logbook, separate from "rarely asked for"; ELT registration expiration (NOAA, every 2 years).
- v0.4 (29-Dec-2026): public beta. The folded Binder bar says Start here / Open to get started (Open to continue once begun).
- v0.3 (29-Dec-2026): Binder moved to the top under a reverse-amber bar; its checks survive a new trip; expiration dates (AIU, medical, registration, insurance, CBP decal) flagged when they run out before the trip ends; cloud folder link. Trip papers moved to the trip steps. Slate background for Binder and Bring onboard. Shared colors, shadow and buttons matched to App Conventions §3.
  Exception to App Conventions §8: this app has a service worker, because a checklist has to open on a ramp with no signal. When it goes on the Control Panel full screen, the worker must not run under the Control Panel's address.
- v0.2 (29-Dec-2026): every line is a 2 to 4 word title and a one-line description, details behind the chevron (gray when there's only a note box); Canada-to-US call folded into Call US CBP.
- v0.1 (29-Dec-2026): first preview.
