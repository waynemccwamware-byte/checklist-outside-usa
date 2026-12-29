# Checklist for Flying Outside the USA
GeezerGeek Pilot app (preview, not yet on the Control Panel). Replaces Wayne's Google Form of the same name. https://checklist-outside-usa.netlify.app

- `src/list.js`: the master checklist and disclaimers. Read the rules at its top before editing: item ids are permanent; raise `rev` only when a requirement changes.
- `src/app.js`, `src/pdf.js` (binder PDF), `src/merge.js` (shared with the server), `src/tpl.html`.
- `python3 tools/build.py <control-panel>/tools/ggp-footer/ggp_footer.py` writes `site/index.html` and copies merge() into the function.
- `python3 tools/test.py` runs the app and the App Conventions §8d sign-in paths against the real function with a fake mailbox.
- `netlify/functions/sync.mjs`: email sign-in and sync, dependency-free, copied from Day's Flight Schedule. Netlify Blobs store `checklist-outside-usa`. Env (Functions scope, secret): `RESEND_API_KEY`.
- `site/sw.js`: offline copy (network first). `site/jspdf-2.5.1.min.js` is served locally so the PDF works offline.

## Versions
- v0.2 (29-Dec-2026): every line is a 2 to 4 word title and a one-line description, details behind the chevron (gray when there's only a note box); Canada-to-US call folded into Call US CBP.
- v0.1 (29-Dec-2026): first preview.
