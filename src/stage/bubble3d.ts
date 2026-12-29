// Gelembung komentar pengunjung: benda 3D sungguhan yang terbang dari tribun dan menjadi pemain.
import { BufferAttribute, ExtrudeGeometry, Mesh, Shape, ShaderMaterial, type CanvasTexture } from 'three';
import type { Light } from './players';
import { canvasTexture } from './util';

export class NetizenBubble {
  mesh: Mesh; private tex: CanvasTexture; private ctx!: CanvasRenderingContext2D; u = { uGlow: { value: 1 }, uPop: { value: 0 } };
  constructor(light: Light, time: { value: number }) {
    const s = new Shape(), w = 1, h = 0.52, r = 0.26;
    s.moveTo(-w + r, -h); s.lineTo(-0.72, -h); s.quadraticCurveTo(-0.76, -h - 0.26, -1.0, -h - 0.36); s.quadraticCurveTo(-0.5, -h - 0.34, -0.3, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    const g = new ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -0.08);
    const p = g.getAttribute('position'), uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + 1.05) / 2.1; uv[i * 2 + 1] = (p.getY(i) + 0.57) / 1.14; } g.setAttribute('uv', new BufferAttribute(uv, 2));
    this.tex = canvasTexture(1024, 556, (c) => { this.ctx = c; }, { aniso: 8 });
    this.mesh = new Mesh(g, new ShaderMaterial({
      glslVersion: '300 es', uniforms: { ...light, ...this.u, uT: { value: this.tex }, uTime: time },
      vertexShader: `out vec2 vU; out vec3 vN,vW,vL; void main(){ vU=uv; vL=normal; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `precision highp float; in vec2 vU; in vec3 vN,vW,vL; out vec4 frag; uniform sampler2D uT; uniform vec3 uKey,uKeyDir; uniform float uGlow,uPop; void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); float face=smoothstep(.8,.95,abs(vL.z)); vec2 uv=vL.z>0.?vU:vec2(1.-vU.x,vU.y); float a=texture(uT,uv).r*face; vec3 g=vec3(.114,.949,.478); vec3 c=mix(g*mix(.5,1.,face),vec3(.02,.09,.06),a); float d=dot(n,uKeyDir)*.5+.5; float fr=pow(1.-max(dot(n,v),0.),2.5); c=c*(.72+.42*d*uGlow)+vec3(.8,1.,.9)*fr*.45; c=mix(c,vec3(1.),uPop); frag=vec4(c,1.); }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.write('Alvin');
  }
  write(name: string): void {
    const c = this.ctx; c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 556); c.fillStyle = '#8c8c8c'; c.textBaseline = 'alphabetic'; let s = 128; const f = (k: number): string => `700 ${k}px "Sofia Sans Semi Condensed", sans-serif`; c.font = f(s); while (s > 60 && c.measureText(name).width > 860) { s -= 6; c.font = f(s); } c.fillText(name, 84, 206); c.fillStyle = '#fff'; c.font = '800 236px "Sofia Sans Semi Condensed", sans-serif'; c.fillText('!join ST', 76, 430, 880); this.tex.needsUpdate = true;
  }
}
