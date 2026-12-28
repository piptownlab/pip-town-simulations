import {run,crossing,evenLimits,smallBakers,rng} from './market.mjs';
import fs from 'fs';
const L=evenLimits(),B=smallBakers();const R={},S={};const r2=x=>+x.toFixed(2),r1=x=>+x.toFixed(1);
const pr=h=>h.map(x=>x.price===null?null:r2(x.price));
R.model={buyers:100,limitLow:L[0],limitHigh:L[99],bakers:20,oven:5,costLow:B[0].cost,costHigh:B[19].cost,up:0.02,cut:0.1,soloCost:2};
S.limits=L;S.costs=B.map(b=>b.cost);
// 1. one baker
let x=run({limits:L,bakers:[{cost:2,oven:100,start:9}],solo:true,days:420});
R.solo={startPrice:9,price:r2(x.avgPrice),loaves:r1(x.avgSold),profit:r1(x.avgProfit),noBread:100-Math.round(x.avgSold),couldPayCost:L.filter(v=>v>=2).length,
 weeksToSettle:(()=>{for(let w=0;w<60;w++){const p=x.hist[w*7].price;if(p!==null&&Math.abs(p-6)<=0.21)return w}return null})()};
S.solo={price:x.hist.map(h=>r2(h.high)),sold:x.hist.map(h=>h.sold),profit:x.hist.map(h=>r1(h.profit))};
// profit at each fixed price for the napkin picture
R.soloTable=[];for(let p=2;p<=10;p+=1){const n=L.filter(v=>v>=p).length;R.soloTable.push({price:p,loaves:n,profit:r1(n*(p-2))})}
// 2. two bakers, endless ovens, same cost
x=run({limits:L,bakers:[{cost:2,oven:100,start:6},{cost:2,oven:100,start:6}],days:120});
R.duo={startPrice:6,price:r2(x.avgPrice),loaves:r1(x.avgSold),profit:r1(x.avgProfit),dayAtCost:x.hist.findIndex(h=>h.price!==null&&h.price<=2.001)};
S.duo={price:pr(x.hist),prices:x.hist.map(h=>h.prices),sold:x.hist.map(h=>h.sold)};
// 3. twenty small bakers
R.cross=crossing(L,B);
const many={};for(const sp of [9,1]){x=run({limits:L,bakers:B,startPrice:sp,days:300});many[sp]=x;
 R['many'+sp]={startPrice:sp,price:r2(x.avgPrice),loaves:r1(x.avgSold),open:r1(x.avgOpen),turnedAway:r1(x.avgTurnedAway),profit:r1(x.avgProfit),
  daysToSettle:x.hist.findIndex(h=>h.price!==null&&Math.abs(h.price-5.05)<=0.25),day10:r2(x.hist[10].price),day30:r2(x.hist[30].price),day60:r2(x.hist[60].price)};
 S['many'+sp]={price:pr(x.hist),prices:x.hist.map(h=>h.prices),sold:x.hist.map(h=>h.sold),open:x.hist.map(h=>h.open),solds:x.hist.map(h=>h.solds)}}
// who bakes at the resting price
{const b=many[9].bakers;R.atRest={bakersSelling:b.filter(q=>q.sold>0).length,lastBakerCost:Math.max(...b.filter(q=>q.sold>0).map(q=>q.cost)),firstIdleCost:Math.min(...b.filter(q=>q.sold===0).map(q=>q.cost).concat([99])),cheapestBakerProfitPerLoaf:r2(many[9].avgPrice-b[0].cost)}}
// other starts
R.starts=[];for(const sp of [1,2,3,4,5,6,7,8,9,10]){x=run({limits:L,bakers:B,startPrice:sp,days:300,log:false});R.starts.push({start:sp,price:r2(x.avgPrice),loaves:r1(x.avgSold)})}
// 100 random towns: resting price vs napkin crossing
{let diffs=[],within=0;const rows=[];for(let t=0;t<100;t++){const r=rng(5000+t);const Lr=Array.from({length:100},()=>r2(0.1+r()*9.9));const Br=Array.from({length:20},()=>({cost:r2(1+r()*7.6),oven:5}));const c=crossing(Lr,Br);x=run({limits:Lr,bakers:Br,startPrice:r()<0.5?9:1,days:300,seed:t+1,log:false});const d=x.avgPrice-c.price;diffs.push(Math.abs(d));if(Math.abs(d)<=0.25)within++;rows.push([c.price,r2(x.avgPrice)])}
 R.towns={n:100,avgGap:r2(diffs.reduce((a,b)=>a+b,0)/100),maxGap:r2(Math.max(...diffs)),within25c:within,lowCross:Math.min(...rows.map(q=>q[0])),highCross:Math.max(...rows.map(q=>q[0]))};S.towns=rows}
