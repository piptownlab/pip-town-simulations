import {run,onset} from './town.mjs';
const t=Date.now();
for(const danger of [0.02,0.05,0.1,0.2]){const R=run({seed:1,years:20000,danger,every:2500});
 console.log('danger',danger);
 for(const r of R.rows)console.log(r.y,'meanDeath',r.meanDeathAge.toFixed(1),'acc',r.accShare.toFixed(2),'old',r.oldestInWindow,'on10',onset(r.wear,0.1),'on50',onset(r.wear,0.5),'w@',[5,10,15,20,25,30,40,50].map(a=>r.wear[a].toFixed(2)).join(' '));
 console.log('lastClean',R.lastCleanYear,'oldestEver',R.oldestEver)}
console.log((Date.now()-t)/1000,'s');
