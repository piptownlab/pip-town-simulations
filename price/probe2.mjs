import {run,crossing,evenLimits,smallBakers} from './market.mjs';
const L=evenLimits(),B=smallBakers();
for(const [up,spare] of [[0.05,1],[0.05,0],[0.02,1],[0.1,1],[0.02,0]]){const a=run({limits:L,bakers:B,startPrice:9,days:400,up,spare}),b=run({limits:L,bakers:B,startPrice:1,days:400,up,spare});console.log(up,spare,a.avgPrice.toFixed(2),a.avgSold.toFixed(1),b.avgPrice.toFixed(2),b.avgSold.toFixed(1),a.hist.filter((h,i)=>i%20===0).map(h=>h.price?.toFixed(1)).join(' '))}
