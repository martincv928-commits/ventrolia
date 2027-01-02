/* Trabajo con fotos, todo dentro del teléfono: leer, quitar fondo, elegir zona, pintar. */
const Foto = (() => {
 const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
 const abre = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('No pude abrir esa foto')); i.src = src; });
 const abiertas = new Map(); // las fotos propias de la página se abren una sola vez, como blob para poder pintarlas
 const carga = src => { if (/^(data|blob):/.test(src)) return abre(src); if (!abiertas.has(src)) abiertas.set(src, fetch(src).then(r => r.ok ? r.blob() : Promise.reject()).then(b => abre(URL.createObjectURL(b))).catch(() => abre(src))); return abiertas.get(src); };
 async function leer(archivo, max = 1100) {
  const u = URL.createObjectURL(archivo), i = await carga(u), k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight));
  const c = lienzo(Math.round(i.naturalWidth * k), Math.round(i.naturalHeight * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return c;
 }
 let ses = null, lib = null;
 async function trae(url, av) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const t = +r.headers.get('content-length') || 0; if (!r.body) return new Uint8Array(await r.arrayBuffer());
  const L = [], rd = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; L.push(value); n += value.length; av && av(n, t); }
  const o = new Uint8Array(n); let p = 0; for (const x of L) { o.set(x, p); p += x.length; } return o;
 }
 async function modelo(av) {
  if (ses) return ses;
  if (!lib) lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'ia/ort.js'; s.onload = ok; s.onerror = () => no(new Error('ort')); document.head.append(s); });
  await lib; const b = new URL('ia/', document.baseURI).href; let sum = { a: 0, b: 0 }; const dice = () => av && av('Preparando el recorte (solo la primera vez): ' + ((sum.a + sum.b) / 1048576).toFixed(1) + ' MB');
  const [w, m] = await Promise.all([trae('ia/ort-wasm-simd-threaded.wasm', n => { sum.a = n; dice(); }), trae('ia/recorte.onnx', n => { sum.b = n; dice(); })]);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = w.buffer; ort.env.wasm.wasmPaths = b; ses = await ort.InferenceSession.create(m, { executionProviders: ['wasm'] }); return ses;
 }
 function caja(s, w, h, r) { // promedio en ventana, O(n)
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let a = 0, n = 0; for (let x = -r; x < w; x++) { if (x + r < w) { a += s[y * w + x + r]; n++; } if (x - r - 1 >= 0) { a -= s[y * w + x - r - 1]; n--; } if (x >= 0) t[y * w + x] = a / n; } }
  for (let x = 0; x < w; x++) { let a = 0, n = 0; for (let y = -r; y < h; y++) { if (y + r < h) { a += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { a -= t[(y - r - 1) * w + x]; n--; } if (y >= 0) o[y * w + x] = a / n; } }
  return o;
 }
 function afina(d, m, w, h, r = 11) { // filtro guiado: pega la orilla al contorno real de la foto
  const n = w * h, g = new Float32Array(n), gp = new Float32Array(n), gg = new Float32Array(n); for (let i = 0; i < n; i++) { g[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; gp[i] = g[i] * m[i]; gg[i] = g[i] * g[i]; }
  const mg = caja(g, w, h, r), mp = caja(m, w, h, r), a = caja(gp, w, h, r), v = caja(gg, w, h, r), b = new Float32Array(n); for (let i = 0; i < n; i++) { a[i] = (a[i] - mg[i] * mp[i]) / (v[i] - mg[i] * mg[i] + 1e-4); b[i] = mp[i] - a[i] * mg[i]; }
  const A = caja(a, w, h, r), B = caja(b, w, h, r); for (let i = 0; i < n; i++) m[i] = Math.min(1, Math.max(0, ((A[i] * g[i] + B[i]) - .15) / .7)); return m;
 }
 async function conIA(c, av) {
  const S = await modelo(av); av && av('Quitando el fondo…'); await new Promise(r => setTimeout(r, 30));
  const n = 320, q = lienzo(n, n), x = q.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, t = new Float32Array(3 * n * n); let mx = 1; for (let i = 0; i < d.length; i++) if (i % 4 < 3 && d[i] > mx) mx = d[i];
  const me = [.485, .456, .406], sd = [.229, .224, .225]; for (let i = 0; i < n * n; i++) for (let k = 0; k < 3; k++) t[k * n * n + i] = (d[i * 4 + k] / mx - me[k]) / sd[k];
  const R = await S.run({ [S.inputNames[0]]: new ort.Tensor('float32', t, [1, 3, n, n]) }), o = R[S.outputNames[0]].data; let lo = 1e9, hi = -1e9; for (let i = 0; i < n * n; i++) { lo = Math.min(lo, o[i]); hi = Math.max(hi, o[i]); }
  const mc = lienzo(n, n), mi = new ImageData(n, n); for (let i = 0; i < n * n; i++) { mi.data[i * 4 + 3] = 255; mi.data[i * 4] = 255 * (o[i] - lo) / (hi - lo); } mc.getContext('2d').putImageData(mi, 0, 0);
  const w = c.width, h = c.height, z = lienzo(w, h), zx = z.getContext('2d', { willReadFrequently: true }); zx.imageSmoothingQuality = 'high'; zx.drawImage(mc, 0, 0, w, h); const zd = zx.getImageData(0, 0, w, h).data, m = new Float32Array(w * h); for (let i = 0; i < w * h; i++) m[i] = zd[i * 4] / 255;
  return afina(c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, m, w, h);
 }
 function porOrilla(c) { // respaldo sin IA: quita el fondo liso que toca las orillas
  const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, m = new Float32Array(w * h).fill(1), v = new Uint8Array(w * h), P = []; const mete = i => { if (!v[i]) { v[i] = 1; P.push(i); } };
  for (let x = 0; x < w; x++) { mete(x); mete((h - 1) * w + x); } for (let y = 0; y < h; y++) { mete(y * w); mete(y * w + w - 1); }
  while (P.length) { const i = P.pop(); m[i] = 0; const x = i % w, y = i / w | 0; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (a < 0 || b < 0 || a >= w || b >= h) continue; const j = b * w + a; if (!v[j] && Math.abs(d[j * 4] - d[i * 4]) + Math.abs(d[j * 4 + 1] - d[i * 4 + 1]) + Math.abs(d[j * 4 + 2] - d[i * 4 + 2]) < 15) mete(j); } }
  return caja(m, w, h, 1);
 }
 function aplica(c, m) { // pone la transparencia y recorta al tamaño de la pieza
  const w = c.width, h = c.height, x = c.getContext('2d', { willReadFrequently: true }), I = x.getImageData(0, 0, w, h), d = I.data; let a = w, b = h, e = 0, f = 0; for (let i = 0; i < w * h; i++) { d[i * 4 + 3] = m[i] * 255; if (m[i] > .06) { const X = i % w, Y = i / w | 0; if (X < a) a = X; if (X > e) e = X; if (Y < b) b = Y; if (Y > f) f = Y; } }
  if (e <= a || f <= b) return null; const t = lienzo(w, h); t.getContext('2d').putImageData(I, 0, 0); const o = lienzo(e - a + 1, f - b + 1); o.getContext('2d').drawImage(t, -a, -b); return o;
 }
 async function recorta(c, av) { let m, como = 'ia'; try { m = await conIA(c, av); } catch (e) { console.warn('recorte sin IA:', e && e.message); m = porOrilla(c); como = 'orilla'; } const o = aplica(c, m); return { lienzo: o || c, como: o ? como : 'nada' }; }
 const url = c => c.toDataURL('image/webp', .88);

 /* Zona que cambia de color: crece desde donde tocas mientras el color se parezca */
 async function zona(src, toques, tol) {
  const i = await carga(src), k = Math.min(1, 620 / Math.max(i.naturalWidth, i.naturalHeight)), w = Math.round(i.naturalWidth * k), h = Math.round(i.naturalHeight * k), c = lienzo(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, L = new Float32Array(w * h * 3); for (let p = 0; p < w * h; p++) { const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], y = .3 * r + .59 * g + .11 * b; L[p * 3] = y * .3; L[p * 3 + 1] = r - y; L[p * 3 + 2] = b - y; }
  const m = new Float32Array(w * h);
  for (const t of toques) { const s = Math.min(h - 1, t.y * h | 0) * w + Math.min(w - 1, t.x * w | 0); if (d[s * 4 + 3] < 90) continue; const v = new Uint8Array(w * h), P = [s]; v[s] = 1; const val = t.quita ? 0 : 1;
   while (P.length) { const p = P.pop(); m[p] = val; const X = p % w, Y = p / w | 0; for (const [a, b] of [[X - 1, Y], [X + 1, Y], [X, Y - 1], [X, Y + 1]]) { if (a < 0 || b < 0 || a >= w || b >= h) continue; const j = b * w + a; if (v[j] || d[j * 4 + 3] < 90) continue; const q = (u, z) => Math.abs(L[u * 3] - L[z * 3]) + Math.abs(L[u * 3 + 1] - L[z * 3 + 1]) + Math.abs(L[u * 3 + 2] - L[z * 3 + 2]); if (q(j, s) < tol && q(j, p) < 5 + tol * .16) { v[j] = 1; P.push(j); } } } }
  const s = afina(d, caja(caja(m, w, h, 3).map(v => v > .36 ? 1 : 0), w, h, 1), w, h, 5), I = new ImageData(w, h); for (let p = 0; p < w * h; p++) { I.data.fill(255, p * 4, p * 4 + 3); I.data[p * 4 + 3] = s[p] * 255; } x.putImageData(I, 0, 0); return c.toDataURL('image/webp', .9);
 }

 /* Pinta una zona conservando luces, sombras y textura de la foto */
 const memo = new Map();
 async function pinta(src, tintes) {
  const clave = src.slice(-60) + src.length + JSON.stringify(tintes.map(t => [t.color, t.solido, (t.mascara || '').slice(-40), (t.mascara || '').length])); if (memo.has(clave)) return memo.get(clave);
  const pr = (async () => {
   const [i, ...M] = await Promise.all([carga(src), ...tintes.map(t => t.mascara ? carga(t.mascara) : null)]), w = i.naturalWidth, h = i.naturalHeight, c = lienzo(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const I = x.getImageData(0, 0, w, h), d = I.data, O = new Uint8ClampedArray(d);
   tintes.forEach((t, k) => {
    let md = null; if (M[k]) { const q = lienzo(w, h), y = q.getContext('2d', { willReadFrequently: true }); y.drawImage(M[k], 0, 0, w, h); md = y.getImageData(0, 0, w, h).data; }
    const H = new Uint32Array(256); let n = 0; for (let p = 0; p < w * h; p += 3) { const a = (md ? md[p * 4 + 3] : 255) * O[p * 4 + 3]; if (a > 40000) { H[(O[p * 4] * .3 + O[p * 4 + 1] * .59 + O[p * 4 + 2] * .11) | 0]++; n++; } } if (!n) return; let ac = 0, ref = 255; for (let v = 255; v >= 0; v--) { ac += H[v]; if (ac > n * (t.solido ? .5 : .12)) { ref = Math.max(70, v); break; } }
    const R = parseInt(t.color.slice(1, 3), 16), G = parseInt(t.color.slice(3, 5), 16), B = parseInt(t.color.slice(5, 7), 16), os = 1 - (R * .3 + G * .59 + B * .11) / 255;
    for (let p = 0; p < w * h; p++) { const a = md ? md[p * 4 + 3] / 255 : 1; if (a < .01) continue; const j = p * 4; let l = (O[j] * .3 + O[j + 1] * .59 + O[j + 2] * .11) / ref; const br = l > 1 ? (l - 1) * 190 * (.3 + os) : 0; l = Math.min(1.06, l); l = l * (1 + os * .25) - os * .18 * 1; if (l < 0) l = 0; const lu = br + os * 10 * l * l; d[j] += (R * l + lu - d[j]) * a; d[j + 1] += (G * l + lu - d[j + 1]) * a; d[j + 2] += (B * l + lu - d[j + 2]) * a; } });
   x.putImageData(I, 0, 0); return c; })();
  memo.set(clave, pr); if (memo.size > 36) memo.delete(memo.keys().next().value); return pr;
 }
 return { leer, recorta, url, zona, pinta, carga, lienzo, trae, caja, afina };
})();
