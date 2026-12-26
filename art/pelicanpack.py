# line.json -> pelicanline.js
import json,numpy as np
from pelicanline import res,frame
L=json.load(open('line.json')); P=np.array(L['p']); lo=np.array(L['lo']); hi=np.array(L['hi']); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
n=int(round(d[-1]/5)); t=np.linspace(0,d[-1],n+1); X=np.interp(t,d,P[:,0]); Z=np.interp(t,d,P[:,1])
from scipy.interpolate import CubicSpline
cs=CubicSpline(d,P); Q=np.round(cs(t)*100).astype(int)
out=[]; prev=np.array([0,0])
for i,q in enumerate(Q):
    m=(d>=t[i]-3)&(d<=t[i]+3); out+= [*(q-prev),int(round(lo[m].max()*10)),int(round(hi[m].min()*10))]; prev=q
gates=[  # name, x, z, metres left, metres right of the line
 ('round the left of the pots',-651,1000,None),('',-369.5,1000,None),('',-200,820,None),('',47,930.5,None),('',250,978,None),('',62,1194,None),('',136.5,1428,None),('',11,1206,None),('',-290,1095,None),('',-441,1071,None),('',-745,1116,None)]
T,N=frame(P); G=[]
for nm,x,z,_ in gates:
    k=np.hypot(P[:,0]-x,P[:,1]-z); ks=np.where(k<k.min()+1.5)[0]; print(nm,x,z,[(int(j*2),round(float(k[j]),1),lo[j],hi[j]) for j in ks[:4]])
s=','.join(map(str,out)); lines=[s[i:i+240] for i in range(0,len(s),240)]
open('line.txt','w').write(s); print(len(s),n,d[-1]); k=np.hypot(P[:,0]+908,P[:,1]-1139).argmin(); print('finish',k*2,P[k],T[k],lo[k],hi[k])
GS=[256,592,884,1158,1408,1694,1966,2244,2590,None,None,None]
def at(x,z,a,b): k=np.hypot(P[a//2:b//2,0]-x,P[a//2:b//2,1]-z); return (a//2+int(k.argmin()))*2
GS[9]=at(-441,1071,2600,2900); GS[10]=at(-745,1116,2900,3300); GS[11]=at(-916,1139,3200,3380)
rows=[]
for s in GS:
    k=s//2; a,b=hi[k]+.4,-lo[k]+.4
    if s==GS[11]: a,b=8.5,7.5
    if s==GS[6]: a=6.
    rows.append([s,round(float(max(a,2.6)),1),round(float(max(b,2.6)),1)]); print(rows[-1],P[k])
head='''// The pelican's lap, made by art/pelicanline.js and art/pelicanline.py: the fastest smooth line round everything that stands near the road. Do not edit the numbers by hand.
// LINE: a point every five metres, as steps in centimetres from the one before (x, z), then the free room to the right (negative) and to the left of it, in decimetres
'''
body='export const LINE = [\n'+'\n'.join(','.join(map(str,out[i:i+80]))+',' for i in range(0,len(out),80)).rstrip(',')+'];\n'
body+='// the gates, the last one is the finish: metres along the line, then how far it reaches to the left and to the right\nexport const GATES = '+json.dumps(rows).replace(' ','')+';\n'
open('/root/w/r2/pelicanline.js','w').write(head+body)
