import {validateIdentification, type IdentificationGroup} from "./species-identification";
export function parseIdentificationImport(source:string,expectedId:string,group:IdentificationGroup){
 if(source.length>100000)return {error:"Import exceeds 100,000 characters.",warnings:[],data:null};
 let raw:unknown;
 try{raw=JSON.parse(source.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,""))}catch{return {error:"Paste valid identification JSON.",warnings:[],data:null}}
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return {error:"Expected one JSON object.",warnings:[],data:null};
 const input=raw as Record<string,unknown>;
 if(input.speciesId!==expectedId||input.organismGroup!==group)return {error:"Species ID or organism group does not match this record.",warnings:[],data:null};
 const result=validateIdentification(input.identification,group);
 return {error:Object.keys(result.data.claims).length?null:"No valid identification claims found.",warnings:result.warnings,data:result.data};
}
