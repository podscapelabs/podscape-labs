import assert from "node:assert/strict";
import {loggedBins,careSessionMatches,careSessionDueLabel} from "../lib/care-session.ts";
import {availableCareTargets,planRoutineCare,inspectionLabel} from "../lib/quick-care-plan.ts";
const logged=["Fed:one","Misted:one",inspectionLabel+":two"];
assert.deepEqual([...loggedBins(logged)],["one","two"]);
assert.deepEqual([...loggedBins(logged.filter(key=>!key.endsWith(":two")))],["one"]);
assert.equal(careSessionMatches("due",false,null),false);
assert.equal(careSessionMatches("due",true,0),true);
assert.equal(careSessionMatches("due",false,-2),true);
assert.equal(careSessionMatches("due",false,1),false);
assert.equal(careSessionMatches("logged",true,null),true);
assert.equal(careSessionMatches("logged",false,-1),false);
assert.equal(careSessionDueLabel(null),"No dated schedule");
assert.equal(careSessionDueLabel(-2),"2d overdue");
assert.deepEqual(availableCareTargets(["one","two","three"],"Fed",logged),["three"]);
assert.ok(planRoutineCare(["one","two"],logged).every(entry=>entry.binId==="one"&&entry.label!=="Fed"&&entry.label!=="Misted"));
console.log("Session filter, verified progress, and cross-round duplicate care protections passed.");

import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
assert.match(read("lib/keeper.ts"),/eq\("user_id",user.id\).eq\("is_archived",false\).eq\("keeper_events.user_id",user.id\)/);
assert.match(read("lib/keeper.ts"),/limit\(1,\{referencedTable:"keeper_events"\}\)/);
assert.match(read("components/ColoniesPortal.tsx"),/onLoggedChange=\{careSession\?setSessionLogged:undefined\}/);
assert.match(read("components/ManagerWorkflowPanel.tsx"),/updateLogged\(logged.filter/);
assert.match(read("components/ManagerColonies.tsx"),/workspaceTitle=choosingPopulation\?"Population":"Colony Care"/);
assert.match(read("components/ManagerColonies.tsx"),/title=\{workspaceTitle\}/);
assert.match(read("app/keeper/new/page.tsx"),/<PortalShell title="Add Bin"/);
assert.match(read("app/keeper/new/NewBinForm.tsx"),/createEnclosureBatch\(\{speciesId:current.id,names,label:label.trim\(\)\}\)/);

assert.match(read("components/ManagerColonies.tsx"),/const careSession=selecting&&dedicated/);
assert.match(read("components/ManagerColonies.tsx"),/onClick=\{stopSelecting\}/);
assert.match(read("components/ManagerColonies.tsx"),/onSessionEnd\?\.\(\)/);
assert.match(read("components/ManagerColonies.tsx"),/setSelectedIds\(\[selectionRequest.binId\]\)/);
assert.match(read("components/ManagerWorkflowPanel.tsx"),/if\(onRequestSelection\)\{onRequestSelection\(bin.id\);return\}/);
assert.match(read("components/PortalShortcutDock.tsx"),/colonies:\{manager:"bins",colonies:"bins",care:"bins",bulkcare:"bins"\}/);
assert.doesNotMatch(read("components/ColoniesPortal.tsx"),/id:"care",label:"Care"/);
assert.match(read("components/ColoniesPortal.tsx"),/defaults=\{\["bins","add","scan","schedule","history","population"\]\}/);

// Add Bin closes to the observed origin, with a safe portal fallback and dirty form guard.
assert.match(read("app/keeper/new/page.tsx"),/actions=\{<CloseAddBin\/>\}/);
assert.match(read("app/keeper/new/CloseAddBin.tsx"),/data-ps-action="icon".*aria-label="Close Add Bin"/);
assert.match(read("app/keeper/new/CloseAddBin.tsx"),/if\(!canLeaveInlineWorkflow\(\)\)return;/);
assert.match(read("app/keeper/new/CloseAddBin.tsx"),/if\(canReturnFromAddBin\(\)\)router.back\(\);/);
assert.match(read("app/keeper/new/CloseAddBin.tsx"),/else router.replace\("\/keeper\/collection"\);/);
assert.match(read("app/keeper/new/NewBinForm.tsx"),/data-saving=\{!embedded&&pending\?"true":undefined\}/);

// Both dismissal and completion reset bin selection, but changing selection keeps it.
const portal=read("components/ColoniesPortal.tsx");
assert.match(portal,/onClose=\{\(\)=>\{if\(careSession\)setSelectionVersion\(v=>v\+1\);setFocused\(null\)\}\}/);
assert.match(portal,/onChangeSelection=\{\(\)=>setFocused\(null\)\}/);
assert.match(portal,/title="My Colonies" icon="grid" actions=\{null\} search=\{null\}/);
assert.match(portal,/router.push\("\/keeper\/collection\?workflow=schedule"\)/);
assert.match(read("app/keeper/scan/page.tsx"),/<ColonyWorkspaceClose title="Scan QR"/);
