'use strict';
// A restart outside the bot is only a trigger. Never edit CE files during a
// Nitrado restart, and never try to race the host's automatic start.
const model=require('../dashboard/lib/restart-shop.cjs');
const hosting=require('../dashboard/lib/hosting.cjs');
const scope=require('../dashboard/lib/dayz-scope.cjs');
const ground=require('./cmd-shop-ground-test.cjs');
const vehicle=require('../dashboard/lib/vehicle-ce.cjs');
const isRunning=s=>['started','running','online'].includes(s);
const transition=s=>['restarting','restart','starting','stopping','stopped','offline'].includes(s);
const MAX_WAIT=30*60*1000, COOLDOWN=60*1000;
const STARTED_AT=Date.now()-Math.floor(process.uptime()*1000);
const reports=new Map();
function report(key,state,now){const old=reports.get(key);if(!old||old.state!==state||now-old.at>=300000){reports.set(key,{state,at:now});console.info('SHOP RESTART WATCH '+key+' '+state);}}
const batchTime=b=>Date.parse(b.completedAt||b.reviewedAt||b.createdAt)||0;
function lastEvent(db,s){return (db.restartBatches||[]).filter(b=>b.guildId===s.guildId&&b.serverId===s.id&&b.status==='complete'&&(b.staffTreasureTest===true||b.eventName)).sort((a,b)=>batchTime(b)-batchTime(a))[0];}
function epoch(raw){
 if(raw===null||raw===undefined||raw==='')return null;
 let n;if(typeof raw==='number'||typeof raw==='string'&&/^\d{10,13}$/.test(raw)){n=Number(raw);if(n<1e12)n*=1000;}
 else if(typeof raw==='string'&&/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(raw)){n=Date.parse(raw.endsWith('Z')||/[+-]\d\d:?\d\d$/.test(raw)?raw:raw.replace(' ','T')+'Z');}
 return Number.isFinite(n)&&n>=946684800000?n:null;
}
function enabled(s,owner=process.env.GUILD_ID){
 if(!s||s.enabled===false||s.shopEnabled===false||!['dayz_ps','dayz_xbox','dayz_pc'].includes(s.game)||!hosting.isNitrado(s)||s.apiType&&s.apiType!=='nitrado'||!/^\d+$/.test(String(s.nitradoId||s.nitradoServiceId||'')))return false;
 if(s.externalRestartDeliveryEnabled===false)return false;
 return s.externalRestartDeliveryEnabled===true||s.restartShopEnabled===true||Boolean(owner&&String(s.guildId)===String(owner)&&require('../dashboard/lib/dayz-positions.cjs').target(s));
}
function pending(d){
 return d.deliveryMode==='dayz_restart'&&(d.status==='restart_queued'||d.status==='staff_test_pending'&&d.staffTestPending===true&&d.staffCatalogTrial===true&&d.staffShop===true&&d.price===0)
 ||d.deliveryMode===vehicle.MODE&&['vehicle_queued','vehicle_cancel_queued'].includes(d.status);
}
function lastInternal(db,s){
 return (db.restartBatches||[]).filter(b=>b.guildId===s.guildId&&b.serverId===s.id&&['complete','reviewed','rejected'].includes(b.status)).reduce((n,b)=>Math.max(n,Date.parse(b.completedAt||b.reviewedAt||b.createdAt)||0),0);
}
function observe(previous,info,{now,oldestOrderAt,internalAt=0,startedAt=STARTED_AT,identity,acceptRecentBoot=false}){
 if(!info||info.source&&info.source!=='nitrado')return previous;
 info={...info,status:String(info.status||'').trim().toLowerCase()};
 if(!isRunning(info.status)&&!transition(info.status))return previous;
 let old=previous?.identity===identity?previous:null;
 const floor=Math.max(oldestOrderAt||0,internalAt||0);
 const marker=epoch(info.lastStatusChange),fresh=marker!==null&&marker<=now+10000&&now-marker<MAX_WAIT&&marker>floor;
 let next={...(old||{}),identity};
 // A consumed trigger cannot be repeated by our own stop/start or a stale API timestamp.
 if(internalAt>(next.internalAt||0)){next={identity,internalAt,marker:next.marker,consumed:next.consumed};old=old?{...old,transitionAt:null}:null;}
 if(next.signal&&((next.signal.kind==='event'?next.signal.bootAt<floor:next.signal.bootAt<=floor)||now-next.signal.observedAt>MAX_WAIT)){delete next.signal;delete next.lastAttempt;}
 if(transition(info.status)){
   if(!next.transitionAt&&now>=floor)next.transitionAt=now;
   next.observedStatus=info.status;return next;
 }
 const newerMarker=fresh&&marker>(old?.marker||0)&&marker>(old||acceptRecentBoot?floor:Math.max(floor,startedAt));
 const seenTransition=old?.transitionAt&&old.transitionAt>=floor&&now-old.transitionAt<MAX_WAIT;
 if(newerMarker||seenTransition){
   const bootAt=newerMarker?marker:now,token=newerMarker?'nitrado:'+marker:'transition:'+old.transitionAt;
   if(next.consumed!==token&&(!next.signal||next.signal.token!==token)){next.signal={token,bootAt,observedAt:now};delete next.lastAttempt;}
 }
 if(marker!==null&&marker<=now+10000)next.marker=Math.max(next.marker||0,marker);
 delete next.transitionAt;next.observedStatus=info.status;return next;
}
async function poll(db,{saveDb,now=Date.now(),status,findServer,queueTrial=ground.queueStaffCatalogTrial,begin=model.begin,owner,startedAt=STARTED_AT}){
 const groups=new Map();
 for(const d of db.deliveries||[]){if(!pending(d)||typeof d.guildId!=='string'||typeof d.serverId!=='string')continue;const key=d.guildId+':'+d.serverId;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(d);}
 // Only poll servers with real pending deliveries. Limit work per worker tick.
 for(const [key,orders] of [...groups].slice(0,20)){
  const first=orders[0],found=findServer(db,first.guildId,first.serverId),s=found&&{...found,guildId:first.guildId};
  if(!s||s.id!==first.serverId){report(key,'server_missing',now);continue;}
  if(!enabled(s,owner)||!scope.allowedServer(db,s.guildId,s)){report(key,'disabled_or_outside_scope',now);continue;}
  const active=model.active(db,s),mergeEvent=Boolean(active?.staffTreasureTest&&active.status==='requested'&&!active.startedObservedAt);if(active&&!mergeEvent){report(key,'blocked_by_batch='+active.status,now);continue;}
  // A manual STOP (not a one-click restart) provides a safe CE write window.
  // Queue immediately while stopped; the worker writes and starts the server.
  // Never write during a running/restarting server.
  if(!active && s.restartShopEnabled && orders.some(d=>d.status==='restart_queued')){
   let stoppedInfo;try{stoppedInfo=await status(db,s);}catch{}
   if(stoppedInfo && ['stopped','offline'].includes(String(stoppedInfo.status||'').toLowerCase()) && (!stoppedInfo.source||stoppedInfo.source==='nitrado')){
    try{
     const batch=begin(db,s,'nitrado_manual_stop');
     if(batch){
      console.info('SHOP MANUAL STOP DELIVERY QUEUED '+String(s.id)+' '+batch.id);
      await saveDb(db);
      return batch;
     }
    }catch(e){console.warn('SHOP MANUAL STOP PREPARATION BLOCKED '+String(e.message).slice(0,160));}
   }
  }
  const oldestOrderAt=Math.min(...orders.map(d=>Date.parse(d.createdAt)).filter(Number.isFinite));
  if(!Number.isFinite(oldestOrderAt))continue;
  let info;try{info=await status(db,s);info={...info,status:String(info.status||'').trim().toLowerCase()};}catch(e){report(key,'panel_unavailable',now);continue;}
  if(info.source&&info.source!=='nitrado'){report(key,'unexpected_panel_source',now);continue;}
  const identity=String(s.nitradoId||s.nitradoServiceId)+'|'+s.game+'|'+scope.mapKey(s.map);
  const old=db.externalRestartWatch?.[key],internalAt=lastInternal(db,s);
  const next=observe(old,info,{now,oldestOrderAt,internalAt,startedAt,identity,acceptRecentBoot:true});
  if(!next||(!isRunning(info.status)&&!transition(info.status))){report(key,'unknown_panel_status',now);continue;}
  // An event's own CE cleanup completes before normal orders may use the same restart as a trigger.
  const event=lastEvent(db,s),eventAt=event?batchTime(event):0,eventToken=event?'event:'+event.id:null;
  if(eventToken&&eventAt===internalAt&&eventAt>oldestOrderAt&&eventAt<=now&&now-eventAt<MAX_WAIT&&next.consumed!==eventToken&&(!next.signal||next.signal.bootAt<eventAt)){next.signal={kind:'event',token:eventToken,bootAt:eventAt,observedAt:eventAt,eventName:event.eventName||'Chasse au coffre marin'};delete next.lastAttempt;}
  report(key,'status='+info.status+' pending='+orders.length+' players='+(Number.isInteger(Number(info.players))&&info.players!=null&&info.players!==''?Number(info.players):'unknown')+' marker='+(epoch(info.lastStatusChange)===null?'unknown':new Date(epoch(info.lastStatusChange)).toISOString())+' trigger='+(next.signal?.kind|| (next.signal?'nitrado':'waiting')),now);
  if(!old||old.identity!==identity)console.info('SHOP EXTERNAL WATCH READY '+String(s.map||s.id)+' status='+String(info.status)+' marker='+(epoch(info.lastStatusChange)!==null?'available':'transition-only'));
  if(next.signal&&next.signal.token!==old?.signal?.token)console.info('SHOP EXTERNAL RESTART DETECTED '+String(s.map||s.id)+' source='+(next.signal.kind||'nitrado'));
  const writeWatch=()=>{(db.externalRestartWatch||={})[key]=next;};
  if(mergeEvent){if(JSON.stringify(old)!==JSON.stringify(next)){writeWatch();await saveDb(db);}report(key,'pending_event_merge'+(next.signal?' trigger_detected':''),now);continue;}
  // Stage ordinary orders with a verified altitude before the next restart.
  const queued=(db.deliveries||[]).filter(d=>d.guildId===s.guildId&&d.serverId===s.id&&d.status==='restart_queued');
  if(isRunning(info.status)&&s.restartShopEnabled&&queued.length&&Number.isFinite(queued[0].y)&&orders.every(d=>d.status==='restart_queued')){
   try{const batch=begin(db,s,'automatic_live_staging');if(batch){writeWatch();await saveDb(db);console.info('SHOP LIVE STAGING QUEUED '+s.id+' '+batch.id);return batch;}}
   catch(e){report(key,'live_staging_blocked='+String(e.message).slice(0,120),now);}
  }
  // We intentionally wait a full load interval and require zero players.
  // This is a new controlled delivery cycle, not an unsafe external FTP write.
  const wait=Math.max(60,Math.min(3600,Number(s.restartBootSeconds)||300))*1000;
  if(!next.signal||!isRunning(info.status)||!ground.empty(info)||now-next.signal.bootAt<wait||now-(next.lastAttempt||0)<COOLDOWN){
   if(JSON.stringify(old)!==JSON.stringify(next)){writeWatch();await saveDb(db);}continue;
  }
  next.lastAttempt=now;
  let batch=null;
  try{
   const hasNormal=orders.some(d=>d.status==='restart_queued'||d.status==='vehicle_queued'||d.status==='vehicle_cancel_queued');
   if(hasNormal&&(s.restartShopEnabled||orders.some(d=>d.status==='vehicle_cancel_queued')))batch=begin(db,s,'nitrado_external_restart');
   if(!batch&&orders.some(d=>d.staffCatalogTrial&&d.status==='staff_test_pending'))batch=await queueTrial(db,s,{panelStatus:async()=>info});
  }catch(e){console.warn('SHOP EXTERNAL RESTART PREPARATION BLOCKED '+String(e.message).slice(0,160));}
  if(batch){batch.externalRestart={token:next.signal.token,observedAt:new Date(next.signal.observedAt).toISOString(),source:next.signal.kind||'nitrado',...(next.signal.eventName?{eventName:next.signal.eventName}:{})};next.consumed=next.signal.token;delete next.signal;delete next.lastAttempt;console.info('SHOP EXTERNAL RESTART TRIGGER '+String(s.id)+' '+batch.id);}
  writeWatch();await saveDb(db);
  if(batch)return batch;
 }
 return null;
}
module.exports={enabled,pending,epoch,observe,poll,MAX_WAIT};

