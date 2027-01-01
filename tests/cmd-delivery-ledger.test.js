'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DeliveryLedger}=require('../lib/cmd-delivery-ledger');
const key={tenantId:'guild',serverId:'map',orderId:'order'};
test('claim is conditional and scoped to tenant/server/order',async()=>{
 let call;const ledger=new DeliveryLedger({query:async(...args)=>{call=args;return {rows:[]}}});
 assert.equal(await ledger.claim(key),null);
 assert.match(call[0],/state='pending'/);assert.deepEqual(call[1].slice(0,3),['guild','map','order']);
});
test('confirmation without evidence is rejected before SQL',async()=>{
 const ledger=new DeliveryLedger({query:async()=>{throw Error('unexpected query')}});
 await assert.rejects(ledger.settle({...key,attemptId:'a',confirmed:true}),/evidence/);
});
test('uncertain dispatch is quarantined rather than replayed',async()=>{
 let call;const ledger=new DeliveryLedger({query:async(...args)=>{call=args;return {rows:[]}}});
 await ledger.quarantineStale(60);assert.match(call[0],/SET state='reconcile'/);assert.deepEqual(call[1],[60]);
 await assert.rejects(ledger.quarantineStale(-1),/Invalid timeout/);
});
test('duplicate enqueue does not overwrite existing payload',async()=>{
 let call;const ledger=new DeliveryLedger({query:async(...args)=>{call=args;return {rows:[]}}});
 assert.equal(await ledger.enqueue({...key,payload:{item:'test'}}),null);
 assert.match(call[0],/ON CONFLICT.*DO NOTHING/);
});
