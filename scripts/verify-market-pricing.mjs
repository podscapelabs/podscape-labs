import assert from "node:assert/strict";
import {summarizeMarket,markets} from "../lib/market-insights.ts";
const now=Date.parse("2026-12-09T00:00:00Z");
const row=(vendor,listing,price,extra={})=>({vendor,listing,price,quantity:10,observedAt:"2026-12-08T00:00:00Z",available:true,verified:true,retail:true,...extra});
const rows=[row("a","1",10),row("a","2",20),row("a","3",60),row("b","4",10),row("c","5",999,{available:false}),row("d","6",999,{verified:false}),row("e","7",999,{retail:false}),row("f","8",999,{observedAt:"2026-10-01"}),row("a","1",999,{observedAt:"2026-12-07"}),row("b","4",999,{quantity:20})];
const s=summarizeMarket(rows,10,now);
assert.equal(s.average,20);assert.equal(s.median,20);assert.equal(s.vendors,2);assert.equal(s.listings,4);assert.equal(s.min,10);assert.equal(s.max,60);
assert.equal(summarizeMarket([...rows,row("b","4",10,{available:false,observedAt:"2026-12-09"})],10,now).vendors,1);
assert.equal(summarizeMarket([],10,now).average,null);
assert.equal(Object.keys(markets).length,36);
console.log("Market pricing regression cases passed");

import {marketPopulation} from "../lib/market-population.ts";
const bin=(speciesId,quantity,extra={})=>({speciesId,quantity,status:"active",isArchived:false,...extra});
const bins=[bin("dairy",30),bin("dairy",20),bin("unknown",10),bin("dairy",100,{isArchived:true}),bin("dairy",100,{status:"planning"}),bin("dairy",100,{status:"no-longer-kept"}),bin("dairy",-1)];
assert.deepEqual(marketPopulation(bins),{entries:[["dairy",50],["unknown",10]],total:60});
assert.equal(marketPopulation([...bins,bin("dairy",10)]).entries[0][1],60);
assert.equal(marketPopulation([]).total,0);