// rule sensitivity (honest limit)
R.rules=[];for(const [up,cut] of [[0.02,0.1],[0.05,0.1],[0.1,0.1],[0.1,0.02]]){const a=run({limits:L,bakers:B,startPrice:9,days:400,up,step:cut,log:false}),b=run({limits:L,bakers:B,startPrice:1,days:400,up,step:cut,log:false});R.rules.push({up,cut,from9:r2(a.avgPrice),from1:r2(b.avgPrice)})}
// 4. shocks, each from the settled town (starts at 5, shock on day 150)
const shock=(name,ev,extra={})=>{x=run({limits:L,bakers:B,startPrice:5,days:400,events:[{day:150,...ev}],...extra});const before=x.hist.slice(90,150);const av=(k)=>before.reduce((a,h)=>a+h[k],0)/before.length;
 R[name]={priceBefore:r2(av('price')),loavesBefore:r1(av('sold')),price:r2(x.avgPrice),loaves:r1(x.avgSold),open:r1(x.avgOpen),turnedAway:r1(x.avgTurnedAway),profit:r1(x.avgProfit),profitBefore:r1(av('profit'))};
 S[name]={price:pr(x.hist),sold:x.hist.map(h=>h.sold),open:x.hist.map(h=>h.open),away:x.hist.map(h=>h.turnedAway),prices:x.hist.map(h=>h.prices),solds:x.hist.map(h=>h.solds)};return x};
shock('festival',{addBuyers:evenLimits(50)});R.festival.newCross=crossing(L.concat(evenLimits(50)),B);
shock('flour',{costUp:2});R.flour.costUp=2;R.flour.priceUp=r2(R.flour.price-R.flour.priceBefore);R.flour.newCross=crossing(L,B.map(b=>({cost:b.cost+2,oven:5})));
for(const up of [1,3,4]){x=run({limits:L,bakers:B,startPrice:5,days:400,events:[{day:150,costUp:up}],log:false});(R.flourOther=R.flourOther||[]).push({costUp:up,price:r2(x.avgPrice),loaves:r1(x.avgSold)})}
const capRun=shock('cap3',{cap:3});R.cap3.cap=3;R.cap3.bakersWhoCanBake=B.filter(b=>b.cost<=3).length;R.cap3.wantAt3=L.filter(v=>v>=3).length;
{ // who gets the capped bread: luck. compare limits of those fed
 const tail=capRun.hist.slice(-60);R.cap3.avgLimitOfFed=r2(tail.reduce((a,h)=>a+h.value/h.sold,0)/60);const free=many[9].hist.slice(-60);R.cap3.avgLimitOfFedBefore=r2(free.reduce((a,h)=>a+h.value/h.sold,0)/60)}
R.capOther=[];for(const c of [2,3,4,4.5,5,6]){x=run({limits:L,bakers:B,startPrice:5,days:400,events:[{day:150,cap:c}],log:false});R.capOther.push({cap:c,loaves:r1(x.avgSold),turnedAway:r1(x.avgTurnedAway),open:r1(x.avgOpen)})}
// cap on the lone baker
{const n=L.filter(v=>v>=3).length;R.soloCap3={cap:3,loaves:n,profit:r1(n*(3-2)),loavesBefore:R.solo.loaves};
 x=run({limits:L,bakers:[{cost:2,oven:100,start:6}],solo:true,days:300,events:[{day:150,cap:3}]});R.soloCap3.simLoaves=r1(x.avgSold);R.soloCap3.simProfit=r1(x.avgProfit);S.soloCap={sold:x.hist.map(h=>h.sold),ask:x.hist.map(h=>h.low)}}
// 5. the secret deal: all twenty agree on 7
{const hold=run({limits:L,bakers:B,startPrice:7,days:200,up:0,step:0});const free=many[9];
 R.deal={price:7,loaves:r1(hold.avgSold),profitAll:r1(hold.avgProfit),profitFree:r1(free.avgProfit),bakersOpen:r1(hold.avgOpen),ovenSpace:B.filter(b=>b.cost<=7).length*5,
  avgUnsoldPerOpenBaker:r2((B.filter(b=>b.cost<=7).length*5-hold.avgSold)/B.filter(b=>b.cost<=7).length)};
 // one baker (the cheapest) breaks the deal by a dime, everyone else holds
 const Bc=B.map((b,i)=>({...b,start:i===0?6.9:7}));const ch=run({limits:L,bakers:Bc,days:200,up:0,step:0});R.deal.cheaterSold=r2(ch.hist.slice(-60).reduce((a,h)=>a+h.solds[0],0)/60);R.deal.cheaterSoldBefore=r2(hold.hist.slice(-60).reduce((a,h)=>a+h.solds[0],0)/60);
 R.deal.cheaterProfit=r1(R.deal.cheaterSold*(6.9-B[0].cost));R.deal.cheaterProfitBefore=r1(R.deal.cheaterSoldBefore*(7-B[0].cost));
 const un=run({limits:L,bakers:B,startPrice:7,days:300});R.deal.daysToFallBack=un.hist.findIndex(h=>h.price!==null&&h.price<=5.3);S.deal={price:pr(un.hist),prices:un.hist.map(h=>h.prices),sold:un.hist.map(h=>h.sold)}}
fs.writeFileSync('results.json',JSON.stringify(R,null,1));fs.writeFileSync('series.json',JSON.stringify(S));console.log(JSON.stringify(R,null,1));
