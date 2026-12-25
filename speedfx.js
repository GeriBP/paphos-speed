// Sense of speed: when you go fast, the edges of the picture stretch and streak away from the point you drive towards. The middle stays sharp.
// It works on the finished picture, so it is the same with and without post.js, and costs nothing below FROM.
import * as THREE from 'three';
const FROM = 85 / 3.6, FULL = 200 / 3.6, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let k = 0, tex = null, quad, scene, cam, U; const size = new THREE.Vector2();
// 0 to 1, eased so that braking or a crash doesn't make the picture jump. v in m/s; tow: slipstream 0 to 1
export function speedAmount(dt, v, tow = 0) { const x = clamp((v - FROM) / (FULL - FROM), 0, 1), want = v > FROM ? Math.min(1, Math.pow(x, .8) + tow * .15 * Math.min(1, x * 6)) : 0; k += clamp(want - k, -dt * 1.6, dt * .9); return k; }
function build(phone) {
  U = { t: { value: null }, k: { value: 0 }, cock: { value: 0 }, c: { value: new THREE.Vector2(.5, .56) } }; cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scene = new THREE.Scene();
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, defines: { N: phone ? 7 : 12 }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float k,cock;uniform vec2 c;
      void main(){vec2 d=u-c;float r=length(d*vec2(2.,1.75)),m=smoothstep(.5,1.25,r)*k;m*=mix(1.,.7*smoothstep(.36,.5,u.y)*smoothstep(.8,.66,u.y),cock);if(m<.004)discard;
      vec2 p=u-d*m*.075;float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),L=m*.17,w=0.;vec3 s=vec3(0.);
      for(int i=0;i<N;i++){float f=(float(i)+h)/float(N),q=1.-f*.55;vec2 a=p-d*L*f;s+=vec3(texture2D(t,a+d*m*.006).r,texture2D(t,a).g,texture2D(t,a-d*m*.006).b)*q;w+=q;}
      gl_FragColor=vec4(s/w*(1.-m*.16),1.);}` })); quad.frustumCulled = false; scene.add(quad);
}
// call after the picture is on the canvas. cockpit: only the side windows, so the dashboard, the wheel and the roof stay still
export function speedfx(r, cockpit, phone) {
  if (k < .01) return; if (!U) build(phone); r.setRenderTarget(null); r.getDrawingBufferSize(size);
  if (!tex || tex.image.width !== size.x || tex.image.height !== size.y) { tex?.dispose(); tex = new THREE.FramebufferTexture(size.x, size.y); tex.minFilter = tex.magFilter = THREE.LinearFilter; U.t.value = tex; }
  r.copyFramebufferToTexture(tex); U.k.value = k; U.cock.value = cockpit ? 1 : 0; const c = r.autoClear, s = r.shadowMap.autoUpdate; r.autoClear = r.shadowMap.autoUpdate = false; r.render(scene, cam); r.autoClear = c; r.shadowMap.autoUpdate = s;
}
