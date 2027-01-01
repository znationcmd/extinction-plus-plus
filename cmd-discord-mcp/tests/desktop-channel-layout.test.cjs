const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const server=fs.readFileSync(path.join(__dirname,"../server.js"),"utf8");
const css=fs.readFileSync(path.join(__dirname,"../discord-native-layout.css"),"utf8");

const start=server.indexOf("      const query=new URLSearchParams(location.search),channelId=String(query.get('openChannel')||'');");
const stop=server.indexOf("      if(preferred){",start);
assert.ok(start>0&&stop>start);
const choose=server.slice(start,stop)+"\npreferred ? preferred.id : null";
function selected({width=1280,last="",query="",channels=[]}={}){
  return vm.runInNewContext(choose,{
    URLSearchParams,location:{search:query},g:{id:"guild"},chs:channels,
    window:{matchMedia:q=>({matches:q==="(min-width:851px)"&&width>=851})},
    sessionStorage:{getItem:key=>{assert.equal(key,"cmd-last-channel-guild");return last}}
  });
}
const channels=[
  {id:"hidden",type:"text",is_hidden:true},
  {id:"denied",type:"text",permission_denied:true},
  {id:"voice",type:"voice"},
  {id:"first",type:"text"},
  {id:"last",type:"announcement"}
];
test("Desktop reopens its last accessible salon or the first accessible text salon",()=>{
  assert.equal(selected({last:"last",channels}),"last");
  assert.equal(selected({last:"hidden",channels}),"first");
  assert.equal(selected({last:"denied",channels}),"first");
  assert.equal(selected({channels}),"first");
  assert.equal(selected({channels:[channels[0],channels[1]]}),null);
});
test("Mobile still waits for a tap; explicit accessible deep links work on both widths",()=>{
  assert.equal(selected({width:390,last:"last",channels}),null);
  for(const width of [390,1280]){
    assert.equal(selected({width,last:"first",channels,query:"?openNative=guild&openChannel=last"}),"last");
    assert.equal(selected({width,last:"first",channels,query:"?openNative=guild&openChannel=denied"}),null);
  }
});
test("Desktop rules account for body-level overlay while leaving mobile portal unchanged",()=>{
  const rules=css.slice(css.indexOf("/* CMD Sphere desktop conversation and single-column navigation."));
  assert.match(rules,/@media\(min-width:851px\)/);
  assert.match(rules,/body:has\(>\.sphere-app\.cmd-native-selected:not\(\.cmd-chat-mobile-portal\)\)>#channelOverlay\.on\{/);
  assert.match(rules,/inset:0 0 0 calc\(var\(--cmd-desktop-rail\) \+ var\(--cmd-desktop-sidebar\)\)!important/);
  assert.match(rules,/grid-template-rows:auto minmax\(0,1fr\) auto!important/);
  assert.match(rules,/>#channelMessages\{[\s\S]*?overflow-y:auto!important/);
  assert.match(rules,/>\.wrap\{[\s\S]*?overflow-y:auto!important/);
  assert.match(rules,/\.cmd-server-head,[\s\S]*?position:static!important/);
  assert.match(rules,/\.cmd-server-channels\{[\s\S]*?overflow:visible!important/);
  assert.match(server,/discord-native-layout\.css\?v=20270101desktop-layout1/);
});
