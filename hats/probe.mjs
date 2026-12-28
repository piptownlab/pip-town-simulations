import {run,rng,BASE,B,C,R} from './town.mjs';
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
for(const [mh,mr,col] of [[0.002,0.002,5],[0.01,0.01,5],[0.01,0.001,5],[0.02,0.0005,10],[0.005,0.0002,10],[0.001,0.0001,5]]){const o=[];for(let s=0;s<4;s++){const h=run({start:[[0,0,1000]],gens:4000,seed:50+s,mutHat:mh,mutRule:mr,colours:col,every:5}).hist;o.push(avg(h.map(x=>x.shared)))}console.log(mh,mr,col,o.map(x=>x.toFixed(3)).join(' '))}
// street / small-neighbourhood kindness
function street({N=1000,k=2,gens=300,kind0=0.1,seed=1,move=0,b=B}){const r=rng(seed);let a=new Uint8Array(N);for(let i=0;i<N;i++)a[i]=r()<kind0?1:0;const nb=i=>{const o=[];for(let d=1;d<=k/2;d++){o.push((i+d)%N,(i-d+N)%N)}return o};
 for(let g=0;g<gens;g++){const sc=new Float64Array(N).fill(BASE);for(let i=0;i<N;i++)for(let q=0;q<R;q++){if(a[i]){const n=nb(i);const j=n[Math.floor(r()*n.length)];sc[i]-=C;sc[j]+=b}}
  let tot=0;for(let i=0;i<N;i++)tot+=sc[i];const na=new Uint8Array(N);for(let i=0;i<N;i++){if(move&&r()<move){let x=r()*tot,j=0;while(j<N-1&&(x-=sc[j])>0)j++;na[i]=a[j]}else{const c=[i,...nb(i)];let t=0;for(const j of c)t+=sc[j];let x=r()*t,p=c[c.length-1];for(const j of c){x-=sc[j];if(x<=0){p=j;break}}na[i]=a[p]}}a=na}
 let s=0;for(let i=0;i<N;i++)s+=a[i];return s}
for(const k of [2,4,8])for(const mv of [0,0.05,0.3,1]){const o=[];for(let s=0;s<20;s++)o.push(street({k,move:mv,seed:s+1}));console.log('street k',k,'move',mv,'avg',avg(o),'gone',o.filter(x=>x===0).length,'all',o.filter(x=>x===1000).length)}
