// Sutradara: menerjemahkan posisi gulir menjadi waktu laga, kamera, suasana, dan lapisan data.
import type { Cam, Stage } from '../stage/stage';
import { M, REFEREE } from '../stage/replay';
import moments from '../data/moments.json';
import steps from '../data/steps.json';
import tactics from '../data/tactics.json';
import { clamp, damp, lerp, rng, seg, ss } from '../stage/math';
import { Labels } from './labels';
import { type Item, nameAt, type Option, rank, shape } from './form';
import { num, state } from './state';
import { InstancedBufferAttribute, type Mesh } from 'three';
import { bubbles } from '../stage/arena';
import { Thoughts } from './thoughts';

type V3 = [number, number, number]; type Key = [number, Cam];
const GREEN = [0.114, 0.949, 0.478] as const, ORANGE = [0.976, 0.451, 0.086] as const, GOLD = [0.961, 0.773, 0.259] as const, WHITE = [0.957, 0.973, 1] as const, NAVY = [0.043, 0.09, 0.188] as const, BLUE = [0.45, 0.68, 1] as const;
const c4 = (c: readonly [number, number, number], a: number): [number, number, number, number] => [c[0], c[1], c[2], a];
const mixV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mixCam = (a: Cam, b: Cam, t: number): Cam => ({ p: mixV(a.p, b.p, t), t: mixV(a.t, b.t, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll ?? 0, b.roll ?? 0, t), sx: lerp(a.sx ?? 0, b.sx ?? 0, t), sy: lerp(a.sy ?? 0, b.sy ?? 0, t), wide: lerp(a.wide ?? 0.6, b.wide ?? 0.6, t) });
/** Kamera di antara kunci-kunci; diam sejenak di tiap kunci supaya teks sempat dibaca. */
function track(keys: Key[], p: number): Cam { for (let i = 1; i < keys.length; i++) if (p <= keys[i]![0]) { const [a, A] = keys[i - 1]!, [b, B] = keys[i]!; return mixCam(A, B, ss(a, b, p)); } return keys[keys.length - 1]![1]; }
const ramp = (p: number, pts: [number, number][]): number => { for (let i = 1; i < pts.length; i++) if (p <= pts[i]![0]) { const [a, x] = pts[i - 1]!, [b, y] = pts[i]!; return lerp(x, y, (p - a) / Math.max(1e-6, b - a)); } return pts[pts.length - 1]![1]; };
const bez = (a: V3, b: V3, c: V3, d: V3, t: number): V3 => { const u = 1 - t; return [0, 1, 2].map((i) => u * u * u * a[i]! + 3 * u * u * t * b[i]! + 3 * u * t * t * c[i]! + t * t * t * d[i]!) as V3; };

type Row = [number, number, number, number];
const ATT = steps.serangan as unknown as Row[], CNT = steps.balik as unknown as Row[];
const MO = moments as unknown as Record<'before' | 'umpan' | 'terobosan' | 'balik', { t: number; i: number; x: number; y: number; f: number; pr: number; seen: number[]; vx: number[]; vy: number[]; items: Item[] }>;

export class Scenes {
  labels: Labels; thoughts: Thoughts; wall: Mesh | null = null; private form = { x: new Float32Array(22), y: new Float32Array(22), vx: new Float32Array(22), vy: new Float32Array(22), face: new Float32Array(22), stride: new Float32Array(22), ready: false }; private net: { a: number; b: number; n: number }[] = []; private node: { x: number; y: number; n: number }[] = []; private shots: { t: number; x: number; y: number; xg: number; side: number; goal: boolean }[] = [];
  readout = { kmh: 0, cm: 0, owner: -1 }; options: Option[] = []; flash = 0; layerAt = -1;
  constructor(public s: Stage, tags: HTMLElement) {
    this.labels = new Labels(tags); this.thoughts = new Thoughts(); s.onPlaced = () => this.labels.place(s);
    // Umpan antarpemain dan letak rata-ratanya, Bekasi selalu menghadap kanan.
    const cnt = new Map<string, number>(), sum = Array.from({ length: 22 }, () => [0, 0, 0]);
    for (const r of M.passes as unknown as number[][]) {
      const [t, a, , , x0, y0, x1, y1, ok, , to] = r as [number, number, number, number, number, number, number, number, number, number, number], f = t >= 7246 ? -1 : 1; const A = sum[a]!; A[0]! += x0 * f; A[1]! += y0 * f; A[2]!++;
      if (ok && to >= 0 && to < 22 && (to < 11) === (a < 11) && to !== a) { const B = sum[to]!; B[0]! += x1 * f; B[1]! += y1 * f; B[2]!++; const k = a < to ? `${a}-${to}` : `${to}-${a}`; cnt.set(k, (cnt.get(k) ?? 0) + 1); }
    }
    this.node = sum.map(([x, y, n]) => ({ x: n ? x! / n : 0, y: n ? y! / n : 0, n: n! })); this.net = [...cnt].map(([k, n]) => { const [a, b] = k.split('-').map(Number); return { a: a!, b: b!, n }; });
    for (const e of M.events as unknown as [number, string, number, number, number, number, number, number][]) if (e[1] === 'shot') { const f = e[0] >= 7246 ? -1 : 1; this.shots.push({ t: e[0], x: e[5] * f, y: e[6] * f, xg: e[7], side: e[2], goal: false }); }
    // Gol berasal dari tembakan terakhir tim itu sebelum bola masuk, bukan dari tembakan yang ditepis.
    for (const g of M.goals) { const h = this.shots.filter((q) => q.side === g.s && q.t <= g.t).pop(); if (h) h.goal = true; }
  }

  /** Dipanggil sekali per frame dengan babak yang sedang tampil. */
  run(ch: string, p: number, dt: number, time: number): void {
    this.labels.begin(); const s = this.s; s.bubble.mesh.visible = false; if (this.wall) this.wall.visible = false; s.pitch.mesh.visible = true; s.goals.group.visible = true; this.layerAt = -1; s.arena.u.uFlat.value = 0; s.players.uniforms.uInk!.value = this.ink;
    const f = (this as unknown as Record<string, (p: number, dt: number, time: number) => void>)[`do_${ch}`]; if (f) f.call(this, p, dt, time); state.tick = s.tick;
  }
  private ink = this.sInk();
  private sInk(): { x: number; y: number; z: number; w: number } { return { x: 0.45, y: 0.68, z: 1, w: 1 }; }
  private at(e: number): V3 { const a = this.s.actors[e]!; return [a.x, a.z, -a.y]; }
  private get mob(): boolean { return state.narrow; }

