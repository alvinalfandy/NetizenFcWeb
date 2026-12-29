// Stadion: tribun, atap, lampu, papan iklan, gawang, dan penonton berupa gelembung komentar.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, LineSegments, Mesh, ShaderMaterial, Vector3, Vector4 } from 'three';
import type { Light } from './players';
import { canvasTexture, rgb, rng } from './util';

const HX = 60, HZ = 42, RAD = 13;
/** Titik di jalur melingkari lapangan pada jarak d ke luar. u = 0..1. */
function path(d: number, u: number): { x: number; z: number; nx: number; nz: number } {
  const sx = HX - RAD, sz = HZ - RAD, r = RAD + d, arc = (Math.PI / 2) * r, L = 4 * (sx + sz + arc);
  let s = (((u % 1) + 1) % 1) * L; const q = Math.floor(s / (L / 4)); s -= q * (L / 4);
  // Seperempat: dari tengah sisi panjang/pendek bergantian.
  const longFirst = q % 2 === 0, a = longFirst ? sx : sz, b = longFirst ? sz : sx; let x: number, z: number, nx: number, nz: number;
  if (s < a) { x = s; z = b + r; nx = 0; nz = 1; } else if (s < a + arc) { const t = (s - a) / r; nx = Math.sin(t); nz = Math.cos(t); x = a + nx * r; z = b + nz * r; } else { const t = s - a - arc; x = a + r; z = b - t; nx = 1; nz = 0; }
  // Putar per kuadran.
  for (let i = 0; i < q; i++) { [x, z] = [z, -x]; [nx, nz] = [nz, -nx]; }
  return { x, z, nx, nz };
}
/** Tinggi tribun pada jarak d. */
const tier1 = (d: number): number => 1.5 + d * 0.5, tier2 = (d: number): number => 14.6 + (d - 21) * 0.66;
export const seatHeight = tier1;

export const LINES = ['!join ST', '!join GK', '!join CM', '!klasemen', '!stat', '!karier', '!latihan shooting', '!topskor', '!profil', '!join LW', '!trofi', '!jadwal', '!posisi RW', '!klub', '!join CB', '!latihan passing', '!transfer', '!bantuan', '!join ST', '!kontrak', '!latihan speed', '!join RB', '!klasemen', '!topskor'];
/** Nama dari simulator chat bawaan game. */
export const PEOPLE = ['Budi', 'Citra', 'Dewa', 'Farhan', 'Gita', 'Jojo', 'Kiki', 'Mira', 'Nando', 'Putri', 'Reno', 'Sasa', 'Tegar', 'Umar', 'Wawan', 'Zidan', 'Bang Jago', 'Mas Bro', 'Raja Dribel', 'Tukang Gol', 'Kiper Galau', 'Anak Kos', 'Pakde Joko', 'Bli Wayan'];

