// Pip Town: "cheater or just lucky?" simulation. Seeded, so every number can be reproduced.
// Game night: each roll, a six wins. Fair die: six 1 time in 6. Loaded die: six 1 time in 3 (unless said).
import fs from 'fs';
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const FAIR=1/6, LOADED=1/3;
// exact binomial helpers
function pmf(n,p){const a=new Array(n+1);const q=1-p;let logs=[0];for(let i=1;i<=n;i++)logs[i]=logs[i-1]+Math.log(i);for(let k=0;k<=n;k++)a[k]=Math.exp(logs[n]-logs[k]-logs[n-k]+k*Math.log(p)+(n-k)*Math.log(q));return a}
function tail(n,p,k){const a=pmf(n,p);let s=0;for(let i=Math.max(0,k);i<=n;i++)s+=a[i];return s}
// smallest test (n rolls, accuse at k or more sixes) with wrongly-accused <= fp and caught >= power
function smallest(fp,power,pc=LOADED,max=6000){for(let n=1;n<=max;n++){const a=pmf(n,FAIR);let s=0,k=n+1;for(let i=n;i>=0;i--){if(s+a[i]>fp)break;s+=a[i];k=i}if(k>n)continue;const c=tail(n,pc,k);if(c>=power)return{rolls:n,accuseAt:k,wronglyAccused:s,caught:c}}return null}
const rolls=(r,n,p)=>{let s=0;for(let i=0;i<n;i++)if(r()<p)s++;return s};
const R={meta:{fair:FAIR,loaded:LOADED,date:'2026-12-22'}};

// A. Luck alone: 1,000 honest Pips, 30 rolls each. A cheater averages 10 sixes in 30.
{const T=200,N=1000,n=30;let maxes=[],atLeast10=[],hist=new Array(n+1).fill(0);
 for(let t=0;t<T;t++){const r=rng(1000+t);let mx=0,c=0;for(let i=0;i<N;i++){const s=rolls(r,n,FAIR);hist[s]++;if(s>mx)mx=s;if(s>=10)c++}maxes.push(mx);atLeast10.push(c)}
 const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
 R.luck={towns:T,pips:N,rolls:n,honestAvgSixes:5,cheaterAvgSixes:10,luckiestHonestAvg:avg(maxes),luckiestHonestMin:Math.min(...maxes),luckiestHonestMax:Math.max(...maxes),
  honestWith10PlusAvg:avg(atLeast10),honestWith10PlusMin:Math.min(...atLeast10),honestWith10PlusMax:Math.max(...atLeast10),exactChance10Plus:tail(n,FAIR,10),
  townsWhereLuckiestBeatsAvgCheater:maxes.filter(m=>m>=10).length,hist:hist.map(h=>h/T),cheaterUnder10Exact:1-tail(n,LOADED,10)};}

// B. Simple tests and what they cost
R.simpleTests=[[6,2],[6,3],[12,4],[12,5],[30,8],[30,9],[30,10]].map(([n,k])=>({rolls:n,accuseAt:k,wronglyAccused:tail(n,FAIR,k),caught:tail(n,LOADED,k)}));
R.tests={t5_80:smallest(.05,.8),t5_90:smallest(.05,.9),t1_95:smallest(.01,.95),t01_99:smallest(.001,.99),t001_999:smallest(.0001,.999)};
const T1=R.tests.t5_80;

// C. A real town: 1,000 Pips, some cheat. Run the 5%/80% test on everyone.
function town(seed,N,nCheat,test,retests=0){const r=rng(seed);const out={accHonest:0,accCheat:0,pips:[]};
 for(let i=0;i<N;i++){const ch=i<nCheat;const p=ch?LOADED:FAIR;const first=rolls(r,test.rolls,p);let acc=first>=test.accuseAt;const seq=[first];
  for(let j=0;j<retests&&acc;j++){const s=rolls(r,test.rolls,p);seq.push(s);acc=s>=test.accuseAt}
  if(acc){ch?out.accCheat++:out.accHonest++}out.pips.push({ch,seq,acc})}return out}
R.towns={};
for(const nc of [500,200,100,50,10]){const T=200;let h=[],c=[],share=[];for(let t=0;t<T;t++){const o=town(5000+nc*7+t,1000,nc,T1);h.push(o.accHonest);c.push(o.accCheat);share.push(o.accHonest/(o.accHonest+o.accCheat||1))}
 const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;R.towns['cheaters'+nc]={towns:T,cheaters:nc,honestAccusedAvg:avg(h),cheatersCaughtAvg:avg(c),shareOfAccusedInnocentAvg:avg(share),townsWhereMostAccusedInnocent:share.filter(s=>s>.5).length}}

// D. Peeking: the referee looks after every roll and accuses the moment the count "looks like under 5%".
function peek(maxRolls,from,T,seed,p){const need=[];for(let n=1;n<=maxRolls;n++){const a=pmf(n,FAIR);let s=0,k=n+1;for(let i=n;i>=0;i--){if(s+a[i]>.05)break;s+=a[i];k=i}need[n]=k}
 const r=rng(seed);let acc=0,when=0;for(let t=0;t<T;t++){let s=0;for(let n=1;n<=maxRolls;n++){if(r()<p)s++;if(n>=from&&s>=need[n]){acc++;when+=n;break}}}return{maxRolls,checksFromRoll:from,pips:T,accusedShare:acc/T,avgRollWhenAccused:acc?when/acc:null}}
