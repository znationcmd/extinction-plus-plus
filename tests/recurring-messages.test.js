const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../dashboard/lib/recurring-messages.cjs');
const guild='123456789012345678',channel='234567890123456789';
const input={name:'Vote',content:'Votez ici',channelId:channel,intervalMinutes:60,enabled:true,buttons:[{label:'Vote',url:'https://example.com/vote'}]};
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
test('validates message, frequency, image and safe link button',()=>{
 const d=M.normalize({...input,image:png});
 assert.equal(d.image,png);assert.equal(d.buttons[0].url,'https://example.com/vote');assert.equal(d.intervalMinutes,60);
 assert.throws(()=>M.normalize({...input,intervalMinutes:0}),/Fréquence/);
 assert.throws(()=>M.normalize({...input,buttons:[{label:'bad',url:'javascript:alert(1)'}]}),/URL/);
 assert.throws(()=>M.normalize({...input,image:'data:image/png;base64,SGVsbG8='}),/format/);
 assert.throws(()=>M.normalize({...input,content:''}),/texte ou une image/);
 assert.equal(M.normalize(input,{image_data:png}).image,png);
 assert.equal(M.normalize({...input,image:null},{image_data:png}).image,null);
 assert.equal(M.normalize(input).fingerprint,M.normalize({...input,name:'Other',intervalMinutes:20}).fingerprint);
});
const row={guild_id:guild,channel_id:channel,content:'Votez ici',buttons:input.buttons,image_data:png,attempt_id:'attempt-42',replace_previous:false};
test('Discord payload suppresses mentions, attaches stored bytes, links safely and uses enforced nonce',async()=>{
 let options;
 const client={user:{id:'bot'},channels:{fetch:async()=>({guildId:guild,type:0,send:async p=>{options=p;return{id:'sent'};}})}};
 assert.equal(await M.deliver(client,row),'sent');
 assert.deepEqual(options.allowedMentions,{parse:[]});assert.equal(options.components[0].components[0].style,5);assert.equal(options.files[0].name,'annonce.png');assert.equal(options.enforceNonce,true);
 assert.equal(options.nonce.length,24);
});
test('refuses cross-guild channel and edits only own previous message',async()=>{
 let calls=0;
 const client={user:{id:'bot'},channels:{fetch:async()=>({guildId:'different',type:0,send:async()=>{calls++;}})}};
 await assert.rejects(M.deliver(client,row),/Salon/);assert.equal(calls,0);
 client.channels.fetch=async()=>({guildId:guild,type:0,send:async()=>{throw Error('must not send');},messages:{fetch:async()=>({author:{id:'bot'},edit:async p=>{calls++;assert.deepEqual(p.attachments,[]);return{id:'prior'};}})}});
 assert.equal(await M.deliver(client,{...row,replace_previous:true,last_message_id:'prior',last_channel_id:channel}),'prior');assert.equal(calls,1);
});
test('worker serializes overlapping iterations and records success without sending twice',async()=>{
 let remaining=true,sends=0,completions=0;
 const store={claim:async()=>{if(!remaining)return null;remaining=false;return row;},complete:async(r,id,e)=>{assert.equal(id,'sent');assert.equal(e,undefined);completions++;}};
 const client={isReady:()=>true,user:{id:'bot'},channels:{fetch:async()=>({guildId:guild,type:0,send:async()=>{sends++;await new Promise(r=>setTimeout(r,10));return{id:'sent'};}})}};
 const tick=M.createRunner(store);await Promise.all([tick(client),tick(client),tick(client)]);assert.equal(sends,1);assert.equal(completions,1);
});
test('claim reserves next cycle and uses a database row lock',async()=>{
 let sql;
 const store=M.createStore({query:async(s)=>{if(s.includes('WITH due'))sql=s;return{rows:[],rowCount:0};}});
 await store.claim();
 assert.match(sql,/FOR UPDATE SKIP LOCKED/);assert.match(sql,/next_at=NOW\(\)\+/);assert.match(sql,/status='sending'/);
});
