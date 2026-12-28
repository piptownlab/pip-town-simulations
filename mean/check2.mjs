// In how many of 100 neighbour towns do grabbers eat less per day than splitters (last 50 weeks)?
import {run} from './town.mjs';
let n=0,minGap=9;for(let s=1;s<=100;s++){const h=run({seed:s,radius:1,weeks:300}).hist.slice(-50);const a=k=>h.reduce((x,r)=>x+r.day[k],0)/50;const g=a(0)-a(1);if(g>0)n++;minGap=Math.min(minGap,g)}
console.log('towns where takers eat less:',n,'of 100; smallest gap',minGap.toFixed(2));
