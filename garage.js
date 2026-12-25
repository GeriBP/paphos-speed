// The cars you can choose. Each model is built the first time it is needed, so a phone only pays for the car in use.
import { makeSTI } from './sti.js';
import { makeCayman } from './cayman.js';
import { makeS2000 } from './s2000.js';
import { makeDriver } from './driver.js';

export const RIDES = {
  sti: { make: makeSTI, name: 'Subaru Impreza WRX STI', short: '2002 WRX STI', year: 2002, facts: ['265 hp, 2.0 turbo flat four', 'Four-wheel drive, 1,470 kg'], accel: 5.5, top: 244, feel: 'Steady, and the gas pulls it through bends' },
  cayman: { make: makeCayman, name: 'Porsche Cayman 2.7', short: '2007 Cayman 2.7', year: 2007, facts: ['245 hp, 2.7 flat six', 'Rear-wheel drive, 1,300 kg'], accel: 6.1, top: 258, feel: 'Lift off the gas and it tucks into the bend' },
  s2000: { make: makeS2000, name: 'Honda S2000', short: 'Honda S2000', year: 2000, facts: ['240 hp, 2.0 four that revs to 9,000', 'Rear-wheel drive, 1,270 kg'], accel: 6.2, top: 240, feel: 'Quickest to turn, and the tail slides on the gas' },
};
const built = {};
// a new, independent copy of a car with its driver (for other players); ride() gives the one that you drive
export function build(kind) { const m = RIDES[kind].make(); m.group.traverse(o => { if (o.material?.envMapIntensity === 1) o.material.envMapIntensity = 1.1; }); m.group.rotation.order = 'YXZ'; m.driver = makeDriver(m); return m; }
export const ride = kind => built[kind] ||= build(kind);

// the picker: one card per car, used on the start screen and in the game
export function cards(box, current, choose) {
  box.textContent = ''; for (const [k, r] of Object.entries(RIDES)) { const b = document.createElement('button'), add = (t, x, c) => { const e = document.createElement(t); e.textContent = x; if (c) e.className = c; b.append(e); }; b.type = 'button'; b.className = 'ride'; b.dataset.car = k; b.setAttribute('aria-pressed', k === current);
    add('b', r.name); add('span', `0 to 100 in ${r.accel} s, ${r.top} km/h`, 'num'); for (const f of [...r.facts, r.feel]) add('span', f, 'more'); b.onclick = () => choose(k); box.append(b); }
}
