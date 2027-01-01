'use strict';
const crypto=require('node:crypto'),scope=require('./dayz-scope.cjs'),catalog=require('./cmd-shop.cjs'),staffShop=require('./admin-shop.cjs'),restart=require('./restart-shop.cjs'),positions=require('./dayz-positions.cjs'),vehicles=require('./vehicle-ce.cjs');
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const snowflake=id=>typeof id==='string'&&/^\d{15,22}$/.test(id);
function webId(g,u,requestId){if(typeof requestId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(requestId))fail('Identifiant de confirmation invalide.');return 'web-order-'+crypto.createHash('sha256').update(JSON.stringify([g,u,requestId])).digest('hex').slice(0,32);}
function receipt(p){return {id:p.id,itemName:p.itemName,game:p.game,map:p.map,serverId:p.server,price:p.price,quantity:p.orderQuantity,x:p.x,y:p.y,z:p.z,status:p.status,staffShop:p.staffShop===true,deliveryMode:p.deliveryMode,createdAt:p.createdAt};}
function checkout(db,{guildId:g,userId:u,roles=[],staff=false,itemId,quantity,expectedTotal,expectedUnitPrice,expectedServer,expectedMapId,position={},source='web',requestId,orderId}){
 if(!snowflake(g)||!snowflake(u)||typeof staff!=='boolean'||!['web','discord'].includes(source))fail('Identité de commande invalide.');
 if(typeof itemId!=='string'||!/^cmd-[a-f0-9]{18}$/.test(itemId))fail('Article du catalogue DayZ requis.');
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>100)fail('Quantité entière de 1 à 100 requise.');
 if(source==='web'&&(!Number.isSafeInteger(expectedTotal)||expectedTotal<0||typeof expectedServer!=='string'||!expectedServer||expectedServer.length>120))fail('Récapitulatif de commande invalide.');
 if(!position||typeof position!=='object'||Array.isArray(position))fail('Position invalide.');
 const {x=null,y=null,z=null}=position;
 if([x,y,z].some(v=>v!==null&&(!Number.isFinite(v)||typeof v!=='number'))||(x===null)!==(z===null)||(x===null&&y!==null))fail('Point de livraison incomplet ou invalide.');
 const role=staff?staffShop.accessRole(db,g,roles):null;if(staff&&!role)fail('Accès réservé aux rôles autorisés au shop staff.',403);
 const id=source==='web'?webId(g,u,requestId):orderId;
 if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{10,100}$/.test(id))fail('Référence de commande invalide.');
 const signature=crypto.createHash('sha256').update(JSON.stringify([g,u,staff,itemId,quantity,expectedTotal??null,expectedUnitPrice??null,expectedServer??null,expectedMapId??null,x,y,z])).digest('hex');
 const old=(db.shopPurchases||[]).find(p=>p.id===id);
 if(old){if(old.guildId!==g||old.userId!==u||(old.staffShop===true)!==staff||(source==='web'?old.checkoutSignature!==signature:old.itemId!==itemId))fail('Cette référence correspond à une autre commande.',409);return {...receipt(old),alreadyRecorded:true};}
 const item=(db.guilds?.[g]?.shop||[]).find(i=>i.id===itemId&&i.cmdCatalog===true);
 if(!item||!scope.itemAllowed(db,g,item))fail('Article ou carte non disponible sur ce Discord.',404);
 if(!Number.isSafeInteger(item.price)||item.price<0)fail('Prix de cet article invalide.');
 const staffTrial=staff&&role&&item.className==='DigitalCodeLock'&&!item.cmdVehicle&&item.game==='dayz_ps'&&scope.mapKey(item.map)==='sakhal'&&!item.hidden&&item.enabled!==false;
 const current=staff?catalog.staffEffective(db,g,item):catalog.effective(db,g,item);if(!current.available&&!staffTrial)fail(current.reason||'Article indisponible.',409);
 const server=[...(db.guilds?.[g]?.servers||[]).filter(s=>!s.guildId||s.guildId===g).map(s=>({...s,guildId:g})),...(db.connectedServers||[]).filter(s=>s.guildId===g)].filter(s=>s.id===item.serverId).at(-1);
 if(!server||server.enabled===false||server.shopEnabled===false||scope.game(item)!==scope.game(server)||scope.mapKey(item.map)!==scope.mapKey(server.map)||!scope.allowedServer(db,g,server))fail('Ce serveur ou cette carte n’est pas disponible.',409);
 const calibratedMap=restart.map(db,server);if(!calibratedMap||calibratedMap.worldCoordinates!==true||scope.mapKey(calibratedMap.name)!==scope.mapKey(server.map))fail('La carte de livraison ne correspond pas au serveur. Aucun débit.',409);
 if(source==='web'&&(expectedServer!==server.id||(x!==null&&expectedMapId!==server.restartMapId)))fail('Le serveur ou la carte a changé. Recharge le shop.',409);
 let ordered=catalog.withQuantity(item,quantity),audit={};
 if(staff){const free=staffShop.freeOrder(ordered,role,u);ordered=free.item;audit=free.audit;}
 if(!Number.isSafeInteger(ordered.price)||ordered.price<0)fail('Prix total invalide.');
 if(expectedTotal!=null&&expectedTotal!==ordered.price||expectedUnitPrice!=null&&expectedUnitPrice!==ordered.unitPrice)fail('Le prix a changé. Recharge le catalogue avant de confirmer.',409);
 if(server.game==='dayz_ps'&&!(Number.isFinite(x)&&Number.isFinite(z)))require('./dayz-reward-orders.cjs').verifiedLink(db,g,server.id,u);
 let prepared,chosen;
 if(item.cmdVehicle&&item.deliveryMode===vehicles.MODE){
   if(source==='web'&&x===null)fail('Choisis le point de réapparition sur la carte.');
   chosen=x===null?positions.latest(db,g,server,u):{x,z};
   prepared=vehicles.prepare(db,server,ordered,chosen,id);
 }else if(!item.cmdVehicle&&item.deliveryMode==='dayz_restart'){
   if(current.staffCatalogTrial){
     const m=restart.map(db,server),p=x===null?positions.latest(db,g,server,u):{x,z};
     if(!m||!Number.isSafeInteger(Math.round(p.x))||!Number.isSafeInteger(Math.round(p.z))||p.x<=m.xMin||p.x>=m.xMax-4||p.z<=m.yMin||p.z>=m.yMax-4)fail('Choisis un point de livraison valide, éloigné du bord de la carte.');
     chosen={...p,x:Math.round(p.x),z:Math.round(p.z),y:null};
     prepared={serverId:server.id,items:require('./shop-items.cjs').items(ordered),deliveryMode:'dayz_restart',status:'staff_test_pending',staffTestPending:true,staffCatalogTrial:true};
   }else if(current.trial||(staffTrial&&!current.available)){const m=restart.map(db,server);if(!m||!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||x<=m.xMin||x>=m.xMax||z<=m.yMin||z>=m.yMax)fail('Choisis un point valide sur Sakhal.');chosen={x,z,y:null};prepared={serverId:server.id,items:require('./shop-items.cjs').items(ordered),deliveryMode:'dayz_restart',status:'staff_test_pending',staffTestPending:true,trialPaymentDeferred:!staff};}else{chosen=positions.choose(db,g,server,u,{x,y,z});prepared=restart.prepare(db,server,ordered,chosen);}
 }else fail('Mode de livraison non pris en charge par le shop DayZ.');
 const account=(db.bank?.accounts||[]).find(a=>a.guildId===g&&a.userId===u);
 if(!staff&&ordered.price>0&&(!account||!Number.isSafeInteger(account.bank)||account.bank<ordered.price))fail('Solde banque insuffisant.',409);
 const createdAt=new Date().toISOString();
 const purchase={id,guildId:g,userId:u,itemId,itemName:item.name,game:server.game,server:server.id,map:server.map,price:ordered.price,unitPrice:ordered.unitPrice,orderQuantity:quantity,...audit,source,checkoutSignature:signature,createdAt,...chosen,...prepared};
 const delivery={...purchase};
 if(!staff&&ordered.price>0&&!prepared.trialPaymentDeferred){account.bank-=ordered.price;db.economy||={currencies:[],transactions:[]};(db.economy.transactions||=[]).push({id:crypto.randomUUID(),guildId:g,userId:u,to:u,amount:-ordered.price,type:'shop_purchase',reason:item.name+' × '+quantity,orderId:id,createdAt});}
 (db.shopPurchases||=[]).push(purchase);(db.deliveries||=[]).push(delivery);
 return receipt(purchase);
}
function checkoutCart(db,{guildId:g,userId:u,roles=[],staff=false,lines,expectedTotal,expectedServer,expectedMapId,position={},requestId}){
 if(!snowflake(g)||!snowflake(u)||typeof staff!=='boolean')fail('Identité de panier invalide.');
 if(staff&&!staffShop.accessRole(db,g,roles))fail('Accès réservé aux rôles autorisés au shop staff.',403);
 if(!Array.isArray(lines)||lines.length<1||lines.length>20)fail('Le panier doit contenir de 1 à 20 articles différents.');
 if(lines.some(l=>!l||typeof l.itemId!=='string'||!Number.isSafeInteger(l.quantity)||l.quantity<1||l.quantity>100||!Number.isSafeInteger(l.expectedTotal)||l.expectedTotal<0)||new Set(lines.map(l=>l.itemId)).size!==lines.length)fail('Articles, quantités ou tarifs du panier invalides.');
 const total=lines.reduce((n,l)=>n+l.expectedTotal,0);if(!Number.isSafeInteger(total)||total!==expectedTotal)fail('Total du panier invalide.');
 const cartId=webId(g,u,requestId).replace('web-order-','web-cart-');
 const signature=crypto.createHash('sha256').update(JSON.stringify([g,u,staff,expectedServer,expectedMapId??null,position?.x??null,position?.y??null,position?.z??null,lines.map(l=>[l.itemId,l.quantity,l.expectedTotal])])).digest('hex');
 const old=(db.shopPurchases||[]).filter(p=>p.cartId===cartId);
 if(old.length){
   if(old.length!==lines.length||old.some(p=>p.guildId!==g||p.userId!==u||p.cartSignature!==signature))fail('Cette référence correspond à un autre panier.',409);
   return {id:cartId,price:old.reduce((n,p)=>n+p.price,0),orders:old.map(receipt),alreadyRecorded:true};
 }
 if(!staff&&total>0){const account=(db.bank?.accounts||[]).find(a=>a.guildId===g&&a.userId===u);if(!account||!Number.isSafeInteger(account.bank)||account.bank<total)fail('Solde banque insuffisant pour le panier.',409);}
 // Only stage the mutable parts. If any line fails, no order, debit, or ledger entry survives.
 const draft={...db,bank:structuredClone(db.bank),economy:structuredClone(db.economy),shopPurchases:[...(db.shopPurchases||[])],deliveries:[...(db.deliveries||[])]};
 const orders=[];
 for(const l of lines){
   const hex=crypto.createHash('sha256').update(JSON.stringify([cartId,l.itemId])).digest('hex').slice(0,32),lineRequest=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
   const order=checkout(draft,{guildId:g,userId:u,roles,staff,itemId:l.itemId,quantity:l.quantity,expectedTotal:l.expectedTotal,expectedServer,expectedMapId,position,requestId:lineRequest,source:'web'});
   if(order.alreadyRecorded)fail('Une ligne du panier est déjà enregistrée. Vérification requise.',409);
   for(const list of [draft.shopPurchases,draft.deliveries])Object.assign(list.find(p=>p.id===order.id),{cartId,cartSignature:signature});
   orders.push(order);
 }
 for(const key of ['bank','economy','shopPurchases','deliveries'])if(draft[key]!==undefined)db[key]=draft[key];
 return {id:cartId,price:total,orders};
}
module.exports={checkout,checkoutCart,webId,receipt};
