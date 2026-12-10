const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const catalog=JSON.parse(fs.readFileSync('catalogo.json','utf8'));

const excluded=["HUM-004","HUM-005","HUM-006","HUM-007","HUM-008","HUM-009","HUM-010","HUM-011","HUM-012","HUM-013","HUM-014","HUM-015","HUM-016","HUM-017","HUM-018","HUM-019","HUM-020","HUM-021","HUM-022","HUM-023","HUM-028","HUM-029","HUM-030","HUM-031","HUM-033","HUM-034","HUM-038","HUM-039","HUM-040","HUM-041","HUM-042","HUM-044","HUM-045","HUM-046","HUM-047","HUM-049","HUM-055","HUM-056","HUM-057","HUM-058","HUM-060","HUM-065","HUM-067","HUM-069","HUM-070","HUM-071","HUM-072","HUM-073","HUM-078","HUM-091","HUM-092","AMA-001","AMA-002","AMA-003","AMA-005","AMA-006","AMA-007","AMA-008","AMA-010","AMA-012","AMA-013","CEN-001","CEN-002","CEN-004","CEN-006","CEN-007","CEN-008","CEN-011","SAT-001","SAT-002","SAT-003","SAT-005","SAT-006","NIN-050","NIN-051","NIN-052","NIN-053","NIN-054","GIG-003"];
async function recovery(browser,report){
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>!document.querySelector('#roll').disabled);
for(const id of excluded){
try{
const item=catalog.flatMap(r=>r.items).find(i=>i.id===id);
assert.equal(item.reencarnacionInicial,false);
const location=await page.evaluate(id=>{const i=races.flatMap(r=>r.items).find(i=>i.id===id);return spawnOptions(i)[0]?.habitat},id);
assert.ok(location,'No spawn habitat '+id);
await page.evaluate(({id,location})=>localStorage.setItem('mythos.activeAdventure.v1',JSON.stringify({id,location,alive:true,combatHistory:{victories:7,mercy:2,finish:3,escapes:4,rejected:1}})),{id,location});
await page.reload({waitUntil:'domcontentloaded'});
await page.locator('#adventureScreen').waitFor({state:'visible',timeout:15000});
const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('mythos.activeAdventure.v1')));
assert.equal(before.id,id);assert.equal(before.alive,true);assert.equal(before.combatHistory.victories,7);
await page.reload({waitUntil:'domcontentloaded'});
await page.locator('#adventureScreen').waitFor({state:'visible',timeout:15000});
const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('mythos.activeAdventure.v1')));
for(const k of ['id','location','alive','combatHistory','nav','vigorActual','training','shia','world'])assert.deepEqual(after[k],before[k],id+' '+k);
if(id===excluded[0]||id===excluded.at(-1))await page.screenshot({path:'rm-browser-evidence/recovery-'+id+'.png'});
await page.evaluate(()=>{const k='mythos.activeAdventure.v1',s=JSON.parse(localStorage.getItem(k));s.alive=false;localStorage.setItem(k,JSON.stringify(s))});
await page.reload({waitUntil:'domcontentloaded'});await page.locator('#deathScreen').waitFor({state:'visible',timeout:15000});
assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mythos.activeAdventure.v1')).id),id);
report.push({name:'recovery-'+id,passed:true});
}catch(e){report.push({name:'recovery-'+id,passed:false,error:String(e)});}
}
report.push({name:'recovery-page-errors',passed:errors.length===0,errors});
}finally{await page.close();}
}


async function combat(browser,report){
for(const mode of ['mercy','finish','escape','death']){
const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>!document.querySelector('#roll').disabled);
await page.evaluate(()=>{localStorage.setItem('mythos.activeAdventure.v1',JSON.stringify({id:'HUM-004',location:'Tierra',alive:true,combatHistory:{victories:7,mercy:2,finish:3,escapes:4,rejected:1}}))});
await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});
await page.evaluate(mode=>{const s=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001');s.perception.encounter={id:i.id,origin:'forzado',conduct:{phase:'combatPending',initiator:mode==='death'?'npc':'player',temperament:'Normal',emotion:'Normal'},battle:{round:1,enemyVigor:mode==='mercy'||mode==='finish'?.01:i.attributes[2],enemyMax:i.attributes[2],injuries:[],log:''}};if(mode==='death')s.vigorActual=.01;localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));Math.random=()=>0;renderPerception(s)},mode);
await page.getByRole('button',{name:mode==='escape'?'Huir':mode==='death'?'Defender':'Iniciar intercambio',exact:true}).click();
if(mode==='mercy'||mode==='finish')await page.getByRole('button',{name:mode==='mercy'?'Dejar ir':'Rematar',exact:true}).click();
if(mode!=='death')await page.getByRole('button',{name:'Continuar',exact:true}).click();
const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('mythos.activeAdventure.v1')));
assert.equal(state.alive,mode!=='death');assert.equal(state.combatHistory.victories,mode==='mercy'||mode==='finish'?8:7);assert.equal(state.combatHistory.mercy,mode==='mercy'?3:2);assert.equal(state.combatHistory.finish,mode==='finish'?4:3);assert.equal(state.combatHistory.escapes,mode==='escape'?5:4);
await page.reload({waitUntil:'domcontentloaded'});await page.locator(mode==='death'?'#deathScreen':'#adventureScreen').waitFor({state:'visible'});const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('mythos.activeAdventure.v1')));assert.deepEqual(after.combatHistory,state.combatHistory);assert.equal(after.alive,state.alive);assert.deepEqual(errors,[]);await page.screenshot({path:'rm-browser-evidence/combat-'+mode+'.png'});report.push({name:'combat-'+mode,passed:true});
}catch(e){report.push({name:'combat-'+mode,passed:false,error:String(e),errors});await page.screenshot({path:'rm-browser-evidence/combat-'+mode+'-failure.png'}).catch(()=>{});}finally{await page.close();}
}}

(async()=>{const browser=await chromium.launch({headless:true});const report=[];try{
for(const [name,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
const page=await browser.newPage({viewport,isMobile:name==='mobile',hasTouch:name==='mobile'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});await page.locator('#roll').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#roll').disabled);await page.locator('#roll').click();await page.waitForFunction(()=>!document.querySelector('#startAdventure').disabled&&!document.querySelector('#startAdventure').hidden);const selected=await page.evaluate(()=>({id:selected.id,eligible:selected.reencarnacionInicial}));assert.equal(selected.eligible,true);assert.ok(catalog.flatMap(r=>r.items).some(i=>i.id===selected.id&&i.reencarnacionInicial));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:'rm-browser-evidence/'+name+'-roll.png',fullPage:true});assert.deepEqual(errors,[]);report.push({name,selected,passed:true});}catch(e){report.push({name,passed:false,error:String(e),errors});await page.screenshot({path:'rm-browser-evidence/'+name+'-failure.png',fullPage:true}).catch(()=>{});}finally{await page.close();}
}await recovery(browser,report);await combat(browser,report);}finally{await browser.close();fs.writeFileSync('rm-browser-evidence/report.json',JSON.stringify(report,null,2));}if(report.length!==86||report.some(x=>!x.passed))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});
