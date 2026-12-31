const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const organizer=fs.readFileSync(path.join(__dirname,"../cmd-touch-organizer.js"),"utf8");
const pull=fs.readFileSync(path.join(__dirname,"../cmd-pull-refresh.js"),"utf8");
function events(obj={}){
 const listeners=new Map();
 return Object.assign(obj,{listeners,addEventListener(type,fn){listeners.set(type,[...(listeners.get(type)||[]),fn])},
  fire(type,evt){for(const fn of listeners.get(type)||[])fn(evt)}});
}
function classList(){const s=new Set();return {add:x=>s.add(x),remove:x=>s.delete(x),contains:x=>s.has(x),toggle(x,v){v?s.add(x):s.delete(x)}}}
function setup(dm=false){
 const timers=new Map();let seq=0,styleText="";
 const outer={getBoundingClientRect:()=>({top:0,bottom:400}),scrollTop:0};
 const item={dataset:{layoutKey:"native:1"},classList:classList(),title:"One",querySelector:()=>null,matches:()=>false};
 item.closest=q=>q==="[data-layout-key]"?item:null;
 const rail=events({id:dm?"msgRailGuilds":"railGuilds",dataset:{},contains:x=>x===item,closest:q=>q==="#app"?{classList:classList()}:outer});
 const doc=events({readyState:"complete",documentElement:{},body:{append(){}},head:{append(el){styleText=el.textContent}},
  querySelector:q=>q==="#"+rail.id?rail:null,elementFromPoint:()=>item,
  createElement:()=>({classList:classList(),style:{},remove(){}})});
 const win=events({});
 const context=vm.createContext({window:win,document:doc,navigator:{},MutationObserver:class{observe(){}},
  requestAnimationFrame:fn=>fn(),setTimeout:fn=>{timers.set(++seq,fn);return seq},clearTimeout:id=>timers.delete(id),
  Date,Math,URL,URLSearchParams,location:{origin:"https://sphere.test"}});
 vm.runInContext(organizer,context);
 const tick=()=>{for(const [id,fn] of [...timers]){timers.delete(id);fn()}};
 function touch(y){return {target:item,touches:[{identifier:1,clientX:25,clientY:y}],changedTouches:[{identifier:1,clientX:25,clientY:y}],cancelable:true,preventDefault(){this.prevented=true},stopPropagation(){}}}
 function pointer(y){return {target:item,pointerId:10,pointerType:"mouse",button:0,clientX:25,clientY:y,preventDefault(){this.prevented=true},stopPropagation(){}}}
 return {rail,item,win,tick,touch,pointer,css:styleText};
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
