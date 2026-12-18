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
await probe('det-food-consumption',()=>{const original=shiaState();try{const max=2*selected.estadisticasV23.VG;for(const objeto of ['Alimento','Pan','Comida']){const s={...original,perception:{...original.perception,encounter:null},detEnergia:{max,actual:0},detInventario:{recursos:{[objeto]:1}}};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));if(!detConsumirAlimento(objeto))return false;const a=shiaState();if(a.detEnergia.actual!==max||a.detInventario.recursos[objeto]!==0||a.vigorActual!==s.vigorActual||detConsumirAlimento(objeto))return false}return !detConsumirAlimento('Saco de Cereal')}finally{localStorage.setItem(ADVENTURE_KEY,JSON.stringify(original))}});
await probe('det-energy-bilateral-init',()=>{const s=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001'),e={id:i.id,stock:{},battle:{round:1,enemyVigor:5,enemyMax:5}};s.perception.encounter=e;const b=battleInit(s,e,i);return b.detEnergia.max===2*i.estadisticasV23.VG&&b.detEnergia.actual===b.detEnergia.max&&s.detEnergia.max===2*selected.estadisticasV23.VG});
await probe('det-energy-wait-bilateral',()=>{const s=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001');s.perception.encounter={id:i.id,stock:{},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Normal'},battle:{round:1,enemyVigor:5,enemyMax:5,injuries:[],detEnergia:{max:2*i.estadisticasV23.VG,actual:0}}};s.detEnergia={max:2*selected.estadisticasV23.VG,actual:0};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));const old=Math.random;try{Math.random=()=>.99;battleTurn('wait')}finally{Math.random=old}const a=shiaState();return a.alive&&a.vigorActual===s.vigorActual&&a.detEnergia.actual===1&&a.perception.encounter.battle.detEnergia.actual===1});
await probe('det-fluvial-context-fail-closed',()=>{const s=shiaState(),e={};const c=detContextoTerritorial(s,e);const d={habilidadesDET:{habilidades:[{nombre:'Protección fluvial',habilitada:true}]}},a={clasificacionDano:'Físico'};return c.fuente===null&&!detBloqueoFluvial(d,a,c,3,()=>{throw Error('RNG incompatible')})&&detContextoTerritorial(s,e)===c});
await probe('det-seduccion-formula-web',()=>{const e={habilidadesDET:{habilidades:[{nombre:'Seducción',habilitada:true}]},estadisticasV23:{VO:10}},o={genero:'Masculino',estadisticasV23:{VO:8}};return [-10,0,10].every((m,i)=>detSeduccionInicial(e,o,m,()=>0)?.probabilidad===40+i*10)&&detSeduccionInicial(e,o,0,()=>.5).acciones===0&&detSeduccionInicial(e,{...o,genero:'Femenino'},0,()=>{throw Error('RNG incompatible')})===null&&detSeduccionInicial(e,o,null,()=>{throw Error('RNG sin modificador')})===null});

await probe('det-seduccion-inicial-guardas-persistencia',()=>{const a={genero:'Femenino',habilidadesDET:{habilidades:[{nombre:'Seducción',habilitada:true}]},estadisticasV23:{VO:10}},b={genero:'Masculino',estadisticasV23:{VO:8}},c={rival:{elegible:true,controlIncompatible:false}},sin=()=>{throw Error('RNG incompatible o repetido')};let n=0;const e={round:1},primera=detInicializarSeduccionEncuentro(e,a,b,c,{rival:0},()=>{n++;return 0});if(n!==1||primera.rival.acciones!==1||primera.jugador.acciones!==0)return false;const guardado=JSON.parse(JSON.stringify(e));if(detInicializarSeduccionEncuentro(guardado,b,a,c,{rival:10},sin)!==guardado.detSeduccion)return false;return detInicializarSeduccionEncuentro({round:1},a,b,c,null,sin).rival.acciones===0&&detInicializarSeduccionEncuentro({round:1},a,b,{rival:{elegible:true,controlIncompatible:true}},{rival:0},sin).rival.acciones===0&&detInicializarSeduccionEncuentro({round:2},a,b,c,{rival:0},sin).rival.acciones===0&&detInicializarSeduccionEncuentro({round:1},a,b,{}, {rival:0},sin).rival.acciones===0});
await probe('det-seduccion-inicio-sin-certificacion',()=>{const s=shiaState(),r=races.flatMap(x=>x.items).find(x=>x.id==='NIN-012'),e={id:r.id,stock:{}};const b=battleInit(s,e,r),guardado=JSON.parse(JSON.stringify(e));return DET_SEDUCCION_ACTIVACION_CERTIFICADA===false&&b.detSeduccion.inicializada&&b.detSeduccion.jugador.acciones===0&&b.detSeduccion.rival.acciones===0&&battleInit(s,guardado,r).detSeduccion.jugador.acciones===0&&races.flatMap(x=>x.items).filter(i=>i.habilidadesDET?.habilidades?.some(h=>h.nombre==='Seducción')).every(i=>i.habilidadesDET.habilidades.find(h=>h.nombre==='Seducción').habilitada===false)});
await probe('det-seduccion-bloquea-huida-jugador',()=>{const s=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001');const x={evaluada:true,acciones:1},z={evaluada:true,acciones:0};s.perception.encounter={id:i.id,stock:{},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Normal'},battle:{round:1,enemyVigor:5,enemyMax:5,injuries:[],detEnergia:{max:2*i.estadisticasV23.VG,actual:0},detSeduccion:{version:1,inicializada:true,jugador:x,rival:z}}};s.detEnergia={max:2*selected.estadisticasV23.VG,actual:3};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));const old=Math.random;try{Math.random=()=>0;battleTurn('flee')}finally{Math.random=old}const a=shiaState(),b=a.perception.encounter.battle;return b.result!=='escape'&&b.detSeduccion.jugador.acciones===0&&a.detEnergia.actual===3&&b.log.includes('pierde su acción')});
await probe('det-seduccion-bloquea-retirada-rival',()=>{const s=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001');s.perception.encounter={id:i.id,stock:{},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Normal'},battle:{round:1,enemyVigor:5,enemyMax:5,injuries:[],detEnergia:{max:2*i.estadisticasV23.VG,actual:3},detSeduccion:{version:1,inicializada:true,jugador:{evaluada:true,acciones:0},rival:{evaluada:true,acciones:1}}}};s.detEnergia={max:2*selected.estadisticasV23.VG,actual:3};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));const old=rivalRetreatChance;try{rivalRetreatChance=()=>{throw Error('Seducido intenta retirarse')};battleTurn('wait')}finally{rivalRetreatChance=old}const a=shiaState(),b=a.perception.encounter.battle;return !b.retreatPending&&b.detSeduccion.rival.acciones===0&&b.detEnergia.actual===3&&a.detEnergia.actual===4&&b.log.includes('pierde su acción')});
await probe('det-seduccion-bloquea-guardia-jugador',()=>{const s=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001');s.perception.encounter={id:i.id,stock:{},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Normal'},battle:{round:1,enemyVigor:5,enemyMax:5,injuries:[],detEnergia:{max:2*i.estadisticasV23.VG,actual:3},detSeduccion:{version:1,inicializada:true,jugador:{evaluada:true,acciones:1},rival:{evaluada:true,acciones:0}}}};s.detEnergia={max:2*selected.estadisticasV23.VG,actual:3};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));const old=battleHit,rand=Math.random;let guard=null;try{battleHit=(a,d,ratio,g)=>{guard=g;return 0};Math.random=()=>.99;battleTurn('guard')}finally{battleHit=old;Math.random=rand}const a=shiaState(),b=a.perception.encounter.battle;return guard===false&&b.detSeduccion.jugador.acciones===0&&a.detEnergia.actual===3&&!b.log.includes('postura defensiva')});

