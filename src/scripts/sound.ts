// Suara stadion yang disusun langsung di peramban: gumam penonton, sorakan, tepuk tangan, peluit, dan tendangan. Mati sampai pengunjung menyalakannya.
import { M } from '../stage/ticks';
let ac: AudioContext | null = null, master: GainNode | undefined, bed: GainNode, air: BiquadFilterNode, roar: GainNode, claps: GainNode, on = false, noise: AudioBuffer, hot = 0, last = -1, lastKick = 0, cheer = 0;
const kicks = (M.passes as unknown as number[][]).map((p) => p[0]!).concat((M.events as unknown as [number, string][]).filter((e) => e[1] === 'shot').map((e) => e[0])).sort((a, b) => a - b);
const rnd = (a: number, b: number): number => a + Math.random() * (b - a), pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)]!;
/** Dua resonansi utama rongga mulut untuk a, i, u, e, o. */
const VOWELS: [number, number][] = [[730, 1090], [310, 2200], [330, 720], [500, 1750], [560, 900]];

const SEC = 6;
/** Sambung detik terakhir ke detik pertama supaya bisa diulang tanpa terdengar putus. */
function seam(b: AudioBuffer): AudioBuffer { const f = b.sampleRate, end = SEC * f; for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i]! * Math.sqrt(k) + d[end + i]! * Math.sqrt(1 - k); } } return b; }
/** Racik satu lapisan suara di luar waktu nyata, jadi saat diputar bebannya cuma satu rekaman. */
async function cook(make: (o: OfflineAudioContext) => void): Promise<AudioBuffer> { const rate = 24000, o = new OfflineAudioContext(2, (SEC + 1) * rate, rate); make(o); return seam(await o.startRendering()); }
const band = (a: BaseAudioContext, hz: number, q: number, type: BiquadFilterType = 'bandpass'): BiquadFilterNode => { const f = a.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; return f; };
const level = (a: BaseAudioContext, v: number): GainNode => { const g = a.createGain(); g.gain.value = v; return g; };

/** Satu orang mengobrol: nada dasar, suku kata, dan vokal yang berganti. */
function talker(o: OfflineAudioContext): void {
  const s = o.createOscillator(), a = band(o, 500, 4), b = band(o, 1500, 6), g = level(o, 0), pan = o.createStereoPanner(), base = Math.random() < 0.72 ? rnd(92, 150) : rnd(170, 235), loud = rnd(0.25, 1) ** 2 * 0.5; s.type = 'sawtooth'; pan.pan.value = rnd(-0.9, 0.9);
  for (let t = rnd(0, 0.5); t < SEC + 0.8;) { const d = rnd(0.1, 0.25), v = pick(VOWELS); s.frequency.setValueAtTime(base * rnd(0.92, 1.22), t); s.frequency.linearRampToValueAtTime(base * rnd(0.84, 1.08), t + d); a.frequency.setValueAtTime(v[0], t); b.frequency.setValueAtTime(v[1], t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + d * 0.3); g.gain.linearRampToValueAtTime(0, t + d); t += d + (Math.random() < 0.18 ? rnd(0.25, 0.9) : rnd(0.01, 0.06)); }
  const hi = level(o, 0.35); s.connect(a).connect(g); s.connect(b).connect(hi).connect(g); g.connect(pan).connect(o.destination); s.start();
}
/** Satu orang bersorak: nada tinggi yang ditahan dan naik turun. */
function shouter(o: OfflineAudioContext): void {
  const s = o.createOscillator(), a = band(o, rnd(700, 900), 2.6), b = band(o, rnd(1150, 1700), 3.4), g = level(o, 0), hi = level(o, 0.7), pan = o.createStereoPanner(), base = rnd(185, 430), loud = rnd(0.3, 1) * 0.16; s.type = 'sawtooth'; pan.pan.value = rnd(-0.95, 0.95); let f = base; s.frequency.setValueAtTime(f, 0);
  for (let t = 0; t < SEC + 1;) { const d = rnd(0.35, 1); f = base * rnd(0.88, 1.14); s.frequency.linearRampToValueAtTime(f, t + d); g.gain.linearRampToValueAtTime(loud * (Math.random() < 0.2 ? 0.1 : rnd(0.6, 1)), t + d * 0.5); t += d; }
  s.connect(a).connect(g); s.connect(b).connect(hi).connect(g); g.connect(pan).connect(o.destination); s.start();
}
function applause(o: OfflineAudioContext): void {
  const n = Math.round(o.sampleRate * 0.03), one = o.createBuffer(1, n, o.sampleRate), d = one.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (o.sampleRate * 0.0035));
  const pans = [-0.8, -0.4, 0, 0.4, 0.8].map((p) => { const x = o.createStereoPanner(), f = band(o, rnd(1050, 1900), 1.1); x.pan.value = p; f.connect(x).connect(o.destination); return f; });
  for (let i = 0; i < 620; i++) { const s = o.createBufferSource(), g = level(o, rnd(0.25, 1) ** 2 * 0.5); s.buffer = one; s.playbackRate.value = rnd(0.7, 1.3); s.connect(g).connect(pick(pans)); s.start(rnd(0, SEC + 0.95)); }
}