  // 1. Tribun: komentar pengunjung terbang menjadi pemain.
  do_awal(p: number, _dt: number, time: number): void {
    const s = this.s; s.sample(20); s.mood = ['night', 'night', 0]; const me = s.actors[9]!, to: V3 = [me.x, 1.05, -me.y], b = s.bubble.mesh, m = this.mob;
    const k = ss(0.2, 0.9, p), home: V3 = m ? [-15.6, 9.5, 41.5] : [-17.6, 7.7, 45.3], land = seg(0.885, 0.93, p);
    const c0: Cam = m ? { p: [-26.5, 8.6, 38.5], t: [14, 8.4, 45.5], fov: 44, sy: 0.4, wide: 0.42 } : { p: [-26, 7.5, 39.5], t: [20, 8, 46], fov: 56 };
    const c3 = this.back(m), pos = bez(home, [home[0] + 3, 17, 30], [to[0] - 9, 14, to[2] + 9], to, k), cp = bez(c0.p, [-27, 15, 33], [-24, 11, 12], c3.p, k), look = mixV(mixV(c0.t, pos, ss(0.02, 0.35, k)), c3.t, ss(0.62, 1, k));
    s.cam = { p: cp, t: look, fov: lerp(c0.fov, c3.fov, k), sx: lerp(c0.sx ?? 0, c3.sx ?? 0, ss(0.5, 1, k)), sy: lerp(c0.sy ?? 0, c3.sy ?? 0, k), wide: lerp(c0.wide ?? 0.6, c3.wide ?? 0.6, k), roll: Math.sin(k * Math.PI) * -0.1 };
    b.visible = land < 1; b.position.set(pos[0], pos[1] + Math.sin(time * 1.6) * 0.07 * (1 - k), pos[2]); b.rotation.set(Math.sin(k * Math.PI) * 0.12, lerp(-2.1, Math.atan2(cp[0] - pos[0], cp[2] - pos[2]), ss(0, 0.25, k)) + ss(0.3, 0.72, k) * Math.PI * 2 + Math.sin(time * 0.9) * 0.05 * (1 - k), 0.05 + Math.sin(k * Math.PI * 2) * 0.22); b.scale.setScalar(lerp(m ? 1.25 : 1.5, 0.5, k) * (1 - land)); s.bubble.u.uPop.value = land;
    me.on = land > 0.35; me.glow = land > 0 ? 1.4 : 0; if (land > 0) s.spots.add(me.x, -me.y, 0.6 + land * 3.4, c4(GREEN, (1 - land) * 0.9), 0, 0.12); s.hype = k > 0.5 ? 0.55 * ss(0.85, 0.95, p) : 0; s.showBall = true; s.sway = 1 - k * 0.6;
  }
  private back(m: boolean): Cam { const a = this.s.actors[9]!; return m ? { p: [a.x - 3.5, 1.7, -a.y + 0.55], t: [a.x + 6, 1.45, -a.y - 0.4], fov: 34, sy: 0.24, wide: 0.5 } : { p: [a.x - 3.3, 1.62, -a.y + 1.0], t: [a.x + 6, 1.5, -a.y - 0.9], fov: 34, sx: 0.36 }; }

  // 2. Kick-off, tiga janji.
  do_kenalan(p: number): void {
    const s = this.s, m = this.mob; s.sample(ramp(p, [[0, 20], [0.25, 43], [0.3, 58], [1, 372]])); s.mood = ['night', 'night', 0]; const B = s.ball.pos, a = s.actors[9]!; a.glow = 1.2 * (1 - ss(0, 0.1, p));
    s.sample(20); const c0 = this.back(m); s.sample(s.tick = ramp(p, [[0, 20], [0.25, 43], [0.3, 58], [1, 372]])); a.glow = 1.2 * (1 - ss(0, 0.1, p));
    const b: V3 = [B.x, 0.8, -B.y], fx = Math.cos(a.face), fz = -Math.sin(a.face);
    s.cam = track([[0, c0], [0.22, { ...c0, p: [c0.p[0] + 0.5, c0.p[1] + 0.15, c0.p[2] - 0.35] }],
      [0.36, { p: [b[0] * 0.5 - 19, 6.5, b[2] * 0.4 + 17], t: [b[0] * 0.6 + 2, 1, b[2] * 0.6], fov: 38, sx: m ? 0 : 0.3, sy: m ? 0.3 : 0 }], [0.5, { p: [b[0] * 0.5 - 15, 5.4, b[2] * 0.4 + 19], t: [b[0] * 0.6 + 2, 1, b[2] * 0.6], fov: 38, sx: m ? 0 : 0.3, sy: m ? 0.3 : 0 }],
      [0.6, { p: [a.x + fx * 4.4 - fz * 1.6, 1.35, -a.y + fz * 4.4 + fx * 1.6], t: [a.x, 1.2, -a.y], fov: 38, sx: m ? 0 : -0.36, sy: m ? 0.3 : 0.04 }], [0.74, { p: [a.x + fx * 3.8 - fz * 0.5, 1.5, -a.y + fz * 3.8 + fx * 0.5], t: [a.x, 1.25, -a.y], fov: 38, sx: m ? 0 : -0.36, sy: m ? 0.3 : 0.04 }],
      [0.86, { p: [-30, 21, 50], t: [0, 0, 0], fov: 44, sx: m ? 0 : 0.18, sy: m ? 0.26 : 0 }], [1, { p: [-22, 25, 54], t: [2, 0, 0], fov: 42, sx: m ? 0 : 0.18, sy: m ? 0.26 : 0 }]], p);
    if (p > 0.55 && p < 0.79) this.labels.put('aku', 't-aku', state.name, a.x, 2.05, -a.y);
  }

