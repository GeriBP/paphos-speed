// the speed effect: pictures at several speeds and cameras, on/off switch, same picture when slow. VW, VH for a phone.
(async()=>{const V=process.env.VW||'',{b,g}=await require('./lib')({viewport:{width:+V||1280,height:+process.env.VH||720},...(V?{hasTouch:true,isMobile:true}:{})});
await g.evaluate(()=>{document.getElementById('start').click();document.querySelector('#keys').style.opacity=0;const G=game;G.setGuide&&G.clearGuide();G.jump(3000,-1600);for(let i=0;i<30;i++)G.tick(1/60);
window.at=(kmh,n=0)=>{const s=G.me.s;s.wx=-Math.sin(s.th)*kmh/3.6;s.wz=-Math.cos(s.th)*kmh/3.6;s.vx=s.speed=kmh/3.6;for(let i=0;i<150;i++)G.camera(1/60);G.hud(1);G.render(.016)}});
const say=console.log,gl=()=>g.evaluate(()=>game.renderer.getContext().getError()),px=()=>g.evaluate(()=>{game.render(.0001);const c=document.createElement('canvas');c.width=160;c.height=90;const x=c.getContext('2d');x.drawImage(game.renderer.domElement,0,0,160,90);return[...x.getImageData(0,0,160,90).data]}),diff=(a,b)=>(a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length).toFixed(2);
for(const v of V?[190]:[60,130,200]){await g.evaluate(v=>at(v),v);await g.screenshot({path:`/tmp/work/${V}fx${v}.jpg`,type:'jpeg',quality:88})}
say('gl error',await gl());const on=await px();await g.evaluate(()=>{const o=document.getElementById('oRush');o.value='0';o.dispatchEvent(new Event('change'));at(game.me.s.speed*3.6)});await g.screenshot({path:`/tmp/work/${V}fxoff.jpg`,type:'jpeg',quality:88});const off=await px();say('fast, on against off',diff(on,off),'saved',await g.evaluate(()=>JSON.parse(localStorage.getItem('paphos-speed-1')).rush));
await g.evaluate(()=>at(60));const s0=await px();await g.evaluate(()=>{const o=document.getElementById('oRush');o.value='1';o.dispatchEvent(new Event('change'));at(60)});say('60 km/h, on against off (0 = nothing)',diff(await px(),s0));
if(!V){await g.evaluate(()=>{game.press('KeyC');at(200)});await g.screenshot({path:'/tmp/work/fxcock.jpg',type:'jpeg',quality:88})}
await b.close()})()
