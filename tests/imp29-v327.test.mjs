import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {prepararIMP29} from '../integracion/imp29/cargador.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const base=read('../catalogo.json'), paquete=read('../integracion/imp29/personajes_v1.json');
test('29 fichas inactivas y catálogo intacto',()=>{const before=JSON.stringify(base);const a=prepararIMP29(paquete,base);assert.equal(a.length,29);assert.equal(new Set(a.map(x=>x.id)).size,29);assert.ok(a.every(x=>!x.activo&&!x.reencarnacionInicial&&x.estadoIntegracion==='no_activo'&&x.sprites.frontal&&x.sprites.espalda));assert.equal(JSON.stringify(base),before);});
for(const [nombre,mutar] of [
['alta activa',p=>p.personajes[0].activo=true],
['ID duplicado',p=>p.personajes[1].id=p.personajes[0].id],
['atributo inválido',p=>p.personajes[0].estadisticasV23.VG=21],
['PV inválido',p=>p.personajes[0].pv++],
['ruta activa',p=>p.rutas[0].activo=true],
['extremo inexistente',p=>p.rutas[0].destino='INVALIDO'],
['ruta duplicada',p=>p.rutas[1]=p.rutas[0]],
['restricción levantada',p=>p.restricciones.activar=true]
])test(nombre,()=>{const p=structuredClone(paquete);mutar(p);assert.throws(()=>prepararIMP29(p,base));});

import {crearRegistroUnificado} from '../integracion/imp29/registro-unificado.mjs';
test('registro unificado 232: consulta, origen y aislamiento',()=>{
 const before=JSON.stringify(base), fichas=prepararIMP29(paquete,base);
 const r=crearRegistroUnificado(base,fichas);
 assert.equal(r.total,232);assert.equal(r.originales,203);assert.equal(r.pendientes,29);
 for(const p of base.flatMap(g=>g.items)){assert.deepEqual(r.consultar(p.id),p);assert.equal(r.origen(p.id),'original');}
 for(const p of fichas){assert.deepEqual(r.consultar(p.id),p);assert.equal(r.origen(p.id),'IMP29');assert.equal(r.consultar(p.id).activo,false);assert.ok(Object.isFrozen(r.consultar(p.id).sprites));}
 assert.equal(r.consultar('INVALIDO'),null);assert.equal(JSON.stringify(base),before);
 assert.throws(()=>crearRegistroUnificado(base,[...fichas.slice(0,28),fichas[0]]));
 assert.throws(()=>crearRegistroUnificado(base,fichas.map((p,i)=>i===0?{...p,activo:true}:p)));
});

import {crearRegistro} from '../conversiones.mjs';
test('F4.06: 211 rutas originales preservadas y 41 referencias IMP29 aisladas',()=>{
 const rutas=read('../conversiones.json'), personajes=base.flatMap(g=>g.items);
 const registro=crearRegistro(rutas,personajes);
 assert.equal(rutas.length,211);assert.equal(paquete.rutas.length,41);
 const key=r=>r.origen+'>'+r.destino;
 const historicas=new Set(rutas.map(key)), pendientes=new Set(paquete.rutas.map(key));
 assert.equal(historicas.size,211);assert.equal(pendientes.size,41);
 assert.equal(new Set([...historicas,...pendientes]).size,249);
 assert.deepEqual([...pendientes].filter(k=>historicas.has(k)).sort(),['CEN-003>CEN-004','CEN-003>CEN-007','CEN-005>CEN-006']);
 assert.ok(paquete.rutas.every(r=>r.activo===false));
 for(const r of rutas)assert.deepEqual(registro.ruta(r.origen,r.destino),r);
 for(const r of paquete.rutas)if(!historicas.has(key(r)))assert.equal(registro.ruta(r.origen,r.destino),null);
 assert.equal(personajes.filter(p=>p.reencarnacionInicial===true).length,72);
});

import vm from 'node:vm';
test('F4.07: probabilidades y territorios originales V327',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const all=base.flatMap(g=>g.items);
 assert.equal(all.length,203);assert.equal(base.length,14);
 assert.equal(all.filter(p=>p.reencarnacionInicial===true).length,72);
 assert.ok(Math.abs(base.reduce((s,g)=>s+g.w,0)-100)<1e-8);
 for(const g of base){
  const pool=g.items.filter(p=>p.reencarnacionInicial===true);
  assert.ok(Math.abs(pool.reduce((s,p)=>s+p.w,0)-(g.w>0?100:0))<1e-8,g.name);
 }
 const places=JSON.parse(html.match(/const PLACES=(\[[^\n]*?\]);/)[1]);
 const ctx=vm.createContext({PLACES:places,coastPolygons:null});
 for(const name of ['spawnPool','spawnOptions','spawn'])vm.runInContext(html.split('\n').find(l=>l.startsWith('function '+name+'(')),ctx);
 for(const p of all){
  assert.equal(p.attributes.length,15);assert.ok(p.sprites.frontal&&p.sprites.espalda);
  const options=ctx.spawnOptions(p);assert.ok(options.length,p.id);
  for(const o of options)assert.ok(p.habitat.includes(o.habitat),p.id);
  for(const h of new Set(options.map(o=>o.habitat)))assert.ok(options.some(o=>o.habitat===h&&o.p===ctx.spawn(p,h))||ctx.spawnPool(p,h).length>0,p.id);
 }
});
