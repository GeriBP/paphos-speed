# hero.py W H names... : hero pictures
import json,urllib.request,sys,base64,io
from PIL import Image
W,H=int(sys.argv[1]),int(sys.argv[2]);S={
# name:[car,x,z,tx,tz,time,cam angle, dist, eye, pitch, fits, run]
'1-harbour-day':['sti',-690,1080,-500,1020,'day',-2.5,5.4,1.15,-.03,[],0],
'2-seafront-sunset':['s2000',-300,1140,-100,1250,'sunset',.6,6.2,1.3,-.02,[],0],
'3-old-town-day':['cayman',330,-880,250,-980,'day',-2.5,5.6,1.15,.04,[],0],
'4-kings-night':['sti',-503,60,-503,-60,'night',.38,6.4,1.4,.02,[],0],
'5-tuned-sti':['sti',430,1500,700,1650,'sunset',-2.45,5.4,1.05,-.01,[['wh',2],['wc',3],['sp',5],['kt',2],['vy',5],['vc',2],['fi',2],['exh',2],['sus',3]],0],
'6-tuned-s2000-night':['s2000',-690,1080,-500,1020,'night',.7,5.4,1.15,0,[['wh',3],['wc',1],['sp',3],['kt',1],['vy',8],['fi',3],['sus',2],['ti',2],['ne',1]],0],
'7-highway-trap-night':['sti',3150,-1645,3222,-1575,'night',0,0,0,0,[],2.2],
'8-avenue-drive-day':['mx5',430,1500,700,1650,'day',0,0,0,0,[],3],
# 'at': the car is put down off the road, [x, z, heading], and the camera looks from [x, z] at [x, z]
'9-castle-night':['sti',-1072,1345,-1101,1366,'night',0,0,1.25,.05,[],0,[-1079.5,1348.5,1.55],[-1072.5,1344.5],[-1096,1361]],
'10-castle-day':['s2000',-1072,1345,-1101,1366,'day',0,0,1.25,.05,[],0,[-1079.5,1348.5,1.55],[-1072.5,1344.5],[-1096,1361]],
'11-konia-grass-day':['cayman',3500,-1800,3560,-1760,'day',-2.4,5.8,1.1,0,[],0],
}
def go(js,t=110):
    r=urllib.request.urlopen(urllib.request.Request('http://localhost:8200/eval',data=js.encode()),timeout=t).read().decode()
    try:return json.JSONDecoder().raw_decode(r)[0]
    except Exception: print(r[:700]);return None
for n in (sys.argv[3:] or S):
    k=[q for q in S if q.startswith(n)][0];c,x,z,tx,tz,time,a,d,eye,pitch,fits,run=S[k][:12];put=(S[k][12:] or [None]*3)
    r=go(f"""const G=game,P=await import('./pits.js');G.closeP();G.shotCam=null;if(innerWidth!=={W}||1){{const c=G.cam;G.renderer.setPixelRatio(1);G.renderer.setSize({W},{H},false);c.aspect={W}/{H};c.updateProjectionMatrix();}}
if(!G.me)G.jump({x},{z});G.setRide('{c}');G.tuner.open(G.me,P.PITS[1]);G.save.cash=1e6;const T=G.tuner.state.t,F=Object.fromEntries({json.dumps(fits)});for(const k in T)if(!['h','k','b','g'].includes(k))G.tuner.fit(k,F[k]||0);G.closeP();
if(G.save.time!=='{time}')await G.setTime('{time}');G.jump({x},{z});const s=G.me.s,th=Math.atan2({x-tx},{z-tz});{{let q=((s.th-th)%6.2832+9.4248)%6.2832-3.1416;if(Math.abs(q)>1.6)s.th+=Math.PI;}}
for(let i=0;i<30;i++)G.tick(1/60);if({run}){{G.keys.KeyW=true;for(let i=0;i<{run}*60;i++)G.tick(1/60);G.keys.KeyW=false}}for(let i=0;i<8;i++)G.signs.update(s.x,s.z);
const put={json.dumps(put)};if(put[0]){{[s.x,s.z,s.th]=put[0];s.speed=0;for(let i=0;i<12;i++)G.tick(1/60);G.shotCam={{x:put[1][0],z:put[1][1],eye:{eye},yaw:Math.atan2(put[1][0]-put[2][0],put[1][1]-put[2][1]),pitch:{pitch}}}}}else if({eye}){{const f=s.th+{a},X=s.x+Math.sin(f)*{d or 1},Z=s.z+Math.cos(f)*{d or 1};G.shotCam={{x:X,z:Z,eye:{eye},yaw:Math.atan2(-(s.x-X),-(s.z-Z))+(Math.cos({a})>0?.12:-.12),pitch:{pitch}}}}}
G.render(.05);for(let i=0;i<2;i++)G.tick(1/60);G.render(.016);G.render(.016);const u=G.renderer.domElement.toDataURL('image/jpeg',.95);G.shotCam=null;return [G.renderer.domElement.width,u]""")
    if r: Image.open(io.BytesIO(base64.b64decode(r[1].split(',')[1]))).save(f'/tmp/work/o/{k}.jpg',quality=95);print(k,r[0])
