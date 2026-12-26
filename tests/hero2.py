import json,urllib.request,sys,base64,io
from PIL import Image
W,H=int(sys.argv[1]),int(sys.argv[2])
pre=f"const G=game;G.shotCam=null;{{const c=G.cam;G.renderer.setPixelRatio(1);G.renderer.setSize({W},{H},false);c.aspect={W}/{H};c.updateProjectionMatrix();}}await G.setTime('day');const grab=()=>{{G.render(.05);G.tick(1/60);G.render(.016);G.render(.016);const u=G.renderer.domElement.toDataURL('image/jpeg',.95);G.shotCam=null;return u}};"
J={'12-street-of-houses-day':pre+"""const M=await import('./world.js'),g=M.W.yards.gates;const [x,z,b]=g[Math.floor(g.length*.58)];G.jump(x,z);for(let k=0;k<4;k++)G.tick(1/60);G.render(.016);const D=M.W.doors.reduce((a,q)=>Math.hypot(q[0]-x,q[1]-z)<Math.hypot(a[0]-x,a[1]-z)?q:a),l=Math.hypot(x-D[0],z-D[1]),u=(x-D[0])/l,v=(z-D[1])/l,s=G.me.s;
const X=x+u*10.5+v*7,Z=z+v*10.5-u*7;s.x=x+u*6.2-v*1;s.z=z+v*6.2+u*1;s.speed=0;const h=Math.atan2(-v,u);s.th=h+0;for(let k=0;k<25;k++)G.tick(1/60);G.shotCam={x:X,z:Z,eye:1.55,yaw:Math.atan2(X-(x-v*1.5),Z-(z+u*1.5)),pitch:.07};return grab()""",
'13-people-day':pre+"""const {person}=await import('./folk.js');G.jump(-690,1080);for(let i=0;i<30;i++)G.tick(1/60);G.render(.016);const s=G.me.s,cx=s.x+4,cz=s.z+4,a=2.2,f=[Math.sin(a),Math.cos(a)],r=[f[1],-f[0]],S=[];
for(const [k,u,d,t,hd] of [[7,-.62,1.35,.25,.2],[2,-.2,1.5,.1,-.15],[8,.2,1.38,-.1,.1],[5,.6,1.5,-.35,-.2],[12,1.0,1.7,-.5,.1],[4,-1.05,1.75,.5,-.2]]){const g=person(k);g.position.set(cx+f[0]*d+r[0]*u,s.y,cz+f[1]*d+r[1]*u);g.rotation.y=Math.atan2(f[0],f[1])+t;g.userData.idle(k,hd);G.scene.add(g);S.push(g)}
G.shotCam={x:cx,z:cz,eye:1.72,yaw:Math.atan2(-f[0],-f[1]),pitch:-.03};const o=grab();S.forEach(g=>G.scene.remove(g));return o"""}
for n in sys.argv[3:]:
    k=[q for q in J if q.startswith(n)][0]
    r=urllib.request.urlopen(urllib.request.Request('http://localhost:8200/eval',data=J[k].encode()),timeout=115).read().decode()
    try:o=json.JSONDecoder().raw_decode(r)[0]
    except Exception:print(r[:600]);continue
    Image.open(io.BytesIO(base64.b64decode(o.split(',')[1]))).save(f'/tmp/work/o/{k}.jpg',quality=95);print(k)
