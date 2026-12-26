# the racing line: fastest smooth line through the free space round the lap. dump.json -> line.json
import json, sys, os, numpy as np, scipy.sparse as sp
from scipy.ndimage import distance_transform_edt as edt, map_coordinates
import osqp
DIR=os.environ.get('LAP','.'); BOSS=DIR=='bs'
D=json.load(open(DIR+'/dump.json')); S=np.array([q[:2] for q in D['S']],float); C=.25
OFF=1. if BOSS else 2.2; CLEAR=1.6 if BOSS else 1.35; WALL=2. if BOSS else 2.1
c=np.array(D['cells']); x0,z0=c[:,0].min()-3,c[:,1].min()-3; W=int((c[:,0].max()+3-x0)/C); H=int((c[:,1].max()+3-z0)/C)
off=np.full((H,W),99.,np.float32); land=np.zeros((H,W),bool)
ix=np.round((c[:,0]-.125-x0)/C).astype(int); iz=np.round((c[:,1]-.125-z0)/C).astype(int)
for a in (0,1):
    for b in (0,1): off[iz-a+1,ix-b+1]=c[:,2]; land[iz-a+1,ix-b+1]=c[:,3]>.5
obs=np.zeros((H,W),bool)
def put(x,z):
    i=((np.asarray(z)-z0)/C).astype(int); j=((np.asarray(x)-x0)/C).astype(int); k=(i>=0)&(i<H)&(j>=0)&(j<W); obs[i[k],j[k]]=True
h=np.array([[float(v) for v in k.split(',')[:2]] for k in D['hits']])*C+C/2; put(h[:,0],h[:,1])
def wall(a,b): n=int(np.hypot(a[0]-b[0],a[1]-b[1])/.1)+2; t=np.linspace(0,1,n); put(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
for w in D['walls']: w=[float(v) for v in w.split(',')]; wall(w[:2],w[2:4])
hits=obs.copy(); obs[:]=False
for w in D['walls']: w=[float(v) for v in w.split(',')]; wall(w[:2],w[2:4])
walls=obs; obs=hits.copy()
if not BOSS: wall((26,1222),(131.5,1437))                                 # the strip between the two sides of Poseidonos
clear=edt(~obs)*C; clear=np.minimum(clear, edt(land)*C-.6)
X=x0+(np.arange(W)+.5)*C; Z=z0+(np.arange(H)+.5)*C; XX,ZZ=np.meshgrid(X,Z)
lim=np.full((H,W),OFF,np.float32); 
if BOSS: lim[np.hypot(XX-594.5,ZZ+1641)<11.5]=0       # the island of the roundabout
else:
    lim[(XX<-846)&(ZZ>1112)]=99       # the open ground at the harbour
    lim[np.hypot(XX+642,ZZ-999)<8.5]=-.5; lim[np.hypot(XX+317.5,ZZ-837.5)<7]=1.3   # islands
marg=np.minimum(np.minimum(clear-CLEAR,edt(~walls)*C-WALL), lim-off)                          # > 0: he can be there
def samp(F,x,z): return map_coordinates(F,[(z-z0)/C-.5,(x-x0)/C-.5],order=1,mode='nearest')
# the way round, before it is made fast
i=lambda s:int(s/2)
A=[S[:i(772)], np.array([[-323,848],[-316,846.6],[-309.5,843],[-307.5,836],[-304,831]]), S[i(828):i(3386)], np.array([[-870,1122],[-893,1128],[-912,1139],[-930,1146],[-944.5,1149.5],[-956,1156.6],[-967,1161],[-978.6,1165.6]])]
P=np.vstack(A) if not BOSS else S.copy()
def res(P,n=None,ds=2.):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; k=np.r_[True,np.diff(d)>1e-6]; n=n or int(round(d[-1]/ds))+1; t=np.linspace(0,d[-1],n); return np.c_[np.interp(t,d[k],P[k,0]),np.interp(t,d[k],P[k,1])]
P=res(P)
def frame(P):
    T=np.gradient(P,axis=0); T/=np.hypot(*T.T)[:,None]; return T,np.c_[T[:,1],-T[:,0]]     # n: to the left
def bounds(P,N,R=9):
    o=np.arange(0,R+.01,.125); r=[]
    for sg in (1,-1):
        M=np.array([samp(marg,P[:,0]+N[:,0]*u*sg,P[:,1]+N[:,1]*u*sg) for u in o]); bad=M<0; f=bad.argmax(0); f[~bad.any(0)]=len(o)
        r.append(np.maximum(0,(f-1)*.125))
    m0=samp(marg,P[:,0],P[:,1]); return -r[1],r[0],m0
def curv(P):
    a=np.roll(P,2,0);b=P;c=np.roll(P,-2,0); d1=b-a;d2=c-b; th=np.arctan2(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0],(d1*d2).sum(1)); k=np.abs(th)/((np.hypot(*d1.T)+np.hypot(*d2.T))/2); k[:2]=k[-2:]=0; return k
