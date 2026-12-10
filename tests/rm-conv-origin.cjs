const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const base='http://127.0.0.1:8765/',m=require('../auditoria/rm-conv-07.03-manifiesto-mismo-origen.json'),report=[];
(async()=>{const browser=await chromium.launch();try{for(const c of m.candidatos){const page=await browser.newPage({viewport:{width:800,height:900}});const name=c.id+'-'+c.vista;try{
await page.route('https://drive.google.com/**',r=>r.abort());
await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.querySelector('#roll').disabled);
const result=await page.evaluate(c=>{selected=races.flatMap(r=>r.items).find(i=>i.id===c.id);const view=c.vista==='espalda'?1:0;const local='sprites/'+selected.key+'_'+c.vista+'.png';const sources=spriteSources(resolveVersionedSprite(selected,view),local);show(view);const img=document.createElement('img');img.id='rm-origin-probe';img.style='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#292b30;z-index:999999';document.body.append(img);loadSprite(img,resolveVersionedSprite(selected,view),local);return sources},c);
assert.equal(result[0],c.path);assert.ok(result.some(x=>x.includes(c.driveId)));await page.waitForFunction(()=>['art','rm-origin-probe'].every(id=>{const i=document.getElementById(id);return i.complete&&i.naturalWidth>0}),null,{timeout:20000});
for(const id of ['art','rm-origin-probe'])assert.equal(await page.locator('#'+id).evaluate(i=>i.currentSrc),base+c.path);
const response=await page.request.get(base+c.path);assert.equal(response.status(),200);assert.equal(crypto.createHash('sha256').update(await response.body()).digest('hex'),c.sha256);
await page.locator('#rm-origin-probe').screenshot({path:'rm-browser-evidence/origin-'+name+'.png'});report.push({name,passed:true,sha256:c.sha256});
}catch(e){report.push({name,passed:false,error:String(e)});}finally{await page.close()}}}finally{await browser.close();fs.writeFileSync('rm-browser-evidence/origin-results.json',JSON.stringify(report,null,2));if(report.length!==7||report.some(x=>!x.passed))process.exitCode=1}})().catch(e=>{console.error(e);process.exitCode=1});
