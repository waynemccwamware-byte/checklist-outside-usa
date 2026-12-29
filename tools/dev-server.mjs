// Local test server: site/ + the real sync function, an in-memory blob store and a fake mailbox. node tools/dev-server.mjs [port]
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const R=path.resolve(import.meta.dirname,'..'),P=+process.argv[2]||8899,store=new Map(),mail=[];let failWaiting=0;
process.env.RESEND_API_KEY='test';process.env.NETLIFY_BLOBS_CONTEXT=Buffer.from(JSON.stringify({siteID:'s',token:'t',edgeURL:'http://blobs.test',uncachedEdgeURL:'http://blobs.test'})).toString('base64');
globalThis.fetch=async(u,o={})=>{u=String(u);
  if(u.startsWith('https://api.resend.com')){mail.push(JSON.parse(o.body));return new Response('{}')}
  const m=o.method||'GET';if(m==='PUT'){store.set(u,o.body);return new Response('')}if(m==='DELETE'){store.delete(u);return new Response(null,{status:204})}
  return store.has(u)?new Response(store.get(u)):new Response('',{status:404})};
const fn=(await import(R+'/netlify/functions/sync.mjs')).default;
http.createServer(async(q,s)=>{const u=new URL(q.url,'http://localhost:'+P);
  if(u.pathname==='/_t'){if(u.searchParams.has('fail'))failWaiting=+u.searchParams.get('fail');if(u.searchParams.has('nolimit'))for(const k of store.keys())if(k.includes('signin-limits'))store.delete(k);if(u.searchParams.has('dropreq'))for(const k of store.keys())if(k.includes('req%2F'))store.delete(k);return s.end(JSON.stringify(mail))}
  if(u.pathname.startsWith('/.netlify/')){let b='';for await(const c of q)b+=c;if(u.searchParams.get('op')==='waiting'&&failWaiting-->0){s.statusCode=500;return s.end('{}')}
    const r=await fn(new Request(u,{method:q.method,headers:q.headers,body:b||undefined}),{});s.writeHead(r.status,Object.fromEntries(r.headers));return s.end(await r.text())}
  const f=path.join(R,'site',u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)){s.statusCode=404;return s.end()}
  s.setHeader('content-type',f.endsWith('js')?'text/javascript':'text/html');s.end(fs.readFileSync(f))}).listen(P);
