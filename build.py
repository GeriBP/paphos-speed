import pyarrow.parquet as pq,shapely,numpy as np,json,math,random,collections,unicodedata,time
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
from scipy.ndimage import gaussian_filter
random.seed(47); T=time.time()
LON0,LAT0=32.419,34.766; KX=111320*math.cos(math.radians(LAT0)); KY=110940
def P(lon,lat): return ((lon-LON0)*KX,-(lat-LAT0)*KY)
def tr(g): return shapely.transform(g,lambda c:np.column_stack([(c[:,0]-LON0)*KX,-(c[:,1]-LAT0)*KY]))
B=(32.388,34.742,32.450,34.790)
x0,z1=P(B[0],B[1]); x1,z0=P(B[2],B[3]); W=box(x0,z0,x1,z1); G=32; M=1280
def rd(n): return pq.read_table(n+'.parquet').to_pylist()
def geo(rows):
    gs=tr(shapely.make_valid(shapely.from_wkb([r['geometry'] for r in rows])))
    for r,g in zip(rows,gs): r['g']=g
    return rows
GR=dict(zip('αβγδεζηθικλμνξοπρσςτυφχψω',['a','v','g','d','e','z','i','th','i','k','l','m','n','x','o','p','r','s','s','t','y','f','ch','ps','o']))
def lat(s):
    if not s: return ''
    s=s.replace('µ','μ'); out=''; d=unicodedata.normalize('NFD',s); d=''.join(c for c in d if not unicodedata.combining(c))
    for a,b in (('ου','ou'),('Ου','Ou'),('ΟΥ','OU'),('αυ','av'),('ευ','ef'),('μπ','b'),('Μπ','B'),('ντ','nt'),('γγ','ng')): d=d.replace(a,b)
    for c in d:
        l=c.lower()
        if l in GR: k=GR[l]; out+=k.capitalize() if c!=l else k
        else: out+=c
    return out.replace('Leoforos ','').strip()
def name(r):
    n=r['names']
    if not n: return ''
    c=dict(n['common'] or [])
    return lat(c.get('en') or n['primary'])
# ---- terrain
D=np.load('dem.npz'); im=np.maximum(D['im'],0); X0,Y0,Z=int(D['X0']),int(D['Y0']),int(D['Z']); im=gaussian_filter(im,3.2)
gx0,gz0=math.floor((x0-M)/G)*G,math.floor((z0-M)/G)*G; nx=math.ceil((x1+M-gx0)/G)+1; nz=math.ceil((z1+M-gz0)/G)+1
xs=gx0+np.arange(nx)*G; zs=gz0+np.arange(nz)*G; XX,ZZ=np.meshgrid(xs,zs)
lon=XX/KX+LON0; la=np.radians(-ZZ/KY+LAT0); n=2**Z
px=((lon+180)/360*n-X0)*256-.5; py=((1-np.arcsinh(np.tan(la))/math.pi)/2*n-Y0)*256-.5
from scipy.ndimage import map_coordinates
H=map_coordinates(im,[py,px],order=1,mode='nearest')
land=[r for r in geo(rd('big_land'))]; big=box(gx0,gz0,xs[-1],zs[-1])
L=unary_union([r['g'].intersection(big) for r in land if r['class'] in('land','islet')]).buffer(0)
if L.area<1e5: raise SystemExit('land?')
L=L.simplify(.4); shapely.prepare(L)
H=np.where(H<1.3,1.3+(H*.0),H); Hd=np.round(H*20).astype(int)
def hat(x,z):
    fx=(x-gx0)/G; fz=(z-gz0)/G; i=min(max(int(fx),0),nx-2); j=min(max(int(fz),0),nz-2); u=fx-i; v=fz-j; h=Hd/20
    return h[j,i]+(h[j,i+1]-h[j,i])*u+(h[j+1,i]-h[j,i])*v if u+v<=1 else h[j+1,i+1]+(h[j+1,i]-h[j+1,i+1])*(1-u)+(h[j,i+1]-h[j+1,i+1])*(1-v)
