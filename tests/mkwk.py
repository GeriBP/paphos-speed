# makes index-wk.html (test page for wk.js) from the current index.html. args: folder
import sys,re
d=sys.argv[1]; s=open(d+'/index.html').read()
s=s.replace('<head>',"<head><script>addEventListener('error',e=>window.__err=(e.message||'load')+' '+(e.filename||''));addEventListener('unhandledrejection',e=>window.__err=String(e.reason))</script>",1)
s=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>\n','',s); s=s.replace('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js','/three/three.module.js')
open(d+'/index-wk.html','w').write(s)
