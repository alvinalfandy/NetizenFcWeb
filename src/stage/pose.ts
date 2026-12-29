// Gerak tubuh: menghitung matriks 13 tulang dari kecepatan, langkah, dan gerakan khusus. Ditulis khusus untuk situs ini.
import { type Actor, GERAK } from './replay';

export const BONES = 13;
/** 0 pinggul, 1 dada, 2 kepala, 3-4 lengan atas, 5-6 lengan bawah, 7-8 paha, 9-10 betis, 11-12 kaki. Genap = kanan, ganjil = kiri untuk anggota badan. */
export const JOINT: readonly (readonly [number, number, number])[] = [
  [0, 0.95, 0], [0, 1.06, 0], [0, 1.52, 0.005],
  [0.222, 1.405, 0], [-0.222, 1.405, 0], [0.24, 1.13, 0], [-0.24, 1.13, 0],
  [0.092, 0.9, 0], [-0.092, 0.9, 0], [0.095, 0.485, 0], [-0.095, 0.485, 0], [0.095, 0.085, 0], [-0.095, 0.085, 0],
];
const PARENT = [-1, 0, 1, 1, 1, 3, 4, 0, 0, 7, 8, 9, 10];
const THIGH = 0.415, SHIN = 0.4;

const rot = new Float32Array(BONES * 3);
const world = new Float32Array(BONES * 12);
const L = new Float32Array(9);
const set = (b: number, x: number, y = 0, z = 0): void => { rot[b * 3] = x; rot[b * 3 + 1] = y; rot[b * 3 + 2] = z; };
const mix = (b: number, x: number, y: number, z: number, w: number): void => { const i = b * 3; rot[i] = rot[i]! + (x - rot[i]!) * w; rot[i + 1] = rot[i + 1]! + (y - rot[i + 1]!) * w; rot[i + 2] = rot[i + 2]! + (z - rot[i + 2]!) * w; };
const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
const ss = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Naik di a..b, bertahan, lalu turun di c..d. */
const env = (t: number, a: number, b: number, c: number, d: number): number => ss(a, b, t) * (1 - ss(c, d, t));

