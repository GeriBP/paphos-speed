import sys,glob,json,math
for p in glob.glob('/tmp/venv/lib/python3*/site-packages'): sys.path.insert(0,p)
from PIL import Image,ImageDraw,ImageFont
x0,z0,x1,z1,out=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]),sys.argv[5]
S=1700/max(x1-x0,z1-z0);W=int((x1-x0)*S);H=int((z1-z0)*S);im=Image.new('RGB',(W,H),'#f4f1ea');d=ImageDraw.Draw(im);D='/tmp/work/site/'
F=ImageFont.truetype(glob.glob('/usr/share/fonts/**/DejaVuSans.ttf',recursive=True)[0],13);F2=ImageFont.truetype(glob.glob('/usr/share/fonts/**/DejaVuSans.ttf',recursive=True)[0],11)
def ring(q):
    o=[[q[0]/10,q[1]/10]]
    for i in range(2,len(q)-1,2): o.append([o[-1][0]+q[i]/10,o[-1][1]+q[i+1]/10])
    return o
T=lambda p:((p[0]-x0)*S,(p[1]-z0)*S)
R=json.load(open(D+'roads.json'));N=R[0]
nd=R[1]; lab=set()
sys.argv
for e in R[2:]:
    a,b,c,w=e[0],e[1],e[2] if 0 else e[2],e[3]
    pts=[[nd[e[0]*2]/10,nd[e[0]*2+1]/10]]
    q=e[6:] if len(e)>6 else []
    P=pts[:]
    if q: P+=ring(q)
    P.append([nd[e[1]*2]/10,nd[e[1]*2+1]/10])
    if not any(x0<p[0]<x1 and z0<p[1]<z1 for p in P): continue
    k=[x for x in e[2:6]]
    d.line([T(p) for p in P],fill='#c9c2b4',width=max(1,int(S*(5 if k[0]<8 else 1.5))))
    lab.add((e[4] if e[4]<len(N) else 0,round((P[0][0]+P[-1][0])/2),round((P[0][1]+P[-1][1])/2)))
for i,b in enumerate(json.load(open(D+'buildings.json'))):
    p=ring(b[3:])
    if not any(x0<q[0]<x1 and z0<q[1]<z1 for q in p): continue
    d.polygon([T(q) for q in p],fill='#d9b58f',outline='#553')
    cx=sum(q[0] for q in p)/len(p);cz=sum(q[1] for q in p)/len(p);x,y=T((cx,cz));d.text((x-14,y-6),str(i),fill='#000',font=F2)
pl=json.load(open(D+'places.json'))
for s in pl[0]:
    if x0<s[1]/10<x1 and z0<s[2]/10<z1: x,y=T((s[1]/10,s[2]/10));d.ellipse([x-2,y-2,x+2,y+2],fill='red');d.text((x+3,y-6),s[0][:18],fill='#b00',font=F2)
seen={}
for n,x,z in lab:
    if n and (n not in seen or min(math.hypot(x-a,z-b) for a,b in seen[n])>140) and x0<x<x1 and z0<z<z1: seen.setdefault(n,[]).append((x,z));q=T((x,z));d.text(q,N[n],fill='#04c',font=F)
im.save(out,quality=90)
