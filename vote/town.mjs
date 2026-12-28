// Pip Town election model. Every voter and every candidate is a point on a map of opinions (two questions, left-right and up-down).
// A voter likes a candidate more the closer it stands. Voters come from a bell-shaped cloud; candidates are random townsfolk.
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gauss=r=>Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(6.283185307*r());
export function town(r,{N=1000,k=3,split=0}={}){const pt=()=>{const s=split?(r()<0.5?-split:split):0;return[gauss(r)+s,gauss(r)]};const V=[];for(let i=0;i<N;i++)V.push(pt());const C=[];for(let j=0;j<k;j++)C.push(pt());return{V,C}}
export function prefs({V,C}){const k=C.length;const D=V.map(v=>C.map(c=>Math.hypot(v[0]-c[0],v[1]-c[1])));const rank=D.map(d=>d.map((x,j)=>j).sort((a,b)=>d[a]-d[b]));return{D,rank,k,N:V.length}}
const argmax=a=>{let b=0;for(let i=1;i<a.length;i++)if(a[i]>a[b])b=i;return b};
export function plurality(P,alive){const c=Array(P.k).fill(0);for(const r of P.rank){for(const j of r){if(!alive||alive[j]){c[j]++;break}}}return c}
export function pairwise(P){const k=P.k,M=Array.from({length:k},()=>Array(k).fill(0));for(const d of P.D)for(let a=0;a<k;a++)for(let b=a+1;b<k;b++){if(d[a]<d[b])M[a][b]++;else M[b][a]++}return M}
export function analyse(P,only){const k=P.k,N=P.N;const alive=only||Array(k).fill(true);const ids=[...Array(k).keys()].filter(j=>alive[j]);
 const pl=plurality(P,alive);const win={};win.plurality=argmax(pl);
 // top-two runoff
 {const o=ids.slice().sort((a,b)=>pl[b]-pl[a]);const a=o[0],b=o[1]??o[0];let ca=0;for(const d of P.D)if(d[a]<=d[b])ca++;win.runoff=pl[a]>N/2?a:(ca>=N-ca?a:b)}
 // ranked choice (instant runoff)
 {const al=alive.slice();let w=-1;const rounds=[];for(;;){const c=plurality(P,al);rounds.push(c.slice());const live=[...Array(k).keys()].filter(j=>al[j]);const top=live.reduce((a,b)=>c[b]>c[a]?b:a);if(c[top]>N/2||live.length<=2){w=top;break}const low=live.reduce((a,b)=>c[b]<c[a]?b:a);al[low]=false}win.ranked=w;win.rankedRounds=rounds}
 // approval: approve every candidate closer than my average distance to the candidates
 {const c=Array(k).fill(0);for(const d of P.D){let s=0;for(const j of ids)s+=d[j];s/=ids.length;for(const j of ids)if(d[j]<s)c[j]++}win.approval=ids.reduce((a,b)=>c[b]>c[a]?b:a);win.approvalCounts=c}
 // points (Borda): last place 0, next 1, ...
 {const c=Array(k).fill(0);for(const r of P.rank){let p=ids.length-1;for(const j of r)if(alive[j]){c[j]+=p;p--}}win.points=ids.reduce((a,b)=>c[b]>c[a]?b:a)}
 const M=pairwise(P);const beatsAll=ids.find(a=>ids.every(b=>a===b||M[a][b]>M[b][a]));const losesAll=ids.find(a=>ids.every(b=>a===b||M[a][b]<M[b][a]));
 const avgD=Array(k).fill(0);for(const d of P.D)for(const j of ids)avgD[j]+=d[j]/N;const best=ids.reduce((a,b)=>avgD[b]<avgD[a]?b:a),worst=ids.reduce((a,b)=>avgD[b]>avgD[a]?b:a);
 return{pl,win,M,beatsAll:beatsAll??-1,losesAll:losesAll??-1,avgD,best,worst}}
export const SYS=['plurality','runoff','ranked','approval','points'];
