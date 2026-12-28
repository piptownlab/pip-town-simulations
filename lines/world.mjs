// Pip Town checkout world: same rules as sim/sim.mjs, but keeps every Pip's path so it can be drawn.
export function rng(seed){let s=seed>>>0;return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const expo=(r,m)=>-Math.log(1-r())*m;
function cart(r){const items=1+Math.floor(Math.min(60,expo(r,14)));const hold=r()<0.06?60+r()*120:0;return{items,hold}}
export const LANE_W=150, SLOT=58, Q0=96;
export const laneX=(k,K)=>(k-(K-1)/2)*LANE_W;
// snake path: slot i -> position. Runs in rows under the registers.
export function snakePos(i,K){const per=Math.max(6,Math.round(K*LANE_W/SLOT)+1);const row=Math.floor(i/per),c=i%per;const w=(per-1)*SLOT;const x=(row%2===0?-w/2+c*SLOT:w/2-c*SLOT);return[x,250+row*SLOT]}
/** opts: seed,K,mode('lanes'|'snake'),load,T(sim seconds to run),warm(seconds simulated before t=0),
 *  you:{t, policy:'random'|'shortest'|'items'|number, hop:boolean}, speeds?:number[] */
export function makeWorld(o){
  const r=rng(o.seed), K=o.K, snake=o.mode==='snake', load=o.load??0.85;
  const speeds=o.speeds??Array.from({length:K},()=>0.75+r()*0.5);
  const meanSvc=14.5*3+35+7.2, gap=meanSvc/(K*load), warm=o.warm??1500, T=o.T;
  const pips=[]; const q=Array.from({length:K},()=>[]); const line=[]; const reg=Array(K).fill(null); // snake: reg[k]=pip being served
  let t=-warm, next=t+expo(r,gap), youDone=!o.you, id=0; const you=o.you; let nextHop=you?you.t+20:1e9; let hops=0;
  const svc=(p,k)=>(p.items*3+35+p.hold)/speeds[k];
  const wp=(p,tt,x,y)=>p.w.push([tt,x,y]);
  const place=(p,tt)=>{ if(snake){ if(p.reg!=null) wp(p,tt,laneX(p.reg,K),Q0); else {const i=line.indexOf(p);const[x,y]=snakePos(i,K);wp(p,tt,x,y)} } else {const i=q[p.lane].indexOf(p);wp(p,tt,laneX(p.lane,K),Q0+i*SLOT)} };
  const startSvc=(p,k,tt)=>{p.t0=tt;p.rem=svc(p,k);p.total=p.rem;p.k=k};
  const counts=()=>q.map(l=>l.length), itemsIn=()=>q.map(l=>l.reduce((a,x)=>a+x.items*(x.t0!=null?x.rem/x.total:1),0));
  const pickMin=(arr)=>{let best=[],bv=1e9;arr.forEach((v,k)=>{if(v<bv-1e-9){bv=v;best=[k]}else if(Math.abs(v-bv)<1e-9)best.push(k)});return best[Math.floor(r()*best.length)]};
  const arrive=(p,tt)=>{ p.arrive=tt; const ex=(r()-0.5)*K*LANE_W; p.w=[[tt-9,ex,Q0+9.5*SLOT+60]];
    if(snake){ const free=reg.findIndex(x=>x===null); if(free>=0&&line.length===0){reg[free]=p;p.reg=free;startSvc(p,free,tt)} else line.push(p); place(p,tt); }
    else{ let k; if(p.you){const pol=you.policy; p.seen={counts:counts(),items:itemsIn()}; k=typeof pol==='number'?pol:pol==='random'?Math.floor(r()*K):pol==='items'?pickMin(itemsIn()):pickMin(counts())} else k=pickMin(counts());
      p.lane=k; p.lane0=k; q[k].push(p); if(q[k].length===1)startSvc(p,k,tt); place(p,tt);} };
  const finish=(p,k,tt)=>{p.done=tt; wp(p,tt,laneX(k,K),-70); wp(p,tt+6,laneX(k,K)+(k<K/2?-1:1)*40,-210);
    if(snake){reg[k]=null; if(line.length){const n=line.shift();reg[k]=n;n.reg=k;startSvc(n,k,tt);place(n,tt);line.forEach(x=>place(x,tt))}}
    else{q[k].shift(); if(q[k].length)startSvc(q[k][0],k,tt); q[k].forEach(x=>place(x,tt))} if(p.you)youDone=true;};
  const events=[];
  for(;;){ // next event: arrival, your arrival, a service completion, hop check
    let te=next, kind='arr', kk=-1;
    if(you&&!you._in&&you.t<te){te=you.t;kind='you'}
    const act=snake?reg:q.map(l=>l[0]??null);
    act.forEach((p,k)=>{if(p&&p.t0!=null){const tf=t+p.rem; if(tf<te){te=tf;kind='fin';kk=k}}});
    if(you&&you.hop&&you._in&&!youDone&&nextHop<te){te=nextHop;kind='hop'}
    if(te>T&&(youDone||!you||te>T+900))break;
    const dt=te-t; act.forEach(p=>{if(p&&p.t0!=null)p.rem-=dt}); t=te;
    if(kind==='arr'){const c=cart(r);const p={id:id++,...c};pips.push(p);arrive(p,t);next=t+expo(r,gap)}
    else if(kind==='you'){you._in=true;const c=you.cart??cart(r);const p={id:id++,...c,you:true};pips.push(p);arrive(p,t);you.pip=p;nextHop=t+20}
    else if(kind==='fin'){const p=act[kk];finish(p,kk,t);events.push([t,'fin',kk,p.id])}
    else if(kind==='hop'){nextHop=t+20;const p=you.pip;const k=p.lane;const pos=q[k].indexOf(p);
      if(pos>0){const nb=[k-1,k+1].filter(x=>x>=0&&x<K).sort((a,b)=>q[a].length-q[b].length)[0];
        if(q[nb].length<pos){q[k].splice(pos,1);p.lane=nb;q[nb].push(p);if(q[nb].length===1)startSvc(p,nb,t);place(p,t);q[k].forEach(x=>place(x,t));hops++;events.push([t,'hop',k,nb])}}}
  }
  return{pips:pips.filter(p=>(p.done??1e9)>-30),speeds,K,snake,events,you:you?.pip,hops};
}
// position of a pip at sim time t (eased walk between waypoints; walking speed about 40 px per sim-second, at least 1.2 s)
export function pipAt(p,t){const w=p.w; if(t<w[0][0])return null; let i=0; while(i+1<w.length&&w[i+1][0]<=t)i++;
  if(i===0){const a=w[0],b=w[1]??w[0];const u=Math.min(1,(t-a[0])/9);const e=u*u*(3-2*u);return{x:a[1]+(b[1]-a[1])*e,y:a[2]+(b[2]-a[2])*e,moving:u<1}}
  const b=w[i]; // from where it was at b[0]
  let from=p._c?.[i]; if(!from){const prev=pipAt({w:w.slice(0,i)},b[0])??{x:w[0][1],y:w[0][2]}; (p._c??={})[i]=from=prev}
  const d=Math.hypot(b[1]-from.x,b[2]-from.y); const dur=Math.max(1.6,d/45); const u=Math.min(1,(t-b[0])/dur); const e=u*u*(3-2*u);
  return{x:from.x+(b[1]-from.x)*e,y:from.y+(b[2]-from.y)*e,moving:u<1}}