function build(): void {
  const a = ac!, r = a.sampleRate; const out = (master = level(a, 0)), lim = a.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 10; lim.attack.value = 0.004; lim.release.value = 0.25; out.connect(lim).connect(a.destination);
  // Derau merah muda untuk ribuan orang yang terlalu jauh untuk terdengar satu per satu.
  noise = a.createBuffer(2, (SEC + 1) * r, r); for (let ch = 0; ch < 2; ch++) { const d = noise.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16; } } seam(noise);
  const loop = (b: AudioBuffer, rate: number, to: AudioNode, v: number, via: BiquadFilterNode | null = null): void => { const s = a.createBufferSource(), g = level(a, v); s.buffer = b; s.loop = true; s.loopEnd = SEC; s.playbackRate.value = rate; (via ? s.connect(via) : s).connect(g).connect(to); s.start(0, rnd(0, SEC - 0.5)); };
  air = band(a, 3200, 0.6, 'lowpass'); air.connect(out); bed = level(a, 0); bed.connect(band(a, 50, 0.7, 'highpass')).connect(air); roar = level(a, 0); roar.connect(out); claps = level(a, 0); claps.connect(out);
  loop(noise, 0.6, bed, 0.26, band(a, 170, 0.7, 'lowpass')); loop(noise, 0.9, bed, 0.3, band(a, 420, 0.5)); loop(noise, 1.1, bed, 0.17, band(a, 1100, 0.5)); loop(noise, 1.15, roar, 0.85, band(a, 850, 0.45)); loop(noise, 1.3, roar, 0.4, band(a, 2100, 0.6));
  // Gemuruh di atas langsung terdengar; suara orang menyusul begitu selesai diracik.
  void cook((o) => { for (let i = 0; i < 38; i++) talker(o); }).then((b) => { loop(b, 0.94, bed, 0.75); loop(b, 1.07, bed, 0.6); return cook((o) => { for (let i = 0; i < 30; i++) shouter(o); }); }).then((b) => { loop(b, 1, roar, 1); loop(b, 0.89, roar, 0.8); return cook(applause); }).then((b) => { loop(b, 1, claps, 0.5); loop(b, 0.87, claps, 0.45); });
  // Gelombang lambat supaya kerumunan terasa bernapas.
  for (const [hz, amt] of [[0.13, 0.035], [0.31, 0.02], [0.07, 0.03]] as const) { const o = a.createOscillator(), g = level(a, amt); o.frequency.value = hz; o.connect(g).connect(bed.gain); o.start(); }
}
function whistle(times: number[]): void {
  const a = ac!; let t = a.currentTime + 0.05; for (const d of times) { const g = level(a, 0), pea = a.createOscillator(), pg = level(a, 0.014); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.034, t + 0.02); g.gain.setValueAtTime(0.034, t + d - 0.04); g.gain.linearRampToValueAtTime(0, t + d); pea.frequency.value = 38; pea.connect(pg).connect(g.gain); pea.start(t); pea.stop(t + d); for (const f of [2310, 2742]) { const o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + d); } g.connect(master!); t += d + 0.12; }
}
function kick(v: number): void {
  const a = ac!, t = a.currentTime, o = a.createOscillator(), g = level(a, 0); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.09); g.gain.setValueAtTime(0.3 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g).connect(master!); o.start(t); o.stop(t + 0.18);
  const s = a.createBufferSource(), n = level(a, 0); s.buffer = noise; n.gain.setValueAtTime(0.2 * v, t); n.gain.exponentialRampToValueAtTime(0.001, t + 0.045); s.connect(band(a, 1500, 0.7, 'highpass')).connect(n).connect(master!); s.start(t, Math.random() * 2, 0.06);
}
/** `ctx` dibuat di dalam klik pengunjung, karena Safari hanya mengizinkan suara yang lahir dari sentuhan. */
export async function toggle(want: boolean, ctx: AudioContext): Promise<void> {
  on = want; ac = ctx; if (!master) { if (!want) return; build(); } if (want) await ac.resume();
  const g = master!.gain; g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(on ? 0.8 : 0, ac.currentTime, on ? 0.5 : 0.12); if (!on) setTimeout(() => { if (!on) void ac?.suspend(); }, 700);
}
document.addEventListener('visibilitychange', () => { if (ac && on) void (document.hidden ? ac.suspend() : ac.resume()); });

