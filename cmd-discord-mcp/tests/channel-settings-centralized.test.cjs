"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
const server=fs.readFileSync(path.join(root,"server.js"),"utf8");
const ui=fs.readFileSync(path.join(root,"cmd-server-manager.js"),"utf8");
const css=fs.readFileSync(path.join(root,"discord-native-layout.css"),"utf8");
const nav=server.slice(server.indexOf("async function selectNative("),server.indexOf("const activeBoosts=",server.indexOf("async function selectNative(")));
const cats=[{id:"A-local",source_channel_id:"A-import",name:"Direction",type:"category",position:10},{id:"B-local",source_channel_id:"B-import",name:"Admin",type:"category",position:20}];
const rooms=[{id:"one",type:"voice",source_parent_id:"A-import",name:"Vocal direction",position:1},{id:"two",type:"text",source_parent_id:"A-local",name:"Discussion direction",position:2},{id:"three",type:"forum",source_parent_id:"B-import",name:"Réunions",position:3},{id:"four",type:"media",source_parent_id:"B-local",name:"Médias",position:4},{id:"five",type:"text",source_parent_id:null,name:"Général",position:5}];
test("Single server-level settings gear; no inline gear or duplicate management panel",()=>{
 const block=server.slice(server.indexOf("async function selectNative("),server.indexOf("async function ",server.indexOf("async function selectNative(")+20));
 assert.equal((block.match(/data-csm-open-settings/g)||[]).length,1);
 assert.doesNotMatch(block,/cmd-channel-settings|cmd-category-settings|cmdServerAdmin|nativeCatForm/);
 assert.match(css,/\.cmd-server-settings\{display:grid!important/);
 assert.doesNotMatch(css,/\.cmd-server-settings\s*\{display:none!important/);
 assert.match(ui,/group\?\.dataset\.categoryId/);
 assert.match(ui,/id="csm-reorder-open"/);
});
test("Sidebar renders entire category blocks in the new order, with imported and native parent IDs",()=>{
 const code=nav.slice(nav.indexOf("const categoryAliases="));
 const render=new vm.Script(code+"\n;({categories,ungrouped})");
 const output=render.runInNewContext({cats:[cats[1],cats[0]],chs:rooms,esc:String,g:{id:"guild"},nativeChannelListItem:(_gid,x)=>"<span>"+x.name+"</span>"});
 const split=output.categories.indexOf('data-category-id="A-local"');
 assert.ok(split>0);
 const admin=output.categories.slice(0,split),direction=output.categories.slice(split);
 assert.match(admin,/Réunions/);assert.match(admin,/Médias/);
 assert.match(direction,/Vocal direction/);assert.match(direction,/Discussion direction/);
 assert.doesNotMatch(admin,/direction/i);
 assert.equal(output.ungrouped,"<span>Général</span>");
});
test("Settings category lookup follows both IDs; text/media/voice reordering and refresh remain available",()=>{
 const helpers=ui.slice(ui.indexOf("function categoryIndex("),ui.indexOf("function channels(){"));
 const grouped=vm.runInNewContext(helpers+"\n;rooms.map(room=>categoryOf(room,categoryIndex(cats)))",{rooms,cats});
 assert.deepEqual(Array.from(grouped),["A-import","A-import","B-import","B-import",""]);
 assert.match(ui,/\['text','announcement','forum','media'\]/);
 assert.match(ui,/initialParents\.get\(String\(room\.id\)\)!==categoryOf\(room,aliases\)/);
 assert.match(ui,/controller\.abort\(\);page\.remove\(\);document\.body\.classList\.remove\('csm-reordering'\);void update\(\)/);
});
test("Category reorder transaction changes category positions only, leaving all child rows untouched",async()=>{
 const begin=server.indexOf('}else if(action==="reorder_channels"){')+'}else if(action==="reorder_channels"){'.length;
 const end=server.indexOf('}else if(action==="delete_channel"){',begin);
 const block=server.slice(begin,end);
 const rows=[...cats,...rooms].map(x=>({...x})),before=JSON.stringify(rows.filter(x=>x.type!=="category"));
 const calls=[];
 const client={release(){calls.push("RELEASE")},async query(sql,args){
  calls.push(sql);
  if(sql.startsWith("SELECT"))return {rows:rows.filter(x=>args[1].includes(x.type))};
  if(sql.startsWith("UPDATE")){
   assert.doesNotMatch(sql,/source_parent_id/);
   rows.find(x=>x.id===args[1]).position=args[2];
  }
  return {rows:[]};
 }};
 await vm.runInNewContext("(async()=>{"+block+"})()",{input:{mode:"category",channelIds:["B-local","A-local"],placements:[{id:"B-local",parentId:null},{id:"A-local",parentId:null}]},gid:"guild",pool:{connect:async()=>client}});
 assert.equal(rows.find(x=>x.id==="B-local").position,0);
 assert.equal(rows.find(x=>x.id==="A-local").position,10);
 assert.equal(JSON.stringify(rows.filter(x=>x.type!=="category")),before);
 assert.ok(calls.includes("COMMIT"));assert.ok(calls.includes("RELEASE"));
});
