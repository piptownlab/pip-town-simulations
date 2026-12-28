// Pip Town berry-picking model. A Pip has a day of 600 minutes. A bush starts with B berries. Each minute at a bush the Pip finds a berry with chance (berries left / 60), at most 1.
// Walking to the next bush takes `walk` minutes. A Pip's rule is either "stay exactly t minutes at every bush" or "leave after g minutes in a row without a berry", or "avg": leave as soon as this bush pays less per minute (berries left / 60) than my average so far today (berries so far / minutes so far, walking included).
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const DAY=600,SCALE=60;
export function day({rule,x,walk=10,B=30,mix=null,r,log=false}){let t=0,got=0,bushes=0;const ev=[];
 while(t<DAY){const b0=mix?(r()<0.5?mix[0]:mix[1]):B;let left=b0,stay=0,dry=0;bushes++;
  for(;;){if(t>=DAY)break;const p=Math.min(1,left/SCALE);t++;stay++;if(r()<p){left--;got++;dry=0;if(log)ev.push([t,1])}else dry++;
   if(rule==='time'){if(stay>=x)break}else if(rule==='dry'){if(dry>=x)break}else if(rule==='empty'){if(left===0)break}else if(rule==='avg'){if(left/SCALE<got/t)break}}
  if(log)ev.push([t,0,b0-left,stay]);t+=walk}
 return{got,bushes,ev}}
export function avgDay(o,n,seed){const r=rng(seed);let s=0,b=0;for(let i=0;i<n;i++){const d=day({...o,r});s+=d.got;b+=d.bushes}return{berries:s/n,bushes:b/n}}
// evolution: 200 Pips each with a number x (their rule's setting). Each generation everyone picks for one day; the next 200 are children of Pips picked in proportion to berries squared, with a small change in x.
export function evolve({rule,x0,walk=10,B=30,mix=null,gens=300,N=200,seed=1}){const r=rng(seed);let xs=Array.from({length:N},()=>x0);const hist=[];
 const g2=()=>Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(6.283185307*r());
 for(let g=0;g<=gens;g++){const got=xs.map(x=>day({rule,x:Math.max(1,Math.round(x)),walk,B,mix,r}).got);hist.push({mean:xs.reduce((a,b)=>a+b,0)/N,berries:got.reduce((a,b)=>a+b,0)/N});if(g===gens)break;
  const w=got.map(v=>v*v);let tot=0;const cum=w.map(v=>tot+=v);const nx=[];for(let i=0;i<N;i++){const u=r()*tot;let lo=0,hi=N-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<u)lo=m+1;else hi=m}nx.push(Math.max(1,xs[lo]+g2()*2.0))}xs=nx}
 return hist}
