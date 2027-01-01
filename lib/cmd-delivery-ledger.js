'use strict';
const {randomUUID}=require('node:crypto');
// A durable dispatch ledger. An uncertain external side effect must never be retried blindly.
class DeliveryLedger {
 constructor(pool){this.pool=pool;}
 async init(){await this.pool.query(`CREATE TABLE IF NOT EXISTS cmd_delivery_ledger (
 tenant_id text NOT NULL, server_id text NOT NULL, order_id text NOT NULL,
 payload jsonb NOT NULL, state text NOT NULL DEFAULT 'pending'
 CHECK (state IN ('pending','dispatching','confirmed','reconcile')),
 attempt_id uuid, evidence jsonb, updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id,server_id,order_id))`);}
 async enqueue({tenantId,serverId,orderId,payload}){
 const r=await this.pool.query(`INSERT INTO cmd_delivery_ledger(tenant_id,server_id,order_id,payload)
 VALUES($1,$2,$3,$4::jsonb) ON CONFLICT(tenant_id,server_id,order_id) DO NOTHING RETURNING *`,[tenantId,serverId,orderId,JSON.stringify(payload)]);
 return r.rows[0]||null;}
 async claim({tenantId,serverId,orderId}){
 const r=await this.pool.query(`UPDATE cmd_delivery_ledger SET state='dispatching',attempt_id=$4,updated_at=now()
 WHERE tenant_id=$1 AND server_id=$2 AND order_id=$3 AND state='pending' RETURNING *`,[tenantId,serverId,orderId,randomUUID()]);
 return r.rows[0]||null;}
 async settle({tenantId,serverId,orderId,attemptId,confirmed,evidence}){
 if(confirmed===true && (!evidence || typeof evidence!=='object' || !Object.keys(evidence).length))throw new Error('Confirmation evidence required');
 const r=await this.pool.query(`UPDATE cmd_delivery_ledger SET state=$5,evidence=$6::jsonb,updated_at=now()
 WHERE tenant_id=$1 AND server_id=$2 AND order_id=$3 AND attempt_id=$4 AND state IN ('dispatching','reconcile') RETURNING *`,
 [tenantId,serverId,orderId,attemptId,confirmed===true?'confirmed':'reconcile',JSON.stringify(evidence??null)]);
 return r.rows[0]||null;}
 async quarantineStale(seconds=300){
 if(!Number.isSafeInteger(seconds)||seconds<1)throw new Error('Invalid timeout');
 const r=await this.pool.query(`UPDATE cmd_delivery_ledger SET state='reconcile',updated_at=now()
 WHERE state='dispatching' AND updated_at < now()-($1::integer * interval '1 second') RETURNING tenant_id,server_id,order_id`,[seconds]);return r.rows;}
}
module.exports={DeliveryLedger};
