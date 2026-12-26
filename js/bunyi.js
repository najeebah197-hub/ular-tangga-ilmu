/* Semua bunyi dijana oleh pelayar, tiada fail audio */
(() => {
  let ac, hidup = true;
  const mula = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; };
  const cuba = fn => (...a) => { if (!hidup) return; try { mula(); fn(...a); } catch { /* pelayar tanpa audio */ } };
  function nota(f, t, panjang, kuat, jenis = 'sine', ke) {
    const o = ac.createOscillator(), g = ac.createGain(), m = ac.currentTime + t; o.type = jenis; o.frequency.setValueAtTime(f, m); if (ke) o.frequency.exponentialRampToValueAtTime(ke, m + panjang);
    g.gain.setValueAtTime(.0001, m); g.gain.exponentialRampToValueAtTime(kuat, m + .012); g.gain.exponentialRampToValueAtTime(.0001, m + panjang); o.connect(g).connect(ac.destination); o.start(m); o.stop(m + panjang + .02);
  }
  let hingar;
  function desir(t, panjang, kuat, f, q = 1) {
    if (!hingar) { hingar = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hingar.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const b = ac.createBufferSource(), p = ac.createBiquadFilter(), g = ac.createGain(), m = ac.currentTime + t; b.buffer = hingar; b.loop = true; p.type = 'bandpass'; p.frequency.value = f; p.Q.value = q;
    g.gain.setValueAtTime(.0001, m); g.gain.exponentialRampToValueAtTime(kuat, m + Math.min(.15, panjang / 4)); g.gain.exponentialRampToValueAtTime(.0001, m + panjang); b.connect(p).connect(g).connect(ac.destination); b.start(m, Math.random()); b.stop(m + panjang + .02);
  }
  window.Bunyi = {
    set hidup(v) { hidup = v; }, get hidup() { return hidup; },
    dadu: cuba(() => { for (let t = 0, j = .05; t < .95; t += j, j *= 1.13) { desir(t, .045, .5, 1500 + Math.random() * 1800, 3); nota(180 + Math.random() * 120, t, .05, .07, 'triangle'); } }),
    pop: cuba(k => nota(430 + k * 55, 0, .1, .2, 'sine', 820 + k * 70)),
    naik: cuba(() => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => nota(f, i * .1, .3, .13, 'triangle')); [2093, 2637, 3136].forEach((f, i) => nota(f, .65 + i * .08, .4, .05)); }),
    turun: cuba(() => { nota(980, 0, 1.15, .16, 'sine', 130); nota(150, 1.15, .1, .14, 'square', 95); nota(120, 1.32, .18, .14, 'square', 70); }),
    ding: cuba(() => { nota(1175, 0, .5, .12); nota(1760, .02, .4, .05); }),
    betul: cuba(() => [659, 880, 1109].forEach((f, i) => nota(f, i * .08, .25, .13, 'triangle'))),
    salah: cuba(() => [294, 220].forEach((f, i) => nota(f, i * .16, .26, .13, 'triangle'))),
    amaran: cuba(() => nota(900, 0, .08, .1, 'square')),
    menang: cuba(() => { [[523, 0], [523, .15], [523, .3], [698, .45], [880, .75], [784, .95], [880, 1.1], [1047, 1.25]].forEach(([f, t], i) => { nota(f, t, i > 6 ? 1.2 : .3, .14, 'triangle'); nota(f / 2, t, .3, .06, 'sawtooth'); }); desir(1.1, 2.6, .2, 1100, .5); desir(1.3, 2.2, .14, 2200, .7); })
  };
})();
