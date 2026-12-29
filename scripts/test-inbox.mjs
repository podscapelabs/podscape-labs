import {test} from "node:test";
import assert from "node:assert/strict";
import {makeFeedbackResolution,feedbackResolution,feedbackTitle} from "../lib/inbox/feedback.ts";
import {filterInbox,isRetainedNotification,safeInboxHref} from "../lib/inbox/model.ts";
import {rewardFits} from "../lib/achievement-engine/reward-retirement.ts";
test("resolution uses report and actual fix, with readable labels",()=>{
 const report="The inbox overlaps the navigation.";
 const fix="Adjusted the mobile layout.";
 assert.equal(feedbackTitle,"Your Feedback has been resolved");
 assert.deepEqual(feedbackResolution(makeFeedbackResolution(report,fix),report),{feedback:report,fix});
});
test("historic generic resolution does not invent a fix or surface private owner notes",()=>{
 const old="Thank you for submitting your feedback! We've resolved your bug report from /app. If you encounter any further issues, please submit new feedback directly from the affected page. Happy keeping!";
 const result=feedbackResolution(old,"My report");
 assert.equal(result.feedback,"My report");assert.match(result.fix,/No specific fix details/);
 assert.equal(feedbackResolution(old.replace("If you encounter","Fixed mobile layout. If you encounter"),"My report").fix,"Fixed mobile layout.");
});
test("soft-deleted, locally hidden, and read filters stay distinct",()=>{
 const baseline={title:"Update",body:"Message",href:"/app",created_at:"2026-12-28",read_at:null};
 const rows=[{...baseline,id:"a",event_key:"feedback_resolved:1"},{...baseline,id:"b",event_key:"message:1",read_at:"2026-12-28"},{...baseline,id:"c",event_key:"achievement_unlocked:breeding_first",dismissed_at:"2026-12-28"},{...baseline,id:"d",event_key:"test:1"}];
 assert.deepEqual(filterInbox(rows,"all","all",new Set(["d"])).map(n=>n.id),["a","b"]);
 assert.deepEqual(filterInbox(rows,"all","unread",new Set(["d"])).map(n=>n.id),["a"]);
 assert.deepEqual(filterInbox(rows,"messages","read",new Set()).map(n=>n.id),["b"]);
});
test("retired achievement and exchange activity are hidden without deleting history",()=>{
 const keep=k=>rewardFits(k,new Set());
 assert.equal(isRetainedNotification("achievement_unlocked:home_personalized","/account/progress",keep),false);
 assert.equal(isRetainedNotification("achievement_unlocked:breeding_first","/account/progress",keep),true);
 assert.equal(isRetainedNotification("some-event","/fun-zone/pod-exchange",keep),false);
 assert.equal(safeInboxHref("//example.com"),"/app");
});
