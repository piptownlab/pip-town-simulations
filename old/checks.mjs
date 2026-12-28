// extra checks behind single spoken lines -> checks.json
import fs from 'fs';import {run} from './town.mjs';const out={};
// 1. napkin for the deal: expected grown-up years (ages 3+) with a 1 in 10 accident chance each year
let normal=0,deal=0;for(let a=3;a<400;a++)normal+=0.9**a;for(let a=3;a<=10;a++)deal+=0.9**a;
out.napkin={grownUpYearsNormal:+normal.toFixed(2),grownUpYearsDeal:+deal.toFixed(2),dealTimesTwo:+(2*deal).toFixed(2),reachAge10:+(0.9**10).toFixed(3),reachAge11:+(0.9**11).toFixed(3),neutralPartBrokenShare:5/6,neutralBrokenOutOf5:+(5*5/6).toFixed(2)};
// 2. a town where the deal wins: what it does to the town (first winning seed from 3000 up)
for(let s=3000;s<3050;s++){const R=run({seed:s,years:3000,u:0,every:50,keepGoing:true,fast:{year:50,n:10,fert:2,age:10,wear:1}});
 if(R.fastWonYear){const last=R.rows.slice(-10);out.dealTown={seed:s,wonYear:R.fastWonYear,yearsAfterArrival:R.fastWonYear-50,counts:R.rows.map(r=>[r.y,r.fast]),meanDeathAgeBefore:R.rows[0].meanDeathAge,meanDeathAgeAfter:last.reduce((a,r)=>a+r.meanDeathAge,0)/10,oldestAfter:Math.max(...last.map(r=>r.oldestInWindow))};break}}
// 3. the deal offered to the town that already got old (year 15,000 genes kept breaking): does it still win?
{let won=0,gone=0,N=40;for(let t=0;t<N;t++){const R=run({seed:1000+(t%4),years:2000,every:100000,keepGenes:true});const R2=run({seed:7000+t,years:4000,every:100000,startGenes:R.finalGenes,fast:{year:50,n:10,fert:2,age:10,wear:1}});if(R2.fastWonYear)won++;else if(R2.fastGoneYear)gone++}
 out.dealInTownAfter2000Years={towns:N,tookOver:won,diedOut:gone,undecided:N-won-gone}}
fs.writeFileSync('checks.json',JSON.stringify(out,null,1));console.log(JSON.stringify({...out,dealTown:{...out.dealTown,counts:undefined}}));
