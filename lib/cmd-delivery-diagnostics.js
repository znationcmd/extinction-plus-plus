'use strict';
class DeliveryDiagnostics {
 constructor(db){this.db=db;}
 async list(tenant,server,{limit=50}={}){
  if(typeof tenant!=='string'||!tenant.trim()||typeof server!=='string'||!server.trim())throw Error('Tenant and server required');
  if(!Number.isInteger(limit)||limit<1||limit>200)throw Error('Invalid limit');
  const result=await this.db.query('SELECT order_id,state,updated_at FROM cmd_delivery_ledger WHERE tenant_id=$1 AND server_id=$2 ORDER BY updated_at DESC LIMIT $3',[tenant,server,limit]);
  return result.rows.map(row=>({orderId:row.order_id,state:row.state,updatedAt:row.updated_at,diagnostic:({pending:'Awaiting dispatch',dispatching:'Dispatch in progress; do not retry blindly',reconcile:'Uncertain outcome; verify provider evidence before retry',confirmed:'Delivery evidence recorded'})[row.state]||'Unknown state; manual review'}));
 }
}
module.exports={DeliveryDiagnostics};
