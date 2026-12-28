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