  // 3. Langkah fisika 120 Hz, data asli.
  do_mesin(p: number): void {
    const s = this.s, m = this.mob, tick = ramp(p, [[0, 3326], [0.5, 3399], [0.94, 3553], [1, 3555]]); s.sample(tick); s.mood = ['flood', 'flood', 0]; const B = s.ball.pos, wide = 1 + ss(0.5, 0.64, p) * 1.9;
    // Titik per langkah: posisi asli tiap 1/120 detik saat bola lepas dari kaki.
    let last = -1, prev: Row | null = null, kmh = 0; for (const r of ATT) { if (r[0] > tick) break; if (r[0] < 3327) continue; const age = tick - r[0], big = r[0] % 1 < 0.01; s.spots.add(r[1], -r[2], (big ? 0.05 : 0.026) * wide, c4(big ? WHITE : NAVY, 0.95), 1, 0.1, 0, Math.max(0.03, r[3] - 0.1)); if (r[3] > 0.25 && big) s.arcs.add(r[1], 0.02, -r[2], r[1], r[3], -r[2], c4(NAVY, 0.35), 1); if (prev && r[0] - prev[0] < 0.3 && age < 1) kmh = Math.hypot(r[1] - prev[1], r[2] - prev[2], r[3] - prev[3]) * 120 * 3.6; prev = r; last = r[0]; }
    if (tick - last > 1.2) { const q = { x: 0, y: 0, z: 0 }; s.replay?.ballAt(tick - 1, q); kmh = Math.hypot(B.x - q.x, B.y - q.y) * 30 * 3.6; }
    this.readout.kmh = kmh; this.readout.cm = Math.max(0, (B.z - 0.11) * 100); this.readout.owner = s.replay?.owner[Math.floor(tick)] ?? -1;
    const b: V3 = [B.x, B.z, -B.y];
    s.cam = m ? track([[0, { p: [b[0] - 0.8, 8.4, b[2] + 3.8], t: [b[0], 0.1, b[2]], fov: 38, sy: -0.02, wide: 0.5 }], [0.24, { p: [b[0] - 1.6, 7.4, b[2] + 3.4], t: [b[0], 0.1, b[2]], fov: 38, sy: -0.02, wide: 0.5 }], [0.48, { p: [b[0] - 1.8, 10.5, b[2] + 4.6], t: [b[0], 0.1, b[2]], fov: 40, sy: -0.02, wide: 0.5 }],
      [0.64, { p: [10, 60, 22], t: [12, 0, 12], fov: 33, sy: -0.06, wide: 0.55 }], [0.86, { p: [16, 58, 22], t: [17, 0, 12], fov: 33, sy: -0.06, wide: 0.55 }], [1, this.over(m)]], p) : track([[0, { p: [b[0] - 1.6, 5.4, b[2] + 4.6], t: [b[0], 0.1, b[2]], fov: 40, sx: 0.34, sy: 0.05 }], [0.24, { p: [b[0] - 2.4, 4.2, b[2] + 4.2], t: [b[0] + 0.5, 0.1, b[2]], fov: 40, sx: 0.34, sy: 0.05 }], [0.48, { p: [b[0] - 3.5, 6.8, b[2] + 6.2], t: [b[0], 0.2, b[2]], fov: 42, sx: 0.34, sy: 0.05 }],
      [0.64, { p: [2, 33, 36], t: [8, 0, 15], fov: 44, sx: 0.26 }], [0.86, { p: [9, 30, 38], t: [14, 0, 15], fov: 44, sx: 0.26 }], [1, this.over(m)]], p);
    s.ballBig = lerp(1.15, 1.5, ss(0.5, 0.64, p)); s.mood = ['flood', 'mind', ss(0.94, 1, p)];
    const o = this.readout.owner; if (o >= 0 && p < 0.5) { const a = s.actors[o]!; this.labels.put('bawa', 't-nama', this.label(o), a.x, 1.95, -a.y); }
  }
  private label(e: number): string { return nameAt(e, this.s.tick); }
  private over(m: boolean): Cam { return m ? { p: [40, 46, 46], t: [41, 0, 11.5], fov: 39, sy: -0.12, wide: 0.5 } : { p: [16, 20, 44], t: [36, 0, 12], fov: 42, sx: 0.3 }; }

