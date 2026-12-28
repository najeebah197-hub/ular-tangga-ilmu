/* Tekstur prosedural: semua peta (warna, ketinggian, normal, kekasaran, alfa, aliran) dijana daripada hingar, tiada fail imej */
import * as THREE from 'three';

// ---------- Hingar nilai yang boleh dijubin ----------
const G = new Float32Array(65536); { let s = 12345; for (let i = 0; i < G.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; G[i] = s / 0x7fffffff; } }
const L = (a, b, t) => a + (b - a) * t, licin = t => t * t * (3 - 2 * t), jepit = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export function hingar(x, y, p = 256, benih = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = licin(x - xi), v = licin(y - yi), m = n => ((n % p) + p) % p, g = (a, b) => G[((m(a) * 251 + benih * 97) ^ (m(b) * 6151 + benih * 13)) & 65535];
  return L(L(g(xi, yi), g(xi + 1, yi), u), L(g(xi, yi + 1), g(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, okt = 5, p = 256, benih = 0) { let s = 0, a = .5, n = 0; for (let i = 0; i < okt; i++) { s += a * hingar(x, y, p, benih + i); n += a; x *= 2; y *= 2; p *= 2; a *= .5; } return s / n; }

// ---------- Pembantu ----------
export const kanvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function tekstur(c, { warna = false, ulang, aniso = 8 } = {}) { const t = new THREE.CanvasTexture(c); if (warna) t.colorSpace = THREE.SRGBColorSpace; if (ulang) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...ulang); } t.anisotropy = aniso; return t; }
// Topeng alfa: piksel lutsinar diberi warna purata supaya tepi daun tidak menjadi hitam pada mipmap
export function teksturAlfa(c) {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, o = new Uint8Array(d.length), r = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { for (let k = 0; k < 3; k++) r[k] += d[i + k]; n++; }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (j * w + i) * 4, b = ((h - 1 - j) * w + i) * 4; for (let k = 0; k < 3; k++) o[b + k] = d[a + 3] > 200 ? d[a + k] : r[k] / n; o[b + 3] = d[a + 3]; }
  const t = new THREE.DataTexture(o, w, h); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function lukis(w, h, fn) { const c = kanvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h), o = [0, 0, 0, 255]; for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { o[3] = 255; fn(i, j, o); d.data[k] = o[0]; d.data[k + 1] = o[1]; d.data[k + 2] = o[2]; d.data[k + 3] = o[3]; } x.putImageData(d, 0, 0); return c; }
// Normal map daripada peta ketinggian (penapis Sobel ringkas)
export function normalDari(H, w, h, kuat, jubin = true) {
  const a = (i, j) => jubin ? H[((j + h) % h) * w + (i + w) % w] : H[jepit(j, 0, h - 1) * w + jepit(i, 0, w - 1)];
  return lukis(w, h, (i, j, o) => { const x = (a(i - 1, j) - a(i + 1, j)) * kuat, y = (a(i, j + 1) - a(i, j - 1)) * kuat, l = 127.5 / Math.hypot(x, y, 1); o[0] = 127.5 + x * l; o[1] = 127.5 + y * l; o[2] = 127.5 + l; });
}
const kelabu = (H, w, h, fn = v => v) => lukis(w, h, (i, j, o) => { o[0] = o[1] = o[2] = 255 * jepit(fn(H[j * w + i])); });
const campur = (a, b, t, o) => { t = jepit(t); for (let i = 0; i < 3; i++) o[i] = L(a[i], b[i], t); };

