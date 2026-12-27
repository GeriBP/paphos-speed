// Emotes for people on foot. An emote is a function of time only, so a friend's screen shows the same movement from just its number and its start.
// Poses are written as places (hips, feet, hands) and the limbs are bent to reach them, so that feet and hands stay where they are put.
import * as THREE from 'three';
import { hand } from './blob.js';
import { GRIP, SPINE, HEAD, ARM, FORE, THIGH, SHIN, FOOT } from './folk.js';

const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, { sin, cos, PI } = Math;

// dur: seconds until it ends by itself, 0 = until the player moves. go/end: seconds to get into it and out of it. low: happens on the ground.
export const EMOTES = [
  { n: 'Wave', dur: 2.9, go: .3, end: .35, pose: wave },
  { n: 'Laugh', dur: 3.8, go: .35, end: .45, pose: laugh },
  { n: 'Jump', dur: 2.7, go: .12, end: .2, pose: hop },
  { n: 'Sunbathe', dur: 0, go: 2.1, end: 1.3, low: true, towel: true, track: [stand, squat, sitUp, lie] },
  { n: 'Dance', dur: 0, go: .45, end: .4, pose: dance },
  { n: 'Clap', dur: 3.2, go: .3, end: .35, pose: clap },
  { n: 'Push-ups', dur: 0, go: 1.5, end: 1.1, low: true, track: [stand, crouch, plank] },
  { n: 'Sit down', dur: 0, go: 1.4, end: 1.1, low: true, track: [stand, squat, sit] },
  { n: 'Legionary', dur: 4.7, go: .3, end: .4, fist: true, pose: legion },
];
// how far into the emote the body is, 0 standing to 1; null once it is over. stop: the age at which it was cut short, or null
export function depth(e, age, stop) { const at = stop ?? (e.dur && age > e.dur ? e.dur : null), out = at === null || age < at ? 0 : age - at, k = clamp((at === null ? age : Math.min(age, at)) / e.go, 0, 1) - out / e.end; return out && k <= 0 ? null : clamp(k, 0, 1); }

