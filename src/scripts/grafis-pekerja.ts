// Dijalankan sebagai pekerja terpisah: membuka WebGL bisa menahan utas ratusan milidetik, dan di sini halaman tidak ikut tertahan.
import { penggambar } from './grafis';
let nama = ''; try { nama = penggambar(new OffscreenCanvas(1, 1)); } catch { /* WebGL tidak tersedia di pekerja */ }
postMessage(nama);
