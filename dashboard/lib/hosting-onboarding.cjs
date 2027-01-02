'use strict';
const connector=require('./hosting-connect.cjs'),hosting=require('./hosting.cjs'),secure=require('./secure-store.cjs'),targets=require('./dayz-positions.cjs');
function input(body){
 const d=connector.normalize(body);
 if(!Object.hasOwn(hosting.providers,d.provider))throw Error('Hébergeur inconnu : sélectionne Autre hébergeur.');
 return d;
}
function token(db,g,d){
 if(d.mode!=='nitrado')return '';
 return secure.getGuildToken(db,g)||(g===String(process.env.GUILD_ID||'')&&targets.target({...d,nitradoServiceId:d.nitradoId})?process.env.NITRADO_TOKEN||'':'');
}
async function check(db,g,body){const data=input(body);connector.rateLimit(g);return {data,result:await connector.test(data,{nitradoToken:token(db,g,data)})};}
module.exports={input,check};
