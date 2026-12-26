// Buildings: every wall carries real measurements (metres along, metres up), and the shader draws windows that are
// really set back into it: reveals, frames, shutters, curtains, reflections, and rooms behind the shop windows.
import * as THREE from 'three';
import { W, Buf, rnd, groundH, hashWall, hitWalls, patch, col, ring } from './world.js';
import { Kit, C as KC, TX, inset, buildText } from './kit.js';
import { REAL, CUSTOM, autoStyle, inZone, seen } from './real.js';
import { GONE } from './sites.js';
import { buildCustom, extras } from './custom.js';

export const sky = { hor: { value: new THREE.Color('#c4dcea') }, top: { value: new THREE.Color('#2f74c4') }, sun: { value: new THREE.Vector3(0, 1, 0) } };
const WALLS = { 0: ['#f1e8d6', '#f6f1e7', '#ecd9b6', '#e9c79c', '#f3dfc2', '#e2c49a', '#f0d2b4', '#e7e2d6'], 1: ['#f4eee1', '#efe3cb', '#e8d3ae', '#f7f3ea', '#e4c8a2', '#efd4b0', '#e9ddc8', '#f0e0c4', '#dfbf98'], 2: ['#ebe2d2', '#dcd3c5', '#f1eadc', '#cfc7ba', '#e2c9a2'], 3: ['#f6f0e4', '#efdcbc', '#f8f4ec', '#ecd2ac', '#f3e6cf'], 4: ['#cbc8c0', '#b9bdbf', '#d6cfc0'], 5: ['#dcc08c', '#d3b67e'], 6: ['#d8d8d4'] };
const HEAD = `varying vec2 vF;varying vec3 vN2;flat varying vec4 vK;uniform vec3 uHor,uTop,uSun;vec3 gE=vec3(0.);float gM=0.,gSeed=0.;
float aa(float a,float b,float x,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
float rect(vec2 p,vec2 a,vec2 b,float w){return aa(a.x,b.x,p.x,w)*aa(a.y,b.y,p.y,w);}
vec3 pal(float h){return h<.16?vec3(.75,.12,.1):h<.3?vec3(.9,.62,.12):h<.44?vec3(.12,.34,.62):h<.58?vec3(.85,.83,.76):h<.7?vec3(.16,.45,.24):h<.82?vec3(.5,.2,.4):h<.92?vec3(.92,.42,.16):vec3(.12,.12,.14);}
vec3 mirror(vec3 V,vec3 N){vec3 R=reflect(V,N);float az=atan(R.x,R.z);float sk=.07+.15*vn(vec2(az*9.,1.))+.05*step(.5,vn(vec2(az*40.,3.)));vec3 d=normalize(vec3(R.x,max(R.y,.01),R.z));vec3 c=skyL(d);vec2 cu=vec2(az*.1591549+.5,sqrt(d.y)*.499+.0005);vec3 cl=textureLod(gCloud,cu,1.).rgb;float ca=textureLod(gCloud,cu+vec2(0.,.5),1.).r*gAir.w;c=c*(1.-ca)+cl*cl*gPeak.rgb*gAir.w;
 vec3 low=(gSunC*max(gSun.y,.04)*.05+skyL(vec3(R.x,.5,R.z))*.22)*vec3(1.,.95,.86)*(.55+.9*vn(vec2(az*23.,R.y*30.)));return mix(low,c,smoothstep(sk-.012,sk+.012,R.y));}
float glow(vec2 p,float s){ float H=vK.w>1.8&&vK.w<5.?vK.w:3.,y=mod(p.y,H),far=clamp(1.4-fwidth(p.x)*7.,0.,1.); vec2 k=vec2(floor(p.x/.62+s*9.),floor(p.x/1.45+s*5.)); float a=h21(vec2(k.x,s*31.)),b=h21(vec2(k.y,s*57.));
 float g=.52+.62*smoothstep(.2,2.5,y); g*=mix(1.,.42,(1.-smoothstep(.0,.05,y-(.35+a*.95)))*step(.3,a)*far); g*=mix(1.,.62,step(.62,b)*aa(1.35,1.95,y,.02)*aa(.22,.78,fract(p.x/1.45+s*5.),.02)*far); g+=.55*exp(-pow((y-2.15)*4.,2.)-pow((fract(p.x/1.45+s*5.)-.5)*5.,2.))*step(b,.45); return g; }
vec3 room(vec2 h,vec2 S,float uw,float st,float sd){ float H=2.95,Z=st<2.5?6.:4.2; vec2 a=vec2(S.x>0.?uw:0.,S.y>0.?H:0.); float tx=(a.x-h.x)/(abs(S.x)<1e-4?1e-4:S.x),ty=(a.y-h.y)/(abs(S.y)<1e-4?1e-4:S.y),t=min(min(tx,ty),Z); vec2 p=h+S*t,q0=p; vec3 c; bool warm=st<2.5;
 if(t==ty){ if(S.y>0.){ vec2 g=abs(fract(vec2(p.x/1.6,t/1.4))-.5); c=vec3(.78,.76,.7)*(warm?.55:.9)+(warm?vec3(1.,.72,.4):vec3(1.))*1.5*step(g.x,warm?.09:.32)*step(g.y,.09); } else { vec2 g=fract(vec2(p.x,t)/.6); c=(warm?vec3(.42,.27,.16):vec3(.62,.59,.54))*(.86+.14*step(.04,min(g.x,g.y))); if(warm){ vec2 k=vec2(p.x,t)/1.7,kf=fract(k)-.5; c=mix(c,vec3(.75,.68,.56),step(length(kf),.24)*step(.6,t)); } } }
 else { vec2 q=t==tx?vec2(t,p.y):p; float r=h21(floor(q*vec2(6.,2.4))+sd*77.),sh=fract(q.y*2.4); 
  if(st<.5){ c=mix(vec3(.72,.6,.44),vec3(.35,.2,.11),step(q.y,1.05)); vec2 f=fract(q/vec2(1.5,3.)); vec2 b=vec2((f.x-.5)/.22,(q.y-1.75)/.27); float ed=max(abs(b.x),abs(b.y)),hz=.25*h21(vec2(floor(q.x/1.5),sd*13.)); // framed views of the sea
    vec3 im=b.y>hz?mix(vec3(.75,.83,.88),vec3(.33,.55,.75),b.y):b.y>-.45+.25*b.x?vec3(.1,.36,.47):vec3(.72,.62,.45); c=mix(c,ed>.93?vec3(.12,.08,.05):ed>.74?vec3(.86,.84,.78):im,step(ed,1.)); }
  else if(st<1.5){ c=vec3(.16,.09,.07); float b=step(.12,sh)*step(.9,q.y)*step(q.y,2.4); c=mix(c,mix(vec3(.9,.55,.15),pal(r)*1.2,.55)*(.35+.65*sh),b*step(.25,abs(fract(q.x*6.)-.5)*-1.+.75)); }
  else if(st<2.5){ c=mix(vec3(.86,.78,.64),vec3(.5,.33,.2),step(q.y,.95)); c=mix(c,vec3(.12,.13,.12),step(abs(fract(q.x/2.6)-.5),.34)*step(abs(q.y-1.95),.34)); { vec2 b=vec2(fract(q.x/2.6)-.5,q.y-1.95)/vec2(.34,.34); float ed=max(abs(b.x),abs(b.y)); c=mix(c,vec3(.42,.27,.15),step(.9,ed)*step(ed,1.)); // a chalk board: a heading, two columns of dishes with their prices
    float ln=(b.y+.62)*7.5,li=floor(ln),col=step(0.,b.x),u=fract(b.x*.5+.5+(col>0.?-.5:0.))*2.; float w=h21(vec2(floor(b.x*26.+li*3.),li+col*9.+floor(q.x/2.6)*5.)),len=.38+.3*h21(vec2(li,col+7.)); float tx=step(.1,u)*step(u,len)*step(.22,w)+step(.8,u)*step(u,.92);
    float on=li>=0.&&li<8.?tx*step(.25,fract(ln))*step(fract(ln),.62):0.; if(b.y>.52)on=step(abs(b.x),.3)*step(abs(b.y-.7),.075)*step(.18,h21(vec2(floor(b.x*18.),3.))); c+=vec3(.62,.6,.54)*on*step(ed,.9)*clamp(1.5-fwidth(q.x)*40.,.35,1.); } }
  else if(st<3.5){ c=vec3(.88,.85,.8); float rk=step(.55,q.y)*step(q.y,1.55); vec3 cl=pal(h21(vec2(floor(q.x*13.),sd*31.)))*(.65+.35*abs(sin(q.x*41.))); c=mix(c,cl,rk*step(.12,fract(q.x/2.1))); c=mix(c,pal(h21(floor(q*vec2(4.,7.))+sd*5.)),step(1.8,q.y)*step(q.y,2.35)*step(.35,sh)); }
  else if(st<5.5||st>6.5){ vec3 it=st>4.5&&st<5.5?mix(vec3(.9,.95,.92),pal(r)*.8+.3,.45):pal(r); c=mix(vec3(.82,.8,.76),it*(.7+.4*h21(floor(q*vec2(6.,2.4))+3.)),step(.14,sh)*step(q.y,2.3)*step(.1,abs(fract(q.x*6.)-.5)*2.*.9+.1-.02)); if(st>4.5&&st<5.5)c=mix(c,vec3(.05,.55,.3),step(2.35,q.y)); }
  else { c=vec3(.84,.83,.8); vec2 b=vec2((fract(q.x/1.2)-.5)/.33,(q.y-1.6)/.42); float ed=max(abs(b.x),abs(b.y)),k=h21(vec2(floor(q.x/1.2),sd*9.)); // posters with a picture on top and lines of text
    vec3 im=b.y>-.1?mix(pal(k),vec3(.55,.7,.82),smoothstep(-.1+.5*k,.0+.5*k,b.y+.25*sin(b.x*3.+k*6.))):vec3(.93,.92,.89)-.5*step(.45,fract(b.y*7.))*step(abs(b.x),.55+.25*sin(floor(b.y*7.)*3.)); c=mix(c,ed>.92?vec3(.96):im,step(ed,1.)); } }
 float fd=clamp(1.3-fwidth(h.x)*14.,0.,1.); c=mix(vec3(.5,.45,.38)*(.8+.4*step(1.,q0.y)),c,.25+.75*fd); return c*(1.05-.55*t/Z); }`;
