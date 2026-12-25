import sys,json,math,subprocess
# usage: v.py out  name,x,z,tx,tz,h,pitch ...   (looks from x,z to tx,tz) runs two browsers side by side
out=sys.argv[1]; cols=int(sys.argv[2]); V=[]
for a in sys.argv[3:]:
    f=a.split(','); x,z,tx,tz,h,p=map(float,f[1:7]); t=f[7] if len(f)>7 else 'day'
    V.append([f[0],x,z,math.atan2(-(tx-x),-(tz-z)),p,h,t])
P=[subprocess.Popen(['/tmp/work/o.sh',json.dumps(V[i::2])]) for i in range(2) if V[i::2]]
[p.wait() for p in P]
subprocess.run(['python3','/tmp/work/sheet.py',out,str(cols),'900','536']+['/tmp/work/%s.jpg'%v[0] for v in V],stdout=subprocess.DEVNULL)
