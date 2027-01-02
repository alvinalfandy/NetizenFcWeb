// Hitungan kecil yang dipakai di mana-mana, tanpa Three.js.
/** Beri peramban satu giliran untuk menggambar dan menanggapi sentuhan. */
export const rest = (): Promise<void> => new Promise((ok) => { setTimeout(ok, 0); });
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ss = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Pecahan linear 0..1 dari v di rentang a..b. */
export const seg = (a: number, b: number, v: number): number => clamp((v - a) / (b - a));
export const damp = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt));
export const rgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
export function rng(seed: number): () => number { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
