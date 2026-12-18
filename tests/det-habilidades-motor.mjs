import assert from 'node:assert/strict';
import {seduccionProbabilidad,rioAccesible,proteccionFluvialProbabilidad,torrenteDano,energiaDET,accionEnergia} from '../datos/det-habilidades-motor.mjs';
assert.equal(seduccionProbabilidad(10,10,0),40);
assert.equal(seduccionProbabilidad(20,0,10),85);
assert.equal(seduccionProbabilidad(0,20,-10),5);
assert.equal(seduccionProbabilidad(10,10,undefined),null);
const rio={fuente:'Rio',alcanzable:true,barrera:false,compatible:true};
assert.equal(rioAccesible(rio),true);
assert.equal(rioAccesible({...rio,barrera:true}),false);
assert.equal(proteccionFluvialProbabilidad(rio,'Fisico'),20);
assert.equal(proteccionFluvialProbabilidad(rio,'Electricidad'),null);
assert.equal(torrenteDano(5),7);
assert.deepEqual(energiaDET(10),{max:20,actual:20});
assert.deepEqual(energiaDET(10,0),{max:20,actual:0});
assert.equal(energiaDET(10,21),null);
const e=energiaDET(10,0);
assert.equal(accionEnergia(e,'consumir',1),null);
assert.deepEqual(accionEnergia(e,'esperar'),{max:20,actual:1});
assert.equal(e.actual,0);
assert.equal(accionEnergia(e,'esperar',0,false),null);
assert.equal(accionEnergia(energiaDET(10),'esperar').actual,20);
assert.equal(accionEnergia(energiaDET(10,3),'consumir',3).actual,0);
console.log('18 assertions DET passed');

import {evaluarSeduccion,resolverSeduccion} from '../datos/det-habilidades-motor.mjs';
const ctx={elegible:true,masculino:true,controlIncompatible:false,voluntadEmisor:10,voluntadRival:10,modificador:0};
const sed=evaluarSeduccion(null,ctx,()=>.1);
assert.equal(sed.acciones,1);
assert.equal(evaluarSeduccion(sed,ctx,()=>{throw Error('RNG repetido')}),sed);
assert.equal(evaluarSeduccion(null,{...ctx,modificador:undefined},()=>{throw Error('RNG inválido')}).acciones,0);
assert.equal(evaluarSeduccion(null,{...ctx,masculino:false},()=>{throw Error('RNG incompatible')}).acciones,0);
assert.equal(resolverSeduccion(sed,'accionPropiaObjetivo').bloqueada,true);
assert.equal(resolverSeduccion(sed,'ataqueValidoEmisor').estado.acciones,0);
assert.equal(resolverSeduccion(sed,'render').estado.acciones,1);
console.log('7 assertions Seduccion passed');

import {resolverProteccionFluvial} from '../datos/det-habilidades-motor.mjs';
const golpe={poseeHabilidad:true,contexto:rio,tipo:'Fisico',impacto:true,danio:5};
assert.deepEqual(resolverProteccionFluvial(golpe,()=>.19),{bloqueado:true,danio:0});
assert.deepEqual(resolverProteccionFluvial(golpe,()=>.20),{bloqueado:false,danio:5});
for(const cambio of [{tipo:'Electricidad'},{impacto:false},{poseeHabilidad:false},{contexto:{...rio,barrera:true}}])assert.deepEqual(resolverProteccionFluvial({...golpe,...cambio},()=>{throw Error('RNG incompatible')}),{bloqueado:false,danio:5});
console.log('6 assertions Proteccion fluvial passed');

