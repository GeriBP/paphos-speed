(async()=>{const t0=Date.now(),{b,g}=await require('./lib')();console.log('boot',Date.now()-t0);await g.shot('s_title');
await g.evaluate(()=>document.getElementById('start').click());
const r=await g.evaluate(()=>{const o=[];const s=game.me.s;for(let i=0;i<30;i++)game.tick(1/60);game.keys.KeyW=true;for(let i=0;i<90;i++)game.tick(1/60);game.keys.KeyW=false;o.push(s.x,s.z,s.speed*3.6);game.hud(1);game.camera(1);const i=game.renderer.info;return {o,ch:game.CH.map(c=>{game.chRoute(c);return[c.n,Math.round(c.len),c.gold,c.pts.length]}),shop:[game.shop.x,game.shop.z]}});console.log(JSON.stringify(r));
await g.shot('s_drive');console.log(JSON.stringify(await g.evaluate(()=>game.renderer.info.render)));await b.close()})()
