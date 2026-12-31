const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const organizer=fs.readFileSync(path.join(__dirname,"../cmd-touch-organizer.js"),"utf8");
const pull=fs.readFileSync(path.join(__dirname,"../cmd-pull-refresh.js"),"utf8");
function events(obj={}){
 const listeners=new Map(),listenerOptions=new Map();
 return Object.assign(obj,{listeners,listenerOptions,addEventListener(type,fn,options){listeners.set(type,[...(listeners.get(type)||[]),fn]);listenerOptions.set(type,[...(listenerOptions.get(type)||[]),options])},
  fire(type,evt){for(const fn of listeners.get(type)||[])fn(evt)}});
}
function classList(){const s=new Set();return {add:x=>s.add(x),remove:x=>s.delete(x),contains:x=>s.has(x),toggle(x,v){v?s.add(x):s.delete(x)}}}
function setup(dm=false,android=false){
 const timers=new Map();let seq=0,styleText="";
 const outer=events({getBoundingClientRect:()=>({top:0,bottom:400}),scrollTop:0});
 const item={dataset:{layoutKey:"native:1"},classList:classList(),title:"One",isConnected:true,querySelector:()=>null,matches:()=>false};
 item.closest=q=>q==="[data-layout-key]"?item:null;
 const rail=events({id:dm?"msgRailGuilds":"railGuilds",dataset:{},contains:x=>x===item,closest:q=>q==="#app"?{classList:classList()}:outer});
 const appended=[];
 const root={classList:classList(),style:{setProperty(){}}};
 const doc=events({readyState:"complete",documentElement:root,body:{append(el){appended.push(el)}},head:{append(el){styleText=el.textContent}},
  querySelector:q=>q==="#"+rail.id?rail:null,elementFromPoint:()=>item,
  createElement:()=>events({classList:classList(),style:{},children:[],setAttribute(){},offsetHeight:120,append(...els){this.children.push(...els)},remove(){this.removed=true},contains(el){return this.children.includes(el)}})});
 const win=events({innerHeight:800});
 const context=vm.createContext({window:win,document:doc,navigator:{userAgent:android?"Mozilla Android 14 Chrome/125":""},MutationObserver:class{observe(){}},
  requestAnimationFrame:fn=>fn(),setTimeout:fn=>{timers.set(++seq,fn);return seq},clearTimeout:id=>timers.delete(id),
  Date,Math,URL,URLSearchParams,location:{origin:"https://sphere.test"}});
 vm.runInContext(organizer,context);
 const tick=()=>{for(const [id,fn] of [...timers]){timers.delete(id);fn()}};
 function touch(y){return {target:item,touches:[{identifier:1,clientX:25,clientY:y}],changedTouches:[{identifier:1,clientX:25,clientY:y}],cancelable:true,preventDefault(){this.prevented=true},stopPropagation(){}}}
 function pointer(y){return {target:item,pointerId:10,pointerType:"mouse",button:0,clientX:25,clientY:y,preventDefault(){this.prevented=true},stopPropagation(){}}}
 return {rail,item,win,doc,root,appended,tick,touch,pointer,css:styleText};
}
for(const dm of [false,true]){
 test((dm?"DM":"Dashboard")+": short swipes are native, long holds can reorder",()=>{
  const {rail,item,tick,touch,css}=setup(dm);
  assert.match(css,/touch-action:pan-y pinch-zoom!important/);
  assert.match(css,/overflow-y:auto!important/);
  rail.fire("touchstart",touch(150));
  const move=touch(100);rail.fire("touchmove",move);tick();
  assert.equal(move.prevented,undefined);assert.equal(item.classList.contains("cmd-organizer-source"),false);
  rail.fire("touchend",touch(100));
  rail.fire("touchstart",touch(150));tick();
  assert.equal(item.classList.contains("cmd-organizer-source"),true);
  const drag=touch(210);rail.fire("touchmove",drag);assert.equal(drag.prevented,true);
  rail.fire("touchend",touch(210));assert.equal(item.classList.contains("cmd-organizer-source"),false);
 });
}
test("Mouse wheel is not intercepted and pointer long-press stays available",()=>{
 const {rail,item,win,tick,pointer}=setup();
 assert.equal(rail.listeners.has("wheel"),false);
 rail.fire("pointerdown",pointer(150));tick();
 assert.equal(item.classList.contains("cmd-organizer-source"),true);
 const move=pointer(190);win.fire("pointermove",move);assert.equal(move.prevented,true);
 win.fire("pointerup",pointer(190));assert.equal(item.classList.contains("cmd-organizer-source"),false);
});
test("Pull-to-refresh ignores navigation menus but still handles ordinary page pulls",()=>{
 const body={};const root={scrollTop:0};const menu={parentElement:body,scrollTop:0,closest:()=>true};
 const page={parentElement:body,scrollTop:0,closest:()=>null};
 const style={setProperty(){}};
 const doc=events({body,documentElement:root,scrollingElement:root,querySelector:q=>q===".sphere-app"?{}:null,
  createElement:()=>({style,classList:classList(),setAttribute(){}})});
 body.appendChild=()=>{};
 const win=events({scrollY:0,matchMedia:()=>({matches:true})});
 vm.runInNewContext(pull,{window:win,document:doc,getComputedStyle:()=>({overflowY:"visible"}),setTimeout(){}});
 const evt=(target,y)=>({target,touches:[{clientX:30,clientY:y}],cancelable:true,preventDefault(){this.prevented=true}});
 doc.fire("touchstart",evt(menu,100));const move=evt(menu,200);doc.fire("touchmove",move);assert.equal(move.prevented,undefined);
 doc.fire("touchstart",evt(page,100));const scroll=evt(page,200);doc.fire("touchmove",scroll);assert.equal(scroll.prevented,true);
});

