// extra experiment: the picky Pip gets fooled. Mixed town (half sibling crossings), risk 1 in 3, 10% picky jumpers among watchers.
import fs from 'fs';import {run} from './river.mjs';
const f=new URL('./results.json',import.meta.url);const R=JSON.parse(fs.readFileSync(f));R.fooled=[];
for(const err of [0,0.1,0.2,0.3,0.4,0.5,0.6,0.8,1]){let win=0,gone=0;for(let s=0;s<100;s++){const x=run({mode:'mix',c:1/3,gens:600,start:[0.9,0,0.1],err,seed:60000+Math.round(err*100)*100+s});if(x.final[0]===0)win++;if(x.final[2]===0)gone++}
 R.fooled.push({fooledChance:err,towns:100,pickyWin:win,pickyGone:gone})}
fs.writeFileSync(f,JSON.stringify(R,null,1));console.log(JSON.stringify(R.fooled));
