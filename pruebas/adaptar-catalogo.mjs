// Adaptador experimental: nunca autoriza publicación.
export function adaptarCatalogo(doc) {
 const pesos={Humano:30,Amazona:20,Ninfa:20,Centauro:10,"Sátiro":20};
 if(!Array.isArray(doc?.personajes)) throw Error("Catálogo ampliado inválido");
 const grupos=Object.entries(pesos).map(([name,w])=>({name,w,items:[]}));
 const pendientes=[],reservados=[],sprites=Object.create(null),ids=new Set();
 for(const p of doc.personajes){
  if(!p.id||ids.has(p.id)) throw Error("ID ausente o duplicado");
  ids.add(p.id);
  if(p.id==="GIG-003"){reservados.push(structuredClone(p));continue;}
  const g=grupos.find(x=>x.name===p.raza);
  if(!g) throw Error("Raza desconocida: "+p.raza);
  const q=p.probabilidadPropuesta;
  if(!q||typeof q.inicial!=="boolean"||!Number.isFinite(q.interna)||q.interna<0||q.inicial!==(q.interna>0)) throw Error("Probabilidad inválida: "+p.id);
  if(!Array.isArray(p.attributes)||p.attributes.length!==15||p.attributes.some(a=>!Number.isInteger(a)||a<0)||p.attributes.reduce((a,b)=>a+b,0)!==p.total) throw Error("Atributos inválidos: "+p.id);
  const key=p.key||p.sprites?.key||p.id;
  if(!p.sprites?.frontal||!p.sprites?.espalda||Object.hasOwn(sprites,key)) throw Error("Sprite inválido: "+p.id);
  sprites[key]=[p.sprites.frontal,p.sprites.espalda];
  const item={...structuredClone(p),key,t:p.rareza,w:q.interna,reencarnacionInicial:q.inicial};
  g.items.push(item);
  const campos=["genero","subraza","ocupacion","special"].filter(k=>p[k]==null);
  if(campos.length) pendientes.push({id:p.id,campos});
 }
 for(const g of grupos) if(Math.abs(g.items.reduce((s,p)=>s+p.w,0)-100)>1e-8) throw Error("Pesos inválidos: "+g.name);
 return {grupos,sprites,reservados,pendientes,activacionPermitida:false};
}
