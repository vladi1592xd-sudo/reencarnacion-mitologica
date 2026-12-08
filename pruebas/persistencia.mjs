// Almacenamiento experimental separado del juego público.
export const CLAVE="rm.experimental.partida.v2";
export function migrarPartida(s,personajes){
 if(!s||typeof s!=="object"||Array.isArray(s)||typeof s.alive!=="boolean")throw Error("Partida inválida");
 if(s.versionEsquema!==undefined&&s.versionEsquema!==2)throw Error("Versión no compatible");
 const n=structuredClone(s),id=n.idActual??n.id;
 const p=personajes.find(x=>x.id===id);
 if(!p||id==="GIG-003")throw Error("Personaje no disponible");
 if(n.versionEsquema===2&&(!n.idNacimiento||n.id!==id||!Array.isArray(n.pilaRetorno)||!Array.isArray(n.historialConversiones)))throw Error("Partida v2 incompleta");
 n.idActual=id;n.id=id;n.idNacimiento??=id;n.raza??=p.raza;
 if(n.raza!==p.raza||!personajes.some(x=>x.id===n.idNacimiento&&x.raza===n.raza))throw Error("Identidad incompatible");
 n.genero??=p.genero??null;n.subrazaOriginal??=p.subraza??null;
 n.pilaRetorno??=[];n.historialConversiones??=[];n.versionEsquema=2;
 return n;
}
export function guardarPartida(storage,estado,personajes){
 const n=migrarPartida(estado,personajes);
 const raw=JSON.stringify(n);
 storage.setItem(CLAVE,raw);
 return n;
}
export function cargarPartida(storage,personajes){
 const raw=storage.getItem(CLAVE);
 return raw===null?null:migrarPartida(JSON.parse(raw),personajes);
}
export function importarLegado(storage,claveOriginal,personajes){
 if(claveOriginal===CLAVE||storage.getItem(CLAVE)!==null)throw Error("Importación no permitida");
 const raw=storage.getItem(claveOriginal);
 if(raw===null)return null;
 return guardarPartida(storage,JSON.parse(raw),personajes);
}
