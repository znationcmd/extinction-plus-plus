'use strict';
// Fold compatible pending purchases into the already announced CE event.
const ground=require('./cmd-shop-ground-test.cjs'),model=require('../dashboard/lib/restart-shop.cjs'),{isDeepStrictEqual:same}=require('node:util');
const pendingStaff=d=>d.status==='staff_test_pending'&&d.staffShop===true&&d.staffTestPending===true&&d.staffCatalogTrial===true&&d.price===0;
const pendingNormal=d=>d.status==='restart_queued';
const finitePoint=(m,d)=>Number.isFinite(d.x)&&Number.isFinite(d.z)&&d.x>=m.xMin+1&&d.z>=m.yMin+1&&d.x<=m.xMax-4&&d.z<=m.yMax-4&&(d.y==null||Number.isFinite(d.y)&&d.y>=-100&&d.y<=3000);
function eligible(db,s,m,d){
 if(d.guildId!==s.guildId||d.serverId!==s.id||d.deliveryMode!=='dayz_restart'||!finitePoint(m,d)||!Array.isArray(d.items)||!d.items.length||!d.userId)return false;
 if(d.items.some(i=>!/^[A-Za-z0-9_]{1,100}$/.test(i.className)||!Number.isSafeInteger(i.quantity)||i.quantity<1))return false;
 if(pendingStaff(d))return true;
 if(!pendingNormal(d)||s.restartCEValidated!==true)return false;
 try{model.prepare(db,s,{kitItems:JSON.stringify(d.items)},{x:d.x,y:d.y,z:d.z});return true;}catch{return false;}
}
const count=items=>items.reduce((n,i)=>n+i.quantity,0);
function groups(rows){
 const seen=new Set(),out=[];
 for(const d of rows){if(seen.has(d.id))continue;const group=rows.filter(r=>r.id===d.id||d.cartId&&d.cartId===r.cartId&&d.userId===r.userId&&d.x===r.x&&d.z===r.z&&d.y===r.y&&d.status===r.status);for(const r of group)seen.add(r.id);out.push(group);}
 return out;
}
function validate(db,s,b,m){
 const rows=b.companionOrders||[];
 if(!Array.isArray(rows)||b.orderIds?.[0]!==b.ceOrder?.id||rows.length>19)return false;
 const ids=[b.ceOrder.id],primary=ids[0];let total=count(b.ceOrder.items);
 for(const c of rows){
  if(typeof c.id!=='string'||!Array.isArray(c.orderIds)||!c.orderIds.length||c.id!==c.orderIds[0]||!Array.isArray(c.items)||!finitePoint(m,c)||!['staff_test_pending','restart_queued'].includes(c.sourceStatus))return false;
  const ds=c.orderIds.map(id=>(db.deliveries||[]).find(d=>d.id===id&&d.guildId===s.guildId&&d.serverId===s.id));
  if(!['complete','reviewed','rejected'].includes(b.status)){
   if(ds.some(d=>!d||d.status!=='restart_reserved'||d.restartBatchId!==b.id||d.x!==c.x||d.z!==c.z||(d.y??null)!==(c.y??null)))return false;
   if(!ds.every(d=>eligible(db,s,m,{...d,status:c.sourceStatus})))return false;
   if(ds.length>1&&ds.some(d=>!ds[0].cartId||d.cartId!==ds[0].cartId||d.userId!==ds[0].userId))return false;
   if(!same(ds.flatMap(d=>d.items),c.items))return false;
  }
  try{require('./ce-shop-ground.js').build(c);}catch{return false;}
  total+=count(c.items);ids.push(...c.orderIds);
 }
 return primary&&total<=100&&ids.length<=20&&new Set(ids).size===ids.length&&same(b.orderIds,ids);
}
async function attach(db,s,b,{checkClasses=ground.missingClasses}={}){
 if(!b.staffTreasureTest||b.status!=='requested'||b.startedObservedAt||b.cePlan)return [];
 const m=ground.validServer(db,s.guildId,s);if(!ground.validBatch(db,s,b))return [];
 const all=(db.deliveries||[]).filter(d=>eligible(db,s,m,d));
 if(!all.length)return [];
 const classes=[...new Set(all.flatMap(d=>d.items.map(i=>i.className)))],missing=new Set(await checkClasses(db,s,classes));
 const saved=[];let total=count(b.ceOrder.items)+(b.companionOrders||[]).reduce((n,c)=>n+count(c.items),0);
 for(const group of groups(all)){
  const items=group.flatMap(d=>d.items),n=count(items),d=group[0];if(total+n>100||b.orderIds.length+group.length>20||items.some(i=>missing.has(i.className)))continue;
  const c={id:d.id,orderIds:group.map(d=>d.id),sourceStatus:d.status,x:d.x,z:d.z,...(Number.isFinite(d.y)?{y:d.y}:{}),items};
  try{require('./ce-shop-ground.js').build(c);}catch{continue;}
  (b.companionOrders||=[]).push(c);b.orderIds.push(...c.orderIds);total+=n;
  for(const a of group){model.updateOrder(db,a.id,s.guildId,{status:'restart_reserved',restartBatchId:b.id});saved.push(a.id);}
 }
 return saved;
}
function rejectedStatus(b,id){return (b.companionOrders||[]).find(c=>c.orderIds.includes(id))?.sourceStatus||null;}
module.exports={attach,validate,rejectedStatus};
