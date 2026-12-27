const http=require('http'),fs=require('fs'),p=require('path');const [,,root,port]=process.argv;
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u=='/')u='/index.html';if(u=='/log'){console.log(q.url);return r.end()}const f=u.startsWith('/three/')?'node_modules/three/build/'+p.basename(u):root+p.normalize(u);
fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css'}[p.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(d)})}).listen(+port)
