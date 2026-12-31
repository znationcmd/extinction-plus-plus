/* CMD Sphere: mobile/desktop gestures for community rail, folders and floating shortcuts.
   Server/folder changes are saved on the account through existing authenticated APIs.
   Launcher locations are stored locally on this device. No Discord permissions modified. */
(function(){
 "use strict";
 if(window.__cmdTouchOrganizer)return;window.__cmdTouchOrganizer=true;
 const URLS={folders:"/api/folders",save:"/api/folders/save",remove:"/api/folders/delete",layout:"/api/server-layout"};
 const $=q=>document.querySelector(q);
 const android=/Android/i.test(navigator.userAgent||"")||navigator.userAgentData?.platform==="Android";
 let rail=null,gesture=null,ghost=null,hovered=null,saving=false;
 if(android){
  const root=document.documentElement;
  root.classList.add("cmd-android-nav");
  const viewport=()=>root.style.setProperty("--cmd-android-vh",Math.max(1,window.innerHeight)+"px");
  viewport();window.addEventListener("resize",viewport,{passive:true});
  window.addEventListener("orientationchange",viewport,{passive:true});
 }
 function notice(message,error){
  // Keep drag-and-drop and persistence, but do not interrupt navigation with tips or success banners.
  if(!error)return;
  const box=document.createElement("div");box.className="cmd-organizer-toast";box.textContent=message;box.setAttribute("role","status");
  if(error)box.classList.add("error");document.body.append(box);setTimeout(()=>box.remove(),2600);
 }
 async function request(url,body){
  const res=await fetch(url,{method:body?"POST":"GET",credentials:"same-origin",cache:"no-store",headers:{"content-type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
  const out=await res.json().catch(()=>({}));if(!res.ok)throw Error(out.error||"Enregistrement indisponible");return out;
 }
 const isMessages=()=>Boolean($("#msgRailGuilds"));
 function railKey(node){
  if(!node)return "";
  if(node.dataset.folderChildKey)return node.dataset.folderChildKey;
  const key=node.dataset.layoutKey;if(key)return key;
  if(node.matches(".railSrv.folderChild")){
   const href=node.getAttribute("href")||"";
   const m=href.match(/^\/native\/([^/?#]+)/);if(m)return "native:"+decodeURIComponent(m[1]);
   const id=new URL(href,location.origin).searchParams.get("openGuild");if(id)return "discord:"+id;
  }
  return "";
 }
 function folderId(node){return node?.closest("[data-folder-id]")?.dataset.folderId||""}
 function findNode(target){
  if(!target?.closest)return null;
  const child=target.closest("[data-folder-child-key],.railSrv.folderChild");
  if(child&&rail.contains(child))return child;
  const top=target.closest("[data-layout-key]");
  if(top&&rail.contains(top))return top;
  return null;
 }
 function topItem(el){return el?.parentElement===rail?el:null}
 function childrenOf(folder){
  const root=folder.querySelector(".rail-folder-servers,.railFolderServers");
  return root?[...root.children].filter(x=>railKey(x)):[];
 }
 function visibleFolder(node){return Boolean(node?.dataset?.layoutKey?.startsWith("folder:"))}
 function clearHighlight(){
  if(hovered){hovered.classList.remove("cmd-organizer-drop");hovered=null}
 }
 function dragVisual(g){
  ghost=document.createElement("div");ghost.className="cmd-organizer-ghost";
  ghost.textContent=g.el.title||"Serveur";
  const content=g.el.querySelector("img");if(content){const im=content.cloneNode();im.removeAttribute("id");ghost.prepend(im)}
  document.body.append(ghost);
 }
 function updateGhost(e){if(ghost){ghost.style.left=e.clientX+"px";ghost.style.top=e.clientY+"px"}}
 function activate(g){
  if(gesture!==g)return;g.ready=true;
  g.el.classList.add("cmd-organizer-source");
  window.__suppressRailClick=Date.now()+1700;
  if(navigator.vibrate)try{navigator.vibrate(12)}catch{}
  dragVisual(g);updateGhost({clientX:g.x,clientY:g.y});
 }
 function cancel(reset=true){
  if(!gesture)return;
  clearTimeout(gesture.timer);
  gesture.el.classList.remove("cmd-organizer-source");
  clearHighlight();ghost?.remove();ghost=null;
  if(reset)gesture=null;
 }
 function candidate(e){
  const hit=document.elementFromPoint(e.clientX,e.clientY);
  const node=findNode(hit);
  return node===gesture?.el?null:node;
 }
 function highlight(node){if(node===hovered)return;clearHighlight();hovered=node;if(node)node.classList.add("cmd-organizer-drop")}
 function onRailDown(e){
  if(saving||gesture||e.button!==0&&!["touch","pen"].includes(e.pointerType))return;
  if(!rail||!rail.contains(e.target))return;
  const node=findNode(e.target),key=railKey(node);
  if(!node||!key)return;
  if(e.target.closest("a[href]")?.classList.contains("railAdd"))return;
  e.stopPropagation(); // The legacy server-sorter must not start a competing gesture.
  // Touch is arbitrated separately: normal swipes keep native scrolling.
  if(e.pointerType==="touch"){
   if(android)beginAndroidHold(e,node,key);
   return;
  }
  gesture={id:e.pointerId,el:node,key,from:folderId(node),x:e.clientX,y:e.clientY,ready:false,moved:false,timer:null};
  const g=gesture;g.timer=setTimeout(()=>activate(g),350);
 }
 function onRailMove(e){
  if(androidHold?.id===e.pointerId&&Math.hypot(e.clientX-androidHold.x,e.clientY-androidHold.y)>8)clearAndroidHold();
  const g=gesture;if(!g||e.pointerId!==g.id)return;
  const delta=Math.hypot(e.clientX-g.x,e.clientY-g.y);
  if(!g.ready){
   if(delta>9){clearTimeout(g.timer);gesture=null}
   return;
  }
  e.preventDefault();e.stopPropagation();g.moved=g.moved||delta>8;
  updateGhost(e);
  const target=candidate(e);
  highlight(target);
  const scroll=rail.closest(".server-rail,.rail");
  if(scroll){const box=scroll.getBoundingClientRect();
   if(e.clientY<box.top+52)scroll.scrollTop-=11;
   if(e.clientY>box.bottom-52)scroll.scrollTop+=11;
  }
 }
 function layoutKeys(){
  return [...rail.children].map(x=>x.dataset.layoutKey||"").filter(Boolean);
 }
 async function saveLayout(keys){await request(URLS.layout,{itemKeys:keys})}
 async function reloadRail(){
  if(typeof window.__cmdRefreshGuildRail==="function"){await window.__cmdRefreshGuildRail();return}
  location.reload();
 }
 async function saveFolderInto(sourceKey,folder){
  const records=(await request(URLS.folders)).folders||[];
  const record=records.find(x=>String(x.id)===String(folder));if(!record)throw Error("Dossier introuvable");
  const serverKeys=[...new Set([...(record.serverKeys||[]),sourceKey])];
  if(serverKeys.length>100)throw Error("Un dossier contient au maximum 100 serveurs");
  await request(URLS.save,{id:record.id,name:record.name,color:record.color,serverKeys});
 }
 async function createFolder(sourceKey,targetKey,beforeKeys){
  const folders=(await request(URLS.folders)).folders||[];
  if(folders.some(f=>f.serverKeys?.includes(sourceKey)&&f.serverKeys?.includes(targetKey)))return;
  const result=await request(URLS.save,{name:"Nouveau dossier",color:"#8b5cf6",serverKeys:[targetKey,sourceKey]});
  const id=result.folder?.id;if(!id)throw Error("Création du dossier non confirmée");
  const next=beforeKeys.filter(x=>x!==sourceKey&&x!==targetKey);
  const where=Math.min(beforeKeys.indexOf(sourceKey),beforeKeys.indexOf(targetKey));
  next.splice(Math.max(0,where),0,"folder:"+id);
  await saveLayout(next);
 }
 async function leaveFolder(sourceKey,from,at,target){
  const folders=(await request(URLS.folders)).folders||[];
  const f=folders.find(x=>String(x.id)===String(from));if(!f)return;
  const keys=(f.serverKeys||[]).filter(x=>x!==sourceKey);
  if(keys.length)await request(URLS.save,{id:f.id,name:f.name,color:f.color,serverKeys:keys});
  else await request(URLS.remove,{id:f.id});
  const order=layoutKeys().filter(x=>x!=="folder:"+from||keys.length);
  const index=target?Math.max(0,order.indexOf(railKey(target))):order.length;
  order.splice(index,0,sourceKey);
  await saveLayout([...new Set(order)]);
 }
 async function dropAction(g,target,e){
  if(!g.moved||!target)return;
  const targetKey=railKey(target),top=topItem(target),tFolder=folderId(target);
  if(!targetKey||targetKey===g.key)return;
  const fromTop=topItem(g.el);
  const sourceFolder=g.from;
  const box=target.getBoundingClientRect();
  const mid=e.clientY>box.top+box.height*.23&&e.clientY<box.bottom-box.height*.23;
  const destFolder=tFolder||(targetKey.startsWith("folder:")?targetKey.slice(7):"");
  // A folder can be moved in the rail like any other top-level icon.
  // A server dropped over the centre of a folder joins it.
  if(destFolder&&!g.key.startsWith("folder:")&&(tFolder||mid)){
    if(destFolder===sourceFolder){ // reorder inside the current folder
     const folders=(await request(URLS.folders)).folders||[];
     const f=folders.find(x=>String(x.id)===destFolder);if(!f)return;
     const keys=(f.serverKeys||[]).filter(k=>k!==g.key);
     const at=keys.indexOf(targetKey);keys.splice(at<0?keys.length:at,0,g.key);
     await request(URLS.save,{id:f.id,name:f.name,color:f.color,serverKeys:keys});
    }else await saveFolderInto(g.key,destFolder);
    await reloadRail();notice("Serveur déplacé dans le dossier");return;
  }
  // Dropping a server on the centre of another server creates a folder.
  // Folders themselves can only be reordered, never merged.
  if(mid&&!g.key.startsWith("folder:")&&!sourceFolder&&top&&!targetKey.startsWith("folder:")){
    await createFolder(g.key,targetKey,layoutKeys());
    await reloadRail();notice("Dossier créé");return;
  }
  if(sourceFolder){await leaveFolder(g.key,sourceFolder,e.clientY,target);await reloadRail();notice("Serveur sorti du dossier");return}
  if(fromTop&&top){
    const keys=layoutKeys().filter(x=>x!==g.key);
    const t=keys.indexOf(targetKey);if(t<0)return;
    keys.splice(t+(e.clientY>box.top+box.height/2?1:0),0,g.key);
    await saveLayout(keys);
    rail.insertBefore(g.el,e.clientY>box.top+box.height/2?top.nextSibling:top);
    notice("Ordre des serveurs enregistré");
  }
 }
 function onRailUp(e){
  if(androidHold?.id===e.pointerId)clearAndroidHold();
  const g=gesture;if(!g||g.id!==e.pointerId)return;
  clearTimeout(g.timer);
  if(!g.ready){gesture=null;return}
  e.stopPropagation();e.preventDefault();
  window.__suppressRailClick=Date.now()+1200;
  const target=candidate(e),moved=g.moved;
  cancel();
  if(android) dismissAndroidMenu();
  if(!moved)return;
  saving=true;
  dropAction(g,target,e).catch(err=>notice(err.message||"Déplacement impossible",true)).finally(()=>{saving=false});
 }
 // Android uses the browser's native pan pipeline. A long hold offers a separate
 // drag handle, never changes the touch-action of an ongoing swipe.
 let androidHold=null,androidMenu=null;
 function clearAndroidHold(){if(androidHold){clearTimeout(androidHold.timer);androidHold=null}}
 function dismissAndroidMenu(){androidMenu?.remove();androidMenu=null}
 function beginAndroidHold(e,node,key){
  clearAndroidHold();dismissAndroidMenu();
  const hold={id:e.pointerId,x:e.clientX,y:e.clientY,node,key};
  androidHold=hold;
  hold.timer=setTimeout(()=>{
   if(androidHold!==hold||!node.isConnected)return;
   androidHold=null;window.__suppressRailClick=Date.now()+1400;
   const menu=document.createElement("div");menu.className="cmd-android-organizer";
   menu.setAttribute("role","dialog");menu.setAttribute("aria-label","Organiser le serveur");
   const title=document.createElement("strong");title.textContent=node.title||"Organiser";
   const grip=document.createElement("button");grip.type="button";grip.textContent="⠿ Glisser le serveur";
   grip.setAttribute("aria-label","Maintenir et glisser pour déplacer ou ranger dans un dossier");
   const close=document.createElement("button");close.type="button";close.textContent="Fermer";close.onclick=dismissAndroidMenu;
   menu.append(title,grip,close);document.body.append(menu);androidMenu=menu;
   menu.style.top=Math.max(8,Math.min(window.innerHeight-menu.offsetHeight-8,hold.y-menu.offsetHeight/2))+"px";
   grip.addEventListener("pointerdown",ev=>{
    if(saving||gesture||!node.isConnected)return;
    ev.preventDefault();ev.stopPropagation();
    gesture={id:ev.pointerId,el:node,key,from:folderId(node),x:ev.clientX,y:ev.clientY,ready:false,moved:false,timer:null};
    try{grip.setPointerCapture(ev.pointerId)}catch{}
    // Keep the handle connected for pointer capture, but let hit tests reach the rail.
    menu.classList.add("cmd-android-organizer-drag");
    activate(gesture);
   });
  },500);
 }
 // A touch gesture only prevents scrolling after a stationary long press.
 function touchAdapter(event,touch){
  return {target:event.target,pointerId:"touch:"+touch.identifier,pointerType:"touch-drag",
   button:0,clientX:touch.clientX,clientY:touch.clientY,
   preventDefault:()=>{if(event.cancelable)event.preventDefault()},
   stopPropagation:()=>event.stopPropagation()};
 }
 function railTouchStart(e){
  if(e.touches.length!==1){if(typeof gesture?.id==="string")cancel();return}
  onRailDown(touchAdapter(e,e.changedTouches[0]));
 }
 function railTouchMove(e){
  if(typeof gesture?.id!=="string")return;
  if(e.touches.length!==1){cancel();return}
  const touch=[...e.changedTouches].find(t=>"touch:"+t.identifier===gesture.id);
  if(!touch)return;
  if(gesture.ready&&!e.cancelable){cancel();return}
  onRailMove(touchAdapter(e,touch));
 }
 function railTouchEnd(e){
  if(typeof gesture?.id!=="string")return;
  const touch=[...e.changedTouches].find(t=>"touch:"+t.identifier===gesture.id);
  if(touch)onRailUp(touchAdapter(e,touch));
 }
 let globalRailListeners=false;
 function installRail(){
  const el=$("#railGuilds")||$("#msgRailGuilds");
  if(!el||el===rail)return;
  if(gesture)cancel();
  rail=el;
  if(rail.id==="msgRailGuilds")rail.closest("#app")?.classList.add("cmd-dm-nav");
  if(rail.dataset.cmdRailGestures)return;
  rail.dataset.cmdRailGestures="1";
  rail.addEventListener("pointerdown",onRailDown,true);
  if(!android){
   rail.addEventListener("touchstart",railTouchStart,{capture:true,passive:true});
   rail.addEventListener("touchmove",railTouchMove,{capture:true,passive:false});
   rail.addEventListener("touchend",railTouchEnd,{capture:true,passive:false});
   rail.addEventListener("touchcancel",()=>{if(typeof gesture?.id==="string")cancel()},{capture:true,passive:true});
  }
  rail.addEventListener("contextmenu",e=>{
   if(gesture?.ready||android&&findNode(e.target)){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  if(!globalRailListeners){
   globalRailListeners=true;
   window.addEventListener("pointermove",onRailMove,true);
   window.addEventListener("pointerup",onRailUp,true);
   window.addEventListener("pointercancel",e=>{
    if(androidHold?.id===e.pointerId)clearAndroidHold();
    if(gesture?.id===e.pointerId){cancel();dismissAndroidMenu()}
   },true);
   window.addEventListener("blur",()=>{cancel();clearAndroidHold();dismissAndroidMenu()});
   if(android){
    document.addEventListener("pointerdown",e=>{if(androidMenu&&!androidMenu.contains(e.target))dismissAndroidMenu()},true);
    rail.closest(".server-rail,.rail")?.addEventListener("scroll",clearAndroidHold,{passive:true});
   }
  }
  rail.addEventListener("click",e=>{if(Date.now()<(window.__suppressRailClick||0)){e.preventDefault();e.stopImmediatePropagation()}},true);
  // Silent gesture affordance: users can keep long-press dragging.
 }
 // Floating CMD AI and Invite Friends remain movable; Studio IA now lives inside profiles.
 const floatSelectors=[["#cmdAiLauncher","ai"],[".cmd-invite-launch","invite"]];
 const floatKey="cmd_sphere_floating_controls_v3";
 function readPrefs(){try{return JSON.parse(localStorage.getItem(floatKey)||"{}")}catch{return {}}}
 function setFloatPos(node,pos){
  node.style.setProperty("position","fixed","important");
  node.style.setProperty("left",Math.max(8,Math.min(innerWidth-node.offsetWidth-8,pos.x))+"px","important");
  node.style.setProperty("top",Math.max(8,Math.min(innerHeight-node.offsetHeight-8,pos.y))+"px","important");
  node.style.setProperty("right","auto","important");
  node.style.setProperty("bottom","auto","important");
  node.style.setProperty("z-index","990","important");
 }
 function installFloat(node,key){
  if(node.dataset.cmdFloatDraggable)return;
  node.dataset.cmdFloatDraggable=key;
  node.style.touchAction="none";node.title=(node.title||node.textContent.trim())+" · Appui long pour déplacer";
  const saved=readPrefs()[key];if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y))setFloatPos(node,saved);
  let start=null;
  node.addEventListener("pointerdown",e=>{
   if(e.button!==0&&!["touch","pen"].includes(e.pointerType))return;
   const rect=node.getBoundingClientRect();
   try{node.setPointerCapture(e.pointerId)}catch{}
   start={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left,top:rect.top,ready:false,moved:false};
   const g=start;
   g.timer=setTimeout(()=>{if(g!==start)return;g.ready=true;node.classList.add("cmd-float-moving")},320);
  },true);
  node.addEventListener("pointermove",e=>{
   const g=start;if(!g||g.id!==e.pointerId)return;
   const distance=Math.hypot(e.clientX-g.x,e.clientY-g.y);
   if(!g.ready){if(distance>9){clearTimeout(g.timer);start=null}return}
   e.preventDefault();e.stopPropagation();
   g.moved=true;
   setFloatPos(node,{x:g.left+e.clientX-g.x,y:g.top+e.clientY-g.y});
  },true);
  const finish=e=>{
   const g=start;if(!g||e.pointerId!==g.id)return;
   clearTimeout(g.timer);start=null;node.classList.remove("cmd-float-moving");
   try{node.releasePointerCapture(e.pointerId)}catch{}
   if(g.ready&&g.moved){
    e.preventDefault();e.stopPropagation();
    const p={x:parseFloat(node.style.left),y:parseFloat(node.style.top)};
    try{localStorage.setItem(floatKey,JSON.stringify({...readPrefs(),[key]:p}))}catch{}
    node.dataset.cmdSuppressUntil=String(Date.now()+900);
   }
  };
  node.addEventListener("pointerup",finish,true);
  node.addEventListener("pointercancel",finish,true);
  node.addEventListener("click",e=>{
   if(Date.now()<Number(node.dataset.cmdSuppressUntil||0)){e.preventDefault();e.stopImmediatePropagation()}
  },true);
 }
 function findFloaters(){
  for(const [selector,key] of floatSelectors){const node=$(selector);if(node)installFloat(node,key)}
 }

 // Reorder the actual cards in the Principal profile (Studio IA, Friends, Bio, Avatar).
 // Only the card heading is a drag handle, so scrolling and regular buttons work.
 const profilePrefs="cmd_sphere_profile_cards_v1:";
 function cardKey(node){
  if(node.classList.contains("cmd-pm-bio-original"))return "bio";
  if(node.classList.contains("cmd-profile-universe-section"))return "universe";
  if(node.classList.contains("cmd-pm-studio-panel"))return "studio";
  if(node.querySelector("#cmdPmBalance"))return "diamonds";
  if(node.querySelector("#cmdPmFriends"))return "friends";
  if(node.querySelector("#cmdPmEditLinks"))return "connections";
  if(node.querySelector("#cmdPmEditNote"))return "note";
  return "";
 }
 function profileStorageKey(){
  return profilePrefs+location.pathname+":"+new URLSearchParams(location.search).get("server");
 }
 let profileMain=null,profileGesture=null,profileApplied=false;
 function allProfileCards(){return profileMain?[...profileMain.children].filter(x=>x.dataset?.panel==="principal"&&cardKey(x)):[]}
 function installProfileCards(){
  const main=$("#cmdPmDetailMain");if(!main)return;
  if(main!==profileMain){profileMain=main;profileApplied=false}
  for(const section of allProfileCards()){
   section.dataset.cmdCardKey=cardKey(section);
   const heading=section.querySelector("h3")||section.querySelector(".cmd-pm-balance b");
   if(heading&&!heading.dataset.cmdDragHandle){
    heading.dataset.cmdDragHandle="true";
    heading.title="Appui long pour déplacer ce bloc";
    heading.style.touchAction="pan-y pinch-zoom";
    if(android){
     const grip=document.createElement("button");grip.type="button";grip.className="cmd-android-profile-grip";
     grip.dataset.cmdDragHandle="true";grip.dataset.cmdAndroidGrip="true";
     grip.setAttribute("aria-label","Déplacer ce bloc du profil");grip.textContent="⠿";
     heading.append(grip);
    }
   }
  }
  if(profileApplied||main.dataset.cmdProfileMoving)return;
  profileApplied=true;
  let keys=[];try{keys=JSON.parse(localStorage.getItem(profileStorageKey())||"[]")}catch{}
  if(!Array.isArray(keys)||!keys.length)return;
  const cards=allProfileCards();
  const positions=new Map(keys.map((k,i)=>[k,i]));
  const ordered=[...cards].sort((a,b)=>(positions.get(cardKey(a))??999)-(positions.get(cardKey(b))??999));
  const after=cards.at(-1)?.nextSibling||null;
  for(const section of ordered)main.insertBefore(section,after);
 }
 function saveCardOrder(){
  try{localStorage.setItem(profileStorageKey(),JSON.stringify(allProfileCards().map(cardKey)))}catch{}
 }
 function profileDown(e){
  const head=e.target.closest?.("[data-cmd-drag-handle]");
  const androidGrip=android&&head?.dataset.cmdAndroidGrip==="true";
  if(!head||(e.pointerType==="touch"&&!androidGrip)||e.button!==0&&!["touch","pen"].includes(e.pointerType))return;
  const section=head.closest("[data-cmd-card-key]");
  if(!section||!profileMain?.contains(section)||profileGesture)return;
  const g={id:e.pointerId,section,y:e.clientY,x:e.clientX,active:false,moved:false};
  profileGesture=g;
  const begin=()=>{
   if(profileGesture!==g)return;
   g.active=true;section.classList.add("cmd-organizer-source");
   profileMain.dataset.cmdProfileMoving="1";
  };
  if(androidGrip){e.preventDefault();try{head.setPointerCapture(e.pointerId)}catch{}begin()}else g.timer=setTimeout(begin,350);
 }
 function profileMove(e){
  const g=profileGesture;if(!g||g.id!==e.pointerId)return;
  const distance=Math.hypot(e.clientY-g.y,e.clientX-g.x);
  if(!g.active){if(distance>9){clearTimeout(g.timer);profileGesture=null}return}
  e.preventDefault();e.stopPropagation();
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest?.("[data-cmd-card-key]");
  if(!target||target===g.section||target.parentElement!==profileMain)return;
  g.moved=true;
  const box=target.getBoundingClientRect();
  profileMain.insertBefore(g.section,e.clientY>box.top+box.height/2?target.nextSibling:target);
 }
 function profileEnd(e){
  const g=profileGesture;if(!g||g.id!==e.pointerId)return;
  clearTimeout(g.timer);profileGesture=null;
  g.section.classList.remove("cmd-organizer-source");
  if(profileMain)delete profileMain.dataset.cmdProfileMoving;
  if(g.active&&g.moved){e.preventDefault();e.stopPropagation();saveCardOrder();notice("Position des blocs enregistrée")}
 }
 window.addEventListener("pointerdown",profileDown,true);
 window.addEventListener("pointermove",profileMove,true);
 window.addEventListener("pointerup",profileEnd,true);
 window.addEventListener("pointercancel",profileEnd,true);
 // Profile headings retain reorder by long press while allowing ordinary swipes.
 // Android must not install a blocking document-level touchmove handler.
 if(!android){
 document.addEventListener("touchstart",e=>{
  if(e.touches.length!==1){if(typeof profileGesture?.id==="string")profileEnd({pointerId:profileGesture.id,preventDefault(){},stopPropagation(){}});return}
  profileDown(touchAdapter(e,e.changedTouches[0]));
 },{passive:true});
 document.addEventListener("touchmove",e=>{
  const g=profileGesture;if(typeof g?.id!=="string")return;
  const t=[...e.changedTouches].find(x=>"touch:"+x.identifier===g.id);
  if(!t)return;
  if(e.touches.length!==1||g.active&&!e.cancelable){profileEnd(touchAdapter(e,t));return}
  profileMove(touchAdapter(e,t));
 },{passive:false});
 document.addEventListener("touchend",e=>{
  const t=[...e.changedTouches].find(x=>"touch:"+x.identifier===profileGesture?.id);
  if(t)profileEnd(touchAdapter(e,t));
 },{passive:false});
 document.addEventListener("touchcancel",e=>{
  const t=[...e.changedTouches].find(x=>"touch:"+x.identifier===profileGesture?.id);
  if(t){const g=profileGesture;g.moved=false;profileEnd(touchAdapter(e,t))}
 },{passive:true});
 }

 const style=document.createElement("style");style.textContent=[
 ".cmd-organizer-toast{position:fixed;z-index:100000;bottom:calc(70px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);max-width:88vw;background:#312046;color:white;padding:11px 16px;border-radius:13px;border:1px solid #c6a6e788;box-shadow:0 5px 30px #000a;font:700 12px system-ui;text-align:center;pointer-events:none}",
 ".cmd-organizer-toast.error{background:#782b45}",
 ".cmd-organizer-ghost{position:fixed;z-index:99998;pointer-events:none;left:0;top:0;transform:translate(-50%,-50%);background:#6b4ba9e8;border:2px solid white;border-radius:18px;width:65px;height:65px;display:grid;place-items:center;overflow:hidden;box-shadow:0 12px 45px #0009;color:#fff;font:600 10px system-ui;text-align:center}",
 ".cmd-organizer-ghost img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#26233d}",
 ".cmd-organizer-source{opacity:.28!important}",
 ".cmd-organizer-drop{outline:3px solid #b6f9ef!important;outline-offset:2px;box-shadow:0 0 17px #b6f9ef77!important}",
 "/* Navigation: native touch and wheel scrolling in dashboard and DM layouts. */",
 ".sphere-app .server-rail,.sphere-app.cmd-native-selected .server-rail,#app.cmd-dm-nav>.rail{overflow-y:auto!important;overflow-x:hidden!important;min-height:0;overscroll-behavior-y:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y pinch-zoom}",
 ".sphere-app .server-rail>*:not(#railGuilds),#railGuilds>[data-layout-key],#msgRailGuilds>[data-layout-key],#app.cmd-dm-nav>.rail>*:not(#msgRailGuilds){flex-shrink:0}",
 "#railGuilds>[data-layout-key],#msgRailGuilds>[data-layout-key],#railGuilds [data-folder-child-key],#msgRailGuilds .folderChild{touch-action:pan-y pinch-zoom!important;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-user-drag:none}",
 "#railGuilds img,#msgRailGuilds img{-webkit-user-drag:none}",
 "#app.cmd-dm-nav{grid-template-rows:minmax(0,1fr)}",
 "#app.cmd-dm-nav>.side,#app.cmd-dm-nav>.chat{min-height:0}",
 "#app.cmd-dm-nav .threads,#app.cmd-dm-nav .friendsPanel,#app.cmd-dm-nav .msgs{min-height:0;overflow-y:auto;overscroll-behavior-y:contain;-webkit-overflow-scrolling:touch}",
 ".sphere-app .cmd-server-channels,.sphere-app .discord-channel-list,.sphere-app .cmd-modal,.sphere-app .add-modal{min-height:0;-webkit-overflow-scrolling:touch}",
 "@media(max-width:850px){.sphere-app.cmd-native-selected .cmd-server-channels{touch-action:pan-y pinch-zoom}.sphere-app .server-rail,#app.cmd-dm-nav>.rail{padding-bottom:max(12px,env(safe-area-inset-bottom,0px))}}",
 ".cmd-float-moving{box-shadow:0 0 0 3px #e0b6ff,0 14px 36px #000b!important;opacity:.9}",
 "[data-cmd-drag-handle]{-webkit-user-select:none;user-select:none;cursor:grab}",
 "[data-cmd-card-key].cmd-organizer-source{outline:2px dashed #caaaff;outline-offset:3px}",
 /* Explicit, bounded native scroll areas in Android Chromium/WebView.
    No pan interception on a menu, channel or server icon. */
 ".cmd-android-nav .sphere-app .server-rail,.cmd-android-nav #app.cmd-dm-nav>.rail{height:var(--cmd-android-vh,100vh)!important;max-height:var(--cmd-android-vh,100vh)!important;overflow-y:auto!important;touch-action:pan-y!important;overscroll-behavior-y:contain}",
 ".cmd-android-nav #railGuilds,.cmd-android-nav #msgRailGuilds{display:flex!important;flex-direction:column;align-items:center;gap:9px;width:100%;flex:0 0 auto;min-height:0;touch-action:pan-y}",
 ".cmd-android-nav #railGuilds>[data-layout-key],.cmd-android-nav #msgRailGuilds>[data-layout-key],.cmd-android-nav .rail-folder-wrap,.cmd-android-nav .railFolderWrap{flex:0 0 auto;touch-action:pan-y!important}",
 ".cmd-android-nav #app.cmd-dm-nav{height:var(--cmd-android-vh,100vh)!important;grid-template-rows:minmax(0,1fr);overflow:hidden}",
 ".cmd-android-nav #app.cmd-dm-nav>.side,.cmd-android-nav #app.cmd-dm-nav>.chat{min-height:0;max-height:100%}",
 ".cmd-android-nav #app.cmd-dm-nav .threads,.cmd-android-nav #app.cmd-dm-nav .msgs,.cmd-android-nav #app.cmd-dm-nav .friendsPanel{overflow-y:auto!important;min-height:0;touch-action:pan-y;overscroll-behavior-y:contain}",
 "@media(max-width:850px){.cmd-android-nav .sphere-app.cmd-native-selected:not(.cmd-chat-mobile-portal){height:var(--cmd-android-vh,100vh)!important;min-height:0!important;max-height:var(--cmd-android-vh,100vh)!important;overflow:hidden!important}.cmd-android-nav .sphere-app.cmd-native-selected>.wrap,.cmd-android-nav .sphere-app.cmd-native-selected>.wrap>.grid,.cmd-android-nav .sphere-app.cmd-native-selected>.wrap>.grid>main.card,.cmd-android-nav .sphere-app.cmd-native-selected #workspace{height:100%!important;min-height:0!important;max-height:100%!important;overflow:hidden!important;margin:0!important;padding:0!important}.cmd-android-nav .sphere-app.cmd-native-selected .cmd-server-panel{height:100%;min-height:0;max-height:100%;display:block;overflow-y:auto!important;overflow-x:hidden!important;overscroll-behavior-y:contain;touch-action:pan-y!important;-webkit-overflow-scrolling:touch}.cmd-android-nav .sphere-app.cmd-native-selected .cmd-server-head,.cmd-android-nav .sphere-app.cmd-native-selected .cmd-sphere-boost-progress{position:static!important;flex:none}.cmd-android-nav .sphere-app.cmd-native-selected .cmd-server-channels{display:block;min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important;touch-action:pan-y!important;padding-bottom:calc(110px + env(safe-area-inset-bottom,0px))!important}}",
 ".cmd-android-nav #serverSettingsModal.csm-open>.add-card,.cmd-android-nav #serverSettingsBody,.cmd-android-nav #serverSettingsModal.csm-open .csm-root{min-height:0!important;height:100%!important;max-height:100%!important}",
 "@media(max-width:850px){.cmd-android-nav #serverSettingsModal.csm-open{height:var(--cmd-android-vh,100vh)!important;max-height:var(--cmd-android-vh,100vh)!important}.cmd-android-nav #serverSettingsModal.csm-open .csm-columns{display:flex!important;flex-direction:column;flex:1 1 0!important;min-height:0!important;overflow:hidden!important}.cmd-android-nav #serverSettingsModal.csm-open .csm-mobile-index .csm-nav,.cmd-android-nav #serverSettingsModal.csm-open .csm-mobile-detail .csm-main{flex:1 1 0!important;min-height:0!important;height:auto!important;max-height:none!important;overflow-y:auto!important;overflow-x:hidden!important;touch-action:pan-y!important;overscroll-behavior-y:contain}}",
 ".cmd-android-nav .csm-server-menu-body,.cmd-android-nav .csm-channel-context-sheet,.cmd-android-nav .csm-reorder-scroll,.cmd-android-nav #channelMessages,.cmd-android-nav .channel-messages{min-height:0;overflow-y:auto!important;overscroll-behavior-y:contain;touch-action:pan-y}",
 ".cmd-android-organizer{position:fixed;left:79px;z-index:99997;max-width:calc(100vw - 90px);width:190px;display:grid;gap:8px;padding:12px;background:#30243c;border:1px solid #bca4ef77;border-radius:12px;box-shadow:0 8px 26px #000b;color:white}",
 ".cmd-android-organizer button{min-height:42px;border:1px solid #ffffff44;border-radius:8px;background:#4b3760;color:white;touch-action:none!important;font-weight:650}",
 ".cmd-android-organizer-drag{opacity:0;pointer-events:none}",
 ".cmd-android-profile-grip{display:inline-grid;place-items:center;vertical-align:middle;margin-left:10px;min-width:36px;min-height:36px;touch-action:none!important;user-select:none;cursor:grab;background:transparent;color:inherit;border:1px solid #ffffff30;border-radius:8px}"
 ].join("\n");document.head.append(style);
 let scheduled=false;
 const monitor=()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;installRail();findFloaters();installProfileCards()})};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",monitor,{once:true});else monitor();
 new MutationObserver(monitor).observe(document.documentElement,{subtree:true,childList:true});
 window.addEventListener("resize",()=>{const p=readPrefs();for(const [sel,key] of floatSelectors){const n=$(sel);if(n&&p[key])setFloatPos(n,p[key])}});
})();