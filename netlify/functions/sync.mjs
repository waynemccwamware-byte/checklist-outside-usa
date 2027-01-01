// netlify/functions/sync.mjs: email sign-in and one synced checklist per account. Dependency-free on purpose.
// Copied from Day's Flight Schedule V7.13 (App Conventions §8d); its old sync codes and mailbox are left out.
//   POST ?op=signin {email} · verify {email,otp}|{id,lt} · waiting {rid} · sync {doc} · flags {trip,dep,ret,items,none} · me · signout · delete
// Netlify Blobs store `checklist-outside-usa`. Env (Functions scope, secret): RESEND_API_KEY. Optional SYNC_FROM.

const STORE_NAME = 'checklist-outside-usa';
const MAX_BODY = 1024 * 1024, MAX_KEYS = 8000;
const SIGNIN_MIN = 30, SIGNIN_TRIES = 5, SIGNIN_GAP_S = 60, SIGNIN_DAY = 60, FLAGS_USER_DAY = 5, FLAGS_DAY = 20;   // 80 a day in all: Resend's free plan allows 100 across every GeezerGeek app
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/;
const ID_RE = /^[a-z0-9]{16}$/;

const env = k => (globalThis.Netlify ? Netlify.env.get(k) : process.env[k]);

// ---------------------------------------------------------------- Blobs
// Same source the @netlify/blobs client reads (getEnvironmentContext): base64 JSON.
function blobsContext() {
  const raw = globalThis.netlifyBlobsContext
    || (globalThis.Netlify && globalThis.Netlify.env && globalThis.Netlify.env.get('NETLIFY_BLOBS_CONTEXT'))
    || (typeof process !== 'undefined' && process.env ? process.env.NETLIFY_BLOBS_CONTEXT : '');
  if (typeof raw !== 'string' || !raw) return {};
  try { return JSON.parse(Buffer.from(raw, 'base64').toString('utf8')); } catch (e) { return {}; }
}
function blobs(context) {
  const ctx = blobsContext();
  if (!ctx.siteID && context && context.site && context.site.id) ctx.siteID = context.site.id;
  const ok = !!(ctx.siteID && ctx.token && ctx.edgeURL);
  const strong = !!ctx.uncachedEdgeURL;
  const url = (base, key) => new URL(`/${ctx.siteID}/${STORE_NAME}/${key.includes('/') ? encodeURIComponent(key) : key}`, base).toString();
  const auth = { authorization: `Bearer ${ctx.token}` };
  return {
    ok, strong,
    async getText(key) {
      const r = await fetch(url(ctx.uncachedEdgeURL || ctx.edgeURL, key), { headers: auth });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Blobs GET failed (HTTP ${r.status})`);
      return r.text();
    },
    async get(key) {
      const t = await this.getText(key);
      if (t === null) return null;
      try { return JSON.parse(t); } catch (e) { return null; }
    },
    async set(key, value) {
      const r = await fetch(url(ctx.edgeURL, key), { method: 'PUT', headers: { ...auth, 'content-type': 'text/plain' }, body: JSON.stringify(value) });
      if (!r.ok) throw new Error(`Blobs PUT failed (HTTP ${r.status})`);
    },
    async del(key) {
      const r = await fetch(url(ctx.edgeURL, key), { method: 'DELETE', headers: auth });
      if (!r.ok && r.status !== 404) throw new Error(`Blobs DELETE failed (HTTP ${r.status})`);
    },
  };
}

// ---------------------------------------------------------------- helpers
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const rnd = (n, a = 'abcdefghijkmnpqrstuvwxyz23456789') => { const b = new Uint8Array(n); crypto.getRandomValues(b); return [...b].map(x => a[x % a.length]).join(''); };
const otp6 = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return String(b[0] % 1e6).padStart(6, '0'); };
const norm = e => String(e || '').trim().toLowerCase();

async function sendEmail(to, subject, text) {
  const k = env('RESEND_API_KEY');
  if (!k) return { ok: false, why: 'Email sending is not set up on this site yet (RESEND_API_KEY).' };
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env('SYNC_FROM') || "GeezerGeek Checklist <checklist@alerts.wamware.com>", to: [to], subject: String(subject).slice(0, 200), text }),
  });
  let why = '';
  if (!r.ok) { try { why = (await r.json()).message || ''; } catch (e) { /* ignore */ } }
  return { ok: r.ok, status: r.status, why };
}

// the user's layer: key -> {v,t}; newest wins key by key (src/merge.js, kept identical to the page's by tools/build.py)
//MERGE-START
function merge(a,b){const o={...a};for(const k in b){const x=o[k],y=b[k];if(!y||typeof y.t!=='number')continue;if(!x||(k==='first'?y.v<x.v:y.t>x.t))o[k]=y}for(const k in o){const m=/^t\.([a-z0-9]+)\./.exec(k);if(m&&o['tr.'+m[1]]&&o['tr.'+m[1]].v===null)delete o[k]}return o}
//MERGE-END
// t.<trip>.<key> = a later trip's own keys; tr.<trip> = when it was made, null = deleted
const KEY_RE = /^(first|trip|tr\.[a-z0-9]{1,12}|(t\.[a-z0-9]{6,12}\.)?[schne]\.[a-z0-9.-]{1,40}|u\.[a-z0-9]{6,20}|[chn]\.u\.[a-z0-9]{6,20}(\.x)?)$/;
// the two values that are lists of e-Binder file names (src/add.js): s.bn.ls {t,f:[[name,line,box]]}, s.bn.add [[name,line,box,t]]
const fileRow = n => x => Array.isArray(x) && x.length === n && x.slice(0, 3).every(s => typeof s === 'string') && (n < 4 || Number.isFinite(x[3])) ? [x[0].slice(0, 255), x[1].slice(0, 40), x[2].slice(0, 10), ...x.slice(3)] : null;
function fileList(k, v) {
  if (k === 's.bn.add') return Array.isArray(v) ? v.slice(0, 100).map(fileRow(4)).filter(Boolean) : null;
  return Number.isFinite(v.t) && Array.isArray(v.f) ? { t: v.t, f: v.f.slice(0, 300).map(fileRow(3)).filter(Boolean) } : null;
}
function cleanDoc(d) {
  const out = {}, max = Date.now() + 5 * 60e3;
  if (!d || typeof d !== 'object') return out;
  for (const k of Object.keys(d).slice(0, MAX_KEYS)) {
    const x = d[k];
    if (!KEY_RE.test(k) || !x || typeof x.t !== 'number' || !isFinite(x.t)) continue;
    let v = x.v;
    if (typeof v === 'string') v = v.slice(0, 500);
    else if (v && typeof v === 'object' && /^s\.bn\.(ls|add)$/.test(k)) { v = fileList(k, v); if (!v) continue; }
    else if (v && typeof v === 'object') { if (!k.startsWith('u.')) continue; v = { t: String(v.t || '').slice(0, 120), p: String(v.p || '').slice(0, 10) }; }
    else if (v !== null && typeof v !== 'number' && typeof v !== 'boolean') continue;
    out[k] = { v, t: Math.min(x.t, max) };
  }
  return out;
}

async function newSession(B, id) {
  const tok = rnd(32);
  const s = (await B.get('sess/' + id)) || { h: [] };
  s.h = [{ h: await sha(tok), at: new Date().toISOString() }, ...(s.h || [])].slice(0, 20);
  await B.set('sess/' + id, s);
  return `${id}.${tok}`;
}
async function fromSession(B, req) {
  const m = /^([a-z0-9]{16})\.([a-z0-9]{32})$/.exec(String(req.headers.get('x-session') || ''));
  if (!m) return null;
  const s = await B.get('sess/' + m[1]);
  const h = await sha(m[2]);
  if (!s || !(s.h || []).some(x => x.h === h)) return null;
  const u = await B.get('user/' + m[1]);
  return u ? { u, id: m[1], h } : null;
}

// ---------------------------------------------------------------- handler
export default async (req, context) => {
  const B = blobs(context);
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'x-blobs-read': B.strong ? 'strong' : 'eventual' };
  const reply = (status, obj) => new Response(JSON.stringify(obj), { status, headers });
  const url = new URL(req.url);
  const op = url.searchParams.get('op') || '';
  if (!B.ok) return reply(503, { error: 'Blobs context unavailable in this function' });

  try {
    let body = {};
    if (req.method === 'POST') {
      const raw = await req.text();
      if (raw.length > MAX_BODY) return reply(413, { error: 'too large' });
      try { body = raw ? JSON.parse(raw) : {}; } catch (e) { return reply(400, { error: 'bad JSON' }); }
    }

    // ---- sign-in ----
    if (op === 'signin' && req.method === 'POST') {
      const rawEmail = String(body.email || '').trim(), e = norm(rawEmail);
      if (!EMAIL_RE.test(e)) return reply(400, { error: 'That isn’t an email address.' });
      if (!env('RESEND_API_KEY')) return reply(503, { error: 'Email sending is not set up on this site yet.' });
      const eh = await sha(e), day = new Date().toISOString().slice(0, 10);
      const rl = (await B.get('signin-limits')) || {};
      if (rl.day !== day) { rl.day = day; rl.n = 0; rl.last = {}; }
      if (rl.last[eh] && Date.now() - rl.last[eh] < SIGNIN_GAP_S * 1e3) return reply(429, { error: 'We just sent one. Check your inbox (and spam), or wait a minute to send another.' });
      if (rl.n >= SIGNIN_DAY) return reply(429, { error: 'Too many sign-in emails today. Try again tomorrow.' });
      rl.last[eh] = Date.now(); rl.n++;
      await B.set('signin-limits', rl);
      const index = (await B.get('emails')) || {};
      let u = index[eh] ? await B.get('user/' + index[eh]) : null;
      if (!u) {
        u = { id: rnd(16), email: rawEmail, created: new Date().toISOString() };
        index[eh] = u.id;
        await B.set('emails', index);
      }
      const code = otp6(), lt = rnd(24), rid = rnd(32);
      if (u.signin && u.signin.rid) await B.del('req/' + u.signin.rid).catch(() => {});
      u.signin = { oh: await sha(code), lh: await sha(lt), exp: Date.now() + SIGNIN_MIN * 60e3, tries: 0, rid };
      await B.set('req/' + rid, { id: u.id, exp: u.signin.exp, ok: false });
      await B.set('user/' + u.id, u);
      const link = `${url.origin}/#s=${u.id}.${lt}`;   // a deploy preview links to itself
      const r = await sendEmail(u.email, `Sign in to your flying checklist (code ${code})`,
        `Tap to sign in:\n${link}\n\nThe page where you asked signs itself in, whichever browser this link opens in. The link works for ${SIGNIN_MIN} minutes.\n\nOr type this code on that page: ${code}\n\nIf you didn't ask for this, ignore this email; nothing changes.\n\n--\nChecklist for Flying Outside the USA (GeezerGeek Pilot)`);
      if (!r.ok) return reply(502, { error: 'The email didn’t go out: ' + (r.why || 'HTTP ' + r.status) });
      return reply(200, { ok: true, minutes: SIGNIN_MIN, rid });
    }

    if (op === 'verify' && req.method === 'POST') {
      let u = null;
      if (body.email != null) {
        const index = (await B.get('emails')) || {};
        const id = index[await sha(norm(body.email))];
        u = id ? await B.get('user/' + id) : null;
        const s = u && u.signin;
        if (!s || Date.now() > s.exp || s.tries >= SIGNIN_TRIES) return reply(400, { error: 'That code has expired. Send a new one.' });
        if (s.oh !== await sha(String(body.otp || '').replace(/\D/g, ''))) {
          s.tries++; await B.set('user/' + u.id, u);
          return reply(400, { error: s.tries >= SIGNIN_TRIES ? 'Too many wrong codes. Send a new one.' : 'That code isn’t right. Check the newest email.' });
        }
      } else {
        const id = String(body.id || '');
        u = ID_RE.test(id) ? await B.get('user/' + id) : null;
        if (!(u && body.lt && u.signin && Date.now() <= u.signin.exp && u.signin.lh === await sha(String(body.lt))))
          return reply(400, { error: 'That link has expired or was replaced by a newer one. Enter your email to get a new one.' });
      }
      if (u.signin && u.signin.rid) {
        const rq = await B.get('req/' + u.signin.rid);
        if (rq) await B.set('req/' + u.signin.rid, { ...rq, ok: true });
      }
      delete u.signin;
      await B.set('user/' + u.id, u);
      return reply(200, { email: u.email, session: await newSession(B, u.id) });
    }

    if (op === 'waiting' && req.method === 'POST') {
      const rid = String(body.rid || '');
      if (!/^[a-z0-9]{32}$/.test(rid)) return reply(400, { error: 'Bad request' });
      const rq = await B.get('req/' + rid);
      if (!rq || Date.now() > rq.exp) return reply(410, { error: 'That sign-in request has expired. Send a new code.' });
      if (!rq.ok) return reply(200, { waiting: true });
      await B.del('req/' + rid);
      const u = await B.get('user/' + rq.id);
      if (!u) return reply(410, { error: 'Account not found' });
      return reply(200, { email: u.email, session: await newSession(B, u.id) });
    }

    // ---- everything below needs a session ----
    const S = await fromSession(B, req);
    if (!S) return reply(401, { error: 'Signed out. Enter your email to sign in.' });
    const { u, id } = S;

    if (op === 'sync' && req.method === 'POST') {
      const doc = merge(cleanDoc(await B.get('list/' + id)), cleanDoc(body.doc));
      await B.set('list/' + id, doc);
      return reply(200, { doc, email: u.email });
    }

    // what runs out before a trip ends: emailed only to the account's own address, once for each item and date in a trip
    if (op === 'flags' && req.method === 'POST') {
      const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, clean = s => String(s || '').replace(/[\x00-\x1f<>]|:\/\//g, ' ').slice(0, 130).trim();
      const dmy = s => { const [y, m, d] = s.split('-'); return `${d}-${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]}-${y}`; };
      const trip = String(body.trip || ''), ret = String(body.ret || ''), dep = DAY.test(body.dep) ? body.dep : '';
      const items = (Array.isArray(body.items) ? body.items : []).slice(0, 40).filter(x => x && DAY.test(x.d) && clean(x.n)).map(x => ({ k: String(x.k).slice(0, 50) + '=' + x.d, n: clean(x.n), d: x.d, due: !!x.due }));
      const none = (Array.isArray(body.none) ? body.none : []).slice(0, 40).map(clean).filter(Boolean);
      if (!/^[a-z0-9]{1,12}$/.test(trip) || !DAY.test(ret) || !items.length) return reply(400, { error: 'Bad request' });
      const day = new Date().toISOString().slice(0, 10), f = (await B.get('flags/' + id)) || { trips: {} }, seen = f.trips[trip] || [];
      if (items.every(x => seen.includes(x.k))) return reply(200, { ok: true, sent: false });
      if (f.day !== day) { f.day = day; f.n = 0; }
      const all = (await B.get('flags-limits')) || {};
      if (all.day !== day) { all.day = day; all.n = 0; }
      if (f.n >= FLAGS_USER_DAY || all.n >= FLAGS_DAY) return reply(429, { error: 'Too many emails today.' });
      f.n++; all.n++; f.trips[trip] = [...new Set([...seen, ...items.map(x => x.k)])].slice(-200);
      const ids = Object.keys(f.trips); if (ids.length > 60) delete f.trips[ids[0]];
      await B.set('flags/' + id, f); await B.set('flags-limits', all);
      const when = dep && dep !== ret ? `${dmy(dep)} to ${dmy(ret)}` : dmy(ret), one = items.length === 1;
      const r = await sendEmail(u.email, `${one ? '1 e-Binder item runs' : items.length + ' e-Binder items run'} out before your trip ends (${when})`,
        `Your trip: ${when}\n\nThese run out before it ends:\n${items.sort((a, b) => a.d < b.d ? -1 : 1).map(x => `- ${x.n}: ${x.d < day ? (x.due ? 'was due' : 'expired') : (x.due ? 'due' : 'expires')} ${dmy(x.d)}`).join('\n')}\n${none.length ? `\nNot checked, because no expiration date is entered:\n${none.map(x => '- ' + x).join('\n')}\n` : ''}\nOpen your checklist: ${url.origin}/\n\nYou get this once for each item, when you set a trip's dates or change an expiration date.\n\n--\nChecklist for Flying Outside the USA (GeezerGeek Pilot)`);
      if (!r.ok) { f.trips[trip] = seen; await B.set('flags/' + id, f); return reply(502, { error: 'The email didn’t go out: ' + (r.why || 'HTTP ' + r.status) }); }
      return reply(200, { ok: true, sent: true });
    }

    if (op === 'me') return reply(200, { email: u.email });

    if (op === 'signout' && req.method === 'POST') {
      const s = (await B.get('sess/' + id)) || { h: [] };
      s.h = (s.h || []).filter(x => x.h !== S.h);
      await B.set('sess/' + id, s);
      return reply(200, { ok: true });
    }

    if (op === 'delete' && req.method === 'POST') {
      for (const k of ['list/', 'sess/', 'flags/', 'user/']) await B.del(k + id);
      const index = (await B.get('emails')) || {};
      delete index[await sha(norm(u.email))];
      await B.set('emails', index);
      return reply(200, { ok: true });
    }

    return reply(400, { error: 'Unknown request' });
  } catch (err) {
    return reply(502, { error: err.message });
  }
};
