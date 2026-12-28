// Pip Town: "Would you die for your brother?" The river model. Seeded.
// Every Pip crosses the river once, with a buddy. One of the two falls in. The one on the bank either jumps or watches.
// Jump: the fallen Pip lives; the jumper drowns with chance c. Watch: the fallen Pip drowns.
// Survivors become parents. Each family has two parents picked at random from the survivors; each child copies the
// "jump" habit from one parent, by coin flip. So full siblings share the habit by descent half the time (r = 1/2).
// err = chance a sibling-only jumper mistakes a stranger for a sibling (mixed town)
// habit: 0 = watcher, 1 = jumps for anyone, 2 = jumps only for a sibling
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// mode: 'sib' | 'half' | 'twin' | 'stranger' | 'mix' (sibFrac = share of crossings made with a sibling) | 'raft' (k siblings fall, one on the bank)
export function run(o){const {N=1000,mode='sib',c=1/3,gens=300,start=[0.9,0.1,0],seed=1,sibFrac=0.5,k=1,log=0,err=0}=o;const r=rng(seed);
 const m=mode==='raft'?k+1:2, F=Math.round(N/m);
 const pick=()=>{const u=r();return u<start[0]?0:u<start[0]+start[1]?1:2};
 let fams=[];for(let i=0;i<F;i++){const f=[];for(let j=0;j<m;j++)f.push(pick());fams.push(f)}
 const hist=[],detail=[];let lostAt=null,fixAt=null;
 const count=()=>{const n=[0,0,0];for(const f of fams)for(const g of f)n[g]++;return n};
 for(let t=0;t<=gens;t++){const n=count(),tot=n[0]+n[1]+n[2];const rec={t,n,drowned:0,jumps:0,jumperDied:0};
  if(lostAt===null&&n[1]+n[2]===0)lostAt=t;if(fixAt===null&&n[0]===0)fixAt=t;
  if(t===gens){hist.push(rec);break}
  const surv=[];const cross=(a,b,sib,d)=>{ // a,b genes; returns survivors pushed
    const aFalls=r()<0.5;const w=aFalls?b:a,f=aFalls?a:b;const jump=w===1||(w===2&&(sib||(err>0&&r()<err)));let wl=true,fl=false;
    if(jump){rec.jumps++;fl=true;if(r()<c){wl=false;rec.jumperDied++}}
    if(wl)surv.push(w);else rec.drowned++;if(fl)surv.push(f);else rec.drowned++;
    if(d)d.push({a,b,aFalls,jump,wl,fl})};
  const det=log&&t<log?[]:null;
  if(mode==='raft'){for(const f of fams){const wi=Math.floor(r()*m),w=f[wi];const jump=w>0;if(jump){rec.jumps++;for(let j=0;j<m;j++)if(j!==wi)surv.push(f[j]);if(r()<c){rec.drowned++;rec.jumperDied++}else surv.push(w)}else{surv.push(w);rec.drowned+=k}}}
  else if(mode==='stranger'||mode==='mix'){const pool=[];for(const f of fams){if(mode==='mix'&&r()<sibFrac)cross(f[0],f[1],true,det&&det.length<60?det:null);else{pool.push(f[0],f[1])}}
   for(let i=pool.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
   for(let i=0;i+1<pool.length;i+=2)cross(pool[i],pool[i+1],false,det&&det.length<60?det:null);if(pool.length%2)surv.push(pool[pool.length-1])}
  else for(const f of fams)cross(f[0],f[1],true,det&&det.length<60?det:null);
  if(det)detail.push(det);hist.push(rec);
  if(surv.length<2){break}
  const nf=[];const par=()=>surv[Math.floor(r()*surv.length)];
  for(let i=0;i<F;i++){const mo=par(),fa=par();const f=[];
   if(mode==='twin'){const g=r()<0.5?mo:fa;f.push(g,g)}
   else if(mode==='half'){f.push(r()<0.5?mo:fa);const fa2=par();f.push(r()<0.5?mo:fa2)}
   else for(let j=0;j<m;j++)f.push(r()<0.5?mo:fa);
   nf.push(f)}
  fams=nf}
 const last=hist[hist.length-1];const tot=last.n[0]+last.n[1]+last.n[2];
 return{final:last.n,share:[last.n[0]/tot,last.n[1]/tot,last.n[2]/tot],lostAt,fixAt,hist,detail}}
