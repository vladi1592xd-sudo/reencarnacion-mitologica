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
