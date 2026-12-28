// Pip Town: "How does one sick Pip reach a whole town?" Seeded.
// 1,000 Pips in 250 homes of 4. Each day every Pip who goes out meets `trips` random Pips at the market.
// A sick Pip passes the sniffles to a healthy Pip it meets with chance pMarket, and to each healthy housemate with chance pHome a day.
// Sick for `days` days, then better and immune for good.
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function run(o){const {N=1000,home=4,trips=3,pMarket=0.05,pHome=0.15,days=5,seed=1,maxDays=400,
  stayHomeAfter=null,stayHomeShare=1,      // sick Pips skip the market from this many days after catching it
  tripsScale=1,scaleFromDay=0,              // everyone cuts market trips (from a given day)
  immune=0,immuneWho='random',              // share immune before day 0
  busyShare=0,busyTrips=0,                  // a few "busy" Pips make many more trips (shopkeepers)
  closeBusy=false,first=0,log=false}=o;const r=rng(seed);
 const st=new Uint8Array(N),since=new Int16Array(N),tr=new Float64Array(N),obeys=new Uint8Array(N),by=new Int32Array(N).fill(-1),day=new Int16Array(N).fill(-1),kids=new Int16Array(N);
 const nBusy=Math.round(N*busyShare);const busy=new Uint8Array(N);
 {const idx=[...Array(N).keys()];for(let i=N-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}for(let i=0;i<nBusy;i++)busy[idx[i]]=1;
  for(let i=0;i<N;i++){tr[i]=busy[i]?(closeBusy?0:busyTrips):trips;obeys[i]=r()<stayHomeShare?1:0}
  const nImm=Math.round(N*immune);let order=[...Array(N).keys()];for(let i=N-1;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  if(immuneWho==='busy')order.sort((a,b)=>busy[b]-busy[a]);let c=0;for(const i of order){if(c>=nImm)break;if(i===first)continue;st[i]=2;c++}}
 const imm=Array.from(st).map(v=>v===2?1:0);st[first]=1;since[first]=0;day[first]=0;const curve=[];let total=1,peak=1,peakDay=0;
 for(let d=0;d<maxDays;d++){let I=0,S=0;for(let i=0;i<N;i++){if(st[i]===1)I++;else if(st[i]===0)S++}curve.push([S,I,N-S-I]);if(I>peak){peak=I;peakDay=d}if(I===0)break;
  const sc=d>=scaleFromDay?tripsScale:1;const out=i=>!(st[i]===1&&stayHomeAfter!==null&&obeys[i]&&since[i]>=stayHomeAfter);const nw=[];
  for(let a=0;a<N;a++){if(!out(a))continue;let t=tr[a]*sc;let n=Math.floor(t);if(r()<t-n)n++;for(let j=0;j<n;j++){const b=Math.floor(r()*N);if(b===a||!out(b))continue;
    if(st[a]===1&&st[b]===0){if(r()<pMarket)nw.push([b,a])}else if(st[b]===1&&st[a]===0){if(r()<pMarket)nw.push([a,b])}}}
  for(let a=0;a<N;a++){if(st[a]!==1)continue;const h=Math.floor(a/home)*home;for(let b=h;b<h+home;b++)if(b!==a&&st[b]===0&&r()<pHome)nw.push([b,a])}
  for(let i=0;i<N;i++)if(st[i]===1){since[i]++;if(since[i]>=days)st[i]=2}
  for(const [b,a] of nw)if(st[b]===0){st[b]=1;since[b]=0;by[b]=a;day[b]=d+1;kids[a]++;total++}}
 // average number passed on by the first 30 Pips to get sick (who have finished being sick)
 const early=[];for(let i=0;i<N;i++)if(day[i]>=0)early.push(i);early.sort((a,b)=>day[a]-day[b]);const e=early.slice(0,30);
 const res={total,peak,peakDay,lastDay:curve.length-1,earlyAvg:e.reduce((s,i)=>s+kids[i],0)/e.length,dotGave:kids[first]};
 if(log){res.curve=curve;res.day=Array.from(day);res.by=Array.from(by);res.busy=Array.from(busy);res.kids=Array.from(kids);res.imm=imm}return res}
