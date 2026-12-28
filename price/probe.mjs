import {run,crossing,evenLimits,smallBakers} from './market.mjs';
const L=evenLimits();
let x=run({limits:L,bakers:[{cost:2,oven:100,start:9}],solo:true,days:600});console.log('solo',x.avgPrice,x.avgSold,x.avgProfit,x.hist.filter((h,i)=>i%49===0).map(h=>h.price).join(' '));
x=run({limits:L,bakers:[{cost:2,oven:100,start:6},{cost:2,oven:100,start:6}],days:200});console.log('duo',x.avgPrice,x.avgSold,x.avgProfit,x.hist.filter((h,i)=>i%10===0).map(h=>h.price?.toFixed(1)).join(' '));
const B=smallBakers();console.log('cross',crossing(L,B));
for(const sp of [9,1]){x=run({limits:L,bakers:B,startPrice:sp,days:300});console.log('many',sp,x.avgPrice.toFixed(2),x.avgSold,x.avgTurnedAway,x.avgOpen,x.hist.filter((h,i)=>i%15===0).map(h=>h.price?.toFixed(1)).join(' '))}
x=run({limits:L,bakers:B,startPrice:5,days:400,events:[{day:200,cap:3}]});console.log('cap',x.avgPrice,x.avgSold,x.avgTurnedAway,x.avgOpen);
x=run({limits:L,bakers:B,startPrice:5,days:400,events:[{day:200,costUp:2}]});console.log('cost+2',x.avgPrice,x.avgSold);
x=run({limits:L,bakers:B,startPrice:5,days:400,events:[{day:200,addBuyers:evenLimits(50)}]});console.log('festival',x.avgPrice,x.avgSold);
