// picture data for the video -> series.json (same seeds and model as results.json)
import fs from 'fs';import {run,onset} from './town.mjs';const S={};
const slim=R=>R.codes;
// 1. ageless town: find the town and year with the oldest Pip among the 20 towns of results.ageless, then film 160 years ending there
{let best={old:0};for(let t=0;t<20;t++){const R=run({seed:100+t,years:2000,u:0,every:500,codeAt:()=>true});for(const c of R.codes)if(c.old>best.old)best={old:c.old,seed:100+t,y:c.y}}
 const R=run({seed:best.seed,years:best.y,u:0,every:500,codeAt:y=>y<=60||y%10===0});
 S.ageless={seed:best.seed,year:best.y,oldest:best.old,frames:R.codes.map(c=>({y:c.y,a:c.a,old:c.old}))}}
// 2. story town with breaks: every year to 300, then every 50 to 15,000
{const R=run({seed:1003,years:15000,every:50,codeAt:y=>y<=300||y%50===0});
 S.story={seed:1003,lastCleanYear:R.lastCleanYear,early:R.codes.filter(c=>c.y<=300).map(c=>({y:c.y,c:c.c,clean:c.clean,old:c.old})),late:R.codes.filter(c=>c.y%50===0).map(c=>({y:c.y,c:c.c,a:c.a,old:c.old,grey:c.grey})),
  rows:R.rows.map(r=>({y:r.y,d:+r.meanDeathAge.toFixed(2),old:r.oldestInWindow,wear:r.y%500===0?r.wear:undefined,broken:r.y%500===0?r.broken:undefined}))}}
// 3. danger dial and the growing-family town: every 250 years
S.dial=[];for(const danger of [0.2,0.1,0.05,0.02]){const R=run({seed:2000,years:15000,danger,every:250,codeAt:y=>y%250===0});S.dial.push({danger,frames:R.codes.map(c=>({y:c.y,c:c.c,old:c.old})),rows:R.rows.map(r=>({y:r.y,old:r.oldestInWindow,on:onset(r.wear,0.1)}))})}
{const R=run({seed:5000,years:15000,fert:a=>a-2,every:250,codeAt:y=>y%250===0});S.grow={frames:R.codes.map(c=>({y:c.y,c:c.c,old:c.old})),rows:R.rows.map(r=>({y:r.y,old:r.oldestInWindow,on:onset(r.wear,0.1)}))}}
// 4. the deal town (seed 3000 from checks.json): every 4 years
{const R=run({seed:3000,years:800,u:0,every:50,keepGoing:true,codeAt:y=>y%4===0||y===50,fast:{year:50,n:10,fert:2,age:10,wear:1}});S.deal={seed:3000,won:R.fastWonYear,frames:R.codes.map(c=>({y:c.y,c:c.c,fast:c.fast,old:c.old})),rows:R.rows.map(r=>({y:r.y,d:+r.meanDeathAge.toFixed(2),old:r.oldestInWindow}))}}
// 5. the cure (seed 1000, as in results.cure): every 50 years from 14,500 to 25,000
{const R=run({seed:1000,years:25000,every:250,cure:{year:15001},codeAt:y=>y>=14500&&(y%50===0||(y>15000&&y<=15100&&y%5===0))});S.cure={seed:1000,frames:R.codes.map(c=>({y:c.y,c:c.c,old:c.old})),rows:R.rows.filter(r=>r.y>=14000).map(r=>({y:r.y,d:+r.meanDeathAge.toFixed(2),old:r.oldestInWindow}))}}
fs.writeFileSync('series.json',JSON.stringify(S));console.log('series',Object.keys(S),S.ageless.seed,S.ageless.year,S.ageless.oldest,S.story.lastCleanYear,S.deal.won);
