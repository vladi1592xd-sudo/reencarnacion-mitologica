import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const p=JSON.parse(readFileSync(new URL('../integracion/imp29/personajes_v1.json',import.meta.url)));
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();
 await page.goto('http://127.0.0.1:8765/integracion/imp29/');
 await page.waitForFunction(()=>document.querySelector('#estado').textContent!=='Cargando…');
 assert.equal(await page.locator('#estado').textContent(),'29 fichas inactivas');
 assert.equal(await page.locator('article').count(),29);
 const expected=new Set(p.personajes.flatMap(x=>[x.sprites.frontal,x.sprites.posterior]));
 const urls=await page.locator('img').evaluateAll(a=>a.map(x=>x.src));
 assert.equal(urls.length,58);
 for(const s of urls){const u=new URL(s);assert.equal(u.origin,'https://drive.google.com');assert.ok(expected.delete(u.searchParams.get('id')));}
 assert.equal(expected.size,0);
 await page.locator('img').evaluateAll(a=>a.forEach(x=>x.loading='eager'));
 await page.waitForFunction(()=>Array.from(document.images).every(x=>x.complete),{},{timeout:120000});
 const loaded=await page.locator('img').evaluateAll(a=>a.filter(x=>x.naturalWidth>0).length);
 console.log('Sprites remotos visibles: '+loaded+'/58');
 assert.equal(loaded,58);
 await page.selectOption('#f','CEN');assert.equal(await page.locator('article').count(),19);
 await page.selectOption('#f','NIN');assert.equal(await page.locator('article').count(),10);
 console.log('Vista previa y filtros correctos');
 await page.goto('http://127.0.0.1:8765/');
 await page.waitForFunction(()=>document.documentElement.dataset.imp29);
 assert.equal(await page.locator('html').getAttribute('data-imp29'),'inactivo');
 const result=await page.evaluate(()=>{const r=window.IMP29Registro;return {count:Object.keys(r).length,frozen:Object.isFrozen(r)&&Object.values(r).every(p=>Object.isFrozen(p)&&Object.isFrozen(p.sprites)),inactive:Object.values(r).every(p=>p.activo===false&&p.reencarnacionInicial===false),ids:Object.keys(r)}});
 assert.equal(result.count,29);assert.ok(result.frozen);assert.ok(result.inactive);
 assert.deepEqual(result.ids.sort(),p.personajes.map(x=>x.id).sort());
 console.log('Motor WEB: 29/29 registros inactivos e inmutables');
 assert.equal(await page.locator('html').getAttribute('data-v327-registro'),'232');
 const base=JSON.parse(readFileSync(new URL('../catalogo.json',import.meta.url)));
 const originales=base.flatMap(g=>g.items).map(x=>x.id);
 const nuevos=p.personajes.map(x=>x.id);
 const unified=await page.evaluate(({originales,nuevos})=>{const r=window.V327Registro;return {total:r.total,originales:r.originales,pendientes:r.pendientes,base:originales.every(id=>r.consultar(id)?.id===id&&r.origen(id)==='original'),nuevos:nuevos.every(id=>r.consultar(id)?.activo===false&&r.consultar(id)?.reencarnacionInicial===false&&r.origen(id)==='IMP29'&&Object.isFrozen(r.consultar(id))),frozen:Object.isFrozen(r),unknown:r.consultar('INVALIDO')};},{originales,nuevos});
 assert.deepEqual(unified,{total:232,originales:203,pendientes:29,base:true,nuevos:true,frozen:true,unknown:null});
 console.log('Motor WEB: registro unificado 232/232 verificado');

}finally{await browser.close();}
