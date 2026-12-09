import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const races=JSON.parse(readFileSync(new URL('../catalogo.json',import.meta.url),'utf8'));
let raw,calls,ui;
const ctx=vm.createContext({races,ADVENTURE_KEY:'test',localStorage:{getItem:()=>raw},adv:k=>ui[k]??=( {} ),openDeath:p=>calls.push(['death',p.id]),openAdventure:(p,h)=>calls.push(['alive',p.id,h]),console:{error:()=>{}}});
vm.runInContext(html.slice(html.indexOf('function restoreAdventure('),html.indexOf("adv('startAdventure').onclick=",html.indexOf('function restoreAdventure('))),ctx);
function run(value){raw=value;calls=[];ui={};ctx.restoreAdventure()}
for(const p of races.flatMap(r=>r.items))test(p.id+' recuperación',()=>{
 for(const h of p.habitat){run(JSON.stringify({id:p.id,location:h,alive:true,combatHistory:{victories:7}}));assert.deepEqual(calls,[['alive',p.id,h]]);run(JSON.stringify({id:p.id,location:h,alive:false}));assert.deepEqual(calls,[['death',p.id]])}
});
for(const raw of ['{','null','{}',JSON.stringify({id:'INVALIDO',location:'Tierra',alive:true}),JSON.stringify({id:'HUM-001',location:'Agua',alive:true}),JSON.stringify({id:'HUM-001',location:'Tierra',alive:'true'})])test('rechazar '+raw,()=>{run(raw);assert.equal(calls.length,0);assert.equal(ui.roll.disabled,true);assert.equal(ui.startAdventure.disabled,true)});
test('sin partida',()=>{run(null);assert.equal(ui.reincarnationScreen.hidden,false);assert.equal(ui.roll.disabled,false)});