const BODY0 = `float kd=vK.x,sd=vK.y,bw=vK.z,fh=vK.w; vec2 P=vF,fwP=fwidth(P); float w=max(fwP.x,fwP.y)*.6+.0015,lod=clamp(1.35-w*16.,0.,1.);
vec3 V=normalize(vW-cameraPosition),N=normalize(vN2),T=vec3(-N.z,0.,N.x); float ndv=max(-dot(V,N),.1); vec2 S=vec2(dot(V,T),V.y)/ndv; float ndl=dot(uSun,N); vec2 SL=vec2(dot(uSun,T),uSun.y)/max(ndl,.06);
float sf=fract(sd*7.31),sg=fract(sd*13.77); vec3 trim=sf<.45?vec3(.86,.85,.82):sf<.7?vec3(.13,.1,.08):sf<.86?vec3(.32,.19,.1):vec3(.12,.25,.36);
REALHOOKif(kd<5.5){ vec3 wall=diffuseColor.rgb; { float mx=max(wall.r,max(wall.g,wall.b)),st=(mx-min(wall.r,min(wall.g,wall.b)))/max(mx,.01); wall=mix(wall,vec3(mx)*vec3(.985,.975,.95),.55*(1.-smoothstep(.30,.62,st))); } float n1=vn(vec2(vW.x+vW.z,vW.y)*.35),n2=vn(vec2(vW.x+vW.z,vW.y*1.3)*7.); wall*=.90+.11*n1+.045*(n2-.5)*lod; wall*=1.+.13*(vn(vec2(vW.x+vW.z,vW.y)*vec2(34.,30.))-.5)*clamp(1.4-w*70.,0.,1.); wall*=1.-.07*smoothstep(.55,.85,vn(vec2((vW.x+vW.z)*2.6,vW.y*.22)))*step(.4,P.y);
 bool stone=(kd<3.5&&sg>.86)||kd>4.5; if(stone){ vec2 st=vec2(P.x/.62,P.y/.31); st.x+=.5*mod(floor(st.y),2.); vec2 e=min(fract(st),1.-fract(st))*vec2(.62,.31); float j=smoothstep(.004+w*.4,.016+w,min(e.x,e.y)); wall=mix(wall,vec3(.66,.5,.31),.6)*(.84+.3*h21(floor(st)+sd*50.)*lod+.15*(1.-lod)); wall*=mix(1.,j*.38+.62,lod); }
 vec2 ce=floor(vec2(P.x/bw,P.y/fh)),q=P-ce*vec2(bw,fh); float r=h21(ce+floor(sd*997.)*.37),r2=fract(r*17.3),r3=fract(r*91.7),cc=h21(vec2(ce.x,floor(sd*499.))); float cx=bw*.5,hw,y0,y1,D=.17; bool door=false;
 if(kd<.5){ hw=.52+.25*step(.5,cc); y0=.95;y1=2.15; if(ce.y<.5&&r>.78){hw=.55;y0=.02;y1=2.2;door=true;} }
 else if(kd<1.5){ if(cc>.62){hw=.5;y0=1.;y1=2.15;} else {hw=min(bw*.38,1.25);y0=.06;y1=2.25;} }
 else if(kd<2.5){ hw=bw*.5-.13;y0=ce.y<.5?.12:.85;y1=fh-.55;D=.12; } else if(kd<3.5){ hw=bw*.4;y0=.06;y1=2.3; } else if(kd<4.5){ hw=bw*.32;y0=fh*.62;y1=fh*.84; } else { hw=.3;y0=fh*.3;y1=fh*.78;D=.35; }
 y1=min(y1,fh-.3); vec2 a=vec2(cx-hw,y0),b=vec2(cx+hw,y1); float ok=step(0.,P.y)*step(P.y,vN2.x*0.+gFl*fh); float m=rect(q,a,b,w)*ok;
 float band=kd>.5&&kd<3.5&&sf<.6?aa(fh-.26,fh+.1,q.y,w)*ok:0.; wall=mix(wall,mix(wall*1.12,vec3(.9,.88,.83),.55),band*.8); wall*=1.-.25*aa(fh-.32,fh-.26,q.y,w)*step(.01,band+aa(fh-.32,fh-.26,q.y,w))*step(.5,kd)*step(kd,3.5)*step(sf,.6)*lod;
 float sur=(kd<3.5&&sg<.5)?rect(q,a-vec2(.13,.0),b+vec2(.13,.13),w)*ok:0.; wall=mix(wall,sg<.25?vec3(.9,.88,.84):wall*.86,sur*(1.-m)*.85);
 float sill=y0>.3?rect(q,vec2(a.x-.1,a.y-.08),vec2(b.x+.1,a.y),w)*ok:0.; wall=mix(wall,vec3(.86,.83,.77),sill); if(y0>.3){ wall*=1.-.35*rect(q,vec2(a.x-.1,a.y-.2),vec2(b.x+.1,a.y-.08),w+.02)*ok; wall*=1.-.13*rect(q,vec2(a.x-.05,-.1),vec2(b.x+.05,a.y-.1),.06)*vn(vec2(P.x*9.,P.y*.7))*ok; }
 wall*=mix(.66,1.,smoothstep(-.3,.55,P.y)); if(kd<4.5)wall=mix(wall,wall*.8,step(P.y,.42)*step(.35,sf));
 vec3 g=wall; if(m>.001){ vec2 h=q+S*D; if(h.x<a.x||h.x>b.x||h.y<a.y||h.y>b.y){ g=wall*(h.y>b.y?.52:h.y<a.y?1.1:.78); }
  else { float ed=min(min(h.x-a.x,b.x-h.x),min(h.y-a.y,b.y-h.y)); float np=door?1.:max(1.,floor((b.x-a.x)/.95+.5)); float pw=(b.x-a.x)/np,mx=abs(fract((h.x-a.x)/pw)*pw-pw*.5)-pw*.5+0.; float fr=max(1.-smoothstep(.05-w,.05+w,ed),1.-smoothstep(.028-w*.5,.028+w,-mx)); if(kd>1.5&&kd<2.5)fr=max(fr,1.-smoothstep(.025,.025+w,abs(h.y-mix(a.y,b.y,.74))));
   vec3 ins=mix(vec3(.035,.045,.055),vec3(.13,.13,.12),r2*.6); if(r3>.45&&kd<3.5){ float lx=abs((h.x-a.x)/(b.x-a.x)-.5); float cu=step(.5-.5*fract(r3*7.),lx); ins=mix(ins,vec3(.62,.58,.5)*(.7+.3*sin(h.x*44.)*lod),cu*.85); }
   float F=.07+.85*pow(1.-ndv,4.); vec3 rf=mirror(V,N)*(1.-uNight*.8); vec3 gl=ins*(1.-F);
   if(door)gl=trim*(.75+.25*step(.12,abs(fract(h.y*1.3)-.5)));
   float cl=(kd<1.5||kd>2.5&&kd<3.5)&&r<.42?mix(.2,1.,fract(r*31.)):0.; bool sh=h.y>mix(b.y,a.y,cl)&&!door&&cl>0.; if(sh){ float sl=fract(h.y/.055); gl=(sf<.7?vec3(.8,.76,.68):trim*1.3+.1)*mix(.88,.74+.3*sl,lod*clamp(1.3-fwidth(h.y/.055)*2.,0.,1.)); fr*=.6; }
   g=mix(gl,trim*(sh?1.1:1.),fr); vec2 s2=h+SL*D; float shd=(s2.x<a.x||s2.x>b.x||s2.y<a.y||s2.y>b.y)?.5:1.; if(ndl>.02)g*=mix(.55,1.,shd);
   gM=m*(1.-fr)*(sh?.12:1.)*(door?0.:1.); gSeed=h21(ce*1.7+floor(sd*997.)*.11); if(!sh&&!door)gE=rf*F*m*(1.-fr); } }
 diffuseColor.rgb=mix(wall,g,m); 
} else if(kd>19.5){ float st=kd-20.,uw=bw,H=fh; vec3 wall=diffuseColor.rgb*(.92+.12*vn(P*3.)); float dr=sg<.5?.0:1.,dx=dr<.5?.75:uw-.75; vec2 a=vec2(.2,.0),b=vec2(uw-.2,2.5); float m=rect(P,a,b,w); vec3 g=wall; vec3 fc=sf<.4?vec3(.12,.12,.13):sf<.7?vec3(.75,.74,.7):vec3(.3,.18,.1);
 if(P.y>2.5){ g=mix(fc*.8,wall,step(3.12,P.y)); g*=.8+.2*smoothstep(2.5,2.6,P.y); m=1.; } else if(m>.001){ float D=.22; vec2 h=P+S*D; if(h.x<a.x||h.x>b.x||h.y>b.y||h.y<0.){ g=wall*(h.y>b.y?.45:h.y<0.?.9:.75); }
  else if(st>8.5){ float sl=fract(h.y/.085); g=mix(vec3(.62,.6,.56),vec3(.42,.47,.5),step(.6,sf))*mix(.83,.62+.42*sl,lod*clamp(1.3-fwidth(h.y/.085)*2.,0.,1.)); g*=.85+.15*step(.16,h.y); }
  else { float riser=st<2.5?.0:.34; bool isD=abs(h.x-dx)<.5; float np=max(1.,floor((uw-1.6)/1.5+.5)),pw=(uw-.4)/np; float fr=1.-smoothstep(.045,.045+w,min(min(h.x-a.x,b.x-h.x),b.y-h.y)); fr=max(fr,1.-smoothstep(.03,.03+w,abs(abs(h.x-dx)-.5))); fr=max(fr,(isD?0.:1.-smoothstep(.025,.025+w,pw*.5-abs(fract((h.x-a.x)/pw)*pw-pw*.5)))); fr=max(fr,1.-smoothstep(.03,.03+w,abs(h.y-2.08)));
   float bs=(h.y<riser&&!isD)?1.:0.; vec3 rm=room(h,S,uw,st,sd); float F=.05+.8*pow(1.-ndv,4.); vec3 rf=mirror(V,N)*(1.-uNight*.85); vec3 gl=rm*(1.-F);
   if((st>3.5&&st<4.5||st>5.5&&st<6.5)&&!isD&&h.y<2.){ vec2 pc=h/vec2(.95,1.3); vec2 pf=fract(pc); float ph=h21(floor(pc)+sd*33.); if(ph>.62){ float po=rect(pf,vec2(.08,.1),vec2(.92,.93),.01+w); vec3 pcx=mix(pal(fract(ph*9.)),vec3(.93),step(.5,fract(ph*5.))*.85); pcx=mix(pcx,vec3(.93),rect(pf,vec2(.18,.55),vec2(.82,.8),.01+w)*.8); pcx=mix(pcx,pal(fract(ph*23.)),rect(pf,vec2(.25,.2),vec2(.75,.42),.01+w)); gl=mix(gl,pcx,po*.94);} }
   g=mix(gl,fc,max(fr,bs)); vec2 s2=h+SL*D; if(ndl>.02&&(s2.y>b.y||s2.x<a.x||s2.x>b.x))g*=.72; float gg=m*(1.-max(fr,bs)); gE=mix(rm*(.13+uNight*.42),rf,F)*gg; g=mix(g,g*.30,gg); } }
 diffuseColor.rgb=mix(wall*mix(.75,1.,smoothstep(0.,.5,P.y)),g,m);
} else if(kd<8.5&&kd>7.5){ float s=fract(P.x*3.6),t=fract(P.y*2.8),ff=clamp(1.-length(cameraPosition-vW)/110.,0.,1.); diffuseColor.rgb*=1.-ff*(.34*smoothstep(.5,.95,abs(s-.5)*2.)+.22*step(t,.13)); diffuseColor.rgb*=.78+.3*h21(floor(vec2(P.x*3.6,P.y*2.8)))*ff+.15*(1.-ff)+.2*vn(vW.xz*1.1);
} else if(kd>11.5&&kd<12.5){ float bar=step(abs(fract(P.x/.12)-.5),.13); float rail=step(.93,P.y)+step(P.y,.09); if(rail<.5){ if(w<.016){ if(bar<.5)discard; } else diffuseColor.a=mix(bar,.27,clamp((w-.016)*70.,0.,1.)); }
} else if(kd>12.5&&kd<13.5){ float rail=step(.96,P.y); vec3 rf=mirror(V,N); { float mk=max(rail,step(abs(fract(P.x/1.3)-.5),.02)),Fg=.10+.8*pow(1.-ndv,4.); diffuseColor.rgb=mix(vec3(.20,.30,.31)*(1.-Fg),vec3(.62),mk); gE=rf*Fg*(1.-mk); }
} else if(kd>13.5&&kd<14.5){ float s=step(.5,fract(P.x/.42)); if(sf<.6)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.86,.8),s); diffuseColor.rgb*=.88+.14*vn(P*4.);
} else diffuseColor.rgb*=.84+.26*vn(vW.xz*.7);`;
const REALK = `if(kd>39.5){ vec3 c=diffuseColor.rgb; float al=vW.x*.71+vW.z*.71,n=vn(vec2(al,vW.y)*.35),n2=vn(vec2(al,vW.y*1.3)*6.);
 if(kd<40.5){ { float mx=max(c.r,max(c.g,c.b)),st=(mx-min(c.r,min(c.g,c.b)))/max(mx,.01); c=mix(c,vec3(mx)*vec3(.985,.975,.95),.55*(1.-smoothstep(.30,.62,st))); } c*=.90+.11*n+.04*(n2-.5)*lod; c*=1.+.13*(vn(vec2(al*30.,vW.y*30.))-.5)*clamp(1.4-w*70.,0.,1.); c*=1.-.06*smoothstep(.55,.85,vn(vec2(al*2.6,vW.y*.22))); }
 else if(kd<41.5){ float rw=floor(P.y/.31),sx=P.x/(.5+.25*h21(vec2(rw,7.)))+rw*.37; vec2 st=vec2(sx,P.y/.31),f=fract(st),e=min(f,1.-f)*vec2(.6,.31); float ff=clamp(1.3-w*14.,0.,1.),j=smoothstep(.004,.022+w,min(e.x,e.y)); c*=mix(1.,.66+.34*j,ff)*(.8+.38*h21(floor(st)+3.)*ff+.19*(1.-ff)); c*=.88+.22*n2; }
 else if(kd<42.5){ float r=P.x/.42,h=h21(vec2(floor(r),5.)),f=fract(r),l2=clamp(1.5-fwidth(r)*1.6,0.,1.); vec3 rf=mirror(V,N); c*=.92; gE=rf*(.05+.5*pow(1.-ndv,4.)); c*=mix(.95,(.84+.22*h)*(1.-.42*smoothstep(.4,.5,abs(f-.5)))+.22*step(.92,h),l2); }
 else if(kd<43.5||kd>47.5&&kd<48.5){ float px=abs(fract(P.x/bw+.5)-.5)*bw,fr=1.-smoothstep(.032,.032+w,px); fr=max(fr,max(1.-smoothstep(.04,.04+w,P.y),smoothstep(gFl-.04-w,gFl-.04,P.y))); if(fh>.01)fr=max(fr,1.-smoothstep(.03,.03+w,abs(P.y-fh)));
  float id=h21(vec2(floor(P.x/(bw*2.)),floor(sd*911.))),cu=step(.4,id)*step(abs(fract(P.x/(bw*2.))-.5),.5)*step(.28+.2*id,abs(fract(P.x/(bw*2.))-.5)); vec3 ins=mix(vec3(.06,.068,.078),vec3(.17,.16,.145),id*.7+.3*step(P.y,.7)); if(gFl>2.35&&w<.05){ vec3 rm=room(vec2(mod(P.x,bw*3.),P.y),S,bw*3.,2.+floor(fract(id*7.)*2.)*4.,sd+floor(P.x/(bw*3.))*.13); ins=mix(ins,rm*.30,.75*(1.-smoothstep(.02,.05,w))); } ins=mix(ins,vec3(.66,.63,.56)*(.75+.25*sin(P.x*40.)*lod),cu*.8); float F=.09+.85*pow(1.-ndv,4.); vec3 rf=mirror(V,N)*(1.-uNight*.8); if(kd>47.){ rf*=vec3(.62,.9,1.05); F=min(1.,F+.30); } vec3 gl=ins*(1.-F); c=mix(gl,c,fr); gM=1.-fr; gSeed=h21(vec2(floor(P.x/(bw*3.)),floor(sd*733.))); gE=rf*F*(1.-fr); }
 else if(kd<44.5){ float s=fract(P.y/.17),l2=clamp(1.4-fwidth(P.y/.17)*1.6,0.,1.); c*=mix(.8,.5+.62*smoothstep(0.,.35,s)*(1.-smoothstep(.85,1.,s)),l2)*(.88+.24*vn(vec2(P.x*1.2,P.y*30.))*lod+.12*(1.-lod)); }
 else if(kd<45.5){ float s=fract(P.y/.075),l2=clamp(1.3-fwidth(P.y/.075)*2.,0.,1.); c*=mix(.86,.66+.42*s,l2); }
 else if(kd<46.5){ vec2 st=vec2(P.x/.17,P.y/.09); st.x+=h21(vec2(floor(st.y),1.))*3.; c*=.62+.5*h21(floor(st))*lod+.25*(1.-lod); c*=.8+.4*vn(vec2(P.x*3.,P.y*.35+uTime*.0)); gE=vec3(.05,.055,.06)*step(.72,vn(vec2(P.x*9.,P.y*.9+uTime*2.2))); }
 else if(kd<47.5){ vec2 g=P/.24; g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5; float e=step(P.y,.05)+step(.93,fract(P.y)*step(P.y,1.01)); if(w<.05&&length(f)<.36&&e<.5)discard; if(w>=.05)c*=.72; }
 else if(kd<49.5){ float x=abs(fract(P.x/.24)-.5)*.24,y=P.y,r=.026+.055*exp(-pow((y-.34)*5.2,2.))+.02*exp(-pow((y-.72)*14.,2.)); if(y<.94&&y>.08){ if(w<.035){ if(x>r)discard; c*=1.-.45*smoothstep(.2,1.,x/r); } else diffuseColor.a=.55; } }
 else if(kd<50.5){ float s=fract(P.x/.34); if(w<.05){ if(s>.32)discard; } else diffuseColor.a=.38; }
 else if(kd<51.5){ vec2 g=vec2(P.x/2.4,P.y/.95),f=min(fract(g),1.-fract(g))*vec2(2.4,.95); c*=.92+.1*h21(floor(g))+.06*n; c*=1.-.35*lod*(1.-smoothstep(.006,.014+w,min(f.x,f.y))); c*=.95; if(abs(N.y)<.5)gE=mirror(V,N)*(.03+.4*pow(1.-ndv,4.)); }
 else if(kd<52.5){ vec2 g=P/vec2(.26,.13); g.x+=h21(vec2(floor(g.y),2.))*.6+.5*mod(floor(g.y),2.); vec2 f=min(fract(g),1.-fract(g)); c*=.72+.45*h21(floor(g))*lod+.22*(1.-lod); c*=1.-.35*lod*(1.-smoothstep(.02,.1,min(f.x,f.y))); }
 else if(kd<53.5){ c=mix(vec3(.05,.42,.52),vec3(.35,.8,.85),vn(vW.xz*1.6+uTime*.5)*.6); vec3 wn=normalize(vec3((texture2D(tWater,vW.xz*.23+uTime*.02).rg-.5)*.22,1.).xzy); vec3 rf=mirror(V,wn); float Fw=.02+.9*pow(1.-max(-dot(V,wn),.05),5.); float net=pow(1.-min(1.,abs(texture2D(tWater,vW.xz*.12+uTime*.011).b-texture2D(tWater,vW.zx*.10-uTime*.013).b)*5.),3.); c=vec3(.07,.40,.50)*(.8+.7*net); gE=rf*Fw+vec3(.0,.10,.13)*uNight; }
 else if(kd>54.5){ c*=.55+.5*vn(vec2(al*1.1,vW.y*2.2))+.35*vn(vec2(al*4.,vW.y*5.)); }
 else { float a=vn(vW.xz*.4),b=vn(vW.xz*9.),gg=smoothstep(.0,.06,c.g-max(c.r,c.b)); if(gg>0.){ vec3 gt=mix(texture2D(tGrass,vW.xz*.33).rgb,texture2D(tGrass,vec2(vW.x*.8-vW.z*.6,vW.x*.6+vW.z*.8)*.083).rgb,.4)/vec3(.074,.125,.016); c=mix(c,mix(vec3(.105,.165,.032),vec3(.17,.19,.055),a)*mix(vec3(1.),gt,.8),gg*(abs(N.y)>.5?1.:.6)); } c*=.72+.3*a+.3*b*lod+.15*(1.-lod); }
 diffuseColor.rgb=clamp(c,0.,1.); gE=clamp(gE,0.,40.);
} else `;
const EMI = `totalEmissiveRadiance+=gE; if(uNight>.01)totalEmissiveRadiance+=gM*uNight*step(.5,gSeed)*mix(vec3(1.,.72,.38),vec3(.85,.9,1.),step(.92,gSeed))*(.05+gSeed*.16)*glow(vF,gSeed);`;
const BODY = BODY0.replace('REALHOOK', REALK);
const AWN = ['#b3372c', '#1f5c8f', '#2f6b4a', '#c98a2b', '#7a2f3a', '#e8e0cf', '#35424f'];

