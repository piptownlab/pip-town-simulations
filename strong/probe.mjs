import {run,burn} from './world.mjs';
const last=(a,k=200)=>{const x=a.slice(-k);const m=f=>x.reduce((s,r)=>s+f(r),0)/x.length;return{n:m(r=>r.n).toFixed(0),size:m(r=>r.size).toFixed(3),speed:m(r=>r.speed).toFixed(3),left:m(r=>r.left).toFixed(0)}};
const show=(l,o)=>{const R=run(o);console.log(l,JSON.stringify(last(R.daily)));return R};
for(const P of [6,10]){console.log('P',P);
for(const f of [40,60,100,200,400,600,1500])show(' size food'+f,{days:4000,mutSize:.05,food:()=>f,P});
for(const f of [60,200,600])show(' both food'+f,{days:4000,mutSize:.05,mutSpeed:.05,food:()=>f,P});
// famine: rich for 3000 days then poor
const R=run({days:5000,mutSize:.05,food:d=>d<3000?600:80,P});const D=R.daily;console.log(' famine n,size at 3000,3010,3030,3100,3300,4000,5000',[2999,3009,3029,3099,3299,3999,4999].map(i=>D[i].n+'/'+D[i].size.toFixed(2)).join(' '));
// Bruno
for(const f of [200,600]){let alive=0,share=0,T=100;for(let t=0;t<T;t++){const R=run({seed:100+t,days:400,start:f,food:()=>f,P,inject:{day:100,pips:[{s:1.5,v:1,tag:1}]}});const e=R.daily[R.daily.length-1];if(e.tag>0)alive++;share+=e.tag/e.n}console.log(' bruno food',f,'line alive after 300 days',alive,'avg share',(share/T).toFixed(3))}
}