  // 4. Isi kepala Mulyana, lalu gol.
  do_pikiran(p: number, dt: number): void {
    const s = this.s, m = this.mob; const tick = ramp(p, [[0, 3555], [0.13, 3564], [0.56, 3564], [0.61, 3555], [0.67, 3555], [0.735, 3564], [0.75, 3566], [0.79, 3601], [0.835, 3604], [0.868, 3622], [1, 3700]]); s.sample(tick);
    const inn = ss(0.03, 0.15, p) * (1 - ss(0.735, 0.79, p)); s.mood = p < 0.5 ? ['flood', 'mind', 1] : ['mind', 'night', ss(0.735, 0.79, p)]; const e = s.actors[10]!, A = s.actors[9]!, u = s.pitch.uniforms, mo = Math.abs(tick - 3555) < 4.5 ? MO.before : MO.umpan;
    const cone = ss(0.16, 0.22, p) * inn; u.uView.value = cone; u.uEye.value.set(e.x, -e.y); u.uLook.value = e.face; u.uReach.value = lerp(6, 74, ss(0.16, 0.27, p));
    // Yang tidak terlihat memudar, dan muncul bayangan di tempat yang dia kira.
    if (cone > 0.02) { s.showGhosts = true; for (let i = 0; i < 23; i++) { const g = s.ghosts[i]!, a = s.actors[i]!; Object.assign(g, a); const unseen = i < 22 && i !== 10 && !MO.umpan.seen[i]; g.on = unseen && a.on; if (unseen) { g.x = lerp(a.x, MO.umpan.vx[i]!, cone); g.y = lerp(a.y, MO.umpan.vy[i]!, cone); g.ghost = cone; s.players.dim[i] = cone * 0.92; if (p < 0.54) { s.spots.add(g.x, -g.y, 1.15, c4(BLUE, 0.85 * cone), 2, 0.13, 9); s.arcs.add(a.x, 0.05, -a.y, g.x, 0.05, -g.y, c4(BLUE, 0.6 * cone), 1.5, 0, 0, 1, 1.4); } } } }
    s.spots.add(e.x, -e.y, 0.95, c4(WHITE, inn), 0, 0.14); if (p < 0.76 && p > 0.02) this.labels.put('m', 't-nama', 'Mulyana', e.x, 2.05, -e.y);
    // Pilihan dengan nilainya.
    const opt = ss(0.35, 0.42, p) * (1 - ss(0.735, 0.76, p)); this.options = opt > 0.02 ? rank(mo.items, s.tick) : [];
    if (opt > 0.02) mo.items.slice(0, 7).forEach((o, i) => {
      const best = i === 0, v = clamp(o.ev / 0.22), col = best ? c4(GREEN, opt) : c4(WHITE, opt * (0.25 + 0.45 * v)), key = `o${o.t}${o.k ?? ''}${o.q ?? ''}`; if (o.t === 3 || (o.t === 2 && !best && i > 2)) return;
      const tx = o.t === 1 ? 52.5 : o.x, ty = o.t === 1 ? 0 : o.y, h = o.t === 0 ? (o.k === 2 || o.k === 3 ? 5.5 : 0.8) : 0; s.arcs.add(e.x, 0.15, -e.y, tx, o.t === 1 ? 1.1 : 0.15, -ty, col, best ? 4 : 1.2 + v * 2.4, h, 0, ss(0, 1, opt), o.t === 2 ? 1.2 : 0);
      if (i < 5) this.labels.put(key, best ? 't-nilai pilih' : 't-nilai', num(o.ev, 3), lerp(e.x, tx, o.t === 1 ? 0.55 : 0.94), h * 0.9 + 0.6, -lerp(e.y, ty, o.t === 1 ? 0.55 : 0.94)); });
    if (p > 0.13 && p < 0.8) { this.labels.put('aku', 't-aku', state.name, A.x, 2.15, -A.y); A.glow = 0.8 * inn; }
    const o0 = this.over(m), low: Cam = m ? { p: [e.x - 9, 6.5, -e.y + 6], t: [e.x + 5, 0.6, -e.y - 5], fov: 40, sy: 0.3, wide: 0.5 } : { p: [e.x - 10, 5.6, -e.y + 5.5], t: [e.x + 5, 0.8, -e.y - 5.5], fov: 40, sx: 0.3 };
    const top: Cam = m ? { p: [24, 52, 34], t: [30, 0, 4], fov: 40, sy: 0.3, wide: 0.55 } : { p: [16, 46, 40], t: [27, 0, 6], fov: 42, sx: 0.3 };
    const near: Cam = { p: [44.4, 0.95, 9.4], t: [39.3, 1.12, 5.7], fov: 42, wide: 0.45 }, hit: Cam = { p: [46.4, 1, 10], t: [41.4, 1.15, 4.4], fov: 46, wide: 0.45 }, line: Cam = { p: [54.6, 1.9, 8.6], t: [50.6, 1.2, -0.6], fov: 52, wide: 0.42 }, net: Cam = { p: [57.6, 3.4, 7.4], t: [46, 0.9, -1.4], fov: 52, wide: 0.4 };
    s.cam = track([[0, o0], [0.12, low], [0.17, low], [0.24, top], [0.34, top], [0.42, m ? o0 : { ...o0, p: [o0.p[0] + 2, o0.p[1] - 3, o0.p[2] - 3] }], [0.72, o0], [0.785, near], [0.826, hit], [0.866, line], [0.9, net], [1, { ...net, p: [58.6, 5.2, 10.8], t: [44, 0.8, 0] }]], p);
    if (p > 0.862) { s.hype = 1; this.flash = 1; } void dt; s.sway = 0.5;
  }

  // 5. Papan taktik.
  do_taktik(p: number, dt: number, time: number): void {
    const s = this.s, m = this.mob, F = this.form; s.sample(3400); s.tick = 7244; s.placed = true; s.mood = ['board', 'board', 0]; s.showBall = false; const S = shape();
    for (let i = 0; i < 22; i++) {
      const { x, y, home, label } = S[i]!;
      if (!F.ready) { F.x[i] = x * 0.4; F.y[i] = y * 0.4; F.face[i] = home ? 0 : Math.PI; }
      const ox = F.x[i]!, oy = F.y[i]!; F.x[i] = damp(ox, x, 2.6, dt); F.y[i] = damp(oy, y, 2.6, dt); const vx = (F.x[i]! - ox) / Math.max(dt, 1e-3), vy = (F.y[i]! - oy) / Math.max(dt, 1e-3), v = Math.hypot(vx, vy), a = s.actors[i]!; let want = home ? 0 : Math.PI; if (v > 0.9) want = Math.atan2(vy, vx); let df = want - F.face[i]!; while (df > Math.PI) df -= 6.2832; while (df < -Math.PI) df += 6.2832; F.face[i]! += df * Math.min(1, dt * 7); F.stride[i]! += (v * dt / 2.4) * 6.28;
      a.x = F.x[i]!; a.y = F.y[i]!; a.z = 0; a.face = F.face[i]!; a.speed = Math.min(8, v); a.stride = F.stride[i]!; a.anim = 0; a.age = 9; a.on = true; a.glow = 0;
      s.spots.add(a.x, -a.y, home ? 2.2 : 1.7, c4(home ? ORANGE : NAVY, home ? 1 : 0.13), 1); if (home) { s.spots.add(a.x, -a.y, 2.45, c4(NAVY, 1), 0, 0.1); this.labels.put(`s${i}`, 't-slot', label, a.x, 0, -a.y + 2.6, 0.5, -0.05); } else s.players.dim[i] = 0;
    }
    F.ready = true; s.players.big = 2.5; s.actors[REFEREE]!.on = false; const nodes = Array.from({ length: 10 }, (_, i) => i + 1);
    // Hubungkan tiap pemain dengan dua rekan terdekat: bentuk tim.
    const done = new Set<string>(); for (const i of nodes) { const a = s.actors[i]!; nodes.filter((j) => j !== i).map((j) => [j, Math.hypot(s.actors[j]!.x - a.x, s.actors[j]!.y - a.y)] as const).sort((q, r) => q[1] - r[1]).slice(0, 3).forEach(([j]) => { const k = i < j ? `${i}-${j}` : `${j}-${i}`; if (done.has(k)) return; done.add(k); const b = s.actors[j]!; s.arcs.add(a.x, 0.04, -a.y, b.x, 0.04, -b.y, c4(ORANGE, 0.85), 2); }); }
    const line = [1, 2, 3, 4].map((i) => s.actors[i]!.x).sort((a, b) => a - b)[1]!; s.arcs.add(line, 0.05, 34, line, 0.05, -34, c4(NAVY, 0.55), 1.4, 0, 0, 1, 0.9);
    const top: Cam = m ? { p: [-7, 96, 50], t: [-7, 0, 2], fov: 36, sy: 0.24, wide: 0.86 } : { p: [0, 90, 60], t: [0, 0, 3], fov: 38, sx: 0.46, sy: 0.13 }; s.cam = track([[0, { p: [-34, 9, 30], t: [0, 0, 0], fov: 40, sx: m ? 0 : 0.2 }], [0.16, top], [1, top]], p); s.sway = 0.4; void time;
  }

