'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {start,handle}=require('../shared/cmd-pass-panels');
const {build,buildPortal}=require('../shared/cmd-dayz-passes.cjs');
const guild='123456789012345',user='987654321098765';
const levels=[{id:'one',level:1,xp:100,reward:0,game:'dayz_ps'},{id:'two',level:2,xp:200,reward:0,game:'dayz_ps'},{id:'sakhal-3',level:3,xp:300,reward:0,game:'dayz_ps',serverId:'s'},{id:'nasdara-4',level:4,xp:400,reward:0,game:'dayz_ps',serverId:'n'}];
function fixture(){return {guilds:{[guild]:{servers:[{id:'s',ip:'95.156.250.108',port:11900},{id:'n',ip:'95.156.224.175',port:10800}],progress:{[user]:{xp:10800,claimed:['one'],scopes:{'dayz_ps:s':{xp:150},'dayz_ps:n':{xp:350},'dayz_ps:':{xp:9999}},seasons:{past:{xp:350,scopes:{'dayz_ps:s':{xp:200},'dayz_ps:n':{xp:50},'dayz_ps:':{xp:100}},claimed:[]}}}}}},battlepasses:{[guild]:{levels}},playerLinks:[{guildId:guild,userId:user,serverId:'s',verified:true,uid:'x'},{guildId:guild,userId:user,serverId:'n',verified:true,uid:'y'}]};}
test('map view only counts server-scoped XP, does not count global rewards as map claims',()=>{
 const db=fixture();
 const s=build(db,guild,user,Date.now(),'Sakhal'),n=build(db,guild,user,Date.now(),'Nasdara');
 assert.deepEqual(s.verifiedMaps,['Sakhal']);assert.deepEqual(n.verifiedMaps,['Nasdara']);
 assert.equal(s.tracks.battle.progress.xp,350);assert.equal(n.tracks.battle.progress.xp,400);
 assert.equal(s.tracks.battle.levels,3);assert.equal(n.tracks.battle.levels,4);
 assert.equal(s.tracks.battle.progress.level,3);assert.equal(n.tracks.battle.progress.level,4);
 assert.deepEqual(s.tracks.battle.progress.unlocked,[]);
 assert.equal(build(db,guild,user).tracks.battle.progress.xp,10499);
 const portal=buildPortal(db,guild,user);
 assert.equal(portal.tracks.sakhal.progress.xp,s.tracks.battle.progress.xp);
 assert.equal(portal.tracks.nasdara.progress.xp,n.tracks.battle.progress.xp);
 assert.equal(portal.tracks.sakhal.id,'playstation-battle-sakhal');
 assert.ok(portal.tracks.season);
});
test('migration reuses battle and season messages, creates exactly one new map message, and never duplicates',async()=>{
 const oldGuild=process.env.GUILD_ID;process.env.GUILD_ID=guild;
 try{
  let sends=0,edits=0;
  const make=(id,button)=>({id,author:{id:'bot'},components:[{components:[{customId:button}]}],async edit(p){edits++;this.p=p;this.components=p.components.map(r=>({components:r.components.map(b=>({customId:b.custom_id}))}));return this;}});
  const battle=[make('old-battle','cmdpass:battle')],season=[make('old-season','cmdpass:season')];
  const client={user:{id:'bot'},channels:{fetch:async id=>{const messages=id==='1586731846085906562'?battle:season;return {guildId:guild,isTextBased:()=>true,messages:{fetch:async()=>new Map([...messages].reverse().map(m=>[m.id,m]))},send:async p=>{sends++;const m=make('new-'+sends,p.components[0].components[0].custom_id);m.p=p;messages.push(m);return m;}};}}};
  await Promise.all([start(client,async()=>fixture()),start(client,async()=>fixture())]);
  assert.equal(sends,1);assert.equal(edits,2);assert.equal(battle[0].id,'old-battle');
  for(const [i,m] of [...battle,...season].entries()){assert.equal(m.p.embeds.length,1);assert.equal(m.p.files.length,1);assert.equal(m.p.components.length,1);assert.equal(m.p.components[0].components[0].custom_id,['cmdpass:sakhal','cmdpass:nasdara','cmdpass:season'][i]);assert.ok(m.p.files[0].attachment.length>1000);assert.equal(m.p.embeds[0].image.url,'attachment://'+m.p.files[0].name);}
  await start(client,async()=>fixture());assert.equal(sends,1);assert.equal(edits,5);
  for(const key of ['sakhal','nasdara','season']){let reply;const i={isButton:()=>true,customId:'cmdpass:'+key,channelId:key==='season'?'1586732973695438918':'1586731846085906562',guildId:guild,user:{id:user},reply:async p=>{reply=p;}};assert.equal(await handle(i,fixture()),true);assert.equal(reply.ephemeral,true);assert.ok(reply.embeds[0].title.toLowerCase().includes(key));}
 }finally{if(oldGuild===undefined)delete process.env.GUILD_ID;else process.env.GUILD_ID=oldGuild;}
});
