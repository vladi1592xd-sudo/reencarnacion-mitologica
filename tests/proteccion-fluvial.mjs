import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.slice(html.indexOf('function proteccionFluvialActiva('),html.indexOf('function battleHit('));
const ctx={encounterEnv:s=>s.env};vm.createContext(ctx);vm.runInContext(code,ctx);
const n={id:'NIN-012'},other={id:'NIN-039'};
for(const s of [{location:'Agua'},{location:'Tierra',env:'Ribera'},{location:'Tierra',env:'Costa'}]){for(const [r,d] of [[0,15],[.499,15],[.5,7],[.899,7],[.9,0],[.999,0]])assert.equal(ctx.proteccionFluvialDanio(15,n,s,()=>r).damage,d);assert.equal(ctx.proteccionFluvialDanio(1,n,s,()=>.5).damage,0);assert.equal(ctx.proteccionFluvialDanio(15,other,s,()=>{throw Error('unexpected roll')}).damage,15);assert.equal(ctx.proteccionFluvialDanio(0,n,s,()=>{throw Error('unexpected roll')}).damage,0)}
for(const location of ['Tierra','Cielo','Inframundo'])assert.equal(ctx.proteccionFluvialDanio(15,n,{location,env:'Bosque'},()=>{throw Error('unexpected roll')}).damage,15);
console.log('Protección fluvial: 30 controles correctos');
