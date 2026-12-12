#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
function create(){
 const sound=[],words=[],pending=new Map();let clock=10000,id=0;
 const LAB={settings:{language:"ru"},say:s=>words.push(s),dot:s=>s+".",Speech:{busy:()=>false},UI:{click(){},error(){},ok(){}},AE:{ensure(){},ctx:{outputLatency:0}},
   Sound:{tone(f,d,o){const handle={stopped:false,stop(){this.stopped=true;}};sound.push({f,d,o,handle,clock});return handle;}},
   K:(x,y)=>y,safe:f=>f(),Rng(seed,tag){let h=2166136261;for(const c of seed+"|"+tag)h=Math.imul(h^c.charCodeAt(0),16777619);return {int(a,b){h=(Math.imul(h,1664525)+1013904223)>>>0;return a+h%(b-a+1);}};}};
 const realm=vm.createContext({window:{LAB},Date:{now:()=>clock},performance:{now:()=>clock},
  setTimeout(fn,ms){pending.set(++id,{fn,at:clock+ms});return id;},clearTimeout(id){pending.delete(id);}});
 const dir=path.resolve(__dirname,"../js");
 for(const f of ["signal-order.js","minigames.js"])vm.runInContext(fs.readFileSync(path.join(dir,f),"utf8"),realm,{filename:f});
 function tick(ms){
  const end=clock+ms;
  for(;;){
   const v=[...pending].sort((a,b)=>a[1].at-b[1].at)[0];
   if(!v||v[1].at>end)break;
   pending.delete(v[0]);clock=v[1].at;v[1].fn();
  }
  clock=end;
 }
 return {LAB,m:LAB.mini,sound,words,pending,tick,gest:(kind,dir,n=1,t=clock)=>LAB.mini.gesture({kind,dir,n,t})};
}
function mask(s){return s.reduce((a,x,i)=>a+(x?(1<<i):0),0);}
let cases=0;
const g=create();
for(let n=3;n<=8;n++)for(const ring of [false,true])for(const limit of [1,2,3,n*3+2]){
 const reachable=new Map(), switchMasks=[];
 for(let i=0;i<n;i++){
  let k=0;for(let j of [i-1,i,i+1]){if(ring)j=(j+n)%n;if(j>=0&&j<n)k|=1<<j;}
  switchMasks.push(k);
 }
 for(let bits=1;bits<1<<n;bits++){
  const solution=[];let k=0;
  for(let i=0;i<n;i++)if((bits&(1<<i))!==0){solution.push(i);k^=switchMasks[i];}
  if(solution.length<=limit&&k&&!reachable.has(k))reachable.set(k,solution);
 }
 for(let seed=0;seed<512;seed++){
  let result;
  g.m.relays(n,ok=>{result=ok;},{ring,limit,seed});
  const board=g.m._cur(), k=mask(board.st), solution=reachable.get(k);
  assert.ok(solution,`unsolvable relays n=${n} ring=${ring} limit=${limit} seed=${seed} mask=${k}`);
  if(seed%83===0){
   for(const idx of solution){
    while(board.pos!==idx)g.gest("swipe",board.pos<idx?"R":"L");
    g.gest("dtap");
   }
   g.tick(350);
   assert.equal(result,true);
  }
  g.pending.clear();g.sound.length=0;g.words.length=0;cases++;
 }
}
assert.equal(cases,24576);
{
 const x=create();
 x.m.hack(4,()=>{});
 x.tick(200);x.gest("back");
 x.m.hack(4,()=>{});
 x.tick(550); // first callback would run; the replacement is still waiting
 assert.equal(x.sound.length,0,"cancelled hack must not start another hack's round");
 x.tick(150);
 const scheduled=x.sound.filter(s=>s.o.when>0);
 assert.equal(scheduled.length,3);
 x.gest("back");
 assert.ok(scheduled.every(s=>s.handle.stopped),"scheduled puzzle tones stop on exit");
}
{
 const x=create(), seq="RULDD";
 let answer;
 x.m.melody(seq,ok=>{answer=ok;},{mirror:true});
 x.tick(720);
 x.gest("tap");x.tick(3900);
 for(const d of seq)x.gest("swipe",d==="L"?"R":d==="R"?"L":d);
 x.tick(350);
 assert.equal(answer,true);
}
{
 function permutations(n,a=[]){
  if(a.length===n)return [a];
  return [1,2,3,4,5,6].filter(x=>!a.includes(x)).flatMap(x=>permutations(n,a.concat(x)));
 }
 function score(a,b){let exact=0,near=0;for(let i=0;i<a.length;i++)if(a[i]===b[i])exact++;else if(b.includes(a[i]))near++;return exact*8+near;}
 function maxGuesses(pool,first){
  let m=1;const feedback=new Map();
  for(const secret of pool){
   const k=score(first,secret);if(k>=first.length*8)continue;
   const b=feedback.get(k)||[];b.push(secret);feedback.set(k,b);
  }
  for(const b of feedback.values())m=Math.max(m,1+maxGuesses(b,b[0]));
  return m;
 }
 for(const n of [3,4,5]){
  const pool=permutations(n), turns=maxGuesses(pool,pool[0]), limit={3:9,4:11,5:13}[n];
  assert.ok(turns<=limit,"a feedback-only elimination strategy must fit the default budget");
 }
}
console.log("OK 24,576 generated relay cases, real input solutions, melody, hack cancellation and default code deduction budgets");