// ---------- poses. Lengths in metres, x to the right, y up, z forward (the body faces -Z, so forward is turned round in solve)
// hip: height above its place when standing, forward. tilt: hips forward (+) or back, side, turn. feet: [x, height of the ankle, forward, toes up]
// hands: [x, y, z forward, twist] on the chest of someone standing, or on the ground in front of the body when world is set. elbow: where it points
export const A0 = .085, pose = o => ({ hip: [0, 0], tilt: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], feet: [[-.09, A0, 0, 0], [.09, A0, 0, 0]], hands: [[-.235, .79, .07, 0], [.235, .79, .07, 0]], elbow: [[-.35, -.2, -1], [.35, -.2, -1]], ...o });
function stand() { return pose({}); }
function wave(t) {
  const s = sin(t * 9.5), b = sin(t * 2.4);
  return pose({ hip: [-.012, 0], tilt: [0, 0, -.03], chest: [-.02, .05, .07 + b * .012], head: [-.05, -.05 + b * .05, -.1], hands: [[-.24, .79, .07, 0], [.37 + s * .13, 1.79 - Math.abs(s) * .03, .14, 0]], elbow: [[-.35, -.2, -1], [1, -.75, -.1]] });
}
function laugh(t) {
  const back = step(1.5, 2.0, t) * (1 - step(2.9, 3.4, t)), q = sin(t * 27) * (.6 + .4 * sin(t * 5)), low = 1 - back;
  return pose({ hip: [-.03 - .035 * low + q * .006, -.05 * low + .03 * back], tilt: [.18 * low - .07 * back, 0, 0], chest: [.34 * low - .2 * back + q * .035, sin(t * 2.1) * .07, 0], head: [.12 * low - .42 * back + q * .05, sin(t * 3.3) * .14, sin(t * 2.6) * .05], hands: [[-.075, 1.09 + q * .012, .155, .5], [.085, 1.14 - q * .012, .16, .5]], elbow: [[-1, -.35, -.25], [1, -.35, -.25]] });
}
function hop(t) {
  const T = .8, u = (Math.min(t, T * 3 - .001) % T) / T, a = clamp((u - .26) / .48, 0, 1), air = 4 * a * (1 - a), dip = u < .26 ? step(0, .2, u) * (1 - step(.2, .27, u)) : step(.74, .8, u) * (1 - step(.84, 1, u)), on = t < T * 3 ? 1 : 0, up = on * step(.16, .36, u) * (1 - step(.7, .92, u)), y = air * .42 * on, tuck = air * .13 * on;
  return pose({ hip: [y - dip * .2 * on, -.05 * dip * on], tilt: [.32 * dip * on, 0, 0], chest: [.22 * dip * on - .12 * up, 0, 0], head: [-.2 * dip * on - .2 * up, 0, 0], feet: [-1, 1].map(s => [s * (.09 + .1 * air * on), A0 + y + tuck, -.16 * air * on, -.75 * air * on]), hands: [-1, 1].map(s => [s * mix(.25, .33, up), mix(.84, 1.93, up), mix(mix(.07, -.3, dip * on), .04, up), 0]), elbow: [-1, 1].map(s => [s, -.2, mix(-1, .1, up)]) });
}
function dance(t) {                                                        // a little syrtaki: arms out, step, kick across, step, kick, and a dip
  const T = 60 / 112, b = t / T, i = Math.floor(b) % 8, u = b % 1, S = sin(u * PI), F = [[-.09, A0, 0, 0], [.09, A0, 0, 0]], k = [, 1, , 0, , 1, , 0][i], sway = sin(b * PI / 2 + .5), dip = i === 6 ? step(0, 1, u) : i === 7 ? 1 - step(.1, .9, u) : 0;
  if (k !== undefined && i !== 7) { const s = k ? 1 : -1; F[k] = [s * (.09 - .2 * S), A0 + .3 * S, .42 * S, .25 * S]; } else if (i < 6) { const q = i / 2 % 2 ? 0 : 1; F[q] = [F[q][0], A0 + .07 * S, .05 * S, -.3 * S]; }
  return pose({ hip: [-.035 - .03 * Math.abs(sin(b * PI)) - .3 * dip, -.05 * dip], tilt: [.14 * dip, .035 * sway, .06 * sway], chest: [-.06 + .1 * dip, -.045 * sway, -.05 * sway], head: [-.07, .05 * sway, sway * .3], feet: F, hands: [-1, 1].map(s => [s * .755, 1.46 + .04 * sin(b * PI + s), .06, .2]), elbow: [-1, 1].map(s => [s * .25, -1, -.25]) });
}
function clap(t) {
  const c = Math.abs(sin(t * 10.5)), g = .022 + .15 * c;
  return pose({ hip: [-.01 - .012 * (1 - c), 0], chest: [.04 + .02 * c, sin(t * 2.6) * .06, 0], head: [-.05, sin(t * 2.6) * .08, sin(t * 1.9) * .06], hands: [[-g, 1.27, .33, 0], [g, 1.29, .33, 0]], elbow: [[-.5, -1, -.4], [.5, -1, -.4]] });
}
// a Roman soldier: two thumps of the fist on the chest, a small bow, then an imaginary sword held up. The hand is a fist and the elbow stays bent
// in every frame, on purpose: a straight arm with an open hand would be read as the Nazi salute. Keep it so.
function legion(t) {
  const hit = a => step(a - .22, a - .1, t) * (1 - step(a - .07, a, t)), off = hit(.5) + hit(1.0), jolt = [.5, 1].reduce((s, a) => s + (t > a ? Math.exp(-(t - a) * 9) : 0), 0), bow = step(1.25, 1.65, t) * (1 - step(1.95, 2.35, t)), up = step(2.3, 2.75, t) * (1 - step(4.05, 4.5, t)), out = 4 * up * (1 - up), b = sin((t - 2.75) * 2.2) * up;
  return pose({ hip: [-.008 - .012 * bow, -.03 * bow], tilt: [.05 * bow, 0, 0], chest: [.16 * bow - .05 * up + .025 * jolt, .06 * up, 0], head: [.3 * bow - .13 * up + .03 * jolt, -.12 * up, 0], hands: [[-.215, 1.0, .06, .3], [mix(-.045 + .07 * off, .4, up) + .05 * out, mix(1.27, 1.71 + b * .012, up), mix(.158 + .14 * off, .12, up) + .08 * out, .1]], elbow: [[-1, -.1, -.55], [1, mix(-.55, -.8, up), mix(-.1, .05, up)]] });
}
function squat() { return pose({ hip: [-.6, -.22], tilt: [.45, 0, 0], chest: [.35, 0, 0], head: [-.3, 0, 0], feet: [[-.12, A0 + .03, .1, -.25], [.12, A0 + .03, .1, -.25]], world: true, hands: [[-.3, .3, .1, 0], [.33, .11, -.4, 0]] }); }
function crouch() { return pose({ hip: [-.5, -.32], tilt: [1.0, 0, 0], chest: [.35, 0, 0], head: [-.55, 0, 0], feet: [[-.1, .13, -.35, -.7], [.1, .13, -.35, -.7]], world: true, hands: [[-.27, .11, .32, 0], [.27, .11, .32, 0]], elbow: [[-1, 0, -.6], [1, 0, -.6]] }); }
function sitUp() { return pose({ hip: [-.815, 0], tilt: [-.25, 0, 0], chest: [.12, 0, 0], head: [.02, 0, 0], feet: [[-.12, A0, .62, .15], [.12, A0, .5, .05]], world: true, hands: [[-.3, .11, -.34, 0], [.3, .11, -.34, 0]] }); }
function lie(t) {                                                          // on the back, hands behind the head, one knee up and swaying to some song
  const b = sin(t * 1.5), tap = Math.max(0, sin(t * 5.2)) * step(3, 4, t % 9), knee = sin(t * .8) * .025;
  return pose({ hip: [-.77, 0], tilt: [-PI / 2 + .03, 0, 0], chest: [-.02 + b * .008, 0, 0], head: [.34, sin(t * .35) * .22, 0], feet: [[-.13, .105, .84, 1.22 + tap * .14], [.13 + knee, A0, .43, tap * .3]], hands: [[-.1, 1.615, -.135, .3], [.1, 1.635, -.135, .3]], elbow: [[-1, .22, -.02], [1, .22, -.02]] });
}
function sit(t) {
  const b = sin(t * 1.3);
  return pose({ hip: [-.79, -.06], tilt: [-.12, 0, 0], chest: [.34 + b * .012, 0, 0], head: [-.16, sin(t * .45) * .4, 0], feet: [[-.11, A0, .42, 0], [.11, A0, .46, 0]], world: true, hands: [[-.05, .4, .42, .3], [.05, .43, .43, .3]], elbow: [[-1, -.3, 0], [1, -.3, 0]] });
}
function plank(t) {
  const d = .5 - .5 * cos(Math.max(0, t) * 3.4), y = mix(.68, .31, d), L = 1.27, a = Math.asin((y - .17) / L), back = -.86;
  return pose({ hip: [.17 + .835 * sin(a) - .95, back + .835 * cos(a)], tilt: [PI / 2 - a, 0, 0], head: [-.35, 0, 0], feet: [[-.08, .185, back - .05, -1.15], [.08, .185, back - .05, -1.15]], world: true, hands: [[-.29, .155, back + 1.17, 0], [.29, .155, back + 1.17, 0]], elbow: [[-1, 0, -.9], [1, 0, -.9]] });
}

