// the garages: driving in and out, money, saved parts, and that the parts change the real driving
const ok=(n,v,x='')=>{console.log(v?'ok  ':'FAIL',n,x);if(!v)process.exitCode=1};
(async()=>{const{b,g}=await require('./lib')({viewport:{width:900,height:560}});{const c=await g.evaluate(()=>game.save.cash);ok('a new player gets the test money',c===300000,c)}
const r=await g.evaluate(async()=>{const o={},P=await import('./pits.js'),T=await import('./tune.js'),G=game;document.getElementById('start').click();G.save.traffic=0;for(const t of G.traffic)t.e=null;
 const run=(s,f)=>{for(let i=0;i<s*60;i++){f?.();G.tick(1/60)}},put=(x,z,th,v=0)=>Object.assign(G.me.s,{x,z,th,wx:-Math.sin(th)*v,wz:-Math.cos(th)*v,vx:v,speed:v,r:0,vy:0,spec:G.me.s.spec});
 o.pits=[];for(const p of P.PITS){const w=P.wayOut(p),[x,z]=P.world(p,0,1.2);put(x,z,w.th+Math.PI,6);let n=0;while(!G.openP&&n++<200){G.keys.KeyW=n<30;G.tick(1/60)}G.keys.KeyW=false;const open=G.openP,cars=G.cars.length;G.closeP();const s=G.me.s,at=P.local(p,s.x,s.z);run(.3);const again=G.openP;G.keys.KeyW=true;run(1.2);G.keys.KeyW=false;const out=P.local(p,s.x,s.z);o.pits.push([p.name,open,n,at.map(v=>+v.toFixed(1)),again,out[1]>1,+s.hit.toFixed(2)]);run(.2)}
 // walls hold
 {const p=P.PITS[1],w=P.wayOut(p),[x,z]=P.world(p,4.6,0);put(x,z,w.th+Math.PI,12);run(1);o.wall=P.local(p,G.me.s.x,G.me.s.z)[1]}
 // money
 const p=P.PITS[1];G.me.s.spec;G.tuner.open(G.me,p);const c0=G.save.cash;G.tuner.fit('eng',3);G.tuner.fit('eng',1);G.tuner.fit('eng',0);o.refund=G.save.cash===c0;G.save.cash=100;G.tuner.fit('tur',3);o.poor=[G.save.cash,G.tuner.state.t.tur];G.save.cash=c0;
 const line=()=>{const s=G.me.s;Object.assign(s,{nos:1,nosOn:0});let best=0;put(-1259+0,-2299,0);const e=G.W.edges.filter(e=>e.c<=2&&!e.deck).sort((a,b)=>{const d=q=>Math.hypot(q.p[0][0]-q.p.at(-1)[0],q.p[0][1]-q.p.at(-1)[1]);return d(b)-d(a)})[0],a=e.p[0],q=e.p.at(-1),d=Math.hypot(q[0]-a[0],q[1]-a[1]);const th=Math.atan2(-(q[0]-a[0]),-(q[1]-a[1]));Object.assign(s,{gear:0,rpm:900,boost:0});put(a[0]+(q[0]-a[0])*.1,a[1]+(q[1]-a[1])*.1,th);for(let i=0;i<4*120;i++)step(s);return s.speed*3.6};
 const Ph=await import('./physics.js'),inp={steer:0,gas:1,brake:0,hand:0,nos:0},step=s=>Ph.step(s,inp,1/120);G.closeP();o.v0=line();G.tuner.open(G.me,p);for(const[k,v]of[['eng',3],['tur',3],['gbx',3],['tyr',3],['nos',3],['wgt',3]]){G.save.cash=1e6;G.tuner.fit(k,v)}G.closeP();o.v1=line();inp.nos=1;o.v2=line();o.nosLeft=G.me.s.nos;o.al=G.me.s.spec.al;
 // the bottle fills up while driving
 inp.nos=0;const n0=G.me.s.nos;for(let i=0;i<600;i++)step(G.me.s);o.fill=G.me.s.nos-n0;
 // respawn, challenge and change of car keep the right numbers
 G.press('KeyR');o.keep=G.me.s.spec?.al;G.setRide('mx5');o.mx=G.me.s.spec.al===undefined||!G.me.s.spec.al;G.setRide('sti');o.back=G.me.s.spec.al;
 const c=G.save.cash;G.startChal(G.CH[0]);{const h=G.chal;h.cd=0;const w=P.wayOut(p),[x,z]=P.world(p,0,-7);put(x,z,w.th,0);G.tick(1/60);o.noOpen=G.openP;h.i=h.c.cps.length-1;const q=h.c.cps[h.i];h.t=5;put(q[0],q[1],0);G.tick(1/60);o.gold=G.save.cash-c;}
 G.press('KeyG');document.getElementById('pitJump').click();o.jump=G.openP;G.press('KeyM');o.stay=G.openP;G.press('Escape');o.esc=G.openP;
 // on foot nothing opens
 G.closeP();run(.2);G.me.s.speed=0;G.press('KeyF');Object.assign(G.foot,{x:p.x-p.n[0]*7,z:p.z-p.n[1]*7});run(.1);o.foot=[!!G.foot,G.openP];G.save.cash=987654;G.closeP();return o});
for(const q of r.pits)ok(q[0],q[1]==='tuneP'&&!q[4]&&q[5]&&q[6]<.3,JSON.stringify(q.slice(2)));
ok('front wall holds',r.wall>-3,r.wall.toFixed(1));ok('full refund',r.refund);ok('no money, no part',r.poor[0]===100&&r.poor[1]===0);
ok('faster with parts, faster still with nitrous',r.v1>r.v0*1.15&&r.v2>r.v1*1.05,[r.v0,r.v1,r.v2].map(v=>v.toFixed(0)).join(' > '));ok('bottle empties and fills',r.nosLeft<.5&&r.fill>.1,`${r.nosLeft.toFixed(2)} +${r.fill.toFixed(2)}`);
ok('numbers stay with the car',r.keep&&r.mx&&r.back);ok('garage stays shut in a race',r.noOpen===null);ok('gold pays',r.gold===5000,r.gold);ok('Jump there opens it',r.jump==='tuneP'&&r.stay==='tuneP'&&r.esc===null,[r.jump,r.stay,r.esc].join());ok('on foot',r.foot[0]&&r.foot[1]===null);
await g.reload();await g.waitForFunction('!document.getElementById("start").disabled',null,{timeout:45000});const k=await g.evaluate(()=>{game.stop();return[game.save.cash,game.save.tune.sti.tur,game.me.s.spec.al]});ok('kept after a reload',k[0]===987654&&k[1]===3&&k[2]===true,k.join());
await g.evaluate(()=>{game.save.cash=120;game.closeP()});await g.reload();await g.waitForFunction('!document.getElementById("start").disabled',null,{timeout:45000});{const c=await g.evaluate(()=>{game.stop();return game.save.cash});ok('a poor saved game is topped up',c===300000,c)}
await b.close()})()
