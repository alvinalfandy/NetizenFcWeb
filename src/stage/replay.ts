// Pembaca rekaman laga: membuka berkas padat dan memberi posisi semua orang pada tick mana pun, maju maupun mundur.
import { gunzipSync } from 'fflate';
import { rest } from './math';
import { M, playerAt } from './ticks';

export { M, playerAt };
export const ENTITIES = 23;
export const REFEREE = 22;
/** Kode gerakan yang tercatat di rekaman. */
export const GERAK = { tendang: 1, tekel: 2, sundul: 3, tebasKiri: 4, tebasKanan: 5, tangkap: 6, pegang: 7, lempar: 8, rayakan: 9, jatuh: 10, kontrol: 11, kecewa: 12, cungkil: 13, peluit: 14, kartu: 15, tipu: 16, tunjuk: 17 } as const;

export interface Actor {
  x: number; y: number; z: number; face: number; speed: number;
  /** Putaran langkah lari, radian. */
  stride: number;
  anim: number;
  /** Detik sejak gerakan khusus dimulai. */
  age: number;
  on: boolean;
  /** 0 nyata, 1 bayangan pikiran. */
  ghost: number;
  glow: number;
}
export const newActor = (): Actor => ({ x: 0, y: 0, z: 0, face: 0, speed: 0, stride: 0, anim: 0, age: 9, on: true, ghost: 0, glow: 0 });

export class Replay {
  ticks = 0; step = 3; n = 0;
  private pos!: Float32Array; private face!: Float32Array; private hop!: Float32Array; private flag!: Uint8Array; private stride!: Float32Array;
  ball!: Float32Array; owner!: Int8Array;
  private anims: { t: Int32Array; a: Uint8Array }[] = [];

  /** Membaca seluruh rekaman, beberapa orang sekali jalan supaya halaman tetap menanggapi. */
  async isi(gz: Uint8Array): Promise<this> {
    const b = gunzipSync(gz); await rest();
    let p = 4;
    const u16 = (): number => { const v = b[p]! | (b[p + 1]! << 8); p += 2; return v; };
    const u32 = (): number => u16() + u16() * 65536;
    const T = (this.ticks = u32()); this.step = u16(); const N = (this.n = u16()); p++;
    const track = (n: number, put: (i: number, v: number) => void): void => {
      let v = 0;
      for (let i = 0; i < n; i++) {
        const d = (b[p++]! << 24) >> 24;
        if (d === -128) v = (u16() << 16) >> 16; else v += d;
        put(i, v);
      }
    };
    this.pos = new Float32Array(N * ENTITIES * 2); this.face = new Float32Array(N * ENTITIES); this.hop = new Float32Array(N * ENTITIES); this.flag = new Uint8Array(N * ENTITIES); this.stride = new Float32Array(N * ENTITIES);
    for (let e = 0; e < ENTITIES; e++) {
      if (e % 4 === 3) await rest();
      track(N, (i, v) => { this.pos[(i * ENTITIES + e) * 2] = v * 0.02; });
      track(N, (i, v) => { this.pos[(i * ENTITIES + e) * 2 + 1] = v * 0.02; });
      let f = 0;
      for (let i = 0; i < N; i++) { f = (f + b[p++]!) & 255; this.face[i * ENTITIES + e] = (f / 256) * Math.PI * 2; }
      for (let i = 0; i < N; i++) this.hop[i * ENTITIES + e] = b[p++]! / 100;
      for (let i = 0; i < N; i++) this.flag[i * ENTITIES + e] = b[p++]!;
      // Putaran langkah dihitung dari jarak tempuh, supaya kaki tetap cocok saat diputar mundur.
      let s = e * 1.7;
      for (let i = 0; i < N; i++) {
        const k = i * ENTITIES + e;
        if (i) {
          const d = Math.hypot(this.pos[k * 2]! - this.pos[(k - ENTITIES) * 2]!, this.pos[k * 2 + 1]! - this.pos[(k - ENTITIES) * 2 + 1]!);
          const v = (d / this.step) * 30;
          if (v < 14) s += (d / strideLength(v)) * Math.PI * 2;
        }
        this.stride[k] = s;
      }
    }
    await rest(); this.ball = new Float32Array(T * 3); this.owner = new Int8Array(T);
    for (let a = 0; a < 3; a++) track(T, (i, v) => { this.ball[i * 3 + a] = v / 100; });
    for (let i = 0; i < T; i++) this.owner[i] = (b[p++]! << 24) >> 24;
    const na = u32(); const at: number[] = []; let t = 0;
    for (let i = 0; i < na; i++) { t += u16(); at.push(t); }
    const list: [number, number][][] = Array.from({ length: ENTITIES }, () => []);
    const who = b.subarray(p, p + na); p += na;
    for (let i = 0; i < na; i++) list[who[i]!]!.push([at[i]!, b[p++]!]);
    this.anims = list.map((l) => ({ t: Int32Array.from(l, (x) => x[0]), a: Uint8Array.from(l, (x) => x[1]) })); return this;
  }

