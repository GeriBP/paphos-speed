const http=require('http'),fs=require('fs'),p=require('path');
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u=='/')u='/index.html';const f=u.startsWith('/three/')?'/tmp/lib/package/build/'+p.basename(u):'/tmp/work/site'+p.normalize(u);
fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css'}[p.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(8123)
