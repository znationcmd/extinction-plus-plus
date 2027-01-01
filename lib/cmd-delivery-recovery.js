'use strict';
const {DeliveryLedger}=require('./cmd-delivery-ledger');
async function startDeliveryRecovery(db,{intervalMs=60000,staleSeconds=300,onError=()=>{}}={}){
 const ledger=new DeliveryLedger(db);await ledger.init();
 let busy=false,stopped=false;
 async function tick(){if(busy||stopped)return;busy=true;try{await ledger.quarantineStale(staleSeconds);}catch(e){onError(e);}finally{busy=false;}}
 await tick();const timer=setInterval(tick,intervalMs);timer.unref?.();
 return ()=>{stopped=true;clearInterval(timer);};
}
module.exports={startDeliveryRecovery};
