// The pelican at the harbour: he stands outside the Pelican restaurant with his motorbike. Talk to him and he races you once round Kato Paphos and home to the quay. The race itself is in duel.js.
import { makeQuests as base } from './race.js';
import { makeDuel } from './duel.js';
import { groundH } from './world.js';
import { LINE, GATES } from './pelicanline.js';
import { makePelican } from './pelicanbike.js';

const HARD = 1;                                                            // his lap against a clean, fast lap in the car you brought (lower is harder: .95 is about the limit of the car)

function make(G, HOME) {
  const m = makePelican(), x = HOME.x - 2.1, z = HOME.z - .3; G.scene.add(m.bike, m.bird, m.board); m.board.position.set(x, groundH(x, z) + .1, z); m.board.rotation.y = Math.atan2(x - HOME.face[0], HOME.z - HOME.face[1]);
  return { ride: m.bike, him: m.bird, board: m.board, mount: m.ride, look: m.look, greet: m.greet, pose(dt, B, riding, night) { const s = B.s; m.bike.rotation.set(riding ? s.pitch - s.bp : 0, s.th, riding ? B.roll + Math.sin(B.t * 17) * B.wob * .16 : .13); m.pose(dt, { spin: s.spin, steer: riding ? s.steer : .35, night: night && riding, brake: (B.acc || 0) < -2, wob: B.wob, v: B.v, roll: B.roll }); } };
}

export const makeQuests = G => makeDuel(G, base, {
  id: 'pelican', short: 'pel', name: 'The pelican', him: 'the pelican', title: 'Race the pelican', text: 'The pelican at the harbour takes his motorbike, you take your car. One lap through the town and home along the seafront to his restaurant.',
  HOME: { x: -981.4, z: 1163.4, face: [-966, 1166] }, PARK: { x: -978.6, z: 1165.6, th: 1.98 }, LINE, GATES, TOP: 30, FRIENDS: 122, fit: [32, .8], target: (t) => t * HARD, colour: '#ff3d8b',
  make, kind: 'bike', state: 'sti', engine: 'bike', wheel: .31, half: .7, up: .1, up2: .035, head: 1.75, touch: { at: [-.65, 0, .65], r: 1.2, give: 1 }, pull: [-.03, .06], made: 'Made it round',
  HELLO: ['“You’re standing in my sun. Nice car, though. Does it go, or is it just for parking where people can see it?”', '“Back again? The fish is good, the view is good, and I am still faster than you.”'],
  LOST: ['“Oh, it’s you. I had time for a sardine and a nap last time.”', '“You drive like a tourist with a paper map. Another go?”'], WON: ['“Last time there was sand on the road. And wind. And a cat. Again.”', '“You beat a bird. I hope you told your mother. Now give me my rematch.”'],
  DEAL: 'One lap: through the town and home along the seafront. I take the bike, because flying would be cheating.',
  BUMP: ['“Mind the feathers!”', '“That was my good wing!”', '“Hey! This is a rental!”', '“I bite, you know!”'],
  home: 'The pelican is at the finish. He is ordering already',
  beaten: ['“Beaten by something without wings. Fine. The first sardine is yours, the second one is mine.”', '“Again? I’m getting a bigger bike. Or a smaller fish crate.”'], wins: ['“That was close. I could hear your engine, and I didn’t like it.”', '“You took your time. I ate your half of the fish.”'],
});
