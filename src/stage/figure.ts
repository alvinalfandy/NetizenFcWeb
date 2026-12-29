// Tubuh pemain: dibangun dari cincin-cincin yang ditarik jadi permukaan (loft), proporsi mainan dengan kepala sedikit besar.
import { BufferAttribute, BufferGeometry } from 'three';

export const Part = { Shirt: 0, Sleeve: 1, Shorts: 2, Sock: 3, Skin: 4, Hair: 5, Boot: 6, Dark: 7, Trim: 8, White: 9 } as const;
/** Pusat, jari-jari samping, jari-jari depan, tulang pertama, tulang kedua, bobot tulang kedua, kemiringan. */
type Ring = [cx: number, cy: number, cz: number, u: number, v: number, a: number, b?: number, w?: number, tilt?: number];

class Builder {
  pos: number[] = []; nor: number[] = []; bone: number[] = []; part: number[] = []; idx: number[] = [];
  loft(rings: Ring[], seg: number, part: number, { axis = 'y' as 'y' | 'z', power = 2, side = 1, capA = true, capB = true } = {}): void {
    const base = this.pos.length / 3, P: number[] = [], B: number[] = [], I: number[] = [], e = 2 / power;
    const swap = (b: number): number => (side > 0 || b < 3 ? b : b % 2 ? b + 1 : b - 1);
    for (const [cx, cy, cz, u, v, a, b = a, w = 0, tilt = 0] of rings) for (let i = 0; i < seg; i++) {
      const t = (i / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), x = Math.sign(c) * Math.pow(Math.abs(c), e) * u, z = Math.sign(s) * Math.pow(Math.abs(s), e) * v;
      if (axis === 'y') P.push((cx + x) * side, cy + tilt * z, cz + z); else P.push((cx + x) * side, cy + z, cz + tilt * z);
      B.push(swap(a), swap(b), w);
    }
    const n = rings.length;
    for (let r = 0; r < n - 1; r++) for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + ((i + 1) % seg), c = a + seg, d = b + seg; I.push(a, c, b, b, c, d); }
    const cap = (r: number): void => {
      const [cx, cy, cz, , , a, b = a, w = 0] = rings[r]!, c = P.length / 3; P.push(cx * side, cy, cz); B.push(swap(a), swap(b), w);
      for (let i = 0; i < seg; i++) { const p = r * seg + i, q = r * seg + ((i + 1) % seg); if (r) I.push(p, c, q); else I.push(p, q, c); }
    };
    if (capA) cap(0); if (capB) cap(n - 1);
    // Isi positif berarti arah segitiga sudah ke luar.
    let vol = 0;
    for (let i = 0; i < I.length; i += 3) { const a = I[i]! * 3, b = I[i + 1]! * 3, c = I[i + 2]! * 3; vol += P[a]! * (P[b + 1]! * P[c + 2]! - P[b + 2]! * P[c + 1]!) - P[a + 1]! * (P[b]! * P[c + 2]! - P[b + 2]! * P[c]!) + P[a + 2]! * (P[b]! * P[c + 1]! - P[b + 1]! * P[c]!); }
    if (vol < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]!; I[i + 1] = I[i + 2]!; I[i + 2] = t; }
    const N = new Float64Array(P.length);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i]! * 3, b = I[i + 1]! * 3, c = I[i + 2]! * 3, ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { N[k]! += nx; N[k + 1]! += ny; N[k + 2]! += nz; }
    }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i]!, N[i + 1]!, N[i + 2]!) || 1; this.nor.push(N[i]! / l, N[i + 1]! / l, N[i + 2]! / l); }
    this.pos.push(...P); this.bone.push(...B); for (let i = 0; i < P.length / 3; i++) this.part.push(part); for (const i of I) this.idx.push(base + i);
  }
  blob(c: [number, number, number], r: [number, number, number], bone: number, part: number, seg = 8, rows = 5, side = 1): void {
    const rings: Ring[] = [];
    for (let i = 0; i <= rows; i++) { const t = -Math.PI / 2 + (Math.PI * (i + 0.35)) / (rows + 0.7), k = Math.cos(t); rings.push([c[0], c[1] + Math.sin(t) * r[1], c[2], k * r[0], k * r[2], bone]); }
    this.loft(rings, seg, part, { side });
  }
}

