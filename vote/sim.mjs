import fs from 'fs';import {rng,town,prefs,analyse,SYS,plurality} from './town.mjs';
const R={meta:{date:'2026-12-23',voters:1000,elections:5000,note:'loser = would lose a one-on-one vote against every other candidate; favourite = would win a one-on-one vote against every other candidate'}},S={};
function batch(k,split,E,seed){const r=rng(seed);const st=Object.fromEntries(SYS.map(s=>[s,{loserWins:0,favouriteLoses:0,worstWins:0,bestWins:0,spoiled:0,dist:0}]));let hasFav=0,hasLoser=0,bestD=0,randD=0,sub50=0,found=[],code='',codeR='';
 for(let e=0;e<E;e++){const T=town(r,{k,split});const P=prefs(T);const A=analyse(P);if(A.beatsAll>=0)hasFav++;if(A.losesAll>=0)hasLoser++;bestD+=A.avgD[A.best];randD+=A.avgD.reduce((a,b)=>a+b,0)/k;if(A.pl[A.win.plurality]<500)sub50++;
  // spoiler test: remove each losing candidate in turn; does the winner change?
  const sp=Object.fromEntries(SYS.map(s=>[s,false]));for(let j=0;j<k;j++){const al=Array(k).fill(true);al[j]=false;const B=analyse(P,al);for(const s of SYS)if(A.win[s]!==j&&B.win[s]!==A.win[s])sp[s]=true}
  for(const s of SYS){const w=A.win[s];if(w===A.losesAll)st[s].loserWins++;if(A.beatsAll>=0&&w!==A.beatsAll)st[s].favouriteLoses++;if(w===A.worst)st[s].worstWins++;if(w===A.best)st[s].bestWins++;if(sp[s])st[s].spoiled++;st[s].dist+=A.avgD[w]}
  if(k===3&&A.win.plurality===A.losesAll&&found.length<40)found.push({e,T,A});code+=A.win.plurality===A.losesAll?'2':(A.beatsAll>=0&&A.win.plurality!==A.beatsAll)?'1':'0';codeR+=A.win.ranked===A.losesAll?'2':(A.beatsAll>=0&&A.win.ranked!==A.beatsAll)?'1':'0'}
 for(const s of SYS){const x=st[s];x.happiness=(randD-x.dist)/(randD-bestD);x.dist/=E}
 return{k,split,elections:E,hasFavourite:hasFav,hasLoser,winnerUnderHalf:sub50,systems:st,found,code,codeR}}
const E=5000;R.k={};for(const k of [3,4,5,6,8]){const b=batch(k,0,E,100+k);if(k===3){S._found=b.found;S.k3=b.code;S.k3ranked=b.codeR}delete b.found;delete b.code;delete b.codeR;R.k[k]=b}
R.split={};for(const k of [3,5]){const b=batch(k,1.5,E,200+k);delete b.found;delete b.code;delete b.codeR;R.split[k]=b}
// story election: 3 candidates, the one-on-one loser wins the most votes. pick the clearest one (largest share against the winner)
const cand=S._found.map(f=>{const A=f.A,w=A.win.plurality,o=[0,1,2].filter(j=>j!==w);return{...f,w,o,against:Math.min(A.M[o[0]][w],A.M[o[1]][w]),fav:A.beatsAll}}).filter(f=>f.fav>=0).sort((a,b)=>b.against-a.against);
const st=cand[0];delete S._found;{const {T,A,w,o,fav}=st;const other=o.find(j=>j!==fav);const name={[w]:'Rex',[fav]:'Olive',[other]:'Juniper'};const P=prefs(T);
 R.story={names:name,rex:w,olive:fav,juniper:other,votes:{Rex:A.pl[w],Olive:A.pl[fav],Juniper:A.pl[other]},oneOnOne:{OliveVsRex:[A.M[fav][w],A.M[w][fav]],JuniperVsRex:[A.M[other][w],A.M[w][other]],OliveVsJuniper:[A.M[fav][other],A.M[other][fav]]},
  rexLast:P.rank.filter(r=>r[2]===w).length,winners:Object.fromEntries(SYS.map(s=>[s,name[A.win[s]]])),rankedRounds:A.win.rankedRounds,approval:A.win.approvalCounts,avgDistance:{Rex:A.avgD[w],Olive:A.avgD[fav],Juniper:A.avgD[other]}};
 // without Juniper
 const al=[true,true,true];al[other]=false;const B=analyse(P,al);R.story.withoutJuniper={Rex:B.pl[w],Olive:B.pl[fav],winner:name[B.win.plurality]};
 // tactical: Juniper's voters know Juniper is third and switch to their second choice
 R.story.tactical=R.story.withoutJuniper;
 S.story={V:T.V.map(v=>[+v[0].toFixed(3),+v[1].toFixed(3)]),C:T.C.map(c=>[+c[0].toFixed(3),+c[1].toFixed(3)]),first:P.rank.map(r=>r[0]),second:P.rank.map(r=>r[1]),last:P.rank.map(r=>r[2]),rex:w,olive:fav,juniper:other}}
// squeeze story for ranked choice: 3 candidates, favourite exists but ranked choice elects someone else
{const r=rng(999);let f=null,tries=0,cnt=0;const E2=5000;for(let e=0;e<E2;e++){const T=town(r,{k:3});const P=prefs(T);const A=analyse(P);if(A.beatsAll>=0&&A.win.ranked!==A.beatsAll){cnt++;if(!f)f={T,A,P}}}
 R.squeeze={elections:E2,times:cnt};if(f){const {A}=f;R.squeeze.example={firstRound:A.win.rankedRounds[0],favourite:A.beatsAll,rankedWinner:A.win.ranked,M:A.M}}}
// tactical voting under most-votes-wins with 5 candidates: voters who back a candidate outside the top two switch to whichever of the top two they prefer
{const r=rng(555);let E2=2000,same=0,loser=0,outside=0;for(let e=0;e<E2;e++){const T=town(r,{k:5});const P=prefs(T);const A=analyse(P);const o=[0,1,2,3,4].sort((a,b)=>A.pl[b]-A.pl[a]);const a=o[0],b=o[1];const w=A.M[a][b]>A.M[b][a]?a:b;if(w===A.win.plurality)same++;if(w===A.losesAll)loser++;outside+=1000-A.pl[a]-A.pl[b]}
 R.tactical5={elections:E2,sameWinner:same,loserWins:loser,avgVotesOutsideTopTwoWhenHonest:outside/E2}}
fs.writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(R,null,1));fs.writeFileSync(new URL('./series.json',import.meta.url),JSON.stringify(S));
const pr=o=>Object.fromEntries(SYS.map(s=>[s,[o.systems[s].loserWins,o.systems[s].favouriteLoses,o.systems[s].spoiled,+o.systems[s].happiness.toFixed(3)]]));
for(const k in R.k)console.log('k',k,'fav',R.k[k].hasFavourite,'under50',R.k[k].winnerUnderHalf,JSON.stringify(pr(R.k[k])));for(const k in R.split)console.log('split k',k,JSON.stringify(pr(R.split[k])));console.log(JSON.stringify(R.story),JSON.stringify(R.squeeze),JSON.stringify(R.tactical5));
