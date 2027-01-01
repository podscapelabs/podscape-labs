import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {taskWidgetPage} from "../lib/task-widget-pages.ts";
const tasks=Array.from({length:12},(_,i)=>({id:i,done:false}));
test("medium displays three non-overlapping tasks per page",()=>{
 const output=Array.from({length:4},(_,i)=>taskWidgetPage(tasks,"medium",i).shown.map(t=>t.id));
 assert.deepEqual(output,[[0,1,2],[3,4,5],[6,7,8],[9,10,11]]);
});
test("small is one task, large is all tasks, deleting clamps last page",()=>{
 assert.deepEqual(taskWidgetPage(tasks,"small",5).shown.map(t=>t.id),[5]);
 assert.equal(taskWidgetPage(tasks,"large",3).shown.length,12);
 assert.equal(taskWidgetPage(tasks.slice(0,3),"medium",3).index,0);
 assert.deepEqual(taskWidgetPage([],"medium",3).shown,[]);
});
test("marking a task done does not reshuffle pages",()=>{
 const edited=tasks.map(t=>t.id===1?{...t,done:true}:t);
 assert.deepEqual(taskWidgetPage(edited,"medium",0).shown.map(t=>t.id),[0,1,2]);
});

test("compact widgets expose only the unfinished task count, with accessible manual navigation",()=>{
 const source=readFileSync("components/InteractiveWidgets.tsx","utf8");
 const widget=source.slice(source.indexOf("export function TodayPlanWidget"),source.indexOf("export function BudgetFinderWidget"));
 assert.match(widget,/remaining.length\+" left":"All done"/);
 assert.match(widget,/className="sr-only" aria-live="polite">Page \{index\+1\} of \{pages\}/);
 assert.match(widget,/Previous task page/);
 assert.match(widget,/Next task page/);
 assert.doesNotMatch(widget,/\{index\+1\}\/\{pages\}|\{tasks.length\}\/12/);
 assert.doesNotMatch(widget,/setInterval/);
});
