import fs from 'fs';import {run,houses,B,C,BASE,R as RR} from './town.mjs';
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;const T=100,G=300;
const R={meta:{date:'2026-12-23',N:1000,towns:T,gens:G,lunchWorth:B,lunchCost:C,base:BASE,lunchesPerPip:RR}},S={};
const n=(h,k)=>h.cnt[k]||0;
function duel(start,watch,o={}){const out=[];for(let s=0;s<T;s++)out.push(run({start,gens:G,seed:(o.seed||1)+s,stopWhenOne:true}).hist);
 const fin=out.map(h=>n(h[G],watch));const gone=out.map(h=>h.findIndex(x=>n(x,watch)===0)).filter(x=>x>=0),won=out.map(h=>h.findIndex(x=>n(x,watch)===1000)).filter(x=>x>=0);
 return{towns:T,won:fin.filter(x=>x===1000).length,gone:fin.filter(x=>x===0).length,avgGenGone:avg(gone),avgGenWon:avg(won),sharedStart:avg(out.map(h=>h[0].shared)),sharedEnd:avg(out.map(h=>h[G].shared)),curve:Array.from({length:G+1},(_,g)=>avg(out.map(h=>n(h[g],watch))))}}
const keep=(k,x)=>{S[k]=x.curve.map(v=>Math.round(v));delete x.curve;return x};
// A. kind to everyone (no hat) in a selfish town
R.kind10=keep('kind10',duel([[0,0,900],[0,1,100]],'0_1',{seed:1000}));R.kind50=keep('kind50',duel([[0,0,500],[0,1,500]],'0_1',{seed:1500}));R.kind90=keep('kind90',duel([[0,0,100],[0,1,900]],'0_1',{seed:1700}));
// B. green hats: share only with green hats
R.hats10=keep('hats10',duel([[0,0,900],[1,2,100]],'1_2',{seed:2000}));R.hats1=keep('hats1',duel([[0,0,990],[1,2,10]],'1_2',{seed:2500}));R.hatsOne=keep('hatsOne',duel([[0,0,999],[1,2,1]],'1_2',{seed:2700}));
R.hatsVsKind=keep('hatsVsKind',duel([[0,1,900],[1,2,100]],'1_2',{seed:2900}));
// C. fakers: wear the green hat, never share
R.fakers10=keep('fakers10',duel([[1,2,990],[1,0,10]],'1_0',{seed:3000}));R.fakerOne=keep('fakerOne',duel([[1,2,999],[1,0,1]],'1_0',{seed:3500}));
// story towns (single)
const one=(start,seed,keys)=>{const h=run({start,gens:G,seed}).hist;return Object.fromEntries(keys.map(k=>[k,h.map(x=>n(x,k))]).concat([['shared',h.map(x=>+x.shared.toFixed(3))]]))};
S.sKind=one([[0,0,900],[0,1,100]],1003,['0_1']);S.sHats=one([[0,0,900],[1,2,100]],2004,['1_2']);S.sFake=one([[1,2,990],[1,0,10]],3002,['1_0','1_2']);
R.story={kindGoneAt:S.sKind['0_1'].findIndex(x=>x===0),hatsAllAt:S.sHats['1_2'].findIndex(x=>x===1000),fakersAllAt:S.sFake['1_0'].findIndex(x=>x===1000),
 hatsAt:Object.fromEntries([0,10,20,30,40,50,75,100].map(g=>[g,S.sHats['1_2'][g]])),fakeAt:Object.fromEntries([0,10,20,30,40,50,75,100].map(g=>[g,S.sFake['1_0'][g]])),sharedHatsEnd:S.sHats.shared[G],sharedFakeStart:S.sFake.shared[0]};
