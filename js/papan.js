/* Papan 1-100, ular, tangga dan token. Semua lukisan ialah SVG dalam satu ruang koordinat 1000 x 1000. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const TANGGA = { 4: 22, 9: 31, 18: 39, 25: 47, 34: 55, 41: 63, 58: 79, 72: 94 };
  const ULAR = { 98: 78, 92: 71, 87: 56, 74: 53, 64: 42, 49: 28, 36: 15, 27: 7 };
  const WARNA_ULAR = [['#3fa34d', '#a8e06a'], ['#d6455d', '#ffc2a8'], ['#7a4fc2', '#d9b8ff'], ['#158a8a', '#8be8d3'], ['#c9367f', '#ffb8dc'], ['#2d6fc4', '#a9d6ff'], ['#4b8b1f', '#e6ec6b'], ['#b5471c', '#ffcf7a']];
  const s = (tag, a = {}, ...anak) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); e.append(...anak); return e; };
  const pusat = n => { const r = (n - 1) / 10 | 0, k = (n - 1) % 10; return { x: (r % 2 ? 9 - k : k) * 100 + 50, y: (9 - r) * 100 + 50 }; };

  // ---------- Haiwan (muka dalam bulatan jejari 50) ----------
  const mata = (x = 15, y = -4, r = 5) => `<g fill="#2a211c"><circle cx="${-x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y}" r="${r}"/></g><g fill="#fff"><circle cx="${-x + 1.6}" cy="${y - 1.7}" r="${r * .36}"/><circle cx="${x + 1.6}" cy="${y - 1.7}" r="${r * .36}"/></g>`;
  const senyum = (y = 18, w = 9, c = '#5a3522') => `<path d="M${-w} ${y}Q${-w / 2} ${y + 7} 0 ${y}Q${w / 2} ${y + 7} ${w} ${y}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
  const HAIWAN = {
    jip: ['Jip safari', `<path d="M-22-28H16L26-4H-22Z" fill="#cfeefa" stroke="#3c4a2c" stroke-width="4" stroke-linejoin="round"/><path d="M-2-28V-4" stroke="#3c4a2c" stroke-width="4"/><path d="M-27-31H20" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/><path d="M-36-6H30Q42-5 42 8V20H-38V0Q-38-6-36-6Z" fill="#f2a93b" stroke="#3c4a2c" stroke-width="4" stroke-linejoin="round"/><path d="M-30 2q8 9 14 1t13 2 14-1" stroke="#a8641a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="36" cy="5" r="4.5" fill="#fff7c9"/><g fill="#2f3130" stroke="#fff" stroke-width="3"><circle cx="-20" cy="22" r="12"/><circle cx="23" cy="22" r="12"/></g><g fill="#c9ccc6"><circle cx="-20" cy="22" r="4"/><circle cx="23" cy="22" r="4"/></g>`],
    singa: ['Singa', `<g fill="#b5611d">${Array.from({ length: 12 }, (_, i) => `<circle cx="${(33 * Math.cos(i * Math.PI / 6)).toFixed(1)}" cy="${(33 * Math.sin(i * Math.PI / 6)).toFixed(1)}" r="13"/>`).join('')}</g><circle r="31" fill="#ffc34d"/><ellipse cy="14" rx="15" ry="11" fill="#fff0cf"/><path d="M-6 6H6L0 13Z" fill="#6b3416" stroke="#6b3416" stroke-width="3" stroke-linejoin="round"/>${mata(13, -5)}${senyum(16, 8)}`],
    gajah: ['Gajah', `<g fill="#7f9bb8"><ellipse cx="-32" cy="-4" rx="17" ry="25"/><ellipse cx="32" cy="-4" rx="17" ry="25"/></g><g fill="#f4b9c4"><ellipse cx="-32" cy="-3" rx="10" ry="17"/><ellipse cx="32" cy="-3" rx="10" ry="17"/></g><ellipse cy="-6" rx="27" ry="29" fill="#9bb6d1"/><path d="M0 4Q-2 28 4 34Q12 40 17 32" fill="none" stroke="#7f9bb8" stroke-width="17" stroke-linecap="round"/><path d="M0 4Q-2 28 4 34Q12 40 17 32" fill="none" stroke="#9bb6d1" stroke-width="13" stroke-linecap="round"/><path d="M-6 17h10M-5 25h10" stroke="#7f9bb8" stroke-width="2.5" stroke-linecap="round"/>${mata(14, -8)}`],
    zirafah: ['Zirafah', `<g stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"><path d="M-10-28V-41M10-28V-41"/></g><g fill="#8a5a2b"><circle cx="-10" cy="-42" r="5.5"/><circle cx="10" cy="-42" r="5.5"/></g><g fill="#f3c04f"><ellipse cx="-31" cy="-16" rx="13" ry="7" transform="rotate(18 -31 -16)"/><ellipse cx="31" cy="-16" rx="13" ry="7" transform="rotate(-18 31 -16)"/><path d="M-24-20Q-22-34 0-34T24-20Q26 0 17 18Q14 38 0 38T-17 18Q-26 0-24-20Z"/></g><g fill="#b9742a"><path d="M-6-32h12l-2 9h-8zM-24-14l7 2-1 9-6-1zM24-14l-7 2 1 9 6-1z"/></g><ellipse cy="22" rx="20" ry="16" fill="#ffe6b0"/><g fill="#8a5a2b"><circle cx="-7" cy="17" r="2.6"/><circle cx="7" cy="17" r="2.6"/></g>${mata(13, -8)}${senyum(26, 8)}`],
    panda: ['Panda', `<g fill="#2b2f36"><circle cx="-27" cy="-27" r="13"/><circle cx="27" cy="-27" r="13"/></g><ellipse rx="38" ry="35" fill="#fff"/><g fill="#2b2f36"><ellipse cx="-16" cy="-3" rx="10" ry="13" transform="rotate(28 -16 -3)"/><ellipse cx="16" cy="-3" rx="10" ry="13" transform="rotate(-28 16 -3)"/></g><g fill="#fff"><circle cx="-15" cy="-4" r="5"/><circle cx="15" cy="-4" r="5"/></g><g fill="#15181c"><circle cx="-14" cy="-4" r="3"/><circle cx="14" cy="-4" r="3"/></g><ellipse cy="11" rx="6" ry="4.5" fill="#2b2f36"/>${senyum(18, 8, '#2b2f36')}<g fill="#ffc2c9"><circle cx="-26" cy="15" r="5"/><circle cx="26" cy="15" r="5"/></g>`],
    monyet: ['Monyet', `<g fill="#8b5232"><circle cx="-35" cy="-2" r="13"/><circle cx="35" cy="-2" r="13"/><circle r="34"/></g><g fill="#f6cfa0"><circle cx="-35" cy="-2" r="7"/><circle cx="35" cy="-2" r="7"/><circle cx="-11" cy="-7" r="14"/><circle cx="11" cy="-7" r="14"/><ellipse cy="14" rx="23" ry="17"/></g><path d="M-6-33Q0-46 8-38" fill="none" stroke="#8b5232" stroke-width="6" stroke-linecap="round"/>${mata(11, -6)}<g fill="#8b5232"><circle cx="-4" cy="7" r="2"/><circle cx="4" cy="7" r="2"/></g><path d="M-12 15Q0 29 12 15Z" fill="#a5333b"/>`],
    zebra: ['Zebra', `<g fill="#fff" stroke="#2b2f36" stroke-width="4"><ellipse cx="-23" cy="-30" rx="8" ry="14" transform="rotate(-20 -23 -30)"/><ellipse cx="23" cy="-30" rx="8" ry="14" transform="rotate(20 23 -30)"/></g><path d="M-26-18Q-22-34 0-34T26-18Q27 2 18 18Q16 38 0 38T-18 18Q-27 2-26-18Z" fill="#fff"/><path d="M-7-42Q0-48 7-42L5-22Q0-17-5-22Z" fill="#2b2f36"/><g stroke="#2b2f36" stroke-width="5" stroke-linecap="round"><path d="M-24-15l9 4M24-15l-9 4M-24 3l8 1M24 3l-8 1M-19-28l6 7M19-28l-6 7"/></g><ellipse cy="24" rx="19" ry="14" fill="#5c626c"/><g fill="#22252b"><circle cx="-7" cy="20" r="2.6"/><circle cx="7" cy="20" r="2.6"/></g>${mata(12, -4)}${senyum(27, 7, '#fff')}`],
    harimau: ['Harimau', `<g fill="#f07f22"><circle cx="-26" cy="-27" r="12"/><circle cx="26" cy="-27" r="12"/><ellipse rx="37" ry="34"/></g><g fill="#fff"><circle cx="-26" cy="-27" r="6"/><circle cx="26" cy="-27" r="6"/><ellipse cx="-10" cy="16" rx="14" ry="12"/><ellipse cx="10" cy="16" rx="14" ry="12"/></g><g stroke="#33241c" stroke-width="5" stroke-linecap="round"><path d="M0-32V-18M-10-30l2 9M10-30l-2 9M-35-3l10 2M35-3l-10 2M-33 11l9-1M33 11l-9-1"/></g><path d="M-6 6H6L0 13Z" fill="#c9446a" stroke="#c9446a" stroke-width="3" stroke-linejoin="round"/>${mata(15, -6)}${senyum(17, 8)}`],
    penguin: ['Penguin', `<ellipse rx="37" ry="38" fill="#27364d"/><path d="M0-14Q-10-26-20-18T-26 8Q-22 32 0 33T26 8Q30-10 20-18T0-14Z" fill="#fff"/>${mata(13, -5)}<path d="M-10 6Q0 0 10 6L0 17Z" fill="#ffab2e" stroke="#ffab2e" stroke-width="3" stroke-linejoin="round"/><g fill="#ffc2c9"><circle cx="-19" cy="11" r="5"/><circle cx="19" cy="11" r="5"/></g>`]
  };
  const muka = (k, warna) => (warna ? `<circle r="49" fill="${warna}" stroke="#fff" stroke-width="5"/><circle r="41" fill="#fffdf4"/><g transform="scale(.78)">` : '<g>') + HAIWAN[k][1] + '</g>';
  // Gambar kecil token untuk panel dan dialog
  function lencana(k, warna, kelas = '') { const e = s('svg', { viewBox: '-54 -54 108 108', class: 'lencana ' + kelas, 'aria-hidden': 'true' }); e.innerHTML = muka(k, warna); return e; }

  // ---------- Ular ----------
  function binaUlar(dari, ke, i) {
    const A = pusat(dari), B = pusat(ke), L = Math.hypot(B.x - A.x, B.y - A.y), nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L, gel = Math.max(1.5, Math.round(L / 95) / 2), [gelap, cerah] = WARNA_ULAR[i], arah = i % 2 ? -1 : 1;
    const titik = (t, f = 0) => { const o = arah * 24 * Math.sin(2 * Math.PI * gel * t + f) * Math.min(1, t * 5, (1 - t) * 5); return { x: A.x + (B.x - A.x) * t + nx * o, y: A.y + (B.y - A.y) * t + ny * o }; };
    const badan = s('path', { fill: gelap, stroke: '#24301f', 'stroke-width': 3, 'stroke-linejoin': 'round' }), corak = s('g', { fill: cerah }), kepala = s('g');
    const N = Math.round(L / 27); for (let k = 0; k < N; k++) corak.append(s('ellipse'));
    kepala.innerHTML = `<path d="M22 0h14l7-5M36 0l7 5" fill="none" stroke="#e23b4e" stroke-width="3.5" stroke-linecap="round" class="lidah"/><path d="M-20-10Q-6-23 11-17Q27-12 27 0T11 17Q-6 23-20 10Z" fill="${gelap}" stroke="#24301f" stroke-width="3"/><ellipse cx="-6" rx="7" ry="6" fill="${cerah}"/><g fill="#fff" stroke="#24301f" stroke-width="2"><circle cx="8" cy="-11" r="7.5"/><circle cx="8" cy="11" r="7.5"/></g><g fill="#1c1c1c"><circle cx="10.5" cy="-11" r="3.6"/><circle cx="10.5" cy="11" r="3.6"/></g>`;
    const el = s('g', { class: 'ular' }, badan, corak, kepala);
    function lukis(f = 0) {
      const kiri = [], kanan = [], n = 60;
      for (let k = 0; k <= n; k++) {
        const t = k / n, p = titik(t, f), q = titik(Math.min(1, t + .01), f), r = titik(Math.max(0, t - .01), f), d = Math.hypot(q.x - r.x, q.y - r.y) || 1, w = t < .62 ? 12.5 : 12.5 - 10.5 * (t - .62) / .38;
        kiri.push(`${(p.x - (q.y - r.y) / d * w).toFixed(1)} ${(p.y + (q.x - r.x) / d * w).toFixed(1)}`); kanan.unshift(`${(p.x + (q.y - r.y) / d * w).toFixed(1)} ${(p.y - (q.x - r.x) / d * w).toFixed(1)}`);
      }
      badan.setAttribute('d', 'M' + kiri.concat(kanan).join('L') + 'Z');
      [...corak.children].forEach((e, k) => { const t = (k + 1.1) / (N + .6), p = titik(t, f), q = titik(t + .01, f), z = t < .62 ? 1 : 1 - .75 * (t - .62) / .38; e.setAttribute('rx', 7 * z); e.setAttribute('ry', 5 * z); e.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(Math.atan2(q.y - p.y, q.x - p.x) * 57.3).toFixed(1)})`); });
      const h = titik(0, f), g = titik(.05, f); kepala.setAttribute('transform', `translate(${h.x} ${h.y}) rotate(${(Math.atan2(h.y - g.y, h.x - g.x) * 57.3).toFixed(1)})`);
    }
    lukis(); return { el, titik, lukis, L };
  }
  function binaTangga(dari, ke) {
    const A = pusat(dari), B = pusat(ke), L = Math.hypot(B.x - A.x, B.y - A.y), sudut = Math.atan2(B.y - A.y, B.x - A.x) * 57.3, el = s('g', { class: 'tangga' }), g = s('g', { transform: `translate(${A.x} ${A.y}) rotate(${sudut})` });
    const garis = (d, w, c) => s('path', { d, stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', fill: 'none' });
    let anak = ''; const n = Math.round((L - 20) / 27); for (let k = 0; k <= n; k++) anak += `M${10 + (L - 20) * k / n} -14V14`;
    const tepi = `M-8 -16H${L + 8}M-8 16H${L + 8}`;
    g.append(garis(anak, 11, '#5b3413'), garis(tepi, 13, '#5b3413'), garis(anak, 6, '#ffd98a'), garis(tepi, 7.5, '#f3a83c')); el.append(g);
    return { el, titik: t => ({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t }), L };
  }

  // ---------- Papan ----------
  const ringkas = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const animasi = (ms, fn) => new Promise(siap => { const mula = performance.now(); const f = t => { const p = Math.max(0, Math.min(1, (t - mula) / ms)); fn(p); p < 1 ? requestAnimationFrame(f) : siap(); }; requestAnimationFrame(f); });
  class Papan {
    constructor(svg) {
      this.svg = svg; svg.setAttribute('viewBox', '-36 -36 1072 1072'); this.jalan = {}; this.token = [];
      const petak = s('g'), nombor = s('g', { class: 'nombor' }), T = s('g'), U = s('g'); this.kesan = s('g'); this.lapis = s('g');
      const C = ['#c9ecb4', '#fff4b8', '#bfe6f7', '#ffd9b0', '#fffdf4'];
      for (let n = 1; n <= 100; n++) {
        const { x, y } = pusat(n), k = (x - 50) / 100, b = (y - 50) / 100;
        petak.append(s('rect', { x: x - 50, y: y - 50, width: 100, height: 100, fill: n === 1 ? '#8fdc7a' : n === 100 ? '#ffd34d' : C[(k + b * 2) % 5] }));
        const t = s('text', { x: x - 44, y: y - 19 }); t.textContent = n; nombor.append(t);
      }
      const hiasan = s('g');
      // Petak 1: pintu zoo. Petak 100: trofi.
      hiasan.innerHTML = `<g transform="translate(50 950)"><path d="M-30 44V4M30 44V4" stroke="#7a4a1f" stroke-width="9" stroke-linecap="round"/><path d="M-40 6Q0-26 40 6" fill="none" stroke="#a5672c" stroke-width="11" stroke-linecap="round"/><path d="M-19 44V20M-7 44V16M7 44V16M19 44V20" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
        <g transform="translate(62 50) scale(.82)"><path d="M-21-22h42v12q0 22-21 24t-21-24zM-6 13h12v13h-12zM-17 26h34v10h-34z" fill="#f59a0b" stroke="#8a4b00" stroke-width="3.5" stroke-linejoin="round"/><path d="M-21-15h-11q0 19 15 20M21-15h11q0 19-15 20" fill="none" stroke="#8a4b00" stroke-width="4"/><path d="m0-16 3.5 7 8 1-6 5 2 8-7.5-4-7.5 4 2-8-6-5 8-1z" fill="#fff6cf"/></g>`;
      for (const [a, b] of Object.entries(TANGGA)) { const o = this.jalan[a] = binaTangga(+a, b); T.append(o.el); }
      Object.entries(ULAR).forEach(([a, b], i) => { const o = this.jalan[a] = binaUlar(+a, b, i); U.append(o.el); });
      const kata = (x, y, t) => { const e = s('text', { x, y, class: 'tanda-petak' }); e.textContent = t; return e; };
      svg.append(s('rect', { x: -36, y: -36, width: 1072, height: 1072, rx: 34, fill: '#6b3f1a' }), s('rect', { x: -28, y: -28, width: 1056, height: 1056, rx: 28, fill: '#a8692f' }),
        s('path', { d: 'M-14-19H1014M-14 1019H1014M-19-10V1010M1019-10V1010', stroke: '#c98a48', 'stroke-width': 4, 'stroke-linecap': 'round' }),
        petak, s('path', { d: Array.from({ length: 11 }, (_, i) => `M0 ${i * 100}H1000M${i * 100} 0V1000`).join(''), stroke: '#fff', 'stroke-width': 4 }),
        hiasan, T, U, nombor, this.tMula = kata(92, 922, 'START'), this.tTamat = kata(96, 89, 'FINISH'), this.kesan, this.lapis);
    }
    label(mula, tamat) { this.tMula.textContent = mula; this.tTamat.textContent = tamat; }
    pasang(pemain) {
      this.lapis.replaceChildren(); this.kesan.replaceChildren();
      this.token = pemain.map((p, i) => { const g = s('g', { class: 'token' }), dalam = s('g'); dalam.innerHTML = '<ellipse cy="50" rx="34" ry="8" fill="#0003"/>' + muka(p.token, p.warna); g.append(dalam); this.lapis.append(g); return { g, dalam, petak: p.petak || 1, x: 0, y: 0, z: 1, i }; });
      this.token.forEach(t => this.letak(t, this.tempat(t)));
    }
    // Token yang berkongsi petak disusun bersebelahan
    tempat(t) {
      const S = this.token.filter(o => o.petak === t.petak), n = S.length, k = S.indexOf(t), { x, y } = pusat(t.petak);
      if (n === 1) return { x: x + 13, y: y + 13, z: .64 };
      if (n === 2) return { x: x + (k ? 23 : -23), y: y + (k ? 20 : 2), z: .52 };
      const lajur = n > 4 ? 3 : 2; return { x: x + (k % lajur - (lajur - 1) / 2) * (lajur === 3 ? 32 : 42), y: y + 8 + ((k / lajur | 0) - .5) * 40, z: lajur === 3 ? .35 : .42 };
    }
    letak(t, p, lif = 0) { Object.assign(t, { x: p.x, y: p.y, z: p.z }); t.g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y - lif).toFixed(1)}) scale(${p.z.toFixed(3)})`); }
    aktif(i) { this.token.forEach(t => t.g.classList.toggle('kini', t.i === i)); if (this.token[i]) this.lapis.append(this.token[i].g); }
    susun(kecuali) { return Promise.all(this.token.filter(t => t !== kecuali).map(t => this.gerak(t, this.tempat(t), 180))); }
    gerak(t, ke, ms, lif = 0) { const a = { x: t.x, y: t.y, z: t.z }; if (Math.hypot(a.x - ke.x, a.y - ke.y) < 1 && Math.abs(a.z - ke.z) < .01) return Promise.resolve(); return animasi(ms, p => this.letak(t, { x: a.x + (ke.x - a.x) * p, y: a.y + (ke.y - a.y) * p, z: a.z + (ke.z - a.z) * p }, lif * Math.sin(Math.PI * p))); }
    async langkah(i, n, bunyi) {
      const t = this.token[i];
      for (let k = 0; k < n; k++) {
        t.petak++; const c = pusat(t.petak); if (!k) this.susun(t);
        await this.gerak(t, { x: c.x + 13, y: c.y + 13, z: .64 }, 270, 34); bunyi(k); await new Promise(r => setTimeout(r, 90));
      }
      await Promise.all([this.susun(t), this.gerak(t, this.tempat(t), 160)]);
    }
    async lalu(i, bunyi) {
      const t = this.token[i], asal = t.petak, o = this.jalan[asal], naik = !!TANGGA[asal], ke = TANGGA[asal] || ULAR[asal]; if (!o) return;
      o.el.classList.add('nyala');
      if (naik || ringkas()) await new Promise(r => setTimeout(r, 750)); else await animasi(850, p => o.lukis(Math.sin(p * Math.PI * 6) * 1.1));
      bunyi(naik); t.petak = ke; this.susun(t);
      const z = t.z; let akhir = -1;
      await animasi(naik ? 1300 : 1500, p => {
        const q = naik ? p : p * p * (3 - 2 * p), a = o.titik(q); this.letak(t, { x: a.x, y: a.y, z: z + (.7 - z) * Math.min(1, p * 4) }); if (!naik) t.dalam.setAttribute('transform', `rotate(${(Math.sin(p * 20) * 22 * (1 - p)).toFixed(1)})`);
        const langkah = p * 9 | 0; if (langkah !== akhir) { akhir = langkah; this.percik(a.x, a.y, naik); }
      });
      t.dalam.removeAttribute('transform'); if (!naik) o.lukis(); o.el.classList.remove('nyala');
      await this.gerak(t, this.tempat(t), 180);
    }
    percik(x, y, naik, n = 3) {
      if (ringkas()) return;
      for (let k = 0; k < n; k++) {
        const e = naik ? s('path', { d: 'm0-13 3.6 8.5 9.4.8-7.1 6 2.2 9.2-8.1-5-8.1 5 2.2-9.2-7.1-6 9.4-.8z', fill: k % 2 ? '#fff' : '#ffc41f', stroke: '#c97b00', 'stroke-width': 1.5 }) : s('circle', { r: 7, fill: '#fff', opacity: .85 });
        e.setAttribute('transform', `translate(${x} ${y})`); this.kesan.append(e); const a = Math.random() * 6.3, d = 30 + Math.random() * 45;
        animasi(700, p => { e.setAttribute('transform', `translate(${x + Math.cos(a) * d * p} ${y + Math.sin(a) * d * p}) scale(${1 - p}) rotate(${p * 180})`); }).then(() => e.remove());
      }
    }
  }
  window.Zoo = { Papan, HAIWAN, lencana, TANGGA, ULAR, WARNA_ULAR, pusat };
})();
