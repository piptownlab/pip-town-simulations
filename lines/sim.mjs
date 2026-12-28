// Pip Town pilot: checkout line simulation. Deterministic (seeded). Run: node sim.mjs > results.json
function rng(seed){let s=seed>>>0;return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const expo=(r,m)=>-Math.log(1-r())*m;
// A shopper: items 1..60 (skewed), scan 3 s/item at speed 1, pay 35 s, 6% chance of a hold-up (price check, coupons) of 60-180 s
function cart(r){const items=1+Math.floor(Math.min(60,expo(r,14)));const hold=r()<0.06?60+r()*120:0;return{items,hold}}
const svc=(c,speed)=>(c.items*3+35+c.hold)/speed;
// One trip: a store with K lanes, warmed up, then YOU arrive. Returns what would have happened in every lane.
function trip(r,K,opt={}){
  const load=opt.load??0.85; const speeds=[];for(let k=0;k<K;k++)speeds.push(opt.equalCashiers?1:0.75+r()*0.5);
  const meanSvc=(14.5*3+35+0.06*120); const gap=meanSvc/(K*load); // mean seconds between arrivals
  // lanes: array of queues of remaining service seconds (head is being served)
  const q=Array.from({length:K},()=>[]); let t=0; const warm=3600+r()*1800; let next=expo(r,gap);
  const adv=(dt)=>{for(let k=0;k<K;k++){let d=dt;while(d>0&&q[k].length){if(q[k][0].rem<=d){d-=q[k][0].rem;q[k].shift()}else{q[k][0].rem-=d;d=0}}}};
  const pick=(mode,c)=>{ // how ordinary shoppers pick: shortest by head count, ties random
    let best=[],bv=1e9;for(let k=0;k<K;k++){const v=q[k].length;if(v<bv){bv=v;best=[k]}else if(v===bv)best.push(k)}return best[Math.floor(r()*best.length)]};
  while(next<warm){adv(next-t);t=next;const c=cart(r);const k=pick();q[k].push({rem:svc(c,speeds[k]),items:c.items});next=t+expo(r,gap)}
  adv(warm-t);t=warm;
  const me=cart(r);
  const ahead=q.map(l=>l.length), itemsAhead=q.map(l=>l.reduce((a,x)=>a+x.items,0)), work=q.map(l=>l.reduce((a,x)=>a+x.rem,0));
  const finish=work.map((w,k)=>w+svc(me,speeds[k])); // exact: lanes are first come first served
  // single snake line feeding all K registers: when would I start?
  const free=work.slice().sort((a,b)=>a-b);
  return{ahead,itemsAhead,work,finish,speeds,me};
}
const argmin=a=>a.indexOf(Math.min(...a));
function pickBy(arr,r){let best=[],bv=1e9;arr.forEach((v,k)=>{if(v<bv){bv=v;best=[k]}else if(v===bv)best.push(k)});return best[Math.floor(r()*best.length)]}
const N=10000; const out={runs:N,lanes:{}}; const series={};
for(const K of[2,3,4,6,8]){
  const r=rng(1000+K); const S={random:{win:0,wait:0,beatNeighbors:0},shortest:{win:0,wait:0,beatNeighbors:0},fewestItems:{win:0,wait:0,beatNeighbors:0},best:{wait:0}};
  let lost=0,lostBy=0,passedMin=0;
  for(let i=0;i<N;i++){
    const T=trip(r,K); const best=argmin(T.finish);
    const choices={random:Math.floor(r()*K),shortest:pickBy(T.ahead,r),fewestItems:pickBy(T.itemsAhead,r)};
    for(const m in choices){const k=choices[m];S[m].wait+=T.finish[k];(series[K+'_'+m]??=[]).push(k===best?1:0);if(k===best)S[m].win++;
      const nb=[k-1,k+1].filter(x=>x>=0&&x<K);if(nb.every(x=>T.finish[k]<=T.finish[x]))S[m].beatNeighbors++}
    S.best.wait+=T.finish[best];
    const k=choices.shortest;if(k!==best){lost++;lostBy+=T.finish[k]-T.finish[best]}
  }
  for(const m in S){S[m].wait=+(S[m].wait/N).toFixed(1);if('win'in S[m]){S[m].win=+(100*S[m].win/N).toFixed(1);S[m].beatNeighbors=+(100*S[m].beatNeighbors/N).toFixed(1)}}
  out.lanes[K]={...S,lostPct:+(100*lost/N).toFixed(1),avgLostBySec:+(lostBy/Math.max(1,lost)).toFixed(1)};
}
// Twist: lane hopping. 4 lanes. You join the shortest; every 20 s, if a neighbor lane has 2+ fewer people ahead of you, hop to its back. Full simulation with everyone else still arriving.
function hopTrial(r,K,hop,MARGIN=2){
  const speeds=[];for(let k=0;k<K;k++)speeds.push(0.75+r()*0.5);const meanSvc=(14.5*3+35+7.2),gap=meanSvc/(K*0.85);
  const q=Array.from({length:K},()=>[]);let t=0;const warm=3600+r()*1800;let next=expo(r,gap);
  const step=(dt)=>{for(let k=0;k<K;k++){let d=dt;while(d>0&&q[k].length){if(q[k][0].rem<=d){d-=q[k][0].rem;const done=q[k].shift();if(done.me)return true}else{q[k][0].rem-=d;d=0}}}return false};
  const join=(c,me)=>{let best=[],bv=1e9;for(let k=0;k<K;k++){if(q[k].length<bv){bv=q[k].length;best=[k]}else if(q[k].length===bv)best.push(k)}const k=best[Math.floor(r()*best.length)];q[k].push({rem:svc(c,speeds[k]),c,me});return k};
  while(next<warm){step(next-t);t=next;join(cart(r),false);next=t+expo(r,gap)}
  step(warm-t);t=warm;const mine=cart(r);join(mine,true);const t0=t;let hops=0,lastCheck=t;
  let nextCheck=t+20;
  for(;;){
    const tn=Math.min(next,nextCheck);
    while(t<tn-1e-9){const dt=Math.min(1,tn-t);if(step(dt))return{wait:t+dt-t0,hops};t+=dt}
    t=tn;
    if(tn===next){join(cart(r),false);next=t+expo(r,gap)}
    if(tn===nextCheck){nextCheck=t+20;
      if(hop){const k=q.findIndex(l=>l.some(x=>x.me));const pos=q[k].findIndex(x=>x.me);
        if(pos>0){const nb=[k-1,k+1].filter(x=>x>=0&&x<K).sort((a,b)=>q[a].length-q[b].length)[0];
          if(q[nb].length<=pos-MARGIN){const m=q[k].splice(pos,1)[0];m.rem=svc(m.c,speeds[nb]);q[nb].push(m);hops++}}}
    }
  }
}
{let wa=0,wc=0,hc=0,hopped=0,hopWin=0,hopLose=0,gain=0,loss=0;const M=10000;
 for(let i=0;i<M;i++){const a=hopTrial(rng(770000+i),4,false),c=hopTrial(rng(770000+i),4,true,1);wa+=a.wait;wc+=c.wait;hc+=c.hops;
   if(c.hops>0){hopped++;if(c.wait<a.wait-1){hopWin++;gain+=a.wait-c.wait}else if(c.wait>a.wait+1){hopLose++;loss+=c.wait-a.wait}}}
 out.hopping={runs:M,rule:"every 20 s, hop to a neighbor lane if it has fewer people than are ahead of you",stayWait:+(wa/M).toFixed(1),hopWait:+(wc/M).toFixed(1),hopsPerTrip:+(hc/M).toFixed(2),tripsWithHopPct:+(100*hopped/M).toFixed(1),hopHelpedPct:+(100*hopWin/Math.max(1,hopped)).toFixed(1),hopHurtPct:+(100*hopLose/Math.max(1,hopped)).toFixed(1),avgGainSec:+(gain/Math.max(1,hopWin)).toFixed(1),avgLossSec:+(loss/Math.max(1,hopLose)).toFixed(1)};}
// Twist: one snake line feeding all registers vs separate lines. Whole-day simulation, same shoppers, same cashiers.
function day(seed,K,snake){const r=rng(seed);const speeds=[];for(let k=0;k<K;k++)speeds.push(0.75+r()*0.5);const meanSvc=(14.5*3+35+7.2),gap=meanSvc/(K*0.85);
  const freeAt=Array(K).fill(0);const laneLast=Array(K).fill(0),laneQ=Array.from({length:K},()=>[]);let t=0;const waits=[];let passed=0;const fin=[];
  for(let i=0;i<4000;i++){t+=expo(r,gap);const c=cart(r);let k;
    if(snake){k=argmin(freeAt);}else{for(let j=0;j<K;j++)laneQ[j]=laneQ[j].filter(x=>x>t);k=pickBy(laneQ.map(l=>l.length),r)}
    const start=Math.max(t,freeAt[k]);const end=start+svc(c,speeds[k]);freeAt[k]=end;if(!snake)laneQ[k].push(end);waits.push(start-t);fin.push({a:t,s:start})}
  // passed = someone who arrived after you started being served before you
  let ms=-1,pc=0;for(let i=fin.length-1;i>=0;i--){} 
  for(let i=0;i<fin.length;i++){for(let j=i+1;j<Math.min(fin.length,i+40);j++){if(fin[j].s<fin[i].s-1e-9){pc++;break}}}
  waits.sort((a,b)=>a-b);const mean=waits.reduce((a,b)=>a+b,0)/waits.length;
  return{mean,p90:waits[Math.floor(waits.length*0.9)],max:waits[waits.length-1],passedPct:100*pc/fin.length}}
{const acc={lanes:{mean:0,p90:0,max:0,passedPct:0},snake:{mean:0,p90:0,max:0,passedPct:0}};const D=50;
 for(let d=0;d<D;d++){const a=day(500+d,4,false),b=day(500+d,4,true);for(const k in a){acc.lanes[k]+=a[k]/D;acc.snake[k]+=b[k]/D}}
 for(const m in acc)for(const k in acc[m])acc[m][k]=+acc[m][k].toFixed(1);out.snake={days:50,shoppersPerDay:4000,...acc};}
// Extra: how busy is the store? 4 lanes, you join the shortest line.
out.busy={};
for(const load of[0.5,0.7,0.85,0.95]){const r=rng(9000+Math.round(load*100));let lost=0,wait=0,lostBy=0,empty=0;
  for(let i=0;i<N;i++){const T=trip(r,4,{load});const k=pickBy(T.ahead,r);const b=argmin(T.finish);wait+=T.finish[k];if(T.ahead[k]===0)empty++;if(k!==b){lost++;lostBy+=T.finish[k]-T.finish[b]}}
  out.busy[load]={lostPct:+(100*lost/N).toFixed(1),avgWait:+(wait/N).toFixed(1),avgLostBySec:+(lostBy/Math.max(1,lost)).toFixed(1),walkedStraightUpPct:+(100*empty/N).toFixed(1)}}
import fs from 'fs';fs.writeFileSync(new URL('./series.json',import.meta.url),JSON.stringify(Object.fromEntries(Object.entries(series).map(([k,v])=>[k,v.join('')]))));
console.log(JSON.stringify(out,null,1));
