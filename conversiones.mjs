export function crearRegistro(rutas, personajes) {
 const ids = new Set(personajes.map(p=>p.id));
 const indice = new Map();
 for (const r of rutas) {
  if (!ids.has(r.origen)||!ids.has(r.destino)||r.origen===r.destino||typeof r.reversible!=='boolean') throw Error('Ruta inválida');
  const k=r.origen+'>'+r.destino;
  if(indice.has(k)) throw Error('Ruta duplicada');
  indice.set(k,Object.freeze({...r}));
 }
 return Object.freeze({
  consultar: id=>[...indice.values()].filter(r=>r.origen===id),
  ruta: (origen,destino)=>indice.get(origen+'>'+destino)??null,
  evaluar: (estado,destino)=>{
   if(!estado||estado.alive!==true) return {permitido:false,motivo:'PERSONAJE_NO_ACTIVO'};
   const ruta=indice.get(estado.id+'>'+destino);
   if(!ruta) return {permitido:false,motivo:'RUTA_NO_REGISTRADA'};
   const p=personajes.find(p=>p.id===destino);
   if(!p.habitat?.includes(estado.location)) return {permitido:false,motivo:'HABITAT_INCOMPATIBLE'};
   return {permitido:false,motivo:'DESBLOQUEO_NO_CONFIGURADO',ruta};
  }
 });
}
