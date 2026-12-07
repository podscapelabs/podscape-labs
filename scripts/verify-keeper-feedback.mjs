import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import ts from "typescript";
function load(path){
 const text=readFileSync(new URL("../"+path,import.meta.url),"utf8");
 const exports={};
 runInNewContext(ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports,module:{exports}},{filename:path});
 return exports;
}
const {compareBinIdentity,compareColonyNames}=load("lib/bin-identity.ts");
const bins=[
 {name:"Bin 10",record:{commonName:"Dairy Cow",scientificName:"Porcellio laevis"}},
 {name:"Bin 2",record:{commonName:"Zebra",scientificName:"Armadillidium maculatum"}},
 {name:"Primary colony",record:{commonName:"Amber",scientificName:"Cubaris sp."}},
 {name:"Bin 1",record:{commonName:"dairy cow",scientificName:"Porcellio laevis"}},
];
function order(sort){return [...bins].sort((a,b)=>compareBinIdentity(a,a.record,b,b.record,sort)).map(b=>b.name);}
assert.deepEqual(order("name"),["Primary colony","Bin 1","Bin 10","Bin 2"]);
assert.deepEqual(order("bin-name"),["Primary colony","Bin 1","Bin 2","Bin 10"]);
assert.deepEqual(order("scientific"),["Bin 2","Primary colony","Bin 1","Bin 10"]);
assert.ok(compareColonyNames("Rack 2","rack 10")<0);
assert.equal(compareColonyNames(" Daisy ","daisy"),0);
const {dimensionDisplay,substrateLitres,substrateResult}=load("lib/substrate-calculator.ts");
const metric=["40","30","8"].map(text=>({text,unit:"metric"}));
const imperial=["10","10","10"].map(text=>({text,unit:"imperial"}));
assert.equal(substrateLitres(metric),9.6);
assert.ok(Math.abs(substrateLitres(imperial)-16.387064)<1e-9);
assert.equal(substrateResult(9.6,"metric"),"9.6 L");
assert.equal(substrateResult(9.6,"imperial"),"10.14 US qt");
assert.equal(dimensionDisplay({text:"2.54",unit:"metric"},"imperial"),"1");
assert.equal(dimensionDisplay({text:"1",unit:"imperial"},"metric"),"2.54");
assert.equal(dimensionDisplay({text:"",unit:"imperial"},"metric"),"");
for(const invalid of ["","0","-1","1001","NaN","Infinity"]){
 assert.equal(substrateLitres([{text:invalid,unit:"metric"},...metric.slice(1)]),null);
}
assert.equal(substrateLitres([{text:"400",unit:"imperial"},...metric.slice(1)]),null);
for(let i=0;i<100;i++){dimensionDisplay(metric[0],"imperial");dimensionDisplay(metric[0],"metric");}
assert.equal(substrateLitres(metric),9.6,"Switching display units must never round the underlying dimensions.");
const collection=readFileSync(new URL("../components/ManagerColonies.tsx",import.meta.url),"utf8");
assert.match(collection,/compareBinIdentity\(a,speciesMap.get\(a.speciesId\),b,speciesMap.get\(b.speciesId\),sort\)/);
assert.match(collection,/isSortOption\(savedPreferences.sort\)/);
assert.match(collection,/value="bin-name"/);
const widget=readFileSync(new URL("../components/InteractiveWidgets.tsx",import.meta.url),"utf8");
assert.match(widget,/localStorage.setItem\(SUBSTRATE_UNIT_KEY,next\)/);
assert.match(widget,/dimensionDisplay\(dimensions\[index\],unit\)/);
console.log("Keeper feedback checks passed: displayed morph and scientific sort, custom bin natural order, exact unit conversion, invalid dimensions and saved preferences.");
