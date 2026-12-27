const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']});const g=await b.newPage({viewport:{width:800,height:450}});const t0=Date.now(),T=()=>((Date.now()-t0)/1000).toFixed(1);
g.on('console',m=>console.log(T(),m.type(),m.text().slice(0,500)));g.on('pageerror',e=>console.log('ERR',e.stack.slice(0,700)));
await g.route(/cdn\.jsdelivr\.net/,r=>r.fulfill({path:'node_modules/three/build/three.module.js',contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));await g.route(/fonts\.g/,r=>r.abort());
await g.addInitScript(()=>{addEventListener('DOMContentLoaded',()=>{new MutationObserver(()=>console.log('UI',document.getElementById('start').textContent)).observe(document.getElementById('start'),{childList:true})})});
const cdp=await g.context().newCDPSession(g);await cdp.send('Debugger.enable');cdp.on('Debugger.paused',e=>{console.log(T(),'STACK',e.callFrames.slice(0,6).map(f=>f.functionName+'@'+f.url.split('/').pop()+':'+f.location.lineNumber).join(' < '));cdp.send('Debugger.resume')});
await g.goto('http://localhost:8123/',{waitUntil:'commit'});for(let i=0;i<7;i++){await new Promise(r=>setTimeout(r,5000));cdp.send('Debugger.pause')}
await new Promise(r=>setTimeout(r,500));process.exit()})()
