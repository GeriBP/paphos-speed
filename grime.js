// Road dirt on the cars you drive: dust along the sills and bumpers, splashes behind the wheels, grey tyres. Thickest at the bottom, gone at the height of the door handles.
// Each point of the model knows its place on the car at rest (soil), so the dirt sticks to it when the body leans, the wheels turn or a friend drives a copy. The cabin stays clean.
import * as THREE from 'three';
const SIZE = 3.2, M = new THREE.Matrix4(), V = new THREE.Vector3();                          // SIZE: metres that the short numbers of gPos cover on each side
const NOISE = `varying vec4 vGr;uniform float gDirt;uniform vec3 gAx;float gGr=0.;
float gh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gn(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`, DIRT = `
if(vGr.w<.5){ vec3 p=vGr.xyz; float soft=gn(p*vec3(7.,5.,7.)+20.);
if(vGr.w<-.5) gGr=gDirt*smoothstep(.4,.95,length(p.yz)/gAx.z)*(.2+.32*soft);
else { float out_=max(max(smoothstep(.58,.7,abs(p.x)),smoothstep(1.6,1.8,abs(p.z))),smoothstep(.3,.2,p.y)),spot=smoothstep(.6,.74,gn(vec3(p.x*.8+p.y*.6,p.y*.8-p.x*.6+p.z*.5,p.z*.86-p.y*.5)*47.+90.)*.62+gn(p*121.+400.)*.38),low=smoothstep(.72,.1,p.y+(soft-.5)*.3),arch=smoothstep(1.95,1.05,length(vec2(p.z>0.?p.z-gAx.y:p.z-gAx.x,p.y-gAx.z))/gAx.z);
gGr=gDirt*out_*clamp(low*low*(.6+.6*soft)+spot*low*.55+arch*.42*(.3+soft),0.,.92); }
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.2,.17,.13),vec3(.36,.32,.26),soft),gGr); roughnessFactor=mix(roughnessFactor,.96,min(1.,gGr*1.3)); metalnessFactor*=1.-gGr; }`;
// writes on a mesh where its points sit, seen from root. w: 0 bodywork, -1 a wheel, seen from its axle. What was never written reads as 1 and stays clean
export function soil(o, root, wheel = false) {
  let g = o.geometry; if (!g.attributes.position) return; root.updateWorldMatrix(true, false); o.updateWorldMatrix(true, false); M.copy(root.matrixWorld).invert().multiply(o.matrixWorld); const key = wheel + M.elements.map(v => v.toFixed(3)).join(); if (g.userData.soil === key) return;
  if (g.userData.soil) { const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(g.index); for (const q of g.groups) c.addGroup(q.start, q.count, q.materialIndex); c.boundingBox = g.boundingBox; c.boundingSphere = g.boundingSphere; g = o.geometry = c; }   // the same shape at another place on the car
  const P = g.attributes.position, a = new Int16Array(P.count * 4), n = v => Math.max(-1, Math.min(1, v / SIZE)) * 32767; for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(M); a[i * 4] = n(V.x); a[i * 4 + 1] = n(V.y); a[i * 4 + 2] = n(V.z); a[i * 4 + 3] = wheel ? -32767 : 0; }
  g.setAttribute('gPos', new THREE.BufferAttribute(a, 4, true)); g.userData.soil = key;
}
// m: a car as it was built, not yet moved (garage.js). amount: 0 washed, 1 a day in the hills
export function grime(m, amount = .8) {
  const P = (m.wheels || []).map(w => w.steer.position), ax = { value: new THREE.Vector3(Math.min(-1.2, ...P.map(p => p.z)), Math.max(1.2, ...P.map(p => p.z)), P[0]?.y || .32) };        // where the wheels are: front, back, height
  const k = m.grime = { value: amount }, seen = new Set(), wheels = new Map(); for (const w of m.wheels || []) w.spin.traverse(o => wheels.set(o, w.spin));
  m.group.traverse(o => { if (!o.isMesh) return; let any = false; for (const q of [].concat(o.material)) {
    if (!q.isMeshStandardMaterial || q.transparent || q.emissive.getHex() || q.name === 'mirror') continue; any = true; if (seen.has(q)) continue; seen.add(q); const own = q.onBeforeCompile, key = own.toString() + 'grime';
    q.onBeforeCompile = (s, r) => { own.call(q, s, r); s.uniforms.gDirt = k; s.uniforms.gAx = ax; s.vertexShader = s.vertexShader.replace('void main() {', `attribute vec4 gPos;varying vec4 vGr;\nvoid main() {vGr=vec4(gPos.xyz*${SIZE.toFixed(1)},gPos.w);`);
      s.fragmentShader = s.fragmentShader.replace('void main() {', NOISE + 'void main() {').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + DIRT).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-min(1.,gGr*1.4);\n#endif'); };
    q.customProgramCacheKey = () => key;
  } if (any) soil(o, wheels.get(o) || m.group, wheels.has(o)); });
}
