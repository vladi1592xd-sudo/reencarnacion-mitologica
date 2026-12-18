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


async function expanded(browser,report){
const page=await browser.newPage({viewport:{width:390,height:844}});
const base='http://127.0.0.1:8765/';
async function reset(){
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.setItem('mythos.activeAdventure.v1',JSON.stringify({id:'HUM-004',location:'Tierra',alive:true})));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#adventureScreen').waitFor({state:'visible'});
}
async function check(name,fn){try{await reset();await fn();report.push({name,passed:true});}catch(e){report.push({name,passed:false,error:String(e)});await page.screenshot({path:'rm-browser-evidence/'+name+'-failure.png'}).catch(()=>{});}}
async function probe(name,fn,arg){await check(name,async()=>assert.equal(await page.evaluate(fn,arg),true));}
try{
for(const dir of ['N','S','E','W']){
 await probe('explore-coordinate-'+dir,d=>{const p={latitud:37,longitud:23},q=movePosition(p,d,1);return d==='N'?q.latitud>p.latitud:d==='S'?q.latitud<p.latitud:d==='E'?q.longitud>p.longitud:q.longitud<p.longitud},dir);
 await probe('explore-action-'+dir,d=>{const s=shiaState();s.location='Cielo';s.perception.encounter=null;localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));navigate(d);const a=shiaState();return a.nav.pasos===s.nav.pasos+1&&a.nav.distanciaTotal>s.nav.distanciaTotal&&a.nav.route.length===s.nav.route.length+1},dir);
}
for(const h of ['Tierra','Agua','Cielo','Inframundo'])await probe('habitat-'+h,h=>races.flatMap(r=>r.items).every(i=>i.habitat.includes(h)||spawnPool(i,h).length===0),h);
await probe('habitat-spawn-compatible',()=>races.flatMap(r=>r.items).every(i=>spawnOptions(i).every(o=>i.habitat.includes(o.habitat))));
await probe('habitat-invalid-direction',()=>!directionAllowed(shiaState(),'INVALID',1));
await probe('world-clock',()=>{const s=shiaState(),m=s.world.minutes;advanceWorld(s,30);return s.world.minutes===m+30});
await probe('world-period',()=>worldPeriod(480)==='Mañana'&&worldPeriod(1200)==='Noche');
await probe('world-weather-refresh',()=>{const s=shiaState();s.world.nextWeather=s.world.minutes;advanceWorld(s,1);return WORLD_WEATHER[s.world.zone].some(([n])=>n===s.world.weather)&&s.world.nextWeather>s.world.minutes});
await probe('world-injury-expiry',()=>{const s=shiaState();s.injuries=[{until:s.world.minutes+1}];advanceWorld(s,2);return s.injuries.length===0});
await probe('vigor-initial',()=>{const s=shiaState();return s.vigorActual===s.vigorMax&&s.vigorMax===selected.attributes[2]});
await probe('det-sync-203-statistics',()=>{const keys=['FF','RF','VG','VE','AG','PE','IT','VO','TC','PM','RM'];const idx=[0,1,2,3,4,5,6,7,9,10,11];return races.flatMap(r=>r.items).length===203&&races.flatMap(r=>r.items).every(i=>keys.every((k,j)=>i.attributes[idx[j]]===i.estadisticasV23[k]))});
await probe('det-sync-203-conduct',()=>{const s=shiaState();return races.flatMap(r=>r.items).every(i=>{const e={id:i.id};assignConduct(s,e);return e.conduct.temperament===i.temperamento.principal&&e.conduct.secondaryTemperament===i.temperamento.secundario&&Number.isFinite(e.conduct.hostility)&&e.conduct.hostility>=0&&e.conduct.hostility<=100})});
await probe('det-energy-persist-zero',()=>{const s=shiaState(),v=s.vigorActual;const e=detEnergy(s);e.actual=0;localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));const a=shiaState();return detEnergy(a).actual===0&&a.alive&&a.vigorActual===v});
await probe('det-energy-migration',()=>{const max=2*selected.estadisticasV23.VG;const original=shiaState();try{const s={...original,detEnergia:{max:max+10,actual:0}};if(detEnergy(s).actual!==0)return false;s.detEnergia={max:max+10,actual:max+5};if(detEnergy(s).actual!==max)return false;s.detEnergia={max,actual:'invalid'};return detEnergy(s).actual===0&&s.vigorActual===original.vigorActual}finally{localStorage.setItem(ADVENTURE_KEY,JSON.stringify(original))}});
await probe('det-energy-bilateral-init',()=>{const s=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001'),e={id:i.id,stock:{},battle:{round:1,enemyVigor:5,enemyMax:5}};s.perception.encounter=e;const b=battleInit(s,e,i);return b.detEnergia.max===2*i.estadisticasV23.VG&&b.detEnergia.actual===b.detEnergia.max&&s.detEnergia.max===2*selected.estadisticasV23.VG});
await probe('det-energy-wait-bilateral',()=>{const s=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001');s.perception.encounter={id:i.id,stock:{},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Normal'},battle:{round:1,enemyVigor:5,enemyMax:5,injuries:[],detEnergia:{max:2*i.estadisticasV23.VG,actual:0}}};s.detEnergia={max:2*selected.estadisticasV23.VG,actual:0};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));const old=Math.random;try{Math.random=()=>.99;battleTurn('wait')}finally{Math.random=old}const a=shiaState();return a.alive&&a.vigorActual===s.vigorActual&&a.detEnergia.actual===1&&a.perception.encounter.battle.detEnergia.actual===1});
await probe('det-fluvial-context-fail-closed',()=>{const s=shiaState(),e={};const c=detContextoTerritorial(s,e);const d={habilidadesDET:{habilidades:[{nombre:'Protección fluvial',habilitada:true}]}},a={clasificacionDano:'Físico'};return c.fuente===null&&!detBloqueoFluvial(d,a,c,3,()=>{throw Error('RNG incompatible')})&&detContextoTerritorial(s,e)===c});
await probe('det-fluvial-impact-gates',()=>{const d={habilidadesDET:{habilidades:[{nombre:'Protección fluvial',habilitada:true}]}},c={fuente:'Rio',alcanzable:true,barrera:false,compatible:true},a={clasificacionDano:'Físico'};return detBloqueoFluvial(d,a,c,3,()=>.19)&&!detBloqueoFluvial(d,a,c,3,()=>.2)&&detBloqueoFluvial(d,{clasificacionDano:'Mágico',tiposDano:['Fuego']},c,3,()=>0)&&!detBloqueoFluvial(d,{...a,tiposDano:['Electricidad']},c,3,()=>{throw Error('RNG incompatible')})&&!detBloqueoFluvial(d,a,c,0,()=>{throw Error('RNG sin impacto')})});
await probe('det-cosecha-gates',()=>{const previo=selected;const agricultor=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001');const skill=agricultor.habilidadesDET.habilidades.find(x=>x.nombre==='Cosecha'),flag=skill.habilitada;try{selected=agricultor;const s={alive:true,id:'HUM-001',location:'Tierra'},b={result:'victory'};skill.habilitada=false;if(detCosechaCierre(s,b))return false;skill.habilitada=true;return !detCosechaCierre({...s,alive:false},{result:'victory'})&&!detCosechaCierre({...s,location:'Agua'},{result:'victory'})&&!detCosechaCierre(s,{result:'escape'})&&detCosechaCierre(s,b)&&s.detInventario.recursos['Saco de Cereal']===1&&!detCosechaCierre(s,b)&&s.detInventario.recursos['Saco de Cereal']===1}finally{skill.habilitada=flag;selected=previo}});
await probe('det-recoleccion-gates',()=>{const previo=selected;const recolectora=races.flatMap(r=>r.items).find(i=>i.id==='HUM-075');const skill=recolectora.habilidadesDET.habilidades.find(x=>x.nombre==='Recolección'),flag=skill.habilitada;try{selected=recolectora;const s={alive:true,id:'HUM-075',location:'Tierra',nav:{ubicado:'fixture-camino'}},b={result:'victory'};skill.habilitada=false;if(detRecoleccionCierre(s,b,()=>{throw Error('RNG deshabilitado')}))return false;skill.habilitada=true;return detRecoleccionCierre(s,b,()=>0)==='Hierba'&&s.detInventario.recursos.Hierba===1&&detRecoleccionCierre(s,b,()=>{throw Error('RNG duplicado')})===null&&detRecoleccionCierre({...s,location:'Agua'},{result:'victory'})===null}finally{skill.habilitada=flag;selected=previo}});
await probe('det-skills-203-render',()=>races.every(r=>r.items.every(i=>{renderDetails(r,i);const root=document.querySelector('#detSkills');const d=i.habilidadesDET;return root&&root.querySelectorAll('li').length===(d?.habilidades.length||0)&&(d?d.habilidades.every(s=>!s.habilitada&&root.textContent.includes(s.nombre)):root.textContent.includes('pendiente'))})));
await probe('det-sync-203-details',()=>races.every(r=>r.items.every(i=>{renderDetails(r,i);return document.querySelector('#stats').children.length===11&&document.querySelector('#odds').textContent.includes(i.rareza)&&document.querySelector('#odds').textContent.includes(i.temperamento.principal)})));
await probe('vigor-full-no-rest',()=>!canRest(shiaState()));
await probe('vigor-movement-cost',()=>{const s=shiaState();s.location='Cielo';s.perception.encounter=null;localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));navigate('N');return shiaState().vigorActual<s.vigorActual});
await probe('vigor-storm-cost',()=>{const s=shiaState();s.world.weather='Despejado';const a=movementProfile(s);s.world.weather='Tormenta';const b=movementProfile(s);return b.cost>a.cost&&b.km<=a.km});
await probe('vigor-rest',()=>{const s=shiaState();s.vigorActual=s.vigorMax/2;s.perception.encounter=null;const p=spawnOptions(selected).find(o=>{s.nav.ubicado=o.p.nombre;return restRate(s)>0});if(!p)return false;s.nav.ubicado=p.p.nombre;localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));restVigor();return shiaState().vigorActual>s.vigorActual&&shiaState().vigorActual<=s.vigorMax});
await probe('vigor-zero-death',()=>{const s=shiaState();s.vigorActual=0;localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));initVigor(selected);return shiaState().alive===false});
for(const [h,t] of [['Tierra','Terrestre'],['Agua','Acuático'],['Cielo','Cielo'],['Inframundo','Inframundo']])await probe('combat-reach-'+h,([h,t])=>{const s=shiaState();s.location=h;return races.flatMap(r=>r.items).every(i=>battleReach(i,s)===i.alcance?.includes(t))},[h,t]);
await probe('inventory-slots',()=>slots({Moneda:11,Trigo:1})===3);
await probe('inventory-capacity',()=>!canBag({Moneda:30},'Trigo'));
await probe('loot-generation',()=>{const s=shiaState(),e={stock:{Moneda:2},battle:{result:'victory',victoryType:'remate'}};Math.random=()=>0;generateBattleLoot(s,e,selected);return s.groundLoot.some(g=>g.id===e.battle.lootId&&g.items.Moneda===1)&&e.stock.Moneda===1});
await probe('loot-idempotence',()=>{const s=shiaState(),e={stock:{Moneda:2},battle:{result:'victory',victoryType:'remate'}};Math.random=()=>0;generateBattleLoot(s,e,selected);const n=s.groundLoot.length;generateBattleLoot(s,e,selected);return s.groundLoot.length===n});
for(const k of ['nav','world','shia'])await check('persist-'+k,async()=>{const before=await page.evaluate(k=>shiaState()[k],k);assert.ok(before);await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});assert.deepEqual(await page.evaluate(k=>shiaState()[k],k),before)});
await check('persist-death',async()=>{assert.equal(await page.evaluate(()=>registerCharacterDeath()),true);await page.reload();await page.locator('#deathScreen').waitFor({state:'visible'});assert.equal(await page.evaluate(()=>shiaState().alive),false)});
async function imageReady(selector,name){const img=page.locator(selector);await img.waitFor({state:'visible',timeout:30000});await page.waitForFunction(sel=>{const i=document.querySelector(sel);return i?.complete&&i.naturalWidth>0&&i.naturalHeight>0},selector,{timeout:45000});const info=await img.evaluate(i=>({src:i.currentSrc,width:i.naturalWidth,height:i.naturalHeight}));fs.writeFileSync('rm-browser-evidence/'+name+'.json',JSON.stringify(info));await page.screenshot({path:'rm-browser-evidence/'+name+'.png',fullPage:true});}
await check('sprite-adventure',()=>imageReady('#adventureArt','sprite-adventure'));
await check('sprite-death',async()=>{await page.evaluate(()=>registerCharacterDeath());await imageReady('#deathArt','sprite-death')});
for(const [cls,name] of [['.combatEnemy img','sprite-combat-front'],['.combatPlayer img','sprite-combat-back']])await check(name,async()=>{await page.evaluate(()=>{const s=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001');s.perception.encounter={id:i.id,origin:'forzado',conduct:{phase:'combatPending',initiator:'player',temperament:'Normal',emotion:'Normal'},battle:{round:1,enemyVigor:i.attributes[2],enemyMax:i.attributes[2],injuries:[],log:''}};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));renderPerception(s)});await imageReady(cls,name)});
}finally{await page.close()}
}


async function naturalAdventures(browser,report){
for(let run=0;run<12;run++){
 const name='natural-'+String(run+1).padStart(2,'0'),page=await browser.newPage({viewport:run%2?{width:390,height:844}:{width:1440,height:900}}),errors=[],trace=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!document.querySelector('#roll').disabled);
 await page.locator('#roll').click();await page.locator('#startAdventure').click();
 await page.locator('#adventureScreen').waitFor({state:'visible'});
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mythos.activeAdventure.v1')));
 await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('mythos.activeAdventure.v1'));return !['Tierra','Agua'].includes(s.location)||!!coastPolygons||coastFailed},null,{timeout:30000});
 const coast=await page.evaluate(()=>({ready:!!coastPolygons,failed:coastFailed,location:JSON.parse(localStorage.getItem('mythos.activeAdventure.v1')).location}));
 assert.ok(!['Tierra','Agua'].includes(coast.location)||coast.ready,'Mapa costero no disponible: '+JSON.stringify(coast));
 const initial=await read(),item=catalog.flatMap(r=>r.items).find(i=>i.id===initial.id);
 assert.equal(item.reencarnacionInicial,true);
 let moves=0,rests=0,transitions=0,encounters=0,stop='budget';
 for(let step=0;step<80;step++){
 const before=await read();if(!before.alive){stop='death';break;}
 if(before.perception?.encounter){encounters++;stop='encounter';break;}
 const rest=page.locator('[data-action="Descansar"]');
 if(before.vigorActual<before.vigorMax*.55&&await rest.isVisible()&&await rest.isEnabled()){await rest.click();rests++;}
 else{
 const explore=page.locator('[data-action="Explorar"]');if(await explore.isVisible())await explore.click();
 const dirs=page.locator('#compactDirections [data-dir]:enabled');
 const n=await dirs.count();if(!n){stop='no-enabled-direction';break;}
 await dirs.nth((run+Math.floor(step/12))%n).click();moves++;
 }
 const after=await read();assert.ok(item.habitat.includes(after.location));assert.ok(after.vigorActual>=0&&after.vigorActual<=after.vigorMax);assert.ok(after.world.minutes>=before.world.minutes);assert.ok(after.nav.distanciaTotal>=before.nav.distanciaTotal);
 if(after.location!==before.location)transitions++;
 trace.push({step,location:after.location,position:after.nav.posicion,km:after.nav.distanciaTotal,vigor:after.vigorActual,minute:after.world.minutes,alive:after.alive});
 if(step%20===19&&after.alive&&!after.perception?.encounter){await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});const restored=await read();for(const k of ['id','location','alive','nav','vigorActual','world'])assert.deepEqual(restored[k],after[k]);}
 }
 const diagnostic=await read();assert.ok(moves>0,'No movement achieved: '+JSON.stringify({id:initial.id,location:diagnostic.location,stop,alive:diagnostic.alive,encounter:diagnostic.perception?.encounter?.id??null,initialEncounter:initial.perception?.encounter?.id??null,position:diagnostic.nav?.posicion}));assert.deepEqual(errors,[]);
 const final=await read();await page.screenshot({path:'rm-browser-evidence/'+name+'.png',fullPage:true});
 report.push({name,passed:true,id:initial.id,moves,rests,transitions,encounters,stop,initial,final,trace});
 }catch(e){report.push({name,passed:false,error:String(e),errors,trace});await page.screenshot({path:'rm-browser-evidence/'+name+'-failure.png'}).catch(()=>{});}finally{await page.close();}
}
}


