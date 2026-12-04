import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
async function load(path){const output=ts.transpileModule(read(path),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;return import("data:text/javascript;base64,"+Buffer.from(output).toString("base64"))}
const model=await load("components/widget-grid-model.ts"),layout=await load("components/workspace-layout.ts");
assert.deepEqual(model.supportedSizes("manager","care"),["small","medium","large"]);
assert.deepEqual(model.supportedSizes("manager","enclosures"),["small","medium","large"]);
assert.deepEqual(model.normalizeWidgetSizes("manager",{care:"small",enclosures:"small",stats:"medium",invalid:"large"}),{care:"small",enclosures:"small",stats:"medium"});
assert.deepEqual(model.normalizeWidgetSizes("shop",null),{});
assert.deepEqual(layout.dropBlock(["a","b","c"],"a","b"),["b","a","c"]);
assert.deepEqual(layout.dropBlock(["a","b","c"],"c","a"),["c","a","b"]);
assert.deepEqual(layout.dropBlock(["a","b","c"],"a","c"),["b","c","a"]);
for(const [portal,path] of [["home","components/HomeWidgets.tsx"],["manager","components/ManagerWorkspace.tsx"],["fun-zone","app/fun-zone/FunZonePortal.tsx"],["shop","app/shop/ShopWorkspace.tsx"],["species","components/SpeciesDashboardWorkspace.tsx"]]){
 const source=read(path);assert.ok(source.includes('useWidgetSizes("'+portal+'"'));assert.match(source,/<WidgetGrid>/);assert.match(source,/sizes\.reset\(\)/);assert.match(source,/onResize=\{size=>sizes\.resize\(id,size\)\}/);
}
console.log("Widget grid model and integration checks passed.");

for(const portal of ["index","owner-studio"]){assert.ok(model.widgetSizePolicy[portal]);assert.ok(read("components/PortalWidgetWorkspace.tsx").includes("useWidgetSizes(portal,scope)"));}
assert.match(read("components/LedgerExplorer.tsx"),/portal="index"/);
assert.match(read("components/OwnerDeskDirectory.tsx"),/portal="owner-studio"/);
assert.match(read("components/WidgetGrid.tsx"),/options.length===1/);
