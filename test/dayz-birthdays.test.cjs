'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const p=require('../shared/dayz-birthdays.cjs');
const now=new Date('2026-12-31T21:00:00Z');
test('Paris calendar, catchup and next year',()=>{
 assert.equal(p.dueDates(now)[0].day,30);
 assert.equal(p.dueDates(new Date('2026-12-31T23:01:00Z'))[1].year,2027);
 assert.equal(p.nextBirthday({enabled:true,day:1,month:1},now).days,1);
 assert.equal(p.nextBirthday({enabled:false,day:1,month:1},now),null);
 assert.equal(p.valid(29,2,2027),false);
 assert.equal(p.nextBirthday({enabled:true,day:29,month:2},now).stamp,Date.UTC(2028,1,29));
});
test('public age is opt-in, never private birth year',()=>{
 const row={user_id:'123',enabled:true,day:1,month:1,birth_year:2000,show_age:false};
 assert.equal(p.nextBirthday(row,now).age,null);
 const privateList=p.listPayload([p.nextBirthday(row,now)]).embeds[0].description;
 assert.doesNotMatch(privateList,/2000|27 ans/);
 assert.match(p.listPayload([p.nextBirthday({...row,show_age:true},now)]).embeds[0].description,/27 ans/);
 assert.match(p.greeting(row,{late:false}).embeds[0].description,/cadeau exclusif/);
 assert.match(p.greeting({...row,birth_year:null},{late:false}).embeds[0].description,/renseigner ton âge/);
});
test('permanent illustrated panel has exact reward wording and commands',()=>{
 const panel=p.panelPayload();
 assert.match(panel.embeds[0].description,/ANNIVERSAIRE|Hey survivants/);
 assert.match(panel.embeds[0].description,/cadeau exclusif offert par le staff/);
 assert.match(panel.embeds[0].description,/\/anniversaire liste/);
 assert.equal(panel.files[0].name,'birthday.webp');
});
test('24h cleanup uses persistent ledger, treats deleted message as success and retries permission errors',async()=>{
 const rows=[{guild_id:'g',user_id:'a',year:2026,message_id:'1'},{guild_id:'g',user_id:'b',year:2026,message_id:'2'},{guild_id:'g',user_id:'c',year:2026,message_id:'3'}],done=[];
 const ch={id:'channel',messages:{delete:async id=>{if(id==='2')throw {code:10008};if(id==='3')throw {code:50013}}}};
 const db={query:async(sql,args)=>{if(sql.startsWith('SELECT')){assert.equal(args[1],now);return {rows}}done.push(args[1]);return {rows:[]}}};
 assert.equal(await p.cleanup(ch,db,now),2);assert.deepEqual(done,['a','b']);
 assert.equal(p.TTL,86400000);
});
test('persistent annual ledger deduplicates sends and rolls back when delivery fails',async()=>{
 const ledger=new Set();let updates=[],sent=0,fail=true;
 const conn={query:async(sql,args)=>{if(sql==='BEGIN')conn.snapshot=new Set(ledger);if(sql==='ROLLBACK'){ledger.clear();for(const key of conn.snapshot)ledger.add(key)}
 if(sql.startsWith('INSERT')){const key=args.slice(0,3).join(':');if(ledger.has(key))return {rows:[]};ledger.add(key);return {rows:[{user_id:args[1]}]}}
 if(sql.startsWith('UPDATE'))updates.push(args);return {rows:[]}},release(){}};
 const ch={guildId:'g',id:'c',send:async()=>{if(fail){fail=false;throw Error('network')}sent++;return {id:'m'}}},db={connect:async()=>conn},row={user_id:'u'},occ={year:2026};
 await assert.rejects(p.announceOne(ch,db,row,occ,now));
 assert.equal(await p.announceOne(ch,db,row,occ,now),true);
 assert.equal(await p.announceOne(ch,db,row,occ,now),false);
 assert.equal(sent,1);assert.equal(updates[0][4].getTime(),now.getTime()+p.TTL);
});