const FLAT = new Set(['karier', 'perjalanan', 'rencana', 'teknologi', 'taktik', 'statistik']), sent = new Map<AudioParam, number>();
/** Kirim nilai baru hanya kalau berubah, supaya antrean otomasinya tidak menumpuk tiap frame. */
const aim = (p: AudioParam, v: number, tau: number): void => { const old = sent.get(p); if (old !== undefined && Math.abs(old - v) <= Math.max(0.002, Math.abs(v) * 0.01)) return; sent.set(p, v); p.setTargetAtTime(v, ac!.currentTime, tau); };
/** Dipanggil tiap frame: suasana mengikuti babak, kejadian mengikuti waktu laga. */
export function update(ch: string, p: number, tick: number, goal: number, now: number): void {
  if (!ac || !on || !master) return; const still = ch === 'pikiran' && p > 0.03 && p < 0.74, quiet = FLAT.has(ch), end = ch === 'kredit' && p > 0.45 ? 1 : 0;
  aim(air.frequency, still ? 380 : quiet ? 900 : 3400, 0.25); aim(bed.gain, still ? 0.3 : quiet ? 0.09 : ch === 'awal' ? 0.24 : 0.2, 0.4);
  if (goal && !hot) cheer = 1; hot = goal; cheer *= goal ? 0.9985 : 0.985; const loud = Math.max(cheer, end * 0.5); aim(roar.gain, loud < 0.004 ? 0 : loud * 0.8, 0.12); aim(claps.gain, loud < 0.004 ? 0 : Math.max(cheer * 0.5, end * 0.75), 0.5);
  if (last >= 0 && tick > last && tick - last < 60 && !quiet && !still) {
    if (now - lastKick > 90 && kicks.some((k) => k > last && k <= tick)) { lastKick = now; kick(rnd(0.55, 1)); }
    if (last < 43 && tick >= 43) whistle([0.42]); if (last < 7245 && tick >= 7245) whistle([0.3, 0.7]); if (last < 15150 && tick >= 15150) whistle([0.32, 0.32, 1.1]);
  }
  last = tick;
}