export function buildBuildings(scene) {
  const T = 350, tiles = new Map(); W.wallHash = new Map(); W.heaters = []; W.tiles = tiles; W.shopWalls = [];
  const white = col('#f1efe9'), slab = col('#dcd8cf'), tileC = ['#b9623a', '#a95a3a', '#c4774a', '#b06a48'].map(col), roofC = ['#c9c4ba', '#bdb8ae', '#d6d2c8', '#b5a999'].map(col), grey = col('#8f9498'), iron = col('#2a2d31'), awn = AWN.map(col);
  const signs = new Map(); for (const s of W.signs) { const k = Math.floor(s[1] / 100) * 9973 + Math.floor(s[2] / 100); (signs.get(k) || signs.set(k, []).get(k)).push(s); }
  const onWall = (a, q, l) => { const out = [], seen = new Set(); for (let X = Math.floor((Math.min(a[0], q[0]) - 1) / 10); X <= Math.floor((Math.max(a[0], q[0]) + 1) / 10); X++) for (let Z = Math.floor((Math.min(a[1], q[1]) - 1) / 10); Z <= Math.floor((Math.max(a[1], q[1]) + 1) / 10); Z++) for (const s of signs.get(X * 9973 + Z) || []) { if (seen.has(s)) continue; seen.add(s); const x = s[1] / 10 - a[0], z = s[2] / 10 - a[1], ux = (q[0] - a[0]) / l, uz = (q[1] - a[1]) / l, t = x * ux + z * uz; if (t > 0 && t < l && Math.abs(x * uz - z * ux) < .22 && Math.sin(s[3] / 100) * uz - Math.cos(s[3] / 100) * ux > .8) out.push([t / l, s]); } return out; };
  const late = [], HC = [-686, 1154], realQ = [], cheap = new Map(), fine = new Map(); const tile = (M, t, x, z) => { const k = Math.floor(x / t) + ',' + Math.floor(z / t); if (!M.has(k)) M.set(k, { b: new Buf(), x: (Math.floor(x / t) + .5) * t, z: (Math.floor(z / t) + .5) * t }); return M.get(k).b; };
  W.buildings.forEach((b, bi) => {
    if (GONE.has(W.buildings.indexOf(b))) return; const kind = b[0], h = b[1] / 10, fl = b[2]; let p = ring(b.slice(3)); const n = p.length; if (n < 3) return; if (Math.hypot(p[0][0] + 1101, p[0][1] - 1369) < 26) return;   // the castle is modelled by hand
    let A = 0, cx = 0, cz = 0; for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; A += p[i][0] * q[1] - q[0] * p[i][1]; cx += p[i][0]; cz += p[i][1]; } cx /= n; cz /= n; if (A < 0) p.reverse(); A = Math.abs(A) / 2;
    let lo = 1e9, hi = -1e9; for (const q of p) { const y = groundH(q[0], q[1]); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    let wc; const base = lo + (hi - lo) * .5, r = rnd(bi, 1), wc0 = col(WALLS[kind][Math.floor(r * WALLS[kind].length)]), k = Math.floor(cx / T) + ',' + Math.floor(cz / T), near = Math.hypot(cx - HC[0], cz - HC[1]) < 2150;
    wc = wc0; const hand = CUSTOM.has(bi), R0 = !hand && REAL[bi]; let S = R0, auto = false;
    if (!S && !hand && kind < 4 && A > 45 && inZone(cx, cz)) { let sh = false, vis = false; for (let i = 0; i < n; i++) { const a = p[i], q = p[(i + 1) % n], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l > 4) { if (onWall(a, q, l).length) sh = true; if (seen((a[0] + q[0]) / 2, (a[1] + q[1]) / 2)) vis = true; } } if (vis || sh) { S = autoStyle(bi, kind, Math.max(fl, kind === 0 ? 1 : 2), sh, A, cx, cz); auto = true; wc = col(S.wc); } }
    if (hand || S) { for (let i = 0; i < n; i++) hashWall(p[i], p[(i + 1) % n]); realQ.push({ bi, p, base, lo, hi, cx, cz, S, auto, hand, kind, h, fl, A }); if (!auto) return; }
    if (!tiles.has(k)) tiles.set(k, { b: new Buf(), x: (Math.floor(cx / T) + .5) * T, z: (Math.floor(cz / T) + .5) * T }); const B = auto ? tile(cheap, 140, cx, cz) : tiles.get(k).b;
    const pitched = kind === 0 && n === 4 && rnd(bi, 2) < .62 || kind === 5 && n <= 6, top = base + h, para = pitched || kind === 6 ? 0 : .75, y0 = kind === 6 ? top - .4 : lo - .6, seed = Math.min(.999, rnd(bi, 5)), fh = h / fl, F9 = [0, 0, 9, 0], fl2 = [fl, 0];
    const Q = (P, N, c, f, d) => B.quad(...P.map((w, i) => B.v(...w, ...N, c, f ? f[i] : F9, d || [1, 3, 1])));
    const walls = [];
    for (let i = 0; i < n; i++) {
      const a = p[i], q = p[(i + 1) % n], dx = q[0] - a[0], dz = q[1] - a[1], l = Math.hypot(dx, dz); if (l < .05) continue;
      const nx = dz / l, nz = -dx / l, bay = kind === 4 ? 5 : kind === 3 ? 3.6 : kind === 2 ? 2.9 : 3.3, bays = Math.max(1, Math.round(l / bay)), bw = l / bays, kk = l < 1.4 ? 9 : kind, Y = top + para, N = [nx, 0, nz]; if (kind !== 6 && !auto) hashWall(a, q);
      const sg = kind <= 4 && l > 3.5 ? onWall(a, q, l) : []; let yb = y0;
      if (sg.length) {                                          // ground floor split into shop units, one per place on the map
        const cap = Math.max(1, Math.floor((l + .15) / 6)), uw = l / cap, g0 = groundH(a[0] + nx, a[1] + nz) + .3, g1 = groundH(q[0] + nx, q[1] + nz) + .3; yb = Math.max(base + Math.max(fh, 3.2), Math.max(g0, g1) + 3.15);
        const by = []; for (const [t, s] of sg) by[Math.max(0, Math.min(cap - 1, Math.round(t * cap - .5)))] = s;
        for (let u = 0; u < cap; u++) { const s = by[u], t0 = u / cap, t1 = (u + 1) / cap, us = rnd(bi * 7 + i, u), st = s ? s[6] : us < .55 ? 9 : us < .8 ? 6 : 7, A0 = [a[0] + dx * t0, a[1] + dz * t0], A1 = [a[0] + dx * t1, a[1] + dz * t1], h0 = g0 + (g1 - g0) * t0, h1 = g0 + (g1 - g0) * t1; if (s) { s.y = (h0 + h1) / 2; s.w = uw; }
          Q([[A0[0], h0 - 1.2, A0[1]], [A0[0], yb, A0[1]], [A1[0], yb, A1[1]], [A1[0], h1 - 1.2, A1[1]]], N, wc, [[0, -1.2, 20 + st, us], [0, yb - h0, 20 + st, us], [uw, yb - h1, 20 + st, us], [uw, -1.2, 20 + st, us]], [uw, yb - h0, 1]);
          if (s && !auto && st <= 7 && rnd(bi, u + 60) < (st < 3 ? .85 : .5)) late.push(['awn', B, A0, A1, nx, nz, (h0 + h1) / 2, uw, awn[Math.floor(rnd(bi, u + 61) * 7)], us, st < 3 ? 1.9 : 1.25]); }
        if (!auto) W.shopWalls.push([a, q]);
      }
      const f = y => y - base, dd = [bw, fh, fl]; Q([[a[0], yb, a[1]], [a[0], Y, a[1]], [q[0], Y, q[1]], [q[0], yb, q[1]]], N, wc, [[0, f(yb), kk, seed], [0, f(Y), kk, seed], [l, f(Y), kk, seed], [l, f(yb), kk, seed]], dd);
      if (para && near) { const o = .1, c2 = sg.length || seed < .5 ? white : slab, e = [nx * o, nz * o], tx = dx / l * o, tz = dz / l * o, P0 = [a[0] - tx, a[1] - tz], P1 = [q[0] + tx, q[1] + tz]; Q([[P0[0] + e[0], Y - .16, P0[1] + e[1]], [P0[0] + e[0], Y + .05, P0[1] + e[1]], [P1[0] + e[0], Y + .05, P1[1] + e[1]], [P1[0] + e[0], Y - .16, P1[1] + e[1]]], N, c2); Q([[P0[0] + e[0], Y + .05, P0[1] + e[1]], [P0[0] - e[0] * 2, Y + .05, P0[1] - e[1] * 2], [P1[0] - e[0] * 2, Y + .05, P1[1] - e[1] * 2], [P1[0] + e[0], Y + .05, P1[1] + e[1]]], [0, 1, 0], c2); Q([[P0[0] + e[0], Y - .16, P0[1] + e[1]], [a[0], Y - .16, a[1]], [q[0], Y - .16, q[1]], [P1[0] + e[0], Y - .16, P1[1] + e[1]]], [0, -1, 0], c2); }
      walls.push([l, a, q, nx, nz, bays, bw, sg.length]);
    }
    if (pitched && n === 4) {                                       // hipped tile roof with a real overhang
      const l0 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), l1 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]); if (l0 < l1) p = [p[1], p[2], p[3], p[0]];
      const L = Math.max(l0, l1), S = Math.min(l0, l1), rh = Math.min(2.6, S * .24), c = tileC[Math.floor(seed * 4)], g = 1 + 1 / S;
      const e = p.map(q => [cx + (q[0] - cx) * g, top - .1, cz + (q[1] - cz) * g]), m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t], f = Math.min(.5, S * .5 / L), M0 = m(e[1], e[2], .5), M1 = m(e[3], e[0], .5), r0 = m(M0, M1, f), r1 = m(M0, M1, 1 - f); r0[1] = r1[1] = top + rh;
      const face = q => { const u = new THREE.Vector3(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]), w = new THREE.Vector3(q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]), N = u.clone().cross(w).normalize(); if (N.y < 0) N.negate(); const lu = u.normalize(); const ids = q.map(z => { const d = new THREE.Vector3(z[0] - q[0][0], z[1] - q[0][1], z[2] - q[0][2]), U = d.dot(lu); return B.v(...z, N.x, N.y, N.z, c, [U, Math.sqrt(Math.max(0, d.lengthSq() - U * U)), 8, 0], [1, 3, 1]); }); if (ids.length === 4) B.quad(...ids); else B.i.push(...ids); };
      face([e[0], e[1], r0, r1]); face([e[2], e[3], r1, r0]); face([e[1], e[2], r0]); face([e[3], e[0], r1]);
      for (let i = 0; i < 4; i++) { const a = e[i], q = e[(i + 1) % 4], l = Math.hypot(q[0] - a[0], q[2] - a[2]), N = [(q[2] - a[2]) / l, 0, -(q[0] - a[0]) / l]; Q([[a[0], top - .28, a[2]], a, q, [q[0], top - .28, q[2]]], N, white); } Q(e.map(q => [q[0], top - .28, q[2]]), [0, -1, 0], slab);
    } else {
      const c = kind === 6 ? col('#d8d8d4') : roofC[Math.floor(seed * 4)], tri = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q[0], q[1])), []), o = p.map(q => B.v(q[0], top, q[1], 0, 1, 0, c, F9, [1, 3, 1]));
      for (const t of tri) B.i.push(o[t[0]], o[t[1]], o[t[2]]);
      const spot = (i, j) => { const t = tri[Math.floor(rnd(bi, i) * tri.length)]; if (!t) return null; const a = rnd(bi, j) * .4 + .2, d = .3; return [p[t[0]][0] * a + p[t[1]][0] * d + p[t[2]][0] * (1 - a - d), p[t[0]][1] * a + p[t[1]][1] * d + p[t[2]][1] * (1 - a - d)]; };
      if (!auto && (kind <= 1 || kind === 3)) { const m = kind === 0 ? 1 : Math.min(5, Math.floor(A / 90) + 1); for (let i = 0; i < m; i++) { const s = spot(i + 20, i + 40); if (s) W.heaters.push([s[0], top, s[1]]); } }
      const bx = (x, z, w, hh, d, c, y = top) => { for (const [ux, uz, vx, vz] of [[1, 0, 0, 1], [-1, 0, 0, -1], [0, 1, -1, 0], [0, -1, 1, 0]]) { const X = x + ux * w / 2, Z = z + uz * d / 2, e = [vx * w / 2, vz * d / 2]; Q([[X - e[0], y, Z - e[1]], [X - e[0], y + hh, Z - e[1]], [X + e[0], y + hh, Z + e[1]], [X + e[0], y, Z + e[1]]], [ux, 0, uz], c); } Q([[x - w / 2, y + hh, z - d / 2], [x + w / 2, y + hh, z - d / 2], [x + w / 2, y + hh, z + d / 2], [x - w / 2, y + hh, z + d / 2]], [0, 1, 0], c); };
      if (near && kind && kind < 5 && A > 130) { const s = spot(90, 91); if (s) bx(s[0], s[1], 3.2, 2.5, 4, wc); for (let i = 0; i < Math.min(4, A / 200); i++) { const s = spot(70 + i, 80 + i); if (s) bx(s[0], s[1], 1, .8, .8, slab); } }
    }
    if (!auto && (kind === 1 || kind === 3) && fl >= 2) { walls.sort((a, b) => b[0] - a[0]); walls.slice(0, kind === 3 ? 6 : 3).forEach((q, i) => { if (q[0] > 5) late.push(['bal', B, q, base, fh, fl, seed, kind, bi + i, near]); }); }
    if (near && !auto && kind < 4) for (const q of walls) if (q[0] > 5 && rnd(bi, q[0]) < .5) late.push(['ac', B, q, base, fh, fl, bi]);
    if (kind === 5) { const R = Math.min(3.2, Math.sqrt(A) * .22), seg = 20; let prev = null; for (let j = 0; j <= 8; j++) { const f = Math.max(0, (j - 1) / 7) * Math.PI / 2, y = j === 0 ? top - .5 : top + 2 + Math.sin(f) * R, rr = Math.cos(f) * R, cur = []; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; cur.push(B.v(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr, Math.cos(a) * Math.cos(f), Math.sin(f), Math.sin(a) * Math.cos(f), j < 2 ? wc : tileC[0], F9, [1, 3, 1])); } if (prev) for (let i = 0; i < seg; i++) B.quad(prev[i], cur[i], cur[i + 1], prev[i + 1]); prev = cur; } }
  });
  // second pass, now that every wall is known: balconies, air conditioners and awnings only where there is room
  for (const e of late) {
    const B = e[1], F9 = [0, 0, 9, 0], F15 = [0, 0, 15, 0], one = [1, 3, 1], Q = (P, N, c, f) => B.quad(...P.map((w, i) => B.v(...w, ...N, c, f ? f[i] : F15, one)));
    if (e[0] === 'awn') { const [, , a, q, nx, nz, y, uw, c, us, D] = e, k = .04, dx = q[0] - a[0], dz = q[1] - a[1], x0 = a[0] + dx * k, z0 = a[1] + dz * k, x1 = q[0] - dx * k, z1 = q[1] - dz * k, w = uw * (1 - 2 * k), yt = y + 2.62, yb = y + 2.28, X0 = x0 + nx * D, Z0 = z0 + nz * D, X1 = x1 + nx * D, Z1 = z1 + nz * D, f = [[0, 0, 14, us], [0, D, 14, us], [w, D, 14, us], [w, 0, 14, us]];
      Q([[x0, yt, z0], [X0, yb, Z0], [X1, yb, Z1], [x1, yt, z1]], [nx * .25, .97, nz * .25], c, f); Q([[X0, yb, Z0], [X0, yb - .24, Z0], [X1, yb - .24, Z1], [X1, yb, Z1]], [nx, 0, nz], c, f); for (const [xa, za, xb, zb, s] of [[x0, z0, X0, Z0, -1], [x1, z1, X1, Z1, 1]]) Q([[xa, yb, za], [xa, yt, za], [xb, yb, zb], [xb, yb - .02, zb]], [-nz * s, 0, nx * s], c); continue; }
    if (e[0] === 'ac') { const [, , [l, a, q, nx, nz, bays, bw], base, fh, fl, bi] = e; for (let f = 1; f < fl; f++) for (let b = 0; b < bays; b++) if (rnd(bi + f * 31, b + 7) < .13) { const t = (b + .04) * bw / l, x = a[0] + (q[0] - a[0]) * t, z = a[1] + (q[1] - a[1]) * t, ux = (q[0] - a[0]) / l, uz = (q[1] - a[1]) / l, y = base + f * fh + .35, D = .34, w = .8, hh = .56, c = col('#e4e3de'), X = x + nx * D, Z = z + nz * D; Q([[X, y, Z], [X, y + hh, Z], [X + ux * w, y + hh, Z + uz * w], [X + ux * w, y, Z + uz * w]], [nx, 0, nz], c); Q([[x, y + hh, z], [X, y + hh, Z], [X + ux * w, y + hh, Z + uz * w], [x + ux * w, y + hh, z + uz * w]], [0, 1, 0], c); for (const s of [0, w]) Q([[x + ux * s, y, z + uz * s], [x + ux * s, y + hh, z + uz * s], [X + ux * s, y + hh, Z + uz * s], [X + ux * s, y, Z + uz * s]], [ux * (s ? 1 : -1), 0, uz * (s ? 1 : -1)], c); Q([[X + nx * .01 + ux * .12, y + .08, Z + nz * .01 + uz * .12], [X + nx * .01 + ux * .12, y + .48, Z + nz * .01 + uz * .12], [X + nx * .01 + ux * .52, y + .48, Z + nz * .01 + uz * .52], [X + nx * .01 + ux * .52, y + .08, Z + nz * .01 + uz * .52]], [nx, 0, nz], grey); } continue; }
    const [, , [l, a, q, nx, nz, bays, bw, shop], base, fh, fl, seed, kind, id, near] = e, ux = (q[0] - a[0]) / l, uz = (q[1] - a[1]) / l, hotel = kind === 3, ty = hotel ? (seed < .5 ? 13 : 12) : seed < .36 ? 0 : seed < .75 ? 12 : 13, D = hotel ? 1.6 : 1.35, rc = seed < .2 ? slab : white;
    const span = hotel ? 1 : Math.min(2, bays), step = hotel ? 1 : bays > 3 ? 3 : 2, gap = hotel ? .06 : .3;
    for (let b = 0; b + span <= bays; b += step) {
      const s0 = b * bw + gap, s1 = (b + span) * bw - gap, sm = (s0 + s1) / 2; if (hitWalls(a[0] + ux * sm + nx * (D + 1.2), a[1] + uz * sm + nz * (D + 1.2), 1.1)) continue;
      const x0 = a[0] + ux * s0, z0 = a[1] + uz * s0, x1 = a[0] + ux * s1, z1 = a[1] + uz * s1, X0 = x0 + nx * D, Z0 = z0 + nz * D, X1 = x1 + nx * D, Z1 = z1 + nz * D, w = s1 - s0;
      for (let f = 1; f < fl; f++) {
        const y = base + f * fh; if (shop && f === 1 && y < base + 3) continue;
        Q([[x0, y, z0], [X0, y, Z0], [X1, y, Z1], [x1, y, z1]], [0, 1, 0], slab); Q([[x0, y - .2, z0], [X0, y - .2, Z0], [X1, y - .2, Z1], [x1, y - .2, z1]], [0, -1, 0], rc); Q([[X0, y - .2, Z0], [X0, y + .02, Z0], [X1, y + .02, Z1], [X1, y - .2, Z1]], [nx, 0, nz], rc);
        for (const [xa, za, xb, zb, s] of [[x0, z0, X0, Z0, -1], [x1, z1, X1, Z1, 1]]) Q([[xa, y - .2, za], [xa, y + .02, za], [xb, y + .02, zb], [xb, y - .2, zb]], [-nz * s, 0, nx * s], rc);
        const wall = (xa, za, xb, zb, N, len) => { if (ty) { const c = ty === 12 ? iron : white; Q([[xa, y, za], [xa, y + 1, za], [xb, y + 1, zb], [xb, y, zb]], N, c, [[0, 0, ty, seed], [0, 1, ty, seed], [len, 1, ty, seed], [len, 0, ty, seed]]); } else { const o = .1, I = [N[0] * -o, N[2] * -o]; Q([[xa, y, za], [xa, y + .95, za], [xb, y + .95, zb], [xb, y, zb]], N, rc); Q([[xa + I[0], y, za + I[1]], [xa + I[0], y + .95, za + I[1]], [xb + I[0], y + .95, zb + I[1]], [xb + I[0], y, zb + I[1]]], [-N[0], 0, -N[2]], rc); Q([[xa, y + .95, za], [xa + I[0], y + .95, za + I[1]], [xb + I[0], y + .95, zb + I[1]], [xb, y + .95, zb]], [0, 1, 0], white); } };
        wall(X0, Z0, X1, Z1, [nx, 0, nz], w); wall(x0, z0, X0, Z0, [-nz * -1, 0, nx * -1], D); wall(x1, z1, X1, Z1, [-nz, 0, nx], D);
        if (hotel && near) Q([[x0, y, z0], [x0, y + fh - .2, z0], [X0, y + fh - .2, Z0], [X0, y, Z0]], [ux, 0, uz], rc);
      }
    }
  }
  // third pass: the detailed facades of the harbour, Kings Avenue and Neapolis University area
  TX.length = 0; W.fine = []; const mid = v => (Math.floor(v / 140) + .5) * 140, rich = (x, z) => Math.hypot(mid(x) - HC[0], mid(z) - HC[1]) < 340;   // phones: ordinary houses keep their flat facades, except around the harbour
  for (const q of realQ) {
    const { bi, p, base, lo, hi, S, auto, hand, kind, cx, cz, A } = q, n = p.length; if (hand) continue; if (auto && W.phone && !rich(cx, cz)) { q.top = base + S.gh + (S.fl - 1) * S.fh; continue; } const K = new Kit(auto ? tile(fine, 140, cx, cz) : tile(tiles, T, cx, cz)), sh = S.gh;
    const y1 = S.gh + (S.fl - 1) * S.fh, ann = []; q.top = base + y1;
    K.mass(p, base, S, { bi, lo: lo - base - .6, edge: (i, F) => {
      const o = { y1 }, m = K.pt(F, F.l / 2, 1); if (auto && !seen(...m) || F.l > 3 && !K.clear(F, F.l / 2, .8)) o.cheap = true;
      const sg = S.own || F.l < 3.5 ? [] : onWall(F.a, F.q, F.l); if (S.own || S.noh) for (const [, s] of onWall(F.a, F.q, F.l)) s.hide = true; if (!sg.length || S.noh || S.keep) return o;
      const cap = Math.max(1, Math.floor((F.l + .15) / 6)), uw = F.l / cap, g0 = groundH(...K.pt(F, 0, 1)) + .3 - base, g1 = groundH(...K.pt(F, F.l, 1)) + .3 - base, yb = Math.max(S.gh, Math.max(g0, g1) + 3.15), by = []; for (const [t, s] of sg) by[Math.max(0, Math.min(cap - 1, Math.round(t * cap - .5)))] = s; const G = S.g || {}, gw = KC[G.wc || S.wc];
      for (let u = 0; u < cap; u++) { const s = by[u], us = rnd(bi * 7 + i, u), st = s ? s[6] : us < .55 ? 9 : us < .8 ? 6 : 7, h0 = g0 + (g1 - g0) * u / cap, h1 = g0 + (g1 - g0) * (u + 1) / cap; K.sd = us; if (!s && !auto) { K.ground(K.F(K.pt(F, u * uw, 0), K.pt(F, (u + 1) * uw, 0), base), { ...S, g: { ...G, band: 0, awn: 0, perg: 0 } }, lo - base - .6, yb, h0 - .2, bi * 31 + u); continue; } if (s) { s.y = base + (h0 + h1) / 2; s.w = uw; }
        K.q(F, [[u * uw, h0 - 1.2, 0], [u * uw, yb, 0], [(u + 1) * uw, yb, 0], [(u + 1) * uw, h1 - 1.2, 0]], [0, 0, 1], gw, 20 + st, [[0, -1.2], [0, yb - h0], [uw, yb - h1], [uw, -1.2]], [uw, yb - h0, 1]);
        if (G.awn && s && K.clear(F, (u + .5) * uw, 1.7)) { const D = 1.8, a = u * uw + .15, b = (u + 1) * uw - .15, y = (h0 + h1) / 2 + 2.6; K.sd = .7; K.q(F, [[a, y, 0], [a, y - .4, D], [b, y - .4, D], [b, y, 0]], [0, .97, .25], KC[G.awn], 14); K.front(F, a, b, y - .64, y - .4, D, KC[G.awn], 14); } }
      if (G.band) K.box(F, 0, F.l, yb - .12, yb + .12, 0, .3, KC[G.band]); W.shopWalls.push([F.a, F.q]); o.units = yb; return o; } });
    extras(K, q, S, { seen, inset });
  }
  buildCustom({ realQ, tile: (x, z) => tile(tiles, T, x, z), onWall, seen });
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: true, userData: { keep: true, n: 'if(abs(vN2.y)<.5&&gM<.5&&(vK.x<9.5||vK.x>39.5&&vK.x<41.5)){ float al=vW.x*vN2.z-vW.z*vN2.x,pd=length(cameraPosition-vW); vec2 pn=(texture2D(tWall,vec2(al,vW.y)*.42).gb-.5)*smoothstep(40.,8.,pd)+(texture2D(tWall,vec2(al,vW.y)*.071).gb-.5)*.6*smoothstep(120.,30.,pd); vec3 q=normalize(vN2)+vec3(vN2.z,0.,-vN2.x)*pn.x*.55+vec3(0.,1.,0.)*pn.y*.55; vec3 qv=normalize((viewMatrix*vec4(q,0.)).xyz); normal=dot(qv,normal)<0.?-qv:qv; }', u: { uHor: sky.hor, uTop: sky.top, uSun: sky.sun } } });
  patch(mat, 'vF=fac.xy;vK=vec4(fac.zw,fad.xy);gFl=fad.z;vN2=normal;', BODY.replace('vN2.x*0.+gFl', 'gFl'), 'attribute vec4 fac;attribute vec3 fad;varying vec2 vF;varying vec3 vN2;flat varying vec4 vK;flat varying float gFl;', 'flat varying float gFl;' + HEAD, EMI);
  for (const t of tiles.values()) { t.mesh = t.b.mesh(mat); t.b = null; t.mesh.castShadow = t.mesh.receiveShadow = true; scene.add(t.mesh); }
  for (const [k, f] of fine) { const c = cheap.get(k); for (const t of [f, c]) { t.mesh = t.b.mesh(mat); t.b = null; t.mesh.castShadow = t.mesh.receiveShadow = true; scene.add(t.mesh); } W.fine.push({ x: f.x, z: f.z, f: f.mesh, c: c.mesh }); }
  for (const [k, c] of cheap) if (!fine.has(k)) { c.mesh = c.b.mesh(mat); c.b = null; c.mesh.castShadow = c.mesh.receiveShadow = true; scene.add(c.mesh); }
  W.lod = (x, z) => { const R = 330 * (W.quality ?? 1); for (const t of W.fine) { const on = Math.abs(t.x - x) < R + 70 && Math.abs(t.z - z) < R + 70; t.f.visible = on; t.c.visible = !on; } }; W.lod(0, 1e6); buildText(scene);
}
