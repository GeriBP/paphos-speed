#!/bin/bash
# v.sh out "name,x,z,tx,tz,pitch[,eye]" ... : views from a point towards a target, then a contact sheet; split over 3 browsers
cd /tmp/work/t; out=$1; shift; python3 - "$@" > /tmp/work/t/views.txt <<'P'
import sys,math,json
L=[]
for a in sys.argv[1:]:
    v=a.split(',');x,z,tx,tz,p=map(float,v[1:6]);e=float(v[6]) if len(v)>6 else 1.8
    L.append([v[0],x,z,math.atan2(-(tx-x),-(tz-z)),p,e]+([v[7]] if len(v)>7 else ["day"]))
k=max(1,min(3,(len(L)+2)//3))
for i in range(k): print(json.dumps(L[i::k]))
P
while read -r l; do timeout 170 node look.js "$l" 2>&1 | grep -v "Failed to load\|toNonIndexed" & done < views.txt; wait
f=(); for a in "$@"; do f+=("../${a%%,*}.jpg"); done; python3 grid.py ../$out.jpg "${f[@]}"
