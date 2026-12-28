// Extra checks behind three spoken lines. Writes sim/checks.json (also copied into src/).
import {run,N} from './town.mjs';
import fs from 'fs';
const out={};
{let n=0,minGap=9;for(let s=1;s<=100;s++){const h=run({seed:s,radius:1,weeks:300}).hist.slice(-50);const a=k=>h.reduce((x,r)=>x+r.day[k],0)/50;const g=a(0)-a(1);if(g>0)n++;minGap=Math.min(minGap,g)}
 out.poorerIn=n;out.poorerOf=100;out.poorerMinGap=+minGap.toFixed(2);}
for(const [key,forget] of [['grudgeShut',0],['forgiveShut',0.2]]){let shut=0,wk=0;
 for(let s=1;s<=20;s++){const a=run({seed:s,radius:1,weeks:200});const b=run({seed:1000+s,radius:1,start:a.final,styles:[0,1,3],forget,weeks:120});
  for(const r of b.hist.slice(20,120)){ if(r.c[3]){wk++;shut+=r.shut*N/r.c[3];} } }
 out[key]=+(shut/wk).toFixed(2);}
fs.writeFileSync(new URL('./checks.json',import.meta.url),JSON.stringify(out,null,1));console.log(out);
