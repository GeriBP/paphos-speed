# makes every mapped roundabout one-way, clockwise (Cyprus drives on the left): python3 roundabouts.py <game folder> <list from tests/roundabouts.js>
# The map source marks only the named junctions as one-way. A line "index:direction:0" is an edge that still runs both ways.
import json,re,sys
f=sys.argv[1]+'/roads.json'; L=open(f,encoding='utf-8').read().split('\n'); D=json.loads('\n'.join(L)); n=0
at=next(i for i,l in enumerate(L) if l.rstrip(',')==json.dumps(D[2],separators=(',',':')))
for i,d in re.findall(r'(\d+):(-?1):0\b',open(sys.argv[2]).read()):
    i=int(i); r=D[i+2]; assert r[4]==0; r[4]=1 if d=='1' else 2; j=at+i; c=',' if L[j].endswith(',') else ''
    L[j]=json.dumps(r,separators=(',',':'))+c; n+=1
s='\n'.join(L); assert json.loads(s)==D; open(f,'w',encoding='utf-8').write(s); print(n,'road pieces are one-way now')
