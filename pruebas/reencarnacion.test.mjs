import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {adaptarCatalogo} from "./adaptar-catalogo.mjs";
import {seleccionarPonderado,reencarnarExperimental} from "./reencarnacion.mjs";
const doc=JSON.parse(readFileSync(new URL("../datos/catalogo-maestro-integrado-borrador.json",import.meta.url),"utf8"));
test("límites de selección y exclusión de peso cero",()=>{
 const a=[{w:0},{w:30},{w:70}];
 assert.equal(seleccionarPonderado(a,()=>0),a[1]);
 assert.equal(seleccionarPonderado(a,()=>0.3),a[2]);
 assert.equal(seleccionarPonderado(a,()=>0.999999),a[2]);
 assert.throws(()=>seleccionarPonderado(a,()=>1));
});
test("44 iniciales y cobertura de cada intervalo",()=>{
 const {grupos}=adaptarCatalogo(doc);
 assert.equal(grupos.flatMap(g=>g.items).filter(x=>x.reencarnacionInicial).length,44);
 let r=0;
 for(const g of grupos){let p=0;
 for(const x of g.items.filter(x=>x.reencarnacionInicial)){
 const valores=[(r+g.w/2)/100,(p+x.w/2)/100];
 const out=reencarnarExperimental(grupos,()=>valores.shift());
 assert.equal(out.personaje.id,x.id);
 assert.equal(out.probabilidadGlobal,g.w*x.w/100);
 p+=x.w;
 }r+=g.w;}
});
