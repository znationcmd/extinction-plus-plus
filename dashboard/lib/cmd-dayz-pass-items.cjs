'use strict';
const {createHash}=require('node:crypto');
const positions=require('./dayz-positions.cjs');
const restart=require('./restart-shop.cjs');
const catalog=require('./dayz-shop-catalog.cjs');
const known=new Set(catalog.items.map(x=>x.name));
const items=[
 ['BandageDressing','Bandage',2],['WaterBottle','Bouteille d’eau',1],['TetracyclineAntibiotics','Antibiotiques tétracycline',1],['VitaminBottle','Vitamines',1],['CanOpener','Ouvre-boîte',1],
 ['Battery9V','Pile 9 V',2],['DuctTape','Ruban adhésif',1],['SewingKit','Kit de couture',1],['Canteen','Gourde',1],['FirstAidKit','Trousse de premiers secours',1]
];
function testItems(){return items.filter(([className])=>known.has(className)).map(([className])=>({className,quantity:1}));}
function reward(key,n){if(n%10!==0)return null;const idx=(n/10-1+(key==='nasdara'?3:key==='season'?5:0))%items.length;const [className,name,quantity]=items[idx];return known.has(className)?{id:className,className,name,quantity,imageUrl:'https://dayz.zipang.games/thumbs/items/'+encodeURIComponent(className)+'.webp'}:null;}
function candidates(db,gid,key){const mapKey=require('./cmd-dayz-track.cjs').mapKey;const all=[...(db.guilds?.[gid]?.servers||[]).map(s=>({...s,guildId:gid})),...(db.connectedServers||[]).filter(s=>s.guildId===gid)];return [...new Map(all.filter(s=>s.enabled!==false&&positions.target(s)&&mapKey(s)&&(key==='season'||mapKey(s)===key)).map(s=>[s.id,s])).values()];}
function claim(db,gid,user,key,now=Date.now()){
 const eng=require('./cmd-dayz-track.cjs');if(!eng.enabled(gid)||!['sakhal','nasdara','season'].includes(key))throw Error('Pass non autorisé.');
 const records=db.guilds?.[gid]?.progress?.[user]?.cmdDayzPasses||{};let queued=0,pending=0,already=0;
 const cartId='pass-cart-'+createHash('sha256').update(JSON.stringify([gid,user,key,now])).digest('hex').slice(0,32);
 const options=candidates(db,gid,key).flatMap(s=>{try{return [{s,p:positions.choose(db,gid,s,user,{})}]}catch{return []}}).sort((a,b)=>Date.parse(b.p.positionAt)-Date.parse(a.p.positionAt));
 for(const [cycleId,record] of Object.entries(records)){
  if(!new RegExp('^cmd-dayz-'+key+'-[1-9][0-9]*$').test(cycleId))continue;
  for(const n of new Set(record.claimed||[])){
   if(!Number.isSafeInteger(n)||n<1||n>(key==='season'?50:100))continue;
   const item=reward(key,n);if(!item)continue;
   const id='pass-item-'+createHash('sha256').update(JSON.stringify([gid,user,cycleId,n])).digest('hex').slice(0,40);
   if((db.deliveries||[]).some(row=>row.id===id)){already++;continue;}
   let order;
   for(const {s,p} of options.slice(0,1)){try{const delivery=restart.prepare(db,s,item,p);order={id,guildId:gid,userId:user,playerUid:p.playerUid,itemId:item.id,itemName:item.name,game:s.game,price:0,...delivery,positionMode:p.positionMode,positionAt:p.positionAt,passCycle:cycleId,passLevel:n,cartId,createdAt:new Date(now).toISOString()};break;}catch{}}
   if(!order){pending++;continue;}
   (db.deliveries||=[]).push(order);queued++;
  }
 }
 return {queued,pending,already};
}
module.exports={reward,claim,testItems};
