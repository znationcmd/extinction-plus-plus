'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../dashboard/lib/cmd-dayz-track.cjs');
const legacy=require('../dashboard/lib/battlepass.cjs');
const {buildPortal}=require('../shared/cmd-dayz-passes.cjs');
const gid='123456789012345',uid='987654321098765';
const start=Date.UTC(2026,11,30),now=start+3600000;
const sakhal={id:'s',guildId:gid,game:'dayz_ps',ip:'95.156.250.108',port:11900};
const nasdara={id:'n',guildId:gid,game:'dayz_ps',ip:'95.156.224.175',port:10800};
function fixture(){return {guilds:{[gid]:{servers:[sakhal,nasdara],progress:{[uid]:{xp:0,claimed:[]}}}},battlepasses:{[gid]:{levels:[]}},playerLinks:[{guildId:gid,userId:uid,serverId:'s',verified:true,uid:'s-uid'},{guildId:gid,userId:uid,serverId:'n',verified:true,uid:'n-uid'}],bank:0,grants:[]};}
const credit=(db,g,u,amount,reason)=>{db.bank+=amount;db.grants.push({g,u,amount,reason});};
function quest(db,serverId,id,xp,time=now,submitted=time){return engine.earnQuest(db,gid,uid,xp,{id,serverId,createdAt:new Date(submitted).toISOString()},credit,time);}
function withGuild(fn){const previous=process.env.GUILD_ID;process.env.GUILD_ID=gid;try{return fn();}finally{if(previous===undefined)delete process.env.GUILD_ID;else process.env.GUILD_ID=previous;}}
test('published independent 100/100/50 tracks and configured cycles',()=>withGuild(()=>{
 const db=fixture(),t=buildPortal(db,gid,uid,now).tracks;
 for(const k of ['sakhal','nasdara','season']){assert.equal(t[k].status,'active');assert.equal(Object.keys(t[k].rewards).length,t[k].levels);assert.equal(t[k].progress.level,0);}
 assert.equal(t.sakhal.levels,100);assert.equal(t.nasdara.levels,100);assert.equal(t.season.levels,50);
 assert.equal(Date.parse(t.sakhal.endsAt)-Date.parse(t.sakhal.startsAt),30*86400000);
 assert.equal(Date.parse(t.season.endsAt)-Date.parse(t.season.startsAt),90*86400000);
}));
test('verified quest advances only its map plus common season and pays each tier once',()=>withGuild(()=>{
 const db=fixture();
 legacy.earn(db,gid,uid,1500,{id:'proof-1',serverId:'s',game:'dayz_ps',createdAt:new Date(now).toISOString()},credit,now);
 assert.equal(engine.view(db,gid,uid,'sakhal',now).progress.xp,1500);
 assert.equal(engine.view(db,gid,uid,'nasdara',now).progress.xp,0);
 assert.equal(engine.view(db,gid,uid,'season',now).progress.xp,1500);
 assert.equal(db.bank,125);assert.equal(db.grants.length,2);
 assert.equal(quest(db,'s','proof-1',1500),false);assert.equal(db.bank,125);
 quest(db,'n','proof-2',1000);
 assert.equal(engine.view(db,gid,uid,'nasdara',now).progress.level,1);
 assert.equal(engine.view(db,gid,uid,'season',now).progress.xp,2500);assert.equal(db.bank,175);
 assert.equal(quest(db,'unknown','proof-3',100000),false);assert.equal(db.bank,175);
 db.playerLinks[0].verified=false;
 assert.equal(quest(db,'s','proof-4',100000),false);
}));
test('trusted position XP is rate limited across replay and season map hopping',()=>withGuild(()=>{
 const db=fixture();const s={type:'position',id:'pos1',playerUid:'s-uid'},n={type:'position',id:'pos2',playerUid:'n-uid'};
 assert.equal(engine.activity(db,sakhal,s,now,credit),true);
 assert.equal(engine.activity(db,sakhal,{...s,id:'burst'},now+1000,credit),false);
 assert.equal(engine.activity(db,nasdara,n,now+2000,credit),true);
 assert.equal(engine.view(db,gid,uid,'season',now+2000).progress.xp,250);
 assert.equal(engine.activity(db,sakhal,s,now+16*60000,credit),false);
 assert.equal(engine.activity(db,sakhal,{...s,id:'pos3'},now+16*60000,credit),true);
 assert.equal(engine.view(db,gid,uid,'sakhal',now+16*60000).progress.xp,500);
 assert.equal(engine.activity(db,sakhal,{...s,id:'unlinked',playerUid:'fake'},now+32*60000,credit),false);
}));
test('caps and independent rollover preserve previous earned rewards',()=>withGuild(()=>{
 const db=fixture();quest(db,'s','big',200000);
 const old=engine.view(db,gid,uid,'sakhal',now);assert.equal(old.progress.level,100);assert.equal(old.progress.unlocked.length,100);
 assert.equal(engine.view(db,gid,uid,'season',now).progress.level,50);
 const bank=db.bank,next=old.endsAt?Date.parse(old.endsAt)+1000:0;
 assert.equal(engine.view(db,gid,uid,'sakhal',next).progress.level,0);
 assert.equal(engine.view(db,gid,uid,'season',next).progress.level,50);
 assert.equal(quest(db,'s','late',1000,next,now),false);
 assert.equal(db.bank,bank);
 quest(db,'s','new',1000,next);assert.equal(db.bank,bank+50);
 assert.equal(engine.view(db,gid,uid,'sakhal',next).progress.level,1);
 const future=start+91*86400000;assert.equal(engine.view(db,gid,uid,'season',future).progress.level,0);assert.equal(engine.view(db,gid,uid,'sakhal',now).progress.level,100);
}));