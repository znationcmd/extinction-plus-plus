'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const pass=require('../dashboard/lib/cmd-dayz-pass-items.cjs');
const gid='123456789012345',uid='987654321098765',now=Date.now(),server={id:'s',guildId:gid,game:'dayz_ps',ip:'95.156.250.108',port:11900,nitradoServiceId:'20210143',restartShopEnabled:true,restartValidated:true,restartMissionPath:'/missions/sakhal',restartMapId:'m',restartBootSeconds:180,restartClasses:['BandageDressing']};
test('real rewards gated by verified last position, map and one reservation per cycle',()=>{
 const old=process.env.GUILD_ID;process.env.GUILD_ID=gid;try{
 const db={guilds:{[gid]:{servers:[server],progress:{[uid]:{cmdDayzPasses:{'cmd-dayz-sakhal-1':{claimed:[10,20]}}}}}},playerLinks:[{guildId:gid,serverId:'s',userId:uid,uid:'verified',verified:true}],maps:[{id:'m',guildId:gid,serverId:'s',game:'dayz_ps',worldCoordinates:true,xMin:0,xMax:100,yMin:0,yMax:100}],cmdDayzPositionFeeds:{}};
 assert.equal(pass.reward('sakhal',10).className,'BandageDressing');
 assert.deepEqual(pass.claim(db,gid,uid,'sakhal',now),{queued:0,pending:2,already:0});
 db.cmdDayzPositionFeeds[gid+':s']={status:'reading',checkedAt:new Date(now).toISOString(),players:{verified:{x:12,y:3,z:45,at:now}}};
 assert.deepEqual(pass.claim(db,gid,uid,'sakhal',now),{queued:1,pending:1,already:0});
 const [d]=db.deliveries;assert.deepEqual([d.x,d.y,d.z,d.price,d.status],[12,3,45,0,'restart_queued']);
 assert.deepEqual(pass.claim(db,gid,uid,'sakhal',now),{queued:0,pending:1,already:1});
 assert.equal(db.deliveries.length,1);
 }finally{if(old===undefined)delete process.env.GUILD_ID;else process.env.GUILD_ID=old;}
});

test('multiple unlocked items share a single CE batch, using the newest verified position just before restart',()=>{
 const old=process.env.GUILD_ID;process.env.GUILD_ID=gid;try{
 const s={...server,restartCEValidated:true,restartClasses:['BandageDressing','WaterBottle']};
 const db={guilds:{[gid]:{servers:[s],progress:{[uid]:{cmdDayzPasses:{'cmd-dayz-sakhal-1':{claimed:[10,20]}}}}}},playerLinks:[{guildId:gid,serverId:'s',userId:uid,uid:'verified',verified:true}],maps:[{id:'m',guildId:gid,serverId:'s',game:'dayz_ps',worldCoordinates:true,xMin:0,xMax:100,yMin:0,yMax:100}],cmdDayzPositionFeeds:{[gid+':s']:{status:'reading',checkedAt:new Date(now-1000).toISOString(),players:{verified:{x:12,y:3,z:45,at:now-1000}}}}};
 assert.deepEqual(pass.claim(db,gid,uid,'sakhal',now),{queued:2,pending:0,already:0});
 assert.equal(db.deliveries[0].cartId,db.deliveries[1].cartId);
 db.cmdDayzPositionFeeds[gid+':s']={status:'reading',checkedAt:new Date(now).toISOString(),players:{verified:{x:51,y:6,z:64,at:now}}};
 const batch=require('../dashboard/lib/restart-shop.cjs').begin(db,s,'staff');
 assert.equal(batch.orderIds.length,2);
 assert.deepEqual([batch.ceOrder.x,batch.ceOrder.z],[51,64]);
 assert.deepEqual(batch.ceOrder.items,[{className:'BandageDressing',quantity:2},{className:'WaterBottle',quantity:1}]);
 }finally{if(old===undefined)delete process.env.GUILD_ID;else process.env.GUILD_ID=old;}
});
