import assert from "node:assert/strict";
import {keeperPrestige,MOLT_EXP} from "../lib/achievement-engine/prestige.ts";
for(const [exp,molt,level] of [[0,0,1],[99,0,1],[100,0,2],[240099,0,49],[240100,0,50],[249999,0,50],[250000,1,1],[250015,1,1],[500000,2,1]]){
 const p=keeperPrestige(exp);
 assert.equal(p.molt,molt);assert.equal(p.level,level);
 assert.equal(p.cycleExp,exp%MOLT_EXP);
 assert.equal(p.toNextMolt,MOLT_EXP-p.cycleExp);
 assert.ok(p.cycleExp>=p.levelStart&&p.cycleExp<p.levelEnd);
}
assert.equal(keeperPrestige(-1).level,1);
assert.equal(keeperPrestige(NaN).level,1);
console.log("Molt boundary and lifetime progression checks passed");
