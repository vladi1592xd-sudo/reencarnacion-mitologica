import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try {
const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>!document.getElementById('roll').disabled);
assert.equal(await page.locator('#reincarnationScreen').isVisible(),true);
console.log('PASS inicio móvil');
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
console.log('PASS ancho móvil inicial');
const key='mythos.activeAdventure.v1';
await page.evaluate(k=>localStorage.setItem(k,'{'),key);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.getElementById('message').textContent.includes('No se pudo recuperar'));
assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'{');
console.log('PASS partida dañada preservada');
await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({id:'HUM-001',location:'Tierra',alive:false})),key);
await page.reload({waitUntil:'domcontentloaded'});
await page.locator('#deathScreen').waitFor({state:'visible'});
console.log('PASS restauración fallecido');
await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({id:'HUM-001',location:'Tierra',alive:true,combatHistory:{victories:4,mercy:2,finish:2,escapes:1,rejected:3}})),key);
await page.reload({waitUntil:'domcontentloaded'});
await page.locator('#adventureScreen').waitFor({state:'visible'});
await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).combatHistory?.victories===4,key);
assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).id,key),'HUM-001');
console.log('PASS restauración viva y contador');
const fixture={id:'HUM-001',location:'Tierra',alive:true,inventory:{Moneda:7},combatHistory:{victories:4,mercy:2,finish:2,escapes:1,rejected:3}};
await page.evaluate(({k,s})=>localStorage.setItem(k,JSON.stringify(s)),{k:key,s:fixture});
for(let cycle=0;cycle<2;cycle++){
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#adventureScreen').waitFor({state:'visible'});
 const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 assert.deepEqual(saved.inventory,fixture.inventory);
 for(const [field,value] of Object.entries(fixture.combatHistory))assert.equal(saved.combatHistory[field],value,field);
 assert.equal(saved.id,fixture.id);
 assert.equal(saved.location,fixture.location);
 assert.equal(saved.alive,true);
 console.log('PASS persistencia inventario y cinco contadores recarga '+(cycle+1));
}
for(const width of [360,393,412]){
 await page.setViewportSize({width,height:852});
 const framing=await page.locator('#adventureArt').evaluate(el=>({fit:getComputedStyle(el).objectFit,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,viewport:innerWidth}));
 assert.equal(framing.fit,'contain');
 assert.ok(framing.width>0&&framing.height>0&&framing.width<=framing.viewport);
 console.log('PASS contenedor gráfico aventura '+width+'px');
}
// Use the actual initialized save schema rather than a synthetic inventory field.
const progress=await page.evaluate(k=>{
 const s=JSON.parse(localStorage.getItem(k));
 s.shia.bag={Perla:1};
 s.vigorActual=s.vigorMax*.75;
 s.world.minutes=780;s.world.nextWeather=960;
 s.nav.pasos=12;s.nav.distanciaTotal=0.3;
 s.training.last={i:0,minute:720};
 s.worship={counts:{Poseidon:2},affinity:{Poseidon:4},lastAffinityDay:{Poseidon:0},last:null};
 localStorage.setItem(k,JSON.stringify(s));return s;
},key);
for(let cycle=0;cycle<2;cycle++){
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#adventureScreen').waitFor({state:'visible'});
 await page.waitForFunction(k=>!!JSON.parse(localStorage.getItem(k)).training,key);
 const s=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 assert.deepEqual(s.shia.bag,progress.shia.bag);
 assert.equal(s.vigorActual,progress.vigorActual);
 assert.deepEqual(s.world,progress.world);
 assert.equal(s.nav.pasos,progress.nav.pasos);
 assert.equal(s.nav.distanciaTotal,progress.nav.distanciaTotal);
 assert.deepEqual(s.training,progress.training);
 assert.deepEqual(s.worship,progress.worship);
 assert.deepEqual(s.combatHistory,progress.combatHistory);
 console.log('PASS persistencia progreso real recarga '+(cycle+1));
}
const home=await page.evaluate(k=>{
 const s=JSON.parse(localStorage.getItem(k));
 s.shia.home={name:'Refugio improvisado',pos:{...s.nav.posicion},territory:s.location,capacity:10,store:{Moneda:2},key:'rm197-test-home'};
 s.shia.sites['rm197-test-home']={free:false};
 localStorage.setItem(k,JSON.stringify(s));return s.shia.home;
},key);
await page.reload({waitUntil:'domcontentloaded'});
await page.locator('#adventureScreen').waitFor({state:'visible'});
assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).shia.home,key),home);
console.log('PASS persistencia hogar y almacen');
await page.evaluate(k=>{
 const s=JSON.parse(localStorage.getItem(k));
 s.shia.bag={};
 s.groundLoot=[{id:'rm197-loot',territory:s.location,pos:{...s.nav.posicion},items:{Moneda:1}}];
 localStorage.setItem(k,JSON.stringify(s));
},key);
await page.reload({waitUntil:'domcontentloaded'});
await page.locator('#adventureScreen').waitFor({state:'visible'});
await page.getByRole('button',{name:'Recoger Moneda',exact:true}).click();
const collected=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
assert.equal(collected.shia.bag.Moneda,1);
assert.equal(collected.groundLoot.some(g=>g.id==='rm197-loot'),false);
await page.reload({waitUntil:'domcontentloaded'});
await page.locator('#adventureScreen').waitFor({state:'visible'});
assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).shia.bag.Moneda,key),1);
console.log('PASS recogida real de botin y persistencia');
await page.evaluate(k=>{
 const s=JSON.parse(localStorage.getItem(k));
 s.perception.encounter={id:'HUM-002',origin:'exploración',conduct:{temperament:'Pacífico',emotion:'Normal',hostility:0,attack:false,phase:'peaceful',initiator:null}};
 localStorage.setItem(k,JSON.stringify(s));
},key);
await page.reload({waitUntil:'domcontentloaded'});
await page.locator('#encounterPanel').waitFor({state:'visible'});
const first=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const npc=first.perception.encounter.residentId;
assert.ok(npc);
assert.equal(first.residents[npc].model,'HUM-002');
await page.reload({waitUntil:'domcontentloaded'});
await page.locator('#encounterPanel').waitFor({state:'visible'});
const second=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
assert.equal(second.perception.encounter.residentId,npc);
assert.equal(second.residents[npc].meetings,first.residents[npc].meetings);
assert.equal(second.residentSequence,first.residentSequence);
console.log('PASS encuentro y residente persistentes sin duplicacion');
assert.deepEqual(errors,[]);
console.log('PASS sin excepciones de página');
} finally {await browser.close();}