  /** Isi `out` dengan keadaan lapangan pada tick pecahan. */
  sample(tick: number, out: Actor[]): void {
    const s = Math.max(0, Math.min(this.n - 1.001, tick / this.step));
    const i1 = Math.floor(s), f = s - i1, i0 = Math.max(0, i1 - 1), i2 = Math.min(this.n - 1, i1 + 1), i3 = Math.min(this.n - 1, i1 + 2);
    const P = this.pos, E = ENTITIES;
    for (let e = 0; e < E; e++) {
      const o = out[e]!, k0 = (i0 * E + e) * 2, k1 = (i1 * E + e) * 2, k2 = (i2 * E + e) * 2, k3 = (i3 * E + e) * 2;
      const jump = Math.abs(P[k1]! - P[k2]!) + Math.abs(P[k1 + 1]! - P[k2 + 1]!) > 3.2;
      if (jump) { const k = f < 0.5 ? k1 : k2; o.x = P[k]!; o.y = P[k + 1]!; o.speed = 0; }
      else {
        o.x = cubic(P[k0]!, P[k1]!, P[k2]!, P[k3]!, f); o.y = cubic(P[k0 + 1]!, P[k1 + 1]!, P[k2 + 1]!, P[k3 + 1]!, f);
        o.speed = (Math.hypot(P[k2]! - P[k0]!, P[k2 + 1]! - P[k0 + 1]!) / (Math.max(1, i2 - i0) * this.step)) * 30;
      }
      const a = this.face[k1 / 2]!; let d = this.face[k2 / 2]! - a; if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
      o.face = a + d * f;
      o.z = this.hop[k1 / 2]! + (this.hop[k2 / 2]! - this.hop[k1 / 2]!) * f;
      o.stride = this.stride[k1 / 2]! + (this.stride[k2 / 2]! - this.stride[k1 / 2]!) * f;
      o.on = (this.flag[k1 / 2]! & 8) === 0;
      const l = this.anims[e]!; let lo = 0, hi = l.t.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (l.t[m]! <= tick) lo = m; else hi = m - 1; }
      o.anim = l.a[lo] ?? 0; o.age = Math.max(0, (tick - (l.t[lo] ?? 0)) / 30);
      o.ghost = 0; o.glow = 0;
    }
  }

  ballAt(tick: number, out: { x: number; y: number; z: number }): void {
    const s = Math.max(0, Math.min(this.ticks - 1.001, tick)), i = Math.floor(s), f = s - i, B = this.ball;
    const a = i * 3, b = a + 3;
    if (Math.abs(B[a]! - B[b]!) > 4 || Math.abs(B[a + 1]! - B[b + 1]!) > 4) { const k = f < 0.5 ? a : b; out.x = B[k]!; out.y = B[k + 1]!; out.z = B[k + 2]!; return; }
    out.x = B[a]! + (B[b]! - B[a]!) * f; out.y = B[a + 1]! + (B[b + 1]! - B[a + 1]!) * f; out.z = B[a + 2]! + (B[b + 2]! - B[a + 2]!) * f;
  }
}

export const strideLength = (v: number): number => 1.15 + Math.min(1, v / 8) * 2.55;
const cubic = (a: number, b: number, c: number, d: number, t: number): number => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

export async function loadReplay(url: string): Promise<Replay> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Rekaman tidak terbaca: ${r.status}`);
  return new Replay().isi(new Uint8Array(await r.arrayBuffer()));
}
