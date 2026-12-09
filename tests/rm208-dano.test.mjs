import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
let rolls=[],s,writes=0;
const math=Object.create(Math);math.random=()=>rolls.shift()??.5;
const ctx=vm.createContext({Math:math,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),shiaState:()=>s,races:[{items:[{id:'rival'}]}],resolveTheft:()=>{},generateBattleLoot:()=>{},localStorage:{setItem:()=>writes++},ADVENTURE_KEY:'test',renderPerception:()=>{}});
for(const [a,b] of [['battleHit','rivalRetreatChance'],['resolveGrace','finishBattle']])vm.runInContext(html.slice(html.indexOf('function '+a+'('),html.indexOf('function '+b+'(')),ctx);
const base=Array(15).fill(5);
function hit(a=base,d=base,ratio=1,guard=false,magic=false){rolls=[0,.5];return ctx.battleHit(a,d,ratio,guard,magic)}
test('fallo de ataque',()=>{rolls=[.99];assert.equal(ctx.battleHit(base,base,1,false,false),0)});
test('defender reduce daño',()=>assert.ok(hit(base,base,1,true)<hit()));
test('vigor reducido disminuye daño',()=>assert.ok(hit(base,base,.2)<hit()));
test('fuerza física aumenta daño',()=>{const a=base.slice();a[0]=10;assert.ok(hit(a)>hit())});
test('resistencia física reduce daño',()=>{const d=base.slice();d[1]=10;assert.ok(hit(base,d)<hit())});
test('poder mágico aumenta daño mágico',()=>{const a=base.slice();a[10]=10;assert.ok(hit(a,base,1,false,true)>hit(base,base,1,false,true))});
test('resistencia mágica reduce daño mágico',()=>{const d=base.slice();d[11]=10;assert.ok(hit(base,d,1,false,true)<hit(base,base,1,false,true))});
for(const rematar of [true,false])test('golpe de gracia '+rematar,()=>{writes=0;const b={grace:{damage:2,remaining:1},enemyVigor:1};s={alive:true,perception:{encounter:{id:'rival',battle:b}}};ctx.resolveGrace(rematar);assert.equal(b.result,'victory');assert.equal(b.victoryType,rematar?'remate':'clemencia');assert.equal(b.enemyVigor,rematar?0:1);assert.equal(b.grace,null);ctx.resolveGrace(rematar);assert.equal(writes,1)});
