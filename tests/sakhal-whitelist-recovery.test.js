'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const oldLoad=Module._load;
const guildId='100000000000000001',roleId='100000000000000002',playerId='100000000000000003';
const server={id:'sakhal',name:'Sakhal',map:'Sakhal',game:'dayz_ps',whitelistEnabled:true,rssDayzFeeds:{whitelistChannelId:'channel'},nitradoServiceId:'20210143',guildId};
const nasdara={...server,id:'nasdara',name:'Nasdara'};
const positions={target:s=>s?.id==='sakhal'?{key:'sakhal',serviceId:'20210143'}:s?.id==='nasdara'?{key:'nasdara',serviceId:'20127649'}:null};
const stubSecure={getGuildToken:()=> 'mock-token',encrypt:value=>'encrypted:'+value};
Module._load=function(name,parent,main){
 const file=parent?.filename||'';
 if(file.includes('/shared/')){
  if(name==='./rcon-tools')return {findServer:(_db,g,id)=>g===guildId?(id==='sakhal'?server:id==='nasdara'?nasdara:null):null};
  if(name==='./cmd-dayz-positions.cjs')return positions;
  if(name==='./secure-store')return stubSecure;
  if(name==='../config')return {};
 }
 return oldLoad.call(this,name,parent,main);
};
process.env.GUILD_ID=guildId;
const api=require('../shared/nitrado-api');
const whitelist=require('../shared/nitrado-whitelist');
const review=require('../shared/whitelist-review');
Module._load=oldLoad;
const actualSync=whitelist.sync;
function fixture(){
 const row={id:'request-1',guildId,userId:playerId,serverId:'sakhal',server:'Sakhal',map:'Sakhal',pseudo:'Player_A',status:'pending'};
 const db={guilds:{[guildId]:{roles:{whitelist:roleId}}},pendingWhitelist:[row]};
 let dms=0,edits=0,roleAdds=0,hasRole=false,saveCount=0;
 const member={roles:{cache:{has:id=>id===roleId&&hasRole},add:async()=>{hasRole=true;roleAdds++}},send:async payload=>{assert.match(payload.embeds[0].title,/accès jeu confirmé/);dms++;}};
 const original={author:{id:'bot'},components:[{components:[{customId:'rsswlreview:approve:'+row.id}]}],edit:async payload=>{assert.match(payload.embeds[0].title,/inscription jeu vérifiée/);assert.deepEqual(payload.components,[]);edits++;}};
 const guild={id:guildId,client:{user:{id:'bot'}},members:{fetch:async()=>member},channels:{fetch:async()=>({guildId,isTextBased:()=>true,messages:{fetch:async()=>[original]},send:async()=>{throw Error('duplicate channel message')}})}};
 return {row,db,guild,client:{guilds:{fetch:async()=>guild}},loadDb:async()=>db,saveDb:async()=>{saveCount++},removeRole:()=>{hasRole=false},counts:()=>({dms,edits,roleAdds,saveCount})};
}
test('429 preserves staff-approved request; recovery respects retry time and verifies before DM',async()=>{
 const f=fixture();let calls=0;
 whitelist.sync=async()=>{calls++;throw Object.assign(Error('rate limit'),{status:429,retryAt:Date.now()+120000});};
 try{await assert.rejects(()=>review.review({...f,requestId:f.row.id,decision:'approve',actorId:'staff'}),/nouvelle tentative automatique/);
 assert.equal(f.row.status,'game_sync_failed');assert.equal(f.row.reviewedBy,'staff');assert.ok(f.row.syncRetryAt>Date.now()+100000);assert.equal(f.row.gameSyncedAt,undefined);assert.equal(f.counts().dms,0);
 assert.equal(await review.retryFailed({...f,sync:async()=>{throw Error('too soon')}}),false);
 const ok=await review.retryFailed({...f,now:f.row.syncRetryAt+1,sync:async()=>({entry:f.row.pseudo,count:5})});
 assert.equal(ok,true);assert.equal(f.row.status,'approved_nitrado');assert.ok(f.row.gameSyncedAt);assert.equal(f.counts().dms,1);assert.equal(f.counts().edits,1);assert.equal(f.counts().roleAdds,1);
 assert.equal(await review.retryFailed({...f,now:Date.now()+300000,sync:async()=>{throw Error('duplicate')}}),false);
 assert.equal(calls,1);}finally{whitelist.sync=actualSync;}
});
test('recovery cannot approve unreviewed, rejected, wrong-map, wrong-guild or revoked Discord roles',async()=>{
 const f=fixture();let calls=0;const sync=async()=>{calls++;return {entry:'Player_A',count:1};};
 f.row.status='game_sync_failed';assert.equal(await review.retryFailed({...f,sync}),false);
 f.row.discordApprovedAt=new Date().toISOString();f.row.status='rejected';assert.equal(await review.retryFailed({...f,sync}),false);
 f.row.status='game_sync_failed';f.row.serverId='nasdara';assert.equal(await review.retryFailed({...f,sync}),false);
 f.row.serverId='sakhal';f.row.guildId='other';assert.equal(await review.retryFailed({...f,sync}),false);
 f.row.guildId=guildId;assert.equal(await review.retryFailed({...f,sync}),false);assert.equal(calls,0);assert.equal(f.row.syncRetryStopped,true);
});
test('Nitrado write uses fresh prioritized reads, preserves existing PSNs, is idempotent and verifies readback',async()=>{
 let list='Other_Player\r\n',writes=0,reads=0,locks=0;const row={id:'r',guildId,pseudo:'Player_A'};
 const fake={getGameServer:async(id,options)=>{assert.equal(id,'20210143');assert.equal(options.priority,true);reads++;return {data:{gameserver:{settings:{general:{whitelist:list},config:{enableWhitelist:true}}}}}},request:async(endpoint,options)=>{assert.equal(options.priority,true);assert.equal(options.method,'POST');assert.match(endpoint,/20210143/);list=options.body.value;writes++;}};
 const args={db:{},server,row,saveDb:async()=>{},apiFactory:()=>fake,lockFactory:async()=>({query:async()=>{locks++},release(){}})};
 const first=await actualSync(args);assert.equal(first.entry,'Player_A');assert.match(list,/Other_Player/);assert.equal(writes,1);assert.ok(reads>=3);assert.ok(locks>=2);
 await actualSync(args);assert.equal(writes,1);
 list='Other_Player';fake.request=async()=>{};await assert.rejects(()=>actualSync(args),/non confirmée/);
});
test('metadata cache serves background only; priority read remains fresh; 429 respected without additional network call',async()=>{
 const old=global.fetch;let calls=0;
 global.fetch=async()=>{calls++;return calls===3?new Response('',{status:429,headers:{'retry-after':'120'}}):new Response(JSON.stringify({data:{version:calls}}),{status:200});};
 try{
  const c=api.withToken('mock-token');const a=await c.getGameServer('20210143',{cacheMs:30000});
  assert.equal((await c.getGameServer('20210143',{cacheMs:30000})).data.version,a.data.version);assert.equal(calls,1);
  assert.equal((await c.getGameServer('20210143',{priority:true})).data.version,2);assert.equal(calls,2);
  await assert.rejects(()=>c.getGameServer('20210143',{priority:true}),e=>e.status===429&&e.retryAt>Date.now()+100000);
  await assert.rejects(()=>c.getGameServer('20210143',{priority:true}),e=>e.status===429);assert.equal(calls,3);
 }finally{global.fetch=old;}
});
