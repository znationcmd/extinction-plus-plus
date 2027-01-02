'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const cleanup=require('../shared/restart-message-cleanup.cjs'),routing=require('../shared/whitelist-routing.cjs'),countdown=require('../shared/restart-countdown.cjs'),sharp=require('sharp');
test('cleanup retains working gif, deletes all five blank duplicates, protects members and recent alerts',async()=>{
 const deleted=[];const m=(id,name,author='bot',content='')=>({id,author:{id:author},createdTimestamp:Number(id)*1000,content,attachments:new Map(name?[[id,{name,size:100}]]:[]),embeds:[],delete:async()=>deleted.push(id)});
 const rows=[m('9','restart-dayz.webp'),m('8','restart-dayz.webp'),m('7','restart-dayz.gif'),m('6','restart-dayz.webp'),m('5','restart-dayz.webp'),m('4','restart-dayz.webp'),m('3','restart-dayz.webp','human'),m('2',null,'bot','SAKHAL redémarre bientôt')];
 const ch={messages:{fetch:async()=>new Map(rows.map(m=>[m.id,m]))}};
 const result=await cleanup.cleanChannel(ch,'bot',{keepId:'7',now:10000});
 assert.equal(result.kept,'7');assert.deepEqual(deleted.sort(),['4','5','6','8','9']);
});
test('cleanup does not remove a panel until an animated replacement exists',async()=>{
 let deleted=false;const m={id:'1',author:{id:'b'},createdTimestamp:1,attachments:new Map([['1',{name:'restart-dayz.webp'}]]),delete:async()=>{deleted=true;}};
 await cleanup.cleanChannel({messages:{fetch:async()=>new Map([['1',m]])}},'b');assert.equal(deleted,false);
});
test('both maps route to one staff channel, without exposing PSN or creating duplicate review cards',async()=>{
 const guildId='g',sent=[],staffMessages=new Map();
 const channel={guildId,isTextBased:()=>true,messages:{fetch:async x=>typeof x==='string'?staffMessages.get(x):staffMessages},send:async p=>{const m={id:String(sent.length+1),author:{id:'bot'},components:p.components.map(a=>({components:a.components.map(c=>({customId:c.custom_id}))}))};sent.push(p);staffMessages.set(m.id,m);return m;}};
 const guild={id:guildId,client:{user:{id:'bot'}},channels:{fetch:async id=>{assert.equal(id,routing.STAFF_CHANNEL);return channel;}}};
 const db={};const save=async()=>{};
 for(const map of ['Sakhal','Nasdara']){const row={id:map,userId:'123',map,pseudo:'PRIVATE_PSN',status:'pending'};await routing.publish(guild,row,save,db);await routing.publish(guild,row,save,db);assert.equal(row.staffChannelId,routing.STAFF_CHANNEL);}
 assert.equal(sent.length,2);assert.ok(sent.every(p=>!JSON.stringify(p).includes('PRIVATE_PSN')&&p.components[0].components.length===2));
});
test('countdown encodes 30 consecutive second frames in an animated GIF and handles missing schedule',async()=>{
 const image=await sharp({create:{width:480,height:640,channels:3,background:'#253040'}}).png().toBuffer(),base=await countdown.prepare(image),start=Date.now();
 assert.equal(countdown.clock(start+90000,start),'00:01:30');assert.equal(countdown.clock(null,start),'--:--:--');
 const gif=await countdown.render(base,[{map:'SAKHAL',next:start+90000},{map:'NASDARA',next:start+3600000}],start);
 const metadata=await sharp(gif,{animated:true}).metadata();
 assert.equal(metadata.pages,30);assert.ok(metadata.delay.every(ms=>ms===1000));assert.equal(metadata.loop,1);assert.ok(gif.length<8*1024*1024);
});