async function versionedSprites(browser,report){
const rows=[{"id":"HUM-050","key":"Humano_Canibal","view":"frontal","index":0,"candidate":"1BdUREYRGAVKwUF2Qyr7sYFPItKrX0GKz"},{"id":"HUM-050","key":"Humano_Canibal","view":"espalda","index":1,"candidate":"13CsquDc8T5EQVAgMDRLGN0ArFgqJqZyv"},{"id":"HUM-051","key":"Humano_Minotauro","view":"frontal","index":0,"candidate":"1052DOd0F5r4X68KGQLGxA9WvvaLq1CPq"},{"id":"HUM-051","key":"Humano_Minotauro","view":"espalda","index":1,"candidate":"1LQZAoCxGWMro7jAvoxF-eOYIMhbyzksK"},{"id":"HUM-052","key":"Humano_Minotauro_Hacha","view":"frontal","index":0,"candidate":"1E1xXK70R3o1a2uYiONc0P9Svta32XeUz"},{"id":"HUM-052","key":"Humano_Minotauro_Hacha","view":"espalda","index":1,"candidate":"1uqg_oE1NEPDAnZE6Z_D5UCl86w6trX5K"},{"id":"HUM-053","key":"Humano_Campeon_Bronce","view":"frontal","index":0,"candidate":"17O0DpdVqiKgdnZquuMwxU3qOroFCcWDv"},{"id":"HUM-053","key":"Humano_Campeon_Bronce","view":"espalda","index":1,"candidate":"1f1s1GF35FzSD4USnX_l9Fxe8n72cREe9"},{"id":"HUM-054","key":"Humano_Auriga","view":"frontal","index":0,"candidate":"12sH5O3gRRPPG9d8jLWFuzVQeGMVGa0Ys"},{"id":"HUM-054","key":"Humano_Auriga","view":"espalda","index":1,"candidate":"1-pF-pkdlFSZVkkVGLebfW08XIPgtgrYL"},{"id":"HUM-055","key":"Humano_Domador","view":"espalda","index":1,"candidate":"1iIZhdO9ng6tStA1Mi9GpUY3g0COjJjYP"},{"id":"HUM-056","key":"Humano_Sacerdote_Eleusino","view":"frontal","index":0,"candidate":"1eOB6fpt9yr3DSIThfUU0j5jKapyxGK2H"},{"id":"HUM-056","key":"Humano_Sacerdote_Eleusino","view":"espalda","index":1,"candidate":"1UPiQZ3u5uY5-yqPP4IaYu8Bzu-MPXNlm"},{"id":"HUM-057","key":"Humano_Rey_Eleusino","view":"frontal","index":0,"candidate":"1w6kaUU32Og1XTsMMjompjTW_A6inLZvl"},{"id":"HUM-057","key":"Humano_Rey_Eleusino","view":"espalda","index":1,"candidate":"1mWa1PuUBuno3NaXfqDnfSyF4-UE2OUDc"},{"id":"HUM-058","key":"Humano_Daduco","view":"frontal","index":0,"candidate":"16P6dPrbViMl4KcaA6GQ_oE7gdnvyQwMh"},{"id":"HUM-058","key":"Humano_Daduco","view":"espalda","index":1,"candidate":"1jeIPPcbUCBokiSb55kf4G4v8f1UkAZoK"},{"id":"HUM-059","key":"Humana_Oraculo_Hecate","view":"frontal","index":0,"candidate":"17qaPW2tmj6IC3Z-0Ja0JZIhUZLRXbMVh"},{"id":"HUM-059","key":"Humana_Oraculo_Hecate","view":"espalda","index":1,"candidate":"14ZH_W5nNvrZxPxT4cKOu-gYMPCUerJEN"},{"id":"HUM-060","key":"Humana_Nigromante","view":"frontal","index":0,"candidate":"1T5una4nONvXw4bkcQtXGQ5O-eRzxEqYy"},{"id":"HUM-060","key":"Humana_Nigromante","view":"espalda","index":1,"candidate":"1PFpNFuGonAP9Ze9_6UnGUeg-6f07Odz2"},{"id":"HUM-061","key":"Humana_Hechicera","view":"frontal","index":0,"candidate":"1scf-GXqMEjCL_SB57KqFsofn6sMQotCR"},{"id":"HUM-061","key":"Humana_Hechicera","view":"espalda","index":1,"candidate":"1_cHAPlHMaJPmnjs5X3EAY0nWCQSl_D3V"},{"id":"HUM-062","key":"Humana_Hechicera_Perro","view":"frontal","index":0,"candidate":"1erKLQ-Yuan93vVP-3t7pGRj4zJ6xRA1v"},{"id":"HUM-062","key":"Humana_Hechicera_Perro","view":"espalda","index":1,"candidate":"1-srPh1oE-tw3KxTwZB2Y8Wt3NVMQphcD"},{"id":"HUM-063","key":"Humana_Bailarina_Hecate","view":"frontal","index":0,"candidate":"1N2U-o-fRzQ5KsNMnbJ_z74IEiu8sFF9L"},{"id":"HUM-063","key":"Humana_Bailarina_Hecate","view":"espalda","index":1,"candidate":"126qdWhODXO_LhlR_ekOGESDOysyfU02e"},{"id":"HUM-064","key":"Humana_Princesa_Guerrera","view":"frontal","index":0,"candidate":"18Ek8KWhA_0vczoOIxD_eRXVbvGhHeKdT"},{"id":"HUM-064","key":"Humana_Princesa_Guerrera","view":"espalda","index":1,"candidate":"1jkK3RJmWI4c7P1OPquvVQMosY8ja05TW"},{"id":"HUM-066","key":"Humana_Oraculo","view":"frontal","index":0,"candidate":"1g3OS1xd7W-O7hiAFZKhPFG5-ShQv7W0F"},{"id":"HUM-066","key":"Humana_Oraculo","view":"espalda","index":1,"candidate":"1LI27bVXNnhdakQ6aYSGRCzj6bay9w0xj"},{"id":"HUM-067","key":"Humana_AmaCasa","view":"frontal","index":0,"candidate":"1R3QLq9JOenIsMxTyN8sNwxuedylZu0jz"},{"id":"HUM-067","key":"Humana_AmaCasa","view":"espalda","index":1,"candidate":"1paICvg4EXMB7oDxcIMHhpKbj0tnU8HkK"},{"id":"HUM-068","key":"Humana_Tabernera","view":"frontal","index":0,"candidate":"1832n_-ObUEAKoCOjpR-lg3pYlaPIwN4Y"},{"id":"HUM-068","key":"Humana_Tabernera","view":"espalda","index":1,"candidate":"1_C5C5fEcK5Ik6OdsC-U4iTAHmnqw4OXu"},{"id":"HUM-069","key":"Humana_Sacerdotisa","view":"frontal","index":0,"candidate":"1eLnsnwqzw9l72SiqnqjYqqFZHFrnNJ8u"},{"id":"HUM-069","key":"Humana_Sacerdotisa","view":"espalda","index":1,"candidate":"19l3LV6N8jNbwdgpXHgGBcqszbpbxSItp"},{"id":"HUM-070","key":"Humana_Hetaira","view":"frontal","index":0,"candidate":"1zeWH69manRtGoTbGF4J0RCJJROzrUS5c"},{"id":"HUM-070","key":"Humana_Hetaira","view":"espalda","index":1,"candidate":"1UNKpeoPnlnbCkCuz21vshqjnW4Ac5Iu5"},{"id":"HUM-071","key":"Humana_Bailarina","view":"frontal","index":0,"candidate":"1G-py7BWxUL2H0lMq20xwACbozUhcovu8"},{"id":"HUM-071","key":"Humana_Bailarina","view":"espalda","index":1,"candidate":"1jZFXPHVQAlEVyXOZPxIm9b4PFMju_fW_"},{"id":"HUM-072","key":"Humana_Cazadora","view":"frontal","index":0,"candidate":"1GEXE6EdD9BcJn-cQPMDB-vkDdckqJuex"},{"id":"HUM-072","key":"Humana_Cazadora","view":"espalda","index":1,"candidate":"1o9wWMsUmJ1P8xFvZA5SA7ALt_Tfc9oFk"},{"id":"HUM-075","key":"Humana_Recolectora","view":"frontal","index":0,"candidate":"1HIlnELoWeCwmsDkworrP5U09MXt26njO"},{"id":"HUM-076","key":"Humana_Aristocrata","view":"frontal","index":0,"candidate":"1_U8ODB8h-LrCdDt5IrysRMhyTbF3J698"},{"id":"HUM-076","key":"Humana_Aristocrata","view":"espalda","index":1,"candidate":"19Tp5ENokgHd9zpivn8-oaxCLeNRYqS2s"},{"id":"HUM-077","key":"Humana_Princesa","view":"frontal","index":0,"candidate":"1OoWs3kKdRP8caQMIISk8-nSOg2-Jrt7c"},{"id":"HUM-077","key":"Humana_Princesa","view":"espalda","index":1,"candidate":"1xnVoBrxWJpJ5oqnfJOA-hbU0OEac4WUu"},{"id":"HUM-079","key":"Humano_Semidios_Hermes_Luchadora","view":"frontal","index":0,"candidate":"1A3WAIBiLX6dhAxDTQS52C9Winm7YKIHN"},{"id":"HUM-079","key":"Humano_Semidios_Hermes_Luchadora","view":"espalda","index":1,"candidate":"1vIhDYM0v4uzvbmpNQK6UXzktB4ZEMyg7"},{"id":"HUM-080","key":"Humano_Semidios_Hermes_Mensajero","view":"frontal","index":0,"candidate":"1ugqD5d9UmTU8aXvdsvUWALELPGqthljw"},{"id":"HUM-080","key":"Humano_Semidios_Hermes_Mensajero","view":"espalda","index":1,"candidate":"1AWCzX234WxCo0Jy-zU2CLLp-V_ZxMfz_"},{"id":"HUM-082","key":"Humano_Semidios_Heroe_Poseidon","view":"frontal","index":0,"candidate":"1qLu2pFOUUlZ69PqmkBDwDmFVhvlrqg78"},{"id":"HUM-082","key":"Humano_Semidios_Heroe_Poseidon","view":"espalda","index":1,"candidate":"1ZwkYo4chb0GJyD-1di7JAkbNVx5bB5bE"},{"id":"HUM-084","key":"Humano_Loto","view":"frontal","index":0,"candidate":"1BnJJ0ccXNTcPZY0rH6QX7gpQ97Xv5-U7"},{"id":"HUM-084","key":"Humano_Loto","view":"espalda","index":1,"candidate":"1Z3dHbpV1_JPttwYGIXrNOiA5VCLIIKl4"},{"id":"HUM-085","key":"Humana_Semidios_Hechicera_Perro","view":"frontal","index":0,"candidate":"18b6iuUhpbZz8sSv1A_onG-yvX0FDFvgD"},{"id":"HUM-085","key":"Humana_Semidios_Hechicera_Perro","view":"espalda","index":1,"candidate":"117fPvmFPySMKARcfMGam5RhFbHnda7hj"},{"id":"HUM-086","key":"Humana_Semidios_Hechicera","view":"frontal","index":0,"candidate":"1bBX7yiMsIG6kVjgtBHEIR6_EPIYQyhgG"},{"id":"HUM-086","key":"Humana_Semidios_Hechicera","view":"espalda","index":1,"candidate":"13tusg0cxdXCCelRGGSjiBfh4rgfsGCAq"},{"id":"HUM-087","key":"Humana_Semidios_Belleza","view":"frontal","index":0,"candidate":"1K9EBkja5wFcTotqhiwEzZt06Pu20tddJ"},{"id":"HUM-087","key":"Humana_Semidios_Belleza","view":"espalda","index":1,"candidate":"1p92YXMBCuGukkjN4IhsKR0GfFeSCIOGG"},{"id":"HUM-088","key":"Humana_Semidios_Cazadora","view":"frontal","index":0,"candidate":"1KSmvEgKyb2mufASSs3cfUMjCe8kO5W7k"},{"id":"HUM-088","key":"Humana_Semidios_Cazadora","view":"espalda","index":1,"candidate":"1qaBEvnRGT1dOzRH6RmnVOPDzTPJWGQg7"},{"id":"HUM-089","key":"Humana_Semidios_Guerrera","view":"frontal","index":0,"candidate":"1ocm156ut175u7E5S5rW2_eQLwkf-ICPQ"},{"id":"HUM-089","key":"Humana_Semidios_Guerrera","view":"espalda","index":1,"candidate":"1wJN4vkf58E3E93_o9E4OXZ300e9V9a-q"},{"id":"HUM-090","key":"Humana_Semidios","view":"frontal","index":0,"candidate":"1emBQgINcWBSE2sHosIVo9sROSyeFGi85"},{"id":"HUM-090","key":"Humana_Semidios","view":"espalda","index":1,"candidate":"1WHecXKA2kyFjk7AQfWkuETwvHT57hkzp"},{"id":"NIN-055","key":"Ninfa_Loto","view":"frontal","index":0,"candidate":"1JNIjSGszBsa430Ojozo99qq4U_hv7KRB"},{"id":"NIN-055","key":"Ninfa_Loto","view":"espalda","index":1,"candidate":"1WmTrZR51DOp9xSn48Z8B5gWiowiCN3iS"},{"id":"GIG-004","key":"Semigigante_Salvaje","view":"frontal","index":0,"candidate":"1SYhGMaFZ4RyV0yHGAfjedvXLg9ccBFnx"},{"id":"GIG-004","key":"Semigigante_Salvaje","view":"espalda","index":1,"candidate":"1V1lMLvcPyrQMiTkjR3NIl_RNMY-puPrW"},{"id":"GIG-005","key":"Semigiganta_Salvaje","view":"frontal","index":0,"candidate":"12RlP6uWCNCrj3CKZ1zqklC1hlPyaIZxz"},{"id":"GIG-005","key":"Semigiganta_Salvaje","view":"espalda","index":1,"candidate":"1v8JRbiYbegEuSDwngIaKgtqtxeC7pnD6"},{"id":"GIG-006","key":"Semigigante_Ladron","view":"frontal","index":0,"candidate":"1ore4avTYwPYqjsqKquds0aQMH0MpMFN_"},{"id":"GIG-006","key":"Semigigante_Ladron","view":"espalda","index":1,"candidate":"1m5WUg5SvQI4KKDpd4wCvke6IGEqD-Hwt"},{"id":"TET-001","key":"Tetraphalmo_Nomada","view":"frontal","index":0,"candidate":"1-dx3E84o_R272JGMhCR2-6SgA_bdJ8oo"},{"id":"TET-001","key":"Tetraphalmo_Nomada","view":"espalda","index":1,"candidate":"1dgPTaHY1L1d084kzofgR-PfbOqiTOxBP"},{"id":"CIN-001","key":"Cinocefalo_Cazador","view":"frontal","index":0,"candidate":"11QxrAhoWJqTfYKiedSjM6RS63E3OqbkT"},{"id":"CIN-001","key":"Cinocefalo_Cazador","view":"espalda","index":1,"candidate":"1AQqGe1CTx0negLMUt3jTQk9ID5iFsG8c"},{"id":"AGR-001","key":"Agripiano_Cazador","view":"frontal","index":0,"candidate":"1kdpVMvhjab1xYDaN7cUKAX5Jho2CHOwS"},{"id":"AGR-001","key":"Agripiano_Cazador","view":"espalda","index":1,"candidate":"1N9_jOOZe3B-R2NcxvypSaASSRQgpf7os"},{"id":"ARI-001","key":"Arimaspo_Cazador","view":"frontal","index":0,"candidate":"1x5iYfXNQw-pz-eOW2Nd3qodG3n7JsALG"},{"id":"ARI-001","key":"Arimaspo_Cazador","view":"espalda","index":1,"candidate":"14ZM-WQt2-QvMKLgj7FAJM7hE_XHLGAAk"}];
const page=await browser.newPage({viewport:{width:800,height:900}});
try{
await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>!document.querySelector('#roll').disabled);
for(const row of rows){
const name='rmvg-'+row.id+'-'+row.view;
try{
await page.evaluate(r=>{const item=races.flatMap(x=>x.items).find(x=>x.id===r.id);if(!item||item.key!==r.key||DRIVE_SPRITES[r.key][r.index]!==r.candidate||resolveVersionedSprite(item,r.index)!==r.candidate)throw Error('Reference mismatch');document.getElementById('rmvg-probe')?.remove();const panel=document.createElement('div');panel.id='rmvg-probe';panel.style='position:fixed;inset:0;z-index:999999;background:#292b30;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center';const title=document.createElement('h2');title.textContent=item.name+' — '+r.id+' — '+r.view;panel.append(title);const img=document.createElement('img');img.style='width:700px;height:740px;object-fit:contain';panel.append(img);document.body.append(panel);loadSprite(img,resolveVersionedSprite(item,r.index),'sprites/'+r.key+'_'+r.view+'.png');},row);
await page.waitForFunction(()=>{const i=document.querySelector('#rmvg-probe img');return i?.complete&&i.naturalWidth>0&&i.naturalHeight>0},null,{timeout:20000});
const info=await page.locator('#rmvg-probe img').evaluate(i=>({src:i.currentSrc,width:i.naturalWidth,height:i.naturalHeight}));
const versioned=await page.evaluate(r=>RM_CONV_ORIGIN['sprites/'+r.key+'_'+r.view+'.png']?.path||null,row);assert.ok(info.src.includes(versioned||row.candidate),'Unexpected source: '+info.src);
await page.locator('#rmvg-probe').screenshot({path:'rm-browser-evidence/'+name+'.png'});
report.push({name,passed:true,...row,...info});
}catch(e){report.push({name,passed:false,...row,error:String(e)});await page.screenshot({path:'rm-browser-evidence/'+name+'-failure.png'}).catch(()=>{});}
}
}finally{await page.close()}
}