mask=[];ct=[]
for j in range(nz-1):
    row=''
    for i in range(nx-1):
        c=box(xs[i],zs[j],xs[i+1],zs[j+1])
        if L.contains(c): row+='1'
        elif not L.intersects(c): row+='0'
        else:
            row+='2'; a,b,c_,d=(xs[i],zs[j]),(xs[i+1],zs[j]),(xs[i],zs[j+1]),(xs[i+1],zs[j+1])
            for tri in((a,b,c_),(b,d,c_)):
                q=Polygon(tri).intersection(L)
                for p in shapely.get_parts(q):
                    if p.geom_type=='Polygon' and p.area>.05:
                        for t in shapely.get_parts(shapely.constrained_delaunay_triangles(p)):
                            co=shapely.get_coordinates(t)[:3]
                            if (co[1]-co[0])[0]*(co[2]-co[0])[1]-(co[1]-co[0])[1]*(co[2]-co[0])[0]>0: co=co[::-1]
                            ct+=[round(v*10) for v in co.ravel()]
    mask.append(row)
def ring(c,s=10):
    c=np.round(np.asarray(c)*s).astype(int); d=np.diff(c,axis=0); return [int(v) for v in np.vstack([c[:1],d]).ravel()]
def polys(g): return [p for p in shapely.get_parts(g) if p.geom_type=='Polygon']
coast=[]
for p in polys(L):
    for r in [p.exterior,*p.interiors]:
        l=LineString(r.coords).difference(big.boundary.buffer(.5))
        coast+=[ring(q.coords) for q in shapely.get_parts(shapely.line_merge(l)) if q.length>3]
print('terrain',nx,nz,H.max(),len(ct),len(coast),round(time.time()-T))
# ---- roads
CL=['trunk','primary','secondary','tertiary','residential','unclassified','living_street','service','track','pedestrian','footway','path','steps','cycleway']
WD=dict(motorway=14,trunk=9,primary=8.5,secondary=8.5,tertiary=7.6,residential=6.4,unclassified=6,living_street=5.5,service=4.4,track=3,pedestrian=4.5,footway=1.8,path=1.4,steps=2,cycleway=2)
seg=[r for r in geo(rd('segment')) if r['subtype']=='road' and r['class'] in WD]
names=[''];ni={'':0};nodes={};nl=[];edges=[]
def node(k,p):
    if k not in nodes: nodes[k]=len(nl); nl.append(p)
    return nodes[k]
for r in seg:
    g=r['g']; cls='trunk' if r['class']=='motorway' else r['class']
    if g.geom_type!='LineString' or g.length<.5: continue
    lv=[l['value'] for l in r['level_rules'] or []]
    if cls in('footway','path','steps','cycleway') and any(v<0 for v in lv): continue
    ow=0;den=0
    for a in r['access_restrictions'] or []:
        w=a['when'] or {}
        if a['access_type']=='denied':
            if w.get('heading')=='backward' and not w.get('mode'): ow=1
            elif w.get('heading')=='forward' and not w.get('mode'): ow=2
    nm=name(r); 
    if nm not in ni: ni[nm]=len(names); names.append(nm)
    cs=sorted(r['connectors'],key=lambda c:c['at']); co=g.coords; tot=g.length
    cum=np.r_[0,np.cumsum(np.hypot(*np.diff(np.array(co),axis=0).T))]
    # connector 'at' is geodetic fraction; close enough in this projection
    for a,b in zip(cs,cs[1:]):
        da,db=a['at']*tot,b['at']*tot
        if db-da<.3: continue
        mid=[co[i] for i in range(len(co)) if da+.3<cum[i]<db-.3]
        pa,pb=g.interpolate(da),g.interpolate(db)
        if not(W.contains(pa) and W.contains(pb)): continue
        ia=node(a['connector_id'],(pa.x,pa.y)); ib=node(b['connector_id'],(pb.x,pb.y))
        ln=LineString([nl[ia],*mid,nl[ib]]).simplify(.12); w=WD[cls]
        if ow and cls in('trunk','primary','secondary','tertiary'): w=7
        elif ow: w=min(w,5.2)
        edges.append(dict(a=ia,b=ib,c=CL.index(cls),w=w,ow=ow,n=ni[nm],l=ln))