def lap(P,g=8.2*1.17**2,pull=4.6*1.2,brk=7.,top=48 if BOSS else 34):
    k=curv(P); w=np.hypot(*np.diff(P,axis=0).T); v=np.minimum(top,np.sqrt(g/np.maximum(k,2e-3))); v[:8]=0.1
    for j in range(len(v)-2,-1,-1): v[j]=min(v[j],np.sqrt(v[j+1]**2+2*brk*w[j])) if j>8 else v[j]
    for j in range(8,len(v)): v[j]=min(v[j],np.sqrt(v[j-1]**2+2*pull*w[j-1]))
    return (w/np.maximum(v[1:],1))[8:].sum(),v
if __name__=='__main__':
    best=None; n_it=70; wgt=np.ones(len(P))
    for it in range(n_it):
        P=res(P); n=len(P); T,N=frame(P); lo,hi,m0=bounds(P,N); st=1.6 if it<40 else .5
        g=np.stack([samp(np.gradient(marg,C)[1],P[:,0],P[:,1]),samp(np.gradient(marg,C)[0],P[:,0],P[:,1])],1); push=np.where(m0<0,np.sign((g*N).sum(1))*np.minimum(.6,.2-m0),0)
        lo=np.maximum(lo,-st); hi=np.minimum(hi,st); b=m0<0; lo[b]=push[b]-.05; hi[b]=push[b]+.05
        lo[:10]=-1e-3; hi[:10]=1e-3; lo[-3:]=-1e-3; hi[-3:]=1e-3; bad=hi-lo<2e-3; hi[bad]=lo[bad]+2e-3
        O=sp.vstack([sp.diags(N[:,0]),sp.diags(N[:,1])]).tocsr(); I=sp.identity(2)
        d2=sp.diags([1.,-2.,1.],[0,1,2],shape=(n-2,n))/4; d1=sp.diags([-1.,1.],[0,1],shape=(n-1,n))/2.; d3=sp.diags([-1.,3.,-3.,1.],[0,1,2,3],shape=(n-3,n))/8.
        w=np.interp(np.arange(n),np.linspace(0,n-1,len(wgt)),wgt)[1:-1]
        lam=.012; K=sp.vstack([sp.kron(I,sp.diags(w)@d2), sp.kron(I,lam*d1), sp.kron(I,1.*d3)]).tocsr(); q=np.r_[P[:,0],P[:,1]]
        M=(K@O).tocsc(); m=osqp.OSQP(); m.setup((M.T@M).tocsc()*1e3,M.T@(K@q)*1e3,sp.identity(n,format='csc'),lo,hi,verbose=False,eps_abs=1e-4,eps_rel=1e-4,max_iter=6000,polishing=False); r=m.solve()
        P=P+N*np.clip(r.x,lo,hi)[:,None]
        # where the bends cost most time: slow ones count more
        t,v=lap(P)
        wgt=np.clip((14/np.maximum(v,6))**1.0,.45,2.2)
        if it%10==9 or it==n_it-1: print(it,round(t,2),'len',round(np.hypot(*np.diff(P,axis=0).T).sum()),'min margin',round(samp(marg,P[:,0],P[:,1]).min(),2), 'moved',round(abs(r.x).max(),2),flush=True)
    P=res(P); T,N=frame(P); mg=np.minimum(clear-(1.35 if BOSS else 1.0),lim-off+.4); marg0=marg; marg=mg; lo,hi,_=bounds(P,N,6)
    print('bad',[(int(k*2),round(float(m),2)) for k,m in enumerate(samp(marg0,P[:,0],P[:,1])) if m<-.15][:30])
    json.dump(dict(p=P.round(2).tolist(),lo=lo.round(1).tolist(),hi=hi.round(1).tolist()),open(DIR+'/line.json','w'))
