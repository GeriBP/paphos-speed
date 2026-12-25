// look at chosen spots: [name,x,z,yaw,pitch,eyeHeight,time]; without yaw: the chase camera
const fs=require('fs');(async()=>{const{b,g}=await require('./lib')({viewport:{width:1600,height:900}});await g.evaluate(()=>{document.getElementById('start').click();game.renderer.setPixelRatio(1)});const V=JSON.parse(process.argv[2]);
for(const v of V){const t0=Date.now();const d=await g.evaluate(([n,x,z,yaw,p,h,t])=>{if(t)game.setTime(t);const G=game;G.jump(x,z);for(let i=0;i<20;i++)G.tick(1/60);const r=G.renderer.render.bind(G.renderer);
if(h){const c=G.cam;G.renderer.render=(s,cam)=>{c.position.set(x,G.W.gh(x,z)+h,z);c.rotation.set(p,yaw,0,'YXZ');c.fov=62;c.updateProjectionMatrix();c.updateMatrixWorld();if(G.me)G.me.g.visible=false;r(s,cam)}}
for(let i=0;i<8&&G.signs;i++)G.signs.update(x,z);G.render(.05);const u=G.renderer.domElement.toDataURL('image/jpeg',.88);G.renderer.render=r;if(G.me)G.me.g.visible=true;return u},v);fs.writeFileSync('/tmp/work/'+v[0]+'.jpg',Buffer.from(d.split(',')[1],'base64'));console.log(v[0],Date.now()-t0+'ms',await g.evaluate(()=>{const i=game.renderer.info.render;return i.calls+' calls '+i.triangles+' tris'}))}
await b.close()})()