await probe('det-seduccion-sin-dependencia-acuatica',()=>{const a={genero:'Femenino',habilidadesDET:{habilidades:[{nombre:'Seducción',habilitada:true}]},estadisticasV23:{VO:10}},m={genero:'Masculino',estadisticasV23:{VO:8}},s={alive:true,vigorActual:10,location:'Tierra'},e={conduct:{phase:'combatPending'},detTerritorio:{fuente:null,alcanzable:false,barrera:true,compatible:false}},b={round:1,enemyVigor:10};const c=detContextoSeduccionEncuentro(s,e,b,a,m);let n=0;const x=detInicializarSeduccionEncuentro(b,a,m,c,{rival:0},()=>{n++;return 0});if(!c.rival.elegible||c.jugador.elegible||c.rival.controlIncompatible||n!==1||x.rival.acciones!==1)return false;return !detContextoSeduccionEncuentro({...s,alive:false},e,{round:1,enemyVigor:10},a,m).rival.elegible&&!detContextoSeduccionEncuentro(s,{conduct:{phase:'peaceful'}},{round:1,enemyVigor:10},a,m).rival.elegible&&!detContextoSeduccionEncuentro(s,e,{round:1,enemyVigor:0},a,m).rival.elegible});
await probe('det-seduccion-canto-exclusion-bidireccional',()=>{const a={genero:'Femenino',habilidadesDET:{habilidades:[{nombre:'Seducción',habilitada:true}]},estadisticasV23:{VO:10}},m={genero:'Masculino',estadisticasV23:{VO:8}},c={rival:{elegible:true,controlIncompatible:false}},n=()=>{throw Error('RNG inadecuado')};for(const estado of [{rival:{acciones:1}},{rival:{acciones:2}},{rival:{}},null]){const b={round:1,detCantoHipnotico:estado};if(detInicializarSeduccionEncuentro(b,a,m,c,{rival:0},n).rival.acciones!==0)return false}const incierto={...a,habilidadesDET:{habilidades:[...a.habilidadesDET.habilidades,{nombre:'Canto hipnótico',habilitada:true}]}},b={round:1};if(detInicializarSeduccionEncuentro(b,incierto,m,c,{rival:0},n).rival.acciones!==0)return false;const valido={round:1,detCantoHipnotico:{rival:{acciones:0}}},x=detInicializarSeduccionEncuentro(valido,incierto,m,c,{rival:0},()=>0);if(x.rival.acciones!==1||detPuedeEvaluarCantoHipnotico(valido,'rival'))return false;x.rival.acciones=0;return detPuedeEvaluarCantoHipnotico(valido,'rival')&&!detPuedeEvaluarCantoHipnotico({},'rival')&&!detPuedeEvaluarCantoHipnotico({...valido,result:'victory'},'rival')});
await probe('det-seduccion-no-renovar-derribo',()=>{const anterior=selected;const n=races.flatMap(r=>r.items).find(i=>i.id==='NIN-013'),h=n.habilidadesDET.habilidades.find(x=>x.nombre==='Oleaje marino'),flag=h.habilitada;try{selected=n;h.habilitada=true;const s={detEnergia:{actual:5,max:10}},e={detTerritorio:{fuente:'Mar',alcanzable:true,barrera:false,compatible:true,posicionRival:'Terrestre'},battle:{}};if(!detPlanAcuatico(s,e,'Oleaje marino'))return false;e.battle.detSeduccion={rival:{evaluada:true,acciones:1}};return detPlanAcuatico(s,e,'Oleaje marino')===null&&s.detEnergia.actual===5}finally{h.habilitada=flag;selected=anterior}});
await probe('det-seduccion-derribo-controles-no-acumulan',()=>{const s=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001');s.perception.encounter={id:i.id,stock:{},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Normal'},battle:{round:1,enemyVigor:5,enemyMax:5,injuries:[],detEnergia:{max:2*i.estadisticasV23.VG,actual:3},detSeduccion:{version:1,inicializada:true,jugador:{evaluada:true,acciones:0},rival:{evaluada:true,acciones:1}},detControlRival:{acciones:1,efecto:'derribo'}}};s.detEnergia={max:2*selected.estadisticasV23.VG,actual:3};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));const old=rivalRetreatChance,hit=battleHit,rand=Math.random;try{rivalRetreatChance=()=>0;battleHit=()=>0;Math.random=()=>.99;battleTurn('wait');const a=shiaState(),b=a.perception.encounter.battle;if(b.detSeduccion.rival.acciones!==0||b.detControlRival.acciones!==0||b.detEnergia.actual!==3)return false;battleTurn('wait');const q=shiaState().perception.encounter.battle;return q.detEnergia.actual===2&&q.detControlRival.acciones===0&&!q.detControlRival.inmunidad}finally{rivalRetreatChance=old;battleHit=hit;Math.random=rand}});


await probe('det-seduccion-sed08-matriz-interrupcion',()=>{const criterios=['ejecucionValida','impactoConfirmado','danioPositivo'],casos=[[true,2,2,[true,true,true]],[true,2,0,[true,true,false]],[true,0,0,[true,false,false]],[false,0,0,[false,false,false]],[true,0,2,[false,false,false]]];let comprobadas=0;for(const emisor of ['jugador','rival'])for(const [ejecutado,danioPrevio,danioAplicado,esperado] of casos)for(const [i,criterio] of criterios.entries()){const objetivo=emisor==='jugador'?'rival':'jugador',b={detSeduccion:{jugador:{evaluada:true,acciones:1},rival:{evaluada:true,acciones:1}}},evento={emisor,objetivo,ejecutado,tipo:'ataqueBase',danioPrevio,danioAplicado};const r=detResolverInterrupcionSeduccion(b,evento,criterio);if(r!==esperado[i]||b.detSeduccion[emisor].acciones!==1||b.detSeduccion[objetivo].acciones!==Number(!esperado[i]))return false;if(r&&detResolverInterrupcionSeduccion(b,evento,criterio))return false;comprobadas++}const b={detSeduccion:{rival:{evaluada:true,acciones:1}}},e={emisor:'jugador',objetivo:'rival',ejecutado:true,tipo:'ataqueBase',danioPrevio:2,danioAplicado:2};return comprobadas===30&&DET_SEDUCCION_INTERRUPCION_APROBADA==='danioPositivo'&&!detResolverInterrupcionSeduccion(b,e,null)&&!detResolverInterrupcionSeduccion(b,{...e,objetivo:'jugador'},'ejecucionValida')&&!detResolverInterrupcionSeduccion(b,{...e,tipo:'guardia'},'ejecucionValida')&&b.detSeduccion.rival.acciones===1});
await probe('det-seduccion-sed08-atacante-jugador',()=>{const base=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001'),hit=battleHit,rand=Math.random,ret=rivalRetreatChance;try{rivalRetreatChance=()=>0;Math.random=()=>.99;for(const dano of [0,1]){const s=JSON.parse(JSON.stringify(base));s.perception.encounter={id:i.id,stock:{},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Normal'},battle:{round:1,enemyVigor:5,enemyMax:5,injuries:[],detEnergia:{max:2*i.estadisticasV23.VG,actual:3},detSeduccion:{version:1,inicializada:true,jugador:{evaluada:true,acciones:0},rival:{evaluada:true,acciones:1}}}};s.detEnergia={max:2*selected.estadisticasV23.VG,actual:3};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));let n=0;battleHit=()=>++n===1?dano:0;battleTurn('attack');const a=shiaState(),b=a.perception.encounter.battle;if(a.detEnergia.actual!==2||b.detSeduccion.rival.acciones!==0||n!==(dano?2:1)||b.detEnergia.actual!==(dano?2:3)||b.log.includes('deja de estar seducido')!==Boolean(dano))return false}return true}finally{battleHit=hit;Math.random=rand;rivalRetreatChance=ret}});
await probe('det-seduccion-sed08-atacante-rival-bloqueo',()=>{const base=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001'),hit=battleHit,rand=Math.random,ret=rivalRetreatChance,fluvial=detBloqueoFluvial;try{rivalRetreatChance=()=>0;Math.random=()=>.99;for(const bloqueo of [false,true]){const s=JSON.parse(JSON.stringify(base));s.perception.encounter={id:i.id,stock:{},conduct:{phase:'combatPending',initiator:'rival',temperament:'Neutral',emotion:'Normal'},battle:{round:1,enemyVigor:5,enemyMax:5,injuries:[],detEnergia:{max:2*i.estadisticasV23.VG,actual:3},detSeduccion:{version:1,inicializada:true,jugador:{evaluada:true,acciones:1},rival:{evaluada:true,acciones:0}}}};s.detEnergia={max:2*selected.estadisticasV23.VG,actual:3};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));let n=0;detBloqueoFluvial=()=>bloqueo;battleHit=()=>++n===1?1:0;battleTurn('attack');const a=shiaState(),b=a.perception.encounter.battle;if(b.detEnergia.actual!==2||b.detSeduccion.jugador.acciones!==0||n!==(bloqueo?1:2)||a.detEnergia.actual!==(bloqueo?3:2)||b.log.includes('deja de estar seducido')===bloqueo||b.log.includes('ha bloqueado el impacto')!==bloqueo)return false}return true}finally{battleHit=hit;Math.random=rand;rivalRetreatChance=ret;detBloqueoFluvial=fluvial}});
await probe('det-seduccion-sed08-invalidez-sin-consumo',()=>{const base=shiaState(),i=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001'),rand=Math.random;try{for(const sinEnergia of [true,false]){const s=JSON.parse(JSON.stringify(base));s.perception.encounter={id:i.id,stock:{},detTerritorio:{fuente:null},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Normal'},battle:{round:1,enemyVigor:5,enemyMax:5,injuries:[],detEnergia:{max:2*i.estadisticasV23.VG,actual:3},detSeduccion:{version:1,inicializada:true,jugador:{evaluada:true,acciones:0},rival:{evaluada:true,acciones:1}}}};s.detEnergia={max:2*selected.estadisticasV23.VG,actual:sinEnergia?0:3};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));Math.random=()=>{throw Error('RNG en acción inválida')};battleTurn(sinEnergia?'attack':'invalida');const a=shiaState(),b=a.perception.encounter.battle;if(a.detEnergia.actual!==s.detEnergia.actual||b.round!==1||b.detSeduccion.rival.acciones!==1)return false}return true}finally{Math.random=rand}});

