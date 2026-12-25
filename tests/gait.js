// the player's walk and run as film strips. args: out speed [front]
const[,,out='run',V='6.4',view='side']=process.argv;(async()=>{const{b,g}=await require('./lib')({viewport:{width:1500,height:560}});
console.log(await g.evaluate(async([V,view])=>{const T=await import('three'),F=await import('./folk.js'),r=game.renderer,s=new T.Scene();s.background=new T.Color('#cfd8de');s.add(new T.HemisphereLight('#dbe8f5','#a08d74',1.5));const d=new T.DirectionalLight('#fff1d8',2.6);d.position.set(-3,5,-5);s.add(d);s.add(new T.Mesh(new T.PlaneGeometry(40,40).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:'#b9b2a4'})));const N=9;
let T0=0;{const p=F.person(901,F.HERO);const a=[];for(let i=0;i<400;i++){p.userData.move(1/200,V);a.push(p.userData.bones[11].rotation.x)}}
// one cycle in N frames
const stride=(1.2+.05*V+.048*V*V)*Math.max(.35,Math.min(1,V/1.1)),cyc=stride/V;for(let i=0;i<N;i++){const p=F.person(901,F.HERO);p.position.x=(i-(N-1)/2)*(view==='side'?1.02:.8);for(let j=0;j<i;j++)p.userData.move(cyc/N,V);if(!i)p.userData.move(0,V);p.rotation.y=view==='side'?-Math.PI/2:view==='back'?Math.PI:.7;s.add(p)}
const c=new T.PerspectiveCamera(16,innerWidth/innerHeight,.1,60);c.position.set(0,1.1,-17);c.lookAt(0,.9,0);r.setPixelRatio(1);r.setRenderTarget(null);r.render(s,c);
// foot sliding: in the world the planted foot must not move
const p=F.person(901,F.HERO);s.add(p);let x=0,slide=0,low=9,n=0,last=[null,null];for(let i=0;i<600;i++){p.userData.move(1/240,V);x+=V/240;p.position.z=-x;p.updateMatrixWorld(true);[11,12].forEach((k,j)=>{const v=new T.Vector3(0,-.07,-.12).applyMatrix4(p.userData.bones[k].matrixWorld);low=Math.min(low,v.y);if(v.y<.035&&last[j]&&last[j].y<.035){slide=Math.max(slide,Math.abs(v.z-last[j].z)*240);n++}last[j]=v})}
return JSON.stringify({cycle:+cyc.toFixed(2),lowestBall:+low.toFixed(3),planted:n,worstSlide:+slide.toFixed(2)+' m/s'})},[+V,view]));await g.screenshot({path:`/tmp/work/${out}.jpg`,type:'jpeg',quality:88});await b.close()})()
