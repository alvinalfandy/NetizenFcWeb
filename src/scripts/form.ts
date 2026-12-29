// Bentuk tim untuk papan taktik, dan pilihan pemain pembawa bola. Dipakai panggung 3D maupun versi 2D.
import tactics from '../data/tactics.json';
import { M, playerAt } from '../stage/ticks';
import { state, T } from './state';
type Slot = [label: string, y: number, att: number, def: number];
export const SLOTS = tactics.slots as unknown as Record<string, Slot[]>;
const WIDTH: Record<string, number> = { possession: 1.05, counter: 0.98, 'high-press': 1, 'low-block': 0.94, balanced: 0.95 };
/** 22 posisi: tim pilihan pengunjung lawan 4-3-3 seimbang. Garis bek memakai hasil ukur laga uji. */
export function shape(): { x: number; y: number; label: string; home: boolean }[] {
  const t = state.tactic, st = tactics.styles.find((s) => s.k === t.style)!, even = tactics.styles.find((s) => s.k === 'balanced')!;
  return Array.from({ length: 22 }, (_, i) => {
    const home = i < 11, s = home ? SLOTS[t.formation]![i]! : SLOTS['4-3-3']![i - 11]!, att = home ? t.phase === 'att' : t.phase !== 'att', line = (home ? st.l : even.l) - 52.5 + (att ? 7 : -9), depth = att ? s[2] : s[3];
    const x = s[0] === 'GK' ? -47 : line + depth * (att ? 36 : 25), y = s[1] * (home ? WIDTH[t.style] ?? 1 : 0.95) * (att ? 1 : 0.78); return home ? { x, y, label: s[0], home } : { x: -x, y: -y, label: s[0], home };
  });
}
export const nameAt = (e: number, tick: number): string => { const p = M.players[playerAt(e, tick)]; return !p ? '' : p.no === 99 ? state.name : p.n; };
export interface Item { t: number; k?: number; q?: number; x: number; y: number; ev: number; p?: number }
export interface Option { key: string; label: string; ev: number; p: number; best: boolean }
export function rank(items: Item[], tick: number): Option[] {
  const seen = new Set<string>(), out: Option[] = [];
  items.forEach((o, i) => { const kind = o.t === 0 ? (o.k === 2 || o.k === 3 ? 'loft' : 'pass') : o.t === 1 ? 'shoot' : o.t === 2 ? 'dribble' : o.t === 3 ? 'hold' : ''; if (!kind) return; const who = o.q !== undefined && o.q >= 0 ? nameAt(o.q, tick) : '', key = `${kind}${who}`; if (seen.has(key) || out.length > 5) return; seen.add(key); out.push({ key, label: T.mind.opt[kind as 'pass'].replace('{x}', who), ev: o.ev, p: o.p ?? -1, best: i === 0 }); });
  return out;
}
/** Perhentian tiap babak: [mulai, kedalaman yang ditampilkan]. Untuk gerak yang dikurangi dan gambar diam tanpa WebGL. */
export const STOPS: Record<string, [number, number][]> = {
  awal: [[0, 0]], kenalan: [[0, 0.12], [0.28, 0.42], [0.515, 0.66], [0.75, 0.9]], mesin: [[0, 0.3], [0.52, 0.75]], pikiran: [[0, 0.1], [0.18, 0.28], [0.35, 0.46], [0.54, 0.64], [0.735, 0.79], [0.85, 0.94]], taktik: [[0, 0.5]],
  laga: [[0, 0.2], [0.28, 0.36], [0.45, 0.55], [0.64, 0.72], [0.83, 0.95]], ulang: [[0, 0.5]], statistik: [[0, 0.2], [0.32, 0.48], [0.62, 0.9]], teknologi: [[0, 0.22], [0.285, 0.35], [0.413, 0.48], [0.541, 0.6], [0.669, 0.73], [0.81, 0.93]], kredit: [[0, 0.25], [0.48, 0.9]],
};
export function stopOf(ch: string, p: number): [number, number] { const s = STOPS[ch] ?? [[0, 0]]; let i = 0; for (let j = 0; j < s.length; j++) if (p >= s[j]![0]) i = j; return [i, s[i]![1]]; }
