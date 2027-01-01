'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {startDeliveryRecovery}=require('../lib/cmd-delivery-recovery');
test('recovery initializes ledger and quarantines stale dispatches without redispatch',async()=>{
 const calls=[];const stop=await startDeliveryRecovery({query:async(sql,args)=>{calls.push({sql,args});return {rows:[]};}},{intervalMs:60000,staleSeconds:300});
 try{assert.equal(calls.length,2);assert.match(calls[0].sql,/CREATE TABLE IF NOT EXISTS/);assert.match(calls[1].sql,/state='reconcile'/);assert.match(calls[1].sql,/WHERE state='dispatching'/);assert.deepEqual(calls[1].args,[300]);}finally{stop();}
});