car=[e for e in edges if e['c']<=7]
print('edges',len(edges),len(car),'names',len(names))
# ---- buildings
bl=[]
main=unary_union([e['l'].buffer(1.2) for e in edges if e['c']<=6]); shapely.prepare(main)
rows=geo(rd('building')); drop=0
KI=dict(residential=1,apartments=1,house=0,detached=0,terrace=0,commercial=2,retail=2,office=2,hotel=3,industrial=4,school=2,hospital=2,university=2,civic=2,church=5,mosque=5,roof=6,shed=4)
special=('Paphos Castle','Roman Odeon','Saranta Kolones','House of Dionysos','House of Aion')
BP=[];BI=[]
for r in rows:
    nm=name(r)
    if any(s in nm for s in special): continue
    for g in polys(r['g']):
        if g.area<14 or not W.contains(g.centroid): continue
        g=g.simplify(.25)
        if g.geom_type!='Polygon' or g.is_empty: continue
        k=KI.get(r['class']); f=r['num_floors']; h=r['height']; a=g.area; rnd=random.random()
        if main.intersects(g) and k!=6:
            drop+=1; continue
        if 'gia ' in nm+' ' and 'Hotel' not in nm and a<900 and any(s in nm for s in('Agia','Agios','Ayio','Panagia','Kathedrikos')): k=5
        if k is None: k=0 if a<230 else (1 if a<900 else 2)
        if k==0 and f and f>=3: k=1
        if not f:
            f={0:1 if a<90 else 2,1:3 if rnd<.6 else 4,2:2 if rnd<.7 else 3,3:4 if rnd<.6 else 5,4:1,5:2,6:1}[k]
            if a<45: f=1
        f=min(int(f),14)
        h=h or {4:6.5,5:7.5,6:4.6}.get(k,f*3.15+.4)
        g=shapely.geometry.polygon.orient(g,1)
        BP.append(g);BI.append(nm); bl.append([k,round(h*10),f]+ring(g.exterior.coords[:-1]))
print('buildings',len(bl),'dropped on road',drop,collections.Counter(b[0] for b in bl),round(time.time()-T))
bt=shapely.STRtree(BP); ct_=shapely.STRtree([e['l'] for e in car])
# ---- areas
AR=dict(park=1,grass=1,grassland=1,garden=1,playground=1,recreation_ground=1,meadow=2,farmland=3,orchard=4,beach=5,parking=6,plaza=7,pedestrian=7,pitch=8,track=9,cemetery=2,scrub=2,heath=2,wood=4,forest=4,swimming_pool=10,basin=10,pond=10,water=10,construction=3,greenfield=2,brownfield=3,bare_rock=11,rock=11,school=7,islet=11)
areas=[];orch=[];parkg=[];pk=[]
for f in('land_use','big_land','infrastructure','big_water'):
    for r in sorted(geo(rd(f)),key=lambda r:-r['g'].area):
        k=AR.get(r['class'])
        if not k: continue
        for g in polys(r['g']):
            g=g.intersection(big)
            for g in polys(g):
                if g.area<8: continue
                areas.append([k]+ring(g.simplify(.4).exterior.coords[:-1]))
                if k==4: orch.append(g)
                if k==1: parkg.append(g)
                if k==6: pk.append(g)
areas.sort(key=lambda a:{3:0,2:1,7:2,4:3,1:4,5:5,11:5}.get(a[0],7))
# ---- trees  types 0 palm 1 olive 2 cypress 3 broad/bougainvillea bush
rb=shapely.STRtree([e['l'].buffer(e['w']/2+(1.5 if e['c']<=6 else .5)) for e in edges])
def free(x,z,m=1.6):
    p=Point(x,z)
    if not L.contains(p) or not W.contains(p): return False
    if len(rb.query(p,'intersects')): return False
    return not len(bt.query(p,'dwithin',m))
tr_=[]
def add(x,z,t,m=1.6):
    if free(x,z,m): tr_.append([round(x*10),round(z*10),t])
