import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const manager=read("components/ManagerWorkspace.tsx");
assert.equal((manager.match(/managerWorkflow\(tool\.id\)/g)||[]).length,2,"Both shortcut and directory use the same workflow");
assert.match(manager,/id="manager-search-results" tabIndex=\{-1\}/);
const index=read("components/LedgerExplorer.tsx");
assert.match(index,/selectCatalogueView\("wishlist",true\)/);
assert.match(index,/collectionOnly,wishlistOnly,scrollY/);
assert.match(index,/aria-label="Species collection view"/);
const shell=read("components/PortalShell.module.css");
assert.match(shell,/repeat\(6,minmax\(0,1fr\)\)/);
assert.doesNotMatch(shell,/repeat\(3,minmax\(0,1fr\)\)|minmax\(max-content,1fr\)/);
for(const path of ["components/HomeCareSummary.tsx","components/ManagerCareWidgets.tsx","components/KeeperCareSchedule.tsx"]){const source=read(path);assert.match(source,/careDaysUntil\(/);assert.match(source,/CARE_SCHEDULE_CHANGED/);}
assert.match(read("components/OwnerDeskDirectory.tsx"),/"\/admin\/photo-contributions":"community"/);
assert.match(read("app/fun-zone/FunZonePortal.tsx"),/category==="PodBound"\?/);
console.log("Portal interaction source checks passed.");
