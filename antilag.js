// Anti-lag for the tuned Evo: when you lift off, fuel burns in the exhaust and keeps the turbo spinning, with bangs and flames from the pipe.
// It works the same for a friend's Evo, from the engine speed and throttle that arrive over the connection.
// The fire: every bang is a jet out of the pipe, a fireball that rolls away and turns to smoke, sparks that bounce on the road and a flash that lights the road up. All of it is one draw call.
import * as THREE from 'three';
import { W } from './world.js';
import { FIT } from './dress.js';
export const PIPE = Object.fromEntries(Object.entries(FIT).map(([k, f]) => [k, f.pipe]));   // where the exhaust ends, in the car's own measurements
const BORN = { evo: 1, gc8: 1 }; export const has = s => !!(BORN[s.kind] || s.spec?.al);         // these two always have it; any other car gets it with the race turbo
const HOLD = 2.4, cars = new Map(), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), JET = 0, BALL = 1, SPARK = 2, GLOW = 3, ROAD = 4;
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1;   // softer flashes for whoever asks the device for less motion
let scene, bang, bits = [], at = 0, geo, mesh, hit = 0, count = 0; const A = {};
export function init(sc, onBang) {
  scene = sc; bang = onBang; const n = W.phone ? 70 : 220; geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.instanceCount = 0;
  for (const k of ['p', 'd', 'c']) { const a = A[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); } for (let i = 0; i < n; i++) bits.push({ l: 0 });
  // p: place and half length, d: direction and half width, c: what it is, how old (0 to 1), seed, strength
  mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 p,d,c;varying vec2 u;varying vec4 k;void put(vec4 v,float near){vec4 q=projectionMatrix*vec4(v.xy,min(v.z+near,-.1),1.);gl_Position=projectionMatrix*v;gl_Position.z=max(-.999,q.z/q.w)*gl_Position.w;}   // near: metres that it counts as closer, so that the road doesn't cut the glow off
      void main(){u=position.xy;k=c;if(c.x>3.5){put(viewMatrix*vec4(p.xyz+vec3(position.x*p.w,0.,position.y*p.w),1.),.9);return;}
      vec4 v=viewMatrix*vec4(p.xyz,1.);vec3 e=mat3(viewMatrix)*d.xyz;if(c.x<.5||c.x>1.5&&c.x<2.5){vec2 t=length(e.xy)>1e-3?normalize(e.xy):vec2(1.,0.);v.xyz+=e*position.x*p.w+vec3(t*position.x+vec2(-t.y,t.x)*position.y,0.)*max(d.w,-v.z*.001);}else v.xy+=position.xy*p.w;put(v,c.x>2.5?4.:c.x<1.5?.5:0.);}`,
    fragmentShader: `varying vec2 u;varying vec4 k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
      vec3 fire(float t){return vec3(5.5,1.25,.08)*smoothstep(0.,.45,t)+vec3(2.,4.2,.55)*smoothstep(.4,.8,t)+vec3(1.,3.,6.)*smoothstep(.8,1.1,t);}
      void main(){float a=0.,o=k.y;vec3 c;
      if(k.x<.5){float x=u.x*.5+.5,w=(.3+.7*sqrt(x))*pow(max(0.,1.-x),.6)*1.15,y=abs(u.y+(fb(vec2(x*4.-o*6.,k.z*50.))-.5)*x*.9);float b=clamp(1.-y/max(w,.01),0.,1.);b*=.6+.8*fb(vec2(x*5.-o*14.,u.y*2.+k.z*90.));float t=b*(1.25-x*.55)*(1.-o*.6)*k.w;c=fire(t)+vec3(.15,.5,3.2)*b*smoothstep(.32,.02,x);c*=smoothstep(0.,.18,b)*smoothstep(1.,.8,x);if(k.x<-.5)c=c.bgr*vec3(.35,.75,1.1);}
      else if(k.x<1.5){float r=length(u),f=fb(u*2.2+k.z*40.+vec2(0.,-o*1.6)),b=smoothstep(1.,.15,r+(f-.5)*1.1);float t=b*(1.15-o*1.5)*k.w*(.55+.9*f);c=fire(t);a=b*smoothstep(.15,.5,o)*(1.-o)*.5;c+=vec3(.05,.045,.045)*a;}
      else if(k.x<2.5){c=mix(vec3(6.,3.4,.9),vec3(4.,.7,.04),o)*(1.-u.y*u.y)*(.3+.7*smoothstep(-1.,1.,u.x))*(1.-o);}
      else{float r=length(u),g=max(0.,1.-r);c=vec3(3.,.95,.16)*(k.x<3.5?g*g*g*.5+pow(g,12.)*2.:g*g*.42)*k.w*(1.-o)*(1.-o);}
      if(max(c.r,a)<.004)discard;gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); mesh.frustumCulled = false; mesh.renderOrder = 11; mesh.visible = false; scene.add(mesh);
}
const add = (k, life, o) => Object.assign(bits[at++ % bits.length], { k, l: 1, life, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: .1, grow: 0, w: .1, pow: 1, seed: Math.random(), car: null, blue: false, side: 1 }, o);
// size: about .3 to 1. Now and then a bang comes out a little bigger. Kept short and small on purpose: we found the first version too much
function fire(c, size) {
  const s = c.q.s, k = size * (Math.random() < .1 ? 1.3 : rnd(.8, 1.05)), few = W.phone ? .4 : 1, n = Math.sin(s.th), m = Math.cos(s.th), wx = s.wx || 0, wz = s.wz || 0;
  const [px, py, pz] = PIPE[c.q.kind], x = s.x + px * m + pz * n, y = s.y + py, z = s.z - px * n + pz * m, g = s.y + .03;
  add(ROAD, .2, { car: c, y: .04, back: .5, r: .7 + k * .7, pow: k * .3 * CALM }); add(GLOW, .13 + k * .05, { car: c, y: py, back: .3, r: .3 + k * .4, pow: k * .32 * CALM });
  for (let i = 0; i < 2; i++) add(JET, rnd(.07, .11) + k * .02, { car: c, y: py, len: (i ? .17 : .3) * (.45 + k * .75) * rnd(.85, 1.15), w: (i ? .055 : .085) * (.6 + k * .6), pow: .82 + k * .2, up: rnd(-.02, .1) });
  for (let i = 0, e = Math.round((1 + k * 2.5) * (few < 1 ? .6 : 1)); i < e; i++) { const v = rnd(1, 4) * (.5 + k * .6), a = rnd(-.2, .2), f = .93; add(BALL, rnd(.1, .19) + k * .06, { x: x + n * i * .05, y, z: z + m * i * .05, vx: wx * f + (n * Math.cos(a) + m * Math.sin(a)) * v, vy: rnd(-.1, 1.5), vz: wz * f + (m * Math.cos(a) - n * Math.sin(a)) * v, r: rnd(.03, .06), grow: rnd(.08, .17) * (.5 + k * .7), pow: rnd(.8, 1) }); }
  for (let i = 0, e = k > .75 ? Math.round(rnd(0, 2.6) * few) : 0; i < e; i++) { const v = rnd(2, 7), a = rnd(-.55, .55); add(SPARK, rnd(.3, .8), { x, y, z, vx: wx * .7 + (n * Math.cos(a) + m * Math.sin(a)) * v, vy: rnd(-.6, 1.6), vz: wz * .7 + (m * Math.cos(a) - n * Math.sin(a)) * v, w: rnd(.005, .009), floor: g }); }
  if (c.q.id === 'me') hit = Math.min(1.3, Math.max(hit, k));
}
// list: { id, kind, s (x, y, z, th), rpm, load, red, d (metres away), shift }. Returns true while the pressure is being kept up for the car with id 'me'
export function update(dt, list) {
  let kept = false; const seen = new Set();
  for (const q of list) {
    const al = q.al || BORN[q.kind]; if (!PIPE[q.kind] || !al && !(q.nos > .3)) continue; seen.add(q.id); let c = cars.get(q.id); if (!c) cars.set(q.id, c = { arm: 0, next: 0 }); c.q = q; const near = 1 / (1 + ((q.d || 0) / 14) ** 1.4), boom = v => { fire(c, v); bang(v * near); };
    if (q.nos > .3) { const F = FIT[q.kind]; for (const side of F.twin ? [1, -1] : [1]) for (let i = 0; i < 2; i++) add(JET, rnd(.05, .08), { car: c, side, blue: true, y: PIPE[q.kind][1], len: (i ? .15 : .26) * rnd(.8, 1.15) * q.nos, w: i ? .045 : .07, pow: 1.05, up: rnd(-.01, .04) }); }   // nitrous: a steady blue flame
    if (!al) continue; if (q.load > .5 && q.rpm > 3300) c.arm = HOLD; c.next -= dt;
    if (q.id === 'me' && c.arm > 0 && q.load <= .5 && q.rpm > 2000) kept = true;
    if (q.shift && !c.shift && q.load > .5) boom(1); c.shift = q.shift;                                          // one hard bang at every gear change
    if (q.load < .15 && c.arm > 0 && q.rpm > 2000) { c.arm -= dt; if (c.next <= 0) { boom(rnd(.45, 1) * (.55 + .45 * c.arm / HOLD)); c.next = Math.random() < .35 ? rnd(.04, .07) : rnd(.09, .24); } }
    else if (q.load > .5 && q.rpm > q.red * .97 && c.next <= 0) { boom(rnd(.5, .9)); c.next = rnd(.07, .16); }     // on the limiter
  }
  for (const id of [...cars.keys()]) if (!seen.has(id)) cars.delete(id);
  hit = Math.max(0, hit - dt * 7); let n = 0; count = 0; const P = A.p.array, D = A.d.array, C = A.c.array;
  for (const b of bits) {
    if (b.l <= 0) continue; b.l -= dt / b.life; const s = b.car?.q.s; if (b.l <= 0 || b.car && (!s || !seen.has(b.car.q.id))) { b.l = 0; continue; }
    const j = n++ * 4, o = 1 - b.l; let dx = 0, dy = 0, dz = 0, r = b.r;
    if (b.car) { const [x0, , z] = PIPE[b.car.q.kind], x = x0 * (b.side || 1), sn = Math.sin(s.th), cs = Math.cos(s.th), jet = b.k === JET, L = jet ? b.len * Math.min(1, .45 + o * 2.5) : 0, back = z + (jet ? L * .97 : b.back); b.x = s.x + x * cs + back * sn; b.z = s.z - x * sn + back * cs; dx = sn; dy = b.up || 0; dz = cs; P[j + 1] = s.y + b.y + (jet ? L * dy : 0); if (jet) r = L; }
    else { if (b.k === SPARK) { b.vy -= 9.8 * dt; if (b.y < b.floor && b.vy < 0) { b.y = b.floor; b.vy *= -.45; b.vx *= .8; b.vz *= .8; } } else { const e = Math.exp(-dt * 3.2); b.vx *= e; b.vz *= e; b.vy += dt * 2.2; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; P[j + 1] = b.y; if (b.k === SPARK) { const v = Math.hypot(b.vx, b.vy, b.vz) || 1; dx = b.vx / v; dy = b.vy / v; dz = b.vz / v; r = Math.min(.3, v * .014); } else r = b.r + b.grow * Math.sqrt(o); }
    P[j] = b.x; P[j + 2] = b.z; P[j + 3] = r; D[j] = dx; D[j + 1] = dy; D[j + 2] = dz; D[j + 3] = b.w; C[j] = b.blue ? -1 : b.k; C[j + 1] = o; C[j + 2] = b.seed; C[j + 3] = b.pow; if (b.k === JET) count++;
  }
  geo.instanceCount = n; mesh.visible = n > 0; if (n) for (const k in A) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, n * 4); A[k].needsUpdate = true; }
  return kept;
}
export const burning = () => count;                                       // jets of fire there are right now
export const punch = () => hit;                                           // 0 to 1.3 right after a bang of your own car: for the tests
