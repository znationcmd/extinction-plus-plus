'use strict';
const {randomInt}=require('node:crypto');
const CONTAINERS=new Set(['SeaChest','WoodenCrate']);
function draw(pool,{minTypes=1,maxTypes=4}={}){
 if(!Array.isArray(pool)||!pool.length||pool.length>100)throw Error('Table de loot vide ou trop grande.');
 const rows=pool.map(p=>{
  if(!/^[A-Za-z0-9_]{1,120}$/.test(p.className||''))throw Error('Classe DayZ invalide.');
  const quantity=Number(p.quantity),weight=Number(p.weight??1);
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>100||!Number.isSafeInteger(weight)||weight<1||weight>1000)throw Error('Quantité ou poids de tirage invalide.');
  return {className:p.className,quantity,weight};
 });
 if(!Number.isSafeInteger(minTypes)||!Number.isSafeInteger(maxTypes)||minTypes<1||maxTypes<minTypes||maxTypes>30)throw Error('Nombre de types de loot invalide.');
 const count=Math.min(rows.length,randomInt(minTypes,maxTypes+1)),available=rows.slice(),result=[];
 for(let i=0;i<count;i++){
  const total=available.reduce((sum,p)=>sum+p.weight,0);let ticket=randomInt(total);
  let index=available.findIndex(p=>(ticket-=p.weight)<0);
  const picked=available.splice(index,1)[0];
  result.push({className:picked.className,quantity:randomInt(1,picked.quantity+1)});
 }
 return result;
}
function prepareDraw(event,server){
 if(!CONTAINERS.has(event.containerClass))throw Error('Conteneur non pris en charge.');
 if(!server||server.id!==event.serverId||server.map!==event.map||server.game!==event.game)throw Error('Serveur ou carte incorrect.');
 if(!Array.isArray(event.loot)||!event.loot.length)throw Error('Loot de coffre manquant.');
 const approved=new Set(server.restartClasses||[]);
 if(server.restartShopEnabled!==true||server.restartCEValidated!==true)throw Error('Livraison au redémarrage et validation CE requises avant automatisation.');
 if(!approved.has(event.containerClass)||event.loot.some(l=>!approved.has(l.className)))throw Error('Classes DayZ non validées sur ce serveur.');
 return {containerClass:event.containerClass,items:draw(event.loot),serverId:server.id,map:server.map,capacityVerified:false,spawnVerified:false,readyForAutomaticRestart:false};
}
module.exports={draw,prepareDraw};
