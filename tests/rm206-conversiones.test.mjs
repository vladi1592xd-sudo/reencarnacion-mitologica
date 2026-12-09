import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {crearRegistro} from '../conversiones.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const rutas=read('conversiones.json'), personajes=read('catalogo.json').flatMap(r=>r.items);
const registro=crearRegistro(rutas,personajes);
test('totales consolidados',()=>{assert.equal(personajes.length,187);assert.equal(rutas.length,203);assert.equal(rutas.filter(r=>r.reversible).length,110);assert.equal(personajes.filter(p=>p.reencarnacionInicial).length,44)});
for(const r of rutas) test(r.origen+' > '+r.destino,()=>{
 assert.deepEqual(registro.ruta(r.origen,r.destino),r);
 assert.ok(registro.consultar(r.origen).some(x=>x.destino===r.destino));
 const p=personajes.find(x=>x.id===r.origen);
 for(const location of p.habitat){
 const estado={id:r.origen,alive:true,location,victorias:7};
 const antes=JSON.stringify(estado);
 const resultado=registro.evaluar(estado,r.destino);
 assert.equal(resultado.permitido,false);
 assert.equal(resultado.motivo,personajes.find(x=>x.id===r.destino).habitat.includes(location)?'DESBLOQUEO_NO_CONFIGURADO':'HABITAT_INCOMPATIBLE');
 assert.equal(JSON.stringify(estado),antes);
 }
});
test('fallecido',()=>assert.equal(registro.evaluar({id:rutas[0].origen,alive:false},rutas[0].destino).motivo,'PERSONAJE_NO_ACTIVO'));
test('ruta inexistente',()=>assert.equal(registro.evaluar({id:rutas[0].origen,alive:true},'INVALIDO').motivo,'RUTA_NO_REGISTRADA'));
test('duplicados',()=>assert.throws(()=>crearRegistro([...rutas,rutas[0]],personajes)));
