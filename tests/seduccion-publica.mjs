import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
// Extract actual public functions, without the DOM / unrelated game.
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cat=JSON.parse(fs.readFileSync(new URL('../catalogo.json',import.meta.url),'utf8'));
const pick=(a,b)=>{const i=html.indexOf(a);assert(i>=0);const j=html.indexOf(b,i);assert(j>i);return html.slice(i,j)};
const ids=JSON.parse(html.match(/const SEDUCCION_PUBLICA_IDS=Object.freeze\((\[[^\]]+\])\)/)[1]);
assert.equal(ids.length,56);
assert.deepEqual(ids,cat.flatMap(r=>r.items).filter(i=>i.id.startsWith('NIN-')&&i.id!=='NIN-039').map(i=>i.id));
assert(!ids.includes('NIN-039'));
assert.equal(new Set(ids).size,56);
for(const id of ["NIN-001","NIN-002","NIN-003","NIN-004","NIN-005","NIN-006","NIN-007","NIN-008","NIN-009","NIN-010","NIN-011"]) assert(ids.includes(id));
const ctx=vm.createContext({races:cat,SEDUCCION_PUBLICA_IDS:ids,console,ADVENTURE_KEY:'isolated'});
vm.runInContext(`let saved=null,selected=null,draws=0,hits=0;const localStorage={setItem:(k,v)=>saved=v};const shiaState=()=>JSON.parse(saved);const injuredAttributes=a=>a;const battleReach=()=>true;const battleHit=()=>{hits++;return .25};const rivalRetreatChance=()=>0;const resolveTheft=()=>{};const generateBattleLoot=()=>{};const makeInjury=()=>null;const advanceWorld=()=>{};const renderVigor=()=>{};const renderWorld=()=>{};const renderPerception=()=>{};const closeResident=(s,e,ev)=>{s.lastEvent=ev};const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));Math.random=()=>{draws++;return .99};`,ctx);
vm.runInContext(pick('function detPerfilSeduccionPublica','function battleBar')+pick('function battleTurn','function resolveRivalRetreat'),ctx);
const results=vm.runInContext(`(()=>{const all=races.flatMap(r=>r.items),find=id=>all.find(i=>i.id===id),checks=[];let total=0;
const check=(x,msg)=>{if(!x)throw Error(msg);total++};
const pair=(j,r,old=false)=>{selected=find(j);const rival=find(r),s={id:j,location:'Tierra',alive:true,vigorActual:5,vigorMax:10,world:{minutes:0},perception:{},injuries:[]};const e={id:r,stock:{},conduct:{phase:'combatPending',initiator:'player',temperament:'Neutral',emotion:'Alerta'},initialVigor:10};if(old)e.battle={round:4,enemyVigor:10,enemyMax:10,injuries:[],log:'Anterior',result:null};s.perception.encounter=e;draws=0;const b=battleInit(s,e,rival);check(draws===0,'RNG de activación');localStorage.setItem(ADVENTURE_KEY,JSON.stringify(s));return {s,e,b,rival}};
for(const id of SEDUCCION_PUBLICA_IDS)for(const target of all)for(const lado of ['jugador','rival']){
 const n=find(id),j=lado==='jugador'?target:n,r=lado==='jugador'?n:target;
 const x=detEstadoSeduccionPermanente(detPerfilSeduccionPublica(j),detPerfilSeduccionPublica(r),true),active=target.genero==='Masculino';
 check(x[lado].activo===active,'Identidad '+id+' '+target.id);check(x[lado].probabilidad===(active?100:0),'Probabilidad');check(x[lado==='jugador'?'rival':'jugador'].activo===false,'Otro lado');
}
for(const portador of ['NIN-012','NIN-001','NIN-025','NIN-040','NIN-057']) for(const [id,male] of [['HUM-001',true],['CEN-003',true],['SAT-001',true],['AMA-001',false],['HUM-067',false],['NIN-039',false]])for(const lado of ['jugador','rival']){
 const j=lado==='jugador'?portador:id,r=lado==='jugador'?id:portador,target=lado==='jugador'?'rival':'jugador';
 const peace=pair(j,r,true);delete peace.e.battle;peace.e.conduct.phase='peaceful';localStorage.setItem(ADVENTURE_KEY,JSON.stringify(peace.s));const peaceful=detSeduccionEncuentroPacífico(peace.s,peace.e,selected,peace.rival);check(detSeduccionPermanenteActiva(peaceful,target)===male,'Encuentro antes de atacar');check(detDialogarSeduccionPublica()===(male&&lado==='jugador'),'Diálogo frente a frente');check(shiaState().vigorActual===5,'Diálogo sin recuperar vigor');
 const {b}=pair(j,r,true);check(detSeduccionPermanenteActiva(b,target)===male,'migración');check(b.round===4,'turno anterior');
 for(let t=0;t<3;t++){
  const prev=shiaState();hits=0;
  if(male&&lado==='rival'){battleTurn('attack');check(shiaState().perception.encounter.battle.round===prev.perception.encounter.battle.round,'Ataque seducido inválido');check(hits===0,'RNG daño prohibido');battleTurn('guard');}
  else battleTurn('attack');
  const after=shiaState(),newB=after.perception.encounter.battle;
  check(detSeduccionPermanenteActiva(newB,target)===male,'Persistencia');check(newB.round===prev.perception.encounter.battle.round+1,'Turno');
  if(male&&lado==='jugador'){check(after.vigorActual===prev.vigorActual,'Rival masculino dañó a náyade');check(newB.enemyVigor<prev.perception.encounter.battle.enemyVigor,'Ataque náyade');}
  if(male&&lado==='rival'){check(newB.enemyVigor===prev.perception.encounter.battle.enemyVigor,'Jugador masculino dañó a náyade');check(after.vigorActual<prev.vigorActual,'Ataque rival');}
  if(!male){check(newB.enemyVigor<prev.perception.encounter.battle.enemyVigor,'Ataque género igual');check(after.vigorActual<prev.vigorActual,'Respuesta género igual');}
 }
 if(male&&lado==='jugador'){const count=draws,prev=shiaState();check(detDialogarSeduccionPublica(),'Diálogo');const after=shiaState();check(after.perception.encounter===null,'Cierre');check(after.vigorActual===prev.vigorActual,'No curación');check(draws===count,'RNG diálogo');}
 checks.push({id,lado,resultado:'PASS'});
}
const {s,e,b,rival}=pair('HUM-001','NIN-012',true);const normal=find('AMA-004');selected=normal;s.id=normal.id;detActualizarSeduccionPublica(s,e,b,normal,rival);check(!b.detSeduccion.jugador.activo,'Sustitución femenina');selected=find('HUM-001');s.id=selected.id;detActualizarSeduccionPublica(s,e,b,selected,rival);check(b.detSeduccion.jugador.activo,'Regreso masculino');check(e.conduct.emotion==='Alerta','Estado previo conservado');
return {total,escenarios:checks}})()`,ctx);
assert.equal(results.escenarios.length,60);
console.log(JSON.stringify(results,null,2));
