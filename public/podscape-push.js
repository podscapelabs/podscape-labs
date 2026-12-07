self.addEventListener("push",event=>{
 event.waitUntil(self.registration.showNotification("PodScape",{body:"You have a new personal update.",icon:"/podscape-icon-192.png",tag:"podscape-inbox",data:{url:"/account/notifications"}}));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil((async()=>{const url=new URL("/account/notifications",self.location.origin).href;const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const client of windows){if(new URL(client.url).origin===self.location.origin){await client.navigate(url);await client.focus();return}}await self.clients.openWindow(url)})());
});
