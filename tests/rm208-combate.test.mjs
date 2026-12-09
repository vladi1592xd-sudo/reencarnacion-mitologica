import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
let s,writes,closed;
const ctx=vm.createContext({shiaState:()=>s,closeResident:()=>closed++,localStorage:{setItem:()=>writes++},ADVENTURE_KEY:'test',renderSHIA:()=>{},renderPerception:()=>{}});
const extract=(a,b)=>html.slice(html.indexOf('function '+a+'('),html.indexOf(b,html.indexOf('function '+a+'(')));
vm.runInContext(extract('ensureCombatHistory','const TRADE_VALUES')+extract('finishBattle','var coastPolygons'),ctx);
const keys=['victories','mercy','finish','escapes','rejected'];
function setup(b,alive=true){writes=closed=0;s={alive,perception:{encounter:{battle:b},presence:{}}};}
for(const [result,victoryType,expected] of [['victory','clemencia',[1,1,0,0,0]],['victory','remate',[1,0,1,0,0]],['escape',null,[0,0,0,1,0]],['enemyEscape',null,[0,0,0,0,0]]])test(result+' '+victoryType,()=>{setup({result,victoryType});ctx.finishBattle();assert.deepEqual(keys.map(k=>s.combatHistory[k]),expected);assert.equal(s.perception.encounter,null);assert.equal(writes,1);assert.equal(closed,1);ctx.finishBattle();assert.equal(writes,1)});
test('rechazo pacífico',()=>{setup({});s.perception.encounter.conduct={phase:'peaceful'};ctx.finishPeaceful();assert.equal(s.combatHistory.rejected,1);assert.equal(s.combatHistory.victories,0);ctx.finishPeaceful();assert.equal(writes,1)});
test('fallecido no cobra victoria',()=>{setup({result:'victory'},false);ctx.finishBattle();assert.equal(writes,0)});
test('combate activo no se cierra',()=>{setup({result:'active'});ctx.finishBattle();assert.equal(writes,0)});
test('migración contadores',()=>{setup({});s.combatHistory={victories:9,mercy:-1,finish:2,escapes:1.5,rejected:'3'};ctx.ensureCombatHistory(s);assert.deepEqual(keys.map(k=>s.combatHistory[k]),[9,0,2,0,0])});
