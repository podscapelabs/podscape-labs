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
 const a=masteryAlbum({...base,art:[{id:"a",name:"Ducky",image:"/ducky.jpg",imagePositionX:50,imagePositionY:50,imageZoom:1}],observations:[{family_key:"species_population",subject_id:"a",observed:100},{family_key:"species_longevity",subject_id:"a",observed:365},{family_key:"species_breeding",subject_id:"a",observed:1},{family_key:"species_population",subject_id:"b",observed:10}]});
 assert.equal(a.seals[0].earned,8);assert.equal(a.seals[0].image,"/ducky.jpg");assert.equal(a.seals[1].earned,2);
});
test("legacy milestones are recognized and do not write or mutate inputs",()=>{
 const input={...base,legacy:[{achievement_key:"keeper_first_enclosure",unlocked_at:"2026-01-01"},{achievement_key:"ledger_fifty_species",unlocked_at:"2026-02-01"}]};
 const before=JSON.stringify(input);const a=masteryAlbum(input);assert.equal(a.keeper.filter(s=>s.complete).length,2);assert.equal(JSON.stringify(input),before);
});
test("planning-only colonies and valuation milestones cannot create mastery",()=>{
 const a=masteryAlbum({...base,colonies:[{species_id:"a",quantity:0,status:"planning",acquired_on:null,is_archived:false}],unlocks:[{achievement_key:"milestone:species_value_cad_cents:b:10000",unlocked_at:"2026-01-01"}]});assert.equal(a.seals.length,0);
});
