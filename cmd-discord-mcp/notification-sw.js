
const CMD_SPHERE_SW_RELEASE="20261230badge1";
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("message",event=>{if(event.data?.type==="CMD_PWA_SKIP_WAITING")event.waitUntil(self.skipWaiting());});
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("push",e=>{
 let data={};try{data=e.data?.json()||{}}catch{}
 const call=data.kind==="call";
 e.waitUntil((async()=>{
 if(typeof self.navigator.setAppBadge==="function"){try{const notes=await self.registration.getNotifications();await self.navigator.setAppBadge(notes.length+1)}catch{}}
 await self.registration.showNotification(data.title||"CMD Sphere",{
   body:data.body||"",icon:data.icon||"/app-icon.webp?v=5",badge:"/app-icon.webp?v=5",
   tag:call?"cmd-call-"+data.room:"cmd-message-"+Date.now(),renotify:call,
   requireInteraction:call,vibrate:call?[400,200,400,200,400]:[200,100,200],
   data:{href:data.href||"/messages",kind:data.kind},
   actions:call?[{action:"answer",title:"📞 Accepter"},{action:"decline",title:"✕ Refuser"}]:[{action:"open",title:"Ouvrir"}]
 });
 })());
});
self.addEventListener("notificationclick",e=>{
 e.notification.close();if(e.action==="decline")return;
 const next=new URL(e.notification.data?.href||"/messages",self.location.origin);if(e.action==="answer")next.searchParams.set("answer","1");const url=next.href;
 e.waitUntil((async()=>{
  const tabs=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  const tab=tabs.find(t=>t.url.startsWith(self.location.origin)&&typeof t.navigate==="function");
  if(tab){await tab.navigate(url);return tab.focus()}
  return self.clients.openWindow(url);
 })());
});
