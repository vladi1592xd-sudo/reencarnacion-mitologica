// Motor experimental; no conectado a la versión pública.
export function seleccionarPonderado(items, rng=Math.random){
 if(!Array.isArray(items)||!items.length||items.some(x=>!Number.isFinite(x.w)||x.w<0)) throw Error("Pesos inválidos");
 const total=items.reduce((s,x)=>s+x.w,0);
 if(!(total>0)||!Number.isFinite(total)) throw Error("Peso total inválido");
 const u=rng();if(!Number.isFinite(u)||u<0||u>=1) throw Error("Aleatorio fuera de rango");
 let acumulado=0;for(const x of items){acumulado+=x.w;if(x.w>0&&u*total<acumulado)return x;}
 throw Error("Selección fuera de rango");
}
export function reencarnarExperimental(grupos,rng=Math.random){
 const esperados={Humano:30,Amazona:20,Ninfa:20,Centauro:10,"Sátiro":20};
 if(!Array.isArray(grupos)||grupos.length!==5||new Set(grupos.map(g=>g.name)).size!==5)throw Error("Grupos inválidos");
 for(const g of grupos){
  if(!Object.hasOwn(esperados,g.name)||g.w!==esperados[g.name]||!Array.isArray(g.items))throw Error("Raza inválida");
  if(g.items.some(x=>x.id==="GIG-003"||!Number.isFinite(x.w)||x.w<0||x.reencarnacionInicial!==(x.w>0)))throw Error("Elegibilidad inválida");
  if(Math.abs(g.items.reduce((s,x)=>s+x.w,0)-100)>1e-8)throw Error("Probabilidades inválidas");
 }
 const raza=seleccionarPonderado(grupos,rng);
 const personaje=seleccionarPonderado(raza.items.filter(x=>x.reencarnacionInicial===true),rng);
 return {raza:raza.name,personaje:structuredClone(personaje),probabilidadGlobal:raza.w*personaje.w/100,experimental:true};
}
