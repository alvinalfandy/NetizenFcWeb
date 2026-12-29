// Tanpa WebGL: papan taktik dan replay digambar dengan Canvas 2D dari data yang sama.
import { type Actor, ENTITIES, loadReplay, M, newActor, REFEREE, type Replay } from '../stage/replay';
import { damp } from '../stage/math';
import { nameAt, shape } from './form';
import { state } from './state';
export class Flat2D {
  actors: Actor[] = Array.from({ length: ENTITIES }, newActor); replay: Replay | null = null; canvas = document.createElement('canvas'); tick = 0; private c: CanvasRenderingContext2D; private w = 0; private h = 0; private ball = { x: 0, y: 0, z: 0 }; private k = 1; private cx = 0; private cy = 0; private turn = false; private at: { x: number; y: number }[] = [];
  constructor(host: HTMLElement) { this.canvas.className = 'datar2d'; host.append(this.canvas); this.c = this.canvas.getContext('2d')!; this.resize(); }
  async load(url: string): Promise<void> { this.replay = await loadReplay(url); }
  resize(): void { const d = Math.min(2, devicePixelRatio || 1); this.w = this.canvas.clientWidth || innerWidth; this.h = this.canvas.clientHeight || innerHeight; this.canvas.width = this.w * d; this.canvas.height = this.h * d; this.c.setTransform(d, 0, 0, d, 0, 0); }
  private map(x: number, y: number): [number, number] { return this.turn ? [this.cx + y * -this.k, this.cy - x * this.k] : [this.cx + x * this.k, this.cy - y * this.k]; }
  project(x: number, _y: number, z: number, out: { x: number; y: number; z: number }): void { const [a, b] = this.map(x, -z); out.x = a; out.y = b; out.z = 1; }
  private pitch(a: string, b: string, line: string): void {
    const c = this.c, k = this.k; c.fillStyle = a; c.fillRect(0, 0, this.w, this.h); c.fillStyle = b; for (let i = 0; i < 20; i += 2) { const [x0, y0] = this.map(-52.5 + i * 5.25, 34), [x1, y1] = this.map(-52.5 + (i + 1) * 5.25, -34); c.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); }
    c.strokeStyle = line; c.lineWidth = 1.6; const box = (x0: number, y0: number, x1: number, y1: number): void => { const [p, q] = this.map(x0, y0), [r, s] = this.map(x1, y1); c.strokeRect(Math.min(p, r), Math.min(q, s), Math.abs(r - p), Math.abs(s - q)); }; box(-52.5, 34, 52.5, -34); box(-52.5, 34, 0, -34); for (const g of [1, -1]) { box(g * 52.5, 20.16, g * 36, -20.16); box(g * 52.5, 9.16, g * 47, -9.16); box(g * 52.5, 3.66, g * 54.6, -3.66); } const [ox, oy] = this.map(0, 0); c.beginPath(); c.arc(ox, oy, 9.15 * k, 0, 7); c.stroke();
  }
  private disc(x: number, y: number, r: number, fill: string, edge: string, text: string, ink: string): void { const c = this.c, [a, b] = this.map(x, y); c.beginPath(); c.arc(a, b, r, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = 2; c.strokeStyle = edge; c.stroke(); if (text) { c.fillStyle = ink; c.font = `800 ${r * 0.95}px Archivo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, a, b + 1); } }
  /** Kecepatan (km/jam), tinggi (cm), dan pembawa bola pada satu saat. */
  read(tick: number): { kmh: number; cm: number; owner: number } { const rp = this.replay; if (!rp) return { kmh: 0, cm: 0, owner: -1 }; const a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 }; rp.ballAt(tick - 1, a); rp.ballAt(tick + 1, b); return { kmh: Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) * 15 * 3.6, cm: Math.max(0, (b.z - 0.11) * 100), owner: rp.owner[Math.floor(tick)] ?? -1 }; }
  draw(ch: string, dt: number): void {
    const m = state.narrow, r = Math.max(8, Math.min(17, this.w / 85)); if (ch === 'taktik') {
      this.turn = false; this.k = m ? (this.w - 24) / 105 : Math.min(this.w * 0.56 / 105, this.h * 0.62 / 68); this.cx = m ? this.w / 2 : this.w * 0.69; this.cy = m ? this.h * 0.38 : this.h * 0.42; this.c.clearRect(0, 0, this.w, this.h); this.pitch('#f4f8ff', '#e9f0fb', '#0b1730');
      shape().forEach((s, i) => { const q = (this.at[i] ??= { x: s.x, y: s.y }); q.x = damp(q.x, s.x, 5, dt); q.y = damp(q.y, s.y, 5, dt); this.disc(q.x, q.y, s.home ? r : r * 0.6, s.home ? '#f97316' : '#c9d7ef', '#0b1730', s.home ? s.label : '', '#0b1730'); }); return;
    }
    const R = state.replay, rp = this.replay; if (!rp) return; if (R.playing && R.open) { R.tick = Math.min(rp.ticks - 1, R.tick + dt * 30 * R.speed); if (R.tick >= rp.ticks - 1) R.playing = false; } this.tick = R.tick; rp.sample(R.tick, this.actors); rp.ballAt(R.tick, this.ball);
    this.turn = m; this.k = m ? Math.min((this.w - 28) / 68, (this.h - 330) / 108) : Math.min((this.w - 80) / 108, (this.h - 250) / 68); this.cx = this.w / 2; this.cy = m ? 66 + 54 * this.k : 74 + 34 * this.k; this.pitch('#15804a', '#17884f', 'rgb(234 255 242 / .8)');
    if (R.layers.umpan) for (const q of M.passes as unknown as number[][]) { const age = R.tick - q[0]!; if (age < 0) break; if (age > 520) continue; const [a, b] = this.map(q[4]!, q[5]!), [e, f] = this.map(q[6]!, q[7]!); this.c.globalAlpha = (1 - age / 520) * (q[8] ? 0.9 : 0.35); this.c.strokeStyle = q[1]! < 11 ? '#f97316' : '#f5c542'; this.c.lineWidth = 2.4; this.c.beginPath(); this.c.moveTo(a, b); this.c.lineTo(e, f); this.c.stroke(); this.c.globalAlpha = 1; }
    for (let i = 0; i < ENTITIES; i++) { const a = this.actors[i]!; if (!a.on) continue; const id = i === REFEREE ? '' : nameAt(i, R.tick), no = i === REFEREE ? '' : String(M.players.find((p) => p.n === (i === 9 ? 'Alvin' : id) && p.s === (i < 11 ? 0 : 1))?.no ?? ''); this.disc(a.x, a.y, r * 0.86, i === REFEREE ? '#c8f526' : i === 9 ? '#1df27a' : i < 11 ? '#f97316' : '#0b1730', i === R.picked ? '#ffffff' : i < 11 || i === REFEREE ? '#0b1730' : '#f5c542', no, i < 11 ? '#0b1730' : '#f5c542'); }
    const [bx, by] = this.map(this.ball.x, this.ball.y); this.c.beginPath(); this.c.arc(bx, by, 4 + this.ball.z * 1.1, 0, 7); this.c.fillStyle = '#fff'; this.c.fill(); this.c.lineWidth = 1.5; this.c.strokeStyle = '#0b1730'; this.c.stroke();
  }
}
