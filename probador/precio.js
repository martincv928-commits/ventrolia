/* Precio y limpieza de un producto personalizable. Es el MISMO archivo en la tienda y en el servidor:
   el servidor vuelve a calcular con la configuración guardada y nunca usa el total que manda el cliente. */
const Precio = (() => {
 const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100, pr = v => v === null ? null : Math.min(9999999, Math.max(0, r2(v) || 0));
 const txt = (v, m) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, m);
 const IMG = /^(data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s'"()<>\\]+|img\/[\w./-]+)$/, HEX = /^#[0-9a-fA-F]{6}$/, ID = /^[\w-]{1,40}$/;
 const TXT = new Set(['n', 'nombre', 'titulo', 'tienda', 'ejemplo', 'tipo', 't', 'solo', 'zona', 'como', 'fuente']), FOTO = new Set(['img', 'orig', 'mascara']), COL = new Set(['color', 'fondo', 'tinta', 'tono']);
 /* deja pasar solo datos conocidos: nada de código, ligas raras ni colores inventados */
 function limpia(v, k = '', n = 0) {
  if (n > 8) return null; if (v === null || typeof v === 'boolean') return v; if (typeof v === 'number') return !Number.isFinite(v) ? 0 : k === 'precio' || k === 'p' || k === 'base' ? pr(v) : v;
  if (typeof v === 'string') { if (k === 'precio') return v === '' ? null : pr(v); if (k === 'p') return pr(v) || 0; if (FOTO.has(k)) return IMG.test(v) ? v : ''; if (COL.has(k)) return HEX.test(v) ? v : ''; if (k === 'id' || k === 'zona') return ID.test(v) ? v : ''; if (k === 'fuente') return v.replace(/[^\w ,'-]/g, '').replace(/'/g, '').slice(0, 40); if (k === 'zonas') return IMG.test(v) ? v : ''; return TXT.has(k) ? txt(v, 60) : k === 'sel' ? txt(v, 40) : ''; }
  if (Array.isArray(v)) return v.slice(0, 80).map(x => limpia(x, k, n + 1)); if (typeof v === 'object') { const o = {}; for (const q of Object.keys(v).slice(0, 80)) if (/^[\w-]{1,40}$/.test(q) && q !== '__proto__') o[q] = limpia(v[q], k === 'zonas' || k === 'sel' ? k : q, n + 1); return o; } return null; }

 /* probador: ropa y rostro */
 function probador(cfg, e, mal) { const R = [], G = id => cfg.grupos.find(g => g.id === id), op = g => { if (!g) return null; const o = g.ops.find(o => o.id === e[g.id]); if (!o && e[g.id] && mal) throw new Error('Una opción ya no está disponible. Actualiza la página.'); return o || g.ops[0]; };
  const en = op(G('encima')), di = ['dis', 'marca'].some(i => G(i) && op(G(i)) !== G(i).ops[0]), tono = en && en.tono; for (const g of cfg.grupos) { const o = op(g); if (!o) continue; if (g.base !== undefined) { if (!tono && (o !== g.ops[0] || di)) R.push([txt(g.n, 40) + ': ' + txt(o.n, 40).toLowerCase(), pr(g.base + (o.p || 0))]); } else if (g.id === 'dis' || g.id === 'marca') { if (!tono && o !== g.ops[0]) R.push([txt(g.n, 40) + ': ' + txt(o.n, 40).toLowerCase() + (o.id === 'd2' && e.texto ? ' “' + txt(e.texto, 16) + '”' : ''), pr(o.p) || 0]); } else if (o !== g.ops[0]) R.push([g.id === 'encima' ? txt(o.n, 40) : txt(g.n, 40) + ': ' + txt(o.n, 40).toLowerCase(), o.p === null ? null : pr(o.p) || 0]); }
  return R; }
 /* una pieza es su id, o {o: id, n, u, v, r} cuando el cliente la acomodó a mano; el lugar nunca cambia el precio */
 const pieza = i => i && typeof i === 'object' ? i.o : i, eleccion = e => limpia(e && typeof e === 'object' && !Array.isArray(e) ? e : {}, 'sel');
 /* armador: pastel, ramo, auto o lo que sea con fotos */
 function armador(P, sel, mal) { const R = []; if (P.precio) R.push([txt(P.nombre || 'Producto', 60), pr(P.precio)]); const falta = () => { if (mal) throw new Error('Una opción ya no está disponible. Actualiza la página.'); };
  for (const g of P.grupos || []) { const s = sel[g.id]; if (g.tipo === 'texto') { const t = txt(s, g.max || 20); if (t) R.push([txt(g.nombre, 40) + ': “' + t + '”', pr(g.precio) || 0]); continue; }
   const L = g.tipo === 'cantidad' || g.tipo === 'varias' ? (Array.isArray(s) ? s.map(pieza) : []) : s ? [s] : []; if (L.some(i => !g.ops.some(o => o.id === i))) falta(); if (g.tipo === 'cantidad' && L.length > (g.tope || 12)) falta(); if (!L.length && g.obl) falta();
   for (const o of g.ops) { const n = g.tipo === 'cantidad' ? L.filter(i => i === o.id).length : L.includes(o.id) ? 1 : 0; if (n) R.push([g.tipo === 'cantidad' ? n + ' × ' + txt(o.nombre, 40) : txt(g.nombre, 40) + ': ' + txt(o.nombre, 40), o.precio === null ? null : pr(n * (o.precio || 0))]); } }
  return R; }
 function cuenta(cfg, e, mal) { const R = cfg.tipo === 'ropa' || cfg.tipo === 'rostro' ? probador(cfg, e || {}, mal) : armador(cfg, e || {}, mal); return { lineas: R, total: r2(R.reduce((a, r) => a + (r[1] || 0), 0)), cotizar: !!cfg.cotiza || R.some(r => r[1] === null) }; }
 return { limpia, cuenta, txt, pieza, eleccion };
})();
if (typeof globalThis !== 'undefined') globalThis.Precio = Precio;