import {parametrosAcuaticos,aplicarDerribo,consumirDerribo,cooldownTorrente} from '../datos/det-habilidades-motor.mjs';
assert.deepEqual(parametrosAcuaticos('Corriente atrapante','Acuático'),{probabilidad:10,efecto:'agilidad-2'});
assert.deepEqual(parametrosAcuaticos('Oleaje marino','Anfibio'),{probabilidad:25,efecto:'precision-5'});
assert.equal(parametrosAcuaticos('Torrente fluvial','Volador en vuelo').probabilidad,0);
assert.equal(parametrosAcuaticos('Torrente fluvial','desconocido'),null);
const derribo=aplicarDerribo(null);
assert.equal(aplicarDerribo(derribo),derribo);
assert.deepEqual(consumirDerribo(derribo),{estado:{acciones:0},bloqueada:true});
assert.equal(cooldownTorrente(0,'lanzamiento'),2);
assert.equal(cooldownTorrente(2,'lanzamiento'),null);
assert.equal(cooldownTorrente(2,'turnoRival'),2);
assert.equal(cooldownTorrente(cooldownTorrente(2,'turnoPropioPosteriorCompleto'),'turnoPropioPosteriorCompleto'),0);
console.log('10 assertions matriz y controles passed');

import {producirDET,transformarDET} from '../datos/det-habilidades-motor.mjs';
const inventario={recursos:{},registro:[]};
const cosecha={partida:'p1',fase:'f1',instancia:'i1',habilidad:'Cosecha',recurso:'Cereal',cierreValido:true,vivo:true,enEquipo:true,compatible:true,recursoValidado:true};
const cosechado=producirDET(inventario,cosecha);
assert.equal(cosechado.recursos.Cereal,1);
assert.deepEqual(inventario,{recursos:{},registro:[]});
assert.equal(producirDET(cosechado,cosecha),cosechado);
assert.equal(producirDET(cosechado,{...cosecha,fase:'f2'}).recursos.Cereal,2);
for(const campo of ['cierreValido','vivo','enEquipo','compatible','recursoValidado'])assert.equal(producirDET(inventario,{...cosecha,[campo]:false}),null);
const recetaFixture={aprobada:true,entradas:[{id:'Cereal',cantidad:1}],salidas:[{id:'Pan',cantidad:1}]};
assert.equal(transformarDET(inventario,recetaFixture),null);
assert.equal(transformarDET(cosechado,{...recetaFixture,aprobada:false}),null);
assert.deepEqual(transformarDET(cosechado,recetaFixture).recursos,{Cereal:0,Pan:1});
assert.equal(cosechado.recursos.Cereal,1);
console.log('13 assertions produccion passed');

import {pastoreoDET,pescaDET} from '../datos/det-habilidades-motor.mjs';
const animalesFixture={recursos:{},registro:[],animales:[]};
const pastorFixture={...cosecha,habilidad:'Pastoreo',especieValidada:true,animal:{id:'a1',especie:'fixture',raza:'fixture',genero:'fixture'}};
const pastoreado=pastoreoDET(animalesFixture,pastorFixture);
assert.equal(pastoreado.animales.length,1);
assert.equal(pastoreado.animales[0].vivo,true);
assert.equal(pastoreoDET(pastoreado,pastorFixture),pastoreado);
assert.equal(pastoreoDET(pastoreado,{...pastorFixture,fase:'f2'}),null);
assert.equal(pastoreoDET(animalesFixture,{...pastorFixture,especieValidada:false}),null);
const pezFixture={id:'pez-fixture',aprobado:true,habitats:['Rio'],herramientas:['Red']};
const pescaFixture={...cosecha,habilidad:'Pesca',recurso:'pez-fixture',accesoAgua:true,habitat:'Rio',herramienta:'Red'};
assert.equal(pescaDET(inventario,pescaFixture,[pezFixture]).recursos['pez-fixture'],1);
assert.equal(pescaDET(inventario,{...pescaFixture,habitat:'Mar'},[pezFixture]),null);
assert.equal(pescaDET(inventario,{...pescaFixture,herramienta:'Nasa'},[pezFixture]),null);
assert.equal(pescaDET(inventario,pescaFixture,[]),null);
console.log('9 assertions pastoreo y pesca passed');

