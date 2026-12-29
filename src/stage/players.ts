// 22 pemain, wasit, dan bayangan pikiran dalam beberapa draw call saja.
import { AlwaysStencilFunc, type BufferGeometry, CustomBlending, DataTexture, DoubleSide, FloatType, Group, InstancedBufferAttribute, InstancedBufferGeometry, KeepStencilOp, Mesh, MultiplyBlending, NearestFilter, NoColorSpace, NotEqualStencilFunc, ReplaceStencilOp, RGBAFormat, ShaderMaterial, UnsignedByteType, Vector3, Vector4, type Texture } from 'three';
import { BONES, pose } from './pose';
import { type Actor, ENTITIES, M, playerAt, REFEREE } from './replay';
import { buildFigure } from './figure';
import { canvasTexture, rgb } from './util';

export const ROWS = ENTITIES * 2;
const W = BONES * 3 + 1, CELL = 256, COLS = 8;
/** Palet kulit dan rambut mengikuti game. */
const SKIN = ['#f3d2b3', '#e3b48c', '#c98f63', '#a9713f', '#7e4e2b', '#5b3620'];
const HAIR = ['#17110d', '#3a2416', '#6b4423', '#c9a25a', '#b8b8b8'];

const VERT = /* glsl */ `
in vec3 bone; in float part; in float row;
uniform highp sampler2D uBones;
out vec3 vRest; out vec3 vN; out vec3 vW; out vec3 vRN; flat out int vPart; flat out int vRow; flat out vec4 vX;
void grab(int b, int r, out vec4 a, out vec4 c, out vec4 d){ a=texelFetch(uBones,ivec2(b*3,r),0); c=texelFetch(uBones,ivec2(b*3+1,r),0); d=texelFetch(uBones,ivec2(b*3+2,r),0); }
void main(){
  int r=int(row+.5); vec4 a,b,c,d,e,f; grab(int(bone.x+.5),r,a,b,c); grab(int(bone.y+.5),r,d,e,f);
  a=mix(a,d,bone.z); b=mix(b,e,bone.z); c=mix(c,f,bone.z);
  vX=texelFetch(uBones,ivec2(${W - 1},r),0); vPart=int(part+.5); vRow=r;
  vec3 p=position; vRest=p; vRN=normal;
  // Gaya rambut: 0 pendek, 1 biasa, 2 kribo, 3 tinggi, 4 tebal, 5 botak. Alis tidak ikut berubah.
  if(vPart==5 && !(p.z>.1 && p.y<1.715)){ float s=vX.z; vec3 k=vec3(0.,1.70,-.012); if(s<.5) p=k+(p-k)*vec3(.955,.86,.955); else if(s<1.5) p=k+(p-k)*vec3(.985,.98,.985); else if(s<2.5) p=k+(p-k)*vec3(1.26,1.42,1.28); else if(s<3.5) p=k+(p-k)*vec3(.99,1.36,1.); else if(s<4.5) p=k+(p-k)*vec3(1.07,1.14,1.1); else p=k+(p-k)*.45; }
  vec4 q=vec4(p,1.); vec3 w=vec3(dot(a,q),dot(b,q),dot(c,q)); vN=normalize(vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal)));
#ifdef SHADOW
  float h=max(w.y,0.); w.xz-=uShade.xz/max(uShade.y,.05)*h; vW=w; vW.y=h; w.y=.012;
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
#else
  vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
#endif
}`;
const FRAG = /* glsl */ `
precision highp float; precision highp int;
uniform sampler2D uPal, uName; uniform vec3 uKey,uKeyDir,uHemi,uGround,uRim,uSky; uniform float uTime,uDim; uniform vec4 uInk;
in vec3 vRest; in vec3 vN; in vec3 vW; in vec3 vRN; flat in int vPart; flat in int vRow; flat in vec4 vX;
out vec4 frag;
void main(){
#ifdef SHADOW
  float k=uAlpha*(1.-smoothstep(.2,3.2,vW.y)*.75); frag=vec4(vec3(1.-k*uTint),1.);
#else
  vec3 n=normalize(vN), v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n;
  vec3 c=texelFetch(uPal,ivec2(vPart,vRow),0).rgb;
  int sash=int(texelFetch(uPal,ivec2(10,vRow),0).r*255.+.5);
  vec3 ink=texelFetch(uPal,ivec2(11,vRow),0).rgb, gold=texelFetch(uPal,ivec2(12,vRow),0).rgb;
  if(vPart==0){
    if(sash==1){ float d=abs(dot(vRest.xy-vec2(0.,1.2),vec2(.873,-.489))); c=mix(gold,c,smoothstep(.044,.048,d)); }
    float back=step(vRN.z,-.25); vec2 uv=vec2(-vRest.x/.36+.5,(vRest.y-.995)/.42);
    if(back<.5){ uv=vec2(vRest.x/.2+.5,(vRest.y-1.0)/.2); if(uv.y>.6) uv.y=-1.; }
    if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ int cell=vRow%${ENTITIES}; vec2 o=vec2(float(cell%${COLS}),float(cell/${COLS})); vec2 t=(o+vec2(uv.x,1.-uv.y))/vec2(${COLS}.,3.); float a=texture(uName,vec2(t.x,1.-t.y)).r; c=mix(c,ink,a); }
  }
  float inkA=0.; if(vPart==0) inkA=step(.02,dot(abs(c-ink),vec3(1.)))<.5?.42:0.;
  float curl=sin(vRest.x*240.+sin(vRest.y*170.)*1.4)*sin(vRest.y*210.)*sin(vRest.z*230.+1.); curl*=clamp(1.-fwidth(vRest.y)*170.,0.,1.);
  if(vPart==5) c*=.82*mix(.74,1.12,smoothstep(1.66,1.85,vRest.y))*(1.+curl*.3);
  // Rambut samping dan tengkuk dilukis di kulit kepala, menipis ke tepi seperti cukuran.
  if(vPart==4 && vRest.y>1.56 && abs(vRest.x)<.1195){ float line=mix(1.572,1.738,smoothstep(-.03,.08,vRest.z)); float a=smoothstep(line-.012,line+.05,vRest.y)*(vX.z>4.5?.14:.94); c=mix(c,texelFetch(uPal,ivec2(5,vRow),0).rgb*.66*(1.+curl*.3),a); }
  float nl=dot(n,uKeyDir), hl=nl*.5+.5; float dif=smoothstep(.18,.95,hl);
  vec3 lit=mix(uGround,uHemi,n.y*.5+.5)+uKey*(dif+.17*max(dot(n,v),0.)*(1.-dif*.6));
  if(vPart==4||vPart==5){ float g=dot(lit,vec3(.34,.4,.26)); lit=mix(lit,g*vec3(1.1,.99,.9),.72)*1.08; }
  float fres=pow(1.-max(dot(n,v),0.),3.); vec3 h=normalize(v+uKeyDir); float gloss=vPart==6?.55:vPart==7?.8:vPart==4?.14:vPart==5?.0:.07; float sp=pow(max(dot(n,h),0.),vPart==7?70.:28.)*gloss;
  float ao=mix(.55,1.,smoothstep(.02,.5,vW.y))*mix(.72,1.,smoothstep(1.46,1.56,vRest.y+step(vRest.y,1.45)*9.)); 
  vec3 o=c*mix(lit*ao,vec3(1.),inkA)+uKey*sp+uRim*fres*(.35+.65*max(n.y,0.))*(vPart==5?0.:1.);
#ifdef GHOST
  float a=(.07+fres*.95)*vX.x; float scan=.65+.35*step(.5,fract(vW.y*9.-uTime*.6)); frag=vec4(uInk.rgb*scan,a);
#else
  o=mix(o,uSky,vX.x*.0); o=mix(o,uInk.rgb*(.18+fres*1.5),vX.w); o+=vec3(.114,.949,.478)*(fres*1.5*(vPart==5?smoothstep(1.74,1.84,vRest.y):1.)+.05)*vX.y; frag=vec4(o,1.);
#endif
#endif
}`;

