// Isi keputusan pemain sepanjang laga, dibuka hanya saat lapisan "Pikiran" dinyalakan.
import { gunzipSync } from 'fflate';
import type { Stage } from '../stage/stage';
import type { Labels } from './labels';
import { num } from './state';
interface Dec { t: number; i: number; c: number; o: { t: number; k: number; q: number; x: number; y: number; ev: number; p: number }[] }
export class Thoughts {
  private list: Dec[] = []; private want = false;
  private async load(): Promise<void> {
    if (this.want) return; this.want = true; const b = gunzipSync(new Uint8Array(await (await fetch('/data/pikiran.bin')).arrayBuffer())); let p = 0; const u8 = (): number => b[p++]!, u16 = (): number => u8() | (u8() << 8), i16 = (): number => (u16() << 16) >> 16;
    const n = u16(); for (let i = 0; i < n; i++) { const t = u16(), who = u8(); p += 4; const m = u8(), c = u8(), o: Dec['o'] = []; for (let j = 0; j < m; j++) { const a = u8(), q = u8(); o.push({ t: a >> 3, k: a & 7, q: q === 255 ? -1 : q, x: i16() / 100, y: i16() / 100, ev: i16() / 10000, p: u8() / 200 }); } this.list.push({ t, i: who, c, o }); }
  }
  /** Gambar pilihan terakhir pembawa bola, memudar dalam 1,5 detik waktu laga. */
  draw(s: Stage, tick: number, labels: Labels, name: (e: number) => string): void {
    void this.load(); let lo = 0, hi = this.list.length - 1; if (hi < 0) return; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.list[m]!.t <= tick) lo = m; else hi = m - 1; }
    const d = this.list[lo]!, age = tick - d.t; if (age < 0 || age > 46) return; const a = s.actors[d.i]!, f = 1 - age / 46; s.spots.add(a.x, -a.y, 1, [0.957, 0.973, 1, f], 0, 0.14); labels.put('pikir', d.i === 9 ? 't-aku' : 't-nama', name(d.i), a.x, 2.1, -a.y);
    d.o.forEach((o, j) => { const best = j === d.c, x = o.t === 1 ? Math.sign(o.x || 1) * 52.5 : o.x, y = o.t === 1 ? 0 : o.y; if (o.t === 3) return; s.arcs.add(a.x, 0.15, -a.y, x, o.t === 1 ? 1.2 : 0.15, -y, best ? [0.114, 0.949, 0.478, f] : [0.957, 0.973, 1, f * Math.max(0.16, Math.min(0.7, o.ev * 4))], best ? 4 : 1.6, o.t === 0 && (o.k === 2 || o.k === 3) ? 5 : 0.7, 0, 1, o.t === 2 ? 1.2 : 0); if (best) labels.put('nilai', 't-nilai pilih', num(o.ev, 3), a.x + (x - a.x) * 0.6, 1.6, -(a.y + (y - a.y) * 0.6)); });
  }
}
