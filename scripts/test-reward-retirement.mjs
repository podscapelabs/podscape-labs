import {test} from "node:test";
import assert from "node:assert/strict";
import {forecastRetirement,rewardFits,achievementKey} from "../lib/achievement-engine/reward-retirement.ts";
const event=(event_key,exp_delta,source="achievement")=>({event_key,exp_delta,source});
test("only actual obsolete rewards are removed; unrelated ranking XP survives",()=>{
 const events=[event("achievement:home_personalized",20),event("achievement:milestone:species_population:duck:100",40),event("ranking:weekly:1",100,"ranking"),event("achievement:milestone:species_population:duck:250",60)];
 assert.deepEqual(forecastRetirement(220,events),{projected:140,retiredExp:80,balanced:true});
});
test("legacy first colony award survives if no matching dynamic award; duplicate is removed otherwise",()=>{
 const legacy=event("achievement:keeper_first_enclosure",15),canonical=event("achievement:milestone:active_colony_count:account:1",10);
 assert.equal(forecastRetirement(15,[legacy]).retiredExp,0);
 assert.equal(forecastRetirement(25,[legacy,canonical]).retiredExp,15);
});
test("rebalance credits follow the original achievement and no deduction repeats",()=>{
 const events=[event("achievement:home_personalized",20),event("achievement-rebalance:home_personalized:35",15,"achievement-rebalance"),event("achievement:breeding_first",40)];
 assert.equal(achievementKey(events[1].event_key),"home_personalized");
 assert.equal(forecastRetirement(75,events).retiredExp,35);
 const adjusted=[...events,event("achievement-retirement:v1:achievement:home_personalized",-20,"achievement-retirement"),event("achievement-retirement:v1:achievement-rebalance:home_personalized:35",-15,"achievement-retirement")];
 assert.deepEqual(forecastRetirement(40,adjusted),{projected:40,retiredExp:0,balanced:true});
});
test("incomplete or inconsistent ledger fails closed",()=>assert.deepEqual(forecastRetirement(500,[event("achievement:onboarding_complete",35)]),{projected:500,retiredExp:0,balanced:false}));
test("keeper milestone allowlist excludes unrelated catalogue keys and unused tiers",()=>{
 assert.equal(rewardFits("ledger_fifty_species",new Set()),true);
 assert.equal(rewardFits("milestone:species_longevity:duck:365",new Set()),true);
 assert.equal(rewardFits("milestone:species_longevity:duck:730",new Set()),false);
 assert.equal(rewardFits("milestone:species_value_cad_cents:duck:10000",new Set()),false);
 assert.equal(rewardFits("puzzle_all_thirty_two",new Set()),false);
});
test("restored keeper milestones preserve exact existing rewards without minting new EXP",()=>{
 const keys=["keeper_first_care","care_seven_days","milestone:active_colony_count:account:10","milestone:active_species_diversity:account:5","milestone:active_species_diversity:account:50","milestone:collection_population:account:500","milestone:collection_population:account:1000","milestone:care_days:account:90"];
 const events=keys.map(key=>event("achievement:"+key,25));
 assert.deepEqual(forecastRetirement(200,events),{projected:200,retiredExp:0,balanced:true});
 assert.equal(rewardFits("care_journal",new Set()),false);
});