// ---------- from a pose to the joints
const Q = new THREE.Quaternion(), QC = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), a = new V3(), b = new V3(), c = new V3(), X = new V3(), Y = new V3(), Z = new V3(), P = new V3(), ONE = new V3(1, 1, 1);
const blend = (p, q, t) => Array.isArray(p) ? p.map((v, i) => blend(v, q[i], t)) : mix(p, q, t);
// the frame of the hips and that of the chest inside the group, as written in a pose
function frames(p, J) { M.compose(P.set(0, J[0][1] + p.hip[0], -p.hip[1]), Q.setFromEuler(E.set(-p.tilt[0], p.tilt[1], p.tilt[2])), ONE); M2.compose(P.set(0, J[SPINE][1] - J[0][1], 0), QC.setFromEuler(E.set(-p.chest[0], p.chest[1], p.chest[2])), ONE); return M2.premultiply(M); }
// hands always end up written on the chest, so that two poses can be mixed whatever they were written on
function settle(p, J) { if (p.world) { const F = frames(p, J).invert(); p.hands = p.hands.map(h => { P.set(h[0], h[1], -h[2]).applyMatrix4(F); return [P.x, P.y + J[SPINE][1], -P.z, h[3]]; }); } return p; }
export function solve(p, J, out) {
  const y0 = J[0][1]; out[0].setFromEuler(E.set(-p.tilt[0], p.tilt[1], p.tilt[2])); out[SPINE].setFromEuler(E.set(-p.chest[0], p.chest[1], p.chest[2])); out[HEAD].setFromEuler(E.set(-p.head[0], p.head[1], p.head[2])); frames(p, J);
  for (const k of [0, 1]) {
    { const h = J[THIGH + k], A = J[SHIN + k], B = J[FOOT + k], L1 = Math.hypot(h[1] - A[1], h[2] - A[2]), L2 = Math.hypot(A[1] - B[1], A[2] - B[2]), f = p.feet[k]; a.set(h[0], h[1] - y0, h[2]).applyMatrix4(M);
      const fw = f[2] + a.z, dy = a.y - f[1], d = clamp(Math.hypot(fw, dy), .2, (L1 + L2) * .997), kn = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), th = Math.atan2(fw, dy) + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), side = Math.atan2(f[0] - a.x, Math.max(.3, d));
      out[THIGH + k].setFromEuler(E.set(th + p.tilt[0], 0, side - p.tilt[2])); out[SHIN + k].setFromEuler(E.set(-kn, 0, 0)); out[FOOT + k].setFromEuler(E.set(clamp(f[3] - th + kn, -1.1, .7), 0, 0)); }
    { const s = J[ARM + k], e = J[FORE + k], h = p.hands[k], L1 = Math.hypot(e[0] - s[0], e[1] - s[1]), L2 = .345; a.set(h[0] - s[0], h[1] - s[1], -h[2] - s[2]); const d = clamp(a.length(), .12, (L1 + L2) * .995); a.normalize(); b.set(p.elbow[k][0], p.elbow[k][1], -p.elbow[k][2]); b.addScaledVector(a, -b.dot(a)).normalize();
      const u = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), bend = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
      Y.copy(a).multiplyScalar(-cos(u)).addScaledVector(b, -sin(u)); X.crossVectors(a, c.copy(b).negate()).normalize(); Z.crossVectors(X, Y); out[ARM + k].setFromRotationMatrix(M2.makeBasis(X, Y, Z)); out[FORE + k].setFromEuler(E.set(bend, (k ? 1 : -1) * h[3], 0)); }
  }
}

