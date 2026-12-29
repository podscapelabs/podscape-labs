import assert from "node:assert/strict";
import {COLONY_WORKSPACE_HREFS,addBinHref,resolveColonyDirectoryTask,careSelectionHref,resolveCareSelection} from "../lib/colony-workspace-navigation.ts";
for(const entry of ["care","bulk","population"]){
 const url=new URL(COLONY_WORKSPACE_HREFS[entry],"https://example.invalid");
 assert.equal(url.pathname,"/keeper/collection");
 assert.equal(url.searchParams.get("view"),"active");
 assert.equal(resolveColonyDirectoryTask(url.searchParams.get("workflow")),entry==="population"?"population":"care");
}
assert.equal(resolveColonyDirectoryTask("care"),"care");
assert.equal(resolveColonyDirectoryTask("bulk"),"care");
assert.equal(resolveColonyDirectoryTask("population"),"population");
for(const entry of ["add","schedule","history","notes","unknown",undefined])assert.equal(resolveColonyDirectoryTask(entry),undefined);
assert.equal(addBinHref(),COLONY_WORKSPACE_HREFS.add);
assert.equal(new URL(addBinHref("a/b & c"),"https://example.invalid").searchParams.get("species"),"a/b & c");
console.log("Unified colony shortcuts: active directory task routes, legacy care/population modes, canonical add form.");

const target=new URL(careSelectionHref("bin/a & b"),"https://example.invalid");
assert.equal(target.searchParams.get("selectedBin"),"bin/a & b");
assert.equal(target.searchParams.get("workflow"),"care");
assert.equal(careSelectionHref(),COLONY_WORKSPACE_HREFS.care);
const owned=[{id:"active",isArchived:false},{id:"archived",isArchived:true}];
assert.equal(resolveCareSelection("active",owned),"active");
for(const id of ["archived","someone-else",undefined,["active"]])assert.equal(resolveCareSelection(id,owned),undefined);