// ---------- Kayu: urat, ira dan lekuk ----------
export function kayu(w = 512, h = 256) {
  const H = new Float32Array(w * h), U = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i / w, y = j / h, bengkok = fbm(x * 4, y * 4, 3, 4) * 1.2, urat = Math.abs(Math.sin((y * 9 + bengkok) * Math.PI)), halus = fbm(x * 8, y * 96, 3, 8, 7);
    U[j * w + i] = urat * .55 + halus * .45; H[j * w + i] = .6 * U[j * w + i] + .4 * halus;
  }
  const c = lukis(w, h, (i, j, o) => campur([104, 58, 24], [205, 138, 74], U[j * w + i] * 1.15 - .05, o));
  return { map: c, normal: normalDari(H, w, h, 3.2), kasar: kelabu(H, w, h, v => .86 - v * .42), tinggi: kelabu(H, w, h) };
}
// ---------- Tanah berumput ----------
export function rumput(n = 512) {
  const H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = .55 * fbm(i / n * 24, j / n * 24, 4, 24, 3) + .45 * fbm(i / n * 5, j / n * 5, 3, 5, 11);
  return { map: lukis(n, n, (i, j, o) => { const v = H[j * n + i], t = fbm(i / n * 6, j / n * 6, 3, 6, 21); campur([62, 112, 42], [142, 186, 78], (v - .28) * 2.1, o); if (t > .62) { const k = Math.min(.5, (t - .62) * 4); o[0] = L(o[0], 176, k); o[1] = L(o[1], 172, k); o[2] = L(o[2], 88, k); } }), normal: normalDari(H, n, n, 5), kasar: kelabu(H, n, n, v => .98 - v * .2) };
}
// ---------- Sisik ular ----------
export function sisik(n = 256) {
  const H = new Float32Array(n * n), s = 8;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let m = 9; const x = i / n * s, y = j / n * s; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const r = Math.floor(y) + b, cx = Math.floor(x) + a + .5 + (((r % 2) + 2) % 2) * .5 - .25, cy = r + .5; m = Math.min(m, Math.hypot((x - cx) * .95, (y - cy) * 1.1)); }
    H[j * n + i] = jepit(1 - m * 1.35) ** .6;
  }
  return { normal: normalDari(H, n, n, 7), kasar: kelabu(H, n, n, v => .62 - v * .32) };
}
// Corak badan ular: belang berlian di belakang, perut cerah
export function corakUlar(gelap, cerah, w = 256, h = 128) {
  const A = new THREE.Color(gelap), B = new THREE.Color(cerah), a = [A.r, A.g, A.b], b = [B.r, B.g, B.b]; const s = v => 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); const ga = a.map(s), gb = b.map(s), gg = ga.map(v => v * .55);
  return lukis(w, h, (i, j, o) => { const x = (i / w * 2) % 1, y = j / h, d = Math.abs(x - .5) * 2 + Math.abs(y - .25) * 5.2, bising = fbm(i / w * 16, j / h * 8, 3, 8) * .35; campur(ga, gg, bising * 1.6, o); const t = [o[0], o[1], o[2]]; if (d < .62) campur(gb, t, bising, o); else if (d < .85) campur(gg, t, .25, o); const p = Math.abs(y - .75); if (p < .17) campur(o.slice(0, 3), gb, (.17 - p) * 7, o); });
}
// ---------- Topeng alfa: gugusan daun dan bilah rumput ----------
export function daun(n = 256) {
  const c = kanvas(n), x = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * n * .36, p = n * (.085 + r() * .05), t = 175 + r() * 80 | 0; x.save(); x.translate(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d); x.rotate(a + (r() - .5) * 1.6);
    x.fillStyle = `rgb(${t},${t},${t * .92 | 0})`; x.beginPath(); x.moveTo(-p, 0); x.quadraticCurveTo(0, -p * .75, p, 0); x.quadraticCurveTo(0, p * .75, -p, 0); x.fill(); x.strokeStyle = 'rgba(60,70,40,.45)'; x.lineWidth = n / 170; x.beginPath(); x.moveTo(-p, 0); x.lineTo(p, 0); x.stroke(); x.restore();
  }
  return c;
}
export function bilah(n = 128) {
  const c = kanvas(n), x = c.getContext('2d'); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 15; i++) { const a = n * (.12 + .76 * r()), t = n * (.3 + r() * .62), b = (r() - .5) * n * .42, l = n * .034, g = x.createLinearGradient(0, n, 0, n - t); g.addColorStop(0, '#2f5e22'); g.addColorStop(1, r() > .5 ? '#a8d25e' : '#7fbb48'); x.fillStyle = g; x.beginPath(); x.moveTo(a - l, n); x.quadraticCurveTo(a, n - t * .6, a + b, n - t); x.quadraticCurveTo(a + l, n - t * .5, a + l, n); x.fill(); }
  return c;
}
export function bunga(n = 64) { const c = kanvas(n), x = c.getContext('2d'); x.translate(n / 2, n / 2); x.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.ellipse(0, -n * .26, n * .13, n * .2, 0, 0, 7); x.fill(); } x.fillStyle = '#ffc21a'; x.beginPath(); x.arc(0, 0, n * .13, 0, 7); x.fill(); return c; }
export function kepak(n = 64) { const c = kanvas(n), x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(n * .55, n * .34, n * .42, n * .26, -.5, 0, 7); x.ellipse(n * .45, n * .72, n * .3, n * .22, .5, 0, 7); x.fill(); x.fillStyle = 'rgba(20,20,40,.75)'; for (const [a, b, r] of [[.82, .2, .07], [.7, .42, .05], [.6, .8, .06]]) { x.beginPath(); x.arc(n * a, n * b, n * r, 0, 7); x.fill(); } return c; }
// ---------- Air: peta aliran (arah arus dalam R,G) dan riak ----------
export const aliran = (n = 128) => lukis(n, n, (i, j, o) => { const x = i / n * 2 - 1, y = j / n * 2 - 1, r = Math.hypot(x, y) + .001, e = .04, f = (a, b) => fbm(a * 3 + 5, b * 3 + 5, 3), k = .55 * (1 - Math.min(1, r * .8)); const u = -y / r * k + (f(x, y + e) - f(x, y - e)) * 2.2, v = x / r * k - (f(x + e, y) - f(x - e, y)) * 2.2; o[0] = 127.5 + 127.5 * jepit(u, -1, 1); o[1] = 127.5 + 127.5 * jepit(v, -1, 1); o[2] = 0; });
export function riak(n = 256) { const H = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = 1 - Math.abs(fbm(i / n * 6, j / n * 6, 4, 6, 31) * 2 - 1); return normalDari(H, n, n, 3.5); }
export function lembut(n = 128) { const c = kanvas(n), x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); return c; }

