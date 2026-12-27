// A friend in the open bed of a pickup: standing behind the cab with both hands on the roll bar, or sitting against the side wall.
// The places come from the car (model.bed, see hilux.js). The body leans against the bend and gives in the knees.
import { HEAD } from './folk.js';
import { avatar, wear, bin, myLook } from './avatar.js';
import { strike } from './emote.js';

const SIZE = .95, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeStander(car, spot, look = myLook()) {
  const g = avatar(look, true), [x, y, z] = spot.at, c = Math.cos(spot.th), s = Math.sin(spot.th), sits = spot.pose === 'sit'; g.scale.setScalar(SIZE); g.position.set(x, y, z); g.rotation.y = spot.th; car.cab.add(g);
  const own = p => { const X = p[0] - x, Z = p[2] - z; return [(X * c - Z * s) / SIZE, (p[1] - y) / SIZE, -(X * s + Z * c) / SIZE]; }, hold = spot.hold && own(spot.hold);   // seen from the body: right, up, ahead
  let lean = 0, dip = 0, t = Math.random() * 9, v0 = 0;
  function update(dt, w, q, inside) {
    t += dt; const v = q.vx || 0, a = clamp((v - v0) / dt, -9, 9); v0 = v; lean += (clamp(-(q.r || 0) * v * .016, -.16, .16) - lean) * Math.min(1, dt * 4); dip += (a * .012 - dip) * Math.min(1, dt * 4); const jolt = Math.sin(t * 11) * Math.min(1, Math.abs(v) / 20) * .008, look = clamp((q.steer || 0) * 1.2, -.4, .4) + Math.sin(t * .4) * .12;
    // across the car and along it, as the body itself feels them
    const roll = lean * c - dip * s, tip = dip * c + lean * s;
    if (sits) { const k = hold && hold[0] < 0 ? 0 : 1, H = [[-.13, .42, .4, .3], [.13, .42, .4, .3]]; if (hold) H[k] = [hold[0], hold[1] + .02, hold[2], 0]; strike(g, { hip: [-.8 + jolt * .4, .06], tilt: [-.1, 0, 0], chest: [.1 + tip * .5, 0, roll], head: [-.03, look, -roll * .5], feet: [[-.13, .085, .5, 0], [.13, .085, .56, 0]], world: true, hands: H, elbow: [[-1, -.5, -.2], [1, -.5, -.2]] }); }
    else { const h = hold || [0, 1.1, .3]; strike(g, { hip: [-.045 - Math.abs(tip) * .25 + jolt, -.05], tilt: [.06, 0, roll * .3], chest: [.1 + tip, 0, roll * .7], head: [-.1 - tip * .6, look, -roll * .6], feet: [[-.16, .085, -.03, 0], [.16, .085, .07, 0]], world: true, hands: [[h[0] - .19, h[1] + .02, h[2], .2], [h[0] + .19, h[1] + .02, h[2], .2]], elbow: [[-1, -.7, -.5], [1, -.7, -.5]] }); }
    g.userData.bones[HEAD].scale.setScalar(inside ? .001 : 1);
  }
  update(.02, 0, {}, false); return { group: g, update, wear: l => wear(g, l, true), drop: () => bin(g) };
}
