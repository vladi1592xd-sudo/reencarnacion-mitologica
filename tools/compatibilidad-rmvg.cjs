const historical=require('./rmvg-historicos.json');
const {resolveSprite}=require('./consumidor-rmvg.cjs');
function compatibility(reg,id,view,historical,resolve){const x=resolve(reg,id,view);if(x.estado!=="pendiente")return x;const key=id+":"+view,s=reg.personajes[id].sprites[view];if(Object.hasOwn(historical,key)&&historical[key]===s.driveId&&typeof s.driveId==="string"&&s.driveId)return {estado:"historico_no_certificado",driveId:s.driveId};return x;}
module.exports={resolveCompatible:(reg,id,view)=>compatibility(reg,id,view,historical,resolveSprite),compatibility};
