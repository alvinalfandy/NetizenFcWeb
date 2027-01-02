import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, type Texture, Vector3 } from 'three';
import { lerp, rest, rgb, rng } from './math';
export * from './math';

export const v3 = (h: string): Vector3 => new Vector3(...rgb(h));
export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, { repeat = false, aniso = 4, mips = true } = {}): CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.anisotropy = aniso; t.minFilter = mips ? LinearMipmapLinearFilter : LinearFilter; t.generateMipmaps = mips;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
/** Bising halus yang bisa disambung ke segala arah, dipakai rumput. Dihitung per jalur supaya halaman tetap menanggapi. */
export async function noiseTexture(size = 256): Promise<Texture> {
  const r = rng(7), make = (n: number): Float32Array => Float32Array.from({ length: n * n }, () => r());
  const oct = [4, 8, 16, 32, 64, 128].map((n) => [n, make(n)] as const);
  const im = new ImageData(size, size);
  for (let y = 0; y < size; y++) {
    if (y % 32 === 0) await rest();
    for (let x = 0; x < size; x++) {
      let lo = 0, hi = 0;
      oct.forEach(([n, a], k) => { const fx = (x / size) * n, fy = (y / size) * n, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, uu = u * u * (3 - 2 * u), vv = v * v * (3 - 2 * v), g = (i: number, j: number): number => a[(j % n) * n + (i % n)]!; const s = lerp(lerp(g(x0, y0), g(x0 + 1, y0), uu), lerp(g(x0, y0 + 1), g(x0 + 1, y0 + 1), uu), vv); if (k < 3) lo += s / 3; else hi += s / 3; });
      const i = (y * size + x) * 4; im.data[i] = lo * 255; im.data[i + 1] = hi * 255; im.data[i + 2] = r() * 255; im.data[i + 3] = 255;
    }
  }
  return canvasTexture(size, size, (c) => c.putImageData(im, 0, 0), { repeat: true, aniso: 8 });
}
