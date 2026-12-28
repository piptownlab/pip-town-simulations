// Pip Town lunch-sharing model. Each Pip has a hat (0 = none, 1.. = a colour) and a rule (0 never share, 1 share with anyone, 2 share only with my hat colour).
// A generation: every Pip finds a lunch R times, each time next to a random hungry Pip. Sharing costs the giver 1 and is worth 3 to the hungry Pip.
// Score = 10 + everything gained - everything given. The next 1,000 Pips are copies of this generation's Pips, picked in proportion to score.
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const B=3,C=1,BASE=10,R=4;
const shares=(g,h)=>g.rule===1||(g.rule===2&&g.hat>0&&g.hat===h.hat);
export function run({N=1000,gens=300,start,seed=1,mutHat=0,mutRule=0,colours=1,every=1,stopWhenOne=false}){
 const r=rng(seed);let pop=[];for(const [hat,rule,n] of start)for(let i=0;i<n;i++)pop.push({hat,rule});
 const hist=[];const key=p=>p.hat+'_'+p.rule;
 for(let g=0;g<=gens;g++){
  const sc=new Float64Array(N).fill(BASE);let shared=0,meet=0;
  for(let i=0;i<N;i++)for(let k=0;k<R;k++){let j=Math.floor(r()*(N-1));if(j>=i)j++;meet++;if(shares(pop[i],pop[j])){sc[i]-=C;sc[j]+=B;shared++}}
  const cnt={};for(const p of pop)cnt[key(p)]=(cnt[key(p)]||0)+1;
  if(g%every===0||g===gens)hist.push({g,cnt,shared:shared/meet});
  if(g===gens)break;
  if(stopWhenOne&&Object.keys(cnt).length===1){for(let q=g+every-(g%every);q<=gens;q+=every)hist.push({g:q,cnt,shared:shared/meet});break}
  let tot=0;const cum=new Float64Array(N);for(let i=0;i<N;i++){tot+=sc[i];cum[i]=tot}
  const next=[];for(let i=0;i<N;i++){const x=r()*tot;let lo=0,hi=N-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<x)lo=m+1;else hi=m}
   let {hat,rule}=pop[lo];if(mutHat&&r()<mutHat)hat=Math.floor(r()*(colours+1));if(mutRule&&r()<mutRule)rule=rule===0?2:0;next.push({hat,rule})}
  pop=next}
 return{hist}}
// House model, no hats. 250 houses of 4. Each generation 250 parents are picked in proportion to score and each has 4 kids who share a house.
// Before lunch, each Pip swaps houses with a random Pip with chance `move`. Lunch is found next to a random housemate. Rule 1 = share with housemates, 0 = never.
export function houses({N=1000,gens=300,kind0=0.1,seed=1,move=0,every=1}){
 const r=rng(seed);let k=new Uint8Array(N);{const kinds=Math.round(N/4*kind0);for(let h=0;h<N/4;h++)for(let j=0;j<4;j++)k[h*4+j]=h<kinds?1:0}
 const hist=[];
 for(let g=0;g<=gens;g++){
  const at=new Int32Array(N);for(let i=0;i<N;i++)at[i]=i; // at[slot]=pip
  if(move)for(let i=0;i<N;i++)if(r()<move){const j=Math.floor(r()*N);const t=at[i];at[i]=at[j];at[j]=t}
  const sc=new Float64Array(N).fill(BASE);let shared=0,sameKind=0;
  for(let s=0;s<N;s++){const i=at[s],h=s-(s%4);for(let q=0;q<R;q++){let o=h+Math.floor(r()*3);if(o>=s)o++;const j=at[o];if(k[i]){sc[i]-=C;sc[j]+=B;shared++;if(k[j])sameKind++}}}
  let kind=0;for(let i=0;i<N;i++)kind+=k[i];if(g%every===0)hist.push({g,kind,shared:shared/(N*R),toKind:shared?sameKind/shared:null});
  if(g===gens)break;let tot=0;const cum=new Float64Array(N);for(let i=0;i<N;i++){tot+=sc[i];cum[i]=tot}
  const nk=new Uint8Array(N);for(let h=0;h<N/4;h++){const x=r()*tot;let lo=0,hi=N-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<x)lo=m+1;else hi=m}for(let j=0;j<4;j++)nk[h*4+j]=k[lo]}
  k=nk}
 return{hist}}
