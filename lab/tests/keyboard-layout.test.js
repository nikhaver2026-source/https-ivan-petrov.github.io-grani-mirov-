// Exercise real registered handlers with Windows key values and deterministic time.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../js/input.js"),"utf8");
function rig(){
  const timers=new Map(),events={},actions=[];
  let now=0,seq=0,mode="game";
  const L={
    AE:{ensure(){}},Speech:{userAct(){},hush(){}},
    game:{entered:true,G:{dead:false,st:{}},coldFactor:()=>1,tryMove(d,held){actions.push([d,held,now]);return true;}},
    ui:{screen:()=>mode==="game"?"game":"menu",layer:()=>null,pageOpen:()=>mode==="prologue",
      key(a){actions.push(a);},gesture(g){actions.push({ ...g });}},
    mini:{active:()=>mode==="puzzle",gesture(g){actions.push({ ...g });}}
  };
  const window={LAB:L,addEventListener(){}};
  vm.runInNewContext(source,{window,document:{getElementById:()=>({addEventListener(){}}),addEventListener:(name,f)=>events[name]=f},
    setTimeout(f,ms){timers.set(++seq,{f,t:now+ms});return seq;},clearTimeout:i=>timers.delete(i)});
  L.input.init();
  return {actions,select(m){mode=m;},tick(ms){
    const until=now+ms;
    for(;;){
      const n=[...timers].sort((a,b)=>a[1].t-b[1].t)[0];
      if(!n||n[1].t>until)break;
      now=n[1].t;timers.delete(n[0]);n[1].f();
    }
    now=until;
  },dispatch(action,key,extra){
    let prevented=false;
    events[action]({key,code:"KeyS",preventDefault(){prevented=true;},...extra});
    return prevented;
  }};
}
for(const key of ["і","І","s","S","ы","Ы"]){
  const tap=rig();
  assert.ok(tap.dispatch("keydown",key),key);
  tap.dispatch("keyup",key);
  tap.tick(1200);
  assert.deepEqual(tap.actions,[["S",false,0]],key);

  const hold=rig();
  hold.dispatch("keydown",key);
  hold.tick(400);
  assert.ok(hold.dispatch("keydown",key,{repeat:true}),key);
  hold.tick(600);
  hold.dispatch("keyup",key);
  hold.tick(1500);
  assert.deepEqual(hold.actions,[["S",false,0],["S",true,620],["S",true,920]],key);

  const others=rig();
  others.select("menu");
  assert.ok(others.dispatch("keydown",key),key);
  others.select("puzzle");
  assert.ok(others.dispatch("keydown",key),key);
  others.select("prologue");
  assert.ok(others.dispatch("keydown",key),key);
  assert.deepEqual(others.actions,["next",{kind:"swipe",n:1,dir:"D"},{kind:"tap",n:1}],key);
}
const unhandled=rig();
assert.equal(unhandled.dispatch("keydown","і",{target:{tagName:"INPUT"}}),false);
assert.equal(unhandled.dispatch("keydown","і",{ctrlKey:true}),false);
assert.deepEqual(unhandled.actions,[]);
console.log("OK: Ukrainian Enhanced, Latin and Russian S; tap, hold, release, menu, puzzle and prologue");
