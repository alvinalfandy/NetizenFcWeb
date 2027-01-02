// Mengenali komputer tanpa kartu grafis. Di sana WebGL tetap menyala, tapi setiap titik dihitung prosesor dan halaman macet puluhan detik.
// `failIfMajorPerformanceCaveat` tidak cukup: sebagian peramban tetap memberi kanvas, jadi yang dibaca nama penggambarnya.
export const LUNAK = /swiftshader|llvmpipe|softpipe|swrast|software|basic render/i;

/** Nama penggambar WebGL, atau kosong kalau WebGL tidak bisa dibuka. */
export function penggambar(kanvas: HTMLCanvasElement | OffscreenCanvas): string {
  const g = kanvas.getContext('webgl2') as WebGL2RenderingContext | null; if (!g) return '';
  const x = g.getExtension('WEBGL_debug_renderer_info'), nama = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return nama;
}
