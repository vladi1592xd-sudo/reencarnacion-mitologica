import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const groups=JSON.parse(read('catalogo.json')),html=read('index.html');
const ctx=vm.createContext({});
vm.runInContext(html.match(/function pick\(a,n=Math\.random\(\)\*100\)\{.*?return pool\[pool\.length-1\]\}/)[0],ctx);
const pick=ctx.pick;
test('14 razas y 148 iniciales',()=>{assert.equal(groups.length,14);assert.equal(groups.flatMap(g=>g.items).filter(p=>p.reencarnacionInicial).length,148);assert.equal(groups.reduce((s,g)=>s+g.w,0),100)});
function check(pool){const total=pool.reduce((s,p)=>s+p.w,0);let start=0;for(const p of pool){assert.ok(p.w>0);assert.equal(pick(pool,(start+p.w/2)*100/total),p);start+=p.w}}
test('todas las razas alcanzables',()=>check(groups));
for(const g of groups)test('reencarnaciones '+g.name,()=>{const pool=g.items.filter(p=>p.reencarnacionInicial===true&&p.w>0);check(pool);assert.ok(pool.includes(pick(pool,0)));assert.ok(pool.includes(pick(pool,99.999999)))});
test('sin candidatos',()=>assert.throws(()=>pick([{w:0}])));
test('conversiones no conectadas a interfaz',()=>assert.ok(!/import\s.*conversiones\.mjs|crearRegistro\(/.test(html)));

test('dos bases gigantes y variantes excluidas',()=>{const g=groups.find(g=>g.name==='Gigante');assert.deepEqual(g.items.filter(p=>p.reencarnacionInicial).map(p=>[p.id,p.w]),[['GIG-004',50],['GIG-005',50]]);assert.equal(g.items.find(p=>p.id==='GIG-003').personajeBaseId,'GIG-005');assert.equal(g.items.find(p=>p.id==='GIG-006').personajeBaseId,'GIG-004')});