// score table: what one lunch day is worth, measured in the story towns at the start
// D. many colours, free mutation of hat and rule
function chroma(seed,gens=4000,colours=5){const h=run({start:[[0,0,1000]],gens,seed,mutHat:0.002,mutRule:0.002,colours,every:5}).hist;
 const series=h.map(x=>{const hon=Array(colours+1).fill(0),fake=Array(colours+1).fill(0);for(const k in x.cnt){const [a,b]=k.split('_').map(Number);(b===2?hon:fake)[a]+=x.cnt[k]}return{g:x.g,shared:x.shared,hon,fake}});
 let dom=-1,turn=0;const doms=[];for(const s of series){let best=-1,bi=-1;s.hon.forEach((v,i)=>{if(i>0&&v>best){best=v;bi=i}});const d=best>500?bi:0;doms.push(d);if(d>0&&d!==dom){turn++;dom=d}}
 return{series,turn,sharedAvg:avg(series.map(s=>s.shared)),timeSharingOver50:series.filter(s=>s.shared>0.5).length/series.length,timeSharingUnder10:series.filter(s=>s.shared<0.1).length/series.length}}
const ch=[];for(let s=0;s<20;s++)ch.push(chroma(7000+s));
const eras=x=>{const e=[];let n=0;for(const s of x.series){if(s.shared>0.5)n++;else if(n){e.push(n*5);n=0}}if(n)e.push(n*5);return e};const allEras=ch.flatMap(eras);
R.colours={towns:20,gens:4000,colours:5,mutation:0.002,avgTakeovers:avg(ch.map(x=>x.turn)),minTakeovers:Math.min(...ch.map(x=>x.turn)),maxTakeovers:Math.max(...ch.map(x=>x.turn)),townsWithNone:ch.filter(x=>x.turn===0).length,sharedAvg:avg(ch.map(x=>x.sharedAvg)),timeSharingOver50:avg(ch.map(x=>x.timeSharingOver50)),timeSharingUnder10:avg(ch.map(x=>x.timeSharingUnder10)),sharingEras:allEras.length,avgEraGens:avg(allEras),longestEraGens:Math.max(0,...allEras)};
let bi=0;ch.forEach((x,i)=>{if(x.turn>ch[bi].turn)bi=i});const c0=ch[bi];S.colours={shared:c0.series.map(s=>+s.shared.toFixed(3)),hon:c0.series.map(s=>s.hon),fake:c0.series.map(s=>s.fake)};R.coloursStory={seed:7000+bi,takeovers:c0.turn,sharedAvg:c0.sharedAvg,eras:eras(c0)};
// E. houses, no hats: share with housemates
function hmany(o,T2=100){const out=[];for(let s=0;s<T2;s++)out.push(houses({...o,seed:(o.seed||1)+s}).hist);return{towns:T2,avgKindEnd:avg(out.map(h=>h[h.length-1].kind)),kindGone:out.filter(h=>h[h.length-1].kind===0).length,kindAll:out.filter(h=>h[h.length-1].kind===1000).length,toKindStart:avg(out.map(h=>h[0].toKind)),curve:Array.from({length:out[0].length},(_,g)=>avg(out.map(h=>h[g].kind)))}}
R.houses={};for(const mv of [0,0.1,0.2,0.3,0.4,0.5,0.6,0.8,1]){const x=hmany({gens:G,kind0:0.1,move:mv,seed:9000+Math.round(mv*100)});S['house'+mv]=x.curve.map(v=>Math.round(v));delete x.curve;R.houses['move'+mv]={move:mv,...x}}
R.houseFaker=(()=>{const x=hmany({gens:G,kind0:0.99,move:0,seed:9900});delete x.curve;return x})();
const hs=houses({gens:G,kind0:0.1,seed:9001});S.houseStory=hs.hist.map(h=>h.kind);R.houseStory={kindAt:Object.fromEntries([0,5,10,15,20,30,50,100].map(g=>[g,hs.hist[g].kind])),allAt:hs.hist.findIndex(h=>h.kind===1000)};
fs.writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(R,null,1));fs.writeFileSync(new URL('./series.json',import.meta.url),JSON.stringify(S));
console.log(JSON.stringify(R));
