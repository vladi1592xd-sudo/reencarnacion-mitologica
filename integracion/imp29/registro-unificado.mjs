// V327: unified read-only lookup, without changing gameplay pools.
export function crearRegistroUnificado(catalogo, fichas) {
  const base = catalogo.flatMap(g => g.items);
  if (base.length !== 203 || fichas.length !== 29) throw Error('Cantidad incompatible');
  if (base.filter(p => p.reencarnacionInicial === true).length !== 72) throw Error('Reencarnaciones originales incompatibles');
  const registro = new Map();
  for (const p of base) {
    if (!p.id || registro.has(p.id)) throw Error('ID original inválido');
    registro.set(p.id, { origen: 'original', ficha: p });
  }
  for (const p of fichas) {
    if (!p.id || registro.has(p.id) || p.activo !== false || p.reencarnacionInicial !== false || p.alta !== 'pendiente') throw Error('Alta IMP29 inválida');
    if (!p.sprites?.frontal || !p.sprites?.espalda) throw Error('Referencia gráfica faltante');
    registro.set(p.id, { origen: 'IMP29', ficha: p });
  }
  const freeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
  const copia = freeze(JSON.parse(JSON.stringify(Object.fromEntries(registro))));
  return Object.freeze({ total: 232, originales: 203, pendientes: 29, consultar: id => copia[id]?.ficha ?? null, origen: id => copia[id]?.origen ?? null });
}
