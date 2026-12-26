// GPU allocation ledger, with labels
window.__L=(()=>{const P=WebGL2RenderingContext.prototype,B=new Map,T=new Map,R=new Map;let cb={},ct={},cr=null,unit=0;const S={peak:0,tot:0,up:0};
const add=n=>{S.tot+=n;S.peak=Math.max(S.peak,S.tot)};const set=(m,o,n,l)=>{if(!o)return;const p=m.get(o);add(n-(p?p.n:0));m.set(o,{n,l})};
const w=(k,f)=>{const o=P[k];P[k]=function(...a){const r=o.apply(this,a);try{f.apply(this,a)}catch(e){}return r}};
const bpp=f=>({0x881A:8,0x8814:16,0x8229:1,0x822B:2,0x8058:4,0x8C43:4,0x822D:2,0x822F:4,0x8C3A:4,0x81A6:4,0x81A5:2,0x88F0:4,0x8CAC:4,0x822E:4,0x8230:8}[f]||4);
const stk=()=>(new Error().stack||'').split('\n').filter(s=>!/gpu|__L|three|evaluate|eval/.test(s)).slice(0,2).map(s=>s.trim().replace(/https?:\/\/[^/]+/,'')).join('<');
w('bindBuffer',(t,x)=>{cb[t]=x});w('bindVertexArray',()=>{delete cb[0x8893]});
w('bufferData',function(t,d){let x=cb[t]||(t==0x8893?this.getParameter(0x8895):null);const n=typeof d=='number'?d:d?.byteLength||0;set(B,x,n,'buf')});
w('deleteBuffer',x=>{const p=B.get(x);if(p){add(-p.n);B.delete(x)}});
w('activeTexture',u=>{unit=u});w('bindTexture',(t,x)=>{ct[unit+'_'+t]=x});const cur=t=>ct[unit+'_'+((t>=0x8515&&t<=0x851A)?0x8513:t)];
w('texStorage2D',(t,l,f,W,H)=>set(T,cur(t),W*H*bpp(f)*(l>1?1.333:1)*(t==0x8513?6:1),W+'x'+H+' l'+l+' f'+f.toString(16)));
w('texStorage3D',(t,l,f,W,H,D)=>set(T,cur(t),W*H*D*bpp(f)*(l>1?1.333:1),W+'x'+H+'x'+D+' f'+f.toString(16)));
w('texImage2D',(...a)=>{if(a[1])return;const s=a[5],W=a.length>6?a[3]:s.width,H=a.length>6?a[4]:s.height;set(T,cur(a[0]),W*H*bpp(a[2]),W+'x'+H+' img '+a[2].toString(16))});
w('deleteTexture',x=>{const p=T.get(x);if(p){add(-p.n);T.delete(x)}});
w('bindRenderbuffer',(t,x)=>{cr=x});w('renderbufferStorage',(t,f,W,H)=>set(R,cr,W*H*bpp(f),W+'x'+H));w('renderbufferStorageMultisample',(t,s,f,W,H)=>set(R,cr,W*H*bpp(f)*s,W+'x'+H+' x'+s));
w('deleteRenderbuffer',x=>{const p=R.get(x);if(p){add(-p.n);R.delete(x)}});
const cv=new Set;const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){if(t=='2d')cv.add(new WeakRef(this));return gc.call(this,t,...a)};
const M=x=>+(x/1048576).toFixed(1),sum=m=>[...m.values()].reduce((a,v)=>a+v.n,0),top=(m,k)=>[...m.values()].sort((a,b)=>b.n-a.n).slice(0,k).map(v=>v.l+' '+M(v.n));
return k=>({now:M(S.tot),peak:M(S.peak),buf:M(sum(B)),bufTop:top(B,12),nb:B.size,tex:M(sum(T)),texTop:top(T,k||24),rb:M(sum(R)),rbTop:top(R,6),canv:[...cv].map(r=>r.deref()).filter(Boolean).filter(c=>c.width*c.height>250000).map(c=>c.width+'x'+c.height),canvMB:M([...cv].map(r=>r.deref()).filter(Boolean).reduce((a,c)=>a+c.width*c.height*4,0))})})();
