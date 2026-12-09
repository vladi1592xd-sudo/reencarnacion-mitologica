import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
let rolls=[];
const math=Object.create(Math);math.random=()=>rolls.shift()??0;
const ctx=vm.createContext({Math:math,removeOne:(bag,k)=>{if(--bag[k]===0)delete bag[k]}});
vm.runInContext(html.slice(html.indexOf('function generateBattleLoot('),html.indexOf('function lootNearby(')),ctx);
for(const [result,victoryType,chance] of [['victory','remate',.8],['victory','clemencia',.4],['enemyEscape',null,.25],['escape',null,0],['death',null,0]])for(const roll of [0,.249,.25,.399,.4,.799,.8,.999])test(result+' '+victoryType+' '+roll,()=>{
 const s={location:'Tierra',nav:{posicion:{latitud:1,longitud:2}}},e={battle:{result,victoryType},stock:{Moneda:3}};
 rolls=[roll,0,0];ctx.generateBattleLoot(s,e,{id:'HUM-001'});
 const expected=roll<chance;
 assert.equal(!!s.groundLoot?.length,expected);
 assert.equal(e.stock.Moneda,expected?2:3);
 assert.equal(e.battle.lootGenerated,true);
 if(expected){assert.equal(s.groundLoot[0].items.Moneda,1);assert.equal(s.groundLoot[0].territory,'Tierra')}
 ctx.generateBattleLoot(s,e,{id:'HUM-001'});assert.equal(e.stock.Moneda,expected?2:3);
});
test('inventario vacío',()=>{const s={nav:{posicion:{}}},e={battle:{result:'victory',victoryType:'remate'},stock:{}};rolls=[0,0];ctx.generateBattleLoot(s,e,{});assert.equal(s.groundLoot,undefined)});
