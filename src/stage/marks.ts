// Garis lengkung dan tanda di rumput. Semua lewat dua draw call, isinya ditulis ulang tiap frame.
import { DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, Mesh, ShaderMaterial, Vector2 } from 'three';

type C4 = readonly [number, number, number, number];
const SEG = 40;
abstract class Batch {
  mesh!: Mesh; protected n = 0; protected at: Float32Array[] = []; protected attrs: InstancedBufferAttribute[] = []; protected geo = new InstancedBufferGeometry();
  constructor(protected max: number, names: string[]) { names.forEach((k) => { const a = new Float32Array(max * 4), t = new InstancedBufferAttribute(a, 4); t.setUsage(DynamicDrawUsage); this.at.push(a); this.attrs.push(t); this.geo.setAttribute(k, t); }); }
  begin(): void { this.n = 0; }
  end(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; for (const a of this.attrs) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
  protected put(k: number, a: number, b: number, c: number, d: number): void { const o = this.n * 4, f = this.at[k]!; f[o] = a; f[o + 1] = b; f[o + 2] = c; f[o + 3] = d; }
}

export class Arcs extends Batch {
  constructor(res: { value: Vector2 }, time: { value: number }, max = 420) {
    super(max, ['aA', 'aB', 'aC', 'aD']);
    const p = new Float32Array((SEG + 1) * 2 * 3), idx: number[] = [];
    for (let i = 0; i <= SEG; i++) { p.set([i / SEG, -1, 0, i / SEG, 1, 0], i * 6); if (i < SEG) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    this.geo.setAttribute('position', new BufferAttribute(p, 3)); this.geo.setIndex(idx);
    this.mesh = new Mesh(this.geo, new ShaderMaterial({
      glslVersion: '300 es', transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uRes: res, uTime: time },
      vertexShader: /* glsl */ `in vec4 aA,aB,aC,aD; uniform vec2 uRes; out vec4 vC; out vec3 vT; out float vL;
vec3 at(float t){ vec3 p=mix(aA.xyz,aB.xyz,t); p.y+=aD.x*4.*t*(1.-t); return p; }
void main(){ float t=mix(aD.y,aD.z,position.x); vec4 a=projectionMatrix*viewMatrix*vec4(at(t),1.), b=projectionMatrix*viewMatrix*vec4(at(t+.012),1.);
  vec2 d=(b.xy/max(b.w,.01)-a.xy/max(a.w,.01))*uRes; d=length(d)<1e-4?vec2(1.,0.):normalize(d); vec2 n=vec2(-d.y,d.x); float w=aA.w; a.xy+=n*position.y*(w+1.)*a.w/uRes; gl_Position=a; vC=aC; vT=vec3(t,position.y*(w+1.),w); vL=distance(aA.xyz,aB.xyz)*aB.w; }`,
      fragmentShader: /* glsl */ `precision highp float; in vec4 vC; in vec3 vT; in float vL; out vec4 frag; uniform float uTime;
void main(){ float a=1.-smoothstep(vT.z-1.,vT.z+.6,abs(vT.y)); if(vL>.01) a*=smoothstep(.42,.5,abs(fract(vT.x*vL-uTime*.9)-.5)+.16); frag=vec4(vC.rgb,vC.a*a); if(frag.a<.004) discard; }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
  }
  /** Koordinat dunia. `w` lebar dalam piksel, `h` tinggi lengkung, `dash` garis putus per meter (0 = utuh), t0..t1 bagian yang digambar. */
  add(ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: C4, w = 2, h = 0, t0 = 0, t1 = 1, dash = 0): void {
    if (this.n >= this.max || t1 <= t0 || c[3] <= 0.002) return;
    this.put(0, ax, ay, az, w); this.put(1, bx, by, bz, dash); this.put(2, ...c); this.put(3, h, t0, t1, 0); this.n++;
  }
}

/** Jenis: 0 cincin, 1 cakram, 2 cincin putus-putus berputar, 3 silang, 4 cakram dengan cincin luar, 5 cahaya lembut. */
export class Spots extends Batch {
  constructor(time: { value: number }, max = 1200) {
    super(max, ['aA', 'aC']);
    this.geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); this.geo.setIndex([0, 2, 1, 0, 3, 2]);
    const kind = new InstancedBufferAttribute(new Float32Array(max * 4), 4); kind.setUsage(DynamicDrawUsage); this.at.push(kind.array as Float32Array); this.attrs.push(kind); this.geo.setAttribute('aK', kind);
    this.mesh = new Mesh(this.geo, new ShaderMaterial({
      glslVersion: '300 es', transparent: true, depthWrite: false, uniforms: { uTime: time },
      vertexShader: /* glsl */ `in vec4 aA,aC,aK; out vec2 vP; out vec4 vC; flat out vec4 vK; void main(){ vK=aK; vP=position.xz*1.12; vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(aA.x+position.x*aA.w*1.12,aA.y,aA.z+position.z*aA.w*1.12,1.); }`,
      fragmentShader: /* glsl */ `precision highp float; in vec2 vP; in vec4 vC; flat in vec4 vK; uniform float uTime; out vec4 frag;
void main(){ float r=length(vP), f=fwidth(r)*1.1, a=0.; int k=int(vK.x+.5); float t=vK.y;
  float ring=smoothstep(1.+f,1.,r)*smoothstep(1.-t-f,1.-t,r);
  if(k==0) a=ring; else if(k==1) a=smoothstep(1.+f,1.,r); else if(k==2){ float g=atan(vP.y,vP.x)/6.28318*vK.z+uTime*.25; a=ring*smoothstep(.2,.26,abs(fract(g)-.5)); }
  else if(k==3){ vec2 q=abs(vP); float d=abs(q.x-q.y)*.7071; a=smoothstep(t+f,t,d)*step(max(q.x,q.y),.78); } else if(k==4) a=max(ring,smoothstep(1.+f,1.,r)*vK.z); else a=pow(max(1.-r,0.),2.);
  frag=vec4(vC.rgb,vC.a*a); if(frag.a<.004) discard; }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  add(x: number, z: number, r: number, c: C4, kind = 0, t = 0.16, extra = 0, y = 0.025): void { if (this.n >= this.max || c[3] <= 0.002) return; this.put(0, x, y, z, r); this.put(1, ...c); this.put(2, kind, t, extra, 0); this.n++; }
}
