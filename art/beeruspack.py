# needs art/beerustrack.json as bs/track.json; first beerusline.js (dump), then LAP=bs python3 pelicanline.py (as solve.py), then this
# bs/line.json -> beerusline.js
import json,sys,numpy as np
sys.argv=['x']
from scipy.interpolate import CubicSpline
L=json.load(open('bs/line.json')); P=np.array(L['p']); lo=np.array(L['lo']); hi=np.array(L['hi']); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
n=int(d[-1]//5); t=np.arange(n+1)*5.; cs=CubicSpline(d,P); Q=np.round(cs(t)*100).astype(int); out=[]; prev=np.array([0,0])
for i,q in enumerate(Q):
    m=(d>=t[i]-3)&(d<=t[i]+3); out+=[*(q-prev),int(round(lo[m].max()*10)),int(round(hi[m].min()*10))]; prev=q
def at(x,z): return int(round(d[np.hypot(P[:,0]-x,P[:,1]-z).argmin()]/2))*2
F=at(63,-1221); GS=[330,720,1080,1310,1505,1650,1870,2300,2720,3060,at(597,-1628),3700,3904,4110,F]; rows=[]
for s in GS:
    s=s//2*2
    k=np.abs(d-s).argmin(); a,b=hi[k]+.8,-lo[k]+.8; rows.append([s,round(float(max(a,3.)),1),round(float(max(b,3.)),1)]); print(rows[-1],P[k])
head='''// The way from Konia down to Caffè Nero, made by art/pelicanline.js, pelicanline.py and beeruspack.py: the fastest smooth line round everything that stands near the road. Do not edit the numbers by hand.
// LINE: a point every five metres, as steps in centimetres from the one before (x, z), then the free room to the right (negative) and to the left of it, in decimetres
'''
body='export const LINE = [\n'+'\n'.join(','.join(map(str,out[i:i+80]))+',' for i in range(0,len(out),80)).rstrip(',')+'];\n'
body+='// the gates, the last one is the finish: metres along the line, then how far it reaches to the left and to the right\nexport const GATES = '+json.dumps(rows).replace(' ','')+';\n'
open('/root/w/r3/beerusline.js' if __import__('os').path.isdir('/root/w/r3') else __import__('os').path.expanduser('~/w/r3/beerusline.js'),'w').write(head+body); print(d[-1],n)
