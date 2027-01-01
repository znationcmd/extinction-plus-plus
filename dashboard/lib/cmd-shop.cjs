'use strict';
const scope=require('./dayz-scope.cjs');
const crypto=require('node:crypto'), source=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(require('./cmd-shop-data.cjs'),'base64'))), restart=require('./restart-shop.cjs'), contents=require('./shop-items.cjs');
if(!source.groups.some(g=>g.variants.some(v=>v.className==='DigitalCodeLock')))source.groups.push({sku:'digital-code-lock',name:'Cadenas digital',category:'Construction',type:'item',price:50000,variants:[{className:'DigitalCodeLock',quantity:1,standardMaps:['Chernarus','Livonia','Nasdara','Sakhal']}]});
for(const [sku,name,cls,price] of [['battery-9v','Pile 9 V','Battery9V',500],['electronic-repair-kit','Kit de réparation électronique','ElectronicRepairKit',5000]])if(!source.groups.some(g=>g.variants.some(v=>v.className===cls)))source.groups.push({sku,name,category:'Construction',type:'item',price,variants:[{className:cls,quantity:1}]});
const categories=[...new Set(source.groups.map(g=>g.category))];
const imageUrl=cls=>cls?'https://dayz.zipang.games/thumbs/items/'+encodeURIComponent(cls)+'.webp':null;
const sourceUrl=cls=>cls?'https://dayz.zipang.games/fr/items/'+encodeURIComponent(cls)+'/':null;
const formatPrice=n=>new Intl.NumberFormat('fr-FR').format(n)+' €';
function mapName(s){return scope.mapName(s?.map)||null;}
// A staff-entered price that differs from the catalogue proposal is an explicit
// price configuration. Never infer approval from a default/proposed price alone.
function pricePending(item){
 if(item.cmdPricePending!==true)return false;
 if(item.cmdPriceApprovedAt||item.cmdPriceValidated===true)return false;
 const group=source.groups.find(g=>g.sku===item.cmdSku);
 return !(item.cmdCatalog===true&&group?.pricePending===true&&Number.isSafeInteger(item.price)&&item.price>=0&&item.price!==group.price);
}
function ready(db,g,s,item){
 if(s&&!scope.allowedServer(db,g,s))return {ok:false,reason:'Plateforme ou carte non sélectionnée pour ce Discord'};
 if(item.cmdVehicle){if(pricePending(item))return {ok:false,reason:'Prix proposé à valider par le staff'};if(!s||s.guildId!==g||item.serverId!==s.id||scope.mapKey(item.map)!==scope.mapKey(s.map)||item.deliveryMode!=='dayz_vehicle_ce')return {ok:false,reason:'Serveur du véhicule non confirmé'};return require('./vehicle-ce.cjs').readiness(db,s,item);}
 if(pricePending(item))return {ok:false,reason:'Prix proposé à valider par le staff'};
 if(item.deliveryMode!=='dayz_restart')return {ok:false,reason:'Mode de livraison à vérifier'};
 if(!item.className)return {ok:false,reason:'Classe exacte à confirmer'};
 if(!s||s.guildId!==g||s.enabled===false||s.shopEnabled===false||!['dayz_ps','dayz_xbox','dayz_pc'].includes(s.game)||!mapName(s))return {ok:false,reason:'Serveur indisponible'};
 if(!s.restartShopEnabled||s.restartValidated!==true)return {ok:false,reason:'Livraison au redémarrage à valider'};
 try{restart.validate(s);const m=restart.map(db,s);if(!m||m.worldCoordinates!==true||![m.xMin,m.xMax,m.yMin,m.yMax].every(Number.isFinite)||m.xMin>=m.xMax||m.yMin>=m.yMax)return {ok:false,reason:'Carte de livraison à calibrer'};
 if(contents.items(item).some(i=>!s.restartClasses.includes(i.className)))return {ok:false,reason:'Classe non testée sur cette carte'};
 return {ok:true,reason:'Livraison au prochain redémarrage du bot'};
 }catch{return {ok:false,reason:'Configuration de livraison incomplète'};}
}
function rowsFor(g,s){
 const map=mapName(s);if(!map||!['dayz_ps','dayz_xbox','dayz_pc'].includes(s.game)||s.guildId!==g)return [];
 return source.groups.flatMap(group=>group.variants.map(v=>{
 const id='cmd-'+crypto.createHash('sha256').update([g,s.id,group.sku,v.className||'pending'].join('|')).digest('hex').slice(0,18);
 return {id,cmdCatalog:true,cmdSku:group.sku,groupName:group.name,variant:v.variant,name:group.name+(v.variant?' — '+v.variant:''),price:group.price,...(group.pricePending?{cmdPricePending:true}:{}),category:group.category,type:group.type,game:s.game,serverId:s.id,server:s.name||map,map,className:v.className||'',quantity:v.quantity,...(v.extra?{kitItems:JSON.stringify([{className:v.className,quantity:v.quantity},{className:v.extra,quantity:1}])}:{}),imageUrl:imageUrl(v.className),sourceUrl:sourceUrl(v.className),deliveryMode:group.vehicle?'dayz_vehicle_ce':'dayz_restart',...(group.vehicle?{cmdVehicle:true,vehicleLifetimeHours:168,vehicleRestockSeconds:300,vehicleRespawn:true,eventMaps:v.eventMaps||[]}:{}),standardMaps:v.standardMaps,hidden:false};
 }));
}
function sync(db,g,servers){
 const cfg=db.guilds?.[g];if(!cfg)return {changed:false,added:0,total:0,ready:0};
 const shop=cfg.shop||=([]);const existing=new Map(shop.map(r=>[r.id,r]));
 let changed=false,added=0,active=0,total=0;
 for(const s of servers){if(!scope.allowedServer(db,g,s))continue;for(const row of rowsFor(g,s)){
 total++;const current=existing.get(row.id);
 if(current?.cmdCatalog&&current.cmdPricePending===true&&!pricePending(current)){
  current.cmdPricePending=false;current.cmdPriceValidated=true;changed=true;
 }
 if(current?.cmdCatalog&&row.cmdVehicle&&!current.cmdVehicle){Object.assign(current,{cmdVehicle:true,category:'Véhicules',deliveryMode:'dayz_vehicle_ce',vehicleLifetimeHours:168,vehicleRestockSeconds:300,vehicleRespawn:true,eventMaps:row.eventMaps,enabled:false,cmdCatalogReady:false});changed=true;}
 const status=ready(db,g,s,current||row);
 if(status.ok)active++;
 if(!current){shop.push({...row,enabled:status.ok,cmdCatalogReady:status.ok,createdAt:new Date().toISOString()});added++;changed=true;}
 else if(current.cmdCatalog&&current.cmdCatalogReady!==status.ok){
  if(current.enabled===current.cmdCatalogReady||!status.ok)current.enabled=status.ok;
  current.cmdCatalogReady=status.ok;changed=true;
 }
 }}
 return {changed,added,total,ready:active};
}
function trial(db,g,s,item){return !!(s&&s.guildId===g&&s.enabled!==false&&s.shopEnabled!==false&&scope.allowedServer(db,g,s)&&s.game==='dayz_ps'&&scope.mapKey(s.map)==='sakhal'&&item.serverId===s.id&&scope.mapKey(item.map)==='sakhal'&&item.className==='DigitalCodeLock'&&!item.hidden&&!item.cmdVehicle&&restart.map(db,s)?.worldCoordinates===true);}
function serverFor(db,g,item){return [...(db.guilds?.[g]?.servers||[]).filter(x=>!x.guildId||x.guildId===g).map(x=>({...x,guildId:g})),...(db.connectedServers||[]).filter(s=>s.guildId===g)].filter(s=>s.id===item.serverId).at(-1);}
function effective(db,g,item){
 const s=serverFor(db,g,item);
 const status=ready(db,g,s,item);
 if(!status.ok&&!pricePending(item)&&trial(db,g,s,item))return {available:true,reason:'Test livraison Sakhal — paiement différé après confirmation',trial:true};
 return {available:status.ok&&item.enabled!==false&&!item.hidden,reason:item.hidden?'Masqué':status.ok&&item.enabled===false?'Désactivé par le staff':status.reason};
}
// Staff can reserve an actual catalogue item for a bounded, server-empty
// CE test, without pretending its spawn or price was validated for players.
function staffEffective(db,g,item){
 const normal=effective(db,g,item),s=serverFor(db,g,item);
 if(!item.cmdCatalog)return normal;
 if(item.hidden||(item.enabled===false&&item.cmdCatalogReady!==false))return {available:false,reason:item.hidden?'Masqué':'Désactivé par le staff'};
 if(!s||s.guildId!==g||s.enabled===false||s.shopEnabled===false||!scope.allowedServer(db,g,s)||scope.game(item)!==scope.game(s)||scope.mapKey(item.map)!==scope.mapKey(s.map))return normal;
 if(normal.available&&!normal.trial)return normal;
 const noPriceGate=ready(db,g,s,{...item,cmdPricePending:false});
 if(noPriceGate.ok)return {available:true,reason:noPriceGate.reason};
 if(item.cmdVehicle||item.deliveryMode!=='dayz_restart'||!item.className)return normal;
 const target=require('./dayz-positions.cjs').target(s),m=restart.map(db,s),size=target?.key==='sakhal'?15360:target?.key==='nasdara'?16384:null;
 if(s.game!=='dayz_ps'||!size||!m||m.cmdDzMap!==target.key||scope.mapKey(m.name)!==scope.mapKey(s.map)||m.public!==true||m.worldCoordinates!==true||m.xMin!==0||m.yMin!==0||m.xMax!==size||m.yMax!==size)return normal;
 if(!/^\/[A-Za-z0-9_./-]{1,220}$/.test(s.restartMissionPath||'')||s.restartMissionPath.includes('..')||s.restartMissionPath.split('/').at(-1).toLowerCase()!=='dayzoffline.'+target.key||!Number.isInteger(s.restartBootSeconds)||s.restartBootSeconds<120||s.restartBootSeconds>3600)return normal;
 try{if(contents.items(item).some(i=>!/^[A-Za-z0-9_]{1,100}$/.test(i.className)))return normal;}catch{return normal;}
 return {available:true,staffCatalogTrial:true,reason:'Commande test staff à 0 € — vérification des classes au prochain redémarrage du bot, serveur vide'};
}
function maxQuantity(item){if(item.cmdVehicle)return 1;const total=contents.items(item).reduce((n,i)=>n+i.quantity,0);return Math.floor(100/total);}
function withQuantity(item,quantity){if(!Number.isSafeInteger(quantity)||quantity<1||quantity>100)throw Error('Quantité entière de 1 à 100 requise.');if(quantity!==1&&(!item.cmdCatalog||item.cmdVehicle||item.deliveryMode!=='dayz_restart'))throw Error('Quantité multiple réservée aux articles DayZ du catalogue.');if(quantity===1)return {...item,orderQuantity:1,unitPrice:item.price};if(quantity>maxQuantity(item))throw Error('Quantité maximale : '+maxQuantity(item)+' lot(s) pour cet article.');const items=contents.items(item).map(i=>({...i,quantity:i.quantity*quantity}));const price=item.price*quantity;if(!Number.isSafeInteger(price)||price<0)throw Error('Prix total invalide.');return {...item,price,orderQuantity:quantity,unitPrice:item.price,quantity:items[0].quantity,...(item.kitItems?{kitItems:JSON.stringify(items)}:{})};}
module.exports={trial,maxQuantity,withQuantity,source,categories,formatPrice,mapName,rowsFor,sync,effective,staffEffective,ready,imageUrl,sourceUrl};
