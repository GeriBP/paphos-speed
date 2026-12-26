// metres of street with a wall standing on the asphalt: node tests/gfx.js, then curl --data-binary @tests/onroad.js localhost:8200/eval
const w=await import('./world.js'),W=w.W,H=[];let n=0;const seen=new Set;
for(const e of W.edges){if(e.c>7||W.paved?.(e)||e.gone)continue;for(let d=.5;d<e.len;d+=1){const [a,b]=w.cut(e.p,e.cum,d,Math.min(e.len,d+.3));const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;const h=e.w/2-.35;let bad=0;for(let o=-h;o<=h;o+=.5){const x=a[0]+tz*o,z=a[1]-tx*o;n++;const q=w.hitWalls(x,z,.3,w.floorH(x,z,w.TOP)+.5);if(q){bad=1;break}}if(bad)H.push([e.i,e.c,Math.round(a[0]*10)/10,Math.round(a[1]*10)/10])}}
const E={};for(const q of H){(E[q[0]]=E[q[0]]||{c:q[1],n:0,at:[q[2],q[3]]}).n++}
return {n,metres:H.length,byClass:H.reduce((o,q)=>(o[q[1]]=(o[q[1]]||0)+1,o),{}),edges:Object.keys(E).length,E}
