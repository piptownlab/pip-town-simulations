import fs from 'fs';import {run} from './world.mjs';
const R=run({seed:4003,days:1500,start:200,food:()=>200,P:6,mutSpeed:.05});
const S=JSON.parse(fs.readFileSync(new URL('./series.json',import.meta.url)));
S.speedStory={seed:4003,speed:R.daily.filter((r,i)=>i%5===0).map(r=>+r.speed.toFixed(4)),n:R.daily.filter((r,i)=>i%5===0).map(r=>r.n)};
fs.writeFileSync(new URL('./series.json',import.meta.url),JSON.stringify(S));
const Rz=JSON.parse(fs.readFileSync(new URL('./results.json',import.meta.url)));const a=x=>x.reduce((p,q)=>p+q,0)/x.length;
Rz.speedStory={seed:4003,finalSpeed:a(S.speedStory.speed.slice(-60)),finalPips:a(S.speedStory.n.slice(-60)),day100:S.speedStory.speed[20],day300:S.speedStory.speed[60]};
fs.writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(Rz,null,1));console.log(Rz.speedStory);
