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

for(const portal of ["community","owner-studio"]){assert.ok(model.widgetSizePolicy[portal]);assert.ok(read("components/PortalWidgetWorkspace.tsx").includes("useWidgetSizes(portal,scope)"));}
assert.doesNotMatch(read("components/LedgerExplorer.tsx"),/<PortalWidgetWorkspace/);
assert.match(read("app/community/CommunityPortal.tsx"),/portal="community"/);
assert.match(read("components/OwnerDeskDirectory.tsx"),/portal="owner-studio"/);
assert.match(read("components/WidgetGrid.tsx"),/options.length===1/);

const css=read("components/WidgetGrid.module.css");
assert.match(css,/height:var\(--widget-unit\);min-height:0;max-height:var\(--widget-unit\)/);
assert.match(css,/data-widget-size="small"\]\{grid-column:span 1\}/);
assert.match(css,/data-widget-size="medium"\]\{grid-column:span 2\}/);
assert.match(css,/height:calc\(var\(--widget-unit\)\*2 \+ var\(--widget-gap\)\)/);
assert.match(read("components/HomeMarketNews.tsx"),/return <WidgetBulletin/);
assert.doesNotMatch(read("components/HomeMarketNews.tsx"),/className=\{styles\.storyLink\}/);

assert.match(css,/data-widget-size="small"\]\{grid-column:1\/-1\}/);
assert.match(css,/data-widget-size="medium"\]\{grid-column:span 1\}/);
assert.match(css,/height:var\(--widget-strip\);max-height:var\(--widget-strip\)/);
assert.match(css,/height:var\(--widget-square\);max-height:var\(--widget-square\)/);
assert.deepEqual(model.supportedSizes("home","guides"),["small","medium","large"]);
assert.equal(model.normalizeWidgetSizes("home",{guides:"large"}).guides,"large");

assert.match(read("components/WorkspaceEditCanvas.tsx"),/data-widget-editing=/);
assert.match(read("components/WorkspaceEditCanvas.tsx"),/inert=\{editing&&!interactiveChildren/);
assert.match(css,/data-widget-size="medium"\]\[data-widget-editing="true"\]/);
assert.match(read("components/WidgetGrid.tsx"),/className=\{styles.canvasSizes\}/);
assert.match(read("components/PodscapeHome.module.css"),/grid-template-columns:minmax\(0,1fr\) minmax\(76px,92px\)/);