PALM=('Poseidonos','Apostolou Pavlou','Tafon','Tombs','Dionysou','Kyriakou Nikolaou')
for r in rd('land'):
    if r['subtype']=='tree':
        g=tr(shapely.from_wkb(r['geometry']))
        for d in ([0] if g.geom_type=='Point' else np.arange(0,g.length,7)): 
            p=g if g.geom_type=='Point' else g.interpolate(d); add(p.x,p.y,0 if random.random()<.5 else 3,.5)
for e in car:
    nm=names[e['n']]; palm=any(s in nm for s in PALM); l=e['l']
    st=13 if palm else 26
    if e['c']>5: continue
    for d in np.arange(6,l.length-5,st):
        for s in(1,-1):
            if random.random()<(.85 if palm else .4):
                a=l.interpolate(d);b=l.interpolate(d+.5);t=math.atan2(b.y-a.y,b.x-a.x)+s*math.pi/2;o=e['w']/2+2.2
                add(a.x+math.cos(t)*o,a.y+math.sin(t)*o,0 if palm else random.choice([0,1,1,2,3,3]))
def scat(g,den,ty):
    a,b,c,d=g.bounds
    for _ in range(min(400,int(g.area/den))):
        x,z=random.uniform(a,c),random.uniform(b,d)
        if g.contains(Point(x,z)): add(x,z,random.choice(ty))
for g in orch: scat(g,45,[1,1,3])
for g in parkg: scat(g,130,[0,1,2,3])
for _ in range(9000):
    x,z=random.uniform(x0,x1),random.uniform(z0,z1); add(x,z,random.choice([1,1,1,2,3,3,0]),1.8)
print('trees',len(tr_),round(time.time()-T))
# ---- parked cars [x,z,ang*100,type]
pc=[]
rr=shapely.STRtree([e['l'].buffer(e['w']/2+.2) for e in car if e['c']<=7])
for e in car:
    if e['c'] not in(4,5): continue
    l=e['l']
    for d in np.arange(12,l.length-12,6.2):
        if random.random()<.17:
            s=random.choice((1,-1)); a=l.interpolate(d);b=l.interpolate(d+.5);t=math.atan2(b.y-a.y,b.x-a.x);o=e['w']/2+1.05
            x,z=a.x-math.sin(t)*o*s,a.y+math.cos(t)*o*s; p=Point(x,z)
            if not len(rr.query(p,'intersects')) and not len(bt.query(p,'dwithin',1.2)): pc.append([round(x*10),round(z*10),round(t*100),random.randrange(8)])
for g in pk:
    m=g.minimum_rotated_rectangle
    if m.geom_type!='Polygon': continue
    c=np.array(m.exterior.coords); u,v=c[1]-c[0],c[2]-c[1]
    if np.hypot(*u)<np.hypot(*v): u,v=v,-u; o=c[1]
    else: o=c[0]
    lu,lv=np.hypot(*u),np.hypot(*v); u=u/lu;v=v/lv
    for a in np.arange(2,lu-2,2.8):
        for bb in np.arange(3.2,lv-2.5,11):
            for q in(0,5.2):
                if random.random()<.33:
                    p=o+u*a+v*(bb+q); pt=Point(*p)
                    if g.buffer(-1.5).contains(pt) and not len(bt.query(pt,'dwithin',1.2)) and not len(rr.query(pt,'intersects')): pc.append([round(p[0]*10),round(p[1]*10),round(math.atan2(v[1],v[0])*100),random.randrange(8)])
