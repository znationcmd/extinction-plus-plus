'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const wallet=require('../shared/rp-wallet');
const base={guildId:'g1',userId:'u1',status:'Validé',name:'Alex <&> RP',server:'Sakhal',reviewedAt:'2026-12-30T12:00:00Z',id:'example'};
const records=['identity','drive','weapon','vehicle'].map(kind=>({...base,kind,identity:{nationality:'Sakhal',age:26,birthplace:'Severomorsk'},categories:['A','B'],points:12,detail:'Description du dossier fictif'}));
test('wallet isolates guild and player, returns approved documents only',()=>{
  const db={rpRequests:[...records,{...base,kind:'drive',status:'En attente'},{...base,kind:'drive',status:'Refusé'},{...base,kind:'drive',userId:'u2'},{...base,kind:'drive',guildId:'g2'},{...base,kind:'job'}]};
  assert.deepEqual(wallet.documents(db,'g1','u1').map(r=>r.kind),['identity','drive','weapon','vehicle']);
  assert.equal(wallet.documents(db,'g1','u1','vehicle').length,1);
  assert.equal(wallet.documents(db,null,'u1').length,0);
});
test('RP images render with explicit fictional label and escaped fields',async()=>{
  for(const record of records){
    const svg=wallet.cardSvg(record);
    assert.match(svg,/DOCUMENT FICTIF/);
    assert.match(svg,/SANS VALEUR OFFICIELLE/);
    assert.ok(svg.includes('Alex &lt;&amp;&gt; RP'));
    const bytes=await wallet.renderCard(record,null);
    assert.equal(bytes.subarray(1,4).toString(),'PNG');
  }
});
test('command defers privately, avoids writes, filters every attachment, pages duplicate vehicles',async()=>{
  const db={rpRequests:[...records,...Array.from({length:5},(_,n)=>({...records[3],id:'vehicle'+n})),{...base,kind:'identity',guildId:'g2'}]};
  let deferral,payload;
  const interaction={isChatInputCommand:()=>true,commandName:'portefeuille',guildId:'g1',
    user:{id:'u1',displayAvatarURL:()=> 'https://invalid.invalid/avatar'},
    options:{getString:()=> 'vehicle',getInteger:()=>2},
    deferReply:async p=>{deferral=p;},editReply:async p=>{payload=p;}};
  assert.equal(await wallet.handle(interaction,{loadDb:async()=>db}),true);
  assert.equal(deferral.ephemeral,true);
  assert.equal(payload.files.length,2);
  assert.ok(payload.files.every(f=>f.name.startsWith('rp-vehicle')));
  assert.match(payload.content,/page 2\/2/);
});