const search=await load("components/widget-library-search.ts");
assert.equal(search.widgetMatchesSearch("care schedule","Care Schedule","Due misting"),true);
assert.equal(search.widgetMatchesSearch("misting","Care Schedule","Due misting"),true);
assert.equal(search.widgetMatchesSearch("FEED nutrition","Feeding & Nutrition"),true);
assert.equal(search.widgetMatchesSearch("cafe","Café"),true);
assert.equal(search.widgetMatchesSearch("missing","Care Schedule"),false);
assert.equal(search.widgetMatchesSearch("  ","Care Schedule"),true);
assert.equal(search.widgetMatchesSearch("care impossible","Care Schedule"),false);
for(const path of ["components/HomeWidgets.tsx","components/ManagerWorkspace.tsx","components/SpeciesDashboardWorkspace.tsx","app/fun-zone/FunZonePortal.tsx","app/shop/ShopWorkspace.tsx","components/PortalWidgetWorkspace.tsx"]){const source=read(path);assert.match(source,/widgetMatchesSearch\(widgetQuery/);assert.match(source,/matchCount=\{widgetMatchCount\}/);assert.match(source,/widgetMatchCount===0\?<WidgetLibraryEmptyState/);}

for(const [portal,id] of [["home","podbound"],["manager","watch"],["community","socials"],["fun-zone","gameCoverage"],["owner-studio","registrations"]]){assert.ok(model.widgetSizePolicy[portal][id]);}
for(const path of ["components/HomeWidgets.tsx","components/ManagerWorkspace.tsx","components/SpeciesDashboardWorkspace.tsx","app/fun-zone/FunZonePortal.tsx","app/shop/ShopWorkspace.tsx","components/PortalWidgetWorkspace.tsx"]){assert.match(read(path),/<VisualWidgetGallery entries=/);}
assert.match(read("components/SpeciesDashboardWorkspace.tsx"),/total=\{libraryIds.length\} query=/);

assert.deepEqual(model.supportedSizes("owner-studio","desk:/admin/species"),["small","medium"]);
assert.equal(model.defaultWidgetSize("owner-studio","desk:/admin/species"),"medium");
assert.equal(model.normalizeWidgetSizes("owner-studio",{"desk:/admin/species":"small"})["desk:/admin/species"],"small");
assert.match(read("components/OwnerDeskDirectory.tsx"),/introducedDefaults=\{defaults\}/);
assert.match(read("components/OwnerDeskDirectory.tsx"),/id:"desk:"\+d.href/);
assert.match(read("components/PortalWidgetWorkspace.tsx"),/raw.version===2\?visible/);

for(const path of ["components/HomeWidgets.tsx","components/ManagerWorkspace.tsx","components/SpeciesDashboardWorkspace.tsx","app/fun-zone/FunZonePortal.tsx","app/shop/ShopWorkspace.tsx","components/PortalWidgetWorkspace.tsx"]){assert.match(read(path),/<dialog data-widget-library-modal/);}
assert.match(read("components/useWorkspaceEditorDialog.ts"),/modal.showModal\(\)/);
assert.match(read("components/VisualWidgetGallery.tsx"),/className=\{styles.detailFooter\}/);

for(const [portal,widget] of [["field-guide","topics"],["field-guide","substrate"],["podbound","artwork"],["podbound","overview"]])assert.ok(model.widgetSizePolicy[portal][widget]);
assert.match(read("app/field-guide/GuideWorkspace.tsx"),/portal="field-guide"/);
assert.match(read("app/podbound/PodBoundWorkspace.tsx"),/portal="podbound"/);
assert.match(read("app/podbound/page.tsx"),/filter\(c=>c.status==="published"\)/);
assert.match(read("app/field-guide/page.tsx"),/guide.status === "published"/);

assert.deepEqual(model.supportedSizes("colony","population"),["small","medium","large"]);
assert.equal(model.defaultWidgetSize("colony","care"),"medium");
assert.match(read("app/keeper/[id]/ColonyWorkspace.tsx"),/portal="colony"/);
assert.match(read("app/keeper/[id]/ColonyWorkspace.tsx"),/legacyStorageKey=\{"podscape-colony-dashboard-v1:"\+legacyScope\}/);

const colonyPortal=read("app/keeper/[id]/ColonyWorkspace.tsx");
assert.match(colonyPortal,/<PortalWidgetWorkspace portal="colony" title="Colony" scope=\{scope\}/);
assert.match(colonyPortal,/<PortalShortcutDock portal="colony" scope=\{scope\}/);
assert.match(colonyPortal,/\{id:"photos",title:"Photo Gallery"/);
assert.doesNotMatch(colonyPortal,/\{id:"switcher",title:"Switch Colony"/);
assert.match(colonyPortal,/<ManagerWorkflowPanel/);
assert.match(colonyPortal,/disabled:colony.archived/);

for(const portal of ["manager","species","field-guide","colony"]){assert.deepEqual(model.supportedSizes(portal,"substrate"),["small","medium","large"]);}
assert.deepEqual(model.supportedSizes("home","todayPlan"),["small","medium","large"]);
assert.ok(!("hero" in model.widgetSizePolicy.home));
assert.ok(model.widgetSizePolicy.home.shopRecent&&model.widgetSizePolicy.home.newVendors);
assert.ok(model.widgetSizePolicy.shop.history);
assert.match(read("components/RotatingUpdateWidget.tsx"),/5000/);
assert.match(read("components/SpotlightCarousel.tsx"),/6000/);
assert.match(read("components/useAutoRotation.ts"),/prefers-reduced-motion/);
assert.match(read("app/explore/page.tsx"),/permanentRedirect\("\/community"\)/);
assert.doesNotMatch(read("app/shop/page.tsx"),/id:"search",label:"Search"/);
assert.match(read("app/shop/page.tsx"),/id:"cart",label:"Cart"/);
assert.match(read("app/shop/page.tsx"),/id:"history",label:"History"/);

// Shared UI contract: actions use semantic variants, not portal-specific colours.
const actionCss=read("app/globals.css");
for(const variant of ["primary","secondary","danger","icon","text","widget-link","filter"]){assert.ok(actionCss.includes('data-ps-action="'+variant+'"'),"Missing shared action variant "+variant);}
for(const path of ["components/ManagerWorkflowPanel.tsx","components/ManagerInlineCare.tsx","components/PodscapeInfoDialog.tsx","components/PodscapeConfirmDialog.tsx","components/WorkspaceEditCanvas.tsx","components/WidgetGrid.tsx","components/VisualWidgetGallery.tsx","components/ShopPreviewCart.tsx","components/PortalShortcutDock.tsx"]){assert.match(read(path),/data-ps-action=/);}
assert.match(read("components/PortalShell.module.css"),/height:var\(--ps-shortcut-height\)/);
assert.match(read("components/PortalShell.tsx"),/\{search\?<div/);
assert.ok(colonyPortal.indexOf('const detailsUrl=')<colonyPortal.indexOf('const richWidgets='));

for(const path of ["components/SpotlightCarousel.tsx","components/RotatingUpdateWidget.tsx"]){assert.match(read(path),/useAutoRotation/)}
assert.match(read("components/ManagerWorkflowPanel.tsx"),/useUnsavedBinChanges\(dirty\)/);
assert.match(read("components/PortalWidgetWorkspace.tsx"),/PortalState/);
