// Pip Town sex-ratio model. Each Pip carries one number p = the chance that a baby it MOTHERS is a son.
// A generation: N babies. Each baby: pick a random mum (uniform among daughters-grown-up), sex by her p,
// a son is only raised with chance 1/cost (a son eats `cost` times the food, so a mum can raise fewer), pick a dad
// (uniform among males, or only among the top `topShare` by a random "antler" score), baby copies p from mum or dad (coin flip) + small mutation.
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gauss=r=>Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(6.283185307*r());
export function run({N=1000,gens=300,p0=0.1,cost=1,topShare=1,mut=0.02,seed=1,sonDie=0,track=false}){
 const r=rng(seed);let pop=[];for(let i=0;i<N;i++){pop.push({p:Math.min(1,Math.max(0,p0+gauss(r)*0.03)),m:r()<p0})}
 if(!pop.some(x=>x.m))pop[0].m=true;if(!pop.some(x=>!x.m))pop[1].m=false;
 const hist=[];let detail=null;
 for(let g=0;g<=gens;g++){
  let males=pop.filter(x=>x.m),fem=pop.filter(x=>!x.m);const bornSons=males.length;
  if(sonDie>0){males=males.filter(()=>r()>=sonDie);if(!males.length)males=[pop.find(x=>x.m)]}
  hist.push({sons:bornSons,adultMales:males.length,daughters:fem.length,meanP:pop.reduce((a,x)=>a+x.p,0)/pop.length});
  if(g===gens)break;
  let dads=males;if(topShare<1){const k=Math.max(1,Math.round(males.length*topShare));dads=males.map(x=>[r(),x]).sort((a,b)=>a[0]-b[0]).slice(0,k).map(x=>x[1])}
  const kidsM=new Map(),kidsF=new Map();const next=[];
  while(next.length<N){const mum=fem[Math.floor(r()*fem.length)];const son=r()<mum.p;if(son&&cost>1&&r()>=1/cost)continue;
   const dad=dads[Math.floor(r()*dads.length)];let p=(r()<0.5?mum.p:dad.p)+gauss(r)*mut;p=Math.min(1,Math.max(0,p));next.push({p,m:son});
   if(track&&g===0){kidsF.set(mum,(kidsF.get(mum)||0)+1);kidsM.set(dad,(kidsM.get(dad)||0)+1)}}
  if(track&&g===0){detail={males:males.length,females:fem.length,kidsPerMale:N/males.length,kidsPerFemale:N/fem.length,maxKidsOneMale:Math.max(...kidsM.values()),maxKidsOneFemale:Math.max(...kidsF.values())}}
  if(!next.some(x=>x.m))next[0].m=true;if(!next.some(x=>!x.m))next[1].m=false;pop=next}
 return{hist,detail,finalP:pop.map(x=>x.p)}}
// grandchildren test: in a town with fixed share of sons s, a mum with K kids who has all sons vs all daughters vs half: expected grandkids (simulated)
export function grandkids({N=1000,s=0.1,K=4,seed=1,trials=2000}){const r=rng(seed);const M=Math.round(N*s),F=N-M;
 // next generation has N babies; each baby picks a mum uniformly among F and a dad uniformly among M
 const res={};for(const [name,sons] of [['allSons',K],['allDaughters',0],['half',K/2]]){let tot=0;for(let t=0;t<trials;t++){let g=0;
   for(let b=0;b<N;b++){if(r()<sons/M)g++;if(r()<(K-sons)/F)g++}tot+=g}res[name]=tot/trials}
 return{sonsShare:s,males:M,females:F,K,...res}}
// two islands with unlimited food: each daughter raises 4 kids; one island has 10% sons, the other 50%
export function islands({gens=6,start=100}){const out=[];for(const s of [0.1,0.5]){let n=start;const a=[n];for(let g=0;g<gens;g++){n=Math.round(n*(1-s)*4);a.push(n)}out.push({sonsShare:s,pop:a})}return out}
