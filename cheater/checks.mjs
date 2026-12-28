// Extra runs behind single script lines. Writes checks.json.
import fs from 'fs';
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const C={};
// Whole-number scorecard: six = +3, anything else = -1. Thrown out at +12, cleared at -7.
function card(p,T,seed,up=12,dn=-7){const r=rng(seed);let acc=0,tot=0,mx=0,by39=0;for(let t=0;t<T;t++){let s=0,n=0;for(;;){n++;s+=r()<p?3:-1;if(s>=up){acc++;break}if(s<=dn)break}tot+=n;if(n>mx)mx=n;if(n<=39)by39++}return{thrownOutShare:acc/T,avgRolls:tot/T,longest:mx,doneWithin39:by39/T}}
C.scorecard={rule:'six +3, miss -1, out at +12, cleared at -7',honest:card(1/6,400000,501),cheater:card(1/3,400000,502)};
C.scorecardStrict={rule:'six +3, miss -1, out at +20, cleared at -13',honest:card(1/6,400000,503,20,-13),cheater:card(1/3,400000,504,20,-13)};
// town of 1,000 with 50 cheaters on the scorecard, 200 towns
{let h=0,c=0,rolls=0;const T=200;for(let t=0;t<T;t++){const r=rng(7000+t);for(let i=0;i<1000;i++){const p=i<50?1/3:1/6;let s=0;for(;;){rolls++;s+=r()<p?3:-1;if(s>=12){i<50?c++:h++;break}if(s<=-7)break}}}
 C.scorecardTown={towns:T,honestThrownOutAvg:h/T,cheatersCaughtAvg:c/T,avgRollsPerPip:rolls/T/1000}}
// scorecard + ask again (a second fresh card for anyone thrown out)
{let h=0,c=0,rolls=0;const T=200;for(let t=0;t<T;t++){const r=rng(8000+t);for(let i=0;i<1000;i++){const p=i<50?1/3:1/6;let out=true;for(let k=0;k<2&&out;k++){let s=0;for(;;){rolls++;s+=r()<p?3:-1;if(s>=12)break;if(s<=-7){out=false;break}}}if(out){i<50?c++:h++}}}
 C.scorecardTwiceTown={towns:T,honestThrownOutAvg:h/T,cheatersCaughtAvg:c/T,avgRollsPerPip:rolls/T/1000}}
// longest run of luck: chance an honest Pip rolls 3 sixes in a row somewhere in 39 rolls; and 11+ of 39 exact is in results.json
{const r=rng(900);let hit=0,T=400000;for(let t=0;t<T;t++){let run=0,ok=false;for(let n=0;n<39;n++){if(r()<1/6){run++;if(run>=3){ok=true}}else run=0}if(ok)hit++}C.threeSixesInARowIn39=hit/T}
// average rolls per Pip for "39 rolls, then 39 more only if accused" in a town with 50 cheaters
C.askAgainAvgRollsPerPip=39+39*((950*0.04950015200820477+50*0.8004909013977037)/1000);
fs.writeFileSync(new URL('./checks.json',import.meta.url),JSON.stringify(C,null,1));console.log(JSON.stringify(C,null,1));