  // 6. Rebut, umpan, lari, cetak.
  do_laga(p: number): void {
    const s = this.s, m = this.mob, tick = ramp(p, [[0, 10425], [0.1, 10438], [0.2, 10453], [0.28, 10466], [0.45, 10543], [0.63, 10586], [0.68, 10592], [0.775, 10622], [0.86, 10642], [1, 10730]]); s.sample(tick); s.mood = ['night', 'night', 0]; const a = this.at(9), k = this.at(10), B = s.ball.pos, b: V3 = [B.x, 0.6, -B.y];
    for (const r of CNT) { if (r[0] > tick) break; if (r[0] < 10440 || tick - r[0] > 60) continue; if (r[0] % 0.5 < 0.01) s.spots.add(r[1], -r[2], 0.07, c4(WHITE, 0.8 * (1 - (tick - r[0]) / 60)), 1, 0.1, 0, Math.max(0.03, r[3])); }
    s.cam = track([[0, { p: [a[0] + 9, 3.4, a[2] + 8], t: [a[0], 0.9, a[2]], fov: 40, sx: m ? 0 : 0.18, sy: 0.1 }], [0.24, { p: [a[0] + 6.5, 1.5, a[2] + 5.4], t: [a[0] - 1, 0.9, a[2]], fov: 40, sx: m ? 0 : 0.2, sy: 0.12 }],
      [0.34, { p: [b[0] + 15, 5, b[2] + 3], t: [b[0] - 8, 0.5, b[2] - 3], fov: 44, sx: m ? 0 : 0.14, sy: 0.16 }], [0.44, { p: [k[0] + 13, 4.4, k[2] + 7], t: [k[0] - 4, 0.8, k[2]], fov: 44, sx: m ? 0 : 0.14, sy: 0.16 }], [0.62, { p: [k[0] - 6.5, 1.35, k[2] + 6.4], t: [k[0] - 0.6, 1, k[2]], fov: 42, sx: m ? 0 : 0.16, sy: 0.1 }],
      [0.69, { p: [-33.6, 1.7, -18.6], t: [-40.6, 1, -4], fov: 46, sx: m ? 0 : 0.2, sy: m ? 0.24 : 0.12, wide: 0.45 }], [0.79, { p: [-34.4, 1.35, -11.4], t: [-43, 1.05, -1.4], fov: 46, sx: m ? 0 : 0.2, sy: m ? 0.24 : 0.1, wide: 0.45 }], [0.845, { p: [-36.5, 1.4, -8.4], t: [-49, 1.1, 1], fov: 48, wide: 0.45 }], [0.88, { p: [-38.6, 2, -7.6], t: [-52, 1.1, 1.6], fov: 50, wide: 0.42 }], [1, { p: [-35, 4.6, -11], t: [-47, 0.8, 0.6], fov: 50, wide: 0.42 }]], p);
    this.labels.put('aku', 't-aku', state.name, a[0], 2.1, a[2]); if (p > 0.26 && p < 0.8) this.labels.put('m', 't-nama', 'Mulyana', k[0], 2.05, k[2]); if (p > 0.855) { s.hype = 1; this.flash = 1; this.labels.clear(); } s.sway = 0.4;
  }

