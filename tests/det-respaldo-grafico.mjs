// Gate before Chromium: all 40 recovered originals must be byte-identical.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(p,'utf8');
const catalog=JSON.parse(read('catalogo.json')).flatMap(g=>g.items);
const first=JSON.parse(read('datos/det-respaldo-grafico-v1017201.json'));
const second=JSON.parse(read('datos/det-respaldo-grafico-v1017202.json'));
assert.equal(first.sprites.length,20);assert.equal(second.sprites.length,20);
const sprites=[...first.sprites,...second.sprites];
const html=read('index.html');
const map=name=>JSON.parse(html.match(new RegExp('const '+name+'=(\\{[^;]*\\});'))[1]);
const origins=map('RM_CONV_ORIGIN'), pinned=map('RM_CONV_SPRITES'), refs=map('DRIVE_SPRITES');
assert.equal(sprites.length,40);assert.equal(new Set(sprites.map(r=>r.id+':'+r.view)).size,40);
for(const r of sprites){
 const item=catalog.find(i=>i.id===r.id);
 assert.equal(item?.key,r.key);assert.ok(['frontal','espalda'].includes(r.view));
 assert.equal(item.sprites[r.view],r.driveId);assert.equal(refs[r.key][Number(r.view==='espalda')],r.driveId);
 const fixed=pinned[r.key+':'+r.view];
 if(r.origen==='catalogo_no_fijado'){assert.equal(r.id,'NIN-052');assert.equal(r.view,'espalda');assert.equal(fixed.estado,'pendiente');assert.equal(fixed.driveId,null);assert.equal(fixed.sha256,null);}
 else{assert.equal(fixed.estado,'fijado');assert.equal(fixed.driveId,r.driveId);assert.equal(fixed.sha256,r.sha256);}
 assert.equal(r.path,`sprites/versionados/${r.id}_${r.view}_${r.sha256}.png`);
 assert.deepEqual(origins[`sprites/${r.key}_${r.view}.png`],{path:r.path,driveId:r.driveId,sha256:r.sha256});
 const bytes=fs.readFileSync(r.path);assert.equal(bytes.length,r.bytes);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256);
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(bytes.subarray(12,16).toString(),'IHDR');
 assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],r.dimensions);
 console.log('PNG original verificado',r.id,r.view,r.sha256);
}
console.log('40/40 originales recuperados verificados antes de Chromium');
