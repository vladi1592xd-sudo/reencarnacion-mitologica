export function prepararSprites(registro, personajes) {
 const mapa=Object.create(null), ids=new Set();
 for(const p of personajes){
  const s=registro[p.id];
  if(!s||!s.key||Object.hasOwn(mapa,s.key)) throw Error("Clave inválida: "+p.id);
  for(const id of [s.frontal,s.espalda]){
   if(typeof id!=="string"||!/^[A-Za-z0-9_-]+$/.test(id)||ids.has(id)) throw Error("Referencia inválida: "+p.id);
   ids.add(id);
  }
  if(["key","frontal","espalda"].some(k=>s[k]!==p.sprites?.[k])) throw Error("Registro divergente: "+p.id);
  mapa[s.key]=Object.freeze([s.frontal,s.espalda]);
 }
 return Object.freeze(mapa);
}
export function resolverSprite(mapa,key,vista="frontal"){
 if(!["frontal","espalda","ataque"].includes(vista)) throw Error("Vista desconocida");
 const id=mapa[key]?.[vista==="espalda"?1:0];
 return {remoto:id?"https://drive.google.com/thumbnail?id="+encodeURIComponent(id)+"&sz=w800":null,local:"sprites/"+encodeURIComponent(key)+"_"+(vista==="espalda"?"espalda":"frontal")+".png",vista,ataqueDerivado:vista==="ataque"};
}
