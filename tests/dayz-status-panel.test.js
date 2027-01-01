const test=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const original=Module._load;
const statements=[];
class D {constructor(){this.data={};}setCustomId(v){this.data.id=v;return this;}setLabel(){return this;}setStyle(){return this;}setEmoji(){return this;}setPlaceholder(){return this;}addOptions(){return this;}addComponents(...c){this.components=c;return this;}setTitle(v){this.data.title=v;return this;}setColor(){return this;}setDescription(){return this;}setTimestamp(){return this;}setFooter(){return this;}addFields(){return this;}}
Module._load=function(name,parent,...args){
 if(parent?.filename.endsWith('dayz-status-panel.js')){
  if(name==='discord.js')return {ActionRowBuilder:D,ButtonBuilder:D,StringSelectMenuBuilder:D,EmbedBuilder:D,ButtonStyle:{},PermissionFlagsBits:{Administrator:8n}};
  if(name==='./rcon-tools')return {getAllServers:db=>db.items};
  if(name==='./cmd-dayz-positions.cjs')return {target:s=>s.nitradoId==='1'?{key:'nasdara'}:null};
  if(name.endsWith('panel-api.cjs'))return {configured:s=>Boolean(s.nitradoId)};
  if(name.endsWith('bot-jobs.cjs'))return {ready:async()=>({connect:async()=>({query:async(sql,params)=>{statements.push([sql,params]);return {rows:[]}},release(){}})})};
 }
 return original.call(this,name,parent,...args);
};
const status=require('../shared/dayz-status-panel');
Module._load=original;
process.env.GUILD_ID='123';
const guild={id:'123',ownerId:'owner'};
const db={items:[{id:'one',name:'Nasdara',game:'dayz_ps',nitradoId:'1'},{id:'dup',game:'dayz_ps',nitradoId:'1'},{id:'two',name:'ARK',game:'ark'},{id:'off',game:'dayz_pc',enabled:false}]};
test('limits to active linked DayZ and deduplicates service',()=>assert.deepEqual(status.servers(db,'123').map(s=>s.id),['one']));
test('guild and staff permissions',()=>{
 assert.equal(status.staff(guild,{permissions:{has:()=>false}},'visitor'),false);
 assert.equal(status.staff(guild,{permissions:{has:()=>true}},'admin'),true);
 assert.equal(status.staff(guild,{},'owner'),true);
 assert.equal(status.staff({id:'other',ownerId:'owner'}, {},'owner'),false);
});
test('unknown status and ping must not imply offline or 0 players',async()=>{
 const row=await status.inspect(db,db.items[0],{panel:{configured:()=>true,status:async()=>{throw Error('offline api')}},query:async()=>null});
 assert.deepEqual([row.status,row.players,row.ping],['unknown',null,null]);
});
test('real Nitrado player and query ping data',async()=>{
 const row=await status.inspect(db,db.items[0],{panel:{configured:()=>true,status:async()=>({status:'started',players:0,slots:10})},query:async()=>({players:5,slots:10,ping:72})});
 assert.deepEqual([row.status,row.players,row.slots,row.ping],['online',5,10,72]);
});
test('validated endpoint and private address blocked',()=>{
 assert.deepEqual(status.endpoint({ip:'95.156.250.108',port:11900}),{ip:'95.156.250.108',port:11903});
 assert.equal(status.endpoint({ip:'127.0.0.1',queryPort:123}),null);
 assert.equal(status.endpoint({ip:'95.156.250.108',port:9999}),null);
});
test('admin confirmation is required before writing restart job',async()=>{
 let res;
 const deps={loadDb:async()=>db};
 const base={guildId:'123',channelId:status.CHANNEL,guild,user:{id:'owner'},member:{permissions:{has:()=>false}},reply:async p=>{res=p},deferReply:async()=>{},editReply:async p=>{res=typeof p==='string'?{content:p}:p},deferUpdate:async()=>{},isStringSelectMenu:()=>false,isButton:()=>true,values:['one']};
 await status.handle({...base,user:{id:'visitor'},customId:'cmd-dayz-status:restart:one'},deps);
 assert.match(res.content,/réservé/);
 assert.equal(statements.length,0);
 await status.handle({...base,customId:'cmd-dayz-status:restart:one'},deps);
 assert.equal(statements.length,0);
 let confirm=res.components[0].components[0].data.id;
 await status.handle({...base,customId:confirm,isButton:()=>true,isStringSelectMenu:()=>false},deps);
 assert.equal(statements.filter(x=>x[0].includes('INSERT INTO')).length,1);
 assert.match(res.content,/mise en file/);
 await status.handle({...base,customId:confirm,isButton:()=>true,isStringSelectMenu:()=>false},deps);
 assert.equal(statements.filter(x=>x[0].includes('INSERT INTO')).length,1);
});

test('removes only unverified aliases of a verified map but not different platforms',()=>{
 const rows=[{s:{map:'Sakhal',game:'dayz_ps'},source:'panel'},{s:{map:'sakhal',game:'dayz_ps'},source:'unavailable'},{s:{map:'Sakhal',game:'dayz_pc'},source:'unavailable'}];
 assert.equal(status.visibleRows(rows).length,2);
});

test('V2 panel uses individual restart buttons, no select or refresh',()=>{
 const s={id:'one',nitradoId:'1',map:'Nasdara',game:'dayz_ps'};const p=status.payload([{s,status:'online',players:0,slots:10,ping:50,canRestart:true}]);
 assert.equal(p.flags,32768);const c=p.components[0].components;assert.equal(c.filter(x=>x.type===1).length,1);assert.equal(c.find(x=>x.type===1).components[0].custom_id,'cmd-dayz-status:restart:one');assert.match(JSON.stringify(p),/ÉTAT DES SERVEURS DAYZ · PLAYSTATION/);assert.match(JSON.stringify(p),/\*\*NASDARA\*\*/);assert.doesNotMatch(JSON.stringify(p),/Actualiser|Liste des mods/);
});
