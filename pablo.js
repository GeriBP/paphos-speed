// Pablo: always at the municipal baths, swimming his rounds off the platform. Walk up to the platform and he climbs out for a chat, in his own Spanish.
// He is a surprise: no map, list or guide names him.
// Wraps the quests like pelican.js does, so that the E key, the panel and the menus go on working.
import * as THREE from 'three';
import { makeQuests as base } from './pelican.js';
import { W } from './world.js';
import { R } from './bay.js';
import { makeBubble } from './bubble.js';
import { person, ARM, FORE, THIGH, SHIN, FOOT, HIP, SPINE, HEAD } from './folk.js';

const LOOK = { bare: 1, mane: 1, short: .69, arm: 1.26, r: { 1: .9, 3: .5, 8: .9, 9: .1, 10: .95, 11: .5, 13: .1, 14: .9, 18: .9, 20: .9, 22: .9, 25: .4, 25.5: .9, 28: .9, 31: .1 }, c: { 2: '#d79a6b', 4: '#d9b063', 5: '#d79a6b', 6: '#1f62d6', 7: '#cf9163', 21: '#3f6076' } };
const SEA = .25, SPOT = [21.2, 16.6], TOP = [22.9, 18.6], LADDER = [25.6, 18.6], EDGE = [22.2, 21], SPLASH = [22.6, 25.2], LOOP = [[28, 24.5], [38, 23.5], [52, 24], [58, 29], [47, 33], [32, 31]];
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI, DECK = 1.25;
// what he says, and what he means
const HELLO = [['Hola, yo ser Pablo. Yo no ser alemán. ¿Por qué todos preguntar si yo ser alemán? Yo reservar la hamaca a las seis de la mañana, como persona normal.', 'Hello, I be Pablo. I not be German. Why everybody ask? I reserve the sunbed at six in the morning, like normal person.'], ['¡Tú otra vez! Muy bien. Yo tener más chistes. Yo tener muchísimas chistes.', 'You again! Very good. I have more jokes. I have so many jokes.']];
const JOKES = [
  ['¿Qué hacer una abeja en el gimnasio? ¡Zum-ba! Ja, ja, ja. Yo reír solo, no problema.', 'What does a bee do at the gym? Zoom-ba! I laugh alone, no problem.'],
  ['¿Qué decir un pez a otra pez? ¡Nada! Porque nadar. ¿Entender? Nada, de nadar. Yo explicar otra vez.', 'What does one fish say to another? Nothing! In Spanish that is also “swim”. I explain again.'],
  ['Mis abdominales tener nombre. Este ser Paco, este ser Pepe, este ser Jürgen. Perdón. Juan. Este ser Juan.', 'My abs have names. This one is Paco, this one is Pepe, this one is Jürgen. Sorry. Juan. This one is Juan.'],
  ['¿Por qué el mar ser azul? Porque los peces hacer blu, blu, blu.', 'Why is the sea blue? Because the fish go blue, blue, blue.'],
  ['¿Cuál ser el colmo de una nadador? Ahogar en una vaso de agua. A mí pasar el martes.', 'The worst thing for a swimmer? To drown in a glass of water. It happened to me on Tuesday.'],
  ['¿Qué decir una pared a otro pared? ¡Nosotras ver en la esquina! Muy buena. Muy eficiente.', 'What does one wall say to the other? See you at the corner! Very good. Very efficient.'],
  ['¿Cómo decir adiós los químicos? ¡Ácido un placer! Yo contar esto en boda de mi hermana. Ya no hablar conmigo.', 'How do chemists say goodbye? Acid been a pleasure! I told this at my sister’s wedding. She no longer speaks to me.'],
  ['¿Tú mirar mi pelo? Normal. Yo también mirar. Secreto: sal, limón y no tener prisa.', 'You look at my hair? Normal. I look too. The secret: salt, lemon and no hurry.'],
  ['¿Qué hacer un pez cuando estar triste? Nada. ¿Y cuando estar feliz? También nada. El pez ser como yo.', 'What does a fish do when he is sad? He swims. And when he is happy? He also swims. The fish is like me.'],
  ['Ayer yo comprar una reloj resistente al agua. Yo preguntar: ¿qué hora ser? El reloj: nada. ¡El reloj también nadar!', 'I bought a waterproof watch. I ask what time it is. The watch says nothing. The watch also swims!'],
];
const BYE = ['¡Hasta la vista! Yo nadar.', '¡Tschüss! Digo… ¡adiós!', '¡Tú venir mañana! Agua muy buena, chistes también.'];

