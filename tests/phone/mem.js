const {chromium}=require('/opt/node22/lib/node_modules/playwright');const port=process.argv[2]||8123,k=process.argv[3]||24;
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server','--enable-precise-memory-info','--js-flags=--expose-gc']});const c=await b.newContext({viewport:{width:852,height:393},deviceScaleFactor:3,isMobile:true,hasTouch:true}),g=await c.newPage();
g.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));g.on('console',m=>/error|warn/.test(m.type())&&!/ERR_FAILED/.test(m.text())&&console.log(m.text().slice(0,300)));
await c.route(/cdn\.jsdelivr\.net/,r=>r.fulfill({path:'/tmp/lib/package/build/three.module.js',contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));await c.route(/fonts\.g/,r=>r.abort());
await g.addInitScript({path:__dirname+'/gpu.js'});await g.addInitScript(()=>{window.__h=0;setInterval(()=>window.__h=Math.max(window.__h,performance.memory.usedJSHeapSize),20)});
const snap=async n=>{const r=await g.evaluate(async k=>{const p=__h;gc();await new Promise(r=>setTimeout(r,200));gc();return{heapPeak:p/1048576|0,heap:performance.memory.usedJSHeapSize/1048576|0,prog:game.renderer.info.programs.length,...__L(k)}},+k);console.log(n,JSON.stringify(r,null,process.argv[4]?1:0))};
const t=Date.now();await g.goto(`http://localhost:${port}/`);await g.waitForFunction('!document.getElementById("start").disabled',null,{timeout:120000});await g.evaluate(()=>{game.stop()});console.log('load',Date.now()-t);await snap('ready');
await g.evaluate(()=>{const c=document.querySelectorAll('#carsT button, #carsT [role=button]');game.setRide('cayman');game.render(.016)});await snap('cayman');
await g.evaluate(()=>{document.getElementById('start').click();for(let i=0;i<30;i++)game.tick(1/60);game.render(.016)});await snap('drive');
await b.close()})()
