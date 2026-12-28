import fs from 'fs';import {run} from './town.mjs';
const BASE={trips:3,pMarket:0.03,pHome:0.1,days:5};const avg=a=>a.length?a.reduce((p,q)=>p+q,0)/a.length:0;
const many=(o,T=200)=>{const x=[];for(let s=0;s<T;s++)x.push(run({...BASE,...o,seed:(o.seed||1000)+s}));const big=x.filter(v=>v.total>=50);
 return{towns:T,fizzled:x.filter(v=>v.total<50).length,nobodyElse:x.filter(v=>v.total===1).length,avgAll:avg(x.map(v=>v.total)),outbreakAvg:avg(big.map(v=>v.total)),outbreakMin:big.length?Math.min(...big.map(v=>v.total)):0,outbreakMax:big.length?Math.max(...big.map(v=>v.total)):0,
  peakSick:avg(big.map(v=>v.peak)),peakDay:avg(big.map(v=>v.peakDay)),lastDay:avg(big.map(v=>v.lastDay)),earlyPassedOn:avg(big.map(v=>v.earlyAvg)),fizzleAvgSize:avg(x.filter(v=>v.total<50).map(v=>v.total)),fizzleMax:Math.max(0,...x.filter(v=>v.total<50).map(v=>v.total))}};
const R={meta:{date:'2026-12-23',base:BASE,N:1000,homes:250,note:'outbreak = 50 or more Pips caught it; fizzled = fewer than 50'}};
R.base=many({seed:1000},500);
// A. how catchy: chance to pass it on at the market
R.catchy=[0.005,0.01,0.015,0.02,0.025,0.03,0.04,0.05,0.07,0.1].map(p=>({pMarket:p,...many({pMarket:p,seed:2000})}));
// no homes effect (pHome 0) and homes only
R.homesOnly=many({pMarket:0,seed:2500});R.marketOnly=many({pHome:0,seed:2600});
// B. sick Pips stay home (skip the market) once they feel it
R.stayHome=[];for(const after of [0,1,2,3])for(const share of [1,0.5])R.stayHome.push({afterDays:after,share,...many({stayHomeAfter:after,stayHomeShare:share,seed:3000})});
// C. everyone makes fewer market trips
R.fewerTrips=[1,0.75,0.5,0.33,0.25,0].map(s=>({scale:s,...many({tripsScale:s,seed:4000})}));
// ... and starting late (half the trips, from day X)
R.late=[0,10,20,30,40].map(d=>({fromDay:d,...many({tripsScale:0.33,scaleFromDay:d,seed:5000})}));
// D. Pips who are already immune
R.immune=[0,0.1,0.2,0.3,0.4,0.5,0.6,0.7].map(f=>{const x=many({immune:f,seed:6000});const open=Math.round(1000*(1-f));return{share:f,notImmune:open,...x,shareOfNotImmuneWhoCaughtIt:x.avgAll/open}});
// E. a town with a few very busy Pips: 5% make 22 trips a day, everyone else 2 (same total trips as 3 each)
const BUSY={busyShare:0.05,busyTrips:22,trips:2};
R.busy={plain:many({seed:7000}),withBusy:many({...BUSY,seed:7000}),closeBusy:many({...BUSY,closeBusy:true,seed:7000}),immuneBusy:many({...BUSY,immune:0.05,immuneWho:'busy',seed:7000}),immuneRandom5:many({...BUSY,immune:0.05,seed:7000}),
 avgTripsPlain:3,avgTripsBusy:0.05*22+0.95*2};
// how many Pips did the average busy Pip infect vs an ordinary one
{let b=0,nb=0,o=0,no=0;for(let s=0;s<100;s++){const x=run({...BASE,...BUSY,seed:7000+s,log:true});if(x.total<50)continue;for(let i=0;i<1000;i++){if(x.day[i]<0)continue;if(x.busy[i]){b+=x.kids[i];nb++}else{o+=x.kids[i];no++}}}
 R.busy.passedOnByBusy=b/nb;R.busy.passedOnByOrdinary=o/no;R.busy.shareOfInfectionsFromBusy=b/(b+o)}
