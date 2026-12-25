const fs=require('fs');(async()=>{const{b,g}=await require('./lib')({viewport:{width:1040,height:620}});await g.evaluate(()=>{document.getElementById('start').click();game.renderer.setPixelRatio(1)});
for(const[x,z]of[[430,1800],[-250,1290],[-548,1021],[318,1700]])console.log(x,z,await g.evaluate(([x,z])=>{const G=game,R=G.renderer;G.jump(x,z);for(let i=0;i<20;i++)G.tick(1/60);G.render(.02);R.info.autoReset=false;R.info.reset();G.render(.02);const o=R.info.render.calls+' calls '+(R.info.render.triangles/1e6).toFixed(2)+'M tris';R.info.autoReset=true;return o},[x,z]));
await b.close()})()
