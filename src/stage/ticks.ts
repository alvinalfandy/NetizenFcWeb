// Jam, skor, dan susunan pemain dari catatan laga.
import match from '../data/match.json';

export const M = match;

/** Detik pertandingan (skala 90 menit) pada sebuah tick. */
export function clockAt(tick: number): number {
  const c = M.clock as [number, number][];
  for (let i = 1; i < c.length; i++) if (tick <= c[i]![0]) { const [t0, v0] = c[i - 1]!, [t1, v1] = c[i]!; return v0 + ((v1 - v0) * (tick - t0)) / Math.max(1, t1 - t0); }
  return c[c.length - 1]![1];
}
export const halfAt = (tick: number): 1 | 2 => { let h = 1; for (const [t, , x] of M.phases as [number, number, number][]) { if (t > tick) break; h = x; } return h as 1 | 2; };
export const scoreAt = (tick: number): [number, number] => { const s: [number, number] = [0, 0]; for (const g of M.goals) if (g.t <= tick) s[g.s as 0 | 1]++; return s; };
/** Siapa yang mengisi slot ini pada tick tersebut (berubah saat ada pergantian). */
export function playerAt(slot: number, tick: number): number { let p = -1; for (const [t, i, id] of M.lineup as [number, number, number][]) if (i === slot && t <= tick) p = id; return p; }