// the water round a swimmer: spray where the hands go in, froth at the feet, a lacy trail and the two crests that spread behind. Local -z is ahead
function wake() {
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }), u = m.userData.u = { uS: { value: new THREE.Vector4() }, uT2: { value: 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'varying vec2 vL,vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position.xz; vG=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = `varying vec2 vL,vG; uniform vec4 uS; uniform float uT2;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f*=f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }\n` + s.fragmentShader.replace('#include <color_fragment>', `
      { vec2 p=vL; vec2 q=vG+vec2(n2(vG*2.+uT2*.5),n2(vG*2.+9.-uT2*.4))*.35; float fine=n2(q*17.),lace=smoothstep(.20,.03,abs(n2(q*4.6)-.5))*.65+smoothstep(.17,.02,abs(n2(q*9.3+4.)-.5))*.55,ax=abs(p.x);
        float l=length((p-vec2(-.33,-.62))*vec2(1.,.75)),r=length((p-vec2(.33,-.62))*vec2(1.,.75)),k=length((p-vec2(0.,1.08))*vec2(1.25,.8)),body=length(p*vec2(1.9,.72));
        float froth=uS.x*smoothstep(.36,.04,l)+uS.y*smoothstep(.36,.04,r)+uS.z*1.15*smoothstep(.42,.05,k); froth*=.45+.9*fine;
        float z=p.y-1.,tr=uS.z*smoothstep(0.,.25,z)*exp(-max(z,0.)*.62)*smoothstep(.20+.13*z,.04,ax+.12*(fine-.5)); froth+=tr*lace*1.5+.35*uS.z*lace*smoothstep(.75,.45,body);
        float R=(1.-uS.w)*3.; float b=length(p); froth+=uS.w*(lace*1.3+.5*fine)*smoothstep(R+.7,R*.6,b)+uS.w*uS.w*smoothstep(.30,.0,abs(b-R));
        float y=p.y+.75,d=ax-.24-.36*y,wv=y>0.?sin(d*15.)*exp(-d*d*9.)*exp(-y*.40)*smoothstep(0.,.35,y):0.; wv+=.5*sin((ax*.9+p.y*.5)*13.-uT2*5.)*smoothstep(1.7,.4,body)*smoothstep(.3,.6,body); wv*=step(.01,uS.z);
        float f=clamp(froth,0.,1.); f=smoothstep(.18,.85,f); float w=clamp(abs(wv),0.,1.)*.42; vec3 wc=wv>0.?vec3(.42,.60,.66):vec3(.01,.06,.09);
        diffuseColor=vec4(mix(wc,vec3(.86,.90,.92),f/(f+w+1e-3)),max(f*.92,w)*smoothstep(3.4,2.6,ax)*smoothstep(6.2,4.6,p.y)); if(diffuseColor.a<.004)discard; }`); };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(7, 9.4).rotateX(-PI / 2).translate(0, 0, 1.6), m); o.renderOrder = 2; return o;
}

export function makeQuests(G) {
  const Q = base(G), curve = new THREE.CatmullRomCurve3(LOOP.map(q => { const p = R(...q); return new THREE.Vector3(p[0], 0, p[1]); }), true), len = curve.getLength(), stand = R(...SPOT), top = R(...TOP), foot0 = R(...LADDER), edge = R(...EDGE), splash = R(...SPLASH), v = new THREE.Vector3();
  let A = null, talkB = null, said = -1, met = 0, bye = 0;

  function build() {
    Q.build(); const g = person(902, LOOK), foam = wake(); g.rotation.order = 'YXZ'; G.scene.add(g, foam);
    A = { g, foam, B: g.userData.bones, mode: 'swim', u: 0, x: 0, z: 0, y: SEA, th: 0, pitch: -PI / 2, ph: 0, t: 0, away: 0 }; curve.getPointAt(0, v); A.x = v.x; A.z = v.z;
    talkB = makeBubble(G, 'pab', 'Pablo');
  }
  function line([es, en]) { bye = 0; talkB.show(es, en, { lang: 'es' }); }
  function talk() { line(HELLO[Math.min(met++, 1)]); G.beep(260, .12); A.pose = 1; A.poseT = 0; }
  function joke() { said = (said + 1) % JOKES.length; line(JOKES[said]); G.beep(300, .08); }
  function action(p, foot, inside, room) { if (A && A.mode === 'stand' && foot && !inside && p && hyp(p.x - A.x, p.z - A.z) < 3) return talkB.open && !bye ? ['Another joke', joke] : ['Talk to Pablo', talk]; return Q.action(p, foot, inside, room); }

  // ---- how he moves
  const r = i => A.B[i].rotation, clear = () => { for (const b of A.B) b.rotation.set(0, 0, 0); };
  function crawl(dt, sp) {                                                  // front crawl: the arms go round, the body rolls with them, the legs flutter
    A.ph += dt * (1.6 + sp * 1.7); clear(); const p = A.ph; for (const k of [0, 1]) { const s = k ? 1 : -1, f = -p - k * PI, over = Math.max(0, Math.sin(p + k * PI)); r(ARM + k).set(f, 0, s * (.12 + over * .3)); r(FORE + k).x = .15 + over * 1.15; const l = Math.sin(p * 3 + k * PI) * .24; r(THIGH + k).x = l; r(SHIN + k).x = -.18 - Math.max(0, l) * .7; r(FOOT + k).x = -.9; }
    const roll = Math.sin(p) * .34; r(SPINE).y = roll; r(HIP).y = roll * .4; r(HEAD).x = .42; r(HEAD).y = Math.max(0, Math.sin(p)) ** 3 * -.95 - roll * .6; A.pitch = -PI / 2 + .05; A.y = SEA - .06 + Math.sin(p * 2) * .025;
  }
  const turn = (to, dt, k) => { A.th = wrap(A.th + clamp(wrap(to - A.th), -dt * k, dt * k)); };
  function go(to, sp, dt) { const dx = to[0] - A.x, dz = to[1] - A.z, d = hyp(dx, dz); if (d > .01) { turn(Math.atan2(-dx, -dz), dt, 5); const s = Math.min(d, sp * dt); A.x += dx / d * s; A.z += dz / d * s; } return d < .08; }
  function show(dt) {                                                       // on the platform: breathes, shows what he has got, sees to his hair
    A.g.userData.idle(G.now(), 0); A.poseT += dt; if (A.poseT > 6.5) { A.poseT = 0; A.pose = (A.pose + 1) % 3; } const w = Math.min(1, A.poseT * 2.4, (6.5 - A.poseT) * 2.4), q = w * w * (3 - 2 * w), on = (i, x, y, z) => { const a = r(i); a.set(a.x + (x - a.x) * q, a.y + (y - a.y) * q, a.z + (z - a.z) * q); };
    if (A.pose === 0) { on(ARM, 0, .25, -.78); on(FORE, .25, 0, 1.5); on(HIP, 0, 0, .05); on(THIGH + 1, .12, 0, .1); }                                       // one hand on the hip
    else if (A.pose === 1) { const k = Math.sin(G.now() * 3) * .1; for (const s of [-1, 1]) { on(ARM + (s + 1) / 2, 0, 0, s * 1.55); on(FORE + (s + 1) / 2, 0, 0, s * (1.95 + k)); } on(SPINE, -.06, 0, 0); }        // the double biceps
    else { const k = Math.sin(G.now() * 2.2) * .12; on(ARM + 1, 2.5 + k, 0, .35); on(FORE + 1, 1.75, 0, -.35); on(HEAD, -.16, .28 + k, -.12); on(ARM, 0, .25, -.78); on(FORE, .25, 0, 1.5); }                                       // a hand through the hair
  }
  function update(dt, me, foot, inside) {
    Q.update(dt, me, foot, inside); if (!A) return; if (talkB.open) { const q = foot && !inside ? hyp(foot.x - A.x, foot.z - A.z) : 1e9; if (A.mode !== 'stand' || q > 25) talkB.close(); else { if (q > 4.5 && !bye) { bye = 1; talkB.show(BYE[met % BYE.length], '', { lang: 'es', time: 3 }); } talkB.update(dt, A.x, A.y + 1.95, A.z); } } const c = G.cam.position, near = !inside && hyp(c.x - stand[0], c.z - stand[1]) < 240; A.g.visible = near; if (!near) { A.foam.visible = false; return; }
    const p = foot && !inside ? foot : null, d = p ? hyp(p.x - stand[0], p.z - stand[1]) : 1e9, want = d < 26; A.t += dt; let wet = false, sp = 0;
    if (A.mode === 'swim') {
      if (want) A.mode = 'come'; else { sp = 1.5; A.u = (A.u + sp * dt / len) % 1; curve.getPointAt(A.u, v); const far = hyp(v.x - A.x, v.z - A.z); if (far > .6) { A.u = (A.u - sp * dt / len + 1) % 1; go([v.x, v.z], 2.2, dt); } else go([v.x, v.z], 3, dt); crawl(dt, sp); wet = true; } }
    if (A.mode === 'come') { sp = 3.2; wet = true; crawl(dt, sp); if (!want && d > 34) { A.mode = 'swim'; near1(); } else if (go(foot0, sp, dt)) { A.mode = 'climb'; A.t = 0; A.from = A.th; } }
    else if (A.mode === 'climb') { const k = Math.min(1, A.t / 2), e = Math.max(0, k * 1.25 - .25); turn(Math.atan2(foot0[0] - top[0], foot0[1] - top[1]), dt, 6); clear(); A.pitch += (-.12 * (1 - k) - A.pitch) * Math.min(1, dt * 7); A.x = foot0[0] + (top[0] - foot0[0]) * e; A.z = foot0[1] + (top[1] - foot0[1]) * e; A.y = SEA - .9 + (DECK - SEA + .9) * Math.min(1, e * 1.08); for (const n of [0, 1]) { const s = Math.sin(A.t * 7 + n * PI); r(ARM + n).x = (1.5 + s * .35) * (1 - k); r(FORE + n).x = .7 * (1 - k); r(THIGH + n).x = Math.max(0, s) * 1.1 * (1 - k * .6); r(SHIN + n).x = -Math.max(0, s) * 1.3; } if (k >= 1) { A.mode = 'walk'; A.y = DECK; } }
    else if (A.mode === 'walk' || A.mode === 'leave') { A.pitch = 0; A.y = DECK; const to = A.mode === 'walk' ? stand : edge; A.g.userData.move(dt, 1.4); if (go(to, 1.4, dt)) { if (A.mode === 'walk') { A.mode = 'stand'; A.pose = 0; A.poseT = 0; } else { A.mode = 'dive'; A.t = 0; A.th = Math.atan2(edge[0] - splash[0], edge[1] - splash[1]); } } }
    else if (A.mode === 'stand') { if (p) turn(Math.atan2(A.x - p.x, A.z - p.z), dt, 3); show(dt); A.away = d > 34 ? A.away + dt : 0; if (A.away > 1.5) { A.away = 0; A.mode = 'leave'; } }
    else if (A.mode === 'dive') { const k = Math.min(1, A.t / .95); clear(); for (const n of [0, 1]) r(ARM + n).x = 2.9 * Math.min(1, k * 3); A.x = edge[0] + (splash[0] - edge[0]) * k; A.z = edge[1] + (splash[1] - edge[1]) * k; A.pitch = -PI * .62 * Math.min(1, k * 1.25); A.y = DECK + 2.6 * k * (1 - k) * 1.6 + (SEA - .1 - DECK) * k; if (k >= 1) { A.mode = 'swim'; A.ph = 0; near1(); A.burst = 1; G.beep(140, .1); } }
    const lie = -Math.sin(A.pitch), f = [-Math.sin(A.th), -Math.cos(A.th)], back = .95 * Math.max(0, lie); A.g.position.set(A.x - f[0] * back, A.y, A.z - f[1] * back); A.g.rotation.set(A.pitch, A.th, 0);
    A.burst = Math.max(0, (A.burst || 0) - dt * .9); A.foam.visible = wet || A.burst > 0; if (A.foam.visible) { const u = A.foam.material.userData.u; A.foam.position.set(A.x, SEA + .06, A.z); A.foam.rotation.y = A.th; u.uS.value.set(Math.max(0, -Math.sin(A.ph + .6)), Math.max(0, Math.sin(A.ph + .6)), wet ? .7 + .3 * Math.sin(A.ph * 3) : 0, A.burst); u.uT2.value = G.now(); }
  }
  function near1() { let b = 0, bd = 1e9; for (let i = 0; i < 40; i++) { curve.getPointAt(i / 40, v); const d = hyp(v.x - A.x, v.z - A.z); if (d < bd) { bd = d; b = i / 40; } } A.u = b; }   // back into the round at its nearest point
  return Object.create(Q, Object.getOwnPropertyDescriptors({ build, update, action, get pablo() { return { A, stand, JOKES, talkB }; } }));
}
