(async()=>{const{b,g}=await require('./lib')();await g.evaluate(()=>document.getElementById('start').click());
const go=async(n,x,z,f)=>{await g.evaluate(([x,z,f])=>{game.jump(x,z);if(f)eval(f);for(let i=0;i<25;i++)game.tick(1/60);if(f)eval(f);for(let i=0;i<8;i++)game.render(.05);game.hud(1)},[x,z,f]);await g.shot(n)};
await go('w_castle',-1060,1330,'game.me.s.x=-1076;game.me.s.z=1390;game.me.s.th=.6');await go('w_light',-694,1040,'');
await g.evaluate(()=>{game.startChal(game.CH[2]);for(let i=0;i<200;i++)game.tick(1/60);for(let i=0;i<20;i++)game.render(.05);game.hud(1)});await g.shot('w_chal');
await go('w_night',-1055,-1200,'');await b.close()})()
