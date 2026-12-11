import {chromium} from 'playwright';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const m=JSON.parse(readFileSync('auditoria/rmvg-11-manifiesto.json'));
const browser=await chromium.launch();const page=await browser.newPage();const results=[];
mkdirSync('evidencia/lote02',{recursive:true});
try{
for(const p of m.personajes.filter(p=>["HUM-005","HUM-006","HUM-007","HUM-008","HUM-009","HUM-010","HUM-011","HUM-012"].includes(p.id)))for(const v of p.vistas){
try{
const r=await fetch('https://drive.google.com/uc?export=download&id='+v.driveId);if(!r.ok)throw Error('HTTP '+r.status);
const bytes=Buffer.from(await r.arrayBuffer());if(bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('not PNG');
const sha256=createHash('sha256').update(bytes).digest('hex');
if(v.sha256&&v.sha256!==sha256)throw Error('SHA256 mismatch');
const data=await page.evaluate(async b64=>{const im=new Image();im.src='data:image/png;base64,'+b64;await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);const d=ctx.getImageData(0,0,c.width,c.height).data;const bounds={};for(const threshold of [1,16,128,250]){let l=c.width,t=c.height,r=0,b=0,n=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>=threshold){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);n++}bounds[threshold]={rect:n?[l,t,r,b]:null,pixels:n}}return {width:c.width,height:c.height,bounds}},bytes.toString('base64'));
writeFileSync('evidencia/lote02/'+p.id+'-'+v.vista+'.png',bytes);
results.push({id:p.id,vista:v.vista,driveId:v.driveId,sha256,...data,estado:'medicion_alpha_pendiente_anatomia'});
}catch(e){results.push({id:p.id,vista:v.vista,error:String(e)})}
}
}finally{writeFileSync('evidencia/lote02/mediciones.json',JSON.stringify(results,null,2));await browser.close()}
if(results.length!==16||results.some(r=>r.error))process.exitCode=1;
