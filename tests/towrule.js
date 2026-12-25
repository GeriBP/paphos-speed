// when the slipstream starts and stops: speed limit, waiting time, no flicker. Fails with exit code 1.
(async()=>{const{b,g}=await require('./lib')({viewport:{width:640,height:360}});const r=await g.evaluate(async()=>{const D=await import('./draft.js'),G=game,s=G.me.s,el=document.getElementById('tow')||0,out=[];
const run=(kmh,secs,behind)=>{const o=[];let on=0,flips=0,first=-1;for(let i=0;i<secs*60;i++){const t=i/60,q=behind(t),v=kmh/3.6;s.vx=v;const T=q&&{kind:'sti',s:{x:s.x-Math.sin(s.th)*q[0]+Math.cos(s.th)*q[1],z:s.z-Math.cos(s.th)*q[0]-Math.sin(s.th)*q[1],y:s.y,th:s.th,wx:-Math.sin(s.th)*20,wz:-Math.cos(s.th)*20}};D.draft(1/60,G.me,G.scene,false,[],T?[T]:[],[]);const now=!document.getElementById('tow').hidden;if(now!=on){flips++;on=now;if(now&&first<0)first=t}}return{flips,first:+first.toFixed(2),tow:+s.tow.toFixed(2)}},zero=()=>{s.tow=0;s.towOn=false;s.towT=0};
const ok=(n,c,r)=>out.push((c?'ok   ':'FAIL ')+n+' '+JSON.stringify(r));let q;
zero();q=run(70,5,()=>[8,0]);ok('70 km/h never',q.flips==0,q);
zero();q=run(100,5,()=>[8,0]);ok('100 km/h starts after 1.2 s',q.flips==1&&q.first>1.15&&q.first<1.4&&q.tow>.9,q);
q=run(72,3,()=>[8,0]);ok('stays on at 72 km/h once started',q.flips==1&&q.tow>.9,q);
q=run(60,3,()=>[8,0]);ok('ends at 60 km/h',q.tow==0,q);
zero();q=run(100,6,t=>t%1.6<.8?[8,0]:null);ok('in and out too briefly never starts',q.flips==0,q);
zero();q=run(100,2.5,()=>[8,0]);q=run(100,6,t=>t%1.2<.6?[8,0]:[8,3]);ok('weaving does not flicker',q.flips==1&&q.tow>.7,q);
zero();run(100,3,()=>[8,0]);q=run(100,.9,()=>null);ok('holds 0.9 s after pulling out',q.tow>.9,q);q=run(100,3,()=>null);ok('then fades',q.tow==0,q);
return out});console.log(r.join('\n'));await b.close();process.exit(r.some(x=>x.startsWith('FAIL'))?1:0)})()
