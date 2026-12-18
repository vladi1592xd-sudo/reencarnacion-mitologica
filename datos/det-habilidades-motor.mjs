// DET: funciones puras; no mutan partidas ni activan habilidades.
export function seduccionProbabilidad(voluntadEmisor, voluntadRival, modificador) {
  if (![voluntadEmisor, voluntadRival].every(v=>Number.isFinite(v)&&v>=0&&v<=20)||![-10,0,10].includes(modificador)) return null;
  return Math.max(5,Math.min(85,40+5*(voluntadEmisor-voluntadRival)+modificador));
}
export function rioAccesible(contexto) {
  return contexto?.fuente==='Rio'&&contexto.alcanzable===true&&contexto.barrera===false&&contexto.compatible===true;
}
export function proteccionFluvialProbabilidad(contexto,tipo) {
  if(!rioAccesible(contexto)||!['Fisico','Fuego'].includes(tipo))return null;
  return 20;
}
export function torrenteDano(danoMagicoBase) {
  return Number.isFinite(danoMagicoBase)&&danoMagicoBase>=0?Math.floor(1.5*danoMagicoBase):null;
}

// Reserva energética separada del indicador vital legado. No se activa por importación.
export function energiaDET(vigorBase, guardada) {
  if(!Number.isInteger(vigorBase)||vigorBase<0||vigorBase>20)return null;
  const max=2*vigorBase;
  if(guardada!==undefined&&(!Number.isFinite(guardada)||guardada<0||guardada>max))return null;
  return {max,actual:guardada===undefined?max:guardada};
}
export function accionEnergia(reserva, accion, coste=0, valida=true) {
  if(!reserva||!Number.isFinite(reserva.actual)||!Number.isFinite(reserva.max)||reserva.actual<0||reserva.actual>reserva.max||!valida)return null;
  if(accion==='esperar')return {...reserva,actual:Math.min(reserva.max,reserva.actual+1)};
  if(accion!=='consumir'||!Number.isInteger(coste)||coste<0||coste>reserva.actual)return null;
  return {...reserva,actual:reserva.actual-coste};
}
