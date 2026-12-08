// Validación independiente; no modifica el juego público.
export function auditarCatalogo(catalogo, conversiones) {
  const p=catalogo.personajes, r=conversiones.rutas;
  if(!Array.isArray(p)||!Array.isArray(r)) throw Error("Formato inválido");
  const ids=new Map(p.map(x=>[x.id,x]));
  const activos=p.filter(x=>x.id!=="GIG-003");
  const iniciales=activos.filter(x=>x.probabilidadPropuesta?.inicial===true);
  const sprites=p.flatMap(x=>[x.sprites?.frontal,x.sprites?.espalda]);
  const errores=[];
  if(ids.size!==p.length) errores.push("IDs duplicados");
  if(p.some(x=>!Array.isArray(x.attributes)||x.attributes.length!==15||x.attributes.some(a=>!Number.isInteger(a)||a<0)||x.attributes.reduce((a,b)=>a+b,0)!==x.total)) errores.push("Atributos inválidos");
  if(sprites.some(x=>typeof x!=="string"||!x)||new Set(sprites).size!==sprites.length) errores.push("Sprites faltantes o duplicados");
  if(r.some(x=>!ids.has(x.origen)||!ids.has(x.destino)||x.origen===x.destino||typeof x.reversible!=="boolean"||ids.get(x.origen).raza!==ids.get(x.destino).raza||[x.origen,x.destino].includes("GIG-003"))) errores.push("Ruta inválida");
  if(new Set(r.map(x=>x.origen+":"+x.destino)).size!==r.length) errores.push("Rutas duplicadas");
  const pesos={};for(const x of iniciales){const w=x.probabilidadPropuesta; if(!Number.isFinite(w.interna)||w.interna<=0) errores.push("Peso inválido: "+x.id);pesos[x.raza]=(pesos[x.raza]||0)+w.interna;}
  if(Object.values(pesos).some(x=>Math.abs(x-100)>1e-8)) errores.push("Pesos internos no suman 100");
  return {personajes:p.length,activos:activos.length,iniciales:iniciales.length,sprites:sprites.length,rutas:r.length,pesos,errores,estructuraValida:errores.length===0,activacionPermitida:false};
}
