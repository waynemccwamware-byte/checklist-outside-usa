# Checklist for Flying Outside the USA
GeezerGeek Pilot app (public beta by direct link, not yet on the Control Panel). Replaces Wayne's Google Form of the same name. https://checklist-outside-usa.netlify.app

- `src/list.js`: the master checklist and disclaimers. Read the rules at its top before editing: item ids are permanent; raise `rev` only when a requirement changes.
- `src/app.js`, `src/pdf.js` (binder PDF), `src/merge.js` (shared with the server), `src/tpl.html`.
- `python3 tools/build.py <control-panel>/tools/ggp-footer/ggp_footer.py` writes `site/index.html` and copies merge() into the function.
- `python3 tools/test.py` runs the app and the App Conventions §8d sign-in paths against the real function with a fake mailbox.
- `netlify/functions/sync.mjs`: email sign-in and sync, dependency-free, copied from Day's Flight Schedule. Netlify Blobs store `checklist-outside-usa`. Env (Functions scope, secret): `RESEND_API_KEY`.
- `site/sw.js`: offline copy (network first). `site/jspdf-2.5.1.min.js` is served locally so the PDF works offline.

## Versions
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
