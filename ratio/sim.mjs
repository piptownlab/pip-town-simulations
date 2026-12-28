import fs from 'fs';import {run,grandkids,islands} from './town.mjs';
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;const T=100,G=300;
const R={meta:{date:'2026-12-23',N:1000,gens:G,towns:T,note:'p = chance a baby is a son, carried by every Pip, used by mums; mutation sd 0.02'}},S={};
function many(o,T2=T){const out=[];for(let s=0;s<T2;s++)out.push(run({...o,seed:(o.seed||1)+s}));
 const last=out.map(x=>avg(x.hist.slice(-50).map(h=>h.sons/1000)));const lastAd=out.map(x=>avg(x.hist.slice(-50).map(h=>h.adultMales/(h.adultMales+h.daughters))));
 const reach=out.map(x=>{const i=x.hist.findIndex(h=>Math.abs(h.sons/1000-0.5)<0.05);return i});
 return{towns:T2,sonsShareLast50:avg(last),min:Math.min(...last),max:Math.max(...last),adultMaleShare:avg(lastAd),gensToNearHalf:avg(reach.filter(x=>x>=0)),reached:reach.filter(x=>x>=0).length,
  meanCurve:Array.from({length:G+1},(_,g)=>avg(out.map(x=>x.hist[g].sons/1000)))}}
const keep=(k,x)=>{S[k]=x.meanCurve.map(v=>+v.toFixed(4));delete x.meanCurve;return x};
R.from10=keep('from10',many({p0:0.1,seed:1000}));R.from90=keep('from90',many({p0:0.9,seed:2000}));R.from50=keep('from50',many({p0:0.5,seed:2500}));
R.from02=keep('from02',many({p0:0.02,seed:2700}));
R.cost2=keep('cost2',many({p0:0.5,cost:2,seed:3000}));R.cost3=keep('cost3',many({p0:0.5,cost:3,seed:3500}));
R.top10=keep('top10',many({p0:0.1,topShare:0.1,seed:4000}));R.top1=keep('top1',many({p0:0.1,topShare:0.01,seed:4500}));
R.sonDie=keep('sonDie',many({p0:0.5,sonDie:0.5,seed:5000}));
// story town
const st=run({p0:0.1,seed:1007,gens:G,track:true});S.story=st.hist.map(h=>h.sons);S.storyP0=null;
R.story={seed:1007,detail:st.detail,sonsAt:Object.fromEntries([0,5,10,20,30,40,50,75,100,150,200,300].map(g=>[g,st.hist[g].sons])),firstNear500:st.hist.findIndex(h=>Math.abs(h.sons-500)<=25)};
const st9=run({p0:0.9,seed:2003,gens:G});S.story90=st9.hist.map(h=>h.sons);R.story90={sonsAt:Object.fromEntries([0,10,20,50,100,300].map(g=>[g,st9.hist[g].sons]))};
const stc=run({p0:0.5,cost:2,seed:3001,gens:G});S.storyCost2=stc.hist.map(h=>h.sons);
const stt=run({p0:0.1,topShare:0.1,seed:4002,gens:G,track:true});S.storyTop10=stt.hist.map(h=>h.sons);R.storyTop10={detail:stt.detail};
// gene histograms in the story town at gen 0, 30, 300 (20 bins)
const hist=(a)=>{const b=Array(20).fill(0);a.forEach(p=>b[Math.min(19,Math.floor(p*20))]++);return b};
S.geneHist={};for(const g of [0,20,50,300]){S.geneHist[g]=hist(run({p0:0.1,seed:1007,gens:g}).finalP)}
R.grand={};for(const s of [0.1,0.25,0.5,0.75,0.9]){R.grand['s'+s]=grandkids({s,seed:77})}
R.islands=islands({gens:6,start:100});
fs.writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(R,null,1));fs.writeFileSync(new URL('./series.json',import.meta.url),JSON.stringify(S));
console.log(JSON.stringify(R));