await probe('det-seduccion-sed04-matriz-aprobada',()=>{const esperada={"Agresivo":0,"Valiente":0,"Prudente":-10,"Pacífico":0,"Temeroso":0,"Calculador":-10,"Impulsivo":10,"Protector":0,"Orgulloso":0,"Cruel":0,"Compasivo":0,"Astuto":-10,"Disciplinado":-10,"Oportunista":10,"Sereno":-10},m=DET_SEDUCCION_MODIFICADORES_APROBADOS;let n=0;if(DET_SEDUCCION_ACTIVACION_CERTIFICADA!==false||Object.keys(m).length!==15||!Object.isFrozen(m))return false;for(const [p,a] of Object.entries(esperada))for(const [s,b] of Object.entries(esperada)){const ponderado=.7*a+.3*b,valor=ponderado< -5?-10:ponderado>5?10:0;if(m[p]!==a||detModificadorSeduccionTemperamento({temperamento:{principal:p,secundario:s}})!==valor)return false;n++}const j={temperamento:{principal:'Prudente',secundario:'Impulsivo'}},r={temperamento:{principal:'Impulsivo',secundario:'Protector'}},mods=detModificadoresSeduccionEncuentro(j,r);return n===225&&mods.jugador===0&&mods.rival===10&&detModificadorSeduccionTemperamento({temperamento:{principal:'Prudente'}})===null&&detModificadorSeduccionTemperamento({temperamento:{principal:'toString',secundario:'Pacífico'}})===null&&detModificadorSeduccionTemperamento(null)===null&&races.flatMap(r=>r.items).every(i=>[-10,0,10].includes(detModificadorSeduccionTemperamento(i)))});

// Piloto SED: exclusivamente copias efímeras, sin habilitar catálogo ni puerta real.
for(const id of ["NIN-012","NIN-013","NIN-014","NIN-015","NIN-016","NIN-017","NIN-018","NIN-019","NIN-020","NIN-048","NIN-051","NIN-052","NIN-056"])await probe('det-seduccion-piloto-'+id,id=>{
 const all=races.flatMap(r=>r.items),original=all.find(i=>i.id===id),male=all.filter(i=>i.genero==='Masculino'),hasSed=i=>i?.habilidadesDET?.habilidades?.find(h=>h.nombre==='Seducción');
 if(!original||original.genero!=='Femenino'||hasSed(original)?.habilitada!==false||male.length!==91||all.filter(i=>hasSed(i)).length!==13||DET_SEDUCCION_ACTIVACION_CERTIFICADA!==false)return false;
 const emisor=JSON.parse(JSON.stringify(original));hasSed(emisor).habilitada=true;
 const s={alive:true,vigorActual:10,location:'Tierra',detEnergia:{max:10,actual:7}},e={conduct:{phase:'combatPending'},detTerritorio:{fuente:null}};
 const makeBattle=()=>({round:1,enemyVigor:10,detEnergia:{max:10,actual:7}});
 const m=DET_SEDUCCION_MODIFICADORES_APROBADOS,prohibido=()=>{throw Error('RNG no permitido en piloto')};
 let pares=0,validos=0;
 for(const objetivo of male){
   const t=objetivo.temperamento,w=.7*m[t.principal]+.3*m[t.secundario],mod=w< -5?-10:w>5?10:0;
   const esperado=Math.max(5,Math.min(85,40+5*(original.estadisticasV23.VO-objetivo.estadisticasV23.VO)+mod));
   // La emisión se prueba desde ambos lados del enfrentamiento.
   for(const lado of ['jugador','rival']){
     const opuesto=lado==='jugador'?'rival':'jugador',j=lado==='jugador'?objetivo:emisor,r=lado==='jugador'?emisor:objetivo,mods=detModificadoresSeduccionEncuentro(j,r);
     if(mods[lado]!==mod)return false;
     for(const sorteo of [0,esperado/100]){
       const b=makeBattle(),c=detContextoSeduccionEncuentro(s,e,b,j,r);let n=0;
       const x=detInicializarSeduccionEncuentro(b,j,r,c,mods,()=>{n++;return sorteo});
       if(!c[lado].elegible||c[lado].controlIncompatible||n!==1||x[lado].probabilidad!==esperado||x[lado].acciones!==Number(sorteo===0)||x[opuesto].acciones!==0||s.detEnergia.actual!==7||b.detEnergia.actual!==7)return false;
       const recargado=JSON.parse(JSON.stringify(b));
       if(detInicializarSeduccionEncuentro(recargado,j,r,c,mods,prohibido)!==recargado.detSeduccion)return false;
       if(sorteo===0){
         const ev={emisor:opuesto,objetivo:lado,tipo:'ataqueBase',ejecutado:true,danioPrevio:1,danioAplicado:0};
         if(detResolverInterrupcionSeduccion(recargado,ev,DET_SEDUCCION_INTERRUPCION_APROBADA)||recargado.detSeduccion[lado].acciones!==1||!detResolverInterrupcionSeduccion(recargado,{...ev,danioAplicado:1},DET_SEDUCCION_INTERRUPCION_APROBADA)||recargado.detSeduccion[lado].acciones!==0)return false;
       }
       validos++;
     }
     pares++;
   }
 }
 // Un objeto incompleto e igualmente masculino no puede provocar sorteo.
 const desconocido={...male[0],temperamento:{principal:'Desconocido',secundario:'Pacífico'}},b=makeBattle(),mods=detModificadoresSeduccionEncuentro(desconocido,emisor);
 if(mods.jugador!==null||detInicializarSeduccionEncuentro(b,desconocido,emisor,detContextoSeduccionEncuentro(s,e,b,desconocido,emisor),mods,prohibido).jugador.acciones!==0)return false;
 // La puerta real debe impedir el sorteo incluso con una copia de emisor habilitada.
 const previo=selected,rand=Math.random;try{
  selected=male[0];Math.random=prohibido;
  const estado=shiaState(),enc={id:original.id,stock:{},conduct:{phase:'combatPending'},detTerritorio:{fuente:null}};
  const real=battleInit(estado,enc,emisor);
  if(real.detSeduccion.jugador.acciones!==0||real.detSeduccion.rival.acciones!==0)return false;
 }finally{selected=previo;Math.random=rand}
 return pares===182&&validos===364&&hasSed(original).habilitada===false&&DET_SEDUCCION_ACTIVACION_CERTIFICADA===false;
},id);

