'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module');
const old=Module._load;
const gid='100000000000000001',channel='1508416117788639272',role='100000000000000002',player='100000000000000003';
process.env.GUILD_ID=gid;
const sakhal={id:'s',map:'Sakhal',game:'dayz_ps',nitradoServiceId:'20210143',guildId:gid},nasdara={id:'n',map:'Nasdara',game:'dayz_ps',nitradoServiceId:'20127649',guildId:gid};
const db={guilds:{[gid]:{roles:{staff:role}}}};
const maps={target:s=>s?.id==='s'?{key:'sakhal',serviceId:'20210143'}:s?.id==='n'?{key:'nasdara',serviceId:'20127649'}:null};
const responses={'20210143':'Zed\r\nAlpha\r\nalpha\r\n','20127649':'Other_MAP\n'};
let calls=[];
const api={withToken:()=>({getGameServer:async(id,options)=>{calls.push(id);assert.equal(options.priority,true);return {data:{gameserver:{settings:{general:{whitelist:responses[id]},config:{enableWhitelist:true}}}}};}})};
Module._load=function(name,p,main){
 if(p?.filename?.includes('/shared/')){
  if(name==='discord.js')return {PermissionFlagsBits:{Administrator:8,ManageGuild:32}};
  if(name==='./rcon-tools')return {getAllServers:()=>[sakhal,nasdara]};
  if(name==='./cmd-dayz-positions.cjs')return maps;
  if(name==='./secure-store')return {getGuildToken:()=> 'mock-token'};
  if(name==='./nitrado-api')return api;
  if(name==='../dashboard/lib/panel-api.cjs')return {configured:()=>true};
  if(name==='../dashboard/lib/bot-jobs.cjs')return {};
  if(name==='../dashboard/lib/faction-fiche.cjs')return {staffRoles:cfg=>[cfg?.roles?.staff].filter(Boolean)};
 }
 return old.call(this,name,p,main);
};
const roster=require('../shared/whitelist-roster.cjs');
const status=require('../shared/dayz-status-panel.js');
function interaction(id,hasRole=false,admin=false){
 let replied,ack=false;
 const i={customId:'cmd-dayz-status:'+id,guildId:gid,channelId:channel,guild:{id:gid,ownerId:'owner'},user:{id:player},member:{permissions:{has:p=>p===8&&admin},roles:{cache:{has:id=>hasRole&&id===role}}},memberPermissions:{has:()=>false},isButton:()=>true,deferReply:async p=>{assert.equal(p.ephemeral,true);ack=true;},editReply:async p=>{assert.equal(ack,true);replied=p;}};
 return {i,result:()=>replied};
}
test('panel has one whitelist action immediately alongside each correct restart',()=>{
 const p=status.payload([sakhal,nasdara].map(s=>({s,status:'online',players:0,slots:10,ram:0,cpu:0,ping:40,canRestart:true})));
 const rows=p.components[0].components.filter(x=>x.type===1);
 assert.deepEqual(rows.map(x=>x.components.map(b=>b.custom_id)),[['cmd-dayz-status:restart:s','cmd-dayz-status:whitelist:s'],['cmd-dayz-status:restart:n','cmd-dayz-status:whitelist:n']]);
});
test('read-only API returns exact per-map roster, ignores duplicate case and never crosses other guilds',async()=>{
 calls=[];
 const [s,n]=await Promise.all([roster.read({db,server:sakhal,guildId:gid}),roster.read({db,server:nasdara,guildId:gid})]);
 assert.deepEqual(s.names,['Alpha','Zed']);assert.deepEqual(n.names,['Other_MAP']);assert.equal(s.active,true);assert.deepEqual(calls,['20210143','20127649']);
 assert.throws(()=>roster.read({db,server:{...sakhal,guildId:'other'},guildId:'other'}),/non autorisé/);
 assert.equal(calls.length,2);
});
test('staff receives only the requested roster in an ephemeral response; other members cannot read or restart',async()=>{
 calls=[];
 const allowed=interaction('whitelist:n',true);
 await status.handle(allowed.i,{loadDb:async()=>db});
 assert.match(allowed.result().embeds[0].description,/Other_MAP/);
 assert.doesNotMatch(allowed.result().embeds[0].description,/Alpha/);
 const denied=interaction('whitelist:s');
 await status.handle(denied.i,{loadDb:async()=>db});
 assert.match(denied.result(),/réservée au staff/);assert.deepEqual(calls,['20127649']);
 const restart=interaction('restart:s',true);
 await status.handle(restart.i,{loadDb:async()=>db});
 assert.match(restart.result(),/réservé aux administrateurs/);
 const wrong=interaction('whitelist:s',true);wrong.i.channelId='wrong';
 await status.handle(wrong.i,{loadDb:async()=>db});assert.match(wrong.result(),/Salon non autorisé/);assert.equal(calls.length,1);
});
test('large roster includes every entry as a text attachment; no list is silently truncated',()=>{
 const names=Array.from({length:400},(_,i)=>'Player_'+String(i).padStart(6,'0'));
 const x=roster.format({map:'sakhal',active:true,names,checkedAt:1});
 assert.match(x.embeds[0].description,/400 joueurs/);
 assert.ok(x.files[0].attachment.toString().includes('Player_000399'));
 assert.equal(x.files[0].name,'whitelist-sakhal.txt');
 const empty=roster.format({map:'nasdara',active:false,names:[],checkedAt:1});assert.match(empty.embeds[0].description,/Aucun joueur enregistré/);assert.match(empty.embeds[0].description,/désactivée/);
});
test('unavailable Nitrado cannot be mistaken for an empty list',async()=>{
 const factory=()=>({getGameServer:async()=>{throw Object.assign(Error('limited'),{status:429});}});
 await assert.rejects(roster.read({db,server:sakhal,guildId:gid,apiFactory:factory}),/limited/);
 const invalid=()=>({getGameServer:async()=>({data:{gameserver:{settings:{general:{},config:{enableWhitelist:true}}}}})});
 await assert.rejects(roster.read({db,server:sakhal,guildId:gid,apiFactory:invalid}),/non reconnue/);
});
test.after(()=>{Module._load=old;});
