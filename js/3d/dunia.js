/* Dunia zoo 3D (three.js). Papan3D mempunyai kaedah yang sama seperti Papan 2D: pasang, aktif, langkah, lalu, label. */
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/GLTFLoader.js';
import { mergeGeometries } from '../../vendor/three/BufferGeometryUtils.js';
import { Reflector } from '../../vendor/three/Reflector.js';
import { Sky } from '../../vendor/three/Sky.js';
import * as X from './tekstur.js';
import { Kesan } from './kesan.js';

const { TANGGA, ULAR, WARNA_ULAR, pusat } = Zoo, ATAS = .02;
const dunia = (p, y = ATAS) => new THREE.Vector3((p.x - 500) / 100, y, (p.y - 500) / 100), jepit = THREE.MathUtils.clamp, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const TENANG = matchMedia('(prefers-reduced-motion:reduce)').matches, tunggu = ms => new Promise(r => setTimeout(r, ms));
const animasi = (ms, fn) => new Promise(siap => { const mula = performance.now(), f = t => { const p = jepit((t - mula) / ms, 0, 1); fn(p); p < 1 ? requestAnimationFrame(f) : siap(); }; requestAnimationFrame(f); });
let benih = 77; const acak = (a = 0, b = 1) => { benih = (benih * 16807) % 2147483647; return a + (b - a) * benih / 2147483647; };
const uT = { value: 0 };

