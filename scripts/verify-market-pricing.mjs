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

import {recentExchangeRates,convertCurrency} from "../lib/currency.ts";
import {convertValuationEvidence,estimateMarketValue} from "../lib/market-insights.ts";
const holiday=Date.parse("2027-01-01T12:00:00Z");
const fx=(quote,rate,date)=>({base:"CAD",quote,rate,date});
// Synthetic rates model the holiday issue; these are not market quotes.
const historical=recentExchangeRates([
 fx("GBP",0.55,"2026-12-31"),fx("GBP",0.50,"2026-12-30"),fx("EUR",0.62,"2026-12-29"),
 fx("PHP",44,"2027-01-01"),fx("USD",0.71,"2026-12-20"),fx("EUR",0.99,"2027-01-02"),
 fx("GBP",0,"2027-01-01"),fx("EUR",0.99,"2026-12-32")
],holiday);
assert.equal(historical.rates.GBP,0.55);
assert.equal(historical.rates.EUR,0.62);
assert.equal(historical.rates.USD,undefined);
assert.equal(historical.rateDates.EUR,"2026-12-29");
assert.equal(historical.date,"2026-12-29");
assert.equal(recentExchangeRates([fx("GBP",0.55,"2026-12-20")],holiday),null);
const international=[row("Canadian","ca",200,{quantity:24,country:"CA",currency:"CAD"}),row("British","uk",10,{country:"GB",currency:"GBP"}),row("European","eu",10,{country:"DE",currency:"EUR"})];
const converter=(price,from,to)=>convertCurrency(price,from,to,historical);
const complete=convertValuationEvidence(international,"CA","CAD",converter,holiday);
assert.deepEqual(complete.missingCurrencies,[]);
assert.equal(estimateMarketValue(complete.rows,120,"CA",holiday).vendors,3);
assert.ok(estimateMarketValue(complete.rows,120,"CA",holiday).total<1000);
const incomplete=convertValuationEvidence(international,"CA","CAD",()=>null,holiday);
assert.deepEqual(incomplete.missingCurrencies,["EUR","GBP"]);
assert.equal(incomplete.rows.length,0);
const local=[...international,row("CA 2","ca2",10,{country:"CA",currency:"CAD"}),row("CA 3","ca3",15,{country:"CA",currency:"CAD"})];
assert.equal(convertValuationEvidence(local,"CA","CAD",()=>null,holiday).rows.length,3);
const unavailable=[...international.slice(0,1),row("British","uk",10,{country:"GB",currency:"GBP",available:false})];
assert.equal(convertValuationEvidence(unavailable,"CA","CAD",()=>null,holiday).rows.length,1);
const latestUnavailable=[...international.slice(0,2),row("British","uk",10,{country:"GB",currency:"GBP",available:false,observedAt:"2026-12-31"})];
assert.equal(convertValuationEvidence(latestUnavailable,"CA","CAD",()=>null,holiday).rows.length,1);
console.log("Holiday FX and complete evidence regression cases passed");
