// The picture after the 3D: contact shadows worked out from depth, a soft filmic grade, slight sharpening and a vignette.
import * as THREE from 'three';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const S = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }), px = { value: new THREE.Vector2() };
    const D = this.D = { d: { value: null }, inv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, px, nf: { value: new THREE.Vector2() } };
    const lin = 'uniform sampler2D d;uniform vec2 nf;float lz(vec2 p){float z=texture2D(d,p).x;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}\n';
    this.ao = S(lin + `varying vec2 u;uniform mat4 inv,proj;uniform vec2 px;vec3 vp(vec2 p){float z=texture2D(d,p).x;vec4 q=inv*vec4(p*2.-1.,z*2.-1.,1.);return q.xyz/q.w;}
      void main(){vec3 P=vp(u);float dist=-P.z;if(dist>320.){gl_FragColor=vec4(1.);return;}
      vec3 r=vp(u+vec2(px.x,0.))-P,l=P-vp(u-vec2(px.x,0.)),t=vp(u+vec2(0.,px.y))-P,b=P-vp(u-vec2(0.,px.y));vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.,w=0.;float R=mix(.75,3.2,clamp(dist/70.,0.,1.));
      for(int i=0;i<16;i++){float k=(float(i)+.5)/16.,a=h+float(i)*2.39996;float big=i%4==0?3.2:1.;vec2 s=vec2(cos(a),sin(a))*sqrt(k)*R*big*proj[1][1]*.5/dist;s.x*=px.x/px.y;s=clamp(s,-.16,.16);vec3 Q=vp(u+s)-P;float L=length(Q);float f=max(0.,dot(Q,N)/L-.08)*smoothstep(R*big*1.9,R*big*.35,L);o+=f*(big>1.?1.25:1.);w+=1.;}
      gl_FragColor=vec4(pow(clamp(1.-o/w*2.35,0.,1.),1.25),0.,0.,1.);}`, D);
    this.blur = S(lin + `varying vec2 u;uniform sampler2D a;uniform vec2 px,dir;void main(){float z=lz(u),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 p=u+dir*px*float(i);float k=exp(-float(i*i)*.12)*exp(-abs(lz(p)-z)/(.05+z*.02));s+=texture2D(a,p).x*k;w+=k;}gl_FragColor=vec4(s/w,0.,0.,1.);}`, { ...D, a: { value: null }, dir: { value: new THREE.Vector2() } });
    this.fin = S(lin + `varying vec2 u;uniform sampler2D c,a;uniform vec2 px,full;uniform float ex,night,ao,warm;
      vec3 film(vec3 x){return clamp((x*(2.05*x+.06))/(x*(2.12*x+.72)+.12),0.,1.);}
      void main(){vec3 m=texture2D(c,u).rgb;vec3 n=(texture2D(c,u+vec2(full.x,0.)).rgb+texture2D(c,u-vec2(full.x,0.)).rgb+texture2D(c,u+vec2(0.,full.y)).rgb+texture2D(c,u-vec2(0.,full.y)).rgb)*.25;m=max(vec3(0.),m+clamp(m-n,-.22,.22)*.42);
      float o=mix(1.,texture2D(a,u).x,ao);float z0=lz(u),e=0.;for(int i=0;i<4;i++){vec2 k=i==0?vec2(1.,0.):i==1?vec2(0.,1.):i==2?vec2(1.,1.):vec2(1.,-1.);float za=lz(u+k*full),zb=lz(u-k*full);e=max(e,(za+zb-2.*z0)/z0);}o*=1.-.34*smoothstep(.012,.05,abs(e))*smoothstep(140.,30.,z0)*ao;m*=mix(vec3(.17,.2,.28),vec3(1.),o);m*=ex;m=film(m);float l=dot(m,vec3(.2126,.7152,.0722));
      m=mix(vec3(l),m,mix(1.,1.,warm));m=max(vec3(0.),mix(m,m*m*(3.-2.*m),.22)-.004);m+=vec3(.004,.007,.015)*(1.-l)*(1.-night*.7);m*=mix(vec3(1.),vec3(1.045,1.,.94),smoothstep(.35,.95,l));
      vec2 q=u-.5;m*=1.-dot(q,q)*.42;m=pow(max(m,0.),vec3(1./2.2));m+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*1.6;gl_FragColor=vec4(m,1.);}`, { ...D, c: { value: null }, a: { value: null }, full: { value: new THREE.Vector2() }, ex: { value: 1 }, night: { value: 0 }, ao: { value: 1 }, warm: { value: 0 } });
    this.size = new THREE.Vector2();
  }
  resize() {
    const s = this.r.getDrawingBufferSize(new THREE.Vector2()); if (s.equals(this.size) && this.rt) return; this.size.copy(s); for (const k of ['rt', 'a1', 'a2']) this[k]?.dispose();
    const dt = new THREE.DepthTexture(s.x, s.y); dt.type = THREE.UnsignedIntType; this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: dt }); const h = [Math.ceil(s.x / 2), Math.ceil(s.y / 2)], o = { type: THREE.UnsignedByteType, format: THREE.RedFormat, depthBuffer: false }; this.a1 = new THREE.WebGLRenderTarget(...h, o); this.a2 = new THREE.WebGLRenderTarget(...h, o); this.D.px.value.set(1 / h[0], 1 / h[1]);
  }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  render(scene, cam, ex, night, warm) {
    this.resize(); const r = this.r, sh = r.shadowMap.autoUpdate; r.setRenderTarget(this.rt); r.render(scene, cam); const { D } = this; D.d.value = this.rt.depthTexture; D.proj.value.copy(cam.projectionMatrix); D.inv.value.copy(cam.projectionMatrixInverse); D.nf.value.set(cam.near, cam.far); r.shadowMap.autoUpdate = false;
    this.pass(this.ao, this.a1); const b = this.blur.uniforms; b.a.value = this.a1.texture; b.dir.value.set(1, 0); this.pass(this.blur, this.a2); b.a.value = this.a2.texture; b.dir.value.set(0, 1); this.pass(this.blur, this.a1);
    const f = this.fin.uniforms; f.c.value = this.rt.texture; f.a.value = this.a1.texture; f.full.value.set(1 / this.size.x, 1 / this.size.y); f.ex.value = ex; f.night.value = night; f.warm.value = warm; this.pass(this.fin, null); r.shadowMap.autoUpdate = sh;
  }
}
