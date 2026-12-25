(async()=>{const{b,g}=await require('./lib')();await g.evaluate(()=>document.getElementById('start').click());
const go=async(n,x,z,th,f)=>{await g.evaluate(([x,z,th,f])=>{const s=game.me.s;game.jump(x,z);if(th!==null)s.th=th;for(let i=0;i<40;i++)game.tick(1/60);if(f)eval(f);for(let i=0;i<8;i++)game.render(.05);game.hud(1)},[x,z,th,f]);await g.shot(n)};
await go('v_castle',-1010,1290,null,'game.me.s.x=-1060;game.me.s.z=1330;game.me.s.th=.9');await go('v_old',363,-880,null);await go('v_tombs',-1150,-1000,null);
await g.evaluate(()=>game.press('KeyC'));await go('v_cock',-150,1130,null);await g.evaluate(()=>{game.press('KeyC');game.press('KeyC');game.press('KeyB')});await g.evaluate(()=>{for(let i=0;i<5;i++)game.render(.05)});await g.shot('v_bird');
await g.evaluate(()=>{game.press('KeyB');game.setTime('night')});await go('v_night',150,1180,null,'game.press("KeyL");game.press("KeyL")');await g.evaluate(()=>game.setTime('sunset'));await go('v_sunset',1700,300,null);
await b.close()})()
