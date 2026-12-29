import {test} from "node:test";
import assert from "node:assert/strict";
// Node 22.18+ supports the TypeScript file's erasable types.
import {masteryAlbum} from "../lib/achievement-engine/mastery-album.ts";
const base={art:[],colonies:[],observations:[],unlocks:[],legacy:[],indexViews:0};
test("empty account does not show every Index species",()=>assert.equal(masteryAlbum({...base,art:[{id:"a",name:"A",image:null,imagePositionX:50,imagePositionY:50,imageZoom:1}]}).seals.length,0));
test("historical high tiers credit lower tiers even with no currently active colony",()=>{
 const a=masteryAlbum({...base,unlocks:[{achievement_key:"milestone:species_population:old:100",unlocked_at:"2026-01-01"}]});
 assert.equal(a.seals[0].earned,5);assert.equal(a.seals[0].steps[0].complete,true);assert.equal(a.seals[0].steps[5].earnedAt,"2026-01-01");
});
test("canonical artwork, exact species scope, golden seal only at full mastery",()=>{
 const a=masteryAlbum({...base,art:[{id:"a",name:"Ducky",image:"/ducky.jpg",imagePositionX:50,imagePositionY:50,imageZoom:1}],asOf:new Date("2026-12-28T12:00:00Z"),colonies:[{species_id:"a",quantity:100,status:"active",acquired_on:null,created_at:"2025-12-28T12:00:00Z",is_archived:false}],observations:[{family_key:"species_population",subject_id:"a",observed:100},{family_key:"species_longevity",subject_id:"a",observed:365},{family_key:"species_breeding",subject_id:"a",observed:1},{family_key:"species_population",subject_id:"b",observed:10}],verifiedObservations:[{family_key:"species_population",subject_id:"a",observed:100},...([10,25,50,100].map(t=>({family_key:"species_population_hold:"+t,subject_id:"a",observed:7}))),{family_key:"species_breeding",subject_id:"a",observed:1},{family_key:"species_population",subject_id:"b",observed:10},{family_key:"species_population_hold:10",subject_id:"b",observed:7}]});
 assert.equal(a.seals[0].earned,8);assert.equal(a.seals[0].image,"/ducky.jpg");assert.equal(a.seals[1].earned,2);
});
test("legacy milestones are recognized and do not write or mutate inputs",()=>{
 const input={...base,legacy:[{achievement_key:"keeper_first_enclosure",unlocked_at:"2026-01-01"},{achievement_key:"ledger_fifty_species",unlocked_at:"2026-02-01"}]};
 const before=JSON.stringify(input);const a=masteryAlbum(input);assert.equal(a.keeper.filter(s=>s.complete).length,2);assert.equal(JSON.stringify(input),before);
});
test("planning-only colonies and valuation milestones cannot create mastery",()=>{
 const a=masteryAlbum({...base,colonies:[{species_id:"a",quantity:0,status:"planning",acquired_on:null,is_archived:false}],unlocks:[{achievement_key:"milestone:species_value_cad_cents:b:10000",unlocked_at:"2026-01-01"}]});assert.equal(a.seals.length,0);
});
test("expanded keeper milestones use distinct collection and care thresholds",()=>{
 const a=masteryAlbum({...base,observations:[{family_key:"care_days",subject_id:"account",observed:7},{family_key:"collection_population",subject_id:"account",observed:500},{family_key:"active_species_diversity",subject_id:"account",observed:5}],verifiedObservations:[{family_key:"care_days",subject_id:"account",observed:7},{family_key:"collection_population",subject_id:"account",observed:500},...([100,500].map(t=>({family_key:"collection_population_hold:"+t,subject_id:"account",observed:7})))],unlocks:[{achievement_key:"milestone:active_colony_count:account:10",unlocked_at:"2026-01-01"},{achievement_key:"milestone:care_days:account:90",unlocked_at:"2026-02-01"}]});
 assert.equal(a.keeper.length,16);
 const byId=id=>a.keeper.find(s=>s.id===id);
 for(const id of ["first_care:1","care_days:7","care_days:90","collection_population:500","active_species_diversity:5","active_colony_count:10"]) assert.equal(byId(id).complete,true,id);
 for(const id of ["collection_population:1000","active_species_diversity:50"])assert.equal(byId(id).complete,false,id);
 assert.equal(byId("care_days:90").earnedAt,"2026-02-01");
});
test("legacy week of care unlock preserves both qualifying care accomplishments",()=>{
 const a=masteryAlbum({...base,legacy:[{achievement_key:"care_seven_days",unlocked_at:"2026-03-01"}]});
 assert.deepEqual(a.keeper.filter(s=>s.complete).map(s=>s.id),["first_care:1","care_days:7"]);
});