for(const dm of [false,true]){
 test((dm?"Android DM":"Android dashboard")+": no blocking touch listeners, native swipe cancels hold",()=>{
  const {rail,win,doc,root,tick,pointer,appended,css}=setup(dm,true);
  assert.ok(root.classList.contains("cmd-android-nav"));
  for(const name of ["touchstart","touchmove","touchend"]) {
   assert.equal(rail.listeners.has(name),false);
   assert.equal(doc.listeners.has(name),false);
  }
  assert.match(css,/cmd-android-nav #railGuilds[^"]+display:flex!important/);
  // One scroll owner includes the server heading, search and entire channel list.
  assert.match(css,/cmd-server-panel\{height:100%;min-height:0;max-height:100%;display:block;overflow-y:auto!important/);
  assert.match(css,/cmd-server-head,\.cmd-android-nav \.sphere-app\.cmd-native-selected \.cmd-sphere-boost-progress\{position:static!important/);
  assert.match(css,/cmd-server-channels\{display:block;min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important/);
  const down={...pointer(180),pointerType:"touch"};
  rail.fire("pointerdown",down);
  const move={...pointer(130),pointerType:"touch"};
  win.fire("pointermove",move);tick();
  assert.equal(move.prevented,undefined);
  assert.equal(appended.length,0);
  rail.fire("pointerdown",down);win.fire("pointercancel",down);tick();
  assert.equal(appended.length,0);
 });
}
test("Android long hold exposes a dedicated grip and only that grip starts drag",()=>{
 const {rail,item,win,tick,pointer,appended}=setup(false,true);
 const down={...pointer(180),pointerType:"touch"};
 rail.fire("pointerdown",down);tick();
 assert.equal(item.classList.contains("cmd-organizer-source"),false);
 const menu=appended.find(el=>el.className==="cmd-android-organizer");
 assert.ok(menu);
 win.fire("pointerup",down);
 const grip=menu.children[1];
 const handleEvent={...pointer(180),target:grip,pointerType:"touch"};
 grip.fire("pointerdown",handleEvent);
 assert.equal(handleEvent.prevented,true);
 assert.equal(item.classList.contains("cmd-organizer-source"),true);
 const move={...pointer(230),pointerType:"touch"};
 win.fire("pointermove",move);assert.equal(move.prevented,true);
 win.fire("pointerup",move);assert.equal(item.classList.contains("cmd-organizer-source"),false);assert.equal(menu.removed,true);
});
function refreshFixture(android=true){
 const body={};const root={scrollTop:0,scrollHeight:1600,clientHeight:800};
 const owner={parentElement:body,scrollTop:800,scrollHeight:1600,clientHeight:800,closest(q){return q==="#channelMessages,.channel-messages,.cmd-server-panel"?this:null},matches:q=>q===".cmd-server-panel"};
 const target={parentElement:owner,closest:q=>q==="#channelMessages,.channel-messages,.cmd-server-panel"?owner:null};
 const menu={parentElement:body,closest:()=>true};
 const indicators=[];let refreshed=0;
 const doc=events({body,documentElement:root,scrollingElement:root,querySelector:q=>q===".sphere-app"?{}:q==="#workspace"?{dataset:{nativeGuildId:"guild"}}:q===".cmd-server-panel"?owner:null,
   createElement:()=>({style:{setProperty(){}},classList:classList(),setAttribute(){}})});
 body.appendChild=el=>indicators.push(el);
 const win=events({scrollY:0,matchMedia:()=>({matches:true}),refreshEverything:async()=>{refreshed++;return true}});
 vm.runInNewContext(pull,{window:win,document:doc,navigator:{userAgent:android?"Android Chrome":"iPhone"},getComputedStyle:node=>({overflowY:node===owner?"auto":"visible"}),setTimeout(){}});
 const evt=(y,el=target)=>({target:el,touches:[{clientX:30,clientY:y}],preventDefault(){this.prevented=true},cancelable:true});
 const swipe=(from,to,el=target)=>{doc.fire("touchstart",evt(from,el));const move=evt(to,el);doc.fire("touchmove",move);doc.fire("touchend",{touches:[]});return move};
 return {doc,owner,menu,evt,swipe,refreshCount:()=>refreshed,indicators};
}
test("Android edge refresh uses exclusively passive touch listeners",()=>{
 const {doc}=refreshFixture();
 for(const type of ["touchstart","touchmove","touchend","touchcancel"]){
  assert.ok(doc.listenerOptions.get(type)?.length);
  assert.ok(doc.listenerOptions.get(type).every(options=>options.passive===true));
 }
});
test("Android upward swipe at the bottom refreshes once without cancelling touch",()=>{
 const f=refreshFixture();
 const move=f.swipe(300,195);assert.equal(move.prevented,undefined);assert.equal(f.refreshCount(),1);
});
test("Android downward swipe at the top refreshes once without cancelling touch",()=>{
 const f=refreshFixture();f.owner.scrollTop=0;
 const move=f.swipe(100,210);assert.equal(move.prevented,undefined);assert.equal(f.refreshCount(),1);
});
test("Middle scrolling, short swipes and settings do not refresh",()=>{
 const f=refreshFixture();f.owner.scrollTop=300;
 assert.equal(f.swipe(300,180).prevented,undefined);assert.equal(f.refreshCount(),0);
 f.owner.scrollTop=800;f.swipe(300,265);assert.equal(f.refreshCount(),0);
 f.swipe(300,180,f.menu);assert.equal(f.refreshCount(),0);
 f.doc.fire("touchstart",f.evt(300));f.owner.scrollTop=720;
 f.doc.fire("touchmove",f.evt(180));f.doc.fire("touchend",{touches:[]});
 assert.equal(f.refreshCount(),0);
});
test("iPhone upward swipe at the bottom is supported without blocking it",()=>{
 const f=refreshFixture(false);const move=f.swipe(300,195);
 assert.equal(move.prevented,undefined);assert.equal(f.refreshCount(),1);
});
