/* Aliran permainan: baling dadu, jawab soalan, betul = bergerak, salah = kekal di petak yang sama. */
(() => {
  const { h, teks, arah, baca, simpan, uid } = TT, { HAIWAN, lencana, TANGGA, ULAR } = Zoo, { kt, papar } = Bahasa, $ = id => document.getElementById(id);
  const WARNA = ['#e5484d', '#2f80ed', '#2b9a4a', '#eab308', '#8e4ec6', '#f2711c'], JENIS = Object.keys(HAIWAN);
  const asal = () => ({ setId: '', kelas: '', masa: 30, bunyi: true, mod: 'pemain', bil: 6, murid: '', tokenKelas: 'jip', paparan: 'auto', pemain: ['singa', 'gajah', 'zirafah', 'panda', 'monyet', 'harimau'].map(token => ({ nama: '', token })) });
  const T = { ...asal(), ...baca('ut-tetapan', {}) };
  if (!Array.isArray(T.pemain) || T.pemain.length !== 6 || T.pemain.some(p => !HAIWAN[p?.token])) T.pemain = asal().pemain;
  if (!HAIWAN[T.tokenKelas]) T.tokenKelas = 'jip';
  T.bil = Math.min(6, Math.max(2, +T.bil || 6));
  const ingat = () => simpan('ut-tetapan', T);
  const sah = s => s && s.id && Array.isArray(s.soalan) && s.soalan.length;
  let sets = baca('ut-set', []).filter(sah); if (!sets.length) sets = [SET_ASAS];
  let set = sets[0], G = null;
  const papan = new Paparan($('papan'), document.querySelector('.bingkai')), rehat = ms => new Promise(r => setTimeout(r, ms));

  // Permainan yang terputus (halaman ditutup atau dimuat semula) tetap dihantar ke database
  const tergantung = baca('ut-semasa', null); if (tergantung?.jawapan?.length && TT.rekod(tergantung)) simpan('ut-semasa', null);

  // ---------- Skrin mula ----------
  function binaMula() {
    $('f-kelas').value = T.kelas; $('f-masa').value = String(T.masa); if (!$('f-masa').value) $('f-masa').value = '30'; $('f-murid').value = T.murid; $('f-paparan').value = T.paparan; if (!$('f-paparan').value) $('f-paparan').value = T.paparan = 'auto'; isiSet(); mod();
  }
  function mod() {
    for (const m of ['kelas', 'pemain']) $('mod-' + m).setAttribute('aria-pressed', String(T.mod === m));
    $('p-kelas').hidden = T.mod !== 'kelas'; $('p-pemain').hidden = T.mod !== 'pemain';
    $('token-kelas').replaceChildren(butangToken(T.tokenKelas, WARNA[0], v => { T.tokenKelas = v; mod(); }, []));
    $('bil').replaceChildren(...[2, 3, 4, 5, 6].map(n => h('button', { type: 'button', textContent: n, 'aria-label': kt('bil_n', n), 'aria-pressed': String(T.bil === n), onclick: () => { T.bil = n; ingat(); mod(); } })));
    $('senarai-pemain').replaceChildren(...T.pemain.slice(0, T.bil).map((p, i) => h('div', { className: 'baris-pemain' },
      butangToken(p.token, WARNA[i], v => { p.token = v; mod(); $('senarai-pemain').children[i].firstChild.focus(); }, T.pemain.slice(0, T.bil).map(x => x.token)),
      h('input', { value: p.nama, maxLength: 40, placeholder: kt('pemain_n', i + 1), 'aria-label': kt('nama_pemain', i + 1), dir: 'auto', autocomplete: 'off', oninput: e => { p.nama = e.target.value; ingat(); } }))));
  }
  function butangToken(token, warna, ubah, guna) {
    const seterusnya = () => { let i = JENIS.indexOf(token); do i = (i + 1) % JENIS.length; while (guna.includes(JENIS[i]) && JENIS[i] !== token); ubah(JENIS[i]); ingat(); };
    return h('button', { type: 'button', className: 'pilih-token', title: kt('token', kt('h_' + token)), 'aria-label': kt('token', kt('h_' + token)), onclick: seterusnya }, lencana(token, warna));
  }
  function isiSet() {
    set = sets.find(s => s.id === T.setId) || sets[0];
    $('f-set').replaceChildren(...sets.map(s => h('option', { value: s.id, textContent: `${s.tajuk} ${kt('soalan_n', s.soalan.length)}` }))); $('f-set').value = set.id; topik();
  }
  const topik = () => { $('topik').textContent = set.tajuk; $('topik').dir = arah(set.tajuk); };

  // ---------- Permainan ----------
  function kocok(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function mula() {
    T.kelas = $('f-kelas').value.trim(); T.murid = $('f-murid').value; T.masa = +$('f-masa').value; T.setId = $('f-set').value; ingat(); isiSet();
    const satu = T.mod === 'kelas';
    // Nama yang sama dibezakan supaya jawapan setiap pemain tidak bercampur
    const nama = T.pemain.map((p, i) => p.nama.trim() || `Pemain ${i + 1}`).map((n, i, L) => L.indexOf(n) !== i ? `${n} (${i + 1})` : n);
    G = { id: uid(), mula: new Date(), satu, n: 0, sibuk: false, tamat: false, log: [], baris: [], giliran: 0, murid: satu ? [...new Set(T.murid.split(/[\n,;]+/).map(x => x.trim().slice(0, 40)).filter(Boolean))] : [],
      pemain: satu ? [{ nama: 'Satu kelas', token: T.tokenKelas, warna: WARNA[0], petak: 1 }] : T.pemain.slice(0, T.bil).map((p, i) => ({ nama: nama[i], token: p.token, warna: WARNA[i], petak: 1 })) };
    G.pemain.forEach(p => { p.betul = p.salah = 0; });
    papan.pasang(G.pemain); papan.pandang(false); $('t-mula').hidden = $('t-tamat').hidden = true; $('konfeti').replaceChildren(); $('kiub').dataset.n = 0; $('kiub').classList.remove('golek');
    $('b-langkau').hidden = G.pemain.length < 2 && G.murid.length < 2; document.body.classList.toggle('satu', satu);
    segar(); kata('k_mula'); Bunyi.ding(); $('b-baling').focus();
  }
  const penjawab = () => G.satu ? (G.murid.length ? G.murid[G.giliran % G.murid.length] : 'Satu kelas') : G.pemain[G.n].nama;
  let ayat = null;   // disimpan supaya mesej boleh ditukar bahasanya
  const kata = (k, v, jenis = '') => { ayat = [k, v, jenis]; $('kata').textContent = kt(k, v); $('kata').className = 'kata ' + jenis; };
  function segar() {
    const p = G.pemain[G.n]; $('kad-giliran').style.setProperty('--w', p.warna);
    $('g-token').replaceChildren(lencana(p.token, p.warna)); $('g-nama').textContent = papar(penjawab()); $('g-nama').dir = arah(papar(penjawab())); $('g-petak').textContent = kt('petak', p.petak);
    $('kedudukan').replaceChildren(...G.pemain.map((x, i) => {
      const e = h('li', { className: i === G.n ? 'kini' : '' }, lencana(x.token, x.warna), h('span', { className: 'nama', textContent: papar(x.nama), dir: 'auto' }), h('b', { textContent: kt('petak', x.petak) }), h('span', { className: 'lorong' }, h('i')), h('small', { textContent: kt('kira', { b: x.betul, s: x.salah }) }));
      e.style.setProperty('--w', x.warna); e.style.setProperty('--p', x.petak + '%'); return e;
    }));
    papan.aktif(G.n); $('b-baling').disabled = $('b-langkau').disabled = G.sibuk || G.tamat; $('b-henti').disabled = $('b-ulang').disabled = G.sibuk;
  }
  function seterusnya() { G.sibuk = false; G.giliran++; G.n = (G.n + 1) % G.pemain.length; segar(); if (G.pemain.length > 1 || G.murid.length > 1) { Bunyi.ding(); $('kad-giliran').classList.remove('baharu'); void $('kad-giliran').offsetWidth; $('kad-giliran').classList.add('baharu'); } if (!document.activeElement || document.activeElement === document.body) $('b-baling').focus(); }

  // Lontaran adil 1-6 (nilai 252-255 dibuang supaya setiap nombor sama peluang)
  function rawak6() { const b = new Uint8Array(1); do crypto.getRandomValues(b); while (b[0] > 251); return b[0] % 6 + 1; }
  async function baling() {
    if (!G || G.sibuk || G.tamat) return;
    const kini = G, p = G.pemain[G.n], n = rawak6(), kiub = $('kiub'); G.sibuk = true; segar(); kata('k_golek'); Bunyi.dadu();
    kiub.classList.remove('golek'); void kiub.offsetWidth; kiub.dataset.n = n; kiub.classList.add('golek'); await rehat(1150); if (G !== kini) return;
    kata('k_dapat', n); await rehat(650);
    if (p.petak + n > 100) { kata('k_lebih', { n, m: 100 - p.petak, p: p.petak }, 'salah'); await rehat(2300); return seterusnya(); }
    const betul = await tanya(p, n);
    if (!betul) { kata('k_salah', p.petak, 'salah'); await rehat(900); return seterusnya(); }
    kata('k_betul', n, 'betul'); await papan.langkah(G.n, n, Bunyi.pop); p.petak += n; segar();
    const ke = TANGGA[p.petak] || ULAR[p.petak];
    if (ke) {
      const naik = ke > p.petak; kata(naik ? 'k_tangga' : 'k_ular', ke, naik ? 'betul' : 'salah');
      await papan.lalu(G.n, x => x ? Bunyi.naik() : Bunyi.turun()); p.petak = ke; segar(); await rehat(500);
    }
    simpanSemasa(); if (p.petak === 100) return tamat(p); await rehat(300); seterusnya();
  }

  // ---------- Soalan ----------
  function tanya(p, n) {
    if (!G.baris.length) { G.baris = kocok(set.soalan); if (G.baris.length > 1 && G.baris.at(-1) === G.akhir) G.baris.unshift(G.baris.pop()); }
    const s = G.akhir = G.baris.pop(), nama = penjawab(), had = T.masa; let baki = had, jeda = false, siap = false, lama = performance.now(), detik = 6;
    return new Promise(selesai => {
      const jam = $('q-masa'), bar = $('q-bar'); $('t-soalan').hidden = false; $('kad-soalan').style.setProperty('--w', p.warna);
      $('q-token').replaceChildren(lencana(p.token, p.warna)); $('q-nama').textContent = papar(nama); $('q-hadiah').textContent = kt('hadiah', n); $('q-teks').textContent = s.q; $('q-teks').dir = arah(s.q);
      $('q-hasil').hidden = true; $('q-jam').hidden = !had; $('b-jeda').textContent = kt('jeda'); $('b-jeda').hidden = !had;
      const butang = kocok(s.a.map((t, i) => [t, i])).map(([t, i], k) => { const b = h('button', { type: 'button', className: 'jawab', onclick: () => jawab(i, b) }, h('span', { textContent: kt('huruf')[k], 'aria-hidden': 'true' }), teks('b', t)); b._i = i; return b; });
      $('q-pilihan').replaceChildren(...butang); $('q-pilihan').dir = arah(s.a[0]); $('kad-soalan').scrollTop = 0; $('q-teks').focus({ preventScroll: true });
      const lukis = () => { jam.textContent = Math.ceil(baki); bar.style.width = baki / had * 100 + '%'; $('q-jam').classList.toggle('akhir', baki <= 5); }; if (had) lukis();
      $('b-jeda').onclick = () => { jeda = !jeda; $('b-jeda').textContent = kt(jeda ? 'sambung' : 'jeda'); };
      const t = had && setInterval(() => { const m = performance.now(), d = (m - lama) / 1000; lama = m; if (jeda || siap) return; baki = Math.max(0, baki - d); lukis(); if (baki <= 5 && Math.ceil(baki) < detik) { detik = Math.ceil(baki); if (detik) Bunyi.amaran(); } if (!baki) { Bunyi.ding(); jawab(-1); } }, 100);
      function jawab(i, b) {
        if (siap) return; siap = true; clearInterval(t); const ok = i === s.betul; ok ? p.betul++ : p.salah++;
        G.log.push({ pemain: nama, soalanId: s.id || '', soalan: s.q, pilihan: i < 0 ? '(masa tamat)' : s.a[i], jawapanBetul: s.a[s.betul], betul: ok, petak: p.petak, dadu: n }); simpanSemasa();
        for (const x of butang) { x.disabled = true; if (x._i === s.betul) x.classList.add('betul'); } if (!ok) b?.classList.add('salah'); $('b-jeda').hidden = true;
        const tutup = () => { $('t-soalan').hidden = true; segar(); selesai(ok); };
        if (i >= 0) ok ? Bunyi.betul() : Bunyi.salah();
        $('q-hasil').hidden = false; $('q-hasil').className = 'q-hasil ' + (ok ? 'betul' : 'salah'); $('q-kata').textContent = ok ? kt('k_betul', n) : kt(i < 0 ? 'q_tamat' : 'q_salah');
        // Jawapan salah menunggu guru supaya sempat dibincangkan
        $('b-terus').hidden = ok; if (ok) rehat(1300).then(tutup); else { $('b-terus').onclick = tutup; $('b-terus').focus(); }
      }
    });
  }

  // ---------- Rekod dan keputusan ----------
  function rekod(selesai = false, pemenang = '') { return { id: G.id, masa: G.mula.toISOString(), kelas: T.kelas, setId: set.id, set: set.tajuk, mod: G.satu ? 'kelas' : 'pemain', selesai, pemenang, tempoh: Math.round((Date.now() - G.mula) / 1000), pemain: G.pemain.map(p => ({ nama: p.nama, petak: p.petak })), jawapan: G.log }; }
  const simpanSemasa = () => simpan('ut-semasa', G.log.length ? rekod() : null);
  function hantarRekod(selesai, pemenang) {
    const kini = G, st = $('status-simpan'); if (!G.log.length) { st.textContent = kt('s_tiada'); return; }
    if (!TT.rekod(rekod(selesai, pemenang))) { st.textContent = kt('s_sekat'); return; }
    simpan('ut-semasa', null);
    if (!TT.sedia) { st.textContent = kt('s_peranti'); return; }
    st.textContent = kt('s_hantar'); TT.hantar().then(ok => { if (G === kini) st.textContent = kt(ok ? 's_ok' : 's_nanti'); });
  }
  async function tamat(juara) {
    G.tamat = true; G.sibuk = false; segar(); const kini = G, turutan = [...G.pemain].sort((a, b) => b.petak - a.petak), depan = turutan[0].petak > 1 && turutan[0].petak !== turutan[1]?.petak && !G.satu ? turutan[0] : null, menang = juara || depan;
    $('h-tamat').textContent = juara ? (G.satu ? kt('t_kelas') : kt('t_menang', papar(juara.nama))) : menang ? kt('t_depan', papar(menang.nama)) : G.satu ? kt('t_sampai', turutan[0].petak) : kt('t_seri');
    $('raikan').replaceChildren(...(juara ? ['singa', 'gajah', 'panda', 'zirafah', 'penguin'] : [turutan[0].token]).map(k => lencana(k)));
    $('ringkas').replaceChildren(...turutan.map(p => h('li', {}, lencana(p.token, p.warna), h('span', { textContent: papar(p.nama), dir: 'auto' }), h('b', { textContent: kt('petak', p.petak) })))); $('ringkas').hidden = G.satu;
    const nama = G.satu ? [...new Set(G.log.map(x => x.pemain))] : G.pemain.map(p => p.nama); $('semakan').replaceChildren(...nama.map(semak));
    hantarRekod(!!juara, menang ? menang.nama : '');
    if (juara) { kata('k_100', undefined, 'betul'); Bunyi.menang(); $('konfeti').replaceChildren(...Array.from({ length: 70 }, (_, i) => { const e = h('i'); e.style.cssText = `--x:${Math.random() * 100}%;--d:${Math.random() * 1.6}s;--c:${WARNA[i % 6]}`; return e; })); await rehat(1500); }
    if (G === kini) { papan.raikan(); $('t-tamat').hidden = false; $('t-tamat').scrollTop = 0; $('b-lagi').focus({ preventScroll: true }); }
  }
  function semak(nama) {
    const L = G.log.filter(x => x.pemain === nama), b = L.filter(x => x.betul).length;
    return h('details', { open: G.satu && !G.murid.length }, h('summary', {}, h('b', { textContent: papar(nama), dir: 'auto' }), h('span', { textContent: kt('kira', { b, s: L.length - b }) })),
      h('ol', {}, L.length ? L.map(x => h('li', {}, teks('p', x.soalan), !x.betul && h('div', { className: 'tanda-salah', dir: arah(papar(x.pilihan)), textContent: '✗ ' + papar(x.pilihan) }), h('div', { className: 'tanda-betul', dir: arah(x.jawapanBetul), textContent: '✓ ' + x.jawapanBetul }))) : h('li', { className: 'nota', textContent: kt('tiada') })));
  }

  // ---------- Kawalan ----------
  function keMula() { G = null; papan.pasang([]); papan.pandang(true); $('t-tamat').hidden = true; $('konfeti').replaceChildren(); $('t-mula').hidden = false; binaMula(); }
  const rupa = () => { Bunyi.hidup = T.bunyi; $('b-bunyi').setAttribute('aria-pressed', String(T.bunyi)); $('b-bunyi').title = kt(T.bunyi ? 'bunyi_1' : 'bunyi_0'); $('i-bunyi').toggleAttribute('hidden', !T.bunyi); $('i-senyap').toggleAttribute('hidden', T.bunyi); };
  $('mod-kelas').onclick = () => { T.mod = 'kelas'; ingat(); mod(); }; $('mod-pemain').onclick = () => { T.mod = 'pemain'; ingat(); mod(); };
  $('b-mula').onclick = $('b-lagi').onclick = mula; $('b-tukar').onclick = keMula; $('b-baling').onclick = $('kiub-btn').onclick = baling;
  $('b-langkau').onclick = () => { if (G && !G.sibuk && !G.tamat) { kata('k_langkau'); seterusnya(); } };
  $('b-henti').onclick = () => { if (G && !G.sibuk && confirm(kt('p_henti'))) tamat(); };
  $('b-ulang').onclick = () => { if (!G || G.sibuk) return; if (G.log.length && !confirm(kt('p_ulang'))) return; if (G.log.length) hantarRekod(false, ''); mula(); };
  $('b-bunyi').onclick = () => { T.bunyi = !T.bunyi; ingat(); rupa(); };
  $('b-penuh').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch(() => {});
  $('f-set').onchange = e => { T.setId = e.target.value; ingat(); isiSet(); };
  $('kiri-haiwan').replaceChildren(...['singa', 'gajah', 'penguin'].map(k => lencana(k))); $('kanan-haiwan').replaceChildren(...['zebra', 'monyet', 'panda'].map(k => lencana(k)));
  let nota = null; const catat = k => { nota = k; $('nota-mula').textContent = k ? kt(k) : ''; };
  // Tukar bahasa bila-bila masa tanpa mengganggu permainan atau medan yang sudah diisi
  addEventListener('bahasa', () => {
    papan.label(kt('start'), kt('finish')); rupa(); catat(nota); papan.status($('nota-3d').dataset.k || '');
    if (G) { segar(); if (ayat) kata(...ayat); } else { T.setId = $('f-set').value || T.setId; isiSet(); mod(); }
  });
  papan.rehat = () => !$('t-soalan').hidden || !$('t-tamat').hidden;
  papan.status = k => { const n = $('nota-3d'); n.dataset.k = k; n.textContent = k ? kt('p3_' + k) : ''; };
  $('f-paparan').onchange = e => { T.paparan = e.target.value; ingat(); papan.pilih(T.paparan); };
  keMula(); Bahasa.guna(); papan.pilih(T.paparan);

  if (!TT.sedia) catat('n_putus');
  else {
    catat('n_muat'); TT.hantar();
    TT.api('boot').then(d => { const baru = d.sets.filter(sah); if (!baru.length) throw new Error('Tiada topik dalam database.'); sets = baru; simpan('ut-set', sets); catat(null); if (!G) isiSet(); })
      .catch(() => catat('n_gagal'));
  }
})();
