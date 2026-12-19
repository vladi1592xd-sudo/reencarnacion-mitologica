const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try {
  for(const portador of ['NIN-012','NIN-001','NIN-025','NIN-040','NIN-057']) for(const [id,male] of (portador==='NIN-057'?[['TRI-001',true],['TRI-005',true],['TRI-004',true],['TRI-002',false],['NIN-013',false]]:[['CEN-003',true],['HUM-001',true],['SAT-001',true],['AMA-001',false],['HUM-067',false]])) for(const lado of ['jugador','rival']){
   const page=await browser.newPage({viewport:{width:390,height:844}});
   await page.route('**/*',r=>{const u=new URL(r.request().url());return u.hostname==='127.0.0.1'?r.continue():r.abort()});
   await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof races!=='undefined'&&races.flatMap(r=>r.items).length===203);
   const j=lado==='jugador'?portador:id,r=lado==='jugador'?id:portador;
   await page.evaluate(({j,location})=>localStorage.setItem(ADVENTURE_KEY,JSON.stringify({id:j,location,alive:true})),{j,location:portador==='NIN-057'?'Agua':'Tierra'});
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#adventureScreen').waitFor({state:'visible'});
   await page.evaluate(r=>{const s=shiaState();s.vigorActual=s.vigorMax/2;
     s.perception.encounter={id:r,origin:'forzado',stock:{},conduct:{phase:'peaceful',initiator:null,temperament:'Neutral',emotion:'Alerta'}};
     localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));renderPerception(s);
   },r);
   const peaceAttack=page.locator('#encounterPanel').getByRole('button',{name:'Atacar',exact:true});
   await peaceAttack.waitFor();
   assert.equal(await peaceAttack.isDisabled(),male&&lado==='rival');
   const peaceDialog=page.getByRole('button',{name:'Dialogar (100 %)',exact:true});
   assert.equal(await peaceDialog.count(),male&&lado==='jugador'?1:0);
   if(male&&lado==='jugador'){assert((await page.locator('#encounterPanel').innerText()).includes('Estado: Seducido'));await peaceDialog.click();assert.equal(await page.evaluate(()=>shiaState().perception.encounter),null)}
   await page.evaluate(r=>{const s=shiaState();s.vigorActual=s.vigorMax/2;
    const e={id:r,origin:'forzado',stock:{},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Alerta'},battle:{round:4,enemyVigor:10,enemyMax:10,injuries:[],log:'Daño anterior',result:null}};
    s.perception.encounter=e;localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));renderPerception(s);},r);
   await page.reload({waitUntil:'domcontentloaded'});
   const atk=page.getByRole('button',{name:'Continuar peleando',exact:true});
   await atk.waitFor();
   const badge=page.locator('.'+(lado==='jugador'?'combatEnemy':'combatPlayer')+' .detCombatStatus');
   assert.equal(await badge.count(),male?1:0);
   const blocked=male&&lado==='rival';
   assert.equal(await atk.isDisabled(),blocked);
   const snap=()=>page.evaluate(()=>{const s=shiaState(),e=s.perception.encounter;return [s.vigorActual,e?.battle?.enemyVigor,e?.battle?.round,e?.conduct?.emotion]});
   const old=await snap();assert.equal(old[2],4);assert.equal(old[3],'Alerta');
   await page.evaluate(()=>{Math.random=()=>.25;battleHit=()=>.25;rivalRetreatChance=()=>0;makeInjury=()=>null;});
   for(let t=0;t<3;t++){
    await (blocked?page.getByRole('button',{name:'Defender',exact:true}):atk).click();
    const now=await snap();
    if(male&&lado==='jugador')assert.equal(now[0],old[0]);
    else assert(now[0]<old[0]);
    if(blocked)assert.equal(now[1],old[1]);
    else assert(now[1]<old[1]);
    assert.equal(now[2],5+t);
    assert.equal(await badge.count(),male?1:0);
   }
   const dialog=page.getByRole('button',{name:'Dialogar (100 %)',exact:true});
   if(male&&lado==='jugador'){
    assert.equal(await dialog.count(),1);await dialog.click();
    const now=await snap();assert.equal(now[0],old[0]);assert.equal(now[2],undefined);
   } else assert.equal(await dialog.count(),0);
   console.log('PASS Chromium',j,r,lado);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
