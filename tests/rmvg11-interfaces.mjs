import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {calibration as pilot} from '../auditoria/rmvg-11-prototipo.mjs';
const ids=['HUM-094','AMA-004','HUM-001','HUM-002','HUM-003','HUM-004',"HUM-005","HUM-006","HUM-007","HUM-008","HUM-009","HUM-010","HUM-012"];
const calibration=[...pilot,...JSON.parse(readFileSync('auditoria/rmvg-11-manifiesto.json')).personajes.filter(p=>ids.includes(p.id)&&!['HUM-094','AMA-004'].includes(p.id)).flatMap(p=>p.vistas.map(v=>({id:p.id,vista:v.vista,driveId:v.driveId,sha:v.sha256})))];
mkdirSync('evidencia',{recursive:true});
const browser=await chromium.launch();
const results=[];
try{
const pngs=new Map();
for(const p of calibration){
 const response=await fetch('https://drive.google.com/uc?export=download&id='+p.driveId);
 const bytes=Buffer.from(await response.arrayBuffer());
 assert.equal(createHash('sha256').update(bytes).digest('hex'),p.sha,p.id+' '+p.vista+' original');
 pngs.set(p.driveId,bytes);console.log('PASS SHA256 '+p.id+' '+p.vista);
}
for(const width of [393,1280]){
 const page=await browser.newPage({viewport:{width,height:852}});
 await page.route('**/*',async route=>{const url=route.request().url();const p=calibration.find(p=>url.includes(p.driveId));if(p)return route.fulfill({contentType:'image/png',body:pngs.get(p.driveId)});return route.continue()});
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!document.getElementById('roll').disabled);
 async function capture(selector,name){
 const img=page.locator(selector).first();await img.scrollIntoViewIfNeeded();
 await img.evaluate(el=>el.loading='eager');
 await img.evaluate(el=>el.decode());
 await img.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await page.waitForFunction(el=>el.complete&&el.naturalWidth>0&&el.style.transform.startsWith('matrix'),await img.elementHandle(),{timeout:20000});
 const data=await img.evaluate(el=>{const m=new DOMMatrix(getComputedStyle(el).transform);return {w:el.naturalWidth,h:el.naturalHeight,scaleX:m.a*el.clientWidth/el.naturalWidth,scaleY:m.d*el.clientHeight/el.naturalHeight}});
 assert(Math.abs(data.scaleX-data.scaleY)<1e-5);
 await img.scrollIntoViewIfNeeded();
 await page.screenshot({path:'evidencia/'+width+'-'+name+'.png'});
 if(name.startsWith('bitacora'))await img.locator('..').screenshot({path:'evidencia/'+width+'-'+name+'-detalle.png'});
 results.push({width,name,...data});
 }
 await page.locator('#characterLog').evaluate(el=>{el.open=true;renderCharacterLog();el.querySelectorAll('details').forEach(d=>d.open=true)});
 await page.waitForFunction(()=>document.querySelectorAll('#characterLog .logCard').length===203);
 for(const id of ids){
 const name=await page.evaluate(id=>races.flatMap(r=>r.items).find(i=>i.id===id).name,id);
 await capture('#characterLog img[alt='+JSON.stringify(name)+']','bitacora-'+id);
 }
 await page.locator('#characterLog').evaluate(el=>el.open=false);
 for(const id of ids){
 await page.evaluate(id=>{const race=races.find(r=>r.items.some(i=>i.id===id));renderReincarnation(race,race.items.find(i=>i.id===id),true)},id);
 for(const view of [0,1,2]){await page.evaluate(v=>show(v),view);await capture('#art','reencarnacion-'+id+'-'+view)}
 }
 for(const id of ids){
 await page.evaluate(id=>{localStorage.setItem('mythos.activeAdventure.v1',JSON.stringify({id,location:races.flatMap(r=>r.items).find(i=>i.id===id).habitat[0],alive:true}))},id);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#adventureScreen').waitFor({state:'visible'});
 await capture('#adventureArt','exploracion-'+id);
 await page.evaluate(id=>{const root=document.getElementById('encounterPanel');root.hidden=false;root.replaceChildren();renderCombatField(root,races.flatMap(r=>r.items).find(i=>i.id===id))},id);
 await capture('.combatEnemy img','combate-enemigo-'+id);
 await capture('.combatPlayer img','combate-jugador-'+id);
 }
 await page.close();
}
}finally{writeFileSync('evidencia/interfaces.json',JSON.stringify(results,null,2));await browser.close()}
