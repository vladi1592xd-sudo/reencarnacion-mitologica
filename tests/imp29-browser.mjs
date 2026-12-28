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
}finally{await browser.close();}
