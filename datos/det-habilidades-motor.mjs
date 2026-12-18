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

// Estado de control aislado: el adaptador debe aportar elegibilidad y modificador explícitos.
export function evaluarSeduccion(estado, contexto, rng) {
  if(estado?.evaluada)return estado;
  const base={evaluada:true,acciones:0};
  if(contexto?.elegible!==true||contexto?.masculino!==true||contexto?.controlIncompatible!==false)return base;
  const p=seduccionProbabilidad(contexto.voluntadEmisor,contexto.voluntadRival,contexto.modificador);
  if(p===null)return base;
  if(typeof rng!=='function')return base;
  return {...base,acciones:rng()*100<p?1:0};
}
export function resolverSeduccion(estado, evento) {
  if(!estado?.acciones)return {estado,bloqueada:false};
  if(evento==='ataqueValidoEmisor')return {estado:{...estado,acciones:0},bloqueada:false};
  if(evento==='accionPropiaObjetivo')return {estado:{...estado,acciones:0},bloqueada:true};
  return {estado,bloqueada:false};
}

// Evaluación por impacto válido; no consume RNG ante incompatibilidad.
export function resolverProteccionFluvial({poseeHabilidad,contexto,tipo,impacto,danio},rng) {
  const resultado={bloqueado:false,danio};
  if(poseeHabilidad!==true||impacto!==true||!Number.isFinite(danio)||danio<=0)return resultado;
  const p=proteccionFluvialProbabilidad(contexto,tipo);
  if(p===null||typeof rng!=='function')return resultado;
  return rng()*100<p?{bloqueado:true,danio:0}:resultado;
}

// Corriente y Oleaje: validar fuente y objetivo antes de coste o RNG.
// La probabilidad y el efecto concreto deben proceder de la tabla aprobada.
export function prepararControlAcuatico({habilidad,contexto,energia,objetivoCompatible,probabilidad,efecto}) {
  if(!['Corriente atrapante','Oleaje marino'].includes(habilidad)||objetivoCompatible!==true)return null;
  if(contexto?.fuente!==(habilidad==='Corriente atrapante'?'Rio':'Mar')||contexto.alcanzable!==true||contexto.barrera!==false||contexto.compatible!==true)return null;
  if(!Number.isFinite(probabilidad)||probabilidad<0||probabilidad>100||!['inmovilizacion','derribo','agilidad-2','agilidad-1','precision-10','precision-5'].includes(efecto))return null;
  const reserva=accionEnergia(energia,'consumir',2);
  return reserva?{reserva,probabilidad,efecto,danio:0}:null;
}
export function aplicarInmovilizacion(estado) {
  if(estado?.activa||estado?.inmunidad)return estado;
  return {activa:true,inmunidad:false};
}
export function finalizarInmovilizacion(estado) {
  return estado?.activa?{activa:false,inmunidad:true}:estado;
}
export function completarAccionPosterior(estado) {
  return estado?.inmunidad&&!estado.activa?{activa:false,inmunidad:false}:estado;
}

export const matrizAcuatica=Object.freeze({
 'Terrestre': [35,'inmovilizacion',40,'derribo',60],
 'Acuático': [10,'agilidad-2',30,'precision-10',20],
 'Anfibio': [20,'agilidad-1',25,'precision-5',35],
 'Volador en tierra': [25,'inmovilizacion',30,'derribo',50],
 'Volador en vuelo': [0,null,0,null,0]
});
export function parametrosAcuaticos(habilidad,rival){
 const fila=matrizAcuatica[rival];if(!Array.isArray(fila))return null;
 if(habilidad==='Corriente atrapante')return {probabilidad:fila[0],efecto:fila[1]};
 if(habilidad==='Oleaje marino')return {probabilidad:fila[2],efecto:fila[3]};
 if(habilidad==='Torrente fluvial')return {probabilidad:fila[4],efecto:'derribo'};
 return null;
}
export function aplicarDerribo(estado){return estado?.acciones>0?estado:{acciones:1}}
export function consumirDerribo(estado){return estado?.acciones>0?{estado:{acciones:0},bloqueada:true}:{estado,bloqueada:false}}
export function cooldownTorrente(restante,evento){
 if(!Number.isInteger(restante)||restante<0||restante>2)return null;
 if(evento==='lanzamiento')return restante===0?2:null;
 if(evento==='turnoPropioPosteriorCompleto')return Math.max(0,restante-1);
 return restante;
}

// Producción por cierre válido: transacción pura, identificada por partida/fase/instancia/habilidad.
export function producirDET(estado, solicitud){
 const {partida,fase,instancia,habilidad,recurso}=solicitud||{};
 if(!estado||!Array.isArray(estado.registro)||!estado.recursos||![partida,fase,instancia,habilidad,recurso].every(x=>typeof x==='string'&&x.length))return null;
 if(solicitud.cierreValido!==true||solicitud.vivo!==true||solicitud.enEquipo!==true||solicitud.compatible!==true)return null;
 if(!['Cosecha','Pastoreo','Pesca','Recolección'].includes(habilidad)||solicitud.recursoValidado!==true)return null;
 const clave=JSON.stringify([partida,fase,instancia,habilidad]);
 if(estado.registro.includes(clave))return estado;
 const cantidad=Object.hasOwn(estado.recursos,recurso)?estado.recursos[recurso]:0;
 if(!Number.isSafeInteger(cantidad)||cantidad<0||cantidad===Number.MAX_SAFE_INTEGER)return null;
 return {...estado,recursos:{...estado.recursos,[recurso]:cantidad+1},registro:[...estado.registro,clave]};
}
export function transformarDET(estado,receta){
 if(!estado?.recursos||receta?.aprobada!==true||!Array.isArray(receta.entradas)||!Array.isArray(receta.salidas)||!receta.entradas.length||!receta.salidas.length)return null;
 const recursos={...estado.recursos};
 for(const [lista,signo] of [[receta.entradas,-1],[receta.salidas,1]])for(const x of lista){
  if(typeof x?.id!=='string'||!x.id||!Number.isSafeInteger(x.cantidad)||x.cantidad<=0)return null;
  const anterior=Object.hasOwn(recursos,x.id)?recursos[x.id]:0;
  const nuevo=anterior+signo*x.cantidad;
  if(!Number.isSafeInteger(anterior)||anterior<0||!Number.isSafeInteger(nuevo)||nuevo<0)return null;
  Object.defineProperty(recursos,x.id,{value:nuevo,writable:true,enumerable:true,configurable:true});
 }
 return {...estado,recursos};
}

 // Animales vivos: instancias independientes, sin incorporarlos al catálogo oficial de personajes.