  // 6b. Replay bebas.
  private rc: Cam | null = null; private heatFor = '';
  do_ulang(p: number, dt: number): void {
    const s = this.s, r = state.replay, m = this.mob; r.open = p > 0.06 && p < 0.98; if (r.playing && r.open) { r.tick += dt * 30 * r.speed; if (r.tick >= s.replay!.ticks - 1) { r.tick = s.replay!.ticks - 1; r.playing = false; } } s.sample(r.tick); s.mood = ['night', 'flood', 0.35];
    const B = s.ball.pos, f = s.actors[r.follow]!; let want: Cam;
    if (r.cam === 'taktik') want = m ? { p: [B.x * 0.45, 96, 14], t: [B.x * 0.45, 0, 0], fov: 38, wide: 0.7 } : { p: [0, 84, 34], t: [0, 0, 5], fov: 42 };
    else if (r.cam === 'ikut') { const fx = Math.cos(f.face), fz = -Math.sin(f.face); want = { p: [f.x - fx * 7.5, 3.3, -f.y - fz * 7.5], t: [f.x + fx * 5, 1, -f.y + fz * 5], fov: 46 }; }
    else if (r.cam === 'gawang') { const g = B.x >= 0 ? 1 : -1; want = { p: [g * 60.5, 7.4, -B.y * 0.15], t: [g * 30 + B.x * 0.3, 0, -B.y * 0.6], fov: 44 }; }
    else want = { p: [B.x * 0.62, 21, 56], t: [B.x * 0.86, 0, -B.y * 0.5 + 1], fov: m ? 26 : 30, wide: 0.35 };
    if (!this.rc || p < 0.03) this.rc = want; else { const q = 1 - Math.exp(-(r.cam === 'ikut' ? 3.2 : 4.2) * dt * Math.max(1, r.playing ? r.speed * 0.6 : 1)); this.rc = mixCam(this.rc, want, q); } s.cam = this.rc; s.sway = 0.3;
    const g = M.goals.find((x) => r.tick >= x.t && r.tick < x.t + 170); if (g) { s.hype = 1; if (r.playing) this.flash = 1; }
    if (r.picked >= 0) { const a = s.actors[r.picked]!; s.spots.add(a.x, -a.y, 1.05, c4(r.picked === 9 ? GREEN : WHITE, 0.95), 0, 0.15); this.labels.put('pilih', r.picked === 9 ? 't-aku' : 't-nama', this.label(r.picked), a.x, 2.1, -a.y); }
    if (r.picked !== 9 && r.cam !== 'taktik') { const a = s.actors[9]!; this.labels.put('aku', 't-aku', state.name, a.x, 2.1, -a.y); }
    if (r.layers.pikiran) this.thoughts.draw(s, r.tick, this.labels, (e) => this.label(e));
    if (r.layers.umpan) for (const q of M.passes as unknown as number[][]) { const t0 = q[0]!, t1 = q[9]!; if (t0 > r.tick) break; const age = r.tick - t0; if (age > 520) continue; const k = clamp(age / Math.max(1, t1 - t0)); s.arcs.add(q[4]!, 0.12, -q[5]!, q[6]!, 0.12, -q[7]!, c4(q[1]! < 11 ? ORANGE : GOLD, (1 - age / 520) * (q[8] ? 0.9 : 0.35)), q[8] ? 2.4 : 1.4, q[3] === 2 || q[3] === 3 ? 4 : 0.6, 0, k, q[8] ? 0 : 0.8); }
    if (r.layers.panas) { const e = r.picked >= 0 ? r.picked : 9, id = `${e}-${r.tick >= 7246 ? 2 : 1}`; if (this.heatFor !== id) { this.heatFor = id; this.heat(e, r.tick >= 7246 ? 2 : 1); } s.pitch.uniforms.uHeatOn.value = 1; }
  }
  /** Peta panas satu pemain di satu babak. */
  heat(e: number, half: 1 | 2): void {
    const s = this.s, r = s.replay!, W = 105, H = 68, g = new Float32Array(W * H), A = s.ghosts, from = half === 1 ? 43 : 7290, to = half === 1 ? 7245 : 15150; for (let t = from; t < to; t += 9) { r.sample(t, A); const a = A[e]!, cx = a.x + 52.5, cy = a.y + 34; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const x = Math.round(cx) + i, y = Math.round(cy) + j; if (x < 0 || y < 0 || x >= W || y >= H) continue; const d = (x - cx) ** 2 + (y - cy) ** 2; g[y * W + x]! += Math.exp(-d / 7); } }
    let mx = 0; for (const v of g) mx = Math.max(mx, v); const out = s.pitch.heatData; for (let i = 0; i < g.length; i++) out[i] = Math.pow(g[i]! / mx, 0.62) * 255; s.pitch.heat.needsUpdate = true;
  }

  // 8. Tembakan, jaringan umpan, seribu ulangan.
  /** Titik di atas tiap kelompok hasil, untuk angka 179, 199, dan 622. */
  heads: [number, number, number][] = []; private wallNarrow = false;
  do_statistik(p: number, _dt: number, _time: number): void {
    const s = this.s, m = this.mob; s.sample(15150); s.tick = 15158; s.showPlayers = s.showBall = false; s.mood = ['mind', 'hitung', ss(0.6, 0.68, p)];
    const A = ss(0, 0.06, p) * (1 - ss(0.3, 0.34, p)), N = ss(0.32, 0.4, p) * (1 - ss(0.6, 0.64, p)), Q = ss(0.61, 0.7, p);
    if (A > 0.01) this.shots.forEach((h, i) => { const k = ss(0.02 + i * 0.006, 0.07 + i * 0.006, p) * A, c = h.side ? GOLD : ORANGE, gx = h.side ? -52.5 : 52.5, r = 0.7 + Math.sqrt(h.xg) * 4.6; s.spots.add(h.x, -h.y, r * k, c4(c, 0.96), h.goal ? 1 : 4, 0.09, 0.22); if (h.goal) s.spots.add(h.x, -h.y, (r + 0.9) * k, c4(WHITE, 0.95), 0, 0.09); s.arcs.add(h.x, 0.05, -h.y, gx, h.goal ? 1.4 : 0.3, clamp(-h.y * 0.2, -3, 3), c4(c, h.goal ? 1 : 0.45), h.goal ? 3.4 : 1.3, h.goal ? 3.4 : 1.2, 0, k, h.goal ? 0 : 0.7); });
    if (N > 0.01) {
      // Tim yang dipilih selalu menyerang ke atas layar.
      const home = state.team === 0, f = home ? 1 : -1, c = home ? ORANGE : GOLD, mine = (e: number): boolean => e < 11 === home;
      this.net.forEach((e) => { if (!mine(e.a)) return; const a = this.node[e.a]!, b = this.node[e.b]!; s.arcs.add(a.x * f, 0.06, -a.y * f, b.x * f, 0.06, -b.y * f, c4(c, 0.3 + Math.min(0.7, e.n * 0.16)), 1 + e.n * 1.5, 1.2 + e.n * 0.4, 0, N); });
      this.node.forEach((a, i) => { if (!a.n || !mine(i)) return; const x = a.x * f, z = -a.y * f, r = (0.9 + Math.sqrt(a.n) * 0.27) * N; s.spots.add(x, z, r, c4(c, 1), 1, 0.1, 0, 0.09); if (i === 9) s.spots.add(x, z, r + 0.7, c4(GREEN, 1), 0, 0.16, 0, 0.1); });
      // Nama menyusul begitu kamera berhenti, masing-masing mencari sisi yang kosong.
      if (p > 0.385 && p < 0.605) {
        const tim = this.node.flatMap((a, i) => (a.n && mine(i) ? [{ i, n: i === 9 ? 1e3 : a.n, id: `n${i}`, x: a.x * f, y: 0.1, z: -a.y * f, r: 0.9 + Math.sqrt(a.n) * 0.27 + (i === 9 ? 0.7 : 0) }] : [])).sort((a, b) => b.n - a.n);
        for (const q of tim) this.labels.put(q.id, q.i === 9 ? 't-aku' : 't-nama', this.nameAt(q.i), q.x, q.y, q.z); this.labels.arrange(`${state.team}|${state.name}`, tim, '#statistik .fase.on :is(.baris, .isi, table, .tab), #siar');
      }
    }
    if (Q > 0.01) this.thousand(Q);
    const c1: Cam = m ? { p: [-90, 90, 0], t: [2, 0, 0], fov: 34, sy: 0.34, wide: 0.86 } : { p: [-110, 84, 0], t: [-5, 0, 0], fov: 38, sx: 0.36, sy: 0.03, wide: 0.8 }, c2: Cam = m ? { ...c1, p: [-92, 124, 0], fov: 27, sy: 0.03 } : { ...c1, p: [-100, 94, 0] };
    // Dinding seribu gelembung selalu muat: dibatasi lebar di ponsel, dibatasi tinggi di tablet dan layar pendek.
    const jarak = m ? 54 : 64, muat = (lebar: number, tinggi: number, w: number, h: number): number => (Math.atan(Math.max(lebar / (w * 2 * jarak * s.aspect), tinggi / (h * 2 * jarak))) * 360) / Math.PI;
    const c3: Cam = m ? { p: [33 - jarak, 21.5, 0], t: [33, 21.5, 0], fov: muat(40.5, 40.8, 0.875, 0.46), sy: 0.155, wide: 0 } : { p: [33 - jarak, 12, 0], t: [33, 11.4, 0], fov: muat(81, 20.4, 0.86, s.h < 700 ? 0.33 : 0.38), sy: s.h < 560 ? 0.05 : s.h < 700 ? 0.07 : 0.1, wide: 0 };
    s.cam = track([[0, { ...c1, p: [c1.p[0] - 6, c1.p[1] - 22, 0] }], [0.09, c1], [0.3, c1], [0.38, c2], [0.6, c2], [0.71, c3], [1, { ...c3, p: [c3.p[0] + 3, c3.p[1], 0] }]], p); s.sway = 0.6;
  }
  private nameAt(i: number): string { const id = (M.lineup as unknown as [number, number, number][]).find((l) => l[1] === i)?.[2] ?? 0; return i === 9 ? state.name : M.players[id]!.n; }
  /** 1.000 gelembung, satu untuk tiap ulangan, berbaris menurut hasilnya. */
  private thousand(Q: number): void {
    const s = this.s, m = this.mob, rows = m ? 40 : 20, cols = 1000 / rows;
    if (this.wall && this.wallNarrow !== m) { s.scene.remove(this.wall); this.wall.geometry.dispose(); this.wall = null; this.wallAt = -1; }
    if (!this.wall) {
      this.wallNarrow = m; const r = rng(21), seats: number[][] = []; for (let i = 0; i < 1000; i++) { const c = Math.floor(i / rows), row = i % rows, kind = i < 179 ? 0 : i < 378 ? 1 : 3; seats.push([33, 1.3 + row * 1.02, (c - (cols - 1) / 2) * 1.62, -Math.PI / 2, 0.92, kind, r(), Math.floor(r() * 24)]); }
      this.wall = bubbles(seats, { ...s.light, uTime: s.time, ...s.arena.u, uSeat: { value: 1 }, uShow: { value: 1 }, uFlat: { value: 1 }, uHype: { value: 0 }, uWave: { value: -10 } }); this.wall.renderOrder = 6; s.scene.add(this.wall); this.base = Float32Array.from((this.wall.geometry.getAttribute('aP') as InstancedBufferAttribute).array);
      this.heads = [0, 179, 378].map((n) => [33, 1.3 + rows * 1.02, (Math.ceil(n / rows) - cols / 2) * 1.62] as [number, number, number]);
    }
    this.wall.visible = true; const a = this.wall.geometry.getAttribute('aP') as InstancedBufferAttribute, d = a.array as Float32Array, b = this.base!; if (this.wallAt !== Q) { this.wallAt = Q; for (let i = 0; i < 1000; i++) { const k = ss(0, 1, clamp(Q * 2.2 - (i / 1000) * 1.2)), j = i * 4, h = Math.sin(i * 12.9898) * 43758.5453, r = h - Math.floor(h); d[j] = b[j]! - (1 - k) * r * 30; d[j + 1] = b[j + 1]! - (1 - k) * (26 + r * 14); d[j + 2] = b[j + 2]! + (r - 0.5) * 26 * (1 - k); } a.needsUpdate = true; }
  }
  private base: Float32Array | null = null; private wallAt = -1;

  // 9. Cetak biru lima lapis.
  do_teknologi(p: number, _dt: number, time: number): void { this.layers.draw(p, time); }
  layers = new Blueprint(this);

  // 12. Gempuran akhir, peluit panjang.
  do_kredit(p: number, _dt: number, time: number): void {
    const s = this.s, m = this.mob, tick = ramp(p, [[0, 15034], [0.36, 15096], [0.46, 15158], [1, 15158]]); s.sample(tick); s.mood = ['last', 'last', 0]; const B = s.ball.pos, end = ss(0.4, 0.58, p);
    const b = s.bubble.mesh; b.visible = end > 0.2; b.position.set(m ? -15.5 : -13, (m ? 10.6 : 11.2) + Math.sin(time * 1.6) * 0.07, m ? 34.6 : 39.6); b.rotation.set(0, -2.2 + Math.sin(time * 0.9) * 0.05, 0.05); b.scale.setScalar(1.3 * end); s.bubble.u.uPop.value = 0;
    s.cam = track([[0, m ? { p: [40, 3.4, 19.8], t: [46.8, 1, -1.5], fov: 46, sy: 0.2, wide: 0.3 } : { p: [40, 3.6, 20.5], t: [49.5, 1, -1], fov: 46, sx: 0.16 }], [0.34, m ? { p: [41, 2.6, 17], t: [46.6, 1.1, -2.5], fov: 46, sy: 0.2, wide: 0.3 } : { p: [40.8, 2.8, 18.2], t: [48.9, 1.1, -2.2], fov: 46, sx: 0.16 }], [0.58, { p: [-34, 12.5, 33], t: [12, 6.5, 27], fov: 50, wide: 0.42, sy: m ? 0.42 : 0.3 }], [1, { p: [-31, 11.5, 34], t: [14, 7, 28.5], fov: 50, wide: 0.42, sy: m ? 0.42 : 0.3 }]], p); void B;
    s.hype = p > 0.45 ? 0.7 : 0.25; s.arena.u.uWave.value = p > 0.45 ? ((time * 0.9) % 6.283) - 3.1416 : -10; if (p > 0.45) for (let i = 0; i < 11; i++) { const a = s.actors[i]!; a.anim = 9; a.age = 1 + time + i * 0.3; } if (p > 0.45) for (let i = 11; i < 22; i++) { const a = s.actors[i]!; a.anim = 12; a.age = 3; }
    if (p > 0.05 && p < 0.42) this.labels.put('kip', 't-nama', 'Nasution', s.actors[0]!.x, 2.1, -s.actors[0]!.y);
  }
}

