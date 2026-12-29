import type { Stage } from '../stage/stage';
interface Titik { id: string; x: number; y: number; z: number; r: number }
/** Delapan sisi tempat label boleh menempel, dari yang paling disukai. */
const SISI: [number, number][] = [[0, -1], [0, 1], [1, 0], [-1, 0], [0.8, -0.75], [-0.8, -0.75], [0.8, 0.75], [-0.8, 0.75]];
interface Tag { el: HTMLDivElement; x: number; y: number; z: number; ax: number; ay: number; used: boolean; html: string; cls: string }
/** Label HTML yang menempel pada titik di dunia 3D. */
export class Labels {
  private tags = new Map<string, Tag>(); private o = { x: 0, y: 0, z: 0 };
  private plan: { key: string; pts: Titik[]; avoid: string } | null = null; private laid = ''; private seat = new Map<string, [number, number] | null>();
  constructor(private root: HTMLElement) {}
  begin(): void { this.plan = null; for (const t of this.tags.values()) t.used = false; }
  /** ax, ay: titik jangkar label, pecahan dari ukurannya. */
  put(id: string, cls: string, html: string, x: number, y: number, z: number, ax = 0.5, ay = 1.25): void {
    let t = this.tags.get(id); if (!t) { const el = document.createElement('div'); this.root.append(el); t = { el, x, y, z, ax, ay, used: true, html: '', cls: '' }; this.tags.set(id, t); }
    t.x = x; t.y = y; t.z = z; t.ax = ax; t.ay = ay; t.used = true; if (t.html !== html) { t.html = html; t.el.textContent = html; } if (t.cls !== cls) { t.cls = cls; t.el.className = cls; }
  }
  /** Tata label-label ini di sekeliling titiknya supaya tidak saling menutupi. Urutan = prioritas; dihitung ulang hanya saat `key` berubah. */
  arrange(key: string, pts: Titik[], avoid: string): void { this.plan = { key, pts, avoid }; }
  private spread(s: Stage, pts: Titik[], avoid: string): void {
    const o = this.o, rects = [...document.querySelectorAll(avoid)].map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]);
    const P = pts.map((p) => { s.project(p.x, p.y, p.z, o); const x = o.x, y = o.y; s.project(p.x, p.y, p.z + p.r, o); const el = this.tags.get(p.id)!.el; return { x, y, r: Math.hypot(o.x - x, o.y - y), w: el.offsetWidth, h: el.offsetHeight, k: 0, on: true }; });
    const at = (i: number, k: number): number[] => { const p = P[i]!, [dx, dy] = SISI[k]!, g = dx && dy ? 0.6 : 1; return [p.x + dx * (p.w / 2 + p.r * g + 3), p.y + dy * (p.h / 2 + p.r * g + 3), p.w + 4, p.h + 3]; };
    const over = (a: number[], b: number[]): number => Math.max(0, (a[2]! + b[2]!) / 2 - Math.abs(a[0]! - b[0]!)) * Math.max(0, (a[3]! + b[3]!) / 2 - Math.abs(a[1]! - b[1]!));
    const cost = (i: number, k: number, n: number): number => { const a = at(i, k); let c = k * 5; for (let j = 0; j < n; j++) if (j !== i) c += over(a, at(j, P[j]!.k)) * 5; for (const q of P) c += over(a, [q.x, q.y, q.r * 2, q.r * 2]) * 2; for (const r of rects) c += over(a, r) * 9; return c + (a[0]! - a[2]! / 2 < 4 || a[0]! + a[2]! / 2 > s.w - 4 ? 1e5 : 0); };
    for (let round = 0; round < 6; round++) P.forEach((p, i) => { let best = Infinity, k = 0; SISI.forEach((_, j) => { const c = cost(i, j, round ? P.length : i); if (c < best) { best = c; k = j; } }); p.k = k; });
    // Yang tetap tertutup mengalah, mulai dari prioritas terendah.
    for (let i = P.length - 1; i > 0; i--) { const a = at(i, P[i]!.k); let c = 0; P.forEach((q, j) => { if (j !== i && q.on) c += over(a, at(j, q.k)); }); for (const r of rects) c += over(a, r); if (c > a[2]! * a[3]! * 0.1) P[i]!.on = false; }
    this.seat = new Map(P.map((p, i) => { const a = at(i, p.k); return [pts[i]!.id, p.on && p.w ? [(p.x - a[0]!) / p.w + 0.5, (p.y - a[1]!) / p.h + 0.5] as [number, number] : null]; }));
  }
  place(s: Stage): void {
    if (this.plan) {
      const key = `${this.plan.key}|${s.w}x${s.h}|${document.fonts.status}`; if (key !== this.laid) { this.laid = key; this.spread(s, this.plan.pts, this.plan.avoid); }
      for (const p of this.plan.pts) { const t = this.tags.get(p.id)!, a = this.seat.get(p.id); if (a) [t.ax, t.ay] = a; else t.used = false; }
    }
    for (const t of this.tags.values()) {
      let on = t.used; if (on) { s.project(t.x, t.y, t.z, this.o); on = this.o.z > 0 && this.o.x > -80 && this.o.x < s.w + 80 && this.o.y > 40 && this.o.y < s.h + 20; if (on) t.el.style.transform = `translate(${this.o.x.toFixed(1)}px,${this.o.y.toFixed(1)}px) translate(${-t.ax * 100}%,${-t.ay * 100}%)`; }
      t.el.classList.toggle('on', on);
    }
  }
  clear(): void { this.begin(); for (const t of this.tags.values()) t.el.classList.remove('on'); }
}