(async()=>{const browser=await chromium.launch({headless:true});const report=[];try{
for(const [name,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
const page=await browser.newPage({viewport,isMobile:name==='mobile',hasTouch:name==='mobile'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});await page.locator('#roll').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#roll').disabled);await page.locator('#roll').click();await page.waitForFunction(()=>!document.querySelector('#startAdventure').disabled&&!document.querySelector('#startAdventure').hidden);const selected=await page.evaluate(()=>({id:selected.id,eligible:selected.reencarnacionInicial}));assert.equal(selected.eligible,true);assert.ok(catalog.flatMap(r=>r.items).some(i=>i.id===selected.id&&i.reencarnacionInicial));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:'rm-browser-evidence/'+name+'-roll.png',fullPage:true});assert.deepEqual(errors,[]);report.push({name,selected,passed:true});}catch(e){report.push({name,passed:false,error:String(e),errors});await page.screenshot({path:'rm-browser-evidence/'+name+'-failure.png',fullPage:true}).catch(()=>{});}finally{await page.close();}
}await recovery(browser,report);await combat(browser,report);await expanded(browser,report);await naturalAdventures(browser,report);await versionedSprites(browser,report);}finally{await browser.close();fs.writeFileSync('rm-browser-evidence/report.json',JSON.stringify(report,null,2));}console.log(JSON.stringify({total:report.length,passed:report.filter(x=>x.passed).length,failures:report.filter(x=>!x.passed)},null,2));if(report.length!==234||report.some(x=>!x.passed))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});