test("keeping uses original added date, ignores acquisition date and excludes non-active colonies",()=>{
 const colony=(date,extra={})=>({species_id:"a",quantity:10,status:"active",is_archived:false,acquired_on:null,created_at:date,...extra});
 const a=masteryAlbum({...base,asOf:new Date("2026-12-28T12:00:00Z"),colonies:[colony("2026-11-01T23:00:00Z"),colony("2026-12-28T01:00:00Z",{acquired_on:"2020-01-01"}),colony("2025-01-01T00:00:00Z",{is_archived:true}),colony("2024-01-01T00:00:00Z",{status:"planning"}),colony("2023-01-01T00:00:00Z",{status:"no-longer-kept"}),colony("2022-01-01T00:00:00Z",{quantity:0}),colony("2027-01-01T00:00:00Z")],observations:[{family_key:"species_longevity",subject_id:"a",observed:500}]});
 assert.equal(a.seals[0].keepingDays,57);assert.equal(a.seals[0].steps.find(s=>s.id==="species_longevity:90").value,57);assert.equal(a.seals[0].steps.find(s=>s.id==="species_longevity:90").complete,false);
});
test("brand-new colony displays zero days, historical longevity remains earned",()=>{
 const a=masteryAlbum({...base,asOf:new Date("2026-12-28T12:00:00Z"),colonies:[{species_id:"a",quantity:10,status:"active",is_archived:false,acquired_on:null,created_at:"2026-12-28T01:00:00Z"}],unlocks:[{achievement_key:"milestone:species_longevity:a:365",unlocked_at:"2026-11-01"}]});
 assert.equal(a.seals[0].keepingDays,0);assert.equal(a.seals[0].steps.find(s=>s.id==="species_longevity:365").complete,true);
});

test("instantly inflated population and backdated care/breeding cannot complete new milestones",()=>{
 const a=masteryAlbum({...base,observations:[{family_key:"species_population",subject_id:"a",observed:99999},{family_key:"species_breeding",subject_id:"a",observed:99},{family_key:"care_days",subject_id:"account",observed:90},{family_key:"collection_population",subject_id:"account",observed:99999}]});
 assert.equal(a.seals[0].steps.find(s=>s.id==="species_population:100").complete,false);assert.equal(a.seals[0].steps.find(s=>s.id==="species_breeding:1").complete,false);assert.equal(a.keeper.find(s=>s.id==="care_days:90").complete,false);assert.equal(a.keeper.find(s=>s.id==="collection_population:1000").complete,false);
});
test("six days or a different species' hold never completes a threshold, seven days does",()=>{
 const input={...base,observations:[{family_key:"species_population",subject_id:"a",observed:100}]};
 const verify=days=>[{family_key:"species_population",subject_id:"a",observed:100},{family_key:"species_population_hold:100",subject_id:"a",observed:days},{family_key:"species_population_hold:25",subject_id:"b",observed:7}];
 const six=masteryAlbum({...input,verifiedObservations:verify(6)});const seven=masteryAlbum({...input,verifiedObservations:verify(7)});
 assert.equal(six.seals[0].steps.find(s=>s.id==="species_population:100").complete,false);assert.equal(seven.seals[0].steps.find(s=>s.id==="species_population:100").complete,true);assert.equal(seven.seals[0].steps.find(s=>s.id==="species_population:25").complete,false);
});
