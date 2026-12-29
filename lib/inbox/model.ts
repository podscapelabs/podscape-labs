export type InboxCategory="all"|"notifications"|"achievements"|"messages";
export type InboxView="all"|"read"|"unread";
export type InboxItem={id:string;event_key:string;title:string;body:string;href:string;created_at:string;read_at:string|null;dismissed_at?:string|null;feedback?:{feedback:string;fix:string}};
export function isRetainedNotification(eventKey:string,href:string,retains:(key:string)=>boolean){
 if(href.startsWith("/fun-zone/pod-exchange"))return false;
 return !eventKey.startsWith("achievement_unlocked:")||retains(eventKey.slice("achievement_unlocked:".length));
}
export function notificationCategory(eventKey:string):Exclude<InboxCategory,"all">{
 return eventKey.startsWith("achievement_unlocked:")?"achievements":eventKey.startsWith("message:")?"messages":"notifications";
}
export function filterInbox(items:InboxItem[],category:InboxCategory,view:InboxView,hidden:ReadonlySet<string>){
 return items.filter(n=>!n.dismissed_at&&!hidden.has(n.id)&&(category==="all"||notificationCategory(n.event_key)===category)&&(view==="all"||((view==="read")===!!n.read_at)));
}
export function safeInboxHref(href:string){return href.startsWith("/")&&!href.startsWith("//")&&!href.includes("\\")?href:"/app";}
