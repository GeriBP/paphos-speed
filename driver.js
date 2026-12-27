// The player at the wheel of the STI: sits in the right-hand seat, holds the rim, feeds the wheel through both hands,
// leans in bends and looks over the shoulder when reversing.
import * as THREE from 'three';
import { HIP, SPINE, HEAD, ARM, FORE, THIGH, SHIN, FOOT, GRIP } from './folk.js';
import { avatar, wear, bin, myLook } from './avatar.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI;
const SIZE = .95, R = .182, SEAT = [.6, .19];                               // body scale, wheel radius, height and depth of the hips in the car
const HOME = [PI - .52, .52], REACH = 1.15;                                 // where each hand holds the rim (left, right) and how far it follows the wheel

// pass: the passenger instead, in the left-hand seat with the hands on the thighs
// look: the code of what the person looks like (avatar.js). wear(look) changes it later and costs nothing when it is the same
export function makeDriver(car, pass = false, look = myLook()) {
  const X = pass ? -car.eye[0] : car.eye[0], sit = car.seat?.hip || SEAT, ped = car.seat?.pedal || [.375, -.49], g = avatar(look, true), B = g.userData.bones; g.scale.setScalar(SIZE); g.position.set(X, 0, 0); g.traverse(o => { o.castShadow = false; }); car.cab.add(g); g.visible = false;
  B[HIP].position.set(0, sit[0] / SIZE, sit[1] / SIZE);
  const m = new THREE.Matrix4(), bx = V(), by = V(), bz = V(), basis = (d, z, q) => { by.copy(d).negate().normalize(); bz.copy(z).addScaledVector(by, -z.dot(by)).normalize(); bx.crossVectors(by, bz); return q.setFromRotationMatrix(m.makeBasis(bx, by, bz)); };   // -y along the limb, z behind it
  const rest = (a, b) => basis(V().subVectors(b, a), V(0, 0, 1), Q()).invert(), limb = []; let P;
  function measure() {
  const J = g.userData.joints; P = J.map(p => V(...p)); limb.length = 0; for (const k of [0, 1]) { const s = k ? 1 : -1, grip = V(...GRIP(s, J)); limb.push({ s, up: ARM + k, lo: FORE + k, l1: P[ARM + k].distanceTo(P[FORE + k]), l2: P[FORE + k].distanceTo(grip), r1: rest(P[ARM + k], P[FORE + k]), r2: rest(P[FORE + k], grip), par: SPINE, off: V().subVectors(P[ARM + k], P[SPINE]) }); }
  for (const k of [0, 1]) limb.push({ s: k ? 1 : -1, up: THIGH + k, lo: SHIN + k, l1: P[THIGH + k].distanceTo(P[SHIN + k]), l2: P[SHIN + k].distanceTo(P[FOOT + k]), r1: rest(P[THIGH + k], P[SHIN + k]), r2: rest(P[SHIN + k], P[FOOT + k]), par: HIP, off: V().subVectors(P[THIGH + k], P[HIP]) });
  }
  measure();
  const qr = { [HIP]: Q(), [SPINE]: Q() }, S = V(), D = V(), E = V(), F = V(), pole = V(), q1 = Q(), q2 = Q(), t = V();
  // two bones that reach from their root to T; back = where the back of the hand's side points (the thumb is opposite)
  function reach(L, T, bend, back, knee) {
    S.copy(L.off).applyQuaternion(qr[L.par]).add(L.par === SPINE ? hipTop : B[HIP].position); D.subVectors(T, S); const d = clamp(D.length(), .08, (L.l1 + L.l2) * .998); D.normalize(); const c = (L.l1 ** 2 + d * d - L.l2 ** 2) / (2 * L.l1 * d), h = Math.sqrt(Math.max(0, 1 - c * c)); pole.copy(bend).addScaledVector(D, -bend.dot(D)).normalize();
    E.copy(D).multiplyScalar(c * L.l1).addScaledVector(pole, h * L.l1); F.copy(D).multiplyScalar(d).sub(E); t.copy(pole).multiplyScalar(knee ? -1 : 1);
    basis(E, t, q1).multiply(L.r1); basis(F, back || t, q2).multiply(L.r2); B[L.up].quaternion.copy(qr[L.par]).invert().multiply(q1); B[L.lo].quaternion.copy(q1).invert().multiply(q2); return q2;
  }
  const hipTop = V(), col = car.column, H = [0, 1].map(k => ({ g: HOME[k], t: 1, a: 0, b: 0, d: 1 })), tilt = Q().setFromEuler(new THREE.Euler(-.12, 0, 0)), e = new THREE.Euler(), foot = Q(), T = V(), tan = V(), bend = V(); let last = 0, lean = 0, turn = 0;
  // w = angle of the wheel (left positive), s = state of the car
  function update(dt, w, s, inside) {
    lean += (clamp(-s.r * s.vx * .006, -.08, .08) - lean) * Math.min(1, dt * 5); turn += ((s.vx < -.6 && !pass ? 1.15 : clamp(s.steer * 1.4, -.55, .55)) - turn) * Math.min(1, dt * 6);
    qr[HIP].copy(tilt).invert(); B[HIP].quaternion.copy(qr[HIP]); B[SPINE].quaternion.setFromEuler(e.set(0, turn * .12, lean)); qr[SPINE].copy(qr[HIP]).multiply(B[SPINE].quaternion); hipTop.subVectors(P[SPINE], P[HIP]).applyQuaternion(qr[HIP]).add(B[HIP].position);
    B[HEAD].quaternion.setFromEuler(e.set(-.1, turn * .9, -lean * .6)); B[HEAD].scale.setScalar(inside ? .001 : 1);
    const rate = Math.abs(w - last) / Math.max(dt, 1e-3); last = w;
    if (pass) for (const k of [0, 1]) { const L = limb[k]; T.set(L.s * .12, sit[0] + .13, sit[1] - .3).divideScalar(SIZE); bend.set(L.s * .7, -1, .5); reach(L, T, bend, tan.set(L.s, .25, 0)); }
    else for (const k of [0, 1]) {
      const h = H[k], o = H[1 - k]; let a = h.g + w, lift = 0; const dev = a - HOME[k];
      if (h.t >= 1 && (Math.abs(dev) > REACH && (o.t >= 1 || Math.abs(dev) > REACH + .8) || rate < .3 && Math.abs(dev) > .3 && Math.abs(w) < .5 && o.t >= 1)) { const far = Math.abs(dev) > REACH; h.t = 0; h.a = a; h.b = HOME[k] - (far ? Math.sign(dev) * .7 : 0); h.d = far ? .15 : .28; }   // let go and take the rim again further back
      if (h.t < 1) { h.t = Math.min(1, h.t + dt / h.d); const u = h.t * h.t * (3 - 2 * h.t); a = h.a + (h.b - h.a) * u; lift = Math.sin(PI * h.t); h.g = a - w; }
      const r = R + lift * .02; T.set(Math.cos(a) * r, Math.sin(a) * r, .004 + lift * .05).applyEuler(col.rotation).add(col.position); T.x -= X; T.divideScalar(SIZE);
      tan.set(-Math.sin(a), Math.cos(a), 0).multiplyScalar(k ? -1 : 1).applyEuler(col.rotation); bend.set(limb[k].s * .55, -1, .15); reach(limb[k], T, bend, tan);   // the thumb points up along the rim
    }
    for (const k of [0, 1]) { const L = limb[2 + k]; T.set(L.s * .11, ped[0], ped[1]).divideScalar(SIZE); bend.set(L.s * .42, 1, -.2); const q = reach(L, T, bend, null, true); foot.setFromEuler(e.set(.42, L.s * -.12, 0)); B[FOOT + k].quaternion.copy(q).invert().multiply(foot); }
  }
  update(.02, 0, { r: 0, vx: 0, steer: 0 }, false); return { group: g, update, hands: H, wear(l) { if (wear(g, l, true)) { B[HIP].position.set(0, sit[0] / SIZE, sit[1] / SIZE); measure(); } }, drop: () => { bin(g); g.traverse(o => o.skeleton?.dispose()); } };
}
