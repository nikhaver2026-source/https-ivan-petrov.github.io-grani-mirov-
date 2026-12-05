#!/usr/bin/env node
/* Focused, deterministic checks for the resonance module. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const js=path.join(__dirname,"..","js");
function fixture(level){
  const g={L:level,x:3,y:3,st:{},en:100,inv:{}};
  const words=[],turns=[],hits=[],sounds=[];
  const f={x:4,y:3,kind:"bio",beh:[]};
  const mech={x:3,y:5,kind:"mech",beh:[]};
  const shieldBoss={x:4,y:4,kind:"bio",boss:true,beh:[]};
  const gear=["scrap","wire","chip","cap","ceramic","supercond","servo","magnet","optic","relay","gel","panel","cell","lens"];
  gear.forEach(id=>{g.inv[id]=30;});
  let near=true,field=1,saves=0,menu,los=true;
  const LAB={SND:{},W:12,settings:{language:"ru"},game:{G:g,entered:true,CUR:{fl:{room:Array(144).fill(0)},fs:{}},autosaveSoon(){saves++;}},
    chem:{fogHere(){return field;}},workshop:{nearBench(){return near;}},
    drone:{active(){return false;}},los(){return los;},
    combat:{foes(){return [f,mech,shieldBoss];},canStand(_,x,y){return x>=1&&x<11&&y>=1&&y<11;},
      unhide(){},damageFoe(t,damage,type,opts){hits.push({t,damage,type,opts});},
      spendTurns(n){turns.push(n);}},
    Sound:{play(s){sounds.push(s);}},say(s){words.push(s);},
    ui:{menu(title,items,opts){menu={title,items,opts};},closeAll(){},note(){}}};
  const c=vm.createContext({window:{LAB}});
  for(const file of ["fog-traces-text.js","fog-traces.js"])vm.runInContext(fs.readFileSync(path.join(js,file),"utf8"),c,{filename:file});
  return {g,f,mech,shieldBoss,LAB,m:LAB.fogTrace,words,turns,hits,sounds,
    fog(v){field=v;},bench(v){near=v;},sight(v){los=v;},get saves(){return saves;},get menu(){return menu;}};
}
{
  const dry=fixture(54);dry.fog(0);dry.m.tick(3);
  assert.equal(dry.g.fogTrace.dose.kinetic,undefined,"no imprint when the room is dry/vented");
  dry.fog(3);dry.m.tick(0);
  assert.equal(dry.g.fogTrace.dose.kinetic,undefined,"filter/protection gives no real exposure");
  assert.equal(dry.saves,0);
  const surface=fixture(6);surface.m.tick(1);
  const deep=fixture(54);deep.m.tick(1);
  assert.equal(surface.g.fogTrace.dose.kinetic,1);
  assert.equal(deep.g.fogTrace.dose.kinetic,2);
  assert.deepEqual([...deep.g.fogTrace.notes],[0,1]);
  assert.equal(surface.g.fogTrace.dose.pulse,undefined,"depth gate still applies");
}
{
  const t=fixture(54),g=t.g,{m}=t;
  g.fogTrace={dose:{kinetic:2},gear:{kinetic:{rank:1,path:"",mods:["lens"],owned:["lens"]}},cool:{},depth:18,notes:[0,1],relay:0,tuned:true};
  m.tick(6);
  assert.equal(g.fogTrace.study.kinetic,undefined,"tier one cannot be field-tuned");
  assert.ok(m.build("kinetic"));assert.equal(g.fogTrace.gear.kinetic.rank,2);
  assert.deepEqual([...g.fogTrace.gear.kinetic.mods],["lens"],"legacy mod survives upgrade");
  assert.equal(g.inv.servo,29,"school-specific recipe");
  assert.ok(!m.toggle("kinetic","shunt"),"reject another school's part");
  t.bench(false);assert.ok(!m.build("kinetic"));t.bench(true);
  assert.ok(!m.align("kinetic"),"cannot tune without data");
  t.fog(0);m.tick(4);t.fog(3);m.tick(0);
  assert.equal(g.fogTrace.study.kinetic,undefined);
  g.L=19;m.tick(100);assert.equal(g.fogTrace.study.kinetic,undefined);
  g.L=54;m.tick(1);assert.equal(g.fogTrace.study.kinetic,2);
  t.fog(0);m.tick(0);assert.equal(g.fogTrace.study.kinetic,2,"no decay or pressure to stay exposed");
  t.fog(3);m.tick(2);assert.equal(g.fogTrace.study.kinetic,6);
  assert.ok(g.fogTrace.notes.includes(4));
  t.fog(0);assert.ok(m.align("kinetic"),"safe air is fine for tuning");
  assert.ok(!m.align("kinetic"),"one purchase only");
  assert.ok(m.build("kinetic"));assert.ok(m.toggle("kinetic","anchor"));
  assert.ok(m.choose("kinetic","knock"));
  assert.ok(m.choose("kinetic","heavy"));
  const chips=g.inv.chip;
  assert.ok(m.choose("kinetic","knock"));assert.equal(g.inv.chip,chips,"unlocked specialisation is reusable");
  const energy=g.en;
  assert.ok(!m.cast("kinetic",t.f,true));assert.equal(g.en,energy);
  assert.ok(m.cast("kinetic",t.f));assert.equal(g.en,energy-4);assert.equal(t.f.x,6);
  t.f.x=4;g.fogTrace.cool.kinetic=0;
  t.fog(3);t.sight(false);assert.ok(!m.cast("kinetic",t.f,true));assert.equal(g.en,energy-4);
  t.sight(true);assert.ok(m.cast("kinetic",t.f,true));assert.equal(g.en,energy-10);
  assert.equal(t.f.x,7);assert.equal(t.f.slowT,4);assert.ok(t.hits[1].damage>t.hits[0].damage);
  g.fogTrace.cool.kinetic=0;
  assert.ok(m.cast("kinetic",t.shieldBoss,true));assert.equal(t.shieldBoss.x,4);assert.equal(t.shieldBoss.slowT,undefined);
  assert.equal(g.fogTrace.gear.kinetic.aligned,true);
  const copy=JSON.parse(JSON.stringify(g.fogTrace));
  g.fogTrace=copy;assert.ok(copy.tuned);
  t.fog(0);m.tick(0);assert.equal(g.fogTrace.study.kinetic,6);
}
{
  const t=fixture(70),{m,g}=t;
  t.fog(2);m.tick(10);
  for(const id of ["pulse","mind","guard"]){
    assert.ok(m.build(id));assert.ok(m.build(id));
  }
  m.tick(10);
  for(const id of ["pulse","mind","guard"]){assert.ok(m.align(id));}
  assert.ok(m.toggle("pulse","shunt"));assert.ok(m.choose("pulse","lock"));
  assert.ok(m.toggle("mind","pattern"));assert.ok(m.choose("mind","lull"));
  assert.ok(m.toggle("guard","membrane"));assert.ok(m.choose("guard","sustain"));
  assert.ok(!m.cast("pulse",t.f,true));assert.ok(!m.cast("mind",t.mech,true));
  assert.ok(m.cast("pulse",t.mech,true));assert.equal(t.hits[0].opts.stunMech,7);assert.equal(g.en,93);
  assert.ok(m.cast("mind",t.f,true));assert.equal(t.f.slowT,16);assert.equal(g.en,86);
  assert.ok(m.cast("guard",null,true));assert.equal(g.st.shieldT,20);
  const shield=g.st.shield;
  g.fogTrace.cool.guard=0;assert.ok(m.cast("guard",null,true));assert.equal(g.st.shield,shield,"shields do not stack");
  t.fog(0);m.tick(0);assert.ok(g.fogTrace.cool.guard<5,"combat recovery continues in clean air");
  for(const lang of ["ru","en","uk","zh"]){
    t.LAB.settings.language=lang;
    for(const row of Object.values(t.LAB.fogText))assert.equal(row.split("|").length,4);
    m.shop();t.menu.items.find(i=>i.label===m.tr("pulse")).fn();
    assert.ok(t.menu.items.some(i=>i.label.includes(m.tr("shunt"))));
    assert.ok(t.menu.items.some(i=>i.label===m.tr("aligned")));
  }
}
console.log("OK: exposure, depth weighting, recipes, save migration, four field forms, compatibility and localisation.");
