// Why does "never forgive" fail? Count how many of a walker's 8 neighbours are shut out, and how many of those are sharing by now.
import {run,N,contacts} from './town.mjs';
// re-run with access to memory is not exposed, so estimate from behaviour: track tables per day for walkers vs sharers
for(const forget of [0,0.2]){let wt=0,wn=0,st=0,sn=0,shut=0,wk=0;
 for(let s=1;s<=20;s++){const a=run({seed:s,radius:1,weeks:200});const b=run({seed:1000+s,radius:1,start:a.final,styles:[0,1,3],forget,weeks:120});
  for(const r of b.hist.slice(20,120)){ if(r.c[3]){wk++;shut+=r.shut*N*7/r.c[3]/7;} }
 }
 console.log('forget',forget,'doors a walker keeps shut per day (weeks 20-120):',(shut/wk).toFixed(2));}