// puts a body into one pose at once, for people who are not doing an emote (rider.js)
const now = {}; export function strike(body, o) { const B = body.userData.bones, J = body.userData.joints, p = settle(pose(o), J); for (const j of [0, SPINE, HEAD, ARM, ARM + 1, FORE, FORE + 1, THIGH, THIGH + 1, SHIN, SHIN + 1, FOOT, FOOT + 1]) now[j] ||= new THREE.Quaternion(); solve(p, J, now); for (const j in now) B[j].quaternion.copy(now[j]); B[0].position.set(0, J[0][1] + p.hip[0], -p.hip[1]); }

// ---------- things that belong to an emote: a towel and sunglasses
let thing = null; const box = (w, h, d, x, y, z, col, L) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), n = g.attributes.position.count, k = new THREE.Color(col), A = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(A, i * 3); g.setAttribute('color', new THREE.BufferAttribute(A, 3)); L.push(g); };
function join(L) { const g = new THREE.BufferGeometry(), I = []; let o = 0; for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(L.flatMap(q => [...q.attributes[n].array])), 3)); for (const q of L) { for (const i of q.index.array) I.push(i + o); o += q.attributes.position.count; } g.setIndex(I); return g; }
function things() {
  if (thing) return thing; const T = [], S = [], n = 15; for (let i = 0; i < n; i++) box(.86, .014, 2.02 / n + .0004, 0, .007, (i + .5) * 2.02 / n, i === 0 || i === n - 1 ? '#f4f0e4' : i % 2 ? '#1f7fc4' : '#f4f0e4', T);
  for (const s of [-1, 1]) { box(.052, .036, .006, s * .031, .127, -.108, '#0c0d10', S); box(.004, .008, .118, s * .0765, .134, -.043, '#15161a', S); box(.02, .008, .006, s * .066, .138, -.1, '#15161a', S); } box(.016, .006, .006, 0, .137, -.11, '#15161a', S);
  return thing = { towel: join(T), shades: join(S), mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30 }), dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .18 }) };
}