export class Arena {
  group = new Group(); crowd: Mesh; near!: Mesh; net: LineSegments[] = []; lamps: Mesh;
  u = { uStand: { value: new Vector3() }, uShow: { value: 1 }, uSeat: { value: 1 }, uHype: { value: 0 }, uWave: { value: -10 }, uLamp: { value: 1 }, uFlat: { value: 0 }, uBulge: { value: new Vector4(0, 0, 0, 0) }, uPick: { value: new Vector4(0, 0, 0, 0) } };
  constructor(light: Light, time: { value: number }, density: number) {
    const base = { ...light, uTime: time, ...this.u };
    // --- Tribun, disapu mengikuti jalur ---
    const prof: [number, number, number][] = [[-0.6, 0, 0], [-0.6, 1.5, 0], [0, 1.5, 1], [20, tier1(20), 1], [20, 14, 0], [18.6, 14, 2], [18.6, 15, 2], [21, 15, 0], [21, tier2(21), 1], [39, tier2(39), 1], [39, 34, 0], [15, 31.5, 3], [15, 30.4, 4], [14.7, 30.4, 4], [14.7, 32.6, 0]];
    const N = 120, P: number[] = [], A: number[] = [], I: number[] = [];
    for (let k = 0; k < prof.length - 1; k++) {
      const [d0, h0] = prof[k]!, [d1, h1, tone] = prof[k + 1]!, b = P.length / 3;
      for (let i = 0; i <= N; i++) for (const [d, h] of [[d0, h0], [d1, h1]] as const) { const p = path(d, i / N); P.push(p.x, h, p.z); A.push(d, h, tone, i / N); }
      for (let i = 0; i < N; i++) { const a = b + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('info', new BufferAttribute(new Float32Array(A), 4)); g.setIndex(I);
    const stand = new Mesh(g, new ShaderMaterial({
      glslVersion: '300 es', side: DoubleSide, uniforms: base,
      vertexShader: `in vec4 info; out vec4 vI; out vec3 vW; void main(){ vI=info; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `precision highp float; in vec4 vI; in vec3 vW; out vec4 frag; uniform vec3 uStand,uSky; uniform float uShow,uLamp,uTime;
void main(){ int t=int(vI.z+.5); vec3 c=uStand; float fw=fwidth(vI.x);
  if(t==1){ float s=fract(vI.x/.92); float k=smoothstep(0.,.12+fw,s)*(1.-smoothstep(.62,.62+fw+.1,s)); c*=mix(.62,1.15,mix(k,.5,smoothstep(.25,.9,fw))); float ais=abs(fract(vI.w*44.)-.5); c=mix(c*1.7,c,smoothstep(.016,.03,ais)); c*=mix(1.35,.75,smoothstep(0.,30.,vI.y)); }
  else if(t==2) c=mix(vec3(.03,.16,.1),vec3(.114,.949,.478),.55+.45*step(.5,fract(vI.w*60.-uTime*.05)))*.9;
  else if(t==3){ float r=abs(fract(vI.w*88.)-.5); c=c*.75+vec3(.05,.08,.15)*smoothstep(.06,.02,r); } else if(t==4) c=mix(c,vec3(.92,.97,1.),.85*uLamp); else c*=.8;
  frag=vec4(mix(uSky,c,uShow),1.); }`,
    })); stand.frustumCulled = false; this.group.add(stand);

    // --- Penonton ---
    const r = rng(11), seats: number[][] = [];
    for (const [from, to, f] of [[21.6, 38.6, tier2], [0.8, 19.6, tier1]] as const) for (let d = to; d > from; d -= f === tier1 ? 1.32 : 1.42) {
      const L = 4 * (HX - RAD + HZ - RAD + (Math.PI / 2) * (RAD + d)), n = Math.floor((L / 1.5) * density);
      for (let i = 0; i < n; i++) {
        const u = (i + (r() - 0.5) * 0.35) / n, ais = Math.abs(((u * 44) % 1) - 0.5); if (ais < 0.035 || r() < 0.07) continue;
        const p = path(d, u), away = p.x > 44 && p.z < 8, k = r();
        const tint = away ? (k < 0.5 ? 3 : k < 0.72 ? 4 : 5) : k < 0.47 ? 0 : k < 0.78 ? 1 : k < 0.955 ? 5 : 2;
        seats.push([p.x, f(d) + 0.72 + r() * 0.12, p.z, Math.atan2(-p.nx, -p.nz) + (r() - 0.5) * 0.35, 0.86 + r() * 0.26, tint, r(), Math.floor(r() * 24) + (u - 0.5) * 0.9 * 0 ]);
      }
    }
    this.crowd = bubbles(seats, base); this.crowd.renderOrder = 1; this.group.add(this.crowd);

    // --- Papan LED keliling lapangan ---
    const led = canvasTexture(4096, 64, (c) => {
      const w = 4096 / 8; const ads: [string, string, string][] = [['KOPI SATSET', '#7c2d12', '#fff7ed'], ['Ketik !join sekarang', '#1df27a', '#06170d'], ['BAKSO METEOR', '#b91c1c', '#ffffff'], ['SINYAL KUAT 7G', '#1d4ed8', '#ffffff'], ['OJEK ANTARIKSA', '#0b1730', '#f5c542'], ['NETIZEN FC', '#f4f8ff', '#0b1730'], ['GASKEUN ENERGI', '#f5c542', '#141414'], ['SAMBAL GALAK', '#dc2626', '#fff3b0']];
      ads.forEach(([t, bg, fg], i) => { c.fillStyle = bg; c.fillRect(i * w, 0, w, 64); c.fillStyle = fg; c.font = 'italic 900 44px "Archivo", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, i * w + w / 2, 34, w - 24); });
    }, { repeat: true, aniso: 8 });
    const bp: number[] = [], buv: number[] = [], bi: number[] = []; let run = 0;
    const strip = (x0: number, z0: number, x1: number, z1: number): void => { const l = Math.hypot(x1 - x0, z1 - z0), b = bp.length / 3; bp.push(x0, 0.06, z0, x0, 1.02, z0, x1, 0.06, z1, x1, 1.02, z1); buv.push(run / 61, 0, run / 61, 1, (run + l) / 61, 0, (run + l) / 61, 1); run += l; bi.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); };
    const X = 57.6, Z = 38.4; strip(-54, -Z, 54, -Z); strip(X, -34, X, -7); strip(X, 7, X, 34); strip(54, Z, -54, Z); strip(-X, 34, -X, 7); strip(-X, -7, -X, -34);
    const bg = new BufferGeometry(); bg.setAttribute('position', new BufferAttribute(new Float32Array(bp), 3)); bg.setAttribute('uv', new BufferAttribute(new Float32Array(buv), 2)); bg.setIndex(bi);
    const boards = new Mesh(bg, new ShaderMaterial({ glslVersion: '300 es', side: DoubleSide, uniforms: { ...base, uT: { value: led } }, vertexShader: `out vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, fragmentShader: `precision highp float; in vec2 vU; out vec4 frag; uniform sampler2D uT; uniform float uTime,uShow; uniform vec3 uSky,uStand; void main(){ vec3 c=gl_FrontFacing?texture(uT,vec2(vU.x-uTime*.008,vU.y)).rgb:uStand*.7; frag=vec4(mix(uSky,c,uShow),1.); }` }));
    this.group.add(boards);

    // --- Lampu ---
    const lp: number[][] = []; for (let i = 0; i < 26; i++) { const p = path(13.6, (i + 0.5) / 26); lp.push([p.x, 31.6, p.z, 0]); }
    const lg = new InstancedBufferGeometry(); lg.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); lg.setIndex([0, 1, 2, 0, 2, 3]); lg.setAttribute('at', new InstancedBufferAttribute(new Float32Array(lp.flat()), 4)); lg.instanceCount = lp.length;
    this.lamps = new Mesh(lg, new ShaderMaterial({ glslVersion: '300 es', transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending, uniforms: base,
      vertexShader: `in vec4 at; out vec2 vP; out float vF; void main(){ vP=position.xy; vec4 v=viewMatrix*vec4(at.xyz,1.); vec3 inw=normalize(vec3(-at.x*.4,-14.,-at.z)); vF=pow(max(dot(normalize(cameraPosition-at.xyz),inw),0.),.8); v.xy+=position.xy*6.5; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; in vec2 vP; in float vF; out vec4 frag; uniform float uLamp,uShow; void main(){ float r=length(vP); float g=pow(max(1.-r,0.),3.)*.42; float bar=smoothstep(.36,.3,abs(vP.x))*smoothstep(.075,.05,abs(vP.y)); float dots=smoothstep(.42,.2,length(vec2(fract(vP.x*13.+.5)-.5,vP.y*6.))); float streak=pow(max(1.-abs(vP.x),0.),4.)*exp(-abs(vP.y)*34.)*.35; vec3 c=vec3(.75,.87,1.)*g+vec3(1.)*(bar*(.35+dots))+vec3(.6,.8,1.)*streak; frag=vec4(c*vF*uLamp*uShow,1.); }` }));
    this.lamps.frustumCulled = false; this.lamps.renderOrder = 8; this.group.add(this.lamps);
  }
}

/** Gawang dipisah dari stadion karena tetap tampil di papan taktik. */
export class Goals {
  group = new Group(); u: { uCol: { value: Vector3 }; uBulge: { value: Vector4 }; uNetA: { value: number } };
  constructor(light: Light, bulge: { value: Vector4 }) {
    this.u = { uCol: { value: new Vector3(1, 1, 1) }, uBulge: bulge, uNetA: { value: 0.5 } };
    const mat = new ShaderMaterial({ glslVersion: '300 es', uniforms: { ...light, ...this.u }, vertexShader: `out vec3 vN; void main(){ vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `precision highp float; in vec3 vN; out vec4 frag; uniform vec3 uCol,uKeyDir; void main(){ frag=vec4(uCol*(.72+.32*max(dot(normalize(vN),uKeyDir),0.)),1.); }` });
    const post = new CylinderGeometry(0.075, 0.075, 1, 12);
    for (const s of [1, -1]) {
      const bar = (x: number, y: number, z: number, l: number, along: 'y' | 'z', thin = 1): void => { const m = new Mesh(post, mat); m.position.set(x, y, z); m.scale.set(thin, l, thin); if (along === 'z') m.rotation.x = Math.PI / 2; this.group.add(m); };
      const X = 52.5 * s; for (const z of [3.7, -3.7]) bar(X, 1.24, z, 2.48, 'y'); bar(X, 2.48, 0, 7.55, 'z'); bar(X + 2.1 * s, 0.05, 0, 7.4, 'z', 0.5);
      // Jaring: garis halus yang terdorong ke luar saat bola masuk.
      const L: number[] = [], D = 2.1, H = 2.44, W = 3.66, step = 0.24;
      const pt = (z: number, k: number): [number, number, number] => { // k: 0 mistar .. 1 atap belakang .. 2 tanah
        if (k < 1) return [X + s * k * 0.9, H - k * 0.08, z]; const t = k - 1; return [X + s * (0.9 + (D - 0.9) * Math.pow(t, 0.75)), (H - 0.08) * (1 - t), z]; };
      const ks: number[] = []; for (let k = 0; k <= 1; k += 0.26) ks.push(Math.min(k, 0.999)); for (let k = 1; k <= 2.001; k += 0.1) ks.push(Math.min(2, k));
      for (let z = -W; z <= W + 0.01; z += step) for (let i = 0; i < ks.length - 1; i++) L.push(...pt(z, ks[i]!), ...pt(z, ks[i + 1]!));
      for (const k of ks) for (let z = -W; z < W - 0.01; z += step) L.push(...pt(z, k), ...pt(Math.min(W, z + step), k));
      for (const z of [W, -W]) { for (let y = 0.02; y < H; y += step) { const t = 1 - y / (H - 0.08), x1 = t <= 0 ? 0.9 : 0.9 + (D - 0.9) * Math.pow(Math.max(0, t), 0.75); L.push(X, y, z, X + s * x1, y, z); } for (let x = 0; x < D; x += step) { const t = x < 0.9 ? 0 : Math.pow((x - 0.9) / (D - 0.9), 1 / 0.75); L.push(X + s * x, 0.02, z, X + s * x, (H - 0.08) * (1 - t), z); } }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(L), 3));
      const net = new LineSegments(g, new ShaderMaterial({ glslVersion: '300 es', transparent: true, depthWrite: false, uniforms: { ...light, ...this.u }, vertexShader: `uniform vec4 uBulge; void main(){ vec3 p=position; float d=distance(p,uBulge.xyz); float k=exp(-d*d*.9)*uBulge.w; p.x+=sign(uBulge.x)*k; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `precision highp float; out vec4 frag; uniform vec3 uCol; uniform float uNetA; void main(){ frag=vec4(uCol,uNetA); }` }));
      net.renderOrder = 5; net.frustumCulled = false; this.group.add(net);
    }
  }
}