/** Tulis matriks tulang (3 baris x 4) untuk satu orang ke `out` mulai `at`. `time` hanya untuk napas saat diam. */
export function pose(a: Actor, seed: number, time: number, scale: number, out: Float32Array, at: number, foot = 1): void {
  const v = a.speed, run = ss(0.25, 2.2, v), fast = ss(2.5, 7.5, v), th = a.stride;
  const breathe = Math.sin(time * 1.7 + seed * 2.1) * (1 - run);
  // --- Lari dan diam ---
  const hip = 0.3 * run + 0.58 * fast, bias = 0.06 * run + 0.2 * fast, knee = 0.5 * run + 1.25 * fast;
  const leg = (p: number): [number, number] => { const h = hip * Math.cos(p) + bias; const k = 0.06 + 0.12 * run + knee * Math.pow(Math.max(0, Math.sin(p - 2.75)), 1.25) + 0.22 * run * Math.max(0, Math.cos(p - 0.5)); return [h, k]; };
  const [hr, kr] = leg(th), [hl, kl] = leg(th + Math.PI);
  const arm = 0.32 * run + 0.62 * fast, bend = 0.22 + 0.75 * run + 0.55 * fast;
  const twist = (0.1 * run + 0.12 * fast) * Math.cos(th);
  set(0, 0.03 + 0.05 * run + 0.11 * fast, -twist * 0.6, 0.02 * Math.sin(th) * run);
  set(1, 0.02 + 0.05 * run + 0.13 * fast + breathe * 0.012, twist * 1.7, 0);
  set(2, -0.05 * run - 0.2 * fast, -twist * 0.9, 0);
  set(3, arm * Math.cos(th) + 0.02, 0, 0.13 + 0.05 * run); set(4, -arm * Math.cos(th) + 0.02, 0, -0.13 - 0.05 * run);
  set(5, -bend - 0.25 * run * Math.max(0, -Math.cos(th)), 0, 0); set(6, -bend - 0.25 * run * Math.max(0, Math.cos(th)), 0, 0);
  const spread = 0.05 * (1 - run);
  set(7, -hr, 0, spread); set(8, -hl, 0, -spread); set(9, kr); set(10, kl);
  set(11, hr - kr + 0.12 + 0.35 * fast * Math.max(0, -Math.cos(th)) , 0, -spread); set(12, hl - kl + 0.12 + 0.35 * fast * Math.max(0, Math.cos(th)), 0, spread);
  let lift = 0.045 * fast * Math.abs(Math.sin(th)), pitch = 0, roll = 0, sink = 0, ground = 1;
  const t = a.age;
  // --- Gerakan khusus ---
  switch (a.anim) {
    case GERAK.tendang: case GERAK.cungkil: case GERAK.tipu: {
      const w = env(t, 0, 0.06, 0.34, 0.56) * (a.anim === GERAK.tendang ? 1 : 0.6);
      const back = 1 - ss(0.08, 0.17, t), go = ss(0.08, 0.2, t), k = foot > 0 ? 7 : 8, o = foot > 0 ? 8 : 7;
      mix(k, 0.75 * back - 1.15 * go, 0, 0.12 * foot, w); mix(k + 2, 1.35 * back + 0.12 * go, 0, 0, w); mix(k + 4, 0.35, 0, 0, w);
      mix(o, -0.18, 0, -0.1 * foot, w); mix(o + 2, 0.32, 0, 0, w); mix(o + 4, -0.12, 0, 0, w);
      mix(0, 0.02, 0.35 * foot * (back - go), -0.1 * foot, w); mix(1, 0.16 * go - 0.08 * back, -0.5 * foot * (back - go), 0.08 * foot, w);
      mix(foot > 0 ? 4 : 3, -0.5, 0, (foot > 0 ? -1 : 1) * 1.05, w); mix(foot > 0 ? 3 : 4, 0.6, 0, (foot > 0 ? 1 : -1) * 0.5, w); mix(5, -0.5, 0, 0, w); mix(6, -0.5, 0, 0, w);
      break;
    }
    case GERAK.tekel: {
      const w = env(t, 0, 0.14, 0.62, 0.95); pitch = -0.95 * w; sink = 0.62 * w; ground = 1 - w;
      mix(7, -0.95, 0, 0.1, w); mix(9, 0.08, 0, 0, w); mix(8, -0.45, 0, -0.35, w); mix(10, 1.55, 0, 0, w); mix(11, 0.5, 0, 0, w); mix(12, 0.3, 0, 0, w);
      mix(1, 0.35, 0, 0, w); mix(2, 0.4, 0, 0, w); mix(3, 0.7, 0, 0.75, w); mix(4, 0.7, 0, -0.75, w); mix(5, -0.35, 0, 0, w); mix(6, -0.35, 0, 0, w);
      break;
    }
    case GERAK.sundul: {
      const w = env(t, 0, 0.1, 0.4, 0.62), snap = ss(0.16, 0.3, t);
      mix(1, -0.42 + 0.85 * snap, 0, 0, w); mix(2, -0.3 + 0.75 * snap, 0, 0, w); mix(3, 0.35, 0, 1.15, w); mix(4, 0.35, 0, -1.15, w); mix(5, -1.1, 0, 0, w); mix(6, -1.1, 0, 0, w);
      mix(7, 0.25, 0, 0.08, w); mix(8, 0.1, 0, -0.08, w); mix(9, 0.75, 0, 0, w); mix(10, 0.95, 0, 0, w); mix(11, 0.45, 0, 0, w); mix(12, 0.45, 0, 0, w);
      break;
    }
    case GERAK.tebasKiri: case GERAK.tebasKanan: {
      const s = a.anim === GERAK.tebasKiri ? -1 : 1, w = env(t, 0, 0.16, 1.0, 1.5), fly = Math.sin(clamp(t / 0.62) * Math.PI);
      roll = -s * 1.42 * w; sink = 0.72 * w; lift += 0.75 * fly; ground = 1 - w;
      mix(3, -2.85, 0, 0.12, w); mix(4, -2.85, 0, -0.12, w); mix(5, -0.12, 0, 0, w); mix(6, -0.12, 0, 0, w); mix(1, 0, 0, -s * 0.12, w); mix(2, -0.15, 0, s * 0.3, w);
      mix(7, -0.15 - (s > 0 ? 0.7 : 0), 0, 0.1, w); mix(8, -0.15 - (s < 0 ? 0.7 : 0), 0, -0.1, w); mix(9, s > 0 ? 1.1 : 0.2, 0, 0, w); mix(10, s < 0 ? 1.1 : 0.2, 0, 0, w);
      break;
    }
    case GERAK.tangkap: case GERAK.pegang: {
      const w = a.anim === GERAK.pegang ? 1 : env(t, 0, 0.12, 0.7, 1); mix(3, -0.75, 0, 0.02, w); mix(4, -0.75, 0, -0.02, w); mix(5, -1.45, -0.55, 0, w); mix(6, -1.45, 0.55, 0, w); mix(1, 0.14, 0, 0, w); break;
    }
    case GERAK.lempar: {
      const w = env(t, 0, 0.12, 0.5, 0.8), go = ss(0.2, 0.36, t); mix(3, -2.95 + 1.5 * go, 0, 0.1, w); mix(4, -2.95 + 1.5 * go, 0, -0.1, w); mix(5, -1.0 + 0.7 * go, 0, 0, w); mix(6, -1.0 + 0.7 * go, 0, 0, w); mix(1, -0.25 + 0.5 * go, 0, 0, w); break;
    }
    case GERAK.rayakan: {
      const w = ss(0, 0.25, t), b = Math.abs(Math.sin(t * 6.2 + seed)); lift += 0.24 * b * w; ground = 1;
      mix(3, -2.75 - 0.2 * b, 0, 0.42, w); mix(4, -2.75 - 0.2 * b, 0, -0.42, w); mix(5, -0.35, 0, 0, w); mix(6, -0.35, 0, 0, w); mix(1, -0.12, 0, 0, w); mix(2, -0.2, 0, 0, w);
      break;
    }
    case GERAK.jatuh: {
      const w = env(t, 0, 0.22, 1.3, 1.9); pitch = -1.45 * w; sink = 0.8 * w; ground = 1 - w; mix(3, -0.3, 0, 1.2, w); mix(4, -0.6, 0, -1.0, w); mix(7, -0.35, 0, 0.12, w); mix(9, 0.8, 0, 0, w); break;
    }
    case GERAK.kontrol: { const w = env(t, 0, 0.07, 0.2, 0.36) * 0.7; mix(foot > 0 ? 7 : 8, -0.55, 0, 0.18 * foot, w); mix(foot > 0 ? 9 : 10, 0.6, 0, 0, w); break; }
    case GERAK.kecewa: { const w = ss(0, 0.5, t); mix(2, 0.55, 0, 0, w); mix(1, 0.2, 0, 0, w); mix(3, 0.35, 0, 0.75, w); mix(4, 0.35, 0, -0.75, w); mix(5, -1.75, 0.7, 0, w); mix(6, -1.75, -0.7, 0, w); break; }
    case GERAK.peluit: { const w = env(t, 0, 0.15, 0.9, 1.2); mix(3, -1.55, 0, -0.35, w); mix(5, -1.7, 0, 0, w); break; }
    case GERAK.kartu: { const w = env(t, 0, 0.2, 1.4, 1.8); mix(3, -2.9, 0, 0.1, w); mix(5, -0.1, 0, 0, w); break; }
    case GERAK.tunjuk: { const w = env(t, 0, 0.2, 1.4, 1.9); mix(3, -1.5, 0, 0.25, w); mix(5, -0.08, 0, 0, w); break; }
  }
  // Telapak paling bawah selalu menyentuh rumput, kecuali saat melayang atau berbaring.
  const reach = (b: number): number => { const h = rot[b * 3]!, k = rot[(b + 2) * 3]!; return THIGH * Math.cos(h) + SHIN * Math.cos(h + k); };
  const drop = (Math.max(reach(7), reach(8)) - (THIGH + SHIN)) * ground;
  // Akar badan: hadap (theta) dipetakan ke sumbu dunia, y rekaman menjadi -z.
  const ya = a.face + Math.PI / 2, cy = Math.cos(ya), sy = Math.sin(ya), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  // R = Ry * Rx(pitch) * Rz(roll)
  const r00 = cy * cr + sy * sp * sr, r01 = -cy * sr + sy * sp * cr, r02 = sy * cp, r10 = cp * sr, r11 = cp * cr, r12 = -sp, r20 = -sy * cr + cy * sp * sr, r21 = sy * sr + cy * sp * cr, r22 = cy * cp;
  const H = (JOINT[0]![1] + drop) * 1, rootY = (a.z + lift - sink * 0.95) * 1;
  for (let b = 0; b < BONES; b++) {
    const i = b * 3, cx = Math.cos(rot[i]!), sx = Math.sin(rot[i]!), c1 = Math.cos(rot[i + 1]!), s1 = Math.sin(rot[i + 1]!), cz = Math.cos(rot[i + 2]!), sz = Math.sin(rot[i + 2]!);
    // L = Rz * Ry * Rx
    L[0] = cz * c1; L[1] = cz * s1 * sx - sz * cx; L[2] = cz * s1 * cx + sz * sx; L[3] = sz * c1; L[4] = sz * s1 * sx + cz * cx; L[5] = sz * s1 * cx - cz * sx; L[6] = -s1; L[7] = c1 * sx; L[8] = c1 * cx;
    const w = b * 12, P = PARENT[b]!, J = JOINT[b]!;
    if (P < 0) {
      mul(world, w, r00, r01, r02, r10, r11, r12, r20, r21, r22);
      world[w + 3] = r01 * H; world[w + 7] = r11 * H + rootY; world[w + 11] = r21 * H;
    } else {
      const q = P * 12, K = JOINT[P]!, dx = J[0] - K[0], dy = J[1] - K[1], dz = J[2] - K[2];
      mul(world, w, world[q]!, world[q + 1]!, world[q + 2]!, world[q + 4]!, world[q + 5]!, world[q + 6]!, world[q + 8]!, world[q + 9]!, world[q + 10]!);
      world[w + 3] = world[q]! * dx + world[q + 1]! * dy + world[q + 2]! * dz + world[q + 3]!;
      world[w + 7] = world[q + 4]! * dx + world[q + 5]! * dy + world[q + 6]! * dz + world[q + 7]!;
      world[w + 11] = world[q + 8]! * dx + world[q + 9]! * dy + world[q + 10]! * dz + world[q + 11]!;
    }
    // Matriks kulit = tulang x kebalikan posisi istirahat, sekaligus skala dan letak di lapangan.
    const o = at + b * 12;
    for (let r = 0; r < 3; r++) {
      const m = w + r * 4, a0 = world[m]!, a1 = world[m + 1]!, a2 = world[m + 2]!;
      out[o + r * 4] = a0 * scale; out[o + r * 4 + 1] = a1 * scale; out[o + r * 4 + 2] = a2 * scale;
      out[o + r * 4 + 3] = (world[m + 3]! - a0 * J[0] - a1 * J[1] - a2 * J[2]) * scale + (r === 0 ? a.x : r === 2 ? -a.y : 0);
    }
  }
}
function mul(o: Float32Array, w: number, a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number): void {
  o[w] = a * L[0]! + b * L[3]! + c * L[6]!; o[w + 1] = a * L[1]! + b * L[4]! + c * L[7]!; o[w + 2] = a * L[2]! + b * L[5]! + c * L[8]!;
  o[w + 4] = d * L[0]! + e * L[3]! + f * L[6]!; o[w + 5] = d * L[1]! + e * L[4]! + f * L[7]!; o[w + 6] = d * L[2]! + e * L[5]! + f * L[8]!;
  o[w + 8] = g * L[0]! + h * L[3]! + i * L[6]!; o[w + 9] = g * L[1]! + h * L[4]! + i * L[7]!; o[w + 10] = g * L[2]! + h * L[5]! + i * L[8]!;
}
