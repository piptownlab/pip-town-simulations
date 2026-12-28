// Pip Town: "Do mean people win?"  Our own model (pie tables + copying the neighbour who did better).
// Every day each Pip visits one Pip it knows. A pie of 10 slices sits between them.
//   share + share : 5 / 5
//   take  + share : 8 / 2
//   take  + take  : a fight, each ends with `fight` slices (0 = pie on the floor; negative = it costs them)
// Styles: 0 = sharer, 1 = taker, 2 = fights back (shares, unless that Pip took from it last time they met),
//         3 = walks away (shares, but never visits a Pip that took from it, and keeps the door shut when that Pip knocks).
// `forget` = chance per week that a remembered taker is forgotten.
// Once a week every Pip looks at one Pip it knows; if that Pip got more pie this week it may copy its style
// (chance grows with the gap). Now and then a Pip simply tries another style (`explore`).
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const W=40,H=25,N=W*H;
export function contacts(radius){ // radius 0 = everybody knows everybody
  if(!radius) return null;
  const out=[];
  for(let i=0;i<N;i++){const x=i%W,y=(i/W)|0,l=[];
    for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){ if(!dx&&!dy)continue;
      l.push(((y+dy+H)%H)*W+((x+dx+W)%W)); }
    out.push(l);}
  return out;
}
export function run(o){
  const {seed=1,weeks=200,radius=0,fight=0,styles=[0,1],start=null,explore=0.001,forget=0,onWeek=null,takerStart=1}=o;
  const R=rng(seed), nb=contacts(radius);
  const s=new Uint8Array(N);
  if(start) s.set(start); else { for(let k=0;k<takerStart;k++){let i;do{i=(R()*N)|0}while(s[i]);s[i]=1;} }
  const mem=new Uint8Array(N*N); // mem[i*N+j]=1 : j took from i last time they met
  const pay=new Float64Array(N), meets=new Uint16Array(N);
  const hist=[]; const pick=i=>nb?nb[i][(R()*nb[i].length)|0]:(()=>{let j;do{j=(R()*N)|0}while(j===i);return j})();
  for(let w=0;w<weeks;w++){
    pay.fill(0);meets.fill(0);let fights=0,robbed=0,shared=0,total=0,shut=0,home=0;
    for(let d=0;d<7;d++)for(let i=0;i<N;i++){
      let j=pick(i);
      if(s[i]===3){let t=0;while(mem[i*N+j]&&t<6){j=pick(i);t++} if(mem[i*N+j]){home++;continue}}
      if(s[j]===3&&mem[j*N+i]){shut++;continue}
      const ai=s[i]===1||(s[i]===2&&mem[i*N+j])?1:0, aj=s[j]===1||(s[j]===2&&mem[j*N+i])?1:0;
      let pi,pj;
      if(ai&&aj){pi=pj=fight;fights++} else if(ai){pi=8;pj=2;robbed++} else if(aj){pi=2;pj=8;robbed++} else {pi=pj=5;shared++}
      pay[i]+=pi;pay[j]+=pj;meets[i]++;meets[j]++;total+=pi+pj;
      mem[i*N+j]=aj;mem[j*N+i]=ai;
    }
    if(forget){ for(let i=0;i<N;i++){ if(s[i]<2)continue; const l=nb?nb[i]:null; if(l){for(const j of l) if(mem[i*N+j]&&R()<forget)mem[i*N+j]=0} else {for(let j=0;j<N;j++) if(mem[i*N+j]&&R()<forget)mem[i*N+j]=0} } }
    const c=[0,0,0,0],p=[0,0,0,0];
    for(let i=0;i<N;i++){c[s[i]]++;p[s[i]]+=pay[i]}
    const rec={w,c:[...c],day:[0,1,2,3].map(k=>c[k]?p[k]/c[k]/7:null),avg:total/(N*7),fights:fights/(N*7),robbed:robbed/(N*7),shared:shared/(N*7),shut:shut/(N*7),home:home/(N*7)};
    hist.push(rec); if(onWeek)onWeek(rec,s,pay);
    // weekly: look at one Pip you know, maybe copy
    const ns=new Uint8Array(s);
    for(let i=0;i<N;i++){
      if(R()<explore){let k;do{k=styles[(R()*styles.length)|0]}while(k===s[i]);ns[i]=k;continue}
      const j=pick(i); const gi=pay[i]/14, gj=pay[j]/14; // slices per meeting in a normal week
      if(gj>gi && R()<(gj-gi)/(8-Math.min(0,fight))) ns[i]=s[j];
    }
    s.set(ns);
  }
  return {hist,final:s};
}