await probe('det-fluvial-impact-gates',()=>{const d={habilidadesDET:{habilidades:[{nombre:'Protección fluvial',habilitada:true}]}},c={fuente:'Rio',alcanzable:true,barrera:false,compatible:true},a={clasificacionDano:'Físico'};return detBloqueoFluvial(d,a,c,3,()=>.19)&&!detBloqueoFluvial(d,a,c,3,()=>.2)&&detBloqueoFluvial(d,{clasificacionDano:'Mágico',tiposDano:['Fuego']},c,3,()=>0)&&!detBloqueoFluvial(d,{...a,tiposDano:['Electricidad']},c,3,()=>{throw Error('RNG incompatible')})&&!detBloqueoFluvial(d,a,c,0,()=>{throw Error('RNG sin impacto')})});
await probe('det-cosecha-gates',()=>{const previo=selected;const agricultor=races.flatMap(r=>r.items).find(i=>i.id==='HUM-001');const skill=agricultor.habilidadesDET.habilidades.find(x=>x.nombre==='Cosecha'),flag=skill.habilitada;try{selected=agricultor;const s={alive:true,id:'HUM-001',location:'Tierra'},b={result:'victory'};skill.habilitada=false;if(detCosechaCierre(s,b))return false;skill.habilitada=true;return !detCosechaCierre({...s,alive:false},{result:'victory'})&&!detCosechaCierre({...s,location:'Agua'},{result:'victory'})&&!detCosechaCierre(s,{result:'escape'})&&detCosechaCierre(s,b)&&s.detInventario.recursos['Saco de Cereal']===1&&!detCosechaCierre(s,b)&&s.detInventario.recursos['Saco de Cereal']===1}finally{skill.habilitada=flag;selected=previo}});
await probe('det-recoleccion-gates',()=>{const previo=selected;const recolectora=races.flatMap(r=>r.items).find(i=>i.id==='HUM-075');const skill=recolectora.habilidadesDET.habilidades.find(x=>x.nombre==='Recolección'),flag=skill.habilitada;try{selected=recolectora;const s={alive:true,id:'HUM-075',location:'Tierra',nav:{ubicado:'fixture-camino'}},b={result:'victory'};skill.habilitada=false;if(detRecoleccionCierre(s,b,()=>{throw Error('RNG deshabilitado')}))return false;skill.habilitada=true;return detRecoleccionCierre(s,b,()=>0)==='Hierba'&&s.detInventario.recursos.Hierba===1&&detRecoleccionCierre(s,b,()=>{throw Error('RNG duplicado')})===null&&detRecoleccionCierre({...s,location:'Agua'},{result:'victory'})===null}finally{skill.habilitada=flag;selected=previo}});
await probe('det-skills-203-render',()=>races.every(r=>r.items.every(i=>{renderDetails(r,i);const root=document.querySelector('#detSkills');const d=i.habilidadesDET;return root&&root.querySelectorAll('li').length===(d?.habilidades.length||0)&&(d?d.habilidades.every(s=>s.habilitada===((i.id==='HUM-001'&&s.nombre==='Cosecha')||(i.id==='HUM-075'&&s.nombre==='Recolección')||(['NIN-012','NIN-015','NIN-016','NIN-018','NIN-019','NIN-052'].includes(i.id)&&s.nombre==='Protección fluvial'))&&root.textContent.includes(s.nombre)):root.textContent.includes('pendiente'))})));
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