import {ejecutarEconomiaDET} from '../datos/det-habilidades-motor.mjs';
const despensaFixture={...recetaFixture,id:'pan-fixture',habilidad:'Despensa'};
const economiaFixture={habilidad:'Despensa',personaje:'HUM-067',operacion:'pan-fixture',transaccion:'t1',partida:'p1',vivo:true,enEquipo:true,entreEncuentros:true,habilitada:true};
const elaborado=ejecutarEconomiaDET(cosechado,economiaFixture,[despensaFixture]);
assert.equal(elaborado.recursos.Pan,1);
assert.equal(ejecutarEconomiaDET(elaborado,economiaFixture,[despensaFixture]),elaborado);
assert.equal(ejecutarEconomiaDET(cosechado,{...economiaFixture,personaje:'HUM-068'},[despensaFixture]),null);
assert.equal(ejecutarEconomiaDET(cosechado,{...economiaFixture,entreEncuentros:false},[despensaFixture]),null);
assert.equal(ejecutarEconomiaDET(cosechado,economiaFixture,[{...despensaFixture,aprobada:false}]),null);
assert.equal(ejecutarEconomiaDET(inventario,economiaFixture,[despensaFixture]),null);
console.log('6 assertions economia passed');

import {ejecutarAcuaticaDET} from '../datos/det-habilidades-motor.mjs';
const acuFixture={habilitada:true,objetivoCompatible:true,habilidad:'Corriente atrapante',rival:'Acuático',contexto:rio,energia:energiaDET(10,5)};
assert.deepEqual(ejecutarAcuaticaDET(acuFixture,()=>0),{reserva:{max:20,actual:3},danio:0,efecto:'agilidad-2'});
assert.equal(ejecutarAcuaticaDET(acuFixture,()=>.99).efecto,null);
assert.equal(ejecutarAcuaticaDET({...acuFixture,rival:'Volador en vuelo'},()=>{throw Error('RNG incompatible')}),null);
assert.equal(ejecutarAcuaticaDET({...acuFixture,energia:energiaDET(10,1)},()=>{throw Error('RNG sin energía')}),null);
const torrFixture={...acuFixture,habilidad:'Torrente fluvial',rival:'Terrestre',cooldown:0,impacto:true,danoMagicoBase:5};
assert.deepEqual(ejecutarAcuaticaDET(torrFixture,()=>0),{reserva:{max:20,actual:2},danio:7,cooldown:2,efecto:'derribo'});
assert.equal(ejecutarAcuaticaDET({...torrFixture,impacto:false},()=>{throw Error('RNG sin impacto')}).danio,0);
assert.equal(ejecutarAcuaticaDET({...torrFixture,cooldown:1},()=>{throw Error('RNG cooldown')}),null);
console.log('7 assertions ejecución acuática passed');


// V1.01.63 — Casos de evaluación y persistencia; valores hipotéticos, sin aprobar
// una matriz de temperamentos ni conectar/activar la habilidad.
{
 const prohibido=()=>{throw Error('RNG no autorizado')};
 let controles=0;
 const igual=(actual,esperado)=>{assert.deepEqual(actual,esperado);controles++};
 for(const principal of [-10,0,10])for(const secundario of [-10,0,10]){
  // El ponderado continuo es solo un escenario de análisis, no una regla del motor.
  const ponderado=(7*principal+3*secundario)/10;
  const discreto=ponderado>=5?10:ponderado<=-5?-10:0;
  const p=seduccionProbabilidad(10,8,discreto);
  igual(p,50+discreto);
  igual(seduccionProbabilidad(10,8,ponderado),[-10,0,10].includes(ponderado)?50+ponderado:null);
  const c={...ctx,voluntadRival:8,modificador:discreto};
  let sorteos=0;
  const activo=evaluarSeduccion(null,c,()=>{sorteos++;return 0});
  igual(activo,{evaluada:true,acciones:1});
  igual(sorteos,1);
  const recargado=JSON.parse(JSON.stringify(activo));
  igual(evaluarSeduccion(recargado,{...c,modificador:-discreto},prohibido),recargado);
  const consumido=resolverSeduccion(recargado,'accionPropiaObjetivo');
  igual(consumido,{estado:{evaluada:true,acciones:0},bloqueada:true});
  igual(resolverSeduccion(consumido.estado,'accionPropiaObjetivo'),{estado:consumido.estado,bloqueada:false});
  igual(evaluarSeduccion(JSON.parse(JSON.stringify(consumido.estado)),c,prohibido),consumido.estado);
  igual(resolverSeduccion(recargado,'ataqueValidoEmisor'),{estado:{evaluada:true,acciones:0},bloqueada:false});
  igual(resolverSeduccion(recargado,'ataqueFallidoEmisor'),{estado:recargado,bloqueada:false});
  igual(evaluarSeduccion(null,c,()=>p/100),{evaluada:true,acciones:0});
  for(const cambio of [{elegible:false},{masculino:false},{controlIncompatible:true},{modificador:undefined}]){
   const omitido=evaluarSeduccion(null,{...c,...cambio},prohibido);
   igual(omitido,{evaluada:true,acciones:0});
   igual(evaluarSeduccion(JSON.parse(JSON.stringify(omitido)),c,prohibido),omitido);
  }
 }
 igual(controles,171);
 console.log('172 assertions Seduccion V1.01.63: hipótesis y persistencia passed');
}