export function pastoreoDET(estado,solicitud){
 if(!estado||!Array.isArray(estado.animales)||!Array.isArray(estado.registro)||solicitud?.habilidad!=='Pastoreo'||solicitud.cierreValido!==true||solicitud.vivo!==true||solicitud.enEquipo!==true||solicitud.compatible!==true||solicitud.especieValidada!==true)return null;
 const {partida,fase,instancia,animal}=solicitud;
 if(![partida,fase,instancia,animal?.id,animal?.especie,animal?.raza,animal?.genero].every(x=>typeof x==='string'&&x.length))return null;
 const clave=JSON.stringify([partida,fase,instancia,'Pastoreo']);
 if(estado.registro.includes(clave))return estado;
 if(estado.animales.some(x=>x.id===animal.id))return null;
 return {...estado,animales:[...estado.animales,{id:animal.id,especie:animal.especie,raza:animal.raza,genero:animal.genero,vivo:true}],registro:[...estado.registro,clave]};
}
export function pescaDET(estado,solicitud,catalogo){
 if(solicitud?.habilidad!=='Pesca'||!Array.isArray(catalogo)||solicitud.accesoAgua!==true)return null;
 const pez=catalogo.find(x=>x.id===solicitud.recurso);
 if(!pez||pez.aprobado!==true||!Array.isArray(pez.habitats)||!pez.habitats.includes(solicitud.habitat)||!Array.isArray(pez.herramientas)||!pez.herramientas.includes(solicitud.herramienta))return null;
 return producirDET(estado,{...solicitud,recursoValidado:true});
}

const proveedoresEconomicosDET={Despensa:'HUM-067',Taberna:'HUM-068',Comercio:'HUM-065'};
export function ejecutarEconomiaDET(estado,solicitud,catalogo){
 if(!estado||!Array.isArray(estado.registro)||!Array.isArray(catalogo)||solicitud?.vivo!==true||solicitud.enEquipo!==true||solicitud.entreEncuentros!==true||solicitud.habilitada!==true)return null;
 const {habilidad,personaje,operacion,transaccion,partida}=solicitud;
 if(!Object.hasOwn(proveedoresEconomicosDET,habilidad)||proveedoresEconomicosDET[habilidad]!==personaje||![operacion,transaccion,partida].every(x=>typeof x==='string'&&x.length))return null;
 const clave=JSON.stringify([partida,transaccion,personaje,habilidad]);
 if(estado.registro.includes(clave))return estado;
 const receta=catalogo.find(x=>x.id===operacion&&x.habilidad===habilidad&&x.aprobada===true);
 if(!receta)return null;
 const resultado=transformarDET(estado,receta);
 return resultado?{...resultado,registro:[...estado.registro,clave]}:null;
}

export function ejecutarAcuaticaDET(s,rng){
 if(s?.habilitada!==true||s.objetivoCompatible!==true||typeof rng!=='function')return null;
 const p=parametrosAcuaticos(s.habilidad,s.rival);
 if(!p||p.probabilidad===0)return null;
 if(s.habilidad==='Torrente fluvial'){
  if(!rioAccesible(s.contexto)||s.cooldown!==0||typeof s.impacto!=='boolean')return null;
  const danio=torrenteDano(s.danoMagicoBase),reserva=accionEnergia(s.energia,'consumir',3);
  if(danio===null||!reserva)return null;
  return {reserva,danio:s.impacto?danio:0,cooldown:2,efecto:s.impacto&&rng()*100<p.probabilidad?'derribo':null};
 }
 const plan=prepararControlAcuatico({...s,...p});
 return plan?{reserva:plan.reserva,danio:0,efecto:rng()*100<plan.probabilidad?plan.efecto:null}:null;
}

// V1.01.73: reglas nuevas; las funciones V1 quedan como antecedentes de auditoría.
export function detGenerosOpuestos(a,b){
 return (a==='Femenino'&&b==='Masculino')||(a==='Masculino'&&b==='Femenino');
}
export function detEstadoSeduccionPermanente(jugador,rival,vigente){
 const estado={version:2,inicializada:true};
 for(const [lado,emisor,objetivo] of [['jugador',rival,jugador],['rival',jugador,rival]]){
  const activo=vigente===true&&Boolean(emisor?.id&&objetivo?.id&&emisor.id!==objetivo.id&&emisor.habilidadesDET?.habilidades?.some(h=>h.nombre==='Seducción'&&h.habilitada===true)&&detGenerosOpuestos(emisor.genero,objetivo.genero));
  estado[lado]={evaluada:true,activo,acciones:activo?1:0,probabilidad:activo?100:0,emisorId:activo?emisor.id:null,objetivoId:activo?objetivo.id:null};
 }
 return estado;
}
export function detSeduccionPermanenteActiva(b,lado){
 return b?.detSeduccion?.version===2&&b.detSeduccion?.[lado]?.activo===true;
}
