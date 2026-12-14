import ts from "typescript";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const dir=await mkdtemp(join(tmpdir(),"podscape-identification-"));
try {
for(const name of ["species-identification","species-identification-import","species-identification-match","species-identification-research"]){
 const source=await readFile(new URL("../lib/"+name+".ts",import.meta.url),"utf8");
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace(/from "\.\/(species-identification[^"]*)"/g,'from "./$1.mjs"');
 await writeFile(join(dir,name+".mjs"),js);
}
const {validateIdentification,mergeIdentification}=await import(pathToFileURL(join(dir,"species-identification.mjs")).href);
const {parseIdentificationImport}=await import(pathToFileURL(join(dir,"species-identification-import.mjs")).href);
const {rankIdentification}=await import(pathToFileURL(join(dir,"species-identification-match.mjs")).href);
const {identificationCoverage}=await import(pathToFileURL(join(dir,"species-identification-research.mjs")).href);
const evidence={scope:"morph-specific",sources:["https://example.org/test-fixture"],notes:"Synthetic test fixture only"};
const supported=value=>({status:"supported",value,evidence});
const input={version:1,claims:{primaryColours:supported(["black"]),patterns:supported(["spotted"]),conglobation:supported("full"),adultLengthMm:supported({min:20,max:10}),furcula:supported("developed")}};
const {data,warnings}=validateIdentification(input,"isopod");
assert.equal(Object.keys(data.claims).length,3);
assert.equal(warnings.length,2);
assert.equal(validateIdentification(input,"springtail").data.claims.conglobation,undefined);
assert.equal(parseIdentificationImport(JSON.stringify({speciesId:"wrong",organismGroup:"isopod",identification:input}),"right","isopod").data,null);
assert.equal(parseIdentificationImport(JSON.stringify({speciesId:"right",organismGroup:"isopod",identification:input}),"right","isopod").error,null);
const unsupported={version:1,claims:{patterns:{status:"unsupported",reason:"Synthetic missing evidence"}}};
assert.deepEqual(mergeIdentification(data,unsupported,true).claims.patterns,data.claims.patterns);
const replacement=validateIdentification({version:1,claims:{patterns:supported(["banded"])}},"isopod").data;
assert.deepEqual(mergeIdentification(data,replacement).claims.patterns,data.claims.patterns);
assert.deepEqual(mergeIdentification(data,replacement,true).claims.patterns,replacement.claims.patterns);
const ranked=rankIdentification([{id:"legacy"},{id:"match",identification:data},{id:"partial",identification:replacement}],"isopod",{primaryColours:["black"],patterns:["spotted"],bodyShape:["domed"]});
assert.equal(ranked[0].record.id,"match");
assert.equal(ranked[0].unknown.length,1);
assert.equal(ranked[0].conflicts.length,0);
assert.equal(identificationCoverage("isopod",data).supported,3);
assert.equal(identificationCoverage("isopod").supported,0);
console.log("Identification regression checks passed.");

} finally {await rm(dir,{recursive:true,force:true})}
