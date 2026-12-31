'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createRecruitment,QUESTIONS,isStaff,canApproveRole}=require('../shared/recruitment.cjs');
const svc=createRecruitment({key:'dayz',game:'DAYZ',publicId:'1501507710116429854',staffId:'1588299616930103306',roleId:'1413542403163426898',announceId:'1482992521809362975',query:async()=>{throw Error('SQL not needed for rendering')}});
const a={id:'11111111-2222-4333-8444-555555555555',step:0,status:'draft',user_id:'111111111111111111',username:'Survivant',answers:[]};
test('recruitment UI uses eight private questions, validation and game-specific routing',()=>{
 assert.equal(QUESTIONS('DAYZ').length,8);
 assert.match(svc.panelPayload().embeds[0].title,/CMD EXTINCTION DAYZ/);
 assert.equal(svc.panelPayload().components[0].components[0].custom_id,'cmd-recruit:v1:dayz:start');
 assert.match(svc.dmPayload(a).embeds[0].description,/Question 1\/8/);
 assert.equal(svc.dmPayload({...a,step:3}).components[0].components.length,3);
 assert.match(svc.dmPayload({...a,step:8}).components[0].components[0].custom_id,/submit/);
 assert.equal(svc.staffPayload({...a,status:'submitted'}).embeds[0].fields.length,8);
 assert.equal(svc.staffPayload({...a,status:'accepted'}).components.length,0);
 assert.equal(svc.staffPayload({...a,status:'submitted'}).allowedMentions.parse.length,0);
});
test('reviewing requires matching private channel and an authorized administrator',()=>{
 const ch={id:'1588299616930103306',guildId:'111111111111111111',permissionsFor:()=>({has:()=>false})};
 const i={guildId:ch.guildId,channelId:ch.id,user:{id:'222222222222222222'},memberPermissions:{has:()=>false}};
 assert.equal(isStaff(i,ch),false);
 assert.equal(isStaff({...i,memberPermissions:{has:()=>true}},ch),true);
 assert.equal(isStaff({...i,channelId:'1501507710116429854',memberPermissions:{has:()=>true}},ch),false);
});

test('role approval requires real authority and announcement contains no questionnaire answers',()=>{
 const guild={id:'111111111111111111',ownerId:'333333333333333333'};
 const role={id:'1413542403163426898',guild,permissions:{has:()=>true}};
 const regular={id:'222222222222222222',user:{bot:false},permissions:{has:()=>false}};
 assert.equal(canApproveRole(regular,guild,role),false);
 assert.equal(canApproveRole({...regular,id:guild.ownerId},guild,role),true);
 assert.equal(canApproveRole({...regular,permissions:{has:()=>true}},guild,role),true);
 const post=svc.announcementPayload(a);
 assert.equal(post.embeds[0].fields,undefined);
 assert.match(post.embeds[0].title,/JOUR DE FÊTE/);
 assert.equal(post.embeds[0].image.url,'attachment://recruitment-celebration.jpg');
 assert.equal(post.files[0].name,'recruitment-celebration.jpg');
 assert.equal(require('node:fs').existsSync(post.files[0].attachment),true);
 assert.deepEqual(post.allowedMentions.users,[a.user_id]);
 assert.ok(post.embeds[0].description.includes(a.user_id));
 assert.deepEqual(post.allowedMentions.parse,[]);
 assert.equal(post.enforceNonce,true);
 assert.equal(post.nonce,svc.announcementPayload(a).nonce);
});