R.peeking={honest:[T1.rolls,100,300,1000].map(m=>peek(m,5,100000,77+m,FAIR)),cheater:[T1.rolls].map(m=>peek(m,5,100000,99+m,LOADED))};

// E. A cheater who cheats less. Rolls needed for the same 5% / 80% test.
R.subtle=[[1/3,'1 in 3'],[0.30,'30%'],[0.25,'1 in 4'],[0.22,'22%'],[0.20,'1 in 5'],[0.19,'19%'],[0.18,'18%']].map(([p,l])=>({sixChance:p,label:l,...smallest(.05,.8,p)}));

// F. Ask again: anyone accused takes the whole test again with fresh rolls.
R.retest={};
for(const k of [1,2]){const fp=T1.wronglyAccused**(k+1),ca=T1.caught**(k+1);const T=200;const per={};
 for(const nc of [50,10]){let h=[],c=[],share=[];for(let t=0;t<T;t++){const o=town(9000+nc*13+t+k*100000,1000,nc,T1,k);h.push(o.accHonest);c.push(o.accCheat);share.push(o.accHonest+o.accCheat?o.accHonest/(o.accHonest+o.accCheat):0)}
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;per['cheaters'+nc]={honestAccusedAvg:avg(h),cheatersCaughtAvg:avg(c),shareOfAccusedInnocentAvg:avg(share)}}
 R.retest['extraTests'+k]={totalRolls:T1.rolls*(k+1),wronglyAccusedExact:fp,caughtExact:ca,...per}}
// a single longer test using the same total rolls as test + one retest, tuned to the same wrongly-accused rate as the retest
{const n=T1.rolls*2;const a=pmf(n,FAIR);const target=T1.wronglyAccused**2;let s=0,k=n+1;for(let i=n;i>=0;i--){if(s+a[i]>target)break;s+=a[i];k=i}R.retest.oneLongTestSameRolls={rolls:n,accuseAt:k,wronglyAccused:s,caught:tail(n,LOADED,k)}}

// G. Keeping score roll by roll (sequential test): +up for a six, -down for anything else, two lines.
function seq(alpha,beta,T,seed,p,cap=5000){const up=Math.log(LOADED/FAIR),dn=Math.log((1-LOADED)/(1-FAIR));const A=Math.log((1-beta)/alpha),B=Math.log(beta/(1-alpha));
 const r=rng(seed);let acc=0,tot=0,mx=0;for(let t=0;t<T;t++){let L=0,n=0;while(n<cap){n++;L+=r()<p?up:dn;if(L>=A){acc++;break}if(L<=B)break}tot+=n;if(n>mx)mx=n}return{accusedShare:acc/T,avgRolls:tot/T,longest:mx,pointsForSix:up,pointsForMiss:dn,accuseLine:A,clearLine:B}}
R.scorekeeping={like5_80:{honest:seq(.05,.2,200000,31,FAIR),cheater:seq(.05,.2,200000,32,LOADED),fixedRolls:T1.rolls},
 like1_95:{honest:seq(.01,.05,200000,33,FAIR),cheater:seq(.01,.05,200000,34,LOADED),fixedRolls:R.tests.t1_95.rolls},
 like01_99:{honest:seq(.001,.01,200000,35,FAIR),cheater:seq(.001,.01,200000,36,LOADED),fixedRolls:R.tests.t01_99.rolls}};
// score kept in whole points a Pip could count: six = +2, miss = -... (reported for the script's napkin only)
R.scorekeeping.ratio=Math.log(LOADED/FAIR)/-Math.log((1-LOADED)/(1-FAIR));

// H. The story town: 1,000 Pips, 50 cheaters. Find the honest Pip with the luckiest first test (GUS) and follow him.
{let best=null;for(let seed=1;seed<=60;seed++){const o=town(424200+seed,1000,50,T1,2);const hon=o.pips.map((p,i)=>({...p,i})).filter(p=>!p.ch&&p.seq[0]>=T1.accuseAt);const top=hon.sort((a,b)=>b.seq[0]-a.seq[0])[0];
  const first={accHonest:o.pips.filter(p=>!p.ch&&p.seq[0]>=T1.accuseAt).length,accCheat:o.pips.filter(p=>p.ch&&p.seq[0]>=T1.accuseAt).length};
  const second={accHonest:o.pips.filter(p=>!p.ch&&p.seq.length>1&&p.seq[1]>=T1.accuseAt).length,accCheat:o.pips.filter(p=>p.ch&&p.seq.length>1&&p.seq[1]>=T1.accuseAt).length};
  const cheatFirst=o.pips.filter(p=>p.ch).map(p=>p.seq[0]);
  const rec={seed:424200+seed,gus:{index:top.i,tests:top.seq},firstTest:first,afterSecondTest:second,afterThirdTest:{accHonest:o.accHonest,accCheat:o.accCheat},cheatersBelowGus:cheatFirst.filter(c=>c<top.seq[0]).length,luckiestCheater:Math.max(...cheatFirst),unluckiestCheater:Math.min(...cheatFirst)};
  if(seed===1)best=rec; R.storyCandidates=(R.storyCandidates||[]).concat([rec])}
 R.story=best}
fs.writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(R,null,1));
const {hist,...l}=R.luck;console.log(JSON.stringify({luck:l,simple:R.simpleTests,tests:R.tests,towns:R.towns,peek:R.peeking,subtle:R.subtle,retest:R.retest,score:R.scorekeeping,story:R.story},null,1));