// the same body with its right hand closed: everything but the open hand, plus a fist in the colour of the skin
const fists = new WeakMap();
function closed(g, J) {
  if (fists.has(g)) return fists.get(g); const A = g.attributes, n = A.position.count, H = hand(true), [cx, cy] = GRIP(1, J), C = A.color.itemSize, open = i => A.skinIndex.getX(i) === FORE + 1 && A.skinWeight.getX(i) > .99 && A.position.getY(i) < .862, I = []; let skin = null; for (let i = 0; i < n && !skin; i++) if (open(i) && A.position.getY(i) < .8) skin = [A.color.getX(i), A.color.getY(i), A.color.getZ(i)];
  for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map(j => g.index.getX(i + j)); if (!t.every(open)) I.push(...t); } for (const i of H.I) I.push(i + n);
  const o = new THREE.BufferGeometry(), put = (name, size, f) => { const a = A[name].array, b = new a.constructor(a.length + H.P.length * size); b.set(a); H.P.forEach((p, i) => b.set(f(p, i), a.length + i * size)); o.setAttribute(name, new THREE.BufferAttribute(b, size, A[name].normalized)); };
  put('position', 3, p => [cx + p[0], cy + p[1], p[2]]); put('normal', 3, (p, i) => H.N[i]); put('color', C, (p, i) => { const k = H.k[i], c = skin.map((v, j) => k > 0 ? mix(v, 1, .1) : k < 0 ? v * [.86, .74, .7][j] : v); return C === 4 ? [...c, 1] : c; }); put('skinIndex', 4, () => [FORE + 1, 0, 0, 0]); put('skinWeight', 4, () => [1, 0, 0, 0]);
  o.setIndex(I); o.boundingSphere = g.boundingSphere; fists.set(g, o); return o;
}
function grab(body, o, on) { const m = body.children[0]; if (on === !!o.open) return; if (on) { o.open = m.geometry; m.geometry = closed(o.open, body.userData.joints); } else { m.geometry = o.open; o.open = null; } }

// pose a body over whatever it is doing. ground(x, z) gives the height of the ground, or null inside a room. Returns how low the body is, 0 to 1
const own = new WeakMap(), G = Array.from({ length: 13 }, () => new THREE.Quaternion());
export function act(body, i, age, stop, ground) {
  const e = EMOTES[i], k = e ? depth(e, age, stop) : null; if (k === null) { rest(body); return 0; } const B = body.userData.bones, J = body.userData.joints; let o = own.get(body); if (!o) own.set(body, o = {}); o.on = true;
  for (const j of [SHIN, SHIN + 1, FOOT, FOOT + 1]) B[j].rotation.y = B[j].rotation.z = 0; let p, w, low = 0;
  if (e.low) { const n = e.track.length - 1, f = Math.min(k * n, n - 1e-6), q = Math.floor(f), t = age - e.go, A = settle(e.track[q](t), J), C = settle(e.track[q + 1](t), J), m = step(0, 1, f - q); p = {}; for (const z of ['hip', 'tilt', 'chest', 'head', 'feet', 'hands', 'elbow']) p[z] = blend(A[z], C[z], m); w = step(0, .1, k); low = step(.15, .9, k); } else { p = e.pose(age); w = step(0, 1, k); }
  grab(body, o, !!e.fist && w > .3); solve(p, J, G); B.forEach((q, j) => q.quaternion.slerp(G[j], w)); B[0].position.set(0, mix(B[0].position.y, J[0][1] + p.hip[0], w), -p.hip[1] * w);
  if (low && ground) { const s = sin(body.rotation.y), c = cos(body.rotation.y), x = body.position.x, z = body.position.z, h = (r, f) => ground(x + c * r - s * f, z - s * r - c * f), F = h(0, .8), K = h(0, -.8), L = h(-.35, 0), R = h(.35, 0), up = Math.max(0, ...[-.45, 0, .45].map(q => h(0, q) - mix(K, F, q / 1.6 + .5))), m = body.position.y; body.rotation.order = 'YXZ'; body.rotation.x = Math.atan2(F - K, 1.6) * low; body.rotation.z = Math.atan2(R - L, .7) * low; body.position.y = mix(m, (F + K) / 2 + up + (e.towel ? .03 : .015), low); }
  if (e.towel) { const T = things(); if (!o.towel) { o.towel = new THREE.Mesh(T.towel, T.mat); o.towel.receiveShadow = true; body.add(o.towel); o.shades = new THREE.Mesh(T.shades, T.dark); B[HEAD].add(o.shades); } o.towel.visible = k > .02; o.towel.scale.z = Math.max(.02, step(.02, .4, k)); o.towel.position.set(0, .03, -1); o.shades.visible = k > .72; } else if (o.towel) o.towel.visible = o.shades.visible = false;
  return low;
}
export function rest(body) { const o = own.get(body); if (!o?.on) return; o.on = false; grab(body, o, false); if (o.towel) o.towel.visible = o.shades.visible = false; const B = body.userData.bones; B[0].position.x = B[0].position.z = 0; for (const j of [SHIN, SHIN + 1, FOOT, FOOT + 1]) B[j].rotation.y = B[j].rotation.z = 0; body.rotation.x = body.rotation.z = 0; }

