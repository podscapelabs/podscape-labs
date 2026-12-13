import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const hub=read("app/keeper/[id]/ColonyWorkspace.tsx");
const scanner=read("components/KeeperScanner.tsx");
const overview=read("components/ManagerCareWidgets.tsx");
const handler=read("app/keeper/scan/page.tsx");
const colonyPage=read("app/keeper/[id]/page.tsx");

assert.match(hub,/initialBinId=\{colony.id\} fixedBin/,"Inline care must stay scoped to the current bin");
assert.match(hub,/mode=\{inlineWorkflow\}/,"Inline care must preserve the selected workflow");
for(const route of ["details","history","qr","care-reminders"])assert.ok(hub.includes(route),"Missing categorized colony tool: "+route);
assert.match(hub,/logKeeperEvent\(/,"Private notes still use the owner-scoped care server action");
assert.match(hub,/undoKeeperEvent\(/,"Private notes must retain Undo");
assert.match(hub,/Recent care/,"Recent care widget should be available");
assert.match(hub,/PortalWidgetWorkspace/,"Colony must use shared customization controls");
assert.match(scanner,/speciesBins=selected\?bins\.filter/,"Species-scoped switching must remain");
assert.match(scanner,/\(multiCare\?bins:speciesBins\)\.map/,"All-bin selection should only appear in Multi-care");
assert.match(scanner,/showBinPicker/,"Other bins must be hidden until requested");
assert.match(scanner,/showHistory/,"Care history must be compact by default");
assert.match(scanner,/logKeeperEventBatch\(/,"Batch care action must remain available");
assert.match(scanner,/undoKeeperEventBatch\(/,"Batch Undo must remain available");
assert.match(scanner,/Other species/,"Keep a deliberate way to move between species");
assert.match(handler,/initialBinId=\{requested\}/,"Scan page must respect target bin");
assert.match(handler,/careMode=\{careMode\}/,"QR/Quick Care must preserve care mode");
assert.match(colonyPage,/getEnclosure\(id\)/,"Colony route must retain member ownership lookup");
assert.match(overview,/due\.length\?/,"Manager should prioritize due care");
assert.match(overview,/Scheduling is optional/,"Care schedule must be optional");
const css=read("app/keeper/[id]/ColonyWorkspace.module.css");
assert.match(css,/\.featuredTool/,"Primary Quick Care tile must stand out");
console.log("Manager workspace regression tests passed: categorized colony tools, member-scoped care links, contextual switching, batch care, Undo and compact summaries.");

const widgets=read("components/ColonyDashboardLayout.tsx");
for(const id of ["shortcuts","care","population","environment","observations","activity"])
 assert.match(widgets,new RegExp('\\\"'+id+'\\\"'),"Missing colony dashboard widget "+id);
assert.match(widgets,/podscape-colony-dashboard-v1:/,"Saved preferences must be colony-specific");
assert.match(widgets,/scope\+"\:"\+colonyId/,"Preferences must be scoped to the signed-in member and colony");
assert.match(widgets,/localStorage\.setItem\(storageKey/,"Only layout preferences are saved locally");
assert.match(widgets,/WorkspaceEditBlock/,"Reuse the PodScape dashboard drag/edit system");
assert.match(widgets,/onLongPress/,"Support hold to customize on mobile");
assert.match(widgets,/Reset this colony dashboard/,"Reset must explicitly preserve records");
assert.match(hub,/useState\(initialPanel==="observation"&&!colony.archived\)/,"Deep-linked observations open independently of widget visibility");
assert.match(hub,/notesOpen&&!colony.archived/,"Observation panel remains available outside the widget grid");
assert.match(colonyPage,/scope=\{user\?\.id/,"Layout storage must use authenticated member identity");
assert.match(hub,/No live humidity or temperature readings/,"Environment cards must not imply sensor data");

/* Large-scale refinement safeguards: layout isolation, archived records,
   keyboard editing and mobile care selection. */
assert.match(widgets,/hydratedKey===storageKey/,"Colony layout must not leak while switching routes");
assert.match(widgets,/data-colony-widget-library/,"Widget library dialog should have a focus scope");
assert.match(widgets,/event.key==="Escape"/,"Widget library should close on Escape");
assert.match(widgets,/event.key!=="Tab"/,"Widget library should trap keyboard focus");
assert.match(widgets,/Care first/,"Provide a care-focused preset");
assert.match(widgets,/Colony growth/,"Provide a breeder-focused preset");
assert.match(widgets,/Minimal/,"Provide a simple preset");
assert.match(hub,/colony.archived/,"Archived colonies must have a read-only experience");
assert.match(hub,/id:"care"[^\n]*disabled:colony.archived/,"Archived colonies must disable care");
assert.match(hub,/id:"qr"[^\n]*disabled:colony.archived/,"Archived colonies must disable QR");
assert.match(read("components/PortalShortcutDock.tsx"),/!editing&&!item.disabled/,"Disabled shortcuts must not execute");
assert.match(colonyPage,/ColonyWorkspace key=\{enclosure.id\}/,"Transient state must reset between colonies");
assert.match(scanner,/visibleChoices=filteredBins;/,"All matching bins must remain accessible");
assert.match(scanner,/filteredBins=orderedBins.filter/,"Care picker must filter the collection");
assert.match(scanner,/aria-label="Find a bin to log care"/,"Care picker must provide accessible search");
assert.match(scanner,/visibleChoices.map\(bin=>/,"Render matching bins");
const scannerStyles=read("components/KeeperScanner.module.css");
assert.match(scannerStyles,/\.quickChooseList\{max-height:none;overflow:visible/,"Don't nest vertical scrollers");
const drag=read("components/WorkspaceEditCanvas.tsx");
assert.match(drag,/lastClientX/,"Widget drag needs horizontal input");
assert.match(drag,/next\.left/,"Widget reorder animation must account for columns");
assert.match(css,/\.presetPicker/,"Colony presets require distinct controls");
console.log("Manager refinement checks passed: archived safety, focus, per-colony isolation, compact picker and two-axis drag.");

// QR Label Studio: single and bulk labels must preserve the same member-scoped bin URL.
const singleQr=read("components/KeeperQrCreator.tsx");
const bulkQr=read("components/KeeperBulkQrCreator.tsx");
const bulkQrCss=read("components/KeeperBulkQrCreator.module.css");
const qrPage=read("app/keeper/qr/page.tsx");
const manager=read("components/ManagerWorkspace.tsx");
assert.ok(singleQr.includes('origin+"/keeper/"+encodeURIComponent(selected.id)'),"Single QR links must use permanent keeper bin IDs");
assert.match(bulkQr,/encodeURIComponent\(bin\.id\)/,"Bulk QR links must use permanent keeper bin IDs");
assert.match(bulkQr,/errorCorrectionLevel:"H"/,"Bulk QR should retain a reliable error-correction level");
assert.match(bulkQr,/Select all visible/,"Bulk creator must allow selecting filtered bins");
assert.match(bulkQr,/window\.print\(\)/,"Bulk creator must use native printing");
assert.match(bulkQrCss,/@media print/,"Bulk sheet needs print styling");
assert.match(bulkQrCss,/break-inside:avoid/,"Individual labels must not split between pages");
assert.match(qrPage,/query\.mode === "bulk"/,"Manager QR route must deep-link to bulk mode");
assert.match(manager,/Bulk QR labels/,"Bulk printing must be discoverable in Manager shortcuts");
assert.match(read("components/KeeperQrCreator.module.css"),/\.root:has\(> \.printOnly\)/,"Single QR print rules must not hide the bulk sheet");
console.log("Bulk QR regression checks passed: stable links, filtered selection, print sheet, and Manager entry point.");
