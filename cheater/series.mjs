// Per-roll detail for the pictures. Re-creates the story town (seed 424201) with the same random draws as sim.mjs town(), plus small example runs.
import fs from 'fs';
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const FAIR=1/6,LOADED=1/3,N=39,K=11;
function pmf(n,p){const a=new Array(n+1);const q=1-p;let logs=[0];for(let i=1;i<=n;i++)logs[i]=logs[i-1]+Math.log(i);for(let k=0;k<=n;k++)a[k]=Math.exp(logs[n]-logs[k]-logs[n-k]+k*Math.log(p)+(n-k)*Math.log(q));return a}
const bits=(r,n,p)=>{let s='';for(let i=0;i<n;i++)s+=r()<p?'1':'0';return s};const cnt=s=>[...s].filter(c=>c==='1').length;
const S={};
// story town
{const r=rng(424201);const pips=[];for(let i=0;i<1000;i++){const ch=i<50,p=ch?LOADED:FAIR;const t=[bits(r,N,p)];let acc=cnt(t[0])>=K;for(let j=0;j<2&&acc;j++){const b=bits(r,N,p);t.push(b);acc=cnt(b)>=K}pips.push({ch:ch?1:0,t})}
 S.town=pips;const f=pips.filter(p=>cnt(p.t[0])>=K);
 S.townCheck={first:{h:f.filter(p=>!p.ch).length,c:f.filter(p=>p.ch).length},second:{h:pips.filter(p=>!p.ch&&p.t[1]&&cnt(p.t[1])>=K).length,c:pips.filter(p=>p.ch&&p.t[1]&&cnt(p.t[1])>=K).length},gus:pips[689].t.map(cnt),
  cheaterMin:Math.min(...pips.slice(0,50).map(p=>cnt(p.t[0]))),cheaterMinIndex:pips.slice(0,50).map(p=>cnt(p.t[0])).indexOf(Math.min(...pips.slice(0,50).map(p=>cnt(p.t[0])))),honestMaxSecond:Math.max(...pips.filter(p=>!p.ch&&p.t[1]).map(p=>cnt(p.t[1])))}}
// 1,000 honest Pips, 30 rolls
{const r=rng(31004);const a=[];for(let i=0;i<1000;i++)a.push(bits(r,30,FAIR));const c=a.map(cnt);S.luck30={pips:a,tenPlus:c.filter(x=>x>=10).length,max:Math.max(...c),hist:Array.from({length:17},(_,k)=>c.filter(x=>x===k).length)};
 const r2=rng(31002);const b=[];for(let i=0;i<50;i++)b.push(bits(r2,30,LOADED));const c2=b.map(cnt);S.cheat30={pips:b,under10:c2.filter(x=>x<10).length,hist:Array.from({length:21},(_,k)=>c2.filter(x=>x===k).length)}}
// peeking: line an honest die crosses with chance <= 5% at each roll count; 1,000 honest Pips watched for 39 rolls
{const need=[0];for(let n=1;n<=N;n++){const a=pmf(n,FAIR);let s=0,k=n+1;for(let i=n;i>=0;i--){if(s+a[i]>.05)break;s+=a[i];k=i}need[n]=k}
 const r=rng(55001);const when=[];const paths=[];for(let i=0;i<1000;i++){const b=bits(r,N,FAIR);let s=0,w=0;for(let n=1;n<=N;n++){if(b[n-1]==='1')s++;if(!w&&n>=5&&s>=need[n])w=n}when.push(w);if(paths.length<400)paths.push(b)}
 S.peek={need,when,accused:when.filter(w=>w>0).length,accusedAtEndOnly:paths.length,paths:paths.slice(0,60)};
 // how many of the same 1,000 would the plain 39-roll test have thrown out
 const r3=rng(55001);let plain=0;for(let i=0;i<1000;i++){if(cnt(bits(r3,N,FAIR))>=K)plain++}S.peek.plainTestAccused=plain}
// scorecard: six +3, miss -1, out at +12, cleared at -7. Town of 1,000 with 50 cheaters.
{const r=rng(66001);const pips=[];for(let i=0;i<1000;i++){const ch=i<50,p=ch?LOADED:FAIR;let s=0,n=0,path='';while(s<12&&s>-7){const six=r()<p;path+=six?'1':'0';s+=six?3:-1;n++}pips.push({ch:ch?1:0,n,out:s>=12?1:0,path:i<50||i%19===0||s>=12?path:''})}
 S.card={pips,honestOut:pips.filter(p=>!p.ch&&p.out).length,cheatOut:pips.filter(p=>p.ch&&p.out).length,avgRolls:pips.reduce((a,p)=>a+p.n,0)/1000,longest:Math.max(...pips.map(p=>p.n))}}
fs.writeFileSync(new URL('./series.json',import.meta.url),JSON.stringify(S));
console.log(JSON.stringify({townCheck:S.townCheck,luck30:{tenPlus:S.luck30.tenPlus,max:S.luck30.max,hist:S.luck30.hist},cheat30:{under10:S.cheat30.under10},peek:{accused:S.peek.accused,plain:S.peek.plainTestAccused,need:S.peek.need},card:{h:S.card.honestOut,c:S.card.cheatOut,avg:S.card.avgRolls,longest:S.card.longest}}));
