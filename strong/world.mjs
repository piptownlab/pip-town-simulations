// Pip Town "does the strongest survive?" model. Seeded.
// Every day apples appear in the meadow. Pips try to grab them.
//  - speed: more tries a day (tries = 4 x speed)
//  - size: when several Pips reach the same apple, the chance to take it goes with size^P (strength)
//  - apples are harder to find when few are left: a try finds one with chance left/(left+H)
//  - both cost food: daily burn = 0.3 + 0.35 x size^3 + 0.35 x speed^2   (a standard Pip burns 1 apple a day)
//  - a Pip keeps up to 2 apples in reserve. Reserve below 0 = it dies. Reserve of 1 or more after eating = one child (costs 1).
//  - a child copies its parent, with a small random change in the traits that are allowed to change.
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gauss=r=>{let u=0,v=0;while(!u)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307*v)};
export const burn=(s,v)=>0.3+0.35*s*s*s+0.35*v*v;
export function run(o){
 const {seed=1,days=600,food=()=>200,start=20,mutSize=0,mutSpeed=0,P=4,snapEvery=0,inject=null,tries=4,startSize=1,startSpeed=1,H=60}=o;
 const r=rng(seed);let pips=[];let nextFam=0;
 for(let i=0;i<start;i++)pips.push({s:startSize,v:startSpeed,e:1,fam:nextFam++,age:0});
 const daily=[],snaps=[];
 for(let d=0;d<days;d++){
  if(inject&&inject.day===d){for(const p of inject.pips)pips.push({s:p.s,v:p.v,e:1,fam:p.fam??-1,age:0,tag:p.tag,orig:1})}
  let F=Math.round(food(d));const got=new Float32Array(pips.length);
  const tr=pips.map(p=>{const t=tries*p.v;return Math.floor(t)+(r()<t-Math.floor(t)?1:0)});
  const maxT=Math.max(0,...tr);let contests=0,shoved=0;
  for(let k=1;k<=maxT&&F>0;k++){
   // every Pip that still has a try and still wants food walks to a random apple
   const at=new Map();
   for(let i=0;i<pips.length;i++){if(tr[i]<k)continue;const p=pips[i];if(p.e+got[i]-burn(p.s,p.v)>=2)continue;if(r()>=F/(F+H))continue;const a=Math.floor(r()*F);const l=at.get(a);if(l)l.push(i);else at.set(a,[i])}
   let eaten=0;
   for(const l of at.values()){let w=l[0];if(l.length>1){contests++;let tot=0;for(const i of l)tot+=pips[i].s**P;let x=r()*tot;for(const i of l){x-=pips[i].s**P;if(x<=0){w=i;break}}let big=l[0];for(const i of l)if(pips[i].s>pips[big].s)big=i;if(w===big&&l.some(i=>pips[i].s<pips[big].s))shoved++}got[w]++;eaten++}
   F-=eaten;
  }
  const next=[];let births=0,deaths=0;
  for(let i=0;i<pips.length;i++){const p=pips[i];p.e=Math.min(2,p.e+got[i]-burn(p.s,p.v));p.age++;p.got=got[i];
   if(p.e<0){deaths++;continue}
   next.push(p);
   if(p.e>=1){p.e-=1;births++;next.push({s:Math.max(0.3,p.s+(mutSize?gauss(r)*mutSize:0)),v:Math.max(0.3,p.v+(mutSpeed?gauss(r)*mutSpeed:0)),e:0.5,fam:p.fam,age:0,tag:p.tag})}}
  pips=next;
  const n=pips.length;let ss=0,sv=0,mx=0,mn=9,tag=0,orig=0;for(const p of pips){ss+=p.s;sv+=p.v;if(p.s>mx)mx=p.s;if(p.s<mn)mn=p.s;if(p.tag)tag++;if(p.orig)orig++}
  daily.push({d:d+1,n,size:n?ss/n:0,speed:n?sv/n:0,max:mx,min:n?mn:0,births,deaths,left:F,contests,tag,orig});
  if(snapEvery&&((d+1)%snapEvery===0||d===0))snaps.push({d:d+1,s:pips.map(p=>+p.s.toFixed(3)),v:pips.map(p=>+p.v.toFixed(3)),t:pips.map(p=>p.tag?1:0)});
  if(!n)break;
 }
 return{daily,snaps,pips};
}
