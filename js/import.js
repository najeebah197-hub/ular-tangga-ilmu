/* Baca soalan daripada Excel, CSV, Word dan PDF. betul = -1 bermaksud jawapan belum dikenal pasti. */
(() => {
  const pustaka = {};
  const muat = f => pustaka[f] ||= new Promise((ya, tidak) => { const s = document.createElement('script'); s.src = 'vendor/' + f; s.onload = ya; s.onerror = () => { delete pustaka[f]; tidak(new Error('Pustaka pembaca fail gagal dimuat. Muat semula halaman.')); }; document.head.append(s); });
  // Huruf A-D, أ ب ج د, atau nombor 1-4 kepada indeks
  const HURUF = { A: 0, B: 1, C: 2, D: 3, 'أ': 0, 'ا': 0, 'ب': 1, 'ج': 2, 'د': 3 };
  const angka = s => String(s).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660);
  const kemas = s => String(s ?? '').normalize('NFKC').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  function indeks(v, a) {
    const s = angka(kemas(v)); if (!s) return -1;
    let i = -1;
    if (/^[1-4]$/.test(s)) i = s - 1; else { const m = s.match(/^\(?([A-Da-dأابجد])[).]?$/); if (m) i = HURUF[m[1].toUpperCase()]; }
    if (i >= 0 && i < a.length) return i;
    return a.findIndex(x => x.toLowerCase() === s.toLowerCase());
  }
  const TAJUK = { q: /^(soalan|question|السؤال)/i, betul: /^(betul|jawapan ?betul|correct|skema|الإجابة الصحيحة)/i, pilihan: /^(jawapan|pilihan|answer|option|[a-d]$|الجواب|الخيار)/i };

  function daripadaJadual(rows) {
    rows = rows.map(r => r.map(kemas)).filter(r => r.some(Boolean)); if (!rows.length) return [];
    let kq = 0, kb = -1, kp = null; const t = rows[0];
    if (t.some(c => TAJUK.q.test(c)) && t.some(c => TAJUK.betul.test(c))) {
      kq = t.findIndex(c => TAJUK.q.test(c)); kb = t.findIndex(c => TAJUK.betul.test(c));
      kp = t.map((c, i) => i).filter(i => i !== kq && i !== kb && TAJUK.pilihan.test(t[i])); rows = rows.slice(1);
    }
    return rows.map(r => {
      let a, b;
      if (kp) { a = kp.map(i => r[i] || '').filter(Boolean); b = r[kb]; }
      else { const p = r.slice(1).filter(Boolean); b = p.pop(); a = p; }
      return { q: r[kq] || '', a: a.slice(0, 4), betul: indeks(b, a) };
    }).filter(x => x.q && x.a.length >= 2);
  }

  function daripadaTeks(baris) {
    baris = baris.map(kemas).filter(Boolean);
    const pisah = baris.map(l => l.includes('|') ? l.split('|') : l.split('\t')).filter(r => r.length >= 4);
    if (pisah.length && pisah.length >= baris.length * .5) return daripadaJadual(pisah);
    const O = /^(\*?)\s*\(?([A-Da-dأابجد])\s*[).:\-]\s*(.+)$/, N = /^\(?([0-9٠-٩]{1,3})\s*[).:\-]\s*(.+)$/;
    const J = /^(?:jawapan|jawapan betul|answer|correct|الجواب|الإجابة|الإجابة الصحيحة)\s*[:：\-]\s*(.+)$/i, SK = /^(?:skema(?: jawapan)?|jawapan|answer key|answers|الإجابات|مفتاح الإجابة)\s*:?$/i;
    const hasil = [], skema = {}; let kini = null, dalamSkema = false;
    for (const l of baris) {
      if (SK.test(l)) { dalamSkema = true; continue; }
      if (dalamSkema) { for (const m of angka(l).matchAll(/(\d{1,3})\s*[).:\-]?\s*([A-Da-dأابجد])(?![\p{L}])/gu)) skema[+m[1]] = m[2]; continue; }
      let m;
      if (kini && (m = l.match(J))) { kini.kunci = m[1]; continue; }
      if (kini && (m = l.match(O))) {
        // beberapa pilihan pada satu baris: "A. x  B. y  C. z"
        const p = l.split(/\s+(?=\*?\(?[A-D]\s*[).]\s)/);
        for (const s of p.length > 1 ? p : [l]) { const k = s.match(O); if (!k) continue; const bin = k[1] || /\s*(\*|✓|✔)$/.test(k[3]); if (bin) kini.betul = kini.a.length; kini.a.push(k[3].replace(/\s*(\*|✓|✔)$/, '')); }
        continue;
      }
      if ((m = l.match(N))) { kini = { no: +angka(m[1]), q: m[2], a: [], betul: -1 }; hasil.push(kini); continue; }
      if (!kini || kini.a.length) { kini = { no: hasil.length + 1, q: l, a: [], betul: -1 }; hasil.push(kini); } else kini.q += ' ' + l;
    }
    return hasil.filter(x => x.a.length >= 2).map(x => {
      const a = x.a.slice(0, 4); let b = x.betul;
      if (b < 0 && (x.kunci || skema[x.no])) { const k = x.kunci || skema[x.no]; b = indeks(k, a); if (b < 0) { const m = kemas(k).match(O); if (m) b = indeks(m[2], a); } }
      return { q: x.q, a, betul: b < a.length ? b : -1 };
    });
  }

  async function baca(file) {
    const ext = file.name.split('.').pop().toLowerCase(), buf = await file.arrayBuffer(); let hasil = [];
    if (['xlsx', 'xls', 'csv'].includes(ext)) {
      await muat('xlsx.full.min.js');
      const wb = ext === 'csv' ? XLSX.read(new TextDecoder().decode(buf), { type: 'string', raw: true }) : XLSX.read(buf, { type: 'array' });
      hasil = daripadaJadual(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: false }));
    } else if (ext === 'docx') {
      await muat('mammoth.browser.min.js');
      // DOMParser tidak menjalankan skrip dan hanya teksnya yang dibaca
      const doc = new DOMParser().parseFromString((await mammoth.convertToHtml({ arrayBuffer: buf })).value, 'text/html');
      for (const t of doc.querySelectorAll('table')) { hasil.push(...daripadaJadual([...t.rows].map(r => [...r.cells].map(c => c.textContent)))); t.remove(); }
      doc.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
      const L = [];
      for (const e of doc.querySelectorAll('p,li,h1,h2,h3,h4')) {
        if (e.tagName === 'LI') {
          // Senarai automatik Word: aras pertama ialah soalan, aras kedua ialah pilihan
          const teks = [...e.childNodes].filter(n => !['OL', 'UL'].includes(n.nodeName)).map(n => n.textContent).join(''), i = [...e.parentNode.children].indexOf(e);
          const label = /^\s*(\(?[A-Da-dأابجد]|\(?\d+)\s*[).]/.test(teks) ? '' : e.parentNode.closest('li') ? 'ABCD'[i] + '. ' : i + 1 + '. ';
          L.push(label + teks);
        } else if (!e.closest('li')) L.push(...e.textContent.split('\n'));
      }
      hasil.push(...daripadaTeks(L));
    } else if (ext === 'pdf') {
      await muat('pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
      const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise, L = [];
      for (let n = 1; n <= pdf.numPages; n++) {
        const isi = (await (await pdf.getPage(n)).getTextContent()).items.filter(i => i.str), baris = [];
        for (const i of isi) { const y = i.transform[5]; let b = baris.find(b => Math.abs(b.y - y) < 4); if (!b) baris.push(b = { y, i: [] }); b.i.push(i); }
        baris.sort((a, b) => b.y - a.y);
        for (const b of baris) {
          const kanan = b.i.filter(i => i.dir === 'rtl').length > b.i.filter(i => i.dir === 'ltr' && /\p{L}/u.test(i.str)).length;
          b.i.sort((p, q) => (p.transform[4] - q.transform[4]) * (kanan ? -1 : 1));
          let s = ''; b.i.forEach((i, k) => { const l = b.i[k - 1]; if (l) { const jarak = kanan ? l.transform[4] - (i.transform[4] + i.width) : i.transform[4] - (l.transform[4] + l.width); if (jarak > 1.2) s += ' '; } s += i.str; });
          L.push(s);
        }
      }
      if (!L.join('').trim()) throw new Error('PDF ini tiada teks, mungkin hasil imbasan. Taip soalan itu dalam templat Excel.');
      hasil = daripadaTeks(L);
    } else throw new Error('Pilih fail .xlsx, .xls, .csv, .docx atau .pdf.');
    if (!hasil.length) throw new Error('Tiada soalan ditemui. Bandingkan susunan fail anda dengan contoh di bawah.');
    return hasil;
  }
  async function tulisExcel(nama, helaian) {
    await muat('xlsx.full.min.js'); const wb = XLSX.utils.book_new();
    for (const [n, rows] of helaian) { const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = rows[0].map((_, i) => ({ wch: Math.min(50, Math.max(10, ...rows.slice(0, 200).map(r => String(r[i] ?? '').length + 2))) })); XLSX.utils.book_append_sheet(wb, ws, n); }
    XLSX.writeFile(wb, nama);
  }
  window.Import = { baca, daripadaTeks, daripadaJadual, tulisExcel };
})();