// F. story town: find a seed with a typical outbreak; and a fizzle
let story=null,fizz=null;for(let s=0;s<200&&(!story||!fizz);s++){const x=run({...BASE,seed:9000+s,log:true});if(!story&&Math.abs(x.total-R.base.outbreakAvg)<8&&x.dotGave>=2&&x.dotGave<=3)story={seed:9000+s,...x};if(!fizz&&x.total>=3&&x.total<=6)fizz={seed:9000+s,...x}}
const dotChain=(x)=>{const g1=[];for(let i=0;i<1000;i++)if(x.by[i]===0)g1.push(i);const g2=[];for(let i=0;i<1000;i++)if(g1.includes(x.by[i]))g2.push(i);return{gave:g1.length,second:g2.length}};
R.story={seed:story.seed,total:story.total,peak:story.peak,peakDay:story.peakDay,lastDay:story.lastDay,dot:dotChain(story),neverSick:1000-story.total,sickOnDay:Object.fromEntries([5,10,15,20,25,30,35,40,50,60].map(d=>[d,story.curve[Math.min(d,story.curve.length-1)][1]])),hadItByDay:Object.fromEntries([5,10,15,20,25,30,35,40,50,60].map(d=>[d,1000-story.curve[Math.min(d,story.curve.length-1)][0]]))};
R.fizzStory={seed:fizz.seed,total:fizz.total,lastDay:fizz.lastDay};
// same story seed with each fix, for pictures
const withFix=(o)=>{const x=run({...BASE,...o,seed:story.seed,log:true});return{total:x.total,peak:x.peak,curve:x.curve.map(c=>c[1]),had:x.curve.map(c=>1000-c[0]),day:x.day,imm:x.imm}};
const S={story:{curve:story.curve,day:story.day,by:story.by},fizz:{curve:fizz.curve,day:fizz.day,by:fizz.by},
 stayHome1:withFix({stayHomeAfter:1}),fewer:withFix({tripsScale:0.33}),late20:withFix({tripsScale:0.33,scaleFromDay:20}),late30:withFix({tripsScale:0.33,scaleFromDay:30}),immune40:withFix({immune:0.4}),
 busy:(()=>{const x=run({...BASE,...BUSY,seed:7003,log:true});return{total:x.total,curve:x.curve.map(c=>c[1]),day:x.day,by:x.by,busy:x.busy,kids:x.kids}})()};
R.storyFixes={stayHome1:{total:S.stayHome1.total,peak:S.stayHome1.peak},fewer:{total:S.fewer.total,peak:S.fewer.peak},late20:{total:S.late20.total,peak:S.late20.peak},late30:{total:S.late30.total},immune40:{total:S.immune40.total},busy:{total:S.busy.total}};
fs.writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(R,null,1));fs.writeFileSync(new URL('./series.json',import.meta.url),JSON.stringify(S));
const sh=x=>`fizz ${x.fizzled}/${x.towns} out ${Math.round(x.outbreakAvg)} all ${Math.round(x.avgAll)} peak ${Math.round(x.peakSick)}@${Math.round(x.peakDay)} R ${x.earlyPassedOn.toFixed(2)}`;
console.log('base',sh(R.base),R.base.nobodyElse,R.base.lastDay,R.base.outbreakMin,R.base.outbreakMax,R.base.fizzleAvgSize,R.base.fizzleMax);for(const c of R.catchy)console.log('catchy',c.pMarket,sh(c));console.log('homesOnly',sh(R.homesOnly),'marketOnly',sh(R.marketOnly));
for(const c of R.stayHome)console.log('stay',c.afterDays,c.share,sh(c));for(const c of R.fewerTrips)console.log('trips',c.scale,sh(c));for(const c of R.late)console.log('late',c.fromDay,sh(c));for(const c of R.immune)console.log('immune',c.share,sh(c),c.shareOfNotImmuneWhoCaughtIt.toFixed(3));
for(const k of ['plain','withBusy','closeBusy','immuneBusy','immuneRandom5'])console.log(k,sh(R.busy[k]));console.log(R.busy.passedOnByBusy,R.busy.passedOnByOrdinary,R.busy.shareOfInfectionsFromBusy);console.log(JSON.stringify(R.story),JSON.stringify(R.fizzStory),JSON.stringify(R.storyFixes));
