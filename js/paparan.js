/* Memilih paparan papan: 3D (tinggi atau sederhana) atau 2D ringan. Permainan hanya bercakap dengan Paparan. */
(() => {
  const ARAS = { ringan3: 0, sederhana: 1, tinggi: 2 };
  // Mod automatik: 3D hanya jika ada kad grafik sebenar
  function kemampuan() {
    try {
      const g = document.createElement('canvas').getContext('webgl2'); if (!g) return -1;
      const e = g.getExtension('WEBGL_debug_renderer_info'), nama = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext();
      if (/swiftshader|llvmpipe|software|basic render/i.test(nama) || (navigator.deviceMemory || 8) < 4) return -1;
      return matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 4) <= 4 ? 1 : 2;
    } catch { return -1; }
  }
  class Paparan {
    constructor(svg, bingkai) { this.dua = this.kini = new Zoo.Papan(svg); this.bingkai = bingkai; this.tiga = null; this.pemain = []; this.giliran = -1; this.kerja = 0; this.no = 0; this.sinema = true; this.status = () => {}; }
    async pilih(mod) {
      const no = ++this.no, auto = !(mod in ARAS) && mod !== '2d', aras = mod === '2d' ? -1 : auto ? kemampuan() : ARAS[mod];
      if (aras < 0) { this.status(''); return this.keDua(); }
      if (this.tiga) { this.tiga.automatik = auto; if (!auto || aras < this.tiga.aras) this.tiga.tukarAras(aras); return; }
      this.status('muat'); const c = document.createElement('canvas'); c.id = 'kanvas3d'; c.setAttribute('aria-hidden', 'true'); document.body.prepend(c);
      try {
        const { Papan3D } = await import('./3d/dunia.js?v=4'), p = await Papan3D.bina(c, this.bingkai, this.dua, { aras, automatik: auto, gagal: s => this.gagal(s) });
        while (this.kerja) await new Promise(r => setTimeout(r, 120));
        if (no !== this.no) { p.buang(); c.remove(); return; }
        p.rehat = this.rehat; p.label(...(this.teks || ['START', 'FINISH'])); this.tiga = p; this.guna(p); document.body.classList.add('tiga'); p.pandang(this.sinema); if (this.sinema) p.sinema = 1; this.status('');
      } catch (e) { console.warn('3D tidak dapat dimuatkan', e); c.remove(); if (no === this.no) this.status('gagal'); }
    }
    guna(p) { const petak = this.kini.token.map(t => t.petak); this.kini = p; p.pasang(this.pemain.map((x, i) => ({ ...x, petak: petak[i] || 1 }))); p.aktif(this.giliran); }
    async keDua() { const p = this.tiga; if (!p) return; while (this.kerja) await new Promise(r => setTimeout(r, 120)); if (this.tiga !== p) return; this.guna(this.dua); this.tiga = null; document.body.classList.remove('tiga'); p.buang(); p.kanvas.remove(); }
    gagal(sebab) { if (this.jatuh) return; this.jatuh = true; this.keDua().then(() => { this.jatuh = false; this.status(sebab === 'perlahan' ? 'perlahan' : 'gagal'); }); }
    pandang(s) { this.sinema = s; this.tiga?.pandang(s); }
    raikan() { this.tiga?.raikan(); }
    label(a, b) { this.teks = [a, b]; this.dua.label(a, b); this.tiga?.label(a, b); }
    pasang(p) { this.pemain = p.map(({ token, warna }) => ({ token, warna })); this.giliran = -1; this.kini.pasang(p); }
    aktif(i) { this.giliran = i; this.kini.aktif(i); }
    async buat(nama, a) { this.kerja++; try { return await this.kini[nama](...a); } finally { this.kerja--; } }
    langkah(...a) { return this.buat('langkah', a); }
    lalu(...a) { return this.buat('lalu', a); }
  }
  window.Paparan = Paparan;
})();
