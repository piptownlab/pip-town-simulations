import {run} from './town.mjs';
const many=(o,T=200)=>{const x=[];for(let s=0;s<T;s++)x.push(run({...o,seed:(o.seed||1)+s}));const big=x.filter(v=>v.total>=50);const avg=a=>a.length?a.reduce((p,q)=>p+q,0)/a.length:0;
 return{fizz:x.filter(v=>v.total<50).length/T,solo:x.filter(v=>v.total===1).length/T,bigAvg:Math.round(avg(big.map(v=>v.total))),peak:Math.round(avg(big.map(v=>v.peak))),peakDay:Math.round(avg(big.map(v=>v.peakDay))),last:Math.round(avg(big.map(v=>v.lastDay))),early:+avg(big.map(v=>v.earlyAvg)).toFixed(2)}};
for(const [t,pm,ph] of [[3,0.05,0.15],[3,0.04,0.1],[3,0.03,0.1],[4,0.03,0.1],[3,0.06,0.2],[2,0.05,0.1]])console.log(t,pm,ph,JSON.stringify(many({trips:t,pMarket:pm,pHome:ph})));
