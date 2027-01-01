'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {DeliveryDiagnostics}=require('../lib/cmd-delivery-diagnostics');
test('delivery diagnostics scope queries to tenant and server and flag uncertain outcomes',async()=>{
 let args;const d=new DeliveryDiagnostics({query:async(sql,params)=>{args=params;assert.match(sql,/tenant_id=\$1 AND server_id=\$2/);return {rows:[{order_id:'o',state:'reconcile',updated_at:'2027-01-01'}]};}});
 const rows=await d.list('guild','map',{limit:10});assert.deepEqual(args,['guild','map',10]);assert.match(rows[0].diagnostic,/verify provider evidence/);
 await assert.rejects(d.list('','map'));await assert.rejects(d.list('guild','map',{limit:201}));
});
