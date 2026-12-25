// The land beyond the map: real heights of the Paphos hills up to the Troodos mountains, seen through 50 km of air.
import * as THREE from 'three';
import { patch } from './world.js';
export async function buildHills(scene, W) {
  const D = await (await fetch('./hills.json')).json(), { A, r, h, c } = D, n = r.length, P = new Float32Array(A * n * 3), I = [];
  const L = W.gx0 + 60, Rr = W.gx0 + (W.nx - 1) * W.G - 60, T = W.gz0 + 60, B = W.gz0 + (W.nz - 1) * W.G - 60, inside = (x, z) => x > L && x < Rr && z > T && z < B;
  for (let j = 0; j < n; j++) for (let i = 0; i < A; i++) { const a = i / A * 2 * Math.PI, x = c[0] + Math.sin(a) * r[j], z = c[1] + Math.cos(a) * r[j], k = (j * A + i) * 3; P[k] = x; P[k + 1] = h[j][i] - (x * x + z * z) / 12.7e6 - (j < 12 ? 2 : 0); P[k + 2] = z; }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < A; i++) { const i2 = (i + 1) % A, a = j * A + i, b = j * A + i2, d = a + A, e = b + A; if (Math.max(h[j][i], h[j][i2], h[j + 1][i], h[j + 1][i2]) <= 0) continue; if ([a, b, d, e].every(q => inside(P[q * 3], P[q * 3 + 2]))) continue; I.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  // chalk, dry grass, dark maquis and orchards; white villages as grains of light
  const m = patch(new THREE.MeshLambertMaterial({ color: 0xffffff }), '', `
   float D=length(cameraPosition-vW),far=smoothstep(14000.,30000.,D); vec2 q=vW.xz; vec3 gn=normalize(cross(dFdx(vW),dFdy(vW))); float st=1.-abs(gn.y);
   float a=vn(q*.0011),b=vn(q*.0052+3.),e=vn(q*.021+7.),f=vn(q*.085),k=mix(f,.5,smoothstep(3500.,9000.,D));
   vec3 soil=mix(vec3(.42,.34,.21),vec3(.62,.56,.45),smoothstep(.45,.8,b+st*1.2)); vec3 dry=vec3(.36,.31,.16); vec3 bush=vec3(.075,.095,.04);
   vec3 c=mix(dry,soil,smoothstep(.35,.7,a*.5+e*.5)); float w=smoothstep(.40,.58,b*.35+e*.35+k*.42+smoothstep(80.,700.,vW.y)*.16-.02); c=mix(c,bush*(.7+.6*k),w*.86);
   vec2 cell=floor(q/vec2(210.,150.)+.35*vn(q*.004)); float fld=h21(cell); float flat_=1.-smoothstep(.05,.16,st); c=mix(c,mix(vec3(.44,.36,.2),vec3(.13,.17,.06),step(.55,fld))*(.75+.5*e),flat_*.6*step(.35,fld)*(1.-smoothstep(150.,330.,vW.y)));
   float vil=smoothstep(.60,.74,vn(q*.00085+11.))*(1.-smoothstep(260.,520.,vW.y))*(1.-smoothstep(.2,.35,st)); vec2 hq=q/19.; float ho=step(.62,h21(floor(hq)))*step(max(abs(fract(hq.x)-.5),abs(fract(hq.y)-.5)),.33); c=mix(c,mix(vec3(.74,.70,.63),vec3(.45,.2,.12),step(.8,h21(floor(hq)+9.))),vil*mix(ho,.22,smoothstep(2500.,6000.,D))*.9);
   diffuseColor.rgb=c;`);
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.matrixAutoUpdate = false;
  const old = m.onBeforeCompile; m.onBeforeCompile = s => { old(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z=gl_Position.w*(1.-1.2e-4*(1.-clamp(-mvPosition.z/60000.,0.,1.)));'); };   // squeezed against the far end of the depth range
  scene.add(mesh); return mesh;
}
