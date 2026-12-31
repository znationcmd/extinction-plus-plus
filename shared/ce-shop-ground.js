'use strict';
// Pure CE generator. Does not mutate live mission files or enable paid orders.
const crypto=require('node:crypto');
// Four days give a full 72-hour pickup window after the initial restart/cleanup.
const PROTECTION_SECONDS=96*60*60;
function build(order){
 if(!order||typeof order.id!=='string'||!order.id||!Number.isFinite(order.x)||!Number.isFinite(order.z)||order.x<0||order.z<0||order.x>100000||order.z>100000)throw Error('Invalid order coordinates');
 if(order.y!=null&&(!Number.isFinite(order.y)||order.y< -100||order.y>3000))throw Error('Invalid altitude');
 if(!Array.isArray(order.items)||!order.items.length)throw Error('Missing items');
 let count=0;const events=[],positions=[];
 for(const item of order.items){
  if(!/^[A-Za-z0-9_]{1,100}$/.test(item.className)||!Number.isSafeInteger(item.quantity)||item.quantity<1||count+item.quantity>100)throw Error('Invalid item');
  for(let i=0;i<item.quantity;i++){
   const n=count++,name='ItemExtinction'+crypto.createHash('sha256').update(order.id+':'+n).digest('hex').slice(0,24);
   const x=(order.x+(n%10)*0.35).toFixed(3),z=(order.z+Math.floor(n/10)*0.35).toFixed(3);
   events.push('<event name="'+name+'"><nominal>1</nominal><min>1</min><max>1</max><lifetime>'+PROTECTION_SECONDS+'</lifetime><restock>'+PROTECTION_SECONDS+'</restock><saferadius>0</saferadius><distanceradius>0</distanceradius><cleanupradius>0</cleanupradius><flags deletable="1" init_random="0" remove_damaged="0"/><position>fixed</position><limit>child</limit><active>1</active><children><child lootmax="0" lootmin="0" max="1" min="1" type="'+item.className+'"/></children></event>');
   positions.push('<event name="'+name+'"><pos x="'+x+'" z="'+z+'" a="0"'+(order.y==null?'':' y="'+order.y+'"')+'/></event>');
  }
 }
 return {events,positions,count};
}
module.exports={build,PROTECTION_SECONDS};