/** Lapangan terbelah menjadi lima lembar, masing-masing dengan isinya. */
class Blueprint {
  constructor(private o: Scenes) {}
  draw(p: number, time: number): void {
    const { s, labels } = this.o, m = state.narrow; s.sample(lerp(3400, 3560, (time * 0.12) % 1)); s.tick = 15158; s.mood = ['blue', 'blue', 0]; s.showPlayers = false; s.showBall = false; s.goals.group.visible = false; s.pitch.mesh.visible = true;
    const open = ss(0.04, 0.16, p) * (1 - ss(0.8, 0.86, p)), at = clamp((p - 0.16) / 0.128, -1, 5), gap = 15 * open, n = 5, cur = p < 0.155 || p > 0.8 ? -1 : Math.min(4, Math.floor(at)); this.o.layerAt = cur; s.pitch.mesh.visible = open < 0.02; const X = 52.5, Z = 34; void n;
    const L = (x0: number, z0: number, x1: number, z1: number, y: number, c: [number, number, number, number], w = 1.4, h = 0, dash = 0): void => s.arcs.add(x0, y, z0, x1, y, z1, c, w, h, 0, 1, dash);
    if (open >= 0.02) for (let i = 0; i < 5; i++) {
      const y = i * gap, on = cur < 0 ? 0.75 : i === cur ? 1 : 0.24, c = c4(WHITE, on), w = i === cur ? 2.4 : 1.2;
      for (const [a, b, d, e] of [[-X, -Z, X, -Z], [X, -Z, X, Z], [X, Z, -X, Z], [-X, Z, -X, -Z]] as const) L(a, b, d, e, y, c, w); if (i !== 3) { L(0, -Z, 0, Z, y, c4(WHITE, on * 0.6), 1); for (const g of [1, -1]) { L(g * 36, -20.16, g * 36, 20.16, y, c4(WHITE, on * 0.6), 1); L(g * 36, -20.16, g * X, -20.16, y, c4(WHITE, on * 0.6), 1); L(g * 36, 20.16, g * X, 20.16, y, c4(WHITE, on * 0.6), 1); } s.spots.add(0, 0, 9.15, c4(WHITE, on * 0.6), 0, 0.02, 0, y); }
      if (i < 4 && gap > 1) for (const [a, b] of [[-X, -Z], [X, -Z], [X, Z], [-X, Z]] as const) s.arcs.add(a, y, b, a, y + gap, b, c4(WHITE, 0.22 * open), 1, 0, 0, 1, 0.5);
      if (i === 0) { for (const r of ATT) if (r[0] % 0.5 < 0.01 && r[0] > 3327) s.spots.add(r[1], -r[2], 0.42, c4(GREEN, on), 1, 0.1, 0, y + r[3]); const B = s.ball.pos; s.spots.add(B.x, -B.y, 1.3, c4(WHITE, on), 1, 0.1, 0, y + 0.2); }
      if (i === 1) for (let e = 0; e < 22; e++) { const a = s.actors[e]!; s.spots.add(a.x, -a.y, 0.9, c4(e < 11 ? ORANGE : WHITE, on), 1, 0.1, 0, y + 0.1); for (const d of [-1, 1]) L(a.x, -a.y, a.x + Math.cos(a.face + d * 0.9) * 8, -a.y - Math.sin(a.face + d * 0.9) * 8, y + 0.1, c4(e < 11 ? ORANGE : WHITE, on * 0.7), 1); }
      if (i === 2) { const sl = (tactics.slots as unknown as Record<string, [string, number, number, number][]>)['4-3-3']!, P = sl.map(([k, yy, d]) => [k === 'GK' ? -46 : -20 + d * 44, yy] as const); P.forEach((a, j) => { s.spots.add(a[0], -a[1], 1.7, c4(ORANGE, on), 1, 0.1, 0, y + 0.1); if (j) P.slice(j + 1).forEach((b) => { if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 21) L(a[0], -a[1], b[0], -b[1], y + 0.1, c4(ORANGE, on * 0.9), 1.6); }); }); }
      if (i === 3) for (let k = 0; k < 20; k++) { const x = -42 + (k % 5) * 21, z = -25.5 + Math.floor(k / 5) * 17, j = (k * 7 + Math.floor(time * 0.8)) % 20; s.spots.add(x, z, 2.6, c4(k === 0 ? ORANGE : WHITE, on), k === 0 ? 1 : 0, 0.16, 0, y + 0.1); if (k % 2 === 0) L(x, z, -42 + (j % 5) * 21, -25.5 + Math.floor(j / 5) * 17, y + 0.1, c4(GOLD, on * 0.8), 1.3, 3.5); }
      if (i === 4) { const E: V3 = [-6, y + 9, 46], q = [[-26, -17], [26, -17], [26, 13], [-26, 13]] as const; q.forEach(([a, b], j) => { s.arcs.add(E[0], E[1], E[2], a, y + 0.1, b, c4(GREEN, on), 1.6); const n2 = q[(j + 1) % 4]!; L(a, b, n2[0], n2[1], y + 0.1, c4(GREEN, on), 2.6); }); s.spots.add(E[0], E[2], 1.6, c4(GREEN, on), 1, 0.1, 0, E[1]); }
      if (i === cur) labels.put(`l${i}`, 't-nama', `${i + 1}`, X, y + 1, Z * (m ? -1 : 1), 0.5, 1.2);
    }
    const mid = 30 * open, f = cur < 0 ? mid : lerp(mid, cur * 15 * open, 0.35), c0: Cam = { p: [-62, 46, 92], t: [0, 0, 0], fov: 38, sx: m ? 0 : 0.26, sy: m ? 0.2 : 0, wide: 0.75 }, c1: Cam = { p: [-104, 30 + f + 30, 118], t: [0, f, 0], fov: 40, sx: m ? 0 : 0.34, sy: m ? 0.2 : -0.02, wide: m ? 0.78 : 0.6 };
    s.cam = track([[0, c0], [0.16, c1], [0.78, { ...c1, p: [-122, 30 + f + 24, 96] }], [0.9, { p: [0, 96, 40], t: [0, 0, 0], fov: 42, sx: m ? 0 : 0.2, sy: m ? 0.14 : 0, wide: 0.75 }], [1, { p: [0, 96, 40], t: [0, 0, 0], fov: 42, sx: m ? 0 : 0.2, sy: m ? 0.14 : 0, wide: 0.75 }]], p); s.sway = 0.5;
  }
}
