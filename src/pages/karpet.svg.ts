// Karpet karier sebagai gambar diam, dipakai halaman tanpa JavaScript.
import type { APIRoute } from 'astro';
import data from '../data/career.json';
export const GET: APIRoute = () => {
  const jalur = { kosong: '', main: '', gol: '', terbaik: '' }; let angka = '';
  data.seasons.forEach((s, y) => {
    const log = new Map((s.log as number[][]).map((l) => [l[0]!, l])); angka += `<text x="13" y="${y * 10 + 7.6}">${s.n}</text>`;
    for (let m = 1; m <= 38; m++) { const l = log.get(m), k = !l ? 'kosong' : l[4] ? 'terbaik' : l[1]! > 0 ? 'gol' : 'main', d = k === 'main' || k === 'gol' ? 0.55 : 0.9; jalur[k] += `M${m * 10 + 10 + d} ${y * 10 + d}h${10 - d * 2}v${10 - d * 2}h-${10 - d * 2}z`; }
  });
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120"><g fill="#0b1730" font-family="Arial Narrow,Arial,sans-serif" font-weight="900" font-size="7" text-anchor="middle">${angka}</g><path fill="none" stroke="#b9c9e6" stroke-width=".4" d="${jalur.kosong}"/><path fill="#c9d7ef" d="${jalur.main}"/><path fill="#f97316" d="${jalur.gol}"/><path fill="#f5c542" stroke="#0b1730" stroke-width=".8" d="${jalur.terbaik}"/></svg>`, { headers: { 'content-type': 'image/svg+xml' } });
};
