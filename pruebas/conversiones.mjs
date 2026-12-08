// Motor experimental puro. No autoriza rutas ni modifica partidas públicas.
export function crearMotorConversiones(personajes, rutas){
 const ids=new Map(personajes.map(p=>[p.id,p]));
 if(ids.size!==personajes.length)throw Error("IDs duplicados");
 const mapa=new Map();
 for(const r of rutas){
  const a=ids.get(r.origen),b=ids.get(r.destino),k=r.origen+":"+r.destino;
  if(!a||!b||a.id===b.id||a.raza!==b.raza||[a.id,b.id].includes("GIG-003")||typeof r.reversible!=="boolean"||mapa.has(k))throw Error("Ruta inválida: "+k);
  mapa.set(k,structuredClone(r));
 }
 function opciones(estado){
  if(estado.enCombate!==false||!ids.has(estado.idActual))return [];
  const ultimo=estado.pilaRetorno?.at(-1);
  return [...mapa.values()].filter(r=>r.origen===estado.idActual).map(r=>({...r,accion:"convertir"})).concat(ultimo?.destino===estado.idActual&&mapa.get(ultimo.origen+":"+ultimo.destino)?.reversible===true?[{origen:estado.idActual,destino:ultimo.origen,reversible:true,accion:"retornar"}]:[]);
 }
 function aplicar(estado,destino,{accion="convertir",confirmarIrreversible=false,fecha}={}){
  if(estado.enCombate!==false)throw Error("Estado de combate no habilitado");
  const ruta=opciones(estado).find(r=>r.destino===destino&&r.accion===accion);
  if(!ruta)throw Error("Ruta no disponible");
  if(!ruta.reversible&&!confirmarIrreversible)throw Error("Confirmación requerida");
  if(typeof fecha!=="string"||!Number.isFinite(Date.parse(fecha)))throw Error("Fecha inválida");
  const nuevo=structuredClone(estado);
  nuevo.pilaRetorno??=[];nuevo.historialConversiones??=[];
  if(accion==="retornar")nuevo.pilaRetorno.pop();
  else if(ruta.reversible)nuevo.pilaRetorno.push({origen:ruta.origen,destino:ruta.destino});
  else nuevo.pilaRetorno=[];
  nuevo.idActual=destino;
  nuevo.historialConversiones.push({origen:ruta.origen,destino,reversible:ruta.reversible,accion,fecha});
  return nuevo;
 }
 return {opciones,aplicar,experimental:true,activacionPermitida:false};
}
