'use strict';
const crypto=require('node:crypto'), source=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(require('./cmd-shop-data.cjs'),'base64'))), restart=require('./restart-shop.cjs'), contents=require('./shop-items.cjs');
const categories=[...new Set(source.groups.map(g=>g.category))];
const imageUrl=cls=>cls?'https://dayz.zipang.games/thumbs/items/'+encodeURIComponent(cls)+'.webp':null;
const sourceUrl=cls=>cls?'https://dayz.zipang.games/fr/items/'+encodeURIComponent(cls)+'/':null;
const formatPrice=n=>new Intl.NumberFormat('fr-FR').format(n)+' €';
function mapName(s){const m=String(s?.map||'').toLowerCase();return m.includes('sakhal')?'Sakhal':m.includes('nasdar')?'Nasdara':null;}
function ready(db,g,s,item){
 if(item.cmdPricePending===true)return {ok:false,reason:'Prix proposé à valider par le staff'};
 if(item.deliveryMode!=='dayz_restart')return {ok:false,reason:'Mode de livraison à vérifier'};
 if(!item.className)return {ok:false,reason:'Classe exacte à confirmer'};
 if(!s||s.guildId!==g||s.enabled===false||s.shopEnabled===false||s.game!=='dayz_ps'||!mapName(s))return {ok:false,reason:'Serveur indisponible'};
 if(!s.restartShopEnabled||s.restartValidated!==true)return {ok:false,reason:'Livraison au redémarrage à valider'};
 try{restart.validate(s);const m=restart.map(db,s);if(!m||m.worldCoordinates!==true||![m.xMin,m.xMax,m.yMin,m.yMax].every(Number.isFinite)||m.xMin>=m.xMax||m.yMin>=m.yMax)return {ok:false,reason:'Carte de livraison à calibrer'};
 if(contents.items(item).some(i=>!s.restartClasses.includes(i.className)))return {ok:false,reason:'Classe non testée sur cette carte'};
 return {ok:true,reason:'Livraison au prochain redémarrage du bot'};
 }catch{return {ok:false,reason:'Configuration de livraison incomplète'};}
}
function rowsFor(g,s){
 const map=mapName(s);if(!map||s.game!=='dayz_ps'||s.guildId!==g)return [];
 return source.groups.flatMap(group=>group.variants.map(v=>{
 const id='cmd-'+crypto.createHash('sha256').update([g,s.id,group.sku,v.className||'pending'].join('|')).digest('hex').slice(0,18);
 return {id,cmdCatalog:true,cmdSku:group.sku,groupName:group.name,variant:v.variant,name:group.name+(v.variant?' — '+v.variant:''),price:group.price,...(group.pricePending?{cmdPricePending:true}:{}),category:group.category,type:group.type,game:'dayz_ps',serverId:s.id,server:s.name||map,map,className:v.className||'',quantity:v.quantity,...(v.extra?{kitItems:JSON.stringify([{className:v.className,quantity:v.quantity},{className:v.extra,quantity:1}])}:{}),imageUrl:imageUrl(v.className),sourceUrl:sourceUrl(v.className),deliveryMode:'dayz_restart',standardMaps:v.standardMaps,hidden:false};
 }));
}
function sync(db,g,servers){
 const cfg=db.guilds?.[g];if(!cfg)return {changed:false,added:0,total:0,ready:0};
 const shop=cfg.shop||=([]);const existing=new Map(shop.map(r=>[r.id,r]));
 let changed=false,added=0,active=0,total=0;
 for(const s of servers){for(const row of rowsFor(g,s)){
 total++;const current=existing.get(row.id);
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
function effective(db,g,item){
 const s=[...(db.guilds?.[g]?.servers||[]).map(x=>({...x,guildId:g})),...(db.connectedServers||[]).filter(s=>s.guildId===g)].filter(s=>s.id===item.serverId).at(-1);
 const status=ready(db,g,s,item);
 return {available:status.ok&&item.enabled!==false&&!item.hidden,reason:item.hidden?'Masqué':status.ok&&item.enabled===false?'Désactivé par le staff':status.reason};
}
module.exports={source,categories,formatPrice,mapName,rowsFor,sync,effective,ready,imageUrl,sourceUrl};
