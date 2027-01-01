const {Readable}=require('node:stream');
const crypto=require('node:crypto');
const model=require('../dashboard/lib/restart-shop.cjs');
const files=require('./game-files');
const panel=require('../dashboard/lib/panel-api.cjs');
const servers=require('./rcon-tools');
const ce=require('./ce-shop-ftp');
const groundTest=require('./cmd-shop-ground-test.cjs');
const vehicle=require('../dashboard/lib/vehicle-ce.cjs');
const externalRestart=require('./nitrado-restart-delivery.cjs');
const scope=require('../dashboard/lib/dayz-scope.cjs');
const cryptoEvent=require('./restart-events.cjs');
const companions=require('./treasure-shop-companions.cjs');
const companionAttempt=new Map();
// Notify buyers only of verified workflow states. A completed restart is NOT proof
// that the objects appeared in game, so never call restart_spawn_unverified "livré".
const DM_STATES={
 restart_queued:'📦 Commande enregistrée. Livraison en attente du prochain cycle de redémarrage.',
 restart_reserved:'⏳ Commande réservée pour le prochain redémarrage DayZ.',
 restart_spawn_unverified:'🔎 Redémarrage terminé. Apparition des objets à vérifier en jeu avant confirmation de livraison.',
 restart_uncertain:'⚠️ Livraison non confirmée. Ta commande reste enregistrée et le staff doit la vérifier.',
 vehicle_active:'🚗 Installation du véhicule enregistrée après vérification des fichiers serveur.',
 vehicle_uncertain:'⚠️ Installation du véhicule à vérifier par le staff.',
 delivered:'✅ Livraison confirmée.',
 completed:'✅ Livraison confirmée.'
};
async function notifyBuyers(db,saveDb){
 const token=process.env.DISCORD_TOKEN||process.env.BOT_TOKEN;
 if(!token)return;
 let changes=0;
 for(const d of db.deliveries||[]){
  const state=String(d.status||'');
  const user=String(d.userId||'');
  if(!DM_STATES[state]||!/^\d{17,20}$/.test(user)||d.discordDmLastStatus===state)continue;
  // Do not announce a delivery for an internal staff test.
  if(d.staffGroundTest||d.staffTestPending)continue;
  try{
   const headers={Authorization:'Bot '+token,'Content-Type':'application/json'};
   const dm=await fetch('https://discord.com/api/v10/users/@me/channels',{method:'POST',headers,body:JSON.stringify({recipient_id:user}),signal:AbortSignal.timeout(6000)});
   if(!dm.ok)throw Error('DM channel HTTP '+dm.status);
   const channel=await dm.json();
   const message='**EXTINCTION++ RSS — Suivi de commande**\nCommande : \x60'+String(d.id||'').slice(0,100)+'\x60\n'+DM_STATES[state];
   const sent=await fetch('https://discord.com/api/v10/channels/'+channel.id+'/messages',{method:'POST',headers,body:JSON.stringify({content:message,allowed_mentions:{parse:[]}}),signal:AbortSignal.timeout(6000)});
   if(!sent.ok)throw Error('DM send HTTP '+sent.status);
   d.discordDmLastStatus=state;changes++;
  }catch(e){console.warn('SHOP BUYER DM FAILED order='+String(d.id).slice(0,60)+' '+String(e.message).slice(0,90));}
  if(changes>=15)break;
 }
 if(changes)await saveDb(db);
}
function findServer(db,g,id){return scope.servers(db,g).find(s=>s.id===id)||servers.findServer(db,g,id);}
const FILE='extinction-shop-orders.json';
const EMPTY=JSON.stringify({Objects:[]});
const running=s=>['started','running','online'].includes(s);
const stopped=s=>['stopped','offline'].includes(s);
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
async function write(db,s,b,payload,deps={}){
 const ftp=await (deps.connect||files.connect)(db,s);try{
  const cfg=JSON.parse((await files.download(ftp,b.missionPath+'/cfggameplay.json',0,1024*1024)).toString('utf8').replace(/^\uFEFF/,''));
  if(!cfg.WorldsData?.objectSpawnersArr?.includes(FILE))throw new Error('Référence Object Spawner absente.');
  const target=b.missionPath+'/'+FILE,before=(await files.download(ftp,target,0,1024*1024)).toString('utf8');
  const parsed=JSON.parse(before);if(!Array.isArray(parsed.Objects)||Object.keys(parsed).some(k=>k!=='Objects'))throw new Error('Fichier dédié non reconnu.');
  if(deps.checkOnly){if(parsed.Objects.length)throw new Error('Fichier dédié non vide avant le cycle.');return;}
  if(parsed.Objects.length&&digest(before)!==digest(b.payload))throw new Error('Un ancien fichier de livraison doit être vérifié.');
  await ftp.uploadFrom(Readable.from([payload]),target+'.tmp');
  if(digest((await files.download(ftp,target+'.tmp',0,1024*1024)).toString('utf8'))!==digest(payload))throw new Error('Transfert temporaire non confirmé.');
  // Only the dedicated file is replaced. Mission configuration and other spawners stay untouched.
  await ftp.rename(target+'.tmp',target);
  if(digest((await files.download(ftp,target,0,1024*1024)).toString('utf8'))!==digest(payload))throw new Error('Fichier final non confirmé.');
 }finally{ftp.close();}
}
function vehicleOutcome(db,b,outcome,now){
 for(const op of b.vehicleOps||[]){
  const status=outcome==='complete'?(op.action==='install'?'vehicle_active':'vehicle_cancelled'):outcome==='rejected'?(op.action==='install'?'vehicle_queued':'vehicle_cancel_queued'):'vehicle_uncertain';
  const fields={status};if(outcome==='complete')Object.assign(fields,op.action==='install'?{vehicleInstalledAt:new Date(now).toISOString()}:{vehicleCancelledAt:new Date(now).toISOString()});
  model.updateOrder(db,op.id,b.guildId,fields);
 }
}
function checkVehicleBatch(db,s,b){
 if(b.missionPath!==s.restartMissionPath||b.bootSeconds!==s.restartBootSeconds||!Array.isArray(b.vehicleOps)||!b.vehicleOps.length||b.vehicleOps.length>20||b.orderIds.length!==b.vehicleOps.length||new Set(b.orderIds).size!==b.orderIds.length)throw Error('Invalid vehicle batch');
 for(const op of b.vehicleOps){
  const d=vehicle.row(db,b.guildId,op.id);if(!d||!b.orderIds.includes(op.id)||d.restartBatchId!==b.id||d.serverId!==s.id||d.status!==(op.action==='install'?'vehicle_install_reserved':'vehicle_cancel_reserved'))throw Error('Vehicle reservation changed');
  const expected=vehicle.operation(db,s,{...d,status:op.action==='install'?'vehicle_queued':'vehicle_cancel_queued'});
  if(!require('node:util').isDeepStrictEqual(expected,op))throw Error('Vehicle operation changed');
 }
}
async function tick({loadDb,saveDb,now=Date.now(),...deps}){
 let db=await loadDb();
 // Recovery requested by the operator on 2026-12-31. Logs proved that this
 // particular batch failed at sending_stop, BEFORE CE files were written.
 // Never apply this to another uncertain batch or to an already recovered one.
 const recoveryId='cmd-ground-test-670a41266f8731ba9924fc242bd2208d';
 const recover=db.restartBatches?.find(b=>b.id===recoveryId);
 if(recover && !recover.safeStopRecovery20261231 && !global.__rssRecoveryDiagAt || recover && !recover.safeStopRecovery20261231 && now-(global.__rssRecoveryDiagAt||0)>300000){
  global.__rssRecoveryDiagAt=now;
  const found=findServer(db,recover.guildId,recover.serverId);
  let valid=false;try{valid=!!(found&&require('./cmd-shop-ground-test.cjs').validBatch(db,{...found,guildId:recover.guildId},recover));}catch(e){console.warn('SHOP RECOVERY VALIDATION '+String(e.message).slice(0,100));}
  console.info('SHOP RECOVERY DIAGNOSTIC '+JSON.stringify({batch:recover.id,status:recover.status,error:recover.error,staffGroundTest:recover.staffGroundTest,ceOrder:!!recover.ceOrder,shopLockTrial:recover.shopLockTrial,staffTreasureTest:recover.staffTreasureTest,valid,serverFound:!!found,orderStates:(db.deliveries||[]).filter(d=>recover.orderIds?.includes(d.id)).map(d=>d.status)}));
 }
 if(recover?.status==='uncertain' && !recover.safeStopRecovery20261231 &&
    recover.error?.includes('Cycle interrompu') &&
    (db.deliveries||[]).some(d=>recover.orderIds?.includes(d.id)&&d.status==='restart_uncertain')){
   const found=findServer(db,recover.guildId,recover.serverId);
   // Companion validation expects restart_reserved, but a failed cycle marks
   // every order restart_uncertain. Restore statuses in memory for validation,
   // and roll back all changes if any CE/coordinate check fails.
   const restoreRows=(db.deliveries||[]).filter(d=>recover.orderIds?.includes(d.id)&&d.guildId===recover.guildId);
   const previousStates=restoreRows.map(d=>({d,status:d.status}));
   for(const row of restoreRows)row.status='restart_reserved';
   let recoveryValid=false;
   try{recoveryValid=!!(found && recover.staffGroundTest===true && recover.ceOrder &&
      require('./cmd-shop-ground-test.cjs').validBatch(db,{...found,guildId:recover.guildId},recover));}
   catch(e){console.warn('SHOP RECOVERY VALIDATION ERROR '+String(e.message).slice(0,160));}
   if(!recoveryValid)for(const row of previousStates)row.d.status=row.status;
   if(recoveryValid){
     recover.safeStopRecovery20261231=true;
     recover.status='requested';
     recover.changedAt=now;
     delete recover.eventRestartNotice;
     for(const orderId of recover.orderIds||[])model.updateOrder(db,orderId,recover.guildId,{status:'restart_reserved'});
     await saveDb(db);
     console.info('SHOP SAFE RECOVERY REQUEUED batch='+recoveryId+' previous_phase=sending_stop');
   }
 }
 // Resume the specific failed start only after verifying every staged CE file.
 if(recover?.status==='uncertain' && recover.staffTreasureTest===true && recover.cePlan && recover.safeStopRecovery20261231===true && String(recover.error||'').includes('Cycle interrompu')){
  const found=findServer(db,recover.guildId,recover.serverId);
  if(found){
   const s={...found,guildId:recover.guildId};
   try{
    const observed=await (deps.status||panel.status)(db,s);
    if(stopped(observed.status)||running(observed.status)){
     const p=ce.unpackPlan(recover.cePlan);
     const ftp=await files.connect(db,s);
     try{for(let i=0;i<p.paths.length;i++){
      const data=await files.download(ftp,s.restartMissionPath+'/'+p.paths[i],0,8*1024*1024);
      if(crypto.createHash('sha256').update(data.toString('utf8')).digest('hex')!==p.updatedHashes[i])throw Error('CE file mismatch; recovery requires reconciliation');
     }}finally{ftp.close();}
     // Do not trigger a restart or infer a spawn from a running server.
     console.info('SHOP RECOVERY FILES VERIFIED batch='+recover.id+' status='+observed.status);
     if(!running(observed.status))return;
     const marker=externalRestart.epoch(observed.lastStatusChange);
     if(!Number.isFinite(marker)||marker<=Number(recover.changedAt||0))return;
     recover.status='loading';recover.startedObservedAt=now;
     recover.changedAt=now;
     for(const id of recover.orderIds||[])model.updateOrder(db,id,recover.guildId,{status:'restart_reserved'});
     await saveDb(db);
     console.info('SHOP VERIFIED START RECOVERY '+recover.id+' phase='+recover.status);
    }
   }catch(e){console.warn('SHOP VERIFIED START RECOVERY BLOCKED '+String(e.message).slice(0,160));}
  }
 }
 try{await externalRestart.poll(db,{saveDb,now,status:deps.status||panel.status,findServer});}catch(e){console.warn('SHOP EXTERNAL RESTART WATCH ERROR '+String(e.message).slice(0,160));db=await loadDb();}for(const d of (db.deliveries||[]).filter(d=>d.status==='staff_test_pending'&&d.staffTestPending&&!d.staffCatalogTrial)){try{const found=findServer(db,d.guildId,d.serverId);if(found&&await groundTest.queueShopTrial(db,{...found,guildId:d.guildId})){await saveDb(db);console.log('SHOP LOCK TRIAL QUEUED '+d.id);break;}}catch(e){console.warn('SHOP LOCK TRIAL BLOCKED '+e.message);}}const ids=(db.restartBatches||[]).filter(b=>!['complete','reviewed','rejected','uncertain'].includes(b.status)).map(b=>b.id);
 for(const id of ids){db=await loadDb();const b=db.restartBatches?.find(b=>b.id===id);if(!b)continue;const found=findServer(db,b.guildId,b.serverId),s=found&&{...found,guildId:b.guildId};
  try{
   if(!s)throw new Error('Serveur absent.');
   if(require('./treasure-position-test.cjs').hold(db,s,b))continue;
   // A process restart between persisting sending_stop and persisting waiting_stop
   // must not discard an otherwise safe delivery. No CE files have been written yet.
   if(b.status==='sending_stop'){
    const observed=await (deps.status||panel.status)(db,s);
    if(stopped(observed.status)){
     b.status='waiting_stop';b.changedAt=now;await saveDb(db);
     console.info('SHOP RESTART RECOVERED STOP batch='+b.id);
    }else if(running(observed.status)){
     if(now-Number(b.changedAt||now)>900000)throw Error('Arrêt Nitrado non confirmé après 15 minutes.');
     continue;
    }else continue;
   }
   // These phases may already have modified CE files; never replay blindly.
   if(['writing','sending_start','clearing'].includes(b.status))throw new Error('Opération interrompue.');
   const statusInfo=await (deps.status||panel.status)(db,s),status=statusInfo.status;
   if(b.status==='requested'){
    if(!b.ceOrder&&!b.vehicleOps&&!b.staffGroundTest){
     if(!running(status))continue;
     const marker=externalRestart.epoch(statusInfo.lastStatusChange);
     if(!Number.isFinite(marker)||marker<=0)continue;
     await (deps.write||write)(db,s,b,EMPTY,{...deps,checkOnly:true});
     b.status='staging_live';b.stagedBootMarker=marker;b.changedAt=now;await saveDb(db);
     await (deps.write||write)(db,s,b,b.payload,deps);
     b.status='awaiting_external_restart';b.changedAt=now;await saveDb(db);
     console.info('SHOP LIVE FILE STAGED batch='+b.id);continue;
    }
    if(b.staffTreasureTest&&!b.cePlan&&(!companionAttempt.has(b.id)||now<companionAttempt.get(b.id)||now-companionAttempt.get(b.id)>=60000||Date.parse(b.eventRestartNotice?.dueAt)<=now)){
     companionAttempt.set(b.id,now);
     try{const attached=await (deps.attachCompanions||companions.attach)(db,s,b,{checkClasses:deps.checkCompanionClasses});if(attached.length){await saveDb(db);console.info('SHOP ORDERS ATTACHED TO EVENT batch='+b.id+' orders='+attached.join(','));}}catch(e){console.warn('SHOP EVENT COMPANIONS WAITING',e.code||e.name);continue;}
    }
    if(b.externalRestart&&(!running(status)||!groundTest.empty(statusInfo))){if(now-Date.parse(b.createdAt)>30*60*1000)throw Error('Serveur non disponible et vide après redémarrage externe.');continue;}
    if(!running(status)&&!stopped(status)){b.firstCheckedAt??=now;if(now-b.firstCheckedAt>900000)throw new Error('État initial non confirmé.');await saveDb(db);continue;}
    if(cryptoEvent.eventName(b)){if(!(await cryptoEvent.beforeStop({db,s,b,now,saveDb,announce:deps.announceEvent}))||!groundTest.empty(statusInfo))continue;}
    if(b.vehicleOps){checkVehicleBatch(db,s,b);if(b.vehicleOps.some(op=>op.staffVehicleTest)&&!groundTest.empty(statusInfo))throw Error('Test véhicule : serveur vide requis.');b.cePlan=await (deps.planVehicles||ce.planVehicles)(db,s,b.vehicleOps);await saveDb(db);}else if(b.ceOrder){if(b.staffGroundTest){if(!groundTest.validBatch(db,s,b)||!groundTest.empty(statusInfo))throw Error('Test staff non conforme ou joueurs connectés.');}else if(s.restartCEValidated!==true)throw Error('CE delivery not validated');b.cePlan=await (deps.planCE||ce.plan)(db,s,b.ceOrder,{additionalOrders:b.companionOrders||[]});await saveDb(db);}else await (deps.write||write)(db,s,b,EMPTY,{...deps,checkOnly:true});
    if(b.externalRestart||b.staffGroundTest){const current=await (deps.status||panel.status)(db,s);if(b.externalRestart?(!running(current.status)||!groundTest.empty(current)):!groundTest.empty(current))continue;}
    if(running(status)){b.status='sending_stop';b.changedAt=now;await saveDb(db);await (deps.power||panel.power)(db,s,'stop');}
    b.status='waiting_stop';b.changedAt=now;await saveDb(db);if(b.cePlan?.persistenceMode==='retire_96h')console.info('SHOP PERSISTENCE PLAN READY batch='+b.id+' protection='+b.cePlan.protectionSeconds+' classes='+b.cePlan.protectedClasses.length);
   }else if(b.status==='staging_live'){
    throw Error('Live staging interrupted; reconcile dedicated file before retry');
   }else if(b.status==='awaiting_external_restart'){
    if(!running(status))continue;
    const marker=externalRestart.epoch(statusInfo.lastStatusChange);
    if(!Number.isFinite(marker)||marker<=b.stagedBootMarker||marker<b.changedAt)continue;
    b.status='loading';b.startedObservedAt=now;await saveDb(db);
   }else if(b.status==='waiting_stop'){
    if(!stopped(status)){if(now-b.changedAt>900000)throw new Error('Arrêt non confirmé.');continue;}
    b.status='writing';await saveDb(db);if(b.vehicleOps){checkVehicleBatch(db,s,b);await (deps.applyCE||ce.apply)(db,s,b.cePlan,{status:async(d,t)=>(await (deps.status||panel.status)(d,t)).status,backup:async()=>{await saveDb(db);}});}else if(b.ceOrder){await (deps.applyCE||ce.apply)(db,s,b.cePlan,{status:async(d,t)=>(await (deps.status||panel.status)(d,t)).status,backup:async()=>{await saveDb(db);}});}else await (deps.write||write)(db,s,b,b.payload,deps);
    b.status='sending_start';await saveDb(db);await (deps.power||panel.power)(db,s,'start');b.status='waiting_start';b.changedAt=now;await saveDb(db);
   }else if(b.status==='waiting_start'){
    if(!running(status)){if(now-b.changedAt>900000)throw new Error('Démarrage non confirmé.');continue;}
    b.status='loading';b.startedObservedAt=now;await saveDb(db);
   }else if(b.status==='ce_cleanup_stop'){
    if(!stopped(status)){if(now-b.changedAt>900000)throw Error('CE cleanup stop not confirmed');if(running(status)&&groundTest.empty(statusInfo)&&now-b.changedAt>60000&&now-(b.cleanupRetryAt||0)>60000){b.cleanupRetryAt=now;await saveDb(db);const current=await (deps.status||panel.status)(db,s);if(running(current.status)&&groundTest.empty(current))await (deps.power||panel.power)(db,s,'stop');}continue;}
    b.status='clearing';await saveDb(db);await (deps.restoreCE||ce.restore)(db,s,b.cePlan,{status:async(d,t)=>(await (deps.status||panel.status)(d,t)).status});b.status='sending_start';await saveDb(db);await (deps.power||panel.power)(db,s,'start');b.status='ce_cleanup_start';b.changedAt=now;await saveDb(db);if(b.cePlan?.persistenceMode==='retire_96h')console.info('SHOP PERSISTENT EVENTS RETIRED batch='+b.id+' no_respawn=true');
   }else if(b.status==='ce_cleanup_start'){
    if(!running(status)){if(now-b.changedAt>900000)throw Error('CE cleanup start not confirmed');continue;}b.status='complete';b.completedAt=new Date(now).toISOString();const protection=b.cePlan?.persistenceMode==='retire_96h'?{persistencePolicy:'ce_retired_96h',pickupWindowUntil:new Date(now+72*3600000).toISOString(),persistenceVerified:false}:{};for(const orderId of b.orderIds)model.updateOrder(db,orderId,b.guildId,{status:'restart_spawn_unverified',restartCompletedAt:b.completedAt,...protection});await saveDb(db);
   }else if(b.status==='loading'){
    if(!running(status))throw new Error('Serveur interrompu avant le nettoyage.');
    if(now-b.startedObservedAt<b.bootSeconds*1000)continue;
    if(b.vehicleOps){
     // The CE event must remain across all future restarts. Never restore/clear it after spawning.
     await (deps.verifyVehicles||ce.verifyApplied)(db,s,b.cePlan);
     b.status='complete';b.completedAt=new Date(now).toISOString();vehicleOutcome(db,b,'complete',now);await saveDb(db);continue;
    }
    if(b.ceOrder){if(!groundTest.empty(statusInfo))continue;if(cryptoEvent.eventName(b)&&!b.staffTreasureTest&&!(await cryptoEvent.beforeStop({db,s,b,now,saveDb,announce:deps.announceEvent,cleanup:true})))continue;const current=await (deps.status||panel.status)(db,s);if(!running(current.status)||!groundTest.empty(current))continue;b.status='ce_cleanup_stop';b.changedAt=now;try{await saveDb(db);}catch(e){if(/lock timeout|deadlock|serialization failure/i.test(String(e.message))){console.warn('SHOP CLEANUP SQL RETRY batch='+b.id);continue;}throw e;}await (deps.power||panel.power)(db,s,'stop');continue;}
    b.status='clearing';await saveDb(db);await (deps.write||write)(db,s,b,EMPTY,deps);
    b.status='complete';b.completedAt=new Date(now).toISOString();for(const orderId of b.orderIds)model.updateOrder(db,orderId,b.guildId,{status:'restart_spawn_unverified',restartCompletedAt:b.completedAt});await saveDb(db);
   }
  }catch(e){console.error('RSS restart delivery failure',JSON.stringify({batchId:b.id,serverId:b.serverId,phase:b.status,reason:String(e?.message||'Unknown error').replace(/(?:https?:\/\/|ftp:\/\/)[^\s]+/gi,'[redacted]').slice(0,240)}));if(b.status==='requested'){b.status='rejected';b.error=b.vehicleOps?'Préparation véhicule refusée avant toute action du serveur. Vérifie la classe, l’événement CE et (pour un test) le serveur vide.':'Préparation refusée avant toute action du serveur. Vérifie la configuration et le fichier dédié vide puis relance Redémarrer.';if(b.vehicleOps)vehicleOutcome(db,b,'rejected',now);else for(const orderId of b.orderIds)model.updateOrder(db,orderId,b.guildId,{status:companions.rejectedStatus(b,orderId)||((b.shopLockTrial||b.staffCatalogTrial)?'staff_test_pending':b.staffGroundTest?'cancelled':'restart_queued')});await saveDb(db);continue;}b.status='uncertain';b.error=b.vehicleOps?'Cycle véhicule interrompu : vérifier events.xml et cfgeventspawns.xml, ne pas recréer le véhicule.':'Cycle interrompu ou fichiers non confirmés. Vérifie le panel et le fichier extinction-shop-orders.json avant toute reprise.';if(b.vehicleOps)vehicleOutcome(db,b,'uncertain',now);else for(const orderId of b.orderIds)model.updateOrder(db,orderId,b.guildId,{status:'restart_uncertain'});await saveDb(db);}
 }
  try{await notifyBuyers(await loadDb(),saveDb);}catch(e){console.warn('SHOP BUYER DM POLL '+String(e.message).slice(0,100));}
}
async function powerUnlocked({db,server,action,actorId,saveDb,fetcher,status=panel.status,queueTrial=groundTest.queueStaffCatalogTrial,begin=model.begin}){
 const s={...server},active=model.active(db,s);if(active){if(action==='restart'&&active.status==='awaiting_external_restart'){await panel.power(db,s,action,fetcher);return 'Redémarrage demandé avec fichier de livraison préparé.';}if(action==='restart'&&active.staffTreasureTest&&active.status==='requested'&&!active.cePlan){const attached=await companions.attach(db,s,active);if(attached.length)await saveDb(db);return 'Redémarrage événementiel déjà programmé : commandes compatibles intégrées au même cycle, préavis de sécurité conservé.';}throw new Error('Lot de livraison actif : attendre la fin ou traiter sa reprise avant toute action du panel.');}
 const pending=(db.deliveries||[]).some(d=>d.guildId===s.guildId&&d.serverId===s.id&&externalRestart.pending(d));
 const prepare=action==='restart'||action==='start'&&pending&&stopped((await status(db,s,fetcher)).status);
 if(prepare&&(s.restartShopEnabled||(db.deliveries||[]).some(d=>d.guildId===s.guildId&&d.serverId===s.id&&d.status==='vehicle_cancel_queued'&&d.deliveryMode===vehicle.MODE))){const batch=begin(db,s,actorId);if(batch){await saveDb(db);return batch.vehicleOps?'Redémarrage avec opérations véhicules placé en file. Les événements permanents restent en place ; aucun deuxième redémarrage de nettoyage.':'Redémarrage avec livraison placé en file. Le bot arrêtera, préparera puis démarrera le serveur ; confirmation en jeu par le staff requise.';}}
 if(prepare){
  try{const trial=await queueTrial(db,s);if(trial){await saveDb(db);return 'Redémarrage avec commande test staff placé en file (serveur vide et classes vérifiées). Confirme ensuite les objets en jeu.';}}
  catch(e){console.warn('SHOP STAFF TRIAL BLOCKED '+String(e.message).slice(0,160));}
 }
 await panel.power(db,s,action,fetcher);return 'Demande acceptée par le panel. Vérifie ensuite le statut du serveur.';
}
async function power(options){return require('./restart-cycle-lock.cjs').run(async()=>{if(options.loadDb){const db=await options.loadDb(),s=findServer(db,options.server.guildId,options.server.id);if(!s||s.enabled===false)throw Error('Serveur absent ou désactivé.');return powerUnlocked({...options,db,server:{...s,guildId:options.server.guildId}});}return powerUnlocked(options);},{alreadyLocked:options.cycleLocked});}
async function recoverUnlocked({db,server,batchId,note,actorId,saveDb,...deps}){
 const b=db.restartBatches?.find(b=>b.id===batchId&&b.guildId===server.guildId&&b.serverId===server.id);
 if(!b||b.status!=='uncertain')throw new Error('Lot incertain introuvable.');
 if(typeof note!=='string'||note.trim().length<10||note.length>1000)throw new Error('Compte rendu de vérification en jeu et du panel requis.');
 const state=(await (deps.status||panel.status)(db,server)).status;if(!running(state)&&!stopped(state))throw new Error('Attends un état stable du serveur.');
 if(b.vehicleOps){
  // A possibly installed vehicle must never be recreated or rolled back on retry.
  if(!running(state))throw Error('Serveur démarré et vérification en jeu requise pour le lot véhicule.');
  await (deps.verifyVehicles||ce.verifyApplied)(db,server,b.cePlan);
  b.status='reviewed';b.reviewedBy=actorId;b.reviewNote=note.trim();b.reviewedAt=new Date().toISOString();vehicleOutcome(db,b,'complete',Date.now());await saveDb(db);
  return 'Fichiers des véhicules vérifiés : opérations permanentes réconciliées, aucune recréation.';
 }
 if(b.ceOrder){if(!stopped(state))throw Error('Stop server before CE recovery');await ce.restore(db,server,b.cePlan,{status:async(d,t)=>(await (deps.status||panel.status)(d,t)).status});}else await (deps.write||write)(db,server,b,EMPTY,deps);
 b.status='reviewed';b.reviewedBy=actorId;b.reviewNote=note.trim();b.reviewedAt=new Date().toISOString();
 for(const orderId of b.orderIds)model.updateOrder(db,orderId,b.guildId,{status:'restart_spawn_unverified'});
 await saveDb(db);return 'Fichier de livraison vidé et reprise débloquée. Confirme ou annule séparément chaque commande après vérification en jeu.';
}
async function recover(options){return require('./restart-cycle-lock.cjs').run(async()=>{const db=options.loadDb?await options.loadDb():options.db;return recoverUnlocked({...options,db});});}
module.exports={tick,write,power,recover,FILE,EMPTY};

