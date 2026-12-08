// CAT-08.06: transformación pura de configuración, sin persistencia ni publicación.
export function actualizarConfiguracion(estado,destino){
 if(!estado||!destino||estado.idActual!==destino.id||estado.raza!==destino.raza||destino.id==="GIG-003")throw Error("Destino incompatible");
 if(!Array.isArray(destino.attributes)||destino.attributes.length!==15||destino.attributes.some(x=>!Number.isInteger(x)||x<0))throw Error("Atributos inválidos");
 if(destino.attributes.reduce((a,b)=>a+b,0)!==destino.total)throw Error("Total inválido");
 const n=structuredClone(estado);
 for(const k of ["ocupacion","sprites","habitat","alcance","clasificacionDano","subtiposDano","tiposDano","rareza"]){
  if(destino[k]==null)throw Error("Configuración pendiente: "+k);
  n[k]=structuredClone(destino[k]);
 }
 n.id=n.idActual;
 n.attributes=[...destino.attributes];n.total=destino.total;
 // No alterar identidad, subraza, special, salud, modificadores ni progreso.
 return n;
}
export function convertirConConfiguracion(motor,estado,destino,opciones){
 const candidato=motor.aplicar(estado,destino.id,opciones);
 return actualizarConfiguracion(candidato,destino);
}
