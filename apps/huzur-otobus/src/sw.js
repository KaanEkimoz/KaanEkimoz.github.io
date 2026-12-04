self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const stop=event.notification.data?.stop==='114072'?'114072':'114071';
 const url=new URL('./?durak='+stop,self.registration.scope).href;
 event.waitUntil((async()=>{
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const existing=clients.find(x=>x.url.startsWith(self.registration.scope));
  if(existing){if(existing.url!==url)await existing.navigate(url);await existing.focus();}
  else await self.clients.openWindow(url);
 })());
});
