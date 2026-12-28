/* Pasca-proses: SSAO, cahaya volumetrik + kabus, pantulan ruang skrin (SSR), alur cahaya matahari, bloom, ACES dan gred warna */
import * as THREE from 'three';
import { FullScreenQuad } from '../../vendor/three/Pass.js';
import { UnrealBloomPass } from '../../vendor/three/UnrealBloomPass.js';

const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const KEDALAMAN = `
  uniform sampler2D tDalam; uniform mat4 uInvProj, uKam;
  vec3 pandang(vec2 uv){ vec4 p = uInvProj * vec4(vec3(uv, texture2D(tDalam, uv).r) * 2. - 1., 1.); return p.xyz / p.w; }
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;
const HINGAR = `
  float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const bahan = (f, u) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false });

export class Kesan {
  constructor(renderer, matahari) {
    this.r = renderer; this.m = matahari; this.q = new FullScreenQuad(); const M4 = () => new THREE.Matrix4(), V3 = () => new THREE.Vector3(), H = THREE.HalfFloatType;
    this.adegan = new THREE.WebGLRenderTarget(4, 4, { type: H, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.udara = new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false }); this.campur = new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false }); this.alur = new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false });
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .34, .55, 1.05);
    // R: ambient occlusion, G: cahaya volumetrik (peta bayang), B: kabus, A: kedalaman
    this.bUdara = bahan(`#include <packing>
      varying vec2 vUv; ${KEDALAMAN}${HINGAR} uniform mat4 uBayang; uniform sampler2D tBayang; uniform float uT, uSkala; uniform vec3 uMata, uMatahari; uniform vec2 uSaiz;
      void main(){
        vec3 P = pandang(vUv); float d = texture2D(tDalam, vUv).r, ao = 1., putar = ign(gl_FragCoord.xy) * 6.2831853;
        if (d < 1.) {
          vec2 e = 1. / uSaiz; vec3 a = pandang(vUv + vec2(e.x, 0.)) - P, b = P - pandang(vUv - vec2(e.x, 0.)), c = pandang(vUv + vec2(0., e.y)) - P, f = P - pandang(vUv - vec2(0., e.y));
          vec3 N = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(f.z) ? c : f)); float s = 0., jej = .55 * uSkala / -P.z;
          for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12., t = putar + float(i) * 2.399963; vec3 v = pandang(vUv + vec2(cos(t) * uSaiz.y / uSaiz.x, sin(t)) * k * jej) - P; float l = dot(v, v); s += max(0., dot(v, N) - .015) / (l + .02) * step(l, .6); }
          ao = clamp(1. - s * .115, 0., 1.);
        }
        vec3 W = (uKam * vec4(P, 1.)).xyz, D = W - uMata; float J = min(length(D), 42.); D = normalize(D); float cahaya = 0., kabus = 0., dt = J / 18.;
        for (int i = 0; i < 18; i++) {
          vec3 p = uMata + D * dt * (float(i) + ign(gl_FragCoord.xy + 17.)); float pekat = exp(-max(0., p.y) * .42) * (.35 + .9 * n3(p * .42 + vec3(uT * .12, 0., uT * .07))) * smoothstep(3., 9., length(p.xz) - 1.) ; float udara = .05 + pekat;
          vec4 s = uBayang * vec4(p, 1.); float terang = 1.; if (all(greaterThan(s.xyz, vec3(0.))) && all(lessThan(s.xyz, vec3(1.)))) terang = step(s.z - .002, unpackRGBAToDepth(texture2D(tBayang, s.xy)));
          cahaya += terang * udara * dt; kabus += pekat * dt;
        }
        float g = dot(D, uMatahari), fasa = .35 + .65 * pow(max(0., g * .5 + .5), 4.);
        gl_FragColor = vec4(ao, cahaya * fasa * .026, 1. - exp(-kabus * .015), -P.z);
      }`, { tDalam: null, uInvProj: M4(), uKam: M4(), uBayang: M4(), tBayang: null, uT: 0, uSkala: 1, uMata: V3(), uMatahari: V3(), uSaiz: new THREE.Vector2() });
    this.bCampur = bahan(`varying vec2 vUv; ${KEDALAMAN} uniform sampler2D tAdegan, tUdara; uniform mat4 uProj, uPandang; uniform vec3 uMata, uWarna, uKabus; uniform vec2 uSaiz; uniform float uSsr, uTebal;
      vec4 udara(float z){ vec2 e = 1.5 / uSaiz; vec4 s = vec4(0.); float w = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec4 t = texture2D(tUdara, vUv + vec2(x, y) * e); float k = 1. / (.02 + abs(t.a - z)); s += t * k; w += k; } return s / w; }
      void main(){
        vec4 k = texture2D(tAdegan, vUv); vec3 P = pandang(vUv), W = (uKam * vec4(P, 1.)).xyz, c = k.rgb; float d = texture2D(tDalam, vUv).r; vec4 u = udara(-P.z); if (d >= 1.) u.gb *= vec2(.35, .3);
        if (d < 1.) c *= mix(vec3(.2, .23, .32), vec3(1.), u.r);
        // SSR: sinar pantulan ditelusuri dalam penimbal kedalaman, hanya pada permukaan papan yang berkilat
        if (uSsr > 0. && abs(W.y) < .035 && max(abs(W.x), abs(W.z)) < 5.) {
          vec3 D = normalize(W - uMata), R = reflect(D, normalize(vec3((ign(gl_FragCoord.xy) - .5) * .05, 1., 0.))); float F = .1 + .9 * pow(1. - max(0., -D.y), 4.); vec3 p = W + vec3(0., .02, 0.);
          float l = .05 + .05 * ign(gl_FragCoord.xy + 5.);
          for (int i = 0; i < 22; i++) { p += R * l; l *= 1.09; vec4 s = uProj * uPandang * vec4(p, 1.); vec2 q = s.xy / s.w * .5 + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) break; float z = pandang(q).z, v = (uPandang * vec4(p, 1.)).z; if (v < z - .01 && v > z - .32) { c = mix(c, texture2D(tAdegan, q).rgb, F * uSsr * (1. - float(i) / 22.)); break; } }
        }
        c = mix(c, uKabus, clamp(u.b * uTebal, 0., .5)); c += uWarna * u.g * uTebal; gl_FragColor = vec4(c, 1.);
      }`, { tAdegan: null, tUdara: null, tDalam: null, uInvProj: M4(), uKam: M4(), uProj: M4(), uPandang: M4(), uMata: V3(), uWarna: new THREE.Color(1, .82, .55), uKabus: new THREE.Color(.72, .84, .93), uSaiz: new THREE.Vector2(), uSsr: 1, uTebal: 1 });
    // Alur cahaya: kabur jejari dari kedudukan matahari, menggunakan langit terang sebagai sumber
    this.bAlur = bahan(`varying vec2 vUv; uniform sampler2D tAdegan, tDalam; uniform vec2 uPos; uniform float uKuat;
      void main(){ vec2 a = (uPos - vUv) / 40. * .85, p = vUv; float w = 1.; vec3 s = vec3(0.); p += a * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
        for (int i = 0; i < 40; i++) { if (p.x > 0. && p.y > 0. && p.x < 1. && p.y < 1.) { float langit = step(.99999, texture2D(tDalam, p).r); vec3 g = min(texture2D(tAdegan, p).rgb, vec3(3.)); s += g * smoothstep(.2, .9, dot(g, vec3(.33))) * langit * w; } w *= .955; p += a; }
        gl_FragColor = vec4(s / 40. * uKuat * vec3(1.1, .92, .62), 1.); }`, { tAdegan: null, tDalam: null, uPos: new THREE.Vector2(), uKuat: 0 });
    this.bAkhir = new THREE.RawShaderMaterial({ depthTest: false, depthWrite: false, defines: { ACES_FILMIC_TONE_MAPPING: 1 }, uniforms: { tWarna: { value: null }, tAlur: { value: null }, toneMappingExposure: { value: 1 }, uT: { value: 0 }, uAlur: { value: 0 } },
      vertexShader: 'precision highp float; attribute vec3 position; attribute vec2 uv; ' + V,
      fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D tWarna, tAlur; uniform float uT, uAlur;
        #include <tonemapping_pars_fragment>
        #include <colorspace_pars_fragment>
        void main(){
          vec3 c = texture2D(tWarna, vUv).rgb + texture2D(tAlur, vUv).rgb * uAlur;
          c = ACESFilmicToneMapping(c); c = mix(c, c * c * (3. - 2. * c), .32);                                        // kontras
          float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.16);                                        // ketepuan
          c = mix(c, c * vec3(1.05, 1.0, .93), smoothstep(.35, .95, l)); c = mix(c * vec3(.95, 1.0, 1.07), c, smoothstep(0., .35, l)); // cerah hangat, gelap sejuk
          vec2 q = vUv - .5; c *= 1. - dot(q, q) * .42; c += (fract(sin(dot(gl_FragCoord.xy + uT, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .012;
          gl_FragColor = sRGBTransferOETF(vec4(clamp(c, 0., 1.), 1.));
        }` });
  }
  saiz(w, h) { this.w = w; this.h = h; this.adegan.setSize(w, h); this.campur.setSize(w, h); this.udara.setSize(w >> 1, h >> 1); this.alur.setSize(w >> 2, h >> 2); this.bloom.setSize(w, h); }
  lepas(b, ke) { this.q.material = b; this.r.setRenderTarget(ke); this.q.render(this.r); }
  lukis(scene, kam, t, penuh, arah, sinema) {
    const r = this.r, D = this.adegan.depthTexture; r.setRenderTarget(this.adegan); r.clear(); r.render(scene, kam); let hasil = this.adegan; const auto = r.autoClear; r.autoClear = false;
    let kuat = 0;
    if (penuh && this.m.shadow.map) {
      const u = this.bUdara.uniforms; u.tDalam.value = D; u.uInvProj.value.copy(kam.projectionMatrixInverse); u.uKam.value.copy(kam.matrixWorld); u.uBayang.value.copy(this.m.shadow.matrix); u.tBayang.value = this.m.shadow.map.texture; u.uT.value = t; u.uSkala.value = kam.projectionMatrix.elements[5] * .5; u.uMata.value.setFromMatrixPosition(kam.matrixWorld); u.uMatahari.value.copy(arah); u.uSaiz.value.set(this.w >> 1, this.h >> 1); this.lepas(this.bUdara, this.udara);
      const c = this.bCampur.uniforms; c.tAdegan.value = this.adegan.texture; c.uTebal.value = .4 + .6 * sinema; c.tUdara.value = this.udara.texture; c.tDalam.value = D; c.uInvProj.value.copy(kam.projectionMatrixInverse); c.uKam.value.copy(kam.matrixWorld); c.uProj.value.copy(kam.projectionMatrix); c.uPandang.value.copy(kam.matrixWorldInverse); c.uMata.value.copy(u.uMata.value); c.uSaiz.value.set(this.w >> 1, this.h >> 1); this.lepas(this.bCampur, this.campur); hasil = this.campur;
      const p = arah.clone().multiplyScalar(500).add(u.uMata.value).project(kam), depan = arah.dot(kam.getWorldDirection(new THREE.Vector3())); kuat = depan > 0 ? Math.max(0, 1 - Math.max(0, Math.hypot(p.x, p.y) - 1) / 1.6) : 0;
      if (kuat > 0) { const a = this.bAlur.uniforms; a.tAdegan.value = this.adegan.texture; a.tDalam.value = D; a.uPos.value.set(p.x * .5 + .5, p.y * .5 + .5); a.uKuat.value = kuat; this.lepas(this.bAlur, this.alur); }
    }
    this.bloom.render(r, null, hasil, 0, false);
    const a = this.bAkhir.uniforms; a.tWarna.value = hasil.texture; a.tAlur.value = this.alur.texture; a.uAlur.value = kuat > 0 ? .8 : 0; a.toneMappingExposure.value = this.dedahan; a.uT.value = t % 10; this.lepas(this.bAkhir, null); r.autoClear = auto;
  }
  buang() { for (const t of [this.adegan, this.udara, this.campur, this.alur]) t.dispose(); this.bloom.dispose(); }
}
