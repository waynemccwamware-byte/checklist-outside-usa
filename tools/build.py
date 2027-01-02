#!/usr/bin/env python3
"""python3 tools/build.py <control-panel>/tools/ggp-footer/ggp_footer.py : src/ -> site/index.html, and merge() into the function."""
import importlib.util,re,sys
from pathlib import Path
R=Path(__file__).resolve().parent.parent; r=lambda f:(R/'src'/f).read_text()
ids=re.findall(r"\{id:'([^']+)',(?:p|cd|need|cn|day):",r('list.js')); assert len(ids)==len(set(ids)),'duplicate item id'
t=r('tpl.html').replace('/*APP*/',r('list.js')+r('app.js').replace('//MERGE',r('merge.js')).replace('//PDF',r('pdf.js')).replace('//LOPA',r('lopa.js')+r('forms.js')+r('pkg.js')+r('bind.js')+r('add.js')+r('mail.js')+r('fp.js')+r('gs.js')))
s=importlib.util.spec_from_file_location('f',sys.argv[1]); f=importlib.util.module_from_spec(s); s.loader.exec_module(f)
w=f.render(dict(key='checklist-outside-usa',file='site/index.html',label='Checklist for Flying Outside the USA'))
for k,rx in f.BLOCKS:
    assert len(rx.findall(t))==1,k; t=rx.sub(lambda m:w[k],t,count=1)
(R/'site/index.html').write_text(t)
p=R/'netlify/functions/sync.mjs'; m=p.read_text()
p.write_text(re.sub(r'//MERGE-START\n.*?//MERGE-END',lambda _:'//MERGE-START\n'+r('merge.js')+'//MERGE-END',m,flags=re.S)); print('built',len(t),len(ids),'items')
