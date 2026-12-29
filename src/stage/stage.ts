// Panggung: satu kanvas WebGL yang menetap di belakang halaman. Director menentukan waktu, kamera, dan suasana; berkas ini menggambarnya.
import { ColorManagement, LinearSRGBColorSpace, PerspectiveCamera, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { Arena, Goals } from './arena';
import { Ball } from './ball';
import { Arcs, Spots } from './marks';
import { NetizenBubble } from './bubble3d';
import { Pitch } from './pitch';
import { Players } from './players';
import { type Actor, ENTITIES, loadReplay, newActor, type Replay } from './replay';
import { damp, lerp, noiseTexture, rgb } from './util';

export interface Cam { p: [number, number, number]; t: [number, number, number]; fov: number; roll?: number; /** Geser gambar, pecahan setengah layar. */ sx?: number; sy?: number; /** Seberapa jauh sudut melebar di layar sempit, 0..1. */ wide?: number }
interface MoodDef { sky: string; a: string; b: string; line: string; out: string; key: string; hemi: string; ground: string; rim: string; stand: string; dir: [number, number, number]; shadow: number; show: number; seat: number; lamp: number; tex: number; vig: number; fog: number; goal: string; net: number }
const night: MoodDef = { sky: '#070f1f', a: '#1a8f50', b: '#147a43', line: '#eafff2', out: '#10502f', key: '#f2dfc0', hemi: '#6f80a6', ground: '#2b4a3c', rim: '#8db8ff', stand: '#0d1831', dir: [0.35, 0.8, 0.5], shadow: 0.3, show: 1, seat: 0.8, lamp: 1, tex: 1, vig: 1, fog: 1, goal: '#f4f8ff', net: 0.42 };
export const MOODS: Record<string, MoodDef> = {
  night,
  flood: { ...night, sky: '#0a1a38', a: '#35c268', b: '#28a957', out: '#157a3d', key: '#f0e2c6', hemi: '#8c9dbd', ground: '#3b6b4e', shadow: 0.34, vig: 0.55, seat: 0.95 },
  mind: { ...night, sky: '#040a17', a: '#0e2140', b: '#0b1b36', line: '#4d83c9', out: '#071224', key: '#7f93b8', hemi: '#51679a', ground: '#0c1c33', rim: '#6fa8ff', stand: '#081022', shadow: 0.42, seat: 0.22, lamp: 0.25, vig: 0.5, goal: '#7fb0f0', net: 0.3 },
  hitung: { ...night, sky: '#050c1a', a: '#0a1a33', b: '#09172e', line: '#1d3a68', out: '#050c1a', key: '#7f93b8', hemi: '#51679a', ground: '#0c1c33', show: 0, seat: 0, lamp: 0, vig: 0.8, goal: '#1d3a68', net: 0.1 },
  board: { ...night, sky: '#f4f8ff', a: '#ffffff', b: '#eef3fb', line: '#0b1730', out: '#dfe7f4', key: '#8f8c86', hemi: '#a9b2c4', ground: '#8d97ab', rim: '#ffffff', dir: [0.3, 0.9, 0.35], shadow: 0.16, show: 0, seat: 0, lamp: 0, tex: 0, vig: 0, fog: 1, goal: '#0b1730', net: 0.3 },
  blue: { ...night, sky: '#0a2a8f', a: '#0f37ad', b: '#0d32a1', line: '#dfe9ff', out: '#0a2a8f', key: '#9fb2e6', hemi: '#8fa6e6', ground: '#2346b0', rim: '#ffffff', shadow: 0.2, show: 0, seat: 0, lamp: 0, tex: 0, vig: 0, goal: '#dfe9ff', net: 0.4 },
  last: { ...night, sky: '#050b18', a: '#15804a', b: '#106b3c', seat: 1, lamp: 1.15, key: '#f4e2c4' },
};
const VEC = ['sky', 'a', 'b', 'line', 'out', 'key', 'hemi', 'ground', 'rim', 'stand', 'goal'] as const, NUM = ['shadow', 'show', 'seat', 'lamp', 'tex', 'vig', 'fog', 'net'] as const;
const parsed = Object.fromEntries(Object.entries(MOODS).map(([k, m]) => [k, Object.fromEntries(VEC.map((v) => [v, rgb(m[v])]))])) as Record<string, Record<(typeof VEC)[number], [number, number, number]>>;

export class Stage {
  renderer: WebGLRenderer; scene = new Scene(); camera = new PerspectiveCamera(40, 1, 0.12, 420);
  light = { uKey: { value: new Vector3() }, uKeyDir: { value: new Vector3(0.35, 0.8, 0.5).normalize() }, uHemi: { value: new Vector3() }, uGround: { value: new Vector3() }, uRim: { value: new Vector3() }, uSky: { value: new Vector3() } };
  time = { value: 0 }; res = { value: new Vector2(1, 1) };
  pitch!: Pitch; players!: Players; arena!: Arena; goals!: Goals; ball!: Ball; arcs!: Arcs; spots!: Spots; bubble!: NetizenBubble; replay: Replay | null = null;
  actors: Actor[] = Array.from({ length: ENTITIES }, newActor); ghosts: Actor[] = Array.from({ length: ENTITIES }, newActor);
  // --- Keadaan yang ditulis Director tiap frame ---
  tick = 0; cam: Cam = { p: [0, 24, 62], t: [0, 0, 0], fov: 34 }; mood: [string, string, number] = ['night', 'night', 0];
  /** Isi posisi pemain sendiri alih-alih dari rekaman. */
  placed = false;
  /** Gerak dikurangi: tidak ada ayunan kamera dan tidak ada gerak sendiri. */
  calm = false; showGhosts = false; showPlayers = true; showBall = true; ballBig = 1; hype = 0; sway = 1;
  onFrame: ((dt: number, time: number) => void) | null = null;
  /** Dipanggil setelah matriks kamera siap: tempat memasang label HTML. */
  onPlaced: (() => void) | null = null;
  private running = false; private last = 0; private raf = 0; private ptr = new Vector2(); private look = new Vector2(); private hypeNow = 0; private slow = 0; private fast = 0;
  scale: number; maxScale: number; aspect = 1; w = 1; h = 1; frames = 0; private tmp = new Vector3();

  constructor(public canvas: HTMLCanvasElement, public tier: 'low' | 'mid' | 'high') {
    ColorManagement.enabled = false;
    this.renderer = new WebGLRenderer({ canvas, antialias: tier !== 'low', alpha: false, stencil: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = LinearSRGBColorSpace; this.renderer.info.autoReset = true; this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.maxScale = Math.min(devicePixelRatio || 1, tier === 'high' ? 1.75 : tier === 'mid' ? 1.25 : 1); this.scale = this.maxScale;
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.ptr.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); }, { passive: true });
    this.resize();
  }
  /** Susun isi stadion selangkah demi selangkah. `rest` memberi giliran ke halaman supaya gulir tidak tersendat selama memuat. */
  async build(rest: () => Promise<void>): Promise<void> {
    const { tier } = this, lamps = [new Vector3(0.62, 1, 0.5), new Vector3(-0.62, 1, -0.5), new Vector3(-0.55, 1, 0.62), new Vector3(0.55, 1, -0.62)].slice(0, tier === 'high' ? 4 : 2), noise = noiseTexture(256); await rest();
    this.pitch = new Pitch(this.light, this.time, noise); await rest();
    this.players = new Players(this.light, this.time, tier === 'low' ? 0.7 : 1, lamps); await rest();
    this.arena = new Arena(this.light, this.time, tier === 'low' ? 0.6 : 1); await rest();
    this.goals = new Goals(this.light, this.arena.u.uBulge); this.ball = new Ball(this.light); this.arcs = new Arcs(this.res, this.time); this.spots = new Spots(this.time); this.bubble = new NetizenBubble(this.light, this.time); this.bubble.mesh.visible = false;
    this.scene.add(this.pitch.mesh, this.arena.group, this.goals.group, this.spots.mesh, this.players.group, this.ball.group, this.arcs.mesh, this.bubble.mesh);
  }
  async load(url: string): Promise<void> { this.replay = await loadReplay(url); this.ball.prepare(this.replay); this.players.dress(0); }
  /** Kompilasi semua shader di muka, paralel di driver, supaya tidak ada babak yang tersendat saat pertama tampil. */
  async warm(): Promise<void> { this.applyMood(); await this.renderer.compileAsync(this.scene, this.camera); }

  resize(): void {
    this.w = this.canvas.clientWidth || innerWidth; this.h = this.canvas.clientHeight || innerHeight; this.aspect = this.w / this.h;
    this.renderer.setPixelRatio(this.scale); this.renderer.setSize(this.w, this.h, false); this.res.value.set(this.w * this.scale, this.h * this.scale);
  }
  private applyMood(): void {
    const [a, b, t] = this.mood, A = parsed[a]!, B = parsed[b]!, Am = MOODS[a]!, Bm = MOODS[b]!, u = this.pitch.uniforms, s = this.arena.u;
    const mix = (k: (typeof VEC)[number], out: Vector3): void => { const x = A[k], y = B[k]; out.set(lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)); };
    const n = (k: (typeof NUM)[number]): number => lerp(Am[k], Bm[k], t);
    mix('sky', this.light.uSky.value); mix('key', this.light.uKey.value); mix('hemi', this.light.uHemi.value); mix('ground', this.light.uGround.value); mix('rim', this.light.uRim.value);
    this.light.uKeyDir.value.set(lerp(Am.dir[0], Bm.dir[0], t), lerp(Am.dir[1], Bm.dir[1], t), lerp(Am.dir[2], Bm.dir[2], t)).normalize();
    mix('a', u.uA.value); mix('b', u.uB.value); mix('line', u.uLine.value); mix('out', u.uOut.value); mix('stand', s.uStand.value); mix('goal', this.goals.u.uCol.value); this.goals.u.uNetA.value = n('net');
    u.uTex.value = n('tex'); u.uVig.value = n('vig'); u.uFog.value = n('fog'); s.uShow.value = n('show'); s.uSeat.value = n('seat'); s.uLamp.value = n('lamp'); this.arena.group.visible = s.uShow.value > 0.01;
    for (const m of this.players.shadows) (m.material as unknown as { uniforms: { uAlpha: { value: number } } }).uniforms.uAlpha.value = n('shadow') * (this.players.shadows.length > 2 ? 0.8 : 1);
    this.renderer.setClearColor((Math.round(this.light.uSky.value.x * 255) << 16) | (Math.round(this.light.uSky.value.y * 255) << 8) | Math.round(this.light.uSky.value.z * 255), 1);
  }
  private applyCamera(time: number, dt: number): void {
    const c = this.cam, cam = this.camera, k = Math.max(1, Math.min(3.6, 1.6 / this.aspect));
    this.look.x = damp(this.look.x, this.ptr.x, 3, dt); this.look.y = damp(this.look.y, this.ptr.y, 3, dt);
    const d = Math.hypot(c.p[0] - c.t[0], c.p[1] - c.t[1], c.p[2] - c.t[2]), s = this.calm ? 0 : this.sway * Math.min(1, d / 30);
    cam.position.set(c.p[0] + (Math.sin(time * 0.31) * 0.25 + this.look.x * 2.2) * s, c.p[1] + (Math.sin(time * 0.23 + 1) * 0.16 - this.look.y * 1.1) * s, c.p[2] + Math.cos(time * 0.27) * 0.2 * s);
    cam.up.set(Math.sin(c.roll ?? 0), Math.cos(c.roll ?? 0), 0); cam.lookAt(c.t[0], c.t[1], c.t[2]);
    cam.fov = Math.min(100, (Math.atan(Math.tan((c.fov * Math.PI) / 360) * Math.pow(k, c.wide ?? 0.6)) * 360) / Math.PI); cam.aspect = this.aspect; cam.near = d < 6 ? 0.05 : 0.3; cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -(c.sx ?? 0); cam.projectionMatrix.elements[9] = -(c.sy ?? 0); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  }
  /** Titik dunia ke piksel layar. z < 0 berarti di belakang kamera. */
  project(x: number, y: number, z: number, out: { x: number; y: number; z: number }): void {
    const v = this.tmp.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse), back = v.z > -0.05; v.applyMatrix4(this.camera.projectionMatrix); out.x = (v.x * 0.5 + 0.5) * this.w; out.y = (0.5 - v.y * 0.5) * this.h; out.z = back ? -1 : 1;
  }
  draw(dt: number): void {
    const t = this.time.value; this.arcs.begin(); this.spots.begin(); this.showGhosts = false; this.placed = false; this.showPlayers = this.showBall = true; this.ballBig = 1; this.hype = 0; this.arena.u.uWave.value = -10; this.pitch.uniforms.uView.value = 0; this.pitch.uniforms.uHeatOn.value = 0; this.players.dim.fill(0); this.players.big = 1; this.sway = 1;
    this.onFrame?.(dt, t);
    this.applyMood(); this.applyCamera(t, dt);
    this.hypeNow = damp(this.hypeNow, this.hype, 4, dt); this.arena.u.uHype.value = this.hypeNow;
    if (this.replay) this.players.dress(this.tick);
    this.players.group.visible = this.showPlayers; if (this.showPlayers) this.players.write(this.actors, t, this.showGhosts ? this.ghosts : undefined);
    this.ball.group.visible = this.showBall; if (this.showBall) this.ball.place(this.tick, this.camera.position, this.ballBig);
    // Jaring terdorong oleh bola yang sudah lewat garis.
    const b = this.ball.pos, inNet = Math.abs(b.x) > 52.6 && Math.abs(b.y) < 3.7 && b.z < 2.5, g = this.arena.u.uBulge.value; g.w = damp(g.w, inNet && this.showBall ? Math.min(0.55, (Math.abs(b.x) - 52.5) * 0.32) : 0, 14, dt); if (inNet) { g.x = b.x; g.y = Math.max(0.2, b.z); g.z = -b.y; }
    this.arcs.end(); this.spots.end(); this.onPlaced?.();
    this.renderer.render(this.scene, this.camera); this.frames++;
  }
  /** Isi pemain dan bola dari rekaman. Dipanggil Director. */
  sample(tick: number): void { this.tick = tick; if (!this.replay) return; this.replay.sample(tick, this.actors); this.replay.ballAt(tick, this.ball.pos); }
  start(): void { if (this.running) return; this.running = true; this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); }
  stop(): void { this.running = false; cancelAnimationFrame(this.raf); }
  get live(): boolean { return this.running; }
  private loop = (now: number): void => {
    if (!this.running) return; this.raf = requestAnimationFrame(this.loop);
    this.step(now);
  };
  /** Satu frame. Halaman utama memanggil ini dari satu putaran waktu bersama. */
  step(now: number): void { const raw = this.last ? now - this.last : 16; this.last = now; const dt = Math.min(0.1, raw / 1000); if (!this.calm) this.time.value += dt; this.draw(dt); this.tune(raw); }
  /** Potret sekali jadi di luar layar: gambar satu frame dengan ukuran lain, salin, lalu kembalikan. */
  shoot(w: number, h: number, set: (s: Stage) => void, to: CanvasRenderingContext2D, hype = 1): void {
    const f = this.onFrame, p = this.onPlaced, keep = [this.w, this.h, this.scale] as const; this.onFrame = () => set(this); this.onPlaced = null; this.w = w; this.h = h; this.aspect = w / h; this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.res.value.set(w, h); this.hypeNow = hype;
    try { this.draw(0); to.drawImage(this.canvas, 0, 0, w, h); } finally { this.onFrame = f; this.onPlaced = p; [this.w, this.h, this.scale] = keep; this.resize(); this.draw(0); }
  }
  /** Setelah jeda, supaya jeda itu tidak dihitung sebagai frame lambat. */
  resume(): void { this.last = 0; }
  /** Turunkan resolusi bila lambat, naikkan lagi bila longgar. */
  private tune(ms: number): void {
    if (ms > 200) return; this.slow = ms > 25 ? this.slow + 1 : Math.max(0, this.slow - 0.5); this.fast = ms < 18.5 ? this.fast + 1 : 0;
    if (this.slow > 24 && this.scale > 0.62) { this.scale = Math.max(0.62, this.scale * 0.86); this.slow = 0; this.fast = -600; this.resize(); } else if (this.fast > 420 && this.scale < this.maxScale) { this.scale = Math.min(this.maxScale, this.scale * 1.1); this.fast = 0; this.resize(); }
  }
}
