/* Cada producto son sus fotos + grupos de opciones. El dueño edita esto desde la pantalla; no hay nada fijo por giro.
   tipo: una | varias | cantidad | color | texto.  precio null = "se cotiza".
   pos: {x,y} centro en % del escenario, w ancho %, r giro. pos['idOpcion'] = posición cuando esa foto base está elegida. */
const I = n => 'img/' + n + '.webp';
const EJEMPLOS = {
 pastel: { nombre: 'Pastel a tu gusto', tienda: 'Pastelería', precio: 0, fondo: '#f0b429', tinta: '#3a1d12', aspecto: 1, vida: 0,
  base: [{ id: 'b', img: I('pastel-2'), x: 50, y: 63.1, w: 64.4, zonas: { betun: I('pastel-2-m') } }],
  grupos: [
   { id: 'tam', nombre: 'Tamaño', tipo: 'una', obl: true, foto: true, ops: [
     { id: 't1', nombre: 'Un piso, 15 personas', precio: 480, img: I('pastel-1'), zonas: { betun: I('pastel-1-m') }, pos: { def: { x: 50, y: 63.1, w: 64.4 } } },
     { id: 't2', nombre: 'Dos pisos, 35 personas', precio: 1150, img: I('pastel-2'), zonas: { betun: I('pastel-2-m') }, pos: { def: { x: 50, y: 63.1, w: 64.4 } } } ] },
   { id: 'bet', nombre: 'Color del betún', tipo: 'color', zona: 'betun', ops: [
     { id: 'c0', nombre: 'Blanco', color: '', precio: 0 }, { id: 'c1', nombre: 'Rosa', color: '#f29bb0', precio: 0 }, { id: 'c2', nombre: 'Chocolate', color: '#6b4029', precio: 60 }, { id: 'c3', nombre: 'Azul cielo', color: '#8fc3de', precio: 0 }, { id: 'c4', nombre: 'Lila', color: '#b79bd8', precio: 0 }, { id: 'c5', nombre: 'Pistache', color: '#aac48a', precio: 40 } ] },
   { id: 'ado', nombre: 'Adornos', tipo: 'cantidad', tope: 30, area: { x: 50, y: 26.7, rx: 19.3, ry: 1.6, giro: 0, t1: { x: 50, y: 43.8, rx: 20.2, ry: 1.6, giro: 0 } }, ops: [
     { id: 'a2', nombre: 'Fresa', precio: 12, img: I('fresa'), w: 8.7 },
     { id: 'a3', nombre: 'Frambuesas', precio: 18, img: I('frambuesa'), w: 9.7, baja: 1.1 },
     { id: 'a1', nombre: 'Macarons', precio: 140, img: I('macarons'), w: 17.5, baja: -1.7 },
     { id: 'a4', nombre: 'Velas', precio: 25, img: I('velas'), w: 23, baja: -6.4, luz: true } ] },
   { id: 'txt', nombre: 'Mensaje en el pastel', tipo: 'texto', precio: 50, max: 18, ejemplo: 'Feliz cumple', color: '#a3243b', fuente: 'Pacifico', pos: { def: { x: 50, y: 71.4, w: 40.5, r: 0 }, t1: { x: 50, y: 55.7, w: 35, r: 0 } } },
   { id: 'rel', nombre: 'Relleno', tipo: 'una', obl: true, ops: [ { id: 'r1', nombre: 'Vainilla', precio: 0 }, { id: 'r2', nombre: 'Cajeta con nuez', precio: 80 }, { id: 'r3', nombre: 'Otro sabor', precio: null } ] } ],
  sel: { tam: 't2', bet: 'c0', ado: [{ o: 'a1', n: 'i1', u: .5, v: -.9, r: 0 }, { o: 'a2', n: 'i2', u: -.72, v: 0, r: -14 }, { o: 'a2', n: 'i3', u: -.3, v: .2, r: 8 }], txt: '', rel: 'r1' } },

 ramo: { nombre: 'Arma tu ramo', tienda: 'Florería', precio: 120, fondo: '#12382c', tinta: '#f5efe2', aspecto: .84, vida: 1,
  base: [{ id: 'pa', img: I('papel-a'), x: 47, y: 61, w: 62, z: 1, zonas: { papel: I('papel-a-m') }, fijo: 1 }, { id: 'pf', img: I('papel-f'), x: 47, y: 61, w: 62, z: 60, zonas: { papel: I('papel-f-m') }, fijo: 1 }],
  grupos: [
   { id: 'flo', nombre: 'Flores', tipo: 'cantidad', tope: 15, area: { x: 60, y: 37, rx: 25, ry: 20, giro: 20 }, ops: [
     { id: 'f1', nombre: 'Rosa', precio: 35, img: I('rosa'), w: 30, baja: 9 }, { id: 'f2', nombre: 'Tulipán', precio: 28, img: I('tulipan'), w: 17, baja: 9 }, { id: 'f3', nombre: 'Girasol', precio: 45, img: I('girasol'), w: 29 }, { id: 'f4', nombre: 'Gerbera', precio: 25, img: I('gerbera'), w: 25 }, { id: 'f5', nombre: 'Eucalipto', precio: 18, img: I('euca'), w: 14, atras: 1, baja: 15 } ] },
   { id: 'pap', nombre: 'Papel', tipo: 'color', zona: 'papel', ops: [ { id: 'p0', nombre: 'Kraft', color: '', precio: 0 }, { id: 'p1', nombre: 'Blanco', color: '#f6f1ea', precio: 20 }, { id: 'p2', nombre: 'Rosa', color: '#eeb0b8', precio: 20 }, { id: 'p3', nombre: 'Negro', color: '#35343a', precio: 30 } ] },
   { id: 'tar', nombre: 'Tarjeta', tipo: 'texto', precio: 15, max: 14, ejemplo: 'Te quiero', color: '#8d1f3c', fuente: 'Pacifico', pos: { def: { x: 52.6, y: 61.3, w: 12.5, r: 13 } } } ],
  sel: { flo: ['f5', 'f1', 'f3', 'f4', 'f2', 'f5', 'f1', 'f4'], pap: 'p0', tar: '' } },

 ropa: { nombre: 'Arma tu outfit', tienda: 'Boutique', precio: 0, fondo: '#c8d3dc', tinta: '#1b2530', aspecto: .8, vida: .12,
  base: [],
  grupos: [
   { id: 'aba', nombre: 'Pantalón', tipo: 'una', ops: [
     { id: 'b1', nombre: 'Negro tejido', precio: 490, img: I('p-negro'), z: 5, pos: { def: { x: 48, y: 69, w: 41.3 } } }, { id: 'b2', nombre: 'Flores', precio: 540, img: I('p-flores'), z: 5, pos: { def: { x: 50, y: 69, w: 37.4 } } },
     { id: 'b3', nombre: 'Café', precio: 450, img: I('p-cafe'), z: 5, pos: { def: { x: 47, y: 69, w: 34 } } }, { id: 'b4', nombre: 'Rojo', precio: 470, img: I('p-rojo'), z: 5, pos: { def: { x: 46, y: 69, w: 36 } } } ] },
   { id: 'arr', nombre: 'Playera', tipo: 'una', ops: [ { id: 'j1', nombre: 'Básica de algodón', precio: 220, img: I('playera'), z: 10, zona: 'playera', pos: { def: { x: 47, y: 25, w: 49 } } } ] },
   { id: 'col', nombre: 'Color de la playera', tipo: 'color', zona: 'playera', ops: [ { id: 'k0', nombre: 'Blanca', color: '', precio: 0 }, { id: 'k1', nombre: 'Negra', color: '#26272b', precio: 0 }, { id: 'k2', nombre: 'Vino', color: '#7c1d33', precio: 0 }, { id: 'k3', nombre: 'Mostaza', color: '#dba032', precio: 0 }, { id: 'k4', nombre: 'Azul', color: '#2f5d9b', precio: 0 }, { id: 'k5', nombre: 'Verde olivo', color: '#66704a', precio: 0 } ] },
   { id: 'enc', nombre: 'Encima', tipo: 'varias', ops: [ { id: 'e1', nombre: 'Chamarra de mezclilla', precio: 890, img: I('chamarra'), z: 15, pos: { def: { x: 47, y: 25, w: 50 } } } ] },
   { id: 'bol', nombre: 'Bolsa', tipo: 'una', ops: [ { id: 'g1', nombre: 'Rosa', precio: 650, img: I('bolsa-rosa'), z: 20, pos: { def: { x: 84, y: 62, w: 24 } } }, { id: 'g2', nombre: 'Gris croco', precio: 720, img: I('bolsa-gris'), z: 20, pos: { def: { x: 84, y: 61, w: 25 } } } ] } ],
  sel: { aba: 'b2', arr: 'j1', col: 'k0', enc: [], bol: 'g1' } },

 auto: { nombre: 'Personaliza tu auto', tienda: 'Taller de detallado', precio: 0, fondo: '#101a14', tinta: '#eef2ee', aspecto: 1.775, vida: 0, lleno: 1,
  base: [{ id: 'b', img: I('auto'), x: 50, y: 50, w: 100, zonas: { car: I('auto-car'), tec: I('auto-techo'), vid: I('auto-vid'), rin: I('auto-rin'), fra: I('auto-fr') }, fijo: 1 }],
  grupos: [
   { id: 'car', nombre: 'Color de carrocería', tipo: 'color', zona: 'car', ops: [ { id: 'c0', nombre: 'Como está', color: '', precio: 0 }, { id: 'c1', nombre: 'Rojo', color: '#a8121f', precio: 14500 }, { id: 'c2', nombre: 'Azul', color: '#1d4f91', precio: 14500 }, { id: 'c3', nombre: 'Negro', color: '#1a1b1e', precio: 14500 }, { id: 'c4', nombre: 'Verde militar', color: '#56604a', precio: 15800 }, { id: 'c5', nombre: 'Amarillo', color: '#f0b70f', precio: 15800 } ] },
   { id: 'tec', nombre: 'Techo', tipo: 'color', zona: 'tec', ops: [ { id: 't0', nombre: 'Igual', color: '', precio: 0 }, { id: 't1', nombre: 'Negro', color: '#15161a', precio: 2900 } ] },
   { id: 'vid', nombre: 'Vidrios', tipo: 'color', zona: 'vid', ops: [ { id: 'v0', nombre: 'Claros', color: '', precio: 0 }, { id: 'v1', nombre: 'Polarizados', color: '#2d3238', precio: 1900 } ] },
   { id: 'rin', nombre: 'Rines', tipo: 'color', zona: 'rin', ops: [ { id: 'r0', nombre: 'De fábrica', color: '', precio: 0 }, { id: 'r1', nombre: 'Negros', color: '#2b2c30', precio: 3200 }, { id: 'r2', nombre: 'Bronce', color: '#a8763a', precio: 3600 } ] },
   { id: 'fra', nombre: 'Franja', tipo: 'color', zona: 'fra', ops: [ { id: 'x0', nombre: 'Sin franja', color: '', precio: 0 }, { id: 'x1', nombre: 'Blanca', color: '#f4f4f2', precio: 850, solido: 1 }, { id: 'x2', nombre: 'Negra', color: '#121316', precio: 850, solido: 1 }, { id: 'x3', nombre: 'Diseño especial', color: '#e2571b', precio: null, solido: 1 } ] } ],
  sel: { car: 'c0', tec: 't0', vid: 'v0', rin: 'r0', fra: 'x0' } },

 mio: { nombre: '', tienda: 'Tu negocio', precio: 0, fondo: '#dfe8e8', tinta: '#07171d', aspecto: 1, vida: .3, base: [], grupos: [], sel: {} }
};
