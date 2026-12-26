// The car's mirrors: the street behind is drawn once into a small wide picture, and each mirror shows the part of it that the driver would see there.
import * as THREE from 'three';
let rt = null, cam, turn = 0; const V = new THREE.Vector3(), E = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3(), Q = new THREE.Quaternion(), U = { t: { value: null }, vp: { value: new THREE.Matrix4() } }, plain = new WeakMap();
export const bare = o => plain.get(o)?.[0] || o.material;                   // the painted glass of a mirror, for a copy of the car
const glass = () => new THREE.ShaderMaterial({ uniforms: { ...U, n: { value: [new THREE.Vector3(), new THREE.Vector3()] } }, side: THREE.DoubleSide, toneMapped: false,
  vertexShader: 'varying vec3 w;varying float sd;void main(){sd=position.x;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;uniform sampler2D t;uniform mat4 vp;uniform vec3 n[2];varying float sd;
    void main(){ vec3 d=reflect(normalize(w-cameraPosition),sd<0.?n[0]:n[1]); vec4 q=vp*vec4(d,0.); vec2 p=q.xy/q.w*.5+.5; gl_FragColor=vec4(texture2D(t,clamp(p,.002,.998)).rgb*vec3(.80,.84,.86),3.); }` });
// before the main picture; on: the driver's own view, on a machine that can afford it
export function mirrors(r, scene, eye, model, on) {
  if (!model.mirrors) return; for (const o of model.mirrors) { if (!plain.has(o)) plain.set(o, [o.material, null]); const p = plain.get(o); o.material = on ? p[1] ||= glass() : p[0]; }
  if (!on || !model.mirrors.length) return;
  if (!rt) { rt = new THREE.WebGLRenderTarget(768, 256, { type: THREE.HalfFloatType, samples: 4 }); cam = new THREE.PerspectiveCamera(24, 3, .5, 1500); U.t.value = rt.texture; }
  const g = model.group; g.updateWorldMatrix(true, true); g.getWorldQuaternion(Q); B.set(0, .02, 1).applyQuaternion(Q).normalize(); cam.position.set(0, 1.15, 1.6).applyMatrix4(g.matrixWorld);
  for (const o of model.mirrors) {                                        // the glasses of both doors are one mesh, the one inside is another
    const b = o.geometry.boundingBox, two = b.min.x < -.5; [-1, 1].forEach((k, i) => { V.set(two ? k * (b.max.x - .085) : (b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2).applyMatrix4(o.matrixWorld); E.copy(eye.position).sub(V).normalize(); T.set(two ? k * .07 : 0, two ? -.03 : .0, 1).applyQuaternion(Q).normalize(); o.material.uniforms.n.value[i].copy(T).add(E).normalize(); });
  }
  if (turn++ % 2) return; cam.up.set(0, 1, 0).applyQuaternion(Q); cam.lookAt(V.copy(cam.position).add(B)); cam.far = eye.far; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.vp.value.multiplyMatrices(cam.projectionMatrix, V4.copy(cam.matrixWorldInverse).setPosition(0, 0, 0));
  const was = g.visible, sh = r.shadowMap.autoUpdate; g.visible = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.render(scene, cam); r.setRenderTarget(null); r.shadowMap.autoUpdate = sh; g.visible = was;
}
const V4 = new THREE.Matrix4();
