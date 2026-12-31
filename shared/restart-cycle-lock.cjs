'use strict';
// One mutation/power cycle at a time, across replicas and across local timers.
let busy=false;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function run(fn,{tryOnly=false,alreadyLocked=false}={}){
 if(alreadyLocked)return fn();
 const deadline=Date.now()+45000;
 while(busy){if(tryOnly)return null;if(Date.now()>=deadline)throw Error('Livraison en cours : réessaie après la fin du traitement.');await delay(200);}
 busy=true;let conn,locked=false;
 try{
  if(process.env.DATABASE_URL){
   conn=await(await require('../dashboard/lib/app-store.cjs').ready()).connect();
   do{locked=Boolean((await conn.query('SELECT pg_try_advisory_lock(221100,1704) AS locked')).rows[0]?.locked);if(locked)break;if(tryOnly)return null;if(Date.now()>=deadline)throw Error('Livraison en cours : réessaie après la fin du traitement.');await delay(250);}while(true);
  }
  return await fn();
 }finally{if(conn){if(locked){try{await conn.query('SELECT pg_advisory_unlock(221100,1704)');}catch(e){conn.release(e);conn=null;}}if(conn)conn.release();}busy=false;}
}
module.exports={run};
