// Story towns for the video: per-week grid states and averages -> ../src/series.json
import {run,N} from './town.mjs';
import fs from 'fs';
const r2=x=>x==null?null:Math.round(x*100)/100;
function rec(o,step=1){const W=[];let fin=null;
  const r=run({...o,onWeek:(h,s,pay)=>{ if(h.w%step===0) W.push({w:h.w,s:Array.from(s).join(''),c:h.c,day:h.day.map(r2),town:r2(h.avg),floor:r2(h.fights)}); fin={pay:Array.from(pay,p=>Math.round(p/7*10)/10)}; }});
  return {weeks:W,final:Array.from(r.final).join(''),lastPay:fin.pay};}
const S={};
S.strangers=rec({seed:3,weeks:71});
S.soft=rec({seed:3,weeks:61,fight:2});
S.nasty=rec({seed:3,weeks:141,fight:-5},2);
const nb=run({seed:3,radius:1,weeks:200});
S.street=rec({seed:3,radius:1,weeks:201},2);
S.fightback=rec({seed:1003,radius:1,start:nb.final,styles:[0,1,2],weeks:121});
S.grudge=rec({seed:1003,radius:1,start:nb.final,styles:[0,1,3],forget:0,weeks:151});
S.forgive=rec({seed:1003,radius:1,start:nb.final,styles:[0,1,3],forget:0.2,weeks:400},4);
for(const k in S){const w=S[k].weeks;console.log(k,w.length,'weeks; last',JSON.stringify(w[w.length-1].c),w[w.length-1].day,w[w.length-1].town)}
fs.mkdirSync(new URL('../src/',import.meta.url),{recursive:true});
fs.writeFileSync(new URL('../src/series.json',import.meta.url),JSON.stringify(S));
fs.copyFileSync(new URL('./results.json',import.meta.url),new URL('../src/results.json',import.meta.url));
console.log((fs.statSync(new URL('../src/series.json',import.meta.url)).size/1e6).toFixed(2),'MB');