print('parked',len(pc))
# ================= harbour district: 2 km circle in full detail
HC=(-686,1154); HR=2050; circ=Point(*HC).buffer(HR,64)
from shapely import union_all
def near_c(g): return g.intersects(circ)
rd_=[e for e in car if near_c(e['l'])]
asph=union_all([e['l'].buffer(e['w']/2,join_style='round',cap_style='round',quad_segs=4) for e in rd_])
main_=[e for e in rd_ if e['c']<=5]
bw={0:2.4,1:2.4,2:2.4,3:2.2,4:1.6,5:1.5}
walk=union_all([e['l'].buffer(e['w']/2+bw[e['c']],quad_segs=4) for e in main_])
closed=asph.buffer(2.2,quad_segs=4).buffer(-2.2,quad_segs=4)       # rounded street corners
# strips between opposite carriageways become planted medians
two=union_all([e['l'].buffer(e['w']/2) for e in rd_ if e['c']<=3])
gap=two.buffer(4.6).buffer(-4.6).difference(asph.buffer(.25))
med=[]; print('gap',round(gap.area),'oneway main',sum(1 for e in rd_ if e['ow'] and e['c']<=3),'main',sum(1 for e in rd_ if e['c']<=3))
owl=shapely.STRtree([e['l'] for e in rd_ if e['ow'] and e['c']<=3])
for g in polys(gap):
    g=g.buffer(-.35).buffer(.35)
    for g in polys(g):
        if g.area>14 and len(owl.query(g,'dwithin',6))>=2: med.append(g)
medu=union_all(med) if med else Polygon()
bu=union_all([b.buffer(.02) for b in BP if near_c(b)])
park=union_all([g for g in pk])
sh_=[]
for r in geo(rd('place')):
    if r['confidence']<.5 or not near_c(r['g']): continue
    i=bt.query_nearest(r['g'],max_distance=14)
    if len(i): sh_.append(int(i[0]))
fc=[]
for i in set(sh_):
    b=BP[i]
    if b.area>4000: continue
    f=b.buffer(7,join_style='mitre',quad_segs=2).difference(b)
    if f.distance(walk)<3: fc.append(f)
