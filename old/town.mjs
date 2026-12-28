// Pip Town "why do we get old?" model. Seeded. Ours.
//  - A town has K houses, always full. One step = one year.
//  - Every year each Pip has a chance `danger` of an accident (same at every age).
//  - A Pip's body plan is 300 parts: 5 parts for each birthday 0..59. A broken part with birthday b
//    adds a `q` chance of dying of wear every year from age b on. A Pip with no broken parts never gets old.
//  - When a house empties a baby moves in. Its parent is a random grown-up (age 3+), weighted by `fert(age)`.
//  - A baby copies its parent's body plan. Each part breaks with chance u; a broken part gets repaired with chance u/5.
//  - Optional "live fast" gene: fertFast times the babies, but an extra wearFast chance of dying each year from age ageFast on.
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const AGES=60,PER=5,G=AGES*PER;
export function run(o){
 const {seed=1,K=500,years=10000,danger=0.10,q=0.04,u=0.002,repair=0.2,grown=3,fert=null,every=100,
  fast=null,        // {year, n, fert:2, age:8, wear:0.3}
  cure=null,        // {year}: every Pip gets a clean body plan that year
  startGenes=null, snapYears=null, codeAt=null}=o;const codes=[];
 const r=rng(seed);
 const pois=l=>{let L=Math.exp(-l),k=0,p=1;do{k++;p*=r()}while(p>L);return k-1};
 const genes=new Uint8Array(K*G),wear=new Float32Array(K*AGES),age=new Int16Array(K),isFast=new Uint8Array(K),clean=new Uint8Array(K),nb=new Int16Array(K);
 const setWear=i=>{let c=0,n=0;for(let a=0;a<AGES;a++){for(let k=0;k<PER;k++)c+=genes[i*G+a*PER+k];let w=1-Math.pow(1-q,c);if(isFast[i]&&fast&&a>=fast.age)w=1-(1-w)*(1-fast.wear);wear[i*AGES+a]=w}for(let g=0;g<G;g++)n+=genes[i*G+g];nb[i]=n};
 for(let i=0;i<K;i++){if(startGenes)genes.set(startGenes[i%startGenes.length],i*G);age[i]=Math.floor(r()*10);clean[i]=1;setWear(i)}
 const out=[],snaps=[];const cum=new Float64Array(K);const dead=[];
 let win={n:0,sum:0,acc:0,wr:0,old:0,over30:0,over40:0,hist:new Int32Array(121),ph:new Int32Array(121)};let oldestEver=0;let lastCleanYear=null;let fastGoneYear=null,fastWonYear=null;
 for(let y=1;y<=years;y++){
  if(fast&&fast.year===y){const idx=[...Array(K).keys()];for(let k=0;k<fast.n;k++){const j=k+Math.floor(r()*(K-k));[idx[k],idx[j]]=[idx[j],idx[k]];const i=idx[k];isFast[i]=1;age[i]=grown;setWear(i)}}
  if(cure&&cure.year===y){genes.fill(0);for(let i=0;i<K;i++)setWear(i)}
  dead.length=0;
  for(let i=0;i<K;i++){const a=age[i];let d=0;if(r()<danger)d=1;else if(r()<wear[i*AGES+(a<AGES?a:AGES-1)])d=2;
   if(d){dead.push(i);win.n++;win.sum+=a;if(d===1)win.acc++;else win.wr++;if(a>win.old)win.old=a;if(a>oldestEver)oldestEver=a;if(a>=30)win.over30++;if(a>=40)win.over40++;win.hist[a>120?120:a]++;age[i]=-1}else age[i]=a+1}
  // parents
  let tot=0;for(let i=0;i<K;i++){let w=0;const a=age[i];if(a>=grown){w=fert?fert(a):1;if(isFast[i])w*=fast.fert}tot+=w;cum[i]=tot}
  if(tot===0){for(let i=0;i<K;i++){tot+=age[i]>=0?1:0;cum[i]=tot}}
  const kids=[];
  for(const h of dead){const x=r()*tot;let lo=0,hi=K-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]>x)hi=m;else lo=m+1}kids.push([h,lo]);win.ph[age[lo]>120?120:age[lo]]++}
  // copy (parents are survivors, so their rows are intact; write babies after reading all parents)
  const bufs=kids.map(([h,p])=>[h,genes.slice(p*G,p*G+G),isFast[p],clean[p]]);
  for(const [h,g,f,c] of bufs){let nB=pois(G*u);while(nB--){g[Math.floor(r()*G)]=1}let nR=pois(G*u*repair);while(nR--){g[Math.floor(r()*G)]=0}
   genes.set(g,h*G);isFast[h]=f;age[h]=0;setWear(h);clean[h]=c&&nb[h]===0?1:0}
  if(y%every===0||(snapYears&&snapYears.includes(y))){
   const mw=new Float64Array(AGES),mb=new Float64Array(AGES);let nClean=0,nFast=0,oldNow=0,sumAge=0;
   for(let i=0;i<K;i++){for(let a=0;a<AGES;a++){mw[a]+=wear[i*AGES+a];let c=0;for(let k=0;k<PER;k++)c+=genes[i*G+a*PER+k];mb[a]+=c}if(nb[i]===0)nClean++;if(isFast[i])nFast++;if(age[i]>oldNow)oldNow=age[i];sumAge+=age[i]}
   const row={y,meanDeathAge:win.n?win.sum/win.n:0,accShare:win.n?win.acc/win.n:0,oldestInWindow:win.old,over30Share:win.n?win.over30/win.n:0,over40Share:win.n?win.over40/win.n:0,clean:nClean,fast:nFast,oldestNow:oldNow,meanAge:sumAge/K,
    wear:[...mw].map(v=>+(v/K).toFixed(4)),broken:[...mb].map(v=>+(v/K).toFixed(3)),hist:[...win.hist],parentAge:[...win.ph]};
   out.push(row);win={n:0,sum:0,acc:0,wr:0,old:0,over30:0,over40:0,hist:new Int32Array(121),ph:new Int32Array(121)};
  }
  if(lastCleanYear===null){let c=0;for(let i=0;i<K;i++)if(nb[i]===0){c=1;break}if(!c)lastCleanYear=y}
  if(fast&&y>=fast.year){let n=0;for(let i=0;i<K;i++)n+=isFast[i];if(n===0&&fastGoneYear===null){fastGoneYear=y;if(!o.keepGoing)break}if(n===K&&fastWonYear===null){fastWonYear=y;if(!o.keepGoing)break}}
  if(codeAt&&codeAt(y)){let c='',a='',old=0,nc=0,nf=0,ng=0;for(let i=0;i<K;i++){const ag=age[i];const w=wear[i*AGES+(ag<AGES?ag:AGES-1)];const ch=isFast[i]?'r':nb[i]===0?'y':w>=0.1?'g':'t';c+=ch;a+=String.fromCharCode(48+(ag>75?75:ag));if(ag>old)old=ag;if(nb[i]===0)nc++;if(isFast[i])nf++;if(ch==='g')ng++}codes.push({y,c,a,old,clean:nc,fast:nf,grey:ng})}
  if(snapYears&&snapYears.includes(y))snaps.push({y,age:[...age],nb:[...nb],fast:[...isFast]});
 }
 return{codes,rows:out,oldestEver,lastCleanYear,fastGoneYear,fastWonYear,snaps,finalGenes:o.keepGenes?Array.from({length:K},(_,i)=>genes.slice(i*G,i*G+G)):null};
}
// first age at which the average yearly wear chance passes x
export const onset=(wear,x)=>{const i=wear.findIndex(v=>v>=x);return i<0?null:i};