// ---------- Permukaan papan: jubin 10 x 10, nombor, lurah ----------
export function papan(n, nombor, mula, tamat) {
  const p = n / 10, c = kanvas(n), x = c.getContext('2d'), C = ['#74bd4e', '#f7c53c', '#58b1e2', '#f58f45', '#f6e0ae'];
  for (let i = 1; i <= 100; i++) { const q = Zoo.pusat(i), a = (q.x - 50) / 100, b = (q.y - 50) / 100; x.fillStyle = i === 1 ? '#7fd268' : i === 100 ? '#ffc72e' : C[(a + b * 2) % 5]; x.fillRect(a * p, b * p, p, p); }
  // Bintik dan calar halus supaya jubin kelihatan seperti kayu bercat
  const bn = 512, bt = lukis(bn, bn, (i, j, o) => { const v = fbm(i / bn * 40, j / bn * 40, 4, 40, 5) * .6 + fbm(i / bn * 12, j / bn * 90, 3, 12, 9) * .4; o[0] = o[1] = o[2] = v > .5 ? 255 : 70; o[3] = Math.min(1, Math.abs(v - .5) * 1.1) * 60; });
  x.drawImage(bt, 0, 0, n, n);
  const m = document.createElement('canvas'); m.width = m.height = 1024; const y = m.getContext('2d'), k = 1024 / 10; y.fillStyle = '#5a5a5a'; y.fillRect(0, 0, 1024, 1024);
  for (let b = 0; b < 10; b++) for (let a = 0; a < 10; a++) for (const [t, g] of [[2.5, '#9a9a9a'], [4, '#c8c8c8'], [6, '#d8d8d8']]) { y.fillStyle = g; y.beginPath(); y.roundRect(a * k + t, b * k + t, k - 2 * t, k - 2 * t, 9); y.fill(); }
  x.strokeStyle = '#fffaf0'; x.lineWidth = n * .0042; for (let i = 0; i <= 10; i++) { x.beginPath(); x.moveTo(0, i * p); x.lineTo(n, i * p); x.moveTo(i * p, 0); x.lineTo(i * p, n); x.stroke(); }
  const tulis = (t, a, b, s, isi) => { x.font = `700 ${s}px Fredoka, Cairo, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = s * .2; x.strokeStyle = '#fffdf4'; x.strokeText(t, a, b); x.fillStyle = isi; x.fillText(t, a, b); };
  const ukir = (t, a, b, s) => { y.font = `700 ${s}px Fredoka, Cairo, sans-serif`; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillStyle = '#f6f6f6'; y.fillText(t, a, b); };
  for (let i = 1; i <= 100; i++) { const q = Zoo.pusat(i), o = nombor[i]; const a = q.x / 100 + o.x, b = q.y / 100 + o.y; tulis(i, a * p, b * p, p * .4, '#1c2a20'); ukir(i, a * k, b * k, k * .4); }
  tulis(mula, .5 * p, 9.86 * p, p * .17, '#14532d'); tulis(tamat, .55 * p, .86 * p, p * .17, '#7a3b00');
  const d = y.getImageData(0, 0, 1024, 1024).data, H = new Float32Array(1024 * 1024); for (let i = 0; i < H.length; i++) H[i] = d[i * 4] / 255;
  return { map: c, normal: normalDari(H, 1024, 1024, 2.4, false), kasar: lukis(1024, 1024, (i, j, o) => { const v = H[j * 1024 + i]; o[0] = o[1] = o[2] = 255 * jepit((v < .5 ? .85 : v > .92 ? .22 : .42) + (fbm(i / 1024 * 30, j / 1024 * 30, 2, 30, 2) - .5) * .28); }) };
}