export interface Light { uKey: { value: Vector3 }; uKeyDir: { value: Vector3 }; uHemi: { value: Vector3 }; uGround: { value: Vector3 }; uRim: { value: Vector3 }; uSky: { value: Vector3 } }

export class Players {
  group = new Group();
  /** 0-22 orang nyata, 23-45 bayangan pikiran. */
  bones = new Float32Array(W * ROWS * 4);
  private boneTex: DataTexture; private pal: Uint8Array; private palTex: DataTexture; private name: Texture; private ctx!: CanvasRenderingContext2D;
  private who = new Int32Array(ENTITIES).fill(-1);
  private scale = new Float32Array(ENTITIES).fill(1); private foot = new Int8Array(ENTITIES).fill(-1); private hair = new Float32Array(ENTITIES);
  dim = new Float32Array(ENTITIES);
  /** Perbesaran untuk papan taktik, seperti boneka sepak bola meja. */
  big = 1;
  visitor = 'Alvin';
  shadows: Mesh[] = []; private body!: Mesh; ghosts!: Mesh;
  uniforms: Record<string, { value: unknown }>;

  constructor(light: Light, time: { value: number }, detail: number, lamps: Vector3[]) {
    this.boneTex = new DataTexture(this.bones, W, ROWS, RGBAFormat, FloatType); this.boneTex.minFilter = this.boneTex.magFilter = NearestFilter;
    this.pal = new Uint8Array(16 * ROWS * 4); this.palTex = new DataTexture(this.pal, 16, ROWS, RGBAFormat, UnsignedByteType); this.palTex.minFilter = this.palTex.magFilter = NearestFilter; this.palTex.colorSpace = NoColorSpace;
    this.name = canvasTexture(CELL * COLS, CELL * 3, (c) => { this.ctx = c; c.fillStyle = '#000'; c.fillRect(0, 0, CELL * COLS, CELL * 3); }, { aniso: 8 });
    this.uniforms = { ...light, uTime: time, uDim: { value: 0 }, uInk: { value: new Vector4(0.45, 0.68, 1, 1) }, uBones: { value: this.boneTex }, uPal: { value: this.palTex }, uName: { value: this.name } };
    const base = buildFigure(detail);
    const inst = (from: number, n: number): BufferGeometry => { const g = new InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'normal', 'bone', 'part']) g.setAttribute(k, base.getAttribute(k)); g.setAttribute('row', new InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => from + i), 1)); g.instanceCount = n; return g; };
    const mat = (defs: Record<string, string>, extra: object = {}, u: Record<string, { value: unknown }> = {}): ShaderMaterial => new ShaderMaterial({ glslVersion: '300 es', defines: defs, vertexShader: (defs.SHADOW !== undefined ? 'uniform vec3 uShade;\n' : '') + VERT, fragmentShader: FRAG.replace('uniform sampler2D uPal', (defs.SHADOW !== undefined ? 'uniform float uAlpha; uniform vec3 uTint;\n' : '') + 'uniform sampler2D uPal'), uniforms: { ...this.uniforms, ...u }, ...extra });
    this.body = new Mesh(inst(0, ENTITIES), mat({}, { side: DoubleSide }));
    this.ghosts = new Mesh(inst(ENTITIES, ENTITIES), mat({ GHOST: '' }, { transparent: true, depthWrite: false })); this.ghosts.visible = false; this.ghosts.renderOrder = 6;
    const flat = this.body.geometry;
    lamps.forEach((l, i) => {
      const m = new Mesh(flat, mat({ SHADOW: '' }, { transparent: true, depthWrite: false, blending: MultiplyBlending, premultipliedAlpha: true, stencilWrite: true, stencilFunc: NotEqualStencilFunc, stencilRef: i + 1, stencilZPass: ReplaceStencilOp, stencilZFail: KeepStencilOp, stencilFail: KeepStencilOp }, { uShade: { value: l }, uAlpha: { value: 0.3 }, uTint: { value: new Vector3(1, 0.96, 0.9) } }));
      m.renderOrder = 2; this.shadows.push(m); this.group.add(m);
    });
    for (const m of [this.body, this.ghosts]) this.group.add(m);
    this.group.traverse((o) => { o.frustumCulled = false; });
    void AlwaysStencilFunc; void CustomBlending;
  }

  /** Pasang identitas orang di tiap slot sesuai pergantian pemain. */
  dress(tick: number, force = false): void {
    let changed = false;
    for (let e = 0; e < ENTITIES; e++) {
      const p = e === REFEREE ? -2 : playerAt(e, tick);
      if (p === this.who[e] && !force) continue;
      this.who[e] = p; changed = true;
      const side = e < 11 ? 0 : 1, gk = e === 0 || e === 11, t = M.teams[side]!, pl = p >= 0 ? M.players[p]! : null;
      const kit = pl ? kitOf(t, gk, side) : { shirt: '#c8f526', sleeve: '#c8f526', shorts: '#14181f', sock: '#14181f', trim: '#14181f', ink: '#14181f', gold: '#ffffff', sash: 0 };
      const look = pl ? (pl.look as number[]) : [2, 1, 0], s = SKIN[(look[0] ?? 2) % 6]!, h = HAIR[(look[2] ?? 0) % 5]!;
      const boots = ['#f4f8ff', '#ff4d4d', '#1d9bf0', '#f5c542', '#0b1016', '#ff7ac6'][(p + 12) % 6]!;
      const cols = [kit.shirt, kit.sleeve, kit.shorts, kit.sock, s, h, boots, '#0d0f14', kit.trim, '#eef3fb', null, kit.ink, kit.gold];
      for (const r of [e, e + ENTITIES]) cols.forEach((c, i) => { const o = (r * 16 + i) * 4; if (c) { const [a, b, d] = rgb(c); this.pal[o] = a * 255; this.pal[o + 1] = b * 255; this.pal[o + 2] = d * 255; } else this.pal[o] = kit.sash; this.pal[o + 3] = 255; });
      this.scale[e] = pl ? 0.92 + ((pl.h as number) / 100) * 0.09 : 1.03; this.foot[e] = pl && pl.foot === 'L' ? 1 : -1; this.hair[e] = [1, 0, 2, 5, 3, 4, 1, 1][(look[1] ?? 1) % 8]!;
      this.label(e, pl ? (pl.v && pl.no === 99 ? this.visitor : String(pl.s)) : '', pl ? String(pl.no) : '');
    }
    if (changed) { this.palTex.needsUpdate = true; this.name.needsUpdate = true; }
  }
  private label(e: number, name: string, no: string): void {
    const c = this.ctx, x = (e % COLS) * CELL, y = Math.floor(e / COLS) * CELL; c.save(); c.beginPath(); c.rect(x, y, CELL, CELL); c.clip(); c.fillStyle = '#000'; c.fillRect(x, y, CELL, CELL); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const n = name.toUpperCase(); let s = 46; const f = (k: number): string => `800 ${k}px "Archivo", sans-serif`; c.font = f(s); while (s > 18 && c.measureText(n).width > CELL * 0.86) { s -= 2; c.font = f(s); } c.fillText(n, x + CELL / 2, y + 58);
    c.font = `900 178px "Archivo", sans-serif`; c.save(); c.translate(x + CELL / 2, y + 214); c.scale(Math.min(1, (CELL * 0.8) / c.measureText(no).width), 1); c.fillText(no, 0, 0); c.restore(); c.restore();
  }
  rename(name: string, tick: number): void { this.visitor = name; this.dress(tick, true); }

  write(actors: Actor[], time: number, ghosts?: Actor[]): void {
    const put = (a: Actor, e: number, row: number): void => {
      const o = row * W * 4, x = o + (W - 1) * 4;
      if (!a.on) { this.bones.fill(0, o, o + (W - 1) * 4); return; }
      pose(a, e, time, this.scale[e]! * this.big, this.bones, o, this.foot[e]!);
      this.bones[x] = a.ghost; this.bones[x + 1] = a.glow; this.bones[x + 2] = this.hair[e]!; this.bones[x + 3] = row < ENTITIES ? this.dim[e]! : 0;
    };
    for (let e = 0; e < ENTITIES; e++) put(actors[e]!, e, e);
    this.ghosts.visible = !!ghosts;
    if (ghosts) for (let e = 0; e < ENTITIES; e++) put(ghosts[e]!, e, e + ENTITIES);
    this.boneTex.needsUpdate = true;
  }
}

interface Kit { shirt: string; shirt2: string; pattern: string; shorts: string; socks: string; number: string }
function kitOf(t: (typeof M.teams)[number], gk: boolean, _side: number): { shirt: string; sleeve: string; shorts: string; sock: string; trim: string; ink: string; gold: string; sash: number } {
  const k = (gk ? t.gk : t.kit) as Kit;
  return { shirt: k.shirt, sleeve: k.pattern === 'sleeves' ? k.shirt2 : k.shirt, shorts: k.shorts, sock: k.socks, trim: k.pattern === 'solid' ? k.shirt2 : k.pattern === 'sleeves' ? k.shirt : k.shirt2, ink: k.number, gold: k.shirt2, sash: k.pattern === 'sash' ? 1 : 0 };
}
