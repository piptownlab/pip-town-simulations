// Pip Town: "Who actually decides what things cost?" The bread market. Seeded.
// Buyers: each wants one loaf a day and has a private limit (the most it will pay). Each morning they come in random order and
//   buy from the cheapest baker who still has bread (a random one if several are equally cheap), if that price is at or under their limit.
// Bakers: each has a cost per loaf and an oven size (loaves a day), and posts a price.
//   Rule for a baker in a crowd: sold out today -> raise the price a little tomorrow (2 cents).
//   Any loaf left over -> cut it (10 cents). Stale bread is worth nothing, so bakers cut faster than they raise.
//   Never sell under cost: a baker whose price would drop under cost doesn't bake.
// A lone baker (nobody to undercut her) instead tries a price for a week, and keeps moving it the way that made more profit.
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function crossing(limits,bakers,cap=Infinity){ // napkin answer: price where loaves wanted = loaves offered
 let best=null;for(let p=0;p<=12.0001;p+=0.05){const d=limits.filter(v=>v>=p).length;const s=bakers.filter(b=>b.cost<=p).reduce((a,b)=>a+b.oven,0);if(s>=d){best={price:+p.toFixed(2),loaves:d};break}}return best}
export function run(o){const {limits,bakers,days=300,step=0.1,up=0.02,spare=0,seed=1,startPrice=null,events=[],cap=null,tax=0,solo=false,log=true}=o;const r=rng(seed);
 let L=limits.slice();const B=bakers.map(b=>({cost:b.cost,oven:b.oven,price:startPrice??b.start??b.cost+2,sold:0,profit:0,total:0}));
 const hist=[];let capNow=cap,taxNow=tax;let dir=1,lastProfit=null,weekProfit=0;
 for(let d=0;d<days;d++){for(const e of events)if(e.day===d){if(e.addBuyers)L=L.concat(e.addBuyers);if(e.costUp)for(const b of B)b.cost+=e.costUp;if(e.cap!==undefined)capNow=e.cap;if(e.tax!==undefined)taxNow=e.tax;if(e.addBakers)for(const nb of e.addBakers)B.push({cost:nb.cost,oven:nb.oven,price:nb.start??B[0].price,sold:0,profit:0,total:0})}
  for(const b of B){b.sold=0;b.ask=capNow!==null?Math.min(b.price,capNow):b.price;b.open=b.ask>=b.cost+taxNow-1e-9}
  const order=L.map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  const shop=B.filter(b=>b.open);let sold=0,paid=0,value=0,turnedAway=0,wanted=0;const cheapest=shop.length?Math.min(...shop.map(s=>s.ask)):Infinity;
  for(const i of order){const v=L[i];if(v>=cheapest)wanted++;let lo=Infinity,pick=[];for(const s of shop){if(s.sold>=s.oven)continue;if(s.ask<lo-1e-9){lo=s.ask;pick=[s]}else if(Math.abs(s.ask-lo)<1e-9)pick.push(s)}
   if(pick.length&&lo<=v){const b=pick[Math.floor(r()*pick.length)];b.sold++;sold++;paid+=b.ask;value+=v}else if(v>=cheapest)turnedAway++}
  let profit=0;for(const b of B){b.profit=b.sold*(b.ask-b.cost-taxNow);b.total+=b.profit;profit+=b.profit}
  hist.push({d,price:sold?paid/sold:null,sold,turnedAway,open:shop.length,profit,value,low:shop.length?cheapest:null,high:Math.max(...B.map(b=>b.price)),buyers:L.length,prices:log?B.map(b=>+b.price.toFixed(2)):undefined,solds:log?B.map(b=>b.sold):undefined});
  if(solo){weekProfit+=profit;if(d%7===6){if(lastProfit!==null&&weekProfit<lastProfit)dir=-dir;lastProfit=weekProfit;weekProfit=0;B[0].price=Math.max(B[0].cost,+(B[0].price+dir*2*step).toFixed(2))}}
  else for(const b of B){const floor=b.cost+taxNow;if(!b.open){b.price=+Math.max(floor,b.price-step).toFixed(2);continue}
   if(b.sold>=b.oven)b.price=+(b.price+up).toFixed(2);else if(b.oven-b.sold>spare)b.price=+Math.max(floor,b.price-step).toFixed(2)}}
 const tail=(k,n=60)=>{const h=hist.slice(-n).filter(x=>x[k]!==null);return h.reduce((a,x)=>a+x[k],0)/h.length};
 return{hist,bakers:B,avgPrice:tail('price'),avgSold:tail('sold'),avgTurnedAway:tail('turnedAway'),avgProfit:tail('profit'),avgOpen:tail('open'),avgValue:tail('value')}}
export const evenLimits=(n=100,max=10)=>Array.from({length:n},(_,i)=>+((i+1)*max/n).toFixed(2));
export const smallBakers=(n=20,oven=5,lo=1,hi=8.6)=>Array.from({length:n},(_,i)=>({cost:+(lo+(hi-lo)*i/(n-1)).toFixed(2),oven}));
