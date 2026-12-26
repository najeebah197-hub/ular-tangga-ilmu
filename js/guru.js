/* Panel guru: markah, soalan, muat naik, kata laluan */
(() => {
  const { h, teks, arah, api, uid } = TT, $ = id => document.getElementById(id), utama = $('utama');
  const S = { tab: 'markah', sets: [], draf: null, ubah: false, tapis: { kelas: '', setId: '' } };
  const masuk = () => sessionStorage.getItem('ut-token');
  const status = (s, ralat) => h('p', { className: ralat ? 'ralat' : 'nota', role: 'status', textContent: s });
  const tarikh = s => new Date(s).toLocaleString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const peratus = (b, s) => b + s ? Math.round(b / (b + s) * 100) + '%' : '–';
  const klon = s => JSON.parse(JSON.stringify(s));
  addEventListener('beforeunload', e => { if (S.ubah) e.preventDefault(); });
  const bolehTinggal = () => !S.ubah || confirm('Perubahan soalan belum disimpan. Tinggalkan juga?');

  async function buat(btn, fn, papar) {
    const asal = btn?.textContent; if (btn) { btn.disabled = true; btn.textContent = 'Sekejap…'; }
    try { return await fn(); }
    catch (e) { if (e.code === 'AUTH') { sessionStorage.removeItem('ut-token'); S.ubah ? papar(status(e.message + ' Buka panel guru dalam tab lain untuk menyalin perubahan anda.', true)) : logMasuk(e.message); } else papar(status(e.message, true)); }
    finally { if (btn) { btn.disabled = false; btn.textContent = asal; } }
  }

  // ---------- Log masuk ----------
  function logMasuk(mesej = '') {
    $('keluar').hidden = true;
    if (!TT.sedia) return utama.replaceChildren(h('div', { className: 'log' }, h('h2', { textContent: 'Database belum disambung' }), h('p', { textContent: 'Ikut PANDUAN-PEMASANGAN.md untuk memasang Apps Script, kemudian tampal URL /exec dalam js/config.js.' })));
    const m = h('div', {}, mesej && status(mesej, true)), b = h('button', { className: 'btn utama', textContent: 'Log masuk' });
    const i = h('input', { type: 'password', autocomplete: 'current-password', required: true });
    utama.replaceChildren(h('form', { className: 'log', onsubmit: e => { e.preventDefault(); buat(b, async () => { sessionStorage.setItem('ut-token', (await api('login', { sandi: i.value })).token); await mula(); }, x => m.replaceChildren(x)); } },
      h('h2', { textContent: 'Log masuk guru' }), h('label', { className: 'medan' }, 'Kata laluan', i), b, m));
    i.focus();
  }
  $('keluar').onclick = () => { if (bolehTinggal()) { S.ubah = false; sessionStorage.removeItem('ut-token'); logMasuk(); } };

  async function mula() { $('keluar').hidden = false; utama.replaceChildren(status('Memuatkan…')); TT.hantar(); S.sets = (await api('boot')).sets; rangka(); }
  let badan;
  function rangka() {
    const T = [['markah', 'Jawapan pelajar'], ['soalan', 'Soalan'], ['akaun', 'Kata laluan']];
    badan = h('div', { className: 'bahagian' });
    utama.replaceChildren(h('div', { className: 'tab', role: 'tablist' }, T.map(([k, n]) => h('button', { role: 'tab', textContent: n, 'aria-selected': String(S.tab === k), onclick: () => { if (k === S.tab || !bolehTinggal()) return; S.ubah = false; S.draf = null; S.tab = k; rangka(); } }))), badan);
    ({ markah, soalan, akaun })[S.tab]();
  }
  function jadual(kepala, baris) {
    return h('div', { className: 'tatal' }, h('table', {}, h('thead', {}, h('tr', {}, kepala.map(([n, no]) => h('th', { textContent: n, className: no ? 'no' : '' })))),
      h('tbody', {}, baris.map(r => h('tr', {}, r.map((c, i) => c instanceof Node ? h('td', { className: kepala[i][1] ? 'no' : '' }, c) : h('td', { textContent: c, dir: kepala[i][1] ? 'ltr' : arah(c), className: kepala[i][1] ? 'no' : '' })))))));
  }

  // ---------- Jawapan pelajar ----------
  const keputusan = r => r.pemenang ? `${r.pemenang}${r.selesai ? ' menang' : ' di hadapan'}` : r.selesai ? 'Sampai ke petak 100' : 'Belum sampai 100';
  const pilihanMurid = j => h('span', { className: j.betul ? 'tanda-betul' : 'tanda-salah', dir: arah(j.pilihan), textContent: (j.betul ? '✓ ' : '✗ ') + j.pilihan });
  async function markah() {
    const isi = badan, m = h('div'); isi.replaceChildren(status('Memuatkan jawapan…'));
    const d = await buat(null, () => api('markah', S.tapis), x => isi.replaceChildren(x)); if (!d || badan !== isi) return;
    const pilih = (label, k, ops) => { const s = h('select', { onchange: e => { S.tapis[k] = e.target.value; markah(); } }, ops.map(([v, n]) => h('option', { value: v, textContent: n }))); s.value = S.tapis[k]; return h('label', { className: 'medan' }, label, s); };
    const pemain = d.pemain.sort((a, b) => b.betul - a.betul || a.salah - b.salah), soal = d.soalan.sort((a, b) => b.salah / (b.betul + b.salah) - a.salah / (a.betul + a.salah) || b.salah - a.salah);
    const excel = h('button', { className: 'btn', textContent: 'Muat turun Excel', disabled: !d.permainan.length, onclick: () => buat(excel, async () => {
      const semua = (await api('jawapan', S.tapis)).jawapan;
      await Import.tulisExcel('jawapan-ular-tangga.xlsx', [
        ['Jawapan', [['Tarikh', 'Kelas', 'Topik', 'Pelajar', 'Soalan', 'Dijawab', 'Jawapan betul', 'Keputusan'], ...semua.map(j => [tarikh(j.masa), j.kelas, j.set, j.pemain, j.soalan, j.pilihan, j.jawapanBetul, j.betul ? 'Betul' : 'Salah'])]],
        ['Pelajar', [['Nama', 'Kelas', 'Betul', 'Salah', 'Peratus'], ...pemain.map(p => [p.nama, p.kelas, p.betul, p.salah, peratus(p.betul, p.salah)])]],
        ['Soalan', [['Soalan', 'Jawapan betul', 'Betul', 'Salah', 'Peratus betul'], ...soal.map(s => [s.soalan, s.jawapan, s.betul, s.salah, peratus(s.betul, s.salah)])]]]);
    }, x => m.replaceChildren(x)) });
    isi.replaceChildren(h('div', { className: 'bar' }, pilih('Kelas', 'kelas', [['', 'Semua kelas'], ...d.kelas.map(k => [k, k])]), pilih('Topik', 'setId', [['', 'Semua topik'], ...S.sets.map(s => [s.id, s.tajuk])]), h('div', { className: 'bar kanan-bar' }, h('button', { className: 'btn', textContent: 'Muat semula', onclick: markah }), excel)), m,
      ...(d.permainan.length ? [
        h('section', {}, h('h2', { textContent: 'Pelajar' }), jadual([['Nama'], ['Kelas'], ['Betul', 1], ['Salah', 1], ['Peratus', 1], ['']], pemain.map(p => [p.nama, p.kelas || '–', p.betul, p.salah, peratus(p.betul, p.salah), h('button', { className: 'btn kecil', textContent: 'Semak jawapan', 'aria-label': `Semak jawapan ${p.nama}`, onclick: e => butiranPelajar(p, e.target) })]))),
        h('section', {}, h('h2', { textContent: 'Permainan' }), d.jumlah > d.permainan.length && status(`Memaparkan ${d.permainan.length} terkini daripada ${d.jumlah}.`),
          jadual([['Tarikh'], ['Kelas'], ['Topik'], ['Keputusan'], ['Jawapan', 1], ['']], d.permainan.map(r => [tarikh(r.masa), r.kelas || '–', r.set, keputusan(r), r.bilangan, h('button', { className: 'btn kecil', textContent: 'Semak jawapan', onclick: e => butiran(r, e.target) })]))),
        h('section', {}, h('h2', { textContent: 'Soalan paling sukar' }), jadual([['Soalan'], ['Jawapan betul'], ['Betul', 1], ['Salah', 1], ['Peratus betul', 1]], soal.map(s => [s.soalan, s.jawapan, s.betul, s.salah, peratus(s.betul, s.salah)])))
      ] : [h('p', { className: 'kosong', textContent: 'Belum ada jawapan. Jawapan pelajar muncul di sini selepas satu permainan tamat.' })]));
  }
  const kembali = () => h('button', { className: 'btn', textContent: '‹ Kembali', onclick: markah });
  async function butiranPelajar(p, btn) {
    const d = await buat(btn, () => api('jawapan', { ...S.tapis, pemain: p.nama, kelasPemain: p.kelas }), x => btn.closest('section').append(x)); if (!d) return;
    badan.replaceChildren(h('div', { className: 'bar' }, kembali()), h('section', {}, teks('h2', p.nama), status(`${p.kelas ? p.kelas + '. ' : ''}${p.betul} betul, ${p.salah} salah (${peratus(p.betul, p.salah)})`),
      jadual([['Tarikh'], ['Topik'], ['Soalan'], ['Dijawab'], ['Jawapan betul']], d.jawapan.map(j => [tarikh(j.masa), j.set, j.soalan, pilihanMurid(j), j.jawapanBetul]))));
    scrollTo(0, 0);
  }
  async function butiran(r, btn) {
    const d = await buat(btn, () => api('match.get', { id: r.id }), x => btn.closest('section').append(x)); if (!d) return;
    const m = h('div'), padam = h('button', { className: 'btn bahaya', textContent: 'Padam rekod', onclick: () => { if (confirm('Padam rekod permainan ini dan semua jawapannya? Ia tidak boleh dikembalikan.')) buat(padam, async () => { await api('match.delete', { id: r.id }); markah(); }, x => m.replaceChildren(x)); } });
    badan.replaceChildren(h('div', { className: 'bar' }, kembali(), h('div', { className: 'kanan-bar' }, padam)), m,
      h('section', {}, h('h2', { textContent: keputusan(r) }), status(`${tarikh(r.masa)}${r.kelas ? ', ' + r.kelas : ''}. Topik: ${r.set}. ${r.pemain.map(p => `${p.nama}: petak ${p.petak}`).join(', ')}`),
        jadual([['Pelajar'], ['Soalan'], ['Dijawab'], ['Jawapan betul'], ['Dadu', 1]], d.jawapan.map(j => [j.pemain, j.soalan, pilihanMurid(j), j.jawapanBetul, j.dadu]))));
    scrollTo(0, 0);
  }

  // ---------- Soalan ----------
  const lengkap = s => s.q.trim() && s.a.filter(x => x.trim()).length >= 2 && s.a[s.betul]?.trim();
  const topikKosong = () => ({ id: '', tajuk: '', soalan: [] });
  const salinSoalan = L => klon(L).map(s => ({ ...s, id: uid() }));       // id baharu supaya markah setiap topik dikira berasingan
  function buka(draf, ubah = false) { S.draf = draf; S.ubah = ubah; soalan(); scrollTo(0, 0); }
  function senaraiTopik() {
    badan.replaceChildren(
      h('div', { className: 'bar' }, h('h2', { textContent: `${S.sets.length} topik` }), h('div', { className: 'kanan-bar' }, h('button', { className: 'btn utama', textContent: '+ Tambah topik', onclick: () => buka(topikKosong()) }))),
      status('Semua topik kekal tersimpan. Untuk bermain semula topik lama, pilih topik itu di skrin permainan.'),
      h('div', { className: 'topik' }, S.sets.map(t => h('div', { className: 'kad-topik' },
        h('div', {}, teks('h3', t.tajuk), h('p', { className: 'nota', textContent: `${t.soalan.length} soalan` })),
        h('div', { className: 'bar' }, h('button', { className: 'btn', textContent: 'Buka', 'aria-label': `Buka topik ${t.tajuk}`, onclick: () => buka(klon(t)) }),
          h('button', { className: 'btn', textContent: 'Buat salinan', 'aria-label': `Buat salinan topik ${t.tajuk}`, onclick: () => buka({ ...klon(t), id: '', tajuk: `${t.tajuk} (salinan)`.slice(0, 90), soalan: salinSoalan(t.soalan) }, true) }))))));
  }
  function soalan() {
    if (!S.draf) return senaraiTopik();
    const D = S.draf, m = h('div', { role: 'status' }), senarai = h('div', { className: 'bahagian' }), kira = h('h2'), isi = badan;
    const ubah = () => { S.ubah = true; };
    const lukis = () => { kira.textContent = `${D.soalan.length} soalan`; senarai.replaceChildren(...(D.soalan.length ? D.soalan.map(kad) : [h('p', { className: 'kosong', textContent: 'Belum ada soalan. Tambah satu atau muat naik fail.' })])); };
    function kad(s, n) {
      const nama = 'b' + n, el = h('div', { className: 'kad-soalan' }), semak = () => el.classList.toggle('kurang', !lengkap(s)); s.a = [0, 1, 2, 3].map(i => s.a[i] || '');
      const q = h('textarea', { className: 'kotak', rows: 1, value: s.q, dir: 'auto', maxLength: 1000, 'aria-label': `Soalan ${n + 1}`, oninput: e => { s.q = e.target.value; ubah(); semak(); } });
      el.append(h('div', { className: 'kad-atas' }, h('b', { textContent: n + 1 }), q, h('div', {}, h('button', { className: 'btn bahaya', textContent: 'Padam', 'aria-label': `Padam soalan ${n + 1}`, onclick: () => { D.soalan.splice(n, 1); ubah(); lukis(); } }))),
        h('div', { className: 'empat' }, s.a.map((t, i) => h('div', { className: 'opsyen' }, h('input', { type: 'radio', name: nama, checked: s.betul === i, 'aria-label': `Jawapan ${i + 1} betul`, onchange: () => { s.betul = i; ubah(); semak(); } }),
          h('input', { className: 'kotak', value: t, dir: 'auto', maxLength: 300, placeholder: i < 2 ? `Jawapan ${i + 1}` : `Jawapan ${i + 1} (pilihan)`, 'aria-label': `Teks jawapan ${i + 1}`, oninput: e => { s.a[i] = e.target.value; ubah(); semak(); } })))));
      semak(); return el;
    }
    const kembali = h('button', { className: 'btn', textContent: '‹ Semua topik', onclick: () => { if (bolehTinggal()) buka(null); } });
    // Guna semula soalan daripada topik lain
    const lain = S.sets.filter(t => t.id !== D.id && t.soalan.length), kotakLama = h('div', { className: 'bahagian' });
    function soalanLama(id) {
      const t = lain.find(x => x.id === id); if (!t) return kotakLama.replaceChildren();
      const ada = new Set(D.soalan.map(x => x.q.trim())), tanda = t.soalan.map(x => h('input', { type: 'checkbox', checked: !ada.has(x.q.trim()), onchange: kiraPilih }));
      const semua = h('input', { type: 'checkbox', onchange: e => { tanda.forEach(c => { c.checked = e.target.checked; }); kiraPilih(); } });
      const masuk = h('button', { className: 'btn utama', onclick: () => {
        const baru = salinSoalan(t.soalan.filter((_, i) => tanda[i].checked)); D.soalan.push(...baru); ubah(); lukis(); pilihLama.value = '';
        kotakLama.replaceChildren(status(`${baru.length} soalan ditambah. Tekan Simpan topik untuk menyimpannya.`));
      } });
      function kiraPilih() { const n = tanda.filter(c => c.checked).length; masuk.textContent = `Tambah ${n} soalan`; masuk.disabled = !n; semua.checked = n === tanda.length; semua.indeterminate = n > 0 && n < tanda.length; }
      kotakLama.replaceChildren(h('div', { className: 'pilih-soalan' }, h('label', {}, semua, h('b', { textContent: 'Pilih semua' })), t.soalan.map((x, i) => h('label', {}, tanda[i], h('span', { dir: arah(x.q) }, x.q, ada.has(x.q.trim()) && h('small', { className: 'nota', textContent: ' (sudah ada)' }))))), h('div', {}, masuk));
      kiraPilih();
    }
    const pilihLama = h('select', { onchange: e => soalanLama(e.target.value) }, h('option', { value: '', textContent: 'Pilih topik…' }), lain.map(t => h('option', { value: t.id, textContent: `${t.tajuk} (${t.soalan.length} soalan)` })));
    const med = (label, k, sifat) => h('label', { className: 'medan' }, label, h('input', { value: D[k], ...sifat, oninput: e => { D[k] = e.target.value; ubah(); } }));
    // Muat naik
    const fail = h('input', { type: 'file', accept: '.xlsx,.xls,.csv,.docx,.pdf', hidden: true, onchange: e => { terima(e.target.files[0]); e.target.value = ''; } });
    const mu = h('div', { role: 'status' }), lepas = h('div', { className: 'lepas' }, h('p', { textContent: 'Letakkan fail Excel, CSV, Word (.docx) atau PDF di sini' }), h('div', { className: 'bar' }, h('button', { className: 'btn', textContent: 'Pilih fail', onclick: () => fail.click() }), h('button', { className: 'btn', textContent: 'Muat turun templat Excel', onclick: e => buat(e.target, () => Import.tulisExcel('templat-soalan.xlsx', [['Soalan', [['Soalan', 'Jawapan 1', 'Jawapan 2', 'Jawapan 3', 'Jawapan 4', 'Betul'], ['عين الموضوع: نامت رقية', 'نامت', 'رقية', 'النوم', '', 2], ['Ibu negara Malaysia ialah', 'Ipoh', 'Kuala Lumpur', 'Melaka', 'Kuching', 'B']]]]), x => mu.replaceChildren(x)) })), mu, fail);
    lepas.ondragover = e => { e.preventDefault(); lepas.classList.add('atasnya'); }; lepas.ondragleave = () => lepas.classList.remove('atasnya');
    lepas.ondrop = e => { e.preventDefault(); lepas.classList.remove('atasnya'); terima(e.dataTransfer.files[0]); };
    async function terima(f) {
      if (!f) return; mu.replaceChildren(status(`Membaca ${f.name}…`));
      try {
        const baru = await Import.baca(f), kurang = baru.filter(s => s.betul < 0).length;
        const namakan = D.soalan.length || !D.tajuk.trim();   // topik baharu mengambil nama fail
        const topikBaru = () => { if (bolehTinggal()) { baru.forEach(s => { s.id = uid(); }); buka({ ...topikKosong(), tajuk: f.name.replace(/\.[^.]+$/, '').slice(0, 90), soalan: baru }, true); } };
        const masukkan = ganti => () => { if (ganti && !confirm(`Ganti semua soalan dalam topik "${D.tajuk}"? Soalan lama topik ini akan hilang selepas disimpan.`)) return; baru.forEach(s => { s.id = uid(); }); D.soalan = ganti ? baru : [...D.soalan, ...baru]; ubah(); lukis(); mu.replaceChildren(status(`${baru.length} soalan dimasukkan. Semak di bawah, kemudian tekan Simpan topik.`)); kira.scrollIntoView({ behavior: 'smooth' }); };
        mu.replaceChildren(h('p', { textContent: `${baru.length} soalan ditemui dalam ${f.name}.` }), kurang ? status(`${kurang} soalan tiada jawapan betul. Soalan itu akan ditanda merah untuk anda pilih jawapannya.`, true) : '',
          h('div', { className: 'bar' }, namakan ? h('button', { className: 'btn utama', textContent: 'Jadikan topik baharu', onclick: topikBaru }) : '', h('button', { className: namakan ? 'btn' : 'btn utama', textContent: 'Tambah pada topik ini', onclick: masukkan(false) }), D.soalan.length ? h('button', { className: 'btn', textContent: 'Ganti semua soalan', onclick: masukkan(true) }) : ''));
      } catch (e) { mu.replaceChildren(status(e.message, true)); }
    }
    const simpan = h('button', { className: 'btn utama', textContent: 'Simpan topik', onclick: () => {
      const i = D.soalan.findIndex(s => !lengkap(s));
      if (!D.tajuk.trim()) return m.replaceChildren(status('Isi nama topik dahulu.', true));
      if (!D.soalan.length) return m.replaceChildren(status('Tambah sekurang-kurangnya satu soalan.', true));
      if (i >= 0) { m.replaceChildren(status(`Soalan ${i + 1} belum lengkap. Isi sekurang-kurangnya dua jawapan dan pilih yang betul.`, true)); senarai.children[i].scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      buat(simpan, async () => {
        // Buang jawapan kosong tanpa mengubah jawapan yang betul
        const kirim = { ...D, soalan: D.soalan.map(s => { const a = s.a.map((t, i) => [t.trim(), i]).filter(x => x[0]); return { id: s.id, q: s.q, a: a.map(x => x[0]), betul: a.findIndex(x => x[1] === s.betul) }; }) };
        const { id } = await api('set.save', kirim); S.ubah = false; S.sets = (await api('boot')).sets; S.draf = klon(S.sets.find(s => s.id === id)); if (badan === isi) { soalan(); badan.querySelector('.simpan-bar').append(status('Topik disimpan.')); }
      }, x => m.replaceChildren(x));
    } });
    const padam = h('button', { className: 'btn bahaya', textContent: 'Padam topik', onclick: () => { if (confirm(`Padam topik "${D.tajuk}" dan semua soalannya? Markah lama kekal.`)) buat(padam, async () => { await api('set.delete', { id: D.id }); S.ubah = false; S.draf = null; S.sets = (await api('boot')).sets; soalan(); }, x => m.replaceChildren(x)); } });
    isi.replaceChildren(h('div', {}, kembali), h('div', { className: 'bar' }, med('Nama topik', 'tajuk', { maxLength: 90, dir: 'auto' })),
      h('section', {}, h('h2', { textContent: 'Muat naik soalan' }), lepas, h('details', {}, h('summary', { textContent: 'Contoh susunan untuk Word dan PDF' }), h('pre', { textContent: '1. Ibu negara Malaysia ialah\nA. Ipoh\nB. Kuala Lumpur\nC. Melaka\nJawapan: B\n\nJawapan juga boleh disenaraikan di hujung fail:\nSkema Jawapan\n1. B\n2. A' }))),
      lain.length ? h('section', {}, h('h2', { textContent: 'Guna semula soalan lama' }), h('label', { className: 'medan' }, 'Ambil daripada topik', pilihLama), kotakLama) : '',
      h('section', {}, kira, senarai, h('div', {}, h('button', { className: 'btn', textContent: '+ Tambah soalan', onclick: () => { D.soalan.push({ id: uid(), q: '', a: [], betul: -1 }); ubah(); lukis(); senarai.lastChild.querySelector('textarea').focus(); } }))),
      h('div', { className: 'simpan-bar' }, simpan, D.id && S.sets.length > 1 && padam, m));
    lukis();
  }

  // ---------- Kata laluan ----------
  function akaun() {
    const m = h('div'), b = h('button', { className: 'btn utama', textContent: 'Tukar kata laluan' }), lama = h('input', { type: 'password', autocomplete: 'current-password', required: true }), baru = h('input', { type: 'password', autocomplete: 'new-password', minLength: 10, required: true });
    badan.replaceChildren(h('form', { className: 'log', style: 'margin:0', onsubmit: e => { e.preventDefault(); buat(b, async () => { sessionStorage.setItem('ut-token', (await api('sandi.tukar', { lama: lama.value, baru: baru.value })).token); e.target.reset(); m.replaceChildren(status('Kata laluan ditukar. Peranti lain perlu log masuk semula.')); }, x => m.replaceChildren(x)); } },
      h('label', { className: 'medan' }, 'Kata laluan semasa', lama), h('label', { className: 'medan' }, 'Kata laluan baharu', baru), h('p', { className: 'nota', textContent: 'Sekurang-kurangnya 10 aksara, dengan huruf dan nombor.' }), b, m));
  }

  if (masuk() && TT.sedia) mula().catch(e => logMasuk(e.code === 'AUTH' ? '' : e.message)); else logMasuk();
})();