fore=union_all(fc).intersection(walk.buffer(9)); fore=union_all([fore,walk]).buffer(1.2,join_style='mitre').buffer(-1.2,join_style='mitre')
print('forecourts',len(fc),round(fore.area-walk.area))
S1=fore.difference(closed).difference(bu).difference(medu).difference(park.buffer(-1)).intersection(L).intersection(circ)
hb=box(-1160,940,-380,1420)
# paved quay round the harbour basin
cst=L.boundary.intersection(hb); quay=cst.buffer(13).intersection(L).intersection(hb).difference(closed).difference(bu).difference(park.buffer(-.5)).difference(S1)
ped=union_all([e['l'].buffer(e['w']/2+(1.2 if e['c']==9 else .3)) for e in edges if e['c'] in(9,10,13) and near_c(e['l'])]).intersection(L).difference(closed).difference(S1).difference(quay).difference(bu)
def clean(g,a): return [p.simplify(.06) for p in polys(g.buffer(-.12).buffer(.12)) if p.area>a]
SP=[(0,p) for p in clean(S1,3)]+[(1,p) for p in clean(medu.intersection(L),6)]+[(2,p) for p in clean(quay,6)]+[(3,p) for p in clean(ped,4)]
print('pavement polys',len(SP),'median',len(med),round(medu.area),round(time.time()-T))
def drape(p):                                       # cut a polygon along the terrain triangles so that it lies flat on them
    a,b,c,d=p.bounds; out=[]; shapely.prepare(p)
    for j in range(int((b-gz0)//G),int((d-gz0)//G)+1):
        for i in range(int((a-gx0)//G),int((c-gx0)//G)+1):
            A,B_,C_,D_=(xs[i],zs[j]),(xs[i+1],zs[j]),(xs[i],zs[j+1]),(xs[i+1],zs[j+1])
            if not p.intersects(box(*A,*D_)): continue
            for tri in((A,B_,C_),(B_,D_,C_)):
                for q in polys(Polygon(tri).intersection(p)):
                    if q.area<.03: continue
                    for t in shapely.get_parts(shapely.constrained_delaunay_triangles(q)):
                        co=shapely.get_coordinates(t)[:3]
                        cr=(co[1]-co[0])[0]*(co[2]-co[0])[1]-(co[1]-co[0])[1]*(co[2]-co[0])[0]
                        if abs(cr)<.01: continue
                        out.append(co[::-1] if cr>0 else co)
    return out
pave=[];kerb=[]
def tiles(p,s=160):
    a,b,c,d=p.bounds
    if c-a<s and d-b<s: return [p]
    return [q for i in range(int(a//s),int(c//s)+1) for j in range(int(b//s),int(d//s)+1) for q in polys(shapely.clip_by_rect(p,i*s,j*s,i*s+s,j*s+s)) if q.area>.03]
kbuf={0:closed.boundary.buffer(.22),2:cst.buffer(.4)}; ktree={k:(lambda P:(shapely.STRtree(P),P))([q for g in polys(v) for q in tiles(g)]) for k,v in kbuf.items()}
def onedge(k,r):
    T,P=ktree[k]; i=T.query(r,'intersects'); return r.intersection(union_all([P[j] for j in i])) if len(i) else r.intersection(Polygon())
import base64
def pack(tris):
    vi={};V=[];I=[]
    for t in tris:
        for x,z in t:
            k=(round(x*20-HC[0]*20),round(z*20-HC[1]*20))
            if k not in vi: vi[k]=len(V)//2; V+=k
            I.append(vi[k])
    return V,I
tl=collections.defaultdict(list)
for k,p in SP:
    for t in (t for q in tiles(p) for t in drape(q)):
        c=t.mean(0); tl[(k,int(c[0]//350),int(c[1]//350))].append(t)
    if k<3:
        for r in [p.exterior,*p.interiors]:
            r=shapely.geometry.LineString(r.coords); o=1 if shapely.geometry.LinearRing(r.coords).is_ccw else -1
            if r is not None:
                seg_=r if k==1 else onedge(k,r)
                seg_=shapely.line_merge(seg_) if seg_.geom_type!='LineString' else seg_
                for q in shapely.get_parts(seg_):
                    if q.geom_type=='LineString' and q.length>.8: kerb.append([k]+ring(q.simplify(.05).coords,20))
for (k,a,b),v in tl.items():
    V,I=pack(v); pave.append([k,V,I])
print('pave tris',sum(len(p[2])//3 for p in pave),'kerbs',len(kerb),round(time.time()-T))
# ---- real street furniture from the map
furn=collections.defaultdict(list); inf=geo(rd('infrastructure'))
ctree=shapely.STRtree([e['l'] for e in car]); 
def road_at(p): 
    e=car[ctree.nearest(p)]; d=e['l'].project(p); a=e['l'].interpolate(max(0,d-.6)); b=e['l'].interpolate(min(e['l'].length,d+.6)); return e,e['l'].interpolate(d),math.atan2(b.y-a.y,b.x-a.x)
FK=dict(bench='bench',waste_basket='bin',recycling='recy',bus_stop='bus',traffic_signals='sig',bollard='boll',artwork='art',information='info',drinking_water='tap',toilets='wc',post_box='post',bicycle_parking='bike',atm='atm',viewpoint='view',crossing='cross',picnic_table='pic',street_lamp='lamp')
rtree=shapely.STRtree([e['l'].buffer(e['w']/2+.35) for e in car])
for r in inf:
    k=FK.get(r['class']); g=r['g']
    if not k or not g.centroid.within(circ): continue
    p=g.centroid
    if k=='cross':
        e,q,t=road_at(p)
        if q.distance(p)<2.5 and e['c']<=6: furn[k].append([round(q.x*10),round(q.y*10),round(t*100),round(e['w']*10)])
        continue
    e,q,t=road_at(p); x,z=p.x,p.y
    if len(rtree.query(p,'intersects')):              # move things that the map puts on the carriageway to the kerb
        dx,dz=x-q.x,z-q.y; d=math.hypot(dx,dz)
        if d<.05: dx,dz,d=-math.sin(t),math.cos(t),1
        o=e['w']/2+1.1; x,z=q.x+dx/d*o,q.y+dz/d*o
    if len(bt.query(Point(x,z),'intersects')): continue
    furn[k].append([round(x*10),round(z*10),round(math.atan2(q.x-x,q.y-z)*100)])
walls=[]
for r in inf:
    if r['subtype']=='barrier' and r['class'] in('wall','fence','hedge','retaining_wall','guard_rail') and r['g'].geom_type=='LineString' and near_c(r['g']): walls.append([{'wall':0,'retaining_wall':0,'fence':1,'guard_rail':1,'hedge':2}[r['class']]]+ring(r['g'].simplify(.1).coords))
print({k:len(v) for k,v in furn.items()},'walls',len(walls))
# hedges and trees on the medians, hedges
hed=[]
for g in med:                                       # hedge plants fill the median up to its kerb
    m=g.buffer(-.75).intersection(L)
    for q in polys(m):
        ts=[t for t in shapely.get_parts(shapely.constrained_delaunay_triangles(q)) if t.area>.01]
        if not ts or q.area>1500: continue
        for t in random.choices(ts,[t.area for t in ts],k=int(q.area/.9)):
            c=shapely.get_coordinates(t)[:3]; u,v=random.random(),random.random()
            if u+v>1: u,v=1-u,1-v
            x,z=c[0]+(c[1]-c[0])*u+(c[2]-c[0])*v
            if math.sin(x*.11)+math.sin(z*.13+2)>-1.1: hed.append([round(x*10),round(z*10)])
tr_=[t for t in tr_ if not (medu.buffer(.2).contains(Point(t[0]/10,t[1]/10)))]
for g in med:
    c=g.buffer(-.8)
    if c.is_empty: continue
    a,b,cc,d=g.bounds; n=int(g.area/45)
    for _ in range(n):
        x,z=random.uniform(a,cc),random.uniform(b,d); p=Point(x,z)
        if c.contains(p) and all(math.hypot(t[0]/10-x,t[1]/10-z)>6 for t in tr_[-40:]): tr_.append([round(x*10),round(z*10),0 if random.random()<.6 else 3])
# ---- shops: every open place with a street front gets a unit on its real building
CATS=[('food',('restaurant','eatery','cafe','coffee','bar','pub','bakery','food_','taverna','ice_cream','pizz','grill','dessert','club')),('shop',('store','shop','supermarket','market','pharmacy','boutique','mall')),('stay',('hotel','lodging','resort','bed_and')),('sight',('historic','museum','landmark','park','beach','lighthouse','library','stadium','worship','marina','theatre')),('service',('bank','hospital','gas_station','school','university','police','post_office','bus','public_transit','rental','real_estate','travel','beauty','salon','wellness','financial','taxi','laundry','fitness'))]
def sty(c):                                         # interior: 0 taverna 1 bar 2 cafe 3 clothes 4 market 5 pharmacy 6 office 7 gifts
    for k,w in((5,('pharm',)),(1,('bar','pub','club')),(2,('cafe','coffee','bakery','ice_cream','dessert')),(0,('restaurant','eatery','fast_food')),(3,('fashion','apparel','sporting','jewel','shoe')),(4,('food_and','convenience','supermarket','grocery','market')),(7,('gift','flower','specialty','shop','store')),):
        if any(q in c for q in w): return k
    return 6
sg=[];pl=[];seen=set();slot=collections.Counter();terr=[]
hw=lambda p: p.distance(Point(*HC))<HR
def terrace(ax,az,nx_,nz_,w,n):
    tx,tz=-nz_,nx_
    for i in range(n):
        o=(i+.5)/n*w-w/2; dd=2.3+1.9*(i%2)
        x,z=ax+tx*o+nx_*dd,az+tz*o+nz_*dd; p=Point(x,z)
        if len(rtree.query(p.buffer(.7),'intersects')) or len(bt.query(p,'dwithin',.8)) or not L.contains(p): continue
        if any(abs(t[0]/10-x)<1.7 and abs(t[1]/10-z)<1.7 for t in terr[-60:]): continue
        terr.append([round(x*10),round(z*10),round(math.atan2(nx_,nz_)*100),random.randrange(100)])
for r in sorted(geo(rd('place')),key=lambda r:-r['confidence']):
    p=r['g']; inn=hw(p)
    if r['confidence']<(.5 if inn else .75) or (r['operating_status'] or 'open')!='open': continue
    c=(r['basic_category'] or ''); k=next((i for i,(n,w) in enumerate(CATS) if any(q in c for q in w)),None)
    nm=name(r).strip()
    if k is None or not nm or len(nm)>34 or nm.lower() in seen: continue
    if not W.contains(p) or not L.contains(p): continue
    seen.add(nm.lower()); pl.append([nm,round(p.x),round(p.y),k])
    if k==3: continue
    i=bt.query_nearest(p,max_distance=26 if inn else 20)
    if not len(i): continue
    b=BP[i[0]]; co=list(b.exterior.coords); best=None
    for q in range(len(co)-1):
        a,d=co[q],co[q+1]; ln=math.dist(a,d)
        if ln<3.6: continue
        cap=max(1,int(ln/6)); used=slot[(i[0],q)]
        if used>=cap: continue
        mx,mz=(a[0]+d[0])/2,(a[1]+d[1])/2; nxx,nzz=(d[1]-a[1])/ln,-(d[0]-a[0])/ln
        if b.contains(Point(mx+nxx*.3,mz+nzz*.3)): nxx,nzz=-nxx,-nzz
        o=Point(mx+nxx*1.6,mz+nzz*1.6)
        if len(bt.query(o,'intersects')): continue
        e=car[ctree.nearest(o)]; rdst=o.distance(e['l'])+.5*LineString([a,d]).distance(p)+(0 if (Point(mx+nxx*4,mz+nzz*4).distance(e['l'])<Point(mx,mz).distance(e['l'])) else 12)
        if best is None or rdst<best[0]: best=(rdst,q,a,d,ln,nxx,nzz,cap)
    if not best or best[0]>60: continue
    _,q,a,d,ln,nxx,nzz,cap=best; ux,uz=(d[0]-a[0])/ln,(d[1]-a[1])/ln
    want=min(max((LineString([a,d]).project(p)/ln*cap),0),cap-.01); free_=[s for s in range(cap) if (i[0],q,s) not in slot]
    if not free_: continue
    s=min(free_,key=lambda s:abs(s+.5-want)); slot[(i[0],q,s)]=1; slot[(i[0],q)]+=1; f=(s+.5)/cap; w=min(ln/cap*.94,8)
    ax,az=a[0]+(d[0]-a[0])*f,a[1]+(d[1]-a[1])*f; st=sty(c) if k!=2 else 8
    sg.append([nm,round((ax+nxx*.02)*10),round((az+nzz*.02)*10),round(math.atan2(nxx,nzz)*100),round(w*10),k,st])
    if inn and st<=2: terrace(ax,az,nxx,nzz,w,4 if st==0 else 3)
print('shops',len(sg),'in circle',sum(1 for s in sg if math.hypot(s[1]/10-HC[0],s[2]/10-HC[1])<HR),'tables',len(terr),'places',len(pl),'hedges',len(hed),round(time.time()-T))
E=[[e['a'],e['b'],e['c'],round(e['w']*10),e['ow'],e['n']]+ring(e['l'].coords[1:-1] if len(e['l'].coords)>2 else [],10) if len(e['l'].coords)>2 else [e['a'],e['b'],e['c'],round(e['w']*10),e['ow'],e['n']] for e in edges]
def dump(n,rows):
    with open(f'site/{n}.json','w') as f: f.write('[\n'+',\n'.join(json.dumps(r,separators=(',',':'),ensure_ascii=False,default=int) for r in rows)+'\n]')
dump('terrain',[dict(gx0=gx0,gz0=gz0,G=G,nx=nx,nz=nz,x0=round(x0),x1=round(x1),z0=round(z0),z1=round(z1),lon0=LON0,lat0=LAT0,kx=KX,ky=KY),*[[int(v) for v in r] for r in Hd],mask,ct,*coast])
dump('roads',[names,[round(v*10) for p in nl for v in p],*E]); dump('buildings',bl); dump('areas',areas); dump('street',[pave,kerb,dict(furn),walls,hed,terr]); dump('props',[tr_,pc]); dump('places',[sg,pl])
for n in BI:
    pass
json.dump([[n,p.centroid.x,p.centroid.y,p.area] for n,p in zip(BI,BP) if n],open('named.json','w'))
print(round(time.time()-T))
