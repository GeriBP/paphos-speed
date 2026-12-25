const {chromium}=require('/opt/node22/lib/node_modules/playwright');
module.exports=async(o={})=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']});const c=await b.newContext({viewport:{width:1100,height:640},...o});const g=await c.newPage();
g.on('console',m=>{if(m.type()=='error'||/THREE/.test(m.text()))console.log(m.type(),m.text().slice(0,900))});g.on('console',m=>{if(/ReferenceError|TypeError|SyntaxError/.test(m.text())){console.log('boot failed');process.exit(2)}});g.on('pageerror',e=>console.log('ERR',e.stack.slice(0,700)));
await c.route(/cdn\.jsdelivr\.net/,r=>r.fulfill({path:'/tmp/lib/package/build/three.module.js',contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));await c.route(/fonts\.g/,r=>r.abort());
await g.goto('http://localhost:8123/');await g.waitForFunction('!document.getElementById("start").disabled',null,{timeout:45000});await g.evaluate(()=>game.stop());
g.shot=async(n)=>{await g.evaluate(()=>{game.render(.016)});await g.screenshot({path:`/tmp/work/${n}.jpg`,type:'jpeg',quality:85})};return{b,g}}
