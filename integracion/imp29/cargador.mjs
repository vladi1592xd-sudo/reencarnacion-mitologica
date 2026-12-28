// V327: isolated, read-only preview; never merges into the live catalog.
export function prepararIMP29(paquete, catalogo) {
  const base = catalogo.flatMap(g => g.items);
  const ids = new Set(base.map(x => x.id));
  const claves = ['FF','RF','VG','VE','AG','PE','IT','VO','TC','PM','RM'];
  if (base.length !== 203 || paquete.activo !== false || paquete.personajes.length !== 29 ||
      Object.values(paquete.restricciones).some(v => v !== false)) throw Error('Paquete incompatible');
  const fichas = paquete.personajes.map(p => {
    if (ids.has(p.id) || p.activo !== false || p.alta !== 'pendiente') throw Error('ID o alta inválida: '+p.id);
    ids.add(p.id);
    if (claves.some(k => !Number.isInteger(p.estadisticasV23[k]) || p.estadisticasV23[k]<0 || p.estadisticasV23[k]>20)) throw Error('Atributos inválidos');
    if (p.pv !== 20+4*p.estadisticasV23.VG || p.vigor !== 2*p.estadisticasV23.VG) throw Error('Derivados inválidos');
    return {...p, name:p.nombre, estadoIntegracion:'no_activo', reencarnacionInicial:false,
      sprites:{frontal:p.sprites.frontal,espalda:p.sprites.posterior},
      temperamento:{principal:p.temperamento.split('/')[0],secundario:p.temperamento.split('/')[1]},
      estadoTemperamento:p.estadoTemperamento};
  });
  const rutas = new Set();
  for (const r of paquete.rutas) {
    const k=r.origen+'→'+r.destino;
    if (r.activo !== false || !ids.has(r.origen) || !ids.has(r.destino) || rutas.has(k)) throw Error('Ruta inválida');
    rutas.add(k);
  }
  if (rutas.size!==41 || fichas.some(p=>p.conversiones.some(r=>!rutas.has(r.origen+'→'+r.destino)))) throw Error('Referencias inválidas');
  return fichas;
}
export async function cargarIMP29() {
  const leer=async url=>{const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);return r.json();};
  const [paquete,catalogo]=await Promise.all([leer(new URL('./personajes_v1.json',import.meta.url)),leer(new URL('../../catalogo.json',import.meta.url))]);
  return prepararIMP29(paquete,catalogo);
}
