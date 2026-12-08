// Level 50 is reached at 240100 EXP; completing it costs another 9900.
export const MOLT_EXP=250000;
export function keeperPrestige(lifetimeExp:number){
 const exp=Number.isFinite(lifetimeExp)?Math.max(0,Math.floor(lifetimeExp)):0;
 const molt=Math.floor(exp/MOLT_EXP);
 const cycleExp=exp%MOLT_EXP;
 const level=Math.min(50,Math.floor(Math.sqrt(cycleExp/100))+1);
 const levelStart=100*(level-1)**2;
 const levelEnd=100*level**2;
 return {molt,level,cycleExp,levelStart,levelEnd,toNextMolt:MOLT_EXP-cycleExp};
}
