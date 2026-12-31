/* CMD Sphere — pull-to-refresh sur iOS, Android et PWA.
   Au sommet d'un salon, recharge les messages ; ailleurs, recharge les données.
   Ne modifie jamais un serveur Discord et n'exécute pas d'importation. */
(function(){
  "use strict";
  if(window.__cmdPullRefreshInstalled)return;
  window.__cmdPullRefreshInstalled=true;
  const android=typeof navigator!=="undefined"&&(/Android/i.test(navigator.userAgent||"")||navigator.userAgentData?.platform==="Android");
  const phone=window.matchMedia("(max-width: 850px) and (pointer: coarse)");
  const threshold=75;
  let startX=0,startY=0,pulled=0,tracking=false,busy=false,indicator=null,edgeGesture=null,edgeDirection=null;
  const $=s=>document.querySelector(s);
  const visible=el=>Boolean(el&&el.getClientRects().length&&getComputedStyle(el).visibility!=="hidden");
  function blocked(){
    return ["#serverSettingsModal","#mirrorModal","#webhookModal","#botsModal","#addModal",
      "#folderModal","#csm-server-menu","#csm-channel-context","#csm-reorder-screen","#csm-reorder-chooser","#cmd-bulk-sync"].some(q=>{
        const el=$(q);
        return visible(el)&&(
          ["csm-server-menu","csm-channel-context","csm-reorder-screen","csm-reorder-chooser"].includes(el.id)||
          el.classList.contains("on")||
          el.classList.contains("csm-open")||
          (el.id==="cmd-bulk-sync"&&!el.hidden)
        );
      });
  }
  function topOfScroll(target){
    const root=document.scrollingElement||document.documentElement;
    if(window.scrollY>2||root.scrollTop>2)return false;
    for(let node=target;node&&node!==document.body;node=node.parentElement){
      if(node.scrollTop>2)return false;
    }
    return true;
  }
  function eligible(target){
    if(!target?.closest||!$(".sphere-app")||blocked())return false;
    if(target.closest("input,textarea,select,[contenteditable=true],"+
      ".server-rail,.rail,.rail-folder-wrap,.user-dock,.cmd-modal,.add-modal,"+
      ".cmd-server-channels,.cmd-server-panel,.discord-channel-list,.side,.threads,.friendsPanel,"+
      "#csm-server-menu,.channel-composer,.channel-compose-wrap,[role=dialog],[role=menu],[data-cmd-drag-handle],nav,aside"))return false;
    // Do not steal a swipe from scrollable menus, even at their upper edge.
    // Keep refresh available for the conversation and the main page.
    if(!target.closest("#channelMessages,.channel-messages")){
      for(let node=target;node&&node!==document.body;node=node.parentElement){
        const {overflowY}=getComputedStyle(node);
        if(/auto|scroll|overlay/.test(overflowY)&&node.scrollHeight>node.clientHeight+2)return false;
      }
    }
    return topOfScroll(target);
  }
  function chip(){
    if(indicator)return indicator;
    indicator=document.createElement("div");
    indicator.id="cmd-pull-refresh-indicator";
    indicator.setAttribute("role","status");
    indicator.setAttribute("aria-live","polite");
    indicator.textContent="↓ Tirer pour actualiser";
    document.body.appendChild(indicator);
    return indicator;
  }
  function show(message,ready,shift=0){
    const el=chip();
    // For an upward gesture the indication appears above the bottom dock.
    el.style.setProperty("top",edgeDirection==="up"?"auto":"");
    el.style.setProperty("bottom",edgeDirection==="up"?"calc(100px + env(safe-area-inset-bottom,0px))":"");
    el.style.setProperty("transform",edgeDirection==="up"?"translate(-50%,0)":"");
    el.textContent=message;
    el.classList.add("visible");
    el.classList.toggle("ready",!!ready);
    el.style.setProperty("--pull-distance",Math.min(52,shift*.35)+"px");
  }
  function hide(){
    if(indicator){
      indicator.classList.remove("visible","ready","loading");
      indicator.style.setProperty("--pull-distance","0px");
    }
  }
  async function update(restore=null){
    if(busy)return;
    busy=true;
    show("↻ Actualisation…",true,50);
    chip().classList.add("loading");
    try{
      let result;
      if($("#channelOverlay.on")&&typeof window.cmdSphereRefreshCurrentChannel==="function"){
        result=await window.cmdSphereRefreshCurrentChannel();
      }else if(typeof window.refreshEverything==="function"){
        result=await window.refreshEverything();
      }else {
        // Les pages autres que le tableau de bord utilisent le rechargement natif.
        location.reload();
        return;
      }
      if(result===false)throw new Error("Actualisation impossible");
      // A server refresh rebuilds its channel list. Keep the same screen edge.
      if(restore&&restore.guildId&&$("#workspace")?.dataset.nativeGuildId===restore.guildId){
        const owner=$(restore.selector);
        if(owner)owner.scrollTop=restore.direction==="up"?Math.max(0,owner.scrollHeight-owner.clientHeight):0;
      }
      show("✓ Actualisé",true,40);
    }catch(err){
      show("Échec de l’actualisation : "+(err?.message||"erreur"),false,40);
    }finally{
      busy=false;
      setTimeout(hide,1200);
    }
  }
  // Native-scroll-first refresh. Only a NEW deliberate swipe at an existing
  // boundary can trigger it; never cancel or consume a touch event.
  function edgeOwner(target){
    if(!target?.closest||!$(".sphere-app")||blocked())return null;
    if(target.closest("input,textarea,select,[contenteditable=true],.server-rail,.rail,.user-dock,.cmd-modal,.add-modal,[role=dialog],[role=menu],.channel-composer,.channel-compose-wrap,[data-cmd-drag-handle],.cmd-android-organizer"))return null;
    const screen=target.closest("#channelMessages,.channel-messages,.cmd-server-panel");
    if(!screen)return null;
    let node=target;
    while(node&&node!==document.body){
      const overflow=getComputedStyle(node).overflowY;
      if(/auto|scroll|overlay/.test(overflow)&&node.scrollHeight>node.clientHeight+2)return node;
      if(node===screen)break;
      node=node.parentElement;
    }
    const root=document.scrollingElement||document.documentElement;
    if(root.scrollHeight>root.clientHeight+2&&screen.classList?.contains("cmd-server-panel")&&!/auto|scroll|overlay/.test(getComputedStyle(screen).overflowY))return root;
    return screen;
  }
  const maxScroll=node=>Math.max(0,(node.scrollHeight||0)-(node.clientHeight||0));
  const atTop=node=>node.scrollTop<=2;
  const atBottom=node=>node.scrollTop>=maxScroll(node)-2;
  const edgeReset=()=>{edgeGesture=null;if(!busy){edgeDirection=null;hide()}};
  document.addEventListener("touchstart",event=>{
    if(busy||!phone.matches||event.touches.length!==1){edgeReset();return}
    const owner=edgeOwner(event.target);
    if(!owner){edgeReset();return}
    const allowUp=atBottom(owner),allowDown=android&&atTop(owner);
    if(!allowUp&&!allowDown){edgeReset();return}
    const point=event.touches[0];
    edgeGesture={owner,x:point.clientX,y:point.clientY,allowUp,allowDown,direction:null,distance:0};
  },{passive:true});
  document.addEventListener("touchmove",event=>{
    const g=edgeGesture;
    if(!g||busy)return;
    if(event.touches.length!==1||blocked()||$(".cmd-organizer-source")){edgeReset();return}
    const point=event.touches[0],dy=point.clientY-g.y,dx=point.clientX-g.x;
    if(Math.abs(dy)<10){if(g.direction){g.distance=0;hide()}return}
    if(Math.abs(dx)>Math.abs(dy)*.8){edgeReset();return}
    const direction=dy<0?"up":"down";
    if(g.direction&&g.direction!==direction||direction==="up"&&(!g.allowUp||!atBottom(g.owner))||direction==="down"&&(!g.allowDown||!atTop(g.owner))){edgeReset();return}
    g.direction=direction;g.distance=Math.min(180,Math.abs(dy));edgeDirection=direction;
    show(g.distance>=threshold?"Relâcher pour actualiser":(direction==="up"?"↑ Glisser pour actualiser":"↓ Tirer pour actualiser"),g.distance>=threshold,g.distance);
  },{passive:true});
  document.addEventListener("touchend",event=>{
    const g=edgeGesture;edgeGesture=null;
    if(!g)return;
    if(event.touches.length||busy||g.distance<threshold||!g.direction||blocked()||
      (g.direction==="up"?!atBottom(g.owner):!atTop(g.owner))){edgeReset();return}
    const selector=g.owner.matches?.(".cmd-server-panel")?".cmd-server-panel":g.owner.matches?.(".cmd-server-channels")?".cmd-server-channels":null;
    const restore=selector?{selector,direction:g.direction,guildId:$("#workspace")?.dataset.nativeGuildId}:null;
    void update(restore);
  },{passive:true});
  document.addEventListener("touchcancel",edgeReset,{passive:true});
  // iPhone retains its original pull-down refresh outside the server navigation.
  // Android never installs the old non-passive touchmove handler.
  if(android)return;
  document.addEventListener("touchstart",event=>{
    tracking=false;pulled=0;
    if(!phone.matches||busy||edgeGesture||event.touches.length!==1||!eligible(event.target))return;
    startX=event.touches[0].clientX;
    startY=event.touches[0].clientY;
    tracking=true;
  },{passive:true});
  document.addEventListener("touchmove",event=>{
    if(!tracking||busy||event.touches.length!==1)return;
    if($(".cmd-organizer-source")){tracking=false;hide();return}
    const dy=event.touches[0].clientY-startY;
    const dx=event.touches[0].clientX-startX;
    if(dy<0||Math.abs(dx)>Math.abs(dy)*.8){tracking=false;hide();return}
    if(dy<8)return;
    if(!topOfScroll(event.target)){tracking=false;hide();return}
    if(event.cancelable)event.preventDefault();
    pulled=Math.min(180,dy);
    show(pulled>=threshold?"↑ Relâcher pour actualiser":"↓ Tirer pour actualiser",pulled>=threshold,pulled);
  },{passive:false});
  document.addEventListener("touchend",()=>{
    if(!tracking)return;
    const ready=pulled>=threshold;
    tracking=false;pulled=0;
    if(ready)update();else hide();
  },{passive:true});
  document.addEventListener("touchcancel",()=>{tracking=false;pulled=0;hide()},{passive:true});
  window.addEventListener("resize",()=>{if(!phone.matches){tracking=false;hide()}});
})();