// Tambahan pada bahan PBR: rim Fresnel, subsurface scattering, hingar bump dan goyangan angin
function hias(m, { rim = 0, warnaRim = '#cfe8ff', sss = 0, warnaSss = '#ff9a5c', bulu = 0, angin = 0 } = {}) {
  const u = { uRim: { value: rim }, uWarnaRim: { value: new THREE.Color(warnaRim) }, uSss: { value: sss }, uWarnaSss: { value: new THREE.Color(warnaSss) } }; m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uT });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vObj;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vObj = position; ${angin ? `{ vec3 w = vec3(0.);
      #ifdef USE_INSTANCING
        w = instanceMatrix[3].xyz;
      #endif
      float k = ${angin.toFixed(3)} * max(0., position.y); transformed.x += k * (sin(uT * 1.3 + w.x * .6 + w.z * .4 + position.x) + .4 * sin(uT * 3.1 + position.y * 3. + w.x)); transformed.z += k * .6 * sin(uT * 1.1 + w.z * .7 + position.z * 1.5); }` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uRim, uSss; uniform vec3 uWarnaRim, uWarnaSss; varying vec3 vObj;
      float hh(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float hn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${bulu ? `\n{ vec3 q = vObj * 58.; normal = normalize(normal + ${bulu.toFixed(3)} * (vec3(hn(q), hn(q + 31.), hn(q + 67.)) - .5)); }` : ''}`)
      .replace('#include <opaque_fragment>', `
      { vec3 V = normalize(vViewPosition); float f = pow(1. - clamp(dot(normal, V), 0., 1.), 3.2); outgoingLight += uWarnaRim * f * uRim;
      #if NUM_DIR_LIGHTS > 0
        vec3 L = directionalLights[0].direction; float tembus = pow(clamp(dot(V, -normalize(L + normal * .35)), 0., 1.), 2.5), balut = max(0., (dot(normal, L) + .6) / 1.6) - max(0., dot(normal, L));
        outgoingLight += diffuseColor.rgb * uWarnaSss * directionalLights[0].color * (tembus * .55 + balut * .16) * uSss;
      #endif
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `hias${bulu}|${angin}`; return m;
}

export class Papan3D {
  static async bina(kanvas, bingkai, papan2, pilihan) { const p = new Papan3D(kanvas, bingkai, papan2, pilihan); await p.sedia(); return p; }
  constructor(kanvas, bingkai, papan2, { aras, automatik, gagal }) {
    Object.assign(this, { kanvas, bingkai, papan2, aras, automatik, gagal }); this.token = []; this.zarah = []; this.sinema = 1; this.sasarSinema = 1; this.mula = 'START'; this.tamat = 'FINISH'; this.bil = 0; this.masaRangka = [];
    const r = this.r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; this.dedahan = .62;
    kanvas.addEventListener('webglcontextlost', this._hilang = e => { e.preventDefault(); this.gagal('hilang'); });
    this.s = new THREE.Scene(); this.kam = new THREE.PerspectiveCamera(30, 1, .5, 900); this.kam.layers.enable(1);
  }
  async sedia() {
    const muat = new GLTFLoader().loadAsync(new URL('../../assets/zoo.glb', import.meta.url).href); await Promise.all([document.fonts.load('700 40px Fredoka', '100'), document.fonts.load('700 40px Cairo', 'بداية')]).catch(() => {});
    const glb = await muat; this.bahanAsas(); this.model = {};
    // Verteks dikuantumkan dalam fail; dijadikan float semula supaya boleh diduplikasi (instancing)
    glb.scene.updateMatrixWorld(true); glb.scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, a = new Float32Array(P.count * 3), n = new Float32Array(P.count * 3), c = new Float32Array(P.count * 3), v = V3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(a, i * 3); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(n, i * 3); if (C) v.fromBufferAttribute(C, i).toArray(c, i * 3); else c.fill(1, i * 3, i * 3 + 3); }
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(a, 3)); h.setAttribute('normal', new THREE.BufferAttribute(n, 3)); h.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) { const U = g.attributes.uv, u = new Float32Array(U.count * 2); for (let i = 0; i < U.count; i++) { u[i * 2] = U.getX(i); u[i * 2 + 1] = U.getY(i); } h.setAttribute('uv', new THREE.BufferAttribute(u, 2)); } h.setIndex(g.index);
      let k = o; while (k && !/^(token|ular|trofi|gerbang|pagar|tanglung|batu|cendawan|pokok)/.test(k.name)) k = k.parent; const nama = k.name.replace(/_\d+$/, ''); (this.model[nama] ||= []).push([h, o.material.name]); });
    this.cahaya(); this.tanah(); this.alam(); this.kolam(); this.binaPapan(); this.udara();
    this.tukarAras(this.aras); this.saiz(); addEventListener('resize', this._saiz = () => this.saiz());
    try { await this.r.compileAsync(this.s, this.kam); } catch { /* disusun semasa rangka pertama */ }
    if (this.r.getContext().isContextLost()) throw new Error('WebGL'); this.hidup = true; this.lama = performance.now(); this.gelung();
  }
  bahanAsas() {
    const M = this.bahan = {}, std = o => new THREE.MeshStandardMaterial(o), T = X.tekstur, kayu = this.kayu = X.kayu();
    M.vc = hias(std({ vertexColors: true, roughness: .72 }), { rim: .3, sss: .55, bulu: .5 });
    M.kilat = hias(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .12, clearcoat: 1 }), { rim: .15 });
    M.emas = hias(std({ vertexColors: true, roughness: .24, metalness: .95 }), { rim: .5, warnaRim: '#ffd98a' });
    M.cahaya = std({ vertexColors: true, emissive: '#ffb347', emissiveIntensity: 1.25, roughness: .5 });
    M.batu = hias(std({ vertexColors: true, roughness: .92 }), { rim: .12, bulu: 1.1 });
    M.kulit = std({ vertexColors: true, roughness: .95 }); { const b = X.kayu(128, 128); M.kulit.bumpMap = T(b.tinggi, { ulang: [1, 1] }); M.kulit = hias(M.kulit, { rim: .1, bulu: .9 }); }
    M.kayu = hias(std({ map: T(kayu.map, { warna: true, ulang: [1, 1] }), normalMap: T(kayu.normal, { ulang: [1, 1] }), roughnessMap: T(kayu.kasar, { ulang: [1, 1] }), roughness: 1 }), { rim: .12 });
    M.daun = hias(std({ vertexColors: true, map: X.teksturAlfa(X.daun()), alphaTest: .42, side: THREE.DoubleSide, roughness: .7 }), { rim: .1, warnaRim: '#eaffc0', sss: 1.5, warnaSss: '#d8f25a', angin: .012 });
    M.warna = c => hias(new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: .3, clearcoat: .8, clearcoatRoughness: .2 }), { rim: .45, warnaRim: c });
  }
  jaring(nama, ganti = {}) { const g = new THREE.Group(); for (const [h, b] of this.model[nama]) { if (ganti[b] === null) continue; const m = new THREE.Mesh(h, ganti[b] || this.bahan[b]); m.castShadow = m.receiveShadow = true; g.add(m); } return g; }
  banyak(nama, L, ganti = {}, bayang = true) { for (const [h, b] of this.model[nama]) { if (ganti[b] === null) continue; const m = new THREE.InstancedMesh(h, ganti[b] || this.bahan[b], L.length), o = new THREE.Object3D(); L.forEach(([x, z, s = 1, p = 0, y], i) => { o.position.set(x, y ?? this.tinggi(x, z), z); o.rotation.y = p; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = bayang; m.receiveShadow = true; m.frustumCulled = false; this.s.add(m); } }

  // ---------- Langit atmosfera, matahari, bayang ----------
  cahaya() {
    const s = this.s, arah = this.arah = V3(-.62, .56, -.72).normalize(), suria = this.suria = V3(-.62, .3, -.72).normalize(), langit = this.langit = new Sky(); langit.scale.setScalar(800); const u = langit.material.uniforms; u.turbidity.value = 2; u.rayleigh.value = 2.1; u.mieCoefficient.value = .004; u.mieDirectionalG.value = .82; u.sunPosition.value.copy(suria); langit.material.fragmentShader = langit.material.fragmentShader.replace('vec4( retColor, 1.0 )', 'vec4( max( vec3( 0. ), mix( vec3( dot( retColor, vec3( .33 ) ) ), retColor, 2.1 ) ) * vec3( .5, .68, .92 ), 1.0 )'); s.add(langit);
    const p = new THREE.PMREMGenerator(this.r), e = new THREE.Scene(), l = new Sky(); l.scale.setScalar(800); Object.entries(u).forEach(([k, v]) => l.material.uniforms[k].value = v.value); e.add(l); const tanah = new THREE.Mesh(new THREE.CircleGeometry(400, 32).rotateX(-Math.PI / 2).translate(0, -4, 0), new THREE.MeshBasicMaterial({ color: '#4f7a3a' })); e.add(tanah); s.environment = p.fromScene(e, 0, .1, 1000).texture; s.environmentIntensity = .55; p.dispose();
    s.fog = new THREE.FogExp2('#b9d9ea', .0125); s.add(new THREE.HemisphereLight('#cfe9ff', '#8aa35c', .9));
    const m = this.matahari = new THREE.DirectionalLight('#ffe3b8', 4.2); m.position.copy(arah).multiplyScalar(40); m.castShadow = true; const c = m.shadow.camera; c.left = c.bottom = -15; c.right = c.top = 15; c.near = 10; c.far = 75; m.shadow.mapSize.set(2048, 2048); m.shadow.radius = 3.5; m.shadow.bias = -.0004; m.shadow.normalBias = .025; s.add(m, m.target);
    const isi = new THREE.DirectionalLight('#dbeaff', .9); isi.position.set(3, 8, 12); s.add(isi);
  }
  tinggi(x, z) {
    const d = Math.max(Math.abs(x), Math.abs(z)), k = THREE.MathUtils.smoothstep(d, 7.5, 30), bukit = X.fbm(x * .055 + 40, z * .055 + 40, 4) * 8.5 * k * k + X.fbm(x * .3 + 9, z * .3 + 9, 3) * .5 * THREE.MathUtils.smoothstep(d, 6.5, 10), p = Math.hypot(x - this.kx, (z - this.kz) * 1.15);
    return (bukit - .2 * THREE.MathUtils.smoothstep(d, 6.5, 10)) * THREE.MathUtils.smoothstep(p, 3.3, 7) - .55 * (1 - THREE.MathUtils.smoothstep(p, 2.1, 3.6)) - .3;
  }
  // Tanah: displacement map menaikkan bukit dan melekukkan kolam dalam GPU
  tanah() {
    this.kx = 9.4; this.kz = -6.6; const L = 150, n = 256, H = new Uint16Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[(n - 1 - j) * n + i] = THREE.DataUtils.toHalfFloat(this.tinggi((i / (n - 1) - .5) * L, (j / (n - 1) - .5) * L));
    const t = new THREE.DataTexture(H, n, n, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    const g = new THREE.PlaneGeometry(L, L, 255, 255).rotateX(-Math.PI / 2), P = g.attributes.position, N = g.attributes.normal, v = V3(), e = .3; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); v.set(this.tinggi(x - e, z) - this.tinggi(x + e, z), 2 * e, this.tinggi(x, z - e) - this.tinggi(x, z + e)).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
    const r = X.rumput(), U = { ulang: [34, 34] }, m = new THREE.MeshStandardMaterial({ map: X.tekstur(r.map, { warna: true, ...U }), normalMap: X.tekstur(r.normal, U), roughnessMap: X.tekstur(r.kasar, U), displacementMap: t, displacementScale: 1 }); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; this.s.add(o);
  }
  alam() {
    const jauh = (x, z, k = 1) => Math.hypot(x - this.kx, z - this.kz) > 4 * k, P = [[[-8.6, -8.2, 1.05, 0], [6.2, -10.8, .95, 2], [-15, -3, 1.3, 1], [15.5, 1, 1.25, 3], [-13, 6, 1.2, 4]], [[-5.2, -10.6, .95, 1], [14.6, -9.6, 1.2, 2], [-11.8, -13, 1.3, 5], [12.4, 8.5, 1.1, 1]], [[-11.8, -5.4, .85, 2], [4.2, -13.5, 1.1, 4], [13.2, -3.2, .8, 0]]];
    for (let i = 0; i < 74; i++) { const a = acak(0, 6.283), d = acak(17, 52), x = Math.cos(a) * d, z = Math.sin(a) * d; if (jauh(x, z, 1.6)) P[i % 11 === 0 ? 2 : i % 2].push([x, z, acak(1.1, 2.1), a * 7]); }
    P.forEach((L, i) => { this.banyak(`pokok${i + 1}_batang`, L, { vc: this.bahan.kulit }); this.banyak(`pokok${i + 1}_daun`, L); });
    const g = this.jaring('gerbang'); g.position.set(-.4, this.tinggi(0, -8.4), -8.4); g.scale.setScalar(.9); this.s.add(g);
    const pagar = []; for (let x = -13; x <= 13; x += 1.98) if (Math.abs(x + .4) > 2.6 && jauh(x, -8.2, .8)) pagar.push([x, -8.3, 1, 0]); for (let z = -7; z < 12; z += 1.98) pagar.push([-10.6, z, 1, Math.PI / 2]); for (let z = -2; z < 12; z += 1.98) pagar.push([10.6, z, 1, Math.PI / 2]); this.banyak('pagar', pagar);
    this.banyak('tanglung', [[-6.3, -6.2, 1.1], [6.3, -6.2, 1.1, 1], [-6.5, 6.3, 1.1, 2], [6.5, 6.3, 1.1, 3]]);
    const B1 = [], B2 = []; for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283, d = acak(2.75, 3.3); (i % 2 ? B1 : B2).push([this.kx + Math.cos(a) * d, this.kz + Math.sin(a) * d / 1.15, acak(.4, .95), a * 5]); } B1.push([-7.4, -6.8, 1.1, 1], [-7.7, 1.6, .8, 2], [7.6, 3.2, .9, 0]); B2.push([-8.2, -6.2, .7, 3], [8, 5.5, 1, 1], [-3.8, -7.4, .5, 4]); this.banyak('batu1', B1, { vc: this.bahan.batu }); this.banyak('batu2', B2, { vc: this.bahan.batu });
    this.banyak('cendawan', [[-6.9, -7.2, .7], [-7.3, -5.8, .45, 1], [5.4, -7.5, .6, 2], [-6.8, 3.2, .7, 1], [7, .6, .6, 2], [2.9, -7.6, .45, 1]]);
    for (const [k, x, z, s, p] of [['gajah', -3.6, -7.6, 1.75, .25], ['zirafah', 2.7, -7.7, 1.9, -.2], ['singa', -7.6, -3.6, 1.7, .9], ['zebra', -7.7, .2, 1.6, 1.1], ['penguin', 6.6, -4.4, 1.15, -.5], ['panda', 7.6, 1.2, 1.6, -1.1], ['monyet', -7.6, 4.4, 1.4, 1.2]]) { const o = this.jaring('token_' + k, { warna: null }); o.position.set(x, this.tinggi(x, z) - .14 * s, z); o.scale.setScalar(s); o.rotation.y = p; this.s.add(o); (this.penonton ||= []).push(o); }
    // Rumput dan bunga: kad beralfa yang bergoyang
    const kad = (w, h) => { const a = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), b = a.clone().rotateY(Math.PI / 2), g = mergeGeometries([a, b]), N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); return g; };
    const tabur = (g, m, n, had, warna) => { const I = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0; while (i < n) { const d = Math.sqrt(acak()) * had, a = acak(0, 6.283), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) < 6.1 || !jauh(x, z, .82)) continue; o.position.set(x, this.tinggi(x, z) - .02, z); o.rotation.y = a * 9; o.scale.setScalar(acak(.6, 1.25)); o.updateMatrix(); I.setMatrixAt(i, o.matrix); if (warna) I.setColorAt(i, c.set(warna[i % warna.length])); i++; } I.receiveShadow = true; I.frustumCulled = false; I.layers.set(1); this.s.add(I); return I; };
    this.rumput = tabur(kad(.62, .4), hias(new THREE.MeshStandardMaterial({ map: X.teksturAlfa(X.bilah()), alphaTest: .4, side: THREE.DoubleSide, roughness: .8 }), { sss: 1.1, warnaSss: '#d6f060', angin: .16 }), 5200, 24);
    this.bunga = tabur(new THREE.PlaneGeometry(.2, .2).rotateX(-1.1).translate(0, .26, 0), hias(new THREE.MeshStandardMaterial({ map: X.teksturAlfa(X.bunga()), alphaTest: .5, side: THREE.DoubleSide, roughness: .7 }), { sss: .8, warnaSss: '#ffffff', angin: .16 }), 420, 17, ['#ffffff', '#ff9ec0', '#ffd54a', '#c9a2ff', '#ff8a65']);
  }
  // ---------- Kolam: pantulan satah + peta aliran + Fresnel ----------
  kolam() {
    const n = X.tekstur(X.riak(), { ulang: [1, 1] }), a = X.tekstur(X.aliran()), k = new Reflector(new THREE.CircleGeometry(3.7, 48), { textureWidth: 512, textureHeight: 512, clipBias: .003, multisample: 0, shader: { name: 'Kolam',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tRiak: { value: n }, tAliran: { value: a }, uT, uCermin: { value: 1 }, uSuria: { value: this.arah } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vC; varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vC = textureMatrix * vec4(position, 1.); vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse, tRiak, tAliran; uniform float uT, uCermin; uniform vec3 uSuria; varying vec4 vC; varying vec2 vU; varying vec3 vW;
        void main(){
          vec2 f = (texture2D(tAliran, vU).rg * 2. - 1.) * .55; float a = fract(uT * .16), b = fract(uT * .16 + .5); vec2 u = vU * 2.6;     // dua fasa aliran diadun supaya tiada lompatan
          vec3 n = mix(texture2D(tRiak, u - f * a).xyz, texture2D(tRiak, u + .37 - f * b).xyz, abs(a * 2. - 1.)) * 2. - 1.; vec3 N = normalize(vec3(n.x * .55, 1., n.y * .55)), V = normalize(cameraPosition - vW);
          float F = .04 + .96 * pow(1. - max(0., dot(N, V)), 4.), tepi = smoothstep(.32, .5, length(vU - .5)); vec3 dasar = mix(vec3(.012, .16, .2), vec3(.1, .42, .36), tepi), c;
          vec4 p = vC; p.xy += n.xy * .09 * p.w; vec3 cermin = mix(vec3(.45, .68, .85), texture2DProj(tDiffuse, p).rgb, uCermin);
          c = mix(dasar, cermin, clamp(F + .22, 0., 1.)); c += vec3(1., .85, .6) * pow(max(0., dot(N, normalize(uSuria + V))), 260.) * 5.; c += smoothstep(.45, .5, length(vU - .5) + n.x * .02) * .16;
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` } });
    Object.assign(k.material.uniforms, { uT, tRiak: { value: n }, tAliran: { value: a }, uSuria: { value: this.arah } }); k.rotation.x = -Math.PI / 2; k.scale.y = 1 / 1.15; k.position.set(this.kx, -.42, this.kz); this.s.add(k); this.air = k; const asal = k.onBeforeRender; this.cermin = 1;
    k.onBeforeRender = (...x) => { if (this.cermin && this.bil % this.cermin === 0) asal.apply(k, x); };
  }

  // ---------- Papan ----------
  binaPapan() {
    const s = this.s, J = this.papan2.jalan; this.jalan = {};
    // Nombor diletakkan di bucu yang paling jauh daripada ular dan tangga supaya tidak terlindung
    const halangan = []; for (const [a, o] of Object.entries(J)) for (let t = 0; t <= 1; t += .02) { const p = o.titik(t); halangan.push([p.x / 100, p.y / 100 - .07, TANGGA[a] ? .2 : t < .06 ? .24 : .15]); }
    this.nombor = {}; for (let n = 1; n <= 100; n++) { const c = pusat(n); let baik = null, m = -9; for (const [x, y] of [[-.26, -.27], [.26, -.27], [-.26, .25], [.26, .25]]) { if ((n === 1 || n === 100) && y > 0 !== (n === 100) && n === 1) continue; let d = .34; for (const [hx, hy, r] of halangan) d = Math.min(d, Math.hypot((c.x / 100 + x - hx) * .85, c.y / 100 + y - hy) - r); d += y < 0 ? .02 : 0; d += x < 0 ? .03 : 0; if (d > m) { m = d; baik = { x: n === 100 ? -.2 : x, y }; } } this.nombor[n] = baik; }
    this.bPapan = new THREE.MeshPhysicalMaterial({ roughness: 1, clearcoat: .22, clearcoatRoughness: .22, specularIntensity: .5, envMapIntensity: .7 }); const muka = new THREE.Mesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), this.bPapan); muka.receiveShadow = true; muka.position.y = 0; s.add(muka); this.catPapan();
    // Bingkai kayu: UV mengikut dunia supaya urat memanjang
    const G = []; for (const [w, d, x, z] of [[11, .5, 0, -5.25], [11, .5, 0, 5.25], [.5, 10, -5.25, 0], [.5, 10, 5.25, 0]]) { const r = .07, k = new THREE.Shape(), L = Math.max(w, d); k.moveTo(-.25 + r, -.4); k.lineTo(.25 - r, -.4); k.quadraticCurveTo(.25, -.4, .25, -.33); k.lineTo(.25, .16 - r); k.quadraticCurveTo(.25, .16, .25 - r, .16); k.lineTo(-.25 + r, .16); k.quadraticCurveTo(-.25, .16, -.25, .16 - r); k.lineTo(-.25, -.33); const g = new THREE.ExtrudeGeometry(k, { depth: L, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -L / 2), U = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < P.count; i++) U.setXY(i, P.getZ(i) * .22 + x + z, (P.getX(i) + P.getY(i)) * .8); if (w > d) g.rotateY(Math.PI / 2); g.translate(x, 0, z); G.push(g); }
    const b = new THREE.Mesh(mergeGeometries(G), this.bahan.kayu); b.castShadow = b.receiveShadow = true; s.add(b);
    const alas = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 14.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: X.tekstur(X.lembut()), color: '#10200c', transparent: true, opacity: .55, depthWrite: false })); alas.position.y = -.27; s.add(alas);
    const kubah = X.sisik(), nt = X.tekstur(kubah.normal, { ulang: [1, 1] }), kt = X.tekstur(kubah.kasar, { ulang: [1, 1] });
    Object.entries(ULAR).forEach(([a, k], i) => this.binaUlar(+a, J[a], WARNA_ULAR[i], nt, kt)); for (const a in TANGGA) this.binaTangga(+a, J[a]);
    this.trofi = this.jaring('trofi'); this.trofi.scale.setScalar(.52); this.trofi.position.copy(dunia(pusat(100))).add(V3(.22, 0, -.08)); s.add(this.trofi);
    // Cincin emisif di bawah token yang sedang bermain
    this.cincin = new THREE.Mesh(new THREE.RingGeometry(.4, .5, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); this.cincin.visible = false; s.add(this.cincin);
  }
  catPapan() {
    const t = X.papan(this.aras > 1 ? 2560 : 2048, this.nombor, this.mula, this.tamat), m = this.bPapan, a = this.r.capabilities.getMaxAnisotropy(); for (const k of ['map', 'normalMap', 'roughnessMap']) m[k]?.dispose();
    m.map = X.tekstur(t.map, { warna: true, aniso: a }); m.normalMap = X.tekstur(t.normal, { aniso: a }); m.roughnessMap = X.tekstur(t.kasar, { aniso: a }); m.normalScale.set(.8, .8); m.needsUpdate = true;
  }
  binaUlar(a, J, [gelap, cerah], nt, kt) {
    const n = 90, q = 14, P = new Float32Array((n + 1) * (q + 1) * 3), U = new Float32Array((n + 1) * (q + 1) * 2), I = [], panjang = J.L / 100; for (let i = 0; i <= n; i++) for (let j = 0; j <= q; j++) { const k = i * (q + 1) + j; U[k * 2] = i / n * panjang * 1.15; U[k * 2 + 1] = j / q; if (i < n && j < q) I.push(k, k + 1, k + q + 1, k + 1, k + q + 2, k + q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
    const T = x => { const c = x.clone(); c.repeat.set(2.4, 2); c.needsUpdate = true; return c; }, m = hias(new THREE.MeshPhysicalMaterial({ map: X.tekstur(X.corakUlar(gelap, cerah), { warna: true, ulang: [1, 1] }), normalMap: T(nt), roughnessMap: T(kt), normalScale: new THREE.Vector2(.9, .9), clearcoat: .4, clearcoatRoughness: .3, emissive: cerah, emissiveIntensity: 0 }), { rim: .3, warnaRim: cerah, sss: .8, warnaSss: cerah });
    const badan = new THREE.Mesh(g, m), hm = this.bahan.vc.clone(); hias(hm, { rim: .3, warnaRim: cerah, sss: .7, warnaSss: cerah, bulu: .4 }); hm.color.set(gelap); const kepala = this.jaring('ular_kepala', { vc: hm }); kepala.scale.setScalar(.95); badan.castShadow = badan.receiveShadow = true; badan.frustumCulled = false; this.s.add(badan, kepala);
    const jej = t => t < .06 ? .1 + t : t < .6 ? .155 : .155 - .135 * ((t - .6) / .4) ** 1.15, naik = t => ATAS + jej(t) * .92 + .07 * Math.max(0, Math.sin(t * panjang * 2.1)) * (1 - t), o = { ular: true, m, hm, titik: (t, f = 0) => dunia(J.titik(t, f), naik(t)) };
    o.lukis = (f = 0) => {
      const c = V3(), d = V3(), s = V3(), u = V3(); for (let i = 0; i <= n; i++) { const t = i / n; c.copy(o.titik(t, f)); d.copy(o.titik(Math.min(1, t + .006), f)).sub(o.titik(Math.max(0, t - .006), f)).normalize(); s.set(-d.z, 0, d.x).normalize(); u.crossVectors(s, d); const r = jej(t); for (let j = 0; j <= q; j++) { const w = j / q * Math.PI * 2 - Math.PI / 2 + Math.PI / 2, x = Math.cos(w) * r, y = Math.sin(w) * r * .92, k = (i * (q + 1) + j) * 3; P[k] = c.x + s.x * x - u.x * y; P[k + 1] = c.y + s.y * x - u.y * y; P[k + 2] = c.z + s.z * x - u.z * y; } }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (q + 1), b = a + q; u.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, u.x, u.y, u.z); N.setXYZ(b, u.x, u.y, u.z); }
      const h = o.titik(0, f), l = o.titik(.045, f); kepala.position.copy(h); kepala.position.y += .06; kepala.rotation.y = Math.atan2(-(h.z - l.z), h.x - l.x);
    }; o.lukis(); o.nyala = v => { m.emissiveIntensity = v * .8; }; this.jalan[a] = o;
  }
  binaTangga(a, J) {
    const A = dunia(J.titik(0), .1), B = dunia(J.titik(1), .1), L = A.distanceTo(B), G = [], silinder = (p, q, r) => { const l = p.distanceTo(q), g = new THREE.CylinderGeometry(r, r, l, 10, 1), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getY(i) * l * .5 + p.x, U.getX(i) * .35); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), q.clone().sub(p).normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); G.push(g); };
    const d = B.clone().sub(A).normalize(), s = V3(-d.z, 0, d.x).multiplyScalar(.17); for (const k of [-1, 1]) silinder(A.clone().addScaledVector(d, -.12).addScaledVector(s, k), B.clone().addScaledVector(d, .12).addScaledVector(s, k), .052); const n = Math.round(L / .29); for (let i = 0; i <= n; i++) { const c = A.clone().addScaledVector(d, .06 + (L - .12) * i / n); silinder(c.clone().addScaledVector(s, -1), c.clone().add(s), .036); }
    const m = this.bahan.kayu.clone(); hias(m, { rim: .3, warnaRim: '#ffe2a8' }); m.color.set('#ffd79a'); m.emissive.set('#ffb52e'); m.emissiveIntensity = 0; const o = new THREE.Mesh(mergeGeometries(G), m); o.castShadow = o.receiveShadow = true; this.s.add(o); this.jalan[a] = { m, titik: t => { const p = dunia(J.titik(t), .16); p.y += .05; return p; }, nyala: v => { m.emissiveIntensity = v * 1.5; } };
  }

  // ---------- Debunga, rama-rama dan percikan ----------
  udara() {
    const n = 260, P = new Float32Array(n * 3), S = new Float32Array(n); for (let i = 0; i < n; i++) { P[i * 3] = acak(-14, 14); P[i * 3 + 1] = acak(.3, 6); P[i * 3 + 2] = acak(-13, 9); S[i] = acak(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('s', new THREE.BufferAttribute(S, 1)); const titik = (vs, fs, u = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, uPx: this.uPx ||= { value: 700 }, ...u }, vertexShader: vs, fragmentShader: fs });
    this.debunga = new THREE.Points(g, titik('attribute float s; uniform float uT, uPx; varying float vA; void main(){ vec3 p = position; float t = uT * (.15 + s * .2) + s * 40.; p += vec3(sin(t) * .9, sin(t * 1.7) * .4, cos(t * .8) * .9); vec4 m = modelViewMatrix * vec4(p, 1.); vA = .25 + .75 * pow(.5 + .5 * sin(uT * (1. + s) + s * 90.), 3.); gl_PointSize = uPx * (.035 + s * .035) / -m.z; gl_Position = projectionMatrix * m; }', 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .85, .45) * vA * pow(max(0., 1. - d), 2.) * 1.3, 1.); }')); this.debunga.frustumCulled = false; this.debunga.layers.set(1); this.s.add(this.debunga);
    const N = this.maks = 700; this.zP = new Float32Array(N * 3).fill(-99); this.zC = new Float32Array(N * 4); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(this.zP, 3)); h.setAttribute('w', new THREE.BufferAttribute(this.zC, 4)); this.zI = 0; this.zD = Array(N).fill(null);
    this.percikan = new THREE.Points(h, titik('attribute vec4 w; uniform float uPx; varying vec4 vW; void main(){ vW = w; vec4 m = modelViewMatrix * vec4(position, 1.); gl_PointSize = uPx * .2 * w.a / -m.z; gl_Position = projectionMatrix * m; }', 'varying vec4 vW; void main(){ vec2 p = abs(gl_PointCoord - .5) * 2.; float d = length(p), b = max(0., 1. - d) + .35 * max(0., 1. - p.x * p.y * 22. - d * .8); gl_FragColor = vec4(vW.rgb * b * b * 2.4 * vW.a, 1.); }')); this.percikan.frustumCulled = false; this.percikan.layers.set(1); this.s.add(this.percikan);
    const kg = new THREE.PlaneGeometry(.26, .3).translate(.13, 0, 0).rotateX(-Math.PI / 2), kt = X.teksturAlfa(X.kepak()); this.rama = ['#ff9f43', '#6fb7ff', '#ff7ab0', '#ffe066', '#b18cff'].map((c, i) => { const o = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: kt, color: c, alphaTest: .5, side: THREE.DoubleSide, roughness: .6 }), a = new THREE.Mesh(kg, m), b = new THREE.Mesh(kg, m); b.scale.x = -1; o.add(a, b); o.traverse(x => x.layers.set(1)); this.s.add(o); return { o, a, b, i }; });
  }
  letup(p, warna, n = 26, laju = 2.2, graviti = 2.2) { if (TENANG) return; const c = new THREE.Color(); for (let k = 0; k < n; k++) { const i = this.zI = (this.zI + 1) % this.maks, a = Math.random() * 6.283, e = Math.random() * 1.4, v = laju * (.35 + Math.random()); c.set(warna[k % warna.length]); this.zP.set([p.x, p.y, p.z], i * 3); this.zC.set([c.r, c.g, c.b, 1], i * 4); this.zD[i] = { v: [Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v], u: 1, l: .7 + Math.random() * .8, g: graviti }; } }

  // ---------- Kualiti, saiz dan kamera ----------
  tukarAras(a) {
    this.aras = a; const r = this.r, penuh = a > 1; this.kesan ||= new Kesan(r, this.matahari); const n = a ? 2048 : 1024, sh = this.matahari.shadow; if (sh.mapSize.x !== n) { sh.mapSize.set(n, n); sh.map?.dispose(); sh.map = null; }
    this.cermin = penuh ? 1 : a ? 3 : 0; this.air.material.uniforms.uCermin.value = a ? 1 : 0; this.rumput.count = penuh ? 5200 : a ? 2600 : 900; this.bunga.count = a ? 420 : 160; this.debunga.visible = a > 0; r.toneMapping = a ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; r.toneMappingExposure = this.kesan.dedahan = this.dedahan; this.s.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); if (this.hidup) this.saiz(); this.kanvas.dataset.aras = a;
  }
  saiz() { const w = innerWidth, h = innerHeight, px = Math.min(devicePixelRatio || 1, this.aras > 1 ? 1.5 : this.aras ? 1.25 : 1); this.r.setPixelRatio(px); this.r.setSize(w, h, false); this.w = w; this.h = h; this.uPx.value = h * px * 1.9; this.kesan.saiz(Math.round(w * px), Math.round(h * px)); }
  kamera(t) {
    const k = this.kam, { w, h } = this, b = this.bingkai.getBoundingClientRect(), T15 = Math.tan(THREE.MathUtils.degToRad(15)), v = V3(); const beza = this.sasarSinema - this.sinema, maju = TENANG ? 1 : Math.min(.5, this.nyata || 0) / 2.2; this.sinema += jepit(beza, -maju, maju); const s = this.sinema * this.sinema * (3 - 2 * this.sinema);
    // Pandangan bermain: papan dipadankan tepat ke dalam ruang tengah
    const pA = V3(0, 18.2, 6.2), sA = V3(0, 0, .1); k.position.copy(pA); k.lookAt(sA); k.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const x of [-5.6, 5.6]) for (const z of [-5.6, 5.6]) { v.set(x, .1, z).applyMatrix4(k.matrixWorldInverse); const nx = v.x / -v.z / T15, ny = v.y / -v.z / T15; x0 = Math.min(x0, nx); x1 = Math.max(x1, nx); y0 = Math.min(y0, ny); y1 = Math.max(y1, ny); }
    const m = Math.min((b.width) / (x1 - x0), (b.height) / (y1 - y0)), FA = 2 * m, oA = [FA / 2 + (x0 + x1) / 2 * m - (b.left + b.width / 2), FA / 2 - (y0 + y1) / 2 * m - (b.top + b.height / 2)];
    // Pandangan sinematik: kamera rendah mengelilingi zoo, langit dan cahaya matahari kelihatan
    const a = TENANG ? .5 : .42 + Math.sin(t * .09) * .55, pB = V3(Math.sin(a) * 14.5, 4.6 + Math.sin(t * .13) * .7, Math.cos(a) * 14.5), sB = V3(-.8, 2.6, -1.5), FB = Math.max(h, w * .62) * .66, oB = [FB / 2 - w / 2, FB / 2 - h / 2], L = THREE.MathUtils.lerp, F = L(FA, FB, s);
    k.position.lerpVectors(pA, pB, s); k.lookAt(sA.lerp(sB, s)); k.fov = 30; k.aspect = 1; k.setViewOffset(F, F, L(oA[0], oB[0], s), L(oA[1], oB[1], s), w, h);
  }
  pandang(sinema) { this.sasarSinema = sinema ? 1 : 0; }

  gelung() {
    if (!this.hidup) return; requestAnimationFrame(() => this.gelung()); if (document.hidden) { this.lama = performance.now(); return; } this.kiraan = (this.kiraan || 0) + 1;
    // Separuh kadar rangka ketika soalan dipaparkan: skrin di belakang malap, jimatkan kuasa
    if (this.rehat?.() && this.kiraan % 3) return; const kini = performance.now(), dt = Math.min(.1, (kini - this.lama) / 1000), penuh = kini - this.lama; this.lama = kini; this.nyata = penuh / 1000; uT.value += dt; this.bil++; const t = uT.value;
    // Dalam pandangan atas, haiwan mendongak sedikit supaya mukanya kelihatan
    for (const k of this.token) { k.rebah.rotation.x = -.62 * (1 - this.sinema); k.rebah.position.y = .07 * (1 - this.sinema); }
    if (this.cincin.visible) { const k = this.token.find(x => x.i === this.kini); if (k) { this.cincin.position.set(k.o.position.x, .035, k.o.position.z); this.cincin.scale.setScalar(k.z * (1 + .1 * Math.sin(t * 4))); this.cincin.material.opacity = .65 + .35 * Math.sin(t * 4); k.isi.position.y = Math.abs(Math.sin(t * 2.4)) * .06; } }
    this.penonton.forEach((o, i) => { o.rotation.z = Math.sin(t * 1.4 + i * 1.7) * .035; if (this.sorak > 0) o.position.y = o.userData.y + Math.abs(Math.sin(t * 6 + i)) * .5; else o.userData.y ??= o.position.y; });
    this.rama.forEach(({ o, a, b, i }) => { const q = t * (.22 + i * .03) + i * 2.2; o.position.set(Math.sin(q) * (6.6 + i * .5), 1.1 + Math.sin(q * 3.1) * .45, Math.cos(q * 1.3) * 5.5 - 2.5); o.rotation.y = q * 1.6; a.rotation.z = Math.sin(t * 13 + i) * .95 + .2; b.rotation.z = -a.rotation.z; });
    if (this.sorak > 0) { this.sorak -= dt; this.trofi.rotation.y = t * 2; if (this.bil % 9 === 0) this.letup(V3((Math.random() - .5) * 10, 2 + Math.random() * 3, (Math.random() - .5) * 8), ['#ffd54a', '#ff6b8b', '#6fc3ff', '#8cf08c'], 34, 3.4, 1.6); }
    let ada = false; this.zD.forEach((z, i) => { if (!z) return; ada = true; z.u -= dt / z.l; if (z.u <= 0) { this.zD[i] = null; this.zC[i * 4 + 3] = 0; this.zP[i * 3 + 1] = -99; return; } z.v[1] -= z.g * dt; for (let k = 0; k < 3; k++) this.zP[i * 3 + k] += z.v[k] * dt; this.zC[i * 4 + 3] = z.u; }); this.percikan.visible = ada; if (ada) { this.percikan.geometry.attributes.position.needsUpdate = this.percikan.geometry.attributes.w.needsUpdate = true; }
    this.kamera(t); if (this.aras > 1 || this.bil % 3 === 0 || this.bil < 4) this.r.shadowMap.needsUpdate = true;
    if (this.aras) this.kesan.lukis(this.s, this.kam, t, this.aras > 1, this.suria, this.sinema); else { this.r.setRenderTarget(null); this.r.render(this.s, this.kam); }
    // Mod automatik: turunkan kualiti jika komputer perlahan, dan akhirnya kembali ke papan 2D
    if (this.automatik && !this.rehat?.() && this.bil > 12) { this.masaRangka.push(penuh); if (this.masaRangka.length >= 45) { const L = this.masaRangka.sort((a, b) => a - b)[22]; this.masaRangka = []; if (L > 36 && this.aras > 0) { this.tukarAras(this.aras - 1); this.bil = 1; } else if (L > 75) this.gagal('perlahan'); } }
  }

  // ---------- Antara muka yang sama seperti Papan 2D ----------
  label(mula, tamat) { if (mula === this.mula && tamat === this.tamat) return; this.mula = mula; this.tamat = tamat; if (this.bPapan) this.catPapan(); }
  pasang(pemain) {
    this.token.forEach(t => this.s.remove(t.o)); this.sorak = 0; this.trofi.rotation.y = 0; this.cincin.visible = false; const bt = this.bBayang ||= X.tekstur(X.lembut());
    this.token = pemain.map((p, i) => { const o = new THREE.Group(), isi = this.jaring('token_' + p.token, { warna: this.bahan.warna(p.warna) }), rebah = new THREE.Group(), b = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bt, color: '#0a0f08', transparent: true, opacity: .6, depthWrite: false })); b.position.y = .012; rebah.add(...isi.children.slice(1)); isi.add(rebah); o.add(isi, b); this.s.add(o); return { o, isi, rebah, b, i, warna: p.warna, petak: p.petak || 1, x: 0, y: 0, a: ATAS, z: 1 }; });
    this.token.forEach(t => this.letak(t, this.tempat(t)));
  }
  tempat(t) {
    const S = this.token.filter(o => o.petak === t.petak), n = S.length, k = S.indexOf(t), { x, y } = pusat(t.petak), arah = this.nombor[t.petak].x < 0 ? 1 : -1; if (n === 1) return { x: x + arah * 17, y: y + 22, z: .98 };
    if (n === 2) return { x: x + arah * (k ? 26 : 2), y: y + (k ? 6 : 32), z: .76 }; const l = n > 4 ? 3 : 2; return { x: x + (k % l - (l - 1) / 2) * (l === 3 ? 30 : 40) + arah * 5, y: y + 6 + ((k / l | 0) - .5) * 42, z: l === 3 ? .54 : .64 };
  }
  letak(t, p, lif = 0, a = ATAS) { Object.assign(t, { x: p.x, y: p.y, z: p.z, a }); t.o.position.set((p.x - 500) / 100, a, (p.y - 500) / 100); t.isi.position.y = lif; t.isi.scale.setScalar(p.z); t.b.scale.setScalar(p.z * (1 + lif * .4)); t.b.material.opacity = .6 / (1 + lif * 3); }
  aktif(i) { const t = this.token[i]; this.kini = i; this.cincin.visible = !!t; if (t) this.cincin.material.color.set(t.warna).multiplyScalar(2.6); }
  gerak(t, ke, ms, lif = 0) { const a = { x: t.x, y: t.y, z: t.z }, L = THREE.MathUtils.lerp; if (Math.hypot(a.x - ke.x, a.y - ke.y) < 1 && Math.abs(a.z - ke.z) < .01) return Promise.resolve(); return animasi(ms, p => { this.letak(t, { x: L(a.x, ke.x, p), y: L(a.y, ke.y, p), z: L(a.z, ke.z, p) }, lif * Math.sin(Math.PI * p)); if (lif) { const k = Math.sin(Math.PI * p); t.isi.scale.set(t.z * (1 - k * .08), t.z * (1 + k * .14), t.z * (1 - k * .08)); } }); }
  susun(k) { return Promise.all(this.token.filter(t => t !== k).map(t => this.gerak(t, this.tempat(t), 180))); }
  async langkah(i, n, bunyi) {
    const t = this.token[i]; for (let k = 0; k < n; k++) { t.petak++; const c = pusat(t.petak); if (!k) this.susun(t); const lama = t.isi.rotation.y, dx = c.x - t.x, hadap = Math.abs(dx) < 40 ? 0 : Math.sign(dx) * .7; animasi(200, p => { t.isi.rotation.y = lama + (hadap - lama) * p; }); await this.gerak(t, { x: c.x, y: c.y + 20, z: 1.02 }, 290, .55); bunyi(k); this.letup(V3(t.o.position.x, .08, t.o.position.z), ['#fff3c4', t.warna], 7, 1, 1.5); await tunggu(80); }
    const r = t.isi.rotation.y; animasi(200, p => { t.isi.rotation.y = r * (1 - p); }); await Promise.all([this.susun(t), this.gerak(t, this.tempat(t), 160)]);
  }
  async lalu(i, bunyi) {
    const t = this.token[i], asal = t.petak, o = this.jalan[asal], naik = !!TANGGA[asal], ke = TANGGA[asal] || ULAR[asal]; if (!o) return;
    await animasi(850, p => { o.nyala(.5 + .5 * Math.sin(p * 18)); if (!naik && !TENANG) o.lukis(Math.sin(p * Math.PI * 6) * 1.1); }); bunyi(naik); t.petak = ke; this.susun(t); const z = t.z; let akhir = -1;
    await animasi(naik ? 1500 : 1700, p => { const q = naik ? p : p * p * (3 - 2 * p), a = o.titik(q), h = naik ? .06 * Math.abs(Math.sin(p * 22)) : .1; this.letak(t, { x: a.x * 100 + 500, y: a.z * 100 + 500, z: z + (.95 - z) * Math.min(1, p * 4) }, h, a.y); o.nyala(naik ? .55 + .45 * Math.sin(p * 30) : .25); if (!naik) t.isi.rotation.y = p * Math.PI * 6; const l = p * 12 | 0; if (l !== akhir) { akhir = l; this.letup(a, naik ? ['#ffd54a', '#fff3b0', '#ffb52e'] : ['#d6f0ff', '#ffffff'], 12, naik ? 1.6 : 1.1, naik ? -.6 : 1); } });
    t.isi.rotation.y = 0; o.nyala(0); if (!naik) o.lukis(); this.letak(t, { x: t.x, y: t.y, z: t.z }); await this.gerak(t, this.tempat(t), 200);
  }
  raikan() { this.sorak = 14; this.pandang(true); }
  buang() { this.hidup = false; removeEventListener('resize', this._saiz); this.kanvas.removeEventListener('webglcontextlost', this._hilang); this.kesan?.buang(); this.s.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) m[k]?.isTexture && m[k].dispose(); m.dispose(); } }); this.r.dispose(); this.r.forceContextLoss(); }
}
