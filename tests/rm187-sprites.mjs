import fs from 'node:fs';
const items=JSON.parse(fs.readFileSync(new URL('../catalogo.json',import.meta.url),'utf8')).flatMap(g=>g.items);
const refs=items.flatMap(i=>['frontal','espalda'].map(tipo=>({id:i.id,tipo,ref:i.sprites[tipo]})));
const results=[];
for(let n=0;n<refs.length;n+=6) await Promise.all(refs.slice(n,n+6).map(async r=>{
try{const res=await fetch('https://drive.google.com/thumbnail?id='+encodeURIComponent(r.ref)+'&sz=w800',{signal:AbortSignal.timeout(20000)});const mime=res.headers.get('content-type')||'';const bytes=new Uint8Array(await res.arrayBuffer());results.push({...r,status:res.status,mime,bytes:bytes.length,ok:res.ok&&mime.startsWith('image/')&&bytes.length>0});}catch(e){results.push({...r,ok:false,error:String(e)});}
}));
fs.writeFileSync('sprites-audit-result.json',JSON.stringify(results,null,2));
console.log('Sprites accesibles:',results.filter(r=>r.ok).length,'/',refs.length);
if(results.some(r=>!r.ok))process.exitCode=1;
