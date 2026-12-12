import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const items=JSON.parse(readFileSync('auditoria/rmvg-11-manifiesto.json')).personajes.filter(p=>["HUM-005","HUM-006","HUM-007","HUM-008","HUM-009","HUM-010","HUM-011","HUM-012"].includes(p.id));
const browser=await chromium.launch();const results=[];
try{const page=await browser.newPage();await page.goto('http://127.0.0.1:8765/');
for(const p of items){const pair=p.vistas.map(v=>v.geometriaCandidata);const body=(p.vistas[0].anclajeInferior-p.vistas[0].craneo[0])/(p.vistas[1].anclajeInferior-p.vistas[1].craneo[0]);const original=pair[1][3];assert(Math.abs(original-Math.sqrt((p.vistas[0].craneo[1]-p.vistas[0].craneo[0])/(p.vistas[1].craneo[1]-p.vistas[1].craneo[0])*body))<1e-8);
for(const [W,H] of [[160,220],[240,320],[360,480],[480,320]]){
const gs=await page.evaluate(({pair,W,H})=>pair.map((_,i)=>rmvg11Geometry(pair,i,W,H)),{pair,W,H});
for(let i=0;i<2;i++){const g=gs[i];const baseline=gs[0].top+pair[0][2]*gs[0].scale;assert(Number.isFinite(baseline)&&baseline>=0&&baseline<=H+1e-7);assert(Math.abs(g.top+pair[i][2]*g.scale-baseline)<1e-7);assert(g.visible.left>=-1e-7&&g.visible.top>=-1e-7&&g.visible.right<=W+1e-7&&g.visible.bottom<=H+1e-7);}
assert(Math.abs(gs[1].scale/gs[0].scale-pair[1][3])<1e-7);
await page.setViewportSize({width:Math.max(2*W+20,400),height:H+40});
await page.evaluate(({W,H})=>{document.body.innerHTML='';document.body.style.cssText='margin:0;display:flex;gap:10px;background:#ddd';for(let i=0;i<2;i++){const d=document.createElement('div');d.style.cssText='position:relative;overflow:hidden;width:'+W+'px;height:'+H+'px;border-bottom:1px solid #888';document.body.append(d)}},{W,H});
for(let i=0;i<2;i++){const bytes=readFileSync('evidencia/lote02/'+p.id+'-'+p.vistas[i].vista+'.png');await page.evaluate(async({i,g,b64})=>{const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();Object.assign(img.style,{position:'absolute',left:g.left+'px',top:g.top+'px',width:g.width+'px',height:g.height+'px',maxWidth:'none',maxHeight:'none'});document.body.children[i].append(img)},{i,g:gs[i],b64:bytes.toString('base64')});}
await page.screenshot({path:'evidencia/lote02/'+p.id+'-'+W+'x'+H+'-refinado.png'});results.push({id:p.id,W,H,original,body,factor:pair[1][3],gs});
}}
}finally{writeFileSync('evidencia/lote02/regresion-refinada.json',JSON.stringify(results,null,2));await browser.close()}
assert.equal(results.length,32);
