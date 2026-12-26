/* Sambungan ke database + simpanan sementara dalam peranti */
(() => {
  const url = String(window.APP_CONFIG?.GAS_URL || '').trim();
  const sedia = /^https?:\/\//.test(url) && !/GANTI|XXXX/.test(url);
  const baca = (k, asal) => { try { return JSON.parse(localStorage.getItem(k)) ?? asal; } catch { return asal; } };
  const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  async function api(action, data = {}) {
    if (!sedia) throw new Error('Database belum disambung. Isi URL Apps Script dalam js/config.js.');
    let res;
    const had = new AbortController(), t = setTimeout(() => had.abort(), 45000);
    try {
      // text/plain mengelakkan semakan CORS yang tidak disokong Apps Script
      const r = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: had.signal,
        body: JSON.stringify({ action, data, token: sessionStorage.getItem('ut-token') || '' })
      });
      res = await r.json();
    } catch { throw new Error('Tidak dapat menghubungi database. Semak sambungan internet.'); }
    finally { clearTimeout(t); }
    if (!res.success) { const e = new Error(res.message || 'Ralat tidak diketahui.'); e.code = res.code; throw e; }
    return res.data;
  }

  // Markah disimpan dalam peranti dahulu, kemudian dihantar. Rekod hanya dibuang selepas database mengesahkannya.
  let sedangHantar = null;
  const giliran = () => baca('ut-giliran', []);
  function hantar() {
    if (!sedia) return Promise.resolve(false);
    return sedangHantar ||= (async () => {
      await null;   // pastikan sedangHantar ditetapkan sebelum dikosongkan semula, walaupun giliran kosong
      try {
        for (let r; (r = giliran()[0]);) {
          await api('match.save', r);
          simpan('ut-giliran', giliran().filter(x => x.id !== r.id));
        }
        return true;
      } catch { return false; } finally { sedangHantar = null; }
    })();
  }
  const rekod = r => { const ok = simpan('ut-giliran', [...giliran(), r]); return ok; };
  addEventListener('online', hantar);

  // Arah ditentukan oleh huruf pertama, supaya ayat Melayu yang mengandungi perkataan Arab kekal dari kiri
  const arah = s => (/[\u0590-\u08FF]/.test(String(s).match(/\p{L}/u)?.[0] || '') ? 'rtl' : 'ltr');
  // Bina elemen dengan textContent sahaja supaya teks soalan tidak boleh menjadi kod HTML
  function h(tag, sifat = {}, ...anak) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(sifat)) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e && k !== 'style' && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...anak.flat().filter(x => x != null && x !== false));
    return e;
  }
  const teks = (tag, s, kelas) => h(tag, { textContent: s, dir: arah(s), className: kelas || '' });
  const uid = () => crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);

  window.TT = { api, sedia, baca, simpan, hantar, rekod, giliran, arah, h, teks, uid };
})();
