import json,sys,math
B=json.load(open('/tmp/work/site/buildings.json'))
def ring(a):
    x,z=a[0],a[1];o=[(x/10,z/10)]
    for i in range(2,len(a),2): x+=a[i];z+=a[i+1];o.append((x/10,z/10))
    return o
for bi in map(int,sys.argv[1:]):
    b=B[bi];p=ring(b[3:]);n=len(p);A=sum(p[i][0]*p[(i+1)%n][1]-p[(i+1)%n][0]*p[i][1] for i in range(n))
    if A<0:p=p[::-1]
    print(bi,'kind',b[0],'h',b[1]/10,'fl',b[2],'A',round(abs(A)/2))
    for i in range(n):
        a,q=p[i],p[(i+1)%n];dx,dz=q[0]-a[0],q[1]-a[1];l=math.hypot(dx,dz) or 1
        c='N NE E SE S SW W NW'.split()[round(math.degrees(math.atan2(dz/l,dx/l))/45)%8]
        print('  e%d (%.0f,%.0f) l%.1f %s'%(i,a[0],a[1],l,c),end='')
    print()
