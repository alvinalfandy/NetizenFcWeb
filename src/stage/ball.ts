import { type Group, Mesh, Group as G, MultiplyBlending, PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { Light } from './players';
import type { Replay } from './replay';

export const BALL_R = 0.11;
/** Bola: pola segi lima dan enam dihitung di shader, putarannya mengikuti lintasan asli sehingga ikut mundur saat waktu mundur. */
export class Ball {
  group: Group = new G(); mesh: Mesh; shadow: Mesh; pos = { x: 0, y: 0, z: 0 }; scale = 1; private spin?: Float32Array; private qa = new Quaternion(); private qb = new Quaternion();
  constructor(light: Light) {
    const g = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, g), v: string[] = [];
    for (const a of [1, -1]) for (const b of [g, -g]) { v.push(`vec3(0.,${a / l},${b / l})`, `vec3(${a / l},${b / l},0.)`, `vec3(${b / l},0.,${a / l})`); }
    this.mesh = new Mesh(new SphereGeometry(1, 40, 28), new ShaderMaterial({
      glslVersion: '300 es', uniforms: { ...light },
      vertexShader: `out vec3 vO; out vec3 vN; out vec3 vW; void main(){ vO=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */ `precision highp float; in vec3 vO,vN,vW; out vec4 frag; uniform vec3 uKey,uKeyDir,uHemi,uGround,uRim;
const vec3 V[12]=vec3[12](${v.join(',')});
void main(){ vec3 o=normalize(vO); float a=-2.,b=-2.,c=-2.,d=-2.; for(int i=0;i<12;i++){ float t=dot(o,V[i]); if(t>a){d=c;c=b;b=a;a=t;} else if(t>b){d=c;c=b;b=t;} else if(t>c){d=c;c=t;} else if(t>d) d=t; }
  float f=length(fwidth(o))*.8; float pent=a-b, seam=c-d; float P=smoothstep(.235-f,.235+f,pent); float s=1.-smoothstep(.012,.012+f*1.6,seam); s*=1.-P; s=max(s,1.-smoothstep(.014,.014+f*1.4,abs(pent-.235)));
  vec3 base=mix(vec3(.965,.98,1.),vec3(.043,.09,.19),P); base=mix(base,vec3(.55,.62,.72),s*(1.-P)*.9);
  vec3 n=normalize(vN), v=normalize(cameraPosition-vW); float dif=smoothstep(.12,.95,dot(n,uKeyDir)*.5+.5); vec3 lit=mix(uGround,uHemi,n.y*.5+.5)+uKey*dif; float fr=pow(1.-max(dot(n,v),0.),3.); float sp=pow(max(dot(n,normalize(v+uKeyDir)),0.),46.);
  frag=vec4(base*lit*(1.-.25*s)+uKey*sp*.4+uRim*fr*.5,1.); }`,
    }));
    const p = new PlaneGeometry(1, 1); p.rotateX(-Math.PI / 2);
    this.shadow = new Mesh(p, new ShaderMaterial({ glslVersion: '300 es', transparent: true, depthWrite: false, blending: MultiplyBlending, premultipliedAlpha: true, uniforms: { uK: { value: 0.5 } }, vertexShader: `out vec2 vP; void main(){ vP=position.xz*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `precision highp float; in vec2 vP; out vec4 frag; uniform float uK; void main(){ frag=vec4(vec3(1.-uK*smoothstep(1.,.25,length(vP))),1.); }` }));
    this.shadow.renderOrder = 2; this.mesh.frustumCulled = this.shadow.frustumCulled = false; this.group.add(this.mesh, this.shadow);
  }
  /** Hitung putaran sepanjang laga sekali saja. */
  prepare(r: Replay): void {
    const T = r.ticks, B = r.ball, out = new Float32Array(T * 4), q = new Quaternion(), d = new Quaternion(), ax = new Vector3();
    for (let i = 0; i < T; i++) {
      if (i) { const x = B[i * 3]! - B[i * 3 - 3]!, y = B[i * 3 + 1]! - B[i * 3 - 2]!, l = Math.hypot(x, y); if (l > 0.002 && l < 4) { ax.set(-y / l, 0, -x / l); const air = B[i * 3 + 2]! > 0.3; d.setFromAxisAngle(ax, Math.min(1.9, (l / BALL_R) * (air ? 0.16 : 0.34))); q.premultiply(d).normalize(); } }
      out[i * 4] = q.x; out[i * 4 + 1] = q.y; out[i * 4 + 2] = q.z; out[i * 4 + 3] = q.w;
    }
    this.spin = out;
  }
  update(r: Replay, tick: number, eye: Vector3, big = 1): void {
    r.ballAt(tick, this.pos); this.place(tick, eye, big);
  }
  place(tick: number, eye: Vector3, big = 1): void {
    const { x, y, z } = this.pos, dist = Math.hypot(eye.x - x, eye.y - z, eye.z + y); this.scale = BALL_R * Math.max(1, Math.min(2.3, dist / 26)) * big;
    this.mesh.position.set(x, Math.max(z, this.scale), -y); this.mesh.scale.setScalar(this.scale);
    if (this.spin) { const i = Math.max(0, Math.min(this.spin.length / 4 - 2, Math.floor(tick))); this.qa.fromArray(this.spin, i * 4); this.qb.fromArray(this.spin, i * 4 + 4); this.mesh.quaternion.slerpQuaternions(this.qa, this.qb, Math.max(0, Math.min(1, tick - i))); }
    const h = Math.max(0, z), k = this.scale * (2.6 + h * 0.5); this.shadow.position.set(x, 0.016, -y); this.shadow.scale.set(k, 1, k); (this.shadow.material as ShaderMaterial).uniforms.uK!.value = 0.55 / (1 + h * 0.6);
  }
}