export function buildFigure(detail = 1): BufferGeometry {
  const g = new Builder(), q = (n: number): number => Math.max(6, Math.round(n * detail));
  // Baju
  g.loft([
    [0, 0.868, 0, 0.187, 0.142, 0], [0, 0.93, 0, 0.18, 0.134, 0], [0, 1.0, 0, 0.168, 0.122, 0, 1, 0.25], [0, 1.08, 0, 0.162, 0.114, 0, 1, 0.65], [0, 1.18, 0.002, 0.178, 0.119, 1],
    [0, 1.29, 0.003, 0.197, 0.125, 1], [0, 1.375, 0, 0.207, 0.122, 1], [0, 1.43, -0.003, 0.186, 0.108, 1], [0, 1.468, -0.006, 0.128, 0.09, 1], [0, 1.492, -0.004, 0.078, 0.076, 1], [0, 1.502, -0.003, 0.068, 0.07, 1],
  ], q(20), Part.Shirt, { power: 2.35 });
  g.loft([[0, 1.484, -0.004, 0.078, 0.079, 1], [0, 1.503, -0.002, 0.08, 0.081, 1], [0, 1.512, -0.002, 0.07, 0.072, 1]], q(14), Part.Trim, { capA: false });
  // Kepala
  g.loft([[0, 1.45, 0, 0.058, 0.06, 1], [0, 1.52, 0.004, 0.056, 0.058, 1, 2, 0.5], [0, 1.575, 0.004, 0.058, 0.062, 2]], q(12), Part.Skin);
  g.loft([
    [0, 1.532, 0.022, 0.045, 0.05, 2], [0, 1.55, 0.02, 0.074, 0.078, 2], [0, 1.585, 0.014, 0.098, 0.104, 2], [0, 1.63, 0.008, 0.113, 0.121, 2], [0, 1.685, 0.002, 0.119, 0.129, 2],
    [0, 1.735, -0.003, 0.115, 0.125, 2], [0, 1.778, -0.006, 0.097, 0.107, 2], [0, 1.808, -0.008, 0.066, 0.074, 2], [0, 1.822, -0.008, 0.032, 0.036, 2],
  ], q(18), Part.Skin, { power: 2.15 });
  g.loft([
    [0, 1.694, -0.01, 0.108, 0.117, 2, 2, 0, 0.44], [0, 1.71, -0.012, 0.1245, 0.133, 2, 2, 0, 0.44], [0, 1.732, -0.013, 0.1275, 0.1355, 2, 2, 0, 0.4], [0, 1.765, -0.014, 0.123, 0.13, 2, 2, 0, 0.36], [0, 1.806, -0.013, 0.1, 0.106, 2, 2, 0, 0.18], [0, 1.836, -0.012, 0.064, 0.069, 2, 2, 0, 0.06], [0, 1.848, -0.012, 0.026, 0.028, 2],
  ], q(18), Part.Hair, { power: 2.1 });
  g.blob([0, 1.64, 0.134], [0.0165, 0.022, 0.02], 2, Part.Skin, 8, 4);
  g.blob([0, 1.594, 0.112], [0.024, 0.0045, 0.012], 2, Part.Dark, 8, 3);
  for (const side of [1, -1]) {
    g.blob([0.12, 1.66, -0.004], [0.017, 0.032, 0.022], 2, Part.Skin, 7, 4, side);
    g.blob([0.043, 1.668, 0.1165], [0.0135, 0.0195, 0.0095], 2, Part.Dark, 8, 4, side);
    g.blob([0.045, 1.703, 0.1185], [0.023, 0.0052, 0.009], 2, Part.Hair, 8, 3, side);
    // Lengan: 3 lengan atas kiri, 5 lengan bawah kiri (sisi -1 ditukar otomatis)
    g.loft([
      [0.158, 1.448, -0.002, 0.045, 0.05, 1, 3, 0.35], [0.188, 1.446, -0.002, 0.056, 0.064, 1, 3, 0.6], [0.212, 1.418, 0, 0.066, 0.073, 1, 3, 0.85], [0.228, 1.37, 0, 0.066, 0.073, 3], [0.235, 1.31, 0, 0.064, 0.069, 3], [0.239, 1.245, 0, 0.066, 0.069, 3], [0.24, 1.215, 0, 0.067, 0.069, 3], [0.24, 1.218, 0, 0.05, 0.052, 3],
    ], q(12), Part.Sleeve, { side });
    g.loft([[0.24, 1.2155, 0, 0.0695, 0.0715, 3], [0.24, 1.202, 0, 0.069, 0.071, 3], [0.24, 1.203, 0, 0.05, 0.052, 3]], q(12), Part.Trim, { side });
    g.loft([
      [0.238, 1.25, 0, 0.044, 0.046, 3], [0.24, 1.18, 0, 0.043, 0.045, 3], [0.241, 1.135, 0, 0.041, 0.043, 3, 5, 0.5], [0.242, 1.09, 0.001, 0.043, 0.046, 5], [0.244, 1.03, 0.002, 0.038, 0.041, 5], [0.246, 0.95, 0.003, 0.029, 0.031, 5], [0.247, 0.915, 0.004, 0.028, 0.03, 5],
    ], q(10), Part.Skin, { side });
    g.blob([0.247, 0.862, 0.008], [0.03, 0.056, 0.043], 5, Part.Skin, q(10), 6, side);
    g.blob([0.238, 0.878, 0.046], [0.014, 0.03, 0.016], 5, Part.Skin, 7, 4, side);
    // Celana
    g.loft([
      [0.062, 0.96, 0, 0.078, 0.098, 0], [0.07, 0.9, 0, 0.086, 0.106, 0, 7, 0.35], [0.084, 0.83, 0, 0.093, 0.109, 0, 7, 0.8], [0.092, 0.75, 0, 0.096, 0.106, 7], [0.095, 0.67, 0, 0.099, 0.106, 7], [0.095, 0.645, 0, 0.1, 0.107, 7], [0.095, 0.65, 0, 0.075, 0.08, 7],
    ], q(14), Part.Shorts, { side });
    // Kaki
    g.loft([
      [0.095, 0.72, 0, 0.068, 0.073, 7], [0.095, 0.62, 0, 0.063, 0.068, 7], [0.095, 0.54, 0.002, 0.055, 0.06, 7], [0.095, 0.485, 0.004, 0.052, 0.057, 7, 9, 0.5], [0.095, 0.43, 0, 0.05, 0.054, 9], [0.095, 0.37, -0.002, 0.052, 0.056, 9],
    ], q(12), Part.Skin, { side });
    g.loft([
      [0.095, 0.418, -0.001, 0.05, 0.054, 9], [0.095, 0.42, -0.001, 0.058, 0.063, 9], [0.095, 0.395, -0.002, 0.059, 0.064, 9], [0.095, 0.32, -0.008, 0.061, 0.068, 9], [0.095, 0.24, -0.007, 0.055, 0.06, 9], [0.095, 0.16, -0.002, 0.044, 0.048, 9], [0.095, 0.11, 0, 0.041, 0.045, 9, 11, 0.4], [0.095, 0.07, 0, 0.042, 0.047, 11],
    ], q(12), Part.Sock, { side });
    g.loft([
      [0.095, 0.05, -0.078, 0.02, 0.028, 11], [0.095, 0.052, -0.07, 0.034, 0.042, 11], [0.095, 0.053, -0.04, 0.043, 0.05, 11], [0.096, 0.052, 0.01, 0.046, 0.049, 11], [0.098, 0.045, 0.06, 0.05, 0.042, 11], [0.1, 0.037, 0.11, 0.05, 0.034, 11], [0.1, 0.031, 0.15, 0.041, 0.027, 11], [0.099, 0.028, 0.172, 0.022, 0.017, 11],
    ], q(12), Part.Boot, { axis: 'z', side, power: 2.3 });
    g.loft([[0.096, 0.012, -0.07, 0.034, 0.011, 11], [0.097, 0.01, 0.0, 0.045, 0.012, 11], [0.1, 0.009, 0.09, 0.05, 0.011, 11], [0.1, 0.01, 0.15, 0.038, 0.01, 11]], 10, Part.White, { axis: 'z', side, power: 3 });
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(g.pos), 3));
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(g.nor), 3));
  geo.setAttribute('bone', new BufferAttribute(new Float32Array(g.bone), 3));
  geo.setAttribute('part', new BufferAttribute(new Float32Array(g.part), 1));
  geo.setIndex(g.idx);
  return geo;
}
