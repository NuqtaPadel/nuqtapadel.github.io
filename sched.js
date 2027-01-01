function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const pk=(a,b)=>a<b?a+'|'+b:b+'|'+a;
/* opts: {part,opp,rc,last:[ids rested last round],rating:{id:0..1},balW} — history to continue from, and optional level balancing */
function genSchedule(ids,courts,R,tries,opts){
  opts=opts||{};
  const n=ids.length,k=courts*4;tries=tries||(n<=8?600:250);
  const rating=opts.rating||null,balW=opts.balW||30;
  const rt=id=>rating&&rating[id]!=null?rating[id]:0.5;
  let best=null;
  for(let t=0;t<tries;t++){
    const rc={},part=Object.assign({},opts.part||{}),opp=Object.assign({},opts.opp||{});ids.forEach(i=>rc[i]=(opts.rc&&opts.rc[i])||0);
    let last=new Set(opts.last||[]),rounds=[],cost=0;
    for(let r=0;r<R;r++){
      const ord=shuffle(ids.slice()).map(i=>[i,rc[i]*10+(last.has(i)?5:0)+Math.random()]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
      const rest=ord.slice(0,n-k),play=ord.slice(n-k);
      rest.forEach(i=>{rc[i]++;if(last.has(i))cost+=50});
      let bR=null;
      for(let s=0;s<(k<=8?80:150);s++){
        const pool=shuffle(play.slice()),pairs=[];
        while(pool.length){const a=pool.shift();let bi=0,bv=1e9;pool.forEach((b,j)=>{const v=(part[pk(a,b)]||0)*100+Math.random();if(v<bv){bv=v;bi=j}});pairs.push([a,pool.splice(bi,1)[0]])}
        const pp=shuffle(pairs),ms=[];let c=0;
        pairs.forEach(p=>c+=(part[pk(p[0],p[1])]||0)*100);
        while(pp.length){const A=pp.shift();let bi=0,bv=1e9;pp.forEach((B,j)=>{let v=Math.random()*.5;A.forEach(x=>B.forEach(y=>{const o=opp[pk(x,y)]||0;v+=2*o+1}));if(rating)v+=balW*Math.abs(rt(A[0])+rt(A[1])-rt(B[0])-rt(B[1]));if(v<bv){bv=v;bi=j}});const B=pp.splice(bi,1)[0];ms.push([A,B]);c+=bv}
        if(!bR||c<bR.c)bR={c,ms};
      }
      bR.ms.forEach(([A,B])=>{part[pk(A[0],A[1])]=(part[pk(A[0],A[1])]||0)+1;part[pk(B[0],B[1])]=(part[pk(B[0],B[1])]||0)+1;A.forEach(x=>B.forEach(y=>{opp[pk(x,y)]=(opp[pk(x,y)]||0)+1}))});
      rounds.push({m:bR.ms,rest});last=new Set(rest);cost+=bR.c*0.01;
    }
    Object.values(part).forEach(v=>{if(v>1)cost+=(v-1)*100});
    const ov=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)ov.push(opp[pk(ids[i],ids[j])]||0);
    cost+=ov.reduce((s,v)=>s+v*v,0)+(ov.length?(Math.max(...ov)-Math.min(...ov))*20:0);
    if(rating)rounds.forEach(r=>r.m.forEach(([A,B])=>cost+=balW*Math.abs(rt(A[0])+rt(A[1])-rt(B[0])-rt(B[1]))));
    if(!best||cost<best.cost)best={cost,rounds,ov};
  }
  return best;
}
/* history counters from already-played rounds, to continue a schedule */
function schedHistory(rounds){
  const part={},opp={},rc={};let last=[];
  rounds.forEach(r=>{r.m.forEach(([A,B])=>{[A,B].forEach(p=>part[pk(p[0],p[1])]=(part[pk(p[0],p[1])]||0)+1);A.forEach(x=>B.forEach(y=>opp[pk(x,y)]=(opp[pk(x,y)]||0)+1))});r.rest.forEach(i=>rc[i]=(rc[i]||0)+1);last=r.rest});
  return{part,opp,rc,last};
}
/* Mexicano: next round from current ranking (best first). First & last vs second & second-last across everyone playing, then third & third-last vs fourth & fourth-last, and so on */
function mexRound(ranked,courts,restCount,lastRest){
  const n=ranked.length,c=Math.min(courts,Math.floor(n/4)),restN=n-4*c,lr=new Set(lastRest||[]);
  const rest=ranked.slice().map(i=>[i,(restCount[i]||0)*10+(lr.has(i)?5:0)+Math.random()]).sort((a,b)=>a[1]-b[1]).slice(0,restN).map(x=>x[0]);
  const play=ranked.filter(i=>!rest.includes(i)),m=[];
  const z=play.length-1;
  for(let i=0;i<2*c;i+=2)m.push([[play[i],play[z-i]],[play[i+1],play[z-i-1]]]);
  return{m,rest};
}
if(typeof module!=='undefined')module.exports={genSchedule,schedHistory,mexRound};