// ---------- the player's own emotes: starting, stopping, the camera that comes round to the front, and the list on the screen
const angd = (a, b) => { let d = (b - a) % 6.28319; return d > PI ? d - 6.28319 : d < -PI ? d + 6.28319 : d; };
// foot: the player on foot or null; free(x, z): nothing stands there; ground(x, z); busy(): a reason not to, or ''; watched(): a friend is close; yaw(): where the player looks
export function makeEmotes({ foot, inside, free, ground, busy, watched, yaw, toast }) {
  let i = -1, t = 0, stop = null, th = null, at = null, told = false, next = -1; const L = document.getElementById('emoP'), A = { low: 0, swing: 0, dip: 0 }; let goal = [0, 0];
  const show = on => { L.hidden = !on; if (on) document.exitPointerLock?.(); }, can = () => { const f = foot(); return f && !f.ride; };
  EMOTES.forEach((e, k) => { const b = document.createElement('button'), n = document.createElement('kbd'); n.textContent = k + 1; b.append(n, e.n); b.onclick = () => { b.blur(); A.start(k); }; L.append(b); });
  function room(f) {                                                       // the direction closest to the present one in which a body fits on the ground
    for (let j = 0; j < 16; j++) { const a = f.th + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * PI / 8, y = ground(f.x, f.z); if ([-.95, -.5, .5, .95].every(d => { const x = f.x - sin(a) * d, z = f.z - cos(a) * d; return free(x, z) && Math.abs(ground(x, z) - y) < .35; })) return a; } return null;
  }
  A.start = k => {
    const e = EMOTES[k], f = foot(); show(false); if (!e) return; if (!can()) return toast('Get out of the car first'); const no = busy(); if (no) return toast(no); if (f.vy && !inside()) return; if (A.held) { next = k === i ? -1 : k; A.stop(); return; } let a = f.th;
    if (e.low) { if (inside()) return toast('Not enough room in here'); a = room(f); if (a === null) return toast('Not enough room to lie down here'); }
    i = k; t = 0; stop = null; next = -1; th = a; at = null; goal = watched() ? [0, e.low ? -.12 : 0] : e.low ? [angd(yaw(), a + (k === 3 ? 2.2 : 1.9)), -.24] : [angd(yaw(), a + PI - .45), 0]; if (!e.dur && !told) { told = true; toast('Walk when you want to stop', 3); }
  };
  A.stop = walk => { if (walk) next = -1; if (i >= 0 && stop === null && (!EMOTES[i].dur || t < EMOTES[i].dur)) stop = t; };
  A.clear = () => { next = -1; if (i < 0 && !A.swing) return; i = -1; A.low = A.swing = A.dip = 0; goal = [0, 0]; };
  A.toggle = () => { if (!can()) return toast('Get out of the car first'); show(L.hidden); };
  A.hide = () => { if (L.hidden) return false; show(false); return true; };
  A.turn = (f, dt) => { if (i >= 0 && stop === null) f.th += angd(f.th, th) * Math.min(1, dt * 9); };
  A.pose = (body, dt) => {                                                 // after the body has been told to stand or walk
    const f = foot(); if (at && (Math.hypot(f.x - at[0], f.z - at[1]) > 1.5 || at[2] !== inside())) { A.clear(); at = null; } if (i >= 0) { at = [f.x, f.z, inside()]; t += dt; if (depth(EMOTES[i], t, stop) === null) i = -1; }
    if (i >= 0) A.low = act(body, i, t, stop, inside() ? null : ground); else { rest(body); A.low = 0; at = null; if (next >= 0) A.start(next); }
    const over = i < 0 || stop !== null || EMOTES[i].dur && t > EMOTES[i].dur - .2, k = Math.min(1, dt * (over ? 6 : 3.2)); A.swing += ((over ? 0 : goal[0]) - A.swing) * k; A.dip += ((over ? 0 : goal[1]) - A.dip) * k; if (over && Math.abs(A.swing) < .002) A.swing = 0;
  };
  // for the friends: which emote, when it began on the shared clock, how old it was when it was cut short
  A.pack = clk => i < 0 ? null : [i, Math.round((clk - t) * 1000) / 1000, stop === null ? null : Math.round(stop * 1000) / 1000];
  Object.defineProperties(A, { on: { get: () => i >= 0 }, held: { get: () => i >= 0 && !!EMOTES[i].low && depth(EMOTES[i], t, stop) > .2 }, now: { get: () => EMOTES[i]?.n } }); return A;
}
