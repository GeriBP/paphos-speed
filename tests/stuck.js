(async()=>{const{b,g}=await require('./lib')({viewport:{width:320,height:180}});await g.evaluate(()=>document.getElementById('start').click());
console.log(JSON.stringify(await g.evaluate(async()=>{const w=await import('./world.js');const P=await import('./physics.js');const o={wall:[],spin:[]};
// walls on challenge routes
for(const c of game.CH){game.chRoute(c);let n=0,ex=[];for(let d=0;d<c.len;d+=2){const p=w.cut(c.pts,c.cum,0,d+.1).pop();if(w.hitWalls(p[0],p[1],1.2)){n++;if(ex.length<4)ex.push(p.map(Math.round))}}o.wall.push([c.id,n,JSON.stringify(ex)])}
// all drivable edges with walls on the centre line
let bad=0,tot=0;const cl={};for(const e of game.W.edges){if(e.c>6)continue;for(let d=1;d<e.len;d+=3){tot++;const p=w.cut(e.p,e.cum,0,d).pop();if(w.hitWalls(p[0],p[1],.9)){bad++;cl[e.c]=(cl[e.c]||0)+1}}}o.bad=[bad,tot,cl];
const q=P.newState('sti',0,0,0);const W=game.W,sv=[W.x0,W.x1,W.z0,W.z1];W.rooms=null;W.x0=W.z0=-1e9;W.x1=W.z1=1e9;q.x=q.z=1e5;q.onRoad=true;q.wz=-60/3.6;for(let i=0;i<240;i++){P.step(q,{steer:1,gas:.4,brake:0,hand:0},1/120);if(i%30==0){const fx=-Math.sin(q.th),fz=-Math.cos(q.th),vx=q.wx*fx+q.wz*fz,vy=-q.wx*Math.cos(q.th)+q.wz*Math.sin(q.th);o.spin.push([(Math.atan2(vy,vx)*57).toFixed(0),q.r.toFixed(2),q.steer.toFixed(2),(q.speed*3.6).toFixed(0)].join('/'))}}[W.x0,W.x1,W.z0,W.z1]=sv;return o})));await b.close()})()