// V1.01.73: género opuesto 100%, bilateral, persistencia sin RNG.
import {detGenerosOpuestos,detEstadoSeduccionPermanente,detSeduccionPermanenteActiva} from '../datos/det-habilidades-motor.mjs';
import fs from 'node:fs';
{
 const all=JSON.parse(fs.readFileSync(new URL('../catalogo.json',import.meta.url),'utf8')).flatMap(r=>r.items);
 const nayades=all.filter(i=>i.habilidadesDET?.habilidades?.some(h=>h.nombre==='Seducción'));
 assert.equal(nayades.length,13);
 let pares=0,controles=0;
 const check=(a,b)=>{assert.equal(a,b);controles++};
 const anterior=Math.random;
 try{
  Math.random=()=>{throw Error('Seducción permanente no admite RNG')};
  for(const n of nayades){
   const emisor={...n,habilidadesDET:{...n.habilidadesDET,habilidades:n.habilidadesDET.habilidades.map(h=>({...h,habilitada:h.nombre==='Seducción'}))}};
   for(const objetivo of all){
    for(const lado of ['jugador','rival']){
     const j=lado==='jugador'?objetivo:emisor,r=lado==='jugador'?emisor:objetivo,opuesto=lado==='jugador'?'rival':'jugador';
     const x=detEstadoSeduccionPermanente(j,r,true),esperado=objetivo.genero==='Masculino';
     check(detSeduccionPermanenteActiva({detSeduccion:x},lado),esperado);
     check(x[lado].probabilidad,esperado?100:0);
     check(x[opuesto].activo,false);
     check(detEstadoSeduccionPermanente(j,r,false)[lado].activo,false);
     check(JSON.stringify(detEstadoSeduccionPermanente(j,r,true)),JSON.stringify(x));
     pares++;
    }
   }
  }
  check(detGenerosOpuestos('Masculino','Femenino'),true);
  check(detGenerosOpuestos('Femenino','Masculino'),true);
  check(detGenerosOpuestos('Masculino','Masculino'),false);
  check(detGenerosOpuestos('Femenino','Femenino'),false);
  check(detGenerosOpuestos('Masculino',null),false);
  const masculino={id:'fixture',genero:'Masculino',habilidadesDET:{habilidades:[{nombre:'Seducción',habilitada:true}]}};
  const femenino={id:'objetivo',genero:'Femenino'};
  check(detEstadoSeduccionPermanente(masculino,femenino,true).rival.activo,true);
  check(detEstadoSeduccionPermanente(femenino,masculino,true).jugador.activo,true);
 }finally{Math.random=anterior}
 console.log(`V1.01.73: ${pares} pares; ${controles} controles Seducción permanente superados`);
}