/** Gelembung komentar: satu kotak per kursi, bentuk dan ekornya dihitung di shader. */
let atlas: ReturnType<typeof canvasTexture> | null = null;
export const bubbleAtlas = (): ReturnType<typeof canvasTexture> => (atlas ??= canvasTexture(2048, 768, (c) => {
  c.fillStyle = '#000'; c.fillRect(0, 0, 2048, 768);
  LINES.forEach((t, i) => { const x = (i % 6) * 341.3, y = Math.floor(i / 6) * 192; c.fillStyle = '#7a7a7a'; c.font = '700 44px "Sofia Sans Semi Condensed", sans-serif'; c.textBaseline = 'alphabetic'; c.fillText(PEOPLE[i]!, x + 34, y + 72, 270); c.fillStyle = '#fff'; c.font = '800 72px "Sofia Sans Semi Condensed", sans-serif'; c.fillText(t, x + 34, y + 142, 276); });
}, { aniso: 8 }));
export const TINTS = ['#f97316', '#f4f8ff', '#1df27a', '#f5c542', '#26385f', '#8fb0e6'];
export function bubbles(seats: number[][], u: Record<string, { value: unknown }>): Mesh {
  const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aP', new InstancedBufferAttribute(new Float32Array(seats.flatMap((s) => s.slice(0, 4))), 4)); g.setAttribute('aQ', new InstancedBufferAttribute(new Float32Array(seats.flatMap((s) => s.slice(4, 8))), 4)); g.instanceCount = seats.length;
  const m = new Mesh(g, new ShaderMaterial({
    glslVersion: '300 es', transparent: true, depthWrite: false, side: DoubleSide, uniforms: { ...u, uAt: { value: bubbleAtlas() }, uTint: { value: TINTS.map((t) => new Vector3(...rgb(t))) } },
    vertexShader: /* glsl */ `in vec4 aP,aQ; uniform float uTime,uHype,uWave; out vec2 vP; flat out vec4 vQ; out float vLit; out float vFar;
void main(){ vQ=aQ; vP=position.xy*vec2(1.16,1.); float s=sin(aP.w),c=cos(aP.w); float ph=aQ.z*6.283; float hop=abs(sin(uTime*(4.6+aQ.z*2.)+ph))*uHype; float an=atan(aP.z,aP.x); float dw=abs(mod(an-uWave+3.14159,6.28318)-3.14159); float wave=exp(-dw*dw*26.)*step(-9.,uWave); 
  float tilt=(sin(uTime*1.1+ph)*.045+sin(uTime*7.+ph)*.16*uHype); vec2 q=position.xy*vec2(.78,.56)*aQ.x; q=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*q; vec3 w=aP.xyz+vec3(q.x*c,q.y+hop*.62+wave*.7,-q.x*s); vLit=1.+wave*.7+hop*.35+.1*sin(uTime*.7+ph*3.); vec4 v=viewMatrix*vec4(w,1.); vFar=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: /* glsl */ `precision highp float; in vec2 vP; flat in vec4 vQ; in float vLit,vFar; out vec4 frag; uniform sampler2D uAt; uniform vec3 uTint[6]; uniform vec3 uSky,uStand; uniform float uSeat,uShow,uFlat;
float sd(vec2 p){ vec2 q=p-vec2(0.,.16); vec2 d=abs(q)-vec2(1.02,.7)+.3; float b=length(max(d,0.))+min(max(d.x,d.y),0.)-.3; vec2 t=p-vec2(-.62,-.5); float e=max(max(-t.x*.97-.02,t.y-.1),dot(t-vec2(.42,0.),vec2(.72,-.7))); return min(b,e); }
void main(){ float d=sd(vP), f=fwidth(d)*.9; vec2 off=vec2(gl_FrontFacing?.075:-.075,-.085); float d2=min(sd(vP-off),sd(vP-off*.5)); float a=1.-smoothstep(-f*.5,f*.9,min(d,d2)); if(a<.01) discard; float edge=smoothstep(-f*.5,f*.9,d); int k=int(vQ.y+.5); vec3 c=uTint[k]; vec3 ink=k==1||k==2||k==3||k==5?vec3(.03,.08,.16):vec3(1.);
  float cell=floor(vQ.w+.5); vec2 o=vec2(mod(cell,6.),floor(cell/6.)); vec2 uv=vec2(gl_FrontFacing?vP.x:-vP.x,vP.y-.16)/vec2(2.04,1.4)+.5; vec2 g=clamp(uv,.01,.99); vec2 t=(o+vec2(g.x,1.-g.y))/vec2(6.,4.); float tx=texture(uAt,vec2(t.x,1.-t.y)).r; if(!gl_FrontFacing) tx=0.; 
  c=mix(c,mix(c,ink,.92),smoothstep(.12,.9,tx)); c*=(gl_FrontFacing?1.:.42)*(.88+.2*uv.y); c=mix(c,uTint[k]*.42,edge); float glow=mix(.4,1.,pow(fract(vQ.z*7.13),1.7)); if(k==2) glow=1.; glow=mix(glow,1.,uFlat); c=mix(uStand*1.75,c*(.9+.25*glow),glow)*uSeat*vLit;
  frag=vec4(mix(uSky,c,uShow),a); }`,
  }));
  m.frustumCulled = false; return m;
}