// Piloto real: navegador nuevo por control, sin compartir almacenamiento entre casos.
async function pilotReal(browser,report){
 const base='http://127.0.0.1:8765/',pilot=base+'?det-piloto-seduccion=1';
 async function loaded(page,url){await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>races.flatMap(r=>r.items).length===203);}
 async function seed(page){await page.evaluate(()=>localStorage.setItem(ADVENTURE_KEY,JSON.stringify({id:'HUM-004',location:'Tierra',alive:true})));await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});}
 async function check(name,fn){const page=await browser.newPage({viewport:{width:390,height:844}});try{await fn(page);report.push({name,passed:true});}catch(e){report.push({name,passed:false,error:String(e)});await page.screenshot({path:'rm-browser-evidence/'+name+'-failure.png'}).catch(()=>{});}finally{await page.close();}}
 await check('det-seduccion-piloto-real-opt-in-estricto',async page=>{
  for(const url of [base,base+'?det-piloto-seduccion=0',base+'?det-piloto-seduccion=1&det-piloto-seduccion=1']){
   await loaded(page,url);assert.equal(await page.evaluate(()=>DET_SEDUCCION_ACTIVACION_CERTIFICADA===false&&DET_SEDUCCION_PILOTO_AUTORIZADO===true&&DET_SEDUCCION_PILOTO_ACTIVO===false&&ADVENTURE_KEY==='mythos.activeAdventure.v1'),true);assert.equal(await page.locator('#detPilotSeduccionBanner').isVisible(),false);
  }
  await loaded(page,pilot);assert.equal(await page.evaluate(()=>DET_SEDUCCION_PILOTO_ACTIVO===true&&ADVENTURE_KEY==='mythos.activeAdventure.detSeduccionPiloto.v1'),true);assert.equal(await page.locator('#detPilotSeduccionBanner').isVisible(),true);
 });
 await check('det-seduccion-piloto-real-aislamiento-y-salida',async page=>{
  await loaded(page,base);await seed(page);const normal=await page.evaluate(()=>localStorage.getItem(ADVENTURE_KEY));
  await loaded(page,pilot);assert.equal(await page.evaluate(()=>shiaState()===null),true);assert.equal(await page.evaluate(()=>localStorage.getItem(DET_ADVENTURE_NORMAL_KEY)),normal);
  await page.evaluate(()=>localStorage.setItem(ADVENTURE_KEY,JSON.stringify({id:'HUM-001',location:'Tierra',alive:true})));await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});
  const datos=await page.evaluate(()=>({id:shiaState().id,normal:localStorage.getItem(DET_ADVENTURE_NORMAL_KEY),piloto:localStorage.getItem(DET_ADVENTURE_PILOTO_KEY)}));assert.equal(datos.id,'HUM-001');assert.equal(datos.normal,normal);
  await page.locator('#detPilotSeduccionExit').click();await page.waitForURL(base);await page.locator('#adventureScreen').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>!DET_SEDUCCION_PILOTO_ACTIVO&&shiaState().id==='HUM-004'),true);assert.equal(await page.evaluate(()=>localStorage.getItem(DET_ADVENTURE_PILOTO_KEY)),datos.piloto);assert.equal(await page.locator('#detPilotSeduccionBanner').isVisible(),false);
 });
 await check('det-seduccion-piloto-real-lista-blanca',async page=>{
  await loaded(page,pilot);assert.equal(await page.evaluate(()=>{const all=races.flatMap(r=>r.items),sed=i=>i?.habilidadesDET?.habilidades?.find(h=>h.nombre==='Seducción'),canto=i=>i?.habilidadesDET?.habilidades?.find(h=>h.nombre==='Canto hipnótico');const before=JSON.stringify(all),activos=all.filter(i=>sed(detPerfilSeduccionPiloto(i))?.habilitada===true).map(i=>i.id);const clon=JSON.parse(JSON.stringify(all.find(i=>i.id===DET_SEDUCCION_PILOTO_IDS[0])));sed(clon).habilitada=true;return activos.length===13&&DET_SEDUCCION_PILOTO_IDS.every(id=>activos.includes(id))&&sed(detPerfilSeduccionPiloto(clon)).habilitada===false&&all.every(i=>canto(detPerfilSeduccionPiloto(i))?.habilitada!==true)&&JSON.stringify(all)===before;}),true);
 });
 await check('det-seduccion-piloto-real-inicio-13-bidireccional',async page=>{
  await loaded(page,pilot);await seed(page);assert.equal(await page.evaluate(()=>{const all=races.flatMap(r=>r.items),male=all.find(i=>i.id==='HUM-001'),base=shiaState(),previo=selected,rand=Math.random;let ok=0;try{for(const id of DET_SEDUCCION_PILOTO_IDS){const n=all.find(i=>i.id===id);for(const lado of ['jugador','rival']){const j=lado==='jugador'?male:n,r=lado==='jugador'?n:male,opuesto=lado==='jugador'?'rival':'jugador';selected=j;const s=JSON.parse(JSON.stringify(base));s.id=j.id;s.vigorActual=10;s.detEnergia={max:2*j.estadisticasV23.VG,actual:3};const e={id:r.id,stock:{},detTerritorio:{fuente:null},conduct:{phase:'combatPending',initiator:'player'},initialVigor:5};s.perception.encounter=e;let draws=0;Math.random=()=>{draws++;return 0};const b=battleInit(s,e,r),p=100;if(draws!==0||b.detSeduccion.version!==2||b.detSeduccion[lado].acciones!==1||b.detSeduccion[lado].probabilidad!==p||b.detSeduccion[opuesto].acciones!==0)return false;Math.random=()=>{throw Error('Sorteo repetido en piloto')};if(battleInit(s,e,r)!==b)return false;ok++;}}return ok===26&&all.filter(i=>i.habilidadesDET?.habilidades?.some(h=>h.nombre==='Seducción'&&h.habilitada===true)).length===0}finally{selected=previo;Math.random=rand}}),true);
 });
 await check('det-seduccion-piloto-real-accion-y-persistencia',async page=>{
  await loaded(page,pilot);await seed(page);
  assert.equal(await page.evaluate(()=>{const s=shiaState(),r=races.flatMap(x=>x.items).find(i=>i.id==='NIN-012'),old=Math.random;const e={id:r.id,stock:{},detTerritorio:{fuente:null,alcanzable:false,barrera:false,compatible:false},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Normal'},initialVigor:5};s.perception.encounter=e;s.detEnergia={max:2*selected.estadisticasV23.VG,actual:3};try{Math.random=()=>0;const b=battleInit(s,e,r);return b.detSeduccion.jugador.acciones===1&&s.detEnergia.actual===3}finally{Math.random=old}}),true);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});assert.equal(await page.evaluate(()=>shiaState().perception.encounter.battle.detSeduccion.jugador.acciones),1);
  assert.equal(await page.evaluate(()=>{const hit=battleHit,ret=rivalRetreatChance,rand=Math.random;try{battleHit=()=>0;rivalRetreatChance=()=>0;Math.random=()=>.99;battleTurn('wait');const s=shiaState(),b=s.perception.encounter.battle;return b.detSeduccion.jugador.acciones===1&&s.detEnergia.actual===4&&b.log.includes('recuperado energía')}finally{battleHit=hit;rivalRetreatChance=ret;Math.random=rand}}),true);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});assert.equal(await page.evaluate(()=>shiaState().perception.encounter.battle.detSeduccion.jugador.acciones),1);
 });

 await check('det-seduccion-piloto-real-interfaz-y-estado-visible',async page=>{
  for(const url of [base,pilot]){
   await loaded(page,url);
   await page.evaluate(()=>localStorage.setItem(ADVENTURE_KEY,JSON.stringify({id:'NIN-052',location:'Agua',alive:true})));
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});
   assert.equal(await page.evaluate(()=>{const s=shiaState(),r=races.flatMap(x=>x.items).find(i=>i.id==='HUM-001'),rand=Math.random;const e={id:r.id,stock:{},detTerritorio:{fuente:null,alcanzable:false,barrera:false,compatible:false},conduct:{phase:'combatPending',initiator:'rival',temperament:'Neutral',emotion:'Normal'},initialVigor:5};s.perception.encounter=e;s.detEnergia={max:2*selected.estadisticasV23.VG,actual:3};try{Math.random=()=>0;const b=battleInit(s,e,r);return b.detSeduccion.rival.acciones===(DET_SEDUCCION_PILOTO_ACTIVO?1:0)&&selected.id==='NIN-052'}finally{Math.random=rand}}),true);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});
   const panel=page.locator('#encounterPanel'),skills=panel.locator('details').filter({hasText:'Habilidades especiales'});
   await skills.locator('summary').click();
   await skills.getByText(url===pilot?'Seducción · Pasiva en piloto; permanente frente a género opuesto':'Seducción · No disponible',{exact:true}).waitFor({state:'visible'});
   await skills.getByText('Canto hipnótico · No disponible',{exact:true}).waitFor({state:'visible'});
   assert.equal(await skills.getByRole('button',{name:/Usar Seducción/}).count(),0);
   const status=panel.getByText(/ · Seducido$/);
   if(url===base){assert.equal(await status.count(),0);continue;}
   await status.waitFor({state:'visible'});
   await page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.combatField img')];return imgs.length===2&&imgs.every(i=>i.complete&&i.naturalWidth>0&&i.naturalHeight>0)},null,{timeout:45000});
   await page.screenshot({path:'rm-browser-evidence/det-seduccion-piloto-estado-inicial.png',fullPage:true});
   await page.evaluate(()=>{window.__detUiRand=Math.random;window.__detUiHit=battleHit;window.__detUiRet=rivalRetreatChance;Math.random=()=>.99;battleHit=()=>0;rivalRetreatChance=()=>0;});
   try{await panel.getByRole('button',{name:'Esperar (Vigor +1)',exact:true}).click();}finally{await page.evaluate(()=>{Math.random=window.__detUiRand;battleHit=window.__detUiHit;rivalRetreatChance=window.__detUiRet;});}
   await panel.getByText(/está seducido y no puede atacar/).waitFor({state:'visible'});
   assert.equal(await status.count(),1);assert.equal(await page.evaluate(()=>shiaState().perception.encounter.battle.detSeduccion.rival.acciones),1);
   await page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.combatField img')];return imgs.length===2&&imgs.every(i=>i.complete&&i.naturalWidth>0&&i.naturalHeight>0)},null,{timeout:45000});
   await page.screenshot({path:'rm-browser-evidence/det-seduccion-piloto-estado-persistente.png',fullPage:true});
  }
 });


 await check('det-seduccion-piloto-escenario-bilateral',async page=>{
  await loaded(page,pilot);await seed(page);
  for(const lado of ['jugador','rival']){
   const id=lado==='jugador'?'HUM-001':'NIN-012';
   const rival=lado==='jugador'?'NIN-012':'HUM-001';
   await page.evaluate(({id,rival,lado})=>{localStorage.setItem(ADVENTURE_KEY,JSON.stringify({id,location:'Tierra',alive:true}));},{id,rival,lado});
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});
   assert.equal(await page.evaluate(({rival,lado})=>{const s=shiaState(),r=races.flatMap(x=>x.items).find(i=>i.id===rival),rand=Math.random;const e={id:r.id,stock:{},detTerritorio:{fuente:null,alcanzable:false,barrera:false,compatible:false},conduct:{phase:'combatPending',initiator:lado==='jugador'?'player':'rival',temperament:'Neutral',emotion:'Normal'},initialVigor:5};s.perception.encounter=e;s.detEnergia={max:2*selected.estadisticasV23.VG,actual:3};try{Math.random=()=>0;const b=battleInit(s,e,r);return b.detSeduccion[lado].acciones===1}finally{Math.random=rand}},{rival,lado}),true);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});
   const field=page.locator('.combatField'),cls=lado==='jugador'?'.combatPlayer':'.combatEnemy',opuesto=lado==='jugador'?'.combatEnemy':'.combatPlayer';
   const badge=field.locator(cls+' figcaption [data-det-estado="seducido"]');
   await badge.waitFor({state:'visible'});assert.equal(await badge.textContent(),'Seducido');assert.equal(await field.locator(opuesto+' [data-det-estado]').count(),0);
   assert.equal(await field.locator('[data-det-estado="seducido"]').count(),1);
   await page.evaluate(()=>{window.__detUiRand=Math.random;window.__detUiHit=battleHit;window.__detUiRet=rivalRetreatChance;Math.random=()=>.99;battleHit=()=>0;rivalRetreatChance=()=>0;});
   try{await page.locator('#encounterPanel').getByRole('button',{name:'Esperar (Vigor +1)',exact:true}).click();}finally{await page.evaluate(()=>{Math.random=window.__detUiRand;battleHit=window.__detUiHit;rivalRetreatChance=window.__detUiRet;});}
   assert.equal(await field.locator('[data-det-estado]').count(),1);assert.equal(await page.evaluate(lado=>shiaState().perception.encounter.battle.detSeduccion[lado].acciones,lado),1);
  }
 });

 // V1.01.73 — diez enfrentamientos de motor y no solamente fórmulas.
 for(const [id,masculino] of [['HUM-001',true],['CEN-001',true],['SAT-001',true],['AMA-001',false],['HUM-067',false]]){
  for(const lado of ['jugador','rival'])await check('det-seduccion-v2-'+id+'-nayade-'+lado,async page=>{
   await loaded(page,pilot);
   const j=lado==='jugador'?'NIN-012':id,r=lado==='jugador'?id:'NIN-012';
   await page.evaluate(({j})=>{localStorage.setItem(ADVENTURE_KEY,JSON.stringify({id:j,location:'Tierra',alive:true}))},{j});
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});
   assert.equal(await page.evaluate(({r,lado,masculino})=>{
    const s=shiaState(),item=races.flatMap(x=>x.items).find(i=>i.id===r);
    const e={id:r,stock:{},detTerritorio:{fuente:null},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Alerta'},initialVigor:10};
    s.perception.encounter=e;s.vigorActual=10;s.vigorMax=10;s.detEnergia={max:2*selected.estadisticasV23.VG,actual:8};
    const hit=battleHit,ret=rivalRetreatChance,rand=Math.random,injury=makeInjury;
    try{
     Math.random=()=>{throw Error('Seducción no puede sortear')};
     const b=battleInit(s,e,item),objetivo=lado==='jugador'?'rival':'jugador';
     if(detSeduccionPermanenteActiva(b,objetivo)!==masculino||b.detSeduccion.version!==2||e.conduct.emotion!=='Alerta')return false;
     b.enemyVigor=10;b.enemyMax=10;b.detEnergia.actual=8;
     localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));
     Math.random=()=>.99;battleHit=()=>.25;rivalRetreatChance=()=>0;makeInjury=()=>null;
     for(let i=0;i<3;i++){
      const antes=shiaState(),old=antes.perception.encounter.battle;
      if(masculino&&lado==='rival'){
       battleTurn('attack'); // La acción ofensiva inválida no cambia turno ni energía.
       const intento=shiaState();if(intento.perception.encounter.battle.round!==old.round||intento.detEnergia.actual!==antes.detEnergia.actual)return false;
       battleTurn('wait');
      }else battleTurn('attack');
      const despues=shiaState(),nuevo=despues.perception.encounter.battle;
      if(detSeduccionPermanenteActiva(nuevo,objetivo)!==masculino||nuevo.round!==old.round+1)return false;
      if(masculino&&lado==='jugador'&&(despues.vigorActual!==antes.vigorActual||nuevo.enemyVigor>=old.enemyVigor||nuevo.detEnergia.actual!==old.detEnergia.actual))return false;
      if(masculino&&lado==='rival'&&(nuevo.enemyVigor!==old.enemyVigor||despues.vigorActual>=antes.vigorActual))return false;
      if(!masculino&&(nuevo.enemyVigor>=old.enemyVigor||despues.vigorActual>=antes.vigorActual))return false;
     }return true;
    }finally{battleHit=hit;rivalRetreatChance=ret;Math.random=rand;makeInjury=injury}
   },{r,lado,masculino}),true);
  });
 }
 await check('det-seduccion-v2-boton-reencarnacion-nayade-rio',async page=>{
  for(const url of [base,pilot]){
   await loaded(page,url);
   await page.getByRole('button',{name:'Prueba: Náyade del Río',exact:true}).click();
   assert.equal(await page.evaluate(()=>selected.id),'NIN-012');
   assert.equal(await page.locator('#startAdventure').isEnabled(),true);
   assert.equal(await page.locator('#variant').textContent(),'Náyade del Río');
   await page.getByRole('button',{name:'Iniciar aventura',exact:true}).click();
   await page.locator('#adventureScreen').waitFor({state:'visible'});
   assert.equal(await page.evaluate(()=>shiaState().id),'NIN-012');
   assert.equal(await page.evaluate(()=>shiaState().alive),true);
   assert.equal(await page.evaluate(()=>['Tierra','Agua'].includes(shiaState().location)),true);
  }
 });
 await check('det-seduccion-v2-dialogo-real-y-sin-recompensas',async page=>{
  await loaded(page,pilot);
  await page.evaluate(()=>localStorage.setItem(ADVENTURE_KEY,JSON.stringify({id:'NIN-012',location:'Tierra',alive:true})));
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventureScreen').waitFor({state:'visible'});
  await page.evaluate(()=>{const s=shiaState(),r=races.flatMap(x=>x.items).find(i=>i.id==='HUM-001');s.perception.encounter={id:r.id,stock:{},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Normal'},initialVigor:5};localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));renderPerception(s)});
  const antes=await page.evaluate(()=>{const s=shiaState();return {vigor:s.detEnergia.actual,bag:s.shia?.bag,history:s.combatHistory}});
  await page.locator('#encounterPanel').getByRole('button',{name:'Dialogar (100 %)',exact:true}).click();
  const despues=await page.evaluate(()=>{const s=shiaState();return {enc:s.perception.encounter,msg:s.perception.message,vigor:s.detEnergia.actual,bag:s.shia?.bag,history:s.combatHistory}});
  assert.equal(despues.enc,null);assert.match(despues.msg,/Diálogo exitoso/);assert.equal(despues.vigor,antes.vigor);assert.deepEqual(despues.bag,antes.bag);assert.deepEqual(despues.history,antes.history);
  assert.equal(await page.evaluate(()=>detDialogarSeduccion()),false);
 });
 await check('det-seduccion-v2-migracion-y-cambio-de-identidad',async page=>{
  await loaded(page,pilot);await seed(page);
  assert.equal(await page.evaluate(()=>{
   const all=races.flatMap(r=>r.items),n=all.find(i=>i.id==='NIN-012'),m=all.find(i=>i.id==='HUM-001'),f=all.find(i=>i.id==='AMA-004'),prev=selected,rand=Math.random;
   const s=shiaState(),e={id:n.id,stock:{},conduct:{phase:'combatPending',emotion:'Alerta'},detTerritorio:{fuente:null}};
   s.vigorActual=8;s.id=m.id;s.perception.encounter=e;selected=m;
   e.battle={round:4,enemyVigor:7,enemyMax:7,detSeduccion:{version:1,inicializada:true,jugador:{evaluada:true,acciones:0},rival:{evaluada:true,acciones:0}},detEnergia:{max:2*n.estadisticasV23.VG,actual:3}};
   try{
    Math.random=()=>{throw Error('Migración y sustitución no sortean')};
    const b=battleInit(s,e,n);if(!detSeduccionPermanenteActiva(b,'jugador'))return false;
    const recarga=JSON.parse(JSON.stringify(s));if(!detSeduccionPermanenteActiva(battleInit(recarga,recarga.perception.encounter,n),'jugador'))return false;
    selected=f;s.id=f.id;if(detSeduccionPermanenteActiva(battleInit(s,e,n),'jugador'))return false;
    selected=m;s.id=m.id;if(!detSeduccionPermanenteActiva(battleInit(s,e,n),'jugador'))return false;
    e.id=f.id;if(detSeduccionPermanenteActiva(battleInit(s,e,f),'jugador')||e.conduct.emotion!=='Alerta')return false;
    return true;
   }finally{selected=prev;Math.random=rand}
  }),true)
 });

}

async function versionedSprites(browser,report){
const rows=[{"id":"HUM-050","key":"Humano_Canibal","view":"frontal","index":0,"candidate":"1BdUREYRGAVKwUF2Qyr7sYFPItKrX0GKz"},{"id":"HUM-050","key":"Humano_Canibal","view":"espalda","index":1,"candidate":"13CsquDc8T5EQVAgMDRLGN0ArFgqJqZyv"},{"id":"HUM-051","key":"Humano_Minotauro","view":"frontal","index":0,"candidate":"1052DOd0F5r4X68KGQLGxA9WvvaLq1CPq"},{"id":"HUM-051","key":"Humano_Minotauro","view":"espalda","index":1,"candidate":"1LQZAoCxGWMro7jAvoxF-eOYIMhbyzksK"},{"id":"HUM-052","key":"Humano_Minotauro_Hacha","view":"frontal","index":0,"candidate":"1E1xXK70R3o1a2uYiONc0P9Svta32XeUz"},{"id":"HUM-052","key":"Humano_Minotauro_Hacha","view":"espalda","index":1,"candidate":"1uqg_oE1NEPDAnZE6Z_D5UCl86w6trX5K"},{"id":"HUM-053","key":"Humano_Campeon_Bronce","view":"frontal","index":0,"candidate":"17O0DpdVqiKgdnZquuMwxU3qOroFCcWDv"},{"id":"HUM-053","key":"Humano_Campeon_Bronce","view":"espalda","index":1,"candidate":"1f1s1GF35FzSD4USnX_l9Fxe8n72cREe9"},{"id":"HUM-054","key":"Humano_Auriga","view":"frontal","index":0,"candidate":"12sH5O3gRRPPG9d8jLWFuzVQeGMVGa0Ys"},{"id":"HUM-054","key":"Humano_Auriga","view":"espalda","index":1,"candidate":"1-pF-pkdlFSZVkkVGLebfW08XIPgtgrYL"},{"id":"HUM-055","key":"Humano_Domador","view":"espalda","index":1,"candidate":"1iIZhdO9ng6tStA1Mi9GpUY3g0COjJjYP"},{"id":"HUM-056","key":"Humano_Sacerdote_Eleusino","view":"frontal","index":0,"candidate":"1eOB6fpt9yr3DSIThfUU0j5jKapyxGK2H"},{"id":"HUM-056","key":"Humano_Sacerdote_Eleusino","view":"espalda","index":1,"candidate":"1UPiQZ3u5uY5-yqPP4IaYu8Bzu-MPXNlm"},{"id":"HUM-057","key":"Humano_Rey_Eleusino","view":"frontal","index":0,"candidate":"1w6kaUU32Og1XTsMMjompjTW_A6inLZvl"},{"id":"HUM-057","key":"Humano_Rey_Eleusino","view":"espalda","index":1,"candidate":"1mWa1PuUBuno3NaXfqDnfSyF4-UE2OUDc"},{"id":"HUM-058","key":"Humano_Daduco","view":"frontal","index":0,"candidate":"16P6dPrbViMl4KcaA6GQ_oE7gdnvyQwMh"},{"id":"HUM-058","key":"Humano_Daduco","view":"espalda","index":1,"candidate":"1jeIPPcbUCBokiSb55kf4G4v8f1UkAZoK"},{"id":"HUM-059","key":"Humana_Oraculo_Hecate","view":"frontal","index":0,"candidate":"17qaPW2tmj6IC3Z-0Ja0JZIhUZLRXbMVh"},{"id":"HUM-059","key":"Humana_Oraculo_Hecate","view":"espalda","index":1,"candidate":"14ZH_W5nNvrZxPxT4cKOu-gYMPCUerJEN"},{"id":"HUM-060","key":"Humana_Nigromante","view":"frontal","index":0,"candidate":"1T5una4nONvXw4bkcQtXGQ5O-eRzxEqYy"},{"id":"HUM-060","key":"Humana_Nigromante","view":"espalda","index":1,"candidate":"1PFpNFuGonAP9Ze9_6UnGUeg-6f07Odz2"},{"id":"HUM-061","key":"Humana_Hechicera","view":"frontal","index":0,"candidate":"1scf-GXqMEjCL_SB57KqFsofn6sMQotCR"},{"id":"HUM-061","key":"Humana_Hechicera","view":"espalda","index":1,"candidate":"1_cHAPlHMaJPmnjs5X3EAY0nWCQSl_D3V"},{"id":"HUM-062","key":"Humana_Hechicera_Perro","view":"frontal","index":0,"candidate":"1erKLQ-Yuan93vVP-3t7pGRj4zJ6xRA1v"},{"id":"HUM-062","key":"Humana_Hechicera_Perro","view":"espalda","index":1,"candidate":"1-srPh1oE-tw3KxTwZB2Y8Wt3NVMQphcD"},{"id":"HUM-063","key":"Humana_Bailarina_Hecate","view":"frontal","index":0,"candidate":"1N2U-o-fRzQ5KsNMnbJ_z74IEiu8sFF9L"},{"id":"HUM-063","key":"Humana_Bailarina_Hecate","view":"espalda","index":1,"candidate":"126qdWhODXO_LhlR_ekOGESDOysyfU02e"},{"id":"HUM-064","key":"Humana_Princesa_Guerrera","view":"frontal","index":0,"candidate":"18Ek8KWhA_0vczoOIxD_eRXVbvGhHeKdT"},{"id":"HUM-064","key":"Humana_Princesa_Guerrera","view":"espalda","index":1,"candidate":"1jkK3RJmWI4c7P1OPquvVQMosY8ja05TW"},{"id":"HUM-066","key":"Humana_Oraculo","view":"frontal","index":0,"candidate":"1g3OS1xd7W-O7hiAFZKhPFG5-ShQv7W0F"},{"id":"HUM-066","key":"Humana_Oraculo","view":"espalda","index":1,"candidate":"1LI27bVXNnhdakQ6aYSGRCzj6bay9w0xj"},{"id":"HUM-067","key":"Humana_AmaCasa","view":"frontal","index":0,"candidate":"1R3QLq9JOenIsMxTyN8sNwxuedylZu0jz"},{"id":"HUM-067","key":"Humana_AmaCasa","view":"espalda","index":1,"candidate":"1paICvg4EXMB7oDxcIMHhpKbj0tnU8HkK"},{"id":"HUM-068","key":"Humana_Tabernera","view":"frontal","index":0,"candidate":"1832n_-ObUEAKoCOjpR-lg3pYlaPIwN4Y"},{"id":"HUM-068","key":"Humana_Tabernera","view":"espalda","index":1,"candidate":"1_C5C5fEcK5Ik6OdsC-U4iTAHmnqw4OXu"},{"id":"HUM-069","key":"Humana_Sacerdotisa","view":"frontal","index":0,"candidate":"1eLnsnwqzw9l72SiqnqjYqqFZHFrnNJ8u"},{"id":"HUM-069","key":"Humana_Sacerdotisa","view":"espalda","index":1,"candidate":"19l3LV6N8jNbwdgpXHgGBcqszbpbxSItp"},{"id":"HUM-070","key":"Humana_Hetaira","view":"frontal","index":0,"candidate":"1zeWH69manRtGoTbGF4J0RCJJROzrUS5c"},{"id":"HUM-070","key":"Humana_Hetaira","view":"espalda","index":1,"candidate":"1UNKpeoPnlnbCkCuz21vshqjnW4Ac5Iu5"},{"id":"HUM-071","key":"Humana_Bailarina","view":"frontal","index":0,"candidate":"1G-py7BWxUL2H0lMq20xwACbozUhcovu8"},{"id":"HUM-071","key":"Humana_Bailarina","view":"espalda","index":1,"candidate":"1jZFXPHVQAlEVyXOZPxIm9b4PFMju_fW_"},{"id":"HUM-072","key":"Humana_Cazadora","view":"frontal","index":0,"candidate":"1GEXE6EdD9BcJn-cQPMDB-vkDdckqJuex"},{"id":"HUM-072","key":"Humana_Cazadora","view":"espalda","index":1,"candidate":"1o9wWMsUmJ1P8xFvZA5SA7ALt_Tfc9oFk"},{"id":"HUM-075","key":"Humana_Recolectora","view":"frontal","index":0,"candidate":"1HIlnELoWeCwmsDkworrP5U09MXt26njO"},{"id":"HUM-076","key":"Humana_Aristocrata","view":"frontal","index":0,"candidate":"1_U8ODB8h-LrCdDt5IrysRMhyTbF3J698"},{"id":"HUM-076","key":"Humana_Aristocrata","view":"espalda","index":1,"candidate":"19Tp5ENokgHd9zpivn8-oaxCLeNRYqS2s"},{"id":"HUM-077","key":"Humana_Princesa","view":"frontal","index":0,"candidate":"1OoWs3kKdRP8caQMIISk8-nSOg2-Jrt7c"},{"id":"HUM-077","key":"Humana_Princesa","view":"espalda","index":1,"candidate":"1xnVoBrxWJpJ5oqnfJOA-hbU0OEac4WUu"},{"id":"HUM-079","key":"Humano_Semidios_Hermes_Luchadora","view":"frontal","index":0,"candidate":"1A3WAIBiLX6dhAxDTQS52C9Winm7YKIHN"},{"id":"HUM-079","key":"Humano_Semidios_Hermes_Luchadora","view":"espalda","index":1,"candidate":"1vIhDYM0v4uzvbmpNQK6UXzktB4ZEMyg7"},{"id":"HUM-080","key":"Humano_Semidios_Hermes_Mensajero","view":"frontal","index":0,"candidate":"1ugqD5d9UmTU8aXvdsvUWALELPGqthljw"},{"id":"HUM-080","key":"Humano_Semidios_Hermes_Mensajero","view":"espalda","index":1,"candidate":"1AWCzX234WxCo0Jy-zU2CLLp-V_ZxMfz_"},{"id":"HUM-082","key":"Humano_Semidios_Heroe_Poseidon","view":"frontal","index":0,"candidate":"1qLu2pFOUUlZ69PqmkBDwDmFVhvlrqg78"},{"id":"HUM-082","key":"Humano_Semidios_Heroe_Poseidon","view":"espalda","index":1,"candidate":"1ZwkYo4chb0GJyD-1di7JAkbNVx5bB5bE"},{"id":"HUM-084","key":"Humano_Loto","view":"frontal","index":0,"candidate":"1BnJJ0ccXNTcPZY0rH6QX7gpQ97Xv5-U7"},{"id":"HUM-084","key":"Humano_Loto","view":"espalda","index":1,"candidate":"1Z3dHbpV1_JPttwYGIXrNOiA5VCLIIKl4"},{"id":"HUM-085","key":"Humana_Semidios_Hechicera_Perro","view":"frontal","index":0,"candidate":"18b6iuUhpbZz8sSv1A_onG-yvX0FDFvgD"},{"id":"HUM-085","key":"Humana_Semidios_Hechicera_Perro","view":"espalda","index":1,"candidate":"117fPvmFPySMKARcfMGam5RhFbHnda7hj"},{"id":"HUM-086","key":"Humana_Semidios_Hechicera","view":"frontal","index":0,"candidate":"1bBX7yiMsIG6kVjgtBHEIR6_EPIYQyhgG"},{"id":"HUM-086","key":"Humana_Semidios_Hechicera","view":"espalda","index":1,"candidate":"13tusg0cxdXCCelRGGSjiBfh4rgfsGCAq"},{"id":"HUM-087","key":"Humana_Semidios_Belleza","view":"frontal","index":0,"candidate":"1K9EBkja5wFcTotqhiwEzZt06Pu20tddJ"},{"id":"HUM-087","key":"Humana_Semidios_Belleza","view":"espalda","index":1,"candidate":"1p92YXMBCuGukkjN4IhsKR0GfFeSCIOGG"},{"id":"HUM-088","key":"Humana_Semidios_Cazadora","view":"frontal","index":0,"candidate":"1KSmvEgKyb2mufASSs3cfUMjCe8kO5W7k"},{"id":"HUM-088","key":"Humana_Semidios_Cazadora","view":"espalda","index":1,"candidate":"1qaBEvnRGT1dOzRH6RmnVOPDzTPJWGQg7"},{"id":"HUM-089","key":"Humana_Semidios_Guerrera","view":"frontal","index":0,"candidate":"1ocm156ut175u7E5S5rW2_eQLwkf-ICPQ"},{"id":"HUM-089","key":"Humana_Semidios_Guerrera","view":"espalda","index":1,"candidate":"1wJN4vkf58E3E93_o9E4OXZ300e9V9a-q"},{"id":"HUM-090","key":"Humana_Semidios","view":"frontal","index":0,"candidate":"1emBQgINcWBSE2sHosIVo9sROSyeFGi85"},{"id":"HUM-090","key":"Humana_Semidios","view":"espalda","index":1,"candidate":"1WHecXKA2kyFjk7AQfWkuETwvHT57hkzp"},{"id":"NIN-055","key":"Ninfa_Loto","view":"frontal","index":0,"candidate":"1JNIjSGszBsa430Ojozo99qq4U_hv7KRB"},{"id":"NIN-055","key":"Ninfa_Loto","view":"espalda","index":1,"candidate":"1WmTrZR51DOp9xSn48Z8B5gWiowiCN3iS"},{"id":"GIG-004","key":"Semigigante_Salvaje","view":"frontal","index":0,"candidate":"1SYhGMaFZ4RyV0yHGAfjedvXLg9ccBFnx"},{"id":"GIG-004","key":"Semigigante_Salvaje","view":"espalda","index":1,"candidate":"1V1lMLvcPyrQMiTkjR3NIl_RNMY-puPrW"},{"id":"GIG-005","key":"Semigiganta_Salvaje","view":"frontal","index":0,"candidate":"12RlP6uWCNCrj3CKZ1zqklC1hlPyaIZxz"},{"id":"GIG-005","key":"Semigiganta_Salvaje","view":"espalda","index":1,"candidate":"1v8JRbiYbegEuSDwngIaKgtqtxeC7pnD6"},{"id":"GIG-006","key":"Semigigante_Ladron","view":"frontal","index":0,"candidate":"1ore4avTYwPYqjsqKquds0aQMH0MpMFN_"},{"id":"GIG-006","key":"Semigigante_Ladron","view":"espalda","index":1,"candidate":"1m5WUg5SvQI4KKDpd4wCvke6IGEqD-Hwt"},{"id":"TET-001","key":"Tetraphalmo_Nomada","view":"frontal","index":0,"candidate":"1-dx3E84o_R272JGMhCR2-6SgA_bdJ8oo"},{"id":"TET-001","key":"Tetraphalmo_Nomada","view":"espalda","index":1,"candidate":"1dgPTaHY1L1d084kzofgR-PfbOqiTOxBP"},{"id":"CIN-001","key":"Cinocefalo_Cazador","view":"frontal","index":0,"candidate":"11QxrAhoWJqTfYKiedSjM6RS63E3OqbkT"},{"id":"CIN-001","key":"Cinocefalo_Cazador","view":"espalda","index":1,"candidate":"1AQqGe1CTx0negLMUt3jTQk9ID5iFsG8c"},{"id":"AGR-001","key":"Agripiano_Cazador","view":"frontal","index":0,"candidate":"1kdpVMvhjab1xYDaN7cUKAX5Jho2CHOwS"},{"id":"AGR-001","key":"Agripiano_Cazador","view":"espalda","index":1,"candidate":"1N9_jOOZe3B-R2NcxvypSaASSRQgpf7os"},{"id":"ARI-001","key":"Arimaspo_Cazador","view":"frontal","index":0,"candidate":"1x5iYfXNQw-pz-eOW2Nd3qodG3n7JsALG"},{"id":"ARI-001","key":"Arimaspo_Cazador","view":"espalda","index":1,"candidate":"14ZM-WQt2-QvMKLgj7FAJM7hE_XHLGAAk"}];
const page=await browser.newPage({viewport:{width:800,height:900}});
try{
await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>!document.querySelector('#roll').disabled);
for(const row of rows){
const name='rmvg-'+row.id+'-'+row.view;
const diagnostics=[];
let sources=[];
const relevant=url=>sources.some(source=>url===source);
const onRequest=req=>{if(relevant(req.url()))diagnostics.push({event:'request',url:req.url()})};
const onResponse=res=>{if(relevant(res.url()))diagnostics.push({event:'response',url:res.url(),status:res.status()})};
const onFailure=req=>{if(relevant(req.url()))diagnostics.push({event:'requestfailed',url:req.url(),error:req.failure()?.errorText})};
page.on('request',onRequest);page.on('response',onResponse);page.on('requestfailed',onFailure);
try{
sources=await page.evaluate(r=>spriteSources(r.candidate,'sprites/'+r.key+'_'+r.view+'.png').map(s=>new URL(s,location.href).href),row);
await page.evaluate(r=>{const item=races.flatMap(x=>x.items).find(x=>x.id===r.id);if(!item||item.key!==r.key||DRIVE_SPRITES[r.key][r.index]!==r.candidate||resolveVersionedSprite(item,r.index)!==r.candidate)throw Error('Reference mismatch');document.getElementById('rmvg-probe')?.remove();const panel=document.createElement('div');panel.id='rmvg-probe';panel.style='position:fixed;inset:0;z-index:999999;background:#292b30;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center';const title=document.createElement('h2');title.textContent=item.name+' — '+r.id+' — '+r.view;panel.append(title);const img=document.createElement('img');img.style='width:700px;height:740px;object-fit:contain';panel.append(img);document.body.append(panel);loadSprite(img,resolveVersionedSprite(item,r.index),'sprites/'+r.key+'_'+r.view+'.png');},row);
await page.waitForFunction(()=>{const i=document.querySelector('#rmvg-probe img');return i?.complete&&i.naturalWidth>0&&i.naturalHeight>0},null,{timeout:20000});
const info=await page.locator('#rmvg-probe img').evaluate(i=>({src:i.currentSrc,width:i.naturalWidth,height:i.naturalHeight}));
const versioned=await page.evaluate(r=>RM_CONV_ORIGIN['sprites/'+r.key+'_'+r.view+'.png']?.path||null,row);assert.ok(info.src.includes(versioned||row.candidate),'Unexpected source: '+info.src);
await page.locator('#rmvg-probe').screenshot({path:'rm-browser-evidence/'+name+'.png'});
report.push({name,passed:true,...row,...info,sources,diagnostics});
}catch(e){const image=await page.locator('#rmvg-probe img').evaluate(i=>({src:i.currentSrc,complete:i.complete,width:i.naturalWidth,height:i.naturalHeight}),{},{timeout:1000}).catch(()=>null);report.push({name,passed:false,...row,error:String(e),sources,diagnostics,image});await page.screenshot({path:'rm-browser-evidence/'+name+'-failure.png'}).catch(()=>{});}finally{page.off('request',onRequest);page.off('response',onResponse);page.off('requestfailed',onFailure);}
}
}finally{await page.close()}
}

(async()=>{const browser=await chromium.launch({headless:true});const report=[];try{
for(const [name,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
const page=await browser.newPage({viewport,isMobile:name==='mobile',hasTouch:name==='mobile'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});await page.locator('#roll').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#roll').disabled);await page.locator('#roll').click();await page.waitForFunction(()=>!document.querySelector('#startAdventure').disabled&&!document.querySelector('#startAdventure').hidden);const selected=await page.evaluate(()=>({id:selected.id,eligible:selected.reencarnacionInicial}));assert.equal(selected.eligible,true);assert.ok(catalog.flatMap(r=>r.items).some(i=>i.id===selected.id&&i.reencarnacionInicial));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:'rm-browser-evidence/'+name+'-roll.png',fullPage:true});assert.deepEqual(errors,[]);report.push({name,selected,passed:true});}catch(e){report.push({name,passed:false,error:String(e),errors});await page.screenshot({path:'rm-browser-evidence/'+name+'-failure.png',fullPage:true}).catch(()=>{});}finally{await page.close();}
}await recovery(browser,report);await combat(browser,report);await expanded(browser,report);await pilotReal(browser,report);await naturalAdventures(browser,report);await versionedSprites(browser,report);}finally{await browser.close();fs.writeFileSync('rm-browser-evidence/report.json',JSON.stringify(report,null,2));}console.log(JSON.stringify({total:report.length,passed:report.filter(x=>x.passed).length,failures:report.filter(x=>!x.passed)},null,2));if(report.length!==283||report.some(x=>!x.passed))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});
